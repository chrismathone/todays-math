// @vitest-environment node
// A «참·거짓 가리기»의 한 판(`truth.ts`) — 판 고르기 · 채점 · 연속 정답 · 한 판 끝. 화면 없이 순수 함수만 잰다.
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import type { ConceptBlankBank } from "@/contracts/conceptBlank.contract";
import { joinBanks } from "@/lib/concept-blank/bank/plus";
import { arcadeChapters, buildArcadePool } from "@/lib/math-arcade/pool";
import { arcadeRng } from "@/lib/math-arcade/rng";
import { readingTargetMs, streakWindowMs } from "@/lib/math-arcade/streak";
import {
  TRUTH_ROUND_SIZE,
  pickTruthRound,
  truthAnswer,
  truthNext,
  truthRetryItems,
  truthStart,
  truthSummary,
  truthTargetMs,
  type TruthPick,
  type TruthState,
} from "@/lib/math-arcade/truth";
import type { ArcadeTruthItem } from "@/lib/math-arcade/types";

const item = (
  id: string,
  answer: boolean,
  label = "가",
  statement = `${id} 은 맞는 말인가`,
): ArcadeTruthItem => ({ id, label, statement, answer, why: `${id} 의 까닭` });

/** 딱지마다 참 · 거짓을 몇 개씩 — `stock({ 가: [5, 5] })` 는 딱지 «가» 에 참 5 · 거짓 5. */
const stock = (
  byLabel: Readonly<Record<string, readonly [trues: number, falses: number]>>,
): ArcadeTruthItem[] =>
  Object.entries(byLabel).flatMap(([label, [trues, falses]]) => [
    ...Array.from({ length: trues }, (_, i) =>
      item(`${label}-t${i}`, true, label),
    ),
    ...Array.from({ length: falses }, (_, i) =>
      item(`${label}-f${i}`, false, label),
    ),
  ]);
/** 딱지 여섯에 참 · 거짓이 다섯씩 — 세 규칙을 다 지킬 수 있는 넉넉한 풀. */
const RICH = stock({
  가: [5, 5],
  나: [5, 5],
  다: [5, 5],
  라: [5, 5],
  마: [5, 5],
  바: [5, 5],
});
const SEEDS = Array.from({ length: 200 }, (_, i) => i + 1);

const trueCount = (round: readonly ArcadeTruthItem[]) =>
  round.filter((each) => each.answer).length;
/** 같은 답이 가장 길게 잇따른 수. */
function longestRun(round: readonly ArcadeTruthItem[]): number {
  let best = 0;
  let run = 0;
  let last: boolean | null = null;
  for (const each of round) {
    run = each.answer === last ? run + 1 : 1;
    last = each.answer;
    best = Math.max(best, run);
  }
  return best;
}
const perLabel = (round: readonly ArcadeTruthItem[]) => {
  const counts = new Map<string, number>();
  for (const each of round)
    counts.set(each.label, (counts.get(each.label) ?? 0) + 1);
  return [...counts.values()].sort((a, b) => a - b);
};
const mostPerLabel = (round: readonly ArcadeTruthItem[]) =>
  Math.max(0, ...perLabel(round));
const ids = (round: readonly ArcadeTruthItem[]) => round.map((each) => each.id);

/* ───────── 판 고르기 ───────── */

describe("pickTruthRound — 씨앗으로 한 판을 고른다", () => {
  it("한 판은 풀에서 겹치지 않게 고른 10개다", () => {
    expect(TRUTH_ROUND_SIZE).toBe(10);
    for (const seed of SEEDS.slice(0, 20)) {
      const round = pickTruthRound(RICH, seed);
      expect(round).toHaveLength(10);
      expect(new Set(ids(round)).size).toBe(10);
      for (const each of round) expect(RICH).toContain(each);
    }
  });

  it("같은 씨앗이면 같은 판, 다른 씨앗이면 다른 판", () => {
    expect(pickTruthRound(RICH, 7)).toEqual(pickTruthRound(RICH, 7));
    const rounds = new Set(
      SEEDS.slice(0, 30).map((seed) => ids(pickTruthRound(RICH, seed)).join()),
    );
    expect(rounds.size).toBeGreaterThan(25);
  });

  it("재료가 되면 세 규칙을 다 지킨다 — 참 3 ~ 7개 · 같은 답 넷이 잇따르지 않음 · 같은 딱지 셋까지", () => {
    const seen = new Set<number>();
    for (const seed of SEEDS) {
      const round = pickTruthRound(RICH, seed);
      const trues = trueCount(round);
      seen.add(trues);
      expect(trues).toBeGreaterThanOrEqual(3);
      expect(trues).toBeLessThanOrEqual(7);
      expect(longestRun(round)).toBeLessThanOrEqual(3);
      expect(mostPerLabel(round)).toBeLessThanOrEqual(3);
    }
    // 참의 수를 한 값에 맞춰 두지 않았다 — 씨앗에 따라 갈린다(○ 의 수를 외울 수 없다).
    expect(seen.size).toBeGreaterThanOrEqual(3);
  });

  it("참이 드문 풀에서도 줄을 세운다 — 7 : 3 으로 쏠려도 같은 답이 넷 잇따르지 않는다", () => {
    // 거짓이 셋뿐이라 모든 판이 참 7 · 거짓 3 이다. 아무렇게나 늘어놓으면 참이 넷 넘게 잇따르기 쉽다.
    const pool = stock({
      가: [6, 1],
      나: [6, 1],
      다: [6, 1],
      라: [6, 0],
      마: [6, 0],
    });
    for (const seed of SEEDS) {
      const round = pickTruthRound(pool, seed);
      expect(trueCount(round)).toBe(7);
      expect(longestRun(round)).toBeLessThanOrEqual(3);
      expect(mostPerLabel(round)).toBeLessThanOrEqual(3);
    }
  });

  it("딱지 상한 때문에 «아무거나 먼저» 로는 못 채우는 풀에서도 길을 찾는다", () => {
    // 거짓은 딱지 «가» 에만 셋 있다. «가» 의 참을 하나라도 먼저 집으면 거짓 셋을 다 넣을 자리가 없어진다.
    const pool = stock({
      가: [3, 3],
      나: [5, 0],
      다: [5, 0],
      라: [5, 0],
      마: [5, 0],
      바: [5, 0],
    });
    for (const seed of SEEDS) {
      const round = pickTruthRound(pool, seed);
      expect(trueCount(round)).toBe(7);
      expect(mostPerLabel(round)).toBeLessThanOrEqual(3);
      expect(
        round.filter((each) => each.label === "가").map((each) => each.answer),
      ).toEqual([false, false, false]);
    }
  });

  it("size 를 주면 그만큼 — 참의 수는 같은 비율(30 ~ 70%)로 지킨다", () => {
    for (const seed of SEEDS.slice(0, 50)) {
      const five = pickTruthRound(RICH, seed, 5);
      expect(five).toHaveLength(5);
      expect([2, 3]).toContain(trueCount(five));
      const twenty = pickTruthRound(RICH, seed, 20);
      expect(twenty).toHaveLength(20);
      expect(trueCount(twenty)).toBeGreaterThanOrEqual(6);
      expect(trueCount(twenty)).toBeLessThanOrEqual(14);
      expect(longestRun(twenty)).toBeLessThanOrEqual(3);
    }
  });

  it("풀이 size 보다 작으면 있는 만큼 — 빈 풀 · size 0 은 빈 판", () => {
    const small = stock({ 가: [2, 1], 나: [1, 0] });
    const round = pickTruthRound(small, 3);
    expect(ids(round).sort()).toEqual(ids(small).sort());
    expect(pickTruthRound([], 3)).toEqual([]);
    expect(pickTruthRound(RICH, 3, 0)).toEqual([]);
    expect(pickTruthRound(RICH, 3, -2)).toEqual([]);
    expect(pickTruthRound(RICH, 3, 2.9)).toHaveLength(2);
  });

  it("받은 풀을 고치지 않는다", () => {
    const frozen = Object.freeze([...RICH]);
    const before = ids(frozen);
    pickTruthRound(frozen, 11);
    expect(ids(frozen)).toEqual(before);
  });
});

describe("pickTruthRound — 재료가 모자라면 덜 어기는 쪽으로", () => {
  it("참뿐인 풀 — 참 · 거짓 균형은 못 지켜도 판은 채우고 딱지 상한은 지킨다", () => {
    const pool = stock({ 가: [4, 0], 나: [4, 0], 다: [4, 0], 라: [4, 0] });
    for (const seed of SEEDS.slice(0, 50)) {
      const round = pickTruthRound(pool, seed);
      expect(round).toHaveLength(10);
      expect(trueCount(round)).toBe(10);
      expect(mostPerLabel(round)).toBeLessThanOrEqual(3);
    }
  });

  it("거짓이 둘뿐인 풀 — 둘을 다 넣어 균형에 가장 가깝게(참 8) 하고, 줄도 세운다", () => {
    const pool = stock({ 가: [3, 1], 나: [3, 1], 다: [3, 0], 라: [3, 0] });
    for (const seed of SEEDS.slice(0, 50)) {
      const round = pickTruthRound(pool, seed);
      expect(trueCount(round)).toBe(8);
      expect(longestRun(round)).toBeLessThanOrEqual(3);
      expect(mostPerLabel(round)).toBeLessThanOrEqual(3);
    }
  });

  it("거짓이 하나뿐인 풀 — 그 하나는 꼭 넣는다(넷이 잇따르는 것은 피할 수 없다)", () => {
    const pool = stock({ 가: [5, 1], 나: [5, 0], 다: [5, 0], 라: [5, 0] });
    for (const seed of SEEDS.slice(0, 50)) {
      const round = pickTruthRound(pool, seed);
      expect(round).toHaveLength(10);
      expect(trueCount(round)).toBe(9);
    }
  });

  it("딱지가 모자란 풀 — 상한을 꼭 필요한 만큼만 푼다(딱지 셋이면 넷까지, 둘이면 5 · 5, 하나면 10)", () => {
    const three = stock({ 가: [6, 6], 나: [6, 6], 다: [6, 6] });
    const two = stock({ 가: [8, 8], 나: [8, 8] });
    const one = stock({ 가: [10, 10] });
    for (const seed of SEEDS.slice(0, 50)) {
      const triple = pickTruthRound(three, seed);
      const double = pickTruthRound(two, seed);
      const single = pickTruthRound(one, seed);
      // 딱지 셋에 셋씩이면 아홉이라 하나가 모자란다 — 넷까지만 푼다(다섯은 없다).
      expect(mostPerLabel(triple)).toBe(4);
      expect(perLabel(double)).toEqual([5, 5]);
      expect(perLabel(single)).toEqual([10]);
      // 딱지 상한을 풀어도 나머지 두 규칙은 그대로 지킨다.
      for (const round of [triple, double, single]) {
        expect(round).toHaveLength(10);
        expect(trueCount(round)).toBeGreaterThanOrEqual(3);
        expect(trueCount(round)).toBeLessThanOrEqual(7);
        expect(longestRun(round)).toBeLessThanOrEqual(3);
      }
    }
  });

  it("작은 풀을 전부 세어 본 답과 같다 — 균형을 먼저, 그다음 딱지 상한을 가장 덜 푼다", () => {
    // 풀이 작으면 고를 수 있는 판을 전부 늘어놓을 수 있다. 그 가운데 가장 나은 판만큼 고르는지 본다.
    const combos = <T>(xs: readonly T[], k: number): T[][] =>
      k === 0
        ? [[]]
        : xs.length < k
          ? []
          : [
              ...combos(xs.slice(1), k - 1).map((rest) => [xs[0]!, ...rest]),
              ...combos(xs.slice(1), k),
            ];
    /** 판이 규칙에서 벗어난 만큼 — [참 수가 범위 밖으로 나간 칸, 가장 많은 딱지의 수(3 이하는 3)]. */
    const offBy = (round: readonly ArcadeTruthItem[]) => {
      const n = round.length;
      const trues = trueCount(round);
      const lo = Math.ceil((n * 3) / 10);
      const hi = Math.floor((n * 7) / 10);
      return [
        Math.max(0, lo - trues, trues - hi),
        Math.max(3, mostPerLabel(round)),
      ] as const;
    };
    const rng = arcadeRng(20261211);
    for (let trial = 1; trial <= 300; trial++) {
      const labels = rng.int(1, 4);
      const trueRate = rng.pick([0.1, 0.3, 0.5, 0.9]);
      const pool = Array.from({ length: rng.int(1, 11) }, (_, i) =>
        item(`i${i}`, rng.next() < trueRate, `딱지${rng.int(1, labels)}`),
      );
      const size = rng.int(1, 8);
      const n = Math.min(size, pool.length);
      const round = pickTruthRound(pool, trial, size);
      const about = `시도 ${trial}: 풀 ${pool.map((each) => `${each.label}${each.answer ? "○" : "×"}`).join(" ")} · ${size}개`;
      expect(round, about).toHaveLength(n);
      expect(new Set(ids(round)).size, about).toBe(n);
      const best = combos(pool, n)
        .map(offBy)
        .reduce((a, b) =>
          b[0] < a[0] || (b[0] === a[0] && b[1] < a[1]) ? b : a,
        );
      expect(offBy(round), about).toEqual(best);
      // 그 구성으로 넷이 잇따르지 않게 세울 수 있으면(많은 쪽 ≤ 3 × (적은 쪽 + 1)) 그렇게 세웠다.
      const trues = trueCount(round);
      const falses = n - trues;
      if (Math.max(trues, falses) <= 3 * (Math.min(trues, falses) + 1))
        expect(longestRun(round), about).toBeLessThanOrEqual(3);
    }
  });
});

/* ───────── 한 판의 걸음 ───────── */

/** 지금 문장의 «제때» 창을 1ms 넘긴 시간. */
const lateFor = (state: TruthState) =>
  streakWindowMs(truthTargetMs(state.items[state.index]!)) + 1;
type Step = "fast" | "late" | "pass" | "wrong";
/** 지금 문장에 그 걸음으로 답한다(다음으로 넘기지는 않는다). */
function answerAs(state: TruthState, step: Step): TruthState {
  const current = state.items[state.index]!;
  const pick: TruthPick =
    step === "pass"
      ? null
      : step === "wrong"
        ? !current.answer
        : current.answer;
  return truthAnswer(state, pick, step === "late" ? lateFor(state) : 1000);
}
const play = (items: ArcadeTruthItem[], steps: readonly Step[]) =>
  steps.reduce(
    (state, step) => truthNext(answerAs(state, step)),
    truthStart(items),
  );
const ROUND = [
  item("a", true),
  item("b", false),
  item("c", true),
  item("d", false),
  item("e", true),
  item("f", false),
  item("g", true),
];

describe("truthStart", () => {
  it("첫 문장을 묻는 상태로 연다", () => {
    expect(truthStart(ROUND)).toEqual({
      items: ROUND,
      index: 0,
      answers: [],
      streak: 0,
      bestStreak: 0,
      grew: false,
      phase: "asking",
      retryOnly: false,
    });
  });

  it("틀린 것만 다시 하는 판은 표시를 단다", () => {
    expect(truthStart(ROUND, { retryOnly: true }).retryOnly).toBe(true);
    expect(truthStart(ROUND, {}).retryOnly).toBe(false);
  });

  it("문장이 없으면 곧바로 끝난 판이다", () => {
    expect(truthStart([]).phase).toBe("done");
  });

  it("받은 배열을 붙들지 않는다 — 부른 쪽이 고쳐도 판이 달라지지 않는다", () => {
    const mine = [...ROUND];
    const state = truthStart(mine);
    mine.length = 0;
    expect(state.items).toHaveLength(ROUND.length);
  });
});

describe("truthAnswer — 채점", () => {
  it("고른 것이 답과 같으면 맞음, 다르면 틀림, 고르지 않았으면(null) 모르겠어요", () => {
    const start = truthStart(ROUND); // 첫 문장의 답은 참
    expect(truthAnswer(start, true, 1000).answers[0]!.mark).toBe("right");
    expect(truthAnswer(start, false, 1000).answers[0]!.mark).toBe("wrong");
    expect(truthAnswer(start, null, 1000).answers[0]!.mark).toBe("pass");
    const second = truthNext(truthAnswer(start, true, 1000)); // 둘째 문장의 답은 거짓
    expect(truthAnswer(second, false, 1000).answers[1]!.mark).toBe("right");
    expect(truthAnswer(second, true, 1000).answers[1]!.mark).toBe("wrong");
  });

  it("답한 것을 그대로 적는다 — 문장 · 고른 것 · 걸린 시간 · 제때였는가", () => {
    const state = truthAnswer(truthStart(ROUND), false, 2345);
    expect(state.answers).toEqual([
      {
        item: ROUND[0],
        pick: false,
        mark: "wrong",
        elapsedMs: 2345,
        inTime: true,
      },
    ]);
    expect(state.phase).toBe("feedback");
    expect(state.index).toBe(0);
  });

  it("목표 시간은 문장 길이로 잡는다 — 그 1.5배까지가 제때다", () => {
    const long = item("long", true, "가", "가".repeat(40));
    expect(truthTargetMs(long)).toBe(readingTargetMs(long.statement));
    expect(truthTargetMs(long)).toBe(2500 + 40 * 170);
    const start = truthStart([long]);
    const window = truthTargetMs(long) * 1.5;
    expect(truthAnswer(start, true, window).answers[0]!.inTime).toBe(true);
    expect(truthAnswer(start, true, window + 1).answers[0]!.inTime).toBe(false);
  });

  it("잴 수 없는 시간이 와도 기록이 깨지지 않는다 — 0 으로 적고, 제때로 치지는 않는다", () => {
    const start = truthStart(ROUND);
    for (const broken of [Number.NaN, Infinity, -Infinity]) {
      const state = truthAnswer(start, true, broken);
      expect(state.answers[0]).toMatchObject({ elapsedMs: 0, inTime: false });
      expect(state.streak).toBe(0);
    }
    expect(truthAnswer(start, true, -50).answers[0]).toMatchObject({
      elapsedMs: 0,
      inTime: true,
    });
  });
});

describe("연속 정답 — 한 걸음 복습의 규칙 그대로", () => {
  it("제때 맞히면 하나 더, 늦게 맞히면 그대로, 모르겠어요도 그대로, 틀리면 0", () => {
    let state = truthStart(ROUND);
    const seen: [number, boolean, number][] = [];
    for (const step of [
      "fast",
      "fast",
      "late",
      "pass",
      "fast",
      "wrong",
      "fast",
    ] as const) {
      state = answerAs(state, step);
      seen.push([state.streak, state.grew, state.bestStreak]);
      state = truthNext(state);
    }
    expect(seen).toEqual([
      [1, true, 1],
      [2, true, 2],
      [2, false, 2], // 늦게 맞힘 — 끊지 않는다
      [2, false, 2], // 모르겠어요 — 끊지 않는다
      [3, true, 3],
      [0, false, 3], // 틀림 — 0, 최장은 남는다
      [1, true, 3],
    ]);
  });

  it("모르겠어요는 아무리 빨라도 늘리지 않고, 늦은 오답도 0 으로 끊는다", () => {
    const two = truthNext(answerAs(truthStart(ROUND), "fast"));
    expect(truthAnswer(two, null, 1)).toMatchObject({ streak: 1, grew: false });
    expect(truthAnswer(two, true, lateFor(two))).toMatchObject({
      streak: 0,
      grew: false,
    });
  });

  it("다음 문장으로 넘어가면 «이번 답으로 늘었다» 는 꺼진다", () => {
    const answered = answerAs(truthStart(ROUND), "fast");
    expect(answered.grew).toBe(true);
    expect(truthNext(answered)).toMatchObject({ grew: false, streak: 1 });
  });
});

describe("걸음 — asking → feedback → asking … → done", () => {
  it("답하면 풀이를 보여 주는 상태, 넘기면 다음 문장을 묻는 상태", () => {
    let state = truthStart(ROUND.slice(0, 2));
    state = answerAs(state, "fast");
    expect([state.phase, state.index]).toEqual(["feedback", 0]);
    state = truthNext(state);
    expect([state.phase, state.index]).toEqual(["asking", 1]);
    state = answerAs(state, "wrong");
    expect([state.phase, state.index]).toEqual(["feedback", 1]);
    state = truthNext(state);
    expect([state.phase, state.index]).toEqual(["done", 2]);
  });

  it("걸음이 어긋난 부름은 상태를 그대로 돌려준다 — 던지지 않는다", () => {
    const asking = truthStart(ROUND);
    const feedback = answerAs(asking, "fast");
    const done = play(ROUND.slice(0, 1), ["fast"]);
    // 묻는 중에 «다음» · 풀이 중에 또 답 · 끝난 판에 답과 «다음».
    expect(truthNext(asking)).toBe(asking);
    expect(truthAnswer(feedback, false, 10)).toBe(feedback);
    expect(done.phase).toBe("done");
    expect(truthAnswer(done, true, 10)).toBe(done);
    expect(truthNext(done)).toBe(done);
  });

  it("받은 상태를 고치지 않는다 — 얼린 상태로도 걸음을 뗀다", () => {
    const freeze = (state: TruthState) => {
      Object.freeze(state.items);
      Object.freeze(state.answers);
      for (const answer of state.answers) Object.freeze(answer);
      return Object.freeze(state);
    };
    const asking = freeze(truthStart(ROUND));
    const feedback = freeze(truthAnswer(asking, true, 1000));
    const next = truthNext(feedback);
    expect(asking.answers).toHaveLength(0);
    expect(feedback.index).toBe(0);
    expect(next.index).toBe(1);
  });

  it("상태는 JSON 으로 옮겨도 그대로 이어진다", () => {
    const half = play(ROUND, ["fast", "wrong", "pass"]);
    const moved = JSON.parse(JSON.stringify(half)) as TruthState;
    expect(moved).toEqual(half);
    const finish = (state: TruthState) =>
      (["late", "fast", "fast", "wrong"] as const).reduce(
        (s, step) => truthNext(answerAs(s, step)),
        state,
      );
    expect(finish(moved)).toEqual(finish(half));
    expect(finish(moved).phase).toBe("done");
  });
});

describe("truthSummary · truthRetryItems — 한 판 끝", () => {
  const steps = [
    "fast",
    "wrong",
    "pass",
    "late",
    "fast",
    "fast",
    "wrong",
  ] as const;
  const done = play(ROUND, steps);
  const summary = truthSummary(done);

  it("수가 답과 맞는다 — 맞힌 수 · 문항 수 · 눈금 · 걸린 시간", () => {
    expect(done.phase).toBe("done");
    expect(summary.game).toBe("truth");
    expect(summary.total).toBe(7);
    expect(summary.marks).toEqual([
      "right",
      "wrong",
      "pass",
      "right",
      "right",
      "right",
      "wrong",
    ]);
    expect(summary.score).toBe(4);
    expect(summary.score).toBe(
      summary.marks.filter((mark) => mark === "right").length,
    );
    expect(summary.elapsedMs).toBe(
      done.answers.reduce((sum, answer) => sum + answer.elapsedMs, 0),
    );
    expect(summary.elapsedMs).toBeGreaterThan(6 * 1000);
    expect(summary.extras).toEqual([]);
    expect(summary.retryOnly).toBe(false);
  });

  it("최장 연속이 눈금과 어긋나지 않는다", () => {
    // 걸음: 제때 ○(1) · ×(0) · 모름(0) · 늦은 ○(0) · 제때 ○(1) · 제때 ○(2) · ×(0)
    expect(summary.bestStreak).toBe(2);
    // 틀림 사이에 낀 «맞음» 의 수보다 길 수 없다.
    const runs = summary.marks
      .join(" ")
      .split("wrong")
      .map((run) => run.split(" ").filter((mark) => mark === "right").length);
    expect(summary.bestStreak).toBeLessThanOrEqual(Math.max(...runs));
  });

  it("틀린 것 — 맞히지 못한 문장마다 내가 고른 것 · 답 · 까닭을, 낸 차례대로", () => {
    expect(summary.wrong).toEqual([
      // b 의 답은 거짓인데 «맞다» 를 골랐다.
      {
        id: "b",
        prompt: ROUND[1]!.statement,
        mine: "맞다",
        correct: "틀리다",
        why: "b 의 까닭",
      },
      {
        id: "c",
        prompt: ROUND[2]!.statement,
        mine: "모르겠어요",
        correct: "맞다",
        why: "c 의 까닭",
      },
      // g 의 답은 참인데 «틀리다» 를 골랐다.
      {
        id: "g",
        prompt: ROUND[6]!.statement,
        mine: "틀리다",
        correct: "맞다",
        why: "g 의 까닭",
      },
    ]);
  });

  it("다시 풀 것 — 틀림 · 모르겠어요 였던 문장만, 낸 차례대로", () => {
    expect(ids(truthRetryItems(done))).toEqual(["b", "c", "g"]);
    expect(truthRetryItems(play(ROUND.slice(0, 2), ["fast", "late"]))).toEqual(
      [],
    );
  });

  it("다시 푸는 판의 요약은 «다시 푼 판» 이라고 적는다", () => {
    const retry = truthStart(truthRetryItems(done), { retryOnly: true });
    const finished = truthNext(
      answerAs(
        truthNext(answerAs(truthNext(answerAs(retry, "fast")), "fast")),
        "wrong",
      ),
    );
    expect(truthSummary(finished)).toMatchObject({
      retryOnly: true,
      score: 2,
      total: 3,
      marks: ["right", "right", "wrong"],
    });
  });

  it("판 중간에도 낼 수 있다 — 문항 수는 판의 크기, 눈금은 답한 데까지", () => {
    const middle = answerAs(play(ROUND, ["fast", "wrong"]), "fast");
    expect(truthSummary(middle)).toMatchObject({
      score: 2,
      total: 7,
      marks: ["right", "wrong", "right"],
    });
    expect(truthSummary(truthStart(ROUND))).toMatchObject({
      score: 0,
      total: 7,
      marks: [],
      wrong: [],
      elapsedMs: 0,
      bestStreak: 0,
    });
  });
});

/* ───────── 실물 은행 ───────── */

describe("실물 은행 — 모든 대단원에서 한 판이 규칙을 지킨다", () => {
  const PARTS: Readonly<Record<string, string>> = {
    초3: "e3",
    초4: "e4",
    초5: "e5",
    초6: "e6",
    중1: "m1",
    중2: "m2",
    중3: "m3",
  };
  const read = (part: string) =>
    JSON.parse(
      readFileSync(
        path.join(process.cwd(), "data/concept-blank", `${part}.json`),
        "utf8",
      ),
    ) as ConceptBlankBank;

  it("참 3 ~ 7개 · 같은 답 넷이 잇따르지 않음 · 같은 딱지는 소단원 수가 허락하는 만큼만", () => {
    const broken: string[] = [];
    let rounds = 0;
    for (const grade of arcadeChapters()) {
      const part = PARTS[grade.grade];
      // 대단원 목록에 새 학년이 끼면 «undefined.json 이 없다» 가 아니라 이 말로 운다 — 위 표에 그 학년의 파일을 더한다.
      if (!part)
        throw new Error(
          `이 시험이 은행 파일을 모르는 학년이다: ${grade.grade}`,
        );
      const bank = joinBanks([read(part), read(`${part}plus`)]);
      for (const chapter of grade.chapters) {
        const pool = buildArcadePool(bank, chapter.key).truth;
        const labels = new Set(pool.map((each) => each.label)).size;
        // 소단원이 넷 이상이면 셋까지, 셋이면 4 · 3 · 3, 둘이면 5 · 5.
        const cap = Math.max(3, Math.ceil(10 / labels));
        for (const seed of [1, 2, 3, 4, 5]) {
          const round = pickTruthRound(pool, seed);
          rounds += 1;
          const trues = trueCount(round);
          if (
            round.length !== 10 ||
            trues < 3 ||
            trues > 7 ||
            longestRun(round) > 3 ||
            mostPerLabel(round) > cap
          )
            broken.push(
              `${chapter.key} 씨앗 ${seed}: ${round.length}개 · 참 ${trues} · 잇따름 ${longestRun(round)} · 딱지 ${perLabel(round).join("/")} (상한 ${cap})`,
            );
        }
      }
    }
    expect(rounds).toBe(72 * 5);
    expect(broken).toEqual([]);
  });
});
