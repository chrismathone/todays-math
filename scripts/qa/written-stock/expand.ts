import assert from "node:assert/strict";
import { mkdir, readFile } from "node:fs/promises";
import { resolve } from "node:path";
import type {
  ExamStudyDraft,
  ExamStudyVerification,
} from "@/contracts/examStudy.contract";
import { contentDigest, sha256 } from "@/lib/examStudy/identity";
import { checkStudyGrid } from "@/lib/examStudy/studyGrid";
import { renderFigureSpec } from "@/lib/figure/renderFigureSpec";
import type { BankProbe, readBank } from "./bank";
import {
  collectCatalog,
  editorialSolution,
  grades,
  lessons,
  tiers,
  type GeneratedCandidate,
} from "./catalog";
import { gapDirections } from "./gaps";
import { matchesTaskShape, possibleRepeat, statementKeys } from "./shape";
import { fixPreviousReview, writeArtifact, writeReview } from "./review";

type PreviousCandidate = ExamStudyDraft & {
  id: string;
  ref: string;
  familyId: string;
  familyVersion: string;
  caseIndex: number;
  lessonKey: string;
  grade: string;
  format: "descriptive";
  reviewStatus: "pending";
  digest: string;
  figureSvg: string | null;
  verification: ExamStudyVerification & { independentCheck?: string };
  stockSource?: "prototype";
};
type PrototypeRow = Omit<
  PreviousCandidate,
  | "questionType"
  | "caseIndex"
  | "ref"
  | "format"
  | "figureSpec"
  | "figureSvg"
  | "verification"
  | "reviewStatus"
> & {
  reviewStatus: "pending" | "duplicate-review";
  proof: ExamStudyVerification;
};
type EarlierCue = {
  ref: string;
  familyId: string;
  bankCues: [string[], string[], string[]];
};

const goal = 10;
const scopeVersion = 2;
const additionalRoles: Readonly<
  Record<string, Readonly<Record<number, string>>>
> = {
  "reasoning-m2-context-distance-log": {
    0: "첫 기록과 끝 기록의 합과 차로 양쪽을 복원한다.",
    1: "첫 기록과 끝 기록의 합과 배수 관계를 연립해 양쪽을 복원한다.",
    2: "끝 두 기록의 합이 주어진다. 끝 기록 하나를 바로 구하지 않고 기록 사이 차이를 복원한다.",
    3: "출발 순간을 포함하며 양 끝의 합 대신 가운데 기록과 홀수 개라는 조건을 사용한다.",
  },
};

async function json<T>(path: string): Promise<T> {
  return JSON.parse(await readFile(path, "utf8"));
}

async function main() {
  const [mode, target, parent] = process.argv.slice(2);
  if ((mode !== "bank" && mode !== "review") || !target || !parent)
    throw Error(
      "Use expand.ts bank|review <tagged-output-dir> <previous-batch-dir>",
    );
  const folder = resolve(target);
  const previous = resolve(parent);
  assert.notEqual(folder, previous);
  await mkdir(folder, { recursive: true });
  const file = (name: string) => resolve(folder, name);
  const previousBatch = await json<{
    tag: string;
    candidates: PreviousCandidate[];
    decisions: { ref: string; status: string }[];
    protectedCues?: EarlierCue[];
  }>(resolve(previous, "batch.json"));
  const pinned = previousBatch.candidates;
  const pinnedIds = new Set(pinned.map((candidate) => candidate.id));
  assert.equal(pinnedIds.size, pinned.length);
  assert(pinned.every((candidate) => candidate.reviewStatus === "pending"));
  const protectedCues =
    previousBatch.protectedCues ??
    (
      await json<{ entries: EarlierCue[] }>(resolve(previous, "plan.json"))
    ).entries.filter((entry) =>
      previousBatch.decisions.some(
        (decision) =>
          decision.ref === entry.ref && decision.status === "bank-borderline",
      ),
    );

  const {
    catalog,
    candidates,
    points,
    fingerprint: catalogHash,
  } = collectCatalog();
  const bankProbes: BankProbe[] = candidates.map(
    ({ id, lessonKey, keys, family, draft }) => {
      const earlier = protectedCues.find(
        (entry) => family.id === entry.familyId,
      );
      if (!earlier) return { id, lessonKey, keys };
      const compile = (axis: string[]) =>
        axis.map((pattern) => new RegExp(pattern, "u"));
      const [given, unknown, reasoning] = earlier.bankCues.map(compile);
      const cues = [given, unknown, reasoning] as const;
      return {
        id,
        lessonKey,
        keys,
        ...(matchesTaskShape(cues, draft.content) ? { cues } : {}),
      };
    },
  );
  const fingerprint = sha256([
    scopeVersion,
    catalogHash,
    lessons,
    protectedCues,
  ]);
  const bankPath = file("bank-evidence.json");
  if (mode === "bank") {
    const { readBank } = await import("./bank");
    const { safeCode } = await import("../../db/problem-actual-format");
    try {
      const result = await readBank(lessons, bankProbes);
      await writeArtifact(
        bankPath,
        JSON.stringify({ fingerprint, ...result }) + "\n",
      );
    } catch (error) {
      throw Error(safeCode(error));
    }
    return;
  }

  const bank = await json<
    Awaited<ReturnType<typeof readBank>> & { fingerprint: string }
  >(bankPath);
  assert.equal(
    bank.fingerprint,
    fingerprint,
    "Refresh read-only evidence for the current catalog.",
  );
  assert.equal(bank.cells.length, lessons.length * tiers.length);
  assert.equal(bank.comparisons.length, candidates.length);
  const comparison = new Map(
    bank.comparisons.map((result) => [result.id, result]),
  );
  const cells = bank.cells.map((cell) => ({
    ...cell,
    previous: 0,
    added: 0,
    prototypes: 0,
  }));
  const byCell = new Map(
    cells.map((cell) => [`${cell.lessonKey}::${cell.difficulty}`, cell]),
  );
  const picked: PreviousCandidate[] = pinned.map((candidate) => ({
    ...candidate,
    solution: editorialSolution(candidate.solution).solution,
  }));
  const accepted: {
    row: PreviousCandidate;
    keys: ReturnType<typeof statementKeys>;
    role?: string;
  }[] = picked.map((row) => ({
    row,
    keys: statementKeys(row),
    role: additionalRoles[row.familyId]?.[row.caseIndex],
  }));
  for (const row of picked) {
    const cell = byCell.get(`${row.lessonKey}::${row.difficulty}`);
    assert(cell, row.lessonKey);
    cell.previous++;
  }
  const decisions: {
    id: string;
    familyId: string;
    caseIndex: number;
    lessonKey: string;
    difficulty: string;
    status: string;
    against?: string;
    distinction?: string;
  }[] = [];
  const ordered = [...candidates].sort(
    (a, b) =>
      tiers.indexOf(a.difficulty) - tiers.indexOf(b.difficulty) ||
      a.lessonKey.localeCompare(b.lessonKey, "ko") ||
      a.family.id.localeCompare(b.family.id) ||
      a.index - b.index,
  );

  for (const item of ordered) {
    const { family, lessonKey, difficulty, id, index, keys } = item;
    const base = {
      id,
      familyId: family.id,
      caseIndex: index,
      lessonKey,
      difficulty,
    };
    const cell = byCell.get(`${lessonKey}::${difficulty}`)!;
    const seen = comparison.get(id);
    assert(seen, id);
    const role = additionalRoles[family.id]?.[index];
    const local = accepted.filter((x) => x.row.lessonKey === lessonKey);
    const match = local.find((other) => {
      const repeated = possibleRepeat(keys, other.keys);
      if (
        role &&
        other.role &&
        role !== other.role &&
        other.row.familyId === family.id
      )
        return repeated === "numeric-stem" || repeated === "diagram-review";
      return repeated !== null;
    });
    const sameFamily = local.find(
      (other) =>
        other.row.familyId === family.id &&
        (!role || !other.role || role === other.role),
    );
    const status = pinnedIds.has(id)
      ? "previous"
      : seen.numericStem
        ? "bank-numeric-repeat"
        : seen.wording || seen.diagram || seen.taskShape
          ? "bank-borderline"
          : match
            ? possibleRepeat(keys, match.keys) === "numeric-stem"
              ? "batch-numeric-repeat"
              : "batch-borderline"
            : sameFamily
              ? "family-role-unconfirmed"
              : cell.distinctBank + cell.previous + cell.added >= goal
                ? "cell-filled"
                : "kept-for-review";
    if (status !== "kept-for-review") {
      decisions.push({
        ...base,
        status,
        against: (match ?? sameFamily)?.row.id,
      });
      continue;
    }
    const row = await prepare(item);
    if (!row) {
      decisions.push({ ...base, status: "figure-review" });
      continue;
    }
    picked.push(row);
    cell.added++;
    accepted.push({ row, keys, role });
    decisions.push({ ...base, status, distinction: role });
  }
  const prototypes = await json<{ candidates: PrototypeRow[] }>(
    file("PROTOTYPES.json"),
  ).catch((error: NodeJS.ErrnoException) => {
    if (error.code === "ENOENT") return { candidates: [] };
    throw error;
  });
  for (const item of prototypes.candidates) {
    if (
      item.reviewStatus !== "pending" ||
      picked.some((row) => row.id === item.id)
    )
      continue;
    const cell = byCell.get(`${item.lessonKey}::${item.difficulty}`)!;
    if (cell.distinctBank + cell.previous + cell.added >= goal) continue;
    const keys = statementKeys(item);
    if (
      accepted.some(
        ({ row, keys: other }) =>
          row.lessonKey === item.lessonKey && possibleRepeat(keys, other),
      )
    )
      continue;
    const {
      id,
      content,
      answer,
      solution,
      rubric,
      parameters,
      difficultyBasis,
      difficulty,
      familyId,
      familyVersion,
      lessonKey,
      grade,
      digest,
      proof,
    } = item;
    const row: PreviousCandidate = {
      id,
      content,
      answer,
      solution,
      rubric,
      parameters,
      difficultyBasis,
      difficulty,
      familyId,
      familyVersion,
      lessonKey,
      grade,
      digest,
      verification: proof,
      questionType: "서술형",
      ref: familyId,
      caseIndex: 0,
      format: "descriptive",
      figureSpec: null,
      figureSvg: null,
      reviewStatus: "pending",
      stockSource: "prototype",
    };
    assert.equal(contentDigest(row), row.digest);
    assert(
      proof.valid &&
        proof.checks.includes("independent-solution") &&
        proof.checks.includes("native-rubric"),
    );
    picked.push(row);
    cell.added++;
    cell.prototypes++;
    accepted.push({ row, keys, role: undefined });
    decisions.push({
      id,
      familyId,
      caseIndex: 0,
      lessonKey,
      difficulty,
      status: "prototype-kept-for-review",
    });
  }
  assert.equal(new Set(picked.map((row) => row.id)).size, picked.length);
  const totals = (
    rows: readonly {
      before: number;
      previous: number;
      added: number;
      prototypes: number;
      remaining: number;
    }[],
  ) =>
    rows.reduce<{
      before: number;
      previous: number;
      added: number;
      prototypes: number;
      secured: number;
      remaining: number;
    }>(
      (sum, row) => ({
        before: sum.before + row.before,
        previous: sum.previous + row.previous,
        added: sum.added + row.added,
        prototypes: sum.prototypes + row.prototypes,
        secured: sum.secured + row.previous + row.added,
        remaining: sum.remaining + row.remaining,
      }),
      {
        before: 0,
        previous: 0,
        added: 0,
        prototypes: 0,
        secured: 0,
        remaining: 0,
      },
    );
  const deficits = cells.map((cell) => {
    const secured = cell.previous + cell.added;
    const remaining = Math.max(0, goal - cell.distinctBank - secured);
    const local = catalog.filter(
      (family) =>
        family.lessonKey === cell.lessonKey &&
        family.tiers.includes(cell.difficulty),
    );
    return {
      ...cell,
      secured,
      before: Math.max(0, goal - cell.distinctBank),
      remaining,
      generatorFamilies: local.length,
      nextShapes: gapDirections(
        cell.lessonKey,
        cell.difficulty,
        local.map((family) => family.title),
        remaining,
        cell.prototypes,
      ),
    };
  });
  const summary = grades.flatMap((grade) =>
    tiers.map((difficulty) => {
      const group = deficits.filter(
        (cell) =>
          cell.lessonKey.startsWith(grade + "::") &&
          cell.difficulty === difficulty,
      );
      return { grade, difficulty, cells: group.length, ...totals(group) };
    }),
  );
  const report = {
    tag: folder.split("/").at(-1)!,
    previousTag: previousBatch.tag,
    protectedCues,
    fingerprint,
    moduleVersion: scopeVersion,
    bankObservedAt: bank.observedAt,
    eligibleStatements: bank.eligibleStatements,
    unclassified: bank.unclassified,
    generatorFamilies: catalog.length,
    casesAttempted: points,
    representativeCases: candidates.length,
    totals: totals(deficits),
    summary,
    deficits,
    decisions,
    previousRechecks: pinned.flatMap((row) => {
      const hit = comparison.get(row.id);
      return hit &&
        (hit.numericStem || hit.wording || hit.diagram || hit.taskShape)
        ? [
            {
              ref: row.ref,
              ...hit,
              note:
                row.ref === "m1-bore" &&
                hit.taskShape === 1 &&
                !hit.numericStem &&
                !hit.wording &&
                !hit.diagram
                  ? "은행 행은 관통한 기둥의 두 양을 묻는다. 검토 후보는 부피와 함께 전후 겉넓이의 부호와 일반 명제의 성립 여부를 묻는다."
                  : undefined,
            },
          ]
        : [];
    }),
    inspection: catalog.map(({ options, ...family }) => ({
      ...family,
      representatives: options.length,
    })),
    candidates: picked,
  };
  await writeArtifact(file("batch.json"), JSON.stringify(report) + "\n");
  const csv = [
    [
      "차시 키",
      "난도",
      "운영 서술형",
      "운영 부족",
      "이전 확보",
      "이번 순증",
      "순증 중 새 문형",
      "누적 확보",
      "검수 후 부족",
    ],
    ...deficits.map((cell) => [
      cell.lessonKey,
      cell.difficulty,
      cell.distinctBank,
      cell.before,
      cell.previous,
      cell.added,
      cell.prototypes,
      cell.secured,
      cell.remaining,
    ]),
  ].map((row) =>
    row.map((value) => `"${String(value).replaceAll('"', '""')}"`).join(","),
  );
  await writeArtifact(
    file("DEFICITS.csv"),
    "\uFEFF" + csv.join("\r\n") + "\r\n",
  );
  await writeReview(folder, report);
  await fixPreviousReview(previous);
  console.log(
    JSON.stringify({
      families: report.generatorFamilies,
      cases: points,
      ...report.totals,
    }),
  );
}

async function prepare(
  item: GeneratedCandidate,
): Promise<PreviousCandidate | null> {
  const { family, draft, id, index, lessonKey, proof } = item;
  let figureSvg = null;
  if (draft.figureSpec) {
    const rendered = await renderFigureSpec(draft.figureSpec, { strict: true });
    if (
      !rendered.ok ||
      rendered.droppedDimensions?.length ||
      checkStudyGrid(draft.figureSpec, rendered.svg) === false
    )
      return null;
    figureSvg = rendered.svg;
  }
  return {
    ...draft,
    id,
    ref: `${family.id}:${index}`,
    caseIndex: index,
    familyId: family.id,
    familyVersion: family.version,
    lessonKey,
    grade: family.course,
    format: "descriptive",
    reviewStatus: "pending",
    digest: contentDigest(draft),
    figureSvg,
    solution: editorialSolution(draft.solution).solution,
    verification: proof,
  };
}

main().catch((error: unknown) => {
  console.error(
    error instanceof Error ? error.message : "WRITTEN_STOCK_EXPANSION_FAILED",
  );
  process.exitCode = 1;
});
