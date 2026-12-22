/**
 * 오늘 영어 «문제 이어 싣기» — 한 문항 안에서 **어디를 잘라도 되는가**를 정한다(순수 함수 · DOM 없음).
 *
 * 재는 쪽(`flowMeasure.ts`)이 문항 블록의 조각들 — 글줄 하나 · 쪼갤 수 없는 상자(번호 머리 · 발문 · 주어진 글 · 그림 · 보기 한 개)
 * — 을 위에서 아래로 건넨다. 여기서는 이웃한 두 조각 **사이**만 자를 자리 후보로 삼는다.
 * 그래서 글줄 한가운데 · 그림 가운데 · 보기 한 개의 줄 가운데는 후보가 될 수 없다(조각의 안쪽이라서).
 *
 * `lines` 는 **본문 글줄 수**다 — 번호 머리 · 발문 · 그림은 0, 지문 글줄 · 주어진 글 · 각주 · 보기는 센다.
 * 후보마다 «그 위에 본문 글줄이 몇 줄 있나»를 적어 두면 쪽 나누기(`flowPack.ts`)가 최소 줄 규칙을 지킨다.
 */

/** 문항 안(맨 위가 0)의 세로 구간 하나 — 안쪽은 자르지 않는다. */
export interface FlowSegment {
  top: number;
  bottom: number;
  /** 이 조각이 가진 본문 글줄 수(번호 머리 · 발문 · 그림은 0). */
  lines: number;
}

/** 자를 자리 후보 — `y` 는 문항 안 높이, `lines` 는 그 위의 본문 글줄 수. */
export interface FlowCut {
  y: number;
  lines: number;
  /** 해설만 — 이 선 위에 있는 문장 수(`splitSolutionSteps`). 해설은 화소가 아니라 문장으로 나눠 그린다. */
  step?: number;
}

/** 이어 싣기를 할 수 있는 문항 하나의 자료 — `cuts` 가 비면 통째로만 싣는다. */
export interface FlowInfo {
  cuts: FlowCut[];
  /** 문항 전체의 본문 글줄 수. */
  lines: number;
}

/** 자른 두 조각 각각에 남아야 하는 본문 글줄 수(앞 조각 · 뒷 조각) — 한 줄만 덜렁 남기지 않는다. */
export const FLOW_MIN_LINES = 2;

/** 밑줄(`text-underline-offset: 0.3em`)이 글 상자 아래로 삐져나오는 만큼 — 자르는 선을 글줄 아래로 이만큼 내린다. */
const UNDERLINE_ALLOWANCE = 2;

export interface LineRect {
  top: number;
  bottom: number;
}

/**
 * 한 글줄 단락이 돌려주는 조각 상자들(글 조각 · 밑줄 칸 …)을 **글줄 단위**로 묶는다.
 * 한 줄의 조각은 서로 세로로 겹치고, 다음 줄의 위끝은 앞 줄 상자의 가운데보다 아래다.
 */
export function clusterLineRects(rects: readonly LineRect[]): LineRect[] {
  const sorted = rects
    .filter((r) => r.bottom > r.top)
    .map((r) => ({ top: r.top, bottom: r.bottom }))
    .sort((a, b) => a.top - b.top || a.bottom - b.bottom);
  const lines: LineRect[] = [];
  for (const rect of sorted) {
    const last = lines.at(-1);
    if (last && rect.top < (last.top + last.bottom) / 2) {
      last.top = Math.min(last.top, rect.top);
      last.bottom = Math.max(last.bottom, rect.bottom);
    } else lines.push(rect);
  }
  return lines;
}

/**
 * 위 조각의 아래끝과 아래 조각의 위끝 사이에서 선을 긋는 높이.
 * 사이 한가운데로 긋되 밑줄이 잘리지 않게 위 조각 아래로 `UNDERLINE_ALLOWANCE` 는 내리고, 아래 글줄 안으로는 1px 넘게 들어가지 않는다.
 */
export function flowCutY(aBottom: number, bTop: number): number {
  const mid = (aBottom + bTop) / 2;
  return Math.min(Math.max(mid, aBottom + UNDERLINE_ALLOWANCE), bTop + 1);
}

/**
 * 조각들 → 자를 자리 후보. 이웃한 두 조각이 세로로 겹치면(상자가 겹친 줄 · 옆으로 나란한 칸) 그 사이는 후보가 아니다.
 * 글줄끼리는 글 상자가 절반까지 겹쳐도(줄 간격이 글꼴 상자보다 좁은 글꼴) 후보로 둔다.
 */
export function flowInfoFromSegments(
  segments: readonly FlowSegment[],
  height: number,
): FlowInfo {
  const sorted = [...segments]
    .filter((s) => s.bottom > s.top)
    .sort((a, b) => a.top - b.top || a.bottom - b.bottom);
  const cuts: FlowCut[] = [];
  let lines = 0;
  for (let index = 0; index < sorted.length - 1; index++) {
    const a = sorted[index];
    const b = sorted[index + 1];
    lines += a.lines;
    const overlap = a.bottom - b.top;
    if (overlap > 0.5 * Math.min(a.bottom - a.top, b.bottom - b.top)) continue;
    const y = flowCutY(a.bottom, b.top);
    if (y <= 1 || y >= height - 1) continue;
    cuts.push({ y, lines });
  }
  lines += sorted.at(-1)?.lines ?? 0;
  return { cuts, lines };
}
