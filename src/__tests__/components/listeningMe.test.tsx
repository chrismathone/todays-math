/**
 * 학생 «내 학습»(원장님 2026-12-23 «내 영역별로 어떻게 되어 있고 · 잘했네 못했네 · 메타데이터별로») — 영역별 분석 ·
 * 잘하는 영역 · 더 연습할 영역 · 최근 회차(쌓여도 다섯 줄 · 모두 보기). 자료는 `/dev/listening-home?scene=me` 와 같은 지어낸 것.
 */
import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ListeningMe } from "@/components/learn/english-listening/home/ListeningMe";
import {
  meRoundTitle,
  studyTime,
} from "@/components/learn/english-listening/home/meView";
import {
  analysisMetaFromRow,
  buildAnalysis,
  speedBand,
  type AnalysisItem,
  type AnalysisMeta,
} from "@/lib/english/listening/practice/analysis";
import {
  fixtureAnalysis,
  fixtureCalendar,
} from "@/app/dev/listening-home/fixture";
import type { PracticeAnalysisRound } from "@/contracts/listeningPracticeHttp.contract";

const meta = (over: Partial<AnalysisMeta> = {}): AnalysisMeta => ({
  type: "detail",
  ability: "detail",
  theme: "school",
  difficulty: "mid",
  wordsPerMinute: 140,
  format: "dialogue",
  explicitness: "explicit",
  numbers: 0,
  changesMind: false,
  image: null,
  negativeStem: false,
  functions: [],
  ...over,
});
const item = (ok: boolean, over: Partial<AnalysisMeta> = {}): AnalysisItem => ({
  done: true,
  firstTryCorrect: ok,
  dictationFirstScore: ok ? 90 : 60,
  elapsedMs: 60_000,
  meta: meta(over),
});

describe("내 학습 — 영역별 셈", () => {
  it("축마다 끝낸 문항 · 한 번에 맞힘 · 받아쓰기 평균을 센다", () => {
    const a = buildAnalysis([
      item(true),
      item(true),
      item(true),
      item(false, { format: "phone", numbers: 2 }),
      item(false, { format: "phone", numbers: 1 }),
      item(false, { format: "phone", changesMind: true }),
      { ...item(true), done: false },
      { ...item(true), meta: null },
    ]);
    expect(a).toMatchObject({ done: 7, firstTry: 4, rate: 57, unknown: 1 });
    const format = a.groups.find((g) => g.axis === "format")!;
    expect(
      format.rows.map((r) => [r.key, r.done, r.rate, r.dictation]),
    ).toEqual([
      ["dialogue", 3, 100, 90],
      ["phone", 3, 0, 60],
    ]);
    const feature = a.groups.find((g) => g.axis === "feature")!;
    expect(feature.multi).toBe(true);
    expect(feature.rows.map((r) => [r.key, r.done])).toEqual([
      ["numbers", 2],
      ["changesMind", 1],
    ]);
    expect(a.strengths.map((s) => s.key)).toContain("dialogue");
    expect(a.weaknesses[0]).toMatchObject({
      key: "phone",
      rate: 0,
      axisTitle: "말의 형식",
    });
    // 세 문항 아래(까다로운 점 «수»: 2문항)는 고르지 않는다
    expect(a.weaknesses.some((w) => w.key === "numbers")).toBe(false);
  });

  it("빠르기 칸 · 메타데이터 줄 읽기", () => {
    expect([
      speedBand(null),
      speedBand(110),
      speedBand(140),
      speedBand(170),
    ]).toEqual([null, "slow", "normal", "fast"]);
    expect(
      analysisMetaFromRow({
        type: "number",
        ability: "detail",
        theme: "leisure",
        difficulty: "mid",
        words_per_minute: 137,
        metadata: {
          script: {
            format: "phone",
            numbers: 3,
            changesMind: true,
            functions: ["제안하기"],
          },
          question: { image: null, path: { explicitness: "implied" } },
          answer: { negativeStem: false },
        },
      }),
    ).toMatchObject({
      format: "phone",
      numbers: 3,
      changesMind: true,
      explicitness: "implied",
      functions: ["제안하기"],
    });
  });

  it("끝낸 것이 없으면 비율 · 받아쓰기는 비우고 축도 없다", () => {
    expect(buildAnalysis([])).toMatchObject({
      done: 0,
      rate: null,
      dictation: null,
      groups: [],
      strengths: [],
    });
  });

  it("회차 이름 · 시간", () => {
    expect(meRoundTitle({ year: 2025, round: 1, kind: "mid" })).toBe(
      "2025 봄 · 변형 중",
    );
    expect(studyTime(40_000)).toBe("40초");
    expect(studyTime(12 * 60_000)).toBe("12분");
    expect(studyTime(65 * 60_000)).toBe("1시간 5분");
  });
});

describe("내 학습 — 화면", () => {
  it("잘하는 영역 · 더 연습할 영역 · 영역별 카드 · 이번 달 과제", async () => {
    render(
      <ListeningMe
        month="2026-12"
        loaders={{
          analysis: async () => fixtureAnalysis(),
          calendar: async (m) => fixtureCalendar(m, "2026-12-23", "busy"),
        }}
      />,
    );
    const good = await screen.findByRole("region", { name: "잘하는 영역" });
    expect(within(good).getAllByRole("listitem").length).toBeGreaterThan(0);
    expect(screen.getByRole("region", { name: "더 연습할 영역" })).toBeTruthy();
    for (const title of [
      "듣기 능력",
      "문제 유형",
      "말의 형식",
      "말의 빠르기",
      "답을 찾는 길",
      "까다로운 점",
    ])
      expect(screen.getByRole("region", { name: title })).toBeTruthy();
    expect(screen.getByLabelText("모아 보기")).toHaveTextContent("36문항");
    expect(
      screen.getByRole("region", { name: "이번 달 과제" }),
    ).toHaveTextContent(/일 다 함/);
  });

  it("회차가 쌓여도 다섯 줄만 · 모두 보기로 펼친다", async () => {
    const base = fixtureAnalysis();
    const rounds: PracticeAnalysisRound[] = Array.from(
      { length: 12 },
      (_, i) => ({
        ...base.rounds[0]!,
        setId: `set-${i}`,
        round: (i % 4) + 1,
        lastAt: `2026-12-${String(20 - i).padStart(2, "0")}T00:00:00Z`,
      }),
    );
    render(
      <ListeningMe
        month="2026-12"
        loaders={{
          analysis: async () => ({ ...base, rounds }),
          calendar: async () => null,
        }}
      />,
    );
    const region = await screen.findByRole("region", { name: "최근 회차" });
    expect(within(region).getAllByRole("listitem")).toHaveLength(5);
    fireEvent.click(
      within(region).getByRole("button", { name: "모두 보기 (12회차)" }),
    );
    expect(within(region).getAllByRole("listitem")).toHaveLength(12);
  });

  it("푼 것이 없으면 안내 · 못 불러오면 다시 불러오기", async () => {
    const analysis = vi
      .fn()
      .mockRejectedValueOnce(new Error("기록을 불러오지 못했습니다."))
      .mockResolvedValue(buildAnalysis([]));
    render(
      <ListeningMe
        month="2026-12"
        loaders={{ analysis, calendar: async () => null }}
      />,
    );
    fireEvent.click(
      await screen.findByRole("button", { name: "다시 불러오기" }),
    );
    expect(await screen.findByText(/아직 끝낸 문항이 없습니다/)).toBeTruthy();
    expect(screen.getByText("아직 푼 회차가 없습니다.")).toBeTruthy();
  });
});
