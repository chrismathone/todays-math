/**
 * GET /api/tests/library — 수학 «내 시험지»에 함께 싣는 «오늘의 테스트»(원장님 2026-12-09 «함께 보이게»).
 * 대응 계약: src/contracts/test.contract.ts (`testLibraryResponseSchema`)
 *
 * 소유 범위는 `/api/tests` 와 같은 `accessibleTestsWhere`(D-130 · `ownerScope.ts`) 위에 «내 시험지»의 범위를 더한다 —
 * 학원 소속이 아니거나 `mine=1` 이면 내 시험만, 소속이면 그 지점 반의 시험만(동료 · 다른 지점이 섞이지 않는다).
 * 반에 낸 월말평가는 «내 시험지»의 시험지 줄이 있어 싣지 않는다(`GENERAL_TESTS`). 읽기만 한다 — 지우는 길은 없다.
 */
import type { Prisma } from "@prisma/client";
import type { NextRequest } from "next/server";

import {
  TEST_LIBRARY_LIMIT,
  testLibraryQuerySchema,
  testLibraryResponseSchema,
  type TestLibraryItem,
} from "@/contracts/test.contract";
import { jsonOk, unauthorizedError, validationError } from "@/lib/apiResponse";
import { accessibleTestsWhere } from "@/lib/classAccess";
import { db } from "@/lib/db";
import { withErrorLog } from "@/lib/errorLog/withErrorLog";
import { getSessionUser } from "@/lib/session";
import { GENERAL_TESTS } from "@/lib/tests/generalTests";

async function handleGet(request: NextRequest) {
  const session = await getSessionUser();
  if (!session) return unauthorizedError();
  const parsed = testLibraryQuerySchema.safeParse(
    Object.fromEntries(new URL(request.url).searchParams),
  );
  if (!parsed.success) return validationError(parsed.error);

  const branchId = session.branchId ?? null;
  const mineOnly = parsed.data.mine === "1" || !branchId;
  const where: Prisma.TestWhereInput = {
    AND: [
      await accessibleTestsWhere(session),
      GENERAL_TESTS,
      mineOnly ? { userId: session.id } : { class: { branchId } },
    ],
  };
  const [rows, total] = await Promise.all([
    db.test.findMany({
      where,
      orderBy: [{ testDate: "desc" }, { createdAt: "desc" }],
      take: TEST_LIBRARY_LIMIT,
    }),
    db.test.count({ where }),
  ]);
  const ids = rows.map((row) => row.id);
  const classIds = [...new Set(rows.map((row) => row.classId))];
  const studentIds = [
    ...new Set(rows.flatMap((row) => (row.studentId ? [row.studentId] : []))),
  ];
  const [classes, students, problems] = await Promise.all([
    classIds.length
      ? db.class.findMany({
          where: { id: { in: classIds } },
          select: { id: true, name: true },
        })
      : [],
    studentIds.length
      ? db.student.findMany({
          where: { id: { in: studentIds } },
          select: { id: true, name: true },
        })
      : [],
    ids.length
      ? db.testProblem.findMany({
          where: { testId: { in: ids } },
          select: { testId: true },
        })
      : [],
  ]);
  const className = new Map(classes.map((row) => [row.id, row.name]));
  const studentName = new Map(students.map((row) => [row.id, row.name]));
  const counts = new Map<string, number>();
  for (const problem of problems)
    counts.set(problem.testId, (counts.get(problem.testId) ?? 0) + 1);
  const items: TestLibraryItem[] = rows.map((row) => ({
    id: row.id,
    testType: row.testType,
    status: row.status,
    testDate: row.testDate.toISOString().slice(0, 10),
    createdAt: row.createdAt.toISOString(),
    className: className.get(row.classId) ?? "",
    studentName: row.studentId
      ? (studentName.get(row.studentId) ?? null)
      : null,
    problemCount: counts.get(row.id) ?? 0,
    origin: row.autoDraftRunId
      ? "autoDraft"
      : row.predictionRunId
        ? "prediction"
        : null,
    mine: row.userId === session.id,
  }));
  return jsonOk(testLibraryResponseSchema, { data: { items, total } });
}

export const GET = withErrorLog("/api/tests/library", handleGet);
