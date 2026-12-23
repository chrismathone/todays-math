/**
 * 듣기평가 연습 — 운영 연결(D-166). 표는 Prisma 의 원시 SQL, 권한은 기존 듣기 · 반 헬퍼, 세트는 세트 저장소(`setStore.ts`).
 *
 * 🔴 표는 미적용 초안이다 — 적용 전에는 모든 요청이 503(`PracticeUnavailableError`)이다. DB 먼저 · 코드 나중.
 * 세트는 `prisma/drafts/listening-practice-set-tables.sql` 의 표에서 지금 판을 읽는다(싣기 도구가 넣는다). 원본은 서버 스위치
 * `ENGLISH_LISTENING_NATIONAL_IMPORT=on` 일 때만 보인다.
 * 권한: 교사는 기존 듣기(`english-listening` 메뉴 · `teacher()`), 학생은 기존 학생 듣기(`student()`)와 같은 판정이다.
 * 숙제를 거는 반은 `assertClassWrite(…, "test:write")` · 학생은 `accessibleStudentsWhere`(쓰기면 test:write · 읽기면 student:read).
 */
import "server-only";
import type { Prisma } from "@prisma/client";
import type { PracticeHttpDeps } from "./http";
import { db } from "@/lib/db";
import { sameOriginMutation } from "@/lib/accountAccess";
import {
  accessibleStudentsWhere,
  assertClassWrite,
  ClassAccessDenied,
  studentsInClassWhere,
} from "@/lib/classAccess";
import {
  wakeEywaStudentResults,
  wakeEywaStudentsResults,
} from "@/lib/eywa/resultsWake";
import { listeningServiceEnabled } from "@/lib/listeningPilot";
import { listeningNationalImportEnabled } from "../nationalImport";
import {
  ListeningRuntimeError,
  student as listeningStudent,
  teacher as listeningTeacher,
} from "../runtime/database";
import {
  createPracticeService,
  practiceGradeOf,
  type PracticeAccess,
} from "./service";
import { createOwnPracticeSets } from "./ownSets";
import { createStoredPracticeCatalog } from "./setStore";
import {
  homeworkTargets,
  practiceDatabaseError,
  PracticeError,
  type PracticeDatabase,
  type PracticeSql,
} from "./store";

function bind(
  client: Pick<Prisma.TransactionClient, "$queryRawUnsafe">,
): PracticeSql {
  return {
    query: <T extends object>(sql: string, values: readonly unknown[] = []) =>
      client.$queryRawUnsafe<T[]>(sql, ...values).catch(practiceDatabaseError),
  };
}

export const practiceDatabase: PracticeDatabase = {
  ...bind(db),
  transaction: (run) =>
    db
      .$transaction((tx) => run(bind(tx)), { maxWait: 5_000, timeout: 10_000 })
      .catch(practiceDatabaseError),
};

async function asPractice<T>(run: () => Promise<T>): Promise<T> {
  try {
    return await run();
  } catch (error) {
    if (error instanceof ListeningRuntimeError)
      throw new PracticeError(error.status, error.code, error.message);
    throw error;
  }
}

export const prismaPracticeAccess: PracticeAccess = {
  async teacher(userId) {
    const account = await asPractice(() =>
      db.$transaction((tx) =>
        listeningTeacher(tx, { kind: "teacher", userId }),
      ),
    );
    return {
      viewer: account,
      async branchName(studentId) {
        // 학생의 지점(학생 칸 → 반의 지점 — 학생 세션과 같은 차례) · 없으면 보는 교사의 지점(7차 검토 S25)
        const student = await db.student.findUnique({
          where: { id: studentId },
          select: { branchId: true, classId: true },
        });
        const classBranch =
          student && !student.branchId
            ? await db.class.findUnique({
                where: { id: student.classId },
                select: { branchId: true },
              })
            : null;
        const branchId =
          student?.branchId ?? classBranch?.branchId ?? account.branchId;
        if (!branchId) return null;
        const branch = await db.branch.findUnique({
          where: { id: branchId },
          select: { name: true },
        });
        return branch?.name ?? null;
      },
      async classStudentIds(classId) {
        try {
          return await db.$transaction(async (tx) => {
            await assertClassWrite(tx, account, classId, "test:write");
            const rows = await tx.student.findMany({
              where: studentsInClassWhere(classId, false),
              select: { id: true },
              orderBy: { id: "asc" },
            });
            return rows.map((r) => r.id);
          });
        } catch (error) {
          if (error instanceof ClassAccessDenied) return null;
          throw error;
        }
      },
      async students(ids, write) {
        if (!ids.length) return [];
        const scope = await accessibleStudentsWhere(
          account,
          write ? "test:write" : "student:read",
        );
        return db.student.findMany({
          where: { AND: [{ id: { in: [...ids] } }, scope] },
          select: { id: true, name: true },
          orderBy: { id: "asc" },
        });
      },
    };
  },
  async student(session) {
    const account = await asPractice(() =>
      db.$transaction((tx) =>
        listeningStudent(tx, { kind: "student", session }),
      ),
    );
    return {
      studentId: account.studentId,
      ownerId: account.student.class.userId,
      branchId:
        account.student.branchId ?? account.student.class.branchId ?? null,
      grade: practiceGradeOf(
        account.student.schoolLevel,
        account.student.schoolGrade,
      ),
    };
  },
};

/** 세트 저장소의 지금 판 — 표가 없으면 503. 원본은 스위치가 켜져 있을 때만 */
export const practiceCatalog = createStoredPracticeCatalog(practiceDatabase, {
  includeOriginals: () => listeningNationalImportEnabled(),
});

/** 직접 만든 듣기의 발행본 — 과제 · 판(이 서비스)과 음원 · 그림(`media.server.ts`)이 같은 것을 쓴다 */
export const practiceOwnSets = createOwnPracticeSets(practiceDatabase, {
  nationalOpen: () => listeningNationalImportEnabled(),
});

export const practiceService = createPracticeService({
  db: practiceDatabase,
  access: prismaPracticeAccess,
  catalog: practiceCatalog,
  own: practiceOwnSets,
});

export const practiceHttpDeps: PracticeHttpDeps = {
  service: practiceService,
  enabled: listeningServiceEnabled,
  sameOrigin: sameOriginMutation,
  // 학습 신호(listen-signals) — 신호의 운영 연결이 이 파일을 부르므로 그쪽은 부를 때 늦게 부른다(고리 없음)
  signals: async (...args) => {
    const [{ signalHandler }, { signalHttpDeps }] = await Promise.all([
      import("./signals/http"),
      import("./signals/runtime.server"),
    ]);
    return signalHandler(signalHttpDeps)(...args);
  },
  // 에이와에 «결과를 가져가라»(내용 없는 신호) — 결과 통로는 `/api/integrations/eywa/v2/english-listening-results`
  graded: wakeEywaStudentResults,
  cancelled: (homeworkId) =>
    wakeEywaStudentsResults(async () =>
      (await homeworkTargets(practiceDatabase, homeworkId)).map(
        (target) => target.student_id,
      ),
    ),
};
