import { describe, expect, it } from "vitest";
import {
  MissingLinkError,
  linkRows,
  requiredLinks,
} from "@/lib/exam-analysis/copy/link";
import {
  selectRows,
  type SourceSnapshot,
} from "@/lib/exam-analysis/copy/select";
import { COPY_TABLES } from "@/lib/exam-analysis/copy/tables";
import type { Row } from "@/lib/exam-analysis/copy/sql";

const HOME = "c000000000000000000000home";
const DEMO = "c000000000000000000000demo";
const BRANCH = "becaa316-e636-42e9-9d09-08b133e0b094";
const OWNER = "c00000000000000000000owner";
const TEACHER = "c0000000000000000000teacher";
const ADMIN = "c000000000000000000000admin";
const DEMO_TEACHER = "c0000000000000000000000dt";
const U_OWNER = "11111111-1111-4111-8111-111111111111";
const U_TEACHER = "22222222-2222-4222-8222-222222222222";
const U_ADMIN = "33333333-3333-4333-8333-333333333333";

/** 원본 칸 전부를 채운 행 — 빈 칸은 null */
const full = (source: string, values: Row): Row => {
  const spec = COPY_TABLES.find((t) => t.source === source)!;
  return Object.fromEntries(
    spec.columns.map((c) => [c.source, values[c.source] ?? null]),
  );
};

function snapshot(): SourceSnapshot {
  const empty = Object.fromEntries(
    COPY_TABLES.map((t) => [t.source, [] as Row[]]),
  );
  return {
    tenants: [
      { id: HOME, slug: "csganga", name: "인재원 본원" },
      { id: DEMO, slug: "demo", name: "데모 체험" },
    ],
    tables: {
      ...empty,
      ExamPaper: [
        full("ExamPaper", {
          id: "p1",
          tenantId: HOME,
          teacherId: OWNER,
          subject: "MATH",
          title: "t",
        }),
        full("ExamPaper", {
          id: "p2",
          tenantId: HOME,
          teacherId: TEACHER,
          subject: "MATH",
        }),
        full("ExamPaper", {
          id: "pd",
          tenantId: DEMO,
          teacherId: DEMO_TEACHER,
          subject: "MATH",
        }),
        full("ExamPaper", {
          id: "pe",
          tenantId: "",
          teacherId: ADMIN,
          subject: "ENGLISH",
        }),
      ],
      ExamAnalysis: [
        full("ExamAnalysis", {
          id: "a1",
          examPaperId: "p1",
          analyzedBy: ADMIN,
          questions: '{"n": 1.50}',
        }),
        full("ExamAnalysis", {
          id: "ad",
          examPaperId: "pd",
          analyzedBy: DEMO_TEACHER,
        }),
      ],
      ArticleCopyEvent: [
        full("ArticleCopyEvent", {
          id: "e1",
          examPaperId: "p2",
          userId: TEACHER,
        }),
      ],
      MetadataCorrectionLog: [
        full("MetadataCorrectionLog", {
          id: "m1",
          examPaperId: "p1",
          tenantId: HOME,
          userId: OWNER,
        }),
        full("MetadataCorrectionLog", {
          id: "m2",
          examPaperId: "p1",
          tenantId: null,
          userId: OWNER,
        }),
      ],
    },
  };
}

const branchMap = new Map([
  [HOME, BRANCH],
  ["", BRANCH],
]);
const select = (includeEnglish = false) =>
  selectRows(snapshot(), {
    branchMap,
    includeEnglish,
    includeOrphanRefs: false,
  });
const people = new Map([
  [OWNER, U_OWNER],
  [TEACHER, U_TEACHER],
  [ADMIN, U_ADMIN],
]);

describe("잇기", () => {
  it("고른 행이 가리키는 사람 · 학생 · 지점을 칸별 수와 함께 센다 — 뺀 데모 행의 사람은 없다", () => {
    const required = requiredLinks(select());
    expect(Object.fromEntries(required.person)).toEqual({
      [OWNER]: { "ExamPaper.teacherId": 1, "MetadataCorrectionLog.userId": 2 },
      [TEACHER]: { "ExamPaper.teacherId": 1, "ArticleCopyEvent.userId": 1 },
      [ADMIN]: { "ExamAnalysis.analyzedBy": 1 },
    });
    expect(required.student.size).toBe(0);
    expect(Object.fromEntries(required.branch)).toEqual({
      [HOME]: { "ExamPaper.tenantId": 2, "MetadataCorrectionLog.tenantId": 1 },
    });
  });

  it("지점 · 사람 id 를 바꾸고 칸 이름을 대상 이름으로 — 다른 칸 글은 한 글자도 안 바뀐다", () => {
    const rows = linkRows(select(true), {
      branch: branchMap,
      person: people,
      student: new Map(),
    });
    const p1 = rows.mathlab_exam_paper.find((r) => r.id === "p1")!;
    expect(p1.branch_id).toBe(BRANCH);
    expect(p1.teacher_id).toBe(U_OWNER);
    expect(p1.student_id).toBeNull();
    expect(p1.title).toBe("t");
    expect(Object.keys(p1)).toEqual(
      COPY_TABLES.find((t) => t.source === "ExamPaper")!.columns.map(
        (c) => c.target,
      ),
    );
    const pe = rows.mathlab_exam_paper.find((r) => r.id === "pe")!;
    expect(pe.branch_id).toBe(BRANCH);
    expect(rows.mathlab_exam_analysis[0]).toMatchObject({
      analyzed_by: U_ADMIN,
      questions: '{"n": 1.50}',
    });
    expect(
      rows.mathlab_metadata_correction_log.map((r) => r.branch_id),
    ).toEqual([BRANCH, null]);
    expect(Object.keys(rows).sort()).toEqual(
      COPY_TABLES.map((t) => t.target).sort(),
    );
  });

  it("🔴 짝 표에 없는 사람이 하나라도 있으면 아무것도 내지 않고 모두 밝혀 멈춘다", () => {
    const partial = new Map([[OWNER, U_OWNER]]);
    let error: unknown;
    try {
      linkRows(select(true), {
        branch: branchMap,
        person: partial,
        student: new Map(),
      });
    } catch (e) {
      error = e;
    }
    expect(error).toBeInstanceOf(MissingLinkError);
    expect((error as MissingLinkError).missing).toEqual([
      {
        kind: "person",
        id: TEACHER,
        refs: { "ExamPaper.teacherId": 1, "ArticleCopyEvent.userId": 1 },
      },
      {
        kind: "person",
        id: ADMIN,
        refs: { "ExamPaper.teacherId": 1, "ExamAnalysis.analyzedBy": 1 },
      },
    ]);
  });

  it("학생 칸도 짝 표로만 잇는다", () => {
    const snap = snapshot();
    (snap.tables.ExamPaper as Row[])[0] = {
      ...snap.tables.ExamPaper[0],
      studentId: "cstudent000000000000000001",
    };
    const selection = selectRows(snap, {
      branchMap,
      includeEnglish: false,
      includeOrphanRefs: false,
    });
    expect(() =>
      linkRows(selection, {
        branch: branchMap,
        person: people,
        student: new Map(),
      }),
    ).toThrow(MissingLinkError);
    const rows = linkRows(selection, {
      branch: branchMap,
      person: people,
      student: new Map([
        ["cstudent000000000000000001", "44444444-4444-4444-8444-444444444444"],
      ]),
    });
    expect(rows.mathlab_exam_paper[0].student_id).toBe(
      "44444444-4444-4444-8444-444444444444",
    );
  });
});
