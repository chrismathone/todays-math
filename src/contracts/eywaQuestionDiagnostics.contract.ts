import { z } from "zod";
import { difficultySchema, uuidSchema } from "./common.contract";
import { CURRICULUM_CONTENT_DOMAINS } from "@/lib/problem/metadata/curriculum";

export const diagnosticContentDomainSchema = z.enum(CURRICULUM_CONTENT_DOMAINS);
export const diagnosticAbilityDomainSchema = z.enum([
  "calculation",
  "understanding",
  "reasoning",
  "problem_solving",
]);

const label = (max: number) => z.string().trim().min(1).max(max);
export const diagnosticUnitSchema = z.strictObject({
  grade: label(10),
  chapter: label(100),
  section: label(100),
});

const points = z.number().finite().nonnegative();
export const diagnosticItemSchema = z
  .strictObject({
    problemId: uuidSchema,
    problemCode: label(16),
    sequence: z.number().int().nonnegative(),
    unit: diagnosticUnitSchema,
    difficulty: difficultySchema,
    contentDomain: diagnosticContentDomainSchema.nullable(),
    abilityDomain: diagnosticAbilityDomainSchema.nullable(),
    typeKey: label(300).nullable(),
    typeLabel: label(200).optional(),
    correct: z.boolean(),
    earnedPoints: points,
    maxPoints: points,
  })
  .refine((item) => item.earnedPoints <= item.maxPoints);

export const diagnosticItemsSchema = z
  .array(diagnosticItemSchema)
  .min(1)
  .max(1000)
  .refine(
    (items) =>
      new Set(items.map((item) => item.sequence)).size === items.length &&
      new Set(items.map((item) => item.problemId)).size === items.length,
  );

export const eywaQuestionDiagnosticsSchema = z.strictObject({
  version: z.literal(1),
  sourceResultId: uuidSchema,
  items: diagnosticItemsSchema,
});

export type DiagnosticItem = z.infer<typeof diagnosticItemSchema>;
export type EywaQuestionDiagnostics = z.infer<
  typeof eywaQuestionDiagnosticsSchema
>;
