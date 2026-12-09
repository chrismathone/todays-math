// @vitest-environment node
import { describe, expect, it, vi } from "vitest";
import type { Prisma } from "@prisma/client";
import {
  buildClassExamReport,
  buildStudentExamReport,
  type ExamReportProblemRow,
  type ExamReportResult,
} from "@/lib/examReport/build";

const rowsByTest = vi.hoisted(() => new Map<string, unknown[]>());
vi.mock("@/lib/examReport/problems", () => ({
  loadExamReportProblems: vi.fn(
    async (testId: string) => rowsByTest.get(testId) ?? [],
  ),
}));
const { loadExamReportAnalyses, frozenMeta } =
  await import("@/lib/examReport/v2/source");

const id = (n: number) =>
  `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const STUDENTS = [1, 2, 3, 4, 5].map((n) => ({ id: id(n), name: `학생${n}` }));
/** 은행의 현재 난이도(bank)와 낸 그대로의 난이도(frozen)를 일부러 다르게 둔다. */
const SPECS = [
  { bank: "심화상", frozen: "기본", section: "가" },
  { bank: "심화상", frozen: "연산", section: "가" },
  { bank: "기본", frozen: "응용", section: "나" },
  { bank: "기본", frozen: "심화중", section: "나" },
];
function rows(
  testId: string,
  publicationId: string,
  base: number,
  chapter: string,
) {
  return SPECS.map((spec, i) => {
    const problemId = id(base + i);
    return {
      testId,
      problemId,
      orderIndex: i + 1,
      score: null,
      snapshotId: null,
      problem: {
        id: problemId,
        unitId: id(900),
        difficulty: spec.bank,
        score: null,
        problemType: "개념",
        questionType: null,
        content: `문제 ${i + 1}`,
        answer: "1",
        solution: null,
        figureUrls: [],
        figureSvg: null,
        unit: { grade: "중1", semester: 2, section: spec.section },
      },
      publicationProblem: {
        no: i + 1,
        problemId,
        content: `문제 ${i + 1}`,
        answer: "1",
        solution: "",
        questionType: null,
        grade: "중1",
        chapter,
        section: spec.section,
        difficulty: spec.frozen,
        problemCode: `P${base + i}`,
        figureUrls: [],
        figureSvg: null,
        figureDims: [],
        figureSourceMm: [],
        choiceFigureIndex: [],
      },
      publicationId,
    };
  });
}
function results(
  testId: string,
  problemRows: { problemId: string }[],
  marks: boolean[][],
  base: number,
) {
  return marks.map((row, s) => ({
    id: id(base + s),
    testId,
    studentId: STUDENTS[s].id,
    takenAt: new Date("2026-12-01T06:00:00Z"),
    absent: false,
    score: row.filter(Boolean).length,
    answers: row.map((isCorrect, i) => ({
      problemId: problemRows[i].problemId,
      isCorrect,
    })),
  }));
}
const MARKS = [
  [true, true, false, false],
  [true, true, true, false],
  [true, false, true, true],
  [true, true, true, true],
  [false, true, true, false],
];

describe("성적표 v2 — 지난 월말평가 읽기", () => {
  it("고정본 난이도를 읽는다(은행의 현재 값이 아니다)", () => {
    const meta = frozenMeta(rows(id(10), id(11), 100, "1. 수") as never);
    expect(meta.map((m) => m.difficulty)).toEqual([
      "기본",
      "연산",
      "응용",
      "심화중",
    ]);
  });

  it("반에 낸 월말평가만 · 이번 회 앞의 것만 묻고, 학생별로 묶는다", async () => {
    const current = rows(id(10), id(11), 100, "3. 방정식");
    const pastA = rows(id(20), id(21), 200, "1. 수");
    const pastB = rows(id(30), id(31), 300, "2. 문자와 식");
    rowsByTest.set(id(20), pastA);
    rowsByTest.set(id(30), pastB);
    const pastResults = {
      [id(20)]: results(id(20), pastA, MARKS, 400),
      [id(30)]: results(
        id(30),
        pastB,
        MARKS.map((r) => r.map((v) => !v)),
        500,
      ),
    };
    const findTests = vi.fn<(args: { where: unknown }) => Promise<unknown[]>>(
      async () => [
        {
          id: id(30),
          testDate: new Date("2026-11-28"),
          publicationId: id(31),
          classId: id(9),
          class: { name: "중1 가람반" },
          publication: {
            id: id(31),
            title: "11월 월말평가",
            testDate: new Date("2026-11-28"),
          },
        },
        {
          id: id(20),
          testDate: new Date("2026-10-31"),
          publicationId: id(21),
          classId: id(9),
          class: { name: "중1 가람반" },
          publication: {
            id: id(21),
            title: "10월 월말평가",
            testDate: new Date("2026-10-31"),
          },
        },
      ],
    );
    const client = {
      test: { findMany: findTests },
      unit: {
        findMany: vi.fn(async () => [
          { chapter: "1. 수" },
          { chapter: "1. 수" },
          { chapter: "2. 문자와 식" },
          { chapter: "3. 방정식" },
          { chapter: "4. 좌표평면" },
        ]),
      },
      testResult: {
        findMany: vi.fn(async ({ where }: { where: { testId: string } }) =>
          pastResults[where.testId].map((r) => ({ ...r, takenAt: r.takenAt })),
        ),
      },
    } as unknown as Prisma.TransactionClient;

    const input = {
      publication: {
        id: id(11),
        title: "12월 월말평가",
        testDate: "2026-12-05",
      },
      test: {
        id: id(10),
        publicationId: id(11),
        classId: id(9),
        className: "중1 가람반",
      },
      problems: current as unknown as ExamReportProblemRow[],
      results: results(id(10), current, MARKS, 600).map((r) => ({
        ...r,
        takenAt: r.takenAt.toISOString(),
      })) as ExamReportResult[],
    };
    const classReport = buildClassExamReport({ ...input, students: STUDENTS });
    const reports = STUDENTS.map((student) =>
      buildStudentExamReport({ ...input, student }),
    );
    const analyses = await loadExamReportAnalyses(client, {
      test: { id: id(10), testDate: new Date("2026-12-05") },
      rows: current as never,
      classReport,
      reports,
    });

    const where = findTests.mock.calls[0]?.[0].where;
    expect(where).toMatchObject({
      id: { not: id(10) },
      publicationId: { not: null },
      predictionRunId: null,
      status: { in: ["confirmed", "printed"] },
      testDate: { lt: new Date("2026-12-05") },
      publication: { examType: "monthly" },
      testResults: { some: { studentId: { in: STUDENTS.map((s) => s.id) } } },
    });
    expect(analyses.size).toBe(5);
    const a = analyses.get(STUDENTS[0].id)!;
    expect(a.byDifficulty.map((d) => [d.key, d.right, d.total])).toEqual([
      ["기본", 2, 2],
      ["응용", 0, 1],
      ["심화", 0, 1],
    ]);
    expect(a.trend?.points.map((p) => [p.label, p.score100])).toEqual([
      ["10월", 50],
      ["11월", 50],
      ["12월", 50],
    ]);
    expect(a.trend?.semester).toEqual({
      label: "중1-2",
      retestAvailable: false,
      rows: [
        { chapter: "1. 수", month: "10월", first: 50, afterRetest: null },
        {
          chapter: "2. 문자와 식",
          month: "11월",
          first: 50,
          afterRetest: null,
        },
        { chapter: "3. 방정식", month: "12월", first: 50, afterRetest: null },
        { chapter: "4. 좌표평면", month: null, first: null, afterRetest: null },
      ],
    });
    // 10월에도 «나»(3 · 4번)를 틀렸다 — 11월에는 반대로 맞혔다.
    expect(a.trend?.repeats).toEqual([
      { section: "나", now: 2, past: [{ label: "10월", count: 2 }] },
    ]);
    expect(a.band).not.toBeNull();
    expect(a.classGraded).toBe(5);
  });
});
