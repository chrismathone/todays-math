import { z } from "zod";
import {
  textbookConceptSchema,
  textbookFrozenEntrySchema,
} from "./textbookConcept.contract";
import {
  textbookConfigSchema,
  textbookEditionSchema,
  textbookExchangeSchema,
  textbookItemSchema,
  textbookSectionSchema,
  textbookUnitSchema,
  textbookVideoBindingSchema,
} from "./textbookExchange.contract";
import {
  textbookDateSchema,
  textbookHashSchema,
  textbookIdSchema,
  textbookIssueSchema,
  textbookKeySchema,
  textbookRevisionSchema,
  textbookTitleSchema,
} from "./textbookPrimitives.contract";

export const textbookRequestSchema = z.strictObject({ requestId: z.uuid() });
export const textbookVisibilitySchema = z.enum(["private", "branch"]);
export const textbookBookSummarySchema = z.strictObject({
  id: z.uuid(),
  ownerId: z.uuid(),
  ownerName: z.string().max(100),
  isOwner: z.boolean(),
  title: textbookTitleSchema,
  visibility: textbookVisibilitySchema,
  sharedBranchId: z.uuid().nullable(),
  archivedAt: textbookDateSchema.nullable(),
  createdAt: textbookDateSchema,
  updatedAt: textbookDateSchema,
  draftEditionId: z.uuid().nullable(),
  latestPublishedEditionId: z.uuid().nullable(),
  /** 목록 한 줄에 보일 범위 · 분량 — 여는 판본(주인은 초안, 그 밖은 최근 발행본)의 것. 판본이 없으면 null (2026-12-04) */
  overview: z
    .strictObject({
      schoolLevel: z.string().max(12).nullable(),
      grade: z.int().nullable(),
      semester: z.int().nullable(),
      firstSection: z.string().max(300).nullable(),
      lastSection: z.string().max(300).nullable(),
      sectionUnitCount: z.int().min(0),
      problemCount: z.int().min(0),
      sectionCount: z.int().min(0),
      /** 교재 구성(통합 · 개념 · 연습)과 목표 쪽수 — 판본 설정에서 (2026-12-09 원장님 «구성이랑 쪽수만») */
      mode: z.enum(["integrated", "concept", "practice"]).nullable().optional(),
      pageTarget: z.int().min(0).nullable().optional(),
    })
    .nullable()
    .optional(),
});
export const textbookBookListSchema = z.strictObject({
  data: z.array(textbookBookSummarySchema).max(1000),
});
/** GET /api/textbook/books/publishing — 내가 조판 중인 교재 id(목록 상태 «조판 중» · 교재 행과 따로 읽는다) */
export const textbookPublishingBooksSchema = z.strictObject({
  bookIds: z.array(z.uuid()).max(1000),
});
export const textbookCreateBookSchema = textbookRequestSchema.extend({
  config: textbookConfigSchema,
});
export const textbookUpdateBookSchema = textbookRequestSchema.extend({
  title: textbookTitleSchema.optional(),
  archived: z.boolean().optional(),
  visibility: textbookVisibilitySchema.optional(),
  sharedBranchId: z.uuid().nullable().optional(),
});
export const textbookCreateEditionSchema = textbookRequestSchema.extend({
  sourceEditionId: z.uuid().optional(),
  label: z.string().min(1).max(40),
});
export const textbookSectionRecordSchema = z.strictObject({
  id: z.uuid(),
  unitKey: textbookKeySchema,
  revision: textbookRevisionSchema,
  section: textbookSectionSchema,
  updatedAt: textbookDateSchema,
});
export const textbookOutlineUnitSchema = textbookUnitSchema
  .omit({ sections: true })
  .extend({
    sections: z
      .array(
        z.strictObject({
          id: z.uuid(),
          sectionKey: textbookKeySchema,
          title: textbookTitleSchema,
          revision: textbookRevisionSchema,
        }),
      )
      .max(500),
  });
export const textbookEditionDetailSchema = z.strictObject({
  book: textbookBookSummarySchema,
  edition: textbookEditionSchema,
  structureRevision: textbookRevisionSchema,
  config: textbookConfigSchema,
  outline: z.array(textbookOutlineUnitSchema).max(500),
  issues: z.array(textbookIssueSchema).max(20_000),
});
export const textbookSaveStructureSchema = textbookRequestSchema.extend({
  expectedRevision: textbookRevisionSchema,
  config: textbookConfigSchema,
  outline: z.array(textbookOutlineUnitSchema).max(500),
});
export const textbookSaveSectionSchema = textbookRequestSchema.extend({
  expectedRevision: z.number().int().nonnegative(),
  unitKey: textbookKeySchema,
  section: textbookSectionSchema,
});
export const textbookSaveSectionResultSchema = z.strictObject({
  section: textbookSectionRecordSchema,
  aggregateRevision: textbookRevisionSchema,
  replayed: z.boolean(),
});
export const textbookDeleteSectionSchema = textbookRequestSchema.extend({
  expectedRevision: textbookRevisionSchema,
});
export const textbookCaptureItemsSchema = textbookRequestSchema.extend({
  expectedRevision: textbookRevisionSchema,
  sectionId: z.uuid(),
  source: z.discriminatedUnion("kind", [
    z.strictObject({ kind: z.literal("test"), testId: z.uuid() }),
    z.strictObject({
      kind: z.literal("problems"),
      problemIds: z.array(z.uuid()).min(1).max(2000),
    }),
  ]),
});
/**
 * 담기가 엔진이 아닌 문항을 뺄 때의 사유(원장님 2026-12-17 «교재에는 우리 엔진 문항만»). 화면은 이 사유를 문항마다
 * 늘어놓지 않고 수를 센 한 줄로 묶는다(`captureExclusionNotice`) — 그래서 서버와 화면이 같은 글자를 이 계약에서 읽는다.
 */
export const TEXTBOOK_ENGINE_ONLY_REASON = "교재에는 엔진 문항만 담습니다.";
/** 이미 실린 배치의 «다시 고정» · «비교»가 엔진이 아닌 은행 문항을 만났을 때의 사유 — 확정본은 그대로 둔다 */
export const TEXTBOOK_ENGINE_ONLY_RECAPTURE_REASON =
  "엔진 문항이 아니라 다시 고정하지 않습니다.";
/** 엔진이 아니라 뺀 문항 수의 한 줄 — 담기(화면)와 패키지 가져오기(서버의 알림)가 같은 글자를 쓴다 */
export const textbookEngineOnlyNotice = (count: number) =>
  `엔진 문항이 아닌 ${count}문항은 담지 않았습니다.`;
export const textbookCaptureResultSchema = z.strictObject({
  items: z.array(textbookItemSchema),
  excluded: z.array(
    z.strictObject({ problemId: z.uuid(), reason: z.string().max(2000) }),
  ),
  aggregateRevision: textbookRevisionSchema,
  replayed: z.boolean(),
});
export const textbookUpdateItemSchema = textbookRequestSchema.extend({
  expectedRevision: textbookRevisionSchema,
  learningStage: textbookItemSchema.shape.learningStage.optional(),
  displayNumber: textbookItemSchema.shape.displayNumber.optional(),
  layout: textbookItemSchema.shape.layout.optional(),
  conceptKeys: textbookItemSchema.shape.conceptKeys,
  videoRequired: z.boolean().optional(),
});
/** Review claims in imported concepts are evidence only; the server stamps confirmations. */
export const textbookSaveConceptSchema = textbookRequestSchema.extend({
  expectedRevision: z.number().int().nonnegative(),
  concept: textbookConceptSchema,
  confirmBlankEntryIds: z.array(textbookIdSchema).max(2000).optional(),
  confirmLinkIds: z.array(textbookIdSchema).max(2000).optional(),
});
export const textbookConceptRecordSchema = z.strictObject({
  concept: textbookConceptSchema,
  revision: textbookRevisionSchema,
  aggregateRevision: textbookRevisionSchema,
});
export const textbookConceptCatalogSchema = z.strictObject({
  entries: z.array(textbookFrozenEntrySchema).max(2000),
  nextCursor: z.string().max(200).nullable(),
});
export const textbookArtifactSchema = z.strictObject({
  id: z.uuid(),
  kind: z.enum([
    "student-pdf",
    "answer-pdf",
    "teacher-pdf",
    "solutions-pdf",
    "spread-pdf",
    "offline-html",
    "exchange-json",
    "exchange-zip",
    "mapping-csv",
    "validation-json",
  ]),
  mimeType: z.string().max(100),
  sha256: textbookHashSchema,
  byteLength: z.number().int().nonnegative(),
  pageCount: z.number().int().nonnegative().nullable(),
});
const textbookEditionPdfKindSchema = z.enum([
  "student-pdf",
  "answer-pdf",
  "teacher-pdf",
  "solutions-pdf",
]);
export const textbookEditionPdfDetailSchema =
  textbookEditionDetailSchema.extend({
    pdfKinds: z.array(textbookEditionPdfKindSchema).max(4).optional(),
  });
export type TextbookEditionPdfKind = z.infer<
  typeof textbookEditionPdfKindSchema
>;
export const textbookPublishReserveSchema = textbookRequestSchema.extend({
  expectedRevision: textbookRevisionSchema,
  /**
   * 예약 직전 화면이 /publish/open 에서 본 열린 요청(없으면 null). 서버는 살아 있는 요청이 이것과 다르면
   * 끊지 않고 409(그 번호)를 돌려준다. 이 칸을 모르는 옛 화면(빠짐)은 살아 있는 요청을 하나도 못 끊는다.
   * 같은 요청 번호의 재시도 대조(body hash)에는 넣지 않는다 — 다시 볼 때마다 값이 달라질 수 있다.
   */
  seenOpenRequestId: z.uuid().nullable().optional(),
});
export const textbookPublishJobSchema = z.strictObject({
  requestId: z.uuid(),
  editionId: z.uuid(),
  expectedRevision: textbookRevisionSchema,
  status: z.enum([
    "reserved",
    "rendering",
    "verifying",
    "ready",
    "published",
    "failed",
  ]),
  completedSteps: z.number().int().nonnegative(),
  totalSteps: z.number().int().nonnegative(),
  issues: z.array(textbookIssueSchema).max(20_000),
  artifacts: z.array(textbookArtifactSchema).max(20),
  manifestHash: textbookHashSchema.nullable(),
  replayed: z.boolean(),
});
export const textbookPreflightSchema = z.strictObject({
  revision: textbookRevisionSchema,
  canPublish: z.boolean(),
  issues: z.array(textbookIssueSchema).max(20_000),
});
export const textbookAssignmentScopeSchema = z.discriminatedUnion("kind", [
  z.strictObject({ kind: z.literal("edition") }),
  z.strictObject({
    kind: z.literal("sections"),
    sectionIds: z.array(z.uuid()).min(1).max(500),
  }),
  z.strictObject({
    kind: z.literal("items"),
    itemIds: z.array(textbookIdSchema).min(1).max(10_000),
  }),
]);
export const textbookAssignmentSubjectSchema = z.discriminatedUnion("kind", [
  z.strictObject({ kind: z.literal("class"), classId: z.uuid() }),
  z.strictObject({ kind: z.literal("student"), studentId: z.uuid() }),
]);
export const textbookCreateAssignmentSchema = textbookRequestSchema
  .extend({
    subject: textbookAssignmentSubjectSchema,
    scope: textbookAssignmentScopeSchema,
    startsAt: textbookDateSchema,
    expiresAt: textbookDateSchema.nullable(),
  })
  .refine(
    (value) =>
      value.expiresAt === null ||
      Date.parse(value.expiresAt) > Date.parse(value.startsAt),
    "배정 만료는 시작 뒤여야 합니다.",
  );
export const textbookAssignmentSchema = z.strictObject({
  id: z.uuid(),
  editionId: z.uuid(),
  subject: textbookAssignmentSubjectSchema,
  scope: textbookAssignmentScopeSchema,
  startsAt: textbookDateSchema,
  expiresAt: textbookDateSchema.nullable(),
  revokedAt: textbookDateSchema.nullable(),
});
export const textbookReissueSchema = textbookRequestSchema.extend({
  itemIds: z.array(textbookIdSchema).min(1).max(200),
  classId: z.uuid(),
  /** Legacy request compatibility only; Test has no title field. */
  title: textbookTitleSchema.optional(),
  testType: z.enum(["daily", "review"]),
  rangeEndUnitId: z.uuid(),
});
export const textbookImportSchema = textbookRequestSchema.extend({
  mode: z.enum(["archive", "copy"]),
  uploadId: z.uuid(),
  expectedSha256: textbookHashSchema,
});
export const textbookImportResultSchema = z.strictObject({
  mode: z.enum(["archive", "copy"]),
  archiveId: z.uuid().nullable(),
  bookId: z.uuid().nullable(),
  editionId: z.uuid().nullable(),
  idMap: z
    .array(
      z.strictObject({
        namespace: z.string().max(80),
        from: textbookIdSchema,
        to: textbookIdSchema,
      }),
    )
    .max(100_000),
  issues: z.array(textbookIssueSchema).max(20_000),
  replayed: z.boolean(),
});
export const textbookVideoCreateSchema = textbookRequestSchema.extend({
  title: textbookTitleSchema,
  provider: z.literal("youtube"),
  providerVideoId: z.string().regex(/^[A-Za-z0-9_-]{11}$/),
});
export const textbookVideoSchema = z.strictObject({
  id: z.uuid(),
  title: textbookTitleSchema,
  provider: z.literal("youtube"),
  providerVideoId: z.string().regex(/^[A-Za-z0-9_-]{11}$/),
  createdAt: textbookDateSchema,
});
export const textbookBindingWriteSchema = textbookRequestSchema
  .extend({
    videoId: z.uuid(),
    startSeconds: z.number().nonnegative().max(86_400),
    endSeconds: z.number().positive().max(86_400).nullable(),
    status: textbookVideoBindingSchema.shape.status,
    expectedContentHash: textbookHashSchema,
  })
  .refine(
    (binding) =>
      binding.endSeconds === null || binding.endSeconds > binding.startSeconds,
    "종료 시점은 시작 뒤여야 합니다.",
  );
export const textbookSnapshotActionSchema = textbookRequestSchema.extend({
  expectedRevision: textbookRevisionSchema,
});
export const textbookExportResponseSchema = z.strictObject({
  data: textbookExchangeSchema,
});
export type TextbookBookSummary = z.infer<typeof textbookBookSummarySchema>;
export type TextbookEditionDetail = z.infer<typeof textbookEditionDetailSchema>;
export type TextbookSectionRecord = z.infer<typeof textbookSectionRecordSchema>;
export type TextbookOutlineUnit = z.infer<typeof textbookOutlineUnitSchema>;
export type TextbookPublishJob = z.infer<typeof textbookPublishJobSchema>;
export type TextbookArtifact = z.infer<typeof textbookArtifactSchema>;
export type TextbookAssignment = z.infer<typeof textbookAssignmentSchema>;
export type TextbookConceptRecord = z.infer<typeof textbookConceptRecordSchema>;
export type TextbookVideo = z.infer<typeof textbookVideoSchema>;
