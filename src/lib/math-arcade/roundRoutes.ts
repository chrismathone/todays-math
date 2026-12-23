import "server-only";
import { z } from "zod";
import { idParamSchema, uuidSchema } from "@/contracts/common.contract";
import {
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
import { db } from "@/lib/db";
import { crossSiteError, noStore } from "@/lib/learn/accountRoutes";
import { requireStudent } from "@/lib/learn/studentRequest";
import { teacherGate } from "@/lib/math-srs/teacherGate";
import {
  requireTeacherBranch,
  teacherScopeSchema,
} from "@/lib/math-srs/teacherScope";
import {
  requireOwnedStudent,
  requireOwnedStudentInClass,
} from "@/lib/ownership";
import { STUDENT_CHANGED_MESSAGE } from "@/lib/studentRouteAccess";
import { arcadeWeakOf } from "./roundRecord";

/** 약한 유형을 세는 판 수 · 교사에게 보이는 최근 판 수. */
const WEAK_ROUNDS = 200;
const RECENT_ROUNDS = 30;

/**
 * POST /api/learn/math-arcade/rounds — 로그인한 학생의 오락실 한 판을 남긴다.
 * 학생은 세션에서만 정한다. 장기 복습 기록(`student_srs_state`) · 별은 읽지도 쓰지도 않는다.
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
  const { roundId, ...round } = input.data;
  await db.mathArcadeRound.createMany({
    data: [{ id: roundId, studentId, ...round }],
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
  const rounds = rows.map((row) => ({
    id: row.id,
    game: row.game,
    scope: row.scope,
    level: row.level,
    score: row.score,
    total: row.total,
    elapsedMs: row.elapsedMs,
    playedAt: row.playedAt.toISOString(),
    items: z.array(arcadeRoundItemSchema).catch([]).parse(row.items),
  }));
  return noStore(
    jsonOk(arcadeTeacherResponseSchema, {
      data: {
        student: { id: student.id, name: student.name },
        weak: arcadeWeakOf([...rounds].reverse()),
        rounds: rounds.slice(0, RECENT_ROUNDS),
      },
    }),
  );
}
