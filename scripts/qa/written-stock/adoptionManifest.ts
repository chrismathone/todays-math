import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import type { ExamStudyCourse } from "@/contracts/examStudy.contract";
import type { ReasoningDifficulty } from "@/contracts/difficulty";
import {
  reasoningAdoptionRequestSchema,
  type ReasoningAdoptionRequest,
} from "@/contracts/reasoningAdoption.contract";
import {
  isReasoningRecipe,
  prepareReasoningAdoption,
} from "@/lib/examStudy/adoptReasoning";
import { REASONING_STUDY_FAMILIES } from "@/lib/examStudy/families/reasoning";
import { generateExamStudy } from "@/lib/examStudy/generate";
import { seedFrom } from "@/lib/examStudy/identity";
import { renderFigureSpec } from "@/lib/figure/renderFigureSpec";
import { writeArtifact } from "./review";

type Row = {
  id: string;
  familyId: string;
  familyVersion: string;
  caseIndex: number;
  digest: string;
  lessonKey: string;
  grade: ExamStudyCourse;
  difficulty: ReasoningDifficulty;
  verification: { valid: boolean; checks: string[] };
};

const route = "/api/problems/reasoning/adopt";
const grades = ["중1", "중2", "중3"] as const;

async function main() {
  const [source, destination] = process.argv.slice(2);
  assert(source && destination, "Provide batch.json and manifest destination");
  assert(
    !process.env.STUDIO_ENGINE_URL && process.env.VERCEL !== "1",
    "Use the local figure engine for the manifest.",
  );
  const batch: {
    tag: string;
    candidates: Row[];
    inspection: { id: string; proofMissing: number }[];
  } = JSON.parse(await readFile(source, "utf8"));
  const families = new Map(
    REASONING_STUDY_FAMILIES.map((family) => [family.id, family]),
  );
  const excluded = [];
  const viable: { row: Row; size: number; seed: number }[] = [];
  for (const row of batch.candidates) {
    const family = families.get(row.familyId);
    let reason;
    if (
      !row.verification.valid ||
      !row.verification.checks.includes("independent-solution")
    )
      reason = "독립 풀이 검증 없음";
    else if (!row.verification.checks.includes("native-rubric"))
      reason = "서술형 채점 기준 검증 없음";
    else if (!family)
      reason = row.familyId.startsWith("reasoning-stock-")
        ? "검토용 새 문형이며 서버 생성 레시피 없음"
        : "기출 대비 생성기에는 있으나 기존 서술형 채택 등록부의 대상 아님";
    else if (
      family.version !== row.familyVersion ||
      family.paramDomain.kind !== "finite"
    )
      reason = "등록된 버전 또는 유한 사례 범위 불일치";
    if (reason || !family || family.paramDomain.kind !== "finite") {
      excluded.push({ stockId: row.id, familyId: row.familyId, reason });
      continue;
    }
    const size = family.paramDomain.size;
    const seed =
      (((row.caseIndex - seedFrom(`${family.id}@${family.version}`)) % size) +
        size) %
      size;
    viable.push({ row, size, seed });
  }

  const requests = [];
  for (const grade of grades) {
    const options = viable.filter(({ row }) => row.grade === grade);
    let matched: { input: ReasoningAdoptionRequest; rows: Row[] } | undefined;
    // A shared seed must regenerate every selected source row. Search small,
    // deterministic grade-local packets and validate with the production resolver.
    for (let seed = 0; seed < 128 && !matched; seed++) {
      const atSeed = options
        .filter((option) => seed % option.size === option.seed)
        .map(({ row }) => row);
      const low = atSeed.find((row) => row.difficulty === "심화하");
      const other =
        low &&
        atSeed.find(
          (row) =>
            row.lessonKey !== low.lessonKey &&
            row.difficulty !== low.difficulty,
        );
      if (!low || !other) continue;
      const rows = [low, other];
      const recipe = {
        course: grade,
        seed,
        count: rows.length,
        familyIds: rows.map((row) => row.familyId),
        format: "서술형" as const,
        maxPerFamily: 1 as const,
      };
      if (!isReasoningRecipe(recipe)) continue;
      const current = await generateExamStudy(recipe, {
        prepare: async (item) => {
          if (!item.figureSpec) return { ok: true, figureSvg: null };
          const figure = await renderFigureSpec(item.figureSpec, {
            strict: true,
          });
          return figure.ok && !figure.droppedDimensions?.length
            ? { ok: true, figureSvg: figure.svg }
            : { ok: false, reason: "Strict figure validation failed" };
        },
      });
      if (
        current.status !== "complete" ||
        current.questions.length !== rows.length
      )
        continue;
      const matches = rows.flatMap((row) =>
        current.questions.filter(
          (q) =>
            q.familyId === row.familyId &&
            q.contentDigest === row.digest &&
            q.difficulty === row.difficulty,
        ),
      );
      if (matches.length !== rows.length) continue;
      const input = reasoningAdoptionRequestSchema.parse({
        recipe: current.recipe,
        expectedDigest: current.digest,
        itemIds: matches.map((item) => item.id),
      });
      const prepared = prepareReasoningAdoption(input, current);
      assert.equal(prepared.length, rows.length);
      matches.forEach((item, i) => {
        assert.equal(prepared[i].externalId, rows[i].id);
        const { grade, chapter, section } = prepared[i].unit;
        assert.equal([grade, chapter, section].join("::"), rows[i].lessonKey);
        assert.equal(item.contentDigest, rows[i].digest);
      });
      matched = { input, rows };
    }
    assert(matched, `${grade} exact representative request unavailable`);
    requests.push({
      grade,
      request: matched.input,
      expected: matched.rows.map(({ id, lessonKey, difficulty, digest }) => ({
        stockId: id,
        lessonKey,
        difficulty,
        contentDigest: digest,
      })),
    });
  }
  await writeArtifact(
    resolve(destination),
    JSON.stringify(
      {
        sourceTag: batch.tag,
        endpoint: {
          method: "POST",
          path: route,
          contentType: "application/json",
        },
        scope: "local-dry-run",
        sourceCandidates: batch.candidates.length,
        catalogEligibleForReproductionSearch: viable.length,
        unselectedSearchCandidates:
          viable.length - requests.flatMap((row) => row.expected).length,
        alreadyExcludedFromSource: batch.inspection
          .filter((entry) => entry.proofMissing > 0)
          .map(({ id, proofMissing }) => ({
            familyId: id,
            cases: proofMissing,
            reason: "독립 풀이 또는 서술형 채점 기준 검증 없음",
          })),
        excluded,
        requests,
      },
      null,
      2,
    ) + "\n",
  );
  console.log(
    JSON.stringify({
      requests: requests.length,
      verifiedItems: requests.flatMap((row) => row.expected).length,
      excluded: excluded.length,
    }),
  );
}

main().catch((error: unknown) => {
  console.error(
    error instanceof Error ? error.message : "ADOPTION_MANIFEST_FAILED",
  );
  process.exitCode = 1;
});
