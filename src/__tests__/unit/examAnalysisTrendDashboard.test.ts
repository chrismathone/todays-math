import { describe, expect, it } from "vitest";

import type { InsightPaper } from "@/lib/exam-analysis/examIdentity";
import {
  buildTrendDashboard,
  selectTrendPapers,
} from "@/lib/exam-analysis/trendDashboard";
import {
  TREND_TYPE_LABELS,
  trendDifficulty,
  trendQuestionFormat,
  trendQuestionType,
} from "@/lib/exam-analysis/trendKeys";

/**
 * 학교 경향 «대시보드» 집계 — mathlab `api/exam-analysis/trends` GET mode=dashboard 를 옮긴 것.
 * 계산식은 원본 그대로이고, 다른 것은 둘이다(검토서 §6 «실제로 돌려 본 것»):
 * ① 유형 키를 집계 전에 2022 개정 네 영역으로 접는다 ② 같은 시험은 한 장만 센다.
 */

describe("trendQuestionType — 유형을 네 영역으로 접는다(mathlab normalizeQuestionType 수학 갈래)", () => {
  it("옛 키 · 대문자 · 붙임표 변형을 네 영역으로", () => {
    expect(trendQuestionType("algebra")).toBe("change_relation");
    expect(trendQuestionType("function")).toBe("change_relation");
    expect(trendQuestionType("geometry")).toBe("shape_measure");
    expect(trendQuestionType("statistics")).toBe("data_possibility");
    expect(trendQuestionType("CALCULATION")).toBe("number");
    expect(trendQuestionType("problem-solving")).toBe("change_relation");
    expect(trendQuestionType("data_possibility")).toBe("data_possibility");
  });

  it("빈 값은 원본 집계처럼 calculation(→ 수와 연산), 모르는 키는 변화와 관계", () => {
    expect(trendQuestionType("")).toBe("number");
    expect(trendQuestionType(null)).toBe("number");
    expect(trendQuestionType("mystery")).toBe("change_relation");
  });

  it("라벨은 2022 네 영역 — 옛 6분류(계산 · 도형 …)가 아니다", () => {
    expect(TREND_TYPE_LABELS.number).toBe("수와 연산");
    expect(TREND_TYPE_LABELS.change_relation).toBe("변화와 관계");
    expect(TREND_TYPE_LABELS.shape_measure).toBe("도형과 측정");
    expect(TREND_TYPE_LABELS.data_possibility).toBe("자료와 가능성");
    expect(TREND_TYPE_LABELS.calculation).toBeUndefined();
  });
});

describe("trendDifficulty · trendQuestionFormat — 원본 집계의 기본값 그대로", () => {
  it("옛 4단계 키는 5단계로, 빈 값은 3", () => {
    expect(trendDifficulty("concept")).toBe("1");
    expect(trendDifficulty("reasoning")).toBe("4");
    expect(trendDifficulty("creative")).toBe("5");
    expect(trendDifficulty(2)).toBe("2");
    expect(trendDifficulty(null)).toBe("3");
    expect(trendDifficulty("")).toBe("3");
  });

  it("형식은 셋 중 하나 — 변형 표기 · 형식이 빌 때만 번호에서 서술형", () => {
    expect(trendQuestionFormat({ question_format: "essay" })).toBe("essay");
    expect(trendQuestionFormat({ question_format: "Short-Answer" })).toBe(
      "short_answer",
    );
    expect(trendQuestionFormat({ question_format: "주관식" })).toBe(
      "short_answer",
    );
    expect(
      trendQuestionFormat({
        question_format: null,
        question_number: "서답형3",
      }),
    ).toBe("essay");
    expect(
      trendQuestionFormat({
        question_format: "objective",
        question_number: "서답형3",
      }),
    ).toBe("objective");
    expect(trendQuestionFormat({})).toBe("objective");
  });
});

const Q = {
  a: [
    {
      difficulty: "1",
      question_type: "algebra",
      question_format: "objective",
      points: 3,
      topic: "중1 수학 > 문자와 식 > 일차식",
      confidence: 0.9,
    },
    {
      difficulty: "reasoning",
      question_type: "change_relation",
      question_format: "essay",
      points: 7,
      topic: "중1 수학 > 문자와 식 > 일차식",
      confidence: 0.8,
    },
    {
      difficulty: null,
      question_type: "geometry",
      question_format: null,
      question_number: "서답형1",
      points: 5,
      topic: "중1 수학 > 기본 도형 > 각",
      confidence: "x",
    },
  ],
  b: [
    {
      difficulty: "2",
      question_type: "",
      question_format: "단답형",
      points: 4,
      topic: "",
      confidence: 1,
    },
  ],
};

describe("buildTrendDashboard — 원본 계산식", () => {
  const d = buildTrendDashboard([Q.a, Q.b]);

  it("통계 4칸", () => {
    expect(d.stats).toEqual({
      totalExams: 2,
      totalQuestions: 4,
      avgQuestionsPerExam: 2,
      avgConfidence: 90,
    });
  });

  it("난이도 분포 — 옛 키 · 빈 값을 5단계로, 키 차례", () => {
    expect(d.distributions.difficulty).toEqual([
      { difficulty: "1", count: 1, pct: 25, avgPoints: 3 },
      { difficulty: "2", count: 1, pct: 25, avgPoints: 4 },
      { difficulty: "3", count: 1, pct: 25, avgPoints: 5 },
      { difficulty: "4", count: 1, pct: 25, avgPoints: 7 },
    ]);
  });

  it("🔴 유형 분포는 네 영역으로 접힌 뒤 센다 — algebra 와 change_relation 이 한 줄", () => {
    expect(d.distributions.questionType).toEqual([
      {
        questionType: "change_relation",
        count: 2,
        pct: 50,
        avgDifficulty: "1",
      },
      { questionType: "shape_measure", count: 1, pct: 25, avgDifficulty: "3" },
      { questionType: "number", count: 1, pct: 25, avgDifficulty: "2" },
    ]);
  });

  it("형식 분포", () => {
    expect(d.distributions.questionFormat).toEqual([
      { format: "essay", count: 2, pct: 50, avgPoints: 6 },
      { format: "objective", count: 1, pct: 25, avgPoints: 3 },
      { format: "short_answer", count: 1, pct: 25, avgPoints: 4 },
    ]);
  });

  it("단원 TOP 10 · 과목·학년별(빈 topic 은 «미분류»이고 과목 집계에서는 빠진다)", () => {
    expect(d.topicFrequency).toEqual([
      {
        topic: "중1 수학 > 문자와 식 > 일차식",
        count: 2,
        pct: 50,
        avgDifficulty: "1",
        totalPoints: 10,
      },
      {
        topic: "중1 수학 > 기본 도형 > 각",
        count: 1,
        pct: 25,
        avgDifficulty: "3",
        totalPoints: 5,
      },
      {
        topic: "미분류",
        count: 1,
        pct: 25,
        avgDifficulty: "2",
        totalPoints: 4,
      },
    ]);
    expect(d.subjectTrends).toEqual([
      {
        subject: "중1 수학",
        count: 3,
        pct: 75,
        chapters: ["문자와 식", "기본 도형"],
      },
    ]);
  });

  it("출제 특징 4카드 — 주요 유형은 영역 라벨로 보인다", () => {
    expect(d.featureCards).toEqual([
      {
        key: "subject",
        label: "과목·학년 범위",
        value: "1종",
        description: "중1 수학",
      },
      {
        key: "balance",
        label: "난이도 균형도",
        value: "100%",
        description: "매우 균형잡힌 출제",
      },
      {
        key: "dominantType",
        label: "주요 문항 유형",
        value: "변화와 관계",
        description: "전체의 50% 차지",
      },
      {
        key: "essay",
        label: "서술형 비중",
        value: "50%",
        description: "고변별력 구성",
      },
    ]);
  });

  it("시험지가 없으면 빈 꼴 · 문항 배열이 아닌 분석은 시험지로만 센다", () => {
    expect(buildTrendDashboard([])).toEqual({
      stats: {
        totalExams: 0,
        totalQuestions: 0,
        avgQuestionsPerExam: 0,
        avgConfidence: 0,
      },
      distributions: { difficulty: [], questionType: [], questionFormat: [] },
      topicFrequency: [],
      subjectTrends: [],
      featureCards: [],
    });
    const broken = buildTrendDashboard([null, Q.b]);
    expect(broken.stats.totalExams).toBe(2);
    expect(broken.stats.totalQuestions).toBe(1);
  });
});

const T0 = new Date("2026-12-07T05:00:00.000Z");
let seq = 0;
function paper(over: Partial<InsightPaper> = {}): InsightPaper {
  seq += 1;
  return {
    id: `p${seq}`,
    subject: "MATH",
    grade: "중1",
    category: null,
    schoolId: null,
    schoolName: "한빛중",
    examScope: { examYear: 2026, examSemester: 1, examCategory: "MIDTERM" },
    fileHashes: null,
    status: "COMPLETED",
    createdAt: new Date(T0.getTime() + seq * 1000),
    updatedAt: new Date(T0.getTime() + seq * 1000),
    latestAnalysisId: `a${seq}`,
    questionCount: 22,
    ...over,
  };
}

describe("selectTrendPapers — 같은 시험은 한 장 · 학년 · 학교명(포함)으로 거른다", () => {
  const first = paper();
  const copy = paper({ schoolName: "한빛 중학교" });
  const other = paper({ schoolName: "가람고", grade: "고1" });
  const analyzing = paper({ status: "ANALYZING", latestAnalysisId: null });
  const all = [copy, first, other, analyzing];

  it("거르기가 없으면 대표 전부 · 걸러 낸 사본 수", () => {
    const s = selectTrendPapers({ papers: all, grade: "", schoolSearch: "" });
    expect(s.shown.map((p) => p.id)).toEqual([first.id, other.id]);
    expect(s.duplicatesSkipped).toBe(1);
    expect(s.representatives.map((p) => p.id)).toEqual([first.id, other.id]);
  });

  it("학년 · 학교명으로 거르면 보이는 대표에 붙은 사본만 센다", () => {
    const go = selectTrendPapers({
      papers: all,
      grade: "고1",
      schoolSearch: "",
    });
    expect(go.shown.map((p) => p.id)).toEqual([other.id]);
    expect(go.duplicatesSkipped).toBe(0);
    const hb = selectTrendPapers({
      papers: all,
      grade: "",
      schoolSearch: "한빛",
    });
    expect(hb.shown.map((p) => p.id)).toEqual([first.id]);
    expect(hb.duplicatesSkipped).toBe(1);
  });

  it("학교명 검색은 대표에 적힌 이름에 걸린다(사본의 다른 표기로는 걸리지 않는다)", () => {
    const s = selectTrendPapers({
      papers: all,
      grade: "",
      schoolSearch: "한빛 중학교",
    });
    expect(s.shown).toEqual([]);
  });
});
