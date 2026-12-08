/**
 * 오늘 영어 «기출분석» 셋째 탭 «학습 대책»(3단계 · 2026-12-08) — mathlab 차례 · 문구 그대로 + 영어에 맞춰 더한 판.
 * fetch 대역만 쓴다(운영 · 유료 API 에 닿지 않는다). 문항은 지어낸 것이다.
 */
import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { EnglishStudyStrategyTab } from "@/components/english/exam-analysis/EnglishStudyStrategyTab";
import type { AnalyzedQuestion } from "@/lib/exam-analysis/types";

const API = "/api/exam-analysis/english/pE/study";

const ev = (over: Record<string, unknown> = {}) => ({
  source: { kind: "unknown", verification: "unverified" },
  ...over,
});
const q = (
  n: number | string,
  extra: Partial<AnalyzedQuestion> & Record<string, unknown> = {},
): AnalyzedQuestion =>
  ({
    question_number: n,
    question_format: "objective",
    difficulty: "2",
    difficulty_reason: null,
    question_type: "reading",
    ability_domain: "detail",
    points: 5,
    topic: "고1 영어 > 독해 > 빈칸 추론 (단어·구)",
    ai_comment: `${n}번 소견입니다.`,
    confidence: 0.9,
    confidence_reason: null,
    is_correct: null,
    student_answer: null,
    earned_points: null,
    error_type: null,
    ...extra,
  }) as AnalyzedQuestion;

const textbook = {
  kind: "textbook",
  evidence: "레슨 2 본문",
  verification: "teacher_verified",
};
const rich = (): AnalyzedQuestion[] => [
  q(1, {
    ability_domain: "inference",
    key_vocab: [
      { word: "decline", meaning: "줄다" },
      { word: "abandon", meaning: "버리다" },
    ],
    english_analysis: ev({
      source: textbook,
      next_practice: "단서 표시",
    }) as never,
  }),
  q(2, {
    key_vocab: [
      { word: "decline", meaning: null },
      { word: "vital", meaning: "중요한" },
    ],
    english_analysis: ev({ source: textbook }) as never,
  }),
  q(3, {
    difficulty: "5",
    difficulty_reason: "추론 단계가 많다",
    key_structures: [{ pattern: "so ~ that", meaning: "너무 ~해서" }],
    english_analysis: ev({ source: textbook }) as never,
  }),
  q("서술형1", {
    question_format: "essay",
    question_type: "writing",
    ability_domain: "expression",
    points: 10,
    topic: "고1 영어 > 문법 > 관계부사",
    key_structures: [{ pattern: "where", meaning: "관계부사" }],
    english_analysis: ev({
      subtype: "conditional_writing",
      writing_conditions: ["8단어 이상"],
      scoring_criteria: "어순 2점",
      scoring_source: null,
    }) as never,
  }),
];

type Handler = (url: string, init?: RequestInit) => unknown;
let handler: Handler;
const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
  const body = handler(url, init);
  return new Response(JSON.stringify(body), { status: 200 });
});

beforeEach(() => {
  fetchMock.mockClear();
  vi.stubGlobal("fetch", fetchMock);
});
afterEach(() => vi.unstubAllGlobals());

const renderTab = (questions = rich(), grade: string | null = "고1") =>
  render(
    <EnglishStudyStrategyTab
      examPaperId="pE"
      analysisId="aE"
      questions={questions}
      grade={grade}
    />,
  );
const posts = () =>
  fetchMock.mock.calls.filter(([, init]) => init?.method === "POST");

describe("학습 대책 탭", () => {
  it("원본 차례 · 더한 판이 선다 — 문항 분석분이 넉넉하면 AI(POST)를 부르지 않는다", async () => {
    handler = () => ({ data: { analysisId: "aE", pack: null } });
    renderTab();
    await screen.findByText("이번 시험 단어장");
    expect(posts()).toHaveLength(0);
    const titles = [
      "이 시험에서 특히 볼 문항",
      "이 시험이 요구한 것 → 공부법",
      "능력 영역별 배점",
      "서술형 대비",
      "문항별 다음 학습",
      "단원별 학습 전략",
      "수준별 학습 전략",
      "여러 문항에 나온 단어",
      "이번 시험 단어장",
      "이번 시험 구문",
    ];
    const heads = screen
      .getAllByRole("button", { expanded: true })
      .map((b) => b.textContent ?? "");
    let at = -1;
    for (const t of titles) {
      const i = heads.findIndex((h) => h.startsWith(t));
      expect(i, t).toBeGreaterThan(at);
      at = i;
    }
    // 공부법 — 근거 번호와 함께
    expect(screen.getByText("1. 교과서 본문을 구조로 익히기")).toBeTruthy();
    expect(
      screen.getByText(/교과서 본문 출제 3문항\(1번 · 2번 · 3번\) · 15점/),
    ).toBeTruthy();
    expect(screen.getByText("쓰기 전에 조건에 번호를 매기세요.")).toBeTruthy();
    // 서술형 대비 — 인쇄된 기준이 없으면 그렇게 적는다(AI 기준을 싣지 않는다)
    const essay = screen.getByRole("table", { name: "서술형 대비" });
    expect(within(essay).getByText("시험지에 기준 없음")).toBeTruthy();
    expect(within(essay).queryByText("어순 2점")).toBeNull();
    expect(within(essay).getByText("조건에 번호를 매기세요.")).toBeTruthy();
    expect(screen.getByText(/감점 점검: 대문자 · 마침표/)).toBeTruthy();
    // 능력 축마다 문항 번호(옛 키 expression → 표현·쓰기)
    expect(screen.getByText("문항 서술형1번")).toBeTruthy();
    // 이 시험의 성격 — 출처 · 서술형 비중
    expect(
      screen.getByText(/출처는 교과서 3문항\(미확인 1문항\)입니다/),
    ).toBeTruthy();
    expect(
      screen.getByText(/서술형은 1문항 · 10점\(배점의 40%\)입니다/),
    ).toBeTruthy();
    // 수준별 전략 — 원본 교재 이름 그대로 · 느낌표 없음
    expect(screen.getByText(/수능특강 영어/)).toBeTruthy();
    // 단어장 — 근거 문항
    const vocab = screen.getByRole("table", { name: "이번 시험 단어장" });
    expect(within(vocab).getByText("1번 · 2번")).toBeTruthy();
    expect(within(vocab).getByText("2문항")).toBeTruthy();
    expect(document.body.textContent).not.toMatch(/!/);
  });

  it("문항 분석분이 모자라면 시험지 본문에서 한 번 뽑는다 · 바꿔 쓴 말을 나란히", async () => {
    handler = (_url, init) =>
      init?.method === "POST"
        ? {
            data: {
              source: "exam",
              version: "es-v1.2.0",
              vocab: [
                {
                  word: "decrease",
                  meaning: "줄다",
                  count: 2,
                  trap: true,
                  questions: ["1"],
                  original: "decline",
                },
              ],
              structures: [],
            },
          }
        : { data: { analysisId: "aE", pack: null } };
    renderTab([q(1), q(2)]);
    const table = await screen.findByRole("table", {
      name: "시험에서 바꿔 쓴 말",
    });
    expect(posts()).toHaveLength(1);
    expect(posts()[0]![0]).toBe(API);
    expect(within(table).getByText("decline")).toBeTruthy();
    expect(within(table).getByText("decrease")).toBeTruthy();
    expect(screen.getByText("자주 나온 단어")).toBeTruthy();
  });

  it("저장된 지금 판 팩이 있으면 그것을 쓴다 · 다시 정리는 forceRegenerate", async () => {
    const stored = {
      source: "exam",
      version: "es-v1.2.0",
      vocab: ["alpha", "beta", "gamma", "delta", "omega"].map((word) => ({
        word,
        meaning: null,
        count: 1,
        questions: [],
      })),
      structures: [],
    };
    handler = (_url, init) =>
      init?.method === "POST"
        ? { data: stored }
        : { data: { analysisId: "aE", pack: stored, current: true } };
    renderTab([q(1)]);
    await screen.findByText("omega");
    expect(posts()).toHaveLength(0);
    fireEvent.click(screen.getByRole("button", { name: "다시 정리" }));
    await waitFor(() => expect(posts()).toHaveLength(1));
    expect(JSON.parse(String(posts()[0]![1]!.body))).toEqual({
      forceRegenerate: true,
    });
  });

  it("중학 시험지는 수준별 전략 대신 «이 시험의 성격»만", async () => {
    handler = () => ({ data: { analysisId: "aE", pack: null } });
    renderTab(rich(), "중3");
    await screen.findByText("이번 시험 단어장");
    expect(screen.queryByText("수준별 학습 전략")).toBeNull();
    expect(screen.getByText("이 시험의 성격")).toBeTruthy();
  });
});
