/**
 * 저작 쪽의 수직선. 부등식의 해를 수직선 위에 나타낸 그림을 `graph-1`(좌표축 없음) 스펙으로 만든다.
 *
 * 그리는 일은 `renderFigureSpec`만 한다. 검산(`lineCheck.ts`)은 이 파일을 가져오지 않는다.
 * 해마다 높이를 달리하여 꺾은 선으로 나타낸다. 끝점은 포함하면 찬 점, 포함하지 않으면 빈 점이다.
 * 끝이 없는 쪽은 수직선의 끝까지 긋고 화살표를 붙인다.
 */
import type { GraphSpec } from "./plot";

export type Span = {
  /** 왼쪽 끝. 없으면 끝없이 작은 쪽 */
  from?: number;
  /** 오른쪽 끝. 없으면 끝없이 큰 쪽 */
  to?: number;
  /** 왼쪽 끝을 포함하는가 */
  fromIn?: boolean;
  /** 오른쪽 끝을 포함하는가 */
  toIn?: boolean;
};
export type Line = {
  /** 아래부터 차례로 높이를 달리하여 그리는 해 */
  spans: readonly Span[];
  /** 끝점 말고도 수를 적을 자리 */
  marks?: readonly number[];
};

/** 폭 320은 지면에서 64mm가 되고, 글자 17은 본문보다 작지 않다. */
const [W, H, PAD, SIZE] = [320, 200, 48, 17];
/** 글자의 폭(px). 조판기가 그린 수의 폭보다 조금 넓게 잡았다. */
const wide = (v: number) =>
  (String(Math.abs(v)).length * 0.58 + (v < 0 ? 0.8 : 0)) * SIZE;
const round = (v: number) => Math.round(v * 1000) / 1000;

export function numberLine({ spans, marks = [] }: Line): GraphSpec {
  if (!spans.length) throw Error("나타낼 해가 없습니다.");
  const ends = spans.flatMap((s) => [
    ...(s.from === undefined ? [] : [[s.from, !!s.fromIn] as const]),
    ...(s.to === undefined ? [] : [[s.to, !!s.toIn] as const]),
  ]);
  for (const s of spans) {
    if (s.from === undefined && s.to === undefined)
      throw Error("양쪽 끝이 모두 없는 해는 그리지 않습니다.");
    if (s.from !== undefined && s.to !== undefined && !(s.from < s.to))
      throw Error("왼쪽 끝이 오른쪽 끝보다 작아야 합니다.");
  }
  for (const [v, inside] of ends)
    if (ends.some(([w, other]) => w === v && other !== inside))
      throw Error(`한 점에 찬 점과 빈 점이 함께 놓입니다. ${v}`);
  const values = [...new Set([...ends.map(([v]) => v), ...marks])].sort(
    (a, b) => a - b,
  );
  if (values.some((v) => !Number.isInteger(v)))
    throw Error("수직선에 적는 수는 정수만 씁니다.");
  const [lo, hi] = [values[0], values[values.length - 1]];
  const margin = Math.max(1.2, (hi - lo) * 0.28);
  const xRange: [number, number] = [round(lo - margin), round(hi + margin)];
  const levels = spans.length;
  const yRange: [number, number] = [0, levels === 1 ? 1.6 : levels];
  const unit = (W - 2 * PAD) / (xRange[1] - xRange[0]);
  values.slice(1).forEach((v, i) => {
    const u = values[i];
    if ((v - u) * unit < (wide(u) + wide(v)) / 2 + 6)
      throw Error(`수직선의 수가 붙어 있습니다. ${u}, ${v}`);
  });

  const segments: Record<string, unknown>[] = [
    { from: [xRange[0], 0], to: [xRange[1], 0], arrow: true, strokeWidth: 1.4 },
  ];
  spans.forEach((s, i) => {
    const h = levels === 1 ? 1 : i + 1;
    if (s.from !== undefined)
      segments.push({ from: [s.from, 0], to: [s.from, h] });
    if (s.from === undefined)
      // 끝이 없는 왼쪽은 오른쪽 끝에서 왼쪽으로 그어 화살표가 왼쪽을 가리키게 한다.
      segments.push({ from: [s.to, h], to: [xRange[0], h], arrow: true });
    else if (s.to === undefined)
      segments.push({ from: [s.from, h], to: [xRange[1], h], arrow: true });
    else segments.push({ from: [s.from, h], to: [s.to, h] });
    if (s.to !== undefined) segments.push({ from: [s.to, h], to: [s.to, 0] });
  });
  const dots = [...new Map(ends.map(([v, inside]) => [v, inside])).entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([v, inside]) => ({ at: [v, 0], ...(!inside && { open: true }) }));
  return {
    version: "graph-1",
    width: W,
    height: H,
    xRange,
    yRange,
    axes: false,
    segments,
    points: dots,
    labels: values.map((v) => ({
      at: [v, 0],
      text: `$${v}$`,
      dx: 0,
      dy: 22,
      size: SIZE,
      anchor: "middle",
    })),
  };
}
