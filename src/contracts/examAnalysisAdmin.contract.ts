import { z } from "zod";

/**
 * 기출분석 «관리» 쪽 요청의 계약 — 관리 콘솔 «기출분석 관리»(최고관리자)와 강사 화면의 «피드백 남기기».
 * mathlab `api/exam-analysis/{feedback,question-references,learned-patterns,templates}` ·
 * `api/admin/{exam-uploads,schools}` 의 본문을 옮겼다. 오류 문구는 원본 그대로다.
 *
 * 과목은 수학만 받는다(원장님 2026-12-04 — 영어 분석 · 영어 전용 모듈은 옮기지 않는다).
 */

/** 원본 VALID_FEEDBACK_TYPES 차례 그대로 */
export const EXAM_FEEDBACK_TYPES = [
  "wrong_topic",
  "wrong_difficulty",
  "wrong_recognition",
  "other",
] as const;
export type ExamFeedbackType = (typeof EXAM_FEEDBACK_TYPES)[number];

const idString = z.string().trim().min(1).max(50);

/** 문항 번호 — 원본은 `parseInt(String(n))` · 빈 값은 null */
const questionNumber = z
  .union([z.number(), z.string()])
  .nullish()
  .transform((value) => {
    if (value === null || value === undefined || value === "") return null;
    const n = Number.parseInt(String(value), 10);
    return Number.isFinite(n) ? n : null;
  });

/** POST /api/exam-analysis/feedback — 강사 화면의 «피드백 남기기»(기출분석 메뉴 권한) */
export const examFeedbackCreateSchema = z.object({
  examPaperId: z
    .string({ error: "시험지 ID는 필수입니다" })
    .trim()
    .min(1, {
      error: "시험지 ID는 필수입니다",
    })
    .max(50),
  analysisId: idString.nullish(),
  questionNumber,
  feedbackType: z.enum(EXAM_FEEDBACK_TYPES, {
    error: `피드백 유형은 ${EXAM_FEEDBACK_TYPES.join(", ")} 중 하나여야 합니다`,
  }),
  /** 신고 때의 문항 스냅숏(JSON — 원본 `QuestionFeedbackButton` 이 보낸다: 난이도 · 유형 · 단원 · 배점 + AI 원본) */
  correction: z.json().nullish(),
  comment: z.string().max(2000).nullish(),
});
export type ExamFeedbackCreate = z.infer<typeof examFeedbackCreateSchema>;

/** PATCH 참조 문항 검토 */
export const examReferenceReviewSchema = z.object({
  reviewStatus: z.enum(["approved", "rejected"], {
    error: "검토 상태는 승인(approved) 또는 반려(rejected)만 허용됩니다",
  }),
  reviewNote: z.string().max(1000).nullish(),
});
export type ExamReferenceReview = z.infer<typeof examReferenceReviewSchema>;

const REQUIRED_REFERENCE =
  "필수 항목을 입력하세요 (과목, 학년, 난이도, 유형, 내용)";
const required = (max: number) =>
  z
    .string({ error: REQUIRED_REFERENCE })
    .trim()
    .min(1, { error: REQUIRED_REFERENCE })
    .max(max);

/** POST 참조 문항 추가(원본 OWNER+ — 화면 없음) */
export const examReferenceCreateSchema = z.object({
  subject: z.literal("MATH", { error: "과목은 MATH만 허용됩니다" }),
  grade: required(30),
  difficulty: required(20),
  questionType: required(30),
  content: required(20000),
  answer: z.string().max(5000).nullish(),
  source: z.string().max(200).nullish(),
});
export type ExamReferenceCreate = z.infer<typeof examReferenceCreateSchema>;

/** PATCH 학습 패턴 */
export const learnedPatternPatchSchema = z.object({
  isActive: z.boolean().optional(),
  isAutoApplied: z.boolean().optional(),
  confidence: z
    .number({ error: "신뢰도는 0~1 사이 숫자여야 합니다" })
    .min(0, { error: "신뢰도는 0~1 사이 숫자여야 합니다" })
    .max(1, { error: "신뢰도는 0~1 사이 숫자여야 합니다" })
    .optional(),
  description: z.string().trim().min(1).max(2000).optional(),
});
export type LearnedPatternPatch = z.infer<typeof learnedPatternPatchSchema>;

const REQUIRED_TEMPLATE =
  "필수 항목을 입력하세요 (과목, 에이전트 유형, 이름, 템플릿 내용)";
const requiredTemplate = (max: number) =>
  z
    .string({ error: REQUIRED_TEMPLATE })
    .trim()
    .min(1, { error: REQUIRED_TEMPLATE })
    .max(max);

/** POST 프롬프트 템플릿 */
export const promptTemplateCreateSchema = z.object({
  subject: z.literal("MATH", { error: "과목은 MATH만 허용됩니다" }),
  agentType: requiredTemplate(30),
  name: requiredTemplate(200),
  template: requiredTemplate(200000),
  variables: z.json().optional(),
  isActive: z.boolean().optional(),
  isDefault: z.boolean().optional(),
});
export type PromptTemplateCreate = z.infer<typeof promptTemplateCreateSchema>;

/** PATCH 프롬프트 템플릿 */
export const promptTemplatePatchSchema = z.object({
  name: z.string().trim().min(1).max(200).optional(),
  template: z
    .string({ error: "템플릿 내용은 문자열이어야 합니다" })
    .max(200000)
    .optional(),
  variables: z.json().optional(),
  isActive: z.boolean().optional(),
  isDefault: z.boolean().optional(),
});
export type PromptTemplatePatch = z.infer<typeof promptTemplatePatchSchema>;

/** DELETE 업로드 정리 — 한 번에 지우는 시험지 수의 끝 */
export const EXAM_UPLOAD_DELETE_MAX = 200;
export const examUploadDeleteSchema = z.object({
  ids: z
    .array(idString, { error: "삭제할 항목을 선택하세요" })
    .min(1, { error: "삭제할 항목을 선택하세요" })
    .max(EXAM_UPLOAD_DELETE_MAX),
});
export type ExamUploadDelete = z.infer<typeof examUploadDeleteSchema>;

/** POST 학교 관리 — 주변 학교 묶음 저장 · 빼기 · 더하기(원본 그대로) */
export const SCHOOL_GROUP_MAX = 200;
export const schoolGroupActionSchema = z.discriminatedUnion(
  "action",
  [
    z.object({
      action: z.literal("saveGroup"),
      schoolId: idString.optional(),
      schoolIds: z.array(idString).min(1).max(SCHOOL_GROUP_MAX),
    }),
    z.object({
      action: z.literal("removeFromGroup"),
      schoolId: idString,
    }),
    z.object({
      action: z.literal("addToGroup"),
      schoolId: idString,
      groupId: idString,
    }),
  ],
  { error: "유효하지 않은 요청입니다" },
);
export type SchoolGroupAction = z.infer<typeof schoolGroupActionSchema>;

/** 이 계약이 쓰는 원본 문구 — 이 밖의 글(zod 기본 문구)은 화면에 내지 않고 대신 `fallback` 을 쓴다 */
const ORIGINAL_MESSAGES = new Set([
  "시험지 ID는 필수입니다",
  `피드백 유형은 ${EXAM_FEEDBACK_TYPES.join(", ")} 중 하나여야 합니다`,
  "검토 상태는 승인(approved) 또는 반려(rejected)만 허용됩니다",
  REQUIRED_REFERENCE,
  "과목은 MATH만 허용됩니다",
  "신뢰도는 0~1 사이 숫자여야 합니다",
  REQUIRED_TEMPLATE,
  "템플릿 내용은 문자열이어야 합니다",
  "삭제할 항목을 선택하세요",
]);

/** zod 오류 → 원본 문구 하나(첫 문제의 것) · 원본에 없는 글이면 `fallback` */
export function firstIssueMessage(
  error: z.ZodError,
  fallback = "유효하지 않은 요청입니다",
): string {
  const message = error.issues[0]?.message;
  return message && ORIGINAL_MESSAGES.has(message) ? message : fallback;
}
