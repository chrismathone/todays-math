import { describe, expect, it } from "vitest";
import {
  arcadeRecordKey,
  boardRecordCondition,
  readArcadeRecord,
  saveArcadeRound,
  type ArcadeRecordStore,
} from "@/lib/math-arcade/records";
import type { ArcadeSummary } from "@/lib/math-arcade/types";

/** 브라우저 저장소 대역 — 기록은 «그 브라우저에만» 남는다(§8.27 «실제로 논 내 기록만»). */
function memoryStore(): ArcadeRecordStore & { data: Map<string, string> } {
  const data = new Map<string, string>();
  return {
    data,
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => void data.set(key, value),
  };
}

const summary = (
  over: Partial<ArcadeSummary> & Pick<ArcadeSummary, "score" | "total">,
): ArcadeSummary => ({
  game: "truth",
  bestStreak: 0,
  elapsedMs: 60000,
  marks: [],
  wrong: [],
  extras: [],
  retryOnly: false,
  ...over,
});

describe("수학 오락실 — 내 기록", () => {
  it("열쇠는 게임과 조건(대단원 · 학년)으로 — 같은 조건끼리만 견준다", () => {
    expect(arcadeRecordKey("truth", "초5::1-2 약수와 배수")).toBe(
      "math-arcade:v1:truth:초5::1-2 약수와 배수",
    );
    expect(arcadeRecordKey("rain", "초5")).not.toBe(
      arcadeRecordKey("rain", "초6"),
    );
  });

  it("처음 논 판은 «지난 판»도 «내 최고»도 없이 시작한다 — 지어낸 기록을 보이지 않는다", () => {
    const store = memoryStore();
    expect(readArcadeRecord(store, "truth", "k")).toBeNull();
    const out = saveArcadeRound(store, "k", summary({ score: 6, total: 10 }));
    expect(out.previous).toBeNull();
    expect(out.bestBefore).toBeNull();
    expect(out.record?.best).toEqual({ score: 6, total: 10 });
  });

  it("복습판의 옛 12칸 기록을 읽지 않고 학년과 난이도가 같은 판끼리 첫 답 점수를 견준다", () => {
    const store = memoryStore();
    const easy = boardRecordCondition("초5", "easy");
    const oldKey = "math-arcade:v1:board:초5::탐험 카드";
    const old = JSON.stringify({
      best: { score: 12, total: 12 },
      last: { score: 12, total: 12 },
    });
    store.setItem(oldKey, old);
    const first = saveArcadeRound(
      store,
      easy,
      summary({ game: "board", score: 8, total: 30 }),
    );
    expect(first.bestBefore).toBeNull();
    expect(first.previous).toBeNull();
    expect(store.getItem(oldKey)).toBe(old);
    expect(arcadeRecordKey("board", easy)).toBe(
      "math-arcade:v2:board:초5::easy",
    );
    expect(
      readArcadeRecord(store, "board", boardRecordCondition("초5", "normal")),
    ).toBeNull();
    expect(
      readArcadeRecord(store, "board", boardRecordCondition("중1", "easy")),
    ).toBeNull();
    const next = saveArcadeRound(
      store,
      easy,
      summary({
        game: "board",
        score: 3,
        total: 30,
        extras: [{ label: "지운 카드", value: "30 / 30" }],
      }),
    );
    expect(next.record?.best).toEqual({ score: 8, total: 30 });
  });

  it("더 높은 점수만 최고를 바꾸고, 지난 판은 늘 방금 판이 된다", () => {
    const store = memoryStore();
    saveArcadeRound(store, "k", summary({ score: 8, total: 10 }));
    const lower = saveArcadeRound(store, "k", summary({ score: 5, total: 10 }));
    expect(lower.bestBefore).toEqual({ score: 8, total: 10 });
    expect(lower.record?.best).toEqual({ score: 8, total: 10 });
    expect(lower.record?.last).toEqual({ score: 5, total: 10 });
    expect(lower.previous).toEqual({ score: 8, total: 10 });
    const higher = saveArcadeRound(
      store,
      "k",
      summary({ score: 9, total: 10 }),
    );
    expect(higher.record?.best).toEqual({ score: 9, total: 10 });
  });

  it("문항 수가 다른 판(시간으로 끝나는 산성비)은 맞힌 수로 견준다", () => {
    const store = memoryStore();
    saveArcadeRound(
      store,
      "g",
      summary({ game: "rain", score: 14, total: 18 }),
    );
    const out = saveArcadeRound(
      store,
      "g",
      summary({ game: "rain", score: 16, total: 25 }),
    );
    expect(out.record?.best).toEqual({ score: 16, total: 25 });
  });

  it("틀린 것만 다시 한 판은 기록에 넣지 않는다 — 몇 문장만 다시 푼 점수가 최고를 덮지 않게", () => {
    const store = memoryStore();
    saveArcadeRound(store, "k", summary({ score: 7, total: 10 }));
    const out = saveArcadeRound(
      store,
      "k",
      summary({ score: 3, total: 3, retryOnly: true }),
    );
    expect(out.saved).toBe(false);
    expect(readArcadeRecord(store, "truth", "k")?.last).toEqual({
      score: 7,
      total: 10,
    });
  });

  it("깨진 값 · 다른 꼴의 값은 «기록 없음»으로 읽는다(던지지 않는다)", () => {
    const store = memoryStore();
    store.setItem(arcadeRecordKey("truth", "k"), "{not json");
    expect(readArcadeRecord(store, "truth", "k")).toBeNull();
    store.setItem(arcadeRecordKey("truth", "k"), JSON.stringify({ best: 3 }));
    expect(readArcadeRecord(store, "truth", "k")).toBeNull();
  });

  it("저장소가 없거나 쓰기가 막혀도 한 판 끝은 그대로 선다", () => {
    const broken: ArcadeRecordStore = {
      getItem: () => {
        throw new Error("blocked");
      },
      setItem: () => {
        throw new Error("blocked");
      },
    };
    const out = saveArcadeRound(broken, "k", summary({ score: 4, total: 10 }));
    expect(out.saved).toBe(false);
    expect(out.previous).toBeNull();
    expect(
      saveArcadeRound(null, "k", summary({ score: 1, total: 2 })).saved,
    ).toBe(false);
  });
});
