import assert from "node:assert/strict";
import { mkdir, readFile } from "node:fs/promises";
import { resolve } from "node:path";
import type { ExamStudyFamily } from "@/contracts/examStudy.contract";
import { reasoningAdoptionRequestSchema } from "@/contracts/reasoningAdoption.contract";
import { loadReasoningChecks } from "@/lib/examStudy/adoptReasoningCore";
import { verifyDraft } from "@/lib/examStudy/evidence";
import { createReasoningFamily } from "@/lib/examStudy/families/reasoning/adapter";
import { loadReasoningCollections } from "@/lib/examStudy/families/reasoning/collections";
import type { ReasoningFamily } from "@/lib/examStudy/families/reasoning/types";
import {
  contentDigest,
  seedFrom,
  sha256,
  stableStringify,
} from "@/lib/examStudy/identity";
import { generate } from "@/lib/examStudy/serve";
import { branchReview06 } from "./branchReview06";
import {
  candidateId,
  editorialSolution,
  grades,
  lessons,
  lessonTerms,
} from "./catalog";
import { nearPythagoras } from "./nearPythagoras";
import { readObjectiveStock } from "./objectiveStock";
import { writeArtifact } from "./review";
import { matchesTaskShape, possibleRepeat, statementKeys } from "./shape";
import { thinSolidsAndTheorem } from "./thinSolidsAndTheorem";

const report05 = "docs/reports/written-stock-20261214-05";
const endpoint = {
  method: "POST",
  path: "/api/problems/reasoning/adopt",
  contentType: "application/json",
};
const requestUrl = `http://localhost${endpoint.path}`;

type Statement = {
  id: string;
  lessonKey: string;
  difficulty: string;
  content: string;
  figureSvg?: string | null;
  reviewStatus?: string;
};
type Mapping = {
  previousStockId: string;
  stockId: string;
  familyId: string;
  familyVersion: string;
  lessonKey: string;
  contentDigest: string;
  previousCaseIndex: number;
};
type Probe = ReturnType<typeof proposal>;

function proposal(
  family: ExamStudyFamily,
  author: ReasoningFamily,
  caseIndex: number,
  lessonKey: string,
  spec: {
    shape: ProbeShape["shape"];
    cues: ProbeShape["cues"];
    distinction: string;
    hold?: string;
  },
  source: "engine-branch" | "new-draft",
  branch?: string,
) {
  const draft = family.generate(0, caseIndex);
  const proof = verifyDraft(family, draft);
  assert(
    proof.valid &&
      proof.checks.includes("independent-solution") &&
      proof.checks.includes("native-rubric"),
    `${family.id}: ${proof.errors.join(", ")}`,
  );
  const print = editorialSolution(draft.solution);
  assert(!print.needsEdit && draft.rubric?.revision === 2, family.id);
  assert(author.methodEvidence, family.id);
  const independentFacts = author.methodEvidence(draft.content);
  assert(
    matchesTaskShape(spec.cues, draft.content),
    `${family.id}: 비교 단서 불일치`,
  );
  return {
    family,
    caseIndex,
    lessonKey,
    source,
    branch,
    draft,
    proof,
    independentFacts,
    print: print.solution,
    keys: statementKeys(draft),
    id: candidateId(family, draft),
    ...spec,
  };
}
type ProbeShape = ReturnType<typeof import("./reviewDraft").reviewDraft>;

async function main() {
  const [folder, base02, stage03, objectivePath] = process.argv.slice(2);
  assert(
    folder && base02 && stage03 && objectivePath,
    "Provide output, 02 batch.json, 03 THIN-LESSONS.json and objective questions.json.",
  );
  assert(
    !process.env.STUDIO_ENGINE_URL && process.env.VERCEL !== "1",
    "Use the local figure engine.",
  );
  await mkdir(folder, { recursive: true });
  const paths = [
    base02,
    stage03,
    "docs/reports/written-stock-20261214-04/THIN-LESSONS.json",
    resolve(report05, "THIN-LESSONS.json"),
  ];
  const settled = (
    await Promise.all(
      paths.map(async (file) => {
        const input: { candidates: Statement[] } = JSON.parse(
          await readFile(file, "utf8"),
        );
        return input.candidates.filter(
          (row) => !row.reviewStatus || row.reviewStatus === "pending",
        );
      }),
    )
  ).flat();
  assert.equal(new Set(settled.map(({ id }) => id)).size, settled.length);
  const prior: { cumulativeReproducible: number; registration: Mapping[] } =
    JSON.parse(
      await readFile(resolve(report05, "PROMOTION-INDEX.json"), "utf8"),
    );
  const cellInput: {
    cells: {
      lessonKey: string;
      difficulty: string;
      distinctBank: number;
      cumulative: number;
      remaining: number;
    }[];
  } = JSON.parse(await readFile(resolve(report05, "DEFICITS.json"), "utf8"));
  assert.equal(
    cellInput.cells.reduce((s, row) => s + row.cumulative, 0),
    settled.length,
  );
  const promotion06: {
    previousCandidates: number;
    cumulativeReproducible: number;
    newlyReproducible: number;
    registration: Mapping[];
  } = JSON.parse(
    await readFile(resolve(folder, "PROMOTION-INDEX.json"), "utf8"),
  );
  assert.equal(promotion06.previousCandidates, settled.length);
  const objective = await readObjectiveStock(objectivePath);
  const { reasoningAuthors, REASONING_STUDY_FAMILIES } =
    await loadReasoningCollections();
  const checks = await loadReasoningChecks();
  const families = new Map(
    REASONING_STUDY_FAMILIES.map((family) => [family.id, family]),
  );
  const proposed: Probe[] = [];
  for (const mapping of prior.registration) {
    const family = families.get(mapping.familyId);
    const author = reasoningAuthors.find(({ id }) => id === mapping.familyId);
    assert(
      family &&
        author &&
        family.paramDomain.kind === "finite" &&
        family.version === mapping.familyVersion,
    );
    const first = family.generate(0, mapping.previousCaseIndex);
    assert.equal(contentDigest(first), mapping.contentDigest);
    const initial = author.cases.find(
      (c) =>
        stableStringify(c.parameters) === stableStringify(first.parameters),
    );
    assert(initial);
    const alternate = author.cases.find((c) => c.branch !== initial.branch);
    assert(alternate);
    const index = family.paramDomain
      .enumerate()
      .findIndex(
        (p) => stableStringify(p) === stableStringify(alternate.parameters),
      );
    assert(index >= 0);
    const meta = branchReview06[family.id];
    assert(meta, family.id);
    proposed.push(
      proposal(
        family,
        author,
        index,
        mapping.lessonKey,
        meta,
        "engine-branch",
        alternate.branch,
      ),
    );
  }
  for (const input of [...nearPythagoras, ...thinSolidsAndTheorem]) {
    const { author, anchors, ...spec } = input;
    const lessonKey = lessons.find(
      (key) =>
        key.startsWith(author.grade + "::") &&
        key.endsWith("::" + author.section),
    );
    assert(
      lessonKey &&
        anchors.every((id) =>
          lessonTerms(lessonKey).some((term) => term.id === id),
        ),
      author.id,
    );
    proposed.push(
      proposal(
        createReasoningFamily(author),
        author,
        0,
        lessonKey,
        spec,
        "new-draft",
      ),
    );
  }
  assert.equal(new Set(proposed.map((row) => row.id)).size, proposed.length);
  const { readBank } = await import("./bank");
  const { safeCode } = await import("../../db/problem-actual-format");
  const banks: Awaited<ReturnType<typeof readBank>>[] = [];
  for (const grade of grades) {
    const local = proposed.filter(({ family }) => family.course === grade);
    const fingerprint = sha256(
      local.map(({ id, draft, cues }) => [
        id,
        contentDigest(draft),
        cues.map((axis) => axis.map((cue) => cue.source)),
      ]),
    );
    const file = resolve(folder, `BANK-M${grade.at(-1)}.json`);
    const cache = await readFile(file, "utf8").catch(
      (error: NodeJS.ErrnoException) => {
        if (error.code !== "ENOENT") throw error;
        return null;
      },
    );
    if (cache) {
      const checkpoint: {
        fingerprint: string;
        bank: Awaited<ReturnType<typeof readBank>>;
      } = JSON.parse(cache);
      if (checkpoint.fingerprint === fingerprint) {
        banks.push(checkpoint.bank);
        continue;
      }
    }
    const bank = await readBank(
      [...new Set(local.map(({ lessonKey }) => lessonKey))],
      local,
    ).catch((error: unknown) => {
      throw Error(safeCode(error));
    });
    await writeArtifact(
      file,
      JSON.stringify({ grade, fingerprint, bank }, null, 2) + "\n",
    );
    banks.push(bank);
  }
  const bankById = new Map(
    banks.flatMap((b) => b.comparisons).map((row) => [row.id, row]),
  );
  const matches = Map.groupBy(
    settled.map((row) => ({ ...row, keys: statementKeys(row) })),
    (x) => x.lessonKey,
  );
  const cellsByKey = new Map(
    cellInput.cells.map((row) => [`${row.lessonKey}::${row.difficulty}`, row]),
  );
  const observedByKey = new Map(
    banks
      .flatMap((b) => b.cells)
      .map((row) => [`${row.lessonKey}::${row.difficulty}`, row.distinctBank]),
  );
  const accepted: Probe[] = [];
  const requests = [];
  const decisions = [];
  for (const p of proposed) {
    const { id, source, lessonKey, draft, keys, cues } = p;
    const earlier = matches.get(lessonKey) ?? [];
    const bank = bankById.get(id);
    assert(bank);
    const objectiveCheck = objective.compare(lessonKey, keys);
    const written = earlier.flatMap((row) => {
      const signal =
        possibleRepeat(keys, row.keys) ??
        (matchesTaskShape(cues, row.content) ? "three-axis-review" : null);
      return signal ? [{ id: row.id, signal }] : [];
    });
    const peer = accepted
      .filter((row) => row.lessonKey === lessonKey)
      .flatMap((row) => {
        const signal =
          possibleRepeat(keys, row.keys) ??
          (matchesTaskShape(cues, row.draft.content) ||
          matchesTaskShape(row.cues, draft.content)
            ? "three-axis-review"
            : null);
        return signal ? [{ id: row.id, signal }] : [];
      });
    const ck = `${lessonKey}::${draft.difficulty}`;
    const cell = cellsByKey.get(ck);
    assert(cell);
    const bankCount = observedByKey.get(ck) ?? cell.distinctBank;
    const acceptedHere = accepted.filter(
      (row) =>
        row.lessonKey === lessonKey &&
        row.draft.difficulty === draft.difficulty,
    ).length;
    const hold =
      p.hold ??
      (written.length
        ? "이전 서술형과 구조·표현 검토 신호"
        : objectiveCheck.matches.length
          ? "객관식 후보와 검토 신호"
          : peer.length
            ? "이번 채택 후보와 검토 신호"
            : bank.numericStem || bank.wording || bank.diagram || bank.taskShape
              ? "운영 은행과 검토 신호"
              : bankCount + cell.cumulative + acceptedHere >= 10
                ? "차시·난도 목표 충족"
                : undefined);
    if (!hold) {
      accepted.push(p);
      if (source === "engine-branch") {
        const { family, caseIndex } = p;
        assert(family.paramDomain.kind === "finite");
        const { size } = family.paramDomain;
        const seed =
          (caseIndex +
            size -
            (seedFrom(`${family.id}@${family.version}`) % size)) %
          size;
        const live = await generate(new Request(requestUrl), {
          course: family.course,
          seed,
          count: 1,
          familyIds: [family.id],
          format: "서술형",
          maxPerFamily: 1,
          difficulty: "심화하",
        });
        assert.equal(live.status, "complete");
        const [item] = live.questions;
        assert.equal(contentDigest(draft), item.contentDigest);
        const request = reasoningAdoptionRequestSchema.parse({
          recipe: live.recipe,
          expectedDigest: live.digest,
          itemIds: [item.id],
        });
        const [saved] = checks.prepareReasoningAdoption(request, live);
        assert.equal(saved.externalId, id);
        assert.equal(
          [saved.unit.grade, saved.unit.chapter, saved.unit.section].join("::"),
          lessonKey,
        );
        requests.push({
          grade: saved.unit.grade,
          request,
          expected: [
            {
              stockId: id,
              lessonKey,
              contentDigest: item.contentDigest,
              difficulty: item.difficulty,
            },
          ],
        });
      }
    }
    decisions.push({
      id,
      source,
      grade: p.family.course,
      lessonKey,
      title: p.family.title,
      familyId: p.family.id,
      familyVersion: p.family.version,
      caseIndex: p.caseIndex,
      digest: contentDigest(draft),
      difficulty: draft.difficulty,
      branch: p.branch,
      shape: p.shape,
      distinction: p.distinction,
      proof: p.proof,
      independentFacts: p.independentFacts,
      bank,
      writtenCompared: earlier.length,
      written,
      objectiveCheck,
      peer,
      reviewStatus: hold ? "held" : "pending",
      reason: hold,
      content: draft.content,
      answer: draft.answer,
      solution: p.print,
      rubric: draft.rubric!,
    });
  }
  const cells = cellInput.cells.map((row) => {
    const bank =
      observedByKey.get(`${row.lessonKey}::${row.difficulty}`) ??
      row.distinctBank;
    const added = accepted.filter(
      (p) =>
        p.lessonKey === row.lessonKey && p.draft.difficulty === row.difficulty,
    ).length;
    const after = row.cumulative + added;
    return {
      lessonKey: row.lessonKey,
      difficulty: row.difficulty,
      distinctBank: bank,
      previous: row.cumulative,
      added,
      cumulative: after,
      priorRemaining: row.remaining,
      remaining: Math.max(0, 10 - bank - after),
    };
  });
  const summary = {
    previous: settled.length,
    cumulative: settled.length + accepted.length,
    previousReproducible: prior.cumulativeReproducible,
    reproducible: promotion06.cumulativeReproducible + requests.length,
    promoted: promotion06.newlyReproducible,
    branchAdded: requests.length,
    newAdded: accepted.length - requests.length,
    priorRemaining: cellInput.cells.reduce((n, row) => n + row.remaining, 0),
    remaining: cells.reduce((n, row) => n + row.remaining, 0),
    targetMet: cells.filter((row) => row.remaining === 0).length,
    notMet: cells.filter((row) => row.remaining > 0).length,
    candidateCells: cells.filter((row) => row.cumulative > 0).length,
    objectiveCandidates: objective.count,
    objectiveFingerprint: objective.fingerprint,
  };
  const adoption = { endpoint, requests };
  await writeArtifact(
    resolve(folder, "BRANCH-MANIFEST.json"),
    JSON.stringify(adoption, null, 2) + "\n",
  );
  await writeArtifact(
    resolve(folder, "STOCK-REVIEW.json"),
    JSON.stringify(
      {
        summary,
        bankObservedAt: banks.map((b) => b.observedAt),
        candidates: decisions,
      },
      null,
      2,
    ) + "\n",
  );
  await writeArtifact(
    resolve(folder, "DEFICITS.json"),
    `{\n  "cells": [\n${cells.map((row) => "    " + JSON.stringify(row)).join(",\n")}\n  ]\n}\n`,
  );
  const print = [
    "# 심화하 06 문항 검토",
    "",
    "기존 문형에서는 수치만 바꾼 사례를 빼고 원본과 풀이 갈래가 다른 후보만 비교했다. 출제 가능 은행 조회는 학년별 읽기 전용으로 진행했다.",
  ];
  for (const row of decisions) {
    print.push(
      "",
      `## ${row.grade} · ${row.title}`,
      "",
      `${row.lessonKey} · ${row.reviewStatus === "pending" ? "검토 후보에 추가" : "보류"}`,
      "",
      row.content,
      "",
      "**정답**",
      "",
      row.answer,
      "",
      "**풀이**",
      "",
      row.solution,
      "",
      `**채점표 · ${row.rubric.totalPoints}점**`,
      "",
    );
    for (const criterion of row.rubric.criteria) {
      print.push(`- ${criterion.points}점 · ${criterion.expected}`);
      if ("scoring" in criterion)
        for (const part of criterion.scoring.partial)
          print.push(`  - ${part.points}점 · ${part.condition}`);
    }
    print.push(
      "",
      "**조건·구하는 값·판단**",
      "",
      `- ${row.shape.givens}`,
      `- ${row.shape.unknown}`,
      `- ${row.shape.reasoning}`,
      "",
      row.distinction,
      "",
      "**독립 검산의 중간 근거**",
      "",
      ...row.independentFacts.map(
        (facts, index) =>
          `- 풀이 근거 ${index + 1} · ${facts.map((fact) => `\`${fact}\``).join(" · ")}`,
      ),
      "",
      `은행 ${row.bank.scanned}회, 이전 서술형 ${row.writtenCompared}회, 객관식 ${row.objectiveCheck.compared}회 대조.`,
      ...(row.reason ? ["", `보류 근거 · ${row.reason}`] : []),
    );
  }
  await writeArtifact(
    resolve(folder, "STOCK-REVIEW.md"),
    print.join("\n") + "\n",
  );
  console.log(JSON.stringify(summary));
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : "STOCK_06_FAILED");
  process.exitCode = 1;
});
