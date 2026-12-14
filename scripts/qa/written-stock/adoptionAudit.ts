import assert from "node:assert/strict";
import { mkdir, readFile } from "node:fs/promises";
import { basename, dirname, resolve } from "node:path";
import { EXAM_STUDY_LIMITS } from "@/contracts/examStudy.contract";
import type {
  ExamStudyCourse,
  ExamStudyFamily,
  ExamStudyVerification,
} from "@/contracts/examStudy.contract";
import type { ReasoningDifficulty } from "@/contracts/difficulty";
import {
  reasoningAdoptionRequestSchema,
  type ReasoningAdoptionRequest,
} from "@/contracts/reasoningAdoption.contract";
import { loadReasoningChecks } from "@/lib/examStudy/adoptReasoningCore";
import { seedFrom, sha256 } from "@/lib/examStudy/identity";
import { loadStudyFamilies } from "@/lib/examStudy/runtime";
import { generate } from "@/lib/examStudy/serve";
import { readStrictJson } from "@/lib/textbook/strictJson";
import { additionalThinLessonTasks } from "./additionalThinLessons";
import { grades } from "./catalog";
import { prototypes } from "./prototypes";
import { writeArtifact } from "./review";
import { thinLessonTasks } from "./thinLessons";

type SourceRow = {
  id: string;
  grade: ExamStudyCourse;
  lessonKey: string;
  difficulty: ReasoningDifficulty;
  familyId: string;
  familyVersion: string;
  caseIndex?: number;
  digest: string;
  verification?: ExamStudyVerification;
  proof?: ExamStudyVerification;
  reviewStatus?: string;
};
type Candidate = {
  stockId: string;
  source: string;
  grade: ExamStudyCourse;
  lessonKey: string;
  difficulty: ReasoningDifficulty;
  familyId: string;
  familyVersion: string;
  caseIndex: number;
  contentDigest: string;
  previousRepresentative: boolean;
};
type RoundDecision = Decision & { round: number };
type Decision = Candidate &
  (
    | { request: ReasoningAdoptionRequest }
    | {
        reason: string;
        details?: string;
        recipe?: ReasoningAdoptionRequest["recipe"];
      }
  );

const endpoint = "http://localhost/api/problems/reasoning/adopt";
const packetSize = 24;
const draftAuthors = new Map(
  [...prototypes, ...thinLessonTasks, ...additionalThinLessonTasks].map(
    ({ author }) => [author.id, author],
  ),
);

async function reproduce(
  candidate: Candidate,
  proof: ExamStudyVerification | undefined,
  families: ReadonlyMap<string, ExamStudyFamily>,
  checks: Awaited<ReturnType<typeof loadReasoningChecks>>,
): Promise<Decision> {
  const family = families.get(candidate.familyId);
  if (!proof?.valid || !proof.checks.includes("independent-solution"))
    return { ...candidate, reason: "독립 풀이 검증 없음" };
  if (!proof.checks.includes("native-rubric"))
    return { ...candidate, reason: "채점 기준 검증 없음" };
  const initialRecipe: ReasoningAdoptionRequest["recipe"] = {
    course: candidate.grade as ReasoningAdoptionRequest["recipe"]["course"],
    seed: 0,
    count: 1,
    familyIds: [candidate.familyId],
    format: "서술형",
    maxPerFamily: 1,
    difficulty: candidate.difficulty,
  };
  if (!family) {
    assert(!checks.isReasoningRecipe(initialRecipe));
    const author = draftAuthors.get(candidate.familyId);
    const details =
      author &&
      `저작 사례 ${author.cases.length}, 풀이 갈래 ${new Set(author.cases.map((task) => task.branch)).size}, 서로 다른 정답 ${new Set(author.cases.map((task) => task.answer)).size}`;
    return { ...candidate, reason: "서비스 등록부에 문형 없음", details };
  }
  if (family.practiceGroup !== "reasoning" || family.source !== "authored") {
    assert(!checks.isReasoningRecipe(initialRecipe));
    return {
      ...candidate,
      reason: "기존 채택 등록부 대상 밖",
      details: `practiceGroup=${family.practiceGroup ?? "미지정"}, source=${family.source}`,
    };
  }
  if (family.version !== candidate.familyVersion)
    return {
      ...candidate,
      reason: "문형 버전 불일치",
      details: family.version,
    };
  if (
    family.paramDomain.kind !== "finite" ||
    !Number.isSafeInteger(candidate.caseIndex) ||
    candidate.caseIndex < 0 ||
    candidate.caseIndex >= family.paramDomain.size
  )
    return { ...candidate, reason: "유한 사례 범위 불일치" };
  const size = family.paramDomain.size;
  // With one family, one item and no school profile, the served first variant
  // starts at (hash(family@version) + seed) % size. Try that exact index.
  const start = seedFrom(`${family.id}@${family.version}`) % size;
  const recipe: ReasoningAdoptionRequest["recipe"] = {
    ...initialRecipe,
    seed: (candidate.caseIndex - start + size) % size,
  };
  if (!checks.isReasoningRecipe(recipe))
    return { ...candidate, reason: "채택 레시피 등록 검증 실패", recipe };
  const served = await generate(new Request(endpoint), recipe);
  if (served.status !== "complete" || served.questions.length !== 1)
    return {
      ...candidate,
      reason: "서비스에서 문항 준비 실패",
      details: served.warnings.join(" / "),
      recipe,
    };
  const item = served.questions[0];
  if (
    item.familyId !== candidate.familyId ||
    item.contentDigest !== candidate.contentDigest ||
    item.difficulty !== candidate.difficulty
  )
    return {
      ...candidate,
      reason: "서비스가 다른 사례를 재현함",
      details: item.contentDigest,
      recipe,
    };
  const body = new Request(endpoint, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      recipe: served.recipe,
      expectedDigest: served.digest,
      itemIds: [item.id],
    }),
  });
  const parsed = reasoningAdoptionRequestSchema.safeParse(
    await readStrictJson(body, {
      maxBytes: EXAM_STUDY_LIMITS.maxRequestBytes,
      maxDepth: 8,
      maxTokens: 1_000,
      maxStringLength: 512,
    }),
  );
  if (!parsed.success)
    return { ...candidate, reason: "채택 요청 계약 검증 실패", recipe };
  try {
    const [prepared] = checks.prepareReasoningAdoption(parsed.data, served);
    const { grade, chapter, section } = prepared.unit;
    if (
      prepared.externalId !== candidate.stockId ||
      [grade, chapter, section].join("::") !== candidate.lessonKey
    )
      return {
        ...candidate,
        reason: "보관 식별자 또는 정확한 차시 불일치",
        recipe,
      };
    return { ...candidate, request: parsed.data };
  } catch (cause) {
    return {
      ...candidate,
      reason: "채택 준비 실패",
      details: cause instanceof Error ? cause.message : undefined,
      recipe,
    };
  }
}

async function main() {
  const [destination, representatives, ...sources] = process.argv.slice(2);
  assert(
    destination && representatives && sources.length,
    "Provide output directory, representative manifest and one or more review JSON files.",
  );
  assert(
    !process.env.STUDIO_ENGINE_URL && process.env.VERCEL !== "1",
    "Use the local figure engine for the audit.",
  );
  const original: { requests: { expected: { stockId: string }[] }[] } =
    JSON.parse(await readFile(representatives, "utf8"));
  const representativeIds = new Set(
    original.requests.flatMap(({ expected }) =>
      expected.map(({ stockId }) => stockId),
    ),
  );
  const inputTexts = await Promise.all(
    sources.map((source) => readFile(source, "utf8")),
  );
  const checks = await loadReasoningChecks();
  const families = new Map(
    (await loadStudyFamilies()).map((family) => [family.id, family]),
  );
  const rows = inputTexts.flatMap((input, i) => {
    const batch: { tag?: string; candidates: SourceRow[] } = JSON.parse(input);
    const source = batch.tag ?? basename(dirname(sources[i]));
    return batch.candidates
      .filter((row) => !row.reviewStatus || row.reviewStatus === "pending")
      .map((row) => ({
        id: row.id,
        proof: row.verification ?? row.proof,
        candidate: {
          stockId: row.id,
          source,
          grade: row.grade,
          lessonKey: row.lessonKey,
          difficulty: row.difficulty,
          familyId: row.familyId,
          familyVersion: row.familyVersion,
          caseIndex: row.caseIndex ?? 0,
          contentDigest: row.digest,
          previousRepresentative: representativeIds.has(row.id),
        },
      }));
  });
  assert.equal(
    new Set(rows.map(({ id }) => id)).size,
    rows.length,
    "Duplicate stock IDs in the audit inputs.",
  );
  assert(
    rows.every(({ candidate }) =>
      grades.some((grade) => grade === candidate.grade),
    ),
  );
  const readerFiles = [
    "scripts/qa/written-stock/adoptionAudit.ts",
    "scripts/qa/written-stock/prototypes.ts",
    "scripts/qa/written-stock/thinLessons.ts",
    "scripts/qa/written-stock/additionalThinLessons.ts",
    "src/lib/examStudy/generate.ts",
    "src/lib/examStudy/serve.ts",
    "src/lib/examStudy/adoptReasoningCore.ts",
    "src/contracts/reasoningAdoption.contract.ts",
    "src/lib/examStudy/families/reasoning/concepts.ts",
    "src/lib/examStudy/families/reasoning/adapter.ts",
  ];
  const fingerprint = sha256([
    inputTexts.map(sha256),
    [...representativeIds],
    rows.map(
      ({ candidate }) => families.get(candidate.familyId)?.version ?? null,
    ),
    await Promise.all(
      readerFiles.map(async (path) => sha256(await readFile(path, "utf8"))),
    ),
  ]);
  await mkdir(destination, { recursive: true });
  const packets = [];
  const decisions: RoundDecision[] = [];
  for (const [gradeIndex, grade] of grades.entries()) {
    const local = rows.filter(({ candidate }) => candidate.grade === grade);
    for (let offset = 0; offset < local.length; offset += packetSize) {
      const round = 1 + Math.floor(offset / packetSize);
      const group = local.slice(offset, offset + packetSize);
      const packet = `m${gradeIndex + 1}-${String(round).padStart(2, "0")}.json`;
      const output = resolve(destination, packet);
      let old: { fingerprint: string; decisions: Decision[] } | undefined;
      try {
        old = JSON.parse(await readFile(output, "utf8"));
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
      }
      let results: Decision[];
      if (old) {
        assert.equal(
          old.fingerprint,
          fingerprint,
          `${packet}: use a new directory for changed audit inputs.`,
        );
        assert.deepEqual(
          old.decisions.map(({ stockId }) => stockId),
          group.map(({ id }) => id),
        );
        results = old.decisions;
      } else {
        results = [];
        for (const { candidate, proof } of group)
          results.push(await reproduce(candidate, proof, families, checks));
        await writeArtifact(
          output,
          JSON.stringify(
            { fingerprint, grade, round, decisions: results },
            null,
            2,
          ) + "\n",
        );
        console.log(
          `${packet} ${results.filter((row) => "request" in row).length}/${results.length}`,
        );
      }
      decisions.push(...results.map((row) => ({ ...row, round })));
      packets.push({ packet, grade, round, count: results.length });
    }
  }
  const summary = grades.map((grade) => {
    const local = decisions.filter((row) => row.grade === grade);
    return {
      grade,
      total: local.length,
      reproducible: local.filter((row) => "request" in row).length,
    };
  });
  const reasons: Record<string, number> = {};
  for (const row of decisions)
    if ("reason" in row) reasons[row.reason] = (reasons[row.reason] ?? 0) + 1;
  const index = {
    fingerprint,
    endpoint: {
      method: "POST",
      path: new URL(endpoint).pathname,
      contentType: "application/json",
    },
    summary,
    reasons,
    packets,
    total: decisions.length,
    representativeCount: decisions.filter((row) => row.previousRepresentative)
      .length,
    reproducibleRepresentatives: decisions.filter(
      (row) => row.previousRepresentative && "request" in row,
    ).length,
  };
  await writeArtifact(
    resolve(destination, "INDEX.json"),
    JSON.stringify(index, null, 2) + "\n",
  );
  await writeArtifact(
    resolve(destination, "DECISIONS.ndjson"),
    decisions.map((row) => JSON.stringify(row)).join("\n") + "\n",
  );
  console.log(JSON.stringify({ ...index, packets: packets.length }));
}

main().catch((error: unknown) => {
  console.error(
    error instanceof Error ? error.message : "ADOPTION_AUDIT_FAILED",
  );
  process.exitCode = 1;
});
