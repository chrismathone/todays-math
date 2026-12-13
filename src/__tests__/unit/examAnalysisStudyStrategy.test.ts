/**
 * «학습 대책» 탭의 교육과정 전략 자료 — mathlab `data/curriculum-strategies.ts` + `data/curriculum/*` 그대로(수학만).
 * 탭의 절(서술형 · 시간 배분 · 흔한 실수 · 학년 연결 · 킬러 유형 · 학습 전략)이 부르는 함수 여섯.
 */
import { describe, expect, it } from "vitest";

import { FIXTURE_QUESTIONS } from "../helpers/examAnalysisFixture";
import {
  ESSAY_ADVANCED_GUIDES,
  collectTimeTips,
  findCommonMistakes,
  findGradeConnections,
  findKillerPatterns,
  findMatchingStrategies,
} from "@/lib/exam-analysis/data/curriculum-strategies";
import {
  buildGradingAnalysis,
  buildStudyStrategy,
} from "@/lib/exam-analysis/study-strategy";

const TOPICS = FIXTURE_QUESTIONS.map((q) => q.topic ?? "");

describe("학습 대책 자료", () => {
  it("서술형 안내는 비어 있지 않다", () => {
    expect(ESSAY_ADVANCED_GUIDES.length).toBeGreaterThan(0);
  });

  it("시간 배분 팁은 칸마다 다섯까지", () => {
    const tips = collectTimeTips(TOPICS);
    for (const list of Object.values(tips)) {
      expect(list.length).toBeLessThanOrEqual(5);
    }
  });

  it("단원에 맞는 전략 · 흔한 실수 · 학년 연결 · 킬러 유형을 찾는다(없으면 빈 값)", () => {
    expect(findMatchingStrategies("없는 단원 이름")).toBeNull();
    expect(findCommonMistakes("없는 단원 이름")).toBeNull();
    expect(Array.isArray(findGradeConnections(FIXTURE_QUESTIONS))).toBe(true);
    expect(Array.isArray(findKillerPatterns(FIXTURE_QUESTIONS))).toBe(true);
  });

  it("일차함수 단원은 무언가를 찾는다 — 자료가 빈 껍데기가 아니다", () => {
    // 화면(LearningStrategiesSection)은 단원 경로 전체 → 소단원 → 중단원 차례로 찾는다
    const strategy =
      findMatchingStrategies("중2 > 함수 > 일차함수") ??
      findMatchingStrategies("일차함수");
    expect(strategy).not.toBeNull();
  });
});

describe("학습 대책 — 단원 · 대단원 · 채점 묶기(mathlab StudyStrategyTab 의 계산 그대로)", () => {
  it("소단원은 배점 큰 차례 · 대단원은 «학년 > 대단원 > 소단원»의 둘째 칸으로 묶는다", () => {
    const s = buildStudyStrategy(FIXTURE_QUESTIONS);
    expect(s.totalPoints).toBe(100);
    expect(s.is4Level).toBe(true);
    expect(s.essayQuestions.map((q) => q.question_number)).toEqual([
      "서술형1",
      "서술형2",
    ]);
    expect(s.topicSummaries.map((t) => [t.shortTopic, t.totalPoints])).toEqual([
      ["연립방정식", 20],
      ["닮음", 20],
      ["삼각형의 성질", 18],
      ["일차함수", 16],
      ["일차부등식", 14],
      ["유리수와 순환소수", 12],
    ]);
    const eq = s.topicSummaries[0]!;
    expect(eq.features).toEqual(["서술형 1번", "고난도 집중", "핵심 단원"]);
    expect(eq.evidence.length).toBe(1);
    expect(s.chapterGroups.map((c) => [c.chapterName, c.totalPoints])).toEqual([
      ["도형", 38],
      ["방정식", 20],
      ["함수", 16],
      ["부등식", 14],
      ["수와 식", 12],
    ]);
    const shape = s.chapterGroups[0]!;
    expect(shape.topics.map((t) => t.shortTopic)).toEqual([
      "닮음",
      "삼각형의 성질",
    ]);
    expect(shape.avgDifficulty).toBe(4.5);
    expect(shape.features).toEqual([
      "서술형 1문항",
      "고난도 집중",
      "핵심 대단원",
    ]);
  });

  it("소수 배점을 더해도 합계에 부동소수 찌꺼기가 남지 않는다(원장님 2026-12-13 «56.9000…점»)", () => {
    // 3.3 + 3.3 + 3.3 = 9.899999999999999 — 화면에 그대로 찍히던 값
    const topic = "중1 > 방정식과 부등식 > 일차방정식";
    const qs = [1, 2, 3].map((n) => ({
      ...FIXTURE_QUESTIONS[0],
      question_number: n,
      topic,
      points: 3.3,
    }));
    const s = buildStudyStrategy(qs);
    expect(s.topicSummaries[0].totalPoints).toBe(9.9);
    expect(s.chapterGroups[0].totalPoints).toBe(9.9);

    const g = buildGradingAnalysis(
      qs.map((q) => ({
        ...q,
        is_correct: false,
        earned_points: 0,
        error_type: "calculation",
      })),
    );
    expect(g.wrong[0].totalPoints).toBe(9.9);
    expect(g.wrong[0].lostPoints).toBe(9.9);
    expect(g.errors[0].totalLostPoints).toBe(9.9);
  });

  it("채점 안 한 시험지는 맞춤 대책이 없다", () => {
    expect(buildGradingAnalysis(FIXTURE_QUESTIONS).hasData).toBe(false);
  });

  it("채점한 시험지 — 잃은 점수 큰 단원부터 · 오류 유형별", () => {
    const graded = FIXTURE_QUESTIONS.map((q, i) =>
      i === 0
        ? { ...q, is_correct: true, earned_points: q.points }
        : i === 2
          ? {
              ...q,
              is_correct: false,
              earned_points: 0,
              error_type: "calculation",
            }
          : i === 4
            ? {
                ...q,
                is_correct: false,
                earned_points: 8,
                error_type: "concept",
              }
            : q,
    );
    const g = buildGradingAnalysis(graded);
    expect(g).toMatchObject({
      hasData: true,
      total: 3,
      correct: 1,
      wrongCount: 2,
      lostPts: 28,
    });
    expect(g.wrong.map((w) => [w.shortTopic, w.lostPoints])).toEqual([
      ["일차함수", 16],
      ["연립방정식", 12],
    ]);
    expect(g.errors.map((e) => e.errorType).sort()).toEqual([
      "calculation",
      "concept",
    ]);
  });
});
