/**
 * 오늘 영어 — 지문 과제의 **학생에게 가는** 꼴. 교사 계약과 서버 모듈을 부르지 않는다(영어 울타리 시험).
 *
 * 🔴 여기에 정답 · 인정 답 · 근거 · 채점 방식 · 원본 세트 번호를 싣는 칸은 없다. 정답과 해설은 `review` 하나로만 가고,
 *    그 칸은 정답을 연 뒤에만 채워진다(`src/lib/english/reading/projection.ts`).
 */
import { z } from "zod";

const questionId = z.string().regex(/^s[1-9]\d?q[1-9]\d?$/);

export const englishReadingStudentQuestionSchema = z.strictObject({
  id: questionId,
  /** 세트 안 번호 — 종이의 문항 번호와 같다 */
  number: z.number().int().min(1).max(30),
  /** 유형 이름 — 화면의 작은 딱지 */
  label: z.string().min(1).max(20),
  kind: z.enum(["choice", "text"]),
  /** 보기 수 — 글로 쓰는 문항은 0 */
  choices: z.number().int().min(0).max(5),
  /** 발문 — 답만 넣는 과제는 null */
  prompt: z.string().nullable(),
  /** 보기 글 — 답만 넣는 과제는 null */
  options: z.array(z.string()).max(5).nullable(),
  /** 내가 넣은 답 */
  answer: z.string().nullable(),
  /** 제출 뒤의 판정 — 푸는 중에는 null */
  result: z.enum(["correct", "wrong", "pending"]).nullable(),
  /** 정답과 해설 — 정답을 연 뒤에만 */
  review: z
    .strictObject({ answer: z.string(), explanation: z.string() })
    .nullable(),
});
export type EnglishReadingStudentQuestion = z.infer<
  typeof englishReadingStudentQuestionSchema
>;

export const englishReadingStudentBundleSchema = z.strictObject({
  /** 푸는 차례(0부터) — 과제 전체에서 센다 */
  step: z.number().int().min(0),
  /** 변형 · 독해 · 답안(답만 넣는 과제) */
  kind: z.enum(["변형", "독해", "답안"]),
  /** open: 지금 푸는 묶음 · locked: 지나온 묶음(고칠 수 없다) */
  state: z.enum(["open", "locked"]),
  /** 원 지문 — 독해 묶음에 닿았을 때만 */
  passage: z.string().nullable(),
  questions: z.array(englishReadingStudentQuestionSchema).min(1),
});

export const englishReadingStudentSetSchema = z.strictObject({
  id: z.string().regex(/^s[1-9]\d?$/),
  title: z.string().min(1),
  bundles: z.array(englishReadingStudentBundleSchema).min(1),
});

/** 새 차수를 못 여는 까닭 — 푸는 중 · 목표 달성 · 횟수 소진 · 해설을 아직 안 봄 · 판정 대기 */
export const ENGLISH_READING_BLOCK_REASONS = [
  "open",
  "passed",
  "exhausted",
  "review",
  "pending",
] as const;

export const englishReadingStudentViewSchema = z.strictObject({
  title: z.string().min(1),
  /** 마감(학원 날짜) — 없으면 null */
  dueDate: z.iso.date().nullable(),
  rules: z.strictObject({
    passMark: z.number().int().nullable(),
    maxAttempts: z.number().int().min(1),
    retryWrongOnly: z.boolean(),
    reviewBeforeRetry: z.boolean(),
    answerOnly: z.boolean(),
    timeLimitMinutes: z.number().int().nullable(),
  }),
  /** 가장 최근 차수 — 시작 전이면 null */
  attempt: z
    .strictObject({
      ordinal: z.number().int().min(1),
      status: z.enum(["open", "submitted"]),
      /** 지금 걸음과 걸음 수 */
      step: z.number().int().min(0),
      steps: z.number().int().min(1),
      /** 제출 뒤에만 */
      score: z.number().int().min(0).max(100).nullable(),
      correct: z.number().int().min(0).nullable(),
      total: z.number().int().min(1),
      /** 판정 대기가 남아 점수가 오를 수 있다 */
      provisional: z.boolean(),
    })
    .nullable(),
  /** 제출한 차수들의 점수 — 1차 · 최고 · 최종을 화면이 고른다 */
  history: z.array(
    z.strictObject({
      ordinal: z.number().int().min(1),
      score: z.number().int().min(0).max(100),
      provisional: z.boolean(),
    }),
  ),
  next: z.strictObject({
    allowed: z.boolean(),
    reason: z.enum(ENGLISH_READING_BLOCK_REASONS).nullable(),
  }),
  sets: z.array(englishReadingStudentSetSchema),
});
export type EnglishReadingStudentView = z.infer<
  typeof englishReadingStudentViewSchema
>;
