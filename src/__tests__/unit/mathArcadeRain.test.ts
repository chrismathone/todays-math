// @vitest-environment node
import { describe, expect, it } from "vitest";
import {
  RAIN_END_LINE_PCT,
  RAIN_FLOW,
  RAIN_MAX_DROPS,
  RAIN_SECONDS,
  RAIN_WATER_MAX,
  rainAnswer,
  rainWaterPct,
  rainDropRemainingMs,
  rainRemainingMs,
  rainStart,
  rainSummary,
  rainTarget,
  rainTick,
  type RainDrop,
  type RainState,
} from "@/lib/math-arcade/rain";
import {
  RAIN_GRADES,
  rainItem,
  rainKinds,
  rainNumber,
} from "@/lib/math-arcade/rainItems";
import { arcadeRng } from "@/lib/math-arcade/rng";

/**
 * 연산 산성비 — 한 판의 상태 기계 (Wire · Hi-fi · 합의 2026-12-11).
 *
 * 60초 동안 방울이 내려오고, 가장 아래 방울(과녁)의 답을 보기 넷에서 고른다. 틀리거나 놓치면 물이 한 칸 오르고
 * 다섯 칸이면 끝난다. 화면 없이 도는 순수 함수라, 여기서는 «학생»을 함수로 세워 한 판을 끝까지 돌려 본다.
 * 흐름의 수(방울 사이 · 내려오는 시간)는 어림값이라 값을 박지 않고 `RAIN_FLOW` 를 읽어 성질만 본다.
 */

const GRADE = "초5";
const SEED = 20261211;
const SEEDS = [1, 7, 42, 1234, SEED];
const END_MS = RAIN_SECONDS * 1000;

/** dt 씩 끊어 ms 만큼 흘린다 — 판이 끝나면 멈춘다. ms 는 dt 의 배수로 준다. */
function flow(state: RainState, ms: number, dt = 50): RainState {
  let s = state;
  for (let t = 0; t < ms && s.phase === "playing"; t += dt) s = rainTick(s, dt);
  return s;
}

/**
 * 조건이 될 때까지 50ms 씩 흘린다 — 판이 끝나면 멈춘다.
 * 한 판은 60초 안에 끝난다. 끝나지 않는 구현을 만나면 끝없이 돌지 않고 여기서 던진다.
 */
function until(state: RainState, done: (s: RainState) => boolean): RainState {
  let s = state;
  for (let ticks = 0; !done(s) && s.phase === "playing"; ticks++) {
    if (ticks > END_MS / 50 + 10) throw new Error("판이 끝나지 않는다");
    s = rainTick(s, 50);
  }
  return s;
}

/** 화면의 방울이 count 개가 될 때까지 흘린다. */
const untilDrops = (state: RainState, count: number) =>
  until(state, (s) => s.drops.length >= count);
/** 방울 하나를 놓칠 때까지 흘린다. */
const untilMissed = (state: RainState) =>
  until(state, (s) => s.missed > state.missed);

const answerRight = (s: RainState) =>
  rainAnswer(s, rainTarget(s)!.item.answerIndex);
const wrongIndex = (s: RainState) => (rainTarget(s)!.item.answerIndex + 1) % 4;
const answerWrong = (s: RainState) => rainAnswer(s, wrongIndex(s));

/** 학생 — tick 한 번 뒤의 상태를 보고 한 번 움직인다. */
type Player = (s: RainState) => RainState;
const idle: Player = (s) => s;
const perfect: Player = (s) =>
  s.phase === "playing" && rainTarget(s) ? answerRight(s) : s;
const clumsy: Player = (s) =>
  s.phase === "playing" && rainTarget(s) ? answerWrong(s) : s;
/** 방울이 한참 내려온 뒤에야 맞히는 학생 — 화면에 방울이 쌓인다. */
const slow: Player = (s) => {
  const target = rainTarget(s);
  return s.phase === "playing" && target && target.y >= 0.7
    ? answerRight(s)
    : s;
};

/** 한 판을 끝까지 — 지나온 상태를 다 돌려준다(tick 뒤 · 답한 뒤를 따로). */
function play(
  seed: number,
  player: Player,
  grade = GRADE,
  dt = 50,
): RainState[] {
  const frames = [rainStart(grade, seed)];
  // 끝나지 않는 구현이면 상태를 끝없이 쌓다 메모리가 바닥난다 — 60초어치를 넘기면 던진다.
  const budget = Math.ceil(END_MS / dt) + 10;
  for (let ticks = 0; frames.at(-1)!.phase === "playing"; ticks++) {
    if (ticks > budget) throw new Error("판이 끝나지 않는다");
    const ticked = rainTick(frames.at(-1)!, dt);
    frames.push(ticked);
    const moved = player(ticked);
    if (moved !== ticked) frames.push(moved);
  }
  return frames;
}

/** 방울마다 처음 보인 순간 — 번호 차례. */
function firstSeen(frames: RainState[]): { drop: RainDrop; atMs: number }[] {
  const seen = new Map<number, { drop: RainDrop; atMs: number }>();
  for (const s of frames)
    for (const drop of s.drops)
      if (!seen.has(drop.id)) seen.set(drop.id, { drop, atMs: s.timeMs });
  return [...seen.values()].sort((a, b) => a.drop.id - b.drop.id);
}

function deepFreeze<T>(value: T): T {
  if (value && typeof value === "object") {
    Object.freeze(value);
    for (const inner of Object.values(value)) deepFreeze(inner);
  }
  return value;
}

/* ── 시작과 방울 ─────────────────────────────────────────────── */

describe("연산 산성비 — 시작과 방울", () => {
  it("판의 크기 — 60초 · 물 다섯 칸 (합의한 규칙)", () => {
    expect(RAIN_SECONDS).toBe(60);
    expect(RAIN_WATER_MAX).toBe(5);
    expect(RAIN_MAX_DROPS).toBeGreaterThanOrEqual(2);
  });

  it("처음 — 화면이 비어 있고 60초가 남았다", () => {
    const s = rainStart(GRADE, SEED);
    expect(s).toEqual({
      grade: GRADE,
      seed: SEED,
      timeMs: 0,
      drops: [],
      spawned: 0,
      nextSpawnMs: RAIN_FLOW.firstDropMs,
      water: 0,
      caught: 0,
      wrong: 0,
      missed: 0,
      streak: 0,
      bestStreak: 0,
      flash: null,
      log: [],
      phase: "playing",
    });
    expect(rainRemainingMs(s)).toBe(END_MS);
    expect(rainTarget(s)).toBeNull();
  });

  it("첫 방울은 곧 내려온다 — RAIN_FLOW.firstDropMs 전에는 화면이 비어 있다", () => {
    const first = RAIN_FLOW.firstDropMs;
    expect(first).toBeGreaterThan(0);
    // 시작하고 한참 빈 화면을 보게 하지 않는다
    expect(first).toBeLessThanOrEqual(1500);

    const before = rainTick(rainStart(GRADE, SEED), first - 1);
    expect(before.drops).toEqual([]);
    expect(before.spawned).toBe(0);

    const at = rainTick(before, 1);
    expect(at.timeMs).toBe(first);
    expect(at.spawned).toBe(1);
    expect(at.drops).toHaveLength(1);
    const drop = at.drops[0]!;
    expect(drop.id).toBe(0);
    expect(drop.y).toBe(0);
    expect(drop.item).toEqual(rainItem(GRADE, arcadeRng(SEED)));
    expect(RAIN_FLOW.lanes).toContain(drop.x);
    expect(rainTarget(at)).toBe(drop);
    expect(rainRemainingMs(at)).toBe(END_MS - first);
  });

  it("방울의 식은 씨앗과 차례만으로 정해진다 — n번째는 arcadeRng(seed + n × 7919) 가 낸 식", () => {
    // 화면에 함께 떠 있을 수 있는 앞의 방울들과 글이 같을 때만 같은 난수에서 다시 뽑는다.
    const together = RAIN_MAX_DROPS - 1;
    let redrawn = 0;
    for (const grade of RAIN_GRADES)
      for (const seed of SEEDS) {
        const drops = firstSeen(play(seed, perfect, grade)).map((e) => e.drop);
        expect(drops.length).toBeGreaterThan(10);
        drops.forEach((drop, n) => {
          expect(drop.id).toBe(n);
          expect(rainKinds(grade)).toContain(drop.item.kind);
          const firstDraw = rainItem(grade, arcadeRng(seed + n * 7919));
          const recent = drops
            .slice(Math.max(0, n - together), n)
            .map((d) => d.item.text);
          if (recent.includes(firstDraw.text)) {
            redrawn += 1;
            expect(recent).not.toContain(drop.item.text);
          } else expect(drop.item).toEqual(firstDraw);
        });
      }
    // 다시 뽑는 것은 드문 일이다 — 거의 모든 방울은 첫 식 그대로다.
    expect(redrawn).toBeLessThan(RAIN_GRADES.length * SEEDS.length * 2);
  });

  it("같은 씨앗 · 같은 차례의 tick 과 답이면 같은 상태다", () => {
    const script = (seed: number) => {
      let s = flow(rainStart("중1", seed), 5000);
      s = answerRight(s);
      s = flow(s, 4000, 100);
      s = answerWrong(s);
      return rainTick(s, 12_345);
    };
    expect(script(SEED)).toEqual(script(SEED));
    expect(script(SEED)).not.toEqual(script(SEED + 1));
  });

  it("방울 차례는 학생이 어떻게 풀든 같다 — 가만히 둔 판과 다 맞힌 판의 같은 번호 방울이 같은 식 · 같은 길 · 같은 빠르기", () => {
    for (const seed of SEEDS) {
      const calm = firstSeen(play(seed, idle)).map((e) => e.drop);
      const quick = firstSeen(play(seed, perfect)).map((e) => e.drop);
      expect(calm.length).toBeGreaterThanOrEqual(RAIN_WATER_MAX);
      calm.forEach((drop, n) =>
        expect({ ...drop, y: 0 }).toEqual({ ...quick[n]!, y: 0 }),
      );
    }
  });

  it("씨앗이 다르면 다른 방울이 내려온다", () => {
    const texts = (seed: number) =>
      firstSeen(play(seed, idle))
        .map((e) => e.drop.item.text)
        .join(" | ");
    expect(new Set(SEEDS.map(texts)).size).toBe(SEEDS.length);
  });

  it("모르는 학년은 초5 의 식이 내려온다", () => {
    const items = (grade: string) =>
      firstSeen(play(SEED, idle, grade)).map((e) => e.drop.item);
    expect(items("고1")).toEqual(items("초5"));
    expect(rainStart("고1", SEED).grade).toBe("고1");
  });

  it("가로 자리는 정해진 길 가운데 하나고, 바로 앞 방울과 다른 길이다", () => {
    const used = new Set<number>();
    for (const seed of SEEDS) {
      const xs = firstSeen(play(seed, perfect)).map((e) => e.drop.x);
      xs.forEach((x, n) => {
        expect(RAIN_FLOW.lanes).toContain(x);
        if (n > 0) expect(x).not.toBe(xs[n - 1]);
        used.add(x);
      });
    }
    expect(used.size).toBe(RAIN_FLOW.lanes.length);
  });

  it("방울은 갈수록 자주 · 빨리 내려온다 — 그러나 바닥이 있다", () => {
    const seen = firstSeen(play(SEED, perfect));
    // 태어난 때 = 처음 보인 때 − 그때까지 내려온 만큼
    const born = seen.map(({ drop, atMs }) => atMs - drop.y * drop.fallMs);
    const gaps = born.slice(1).map((t, i) => t - born[i]!);
    const falls = seen.map((e) => e.drop.fallMs);

    expect(born[0]).toBeCloseTo(RAIN_FLOW.firstDropMs, 6);
    for (let i = 1; i < gaps.length; i++)
      expect(gaps[i]!).toBeLessThanOrEqual(gaps[i - 1]! + 1e-6);
    for (let i = 1; i < falls.length; i++)
      expect(falls[i]!).toBeLessThanOrEqual(falls[i - 1]!);
    expect(gaps.at(-1)!).toBeLessThan(gaps[0]!);
    expect(falls.at(-1)!).toBeLessThan(falls[0]!);

    // 바닥 — 식 하나가 2 ~ 4초짜리다. 아무리 뒤로 가도 방울 사이가 2초는 되고,
    // 한 방울이 내려오는 동안 두 방울 넘게 풀 틈이 있다.
    expect(Math.min(...gaps)).toBeGreaterThanOrEqual(
      RAIN_FLOW.gapMs.min - 1e-6,
    );
    expect(Math.min(...falls)).toBeGreaterThanOrEqual(RAIN_FLOW.fallMs.min);
    expect(RAIN_FLOW.gapMs.min).toBeGreaterThanOrEqual(2000);
    expect(RAIN_FLOW.fallMs.min).toBeGreaterThan(RAIN_FLOW.gapMs.min * 2);
  });

  it("아무리 뒤로 가도 바닥 아래로 내려가지 않는다 — 400번째 방울도 같은 틈을 준다", () => {
    // 한 판(60초)에는 바닥에 겨우 닿는다. 수를 다시 잡거나 판이 길어져도 지켜지게, 한참 뒤의 차례를 손으로 짓는다.
    const late: RainState = {
      ...rainStart(GRADE, SEED),
      spawned: 400,
      nextSpawnMs: 50,
    };
    const s = rainTick(late, 50);
    expect(s.drops.map((d) => d.id)).toEqual([400]);
    expect(s.drops[0]!.fallMs).toBe(RAIN_FLOW.fallMs.min);
    expect(s.drops[0]!.y).toBe(0);
    expect(s.nextSpawnMs - s.timeMs).toBe(RAIN_FLOW.gapMs.min);
  });

  it("방울은 위(0)에서 물(1)까지 고르게 내려온다 — rainDropRemainingMs 는 물에 닿기까지 남은 시간", () => {
    const s = rainTick(rainStart(GRADE, SEED), RAIN_FLOW.firstDropMs);
    const drop = s.drops[0]!;
    expect(rainDropRemainingMs(drop)).toBe(drop.fallMs);

    const later = rainTick(s, 1000).drops[0]!;
    expect(later.id).toBe(drop.id);
    expect(later.y).toBeCloseTo(1000 / drop.fallMs, 9);
    expect(rainDropRemainingMs(later)).toBe(drop.fallMs - 1000);

    const half = rainTick(s, drop.fallMs / 2).drops[0]!;
    expect(half.y).toBeCloseTo(0.5, 9);

    // 숫자로 보여 줄 값이라 정수 ms 다 — 3000.0000001 이 «4초»로 올림되지 않게. 물 아래로는 0.
    const frame = rainTick(s, 16.7).drops[0]!;
    expect(Number.isInteger(rainDropRemainingMs(frame))).toBe(true);
    expect(rainDropRemainingMs({ ...drop, y: 1 })).toBe(0);
    expect(rainDropRemainingMs({ ...drop, y: 1.2 })).toBe(0);
  });
});

/* ── 과녁과 답 ─────────────────────────────────────────────── */

describe("연산 산성비 — 과녁과 답", () => {
  it("과녁은 가장 아래 방울이다 — 맞히면 그다음으로 아래인 방울이 과녁이 된다", () => {
    const s = untilDrops(rainStart(GRADE, SEED), 3);
    const lowestFirst = [...s.drops].sort((a, b) => b.y - a.y);
    expect(lowestFirst[0]!.y).toBeGreaterThan(lowestFirst[1]!.y);
    expect(rainTarget(s)).toBe(lowestFirst[0]);
    // 먼저 내려온 방울이 더 아래에 있다
    expect(lowestFirst.map((d) => d.id)).toEqual([0, 1, 2]);

    const next = answerRight(s);
    expect(next.drops.map((d) => d.id)).toEqual([1, 2]);
    expect(rainTarget(next)!.id).toBe(1);
  });

  it("과녁은 배열의 차례가 아니라 높이로 고른다 — 높이가 같으면 먼저 내려온 방울", () => {
    const base = untilDrops(rainStart(GRADE, SEED), 1);
    const model = base.drops[0]!;
    const level: RainState = {
      ...base,
      drops: [
        { ...model, id: 4, y: 0.1 },
        { ...model, id: 5, y: 0.4 },
        { ...model, id: 3, y: 0.4 },
      ],
    };
    expect(rainTarget(level)!.id).toBe(3);
    expect(
      rainAnswer(level, model.item.answerIndex).drops.map((d) => d.id),
    ).toEqual([4, 5]);
  });

  it("맞힘 — 방울이 사라지고 잡은 수와 연속 정답이 하나씩 는다. 물은 그대로다", () => {
    const s = untilDrops(rainStart(GRADE, SEED), 1);
    const target = rainTarget(s)!;
    const after = answerRight(s);
    expect(after).toEqual({
      ...s,
      drops: [],
      caught: 1,
      streak: 1,
      bestStreak: 1,
      flash: {
        dropId: target.id,
        kind: "right",
        text: target.item.text,
        answer: target.item.answer,
        atMs: s.timeMs,
      },
    });
    // 방금 일은 지우지 않는다 — 다음 일이 덮어쓴다. «잠깐»은 화면이 atMs 로 정한다.
    expect(rainTick(after, 1000).flash).toEqual(after.flash);
  });

  it("틀림 — 답을 실어 보여 주고 방울은 사라지며 물이 한 칸 오른다", () => {
    const s = untilDrops(rainStart(GRADE, SEED), 1);
    const target = rainTarget(s)!;
    const picked = wrongIndex(s);
    const after = rainAnswer(s, picked);
    expect(after).toEqual({
      ...s,
      drops: [],
      wrong: 1,
      water: 1,
      flash: {
        dropId: target.id,
        kind: "wrong",
        text: target.item.text,
        answer: target.item.answer,
        atMs: s.timeMs,
      },
      log: [
        {
          id: `drop-${target.id}`,
          prompt: target.item.text,
          mine: rainNumber(target.item.choices[picked]!),
          correct: rainNumber(target.item.answer),
          why: "",
        },
      ],
    });
  });

  it("놓침 — 물에 닿은 방울은 사라지고 물이 한 칸 오른다", () => {
    const s = rainTick(rainStart(GRADE, SEED), RAIN_FLOW.firstDropMs);
    const drop = s.drops[0]!;

    // 내려오는 시간이 다 지나기 바로 전까지는 떠 있다
    const almost = rainTick(s, drop.fallMs - 1);
    expect(almost.drops.map((d) => d.id)).toContain(drop.id);
    expect(almost).toMatchObject({ missed: 0, water: 0 });

    // 닿는 순간에 센다 — 한 조각 뒤로 밀리지 않는다
    const landed = rainTick(almost, 1);
    expect(landed.drops.map((d) => d.id)).not.toContain(drop.id);
    expect(landed).toMatchObject({
      missed: 1,
      water: 1,
      caught: 0,
      wrong: 0,
      streak: 0,
      phase: "playing",
    });
    expect(landed.flash).toEqual({
      dropId: drop.id,
      kind: "missed",
      text: drop.item.text,
      answer: drop.item.answer,
      atMs: landed.timeMs,
    });
    expect(landed.log).toEqual([
      {
        id: `drop-${drop.id}`,
        prompt: drop.item.text,
        mine: "놓침",
        correct: rainNumber(drop.item.answer),
        why: "",
      },
    ]);
  });

  it("연속 정답은 틀리거나 놓치면 0 이 되고, 가장 길었던 것은 남는다", () => {
    let s = rainStart(GRADE, SEED);
    for (let i = 0; i < 3; i++) s = answerRight(untilDrops(s, 1));
    expect(s).toMatchObject({ streak: 3, bestStreak: 3, caught: 3 });

    s = answerWrong(untilDrops(s, 1));
    expect(s).toMatchObject({ streak: 0, bestStreak: 3 });

    s = answerRight(untilDrops(s, 1));
    expect(s).toMatchObject({ streak: 1, bestStreak: 3 });

    s = untilMissed(s);
    expect(s).toMatchObject({ streak: 0, bestStreak: 3, missed: 1 });
  });

  it("과녁이 없거나 번호가 0 ~ 3 밖이면 answer 는 상태 그대로다", () => {
    const empty = rainStart(GRADE, SEED);
    expect(rainAnswer(empty, 0)).toBe(empty);

    const s = untilDrops(empty, 1);
    for (const index of [-1, 4, 1.5, Number.NaN, Number.POSITIVE_INFINITY])
      expect(rainAnswer(s, index)).toBe(s);
  });

  it("틀린 것의 수는 방울의 글과 같은 부호로 적는다 — 음수는 − (U+2212)", () => {
    const lines = SEEDS.flatMap(
      (seed) => play(seed, clumsy, "중1").at(-1)!.log,
    );
    expect(lines).toHaveLength(SEEDS.length * RAIN_WATER_MAX);
    const numbers = lines.flatMap((line) => [line.mine, line.correct]);
    expect(numbers.some((text) => /^−\d+$/.test(text))).toBe(true);
    expect(numbers.filter((text) => !/^−?\d+$/.test(text))).toEqual([]);
  });
});

/* ── 끝 ─────────────────────────────────────────────── */

describe("연산 산성비 — 들판의 물 높이", () => {
  // 원장님 12-11 «물이 다 차면 게임오버 — 0/5 면 5번만에 물이 다 차야» · «가득 차면 마지막 방울은 바로 잠긴다 —
  // 더 스마트하게» → «마지막에 꽉 차오름»: 네 칸까지는 판의 1/10 남짓씩 올라 방울이 떨어질 자리가 남고, 다섯째에 판을 다 채운다.
  it("물은 칸마다 같은 폭으로 오르고, 다섯째 칸에서 들판을 다 채운다", () => {
    const steps = Array.from({ length: RAIN_WATER_MAX }, (_, water) =>
      rainWaterPct(water),
    );
    expect(steps[0]).toBe(6);
    const rises = steps.slice(1).map((pct, i) => pct - steps[i]!);
    expect(new Set(rises).size).toBe(1);
    expect(rises[0]).toBeGreaterThanOrEqual(8);
    expect(rises[0]).toBeLessThanOrEqual(11);
    expect(rainWaterPct(RAIN_WATER_MAX)).toBe(100);
  });

  it("네 칸이 찬 판에도 방울이 떨어질 하늘이 절반 넘게 남는다", () => {
    expect(rainWaterPct(RAIN_WATER_MAX - 1)).toBeLessThan(50);
  });

  it("끝 선은 네 칸째보다 한 칸 위에 있고 들판 꼭대기보다 낮다", () => {
    const last = rainWaterPct(RAIN_WATER_MAX - 1);
    const rise = last - rainWaterPct(RAIN_WATER_MAX - 2);

    expect(RAIN_END_LINE_PCT).toBeGreaterThan(last);
    expect(RAIN_END_LINE_PCT).toBeLessThan(100);
    expect(RAIN_END_LINE_PCT - last).toBe(rise);
  });
});

describe("연산 산성비 — 끝", () => {
  it("물 높이가 다 차면 끝난다 — 가만히 둬도, 틀리기만 해도", () => {
    for (const seed of SEEDS) {
      const calm = play(seed, idle).at(-1)!;
      expect(calm).toMatchObject({
        phase: "over",
        water: RAIN_WATER_MAX,
        missed: RAIN_WATER_MAX,
        wrong: 0,
        caught: 0,
      });
      expect(calm.timeMs).toBeLessThan(END_MS);
      expect(calm.log.map((line) => line.mine)).toEqual(
        Array.from({ length: RAIN_WATER_MAX }, () => "놓침"),
      );

      const lost = play(seed, clumsy).at(-1)!;
      expect(lost).toMatchObject({
        phase: "over",
        water: RAIN_WATER_MAX,
        wrong: RAIN_WATER_MAX,
        missed: 0,
        caught: 0,
      });
      expect(lost.timeMs).toBeLessThan(END_MS);
    }
  });

  it("물은 한 번에 한 칸씩 오르고 넘치지 않는다 — 물 높이는 틀림과 놓침의 합이다", () => {
    for (const seed of SEEDS)
      for (const player of [idle, clumsy, slow]) {
        const frames = play(seed, player);
        const bad = frames.filter(
          (s, i) =>
            s.water > RAIN_WATER_MAX ||
            s.water !== s.wrong + s.missed ||
            s.log.length !== s.water ||
            (i > 0 && ![0, 1].includes(s.water - frames[i - 1]!.water)) ||
            (s.phase === "over") !==
              (s.water >= RAIN_WATER_MAX || s.timeMs >= END_MS),
        );
        expect(bad).toEqual([]);
      }
  });

  it("한 조각에 두 방울이 함께 물에 닿아도 물은 넘치지 않는다", () => {
    // 지금 흐름의 수로는 두 방울이 2초 넘게 떨어져 있어 함께 닿지 않는다. 수를 다시 잡아도 지켜지게 손으로 짓는다.
    const base = untilDrops(rainStart(GRADE, SEED), 1);
    const model = base.drops[0]!;
    const brink = (water: number): RainState => ({
      ...base,
      drops: [
        { ...model, id: 0, y: 0.9999 },
        { ...model, id: 1, y: 0.9998 },
      ],
      spawned: 2,
      nextSpawnMs: base.timeMs + 30_000,
      water,
      wrong: water,
    });

    // 한 칸 남았을 때 — 먼저 닿은 방울만 세고 끝난다. 남은 방울은 물 위(y ≤ 1)에 그대로 둔다.
    const full = rainTick(brink(RAIN_WATER_MAX - 1), 50);
    expect(full).toMatchObject({
      phase: "over",
      water: RAIN_WATER_MAX,
      missed: 1,
    });
    expect(full.log.map((line) => line.id)).toEqual(["drop-0"]);
    expect(full.flash).toMatchObject({ dropId: 0, kind: "missed" });
    expect(full.drops.map((d) => d.id)).toEqual([1]);
    expect(full.drops[0]!.y).toBeLessThanOrEqual(1);

    // 세 칸 남았을 때 — 둘 다 센다. 적는 차례는 닿은 차례(먼저 내려온 방울부터)다.
    const two = rainTick(brink(RAIN_WATER_MAX - 3), 50);
    expect(two).toMatchObject({
      phase: "playing",
      water: RAIN_WATER_MAX - 1,
      missed: 2,
      drops: [],
    });
    expect(two.log.map((line) => line.id)).toEqual(["drop-0", "drop-1"]);
    expect(two.flash).toMatchObject({ dropId: 1, kind: "missed" });
  });

  it("60초가 지나면 끝난다 — 다 맞히는 학생도 거기서 멈춘다", () => {
    // 프레임 간격이 60초를 딱 나누지 않아도 시간은 60초에서 멈춘다
    for (const dt of [50, 7, 16.7]) {
      const end = play(SEED, perfect, GRADE, dt).at(-1)!;
      expect(end.phase).toBe("over");
      expect(end.timeMs).toBe(END_MS);
      expect(rainRemainingMs(end)).toBe(0);
      expect(end).toMatchObject({ water: 0, wrong: 0, missed: 0, log: [] });
      // 한 판에 방울이 넉넉히 온다 — 3초에 하나꼴은 된다
      expect(end.caught).toBeGreaterThanOrEqual(RAIN_SECONDS / 4);
      expect(end.caught).toBeLessThanOrEqual(RAIN_SECONDS / 2);
      expect(end.caught + end.drops.length).toBe(end.spawned);
      expect(end.bestStreak).toBe(end.caught);
    }
  });

  it("끝난 뒤의 tick · answer 는 상태 그대로다", () => {
    for (const over of [play(SEED, idle).at(-1)!, play(SEED, slow).at(-1)!]) {
      expect(over.phase).toBe("over");
      expect(over.drops.length).toBeGreaterThan(0);
      expect(rainTick(over, 50)).toBe(over);
      expect(rainTick(over, 60_000)).toBe(over);
      for (const index of [0, 1, 2, 3])
        expect(rainAnswer(over, index)).toBe(over);
    }
  });

  it("시간이 가지 않는 tick(0 · 음수 · NaN)은 상태 그대로다", () => {
    const s = flow(rainStart(GRADE, SEED), 5000);
    for (const dt of [0, -50, Number.NaN]) expect(rainTick(s, dt)).toBe(s);
  });
});

/* ── 시간을 나누는 방식 ─────────────────────────────────────────────── */

describe("연산 산성비 — 시간을 어떻게 끊어 줘도 같은 판", () => {
  it("큰 dt 한 번은 작은 dt 여러 번과 같다 — 방울을 건너뛰지 않는다", () => {
    for (const seed of SEEDS) {
      const start = rainStart(GRADE, seed);
      const once = rainTick(start, 20_000);
      expect(once).toEqual(flow(start, 20_000, 50));
      expect(once).toEqual(flow(start, 20_000, 1000));
      expect(once.spawned).toBeGreaterThanOrEqual(4);

      // 탭을 한참 떠났다 돌아와 dt 가 몇 분이어도, 그 사이의 방울을 하나씩 내고 놓친 것을 센다
      const away = rainTick(start, 10 * 60_000);
      expect(away).toEqual(play(seed, idle).at(-1));
      expect(away.spawned).toBeGreaterThan(RAIN_WATER_MAX);
      expect(away.timeMs).toBeLessThan(END_MS);
    }
  });

  it("프레임 간격이 달라도 같은 때까지 낸 방울 수 · 놓친 수가 같다", () => {
    const span = 20_000;
    const reference = flow(rainStart(GRADE, SEED), span, 50);
    // 모두 20초를 딱 나누는 간격 — 화면 주사율(16ms)부터 «움직임 줄이기»의 느린 갱신(400ms)까지
    for (const dt of [16, 20, 125, 400]) {
      const s = flow(rainStart(GRADE, SEED), span, dt);
      expect(s.timeMs).toBe(span);
      expect({
        spawned: s.spawned,
        missed: s.missed,
        water: s.water,
        ids: s.drops.map((d) => d.id),
      }).toEqual({
        spawned: reference.spawned,
        missed: reference.missed,
        water: reference.water,
        ids: reference.drops.map((d) => d.id),
      });
      s.drops.forEach((drop, i) =>
        expect(drop.y).toBeCloseTo(reference.drops[i]!.y, 6),
      );
      // 다음 방울의 때는 프레임이 아니라 앞 방울이 태어난 때에서 잰다 — 간격이 달라도 밀리지 않는다
      expect(s.nextSpawnMs).toBe(reference.nextSpawnMs);
    }
  });

  it("상태는 평범한 값이다 — JSON 으로 옮겼다 이어 해도 같은 판", () => {
    let s = flow(rainStart("중2", SEED), 9000);
    expect(s.drops.length).toBeGreaterThanOrEqual(3);
    s = answerRight(answerWrong(s));
    const copy = JSON.parse(JSON.stringify(s)) as RainState;
    expect(copy).toEqual(s);
    expect(flow(answerRight(copy), 30_000)).toEqual(
      flow(answerRight(s), 30_000),
    );
  });

  it("입력 상태를 고치지 않는다 — 얼린 상태에 해도 된다", () => {
    const s = deepFreeze(flow(rainStart(GRADE, SEED), 9000));
    const before = JSON.stringify(s);
    expect(() => {
      rainTick(s, 20_000);
      answerRight(s);
      answerWrong(s);
      rainSummary(s);
    }).not.toThrow();
    expect(JSON.stringify(s)).toBe(before);
  });
});

/* ── 화면에 뜬 방울 ─────────────────────────────────────────────── */

describe("연산 산성비 — 화면에 뜬 방울", () => {
  it("화면의 방울은 RAIN_MAX_DROPS 를 넘지 않고, 먼저 내려온 방울이 늘 더 아래에 있다", () => {
    for (const seed of SEEDS)
      for (const player of [idle, slow]) {
        const bad = play(seed, player).filter(
          (s) =>
            s.drops.length > RAIN_MAX_DROPS ||
            s.drops.some(
              (drop, i) =>
                drop.y < 0 ||
                drop.y > 1 ||
                (i > 0 &&
                  !(
                    drop.id === s.drops[i - 1]!.id + 1 &&
                    drop.y < s.drops[i - 1]!.y
                  )),
            ),
        );
        expect(bad).toEqual([]);
      }
  });

  it("같은 글의 방울이 화면에 둘 뜨지 않는다 — 어느 학년에서나", () => {
    // 같은 식 둘이 나란히 내려오면 고장처럼 보인다(보기 묶음도 서로 다를 수 있다).
    for (const grade of RAIN_GRADES)
      for (const seed of SEEDS)
        for (const player of [idle, slow]) {
          const twins = play(seed, player, grade).filter(
            (s) =>
              new Set(s.drops.map((d) => d.item.text)).size !== s.drops.length,
          );
          expect(
            twins.map((s) => s.drops.map((d) => d.item.text)),
            `${grade} ${seed}`,
          ).toEqual([]);
        }
  });

  it("화면이 꽉 차면 새 방울을 미루고, 자리가 나면 곧 낸다 — 그다음 방울은 다시 간격을 둔다", () => {
    // 지금 흐름의 수로는 화면이 네 방울로 차기는 해도, 다섯째 방울의 차례가 오기 전에 첫 방울이 물에 닿아 자리가 난다
    // (내려오는 시간이 늘 방울 네 사이보다 짧다). 수를 다시 잡아도 지켜지게, 꽉 찬 채 차례가 온 화면을 손으로 짓는다.
    const base = untilDrops(rainStart(GRADE, SEED), 1);
    const model = base.drops[0]!;
    const full: RainState = {
      ...base,
      drops: Array.from({ length: RAIN_MAX_DROPS }, (_, i) => ({
        ...model,
        id: i,
        y: 0.5 - i * 0.1,
      })),
      spawned: RAIN_MAX_DROPS,
      nextSpawnMs: base.timeMs,
    };

    const waited = flow(full, 500);
    expect(waited.drops).toHaveLength(RAIN_MAX_DROPS);
    expect(waited.spawned).toBe(RAIN_MAX_DROPS);

    const freed = answerRight(waited);
    expect(freed.drops).toHaveLength(RAIN_MAX_DROPS - 1);
    const after = rainTick(freed, 50);
    expect(after.spawned).toBe(RAIN_MAX_DROPS + 1);
    expect(after.drops).toHaveLength(RAIN_MAX_DROPS);
    const newest = after.drops.at(-1)!;
    expect(newest.id).toBe(RAIN_MAX_DROPS);
    // 미뤄진 방울은 맨 위에서 시작한다 — 미뤄진 만큼 내려온 채로 나타나지 않는다
    expect(newest.y).toBe(0);
    // 밀린 차례를 한꺼번에 쏟지 않는다
    expect(after.nextSpawnMs - after.timeMs).toBeGreaterThanOrEqual(
      RAIN_FLOW.gapMs.min,
    );
    expect(flow(after, 1000).spawned).toBe(RAIN_MAX_DROPS + 1);
  });
});

/* ── 한 판 끝 ─────────────────────────────────────────────── */

describe("연산 산성비 — 한 판 끝의 요약", () => {
  it("둘 맞히고 하나 틀리고 하나 놓친 판", () => {
    let s = rainStart(GRADE, SEED);
    s = answerRight(untilDrops(s, 1));
    s = answerWrong(untilDrops(s, 1));
    s = answerRight(untilDrops(s, 1));
    s = untilMissed(s);

    expect(rainSummary(s)).toEqual({
      game: "rain",
      score: 2,
      total: 4,
      bestStreak: 1,
      elapsedMs: s.timeMs,
      marks: [],
      wrong: s.log,
      extras: [
        { label: "틀림", value: "1방울" },
        { label: "놓침", value: "1방울" },
        { label: "물 높이", value: `2 / ${RAIN_WATER_MAX}` },
      ],
      retryOnly: false,
    });
    expect(s.log.map((line) => line.mine === "놓침")).toEqual([false, true]);
  });

  it("어느 판이든 요약의 수가 상태와 맞는다", () => {
    for (const seed of SEEDS)
      for (const player of [idle, perfect, clumsy, slow]) {
        const end = play(seed, player).at(-1)!;
        const summary = rainSummary(end);
        expect(summary).toMatchObject({
          game: "rain",
          score: end.caught,
          total: end.caught + end.wrong + end.missed,
          bestStreak: end.bestStreak,
          elapsedMs: end.timeMs,
          marks: [],
          retryOnly: false,
        });
        expect(summary.extras).toEqual([
          { label: "틀림", value: `${end.wrong}방울` },
          { label: "놓침", value: `${end.missed}방울` },
          { label: "물 높이", value: `${end.water} / ${RAIN_WATER_MAX}` },
        ]);
        expect(summary.wrong).toEqual(end.log);
        expect(summary.score).toBeLessThanOrEqual(summary.total);
      }
  });

  it("요약의 틀린 것은 앞에서 8줄까지", () => {
    const log = Array.from({ length: 11 }, (_, i) => ({
      id: `drop-${i}`,
      prompt: `${i} + 1`,
      mine: "0",
      correct: String(i + 1),
      why: "",
    }));
    const summary = rainSummary({ ...rainStart(GRADE, SEED), log });
    expect(summary.wrong).toEqual(log.slice(0, 8));
  });
});
