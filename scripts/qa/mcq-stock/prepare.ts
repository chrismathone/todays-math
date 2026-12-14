/**
 * node --conditions=react-server --env-file=<app-env> --import tsx \
 *   scripts/qa/mcq-stock/prepare.ts <review-directory> [cells-to-process] [--revisit=<pass>] [--advanced] [--constructions] [--refresh-bank]
 *
 * The first run reads the bank in one guarded transaction. Later runs reuse
 * the same dated snapshot and resume from complete cell files. Use a new
 * pass name to revisit open cells. Use --refresh-bank for a new read-only
 * comparison while retaining the candidate and hold ledgers.
 */
import { PrismaClient } from "@prisma/client";
import {
  existsSync,
  mkdirSync,
  readFileSync,
  renameSync,
  writeFileSync,
} from "node:fs";
import { join } from "node:path";
import katex from "katex";
import {
  REASONING_DIFFICULTIES,
  type ReasoningDifficulty,
} from "@/contracts/difficulty";
import type {
  ExamStudyDraft,
  ExamStudyFamily,
} from "@/contracts/examStudy.contract";
import { BLANK_SECTIONS, sectionKeyOf } from "@/lib/concept-blank/sections";
import { deriveStudyMultipleChoice } from "@/lib/examStudy/adapters";
import { verifyDraft } from "@/lib/examStudy/evidence";
import { normalizeTaskText, seedFrom, sha256 } from "@/lib/examStudy/identity";
import { loadStudyFamilies } from "@/lib/examStudy/runtime";
import { familyIdOf } from "@/lib/generator/familyKey";
import { CHOICE_MARKS } from "@/lib/problem/choiceCountRule";
import { parseProblemContent } from "@/lib/problem/parseProblemContent";
import { classifyFormat } from "@/lib/problem/provenance";
import {
  problemEligibleWhere,
  problemIneligibleReason,
} from "@/lib/problemEligibility";
import {
  selectLessonProblems,
  type LessonProblem,
} from "@/lib/textbook/server/quickCreate/variety";
import { readOnly, safeCode } from "../../db/problem-actual-format";
import { ADDITIONAL_CONSTRUCTIONS } from "./additionalConstructions";
import { STOCK_CONSTRUCTIONS } from "./constructions";
import { FOLLOW_UP_CONSTRUCTIONS } from "./followUpConstructions";
import { numericOnlyKey, stockKeys, type StockKeys } from "./keys";
import { extendStockLegacy, withLegacyDistractors } from "./legacyChoices";
import { hasReviewedDemands, reviewedDemand } from "./distinctDemands";
import { coordinateGeometryViolation } from "./scope";

const constructionsForStock = [
  ...STOCK_CONSTRUCTIONS,
  ...FOLLOW_UP_CONSTRUCTIONS,
  ...ADDITIONAL_CONSTRUCTIONS,
];

const grades = ["중1", "중2", "중3"] as const;
const priority = ["심화하", "심화중", "심화상", "기본", "응용"] as const;
const quota = 10;
const revision = 3;
type LockSets = Record<
  "family" | "textbookStem" | "conditions" | "numericOnly",
  Set<string>
>;
type Cell = {
  key: string;
  grade: string;
  chapter: string;
  lesson: string;
  unitId: string;
  tier: ReasoningDifficulty;
  eligibleMcqRows: number;
  scopeHeldEligibleMcq: number;
  selectableBank: number;
};
type BankKeys = StockKeys & { numericOnly: string };
type Snapshot = {
  revision: number;
  queriedAt: string;
  cells: Cell[];
  lessonLocks: Record<string, BankKeys[]>;
};
type Candidate = {
  id: string;
  familyKey: string;
  familyVersion: string;
  familyTitle: string;
  seed: number;
  variant: number;
  duplicateKeys: StockKeys;
  distinctDemand?: { key: string; basis: string };
  selectionFamilyKey?: string;
  introducedIn?: string;
  question: string;
  choices: string[];
  answer: string;
  correctChoice: string;
  solution: string;
  difficultyBasis: readonly string[];
  verification: string[];
};
type ProcessedCell = {
  key: string;
  candidates: Candidate[];
  reviewedPasses?: string[];
};
type Hold = {
  id: string;
  familyKey: string;
  title: string;
  cellKey: string;
  reason: string;
  fields?: string[];
};

function locks(keys: BankKeys[] = []): LockSets {
  return {
    family: new Set(keys.map((k) => k.family)),
    textbookStem: new Set(keys.map((k) => k.textbookStem)),
    conditions: new Set(keys.map((k) => k.conditions)),
    numericOnly: new Set(keys.map((key) => key.numericOnly)),
  };
}

function selectionKey(familyKey: string, demand: Candidate["distinctDemand"]) {
  const source = familyKey.replace(/^legacy:(?=mid:)/, "");
  return demand ? source + ":stock-demand:" + demand.key : source;
}

function candidateId(
  cell: Cell,
  family: ExamStudyFamily,
  question: string,
  choices: readonly string[],
) {
  return (
    "mcq-stock-" +
    sha256([cell.key, family.id, family.version, question, [...choices].sort()])
  );
}

function effectiveFamily(candidate: Candidate, unitId: string) {
  return sha256(
    familyIdOf({
      id: candidate.id,
      unitId,
      familyKey: selectionKey(candidate.familyKey, candidate.distinctDemand),
    }),
  );
}

function duplicateReason(
  used: LockSets,
  stockNumbers: ReadonlySet<string>,
  candidate: Candidate,
  unitId: string,
) {
  const { question, choices, duplicateKeys } = candidate;
  if (
    used.numericOnly.has(
      numericOnlyKey(unitId, question, choices, duplicateKeys.role),
    ) ||
    used.conditions.has(duplicateKeys.conditions) ||
    stockNumbers.has(numericOnlyKey("", question, choices, duplicateKeys.role))
  )
    return "숫자·보기 순서만 다른 동일 조건";
  if (used.textbookStem.has(duplicateKeys.textbookStem))
    return "교재 발문 중복";
  if (used.family.has(effectiveFamily(candidate, unitId)))
    return "새 풀이 조건이 확인되지 않은 같은 문항류";
}

function remember(
  used: LockSets,
  stockNumbers: Set<string>,
  candidate: Candidate,
  unitId: string,
) {
  const { question, choices, duplicateKeys } = candidate;
  used.family.add(effectiveFamily(candidate, unitId));
  used.conditions.add(duplicateKeys.conditions);
  used.textbookStem.add(duplicateKeys.textbookStem);
  stockNumbers.add(numericOnlyKey("", question, choices, duplicateKeys.role));
}

function writeArtifact(file: string, text: string) {
  const temp = file + ".partial";
  writeFileSync(temp, text, { mode: 0o600 });
  renameSync(temp, file);
}

function writableJson(file: string, value: unknown) {
  writeArtifact(file, JSON.stringify(value, null, 2) + "\n");
}

const readJson = <T>(file: string) =>
  JSON.parse(readFileSync(file, "utf8")) as T;

function selectable(
  rows: (LessonProblem & { keys: BankKeys })[],
  tier: ReasoningDifficulty,
) {
  const byCondition = new Set<string>();
  const byNumbers = new Set<string>();
  const representatives = rows.filter(({ keys }) => {
    if (byCondition.has(keys.conditions) || byNumbers.has(keys.numericOnly))
      return false;
    byCondition.add(keys.conditions);
    byNumbers.add(keys.numericOnly);
    return true;
  });
  return selectLessonProblems({
    rows: representatives,
    activities: ["practice"],
    difficulties: [tier],
    problemCountPerUnit: quota,
  }).selected[0].length;
}

async function collectBank(): Promise<Snapshot> {
  if (!process.env.DATABASE_URL && !process.env.DIRECT_URL)
    throw Error("MISSING_APP_ENV");
  const db = new PrismaClient({
    log: [],
    ...(process.env.DIRECT_URL
      ? { datasourceUrl: process.env.DIRECT_URL }
      : {}),
  });
  try {
    return await readOnly(db, async (tx) => {
      const [{ queriedAt }] = await tx.$queryRaw<
        { queriedAt: Date }[]
      >`SELECT now() AS "queriedAt"`;
      const units = await tx.unit.findMany({
        where: { grade: { in: [...grades] } },
        select: { id: true, grade: true, chapter: true, section: true },
      });
      const sections = BLANK_SECTIONS.filter((s) => /^중[123]$/.test(s.grade));
      const bySection = new Map(
        units.map((u) => [sectionKeyOf(u.grade, u.chapter, u.section), u]),
      );
      if (
        units.length !== sections.length ||
        sections.some((s) => !bySection.has(s.key))
      )
        throw Error("SECTION_MAPPING_MISMATCH");
      const cells: Cell[] = [];
      const lessonLocks: Snapshot["lessonLocks"] = {};
      for (const section of sections) {
        const { id: unitId } = bySection.get(section.key)!;
        const bank = await tx.problem.findMany({
          where: {
            AND: [
              problemEligibleWhere(),
              { unitId, difficulty: { in: REASONING_DIFFICULTIES } },
            ],
          },
          orderBy: [{ problemCode: "asc" }, { id: "asc" }],
          select: {
            id: true,
            unitId: true,
            content: true,
            answer: true,
            solution: true,
            difficulty: true,
            problemType: true,
            questionType: true,
            familyKey: true,
            figureSvg: true,
            figureUrls: true,
            choiceFigureIndex: true,
            externalId: true,
            reviewStatus: true,
            directUseAllowed: true,
            pool: true,
          },
        });
        const sets = new Map<
          ReasoningDifficulty,
          (LessonProblem & { keys: BankKeys })[]
        >();
        const scopeHolds = new Map<ReasoningDifficulty, number>();
        for (const row of bank) {
          if (problemIneligibleReason(row)) throw Error("ELIGIBILITY_MISMATCH");
          if (row.difficulty === "연산") throw Error("TIER_MISMATCH");
          const parsed = parseProblemContent(row.content);
          const multipleChoice = classifyFormat(row) === "multiple_choice";
          const variety = stockKeys(row);
          const keys = {
            ...variety,
            numericOnly: numericOnlyKey(
              unitId,
              parsed.question,
              parsed.choices,
              variety.role,
            ),
          };
          // Even a short-answer version of the same task is a duplicate.
          (lessonLocks[unitId] ??= []).push(keys);
          if (!multipleChoice) continue;
          if (
            coordinateGeometryViolation({
              ...parsed,
              solution: row.solution ?? "",
            })
          ) {
            scopeHolds.set(
              row.difficulty,
              (scopeHolds.get(row.difficulty) ?? 0) + 1,
            );
            continue;
          }
          const rows = sets.get(row.difficulty) ?? [];
          rows.push({ ...row, keys });
          sets.set(row.difficulty, rows);
        }
        for (const tier of priority) {
          const rows = sets.get(tier) ?? [];
          const scopeHeldEligibleMcq = scopeHolds.get(tier) ?? 0;
          cells.push({
            key: section.key + "::" + tier,
            grade: section.grade,
            chapter: section.chapter,
            lesson: section.title,
            unitId,
            tier,
            eligibleMcqRows: rows.length + scopeHeldEligibleMcq,
            scopeHeldEligibleMcq,
            selectableBank: selectable(rows, tier),
          });
        }
      }
      cells.sort(
        (a, b) =>
          priority.indexOf(a.tier) - priority.indexOf(b.tier) ||
          a.selectableBank - b.selectableBank ||
          a.eligibleMcqRows - b.eligibleMcqRows,
      );
      return {
        revision,
        queriedAt: queriedAt.toISOString(),
        cells,
        lessonLocks,
      };
    });
  } finally {
    await db.$disconnect();
  }
}

function verifyCandidate(
  family: ExamStudyFamily,
  base: ExamStudyDraft,
  seed: number,
  variant: number,
  cell: Cell,
) {
  base = withLegacyDistractors(family.id, base);
  if (
    coordinateGeometryViolation({
      ...parseProblemContent(base.content),
      solution: base.solution,
      figureKind: base.figureSpec?.kind,
    })
  )
    return;
  const verification = verifyDraft(family, base);
  if (
    !verification.valid ||
    !verification.checks.includes("independent-solution")
  )
    return;
  // The first review batch is text-only. A legacy short answer may be
  // repackaged only if its generator supplies the four intentional mistakes.
  if (base.figureSpec || base.difficulty !== cell.tier) return;
  if (base.questionType === "서술형") return;
  const derived = base.questionType === "단답형";
  if (derived && base.distractors?.length !== 4) return;
  const item = derived
    ? deriveStudyMultipleChoice(
        base,
        family.id,
        seedFrom([seed, variant, "choices"]),
      )
    : base;
  if (
    classifyFormat({ ...item, familyKey: family.id, problemType: "활용" }) !==
    "multiple_choice"
  )
    return;
  const { question, choices } = parseProblemContent(item.content);
  if (
    coordinateGeometryViolation({
      question,
      choices,
      solution: item.solution,
      figureKind: item.figureSpec?.kind,
    })
  )
    return;
  const correctChoice =
    choices[CHOICE_MARKS.findIndex((mark) => mark === item.answer)];
  const cleanChoices = choices.map(normalizeTaskText);
  if (
    !correctChoice ||
    choices.length !== 5 ||
    new Set(cleanChoices).size !== 5
  )
    return;
  if (derived) {
    const intended = new Set(
      [base.answer, ...base.distractors!].map(normalizeTaskText),
    );
    if (
      intended.size !== 5 ||
      cleanChoices.some((choice) => !intended.has(choice)) ||
      normalizeTaskText(correctChoice) !== normalizeTaskText(base.answer) ||
      choices.some(
        (answer, i) =>
          CHOICE_MARKS[i] !== item.answer &&
          verifyDraft(family, { ...base, answer }).valid,
      )
    )
      return;
  } else if (
    CHOICE_MARKS.some(
      (answer) =>
        answer !== item.answer &&
        verifyDraft(family, { ...item, answer }).valid,
    )
  ) {
    return;
  }
  for (const [, math] of `${item.content}\n${item.solution}`.matchAll(
    /\$([^$\n]+)\$/g,
  ))
    katex.renderToString(math, { throwOnError: true });
  return {
    item,
    question,
    choices,
    correctChoice,
    verification: verification.checks,
  };
}

function prepareCell(
  cell: Cell,
  families: readonly ExamStudyFamily[],
  used: LockSets,
  stockNumbers: Set<string>,
  seats: number,
): ProcessedCell {
  const candidates: Candidate[] = [];
  for (const family of families) {
    if (candidates.length >= seats) break;
    if (
      family.course !== cell.grade ||
      !family.unitSections.includes(cell.lesson) ||
      (family.difficulties.length &&
        !family.difficulties.includes(cell.tier)) ||
      !family.formats.includes("객관식")
    )
      continue;
    const attempts =
      family.source === "middle" && hasReviewedDemands(family.id) ? 24 : 8;
    for (let variant = 0; variant < attempts; variant++) {
      if (candidates.length >= seats) break;
      const seed = seedFrom([
        cell.key,
        family.id,
        family.version,
        "choice-stock-v1",
      ]);
      try {
        const base = family.generate(seed, variant);
        const verified = verifyCandidate(family, base, seed, variant, cell);
        if (!verified) continue;
        const { item, question, choices, correctChoice, verification } =
          verified;
        const id = candidateId(cell, family, question, choices);
        const distinctDemand = reviewedDemand(family.id, question);
        const sourceFamilyKey = family.id.replace(/^legacy:(?=mid:)/, "");
        const selectionFamilyKey = selectionKey(family.id, distinctDemand);
        const duplicateKeys = stockKeys({
          id,
          unitId: cell.unitId,
          familyKey: sourceFamilyKey,
          content: item.content,
        });
        const candidate: Candidate = {
          id,
          familyKey: family.id,
          familyVersion: family.version,
          familyTitle: family.title,
          seed,
          variant,
          duplicateKeys,
          distinctDemand,
          selectionFamilyKey,
          question,
          choices,
          answer: item.answer,
          correctChoice,
          solution: item.solution,
          difficultyBasis: item.difficultyBasis,
          verification: [
            ...verification,
            "five-distinct-choices",
            "four-distractors-rejected",
            "d100-3",
            "katex",
          ],
        };
        if (duplicateReason(used, stockNumbers, candidate, cell.unitId))
          continue;
        remember(used, stockNumbers, candidate, cell.unitId);
        candidates.push(candidate);
        if (!hasReviewedDemands(family.id)) break;
      } catch {
        // An unusable generator sample leaves the seat open.
      }
    }
  }
  return { key: cell.key, candidates };
}

function report(
  output: string,
  snapshot: Snapshot,
  results: Map<string, ProcessedCell>,
  baseline: ReadonlySet<string>,
  holds: readonly Hold[],
) {
  const cells = snapshot.cells.map((cell) => {
    const candidates = results.get(cell.key)?.candidates ?? [];
    const accepted = candidates.length;
    const added = candidates.filter(({ id }) => !baseline.has(id)).length;
    const held = holds.filter(
      (row) => row.cellKey === cell.key && baseline.has(row.id),
    ).length;
    return {
      ...cell,
      format: "객관식",
      target: quota,
      accepted,
      carried: accepted - added,
      added,
      held,
      netChange: added - held,
      remainingDeficit: quota - cell.selectableBank - accepted,
      processed: cell.selectableBank === quota || results.has(cell.key),
    };
  });
  const questions = cells.flatMap((cell) =>
    (results.get(cell.key)?.candidates ?? []).map((draft) => ({
      grade: cell.grade,
      chapter: cell.chapter,
      lesson: cell.lesson,
      unitId: cell.unitId,
      tier: cell.tier,
      format: cell.format,
      status: "pending-review",
      ...draft,
    })),
  );
  writableJson(join(output, "cells.json"), {
    queriedAt: snapshot.queriedAt,
    cells,
  });
  writableJson(join(output, "questions.json"), {
    queriedAt: snapshot.queriedAt,
    questions,
  });
  const newBatch = questions.filter(({ id }) => !baseline.has(id));
  writableJson(join(output, "new-batch-questions.json"), {
    queriedAt: snapshot.queriedAt,
    questions: newBatch,
  });
  writableJson(join(output, "previous-batch-audit.json"), {
    original: baseline.size,
    valid: questions
      .filter(({ id }) => baseline.has(id))
      .map(({ id, familyKey }) => ({ id, familyKey })),
    held: holds.filter(({ id }) => baseline.has(id)),
  });
  const csv = join(output, "cells.csv");
  const columns = [
    "grade",
    "chapter",
    "lesson",
    "tier",
    "format",
    "eligibleMcqRows",
    "scopeHeldEligibleMcq",
    "selectableBank",
    "carried",
    "held",
    "added",
    "netChange",
    "accepted",
    "remainingDeficit",
  ] as const;
  const quote = (value: string | number) =>
    '"' + String(value).replaceAll('"', '""') + '"';
  writeArtifact(
    csv,
    "\ufeff" +
      [columns, ...cells.map((cell) => columns.map((column) => cell[column]))]
        .map((row) => row.map((value) => quote(value ?? "")).join(","))
        .join("\r\n") +
      "\r\n",
  );
  const reviewQuestion = (q: (typeof questions)[number]) =>
    [
      `## ${q.grade} · ${q.chapter} · ${q.lesson} · ${q.tier}`,
      q.familyTitle,
      q.question,
      q.choices
        .map((choice, index) => `${CHOICE_MARKS[index]} ${choice}`)
        .join("  \n"),
      `정답 ${q.answer} ${q.correctChoice}`,
      q.solution,
      ...(q.distinctDemand
        ? ["구별되는 풀이 조건 " + q.distinctDemand.basis]
        : []),
      `문항 ID ${q.id}`,
    ].join("\n\n");
  writeArtifact(
    join(output, "review.md"),
    ["# 중등 객관식 검수 후보", ...questions.map(reviewQuestion)].join("\n\n") +
      "\n",
  );
  writeArtifact(
    join(output, "new-batch-review.md"),
    ["# 중등 객관식 추가 검수 후보", ...newBatch.map(reviewQuestion)].join(
      "\n\n",
    ) + "\n",
  );
  const summary = priority.map((tier) => {
    const rows = cells.filter((cell) => cell.tier === tier);
    return {
      tier,
      cells: rows.length,
      processed: rows.filter((row) => row.processed).length,
      eligibleMcqRows: rows.reduce((sum, row) => sum + row.eligibleMcqRows, 0),
      scopeHeldEligibleMcq: rows.reduce(
        (sum, row) => sum + row.scopeHeldEligibleMcq,
        0,
      ),
      selectableBank: rows.reduce((sum, row) => sum + row.selectableBank, 0),
      accepted: rows.reduce((sum, row) => sum + row.accepted, 0),
      carried: rows.reduce((sum, row) => sum + row.carried, 0),
      added: rows.reduce((sum, row) => sum + row.added, 0),
      held: rows.reduce((sum, row) => sum + row.held, 0),
      netChange: rows.reduce((sum, row) => sum + row.netChange, 0),
      remainingDeficit: rows.reduce(
        (sum, row) => sum + row.remainingDeficit,
        0,
      ),
      cellsStillThin: rows.filter((row) => row.remainingDeficit > 0).length,
    };
  });
  writableJson(join(output, "summary.json"), {
    queriedAt: snapshot.queriedAt,
    summary,
  });
  console.log(JSON.stringify({ queriedAt: snapshot.queriedAt, summary }));
}

function auditCandidate(
  candidate: Candidate,
  cell: Cell,
  family: ExamStudyFamily | undefined,
): Hold | StockKeys {
  const { id, familyKey, familyTitle, seed, variant } = candidate;
  const hold = (reason: string, fields?: string[]): Hold => ({
    id,
    familyKey,
    title: familyTitle,
    cellKey: cell.key,
    reason,
    fields,
  });
  const fields = coordinateGeometryViolation(candidate);
  if (fields) return hold("D-100(3) 좌표평면 도형 계량", fields);
  if (!family || family.version !== candidate.familyVersion)
    return hold("생성 원본을 다시 확인해야 합니다.");
  try {
    const verified = verifyCandidate(
      family,
      family.generate(seed, variant),
      seed,
      variant,
      cell,
    );
    if (
      !verified ||
      verified.question !== candidate.question ||
      verified.item.answer !== candidate.answer ||
      verified.correctChoice !== candidate.correctChoice ||
      verified.item.solution !== candidate.solution ||
      sha256(verified.choices) !== sha256(candidate.choices) ||
      candidate.id !==
        candidateId(cell, family, verified.question, verified.choices) ||
      sha256(reviewedDemand(family.id, candidate.question) ?? null) !==
        sha256(candidate.distinctDemand ?? null)
    )
      return hold("출력 재현 또는 독립 검산을 다시 확인해야 합니다.");
    return stockKeys({
      id,
      unitId: cell.unitId,
      familyKey: selectionKey(familyKey, undefined),
      content: verified.item.content,
    });
  } catch {
    return hold("출력 재현 또는 독립 검산을 다시 확인해야 합니다.");
  }
}

async function main() {
  const [, , output, cellLimit = "25", ...flags] = process.argv;
  const passFlag = flags.find((flag) => flag.startsWith("--revisit="));
  const pass = passFlag?.slice("--revisit=".length);
  const constructions = flags.includes("--constructions");
  const refreshBank = flags.includes("--refresh-bank");
  const advancedOnly = flags.includes("--advanced");
  const limit = Number(cellLimit);
  if (
    !output ||
    !Number.isSafeInteger(limit) ||
    limit < 0 ||
    flags.some(
      (flag) =>
        flag !== "--constructions" &&
        flag !== "--refresh-bank" &&
        flag !== "--advanced" &&
        flag !== passFlag,
    ) ||
    (passFlag && !/^[a-z0-9][a-z0-9-]{0,49}$/.test(pass ?? ""))
  )
    throw Error("INVALID_PREPARE_ARGUMENTS");
  const checkpoints = join(output, "processed");
  mkdirSync(checkpoints, { recursive: true, mode: 0o700 });
  const bankFile = join(output, "bank-locks.json");
  const snapshot =
    existsSync(bankFile) && !refreshBank
      ? readJson<Snapshot>(bankFile)
      : await collectBank();
  if (snapshot.revision !== revision)
    throw Error("SNAPSHOT_REVISION_MISMATCH_USE_REFRESH_BANK");
  if (refreshBank || !existsSync(bankFile)) writableJson(bankFile, snapshot);
  const families = (await loadStudyFamilies()).map(extendStockLegacy);
  const byFamily = new Map(
    [...families, ...constructionsForStock].map((family) => [
      family.id,
      family,
    ]),
  );
  const baselinePath = join(output, "baseline-ids.json");
  const priorExport = join(output, "questions.json");
  if (!existsSync(baselinePath))
    writableJson(
      baselinePath,
      existsSync(priorExport)
        ? readJson<{ questions: Candidate[] }>(priorExport).questions.map(
            ({ id }) => id,
          )
        : [],
    );
  const baseline = new Set(readJson<string[]>(baselinePath));
  const holdPath = join(output, "held.json");
  const holds = new Map(
    (existsSync(holdPath) ? readJson<Hold[]>(holdPath) : []).map((hold) => [
      hold.id,
      hold,
    ]),
  );
  const results = new Map<string, ProcessedCell>();
  const lessonLocks = new Map(
    Object.entries(snapshot.lessonLocks).map(([unitId, keys]) => [
      unitId,
      locks(keys),
    ]),
  );
  // A new label or lesson assignment does not distinguish a numeric variant
  // in the review stock. Bank comparison still uses the lesson's inventory.
  const stockNumbers = new Set<string>();
  const pending: Cell[] = [];
  const changed = new Set<ProcessedCell>();
  const checkpoint = (cell: Cell) =>
    join(checkpoints, sha256(cell.key) + ".json");
  for (const cell of snapshot.cells) {
    if (cell.selectableBank >= quota && !existsSync(checkpoint(cell))) continue;
    if (!lessonLocks.has(cell.unitId)) lessonLocks.set(cell.unitId, locks());
    const used = lessonLocks.get(cell.unitId)!;
    if (existsSync(checkpoint(cell))) {
      const result = readJson<ProcessedCell>(checkpoint(cell));
      if (result.key !== cell.key) throw Error("CHECKPOINT_MISMATCH");
      let available = quota - cell.selectableBank;
      result.candidates = result.candidates.filter((candidate) => {
        const audited = auditCandidate(
          candidate,
          cell,
          byFamily.get(candidate.familyKey),
        );
        if ("reason" in audited) {
          holds.set(candidate.id, audited);
          changed.add(result);
          return false;
        }
        if (sha256(audited) !== sha256(candidate.duplicateKeys)) {
          candidate.duplicateKeys = audited;
          changed.add(result);
        }
        const reason =
          duplicateReason(used, stockNumbers, candidate, cell.unitId) ??
          (available <= 0
            ? "현재 승인 은행과 앞선 후보로 목표 수 충족"
            : undefined);
        if (reason) {
          holds.set(candidate.id, {
            id: candidate.id,
            familyKey: candidate.familyKey,
            title: candidate.familyTitle,
            cellKey: cell.key,
            reason,
          });
          changed.add(result);
          return false;
        }
        if (!candidate.verification.includes("d100-3")) {
          candidate.verification.push("d100-3");
          changed.add(result);
        }
        if (!candidate.selectionFamilyKey) {
          candidate.selectionFamilyKey = selectionKey(
            candidate.familyKey,
            candidate.distinctDemand,
          );
          changed.add(result);
        }
        remember(used, stockNumbers, candidate, cell.unitId);
        available--;
        holds.delete(candidate.id);
        return true;
      });
      results.set(cell.key, result);
      if (
        pass &&
        !result.reviewedPasses?.includes(pass) &&
        cell.selectableBank + result.candidates.length < quota
      )
        pending.push(cell);
    } else pending.push(cell);
  }
  writableJson(holdPath, [...holds.values()]);
  for (const result of changed) {
    const cell = snapshot.cells.find(({ key }) => key === result.key)!;
    writableJson(checkpoint(cell), result);
  }
  const work = advancedOnly
    ? pending.filter(({ tier }) => tier.startsWith("심화"))
    : pending;
  for (const cell of work.slice(0, limit)) {
    const prior = results.get(cell.key) ?? { key: cell.key, candidates: [] };
    const result = prepareCell(
      cell,
      constructions ? [...families, ...constructionsForStock] : families,
      lessonLocks.get(cell.unitId)!,
      stockNumbers,
      quota - cell.selectableBank - prior.candidates.length,
    );
    result.candidates.forEach((candidate) => {
      if (pass) candidate.introducedIn = pass;
      holds.delete(candidate.id);
    });
    prior.candidates.push(...result.candidates);
    if (pass) prior.reviewedPasses = [...(prior.reviewedPasses ?? []), pass];
    writableJson(checkpoint(cell), prior);
    results.set(cell.key, prior);
  }
  writableJson(holdPath, [...holds.values()]);
  report(output, snapshot, results, baseline, [...holds.values()]);
}

main().catch((error: unknown) => {
  console.error(safeCode(error));
  process.exitCode = 1;
});
