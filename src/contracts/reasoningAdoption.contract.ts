import { z } from "zod";
import { REASONING_DIFFICULTIES } from "./difficulty";
import {
  EXAM_STUDY_LIMITS,
  examStudyCourseSchema,
  examStudyGenerateRequestSchema,
  examStudyResolveRequestSchema,
} from "./examStudy.contract";

// The generated recipe carries these fields explicitly. No generation defaults,
// school context, client-authored material or approval fields at this boundary.
const recipe = examStudyGenerateRequestSchema
  .pick({ count: true, seed: true, excludeContentDigests: true })
  .extend({
    course: examStudyCourseSchema.extract([
      "초3",
      "초4",
      "초5",
      "초6",
      "중1",
      "중2",
      "중3",
    ]),
    familyIds: examStudyGenerateRequestSchema.shape.familyIds.unwrap(),
    format: z.literal("서술형"),
    maxPerFamily: z.literal(1),
    difficulty: z.enum(REASONING_DIFFICULTIES).optional(),
  })
  .refine((r) => r.count <= r.familyIds.length);

export const reasoningAdoptionRequestSchema = z
  .strictObject({
    recipe,
    expectedDigest: examStudyResolveRequestSchema.shape.expectedDigest,
    itemIds: z
      .array(z.string().regex(/^exam-study:[a-f0-9]{32}$/))
      .min(1)
      .max(EXAM_STUDY_LIMITS.maxQuestions)
      .refine((ids) => new Set(ids).size === ids.length),
  })
  .refine((input) => input.itemIds.length <= input.recipe.count);
export type ReasoningAdoptionRequest = z.infer<
  typeof reasoningAdoptionRequestSchema
>;

const count = z
  .number()
  .int()
  .nonnegative()
  .max(EXAM_STUDY_LIMITS.maxQuestions);
export const reasoningAdoptionResponseSchema = z.strictObject({
  data: z
    .strictObject({ created: count, existing: count })
    .refine(({ created, existing }) => {
      const total = created + existing;
      return total > 0 && total <= EXAM_STUDY_LIMITS.maxQuestions;
    }),
});
export type ReasoningAdoptionResponse = z.infer<
  typeof reasoningAdoptionResponseSchema
>;
