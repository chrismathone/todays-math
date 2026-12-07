import { describe, expect, it, vi } from "vitest";

import { buildTrendDashboard } from "@/lib/exam-analysis/trendDashboard";
import {
  INSIGHT_MODEL_MAX_TOKENS,
  INSIGHT_MODEL_TIMEOUT_MS,
  buildInsightPrompt,
  describeInsightRange,
  generateTrendInsight,
  insightInputOf,
  parseTrendInsight,
  ruleBasedInsight,
  type TrendInsight,
} from "@/lib/exam-analysis/trendInsight";

/**
 * 학교 경향 AI 인사이트의 글 — mathlab `api/exam-analysis/trends/insights` 를 옮긴 것.
 * 운영 사본으로 돌려 본 뒤 고친 셋(검토서 §6 «실제로 돌려 본 것»):
 * ① 집계 전 유형 정규화(대시보드 쪽 시험) ② 라벨은 2022 네 영역 ③ 지시문의 범위 문장을 칸의 시험지로.
 */

const questions = [
  {
    difficulty: "4",
    question_type: "algebra",
    question_format: "essay",
    points: 6,
    topic: "중1 수학 > 문자와 식 > 일차식",
    confidence: 0.9,
  },
  {
    difficulty: "5",
    question_type: "change_relation",
    question_format: "objective",
    points: 4,
    topic: "중1 수학 > 문자와 식 > 일차방정식",
    confidence: 0.9,
  },
  {
    difficulty: "2",
    question_type: "geometry",
    question_format: "objective",
    points: 4,
    topic: "중1 수학 > 기본 도형 > 각",
    confidence: 0.9,
  },
];
const input = insightInputOf(buildTrendDashboard([questions, questions]));

const GOOD: TrendInsight = {
  overallTrend: "전반 요약",
  keyPatterns: ["패턴 1", "패턴 2"],
  difficultyAnalysis: "난이도",
  topicFocus: "단원",
  preparationTips: ["팁 1"],
};

describe("describeInsightRange — 칸의 시험지로 범위를 쓴다", () => {
  const p = (schoolName: string | null, grade: string) => ({
    schoolName,
    grade,
  });

  it("한 학교 · 한 학년", () => {
    expect(describeInsightRange([p("경명여중", "중1")])).toBe(
      "경명여중 중1 시험지 1장",
    );
  });

  it("한 학교 · 여러 학년 — 학교 이름 표기가 달라도 한 학교", () => {
    expect(
      describeInsightRange([
        p("한빛중", "중2"),
        p("한빛 중학교", "중1"),
        p("한빛중", "중2"),
      ]),
    ).toBe("한빛중 시험지 3장(중1 · 중2)");
  });

  it("여러 학교 · 한 학년", () => {
    expect(describeInsightRange([p("한빛중", "중1"), p("다온중", "중1")])).toBe(
      "중1 시험지 2장(학교 2곳)",
    );
  });

  it("여러 학교 · 여러 학년 — 학년은 중1 … 고3 차례", () => {
    expect(
      describeInsightRange([
        p("가람고", "고1"),
        p("한빛중", "중1"),
        p("다온중", "중3"),
      ]),
    ).toBe("시험지 3장(학교 3곳 · 중1 · 중3 · 고1)");
  });

  it("학교를 모르는 시험지가 섞이면 아는 학교만 센다", () => {
    expect(describeInsightRange([p(null, "중1"), p("한빛중", "중1")])).toBe(
      "중1 시험지 2장(학교 1곳)",
    );
    expect(describeInsightRange([p(null, "중1")])).toBe("중1 시험지 1장");
  });
});

describe("buildInsightPrompt — 원본 지시문 + 고친 셋", () => {
  it("🔴 유형은 네 영역 라벨로 — 영어 키가 지시문에 없다", () => {
    const prompt = buildInsightPrompt(input, "경명여중 중1 시험지 2장");
    expect(prompt).toContain("유형 분포: 변화와 관계: 4문항(66.7%)");
    expect(prompt).toContain("도형과 측정: 2문항(33.3%)");
    expect(prompt).not.toMatch(
      /algebra|change_relation|shape_measure|geometry|data_possibility/,
    );
  });

  it("범위 문장은 칸의 시험지로 — 한 장이면 «한 장의 분석», 여러 장이면 «모은 집계»", () => {
    const many = buildInsightPrompt(input, "중1 시험지 2장(학교 2곳)");
    expect(many).toContain(
      "이 데이터는 시험지 한 장이 아니라 시험지 2장을 모은 집계입니다.",
    );
    expect(many).toContain("- 범위: 중1 시험지 2장(학교 2곳)");

    const one = buildInsightPrompt(
      insightInputOf(buildTrendDashboard([questions])),
      "경명여중 중1 시험지 1장",
    );
    expect(one).toContain("이 데이터는 시험지 한 장의 분석입니다.");
    expect(one).not.toContain("모은 집계");
    expect(one).toContain("- 범위: 경명여중 중1 시험지 1장");
  });

  it("원본의 데이터 줄과 JSON 형식은 그대로", () => {
    const prompt = buildInsightPrompt(input, "범위");
    expect(prompt).toContain("당신은 한국 수학 시험 분석 전문가입니다.");
    expect(prompt).toContain("- 총 시험지: 2개, 총 문항: 6개");
    expect(prompt).toContain("- 난이도 분포: 표준: 2문항(33.3%)");
    expect(prompt).toContain(
      "- 형식 분포: 객관식: 4문항(66.7%), 서술형: 2문항(33.3%)",
    );
    expect(prompt).toContain("- 과목·학년 범위: 중1 수학");
    expect(prompt).toContain(
      '"preparationTips": ["대비 팁 1", "대비 팁 2", "대비 팁 3"]',
    );
  });
});

describe("parseTrendInsight — 모양이 맞을 때만 받는다", () => {
  it("코드 울타리 · 앞뒤 군말을 걷고 읽는다", () => {
    expect(
      parseTrendInsight("```json\n" + JSON.stringify(GOOD) + "\n```"),
    ).toEqual(GOOD);
    expect(
      parseTrendInsight(`결과입니다.\n${JSON.stringify(GOOD)}\n끝`),
    ).toEqual(GOOD);
  });

  it("칸이 빠졌거나 모양이 다르면 던진다(규칙 기반으로 간다)", () => {
    expect(() => parseTrendInsight("")).toThrow();
    expect(() => parseTrendInsight("{ 깨진")).toThrow();
    expect(() =>
      parseTrendInsight(JSON.stringify({ ...GOOD, keyPatterns: "하나" })),
    ).toThrow();
    expect(() =>
      parseTrendInsight(JSON.stringify({ ...GOOD, overallTrend: "  " })),
    ).toThrow();
    expect(() =>
      parseTrendInsight(JSON.stringify({ ...GOOD, preparationTips: [] })),
    ).toThrow();
  });
});

describe("ruleBasedInsight — 원본 규칙 기반 글(AI 가 실패했을 때)", () => {
  it("🔴 유형은 영역 라벨로 쓴다 — «algebra 유형이 …»가 아니다", () => {
    const r = ruleBasedInsight(input);
    expect(r.keyPatterns[0]).toBe("변화와 관계 유형이 66.7%로 가장 높은 비중");
    expect(JSON.stringify(r)).not.toMatch(/algebra|change_relation/);
  });

  it("원본 문장 그대로 — 고난도 · 서술형 비중에 따라", () => {
    const r = ruleBasedInsight(input);
    expect(r.overallTrend).toBe(
      "2개 시험지, 6개 문항을 분석한 결과, 단일 과목·학년 범위에서 출제되고 있습니다. 심화·최고난도 문항이 67%로 상위권 변별력이 높습니다.",
    );
    expect(r.keyPatterns).toEqual([
      "변화와 관계 유형이 66.7%로 가장 높은 비중",
      "중1 수학 > 문자와 식 > 일차식 단원이 33.3%로 최다 출제",
      "서술형 33%로 논리적 서술 능력 요구",
    ]);
    expect(r.difficultyAnalysis).toBe(
      "심화·최고난도 비중이 높아 사고력과 문제 해결력이 핵심입니다.",
    );
    expect(r.preparationTips).toEqual([
      "중1 수학 > 문자와 식 > 일차식 단원 집중 복습",
      "고난도 문항 풀이 연습 필수",
      "서술형 답안 작성 연습 필수",
    ]);
  });
});

describe("generateTrendInsight — 모델 한 번 · 정해진 한도", () => {
  it("지시문 하나를 한도와 함께 넘기고, 받은 글을 읽는다", async () => {
    const callModel = vi.fn(async () => JSON.stringify(GOOD));
    await expect(
      generateTrendInsight({ input, range: "범위", callModel }),
    ).resolves.toEqual(GOOD);
    expect(callModel).toHaveBeenCalledTimes(1);
    expect(callModel).toHaveBeenCalledWith({
      prompt: buildInsightPrompt(input, "범위"),
      maxTokens: INSIGHT_MODEL_MAX_TOKENS,
      timeoutMs: INSIGHT_MODEL_TIMEOUT_MS,
    });
  });

  it("모델이 던지거나 모양이 틀리면 던진다 — 저장 · 폴백은 배치의 일", async () => {
    await expect(
      generateTrendInsight({
        input,
        range: "범위",
        callModel: async () => {
          throw new Error("timeout");
        },
      }),
    ).rejects.toThrow("timeout");
    await expect(
      generateTrendInsight({
        input,
        range: "범위",
        callModel: async () => "모름",
      }),
    ).rejects.toThrow();
  });
});
