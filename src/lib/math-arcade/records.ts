import type { ArcadeGameId, ArcadeSummary } from "./types";
import type { BoardDifficulty } from "./board";
import { CRUSH_LEVELS, type CrushDifficulty, type CrushSummary } from "./crush";

/**
 * 학습실의 «내 기록» — 그 브라우저에만 둔다(§8.27 «실제로 논 내 기록만» · 학생 공개 · DB 저장은 뒤의 일).
 *
 * - 같은 조건끼리만 견준다: A · B 는 대단원 열쇠, D 는 학년, E 는 한 벌, C(복습판 뒤집기) · F(계산 블록 깨기)는 학년 × 난이도(열쇠는 부르는 쪽이 정한다).
 * - 견주는 값은 **첫 답으로 맞힌 수**다(합의: 결과 수 · 눈금 · 최장 연속은 같은 판의 첫 답에서). 계산 블록 깨기는 묶음 · 연쇄 점수.
 * - 규칙이 바뀌어 옛 기록과 견줄 수 없는 게임은 열쇠의 판 번호를 올린다(복습판 · 블록 깨기 v2 — 2026-12-11 빙고 · 연쇄 · 블록 깨기 v3 — 2026-12-14 다섯 단계 · 섞인 블록).
 * - 처음 논 판에는 «지난 판» · «내 최고»가 없다 — 지어낸 기록을 보이지 않는다(codex 1차 ⑤). 계산 블록 깨기도 같다.
 * - 틀린 것만 다시 한 판은 넣지 않는다 — 세 문장만 다시 푼 «3 / 3»이 «9 / 10»을 덮으면 안 된다.
 * - 저장소가 막혀 있어도(사생활 보호 창 등) 한 판 끝은 선다 — 기록만 빠진다.
 */
export type ArcadeRecordStore = Pick<Storage, "getItem" | "setItem">;

export type ArcadeScore = { score: number; total: number };
export type ArcadeRecord<Snapshot = ArcadeScore> = {
  best: Snapshot;
  last: Snapshot;
};

/** 블록 깨기 v3 — 2026-12-14 다섯 단계 · 단계별 색 수 · 섞인 블록(같은 이름의 «보통» · «어려움»도 규칙이 바뀌었다). */
const ARCADE_RECORD_VERSION: Partial<Record<ArcadeGameId, string>> = {
  board: "v2",
  crush: "v3",
};

export const arcadeRecordKey = (game: ArcadeGameId, condition: string) =>
  `math-arcade:${ARCADE_RECORD_VERSION[game] ?? "v1"}:${game}:${condition}`;

export const boardRecordCondition = (
  grade: string,
  difficulty: BoardDifficulty,
) => `${grade}::${difficulty}`;

export const crushRecordCondition = (
  grade: string,
  difficulty: CrushDifficulty,
) => `${grade}::${difficulty}`;

const isScore = (value: unknown): value is ArcadeScore =>
  typeof value === "object" &&
  value !== null &&
  Number.isInteger((value as ArcadeScore).score) &&
  Number.isInteger((value as ArcadeScore).total);

function isCrushSummary(value: unknown): value is CrushSummary {
  if (typeof value !== "object" || value === null) return false;
  const {
    score,
    maxChain,
    clearedBlocks,
    clearedGroups,
    largestGroup,
    level,
    misses,
    reason,
  } = value as CrushSummary;
  return (
    [
      score,
      maxChain,
      clearedBlocks,
      clearedGroups,
      largestGroup,
      level,
      misses,
    ].every((count) => Number.isSafeInteger(count) && count >= 0) &&
    level >= 1 &&
    level <= CRUSH_LEVELS &&
    (reason === "time" || reason === "overflow")
  );
}

function readRecord<Snapshot>(
  store: ArcadeRecordStore | null,
  key: string,
  accepts: (value: unknown) => value is Snapshot,
): ArcadeRecord<Snapshot> | null {
  if (!store) return null;
  try {
    const raw = store.getItem(key);
    if (!raw) return null;
    const value: unknown = JSON.parse(raw);
    if (typeof value !== "object" || value === null) return null;
    const { best, last } = value as ArcadeRecord<unknown>;
    return accepts(best) && accepts(last) ? { best, last } : null;
  } catch {
    return null;
  }
}

export function readArcadeRecord(
  store: ArcadeRecordStore | null,
  game: ArcadeSummary["game"],
  condition: string,
): ArcadeRecord | null {
  return readRecord(store, arcadeRecordKey(game, condition), isScore);
}

export function readCrushRecord(
  store: ArcadeRecordStore | null,
  condition: string,
) {
  return readRecord(store, arcadeRecordKey("crush", condition), isCrushSummary);
}

export type ArcadeSaveResult<Snapshot = ArcadeScore> = {
  /** 이 판이 기록에 들어갔는가 */
  saved: boolean;
  /** 이 판 앞의 «지난 판» */
  previous: Snapshot | null;
  /** 이 판 앞의 «내 최고» */
  bestBefore: Snapshot | null;
  /** 이 판을 넣은 뒤의 기록(넣지 못했으면 앞의 기록) */
  record: ArcadeRecord<Snapshot> | null;
};

function saveRecord<Snapshot>(
  store: ArcadeRecordStore | null,
  key: string,
  before: ArcadeRecord<Snapshot> | null,
  now: Snapshot,
  valueOf: (snapshot: Snapshot) => number,
): ArcadeSaveResult<Snapshot> {
  const previous = before ? before.last : null;
  const bestBefore = before ? before.best : null;
  if (!store) return { saved: false, previous, bestBefore, record: before };
  const record = {
    best: !bestBefore || valueOf(now) > valueOf(bestBefore) ? now : bestBefore,
    last: now,
  };
  try {
    store.setItem(key, JSON.stringify(record));
    return { saved: true, previous, bestBefore, record };
  } catch {
    return { saved: false, previous, bestBefore, record: before };
  }
}

export function saveArcadeRound(
  store: ArcadeRecordStore | null,
  condition: string,
  summary: ArcadeSummary,
): ArcadeSaveResult {
  return saveRecord(
    summary.retryOnly ? null : store,
    arcadeRecordKey(summary.game, condition),
    readArcadeRecord(store, summary.game, condition),
    { score: summary.score, total: summary.total },
    (round) => round.score,
  );
}

export function saveCrushRound(
  store: ArcadeRecordStore | null,
  condition: string,
  summary: CrushSummary,
) {
  return saveRecord(
    store,
    arcadeRecordKey("crush", condition),
    readCrushRecord(store, condition),
    summary,
    (round) => round.score,
  );
}

/** 브라우저의 저장소 — 없거나 막혀 있으면 null. 학생이 있으면 그 학생의 칸만 쓴다(한 기기를 여럿이 써도 안 섞인다). */
export function browserArcadeStore(
  studentId?: string,
): ArcadeRecordStore | null {
  try {
    if (typeof window === "undefined") return null;
    const store = window.localStorage;
    if (!studentId) return store;
    const own = (key: string) => `${key}@${studentId}`;
    return {
      getItem: (key) => store.getItem(own(key)),
      setItem: (key, value) => store.setItem(own(key), value),
    };
  } catch {
    return null;
  }
}
