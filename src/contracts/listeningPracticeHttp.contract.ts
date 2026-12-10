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
/** 네 회차를 다 돌면 — 같은 학년 한 단계 위(기본) · 다음 학년 · 멈춤(`homework.ts` HOMEWORK_AFTER_ROUNDS 와 같은 값) */
export const practiceAfterRoundsSchema = z.enum([
  "nextLevel",
  "nextGrade",
  "stop",
]);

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

/**
 * 숙제 설정 — 서일 숙제 설정의 기능(분석 보고서 §4.1)을 교사 Wire A(원장님 2026-12-11)의 칸으로.
 * 요일 · 하루 문항 수 · 기간 · 난이도 · 받아쓰기(없음 · 전부 · 틀린 것만)와 형(교사가 정한다) · 합격선 · 미달이면 다시 ·
 * 네 회차를 다 돌면. 쉬는 날 달력은 없다(요일과 기간으로만).
 */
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
    /** 기본형(핵심어 빈칸) · 심화형(문장 전체) — 숙제는 교사가 정한다(학생이 고르지 않는다) */
    dictationForm: practiceDictationFormSchema.default("basic"),
    passMark: z.number().int().min(50).max(100).default(70),
    /** 합격선 미달이면 그 문항 받아쓰기를 다시(Wire A 의 기본은 켬) · 끄면 «미달»로 넘긴다 */
    retryBelowPass: z.boolean().default(true),
    afterRounds: practiceAfterRoundsSchema.default("nextLevel"),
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

export const practiceRunStartSchema = z
  .strictObject({
    setId: z.uuid(),
    itemId: z.uuid(),
    /** 숙제로 푸는 판이면 그 숙제 */
    homeworkId: z.uuid().optional(),
    /** 숙제의 그날 — 없으면 오늘(학원 날짜). 늦은 숙제는 기한 뒤 7일까지 */
    homeworkDate: practiceDateSchema.optional(),
    /** 혼자 연습의 받아쓰기 형 — 학생이 회차를 시작할 때 한 번 고른다(숙제 판은 교사의 형을 쓰고 이 값은 안 본다) */
    dictationForm: practiceDictationFormSchema.optional(),
    /** «틀린 문항 연습하기» — 이 실전에서 틀린 문항이면 그 틀림을 «첫 번째 틀림»으로 이어받는다(혼자 연습만) */
    fromExamId: z.uuid().optional(),
  })
  .refine((v) => v.homeworkId !== undefined || v.dictationForm !== undefined, {
    path: ["dictationForm"],
    message: "혼자 연습은 받아쓰기 형을 골라 주세요.",
  })
  .refine((v) => v.homeworkId !== undefined || v.homeworkDate === undefined, {
    path: ["homeworkDate"],
    message: "숙제 날짜는 숙제 판에만 씁니다.",
  })
  .refine((v) => v.homeworkId === undefined || v.fromExamId === undefined, {
    path: ["fromExamId"],
    message: "실전에서 잇는 판은 혼자 연습입니다.",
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
  /** 재생을 시작했다 — 문항마다 한 번(두 번째는 409 `ALREADY_PLAYED`) */
  z.strictObject({ type: z.literal("played"), index: examIndex }),
  z.strictObject({ type: z.literal("audioEnded"), index: examIndex }),
  z.strictObject({
    type: z.literal("answer"),
    index: examIndex,
    choice: z.number().int().min(1).max(5),
  }),
  /** 다음 문항으로 — 답을 골랐으면 언제든 · 안 골랐으면 음성 끝 + 10초(마감) 뒤에만(그 전은 409 `NOT_YET`) */
  z.strictObject({ type: z.literal("next"), index: examIndex }),
]);
export const practiceExamCommandSchema = z.strictObject({
  revision: z.number().int().min(1),
  event: practiceExamEventSchema,
});

/**
 * 학생 리포트(A4)의 기간 — 둘 다 주거나 둘 다 뺀다(한쪽만은 400 · 검토 S6). 빼면 **지난달**(학원 날짜 — KST 1일 0시가
 * 경계 · 1월이면 전해 12월 · 원장님 2026-12-11 «월 1회 인쇄»). 검사표의 기본(이번 달)과 다르다. `homeworkId` 를 주면 그 숙제만
 */
export const practiceStudentReportQuerySchema = z
  .strictObject({
    from: practiceDateSchema.optional(),
    to: practiceDateSchema.optional(),
    homeworkId: z.uuid().optional(),
  })
  .refine((q) => (q.from === undefined) === (q.to === undefined), {
    path: ["to"],
    message: "기간은 시작날과 끝날을 함께 주세요.",
  })
  .refine((q) => !q.from || !q.to || q.from <= q.to, {
    path: ["to"],
    message: "끝날이 시작날보다 앞입니다.",
  })
  .refine(
    (q) =>
      !q.from ||
      !q.to ||
      (Date.parse(`${q.to}T00:00:00Z`) - Date.parse(`${q.from}T00:00:00Z`)) /
        86_400_000 <=
        366,
    { path: ["to"], message: "기간은 1년을 넘을 수 없습니다." },
  );
export type PracticeStudentReportQuery = z.infer<
  typeof practiceStudentReportQuerySchema
>;

/** 학생 회차 기록(학생 Hi-fi 대표 숫자 «한 번에 맞힌 수 / 문항 수 · 받아쓰기 평균») — `setId` 를 주면 그 회차만 */
export const practiceRecordsQuerySchema = z.strictObject({
  setId: z.uuid().optional(),
});
export type PracticeRecordsQuery = z.infer<typeof practiceRecordsQuerySchema>;

/**
 * 학생 회차 기록의 응답 — 학생이 판을 하나라도 연 회차마다 한 줄(회차 차례: 학년 · 해 · 회 · 난이도 이름).
 * «한 번에 맞힘»은 그 문항을 **처음 푼 판**(혼자 연습 · 실전 · 숙제 어느 것이든)의 처음 고른 답으로 센다(원장님
 * 2026-12-11) — 교사 회차 리포트 · 검사표 · A4 와 한 셈. 받아쓰기 평균은 문항마다 마지막으로 끝낸 판의 점수.
 */
export interface PracticeStudentRecords {
  rounds: {
    setId: string;
    grade: string;
    year: number;
    round: number;
    kind: string;
    total: number;
    /** 끝낸 문항 */
    done: number;
    firstTryCorrect: number;
    dictationAverage: number | null;
    /** 다시 듣기에서 문장을 튼 횟수의 합 */
    sentencePlays: number;
    byType: Record<
      string,
      { total: number; done: number; firstTryCorrect: number }
    >;
  }[];
}
