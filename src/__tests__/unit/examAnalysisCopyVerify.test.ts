import { describe, expect, it } from "vitest";
import {
  checkLinkedValues,
  checkReferences,
  compareTable,
  scanTextIds,
} from "@/lib/exam-analysis/copy/verify";
import type { TargetRows } from "@/lib/exam-analysis/copy/link";

const BASE =
  "https://srcproject00000000000.supabase.co/storage/v1/object/public/uploads/";
const P1 = "cpaper00000000000000000001";
const P2 = "cpaper00000000000000000002";
const A1 = "canalysis00000000000000001";
const OWNER = "cowner00000000000000000001";
const BRANCH = "becaa316-e636-42e9-9d09-08b133e0b094";
const U = "11111111-1111-4111-8111-111111111111";

function rows(): TargetRows {
  return {
    mathlab_exam_paper: [
      {
        id: P1,
        branch_id: BRANCH,
        teacher_id: U,
        student_id: null,
        school_id: "s1",
        file_urls: `${BASE}exam-analysis/1.pdf`,
      },
    ],
    mathlab_exam_analysis: [
      {
        id: A1,
        exam_paper_id: P1,
        analyzed_by: U,
        questions: `{"paper": "${P1}"}`,
      },
    ],
    mathlab_exam_analysis_extension: [
      { id: "x1", analysis_id: A1, last_run_by: null },
    ],
    mathlab_article_copy_event: [{ id: "e1", exam_paper_id: P1, user_id: U }],
    mathlab_exam_question_reference: [
      {
        id: "r1",
        exam_paper_id: P1,
        analysis_id: A1,
        source: `ExamPaper:${P1}`,
        reviewed_by: null,
      },
    ],
    mathlab_metadata_correction_log: [
      { id: "m1", exam_paper_id: P1, branch_id: null, user_id: U },
    ],
    mathlab_exam_feedback: [],
    mathlab_school: [{ id: "s1" }],
    mathlab_question: [],
    mathlab_concept: [],
    mathlab_tenant_nearby_group: [],
  };
}
const objects = {
  private: new Set(["exam-analysis/1.pdf"]),
  public: new Set([`naver-sections/${P1}/std_s1.png`]),
};

describe("대조", () => {
  it("표마다 id 집합과 글을 견준다 — 없는 줄 · 다른 칸 · 대상에만 있는 줄 수", () => {
    const check = compareTable(
      "t",
      [
        { id: "a", v: "1" },
        { id: "b", v: "2" },
        { id: "c", v: "3" },
      ],
      [
        { id: "a", v: "1" },
        { id: "b", v: "9" },
      ],
      5,
    );
    expect(check).toEqual({
      table: "t",
      expected: 3,
      found: 2,
      missing: ["c"],
      differing: [{ id: "b", columns: ["v"] }],
      extra: 3,
      ok: false,
    });
    expect(
      compareTable("t", [{ id: "a", v: "1" }], [{ id: "a", v: "1" }], 1).ok,
    ).toBe(true);
  });

  it("행끼리 · 파일까지 가리킴이 다 닿으면 끊김 0", () => {
    expect(
      checkReferences(rows(), objects, BASE, {
        orphanRefIds: new Set(),
        missingKeys: new Set(),
      }),
    ).toEqual({ broken: [], inherited: [] });
  });

  it("끊긴 가리킴을 규칙별로 센다 — 원본에서도 끊긴 것은 따로 넘긴다", () => {
    const broken = rows();
    broken.mathlab_exam_analysis_extension.push({
      id: "x2",
      analysis_id: "gone",
      last_run_by: null,
    });
    broken.mathlab_exam_question_reference.push(
      {
        id: "r2",
        exam_paper_id: P1,
        analysis_id: null,
        source: `ExamPaper:${P2}`,
        reviewed_by: null,
      },
      {
        id: "ro",
        exam_paper_id: "deleted",
        analysis_id: "deleted-a",
        source: "ExamPaper:deleted",
        reviewed_by: null,
      },
    );
    broken.mathlab_exam_paper.push({
      id: P2,
      branch_id: BRANCH,
      teacher_id: U,
      student_id: null,
      school_id: "s9",
      file_urls: `${BASE}exam-analysis/2.pdf`,
    });
    const publicObjects = {
      ...objects,
      public: new Set([
        ...objects.public,
        "naver-sections/cnotcopied0000000000000001/a.png",
      ]),
    };
    expect(
      checkReferences(broken, publicObjects, BASE, {
        orphanRefIds: new Set(["ro"]),
        missingKeys: new Set(),
      }).broken,
    ).toEqual([
      {
        rule: "mathlab_exam_analysis_extension.analysis_id → mathlab_exam_analysis",
        broken: ["x2"],
      },
      {
        rule: "mathlab_exam_question_reference.source = ExamPaper:{exam_paper_id}",
        broken: ["r2"],
      },
      { rule: "mathlab_exam_paper.school_id → mathlab_school", broken: [P2] },
      {
        rule: "mathlab_exam_paper.file_urls → exam-analysis-private",
        broken: [P2],
      },
      {
        rule: "exam-analysis-public naver-sections/{시험지} → mathlab_exam_paper",
        broken: ["naver-sections/cnotcopied0000000000000001/a.png"],
      },
    ]);
    // 원본에도 없는 파일이면 «원본에서도 끊김»으로 넘긴다
    expect(
      checkReferences(broken, objects, BASE, {
        orphanRefIds: new Set(["ro"]),
        missingKeys: new Set(["exam-analysis/2.pdf"]),
      }).broken.map((r) => r.rule),
    ).not.toContain("mathlab_exam_paper.file_urls → exam-analysis-private");
  });

  it("가리키는 id 가 원본 어느 표에도 없으면 «원본에서도 끊김» — 원본에 있는데 안 옮겨졌으면 «복사가 끊음»", () => {
    const r = rows();
    r.mathlab_exam_question_reference.push(
      {
        id: "r-stale",
        exam_paper_id: P1,
        analysis_id: "canalysisdeletedinsource0",
        source: `ExamPaper:${P1}`,
        reviewed_by: null,
      },
      {
        id: "r-cut",
        exam_paper_id: P1,
        analysis_id: "canalysisnotcopied0000001",
        source: `ExamPaper:${P1}`,
        reviewed_by: null,
      },
    );
    const sourceIds = new Set([P1, A1, "canalysisnotcopied0000001"]);
    expect(
      checkReferences(r, objects, BASE, {
        orphanRefIds: new Set(),
        missingKeys: new Set(),
        sourceIds,
      }),
    ).toEqual({
      broken: [
        {
          rule: "mathlab_exam_question_reference.analysis_id → mathlab_exam_analysis",
          broken: ["r-cut"],
        },
      ],
      inherited: [
        {
          rule: "mathlab_exam_question_reference.analysis_id → mathlab_exam_analysis",
          broken: ["r-stale"],
        },
      ],
    });
  });

  it("🔴 mathlab 사람 · 지점 id 가 대상 글 어디에도 남지 않았는지, 고르지 않은 원본 행을 글이 가리키지 않는지 센다", () => {
    const r = rows();
    expect(
      scanTextIds(r, { people: new Set([OWNER]), skippedRows: new Set([P2]) }),
    ).toEqual({});
    r.mathlab_exam_analysis[0].questions = `{"by": "${OWNER}", "other": "${P2}"}`;
    expect(
      scanTextIds(r, { people: new Set([OWNER]), skippedRows: new Set([P2]) }),
    ).toEqual({
      people: { "mathlab_exam_analysis.questions": 1 },
      skippedRows: { "mathlab_exam_analysis.questions": 1 },
    });
  });

  it("잇기 칸의 값은 대상 지점 · 짝 표의 계정뿐이다", () => {
    const links = {
      branch: new Map([["h", BRANCH]]),
      person: new Map([[OWNER, U]]),
      student: new Map(),
    };
    expect(checkLinkedValues(rows(), links)).toEqual([]);
    const r = rows();
    r.mathlab_article_copy_event[0].user_id =
      "99999999-9999-4999-8999-999999999999";
    expect(checkLinkedValues(r, links)).toEqual([
      "mathlab_article_copy_event.user_id: 짝 표에 없는 값 1줄",
    ]);
  });
});
