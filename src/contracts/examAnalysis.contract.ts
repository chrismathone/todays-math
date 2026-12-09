import { z } from "zod";
import type { AnalyzedQuestion } from "@/lib/exam-analysis/types";
import type { ExamStats } from "@/lib/exam-analysis/shared/exam-stats";
import { examPaperCreateSchema } from "@/lib/exam-analysis/schemas";
import {
  ENGLISH_ABILITY_KEYS,
  ENGLISH_QUESTION_TYPE_KEYS,
} from "@/lib/exam-analysis/english/constants";
import { englishQuestionAnalysisSchema } from "@/lib/exam-analysis/english/question-evidence-schema";

/**
 * 기출분석 API 계약(`/api/exam-analysis/**`) — 화면과 라우트가 같은 꼴을 읽는다.
 * 시험지 · 분석의 칸은 mathlab 그대로(`mathlab_exam_paper` · `mathlab_exam_analysis`)이고, 수학만 다룬다.
 */

export const EXAM_PAPER_STATUSES = [
  "PENDING",
  "ANALYZING",
  "COMPLETED",
  "FAILED",
] as const;
export type ExamPaperStatus = (typeof EXAM_PAPER_STATUSES)[number];
/** 총평이 저장돼 있나 — 만드는 것은 다른 갈래(ea-commentary)다 */
export type ExamCommentaryState = "ready" | "failed" | "none";
export type ExamPerson = { id: string; name: string };

export type ExamPaperListItem = {
  id: string;
  title: string;
  grade: string;
  category: string | null;
  schoolName: string | null;
  status: ExamPaperStatus;
  analysisStep: number;
  createdAt: string;
  teacher: ExamPerson;
  totalQuestions: number | null;
  totalPoints: number | null;
  commentary: ExamCommentaryState;
};

export const examPaperListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).max(10_000).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
  grade: z.string().max(30).optional(),
  status: z.enum(EXAM_PAPER_STATUSES).optional(),
  commentary: z.enum(["ready", "failed", "none"]).optional(),
  teacherId: z.string().uuid().optional(),
  q: z.string().max(100).optional(),
});
export type ExamPaperListQuery = z.infer<typeof examPaperListQuerySchema>;

export type ExamPaperListResponse = {
  data: ExamPaperListItem[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    /** 거르기 칸 «만든 사람» — 보이는 범위 안에서 시험지를 올린 사람 */
    owners: ExamPerson[];
    /** 이 계정이 시험지를 올릴 수 있나 — 지점이 없으면 false(단추 자리에 까닭을 보인다) */
    canUpload: boolean;
  };
};

/** 만들기 — mathlab 꼴 메타 + 올린 파일의 키(서명 주소로 이 지점 폴더에 올린 것) */
export const examPaperCreateRequestSchema = examPaperCreateSchema
  .omit({ subject: true, examType: true, studentId: true, unit: true })
  .extend({
    fileKeys: z.array(z.string().max(300)).min(1).max(10),
  })
  .strict();
export type ExamPaperCreateRequest = z.infer<
  typeof examPaperCreateRequestSchema
>;

export const examUploadUrlRequestSchema = z
  .object({
    files: z
      .array(
        z
          .object({
            name: z.string().min(1).max(200),
            type: z.enum([
              "application/pdf",
              "image/png",
              "image/jpeg",
              "image/webp",
            ]),
            size: z.number().int().min(1),
          })
          .strict(),
      )
      .min(1)
      .max(10),
  })
  .strict();
export type ExamUploadUrlResponse = {
  data: { key: string; uploadUrl: string; contentType: string }[];
};

/** 분석 사용량 — `summary.usage` 에 남는다(일반 AI 사용량 표는 없다) */
export type ExamAnalysisUsage = {
  model: string;
  calls: number;
  inputTokens: number;
  outputTokens: number;
  cacheReadInputTokens: number;
  cacheCreationInputTokens: number;
  costNanoUsd: number | null;
  costUsd: number | null;
};

export type ExamAnalysisView = {
  id: string;
  questions: AnalyzedQuestion[];
  summary: Record<string, unknown> | null;
  modelVersion: string | null;
  totalQuestions: number | null;
  totalPoints: number | null;
  analyzedAt: string | null;
  analyzedBy: ExamPerson | null;
};

export type ExamPaperDetail = {
  id: string;
  title: string;
  grade: string;
  category: string | null;
  schoolName: string | null;
  schoolId: string | null;
  examScope: unknown;
  examStats: ExamStats | null;
  fileType: string;
  fileCount: number;
  status: ExamPaperStatus;
  analysisStep: number;
  errorMessage: string | null;
  createdAt: string;
  updatedAt: string;
  teacher: ExamPerson;
  analysis: ExamAnalysisView | null;
  /** 저장된 총평 첫머리(읽기만) — 만들기 · 고치기는 다른 갈래 */
  commentary: {
    state: ExamCommentaryState;
    overallComment: string | null;
    /**
     * 저장된 총평 전체(V3 총평지가 그린다 — ea-commentary). `ready` 일 때만 실리고 그 밖에는 null ·
     * 칸이 없는 옛 응답은 undefined. 크기: mathlab 데모 시험지 셋의 V3 총평이 JSON 27.5–29.7KB.
     * 재분석 중에는 옛 총평이 남아 있어 4초마다 다시 읽을 때도 실린다.
     */
    result?: Record<string, unknown> | null;
  };
};

/** 문항 교정 — mathlab `questions/[questionNumber]` 의 수학 칸 그대로 */
export const MATH_QUESTION_TYPES = [
  "number",
  "change_relation",
  "shape_measure",
  "data_possibility",
  "algebra",
  "function",
  "geometry",
  "statistics",
] as const;
export const MATH_ABILITIES = [
  "calculation",
  "understanding",
  "problem_solving",
  "reasoning",
] as const;
export const examQuestionPatchSchema = z
  .object({
    topic: z.string().max(200).optional(),
    confidence: z.number().min(0).max(1).optional(),
    difficulty: z.enum(["1", "2", "3", "4", "5"]).optional(),
    points: z.number().min(0).max(100).optional(),
    question_type: z.enum(MATH_QUESTION_TYPES).optional(),
    ability_domain: z.enum(MATH_ABILITIES).optional(),
    /** 화면이 본 분석 — 그 사이 재분석됐으면 409 */
    analysisId: z.string().max(40),
  })
  .strict();
export type ExamQuestionPatch = z.infer<typeof examQuestionPatchSchema>;

/**
 * 영어 문항 교정(`/api/exam-analysis/english/[id]/questions/[n]` — 오늘 영어 «기출분석», 2026-12-08).
 * 칸은 수학과 같고 허용값만 영어다(유형 6 · 능력 5 — en-v1.6.0 영어 행동영역). 문항 근거 기록(`english_analysis`)도 받는다
 * (계획 §6.4 — mathlab 영어 갈래의 근거 저장 검증 그대로).
 */
export const englishExamQuestionPatchSchema = examQuestionPatchSchema
  .extend({
    question_type: z.enum(ENGLISH_QUESTION_TYPE_KEYS).optional(),
    ability_domain: z.enum(ENGLISH_ABILITY_KEYS).optional(),
    english_analysis: englishQuestionAnalysisSchema.optional(),
  })
  .strict();
export type EnglishExamQuestionPatch = z.infer<
  typeof englishExamQuestionPatchSchema
>;
