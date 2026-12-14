import assert from "node:assert/strict";
import { mkdir, readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { reasoningAdoptionRequestSchema } from "@/contracts/reasoningAdoption.contract";
import { loadReasoningChecks } from "@/lib/examStudy/adoptReasoningCore";
import { verifyDraft } from "@/lib/examStudy/evidence";
import { createReasoningFamily } from "@/lib/examStudy/families/reasoning/adapter";
import { loadReasoningCollections } from "@/lib/examStudy/families/reasoning/collections";
import {
  contentDigest,
  seedFrom,
  stableStringify,
} from "@/lib/examStudy/identity";
import { loadStudyFamilies } from "@/lib/examStudy/runtime";
import { generate } from "@/lib/examStudy/serve";
import { additionalThinLessonTasks } from "./additionalThinLessons";
import { candidateId, editorialSolution } from "./catalog";
import { groupedThinLessonTasks } from "./groupedThinLessons";
import { readObjectiveStock } from "./objectiveStock";
import { prototypes } from "./prototypes";
import { writeArtifact } from "./review";
import { statementKeys } from "./shape";
import { thinLessonTasks } from "./thinLessons";

type BaselineRow = {
  stockId: string;
  familyId: string;
  familyVersion: string;
  lessonKey: string;
  contentDigest: string;
  source: string;
  request?: unknown;
  reason?: string;
};

async function main() {
  const [baseline, objectivePath, folder, followupReview, priorPromotion] =
    process.argv.slice(2);
  assert(
    baseline && objectivePath && folder,
    "Provide 04 decisions, objective questions and an output directory.",
  );
  assert(
    !process.env.STUDIO_ENGINE_URL && process.env.VERCEL !== "1",
    "Use the local renderer.",
  );
  const old = (await readFile(baseline, "utf8"))
    .trim()
    .split("\n")
    .map((line): BaselineRow => JSON.parse(line));
  const byId = new Map(old.map((row) => [row.familyId, row]));
  const families = new Map(
    (await loadStudyFamilies()).map((family) => [family.id, family]),
  );
  const checks = await loadReasoningChecks();
  const { reasoningAuthors } = await loadReasoningCollections();
  const objective = await readObjectiveStock(objectivePath);
  const prior = old.filter((row) => row.request);
  assert.equal(new Set(old.map(({ stockId }) => stockId)).size, old.length);
  for (const row of prior)
    assert.equal(
      families.get(row.familyId)?.version,
      row.familyVersion,
      row.familyId,
    );
  let previousCandidates = old.length;
  let previousReproducible = prior.length;
  if (followupReview) {
    assert(
      priorPromotion,
      "Provide the previous promotion index for follow-up cases.",
    );
    const previous: {
      registration: { familyId: string; familyVersion: string }[];
      cumulativeReproducible: number;
    } = JSON.parse(await readFile(priorPromotion, "utf8"));
    const followed: {
      summary: { previous: number; cumulative: number };
      candidates: {
        id: string;
        familyId: string;
        familyVersion: string;
        lessonKey: string;
        digest: string;
        reviewStatus: string;
      }[];
    } = JSON.parse(await readFile(followupReview, "utf8"));
    assert.equal(followed.summary.previous, old.length);
    assert.equal(
      previous.cumulativeReproducible,
      prior.length + previous.registration.length,
    );
    for (const row of previous.registration)
      assert.equal(families.get(row.familyId)?.version, row.familyVersion);
    for (const row of followed.candidates.filter(
      (row) => row.reviewStatus === "pending",
    )) {
      assert(!byId.has(row.familyId));
      byId.set(row.familyId, {
        ...row,
        stockId: row.id,
        contentDigest: row.digest,
        source: "written-stock-20261214-05",
      });
    }
    previousCandidates = followed.summary.cumulative;
    previousReproducible = previous.cumulativeReproducible;
  }
  const registration = [];
  const requests = [];
  const examples = new Map<
    string,
    { title: string; problem: string; answer: string; solution: string }
  >();
  const path = "/api/problems/reasoning/adopt";
  const selected = followupReview
    ? groupedThinLessonTasks
    : [...prototypes, ...thinLessonTasks, ...additionalThinLessonTasks];
  for (const { author } of selected) {
    const record = byId.get(author.id);
    assert(record && !record.request);
    const original = createReasoningFamily(author);
    const before = original.generate(0, 0);
    assert.equal(candidateId(original, before), record.stockId);
    assert.equal(contentDigest(before), record.contentDigest);
    const familyId = author.id.replace(
      /^reasoning-stock-(m[123])-/,
      "reasoning-$1-stock-",
    );
    const family = families.get(familyId);
    assert(family && family.paramDomain.kind === "finite");
    const registeredAuthor = reasoningAuthors.find(({ id }) => id === familyId);
    assert(registeredAuthor);
    const longFormByParameters = new Map(
      registeredAuthor.cases.map((spec) => [
        stableStringify(spec.parameters),
        spec.branch,
      ]),
    );
    const rotationBranches = [...new Set(longFormByParameters.values())].map(
      (branch) => ({
        branch,
        cases: registeredAuthor.cases.filter((spec) => spec.branch === branch)
          .length,
      }),
    );
    assert(rotationBranches.length >= 2);
    const { size } = family.paramDomain;
    assert(size >= 12);
    const rows = Array.from({ length: size }, (_, index) => {
      const draft = family.generate(0, index);
      const proof = verifyDraft(family, draft);
      assert(
        proof.valid &&
          proof.checks.includes("independent-solution") &&
          proof.checks.includes("native-rubric"),
        familyId,
      );
      assert(!editorialSolution(draft.solution).needsEdit);
      return {
        index,
        draft,
        cross: objective.compare(record.lessonKey, statementKeys(draft)),
      };
    });
    const representatives = rows.filter(
      ({ draft }) => contentDigest(draft) === record.contentDigest,
    );
    assert.equal(representatives.length, 1, familyId);
    const [matched] = representatives;
    assert.deepEqual(
      [
        matched.draft.content,
        matched.draft.answer,
        matched.draft.solution,
        matched.draft.rubric,
        matched.draft.parameters,
      ],
      [
        before.content,
        before.answer,
        before.solution,
        before.rubric,
        before.parameters,
      ],
    );
    assert.deepEqual(matched.cross.matches, [], familyId);
    if (!examples.has(author.grade)) {
      const reviewedBranch = longFormByParameters.get(
        stableStringify(matched.draft.parameters),
      );
      const example = rows.find(
        ({ draft }) =>
          longFormByParameters.get(stableStringify(draft.parameters)) !==
          reviewedBranch,
      );
      assert(example);
      examples.set(author.grade, {
        title: family.title,
        problem: example.draft.content,
        answer: example.draft.answer,
        solution: editorialSolution(example.draft.solution).solution,
      });
    }
    const seed =
      (matched.index +
        size -
        (seedFrom(`${family.id}@${family.version}`) % size)) %
      size;
    const served = await generate(new Request(`http://localhost${path}`), {
      course: family.course,
      count: 1,
      seed,
      familyIds: [family.id],
      format: "서술형",
      maxPerFamily: 1,
      difficulty: "심화하",
    });
    assert.equal(served.status, "complete");
    const [item] = served.questions;
    assert.equal(item.contentDigest, record.contentDigest);
    const request = reasoningAdoptionRequestSchema.parse({
      recipe: served.recipe,
      expectedDigest: served.digest,
      itemIds: [item.id],
    });
    const [saved] = checks.prepareReasoningAdoption(request, served);
    assert.equal(
      [saved.unit.grade, saved.unit.chapter, saved.unit.section].join("::"),
      record.lessonKey,
    );
    assert.equal(saved.externalId, candidateId(family, item));
    assert.notEqual(saved.externalId, record.stockId);
    const expected = {
      stockId: saved.externalId,
      lessonKey: record.lessonKey,
      contentDigest: item.contentDigest,
      difficulty: item.difficulty,
    };
    requests.push({ grade: saved.unit.grade, request, expected: [expected] });
    registration.push({
      previousStockId: record.stockId,
      previousSource: record.source,
      familyId,
      familyVersion: family.version,
      ...expected,
      rotationCases: size,
      rotationBranches,
      previousCaseIndex: matched.index,
      objectiveCompared: matched.cross.compared,
      rotationObjectiveComparisons: rows.reduce(
        (sum, row) => sum + row.cross.compared,
        0,
      ),
      rotationObjectiveSignals: rows.flatMap(({ index, cross }) =>
        cross.matches.map((match) => ({ caseIndex: index, ...match })),
      ),
    });
  }
  assert.equal(
    new Set(registration.map((row) => row.stockId)).size,
    registration.length,
  );
  const excluded = old.filter(
    (row) => row.reason === "기존 채택 등록부 대상 밖",
  );
  for (const row of excluded) {
    const family = families.get(row.familyId);
    assert(
      family &&
        family.version === row.familyVersion &&
        family.practiceGroup !== "reasoning",
    );
  }
  const report = {
    previousCandidates,
    previousReproducible,
    newlyReproducible: registration.length,
    cumulativeReproducible: previousReproducible + registration.length,
    objectiveCandidates: objective.count,
    objectiveFingerprint: objective.fingerprint,
    previousProofReused: previousReproducible,
    outsideRegistry: excluded.map(({ familyId, reason }) => ({
      familyId,
      reason,
    })),
    registration,
  };
  await mkdir(folder, { recursive: true });
  await writeArtifact(
    resolve(folder, "PROMOTION-MANIFEST.json"),
    JSON.stringify(
      {
        endpoint: { method: "POST", path, contentType: "application/json" },
        requests,
      },
      null,
      2,
    ) + "\n",
  );
  const preview = [
    "# 등록한 심화하 문형의 로테이션 예시",
    "",
    "아래는 학년별로 한 문형에서 기존 검토 사례와 다른 풀이 갈래를 골라 보여 준 것이다.",
  ];
  for (const [grade, example] of examples)
    preview.push(
      "",
      `## ${grade} · ${example.title}`,
      "",
      example.problem,
      "",
      "**정답**",
      "",
      example.answer,
      "",
      "**풀이**",
      "",
      example.solution,
    );
  preview.push(
    "",
    "## 문형별 풀이 갈래",
    "",
    "| 차시 | 문형 | 풀이 갈래 |",
    "| --- | --- | --- |",
    ...registration.map(
      ({ lessonKey, familyId, rotationBranches }) =>
        `| ${lessonKey.replaceAll("::", " · ")} | \`${familyId}\` | ${rotationBranches.map(({ branch, cases }) => `${branch} ${cases}개`).join(" · ")} |`,
    ),
  );
  await writeArtifact(
    resolve(folder, "PROMOTION-EXAMPLES.md"),
    preview.join("\n") + "\n",
  );
  await writeArtifact(
    resolve(folder, "PROMOTION-INDEX.json"),
    JSON.stringify(report, null, 2) + "\n",
  );
  console.log(JSON.stringify({ ...report, registration: registration.length }));
}

main().catch((error: unknown) => {
  console.error(
    error instanceof Error ? error.message : "STOCK_PROMOTION_FAILED",
  );
  process.exitCode = 1;
});
