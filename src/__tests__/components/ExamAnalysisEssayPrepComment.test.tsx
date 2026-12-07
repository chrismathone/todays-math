/**
 * 서술형 대비 카드의 코멘트 — 시스템이 저장한 경고 이모지(«⚠️»)는 보일 때만 걷는다(D-08 · ea-polish 7번).
 * 저장값은 그대로다(같은 문구를 문항표 · 근거 목록이 판별에 쓴다 — `question-evidence.ts`).
 */
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { EssayPreparationSection } from "@/components/exam-analysis/study-strategy/EssayPreparationSection";
import type { AnalyzedQuestion } from "@/lib/exam-analysis/types";

describe("서술형 대비 — 코멘트의 경고 이모지", () => {
  it("«⚠️ » 로 시작하는 시스템 코멘트는 이모지 없이 보인다", () => {
    const q = {
      question_number: 3,
      topic: "중2 > 일차함수 > 기울기",
      difficulty: "3",
      points: 6,
      question_format: "essay",
      ai_comment: "⚠️ 이 문항은 자동 분석에 실패했습니다. 시험지를 확인하세요.",
    } as unknown as AnalyzedQuestion;
    render(
      <EssayPreparationSection
        essayQuestions={[q]}
        isSectionExpanded
        onToggleSection={() => {}}
      />,
    );
    expect(
      screen.getByText(
        "이 문항은 자동 분석에 실패했습니다. 시험지를 확인하세요.",
      ),
    ).toBeInTheDocument();
    expect(document.body.textContent).not.toContain("⚠");
  });
});
