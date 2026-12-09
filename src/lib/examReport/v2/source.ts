import "server-only";
import type { Prisma } from "@prisma/client";
import type {
  ClassExamReport,
  StudentExamReport,
} from "@/contracts/examReport.contract";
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

/** 지난 월말평가를 몇 회까지 읽나 — 추세 6회 + 학기 기록(한 학기 ≒ 6회)이면 충분하다. */
const PAST_TEST_LIMIT = 40;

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
    return {
      problemId: row.problemId,
      difficulty: frozen.difficulty,
      grade: frozen.grade,
      chapter: frozen.chapter,
      section: frozen.section,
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

/**
 * 성적표 v2 를 고른 반에서만 부른다. 호출자가 시험 · 반 권한을 먼저 검사한다.
 * 지난 기록은 «반에 낸 월말평가»(발행본 · examType monthly)만 — 날짜 · 제목으로 추측하지 않는다.
 * 재시험은 원기록 연결 칸이 아직 DB 에 없어 읽지 않는다(계획서 §15.6).
 */
export async function loadExamReportAnalyses(
  client: Prisma.TransactionClient,
  current: {
    test: { id: string; testDate: Date };
    rows: Rows;
    classReport: ClassExamReport;
    reports: StudentExamReport[];
  },
): Promise<Map<string, ExamReportAnalysis>> {
  const studentIds = current.reports.map((r) => r.student.id);
  const meta = frozenMeta(current.rows);
  const grade = mostCommon(meta.map((m) => m.grade));
  const semester = semesterOf(current.rows);
  const [pastTests, units] = await Promise.all([
    client.test.findMany({
      where: {
        id: { not: current.test.id },
        publicationId: { not: null },
        predictionRunId: null,
        status: { in: ["confirmed", "printed"] },
        testDate: { lt: current.test.testDate },
        publication: { examType: "monthly" },
        testResults: { some: { studentId: { in: studentIds } } },
      },
      include: { publication: true, class: true },
      orderBy: [{ testDate: "desc" }, { id: "asc" }],
      take: PAST_TEST_LIMIT,
    }),
    grade && semester !== null
      ? client.unit.findMany({
          where: { grade, semester },
          orderBy: { orderIndex: "asc" },
          select: { chapter: true },
        })
      : Promise.resolve([]),
  ]);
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
        className: test.class.name,
      },
      problems: rows,
      results: results.map((r) => ({ ...r, takenAt: r.takenAt.toISOString() })),
    };
    const takers = [...new Set(results.map((r) => r.studentId))];
    const classReport = buildClassExamReport({
      ...input,
      students: takers.map((id) => ({ id, name: "" })),
    });
    const pastMeta = frozenMeta(rows);
    const pastSemester = semesterOf(rows);
    for (const id of takers) {
      const list = pastByStudent.get(id);
      if (!list) continue;
      list.push(
        analysisExamOf({
          report: buildStudentExamReport({
            ...input,
            student: { id, name: "" },
          }),
          classReport,
          meta: pastMeta,
          semester: pastSemester,
        }),
      );
    }
  }
  const chapters = [...new Set(units.map((u) => u.chapter))];
  const scores = classScores100(current.classReport);
  return new Map(
    current.reports
      .filter((report) => report.status === "graded")
      .map((report) => [
        report.student.id,
        buildExamReportAnalysis({
          current: analysisExamOf({
            report,
            classReport: current.classReport,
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
