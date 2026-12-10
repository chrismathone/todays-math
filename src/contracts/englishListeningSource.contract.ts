import { z } from "zod";

export const LISTENING_MAX_UPLOAD_BYTES = 64 * 1024 * 1024;
export const LISTENING_MAX_DURATION_MS = 30 * 60 * 1000;
export const LISTENING_MAX_PLAYBACK_BYTES = 336 * 1024 * 1024;
/** Existing PostgreSQL path remains bounded independently of external archive capacity. */
export const LISTENING_MAX_OWNER_BYTES = 2 ** 31 - 1;
export const LISTENING_MAX_OWNER_ASSETS = 128;
/** Leave room for HTTP envelopes below the hosting provider's request limit. */
export const LISTENING_MAX_DOCUMENT_BYTES = 3 * 1024 * 1024;

/**
 * D-166(원장님 2026-12-10) — 10-06 에 걷어낸 외부 원본 가운데 **이 범위만** 다시 들인다:
 * 2025 · 2026 전국 영어듣기능력평가 · 중1 ~ 고3 · 봄(3 · 4월) · 가을(9월) — 24회차.
 * 승인 기록은 값이 글자 그대로 이것과 같아야 한다. 범위 밖(다른 해 · 모의고사 · EBS · 옛 출처 ID)은
 * 기록이 있어도 막힌다 — 판정은 `externalSourcePolicy.ts` 한 곳.
 */
export const LISTENING_SOURCE_APPROVAL_D166 = {
  decision: "D-166",
  approvedOn: "2026-12-10",
  scope: "national_listening:2025-2026:middle1-high3",
} as const;
export const listeningSourceApprovalSchema = z.strictObject({
  decision: z.literal(LISTENING_SOURCE_APPROVAL_D166.decision),
  approvedOn: z.literal(LISTENING_SOURCE_APPROVAL_D166.approvedOn),
  scope: z.literal(LISTENING_SOURCE_APPROVAL_D166.scope),
});
export type ListeningSourceApproval = z.infer<
  typeof listeningSourceApprovalSchema
>;
/** D-166 범위 — 해 · 회차(1 = 봄 3 · 4월, 2 = 가을 9월) · 공급처. 학년은 `ENGLISH_GRADES` 여섯. */
export const LISTENING_D166_YEARS = [2025, 2026] as const;
export const LISTENING_D166_ROUND_MONTHS = { 1: [3, 4], 2: [9] } as const;
export const LISTENING_D166_PROVIDER = "시·도교육청";

export const listeningAssessmentSourceSchema = z.strictObject({
  kind: z.enum(["national_listening", "mock_exam", "other"]),
  provider: z.string().trim().min(1).max(200),
  year: z.number().int().min(1900).max(2200),
  round: z.number().int().min(1).max(10).nullable(),
  month: z.number().int().min(1).max(12).nullable(),
  originalFilename: z.string().max(200),
  /** 원장님 승인 기록. 없으면 외부 원본은 10-06 정책대로 막힌다. */
  approval: listeningSourceApprovalSchema.optional(),
});
export type ListeningAssessmentSource = z.infer<
  typeof listeningAssessmentSourceSchema
>;

/** Browser-rendered question-sheet crops contain no transcript or answer-sheet data. */
export const listeningQuestionImageSchema = z.strictObject({
  /** Missing on legacy crops: the image contains the complete question. */
  role: z.enum(["question", "visual"]).optional(),
  dataUrl: z
    .string()
    .max(300_000)
    .regex(/^data:image\/png;base64,iVBORw0KGgo[A-Za-z0-9+/]*={0,2}$/),
  width: z.number().int().min(1).max(2400),
  height: z.number().int().min(1).max(2400),
});
export type ListeningQuestionImage = z.infer<
  typeof listeningQuestionImageSchema
>;
