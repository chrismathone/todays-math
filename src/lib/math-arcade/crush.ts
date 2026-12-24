import { crushItem, crushPoolItem, type CrushItem } from "./crushItems";
import { arcadeRng } from "./rng";

export const CRUSH_COLUMNS = 6;
export const CRUSH_ROWS = 9;
export const CRUSH_START_ROWS = 4;
export const CRUSH_DURATION_MS = 180_000;
export const CRUSH_DROP_MS = [
  8000, 7000, 6000, 5100, 4400, 3800, 3200,
] as const;
/**
 * 다섯 단계(원장님 2026-12-14 «난이도를 5단계로» · «난이도 올라갈수록 블럭색상 다양하게» ·
 * «색상 섞인 블록도 있어서 두세가지 색상을 같이 커버하는 블록도»).
 * 색은 3 → 4 → 4 → 5 → 6 으로 늘고, 보통부터 두 색 블록 · 아주 어려움에는 세 색 블록이 섞여 나온다.
 * 섞인 블록은 가진 색 어느 묶음에도 든다 — 색이 늘어 묶음이 어려워진 만큼 다리가 된다.
 * 쉬움은 다섯 단계 전의 «쉬움» 그대로다(네 색 · 섞임 없음 · 같은 씨앗이면 같은 판).
 */
export const CRUSH_DIFFICULTIES = {
  veryEasy: {
    label: "아주 쉬움",
    description: "세 가지 색이 아주 천천히 내려와요.",
    startRows: 3,
    dropMs: [9400, 8400, 7400, 6500, 5800, 5200, 4600],
    colors: 3,
    mixChance: 0,
    tripleShare: 0,
    manyStep: 10,
  },
  easy: {
    label: "쉬움",
    description: "네 가지 색이 천천히 내려와요.",
    startRows: 3,
    dropMs: [8700, 7700, 6700, 5800, 5100, 4500, 3900],
    colors: 4,
    mixChance: 0,
    tripleShare: 0,
    manyStep: 15,
  },
  normal: {
    label: "보통",
    description: "두 색이 섞인 블록도 나와요.",
    startRows: CRUSH_START_ROWS,
    dropMs: CRUSH_DROP_MS,
    colors: 4,
    mixChance: 0.1,
    tripleShare: 0,
    manyStep: 20,
  },
  hard: {
    label: "어려움",
    description: "다섯 가지 색이 빠르게 내려와요.",
    startRows: 5,
    dropMs: [7300, 6300, 5300, 4400, 3700, 3100, 2500],
    colors: 5,
    mixChance: 0.12,
    tripleShare: 0,
    manyStep: 25,
  },
  veryHard: {
    label: "아주 어려움",
    description: "여섯 가지 색 · 세 색 블록도 나와요.",
    startRows: 5,
    dropMs: [7000, 6000, 5000, 4200, 3500, 2900, 2400],
    colors: 6,
    mixChance: 0.15,
    tripleShare: 0.35,
    manyStep: 30,
  },
} as const;
export type CrushDifficulty = keyof typeof CRUSH_DIFFICULTIES;
export const CRUSH_LEVELS = CRUSH_DROP_MS.length;

export const CRUSH_DIFFICULTY_IDS = Object.keys(
  CRUSH_DIFFICULTIES,
) as CrushDifficulty[];

export function crushDifficulty(value: string | undefined): CrushDifficulty {
  return CRUSH_DIFFICULTY_IDS.find((id) => id === value) ?? "normal";
}

export const CRUSH_BLOCKS_PER_LEVEL = 7;
export const CRUSH_GROUP_MIN = 3;
export const CRUSH_NEIGHBOR_CHANCE = 0.7;
/**
 * 켜진 블록이 묶음을 기다리는 시간(원장님 2026-12-12 «시간 지나면 사라짐» · «20초»).
 * 이 안에 같은 색이 더 이어지지 않으면 점수 없이 사라진다 — 다른 색에 둘러싸여 영영 남는 블록이 없게.
 * 같은 색이 이어지면 그 묶음 전체를 다시 센다(`crushSubmit`). 10초로는 5초에 한 문제 푸는 학생이
 * 셋을 잇기 전에 첫 블록이 사라져 한 판 내내 못 터뜨렸다(보고서 «켜진 블록 사라짐»).
 */
export const CRUSH_LIT_MS = 20_000;
/**
 * 판이 이만큼보다 적어지면 문턱을 넘을 때까지 한 줄(열마다 하나)씩 바로 보탠다
 * (원장님 2026-12-13 «너무 빨리 하면 블록이 없어질 때까지» → «모자라면 새 줄»).
 * 정해진 낙하(7 ~ 9초에 하나)보다 빨리 깨는 학생이 다음 블록을 기다리지 않게 한다.
 * 블록이 적으면 같은 색 셋이 이어지기 어려워 켠 블록이 묶음을 못 이루고 사라진다.
 */
export const CRUSH_REFILL_BELOW = 12;
/**
 * 덤 점수 셋(원장님 2026-12-15 «콤보 · 한번에 많이 깨기 · 연쇄»). 묶음 하나의 기본 점수는 10 × 블록 수 × (블록 수 − 2).
 * - 콤보: 정답을 연달아 맞히면 맞힐 때마다 `CRUSH_COMBO_EACH` × (콤보 − 1), 열한 번째부터 100 그대로. 헛입력이면 0 부터.
 * - 한번에: 한 번에 터진 블록이 넷 · 다섯 · 여섯 … 으로 늘 때마다 `manyStep` · 2배 · 3배 … 를 더한다
 *   (넷 = 1, 다섯 = 3, 여섯 = 6, 일곱 = 10 × `manyStep`). 어려운 단계일수록 `manyStep` 이 크다.
 * - 연쇄: 터진 자리로 켜진 블록이 내려와 다시 묶음을 이뤄 터지면 그 단계의 기본 점수 × (연쇄 − 1).
 */
export const CRUSH_COMBO_EACH = 10;
export const CRUSH_COMBO_CAP = 11;

export function crushComboPoints(combo: number): number {
  return CRUSH_COMBO_EACH * Math.max(0, Math.min(combo, CRUSH_COMBO_CAP) - 1);
}

export function crushManyPoints(
  difficulty: CrushDifficulty,
  blocks: number,
): number {
  const over = Math.max(0, blocks - CRUSH_GROUP_MIN);
  return (CRUSH_DIFFICULTIES[difficulty].manyStep * over * (over + 1)) / 2;
}
/** 단계마다 앞에서부터 이만큼 쓴다(`colors`). 세 색은 빨강 · 노랑 · 파랑 — 가장 잘 갈리는 셋. */
export const CRUSH_COLORS = [
  "red",
  "yellow",
  "green",
  "blue",
  "purple",
  "teal",
] as const;
const THREE_COLORS = ["red", "yellow", "blue"] as const;

export type CrushColor = (typeof CRUSH_COLORS)[number];

export function crushPalette(
  difficulty: CrushDifficulty,
): readonly CrushColor[] {
  const { colors } = CRUSH_DIFFICULTIES[difficulty];
  return colors === 3 ? THREE_COLORS : CRUSH_COLORS.slice(0, colors);
}

export type CrushBlock = {
  readonly id: number;
  /** 첫 색. 섞인 블록이면 `also` 에 나머지 색(한두 개)이 있다. */
  readonly color: CrushColor;
  readonly also?: readonly CrushColor[];
  readonly item: CrushItem;
  readonly lit: boolean;
  /** 켠 시각(판 시작부터 ms). 켜진 블록에만 있다 — 없으면 0으로 본다. */
  readonly litAtMs?: number;
};

/** 각 열은 아래부터 위로 쌓인다. */
export type CrushBoard = readonly (readonly CrushBlock[])[];
export type CrushPosition = { column: number; row: number; block: CrushBlock };
export type CrushEndReason = "time" | "overflow";
type CrushCounts = {
  readonly score: number;
  readonly maxChain: number;
  readonly clearedBlocks: number;
  readonly clearedGroups: number;
  readonly largestGroup: number;
  readonly level: number;
  readonly misses: number;
};
export type CrushSummary = CrushCounts & { readonly reason: CrushEndReason };
export type CrushState = CrushCounts & {
  /** 틀리지 않고 연달아 맞힌 수(켜기 · 터뜨리기). 헛입력이면 0. */
  readonly combo: number;
  readonly maxCombo: number;
  readonly columns: CrushBoard;
  readonly seed: number;
  readonly grade: string;
  /** 고른 대단원의 연산대장 재료(`calcStandard.ts`). 없으면 학년 식으로 논다. */
  readonly pool?: readonly CrushItem[];
  readonly difficulty: CrushDifficulty;
  readonly nextId: number;
  readonly elapsedMs: number;
  readonly nextDropAtMs: number;
  /** 판이 이보다 적어지면 새 줄을 보탠다(`CRUSH_REFILL_BELOW` — 0 이면 보태지 않는다). */
  readonly refillBelow: number;
  readonly reason: CrushEndReason | null;
};
export type CrushResult =
  | { kind: "ignored"; state: CrushState }
  | { kind: "miss"; state: CrushState }
  | { kind: "lit"; state: CrushState; block: CrushBlock; comboBonus: number }
  | {
      kind: "burst";
      state: CrushState;
      /** 이 정답의 콤보 덤(단계 점수 밖). */
      comboBonus: number;
      stages: CrushBurstStage[];
      /** 터진 뒤 판이 모자라 바로 보탠 블록(놓인 자리 그대로). */
      refilled: CrushPosition[];
    };

export type CrushBurstStage = {
  /** Board at the start of this stage, before its groups are removed. */
  columns: CrushBoard;
  groups: CrushPosition[][];
  /** 이 단계의 점수 전부 = 기본 + 연쇄 + 한번에 + 콤보. */
  score: number;
  base: number;
  chainBonus: number;
  manyBonus: number;
};

/** 시간이 흘러 생긴 일 — 사라진 켜진 블록과, 그 자리로 내려온 블록이 만든 터짐. */
export type CrushTick = {
  state: CrushState;
  faded: CrushPosition[];
  stages: CrushBurstStage[];
  refilled: CrushPosition[];
};

export const crushFadeAtMs = (block: CrushBlock) =>
  (block.litAtMs ?? 0) + CRUSH_LIT_MS;

function neighbors(
  board: CrushBoard,
  column: number,
  row: number,
): CrushPosition[] {
  const offsets = [
    [-1, 0],
    [1, 0],
    [0, -1],
    [0, 1],
  ] as const;
  return offsets.flatMap(([dx, dy]) => {
    const block = board[column + dx]?.[row + dy];
    return block ? [{ column: column + dx, row: row + dy, block }] : [];
  });
}

export const crushColorsOf = (block: CrushBlock): readonly CrushColor[] =>
  block.also?.length ? [block.color, ...block.also] : [block.color];

const hasColor = (block: CrushBlock, color: CrushColor) =>
  block.color === color || (block.also?.includes(color) ?? false);

const shareColor = (a: CrushBlock, b: CrushBlock) =>
  crushColorsOf(a).some((color) => hasColor(b, color));

/**
 * 상하좌우로 이어진 같은 색의 켜진 블록을 색마다 묶는다. 섞인 블록은 가진 색마다 그 색 묶음에 든다 —
 * 빨강 · 파랑 블록 하나가 빨강 묶음과 파랑 묶음에 함께 들 수 있다(두 묶음이 같이 터진다).
 * 한 색만 가진 블록은 꼭 한 묶음에 든다(하나짜리 묶음 포함).
 */
export function crushGroups(board: CrushBoard): CrushPosition[][] {
  const groups: CrushPosition[][] = [];
  for (const color of CRUSH_COLORS) {
    const seen = new Set<number>();
    board.forEach((blocks, column) => {
      blocks.forEach((block, row) => {
        if (!block.lit || !hasColor(block, color) || seen.has(block.id)) return;
        const group: CrushPosition[] = [{ column, row, block }];
        seen.add(block.id);
        for (const position of group) {
          for (const next of neighbors(board, position.column, position.row)) {
            if (
              !next.block.lit ||
              !hasColor(next.block, color) ||
              seen.has(next.block.id)
            )
              continue;
            seen.add(next.block.id);
            group.push(next);
          }
        }
        groups.push(group);
      });
    });
  }
  return groups;
}

function blockRng(state: CrushState) {
  // Each block has its own stream, so ticks and inputs never consume its RNG.
  return arcadeRng(state.seed ^ Math.imul(state.nextId, 0x9e3779b9));
}

function addBlock(
  state: CrushState,
  column: number,
  rng: ReturnType<typeof blockRng>,
): CrushState {
  const pile = state.columns[column]!;
  if (pile.length === CRUSH_ROWS) return { ...state, reason: "overflow" };
  const nearby = neighbors(state.columns, column, pile.length);
  const { mixChance, tripleShare } = CRUSH_DIFFICULTIES[state.difficulty];
  const palette = crushPalette(state.difficulty);
  let color: CrushColor;
  if (nearby.length && rng.next() < CRUSH_NEIGHBOR_CHANCE) {
    // 섞인 이웃이면 그 색 가운데 하나를 잇는다. 한 색 이웃은 난수를 더 쓰지 않는다(쉬움은 옛 판 그대로).
    const colors = crushColorsOf(rng.pick(nearby).block);
    color = colors.length === 1 ? colors[0]! : rng.pick(colors);
  } else color = rng.pick(palette);
  // 섞임이 없는 단계는 난수를 더 쓰지 않는다.
  let also: CrushColor[] | undefined;
  if (mixChance > 0 && rng.next() < mixChance) {
    const size = tripleShare > 0 && rng.next() < tripleShare ? 2 : 1;
    const rest = palette.filter((other) => other !== color);
    also = [];
    while (also.length < size && rest.length)
      also.push(...rest.splice(rng.int(0, rest.length - 1), 1));
  }
  // 판에 있는 답(켜진 블록 포함)은 다시 내지 않는다 — 같은 답을 되풀이해 치는 것만으로 켜지지 않게.
  const taken = new Set(
    state.columns.flatMap((blocks) => blocks.map(({ item }) => item.answer)),
  );
  const block: CrushBlock = {
    id: state.nextId,
    color,
    ...(also ? { also } : {}),
    item:
      (state.pool && crushPoolItem(state.pool, rng, taken)) ??
      crushItem(state.grade, rng, taken),
    lit: false,
  };
  const columns = state.columns.map((blocks, i) =>
    i === column ? [...blocks, block] : blocks,
  );
  return { ...state, columns, nextId: state.nextId + 1 };
}

/** 판이 `refillBelow` 보다 적으면 넘을 때까지 한 줄씩 보탠다. 가득 찬 열은 건너뛰어 보충으로는 넘치지 않는다. */
function refill(state: CrushState): {
  state: CrushState;
  refilled: CrushPosition[];
} {
  let next = state;
  const refilled: CrushPosition[] = [];
  const size = () => next.columns.reduce((n, pile) => n + pile.length, 0);
  while (size() < next.refillBelow) {
    const open = next.columns.flatMap((pile, column) =>
      pile.length < CRUSH_ROWS ? [column] : [],
    );
    if (!open.length) break;
    for (const column of open) {
      next = addBlock(next, column, blockRng(next));
      const pile = next.columns[column]!;
      refilled.push({ column, row: pile.length - 1, block: pile.at(-1)! });
    }
  }
  return { state: next, refilled };
}

export function crushStart(
  grade: string,
  seed: number,
  difficulty: CrushDifficulty = "normal",
  pool: readonly CrushItem[] = [],
): CrushState {
  const { startRows, dropMs } = CRUSH_DIFFICULTIES[difficulty];
  let state: CrushState = {
    grade,
    ...(pool.length ? { pool } : {}),
    seed,
    difficulty,
    columns: Array.from({ length: CRUSH_COLUMNS }, () => []),
    nextId: 1,
    elapsedMs: 0,
    nextDropAtMs: dropMs[0],
    refillBelow: CRUSH_REFILL_BELOW,
    reason: null,
    score: 0,
    maxChain: 0,
    clearedBlocks: 0,
    clearedGroups: 0,
    largestGroup: 0,
    level: 1,
    misses: 0,
    combo: 0,
    maxCombo: 0,
  };
  for (let i = 0; i < CRUSH_COLUMNS * startRows; i++) {
    state = addBlock(state, i % CRUSH_COLUMNS, blockRng(state));
  }
  return state;
}

function dropInterval(state: CrushState, level = state.level): number {
  return CRUSH_DIFFICULTIES[state.difficulty].dropMs[level - 1]!;
}

/**
 * 켜진 같은 색 3개 이상 묶음을 연쇄가 멎을 때까지 터뜨리고, 집계 · 레벨 · 다음 낙하 시각을 맞춘다.
 * 섞인 블록이 두 묶음에 함께 들면 묶음마다 점수를 매기고, 터진 블록 수는 한 번만 센다.
 */
function settle(
  state: CrushState,
  board: CrushBoard,
): { state: CrushState; stages: CrushBurstStage[] } {
  let columns = board;
  const stages: CrushBurstStage[] = [];
  let score = state.score;
  let clearedBlocks = state.clearedBlocks;
  let clearedGroups = state.clearedGroups;
  let largestGroup = state.largestGroup;
  for (;;) {
    const completed = crushGroups(columns).filter(
      (group) => group.length >= CRUSH_GROUP_MIN,
    );
    if (completed.length === 0) break;
    const base = completed.reduce(
      (total, { length: size }) => total + 10 * size * (size - 2),
      0,
    );
    const cleared = new Set(completed.flat().map(({ block }) => block.id));
    const chainBonus = base * stages.length;
    const manyBonus = crushManyPoints(state.difficulty, cleared.size);
    const stageScore = base + chainBonus + manyBonus;
    stages.push({
      columns,
      groups: completed,
      score: stageScore,
      base,
      chainBonus,
      manyBonus,
    });
    score += stageScore;
    clearedBlocks += cleared.size;
    clearedGroups += completed.length;
    largestGroup = Math.max(
      largestGroup,
      ...completed.map((group) => group.length),
    );
    columns = columns.map((pile) => pile.filter(({ id }) => !cleared.has(id)));
  }

  if (!stages.length) return { state: { ...state, columns }, stages };
  const level = Math.min(
    CRUSH_LEVELS,
    1 + Math.floor(clearedBlocks / CRUSH_BLOCKS_PER_LEVEL),
  );
  const nextDropAtMs =
    level === state.level
      ? state.nextDropAtMs
      : Math.min(
          state.nextDropAtMs,
          state.elapsedMs + dropInterval(state, level),
        );
  return {
    stages,
    state: {
      ...state,
      columns,
      score,
      maxChain: Math.max(state.maxChain, stages.length),
      clearedBlocks,
      clearedGroups,
      largestGroup,
      level,
      nextDropAtMs,
    },
  };
}

function nextFadeAtMs(board: CrushBoard): number {
  let at = Infinity;
  for (const pile of board)
    for (const block of pile)
      if (block.lit) at = Math.min(at, crushFadeAtMs(block));
  return at;
}

/**
 * elapsedMs is the round's absolute elapsed time. Drops and fading lit blocks happen in time order;
 * a fade wins a tie with a drop, and expiration wins a tie with both.
 */
export function crushTick(state: CrushState, elapsedMs: number): CrushTick {
  if (
    state.reason ||
    elapsedMs <= state.elapsedMs ||
    !Number.isFinite(elapsedMs)
  )
    return { state, faded: [], stages: [], refilled: [] };
  const until = Math.min(elapsedMs, CRUSH_DURATION_MS);
  const faded: CrushPosition[] = [];
  const stages: CrushBurstStage[] = [];
  const refilled: CrushPosition[] = [];
  let next = state;
  for (;;) {
    const fadeAt = nextFadeAtMs(next.columns);
    const at = Math.min(fadeAt, next.nextDropAtMs);
    if (at > until || at >= CRUSH_DURATION_MS) break;
    if (fadeAt <= next.nextDropAtMs) {
      const gone = new Set<number>();
      next.columns.forEach((pile, column) =>
        pile.forEach((block, row) => {
          if (!block.lit || crushFadeAtMs(block) > at) return;
          gone.add(block.id);
          faded.push({ column, row, block });
        }),
      );
      const settled = settle(
        { ...next, elapsedMs: at },
        next.columns.map((pile) => pile.filter(({ id }) => !gone.has(id))),
      );
      stages.push(...settled.stages);
      const filled = refill(settled.state);
      refilled.push(...filled.refilled);
      next = filled.state;
      continue;
    }
    const rng = blockRng(next);
    next = addBlock(
      { ...next, elapsedMs: at },
      rng.int(0, CRUSH_COLUMNS - 1),
      rng,
    );
    if (next.reason) return { state: next, faded, stages, refilled };
    next = { ...next, nextDropAtMs: at + dropInterval(next) };
  }
  return {
    state: {
      ...next,
      elapsedMs: until,
      reason: until === CRUSH_DURATION_MS ? "time" : null,
    },
    faded,
    stages,
    refilled,
  };
}

export function crushAdvance(state: CrushState, elapsedMs: number): CrushState {
  return crushTick(state, elapsedMs).state;
}

export function normalizeCrushAnswer(raw: string): number | null {
  const digits = "０１２３４５６７８９";
  const value = raw
    .trim()
    .replace(/[０-９]/g, (digit) => String(digits.indexOf(digit)))
    .replace(/^[−－]/, "-");
  if (!/^[+-]?(?:\d+(?:\.\d+)?|\.\d+)$/.test(value)) return null;
  const number = Number(value);
  return Math.abs(number) <= Number.MAX_SAFE_INTEGER ? number + 0 : null;
}

function answerPosition(
  board: CrushBoard,
  answer: number,
): CrushPosition | undefined {
  let lowest: CrushPosition | undefined;
  for (let row = 0; row < CRUSH_ROWS; row++) {
    for (let column = 0; column < CRUSH_COLUMNS; column++) {
      const block = board[column]?.[row];
      if (!block || block.lit || block.item.answer !== answer) continue;
      const position = { column, row, block };
      if (
        neighbors(board, column, row).some(
          ({ block: adjacent }) => adjacent.lit && shareColor(adjacent, block),
        )
      ) {
        return position;
      }
      lowest ??= position;
    }
  }
  return lowest;
}

export function crushSubmit(state: CrushState, raw: string): CrushResult {
  if (state.reason || !raw.trim()) return { kind: "ignored", state };
  const answer = normalizeCrushAnswer(raw);
  const target =
    answer === null ? undefined : answerPosition(state.columns, answer);
  if (!target) {
    // 헛입력은 블록 하나를 더 떨어뜨린다(원장님 2026-12-12). 정해진 낙하 시각은 그대로다.
    const rng = blockRng(state);
    return {
      kind: "miss",
      state: addBlock(
        { ...state, misses: state.misses + 1, combo: 0 },
        rng.int(0, CRUSH_COLUMNS - 1),
        rng,
      ),
    };
  }

  const block = { ...target.block, lit: true, litAtMs: state.elapsedMs };
  const lit = state.columns.map((pile, column) =>
    column === target.column
      ? pile.map((cell) => (cell.id === block.id ? block : cell))
      : pile,
  );
  // 같은 색으로 이어진 켜진 묶음이 자랐다 — 묶음 전체의 기다림을 새로 센다.
  // 묶음을 키워 가는 학생은 기다리게 하고, 더 자랄 수 없는 블록만 시간이 지나 사라진다.
  // 섞인 블록이면 그 블록이 든 묶음(색마다 하나)을 모두 새로 센다.
  const grown = new Set(
    crushGroups(lit)
      .filter((group) => group.some((cell) => cell.block.id === block.id))
      .flat()
      .map((cell) => cell.block.id),
  );
  const columns = lit.map((pile) =>
    pile.map((cell) =>
      grown.has(cell.id) && cell.litAtMs !== state.elapsedMs
        ? { ...cell, litAtMs: state.elapsedMs }
        : cell,
    ),
  );
  const combo = state.combo + 1;
  const comboBonus = crushComboPoints(combo);
  const settled = settle(
    {
      ...state,
      combo,
      maxCombo: Math.max(state.maxCombo, combo),
      score: state.score + comboBonus,
    },
    columns,
  );
  if (!settled.stages.length)
    return { kind: "lit", block, comboBonus, state: settled.state };
  const filled = refill(settled.state);
  return {
    kind: "burst",
    comboBonus,
    stages: settled.stages,
    state: filled.state,
    refilled: filled.refilled,
  };
}

export function crushSummary(state: CrushState): CrushSummary | null {
  const {
    reason,
    score,
    maxChain,
    clearedBlocks,
    clearedGroups,
    largestGroup,
    level,
    misses,
  } = state;
  return reason
    ? {
        reason,
        score,
        maxChain,
        clearedBlocks,
        clearedGroups,
        largestGroup,
        level,
        misses,
      }
    : null;
}
