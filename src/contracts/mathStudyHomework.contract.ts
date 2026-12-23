/**
 * 수학 학습실 과제(배정) — 교사가 미리 정한 설정으로 반 · 학생에게 내고, 학생은 학습 홈에서 그날 몫을 한다.
 *
 * 원장님 2026-12-23: «영어듣기처럼 바로 그냥 수학 학습실로 들어갈 수 있게 · 개념학습을 기본으로 하고 이후에
 * 연산 학습실은 추가로 더 얼마든지 · 영어듣기처럼 사전에 원하는 세팅으로 학생들에게 배정할 수 있게».
 *
 * - 과제 = 단원(차례대로 돈다) × 게임 × 하루 판 수 × 요일 × 기간. 기본 게임은 개념 게임.
 * - 그날 몫: 과제의 게임마다 `roundsPerGame` 판을 그 날짜 · 그 과제로 남기면 끝(`math_arcade_round.homework_*`).
 * - 그날의 단원: 기간 안의 «과제 날»을 1일차부터 세어 `chapterKeys[(n - 1) % 길이]`(`src/lib/math-study/plan.ts`).
 * - 과제 밖의 자유 연습(연산 포함)은 언제나 열려 있고 횟수 제한이 없다 — 과제 칸 없이 남는다.
 * 본뜬 것: 영어 듣기 연습 숙제(`listeningPracticeHomework.contract.ts`).
 */
import { z } from "zod";
import { isArcadeChapter } from "@/lib/math-arcade/pool";
import { ARCADE_GAME_IDS } from "@/lib/math-arcade/types";
import { isoDateSchema, uuidSchema } from "./common.contract";

export const MATH_STUDY_CHAPTERS_MAX = 24;
export const MATH_STUDY_ROUNDS_MAX = 5;
export const MATH_STUDY_CLASSES_MAX = 30;
export const MATH_STUDY_STUDENTS_MAX = 300;
/** 기간 상한(일) — 듣기 숙제와 같다. */
export const MATH_STUDY_SPAN_DAYS_MAX = 366;
/** 학생 홈이 «밀린 몫»으로 보여 주는 날 수 — 듣기 숙제와 같다. */
export const MATH_STUDY_LATE_DAYS = 7;

/** 과제를 새로 만들 때 미리 골라 두는 게임 — 개념 게임 전부(원장님 «개념학습을 기본으로»). */
export const MATH_STUDY_DEFAULT_GAMES = [
  "truth",
  "chosung",
  "board",
] as const satisfies readonly (typeof ARCADE_GAME_IDS)[number][];

const unique = <T>(list: readonly T[]) => new Set(list).size === list.length;

export const mathStudyHomeworkSettingsSchema = z.strictObject({
  /** `학년::대단원`(학습실 단원 목록의 열쇠). 과제 날마다 차례로 돈다. */
  chapterKeys: z
    .array(
      z
        .string()
        .max(120)
        .refine(isArcadeChapter, { message: "학습실에 없는 단원입니다." }),
    )
    .min(1, { message: "단원을 하나 이상 고르세요." })
    .max(MATH_STUDY_CHAPTERS_MAX)
    .refine(unique, { message: "같은 단원이 두 번 있습니다." }),
  /** 그날 할 게임 — 목록 차례대로 보인다. */
  games: z
    .array(z.enum(ARCADE_GAME_IDS))
    .min(1, { message: "게임을 하나 이상 고르세요." })
    .max(ARCADE_GAME_IDS.length)
    .refine(unique, { message: "같은 게임이 두 번 있습니다." }),
  /** 게임마다 하루에 할 판 수. */
  roundsPerGame: z.number().int().min(1).max(MATH_STUDY_ROUNDS_MAX),
  /** ISO 요일(1 = 월 … 7 = 일). */
  weekdays: z
    .array(z.number().int().min(1).max(7))
    .min(1, { message: "요일을 하나 이상 고르세요." })
    .max(7)
    .refine(unique, { message: "같은 요일이 두 번 있습니다." }),
});
export type MathStudyHomeworkSettings = z.infer<
  typeof mathStudyHomeworkSettingsSchema
>;

export const mathStudyHomeworkCreateSchema = z
  .strictObject({
    /** 화면이 «출제» 한 번에 한 번 짓는다 — 다시 보내도 한 벌. */
    requestId: uuidSchema,
    classIds: z.array(uuidSchema).max(MATH_STUDY_CLASSES_MAX).default([]),
    studentIds: z.array(uuidSchema).max(MATH_STUDY_STUDENTS_MAX).default([]),
    settings: mathStudyHomeworkSettingsSchema,
    startDate: isoDateSchema,
    endDate: isoDateSchema,
  })
  .refine((input) => input.classIds.length + input.studentIds.length > 0, {
    message: "대상을 고르세요.",
    path: ["classIds"],
  })
  .refine((input) => input.startDate <= input.endDate, {
    message: "끝나는 날이 시작하는 날보다 이릅니다.",
    path: ["endDate"],
  })
  .refine(
    (input) =>
      (Date.parse(input.endDate) - Date.parse(input.startDate)) / 86_400_000 <
      MATH_STUDY_SPAN_DAYS_MAX,
    { message: "기간은 1년을 넘을 수 없습니다.", path: ["endDate"] },
  );
export type MathStudyHomeworkCreate = z.infer<
  typeof mathStudyHomeworkCreateSchema
>;

export const mathStudyTargetSchema = z.strictObject({
  studentId: uuidSchema,
  name: z.string(),
  classId: uuidSchema.nullable(),
  className: z.string().nullable(),
  revoked: z.boolean(),
});

export const mathStudyHomeworkSchema = z.strictObject({
  id: uuidSchema,
  settings: mathStudyHomeworkSettingsSchema,
  startDate: isoDateSchema,
  endDate: isoDateSchema,
  cancelledAt: z.string().nullable(),
  createdAt: z.string(),
  targets: z.array(mathStudyTargetSchema),
});
export type MathStudyHomework = z.infer<typeof mathStudyHomeworkSchema>;

export const mathStudyHomeworkListResponseSchema = z.strictObject({
  data: z.strictObject({ homeworks: z.array(mathStudyHomeworkSchema) }),
});
export const mathStudyHomeworkResponseSchema = z.strictObject({
  data: z.strictObject({ homework: mathStudyHomeworkSchema }),
});

/** 그날 몫 안의 게임 하나 — `done` 은 남긴 판 수(그날 · 그 과제), `need` 는 `roundsPerGame`. */
export const mathStudyDayGameSchema = z.strictObject({
  game: z.enum(ARCADE_GAME_IDS),
  done: z.number().int().min(0),
  need: z.number().int().min(1),
});

/** 학생의 그날 몫 하나. */
export const mathStudyDaySchema = z.strictObject({
  homeworkId: uuidSchema,
  date: isoDateSchema,
  /** 기간 안의 몇 번째 과제 날인가(1부터) · 전체 과제 날 수 */
  day: z.number().int().min(1),
  days: z.number().int().min(1),
  chapterKey: z.string(),
  chapterTitle: z.string(),
  grade: z.string(),
  games: z.array(mathStudyDayGameSchema),
  complete: z.boolean(),
});
export type MathStudyDay = z.infer<typeof mathStudyDaySchema>;

/** GET /api/learn/math-study/today — 오늘 몫과 밀린 몫(최근 `MATH_STUDY_LATE_DAYS`일, 안 끝난 것만). */
export const mathStudyTodayResponseSchema = z.strictObject({
  data: z.strictObject({
    today: isoDateSchema,
    days: z.array(mathStudyDaySchema),
    late: z.array(mathStudyDaySchema),
  }),
});

/** 한 판을 과제의 몫으로 남길 때 판 기록(`arcadeRoundInputSchema`)에 붙는 칸. */
export const arcadeRoundHomeworkSchema = z.strictObject({
  id: uuidSchema,
  date: isoDateSchema,
});
export type ArcadeRoundHomework = z.infer<typeof arcadeRoundHomeworkSchema>;

/** GET /api/math-study/classes — 대상 고르기의 반 · 학생(듣기의 `ListeningClassOption` 과 같은 꼴). */
export const mathStudyClassOptionSchema = z.strictObject({
  id: uuidSchema,
  name: z.string(),
  grade: z.string(),
  students: z.array(z.strictObject({ id: uuidSchema, name: z.string() })),
});
export type MathStudyClassOption = z.infer<typeof mathStudyClassOptionSchema>;
export const mathStudyClassesResponseSchema = z.strictObject({
  data: z.array(mathStudyClassOptionSchema),
});
