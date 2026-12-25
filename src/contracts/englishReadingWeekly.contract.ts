/**
 * 오늘 영어 — 지문 과제의 «주간 오답»을 **학생에게** 보내는 꼴(보강 계획 단계 6).
 *
 * 🔴 정답 · 인정 답 · 해설 · 근거 · 채점 방식 · 전에 낸 답을 싣는 칸은 없다. 교사에게 가는 꼴(`WeeklyWrongWeek`)은 정답이 들어 있어
 *    여기 두지 않고 `src/lib/english/reading/weekly/weeklyWrong.ts` 에 둔다 — 학생 화면은 그 폴더를 못 부른다(영어 울타리 시험).
 */
import { z } from "zod";

import {
  englishReadingStudentBundleSchema,
  englishReadingStudentQuestionSchema,
} from "./englishReadingStudent.contract";

/** 되돌리는 주의 수 — 이번 주를 넣어 센다 */
export const ENGLISH_READING_WEEKLY_WEEKS = 4;

const { number, label, kind, choices, prompt, options } =
  englishReadingStudentQuestionSchema.shape;

export const englishReadingWeeklyQuestionSchema = z.strictObject({
  /** `과제 번호:문항 id` — 여러 과제의 문항이 섞이므로 문항 id 만으로는 겹친다 */
  id: z.string().regex(/^[0-9a-f-]{36}:s[1-9]\d?q[1-9]\d?$/),
  taskTitle: z.string().min(1),
  setTitle: z.string().min(1),
  number,
  label,
  kind,
  choices,
  /** 답만 넣는 과제의 문항도 발문 · 보기가 온다 */
  prompt: prompt.unwrap(),
  options: options.unwrap(),
  /** 틀린 뒤에 다시 풀어 맞혔다 */
  solvedLater: z.boolean(),
});
export type EnglishReadingWeeklyQuestion = z.infer<
  typeof englishReadingWeeklyQuestionSchema
>;

export const englishReadingWeeklyStepSchema = z.strictObject({
  /** 푸는 차례(0부터) — 그 주 전체에서 센다. 한 화면에 한 걸음만 보인다 */
  step: z.number().int().min(0),
  kind: z.enum(["변형", "독해"]),
  /** 원 지문 — 독해 걸음에만 */
  passage: z.string().min(1).nullable(),
  /** 은행 지문의 밑줄 조각과 도표, 안내문의 줄 — 과제 화면과 같은 꼴 */
  marked: englishReadingStudentBundleSchema.shape.marked,
  figure: englishReadingStudentBundleSchema.shape.figure,
  notice: englishReadingStudentBundleSchema.shape.notice,
  questions: z.array(englishReadingWeeklyQuestionSchema).min(1),
});

export const englishReadingWeeklyWeekSchema = z
  .strictObject({
    /** 월요일 · 일요일(학원 날짜) */
    from: z.iso.date(),
    to: z.iso.date(),
    /** 그 주의 오답 문항 수 · 그 가운데 다시 풀어 맞힌 수 */
    count: z.number().int().min(0),
    solvedLater: z.number().int().min(0),
    steps: z.array(englishReadingWeeklyStepSchema),
  })
  .superRefine((week, ctx) => {
    const reading = week.steps.findIndex((step) => step.kind === "독해");
    week.steps.forEach((step, index) => {
      if ((step.kind === "독해") !== (step.passage !== null))
        ctx.addIssue({
          code: "custom",
          path: ["steps", index, "passage"],
          message: "원 지문은 독해 걸음에만 싣습니다.",
        });
      if (step.kind === "변형" && reading >= 0 && index > reading)
        ctx.addIssue({
          code: "custom",
          path: ["steps", index],
          message: "변형 걸음이 원 지문보다 뒤에 있습니다.",
        });
    });
  });

export const englishReadingWeeklyViewSchema = z.strictObject({
  /** 이번 주부터 거꾸로 — 오답이 없는 주도 빈 채로 온다 */
  weeks: z
    .array(englishReadingWeeklyWeekSchema)
    .length(ENGLISH_READING_WEEKLY_WEEKS),
});
export type EnglishReadingWeeklyView = z.infer<
  typeof englishReadingWeeklyViewSchema
>;

// ─────────────────────────────────────────────
// 다시 풀기 — 보내는 것과 돌려받는 것
// ─────────────────────────────────────────────

/** 한 번에 보내는 답의 수 — 한 걸음의 문항이 더 많으면(같은 지문을 쓴 과제가 여럿일 때) 화면이 나눠 보낸다 */
export const ENGLISH_READING_WEEKLY_ANSWERS_MAX = 30;

const weeklyQuestionId = englishReadingWeeklyQuestionSchema.shape.id;

/**
 * 다시 푼 답 — 적은 문항만 채점하고 쌓는다. 비워 둔 문항도 빈 글로 보내야 채점된다(오답). `requestId` 는 채점 단추 한 번에 하나이고,
 * 같은 열쇠로 다시 보내면 처음 채점을 돌려준다. 묶음에서 빠진 문항(교사가 판정을 고침 · 과제를 취소함)이 섞이면 409 `CONFLICT`.
 */
export const englishReadingWeeklyAnswersSchema = z.strictObject({
  requestId: z.uuid(),
  /** 푼 주의 월요일 */
  week: z.iso.date(),
  answers: z.record(weeklyQuestionId, z.string().max(3_000)).refine(
    (answers) => {
      const count = Object.keys(answers).length;
      return count >= 1 && count <= ENGLISH_READING_WEEKLY_ANSWERS_MAX;
    },
    { message: "한 번에 보낼 수 있는 답의 수가 아닙니다." },
  ),
});
export type EnglishReadingWeeklyAnswers = z.infer<
  typeof englishReadingWeeklyAnswersSchema
>;

export const englishReadingWeeklyResultSchema = z.strictObject({
  /** 이번에 푼 문항마다 — 정답과 해설은 푼 뒤에만, 푼 문항의 것만 간다 */
  results: z
    .array(
      z.strictObject({
        id: weeklyQuestionId,
        /** 이번에 낸 답 */
        answer: z.string(),
        /** `pending` 은 기계가 못 가리는 답(해석 · 서술형 · 모범 답과 다른 문장 전환) — 교사의 판정 대기에 들지 않는다 */
        result: z.enum(["correct", "wrong", "pending"]),
        review: z.strictObject({
          answer: z.string(),
          explanation: z.string(),
        }),
        /** 전에 낸 틀린 답 — 안 썼으면 null */
        previous: z.string().nullable(),
      }),
    )
    .min(1),
  /** 채점을 반영한 네 주의 묶음 */
  view: englishReadingWeeklyViewSchema,
});
export type EnglishReadingWeeklyResult = z.infer<
  typeof englishReadingWeeklyResultSchema
>;
