import { scanWrittenNameViewSchema } from "./conceptBlankScanName.contract";
import { z } from "zod";
import { CONCEPT_BLANK_FORMS } from "./conceptBlank.contract";
import {
  scanGradeLabelSchema,
  scanGradeSchema,
  scanReadSchema,
  scanReadTagsSchema,
  scanSlotSchema,
  scanSubmissionStateSchema,
} from "./conceptBlankScan.contract";
import { scanRegistrationSchema } from "./conceptBlankScanPhoto.contract";
import {
  SCAN_MARKER_IDS,
  scanBoxSchema,
} from "./conceptBlankScanIssued.contract";
import { STUDIO_AI_IMAGE_BUDGET } from "@/lib/studio-ai/limits";

const id = z.string().min(1).max(240);
export const scanRevisionSchema = z.number().int().nonnegative();
export const scanStartInputSchema = z.strictObject({
  assignmentId: z.uuidv4().optional(),
  printedSheetId: z.uuid(),
  studentId: z.uuid().optional(),
  requestId: z.uuid(),
});
export const scanPhotoInputSchema = z.strictObject({
  revision: scanRevisionSchema,
  imageDataUrl: z.string().min(1).max(STUDIO_AI_IMAGE_BUDGET),
  /** 모서리를 못 맞춘 사진이라도 이대로 올린다(교사가 «이대로 진행»을 고른 때). */
});
export const scanJobInputSchema = z.strictObject({
  revision: scanRevisionSchema,
  kind: z.enum(["read", "grade"]),
});
export const scanCorrectionInputSchema = z
  .strictObject({
    revision: scanRevisionSchema,
    readId: z.uuid(),
    slotId: id,
    resolution: z.enum(["text", "blank", "review"]),
    text: z.string().max(12_000),
  })
  .superRefine((value, ctx) => {
    if (value.resolution === "text" ? !value.text.trim() : value.text !== "")
      ctx.addIssue({
        code: "custom",
        message: "입력한 글과 확인 상태가 맞지 않습니다.",
      });
  });
export const scanOverrideInputSchema = z.strictObject({
  revision: scanRevisionSchema,
  targetId: id,
  label: scanGradeLabelSchema,
  reason: scanGradeSchema.shape.reason,
});

export const scanPublicSnapshotSchema = z.strictObject({
  version: z.literal(1),
  sheetCode: z.string().nullable(),
  pageCount: z.number().int().positive(),
  pages: z.array(
    z.strictObject({
      number: z.number().int().positive(),
      form: z.enum(CONCEPT_BLANK_FORMS),
      questions: z.array(
        z.strictObject({
          id,
          number: z.number().int().positive(),
          prompt: z.string(),
        }),
      ),
      slots: z.array(scanSlotSchema),
    }),
  ),
});
const correction = z.strictObject({
  id: z.uuid(),
  readId: z.uuid(),
  slotId: id,
  resolution: z.enum(["text", "blank", "review"]),
  text: z.string(),
  directlyEntered: z.literal(true),
  by: z.enum(["student", "teacher"]),
  sequence: z.number().int().positive(),
  at: z.iso.datetime(),
});
const grade = z.strictObject({
  id: z.uuid(),
  targetId: id,
  page: z.number().int().positive(),
  questionId: id,
  slotIds: z.array(id),
  unit: z.enum(["문항", "빈칸", "이름표", "설명 칸", "개념"]),
  label: scanGradeLabelSchema,
  reason: scanGradeSchema.shape.reason,
  directlyEntered: z.boolean(),
  origin: z.enum(["rule", "model", "teacher"]),
  /**
   * 자동 채점이 이 목표의 판정을 돌려주지 않았다(채점 때 적은 값 — 옛 판정은 서버가 판정 글로 가른다).
   * 화면이 `SCAN_REVIEW_BASIS_HEADER` 로 물을 때만 싣는다 — 없는 응답(되돌린 서버)이면 화면이 판정 글로 가른다.
   */
  modelRowMissing: z.boolean().optional(),
  /** 발행 스냅숏이 교사 확인으로 정한 목표 — 흐린 칸이 있어도 이 까닭을 함께 보인다(물을 때만 · 없으면 그 전처럼) */
  manualReview: z.boolean().optional(),
  sequence: z.number().int().positive(),
  at: z.iso.datetime(),
});
/** Explicit public fields; stored answer/rubric/layout artifacts and object keys never cross this boundary. */
export const scanSubmissionViewSchema = z.strictObject({
  studentLinkMethod: z.literal("assigned-qr").optional(),
  assignmentId: z.uuidv4().optional(),
  id: z.uuid(),
  printedSheetId: z.uuid(),
  student: z.strictObject({
    id: z.uuid(),
    name: z.string(),
    className: z.string(),
  }),
  writtenName: scanWrittenNameViewSchema.nullable().optional(),
  canChangeStudent: z.boolean().optional(),
  role: z.enum(["student", "teacher"]),
  state: scanSubmissionStateSchema,
  revision: scanRevisionSchema,
  job: z
    .strictObject({
      kind: z.enum(["read", "grade"]),
      startedAt: z.iso.datetime(),
      waiting: z.boolean().optional(),
    })
    .nullable(),
  lastError: z.string().nullable(),
  snapshot: scanPublicSnapshotSchema,
  photos: z.array(
    z.strictObject({
      id: z.uuid(),
      page: z.number().int().positive(),
      version: z.number().int().positive(),
      width: z.number().int().positive().max(10000),
      height: z.number().int().positive().max(10000),
      registration: scanRegistrationSchema,
      available: z.boolean(),
      expiresAt: z.iso.datetime(),
    }),
  ),
  readings: z.array(
    z.strictObject({
      id: z.uuid(),
      slotId: id,
      photoId: z.uuid(),
      status: scanReadSchema.shape.status,
      text: z.string(),
      /** 읽는 모델이 본 표지 — null 은 2026-12-07 표지 칸이 서기 전의 읽기 */
      /** 읽는 모델이 본 표지 — `null` 은 표지 칸이 서기 전의 읽기 · 물을 때만 싣는다 */
      tags: scanReadTagsSchema.nullable().optional(),
    }),
  ),
  corrections: z.array(correction),
  grades: z.array(grade),
  /**
   * 문항 번호를 인쇄한 자리(A4 mm) — 사진 위 ○·△·× 를 그 번호에 쓴다(원장님 2026-12-04 «문항위에다가»).
   * 번호를 재지 못한 옛 지면에는 없다 — 그때는 첫 답 칸 곁에 쓴다.
   */
  questionSpots: z
    .array(
      z.strictObject({
        page: z.number().int().positive(),
        questionId: id,
        x: z.number().finite().nonnegative(),
        y: z.number().finite().nonnegative(),
        width: z.number().finite().positive(),
        height: z.number().finite().positive(),
      }),
    )
    .max(8000)
    .optional(),
});
export type ScanSubmissionView = z.infer<typeof scanSubmissionViewSchema>;
/**
 * «?» 이유 저장(2026-12-07)의 새 칸 — 읽기 표지 · 판정 응답 없음 · 교사 확인 문항 · 요약 상세의 표지 — 을 받겠다는 요청 머리글(값 "1").
 * 그 전 판 화면의 응답 계약은 모르는 칸을 거절하므로(엄격) 묻는 화면에만 싣는다 — 배포 전에 열어 둔 탭이 «새로고침» 오류로 막히지 않게.
 * 옛 서버는 머리글을 무시하므로(되돌림) 새 화면은 이 칸이 없는 응답도 읽는다. 질의 값이 아닌 까닭: 요약의 질의는 모르는 값을 400 으로 거절한다.
 */
/** 배포 전 열어 둔 탭은 새 응답 필드를 거절한다. */
export const SCAN_ASSIGNMENT_HEADER = "x-scan-assignment";
export const SCAN_REVIEW_BASIS_HEADER = "x-scan-review-basis";
export type ScanStartInput = z.infer<typeof scanStartInputSchema>;
export type ScanPhotoInput = z.infer<typeof scanPhotoInputSchema>;
export type ScanCorrectionInput = z.infer<typeof scanCorrectionInputSchema>;
export type ScanOverrideInput = z.infer<typeof scanOverrideInputSchema>;
export type ScanJobInput = z.infer<typeof scanJobInputSchema>;

/**
 * 화면 안 카메라가 프레임마다 네 모서리 · QR 을 찾는 자리 — 학생지 쪽마다 표식 넷과 QR 상자(mm)만.
 * 답 칸 · 정답은 내려보내지 않는다(원장님 2026-12-04 «전용 카메라 앱»).
 */
export const scanCapturePageSchema = z.strictObject({
  number: z.number().int().positive(),
  width: z.literal(210),
  height: z.literal(297),
  markers: z
    .array(
      z.strictObject({
        id: z.enum(SCAN_MARKER_IDS),
        x: z.number().finite().nonnegative(),
        y: z.number().finite().nonnegative(),
      }),
    )
    .length(4),
  qr: scanBoxSchema,
});
export type ScanCapturePage = z.infer<typeof scanCapturePageSchema>;

export const scanIssueViewSchema = z.strictObject({
  assignment: z
    .strictObject({
      id: z.uuidv4(),
      kind: z.enum(["assigned", "spare"]),
      ordinal: z.number().int().positive(),
      rosterOrdinal: z.number().int().positive().optional(),
      className: z.string(),
    })
    .optional(),
  id: z.uuid(),
  title: z.string(),
  pageCount: z.number().int().positive(),
  capture: z.array(scanCapturePageSchema).max(4000).optional(),
  role: z.enum(["student", "teacher"]),
  students: z.array(
    z.strictObject({ id: z.uuid(), name: z.string(), className: z.string() }),
  ),
  hasMoreStudents: z.boolean(),
  submissions: z.array(
    z.strictObject({
      id: z.uuid(),
      studentId: z.uuid(),
      studentName: z.string(),
      state: scanSubmissionStateSchema,
      createdAt: z.iso.datetime(),
    }),
  ),
});
export type ScanIssueView = z.infer<typeof scanIssueViewSchema>;
