/**
 * 편집 격자의 카드 폭과 마지막 줄 — «카드 크기만 스마트하게 여백 안 생기게»(원장님 2026-12-08, 교재 만들기 «구성 확인» E안).
 *
 * 줄마다 놓을 카드 수는 가장 긴 묶음이 한 줄을 채우는 수다. 그러면 카드가 너무 커지거나 작아질 때만 그 수를 늘리거나 줄인다.
 * 카드는 칸을 빈틈없이 채우므로(1fr) 꽉 찬 줄의 끝에는 여백이 없다. 마지막 줄이 모자라면 쪽이 아닌 안내 카드(«소단원 N개 더»)를
 * 그 줄 안에서만 넓혀 모자란 칸을 메운다 — 줄을 넘겨 다음 줄로 밀리면 그 자리가 비니 넘기지 않는다.
 */
export interface StripFit {
  /** 가장 긴 묶음의 카드 수. */
  longest: number;
  /** 카드 폭의 아래 · 위 한계(px). */
  minWidth: number;
  maxWidth: number;
}

/** Cards per row: the longest group's count, kept inside the width bounds. */
export function stripColumns(
  width: number,
  gap: number,
  fit: StripFit,
): number {
  const most = Math.max(1, Math.floor((width + gap) / (fit.minWidth + gap)));
  const least = Math.max(1, Math.ceil((width + gap) / (fit.maxWidth + gap)));
  return Math.max(1, Math.min(most, Math.max(least, fit.longest)));
}

export interface StripSpans {
  /** Widened notice cards and their spans (only those above one). */
  spans: Map<string, number>;
  /** The column each card starts in. */
  columnOf: Map<string, number>;
  /** Cells the cards take, spans included. */
  cells: number;
}

/** Spans the notice cards (`fillers`) take so the last row reaches the edge, each inside its own row. */
export function stripSpans(
  keys: readonly string[],
  columns: number,
  fillers: ReadonlySet<string>,
): StripSpans {
  let extra = (columns - (keys.length % columns)) % columns;
  const spans = new Map<string, number>();
  const columnOf = new Map<string, number>();
  let column = 0,
    cells = 0;
  for (const key of keys) {
    let span = 1;
    if (extra > 0 && fillers.has(key)) {
      const widen = Math.min(extra, columns - column - 1);
      span += widen;
      extra -= widen;
    }
    if (span > 1) spans.set(key, span);
    columnOf.set(key, column);
    column = (column + span) % columns;
    cells += span;
  }
  return { spans, columnOf, cells };
}
