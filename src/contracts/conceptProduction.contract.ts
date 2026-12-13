/** 오늘의 개념 · 제작 도구의 서명 원문과 관리자 목록은 다른 계약이다. */
import { z } from "zod";
import { isoDateTimeSchema } from "./common.contract";
import {
  canonicalVideoUrlSchema,
  conceptLectureDraftSchema,
  conceptLectureStatusSchema,
  CONCEPT_LECTURE_LIMITS,
} from "./conceptLecture.contract";
import { unitCodePrefixSchema } from "./problemCode.contract";

export const PRODUCTION_MAX_BYTES = 1024 * 1024;
export const PRODUCTION_JOB_PREFIX = "lecture-pilot:";
const id = z
  .string()
  .max(CONCEPT_LECTURE_LIMITS.sourceJobIdMax - PRODUCTION_JOB_PREFIX.length)
  .regex(/^[a-zA-Z0-9][a-zA-Z0-9_-]*$/);
export const sha256Schema = z.string().regex(/^[0-9a-f]{64}$/);
const privacy = z.enum(["unlisted", "private", "public", "unknown"]);
const limit = 1000;

export const productionEntrySchema = conceptLectureDraftSchema
  .pick({ title: true, disclosure: true })
  .extend({
    lectureId: id,
    unitCode: unitCodePrefixSchema,
    seconds: z.int32().nonnegative(),
    videoSha256: sha256Schema,
    upload: z
      .strictObject({
        url: canonicalVideoUrlSchema,
        sha256: sha256Schema,
        privacyStatus: privacy,
      })
      .nullable(),
  });
export type ProductionEntry = z.infer<typeof productionEntrySchema>;

export const productionListSchema = z.strictObject({
  version: z.literal(1),
  generatedAt: isoDateTimeSchema,
  entries: z
    .array(productionEntrySchema)
    .min(1)
    .max(limit)
    .refine(
      (rows) => new Set(rows.map((e) => e.lectureId)).size === rows.length,
      { error: "목록에 같은 강의가 두 번 있습니다." },
    ),
});
export type ProductionList = z.infer<typeof productionListSchema>;

export const signedProductionSchema = z.strictObject({
  payload: z.string().min(1).max(PRODUCTION_MAX_BYTES),
  signature: sha256Schema,
});
export type SignedProduction = z.infer<typeof signedProductionSchema>;

/** 주소·판정은 서버가 다시 읽는다. 확인 요청에는 상태나 영상 주소를 받지 않는다. */
const selection = {
  revision: sha256Schema,
  ids: z
    .array(id)
    .min(1)
    .max(limit)
    .refine((ids) => new Set(ids).size === ids.length),
};
export const batchRequestSchema = z.discriminatedUnion("action", [
  z.strictObject({
    action: z.literal("import"),
    document: signedProductionSchema,
  }),
  z.strictObject({ action: z.literal("preview"), ...selection }),
  z.strictObject({
    action: z.literal("apply"),
    ...selection,
    planId: sha256Schema,
    publish: z.boolean(),
  }),
]);
export type BatchRequest = z.infer<typeof batchRequestSchema>;

const rowSchema = z.strictObject({
  lectureId: id,
  title: z.string(),
  unitCode: unitCodePrefixSchema,
  grade: z.string(),
  chapter: z.string(),
  section: z.string(),
  seconds: z.int32().nonnegative(),
  videoUrl: canonicalVideoUrlSchema.nullable(),
  privacy: privacy.nullable(),
  status: conceptLectureStatusSchema.nullable(),
  action: z.enum(["create", "attach", "draft", "skip", "mismatch", "blocked"]),
  reason: z.string().min(1),
  ready: z.boolean(),
  warnings: z.array(z.string()),
  checkCount: z.int().positive().optional(),
});
export type ProductionRow = z.infer<typeof rowSchema>;
const productionViewSchema = z.strictObject({
  revision: sha256Schema,
  receivedAt: isoDateTimeSchema,
  rows: z.array(rowSchema),
});
export type ProductionView = z.infer<typeof productionViewSchema>;
export const productionResponseSchema = z.strictObject({
  data: productionViewSchema.nullable(),
});
export const productionReceiptSchema = z.strictObject({
  data: z.strictObject({
    count: z.int().positive(),
    receivedAt: isoDateTimeSchema,
  }),
});
const batchViewSchema = z.strictObject({
  rows: z.array(rowSchema).min(1),
  planId: sha256Schema,
  published: z.int().nonnegative(),
});
export type BatchView = z.infer<typeof batchViewSchema>;
export const batchResponseSchema = z.strictObject({ data: batchViewSchema });
