import { describe, expect, it } from "vitest";
import {
  rainAnswer,
  rainStart,
  rainSummary,
  rainTick,
  rainInputAnswer,
  type RainDrop,
  type RainState,
} from "@/lib/math-arcade/rain";
import {
  normalizeRainAnswer,
  rainInputKeyboard,
  rainRecordCondition,
} from "@/lib/math-arcade/rainInput";
import { readArcadeRecord, saveArcadeRound } from "@/lib/math-arcade/records";

const seed = 20261211;
const drop = (id: number, answer: number, y: number): RainDrop => ({
  id,
  x: 0.125,
  y,
  fallMs: 1000,
  item: {
    answer,
    text: "식 " + id,
    choices: [answer, 10, 11, 12],
    answerIndex: 0,
    kind: "sample",
  },
});
const scene = (...drops: RainDrop[]): RainState => ({
  ...rainStart("초5", seed, "input"),
  drops,
  spawned: drops.length,
});

describe("산성비 직접 입력", () => {
  it.each([
    [" １２ ", 12],
    ["−３", -3],
    ["－３", -3],
    ["-3", -3],
    [".5", 0.5],
    ["０．５", 0.5],
    ["-０", 0],
    ["03.0", 3],
    ["", null],
    ["  ", null],
    ["1e2", null],
    ["0x10", null],
    ["1,000", null],
    ["3 4", null],
    ["²", null],
    ["1/2", null],
  ])("%j를 답 %j로 읽는다", (text, value) => {
    expect(normalizeRainAnswer(text)).toBe(value);
  });

  it("가장 아래의 전체 방울이 아니라 같은 답의 가장 아래 것을 잡는다", () => {
    const state = scene(drop(1, 6, 0.2), drop(2, 8, 0.8), drop(3, 6, 0.5));
    const next = rainInputAnswer(state, "６");
    expect(next.flash).toMatchObject({ dropId: 3, kind: "right" });
    expect(next.drops.map((d) => d.id)).toEqual([1, 2]);
    expect(next.caught).toBe(1);
    expect(next.water).toBe(0);
  });

  it("같은 높이면 먼저 나온 방울을 잡고 끝난 판에서는 답을 받지 않는다", () => {
    const state = scene(drop(5, 6, 0.5), drop(2, 6, 0.5));
    expect(rainInputAnswer(state, "6").flash?.dropId).toBe(2);
    const done = { ...state, phase: "over" as const };
    expect(rainInputAnswer(done, "6")).toBe(done);
  });

  it("헛입력은 물과 방울, 틀린 식 묶음에 손대지 않고 놓침만 물을 올린다", () => {
    const state = scene(drop(1, 6, 0.92));
    const miss = rainInputAnswer(state, "17");
    expect(miss.water).toBe(state.water);
    expect(miss.wrong).toBe(0);
    expect(miss.drops).toEqual(state.drops);
    expect(miss.log).toEqual([]);
    expect(rainInputAnswer(miss, "  ")).toBe(miss);
    const spill = rainTick(miss, 100);
    expect(spill.water).toBe(1);
    const summary = rainSummary(spill);
    expect(summary.total).toBe(1);
    expect(summary.wrong).toEqual([
      expect.objectContaining({ mine: "놓침", correct: "6" }),
    ]);
    expect(summary.extras).toContainEqual({ label: "헛입력", value: "1번" });
    expect(summary.extras).not.toContainEqual(
      expect.objectContaining({ label: "틀림" }),
    );
  });

  it("기존 번호 모드 조건 키와 직접 입력 기록이 섞이지 않는다", () => {
    const items = new Map<string, string>();
    const store = {
      getItem: (key: string) => items.get(key) ?? null,
      setItem: (key: string, value: string) => {
        items.set(key, value);
      },
    };
    const choice = rainStart("초5", seed);
    const input = rainInputAnswer(scene(drop(0, 6, 0.4)), "6");
    expect(rainAnswer(input, 0)).toBe(input);
    expect(rainInputAnswer(choice, "6")).toBe(choice);
    const old = rainRecordCondition("초5", "choice");
    const typed = rainRecordCondition("초5", "input");
    expect(old).toBe("초5");
    saveArcadeRound(store, old, rainSummary(choice));
    saveArcadeRound(store, typed, rainSummary(input));
    expect(readArcadeRecord(store, "rain", old)?.best.score).toBe(0);
    expect(readArcadeRecord(store, "rain", typed)?.best.score).toBe(1);
  });

  it("초등은 숫자판, 음수 답이 나오는 중등은 부호를 칠 수 있는 자판", () => {
    for (const grade of ["초3", "초4", "초5", "초6"])
      expect(rainInputKeyboard(grade)).toBe("numeric");
    for (const grade of ["중1", "중2", "중3"])
      expect(rainInputKeyboard(grade)).toBe("text");
  });
});
