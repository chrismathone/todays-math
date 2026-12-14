/**
 * node --conditions=react-server --env-file=<app-env> --import tsx \
 *   scripts/qa/mcq-stock/prepare.ts <review-directory> [cells-to-process] [--constructions]
 *
 * The first run reads the bank in one guarded transaction. Later runs reuse
 * the same dated snapshot and resume from complete cell files. Use a new
 * directory for a fresh bank comparison.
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
import { STOCK_CONSTRUCTIONS } from "./constructions";
import { stockKeys, type StockKeys } from "./keys";

const grades = ["중1", "중2", "중3"] as const;
const priority = ["심화하", "심화중", "심화상", "기본", "응용"] as const;
const quota = 10;
const revision = 2;
const lockNames = ["family", "textbookStem", "conditions"] as const;
type LockSets = Record<(typeof lockNames)[number], Set<string>>;
type Cell = {
  key: string;
  grade: string;
  chapter: string;
  lesson: string;
  unitId: string;
  tier: ReasoningDifficulty;
  eligibleMcqRows: number;
  selectableBank: number;
};
type Snapshot = {
  revision: number;
  queriedAt: string;
  cells: Cell[];
  lessonLocks: Record<string, StockKeys[]>;
};
type Candidate = {
  id: string;
  familyKey: string;
  familyVersion: string;
  familyTitle: string;
  seed: number;
  variant: number;
  duplicateKeys: StockKeys;
  question: string;
  choices: string[];
  answer: string;
  correctChoice: string;
  solution: string;
  difficultyBasis: readonly string[];
  verification: string[];
};
type ProcessedCell = { key: string; candidates: Candidate[] };

function locks(keys: StockKeys[] = []): LockSets {
  return {
    family: new Set(keys.map((k) => k.family)),
    textbookStem: new Set(keys.map((k) => k.textbookStem)),
    conditions: new Set(keys.map((k) => k.conditions)),
  };
}

function remember(used: LockSets, keys: StockKeys) {
  for (const lock of lockNames) used[lock].add(keys[lock]);
}

function writableJson(file: string, value: unknown) {
  const temp = file + ".partial";
  writeFileSync(temp, JSON.stringify(value, null, 2) + "\n", { mode: 0o600 });
  renameSync(temp, file);
}

const readJson = <T>(file: string) =>
  JSON.parse(readFileSync(file, "utf8")) as T;

function selectable(
  rows: (LessonProblem & { keys: StockKeys })[],
  tier: ReasoningDifficulty,
) {
  const byCondition = new Set<string>();
  const representatives = rows.filter(({ keys }) => {
    if (byCondition.has(keys.conditions)) return false;
    byCondition.add(keys.conditions);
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
          (LessonProblem & { keys: StockKeys })[]
        >();
        for (const row of bank) {
          if (problemIneligibleReason(row)) throw Error("ELIGIBILITY_MISMATCH");
          if (row.difficulty === "연산") throw Error("TIER_MISMATCH");
          const keys = stockKeys(row);
          if (classifyFormat(row) === "multiple_choice") {
            const rows = sets.get(row.difficulty) ?? [];
            rows.push({ ...row, keys });
            sets.set(row.difficulty, rows);
          }
          // Even a short-answer version of the same task is a duplicate.
          (lessonLocks[unitId] ??= []).push(keys);
        }
        for (const tier of priority) {
          const rows = sets.get(tier) ?? [];
          cells.push({
            key: section.key + "::" + tier,
            grade: section.grade,
            chapter: section.chapter,
            lesson: section.title,
            unitId,
            tier,
            eligibleMcqRows: rows.length,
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
      normalizeTaskText(correctChoice) !== normalizeTaskText(base.answer)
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
    for (let variant = 0; variant < 8; variant++) {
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
        const id =
          "mcq-stock-" +
          sha256([
            cell.key,
            family.id,
            family.version,
            question,
            [...choices].sort(),
          ]);
        const duplicateKeys = stockKeys({
          id,
          unitId: cell.unitId,
          familyKey: family.id,
          content: item.content,
        });
        if (lockNames.some((lock) => used[lock].has(duplicateKeys[lock])))
          continue;
        remember(used, duplicateKeys);
        candidates.push({
          id,
          familyKey: family.id,
          familyVersion: family.version,
          familyTitle: family.title,
          seed,
          variant,
          duplicateKeys,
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
            "katex",
          ],
        });
        break;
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
) {
  const cells = snapshot.cells.map((cell) => {
    const accepted = results.get(cell.key)?.candidates.length ?? 0;
    return {
      ...cell,
      format: "객관식",
      target: quota,
      accepted,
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
  const review = questions.map((q) =>
    [
      `## ${q.grade} · ${q.chapter} · ${q.lesson} · ${q.tier}`,
      q.familyTitle,
      q.question,
      q.choices
        .map((choice, index) => `${CHOICE_MARKS[index]} ${choice}`)
        .join("  \n"),
      `정답 ${q.answer} ${q.correctChoice}`,
      q.solution,
      `문항 ID ${q.id}`,
    ].join("\n\n"),
  );
  const reviewPath = join(output, "review.md");
  writeFileSync(
    reviewPath + ".partial",
    ["# 중등 객관식 검수 후보", ...review].join("\n\n") + "\n",
    { mode: 0o600 },
  );
  renameSync(reviewPath + ".partial", reviewPath);
  const summary = priority.map((tier) => {
    const rows = cells.filter((cell) => cell.tier === tier);
    return {
      tier,
      cells: rows.length,
      processed: rows.filter((row) => row.processed).length,
      eligibleMcqRows: rows.reduce((sum, row) => sum + row.eligibleMcqRows, 0),
      selectableBank: rows.reduce((sum, row) => sum + row.selectableBank, 0),
      accepted: rows.reduce((sum, row) => sum + row.accepted, 0),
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

async function main() {
  const [, , output, cellLimit = "25", mode] = process.argv;
  const limit = Number(cellLimit);
  if (
    !output ||
    !Number.isSafeInteger(limit) ||
    limit < 0 ||
    (mode && mode !== "--constructions")
  )
    throw Error("INVALID_PREPARE_ARGUMENTS");
  const checkpoints = join(output, "processed");
  mkdirSync(checkpoints, { recursive: true, mode: 0o700 });
  const bankFile = join(output, "bank-locks.json");
  const snapshot = existsSync(bankFile)
    ? readJson<Snapshot>(bankFile)
    : await collectBank();
  if (snapshot.revision !== revision) throw Error("SNAPSHOT_REVISION_MISMATCH");
  if (!existsSync(bankFile)) writableJson(bankFile, snapshot);
  const families = limit ? await loadStudyFamilies() : [];
  const results = new Map<string, ProcessedCell>();
  const lessonLocks = new Map(
    Object.entries(snapshot.lessonLocks).map(([unitId, keys]) => [
      unitId,
      locks(keys),
    ]),
  );
  const pending: Cell[] = [];
  const checkpoint = (cell: Cell) =>
    join(checkpoints, sha256(cell.key) + ".json");
  for (const cell of snapshot.cells) {
    if (cell.selectableBank >= quota) continue;
    if (!lessonLocks.has(cell.unitId)) lessonLocks.set(cell.unitId, locks());
    const used = lessonLocks.get(cell.unitId)!;
    if (existsSync(checkpoint(cell))) {
      const result = readJson<ProcessedCell>(checkpoint(cell));
      if (
        result.key !== cell.key ||
        result.candidates.length > quota - cell.selectableBank
      )
        throw Error("CHECKPOINT_MISMATCH");
      for (const { duplicateKeys } of result.candidates) {
        if (lockNames.some((lock) => used[lock].has(duplicateKeys[lock])))
          throw Error("CHECKPOINT_DUPLICATE");
        remember(used, duplicateKeys);
      }
      results.set(cell.key, result);
    } else pending.push(cell);
  }
  for (const cell of pending.slice(0, limit)) {
    const result = prepareCell(
      cell,
      families,
      lessonLocks.get(cell.unitId)!,
      quota - cell.selectableBank,
    );
    writableJson(checkpoint(cell), result);
    results.set(cell.key, result);
  }
  if (mode === "--constructions") {
    for (const cell of snapshot.cells) {
      const existing = results.get(cell.key);
      if (!existing) continue;
      const open = quota - cell.selectableBank - existing.candidates.length;
      if (open <= 0) continue;
      const additional = prepareCell(
        cell,
        STOCK_CONSTRUCTIONS,
        lessonLocks.get(cell.unitId)!,
        open,
      );
      if (!additional.candidates.length) continue;
      existing.candidates.push(...additional.candidates);
      writableJson(checkpoint(cell), existing);
    }
  }
  report(output, snapshot, results);
}

main().catch((error: unknown) => {
  console.error(safeCode(error));
  process.exitCode = 1;
});
