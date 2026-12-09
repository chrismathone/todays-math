import "server-only";
import type { Prisma } from "@prisma/client";
import type { StudentExamReport } from "@/contracts/examReport.contract";
import type { ExamReportAnalysis } from "@/contracts/examReportAnalysis.contract";
import { buildClassExamReport, buildStudentExamReport } from "../build";
import { loadExamReportProblems } from "../problems";
import type { TestContentLink } from "@/lib/tests/testProblemContent";
import { buildExamReportAnalysis, type AnalysisExam } from "./analysis";
import {
  analysisExamOf,
  classScores100,
  mostCommon,
  type FrozenItemMeta,
} from "./fromReports";

/**
 * 지난 월말평가를 **학생마다** 몇 회까지 읽나 — 추세 6회 + 학기 기록(한 학기 ≒ 6회)이면 충분하다.
 * 한도를 모두에게 한 번 걸면 같은 반 다른 학생의 최근 기록이 반을 옮긴 학생의 기록을 밀어낸다.
 */
export const PAST_TESTS_PER_STUDENT = 12;

type Rows = Awaited<ReturnType<typeof loadExamReportProblems>>;
interface RowUnit {
  grade?: string;
  semester?: number | null;
}

/** 고정본 메타(난이도 · 대단원 · 소단원)를 읽는다. 은행의 현재 난이도로 바꿔 읽지 않는다. */
export function frozenMeta(rows: Rows): FrozenItemMeta[] {
  return rows.map((row) => {
    const frozen = (row as TestContentLink).publicationProblem;
    if (!frozen) throw new Error("낸 그대로의 문항을 불러오지 못했습니다.");
    // 차례: 고정본(낸 때의 단원표)이 먼저, 옛 발행본은 은행 문항의 지금 단원에서. 둘 다 없으면 null(문항 번호 순으로 대신).
    const unit = (row.problem as { unit?: { orderIndex?: unknown } | null })
      .unit;
    const unitOrder =
      typeof frozen.unitOrder === "number"
        ? frozen.unitOrder
        : typeof unit?.orderIndex === "number"
          ? unit.orderIndex
          : null;
    return {
      problemId: row.problemId,
      difficulty: frozen.difficulty,
      grade: frozen.grade,
      chapter: frozen.chapter,
      section: frozen.section,
      unitOrder,
    };
  });
}
function semesterOf(rows: Rows): number | null {
  return mostCommon(
    rows.flatMap((row) => {
      const unit = (row.problem as { unit?: RowUnit | null }).unit;
      return typeof unit?.semester === "number" ? [unit.semester] : [];
    }),
  );
}

/** 이번 회의 소유 범위 — 시험 · 발행본 · 반의 주인과 지점. `checkOwner` 가 세션과 같음을 이미 검사했다. */
export interface ExamReportOwnerScope {
  userId: string;
  class: { branchId: string | null; eywaBindingId: string | null };
  publication: { userId: string; branchId: string | null } | null;
}

/**
 * 지난 시험도 이번 회와 **같은 울타리 안**에서만 고른다(검토 2026-12-09 막는 것 1).
 * 같은 주인이 낸 시험 · 같은 주인의 발행본 · 같은 지점(지점 없음은 지점 없음끼리) · 같은 관리 묶음의 반.
 * 묶음 밖(eywa 가 아닌) 반은 주인의 반이어야 한다. 범위 밖 시험은 학생 점수도 반 평균도 읽지 않는다 —
 * 반을 옮긴 학생은 학생 id 로 이어지지만, 옛 반이 범위 밖이면 그 회차는 «기록 없음»이다.
 * 세션 없이 시험의 값만으로 정해 확정 지문이 보는 사람마다 갈리지 않는다.
 */
export function pastTestScope(
  current: { id: string; testDate: Date } & ExamReportOwnerScope,
): Prisma.TestWhereInput {
  const owner = current.userId;
  const branchId = current.publication?.branchId ?? null;
  const bindingId = current.class.eywaBindingId;
  return {
    id: { not: current.id },
    publicationId: { not: null },
    predictionRunId: null,
    status: { in: ["confirmed", "printed"] },
    testDate: { lt: current.testDate },
    userId: owner,
    publication: { examType: "monthly", userId: owner, branchId },
    class: bindingId
      ? { branchId, eywaBindingId: bindingId }
      : { branchId, eywaBindingId: null, userId: owner },
  };
}

type RawResult = Prisma.TestResultGetPayload<{ include: { answers: true } }>;

/** 한 회의 반 집계는 **그 시험의 채점 기록**으로 — 이번 회와 지난 회가 같은 표본이다(고칠 것 3). */
function takersReports(
  test: {
    id: string;
    publicationId: string | null;
    classId: string;
    className: string;
    publication: { id: string; title: string; testDate: Date };
  },
  rows: Rows,
  results: readonly RawResult[],
) {
  const input = {
    publication: {
      id: test.publication.id,
      title: test.publication.title,
      testDate: test.publication.testDate.toISOString().slice(0, 10),
    },
    test: {
      id: test.id,
      publicationId: test.publicationId,
      classId: test.classId,
      className: test.className,
    },
    problems: rows,
    results: results.map((r) => ({ ...r, takenAt: r.takenAt.toISOString() })),
  };
  const takers = [...new Set(results.map((r) => r.studentId))];
  const classReport = buildClassExamReport({
    ...input,
    students: takers.map((id) => ({ id, name: "" })),
  });
  return {
    takers,
    classReport,
    student: (id: string) =>
      buildStudentExamReport({ ...input, student: { id, name: "" } }),
  };
}

/** 학생마다 최근 N 회의 시험 id — 같은 날이면 시험 id 순(결정적). */
async function recentPastTests(
  client: Prisma.TransactionClient,
  studentIds: readonly string[],
  scope: Prisma.TestWhereInput,
) {
  const links = await client.testResult.findMany({
    where: { studentId: { in: [...studentIds] }, test: scope },
    select: {
      studentId: true,
      testId: true,
      test: { select: { testDate: true } },
    },
    orderBy: [{ test: { testDate: "desc" } }, { testId: "asc" }],
  });
  const picked = new Map<string, Set<string>>();
  for (const link of links) {
    const set = picked.get(link.studentId) ?? new Set<string>();
    if (set.size < PAST_TESTS_PER_STUDENT) set.add(link.testId);
    picked.set(link.studentId, set);
  }
  return picked;
}

/**
 * 성적표 v2 를 고른 반에서만 부른다. 호출자가 시험 · 반 권한을 먼저 검사한다.
 * 지난 기록은 «같은 울타리 안에서 낸 월말평가»(발행본 · examType monthly)만 — 날짜 · 제목으로 추측하지 않는다.
 * 재시험은 원기록 연결 칸이 아직 DB 에 없어 읽지 않는다(계획서 §15.6).
 */
export async function loadExamReportAnalyses(
  client: Prisma.TransactionClient,
  current: {
    test: { id: string; testDate: Date } & ExamReportOwnerScope;
    rows: Rows;
    /** 이번 회의 채점 기록 전체 — 반 집계의 표본(명단이 아니다). */
    results: readonly RawResult[];
    reports: StudentExamReport[];
  },
): Promise<Map<string, ExamReportAnalysis>> {
  const studentIds = current.reports.map((r) => r.student.id);
  const meta = frozenMeta(current.rows);
  const grade = mostCommon(meta.map((m) => m.grade));
  const semester = semesterOf(current.rows);
  const scope = pastTestScope(current.test);
  const [picked, units] = await Promise.all([
    recentPastTests(client, studentIds, scope),
    grade && semester !== null
      ? client.unit.findMany({
          where: { grade, semester },
          orderBy: { orderIndex: "asc" },
          select: { chapter: true },
        })
      : Promise.resolve([]),
  ]);
  const testIds = [...new Set([...picked.values()].flatMap((set) => [...set]))];
  const pastTests = testIds.length
    ? await client.test.findMany({
        where: { AND: [{ id: { in: testIds } }, scope] },
        include: { publication: true, class: true },
        orderBy: [{ testDate: "desc" }, { id: "asc" }],
      })
    : [];
  const pastByStudent = new Map<string, AnalysisExam[]>(
    studentIds.map((id) => [id, []]),
  );
  for (const test of pastTests) {
    if (!test.publication) continue;
    const [rows, results] = await Promise.all([
      loadExamReportProblems(test.id, client),
      client.testResult.findMany({
        where: { testId: test.id },
        include: { answers: true },
      }),
    ]);
    const built = takersReports(
      { ...test, className: test.class.name, publication: test.publication },
      rows,
      results,
    );
    const pastMeta = frozenMeta(rows);
    const pastSemester = semesterOf(rows);
    for (const id of built.takers) {
      if (!picked.get(id)?.has(test.id)) continue;
      pastByStudent.get(id)?.push(
        analysisExamOf({
          report: built.student(id),
          classReport: built.classReport,
          meta: pastMeta,
          semester: pastSemester,
        }),
      );
    }
  }
  const chapters = [...new Set(units.map((u) => u.chapter))];
  const first = current.reports[0];
  const currentClass = first
    ? takersReports(
        {
          id: current.test.id,
          publicationId: first.publication.id,
          classId: first.classId,
          className: first.className,
          publication: {
            id: first.publication.id,
            title: first.publication.title,
            testDate: new Date(`${first.publication.testDate}T00:00:00.000Z`),
          },
        },
        current.rows,
        current.results,
      ).classReport
    : null;
  const scores = currentClass ? classScores100(currentClass) : [];
  return new Map(
    current.reports
      .filter((report) => report.status === "graded" && currentClass)
      .map((report) => [
        report.student.id,
        buildExamReportAnalysis({
          current: analysisExamOf({
            report,
            classReport: currentClass!,
            meta,
            semester,
          }),
          classScores100: scores,
          past: pastByStudent.get(report.student.id) ?? [],
          semester:
            grade && semester !== null && chapters.length
              ? { label: `${grade}-${semester}`, chapters }
              : null,
        }),
      ]),
  );
}
