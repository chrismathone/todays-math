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
const recipeFor = <C extends z.ZodType>(course: C) =>
  examStudyGenerateRequestSchema
    .pick({ count: true, seed: true, excludeContentDigests: true })
    .extend({
      course,
      familyIds: examStudyGenerateRequestSchema.shape.familyIds.unwrap(),
      format: z.literal("서술형"),
      maxPerFamily: z.literal(1),
      difficulty: z.enum(REASONING_DIFFICULTIES).optional(),
    })
    .refine((r) => r.count <= r.familyIds.length);
const requestFor = <C extends z.ZodType>(course: C) =>
  z
    .strictObject({
      recipe: recipeFor(course),
      expectedDigest: examStudyResolveRequestSchema.shape.expectedDigest,
      itemIds: z
        .array(z.string().regex(/^exam-study:[a-f0-9]{32}$/))
        .min(1)
        .max(EXAM_STUDY_LIMITS.maxQuestions)
        .refine((ids) => new Set(ids).size === ids.length),
    })
    .refine((input) => input.itemIds.length <= input.recipe.count);

export const reasoningAdoptionRequestSchema = requestFor(
  examStudyCourseSchema.extract([
    "초3",
    "초4",
    "초5",
    "초6",
    "중1",
    "중2",
    "중3",
  ]),
);
/** 고등 검수 전용. 어떤 HTTP 길도 이 꼴을 받지 않으므로 고등이 공개되지 않는다. */
export const highReasoningAdoptionRequestSchema = requestFor(
  examStudyCourseSchema.extract(["공통수학1"]),
);
/** 고등 원작의 세 형식. 난이도 다섯 단계를 모두 받으며, 역시 어떤 HTTP 길도 받지 않는다. */
export const highItemAdoptionRequestSchema = z
  .strictObject({
    recipe: examStudyGenerateRequestSchema
      .pick({ count: true, seed: true, excludeContentDigests: true })
      .extend({
        // 공통수학2 부터의 과목도 같은 꼴로 받는다(검수 · 로컬 채택 도구만 — 어떤 HTTP 길도 이 꼴을 받지 않는다).
        course: examStudyCourseSchema.extract(["공통수학1", "공통수학2"]),
        familyIds: examStudyGenerateRequestSchema.shape.familyIds.unwrap(),
        format: z.enum(["객관식", "단답형", "서술형"]),
        maxPerFamily: z.literal(1),
      })
      .refine((r) => r.count <= r.familyIds.length),
    expectedDigest: examStudyResolveRequestSchema.shape.expectedDigest,
    itemIds: z
      .array(z.string().regex(/^exam-study:[a-f0-9]{32}$/))
      .min(1)
      .max(EXAM_STUDY_LIMITS.maxQuestions)
      .refine((ids) => new Set(ids).size === ids.length),
  })
  .refine((input) => input.itemIds.length <= input.recipe.count);
export type HighItemAdoptionRequest = z.infer<
  typeof highItemAdoptionRequestSchema
>;
export type HighReasoningAdoptionRequest = z.infer<
  typeof highReasoningAdoptionRequestSchema
>;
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
