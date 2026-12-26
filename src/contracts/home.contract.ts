/**
 * «오늘 수업»(두 제품의 홈)이 읽는 값 — 수학 `GET /api/home/lessons` · 영어 `GET /api/english/home`.
 *
 * 두 과목이 같은 꼴이다: 한 주 → 그날의 반 → 반마다의 묶음(시험지 · 과제) → 학생. 화면은 과목을 모르고 이 꼴만 그린다.
 * 둘 다 읽기만 한다. 셀 수 없는 값은 0 이 아니라 null 이다(화면은 그 칸을 그리지 않는다).
 */
import { z } from "zod";

import { classOwnerSchema } from "./class.contract";
import { dataResponseSchema } from "./common.contract";

const daySchema = z.iso.date();
const timeSchema = z.string().regex(/^\d{2}:\d{2}$/);
const countSchema = z.number().int().min(0);

/** `day` 를 안 주면 오늘(KST). */
export const homeDayQuerySchema = z.strictObject({
  day: daySchema.optional(),
});

export const HOME_WORK_KINDS = [
  /** 수학 — 일일테스트 · 확인테스트 */
  "daily",
  "review",
  /** 영어 — 지문 과제 · 듣기 과제 */
  "reading",
  "listening",
] as const;
export type HomeWorkKind = (typeof HOME_WORK_KINDS)[number];

/** 묶음 안의 한 칸 — 학생 한 명(또는 반 전체에게 낸 시험지 한 장)이 어디까지 왔나 */
export const homeWorkItemSchema = z.strictObject({
  /** null = 반 전체에게 낸 시험지 */
  studentId: z.uuid().nullable(),
  state: z.enum([
    // 시험지
    "draft",
    "confirmed",
    "printed",
    // 과제 — 아직 · 하는 중 · 답을 냈고 교사의 판정을 기다린다 · 끝냄
    "open",
    "partial",
    "pending",
    "done",
  ]),
  /** 바로 여는 시험지 — 과제에는 없다 */
  testId: z.uuid().nullable(),
});
export type HomeWorkItem = z.infer<typeof homeWorkItemSchema>;

export const homeWorkSchema = z.strictObject({
  kind: z.enum(HOME_WORK_KINDS),
  /** 과제 번호 — 시험지 묶음은 null */
  taskId: z.uuid().nullable(),
  /** 과제 이름 — 이름이 없는 과제 · 시험지 묶음은 null */
  title: z.string().nullable(),
  /** null = 마감 없음 */
  endDate: daySchema.nullable(),
  items: z.array(homeWorkItemSchema),
});
export type HomeWork = z.infer<typeof homeWorkSchema>;

export const homeClassSchema = z.strictObject({
  /** null = 반 없이 학생에게 따로 낸 과제 */
  classId: z.uuid().nullable(),
  name: z.string(),
  grade: z.string().nullable(),
  /** 담당 — 관리자에게만 실린다(D-132) */
  owner: classOwnerSchema.optional(),
  /** 그날의 수업 시간 — 이어진 교시는 한 칸. 비어 있으면 그날 수업이 없거나 시간표를 못 받은 반이다. */
  times: z.array(z.strictObject({ start: timeSchema, end: timeSchema })),
  /** 반 진도의 마지막 소단원 — 기록 전이거나 진도가 없는 과목이면 null */
  unit: z.string().nullable(),
  /** 수학은 그날 오는 학생(등원 요일을 본다) · 영어는 그날 과제를 받은 학생. 묶음에 든 학생은 늘 여기에 있다. */
  students: z.array(z.strictObject({ id: z.uuid(), name: z.string() })),
  works: z.array(homeWorkSchema),
});
export type HomeClass = z.infer<typeof homeClassSchema>;

export const homeWeekDaySchema = z.strictObject({
  day: daySchema,
  /** 수학은 그날 수업이 있는 반 수 · 영어는 그날 할 과제 수 */
  count: countSchema,
  /** 그날 챙길 것 — 수학은 확인 전(초안) 시험지 수 · 영어는 그날이 마감인 과제 수 */
  flags: countSchema,
});
export type HomeWeekDay = z.infer<typeof homeWeekDaySchema>;

/** 두 과목이 같이 쓰는 하루 */
export const homeDaySchema = z.strictObject({
  /** 서버가 본 오늘(KST) */
  today: daySchema,
  /** 지금 보는 날 */
  day: daySchema,
  /** 보는 날이 든 주 — 월요일부터 일곱 날 */
  week: z.array(homeWeekDaySchema).length(7),
  classes: z.array(homeClassSchema),
});
export type HomeDay = z.infer<typeof homeDaySchema>;

export const homeLessonsSchema = homeDaySchema.extend({
  /** 운영 반 수 */
  total: countSchema,
  /** 수업 시간표를 못 받은 반 — 시간표에 설 수 없어 따로 알린다. 모든 반이 그러면 `classes` 에 반이 다 실린다. */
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

export const homeEnglishSchema = homeDaySchema.extend({
  /** 교사의 판정을 기다리는 지문 과제 — 마감이 지난 것까지, 보는 날과 상관없다 */
  pending: z.array(
    z.strictObject({
      taskId: z.uuid(),
      title: z.string(),
      /** 판정할 답의 수 */
      count: countSchema.min(1),
    }),
  ),
  /** 읽지 못한 과제 — 화면이 «없음»과 가른다 */
  failed: z.array(z.enum(["reading", "listening"])),
});
export type HomeEnglish = z.infer<typeof homeEnglishSchema>;
export const homeEnglishResponseSchema = dataResponseSchema(homeEnglishSchema);
