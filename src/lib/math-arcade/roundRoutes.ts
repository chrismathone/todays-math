import "server-only";
import { z } from "zod";
import { idParamSchema, uuidSchema } from "@/contracts/common.contract";
import {
  arcadeCheckResponseSchema,
  arcadeMonthSchema,
  arcadeRoundInputSchema,
  arcadeRoundItemSchema,
  arcadeRoundSavedResponseSchema,
  arcadeTeacherResponseSchema,
} from "@/contracts/mathArcade.contract";
import { sameOriginMutation } from "@/lib/accountAccess";
import {
  jsonError,
  jsonOk,
  notFoundError,
  unauthorizedError,
  validationError,
} from "@/lib/apiResponse";
import { monthOf, monthRange, nextMonth } from "@/lib/calendarMonth";
import {
  accessibleClassesWhere,
  ClassAccessDenied,
  loadOperationalRosterSummary,
} from "@/lib/classAccess";
import { db } from "@/lib/db";
import { kstDateOf, kstMidnight } from "@/lib/kstDate";
import { crossSiteError, noStore } from "@/lib/learn/accountRoutes";
import { requireStudent } from "@/lib/learn/studentRequest";
import { teacherGate } from "@/lib/math-srs/teacherGate";
import { mathStudyRoundRefusal } from "@/lib/math-study/service";
import {
  requireTeacherBranch,
  teacherScopeSchema,
} from "@/lib/math-srs/teacherScope";
import {
  requireOwnedStudent,
  requireOwnedStudentInClass,
} from "@/lib/ownership";
import { STUDENT_CHANGED_MESSAGE } from "@/lib/studentRouteAccess";
import { arcadeDaysOf, arcadeWeakOf } from "./roundRecord";
import { arcadeGradeOf } from "./today";

/** 약한 유형을 세는 판 수 · 교사에게 보이는 최근 판 수. */
const WEAK_ROUNDS = 200;
const RECENT_ROUNDS = 30;
/** 한 학생의 한 달을 읽는 상한. */
const MONTH_ROUNDS = 500;

/** 그 달(학원 시간)에 논 판 */
const playedIn = (month: string) => ({
  gte: new Date(kstMidnight(monthRange(month).from)),
  lt: new Date(kstMidnight(monthRange(nextMonth(month)).from)),
});

/**
 * POST /api/learn/math-arcade/rounds — 로그인한 학생의 학습실 한 판을 남긴다.
 * 학생은 세션에서만 정한다. 장기 복습 기록(`student_srs_state`) · 별은 읽지도 쓰지도 않는다.
 * 과제 칸(`homework`)이 있으면 수학 학습실 과제의 몫으로 검증해 `homework_id/homework_date` 를 같이 남긴다.
 */
export async function handleArcadeRoundSave(
  request: Request,
): Promise<Response> {
  const gate = await requireStudent({ active: true });
  if (gate.response) return noStore(gate.response);
  if (!sameOriginMutation(request)) return noStore(crossSiteError());
  const { studentId } = gate.student;
  // 같은 기기에서 학생이 바뀐 뒤 앞 학생의 판이 새 학생에게 적히지 않게.
  if (request.headers.get("x-student-id") !== studentId)
    return noStore(jsonError("STUDENT_CHANGED", STUDENT_CHANGED_MESSAGE, 409));
  const input = arcadeRoundInputSchema.safeParse(
    await request.json().catch(() => undefined),
  );
  if (!input.success) return noStore(validationError(input.error));
  const account = await db.studentAccount.findUnique({
    where: { studentId },
    select: { disabledAt: true },
  });
  if (!account || account.disabledAt) return noStore(unauthorizedError());
  const { roundId, homework, ...round } = input.data;
  // 과제 몫으로 보낸 판 — 그 학생의 살아 있는 과제 날 · 과제의 게임 · 그날 단원이어야 한다.
  // 🔴 맞지 않으면 판째 거절한다(자유 연습으로 몰래 남기지 않는다 — 화면이 «과제로 셌다»고 믿게 된다).
  if (homework) {
    const refusal = await mathStudyRoundRefusal(
      studentId,
      homework,
      round,
      new Date(),
    );
    if (refusal) return noStore(jsonError("VALIDATION_ERROR", refusal, 422));
  }
  await db.mathArcadeRound.createMany({
    data: [
      {
        id: roundId,
        studentId,
        ...round,
        ...(homework
          ? {
              homeworkId: homework.id,
              homeworkDate: new Date(`${homework.date}T00:00:00Z`),
            }
          : {}),
      },
    ],
    skipDuplicates: true,
  });
  return noStore(jsonOk(arcadeRoundSavedResponseSchema, { data: { roundId } }));
}

/** GET /api/students/{id}/math-srs/arcade — 교사가 보는 학생 하나의 다시 볼 유형과 최근 판. 문지기는 «오늘의 기억» 교사 현황과 같다. */
export async function handleArcadeTeacherStudent(
  request: Request,
  context: { params: Promise<{ id: string }> },
): Promise<Response> {
  const access = await teacherGate(request);
  if (access.response) return noStore(access.response);
  const parsed = idParamSchema.safeParse(await context.params);
  if (!parsed.success) return noStore(validationError(parsed.error));
  const search = new URL(request.url).searchParams;
  const scope = teacherScopeSchema.safeParse(Object.fromEntries(search));
  if (!scope.success) return noStore(validationError(scope.error));
  const classId = uuidSchema.nullable().safeParse(search.get("classId"));
  if (!classId.success) return noStore(validationError(classId.error));
  const month = arcadeMonthSchema.nullable().safeParse(search.get("month"));
  if (!month.success) return noStore(validationError(month.error));
  const owned = classId.data
    ? await requireOwnedStudentInClass(
        parsed.data.id,
        classId.data,
        access.account,
        "student:read",
      )
    : await requireOwnedStudent(parsed.data.id, access.account, "student:read");
  if (!owned.ok) return noStore(owned.response);
  const denied = await requireTeacherBranch(
    owned.data.classId,
    scope.data.branchId,
    db,
    parsed.data.id,
  );
  if (denied) return noStore(denied);
  const student = await db.student.findUnique({
    where: { id: parsed.data.id },
    select: { id: true, name: true },
  });
  if (!student) return noStore(notFoundError("학생"));
  const rows = await db.mathArcadeRound.findMany({
    where: { studentId: student.id },
    orderBy: { playedAt: "desc" },
    take: WEAK_ROUNDS,
  });
  const monthRows = month.data
    ? await db.mathArcadeRound.findMany({
        where: { studentId: student.id, playedAt: playedIn(month.data) },
        orderBy: { playedAt: "desc" },
        take: MONTH_ROUNDS,
      })
    : rows.slice(0, RECENT_ROUNDS);
  const roundOf = (row: (typeof rows)[number]) => ({
    id: row.id,
    game: row.game,
    scope: row.scope,
    level: row.level,
    score: row.score,
    total: row.total,
    elapsedMs: row.elapsedMs,
    playedAt: row.playedAt.toISOString(),
    items: z.array(arcadeRoundItemSchema).catch([]).parse(row.items),
  });
  return noStore(
    jsonOk(arcadeTeacherResponseSchema, {
      data: {
        student: { id: student.id, name: student.name },
        weak: arcadeWeakOf(rows.map(roundOf).reverse()),
        rounds: monthRows.map(roundOf),
      },
    }),
  );
}

/** GET /api/math-srs/arcade — 볼 수 있는 중등 반 하나의 한 달. 반을 안 고르면 첫 반이다. */
export async function handleArcadeCheck(request: Request): Promise<Response> {
  const access = await teacherGate(request);
  if (access.response) return noStore(access.response);
  const search = new URL(request.url).searchParams;
  const scope = teacherScopeSchema.safeParse(Object.fromEntries(search));
  if (!scope.success) return noStore(validationError(scope.error));
  const today = kstDateOf(new Date());
  const month = arcadeMonthSchema.safeParse(
    search.get("month") ?? monthOf(today),
  );
  if (!month.success) return noStore(validationError(month.error));
  const { branchId, classId } = scope.data;
  try {
    const accessible = await accessibleClassesWhere(access.account);
    const classes = (
      await db.class.findMany({
        where: branchId ? { AND: [accessible, { branchId }] } : accessible,
        select: { id: true, name: true, grade: true },
        orderBy: { name: "asc" },
      })
    ).filter((cls) => arcadeGradeOf(cls.grade) !== null);
    const picked = classId
      ? classes.find((cls) => cls.id === classId)
      : classes[0];
    if (classId && !picked) return noStore(notFoundError("반"));
    const students = picked
      ? (await loadOperationalRosterSummary([picked], true)).filter(
          (student) => !branchId || student.branchId === branchId,
        )
      : [];
    const rows = await db.mathArcadeRound.findMany({
      where: {
        studentId: { in: students.map((student) => student.id) },
        playedAt: playedIn(month.data),
      },
      select: { studentId: true, playedAt: true, score: true, total: true },
      orderBy: { playedAt: "asc" },
    });
    return noStore(
      jsonOk(arcadeCheckResponseSchema, {
        data: {
          today,
          month: month.data,
          classes: classes.map(({ id, name }) => ({ id, name })),
          classId: picked?.id ?? null,
          students: students.map(({ id, name }) => ({
            id,
            name,
            days: arcadeDaysOf(rows.filter((row) => row.studentId === id)),
          })),
        },
      }),
    );
  } catch (error) {
    if (error instanceof ClassAccessDenied)
      return noStore(jsonError("FORBIDDEN", error.message, 403));
    throw error;
  }
}
