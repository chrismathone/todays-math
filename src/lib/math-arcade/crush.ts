import { crushItem, type CrushItem } from "./crushItems";
import { arcadeRng } from "./rng";

export const CRUSH_COLUMNS = 6;
export const CRUSH_ROWS = 9;
export const CRUSH_START_ROWS = 4;
export const CRUSH_DURATION_MS = 180_000;
export const CRUSH_DROP_MS = [
  8000, 7000, 6000, 5100, 4400, 3800, 3200,
] as const;
export const CRUSH_DIFFICULTIES = {
  easy: {
    label: "쉬움",
    description: "블록이 적고 천천히 내려와요.",
    startRows: 3,
    dropMs: [8700, 7700, 6700, 5800, 5100, 4500, 3900],
  },
  normal: {
    label: "보통",
    description: "네 줄에서 시작해요.",
    startRows: CRUSH_START_ROWS,
    dropMs: CRUSH_DROP_MS,
  },
  hard: {
    label: "어려움",
    description: "블록이 많고 빠르게 내려와요.",
    startRows: 5,
    dropMs: [7300, 6300, 5300, 4400, 3700, 3100, 2500],
  },
} as const;
export type CrushDifficulty = keyof typeof CRUSH_DIFFICULTIES;
export const CRUSH_LEVELS = CRUSH_DROP_MS.length;

export function crushDifficulty(value: string | undefined): CrushDifficulty {
  return value === "easy" || value === "hard" ? value : "normal";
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
const COLORS = ["red", "yellow", "green", "blue"] as const;

export type CrushColor = (typeof COLORS)[number];
export type CrushBlock = {
  readonly id: number;
  readonly color: CrushColor;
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
  readonly columns: CrushBoard;
  readonly seed: number;
  readonly grade: string;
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
  | { kind: "lit"; state: CrushState; block: CrushBlock }
  | {
      kind: "burst";
      state: CrushState;
      stages: CrushBurstStage[];
      /** 터진 뒤 판이 모자라 바로 보탠 블록(놓인 자리 그대로). */
      refilled: CrushPosition[];
    };

export type CrushBurstStage = {
  /** Board at the start of this stage, before its groups are removed. */
  columns: CrushBoard;
  groups: CrushPosition[][];
  score: number;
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

/** 상하좌우로 이어진 같은 색의 켜진 블록만 묶는다. */
export function crushGroups(board: CrushBoard): CrushPosition[][] {
  const groups: CrushPosition[][] = [];
  const seen = new Set<number>();
  board.forEach((blocks, column) => {
    blocks.forEach((block, row) => {
      if (!block.lit || seen.has(block.id)) return;
      const group: CrushPosition[] = [{ column, row, block }];
      seen.add(block.id);
      for (const position of group) {
        for (const next of neighbors(board, position.column, position.row)) {
          if (
            !next.block.lit ||
            next.block.color !== block.color ||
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
  const color =
    nearby.length && rng.next() < CRUSH_NEIGHBOR_CHANCE
      ? rng.pick(nearby).block.color
      : rng.pick(COLORS);
  // 판에 있는 답(켜진 블록 포함)은 다시 내지 않는다 — 같은 답을 되풀이해 치는 것만으로 켜지지 않게.
  const taken = new Set(
    state.columns.flatMap((blocks) => blocks.map(({ item }) => item.answer)),
  );
  const block = {
    id: state.nextId,
    color,
    item: crushItem(state.grade, rng, taken),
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
): CrushState {
  const { startRows, dropMs } = CRUSH_DIFFICULTIES[difficulty];
  let state: CrushState = {
    grade,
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
  };
  for (let i = 0; i < CRUSH_COLUMNS * startRows; i++) {
    state = addBlock(state, i % CRUSH_COLUMNS, blockRng(state));
  }
  return state;
}

function dropInterval(state: CrushState, level = state.level): number {
  return CRUSH_DIFFICULTIES[state.difficulty].dropMs[level - 1]!;
}

/** 켜진 같은 색 3개 이상 묶음을 연쇄가 멎을 때까지 터뜨리고, 집계 · 레벨 · 다음 낙하 시각을 맞춘다. */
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
    const multiplier = stages.length + 1;
    const stageScore = completed.reduce(
      (total, { length: size }) => total + 10 * size * (size - 2) * multiplier,
      0,
    );
    stages.push({ columns, groups: completed, score: stageScore });
    const cleared = new Set(completed.flat().map(({ block }) => block.id));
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
  if (!/^[+-]?\d+$/.test(value)) return null;
  const number = Number(value);
  return Number.isSafeInteger(number) ? number + 0 : null;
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
          ({ block: adjacent }) =>
            adjacent.lit && adjacent.color === block.color,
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
        { ...state, misses: state.misses + 1 },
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
  const grown = new Set(
    crushGroups(lit)
      .find((group) => group.some((cell) => cell.block.id === block.id))
      ?.map((cell) => cell.block.id),
  );
  const columns = lit.map((pile) =>
    pile.map((cell) =>
      grown.has(cell.id) && cell.litAtMs !== state.elapsedMs
        ? { ...cell, litAtMs: state.elapsedMs }
        : cell,
    ),
  );
  const settled = settle(state, columns);
  if (!settled.stages.length)
    return { kind: "lit", block, state: settled.state };
  const filled = refill(settled.state);
  return {
    kind: "burst",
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
