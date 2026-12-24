import { rainItem, rainItemOf, rainNumber, type RainItem } from "./rainItems";
import { arcadeRng, type ArcadeRng } from "./rng";
import type { ArcadeSummary, ArcadeWrongItem } from "./types";

/**
 * 연산 산성비(D) — 한 판의 상태 기계 (Wire · Hi-fi · 합의 2026-12-11).
 *
 * 60초 동안 짧은 계산식이 적힌 방울이 내려온다. **가장 아래 방울**이 과녁이고 그 답을 보기 넷에서 고른다.
 * 맞히면 방울이 사라진다. 틀리면 답을 보여 준 뒤 사라지고 물이 한 칸 오른다. 물에 닿아도(놓침) 한 칸 오른다.
 * 물이 다섯 칸이 되거나 60초가 지나면 끝난다.
 *
 * 여기는 계산뿐이다(화면은 따로). 상태는 평범한 값이라 그대로 직렬화되고, 난수를 품지 않는다 —
 * n번째 방울은 씨앗과 차례만으로 정해진다. 그래서 같은 씨앗이면 학생이 어떻게 풀든 같은 방울이 같은 차례로 온다.
 * 시계(`Date.now`)도 읽지 않는다 — 시간은 화면이 `rainTick` 으로 넣어 준다.
 */
import {
  normalizeRainAnswer,
  type RainDifficulty,
  type RainMode,
} from "./rainInput";

export const RAIN_SECONDS = 60;
export const RAIN_WATER_MAX = 5;

const rainWaterStepPct = (water: number) => 6 + Math.max(0, water) * 9;

/** 마지막 한 칸의 높이. 판 전체가 차오르기 전 기준으로 끝 선을 그린다. */
export const RAIN_END_LINE_PCT = rainWaterStepPct(RAIN_WATER_MAX);

/**
 * 들판에 그리는 물 높이(%) — 칸마다 9%씩 오르고, 다섯째 칸(끝)에서 들판을 다 채운다.
 *
 * 원장님 12-11 «물이 다 차면 게임오버 — 0/5 면 5번만에 물이 다 차야» · «가득 차면 마지막 방울은 바로 잠긴다 — 더 스마트하게»
 * → «마지막에 꽉 차오름». 칸마다 1/5 씩 오르면 네 칸째에 방울이 떨어질 하늘이 판의 1/5 도 안 남는다(폰에서는 방울 높이보다 좁다).
 * 그래서 네 칸까지는 1/10 남짓씩만 오르고(네 칸째 42%), 다섯째에 들판 꼭대기까지 차오르며 끝난다.
 */
export function rainWaterPct(water: number): number {
  if (water >= RAIN_WATER_MAX) return 100;
  return rainWaterStepPct(water);
}

type Curve = { start: number; step: number; min: number };
type Flow = {
  firstDropMs: number;
  openingDrops: number;
  maxDrops: number;
  gapMs: Curve;
  fallMs: Curve;
};

/**
 * 흐름의 수 — 재서 정한 값이 아니다(어림). 학생이 실제로 해 본 기록이 쌓이면 다시 잡는다.
 *  - 첫 방울은 시작하고 0.6초 뒤.
 *  - 방울 사이는 3.4초에서 시작해 방울마다 0.06초씩 줄어 2.2초까지(식 하나가 2 ~ 4초짜리라 그 아래로는 안 간다).
 *  - 내려오는 시간은 11초에서 시작해 방울마다 0.15초씩 줄어 7.5초까지.
 *  - 가로 자리는 네 길 가운데 하나. 시간은 `sliceMs` 씩 끊어 흘린다.
 */
export const RAIN_DIFFICULTY_FLOW = {
  easy: {
    firstDropMs: 0,
    openingDrops: 1,
    maxDrops: 2,
    gapMs: { start: 5000, step: 65, min: 3700 },
    fallMs: { start: 14500, step: 105, min: 12500 },
  },
  normal: {
    firstDropMs: 600,
    openingDrops: 1,
    maxDrops: 4,
    gapMs: { start: 3400, step: 60, min: 2200 },
    fallMs: { start: 11000, step: 150, min: 7500 },
  },
  hard: {
    firstDropMs: 0,
    openingDrops: 2,
    maxDrops: 5,
    gapMs: { start: 2350, step: 45, min: 1950 },
    fallMs: { start: 10100, step: 130, min: 6800 },
  },
} as const satisfies Record<RainDifficulty, Flow>;

export const RAIN_FLOW = {
  ...RAIN_DIFFICULTY_FLOW.normal,
  lanes: [0.125, 0.375, 0.625, 0.875],
  sliceMs: 50,
} as const;
export const RAIN_MAX_DROPS = RAIN_FLOW.maxDrops;

export type RainDrop = {
  /** 내려온 차례(0부터). */
  id: number;
  item: RainItem;
  /** 가로 자리 0 ~ 1(화면이 들판 가운데 길 안에서 쓴다). */
  x: number;
  /** 0 = 위, 1 = 물. */
  y: number;
  /** 위에서 물까지 내려오는 데 걸리는 시간. */
  fallMs: number;
};

export type RainFlash = {
  dropId: number;
  kind: "right" | "wrong" | "missed";
  text: string;
  answer: number;
  /** 그 일이 난 때(`timeMs`). */
  atMs: number;
};

/** 단원 재료 — 연산대장의 짧은 식(정수 답만). */
export type RainPool = readonly {
  text: string;
  answer: number;
  kind: string;
}[];

export type RainState = {
  grade: string;
  /** 있으면 학년 식 대신 이 재료에서 뽑는다. */
  pool?: RainPool;
  seed: number;
  difficulty?: RainDifficulty;
  timeMs: number;
  /** 화면의 방울 — 내려온 차례대로(앞의 것이 더 아래). */
  drops: RainDrop[];
  /** 지금까지 낸 방울 수 — 다음 방울의 차례이자 id. */
  spawned: number;
  nextSpawnMs: number;
  water: number;
  caught: number;
  wrong: number;
  missed: number;
  /** 직접 입력에서 방울과 맞지 않았던 제출은 방울 기록과 별도로 센다. */
  input?: { unmatched: number; lastUnmatchedMs: number | null };
  streak: number;
  bestStreak: number;
  /**
   * 방금 일 — 화면이 잠깐 보여 준다. 여기서는 지우지 않는다(다음 일이 덮어쓴다):
   * «잠깐»이 얼마인지는 화면이 `timeMs − atMs` 로 정한다.
   */
  flash: RainFlash | null;
  /** 틀림 · 놓침 — 난 차례대로. */
  log: ArcadeWrongItem[];
  phase: "playing" | "over";
};

const END_MS = RAIN_SECONDS * 1000;
/** n번째 방울의 씨앗은 `seed + n × 7919`. */
const SEED_STRIDE = 7919;
const LANE_INDEXES = RAIN_FLOW.lanes.map((_, i) => i);
/** 글이 겹칠 때 다시 뽑는 횟수의 끝 — 종류가 셋 넘게 있어 한두 번이면 된다. 끝없이 돌지 않게만 둔다. */
const REDRAW_LIMIT = 8;
/**
 * y 가 이만큼이면 물에 닿았다 — 조각마다 더해 온 소수의 오차(1e−13 쯤)보다 넉넉히 크고 한 조각의 걸음(0.004 쯤)보다
 * 훨씬 작다. 이 틈이 없으면 «딱 내려오는 시간이 지난 때»의 방울이 0.9999999999999 로 한 조각 더 떠 있다.
 */
const LANDED = 1 - 1e-9;

const eased = (curve: Curve, n: number) =>
  Math.max(curve.min, curve.start - curve.step * n);

type Source = Pick<RainState, "grade" | "pool">;
function drawItem({ grade, pool }: Source, rng: ArcadeRng): RainItem {
  if (!pool?.length) return rainItem(grade, rng);
  // 유형을 먼저 고르게 뽑는다 — 식이 많은 유형만 내려오지 않게
  const kind = rng.pick([...new Set(pool.map((item) => item.kind))]);
  return rainItemOf(rng.pick(pool.filter((item) => item.kind === kind)), rng);
}

/**
 * n번째 방울의 식과 길 — `arcadeRng(seed + n × 7919)` 하나로 만든다.
 * 식을 먼저 뽑는다. 화면에 함께 떠 있을 수 있는 앞 방울(`recent`)과 글이 같으면 같은 난수에서 다시 뽑는다
 * — 같은 식 둘이 나란히 내려오면 고장처럼 보인다. 길은 바로 앞 방울과 다른 길 가운데 하나.
 */
function makeDrop(
  source: Source,
  seed: number,
  n: number,
  recent: readonly string[],
  previousLane: number,
): { item: RainItem; lane: number } {
  const rng = arcadeRng(seed + n * SEED_STRIDE);
  let item = drawItem(source, rng);
  for (
    let tries = 0;
    tries < REDRAW_LIMIT && recent.includes(item.text);
    tries++
  )
    item = drawItem(source, rng);
  const lane = rng.pick(LANE_INDEXES.filter((i) => i !== previousLane));
  return { item, lane };
}

/**
 * `index` 번째 방울 — 앞 방울의 글과 길에 기대므로 0번부터 다시 지어 온다(한 판에 스무 남짓 · 방울이 날 때만).
 * 상태에 «앞 방울의 길»을 두지 않으려는 값이다: 방울 차례가 씨앗만의 함수라야 학생이 어떻게 풀든 같은 판이 된다.
 */
function dropAt(source: Source, seed: number, index: number, flow: Flow) {
  let made = makeDrop(source, seed, 0, [], -1);
  const texts = [made.item.text];
  for (let n = 1; n <= index; n++) {
    const recent = texts.slice(-(flow.maxDrops - 1));
    made = makeDrop(source, seed, n, recent, made.lane);
    texts.push(made.item.text);
  }
  return made;
}

function spawnDrop(
  source: Source,
  seed: number,
  id: number,
  flow: Flow,
  ageMs: number,
): RainDrop {
  const { item, lane } = dropAt(source, seed, id, flow);
  const fallMs = eased(flow.fallMs, id);
  // 어려움은 동시에 나오는 두 방울을 좌우로 띄우고 이후에도 두 길을 번갈아 쓴다.
  const x =
    flow === RAIN_DIFFICULTY_FLOW.hard
      ? id % 2
        ? 0.82
        : 0.18
      : RAIN_FLOW.lanes[lane];
  return { id, item, x, y: ageMs / fallMs, fallMs };
}

export function rainStart(
  grade: string,
  seed: number,
  mode: RainMode = "choice",
  difficulty: RainDifficulty = "normal",
  pool: RainPool = [],
): RainState {
  const source: Source = pool.length ? { grade, pool } : { grade };
  const flow = RAIN_DIFFICULTY_FLOW[difficulty];
  const opening = flow.firstDropMs === 0 ? flow.openingDrops : 0;
  return {
    ...source,
    seed,
    ...(difficulty === "normal" ? {} : { difficulty }),
    timeMs: 0,
    drops: Array.from({ length: opening }, (_, id) =>
      spawnDrop(source, seed, id, flow, 0),
    ),
    spawned: opening,
    nextSpawnMs: opening ? flow.gapMs.start : flow.firstDropMs,
    water: 0,
    caught: 0,
    wrong: 0,
    missed: 0,
    ...(mode === "input"
      ? { input: { unmatched: 0, lastUnmatchedMs: null } }
      : {}),
    streak: 0,
    bestStreak: 0,
    flash: null,
    log: [],
    phase: "playing",
  };
}

/** 한 조각(`sliceMs` 이하)만큼 흘린다: 내려옴 → 놓침 → 끝 → 새 방울. */
function advance(s: RainState, stepMs: number): RainState {
  const flow = RAIN_DIFFICULTY_FLOW[s.difficulty ?? "normal"];
  // 시간은 60초에서 멈춘다 — 마지막 조각은 남은 만큼만 간다
  const timeMs = Math.min(END_MS, s.timeMs + stepMs);
  const dt = timeMs - s.timeMs;

  let { water, missed, streak, flash, log } = s;
  const drops: RainDrop[] = [];
  for (const drop of s.drops) {
    const y = drop.y + dt / drop.fallMs;
    // 물이 다 찼으면 그 뒤의 방울은 세지 않는다(한 조각에 둘이 닿아도 물은 다섯 칸에서 멈춘다)
    if (y < LANDED || water >= RAIN_WATER_MAX) {
      drops.push({ ...drop, y: Math.min(1, y) });
      continue;
    }
    water += 1;
    missed += 1;
    streak = 0;
    flash = {
      dropId: drop.id,
      kind: "missed",
      text: drop.item.text,
      answer: drop.item.answer,
      atMs: timeMs,
    };
    log = [
      ...log,
      {
        id: `drop-${drop.id}`,
        prompt: drop.item.text,
        mine: "놓침",
        correct: rainNumber(drop.item.answer),
        why: "",
      },
    ];
  }

  const over = water >= RAIN_WATER_MAX || timeMs >= END_MS;
  let { spawned, nextSpawnMs } = s;
  if (!over && timeMs >= nextSpawnMs && drops.length < flow.maxDrops) {
    // 때가 이 조각 안에 있었으면 그때 태어난 것으로 친다 — 그래야 화면이 시간을 어떻게 끊어 줘도(16ms · 400ms)
    // 방울이 같은 때에 같은 자리에 있고, 다음 방울의 때가 프레임만큼 밀리지 않는다.
    // 조각이 시작하기 전부터 밀려 있었으면(화면이 꽉 차 있었다) 지금 맨 위에서 태어난다.
    const bornMs = nextSpawnMs > s.timeMs ? nextSpawnMs : timeMs;
    drops.push(spawnDrop(s, s.seed, spawned, flow, timeMs - bornMs));
    // 다음 방울은 이 방울이 태어난 때에서 잰다 — 밀린 차례를 한꺼번에 쏟지 않는다
    nextSpawnMs = bornMs + eased(flow.gapMs, spawned);
    spawned += 1;
  }

  return {
    ...s,
    timeMs,
    drops,
    spawned,
    nextSpawnMs,
    water,
    missed,
    streak,
    flash,
    log,
    phase: over ? "over" : "playing",
  };
}

/**
 * 시간이 간다 — 방울이 내려오고, 물에 닿은 것을 세고, 새 방울을 내고, 끝을 가린다.
 * 큰 dt 가 와도(탭을 떠났다 돌아옴) 방울을 건너뛰지 않게 안에서 `sliceMs` 씩 나눠 돈다.
 * 끝난 판 · 가지 않는 시간(0 · 음수 · NaN)은 받은 상태 그대로 돌려준다.
 */
export function rainTick(state: RainState, dtMs: number): RainState {
  let s = state;
  let left = dtMs;
  while (left > 0 && s.phase === "playing") {
    const step = Math.min(RAIN_FLOW.sliceMs, left);
    s = advance(s, step);
    left -= step;
  }
  return s;
}

/** 과녁 — y 가 가장 큰(가장 아래) 방울. 같으면 먼저 내려온 것. */
export function rainTarget(state: RainState): RainDrop | null {
  return lowestDrop(state.drops);
}

function lowestDrop(drops: readonly RainDrop[]): RainDrop | null {
  let target: RainDrop | null = null;
  for (const drop of drops)
    if (
      target === null ||
      drop.y > target.y ||
      (drop.y === target.y && drop.id < target.id)
    )
      target = drop;
  return target;
}

/**
 * 과녁의 보기 번호(0 ~ 3)를 고른다. 맞히면 방울이 사라지고, 틀리면 답을 `flash` 에 실은 채 사라지며 물이 한 칸 오른다.
 * 끝난 판 · 과녁이 없을 때 · 번호가 0 ~ 3 밖일 때는 받은 상태 그대로 돌려준다.
 */
export function rainAnswer(state: RainState, choiceIndex: number): RainState {
  if (state.phase !== "playing" || state.input) return state;
  const target = rainTarget(state);
  if (target === null) return state;
  const { item } = target;
  // 0 ~ 3 밖의 번호(음수 · 4 이상 · 소수 · NaN)는 보기가 없다
  const picked = item.choices[choiceIndex];
  if (picked === undefined) return state;
  if (choiceIndex === item.answerIndex) return catchDrop(state, target);

  const drops = state.drops.filter((drop) => drop !== target);
  const said = {
    dropId: target.id,
    text: item.text,
    answer: item.answer,
    atMs: state.timeMs,
  };
  const water = state.water + 1;
  return {
    ...state,
    drops,
    wrong: state.wrong + 1,
    water,
    streak: 0,
    flash: { ...said, kind: "wrong" },
    log: [
      ...state.log,
      {
        id: `drop-${target.id}`,
        prompt: item.text,
        // 방울의 글과 같은 부호로 적는다 — 음수는 − (U+2212)
        mine: rainNumber(picked),
        correct: rainNumber(item.answer),
        why: "",
      },
    ],
    phase: water >= RAIN_WATER_MAX ? "over" : "playing",
  };
}

function catchDrop(state: RainState, drop: RainDrop): RainState {
  const streak = state.streak + 1;
  return {
    ...state,
    drops: state.drops.filter((item) => item !== drop),
    caught: state.caught + 1,
    streak,
    bestStreak: Math.max(state.bestStreak, streak),
    flash: {
      kind: "right",
      dropId: drop.id,
      text: drop.item.text,
      answer: drop.item.answer,
      atMs: state.timeMs,
    },
  };
}

/** 입력과 일치하는 답 가운데 가장 아래의 방울 하나만 잡는다. */
export function rainInputAnswer(state: RainState, raw: string): RainState {
  if (state.phase !== "playing" || !state.input || !raw.trim()) return state;
  const answer = normalizeRainAnswer(raw);
  const drop = lowestDrop(
    state.drops.filter((item) => item.item.answer === answer),
  );
  if (drop) return catchDrop(state, drop);
  return {
    ...state,
    streak: 0,
    flash: null,
    input: {
      unmatched: state.input.unmatched + 1,
      lastUnmatchedMs: state.timeMs,
    },
  };
}

/** 남은 시간. */
export function rainRemainingMs(state: RainState): number {
  return Math.max(0, END_MS - state.timeMs);
}

/**
 * 그 방울이 물에 닿기까지 — «움직임 줄이기» 화면이 숫자로 보여 준다.
 * 정수 ms 로 맞춘다: 3000.0000001 이 화면에서 «4초»로 올림되지 않게.
 */
export function rainDropRemainingMs(drop: RainDrop): number {
  return Math.max(0, Math.round((1 - drop.y) * drop.fallMs));
}

/** 한 판 끝 — 다섯 게임이 같은 꼴로 낸다. 방울이 많아 눈금 줄(`marks`)은 비운다. */
export function rainSummary(state: RainState): ArcadeSummary {
  return {
    game: "rain",
    score: state.caught,
    total: state.caught + state.wrong + state.missed,
    bestStreak: state.bestStreak,
    elapsedMs: state.timeMs,
    marks: [],
    wrong: state.log.slice(0, 8),
    extras: [
      state.input
        ? { label: "헛입력", value: `${state.input.unmatched}번` }
        : { label: "틀림", value: `${state.wrong}방울` },
      { label: "놓침", value: `${state.missed}방울` },
      { label: "물 높이", value: `${state.water} / ${RAIN_WATER_MAX}` },
    ],
    retryOnly: false,
  };
}
