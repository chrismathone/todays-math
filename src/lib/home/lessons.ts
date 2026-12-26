/**
 * 수학 홈의 «오늘 수업» — 하루치 시간표에 그날의 시험지를 붙인다.
 *
 * 줄이 서는 반은 둘이다: 그날 수업이 있는 반, 그리고 수업은 없지만 그날 날짜의 시험지가 있는 반(교시를 못 받은 반 ·
 * 보강). 뒤엣것을 빼면 «지난 초안 10장»을 눌러 그날로 가도 시험지가 안 보인다.
 * 시간표가 하나도 없는 학원(에이와를 안 쓰는 곳)은 가를 것이 없어 반을 모두 세운다.
 *
 * 소유 범위는 다른 목록과 같은 함수로만 정한다 — 반 `accessibleClassesWhere` · 시험지 `accessibleTestsWhere` ·
 * 학생 수 `student:read` 의 반. 종강 · 비활성 반은 뺀다(`operationalClassListWhere`).
 */
import type { Prisma } from "@prisma/client";

import type { HomeLesson, HomeLessons } from "@/contracts/home.contract";
import {
  accessibleClassesWhere,
  accessibleTestsWhere,
  currentEnrollmentWhere,
} from "@/lib/classAccess";
import {
  CLASS_OWNER_NAME,
  mineRank,
  showsClassOwner,
  toClassOwner,
} from "@/lib/class/classOwner";
import { operationalClassListWhere } from "@/lib/class/operationalClass";
import { db } from "@/lib/db";
import { kstDateOf } from "@/lib/kstDate";
import type { ScopeViewer } from "@/lib/ownerScope";
import { GENERAL_TESTS } from "@/lib/tests/generalTests";
import { weekdayKeyOf } from "@/lib/tests/lessonDay";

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
    db.class.findMany({
      where: classWhere,
      select: {
        id: true,
        name: true,
        grade: true,
        userId: true,
        eywaSchedules: true,
        ...CLASS_OWNER_NAME,
      },
    }),
    testWhere
      ? db.test.findMany({
          where: { AND: [testWhere, { testDate: dateOf(day) }] },
          orderBy: [{ createdAt: "asc" }, { id: "asc" }],
          select: {
            id: true,
            classId: true,
            testType: true,
            status: true,
            autoDraftRunId: true,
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
  const sheetsOf = new Map<string, HomeLesson["sheets"]>();
  for (const test of tests) {
    const list = sheetsOf.get(test.classId) ?? [];
    list.push({
      testId: test.id,
      studentName: test.studentId ? (test.student?.name ?? null) : null,
      testType: test.testType,
      status: test.status,
      auto: test.autoDraftRunId !== null,
    });
    sheetsOf.set(test.classId, list);
  }
  const onDay = classes.map((item) => ({
    item,
    times: lessonTimesOn(item.eywaSchedules, day),
  }));
  const unscheduled = onDay.filter(({ times }) => times === null).length;
  const shown = onDay.flatMap(({ item, times }) =>
    times?.length || sheetsOf.has(item.id) || unscheduled === classes.length
      ? [{ item, times: times ?? [] }]
      : [],
  );
  const ids = shown.map(({ item }) => item.id);
  const [students, units] = ids.length
    ? await Promise.all([
        studentCounts(
          new Map(shown.map(({ item, times }) => [item.id, times.length > 0])),
          studentScope,
          day,
        ),
        latestUnits(ids),
      ])
    : [new Map<string, number>(), new Map<string, string>()];

  const withOwner = showsClassOwner(viewer);
  const lessons = shown
    .map(({ item, times }): HomeLesson => ({
      classId: item.id,
      name: item.name,
      grade: item.grade,
      ...(withOwner ? { owner: toClassOwner(viewer, item) } : {}),
      times,
      students: students.get(item.id) ?? 0,
      unit: units.get(item.id) ?? null,
      sheets: (sheetsOf.get(item.id) ?? []).sort((a, b) =>
        (a.studentName ?? "").localeCompare(b.studentName ?? "", "ko"),
      ),
    }))
    .sort(
      (a, b) =>
        // 시간이 없는 반은 맨 아래
        (a.times[0]?.start ?? "99").localeCompare(b.times[0]?.start ?? "99") ||
        mineRank(a.owner) - mineRank(b.owner) ||
        a.name.localeCompare(b.name, "ko"),
    );
  const past = [...drafts.keys()]
    .filter((date) => date >= pastFrom && date < today)
    .sort();
  return {
    today,
    day,
    week: week.map((date) => ({
      day: date,
      lessons: classes.filter(
        (item) => lessonTimesOn(item.eywaSchedules, date)?.length,
      ).length,
      drafts: drafts.get(date) ?? 0,
    })),
    lessons,
    classes: classes.length,
    unscheduled,
    drafts: testWhere && {
      today: drafts.get(today) ?? 0,
      past: past.reduce((sum, date) => sum + drafts.get(date)!, 0),
      pastDay: past.at(-1) ?? null,
    },
  };
}

/**
 * 반마다 그날 오는 학생 수. 에이와 학생은 수강 행으로(등원 요일이 비면 모든 수업일), 그 밖의 학생은 제 반으로 센다
 * — `studentsInClassWhere` 와 같은 두 갈래다. 수업이 없는 날의 반은 요일로 거르지 않는다.
 */
async function studentCounts(
  lessonDay: ReadonlyMap<string, boolean>,
  scope: Prisma.ClassWhereInput,
  day: string,
): Promise<Map<string, number>> {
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
      select: { classId: true, studentId: true, attendanceDays: true },
    }),
    db.student.groupBy({
      by: ["classId"],
      where: { eywaBindingId: null, eywaWithdrawnAt: null, class: classes },
      _count: { _all: true },
    }),
  ]);
  const weekday = weekdayKeyOf(day);
  const seen = new Map<string, Set<string>>();
  for (const row of enrollments) {
    if (
      lessonDay.get(row.classId) &&
      row.attendanceDays.length &&
      !row.attendanceDays.includes(weekday)
    )
      continue;
    const students = seen.get(row.classId) ?? new Set<string>();
    students.add(row.studentId);
    seen.set(row.classId, students);
  }
  const counts = new Map([...seen].map(([id, set]) => [id, set.size]));
  for (const row of own)
    counts.set(row.classId, (counts.get(row.classId) ?? 0) + row._count._all);
  return counts;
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
