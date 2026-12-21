import { z } from "zod";
import { uuidSchema } from "./common.contract";
import { REASONING_DIFFICULTIES } from "./difficulty";
import { EXAM_STUDY_LIMITS } from "./examStudy.contract";

export const choiceStockId = z.string().regex(/^mcq-stock-[a-f0-9]{64}$/);
const digest = z.string().regex(/^[a-f0-9]{64}$/);
const selection = z.strictObject({
  id: choiceStockId,
  candidateDigest: digest,
  proofDigest: digest,
});
export const choiceStockLessonGrade = z.enum([
  "초3",
  "초4",
  "초5",
  "초6",
  "중1",
  "중2",
  "중3",
]);

const G3_REVIEWED_LESSONS: Readonly<Record<string, readonly string[]>> = {
  기본: ["1-2-1", "2-3-1"],
  응용: ["2-3-1"],
  심화하: ["2-3-1"],
  심화중: (
    "1-1-1 1-1-2 1-1-3 1-1-4 1-2-1 1-2-2 1-2-3 1-2-4 1-2-5 " +
    "1-3-1 1-3-2 1-3-4 1-4-1 1-4-2 1-4-4 1-5-1 1-5-2 1-5-3 1-5-4 1-5-5 1-5-6 " +
    "1-6-1 1-6-2 1-6-3 1-6-4 1-6-5 1-6-6 1-6-7 2-2-1 2-2-2 2-3-1 2-3-2 2-3-3 " +
    "2-4-4 2-4-6 2-5-1 2-5-2 2-5-4 2-5-5 2-6-1"
  ).split(" "),
  심화상: (
    "1-1-1 1-1-2 1-1-3 1-1-4 1-2-1 1-2-2 1-2-3 1-2-4 1-2-5 " +
    "1-3-1 1-3-2 1-3-3 1-3-4 1-4-1 1-4-2 1-4-3 1-4-4 1-4-5 1-5-1 1-5-2 1-5-3 1-5-4 1-5-5 1-5-6 " +
    "1-6-1 1-6-2 1-6-3 1-6-4 1-6-5 1-6-6 1-6-7 2-1-1 2-1-4 2-2-1 2-2-2 2-3-1 2-3-2 2-3-3 " +
    "2-4-2 2-4-3 2-4-4 2-4-6 2-5-1 2-5-2 2-5-4 2-5-5 2-6-1"
  ).split(" "),
};

const G4_REVIEWED_LESSONS: Readonly<Record<string, readonly string[]>> = {
  기본: ["1-4-3", "2-4-7"],
  심화하: ["1-6-2", "1-6-3", "2-2-4", "2-4-2", "2-6-1", "2-6-2"],
  심화중: (
    "1-1-1 1-1-2 1-1-3 1-1-4 1-1-5 1-1-6 1-1-7 " +
    "1-2-1 1-2-2 1-2-3 1-2-4 1-2-5 1-2-6 1-4-1 1-4-2 1-4-3 1-4-4 " +
    "1-5-2 1-5-3 1-6-2 1-6-3 1-6-4 1-6-5 2-2-3 2-2-4 2-2-5 2-3-2 " +
    "2-4-1 2-4-4 2-4-5 2-4-6 2-5-1 2-5-3 2-6-1 2-6-2 2-6-3"
  ).split(" "),
  심화상: (
    "1-1-1 1-1-2 1-1-3 1-1-4 1-1-5 1-1-6 1-1-7 " +
    "1-2-1 1-2-2 1-2-3 1-2-4 1-2-5 1-2-6 1-4-1 1-4-2 1-4-3 1-4-4 " +
    "1-5-1 1-5-2 1-5-3 1-6-1 1-6-2 1-6-3 1-6-4 1-6-5 2-1-1 2-1-3 2-1-4 " +
    "2-2-1 2-2-2 2-2-3 2-2-4 2-2-5 2-3-1 2-3-2 2-3-4 2-3-5 2-3-6 2-3-7 " +
    "2-4-1 2-4-2 2-4-3 2-4-4 2-4-5 2-4-6 2-4-7 2-5-1 2-5-2 2-6-1 2-6-2 2-6-3"
  ).split(" "),
};

export function requiresExactNativeChoice(
  grade: string,
): grade is "초3" | "초4" | "초5" {
  return grade === "초3" || grade === "초4" || grade === "초5";
}

export function isReviewedElementaryChoice({
  grade,
  section,
  difficulty,
  familyKey,
}: {
  grade: "초3" | "초4" | "초5" | "초6";
  section: string;
  difficulty: string;
  familyKey: string;
}) {
  const lessonCode = section.split(" ", 1)[0];
  return (
    (grade === "초3"
      ? G3_REVIEWED_LESSONS[difficulty]?.includes(lessonCode) === true
      : grade === "초4"
        ? G4_REVIEWED_LESSONS[difficulty]?.includes(lessonCode) === true
        : difficulty === "심화중" ||
          difficulty === "심화상" ||
          (grade === "초5" &&
            lessonCode === "2-3-1" &&
            difficulty === "심화하")) &&
    /^\d-\d-\d+$/.test(lessonCode) &&
    familyKey === `mcq:${grade}:${lessonCode}:${difficulty}`
  );
}

export const choiceStockAdoptionRequestSchema = z.strictObject({
  manifestDigest: digest,
  items: z
    .array(selection)
    .min(1)
    .max(EXAM_STUDY_LIMITS.maxQuestions)
    .refine(
      (items) => new Set(items.map(({ id }) => id)).size === items.length,
    ),
});
export type ChoiceStockAdoptionRequest = z.infer<
  typeof choiceStockAdoptionRequestSchema
>;

const recipe = selection
  .extend({
    unit: z.strictObject({
      id: uuidSchema,
      grade: choiceStockLessonGrade,
      chapter: z.string().min(1),
      section: z.string().min(1),
    }),
    difficulty: z.enum(REASONING_DIFFICULTIES),
    familyKey: z.string().min(1),
    familyVersion: z.string().min(1),
    seed: z.number().int(),
    variant: z.number().int().nonnegative(),
    origin: z.enum([
      "registered-replay",
      "separately-authored",
      "stock-only-adaptation",
    ]),
  })
  .refine(({ unit, familyKey, difficulty, origin }) => {
    if (!requiresExactNativeChoice(unit.grade) && unit.grade !== "초6")
      return true;
    return (
      origin === "registered-replay" &&
      isReviewedElementaryChoice({
        ...unit,
        grade: unit.grade,
        difficulty,
        familyKey,
      })
    );
  });

export const choiceStockManifestSchema = z.strictObject({
  version: z.literal(1),
  stockSnapshot: z.iso.datetime(),
  manifestDigest: digest,
  entries: z
    .array(recipe)
    .min(1)
    .refine(
      (entries) => new Set(entries.map(({ id }) => id)).size === entries.length,
    ),
});
export type ChoiceStockManifest = z.infer<typeof choiceStockManifestSchema>;
export type ChoiceStockRecipe = z.infer<typeof recipe>;

export const choiceStockAdoptionResponseSchema = z.strictObject({
  data: z
    .strictObject({
      created: z.number().int().nonnegative(),
      existing: z.number().int().nonnegative(),
      items: z
        .array(
          z.strictObject({
            externalId: choiceStockId,
            problemId: uuidSchema,
            reviewStatus: z.enum(["pending", "approved"]),
          }),
        )
        .min(1)
        .max(EXAM_STUDY_LIMITS.maxQuestions),
    })
    .refine(
      ({ created, existing, items }) =>
        created + existing === items.length &&
        new Set(items.map(({ externalId }) => externalId)).size ===
          items.length &&
        new Set(items.map(({ problemId }) => problemId)).size === items.length,
    ),
});
