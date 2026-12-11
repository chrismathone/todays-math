import { describe, expect, it } from "vitest";
import {
  RAIN_FLOW,
  RAIN_DIFFICULTY_FLOW,
  rainStart,
  rainTick,
} from "@/lib/math-arcade/rain";
import { rainRecordCondition } from "@/lib/math-arcade/rainInput";

describe("산성비 난이도", () => {
  it("보통은 기존 대기·방울·간격·낙하와 같다", () => {
    const legacy = rainStart("초5", 20261211);
    expect(rainStart("초5", 20261211, "choice", "normal")).toEqual(legacy);
    expect(legacy.drops).toHaveLength(0);
    expect(RAIN_FLOW.firstDropMs).toBe(600);
    expect(RAIN_DIFFICULTY_FLOW.normal.maxDrops).toBe(4);
    const first = rainTick(legacy, 600);
    expect(first.drops).toHaveLength(1);
    expect(first.drops[0]?.fallMs).toBe(11000);
    expect(first.nextSpawnMs - first.timeMs).toBe(3400);
  });
  it.each(["easy", "normal", "hard"] as const)(
    "%s는 두 모드에 같은 첫 방울, 간격, 상한을 사용한다",
    (difficulty) => {
      const flow = RAIN_DIFFICULTY_FLOW[difficulty];
      for (const mode of ["choice", "input"] as const) {
        let state = rainStart("초5", 20261211, mode, difficulty);
        expect(state.drops).toHaveLength(
          flow.firstDropMs ? 0 : flow.openingDrops,
        );
        state = rainTick(state, flow.firstDropMs);
        expect(state.drops).toHaveLength(flow.openingDrops);
        expect(state.nextSpawnMs - state.timeMs).toBe(flow.gapMs.start);
        expect(state.drops[0]?.fallMs).toBe(flow.fallMs.start);
        for (let step = 0; step < 70 && state.phase === "playing"; step++) {
          state = rainTick(state, 250);
          expect(state.drops.length).toBeLessThanOrEqual(flow.maxDrops);
        }
        expect(rainStart("초5", 20261211, mode, difficulty)).toEqual(
          rainStart("초5", 20261211, mode, difficulty),
        );
      }
    },
  );
  it("어려울수록 열 초에 보이는 방울 수가 많다", () => {
    const seen = (level: "easy" | "normal" | "hard") =>
      rainTick(rainStart("초5", 20261211, "input", level), 10000).drops.length;
    expect(seen("normal")).toBeGreaterThan(seen("easy"));
    expect(seen("hard")).toBeGreaterThan(seen("normal"));
  });
  it("모드와 난이도별로 기록 조건을 분리하고 보통 번호 고르기 키를 유지한다", () => {
    const keys = (["choice", "input"] as const).flatMap((mode) =>
      (["easy", "normal", "hard"] as const).map((difficulty) =>
        rainRecordCondition("초5", mode, difficulty),
      ),
    );
    expect(new Set(keys).size).toBe(6);
    expect(rainRecordCondition("초5", "choice", "normal")).toBe("초5");
  });
});
