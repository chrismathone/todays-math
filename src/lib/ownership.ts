/**
 * 소유권 검증 공용 헬퍼 — "존재하지 않으면 404(NOT_FOUND), 존재하지만 로그인 사용자의 **소유 범위**
 * 밖이면 403(FORBIDDEN)" 패턴을 반(Class)·학생(Student)·문제(Problem)·시험지(Test) API가 공유한다.
 * (06-tasks.md T2.1 REFACTOR: "소유권 검증 미들웨어 패턴 통일").
 *
 * 🔴 **「소유」는 소유 범위다(D-130).** 관리자는 반·학생·시험지의 소유 울타리를 넘는다. 넘는지는
 *    여기서 판단하지 않고 `ownerScope.ts` 의 `withinOwnerScope` 한 곳에 묻는다. 그래서 둘째 인자가
 *    `userId` 문자열이 아니라 **뷰어**다 — 개인 작업물 라우트는 `personalViewer(session)` 을 넘긴다.
 *
 * MSW 목 핸들러 쪽 대응물: src/mocks/handlers/class.ts의 findClass().
 */
import { Prisma } from "@prisma/client";
import type {
  Class as ClassRow,
  EnglishExam as EnglishExamRow,
  Problem as ProblemRow,
  Student as StudentRow,
  Test as TestRow,
} from "@prisma/client";

import { db } from "@/lib/db";
import { forbiddenError, jsonError, notFoundError } from "@/lib/apiResponse";
import {
  isLectureCheck,
  NON_LECTURE_ROW_SQL,
} from "@/lib/problem/lectureCheck";
import { type ScopeViewer, withinOwnerScope } from "@/lib/ownerScope";
import { isProblemAccessible } from "@/lib/problemPool";
import {
  accessibleClassesWhere,
  classAccessAllowed,
  currentEnrollmentWhere,
} from "@/lib/classAccess";
import type { ClassCapability } from "@/lib/eywa/relationPolicy";

export type OwnershipResult<T> =
  { ok: true; data: T } | { ok: false; response: Response };

/** 반이 존재하고, 로그인 사용자(viewer)의 소유 범위 안인지 확인한다. */
export async function requireOwnedClass(
  classId: string,
  viewer: ScopeViewer,
  capability: ClassCapability = "class:read",
): Promise<OwnershipResult<ClassRow>> {
  const cls = await db.class.findUnique({ where: { id: classId } });
  if (!cls) return { ok: false, response: notFoundError("반") };
  if (
    !(await classAccessAllowed(viewer, cls, capability, {
      forceRefresh: !capability.endsWith(":read"),
    }))
  ) {
    return { ok: false, response: forbiddenError() };
  }
  return { ok: true, data: cls };
}

/**
 * 학생이 존재하고, 소속 반이 로그인 사용자(viewer)의 소유 범위 안인지 확인한다.
 * Student는 userId를 직접 갖지 않으므로(04-database-design.md §2.6) 소속 Class를 경유해 검증한다.
 */
export async function requireOwnedStudent(
  studentId: string,
  viewer: ScopeViewer,
  capability: ClassCapability = "student:read",
): Promise<OwnershipResult<StudentRow>> {
  // 🔴 예전에는 학생을 읽고 **그 다음에** 반을 또 읽었다(순차 2왕복). 반 소유자는
  //    조인 한 번으로 같이 온다. 이 헬퍼는 진도 조회·출제·채점 등 거의 모든 쓰기 경로가
  //    부르므로 왕복 하나가 그대로 곱해진다.
  //
  //    판정 순서와 응답은 그대로다 — 학생이 없으면 404(학생), 있는데 반 소유자가
  //    다르면 403. (Student.class_id 는 NOT NULL 이라 학생이 있으면 반은 반드시 있다.
  //    그래서 `requireOwnedClass` 의 "반 404" 갈래는 여기서 도달 불가였고 지금도 그렇다.)
  const student = await db.student.findUnique({
    where: { id: studentId },
    include: { class: true },
  });
  if (!student) return { ok: false, response: notFoundError("학생") };

  const { class: ownerClass, ...row } = student;
  if (student.eywaBindingId) {
    const enrollment = await db.studentEnrollment.findFirst({
      where: {
        studentId,
        bindingId: student.eywaBindingId,
        ...currentEnrollmentWhere(
          undefined,
          capability.endsWith(":read") || capability === "student:account",
        ),
        class: await accessibleClassesWhere(viewer, capability),
      },
      orderBy: [{ startsOn: "desc" }, { id: "asc" }],
    });
    if (student.isTest || student.eywaWithdrawnAt || !enrollment)
      return { ok: false, response: forbiddenError() };
    // Return the authorized context; legacy primary-class pointers may belong to another teacher.
    return {
      ok: true,
      data: {
        ...row,
        classId: enrollment.classId,
        eywaLastReportDate: enrollment.eywaLastReportDate,
        eywaLastReportText: enrollment.eywaLastReportText,
      },
    };
  }
  if (!(await classAccessAllowed(viewer, ownerClass, capability))) {
    return { ok: false, response: forbiddenError() };
  }

  return { ok: true, data: row };
}

/**
 * 학생이 존재·소유권 OK이고, 요청의 classId에 실제로 소속인지까지 확인한다.
 * 진도 API·출제 API가 반·학생 조합을 받을 때 잘못된 조합을 "존재하지 않는 학생"으로
 * 취급하기 위한 헬퍼.
 */
export async function requireOwnedStudentInClass(
  studentId: string,
  classId: string,
  viewer: ScopeViewer,
  capability: ClassCapability = "student:read",
): Promise<OwnershipResult<StudentRow>> {
  const cls = await requireOwnedClass(classId, viewer, capability);
  if (!cls.ok) return cls;
  const row = await db.student.findUnique({ where: { id: studentId } });
  if (!row) return { ok: false, response: notFoundError("학생") };
  if (row.eywaBindingId) {
    const enrollment = await db.studentEnrollment.findFirst({
      where: {
        studentId,
        classId,
        bindingId: row.eywaBindingId,
        ...currentEnrollmentWhere(
          undefined,
          capability.endsWith(":read") || capability === "student:account",
        ),
      },
    });
    if (
      row.isTest ||
      row.eywaWithdrawnAt ||
      !enrollment ||
      row.eywaBindingId !== cls.data.eywaBindingId
    )
      return { ok: false, response: notFoundError("학생") };
    return {
      ok: true,
      data: {
        ...row,
        classId,
        eywaLastReportDate: enrollment.eywaLastReportDate,
        eywaLastReportText: enrollment.eywaLastReportText,
      },
    };
  }
  const owned = await requireOwnedStudent(studentId, viewer, capability);
  if (!owned.ok) return owned;
  if (owned.data.classId !== classId) {
    return { ok: false, response: notFoundError("학생") };
  }
  return owned;
}

// 공용 풀 경계가 가린 비공개 원본은 수정 거절 사유만 확인한다. 문항이나 답을 읽어 오지 않는다.
async function hiddenLectureCheck(problemId: string) {
  const rows = await db.$queryRaw<{ locked: boolean }[]>(
    Prisma.sql`/* lecture-check-edit */
      SELECT true AS locked FROM public.problem p
       WHERE p.id = ${problemId}::uuid AND p.pool = 'private'
         AND NOT ${Prisma.raw(NON_LECTURE_ROW_SQL)}`,
  );
  return rows.length > 0;
}

/**
 * 문제가 존재하고 공용 풀에 있는지 확인한다 (D-31 → D-101).
 * 은행 단건 조회·수정·삭제·검수·변형 원본에 쓴다.
 *
 * ⚠️ **소유자는 묻지 않는다** — 문항에 소유자가 없다(원장님 확정 2026-08-24).
 *    짝이던 `requireOwnedProblem`(문항 소유자 일치를 요구하던 것)은 **이 확정 시점에
 *    이미 아무도 호출하지 않는 죽은 함수**여서 같이 지웠다. 되살릴 일이 생기면
 *    `problem.userId` 가 nullable 로 남아 있으니 마이그레이션 없이 다시 채우면 된다.
 */
export async function requireAccessibleProblem(
  problemId: string,
  userId: string,
  action: "read" | "edit" = "read",
): Promise<OwnershipResult<ProblemRow>> {
  void userId; // 소유자를 안 보지만 호출부 서명을 흔들지 않으려고 받아만 둔다.
  const problem = await db.problem.findUnique({ where: { id: problemId } });
  // 원천과 대조하는 강의 행은 공용으로 풀렸더라도 일반 수정·삭제·검수에서 바꾸지 않는다.
  if (
    action === "edit" &&
    (problem ? isLectureCheck(problem) : await hiddenLectureCheck(problemId))
  )
    return {
      ok: false,
      response: jsonError(
        "FORBIDDEN",
        "강의 확인 문제는 여기서 고칠 수 없습니다.",
        403,
      ),
    };
  if (!problem) return { ok: false, response: notFoundError("문제") };
  if (!isProblemAccessible(problem)) {
    return { ok: false, response: forbiddenError() };
  }
  return { ok: true, data: problem };
}

/** 시험지가 존재하고, 로그인 사용자(viewer)의 소유 범위 안인지 확인한다. */
export async function requireOwnedTest(
  testId: string,
  viewer: ScopeViewer,
  capability: ClassCapability = "test:read",
): Promise<OwnershipResult<TestRow>> {
  const test = await db.test.findUnique({ where: { id: testId } });
  if (!test) return { ok: false, response: notFoundError("테스트") };
  if (test.predictionRunId) {
    if (test.userId !== viewer.id)
      return { ok: false, response: forbiddenError() };
  } else {
    const cls = await requireOwnedClass(test.classId, viewer, capability);
    if (!cls.ok) return cls;
  }
  return { ok: true, data: test };
}

/**
 * 오늘의 영어 시험(`english_exam`)이 존재하고, 뷰어의 소유 범위 안인지 확인한다 (D-148 · 25 §3).
 * 자료(`english_material`)·세트(`english_question_set`)는 따로 헬퍼를 두지 않고 **부모 시험**으로 판정한다 —
 * 라우트가 행의 `examId` 를 읽어 이 함수에 넘긴다. 인자 순서는 브리프 그대로 `(viewer, examId)`.
 */
export async function requireOwnedEnglishExam(
  viewer: ScopeViewer,
  examId: string,
): Promise<OwnershipResult<EnglishExamRow>> {
  const exam = await db.englishExam.findUnique({ where: { id: examId } });
  if (!exam) return { ok: false, response: notFoundError("시험") };
  if (!withinOwnerScope(viewer, exam.userId, exam.branchId)) {
    return { ok: false, response: forbiddenError() };
  }
  return { ok: true, data: exam };
}
