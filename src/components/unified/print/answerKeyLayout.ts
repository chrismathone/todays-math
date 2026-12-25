import type { FlowInfo } from "./flowCuts";
import { bestCut } from "./flowPack";

/** 해설 문항 사이의 최소 간격(px) — 문제지 여백을 좁게 골라도 해설은 이만큼 띄운다(원장님 2026-12-22). */
export const MIN_SOLUTION_GAP = 28;
export const solutionGap = (spacing: number) =>
  Math.max(MIN_SOLUTION_GAP, spacing);

/**
 * 나눠 실은 해설 한 조각 `[from, to)`. 번호 · 정답 줄은 첫 조각(`from` 0)에만 있다.
 * 수학은 문장 차례, 영어(`px`)는 해설 안의 높이다 — 영어는 글줄 사이에서 자르고 문제지처럼 `PieceClip` 으로 그 구간만 보인다.
 */
export interface SolutionPiece {
  from: number;
  to?: number;
  px?: true;
}
export interface MeasuredSolution {
  height: number;
  flow?: FlowInfo;
  /** 영어 해설 — 한 단에 들어가도 남은 자리만큼 싣고 잇는다. 없으면(수학) 한 단보다 긴 것만 나눈다. */
  anywhere?: boolean;
}
/** 조각마다 더 드는 높이 — 문단 여백과, 문장 사이 선이 글줄 상자의 끝과 어긋나는 몫. */
const PIECE_ALLOWANCE = 8;

/** H2 geometry decisions consume measured DOM sizes, never source-string length. */
export const ANSWER_SPANS = [1, 2, 3, 5] as const;
export type AnswerSpan = (typeof ANSWER_SPANS)[number];
export interface AnswerMetrics {
  naturalHeight: number;
  lineHeight: number;
  candidates: {
    span: AnswerSpan;
    height: number;
    answerHeight: number;
    overflow: boolean;
    /** Cell width over the answer's ink width when it overflows (≤ 1). */
    fit?: number;
  }[];
}
export interface AnswerKeyRow {
  /** `scale` appears only on a five-cell answer drawn smaller to fit. */
  cells: { index: number; span: AnswerSpan; scale?: number }[];
  height: number;
}
/**
 * Consensus 2026-10-20 Q1: a teacher still reads fractions and exponents at
 * 80% of the 12-13px answer type, so one wide answer shrinks rather than
 * stopping the export; below that it stops and names the way out.
 */
export const MIN_ANSWER_SCALE = 0.8;
const REFUSAL =
  "정답이 채점표 폭보다 넓습니다. 답의 줄 구성을 고치거나, 정답지 포함을 끄면 문제지만 출력할 수 있습니다.";
export interface AnswerPageLayout {
  keyRows: AnswerKeyRow[];
  solutionIndices: number[];
  /** Scales apply only to legacy-compatible, individually oversized solutions. */
  scales: number[];
  /** 나눠 실은 해설의 이 단 몫 — 글자를 줄이지 않고 다음 단으로 잇는다. */
  pieces?: (SolutionPiece | undefined)[];
  splitIndex: number;
  indices: number[];
  groupStart: number;
}
export function answerSpan(metrics: AnswerMetrics): AnswerSpan {
  return answerFit(metrics).span;
}
export function answerFit(metrics: AnswerMetrics): {
  span: AnswerSpan;
  scale: number;
} {
  const one = metrics.candidates.find((candidate) => candidate.span === 1);
  const long =
    !one || one.overflow || one.answerHeight > metrics.naturalHeight + 1;
  const fit = metrics.candidates.find(
    (candidate) =>
      (!long || candidate.span >= 2) &&
      !candidate.overflow &&
      candidate.answerHeight <= metrics.naturalHeight + metrics.lineHeight + 1,
  );
  if (fit) return { span: fit.span, scale: 1 };
  // Keep very long prose complete at full width, even when it needs >2 lines.
  const full = metrics.candidates.find((candidate) => candidate.span === 5);
  if (full && !full.overflow) return { span: 5, scale: 1 };
  // Round down in 2% steps so the drawn answer never ends wider than measured.
  const scale =
    full?.fit === undefined ? 0 : Math.floor(full.fit * 50 + 1e-9) / 50;
  if (scale >= MIN_ANSWER_SCALE) return { span: 5, scale };
  throw new Error(REFUSAL);
}
/** A refusal names the printed number, so the director knows which answer to fix. */
const defaultNumber = (index: number) => index + 1;
export function packAnswerRows(
  metrics: AnswerMetrics[],
  startIndex = 0,
  numberOf: (index: number) => number = defaultNumber,
): AnswerKeyRow[] {
  const rows: AnswerKeyRow[] = [];
  let row: AnswerKeyRow = { cells: [], height: 0 };
  let used = 0;
  metrics.forEach((item, index) => {
    let fitted: { span: AnswerSpan; scale: number };
    try {
      fitted = answerFit(item);
    } catch (error) {
      throw new Error(
        `${numberOf(startIndex + index)}번 ${(error as Error).message}`,
      );
    }
    const { span, scale } = fitted;
    if (used + span > 5) {
      rows.push(row);
      row = { cells: [], height: 0 };
      used = 0;
    }
    row.cells.push(
      scale < 1
        ? { index: startIndex + index, span, scale }
        : { index: startIndex + index, span },
    );
    // The unshrunk height: a shrunk answer only ever leaves the row roomier.
    row.height = Math.max(
      row.height,
      item.candidates.find((candidate) => candidate.span === span)!.height,
    );
    used += span;
  });
  if (row.cells.length) rows.push(row);
  return rows;
}
export function paginateAnswerPages(
  rows: AnswerKeyRow[],
  solutions: ({ index: number } & MeasuredSolution)[],
  config: {
    available: number;
    headingHeight: number;
    gap: number;
    columns: 1 | 2;
    groupStart?: number;
    numberOf?: (index: number) => number;
  },
): AnswerPageLayout[] {
  if (config.available < 1) throw new Error("정답지 머리가 한 쪽보다 깁니다.");
  const pages: AnswerPageLayout[] = [];
  const create = () => {
    const page: AnswerPageLayout = {
      keyRows: [],
      solutionIndices: [],
      scales: [],
      pieces: [],
      splitIndex: 0,
      indices: [],
      groupStart: config.groupStart ?? 0,
    };
    pages.push(page);
    return page;
  };
  let page: AnswerPageLayout | undefined;
  let used = 0;
  for (const row of rows) {
    if (row.height > config.available)
      throw new Error(
        `${(config.numberOf ?? defaultNumber)(row.cells[0].index)}번 정답이 든 행이 한 쪽보다 깁니다. 답의 줄 구성을 고치거나, 정답지 포함을 끄면 문제지만 출력할 수 있습니다.`,
      );
    if (!page || used + row.height > config.available) {
      page = create();
      used = 0;
    }
    page.keyRows.push(row);
    page.indices.push(...row.cells.map((cell) => cell.index));
    used += row.height;
  }
  let next = 0;
  // 해설을 자르는 중이면 다음 조각의 시작
  let from = 0;
  let fromLines = 0;
  let fromStep = 0;
  while (next < solutions.length) {
    if (!page) {
      page = create();
      used = 0;
    }
    const budget =
      config.available -
      used -
      (page.keyRows.length ? config.headingHeight : 0);
    for (
      let column = 0;
      column < config.columns && next < solutions.length;
      column++
    ) {
      let columnUsed = 0;
      let count = 0;
      while (next < solutions.length) {
        const item = solutions[next];
        const gap = count ? config.gap : 0;
        const room = budget - columnUsed - gap;
        // 영어 조각은 잰 높이 그대로 잘라 보이므로 더 드는 높이가 없다
        const allowance = item.anywhere ? 0 : PIECE_ALLOWANCE;
        const rest = item.height - from + (from > 0 ? allowance : 0);
        // 수학 — 빈 단에 들어가는 해설은 통째로 옮기고 한 단보다 긴 것만 자른다. 영어 — 남은 자리마다 잇는다
        const cut =
          rest > room &&
          item.flow &&
          (item.anywhere || item.height > config.available)
            ? bestCut(item.flow, from, fromLines, room - allowance)
            : undefined;
        // A normal solution moves intact; it is never shrunk into a remainder.
        if (rest > room && !cut && (count || page.keyRows.length)) break;
        const scale = cut ? 1 : Math.min(1, room / Math.max(1, rest));
        page.solutionIndices.push(item.index);
        if (!page.indices.includes(item.index)) page.indices.push(item.index);
        page.scales.push(scale);
        page.pieces!.push(
          from === 0 && !cut
            ? undefined
            : item.anywhere
              ? { from, to: cut?.y ?? item.height, px: true }
              : { from: fromStep, to: cut?.step },
        );
        if (cut) {
          from = cut.y;
          fromLines = cut.lines;
          fromStep = cut.step ?? 0;
          break;
        }
        from = 0;
        fromLines = 0;
        fromStep = 0;
        columnUsed += gap + rest * scale;
        count++;
        next++;
      }
      if (column === 0) page.splitIndex = page.solutionIndices.length;
    }
    page = undefined;
  }
  return pages;
}
