import { z } from "zod";
import { REASONING_DIFFICULTIES } from "@/contracts/difficulty";
import type { ExamStudyFamily } from "@/contracts/examStudy.contract";
import type { ProblemMetadata } from "@/contracts/problemMetadata.contract";
import { curriculumContentDomain } from "@/lib/problem/metadata/curriculum";
import {
  choiceStockLessonGrade,
  isReviewedElementaryChoice,
  requiresExactNativeChoice,
  type ChoiceStockRecipe,
} from "@/contracts/choiceStockAdoption.contract";
import { problemCreateRequestSchema } from "@/contracts/problem.contract";
import { deriveQuestionType } from "@/lib/ai/questionType";
import { BLANK_SECTIONS, sectionKeyOf } from "@/lib/concept-blank/sections";
import { figurelessPointer } from "@/lib/engine/figurelessRow";
import { contentDigest, sha256 } from "@/lib/examStudy/identity";
import { CHOICE_MARKS } from "@/lib/problem/choiceCountRule";
import { parseProblemContent } from "@/lib/problem/parseProblemContent";
import { classifyFormat } from "@/lib/problem/provenance";
import { problemIneligibleCode } from "@/lib/problemEligibility";
import { reviewedDemand, reviewedOverlapReason } from "./distinctDemands";
import { numericOnlyKey, stockKeys } from "./keys";
import { extendStockLegacy } from "./legacyChoices";
import { coordinateGeometryViolation } from "./scope";
import {
  candidateId,
  invalidPrintedMath,
  selectionKey,
  verifyCandidate,
} from "./verifyCandidate";

const idSchema = z.string().regex(/^mcq-stock-[a-f0-9]{64}$/);
const text = z.string().min(1).max(10_000);
export const stockExport = z.object({
  queriedAt: z.iso.datetime(),
  questions: z.array(
    z.object({
      id: idSchema,
      unitId: z.uuid(),
      grade: choiceStockLessonGrade,
      chapter: text,
      lesson: text,
      tier: z.enum(REASONING_DIFFICULTIES),
      format: z.literal("객관식"),
      status: z.literal("pending-review"),
      familyKey: text,
      familyVersion: text,
      selectionFamilyKey: text,
      distinctDemand: z.object({ key: text, basis: text }).optional(),
      seed: z.number().int(),
      variant: z.number().int().nonnegative(),
      question: text,
      choices: z.array(text).length(5),
      answer: z.enum(CHOICE_MARKS),
      correctChoice: text,
      solution: text,
      difficultyBasis: z.array(text).min(1),
    }),
  ),
});
const holds = z.array(z.object({ id: idSchema, reason: text }));
export const excludedExport = z
  .union([z.object({ held: holds }), holds])
  .transform((value) => (Array.isArray(value) ? value : value.held));
export type StockItem = z.infer<typeof stockExport>["questions"][number];
export type UnitIdentity = {
  id: string;
  grade: string;
  chapter: string;
  section: string;
};

const lesson = (row: StockItem) =>
  sectionKeyOf(row.grade, row.chapter, row.lesson);
const lessons = new Set(BLANK_SECTIONS.map(({ key }) => key));

function replay(
  family: ExamStudyFamily | undefined,
  row: StockItem,
  allowStockDistractors: boolean,
) {
  if (
    !family ||
    family.version !== row.familyVersion ||
    family.course !== row.grade ||
    !family.unitSections.includes(row.lesson)
  )
    return;
  const draft = family.generate(row.seed, row.variant);
  if (
    (row.grade === "초3" || row.grade === "초4") &&
    draft.questionType !== "객관식"
  )
    return;
  const verified = verifyCandidate(
    family,
    draft,
    row.seed,
    row.variant,
    row.tier,
    allowStockDistractors,
    !allowStockDistractors,
  );
  if (
    verified?.question === row.question &&
    verified.item.answer === row.answer &&
    verified.correctChoice === row.correctChoice &&
    verified.item.solution === row.solution &&
    sha256(verified.item.difficultyBasis) === sha256(row.difficultyBasis) &&
    sha256(verified.choices) === sha256(row.choices)
  )
    return verified;
}

export function proveRegistration(
  row: StockItem,
  registered: ReadonlyMap<string, ExamStudyFamily>,
  authored: ReadonlyMap<string, ExamStudyFamily>,
  excluded: ReadonlySet<string>,
) {
  if (excluded.has(row.id)) throw Error("PREVIOUSLY_EXCLUDED");
  if (coordinateGeometryViolation(row)) throw Error("D100_COORDINATE_GEOMETRY");
  if (
    [row.question, ...row.choices, row.answer, row.solution].some(
      invalidPrintedMath,
    )
  )
    throw Error("MALFORMED_PRINTED_LATEX");
  if (!lessons.has(lesson(row))) throw Error("UNKNOWN_CURRICULUM_LESSON");
  const original = registered.get(row.familyKey);
  const native = replay(original, row, false);
  if (
    requiresExactNativeChoice(row.grade) &&
    (!native ||
      !original ||
      original.id !== row.familyKey ||
      original.source !== "authored" ||
      original.formats.length !== 1 ||
      original.formats[0] !== "객관식" ||
      original.difficulties.length !== 1 ||
      original.difficulties[0] !== row.tier ||
      original.unitSections.length !== 1 ||
      ((row.grade === "초3" || row.grade === "초4") &&
        (original.unitIds.length !== 1 ||
          original.unitIds[0] !== `${row.grade}|${row.lesson}`)) ||
      !isReviewedElementaryChoice({
        grade: row.grade,
        section: row.lesson,
        difficulty: row.tier,
        familyKey: row.familyKey,
      }))
  )
    throw Error(`G${row.grade[1]}_NATIVE_CHOICE_REQUIRED`);
  const author = authored.get(row.familyKey);
  const extended = original && extendStockLegacy(original);
  const family = native ? original : (author ?? extended);
  const verified = native ?? replay(family, row, true);
  if (!verified || !family) throw Error("CANNOT_REPLAY_STOCK_ITEM");
  const cellKey = lesson(row) + "::" + row.tier;
  const demand = reviewedDemand(family.id, row.question);
  if (
    row.id !== candidateId(cellKey, family, row.question, row.choices) ||
    sha256(row.distinctDemand ?? null) !== sha256(demand ?? null) ||
    row.selectionFamilyKey !== selectionKey(family.id, demand)
  )
    throw Error("STOCK_IDENTITY_MISMATCH");
  const figureSpec = verified.item.figureSpec;
  if (figurelessPointer(!!figureSpec, verified.item.content))
    throw Error("MISSING_REQUIRED_FIGURE");

  const body = problemCreateRequestSchema.parse({
    source: "manual",
    pool: "shared",
    unitId: row.unitId,
    difficulty: row.tier,
    problemType: "활용",
    content: verified.item.content,
    answer: verified.item.answer,
    solution: verified.item.solution,
  });
  if (
    [body.content, body.answer, body.solution].some((part) =>
      part?.includes("\0"),
    )
  )
    throw Error("INVALID_POST_TEXT");
  const questionType = deriveQuestionType(body);
  const actualFormat = classifyFormat({
    ...body,
    questionType,
    familyKey: null,
  });
  if (questionType !== row.format || actualFormat !== "multiple_choice")
    throw Error("POST_FORMAT_MISMATCH");
  const pendingGate = problemIneligibleCode({
    ...body,
    reviewStatus: "pending",
    directUseAllowed: true,
  });
  if (pendingGate !== "notApproved") throw Error("PENDING_GATE_MISMATCH");

  const unit = {
    id: row.unitId,
    grade: row.grade,
    chapter: row.chapter,
    section: row.lesson,
  };
  const origin: ChoiceStockRecipe["origin"] = native
    ? "registered-replay"
    : author
      ? "separately-authored"
      : "stock-only-adaptation";
  if (
    row.grade === "초6" &&
    (!native ||
      family.source !== "authored" ||
      family.formats.length !== 1 ||
      family.formats[0] !== "객관식")
  )
    throw Error("G6_NATIVE_CHOICE_REQUIRED");
  const identity = {
    id: row.id,
    unit,
    questionType,
    actualFormat,
    familyKey: row.familyKey,
    selectionFamilyKey: row.selectionFamilyKey,
    familyVersion: row.familyVersion,
    seed: row.seed,
    variant: row.variant,
    origin,
  };
  const proof = {
    correctChoice: verified.correctChoice,
    rejectedChoiceMarks: CHOICE_MARKS.filter((mark) => mark !== body.answer),
    checks: [
      ...verified.verification,
      "five-distinct-choices",
      "four-distractors-rejected",
      "d100-3",
      "latex-escapes",
      "katex",
    ],
    difficultyBasis: row.difficultyBasis,
    ...(demand ? { distinctDemand: demand } : {}),
  };
  const metadata: ProblemMetadata = {
    schemaVersion: 1,
    provenance: "engine",
    contentDomain: curriculumContentDomain(unit),
    abilityDomain: family.instructional?.abilityDomain ?? null,
    typeKey: family.instructional?.typeKey ?? family.id,
    details: {
      typeLabel: family.title,
      ...(family.instructional?.abilityEvidence && {
        abilityEvidence: family.instructional.abilityEvidence,
      }),
      ...(family.instructional?.conceptLinks?.length && {
        conceptLinks: family.instructional.conceptLinks,
      }),
      difficultyBasis: proof.difficultyBasis,
      representation: family.representation,
      ...(family.figureKinds.length && { figureKinds: family.figureKinds }),
      verification: proof.checks,
      distractorMarks: proof.rejectedChoiceMarks,
      generation: {
        engine: "choice-stock",
        familyId: family.id,
        familyVersion: family.version,
        origin,
        seed: row.seed,
        variant: row.variant,
        parameters: family.canonicalParams(verified.item),
        contentDigest: contentDigest(verified.item),
        proofDigest: sha256(proof),
      },
    },
  };
  return {
    ...identity,
    candidateDigest: sha256([
      "mcq-pending-registration-v1",
      identity,
      body,
      ...(figureSpec ? [figureSpec] : []),
    ]),
    ...(figureSpec && { figureSpec }),
    pendingGate,
    body,
    proof,
    metadata,
  };
}
export type Registration = ReturnType<typeof proveRegistration>;

export type BankRow = {
  id: string;
  unitId: string;
  externalId: string | null;
  familyKey: string | null;
  content: string;
  answer: string;
  solution: string | null;
  choiceFigureIndex: number[];
  figureUrls: string[];
  figureSvg: string | null;
  source: string;
  pool: string;
  difficulty: string;
  problemType: string;
  questionType: string | null;
  reviewStatus: string;
  directUseAllowed: boolean;
};

function toCollisionKeys(row: Parameters<typeof stockKeys>[0]) {
  const { question, choices } = parseProblemContent(row.content);
  const keys = stockKeys(row);
  return {
    ...keys,
    numbers: numericOnlyKey(row.unitId, question, choices, keys.role),
  };
}

export function collisionDecisions(
  candidates: readonly Registration[],
  units: readonly UnitIdentity[],
  bank: readonly BankRow[],
) {
  const byLesson = Map.groupBy(units, (unit) =>
    sectionKeyOf(unit.grade, unit.chapter, unit.section),
  );
  const byUnit = Map.groupBy(
    bank.map((row) => ({ row, keys: toCollisionKeys(row) })),
    ({ row }) => row.unitId,
  );
  const byExternalId = new Set(bank.map(({ externalId }) => externalId));
  const keyed = candidates.map((entry) => {
    const printed = {
      ...entry.body,
      id: entry.id,
      familyKey: entry.selectionFamilyKey,
    };
    const keys = toCollisionKeys(printed);
    const { question, choices } = parseProblemContent(printed.content);
    return {
      entry,
      keys,
      acrossLessons: numericOnlyKey("", question, choices, keys.role),
    };
  });
  const stockTasks = Map.groupBy(
    keyed.flatMap(({ entry, keys, acrossLessons }) =>
      [keys.family, keys.textbookStem, keys.conditions, acrossLessons].map(
        (key, kind) => ({ id: entry.id, key: kind + ":" + key }),
      ),
    ),
    ({ key }) => key,
  );
  const duplicateIds = new Set(
    [...stockTasks.values()]
      .filter((rows) => rows.length > 1)
      .flatMap((rows) => rows.map(({ id }) => id)),
  );
  return keyed.map(({ entry, keys }) => {
    const decide = (state: string, matches = 0, reason?: string) => ({
      id: entry.id,
      candidateDigest: entry.candidateDigest,
      state,
      matches,
      ...(reason ? { reason } : {}),
    });
    const overlap = reviewedOverlapReason(entry.familyKey);
    if (overlap) return decide("reviewed-stock-overlap", 1, overlap);
    const matches = byLesson.get(
      sectionKeyOf(entry.unit.grade, entry.unit.chapter, entry.unit.section),
    );
    if (matches?.length !== 1 || matches[0].id !== entry.unit.id)
      return decide("unit-mismatch");
    if (duplicateIds.has(entry.id)) return decide("batch-condition-conflict");
    if (byExternalId.has(entry.id))
      return decide("bank-external-id-conflict", 1);

    const { body } = entry;
    const conflicts = (byUnit.get(entry.unit.id) ?? []).filter(
      ({ keys: existing, row }) =>
        row.content === body.content ||
        existing.numbers === keys.numbers ||
        existing.conditions === keys.conditions ||
        existing.textbookStem === keys.textbookStem ||
        existing.family === keys.family,
    );
    if (!conflicts.length) return decide("manual-pending-input");
    if (conflicts.length !== 1)
      return decide("bank-conflict", conflicts.length);
    const { row } = conflicts[0];
    const exact =
      row.content === body.content &&
      row.answer === body.answer &&
      row.solution === body.solution &&
      row.source === body.source &&
      row.pool === body.pool &&
      row.difficulty === body.difficulty &&
      row.problemType === body.problemType &&
      row.questionType === entry.questionType &&
      row.directUseAllowed &&
      !row.figureSvg &&
      !row.figureUrls.length &&
      !row.choiceFigureIndex.length;
    return decide(
      exact &&
        row.reviewStatus === "pending" &&
        problemIneligibleCode(row) === "notApproved"
        ? "existing-pending-confirm-manually"
        : "bank-conflict",
      1,
    );
  });
}
