import type { ArcadeGameId, ArcadeSummary } from "./types";

/**
 * 오락실의 «내 기록» — 그 브라우저에만 둔다(§8.27 «실제로 논 내 기록만» · 학생 공개 · DB 저장은 뒤의 일).
 *
 * - 같은 조건끼리만 견준다: A · B · C 는 대단원 열쇠, D 는 학년, E 는 한 벌(열쇠는 부르는 쪽이 정한다).
 * - 견주는 값은 **첫 답으로 맞힌 수**다(합의: 결과 수 · 눈금 · 최장 연속은 같은 판의 첫 답에서).
 * - 처음 논 판에는 «지난 판» · «내 최고»가 없다 — 지어낸 기록을 보이지 않는다(codex 1차 ⑤).
 * - 틀린 것만 다시 한 판은 넣지 않는다 — 세 문장만 다시 푼 «3 / 3»이 «9 / 10»을 덮으면 안 된다.
 * - 저장소가 막혀 있어도(사생활 보호 창 등) 한 판 끝은 선다 — 기록만 빠진다.
 */
export type ArcadeRecordStore = Pick<Storage, "getItem" | "setItem">;

export type ArcadeScore = { score: number; total: number };
export type ArcadeRecord = { best: ArcadeScore; last: ArcadeScore };

export const arcadeRecordKey = (game: ArcadeGameId, condition: string) =>
  `math-arcade:v1:${game}:${condition}`;

const isScore = (value: unknown): value is ArcadeScore =>
  typeof value === "object" &&
  value !== null &&
  Number.isInteger((value as ArcadeScore).score) &&
  Number.isInteger((value as ArcadeScore).total);

export function readArcadeRecord(
  store: ArcadeRecordStore | null,
  game: ArcadeGameId,
  condition: string,
): ArcadeRecord | null {
  if (!store) return null;
  try {
    const raw = store.getItem(arcadeRecordKey(game, condition));
    if (!raw) return null;
    const value: unknown = JSON.parse(raw);
    if (
      typeof value === "object" &&
      value !== null &&
      isScore((value as ArcadeRecord).best) &&
      isScore((value as ArcadeRecord).last)
    )
      return {
        best: { ...(value as ArcadeRecord).best },
        last: { ...(value as ArcadeRecord).last },
      };
    return null;
  } catch {
    return null;
  }
}

export type ArcadeSaveResult = {
  /** 이 판이 기록에 들어갔는가 */
  saved: boolean;
  /** 이 판 앞의 «지난 판» */
  previous: ArcadeScore | null;
  /** 이 판 앞의 «내 최고» */
  bestBefore: ArcadeScore | null;
  /** 이 판을 넣은 뒤의 기록(넣지 못했으면 앞의 기록) */
  record: ArcadeRecord | null;
};

export function saveArcadeRound(
  store: ArcadeRecordStore | null,
  condition: string,
  summary: ArcadeSummary,
): ArcadeSaveResult {
  const before = readArcadeRecord(store, summary.game, condition);
  const previous = before ? before.last : null;
  const bestBefore = before ? before.best : null;
  if (!store || summary.retryOnly)
    return { saved: false, previous, bestBefore, record: before };
  const now: ArcadeScore = { score: summary.score, total: summary.total };
  const record: ArcadeRecord = {
    best: !bestBefore || now.score > bestBefore.score ? now : bestBefore,
    last: now,
  };
  try {
    store.setItem(
      arcadeRecordKey(summary.game, condition),
      JSON.stringify(record),
    );
    return { saved: true, previous, bestBefore, record };
  } catch {
    return { saved: false, previous, bestBefore, record: before };
  }
}

/** 브라우저의 저장소 — 없거나 막혀 있으면 null. */
export function browserArcadeStore(): ArcadeRecordStore | null {
  try {
    return typeof window === "undefined" ? null : window.localStorage;
  } catch {
    return null;
  }
}
