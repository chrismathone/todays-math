/**
 * 기출분석 «학습 대책» — «영역별 학습 전략» 줄(원장님 2026-12-13).
 * «능력 영역별 배점»처럼 괄호 없이 «n문항 · p점» · 막대 · 퍼센트를 그리고,
 * 소수 배점의 합이 «56.900000000000006점»처럼 찍히지 않는다.
 */
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { LearningStrategiesSection } from "@/components/exam-analysis/study-strategy/LearningStrategiesSection";
import { buildStudyStrategy } from "@/lib/exam-analysis/study-strategy";

import { FIXTURE_QUESTIONS } from "../helpers/examAnalysisFixture";

const rows = () =>
  screen
    .getAllByRole("button")
    .filter((b) => b.getAttribute("aria-expanded") === null);

describe("영역별 학습 전략 줄", () => {
  it("괄호 없이 «n문항 · p점»과 퍼센트를 쓰고, 막대 폭이 그 퍼센트다", () => {
    const { topicSummaries } = buildStudyStrategy(FIXTURE_QUESTIONS);
    render(
      <LearningStrategiesSection
        topicSummaries={topicSummaries}
        is4Level
        isSectionExpanded
        onToggleSection={() => {}}
      />,
    );
    const list = rows();
    expect(list).toHaveLength(topicSummaries.length);
    let total = 0;
    for (const row of list) {
      const text = row.textContent ?? "";
      expect(text).not.toMatch(/[()]/);
      expect(text).toMatch(/\d+문항 · [\d.]+점\d+%/);
      const percent = Number(text.match(/(\d+)%/)?.[1]);
      total += percent;
      const bar = row.querySelector<HTMLElement>("span > span[style]");
      expect(bar?.style.width).toBe(`${percent}%`);
    }
    expect(total).toBe(100);
  });

  it("소수 배점을 더한 합도 짧게 보인다(3.3 × 3 = 9.9점)", () => {
    const topic = "중1 > 방정식과 부등식 > 일차방정식";
    const qs = [1, 2, 3].map((n) => ({
      ...FIXTURE_QUESTIONS[0],
      question_number: n,
      topic,
      points: 3.3,
    }));
    render(
      <LearningStrategiesSection
        topicSummaries={buildStudyStrategy(qs).topicSummaries}
        is4Level
        isSectionExpanded
        onToggleSection={() => {}}
      />,
    );
    expect(rows()[0].textContent).toContain("3문항 · 9.9점");
  });
});
