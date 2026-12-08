/**
 * 기출분석 «문항별 분석» 표의 마지막 칸 «피드백» — mathlab `QuestionFeedbackButton` 을 시안(H1) 꼴로 되살린 것.
 * 유형 고르기 → 내용(선택) → 제출 → `POST /api/exam-analysis/feedback`(신고 때 문항 스냅숏 포함) → «완료».
 * fetch 대역만 쓴다(운영 · 유료 API 에 닿지 않는다).
 */
import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { BasicAnalysis } from "@/components/exam-analysis/BasicAnalysis";
import { toAQ } from "@/components/exam-analysis/analysisView";
import type { AnalyzedQuestion } from "@/lib/exam-analysis/types";

const q = (
  n: number | string,
  extra: Partial<AnalyzedQuestion> = {},
): AnalyzedQuestion => ({
  question_number: n,
  question_format: "objective",
  difficulty: "2",
  difficulty_reason: null,
  question_type: "number",
  ability_domain: "calculation",
  points: 5,
  topic: "중1 수학 > 소인수분해 > 소인수분해",
  ai_comment: `${n}번 코멘트`,
  confidence: 0.9,
  confidence_reason: null,
  is_correct: null,
  student_answer: null,
  earned_points: null,
  error_type: null,
  ...extra,
});
const questions = [q(1), q(2, { question_format: "essay", difficulty: "4" })];

type Call = { url: string; method: string; body: unknown };
let calls: Call[] = [];
let reply: () => Response;
beforeEach(() => {
  calls = [];
  reply = () =>
    new Response(JSON.stringify({ data: { id: "f1" } }), {
      status: 201,
      headers: { "content-type": "application/json" },
    });
  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      calls.push({
        url: String(input),
        method: init?.method ?? "GET",
        body: typeof init?.body === "string" ? JSON.parse(init.body) : null,
      });
      return reply();
    }),
  );
});
afterEach(() => vi.unstubAllGlobals());

const renderTable = (withFeedback = true) =>
  render(
    <BasicAnalysis
      qs={questions.map(toAQ)}
      topicGroups={[]}
      onPatch={() => {}}
      feedback={
        withFeedback
          ? { examPaperId: "p1", analysisId: "a1", questions }
          : undefined
      }
    />,
  );

describe("문항별 분석 — 피드백 칸", () => {
  it("마지막 칸에 문항마다 «피드백» 단추 — 다른 칸은 그대로", () => {
    renderTable();
    const table = screen.getByRole("table");
    const heads = within(table)
      .getAllByRole("columnheader")
      .map((h) => h.textContent);
    expect(heads).toEqual([
      "번호",
      "난이도",
      "유형",
      "능력",
      "단원",
      "배점",
      "신뢰도",
      "피드백",
    ]);
    expect(
      screen.getByRole("button", { name: "1번 피드백" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "2번 피드백" }),
    ).toBeInTheDocument();
    // 묶음 줄은 칸 수만큼 걸친다
    for (const cell of table.querySelectorAll("td[colspan]"))
      expect(cell).toHaveAttribute("colspan", "8");
  });

  it("🔴 수학 표는 그대로 — 번호 칸은 번호만 · 행 아래 줄 · 머리 단추가 없다(영어의 덧붙임은 기본 꺼짐)", () => {
    renderTable();
    const table = screen.getByRole("table");
    // 묶음 줄 둘 + 문항 둘 — 행 아래 줄이 없다
    expect(table.querySelectorAll("tbody tr")).toHaveLength(4);
    const first = table.querySelector("tbody tr:not([data-f]) td")!;
    expect(first.textContent).toBe("1");
    const card = screen.getByRole("region", { name: "문항별 분석" });
    expect(card.querySelector(":scope > div:first-child button")).toBeNull();
  });

  it("받는 곳이 없으면(시험지 · 분석 모름) 칸을 그리지 않는다", () => {
    renderTable(false);
    expect(
      within(screen.getByRole("table"))
        .getAllByRole("columnheader")
        .map((h) => h.textContent),
    ).not.toContain("피드백");
    expect(screen.queryByRole("button", { name: /번 피드백$/ })).toBeNull();
  });

  it("유형 → 내용 → 제출: 시험지 · 분석 · 번호 · 스냅숏을 보내고 «완료»", async () => {
    renderTable();
    const open = screen.getByRole("button", { name: "1번 피드백" });
    fireEvent.click(open);
    expect(open).toHaveAttribute("aria-expanded", "true");
    const menu = screen
      .getAllByRole("button")
      .filter((b) =>
        ["인식오류", "단원오류", "난이도오류", "기타"].includes(
          b.textContent ?? "",
        ),
      )
      .map((b) => b.textContent);
    expect(menu).toEqual(["인식오류", "단원오류", "난이도오류", "기타"]);

    fireEvent.click(screen.getByRole("button", { name: "단원오류" }));
    fireEvent.change(screen.getByRole("textbox", { name: "1번 피드백 내용" }), {
      target: { value: " 단원이 다름 " },
    });
    fireEvent.click(screen.getByRole("button", { name: "제출" }));

    await waitFor(() => expect(calls).toHaveLength(1));
    expect(calls[0]).toMatchObject({
      url: "/api/exam-analysis/feedback",
      method: "POST",
      body: {
        examPaperId: "p1",
        analysisId: "a1",
        questionNumber: 1,
        feedbackType: "wrong_topic",
        comment: "단원이 다름",
        correction: { question_number: 1, difficulty: "2", points: 5 },
      },
    });
    expect(await screen.findByText("완료")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "1번 피드백" })).toBeNull();
    expect(
      screen.getByRole("button", { name: "2번 피드백" }),
    ).toBeInTheDocument();
  });

  it("거절되면 서버 문장을 보이고 다시 낼 수 있다", async () => {
    reply = () =>
      new Response(
        JSON.stringify({
          error: {
            code: "BAD_REQUEST",
            message: "시험지의 분석 결과를 찾을 수 없습니다",
          },
        }),
        { status: 400, headers: { "content-type": "application/json" } },
      );
    renderTable();
    fireEvent.click(screen.getByRole("button", { name: "2번 피드백" }));
    fireEvent.click(screen.getByRole("button", { name: "기타" }));
    fireEvent.click(screen.getByRole("button", { name: "제출" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "시험지의 분석 결과를 찾을 수 없습니다",
    );
    expect(screen.queryByText("완료")).toBeNull();
    expect(screen.getByRole("button", { name: "제출" })).toBeEnabled();
  });

  it("Esc 로 닫는다", () => {
    renderTable();
    const open = screen.getByRole("button", { name: "1번 피드백" });
    fireEvent.click(open);
    fireEvent.click(screen.getByRole("button", { name: "난이도오류" }));
    fireEvent.keyDown(
      screen.getByRole("textbox", { name: "1번 피드백 내용" }),
      {
        key: "Escape",
      },
    );
    expect(open).toHaveAttribute("aria-expanded", "false");
    expect(
      screen.queryByRole("textbox", { name: "1번 피드백 내용" }),
    ).toBeNull();
    expect(calls).toEqual([]);
  });
});
