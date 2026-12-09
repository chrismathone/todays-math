// @vitest-environment node
import { describe, expect, it, vi } from "vitest";
import type { Prisma } from "@prisma/client";
import {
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

const OWNER = id(700);
const BRANCH = id(701);
const flip = (m: boolean[][]) => m.map((r) => r.map((v) => !v));
const MONTHS = [
  "",
  "1",
  "2",
  "3",
  "4",
  "5",
  "6",
  "7",
  "8",
  "9",
  "10",
  "11",
  "12",
];

interface MemTest {
  id: string;
  testDate: Date;
  status: string;
  predictionRunId: null;
  publicationId: string;
  userId: string;
  classId: string;
  class: {
    name: string;
    branchId: string | null;
    userId: string;
    eywaBindingId: string | null;
  };
  publication: {
    id: string;
    title: string;
    testDate: Date;
    examType: string;
    userId: string;
    branchId: string | null;
  };
  results: ReturnType<typeof results>;
}
function past(
  n: number,
  date: string,
  chapter: string,
  marks: boolean[][],
  opts: { userId?: string; branchId?: string; takers?: number[] } = {},
): MemTest {
  const testId = id(n);
  const pubId = id(n + 1);
  const r = rows(testId, pubId, n * 10, chapter);
  rowsByTest.set(testId, r);
  const userId = opts.userId ?? OWNER;
  const branchId = opts.branchId ?? BRANCH;
  const all = results(testId, r, marks, n * 10 + 5);
  return {
    id: testId,
    testDate: new Date(date),
    status: "confirmed",
    predictionRunId: null,
    publicationId: pubId,
    userId,
    classId: id(n + 2),
    class: { name: "예전 반", branchId, userId, eywaBindingId: null },
    publication: {
      id: pubId,
      title: `${MONTHS[Number(date.slice(5, 7))]}월 월말평가`,
      testDate: new Date(date),
      examType: "monthly",
      userId,
      branchId,
    },
    results: opts.takers ? all.filter((_, i) => opts.takers!.includes(i)) : all,
  };
}
/** Prisma where 의 쓰는 꼴만 따라 하는 작은 판정 — 범위 밖 행은 돌려주지 않는다. */
function matches(value: unknown, where: unknown): boolean {
  if (where === undefined) return true;
  if (where === null || typeof where !== "object" || where instanceof Date)
    return value instanceof Date && where instanceof Date
      ? value.getTime() === where.getTime()
      : value === where;
  const w = where as Record<string, unknown>;
  if (Array.isArray(w.AND))
    return (w.AND as unknown[]).every((part) => matches(value, part));
  if ("not" in w || "in" in w || "lt" in w) {
    if ("not" in w && value === w.not) return false;
    if ("in" in w && !(w.in as unknown[]).includes(value)) return false;
    if ("lt" in w && !((value as Date) < (w.lt as Date))) return false;
    return true;
  }
  return Object.entries(w).every(([k, v]) =>
    matches((value as Record<string, unknown>)?.[k], v),
  );
}
function memoryDb() {
  const tests: MemTest[] = [];
  const state = { pastWhere: undefined as unknown };
  const client = {
    test: {
      findMany: vi.fn(async ({ where }: { where: Record<string, unknown> }) =>
        tests.filter((t) => matches(t, where)),
      ),
    },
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
      findMany: vi.fn(
        async ({
          where,
        }: {
          where: {
            testId?: string;
            studentId?: { in: string[] };
            test?: Record<string, unknown>;
          };
        }) => {
          if (where.testId)
            return tests.find((t) => t.id === where.testId)?.results ?? [];
          state.pastWhere = where.test;
          return tests
            .filter((t) => matches(t, where.test))
            .flatMap((t) =>
              t.results
                .filter((r) => where.studentId!.in.includes(r.studentId))
                .map((r) => ({
                  studentId: r.studentId,
                  testId: t.id,
                  test: { testDate: t.testDate },
                })),
            )
            .sort(
              (a, b) =>
                b.test.testDate.getTime() - a.test.testDate.getTime() ||
                a.testId.localeCompare(b.testId),
            );
        },
      ),
    },
  } as unknown as Prisma.TransactionClient;
  return {
    client,
    addTest: (t: MemTest) => tests.push(t),
    get pastWhere() {
      return state.pastWhere;
    },
  };
}
/** 이번 회 — 채점은 다섯 명, 명단(reports)은 넘긴 학생만. */
function currentInput(roster: typeof STUDENTS) {
  const current = rows(id(10), id(11), 100, "3. 방정식");
  const raw = results(id(10), current, MARKS, 600);
  const input = {
    publication: { id: id(11), title: "12월 월말평가", testDate: "2026-12-05" },
    test: {
      id: id(10),
      publicationId: id(11),
      classId: id(9),
      className: "중1 가람반",
    },
    problems: current as unknown as ExamReportProblemRow[],
    results: raw.map((r) => ({
      ...r,
      takenAt: r.takenAt.toISOString(),
    })) as ExamReportResult[],
  };
  return {
    test: {
      id: id(10),
      testDate: new Date("2026-12-05"),
      userId: OWNER,
      class: { branchId: BRANCH, eywaBindingId: null },
      publication: { userId: OWNER, branchId: BRANCH },
    },
    rows: current as never,
    results: raw as never,
    reports: roster.map((student) =>
      buildStudentExamReport({ ...input, student }),
    ),
  };
}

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

  it("소단원 차례 — 고정본의 unitOrder 만 읽는다 · 옛 발행본은 은행 단원이 있어도 null(문항 번호 순 · 낸 그대로)", () => {
    const base = rows(id(10), id(11), 100, "1. 수") as unknown as {
      problem: { unit: Record<string, unknown> | null };
      publicationProblem: Record<string, unknown>;
    }[];
    base[0].publicationProblem.unitOrder = 7;
    base[0].problem.unit = { ...base[0].problem.unit, orderIndex: 99 };
    base[1].problem.unit = { ...base[1].problem.unit, orderIndex: 42 };
    base[2].problem.unit = null;
    expect(frozenMeta(base as never).map((m) => m.unitOrder)).toEqual([
      7,
      null,
      null,
      null,
    ]);
  });

  it("반에 낸 월말평가만 · 이번 회 앞의 것만 묻고, 학생별로 묶는다", async () => {
    const db = memoryDb();
    db.addTest(past(20, "2026-10-31", "1. 수", MARKS));
    db.addTest(past(30, "2026-11-28", "2. 문자와 식", flip(MARKS)));
    const analyses = await loadExamReportAnalyses(
      db.client,
      currentInput(STUDENTS),
    );

    expect(db.pastWhere).toMatchObject({
      id: { not: id(10) },
      publicationId: { not: null },
      predictionRunId: null,
      status: { in: ["confirmed", "printed"] },
      testDate: { lt: new Date("2026-12-05") },
      userId: OWNER,
      publication: { examType: "monthly", userId: OWNER, branchId: BRANCH },
      class: { branchId: BRANCH, eywaBindingId: null, userId: OWNER },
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

  it("다른 지점 · 다른 교사의 지난 시험은 학생 점수도 반 평균도 쓰지 않는다", async () => {
    const db = memoryDb();
    db.addTest(past(20, "2026-09-30", "1. 수", MARKS));
    db.addTest(past(30, "2026-10-31", "1. 수", MARKS));
    // 이동한 학생 1 의 예전 반 — 다른 교사(같은 지점) · 다른 지점. 점수 0 · 반 전원 0.
    const zero = MARKS.map((r) => r.map(() => false));
    db.addTest(
      past(40, "2026-11-10", "2. 문자와 식", zero, { userId: id(801) }),
    );
    db.addTest(
      past(50, "2026-11-20", "2. 문자와 식", zero, {
        userId: id(802),
        branchId: id(803),
      }),
    );
    // 같은 교사라도 다른 지점의 발행본이면 범위 밖이다.
    db.addTest(
      past(60, "2026-11-25", "2. 문자와 식", zero, {
        branchId: id(803),
        userId: OWNER,
      }),
    );
    const analyses = await loadExamReportAnalyses(
      db.client,
      currentInput(STUDENTS),
    );
    const a = analyses.get(STUDENTS[0].id)!;
    expect(a.trend?.points.map((p) => p.label)).toEqual([
      "9월",
      "10월",
      "12월",
    ]);
    expect(a.trend?.points.map((p) => p.classAverage100)).toEqual([70, 70, 70]);
    expect(a.trend?.semester?.rows.map((r) => [r.chapter, r.first])).toEqual([
      ["1. 수", 50],
      ["2. 문자와 식", null],
      ["3. 방정식", 50],
      ["4. 좌표평면", null],
    ]);
  });

  it("지난 기록의 한도는 학생마다 따로 센다 — 다른 학생의 최근 기록이 이동 학생의 기록을 밀어내지 않는다", async () => {
    const db = memoryDb();
    // 학생 1 만 본 옛 시험 둘.
    db.addTest(past(20, "2025-03-31", "1. 수", MARKS, { takers: [0] }));
    db.addTest(past(30, "2025-04-30", "1. 수", MARKS, { takers: [0] }));
    // 학생 2 ~ 5 가 본 최근 시험 45회.
    for (let k = 0; k < 45; k++) {
      const day = new Date(Date.UTC(2026, 11, 1) - (k + 1) * 86_400_000);
      db.addTest(
        past(1000 + k * 10, day.toISOString().slice(0, 10), "1. 수", MARKS, {
          takers: [1, 2, 3, 4],
        }),
      );
    }
    const analyses = await loadExamReportAnalyses(
      db.client,
      currentInput(STUDENTS),
    );
    expect(analyses.get(STUDENTS[0].id)!.trend?.points.length).toBe(3);
    expect(analyses.get(STUDENTS[1].id)!.trend?.points.length).toBe(6);
  });

  it("이번 회의 반 표본도 그 시험의 채점 기록이다 — 채점 뒤 반을 옮긴 학생도 센다", async () => {
    const db = memoryDb();
    const input = currentInput(STUDENTS.slice(0, 4));
    const analyses = await loadExamReportAnalyses(db.client, input);
    const a = analyses.get(STUDENTS[0].id)!;
    expect(analyses.size).toBe(4);
    expect(a.classGraded).toBe(5);
    expect(a.band).not.toBeNull();
    expect(a.classAverage100).toBe(70);
  });
});
