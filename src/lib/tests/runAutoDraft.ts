import {
  accessibleClassesWhere,
  loadOperationalRoster,
} from "@/lib/classAccess";
/**
 * **자동 초안 회차** — 계획상 수업일이거나 그날 수업보고서가 온 학생의 일일테스트 · 확인테스트 초안을 세운다
 * (D-129 ⑶⑷ · 2026-12-24 보고서 진도로 넓힘).
 *
 * 브리프: docs/planning/tracks/briefs/daily-auto-test-backend.md §2 ③
 * SSOT: docs/planning/22-daily-auto-test.md · 계약: src/contracts/dailyAutoTest.contract.ts
 *
 * ## 무엇을 **다시 짜지 않았나**
 *
 * 대상 고르기·범위(D-63)·묶기·문항 수는 **화면이 쓰는 것과 같은 함수**다
 * (`planDailyReview` → `countEligibleProblems` → `generateDraftTest`). 여기서 새로 짜면
 * 「화면에서는 되는데 새벽에는 다른 시험지가 나오는」 상태가 된다 — 그때 어느 쪽이
 * 맞는지 아무도 못 가린다.
 *
 * ## 🔴 초안까지만 (D-129 ⑶)
 *
 * 확정(`confirm`)·인쇄(`print`)는 **부르지 않는다.** 잘못 나간 시험지가 그대로 학생에게
 * 가지 않게 사람 손을 한 번 거친다. 학생에게 무엇을 보내는 길도 여기 없다.
 *
 * ## 조용히 빠지는 학생을 안 만든다
 *
 * 건너뛴 학생은 **까닭과 함께** 회차 기록(`AutoDraftRun.skips`)에 남는다. 합계만 남기면
 * 「왜 이 학생은 시험지가 없나」를 나중에 셀 수 없다.
 *
 * ## 🔴 회차 행이 **먼저** 선다 (D-133 ⑴)
 *
 * 시험지가 «어느 아침이 만들었나»를 알려면(`test.auto_draft_run_id` — 메인 «자동 출제» 표지) 초안을 세울 때
 * 회차 id 가 있어야 한다. 그래서 회차 행을 합계 0 으로 **먼저** 만들고, 그 id 로 초안을 세운 뒤, 끝에서 합계
 * (`targets` · `created` · `skipped` · `skips`)를 **고쳐 쓴다.** 대상이 0 인 날도 지금처럼 한 줄이 남는다.
 * 끝난 회차는 늘 `created + skipped = targets` 다(대상은 시험기간·범위 없음·묶음 중 한 곳에만 들고, 묶음 학생은
 * 만들거나 건너뛴다).
 *
 * **중간에 던지면**(읽기·풀 세기·합계 쓰기 — 초안 하나의 실패는 «failed» 로 삼킨다) cron 은 지금처럼 500 이고:
 *   · 이은 시험지가 **없으면** 회차 행을 지운다 — 합계 0 인 줄이 남으면 «그날 대상이 없었다»로 읽힌다.
 *   · 이은 시험지가 **있으면** 행을 남기고 거기까지의 합계를 적는다 — 지우면 SET NULL 로 표지가 사라진다.
 *     그 행은 `created + skipped < targets` 라 끝난 회차와 갈린다.
 * 정리마저 실패하면(DB 가 아예 끊긴 경우) 행이 합계 0 으로 남을 수 있다 — 보고서 plan-screen-followup ⑤-B.
 */
import { GENERAL_TESTS } from "@/lib/tests/generalTests";
import type {
  AutoDraftSkip,
  AutoDraftSummary,
} from "@/contracts/dailyAutoTest.contract";
import { db } from "@/lib/db";
import {
  planDailyReview,
  type DailyPlanRow,
} from "@/lib/daily/planDailyReview";
import { loadLastTeachableUnitId } from "@/lib/daily/teachableBoundary";
import type { SessionUser } from "@/lib/session";
import { draftCapacityOf, loadCapacityRows } from "@/lib/tests/draftCapacity";
import { generateDraftTest } from "@/lib/tests/generateDraftTest";
import { loadRecentProblemIds } from "@/lib/tests/recentProblemIds";
import { resolveRange } from "@/lib/generator/resolveRange";
import {
  applicableProgress,
  type ProgressRecordLike,
} from "@/lib/progressResolver";
import { autoDraftBindingAllowed } from "./autoDraftScope";
import { classHasLessonOn, studentHasLessonOn } from "./lessonDay";

/**
 * 에이와 수업일 학생이 «직전 수업 보고서»로 초안을 받는 기한 — 이보다 오래된 진도로는 세우지 않는다
 * (오래 빠진 학생 · 종강 직전 반). 주 1회 수업도 두 번 거르면 빠진다.
 */
const LESSON_PROGRESS_WINDOW_DAYS = 21;
const shiftDay = (day: string, days: number): string =>
  isoDay(new Date(dayDate(day).getTime() + days * 86_400_000));

/**
 * 자동으로 세우는 시험지 종류 — 일일테스트(그날 진도 소단원)와 확인테스트(D-63 범위).
 * 2026-12-24 원장님 «수업보고서로 발송한 진도에 맞춰서 일일테스트나 확인테스트가 자동으로».
 */
export const AUTO_DRAFT_KINDS = ["daily", "review"] as const;

const isoDay = (value: Date): string => value.toISOString().slice(0, 10);
const dayDate = (day: string): Date => new Date(`${day}T00:00:00.000Z`);

/** 한 회차가 지금까지 한 일 — 끝에서(또는 끊긴 자리에서) 회차 행에 그대로 적는다. */
interface Tally {
  targets: number;
  created: number;
  skips: AutoDraftSkip[];
}

export async function runAutoDraft(args: {
  /** 기준일 YYYY-MM-DD (KST — 부르는 쪽이 정한다). */
  day: string;
  /** 시험지 소유자 — `resolveAutoDraftOwner` 가 정한 원장 계정. */
  owner: SessionUser;
  /** 이 반들만 돈다(시연·검증). 비우면 소유 범위 전부. */
  classIds?: readonly string[];
}): Promise<AutoDraftSummary> {
  const { day } = args;
  // 🔴 회차 행을 **먼저** — 합계 0. 이 id 가 초안마다 실린다(D-133 ⑴).
  const run = await db.autoDraftRun.create({
    data: { day: dayDate(day), targets: 0, created: 0, skipped: 0, skips: [] },
  });
  const tally: Tally = { targets: 0, created: 0, skips: [] };
  try {
    await draftAll({ ...args, runId: run.id, tally });
    return await settle(run.id, day, tally);
  } catch (error) {
    await settleInterrupted(run.id, tally).catch((cleanup: unknown) => {
      console.error("[runAutoDraft] 끊긴 회차를 정리하지 못했다", cleanup);
    });
    throw error;
  }
}

/** 드라이런이 적는 «세울 시험지» 한 장. */
export interface PlannedDraft {
  classId: string;
  studentId: string;
  testType: (typeof AUTO_DRAFT_KINDS)[number];
  rangeStartUnitId: string | null;
  rangeEndUnitId: string;
}

/**
 * **드라이런** — 같은 대상 고르기 · 범위 · 부족 판정으로 «세울 시험지»만 돌려준다. 회차 행도 시험지도 만들지 않는다.
 * 운영 반에 초안을 세우기 전에 «무엇이 서고 누가 보나»를 재는 데 쓴다(`scripts/qa/report-autodraft/`).
 * ⚠️ 같은 회차 안의 최근 출제 제외(D-20)는 실제 초안이 없어 반영되지 않는다 — 부족은 실제보다 적게 나온다.
 */
export async function planAutoDraft(args: {
  day: string;
  owner: SessionUser;
  classIds?: readonly string[];
  bindingAllowed?: typeof autoDraftBindingAllowed;
}): Promise<{ summary: AutoDraftSummary; planned: PlannedDraft[] }> {
  const tally: Tally = { targets: 0, created: 0, skips: [] };
  const planned: PlannedDraft[] = [];
  await draftAll({ ...args, runId: "", tally, planned });
  return { summary: { day: args.day, ...totalsOf(tally) }, planned };
}

/** 대상을 고르고 초안을 세운다 — 한 일은 `tally` 에 쌓는다(던져도 거기까지는 남는다). */
async function draftAll(args: {
  day: string;
  owner: SessionUser;
  classIds?: readonly string[];
  runId: string;
  tally: Tally;
  /** 있으면 드라이런 — 출제를 부르지 않고 «세울 시험지»를 여기에 적는다(`planAutoDraft`). */
  planned?: PlannedDraft[];
  /** 연결 검사 — 드라이런만 바꿔 끼운다(로컬에는 에이와에 임대를 묻는 키가 없다). */
  bindingAllowed?: typeof autoDraftBindingAllowed;
}): Promise<void> {
  const { day, owner, runId, tally, planned } = args;
  const bindingAllowed = args.bindingAllowed ?? autoDraftBindingAllowed;

  // 소유자의 **소유 범위** 안의 반만 돈다 — 출제(`requireOwnedClass`)가 어차피 막지만, 범위 밖 반을
  // **읽지도** 않는 쪽이 맞다(2026-09-07 에 새 계정이 남의 학원 상태를 그대로 본 전례).
  // 소유자가 관리자면 전 반을 돈다(D-130 ⑸) — 시험지는 각 반 소유자의 것으로 선다(generateDraftTest).
  const scope = await accessibleClassesWhere(owner);
  const ownClasses = await db.class.findMany({
    where: args.classIds
      ? { AND: [scope, { id: { in: [...args.classIds] } }] }
      : scope,
    select: {
      id: true,
      eywaClassId: true,
      eywaBindingId: true,
      active: true,
      closedAt: true,
      eywaSchedules: true,
    },
  });
  const ownClassIds: string[] = [];
  for (const cls of ownClasses)
    if (await bindingAllowed(cls)) ownClassIds.push(cls.id);

  const planRows = ownClassIds.length
    ? await db.progressPlan.findMany({
        where: { classId: { in: ownClassIds } },
        select: {
          classId: true,
          studentId: true,
          weekdays: true,
          unitsPerLesson: true,
          startUnitId: true,
          startDate: true,
          active: true,
        },
      })
    : [];

  // 계획이 있는 반 **과 그날 수업보고서가 온 반**의 학생을 본다(2026-12-24 — 보고서 진도로 자동 출제).
  // 「그날 수업했나」의 판정은 `planDailyReview` 한 곳이다(계획의 수업일 ∪ 보고서 날짜) — 여기서는
  // 읽을 반만 넓힌다. 계획 반만 읽던 때는 보고서로만 진도가 서는 반이 판정까지 가지도 못했다.
  // 🔴 보고서 날짜는 **두 곳**에 산다 — 에이와에 안 묶인 학생은 학생 행, 에이와 반(침산)은 수강 등록 행
  //    (`StudentEnrollment.eywaLastReportDate` — 명단 `loadOperationalRoster` 도 거기서 읽는다). 학생 행만
  //    보면 침산 반은 보고서가 와도 대상이 되지 않는다(2026-12-24 공유 DB: 학생 행 0 · 수강 등록 행 12-23 46명).
  const [studentReportRows, enrollmentReportRows] = ownClassIds.length
    ? await Promise.all([
        db.student.findMany({
          where: {
            classId: { in: ownClassIds },
            eywaBindingId: null,
            eywaLastReportDate: dayDate(day),
          },
          select: { classId: true },
        }),
        db.studentEnrollment.findMany({
          where: {
            classId: { in: ownClassIds },
            endedAt: null,
            eywaLastReportDate: dayDate(day),
          },
          select: { classId: true },
        }),
      ])
    : [[], []];
  const reportClassRows = [...studentReportRows, ...enrollmentReportRows];
  // 2026-12-24 — 에이와 교시로 «오늘 수업이 있는 반»도 본다(보고서는 수업 뒤에 오므로 아침에는 그날 보고서가 없다).
  const lessonClassIds = ownClasses
    .filter(
      (c) =>
        ownClassIds.includes(c.id) &&
        classHasLessonOn(c.eywaSchedules, day) === true,
    )
    .map((c) => c.id);
  const planClassIds = [
    ...new Set([
      ...planRows.map((p) => p.classId),
      ...reportClassRows.map((r) => r.classId),
      ...lessonClassIds,
    ]),
  ];
  const students = await loadOperationalRoster(planClassIds);

  // 계획이 있는 학생이 없으면 합계 0 으로 끝난다 — 회차 행은 이미 서 있다(«안 돈 것»과 구별).
  if (students.length === 0) return;

  const studentIds = students.map((s) => s.id);
  const testDate = dayDate(day);

  // 반 진도(studentId=null)와 개별 진도를 **둘 다** 읽는다 — 어느 것이 적용되는지는
  // 제품 함수(`applicableProgress`)가 정한다. 여기서 미리 고르면 규칙이 두 벌이 된다.
  const [ownRows, classRows, units, reviews, todayTests] = await Promise.all([
    db.progress.findMany({
      where: {
        retiredAt: null,
        classId: { in: planClassIds },
        studentId: { in: studentIds },
      },
      select: {
        classId: true,
        studentId: true,
        unitId: true,
        recordedAt: true,
        createdAt: true,
      },
    }),
    db.progress.findMany({
      where: {
        retiredAt: null,
        classId: { in: planClassIds },
        studentId: null,
      },
      select: {
        classId: true,
        studentId: true,
        unitId: true,
        recordedAt: true,
        createdAt: true,
      },
    }),
    db.unit.findMany({
      select: {
        id: true,
        grade: true,
        chapter: true,
        section: true,
        orderIndex: true,
      },
    }),
    // 직전 확인테스트 — **실제로 낸 것만**(confirmed·printed, default-range 와 같은 규칙).
    db.test.findMany({
      where: {
        classId: { in: planClassIds },
        predictionRunId: null,
        ...GENERAL_TESTS,
        studentId: { in: studentIds },
        testType: "review",
        status: { in: ["confirmed", "printed"] },
      },
      orderBy: [{ testDate: "desc" }, { createdAt: "desc" }],
      select: { classId: true, studentId: true, rangeEndUnitId: true },
    }),
    // 🔴 중복 금지 — 오늘 그 학생의 같은 종류 시험지가 있으면(초안 포함) 만들지 않는다.
    db.test.findMany({
      where: {
        classId: { in: planClassIds },
        predictionRunId: null,
        ...GENERAL_TESTS,
        studentId: { in: studentIds },
        testType: { in: [...AUTO_DRAFT_KINDS] },
        testDate,
      },
      select: { classId: true, studentId: true, testType: true },
    }),
  ]);

  // 에이와 수업일 학생 — 직전 수업 보고서의 진도(L)가 기한 안이고, L 뒤로 같은 종류 시험지가 아직 없을 때만.
  // L 뒤에 이미 낸(또는 세운) 시험지가 있으면 그 종류는 «already» — 같은 보고서로 두 장이 서지 않는다.
  const windowStart = shiftDay(day, -LESSON_PROGRESS_WINDOW_DAYS);
  const recentTests = lessonClassIds.length
    ? await db.test.findMany({
        where: {
          classId: { in: lessonClassIds },
          predictionRunId: null,
          ...GENERAL_TESTS,
          studentId: { in: studentIds },
          testType: { in: [...AUTO_DRAFT_KINDS] },
          testDate: { gte: dayDate(windowStart), lte: testDate },
        },
        select: {
          classId: true,
          studentId: true,
          testType: true,
          testDate: true,
        },
      })
    : [];
  /** `${classId}/${studentId}` → 직전 수업 보고서 진도의 날(L). 수업일이 아니거나 기한 밖이면 없다. */
  const lessonProgressDay = new Map<string, string>();
  for (const s of students) {
    const scheduled = studentHasLessonOn({
      schedules: s.class.eywaSchedules,
      attendanceDays: s.attendanceDays,
      day,
    });
    if (scheduled !== true) continue;
    const applicable = applicableProgress({
      classProgress: classRows
        .filter((r) => r.classId === s.classId)
        .map(toRecord),
      studentProgress: ownRows
        .filter((r) => r.classId === s.classId && r.studentId === s.id)
        .map(toRecord),
      useIndividualProgress: s.useIndividualProgress,
    });
    const last = applicable
      .map((r) => r.recordedAt)
      .filter((d) => d <= day)
      .sort()
      .at(-1);
    if (!last || last < windowStart) continue;
    lessonProgressDay.set(`${s.classId}/${s.id}`, last);
  }

  // 🔴 계획이 **출제할 문항이 있는 마지막 차시**를 넘지 않게 한다(2026-09-18 시뮬레이션 ⑵) —
  //    없으면 중3 반이 고등(문항 0건)으로 걸어 들어가 영구히 「문항 부족」이 된다.
  const lastTeachableUnitId = await loadLastTeachableUnitId(units);

  const lastReviewByStudent = new Map<string, string | null>();
  for (const r of reviews)
    if (r.studentId && !lastReviewByStudent.has(`${r.classId}/${r.studentId}`))
      lastReviewByStudent.set(`${r.classId}/${r.studentId}`, r.rangeEndUnitId);
  const alreadyToday = new Set(
    todayTests
      .map((t) =>
        t.studentId ? `${t.classId}/${t.studentId}/${t.testType}` : null,
      )
      .filter((id): id is string => id !== null),
  );
  for (const t of recentTests) {
    if (!t.studentId) continue;
    const last = lessonProgressDay.get(`${t.classId}/${t.studentId}`);
    if (last && isoDay(t.testDate) > last)
      alreadyToday.add(`${t.classId}/${t.studentId}/${t.testType}`);
  }

  const plan = planDailyReview({
    day,
    students: students.map((s) => ({
      id: s.id,
      name: s.name,
      classId: s.classId,
      className: s.class.name,
      classGrade: s.class.grade,
      defaultProblemCount: s.class.defaultProblemCount,
      schoolLevel: s.schoolLevel,
      schoolGrade: s.schoolGrade,
      useIndividualProgress: s.useIndividualProgress,
      lastReportDate: s.eywaLastReportDate
        ? isoDay(s.eywaLastReportDate)
        : null,
      lastReportText: s.eywaLastReportText,
      scheduledToday: lessonProgressDay.has(`${s.classId}/${s.id}`),
    })),
    progressRows: [...ownRows, ...classRows].map((r) => ({
      classId: r.classId,
      studentId: r.studentId,
      unitId: r.unitId,
      recordedAt: isoDay(r.recordedAt),
      createdAt: r.createdAt.toISOString(),
    })),
    lastReviews: [...lastReviewByStudent].map(([key, rangeEndUnitId]) => ({
      classId: key.split("/")[0],
      studentId: key.split("/")[1],
      rangeEndUnitId,
    })),
    units,
    plans: planRows.map((p): DailyPlanRow => ({
      classId: p.classId,
      studentId: p.studentId,
      weekdays: p.weekdays,
      unitsPerLesson: p.unitsPerLesson,
      startUnitId: p.startUnitId,
      startDate: isoDay(p.startDate),
      active: p.active,
    })),
    lastTeachableUnitId,
  });

  // 대상 — 확인테스트는 그날 수업한 학생 전부, 일일테스트는 **그날 진도 행이 선 학생만**(아래 묶음에서 센다).
  // 계획만으로 «수업일»이 된 학생에게 일일테스트를 내면 서버가 기록된 옛 진도로 범위를 잡는다 —
  // 일일테스트는 «그날 실제로 나간 소단원»의 시험이라 실측(보고서 · 직접 기록)이 있을 때만 세운다.
  // (일일테스트가 서고 확인테스트가 같은 범위라 빠지는 학생은 대상 수가 그대로다 — 한 장으로 바뀔 뿐이다.)
  tally.targets = plan.attended;
  tally.skips.push(
    // D-64 — 시험기간·미분류는 자동에서 빼고 표시만. 계획이 수업일이라 해도 그렇다.
    ...plan.examOrUnread.map((s): AutoDraftSkip => ({
      studentId: s.id,
      testType: "review",
      reason: "exam-or-unread",
    })),
    ...plan.noRange.map((s): AutoDraftSkip => ({
      studentId: s.id,
      testType: "review",
      reason: "no-range",
    })),
  );

  // 그날 진도 행이 선 학생 — 적용 규칙(반 진도 / 개별 진도)은 제품 함수 그대로.
  const progressToday = new Set<string>();
  for (const s of students) {
    const applicable = applicableProgress({
      classProgress: classRows
        .filter((r) => r.classId === s.classId)
        .map(toRecord),
      studentProgress: ownRows
        .filter((r) => r.classId === s.classId && r.studentId === s.id)
        .map(toRecord),
      useIndividualProgress: s.useIndividualProgress,
    });
    // 에이와 수업일 학생은 직전 수업 보고서의 진도가 «실측»이다 — 그 차시로 일일테스트를 낸다.
    if (
      applicable.some((r) => r.recordedAt === day) ||
      lessonProgressDay.has(`${s.classId}/${s.id}`)
    )
      progressToday.add(`${s.classId}/${s.id}`);
  }

  const classOfStudent = new Map(
    students.map((s) => [`${s.classId}/${s.id}`, s.class]),
  );

  for (const group of plan.groups) {
    // 출제 자격 후보 — 출제 조회와 **같은 where**(D-22·D-31 포함). 묶음 · 종류마다 한 번 읽는다.
    // 일일테스트의 범위는 현재 진도 소단원 하나다(`resolveRange` daily — 출제와 같은 함수).
    const dailyUnitIds = resolveRange({
      testType: "daily",
      currentProgressUnitId: group.rangeEndUnitId,
      units,
    }).unitIds;
    // 일일테스트 후보는 그날 진도가 선 학생이 묶음에 있을 때만 읽는다(계획만 있는 묶음은 한 번 읽기 그대로).
    // 진도별 고정 시험지가 있는 차시면 일일테스트 한 장만 — 일일 · 확인은 같은 시험지다(원장님 2026-12-26
    // «확인테스트 일일테스트 문제는 구분안해도 됨 · 언제 치느냐 기준»). 모든 학생이 같은 회차를 받는다(`fixedSet.ts`).
    const hasFixedSet =
      (await db.dailyTestSet.count({
        where: { unitId: group.rangeEndUnitId },
      })) > 0;
    const needsDaily =
      hasFixedSet ||
      group.students.some((st) => progressToday.has(`${st.classId}/${st.id}`));
    const capacityByKind = {
      review: await loadCapacityRows(group.unitIds),
      daily: needsDaily ? await loadCapacityRows(dailyUnitIds) : [],
    } as const;

    const sameRange =
      group.unitIds.length === dailyUnitIds.length &&
      group.unitIds.every((id) => dailyUnitIds.includes(id));
    for (const st of group.students) {
      const cls = classOfStudent.get(`${st.classId}/${st.id}`)!;
      const dailyToday = progressToday.has(`${st.classId}/${st.id}`);
      // 확인테스트 범위가 일일테스트와 같은 한 차시면(이력이 없는 첫 수업 — D-63 current-only) 같은 시험지가
      // 두 장이 된다 — 그날은 일일테스트 하나만 세운다.
      const kinds = hasFixedSet
        ? (["daily"] as const)
        : AUTO_DRAFT_KINDS.filter((k) =>
            k === "daily" ? dailyToday : !(dailyToday && sameRange),
          );
      if (kinds.length === 2) tally.targets += 1;
      for (const testType of kinds) {
        const key = `${st.classId}/${st.id}/${testType}`;
        if (alreadyToday.has(key)) {
          tally.skips.push({ studentId: st.id, testType, reason: "already" });
          continue;
        }
        // 🔴 부족은 **행이 아니라 갈래**로, 그리고 **그때까지의 최근 출제를 빼고** 가른다
        //    (2026-09-18 시뮬레이션 ⑴). 최근 출제는 출제와 같은 함수·같은 열쇠(반 소유자)로
        //    학생마다 다시 읽는다 — 같은 회차에서 앞 시험지가 쓴 문항이 이미 DB 에 있다.
        const recent = await loadRecentProblemIds(cls.userId, day);
        // 고정 시험지는 최근 출제를 빼지 않으므로(같은 시험지가 목적) 부족 판정도 걸지 않는다
        if (
          !(hasFixedSet && testType === "daily") &&
          draftCapacityOf(capacityByKind[testType], recent) <
            cls.defaultProblemCount
        ) {
          // 만들지 말고 **기록만** 남긴다 — 화면이 「직접 출제」로 안내한다(D-64 와 같은 결).
          tally.skips.push({ studentId: st.id, testType, reason: "lacking" });
          continue;
        }
        // 출제 트랜잭션 안의 연결 검사는 임대를 새로 받지 않는다 — 바로 앞에서(트랜잭션 밖) 받아 둔다.
        if (!(await bindingAllowed(cls))) {
          tally.skips.push({ studentId: st.id, testType, reason: "failed" });
          continue;
        }
        if (planned) {
          planned.push({
            classId: st.classId,
            studentId: st.id,
            testType,
            rangeStartUnitId:
              testType === "review" ? group.rangeStartUnitId : null,
            rangeEndUnitId: group.rangeEndUnitId,
          });
          tally.created += 1;
          alreadyToday.add(key);
          continue;
        }
        const response = await generateDraftTest(
          owner,
          testType === "review"
            ? {
                classId: st.classId,
                studentId: st.id,
                testType,
                testDate: day,
                rangeStartUnitId: group.rangeStartUnitId,
                rangeEndUnitId: group.rangeEndUnitId,
              }
            : // 일일테스트는 서버가 현재 진도 소단원으로 범위를 정한다(요청에 범위 없음).
              {
                classId: st.classId,
                studentId: st.id,
                testType,
                testDate: day,
              },
          // 🔴 이 회차가 세운 시험지라는 표시 — 서버 안 인자로만(요청 계약에는 칸이 없다)
          // 일일테스트는 진도별 고정 시험지로(원장님 2026-12-26) — 세트가 없는 차시는 예전처럼 뽑는다
          { autoDraftRunId: runId, fixedDailySet: true },
        ).catch(() => null);

        if (response?.status === 201) {
          tally.created += 1;
          alreadyToday.add(key);
        } else {
          // 422(문항류 부족)·500 — 조용히 삼키지 않는다.
          tally.skips.push({ studentId: st.id, testType, reason: "failed" });
        }
      }
    }
  }
}

const toRecord = (r: {
  classId: string;
  studentId: string | null;
  unitId: string;
  recordedAt: Date;
  createdAt: Date;
}): ProgressRecordLike => ({
  id: "",
  classId: r.classId,
  studentId: r.studentId,
  unitId: r.unitId,
  recordedAt: isoDay(r.recordedAt),
  createdAt: r.createdAt.toISOString(),
});

/** 회차 행에 적을 합계 — `skipped` 는 늘 까닭 목록의 길이다(DB CHECK `auto_draft_run_skips_match`). */
const totalsOf = (tally: Tally) => ({
  targets: tally.targets,
  created: tally.created,
  skipped: tally.skips.length,
  skips: tally.skips,
});

/** 끝 — 먼저 세운 회차 행의 합계를 고쳐 쓴다. */
async function settle(
  runId: string,
  day: string,
  tally: Tally,
): Promise<AutoDraftSummary> {
  const totals = totalsOf(tally);
  await db.autoDraftRun.update({ where: { id: runId }, data: totals });
  return { day, ...totals };
}

/**
 * 끊긴 회차 — 이은 시험지가 없으면 행을 지우고(«대상 0» 으로 읽히지 않게), 있으면 거기까지의 합계를 적는다
 * (지우면 SET NULL 로 «자동 출제» 표지가 사라진다). 이은 수는 `tally.created` 가 아니라 **시험지 칸**으로 센다 —
 * 시험지는 섰는데 응답을 못 받은 초안(«failed»)도 칸은 이어져 있다.
 */
async function settleInterrupted(runId: string, tally: Tally): Promise<void> {
  const linked = await db.test.count({ where: { autoDraftRunId: runId } });
  if (linked === 0) {
    await db.autoDraftRun.delete({ where: { id: runId } });
    return;
  }
  await db.autoDraftRun.update({ where: { id: runId }, data: totalsOf(tally) });
}
