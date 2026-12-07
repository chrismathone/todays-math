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
