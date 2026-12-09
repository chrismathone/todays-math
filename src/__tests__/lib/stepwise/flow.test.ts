import { describe, expect, it } from "vitest";
import {
  SEGMENTS,
  SOLO_COUNT,
  buildFlowItem,
  climb,
  dayWordKinds,
  nextSegment,
  segmentAt,
  type FlowPos,
} from "@/lib/stepwise/flow";
import { WORD_KINDS } from "@/lib/stepwise/word";

/**
 * 하루 30분 흐름(원장님 2026-12-02 · Wire A + C 의 오름 + E 의 혼자 풀기).
 * 구간 다섯: 몸풀기 0–5 · 핵심 5–13 · 섞어 오르기 13–21 · 혼자 풀기 21–27 · 다시 27–30.
 */
describe("구간은 시간으로 넘어가되, 문항 사이에서만", () => {
  it("구간 이름과 끝 분", () => {
    expect(SEGMENTS.map((x) => [x.label, x.endMin])).toEqual([
      ["몸풀기", 5],
      ["핵심", 13],
      ["섞어 오르기", 21],
      ["혼자 풀기", 27],
      ["다시", 30],
    ]);
  });

  it("시간이 된 구간으로 간다 — 뒤로는 안 간다", () => {
    expect(segmentAt(0)).toBe("warmup");
    expect(segmentAt(4.9)).toBe("warmup");
    expect(segmentAt(5)).toBe("core");
    expect(segmentAt(13)).toBe("mixed");
    expect(segmentAt(21)).toBe("solo");
    expect(nextSegment("warmup", 2, 0)).toBe("warmup");
    expect(nextSegment("warmup", 6, 0)).toBe("core");
    expect(nextSegment("warmup", 14, 0)).toBe("mixed");
    expect(nextSegment("mixed", 3, 0)).toBe("mixed");
  });

  it("느린 학생도 혼자 풀기를 건너뛰지 않는다 — 30분이 넘어도 넷을 다 푼다", () => {
    expect(nextSegment("mixed", 35, 0)).toBe("solo");
    expect(nextSegment("solo", 35, 2)).toBe("solo");
    expect(nextSegment("solo", 35, SOLO_COUNT)).toBe("end");
  });

  it("혼자 풀기를 일찍 마치면 30분까지 «다시»", () => {
    expect(nextSegment("solo", 24, SOLO_COUNT)).toBe("review");
    expect(nextSegment("review", 28, SOLO_COUNT)).toBe("review");
    expect(nextSegment("review", 30, SOLO_COUNT)).toBe("end");
  });

  it("«더 풀기» 뒤에는 섞어 오르기를 끝없이", () => {
    expect(nextSegment("mixed", 50, SOLO_COUNT, true)).toBe("mixed");
  });
});

describe("단은 확인된 만큼 오른다", () => {
  it("그 단에서 한 번에 다 맞힌 문항이 둘 연달아면 한 단 오른다", () => {
    let st = { level: 1 as const, streak: 0 } as ReturnType<typeof climb>;
    st = climb(st, true);
    expect(st).toEqual({ level: 1, streak: 1 });
    st = climb(st, true);
    expect(st).toEqual({ level: 2, streak: 0 });
  });

  it("놓치면 연달음이 끊긴다 · 4단 위로는 없다", () => {
    expect(climb({ level: 2, streak: 1 }, false)).toEqual({
      level: 2,
      streak: 0,
    });
    expect(climb({ level: 4, streak: 1 }, true)).toEqual({
      level: 4,
      streak: 0,
    });
  });
});

describe("구간마다 문항", () => {
  const pos = (p: Partial<FlowPos>): FlowPos => ({
    segment: "warmup",
    segIndex: 0,
    level: 1,
    wordDone: 0,
    extra: false,
    ...p,
  });

  it("몸풀기는 개념 물음과 풀이 따라가기를 번갈아", () => {
    const a = buildFlowItem(pos({ segIndex: 0 }), 1, [], 0);
    const b = buildFlowItem(pos({ segIndex: 1 }), 1, [], 0);
    expect(a.item.type).toBe("concept");
    expect(b.item.type).toBe("guided");
  });

  it("핵심은 지금 단의 안내 풀이", () => {
    for (const level of [1, 2, 3, 4] as const) {
      const f = buildFlowItem(pos({ segment: "core", level }), 3, [], 0);
      expect(f.item.type).toBe("guided");
      if (f.item.type === "guided") expect(f.item.problem.tier).toBe(level);
    }
  });

  it("섞어 오르기에 활용은 하루 한 번 — 그날의 유형으로", () => {
    const kinds = dayWordKinds(3);
    const seen: string[] = [];
    for (let i = 0; i < 12; i++) {
      const f = buildFlowItem(
        pos({ segment: "mixed", segIndex: i, wordDone: seen.length }),
        5,
        [],
        3,
      );
      if (f.item.type === "word") seen.push(f.item.kind);
    }
    expect(seen).toEqual([kinds.mixed]);
  });

  it("혼자 풀기는 넷 — 셋째가 활용, 묻는 답 하나만 고르고 x 값을 흘리지 않는다", () => {
    const items = [0, 1, 2, 3].map(
      (i) =>
        buildFlowItem(pos({ segment: "solo", segIndex: i }), 9, [], 3).item,
    );
    expect(items.map((x) => x.type)).toEqual([
      "answer",
      "answer",
      "word",
      "answer",
    ]);
    const w = items[2]!;
    if (w.type !== "word") throw new Error();
    expect(w.kind).toBe(dayWordKinds(3).solo);
    expect(w.stages).toHaveLength(1);
    const stage = w.stages[0]!;
    if (stage.stage === "solve") throw new Error();
    expect(stage.stage).toBe("answer");
    expect(stage.prompt).not.toMatch(/x\s*=/);
  });

  it("그날의 활용 두 유형은 서로 다르고, 나흘에 넷을 다 돈다", () => {
    const all = new Set<string>();
    for (let d = 0; d < 4; d++) {
      const k = dayWordKinds(d);
      expect(k.mixed).not.toBe(k.solo);
      all.add(k.mixed);
      all.add(k.solo);
    }
    expect(all.size).toBe(WORD_KINDS.length);
  });

  it("어느 구간 · 단 · 씨앗에서도 문항이 선다", () => {
    for (const segment of [
      "warmup",
      "core",
      "mixed",
      "solo",
      "review",
    ] as const)
      for (const level of [1, 2, 3, 4] as const)
        for (let i = 0; i < 8; i++)
          expect(() =>
            buildFlowItem(
              pos({ segment, level, segIndex: i }),
              i * 31 + 7,
              [],
              i,
            ),
          ).not.toThrow();
  });
});
