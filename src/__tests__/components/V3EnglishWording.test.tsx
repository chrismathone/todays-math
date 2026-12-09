/**
 * 영어 총평지의 말 — 영어 축 · 유형은 «단원»이 아니다(2026-12-09 운영 화면에서 «단원 · 핵심 개념» · «단원별 피드백»).
 * 수학 총평지는 그대로 «단원».
 */
import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { readFileSync } from "node:fs";
import { V3DifficultyTable } from "@/components/exam-analysis/commentary/v3/V3DifficultyTable";
import { V3FinalStrategy } from "@/components/exam-analysis/commentary/v3/V3FinalStrategy";

const rows = [
  {
    question_number: "서술형1",
    topic: "세부 정보 파악",
    difficulty: "2",
    points: 9,
    analysis_short: "본문 찾기",
  },
] as never;
const strategy = [
  { area: "명사절", current_status: "지금", action: "할 일" },
] as never;

describe("V3 총평지 — 과목별 «단원» 말", () => {
  it("수학은 그대로 «단원 · 핵심 개념» · «단원별 피드백»", () => {
    render(
      <>
        <V3DifficultyTable rows={rows} />
        <V3FinalStrategy rows={strategy} sectionNum="05" />
      </>,
    );
    expect(screen.getByText("단원 · 핵심 개념")).toBeTruthy();
    expect(screen.getByText("이번 시험 단원별 피드백")).toBeTruthy();
  });

  it("영어는 «유형 · 핵심 내용» · «영역별 피드백»", () => {
    render(
      <>
        <V3DifficultyTable rows={rows} topicHead="유형 · 핵심 내용" />
        <V3FinalStrategy rows={strategy} sectionNum="05" unitWord="영역" />
      </>,
    );
    expect(screen.getByText("유형 · 핵심 내용")).toBeTruthy();
    expect(screen.getByText("이번 시험 영역별 피드백")).toBeTruthy();
    expect(screen.queryByText(/단원/)).toBeNull();
  });

  it("번호 칸은 꺾이지 않는다(«서술형1» 이 두 줄이 되지 않게)", () => {
    const css = readFileSync(
      "src/components/exam-analysis/commentary/v3/v3-sheet.css",
      "utf8",
    );
    expect(css).toMatch(
      /\.v3-qtable \.v3-qtable-num \{ white-space: nowrap; \}/,
    );
  });
});
