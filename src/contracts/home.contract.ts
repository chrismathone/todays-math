/**
 * «오늘 작업»(두 제품의 홈)이 읽는 값 — 수학 `GET /api/home/lessons` · 영어 `GET /api/english/home`.
 *
 * 둘 다 읽기만 한다. 홈은 «지금 무엇을 할 차례인가»를 보이는 자리라, 목록 화면이 이미 가진 값을 다시 계산하지 않고
 * 하루치만 가볍게 묻는다. 셀 수 없는 값은 0 이 아니라 null 이다(화면은 그 칸을 그리지 않는다).
 */
import { z } from "zod";

import { classOwnerSchema } from "./class.contract";
import { dataResponseSchema } from "./common.contract";

const daySchema = z.iso.date();
const timeSchema = z.string().regex(/^\d{2}:\d{2}$/);
const countSchema = z.number().int().min(0);

/** `day` 를 안 주면 오늘(KST). */
export const homeLessonsQuerySchema = z.strictObject({
  day: daySchema.optional(),
});

export const homeSheetSchema = z.strictObject({
  testId: z.uuid(),
  /** null = 반 전체에게 낸 시험지 */
  studentName: z.string().nullable(),
  testType: z.enum(["daily", "review"]),
  status: z.enum(["draft", "confirmed", "printed"]),
  /** 아침 자동 출제가 세운 시험지인가 */
  auto: z.boolean(),
});
export type HomeSheet = z.infer<typeof homeSheetSchema>;

export const homeLessonSchema = z.strictObject({
  classId: z.uuid(),
  name: z.string(),
  grade: z.string(),
  /** 담당 — 관리자에게만 실린다(D-132) */
  owner: classOwnerSchema.optional(),
  /** 그날의 수업 시간 — 이어진 교시는 한 칸. 비어 있으면 그날 수업은 없고 시험지만 있는 반이다. */
  times: z.array(z.strictObject({ start: timeSchema, end: timeSchema })),
  /** 그날 오는 학생 수(등원 요일을 본다) */
  students: countSchema,
  /** 반 진도의 마지막 소단원 — 기록 전이면 null */
  unit: z.string().nullable(),
  sheets: z.array(homeSheetSchema),
});
export type HomeLesson = z.infer<typeof homeLessonSchema>;

export const homeWeekDaySchema = z.strictObject({
  day: daySchema,
  /** 그날 수업이 있는 반 수 */
  lessons: countSchema,
  /** 확인 전(초안) 시험지 수 */
  drafts: countSchema,
});
export type HomeWeekDay = z.infer<typeof homeWeekDaySchema>;

export const homeLessonsSchema = z.strictObject({
  /** 서버가 본 오늘(KST) */
  today: daySchema,
  /** 지금 보는 날 */
  day: daySchema,
  /** 보는 날이 든 주 — 월요일부터 일곱 날 */
  week: z.array(homeWeekDaySchema).length(7),
  lessons: z.array(homeLessonSchema),
  /** 운영 반 수 */
  classes: countSchema,
  /** 수업 시간표를 못 받은 반 — 시간표에 설 수 없어 따로 알린다. 모든 반이 그러면 `lessons` 에 반이 다 실린다. */
  unscheduled: countSchema,
  /**
   * 확인 전(초안) 시험지 — 어느 날을 보고 있든 오늘 기준이다. 시험지를 볼 수 없는 계정이면 null.
   * 지난 것은 이레까지만 센다: 확인 없이 두는 학원이면 끝없이 쌓여 할 일의 뜻을 잃는다.
   */
  drafts: z
    .strictObject({
      today: countSchema,
      past: countSchema,
      /** 지난 초안이 있는 가장 가까운 날 */
      pastDay: daySchema.nullable(),
    })
    .nullable(),
});
export type HomeLessons = z.infer<typeof homeLessonsSchema>;
export const homeLessonsResponseSchema = dataResponseSchema(homeLessonsSchema);

export const homeEnglishTaskSchema = z.strictObject({
  id: z.uuid(),
  title: z.string(),
  startDate: daySchema,
  /** null = 마감 없음 */
  endDate: daySchema.nullable(),
  /** 받는 학생 수 */
  targets: countSchema,
  /** 지문 과제는 제출한 학생, 듣기 과제는 오늘 몫을 푼 학생 */
  done: countSchema,
  /** 교사의 판정을 기다리는 답 — 듣기 과제는 늘 0 */
  pending: countSchema,
  /** 듣기 과제 — 오늘이 푸는 요일인가. 지문 과제는 늘 true */
  dueToday: z.boolean(),
});
export type HomeEnglishTask = z.infer<typeof homeEnglishTaskSchema>;

export const homeEnglishSchema = z.strictObject({
  today: daySchema,
  /** null = 이 계정이 쓰지 않는 과제(메뉴 · 서버 스위치) */
  reading: z.array(homeEnglishTaskSchema).nullable(),
  listening: z.array(homeEnglishTaskSchema).nullable(),
  /** 읽지 못한 과제 — 화면이 «없음»과 가른다 */
  failed: z.array(z.enum(["reading", "listening"])),
});
export type HomeEnglish = z.infer<typeof homeEnglishSchema>;
export const homeEnglishResponseSchema = dataResponseSchema(homeEnglishSchema);
