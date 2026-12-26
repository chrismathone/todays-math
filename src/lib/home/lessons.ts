/**
 * 수학의 «오늘 수업» — 하루치 시간표에 그날의 학생과 시험지를 붙인다.
 *
 * 줄이 서는 반은 둘이다: 그날 수업이 있는 반, 그리고 수업은 없지만 그날 날짜의 시험지가 있는 반(교시를 못 받은 반 ·
 * 보강). 뒤엣것을 빼면 «지난 초안 10장»을 눌러 그날로 가도 시험지가 안 보인다.
 * 시간표가 하나도 없는 학원(에이와를 안 쓰는 곳)은 가를 것이 없어 반을 모두 세운다.
 *
 * 소유 범위는 다른 목록과 같은 함수로만 정한다 — 반 `accessibleClassesWhere` · 시험지 `accessibleTestsWhere` ·
 * 학생 이름 `student:read` 의 반. 종강 · 비활성 반은 뺀다(`operationalClassListWhere`).
 */
import type { Prisma } from "@prisma/client";

import type {
  HomeClass,
  HomeLessons,
  HomeWork,
} from "@/contracts/home.contract";
import {
  accessibleClassesWhere,
  accessibleTestsWhere,
  currentEnrollmentWhere,
} from "@/lib/classAccess";
import { operationalClassListWhere } from "@/lib/class/operationalClass";
import { db } from "@/lib/db";
import { kstDateOf } from "@/lib/kstDate";
import type { ScopeViewer } from "@/lib/ownerScope";
import { GENERAL_TESTS } from "@/lib/tests/generalTests";
import { weekdayKeyOf } from "@/lib/tests/lessonDay";

import {
  byLessonTime,
  byName,
  HOME_CLASS_SELECT,
  homeClassHead,
} from "./classes";
import { addDays, weekOf } from "./day";
import { lessonTimesOn } from "./lessonTimes";

/** 확인하지 않고 지나간 시험지를 찾는 폭 */
const PAST_DRAFT_DAYS = 7;
const dateOf = (day: string) => new Date(`${day}T00:00:00Z`);
const dayOf = (date: Date) => date.toISOString().slice(0, 10);

export async function loadHomeLessons(
  viewer: ScopeViewer,
  options: {
    day?: string;
    /** 시험지를 볼 수 있는 계정인가 — 아니면 시험지를 읽지도 싣지도 않는다 */
    sheets: boolean;
    now?: Date;
  },
): Promise<HomeLessons> {
  const now = options.now ?? new Date();
  const today = kstDateOf(now);
  const day = options.day ?? today;
  const week = weekOf(day);
  const [classScope, studentScope, testScope] = await Promise.all([
    accessibleClassesWhere(viewer, "class:read", { now }),
    accessibleClassesWhere(viewer, "student:read", { now }),
    options.sheets ? accessibleTestsWhere(viewer) : null,
  ]);
  const classWhere = operationalClassListWhere(classScope, now);
  // 예측 문제지는 수업에 딸린 시험지가 아니다
  const testWhere: Prisma.TestWhereInput | null = testScope && {
    AND: [
      testScope,
      GENERAL_TESTS,
      { predictionRunId: null },
      { class: classWhere },
    ],
  };
  const pastFrom = addDays(today, -PAST_DRAFT_DAYS);
  const [classes, tests, draftDays] = await Promise.all([
    db.class.findMany({ where: classWhere, select: HOME_CLASS_SELECT }),
    testWhere
      ? db.test.findMany({
          where: { AND: [testWhere, { testDate: dateOf(day) }] },
          orderBy: [{ createdAt: "asc" }, { id: "asc" }],
          select: {
            id: true,
            classId: true,
            testType: true,
            status: true,
            studentId: true,
            student: { select: { name: true } },
          },
        })
      : [],
    testWhere
      ? db.test.groupBy({
          by: ["testDate"],
          where: {
            AND: [
              testWhere,
              { status: "draft" },
              {
                OR: [
                  {
                    testDate: { gte: dateOf(week[0]!), lte: dateOf(week[6]!) },
                  },
                  { testDate: { gte: dateOf(pastFrom), lte: dateOf(today) } },
                ],
              },
            ],
          },
          _count: { _all: true },
        })
      : [],
  ]);

  const drafts = new Map(
    draftDays.map((row) => [dayOf(row.testDate), row._count._all]),
  );
  const testsOf = new Map<string, typeof tests>();
  for (const test of tests)
    testsOf.set(test.classId, [...(testsOf.get(test.classId) ?? []), test]);
  const lessonsOn = (date: string) =>
    classes.filter((item) => lessonTimesOn(item.eywaSchedules, date)?.length)
      .length;
  const unscheduled = classes.filter(
    (item) => lessonTimesOn(item.eywaSchedules, day) === null,
  ).length;
  const shown = classes
    .map((item) => homeClassHead(viewer, item, day))
    .filter(
      ({ classId, times }) =>
        times.length || testsOf.has(classId!) || unscheduled === classes.length,
    );
  const ids = shown.map((item) => item.classId!);
  const [students, units] = ids.length
    ? await Promise.all([
        studentsOf(
          new Map(shown.map((item) => [item.classId!, item.times.length > 0])),
          studentScope,
          day,
        ),
        latestUnits(ids),
      ])
    : [new Map<string, Map<string, string>>(), new Map<string, string>()];

  const past = [...drafts.keys()]
    .filter((date) => date >= pastFrom && date < today)
    .sort();
  return {
    today,
    day,
    week: week.map((date) => ({
      day: date,
      count: lessonsOn(date),
      flags: drafts.get(date) ?? 0,
    })),
    classes: shown
      .map((head): HomeClass => {
        const mine = testsOf.get(head.classId!) ?? [];
        const roster = new Map(students.get(head.classId!));
        // 오늘 오지 않는 학생의 시험지도 이름을 달고 선다
        for (const test of mine)
          if (test.studentId && test.student && !roster.has(test.studentId))
            roster.set(test.studentId, test.student.name);
        return {
          ...head,
          unit: units.get(head.classId!) ?? null,
          students: [...roster]
            .map(([id, name]) => ({ id, name }))
            .sort(byName),
          works: (["daily", "review"] as const).flatMap((kind): HomeWork[] => {
            const items = mine.filter((test) => test.testType === kind);
            return items.length
              ? [
                  {
                    kind,
                    taskId: null,
                    title: null,
                    endDate: null,
                    items: items.map((test) => ({
                      studentId: test.studentId,
                      state: test.status,
                      testId: test.id,
                    })),
                  },
                ]
              : [];
          }),
        };
      })
      .sort(byLessonTime),
    total: classes.length,
    unscheduled,
    drafts: testWhere && {
      today: drafts.get(today) ?? 0,
      past: past.reduce((sum, date) => sum + drafts.get(date)!, 0),
      pastDay: past.at(-1) ?? null,
    },
  };
}

/**
 * 반마다 그날 오는 학생(번호 → 이름). 에이와 학생은 수강 행으로(등원 요일이 비면 모든 수업일), 그 밖의 학생은 제 반으로
 * 찾는다 — `studentsInClassWhere` 와 같은 두 갈래다. 수업이 없는 날의 반은 요일로 거르지 않는다.
 */
async function studentsOf(
  lessonDay: ReadonlyMap<string, boolean>,
  scope: Prisma.ClassWhereInput,
  day: string,
): Promise<Map<string, Map<string, string>>> {
  const classes = { AND: [{ id: { in: [...lessonDay.keys()] } }, scope] };
  const [enrollments, own] = await Promise.all([
    db.studentEnrollment.findMany({
      where: {
        AND: [
          currentEnrollmentWhere(day),
          { class: classes },
          {
            student: {
              eywaBindingId: { not: null },
              isTest: false,
              eywaWithdrawnAt: null,
            },
          },
        ],
      },
      select: {
        classId: true,
        studentId: true,
        attendanceDays: true,
        student: { select: { name: true } },
      },
    }),
    db.student.findMany({
      where: { eywaBindingId: null, eywaWithdrawnAt: null, class: classes },
      select: { id: true, name: true, classId: true },
    }),
  ]);
  const weekday = weekdayKeyOf(day);
  const found = new Map<string, Map<string, string>>();
  const add = (classId: string, id: string, name: string) => {
    const list = found.get(classId) ?? new Map<string, string>();
    found.set(classId, list.set(id, name));
  };
  for (const row of enrollments)
    if (
      !lessonDay.get(row.classId) ||
      !row.attendanceDays.length ||
      row.attendanceDays.includes(weekday)
    )
      add(row.classId, row.studentId, row.student.name);
  for (const row of own) add(row.classId, row.id, row.name);
  return found;
}

/** 반 진도의 마지막 소단원 — 고르는 차례는 `/api/progress` 와 같다. */
async function latestUnits(ids: string[]): Promise<Map<string, string>> {
  const rows = await db.class.findMany({
    where: { id: { in: ids } },
    select: {
      id: true,
      progresses: {
        where: { studentId: null, retiredAt: null },
        orderBy: [{ recordedAt: "desc" }, { createdAt: "desc" }],
        take: 1,
        select: { unit: { select: { chapter: true, section: true } } },
      },
    },
  });
  return new Map(
    rows.flatMap((row) => {
      const unit = row.progresses[0]?.unit;
      const name = unit?.section || unit?.chapter;
      return name ? [[row.id, name] as const] : [];
    }),
  );
}
