/**
 * 듣기평가 연습(D-166) — 학생 · 교사 연습 API 의 요청 계약. 주인은 `listen-feature` 갈래.
 *
 * 세트 · 문항 · 문장의 꼴은 `listeningPractice.contract.ts`(listen-core)의 것을 그대로 쓴다 — 여기서 다시 적지 않는다.
 * 학생 API: `/api/english/learn/listening/practice/**` · 교사 API: `/api/english/listening/practice/**`
 * (🔴 `/api/learn/**` 는 영어 울타리 밖이라 영어 모듈을 부를 수 없다 — `englishFence.test.ts` 의 금지 뿌리).
 */
import { z } from "zod";
import {
  listeningPracticeGradeSchema,
  listeningPracticeSetKindSchema,
} from "./listeningPractice.contract";
import { listeningQuestionTypeSchema } from "./englishListeningMetadata.contract";

const DATE = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;
export const practiceDateSchema = z
  .string()
  .regex(DATE)
  .refine(
    (v) =>
      !Number.isNaN(Date.parse(`${v}T00:00:00Z`)) &&
      new Date(`${v}T00:00:00Z`).toISOString().startsWith(v),
    "날짜를 확인해 주세요.",
  );
export const practiceMonthSchema = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/);

export const PRACTICE_DICTATION_SCOPES = ["none", "all", "wrongOnly"] as const;
export const practiceDictationFormSchema = z.enum(["basic", "advanced"]);

export const practiceHomeworkStartSchema = z.discriminatedUnion("mode", [
  z.strictObject({
    mode: z.literal("round"),
    grade: listeningPracticeGradeSchema,
    year: z.union([z.literal(2025), z.literal(2026)]),
    round: z.union([z.literal(1), z.literal(2)]),
  }),
  z.strictObject({
    mode: z.literal("type"),
    type: listeningQuestionTypeSchema.exclude(["unknown"]),
    grades: z
      .array(listeningPracticeGradeSchema)
      .min(1)
      .max(6)
      .refine((g) => new Set(g).size === g.length, "학년이 겹칩니다."),
  }),
]);

/** 숙제 설정 — 서일 숙제 설정의 기능(분석 보고서 §4.1) 중 이번에 지은 것 */
export const listeningPracticeHomeworkSettingsSchema = z
  .strictObject({
    start: practiceHomeworkStartSchema,
    /** 실제(original) · 하 · 중 · 상 */
    kind: listeningPracticeSetKindSchema,
    /** ISO 요일 1(월) ~ 7(일) */
    weekdays: z
      .array(z.number().int().min(1).max(7))
      .min(1)
      .max(7)
      .refine((w) => new Set(w).size === w.length, "요일이 겹칩니다."),
    itemsPerDay: z.number().int().min(1).max(20),
    startDate: practiceDateSchema,
    endDate: practiceDateSchema,
    dictationScope: z.enum(PRACTICE_DICTATION_SCOPES),
    /** null = 학생이 고른다 */
    dictationForm: practiceDictationFormSchema.nullable(),
    passMark: z.number().int().min(50).max(100).default(70),
    retryBelowPass: z.boolean().default(false),
  })
  .refine((s) => s.startDate <= s.endDate, {
    path: ["endDate"],
    message: "끝날이 시작날보다 앞입니다.",
  })
  .refine(
    (s) =>
      (Date.parse(`${s.endDate}T00:00:00Z`) -
        Date.parse(`${s.startDate}T00:00:00Z`)) /
        86_400_000 <=
      366,
    { path: ["endDate"], message: "기간은 1년을 넘을 수 없습니다." },
  );
export type ListeningPracticeHomeworkSettings = z.infer<
  typeof listeningPracticeHomeworkSettingsSchema
>;

export const practiceHomeworkCreateSchema = z
  .strictObject({
    /** 멱등 열쇠 — 화면이 숙제 만들기 창을 열 때 하나 짓는다. 같은 교사가 같은 열쇠로 두 번 보내면 처음 것 하나 */
    requestId: z.uuid(),
    classIds: z.array(z.uuid()).max(30).default([]),
    studentIds: z.array(z.uuid()).max(300).default([]),
    settings: listeningPracticeHomeworkSettingsSchema,
  })
  .refine((v) => v.classIds.length + v.studentIds.length > 0, {
    message: "반이나 학생을 하나 이상 고르세요.",
  });

export const practiceRevisionSchema = z.strictObject({
  revision: z.number().int().min(1),
});

export const practiceRunStartSchema = z.strictObject({
  setId: z.uuid(),
  itemId: z.uuid(),
  /** 숙제로 푸는 판이면 그 숙제. 날짜는 서버가 오늘(학원 날짜)로 정한다 */
  homeworkId: z.uuid().optional(),
});

const typed = z.string().max(200);
export const practiceRunEventSchema = z.discriminatedUnion("type", [
  z.strictObject({ type: z.literal("listened") }),
  z.strictObject({
    type: z.literal("answer"),
    choice: z.number().int().min(1).max(5),
  }),
  z.strictObject({
    type: z.literal("heard"),
    sentence: z.number().int().min(0).max(199),
  }),
  z.strictObject({ type: z.literal("translation"), on: z.boolean() }),
  z.strictObject({ type: z.literal("retry") }),
  z.strictObject({
    type: z.literal("chooseDictation"),
    form: practiceDictationFormSchema,
  }),
  z.strictObject({
    type: z.literal("dictation"),
    form: practiceDictationFormSchema,
    sentences: z
      .array(
        z.strictObject({
          index: z.number().int().min(0).max(199),
          answers: z.array(typed).max(80).optional(),
          skipped: z.boolean().optional(),
        }),
      )
      .max(200)
      .refine(
        (s) => new Set(s.map((x) => x.index)).size === s.length,
        "문장 번호가 겹칩니다.",
      ),
  }),
]);
export type PracticeRunEvent = z.infer<typeof practiceRunEventSchema>;
export const practiceRunCommandSchema = z.strictObject({
  revision: z.number().int().min(1),
  event: practiceRunEventSchema,
});

export const practiceExamStartSchema = z.strictObject({ setId: z.uuid() });
/** 화면이 보이던 문항(`current`) — 서버가 시각으로 넘겼으면 409 `MOVED_ON` 과 새 상태 */
const examIndex = z.number().int().min(0).max(199);
export const practiceExamEventSchema = z.discriminatedUnion("type", [
  z.strictObject({ type: z.literal("audioEnded"), index: examIndex }),
  z.strictObject({
    type: z.literal("answer"),
    index: examIndex,
    choice: z.number().int().min(1).max(5),
  }),
  z.strictObject({ type: z.literal("next"), index: examIndex }),
]);
export const practiceExamCommandSchema = z.strictObject({
  revision: z.number().int().min(1),
  event: practiceExamEventSchema,
});
