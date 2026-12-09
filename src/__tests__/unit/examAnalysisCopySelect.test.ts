import { describe, expect, it } from "vitest";
import {
  selectRows,
  type SourceSnapshot,
} from "@/lib/exam-analysis/copy/select";
import type { Row } from "@/lib/exam-analysis/copy/sql";

const HOME = "c000000000000000000000home";
const DEMO = "c000000000000000000000demo";
const REVIEW = "c00000000000000000000review";

const paper = (id: string, tenantId: string, subject = "MATH"): Row => ({
  id,
  tenantId,
  subject,
});

/** 운영 원본과 같은 모양 — 본원 수학 2 · 데모 1 · 심사 1 · 지점 없는 영어 1, 끊긴 참조 문항 1 */
function snapshot(): SourceSnapshot {
  return {
    tenants: [
      { id: HOME, slug: "csganga", name: "인재원 본원" },
      { id: DEMO, slug: "demo", name: "데모 체험" },
      { id: REVIEW, slug: "review", name: "파라엑스 심사용 지점" },
    ],
    tables: {
      ExamPaper: [
        paper("p1", HOME),
        paper("p2", HOME),
        paper("pd", DEMO),
        paper("pr", REVIEW),
        paper("pe", "", "ENGLISH"),
      ],
      ExamAnalysis: [
        { id: "a1", examPaperId: "p1" },
        { id: "a2", examPaperId: "p2" },
        { id: "ad", examPaperId: "pd" },
        { id: "ae", examPaperId: "pe" },
      ],
      ExamAnalysisExtension: [
        { id: "x1", analysisId: "a1" },
        { id: "xd", analysisId: "ad" },
        { id: "xe", analysisId: "ae" },
      ],
      ArticleCopyEvent: [
        { id: "e1", examPaperId: "p1" },
        { id: "ed", examPaperId: "pd" },
      ],
      ExamQuestionReference: [
        { id: "r1", examPaperId: "p1", analysisId: "a1" },
        { id: "rd", examPaperId: "pd", analysisId: "ad" },
        { id: "re", examPaperId: "pe", analysisId: "ae" },
        { id: "ro", examPaperId: "gone", analysisId: "gone-a" },
      ],
      MetadataCorrectionLog: [
        { id: "m1", examPaperId: "p2", tenantId: HOME },
        { id: "md", examPaperId: "pd", tenantId: DEMO },
      ],
      MetadataCalibration: [{ id: "k1" }, { id: "k2" }],
      School: [{ id: "s1" }, { id: "s2" }, { id: "s3" }],
      TenantNearbyGroup: [
        { id: "n1", tenantId: HOME },
        { id: "nd", tenantId: DEMO },
      ],
      ExamSchoolTrend: [{ id: "t1", tenantId: REVIEW }],
      ExamFeedback: [
        { id: "f1", tenantId: HOME, examPaperId: "p1", analysisId: "a1" },
        { id: "fd", tenantId: DEMO, examPaperId: "pd", analysisId: "ad" },
      ],
      Question: [
        { id: "q1", tenantId: HOME, examPaperId: null, variantOfId: null },
        { id: "q2", tenantId: null, examPaperId: "p2", variantOfId: null },
        { id: "qd", tenantId: DEMO, examPaperId: null, variantOfId: null },
        { id: "qv", tenantId: HOME, examPaperId: null, variantOfId: "qd" },
        { id: "qc", tenantId: null, examPaperId: null, variantOfId: null },
      ],
      Concept: [{ id: "c1" }],
      ExamErrorPattern: [],
      ExamPromptTemplate: [{ id: "pt1" }],
      LearnedPattern: [],
    },
  };
}

const BRANCH_MAP = new Map([
  [HOME, "becaa316-e636-42e9-9d09-08b133e0b094"],
  ["", "becaa316-e636-42e9-9d09-08b133e0b094"],
]);
const options = {
  branchMap: BRANCH_MAP,
  includeEnglish: false,
  includeOrphanRefs: false,
};
const ids = (rows: Row[]) => rows.map((r) => r.id);

describe("고르기", () => {
  it("지점 짝이 없는 데모 · 심사용 지점의 시험지와 영어 시험지는 뺀다", () => {
    const s = selectRows(snapshot(), options);
    expect(ids(s.tables.ExamPaper.kept)).toEqual(["p1", "p2"]);
    expect(s.tables.ExamPaper.skipped).toEqual({
      "지점:demo": 1,
      "지점:review": 1,
      영어: 1,
    });
    expect(s.tables.ExamPaper.total).toBe(5);
  });

  it("영어는 --include-english 로만 넣는다 — 지점 없는 시험지는 빈 지점 짝으로 간다", () => {
    const s = selectRows(snapshot(), { ...options, includeEnglish: true });
    expect(ids(s.tables.ExamPaper.kept)).toEqual(["p1", "p2", "pe"]);
    expect(ids(s.tables.ExamAnalysis.kept)).toEqual(["a1", "a2", "ae"]);
    expect(ids(s.tables.ExamAnalysisExtension.kept)).toEqual(["x1", "xe"]);
    const withoutTenantless = new Map([[HOME, BRANCH_MAP.get(HOME)!]]);
    const t = selectRows(snapshot(), {
      ...options,
      includeEnglish: true,
      branchMap: withoutTenantless,
    });
    expect(t.tables.ExamPaper.skipped["지점:없음"]).toBe(1);
  });

  it("뺀 시험지에 딸린 분석 · 확장 · 복사 기록 · 참조 문항 · 교정 기록 · 피드백도 뺀다", () => {
    const s = selectRows(snapshot(), options);
    expect(ids(s.tables.ExamAnalysis.kept)).toEqual(["a1", "a2"]);
    expect(s.tables.ExamAnalysis.skipped).toEqual({ "시험지 빠짐": 2 });
    expect(ids(s.tables.ExamAnalysisExtension.kept)).toEqual(["x1"]);
    expect(s.tables.ExamAnalysisExtension.skipped).toEqual({ "분석 빠짐": 2 });
    expect(ids(s.tables.ArticleCopyEvent.kept)).toEqual(["e1"]);
    expect(ids(s.tables.ExamQuestionReference.kept)).toEqual(["r1"]);
    expect(ids(s.tables.MetadataCorrectionLog.kept)).toEqual(["m1"]);
    expect(ids(s.tables.ExamFeedback.kept)).toEqual(["f1"]);
    expect([...s.paperIds]).toEqual(["p1", "p2"]);
    expect([...s.analysisIds]).toEqual(["a1", "a2"]);
  });

  it("원본에서도 시험지가 없는 참조 문항은 기본으로 빼고, --include-orphan-refs 로 넣는다", () => {
    const s = selectRows(snapshot(), options);
    expect(s.tables.ExamQuestionReference.skipped).toEqual({
      "시험지 빠짐": 2,
      "시험지 없음(원본에서도 끊김)": 1,
    });
    expect(s.orphanRefIds.size).toBe(0);
    const t = selectRows(snapshot(), { ...options, includeOrphanRefs: true });
    expect(ids(t.tables.ExamQuestionReference.kept)).toEqual(["r1", "ro"]);
    expect([...t.orphanRefIds]).toEqual(["ro"]);
  });

  it("지점이 없는 공용 표(학교 · 보정 · 개념 · 템플릿 …)는 다 넣는다", () => {
    const s = selectRows(snapshot(), options);
    expect(ids(s.tables.School.kept)).toEqual(["s1", "s2", "s3"]);
    expect(ids(s.tables.MetadataCalibration.kept)).toEqual(["k1", "k2"]);
    expect(ids(s.tables.Concept.kept)).toEqual(["c1"]);
    expect(ids(s.tables.ExamPromptTemplate.kept)).toEqual(["pt1"]);
    expect(s.tables.LearnedPattern.total).toBe(0);
  });

  it("지점 칸이 있는 표는 지점 짝으로 거른다 — 지점 없는 줄은 넣지 않는다", () => {
    const s = selectRows(snapshot(), options);
    expect(ids(s.tables.TenantNearbyGroup.kept)).toEqual(["n1"]);
    expect(ids(s.tables.ExamSchoolTrend.kept)).toEqual([]);
    expect(s.tables.ExamSchoolTrend.skipped).toEqual({ "지점:review": 1 });
  });

  it("문항은 지점 짝이 있거나 고른 시험지에서 나온 것만 — 부모가 빠진 변형도 뺀다", () => {
    const s = selectRows(snapshot(), options);
    expect(ids(s.tables.Question.kept)).toEqual(["q1", "q2"]);
    expect(s.tables.Question.skipped).toEqual({
      "지점:demo": 1,
      "원 문항 빠짐": 1,
      "공용 문항": 1,
    });
  });

  it("원본 표가 스냅숏에 없으면 멈춘다(빈 표로 읽지 않는다)", () => {
    const broken = snapshot();
    delete (broken.tables as Record<string, Row[]>).ExamFeedback;
    expect(() => selectRows(broken, options)).toThrow(/ExamFeedback/);
  });
});
