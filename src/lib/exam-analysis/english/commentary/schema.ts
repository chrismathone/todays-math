/**
 * 영어 총평지(V3) 바탕의 모양 — 클라이언트 안전(DB·AI SDK import 없음).
 *
 * 바탕(`EnglishCommentaryContext`)은 시험지 + 최신 분석에서 **코드가 확정한 사실**만 모은 것이다(`context.ts` 가 만든다).
 * 영어 총평지 지시문 · 거르기(`v3.ts`)와 입력 서명(`signature.ts`)이 이것만 읽는다. 저장하지 않는다 —
 * 저장은 수학 총평과 같은 칸(`mathlab_exam_analysis_extension` · agentType 'commentary')의 총평지 행이다.
 */
import { z } from "zod";
import {
  SOURCE_LABELS,
  VERIFICATION_LABELS,
  TRANSFORMATION_LABELS,
  SUBTYPE_LABELS,
  THINKING_LABELS,
  CHOICE_FORM_LABELS,
  OPTION_LANGUAGE_LABELS,
} from "../question-evidence";

/*
 * 출처 확인 상태는 둘이다(확인 · 미확인). AI 추정 출처(verification `estimated`)는 바탕에서 «미확인»으로 지운다
 * (원장님 2026-12-08 «외부 지문 · AI 추정 … 없어도 될 듯» — `context.ts` 의 `sanitizeEvidence`).
 */

function enumKeys<T extends Record<string, string>>(labels: T) {
  return z.enum(
    Object.keys(labels) as [keyof T & string, ...(keyof T & string)[]],
  );
}
const text = z.string();
const nullableText = z.string().nullable();

// ── 바탕 안의 문항 근거 (question-evidence.ts 의 EnglishQuestionAnalysis 와 같은 모양) ──
// 편집용 스키마(question-evidence-schema.ts)는 교차 규칙(superRefine)으로 쓰기를 막는다.
// 여기는 **이미 정규화된 근거**의 모양만 적는다.
export const snapshotEvidenceSchema = z
  .object({
    version: z.literal(1),
    source: z
      .object({
        kind: enumKeys(SOURCE_LABELS),
        title: nullableText,
        location: nullableText,
        evidence: nullableText,
        verification: enumKeys(VERIFICATION_LABELS),
      })
      .strict(),
    transformation: enumKeys(TRANSFORMATION_LABELS),
    transformation_evidence: nullableText,
    passage_id: nullableText,
    subtype: enumKeys(SUBTYPE_LABELS).nullable(),
    skills: z.array(text),
    thinking: enumKeys(THINKING_LABELS).nullable(),
    distractors: nullableText,
    writing_conditions: z.array(text),
    accepted_answers: nullableText,
    scoring_criteria: nullableText,
    scoring_source: nullableText,
    achievement_standards: z.array(text),
    standards_source: nullableText,
    next_practice: nullableText,
    subquestions: z.array(
      z
        .object({
          label: text,
          points: z.number().nullable(),
          conditions: z.array(text),
          scoring_criteria: nullableText,
        })
        .strict(),
    ),
    observation: z
      .object({
        respondents: z.number().int(),
        incorrect: z.number().int(),
        group: text,
        source: text,
        observed_at: nullableText,
      })
      .strict()
      .nullable(),
    // 고르는 꼴 · 선지 언어(계획 §6.5 — en-v1.6.0 에서 더함). 그 전 판으로 분석한 문항에는 없어 선택 칸이다.
    choice_form: enumKeys(CHOICE_FORM_LABELS).nullable().optional(),
    option_language: enumKeys(OPTION_LANGUAGE_LABELS).nullable().optional(),
  })
  .strict();

export const SOURCE_STATUS_KEYS = ["confirmed", "unconfirmed"] as const;
export type EnglishSourceStatus = (typeof SOURCE_STATUS_KEYS)[number];

const levelSchema = z.union([
  z.literal(1),
  z.literal(2),
  z.literal(3),
  z.literal(4),
  z.literal(5),
]);
export const QUESTION_FORMAT_KEYS = [
  "objective",
  "short_answer",
  "essay",
] as const;

export const contextQuestionSchema = z
  .object({
    /** 원본 문항 번호 문자열 그대로("서술형2" 포함). 문단이 연결한 문항(refs)의 조인 키. */
    ref: text,
    format: z.enum(QUESTION_FORMAT_KEYS),
    formatLabel: text,
    /** 영어 6유형 키 (grammar 등) — 화면은 typeLabel 만 쓴다 */
    type: nullableText,
    typeLabel: text,
    ability: nullableText,
    abilityLabel: text,
    topic: nullableText,
    /** 미확인은 null. 0으로 채우지 않는다. */
    points: z.number().nullable(),
    difficulty: levelSchema.nullable(),
    /** 난도의 근거 — 교사 판단 / AI 추정 / 미판독 */
    difficultyBasis: z.enum(["teacher", "ai", "unknown"]),
    aiComment: nullableText,
    keyVocab: z.array(z.object({ word: text, meaning: nullableText }).strict()),
    keyStructures: z.array(
      z.object({ pattern: text, meaning: nullableText }).strict(),
    ),
    evidence: snapshotEvidenceSchema,
    /** 교사가 근거를 검토·저장했는가 */
    evidenceReviewed: z.boolean(),
    subtypeLabel: nullableText,
    thinkingLabel: nullableText,
    /** 출처가 확인된 경우만 라벨, 아니면 '미확인' */
    sourceLabel: text,
    verificationLabel: text,
    /** 원문 대조 근거가 있을 때만 라벨, 아니면 null */
    transformationLabel: nullableText,
    /** 출처 확인 상태 — confirmed(시험지 명시 · 교사 확인) · unconfirmed(미확인 · AI 추정) */
    sourceStatus: z.enum(SOURCE_STATUS_KEYS),
    /** 확인된 출처 종류 이름(미확인이면 null) */
    sourceKindLabel: nullableText,
    /** 난도의 까닭(difficulty_reason) — 있을 때만 */
    difficultyReason: nullableText,
  })
  .strict();

const examStatsSchema = z
  .object({
    subjectAverage: z.number().nullable(),
    examinees: z.number().nullable(),
    standardDeviation: z.number().nullable(),
    achievement: z
      .object({
        A: z.number().nullable(),
        B: z.number().nullable(),
        C: z.number().nullable(),
        D: z.number().nullable(),
        E: z.number().nullable(),
      })
      .strict()
      .nullable(),
    source: nullableText,
    enteredBy: nullableText,
    enteredAt: nullableText,
  })
  .strict();

export const englishCommentaryContextSchema = z
  .object({
    contextVersion: z.literal(1),
    analysisId: text,
    exam: z
      .object({
        examPaperId: text,
        title: nullableText,
        schoolName: nullableText,
        grade: nullableText,
        year: nullableText,
        semester: nullableText,
        /** '중간' | '기말' | '모의' | null */
        categoryKo: nullableText,
        examCategory: z.enum(["MIDTERM", "FINAL", "MOCK", "OTHER"]).nullable(),
        isMock: z.boolean(),
        scopeTopics: z.array(text),
      })
      .strict(),
    totals: z
      .object({
        /** 신고 문항 수 · 만점 · 완결성(분석 요약) — 입력 서명에 든다 */
        declaredQuestions: z.number().nullable(),
        declaredPoints: z.number().nullable(),
        completeness: z.enum(["ok", "incomplete", "unverifiable"]).nullable(),
      })
      .strict(),
    difficulty: z
      .object({
        /** 1~5 단계별 문항 수 */
        counts: z.array(z.number().int()).length(5),
        unknown: z.number().int(),
        teacher: z.number().int(),
        ai: z.number().int(),
      })
      .strict(),
    evidence: z
      .object({
        /** 출처가 확인된 문항 수 */
        verifiedSources: z.number().int(),
        /** 응답 기록이 있는 문항 수 */
        observed: z.number().int(),
      })
      .strict(),
    flags: z
      .object({
        hasListening: z.boolean(),
        /** 서술형·단답형(직접 답을 쓰는 형식)이 하나라도 있는가 — 형식 기준, 영작 유형 객관식은 제외 */
        hasWrittenResponse: z.boolean(),
      })
      .strict(),
    /** 학교 공지 실측 지표 — 사람이 입력한 값이 있을 때만 */
    examStats: examStatsSchema.nullable(),
    questions: z.array(contextQuestionSchema),
  })
  .strict();

export type EnglishCommentaryContext = z.infer<
  typeof englishCommentaryContextSchema
>;
export type EnglishCommentaryContextQuestion = z.infer<
  typeof contextQuestionSchema
>;
