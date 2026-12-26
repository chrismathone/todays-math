import { need } from "../../check";
import type { Drawn, Graph } from "../../graph";
import { plot, type Plot, type Pt } from "../../plot";

/** 검산은 점선 x=p, y=q와 점 옆에 인쇄한 (u,v)를 읽는다. */
type View = { p: number; q: number; u: number; v: number };

// 두 점근선의 교점에서 양쪽 가지를 서로 다른 구간에 자른다.
// 각 그림에 맞춰 왼쪽, 오른쪽, 아래, 위로 확보한 길이. 숫자를 가리는 곳에서는 점선을 잠시 끊는다.
const windows: Record<string, number[]> = {
  "3:4:0": [5, 5, 7, 4],
  "2:3:-2": [5, 3, 9, 8],
  "-5:-3:0": [6, 6, 5, 5],
  "-3:-2:-5": [6, 5, 4, 6],
  "5:2:7": [6, 6, 5, 5],
  "-3:2:-5": [5, 5, 7, 5],
  "-5:3:6": [6, 12, 8, 7],
  "2:-3:-2": [5, 5, 5, 8],
};
function layout(p: number, q: number, k: number, u: number, v: number): Plot {
  const [a, b, d, e] = windows[p + ":" + q + ":" + u] ?? [5, 5, 5, 5];
  const left = p - a,
    right = p + b,
    low = q - d,
    high = q + e;
  const end1 = p + k / ((k > 0 ? low : high) - q);
  const end2 = p + k / ((k > 0 ? high : low) - q);
  // 공용 그림의 가로 224칸, 세로 184칸에서 눈금 글자 한 개의 폭과 높이를 비운다.
  const span = Math.max(high - low, (right - left) * 0.82);
  const horizontal: [Pt, Pt][] =
    q >= 0 || p === 2
      ? [
          [
            [left, q],
            [right, q],
          ],
        ]
      : [
          [
            [left, q],
            [-0.253 * span, q],
          ],
          [
            [0, q],
            [right, q],
          ],
        ];
  const common = { type: "inverse", xShift: p, yShift: q, k } as const;
  return {
    equal: true,
    curves: [
      { ...common, on: [left, end1] },
      { ...common, on: [end2, right] },
    ],
    dashed: [
      [
        [p, low],
        [p, -span * 0.197],
      ],
      [
        [p, 0],
        [p, high],
      ],
      ...horizontal,
    ],
    dots: [{ at: [u, v], name: `$(${u},${v})$` }],
    x: [p],
    y: [q],
  };
}
export const draw = (p: number, q: number, k: number, u: number, v: number) =>
  plot(layout(p, q, k, u, v));

export function expected(
  p: number,
  q: number,
  k: number,
  u: number,
  v: number,
): Drawn {
  const { curves, dots, dashed, x, y } = layout(p, q, k, u, v);
  return { equal: true, curves: curves as Drawn["curves"], dots, dashed, x, y };
}

export function read(g: Graph, figure: unknown): View {
  need(g.x.length === 1 && g.y.length === 1 && g.hollow.length === 0);
  const label = g.names.find((name) => name !== "O");
  const pair = /^\$\((-?\d+),(-?\d+)\)\$$/.exec(label ?? "");
  if (!pair) throw Error("그림에 적힌 좌표를 읽을 수 없습니다.");
  const u = Number(pair[1]),
    v = Number(pair[2]);
  const pts = (figure as { points?: { at: Pt }[] })?.points;
  need(pts?.length === 1 && pts[0].at[0] === u && pts[0].at[1] === v);
  return { p: g.x[0], q: g.y[0], u, v };
}

// 저작은 옮긴 쌍곡선에서 시작한다. 검산은 일차식의 나눗셈에서 출발한다.
export function fromLabels({ p, q, u, v }: View) {
  need(
    [p, q, u, v].every(Number.isInteger) && u !== p && v !== q,
    "두 점근선과 점의 좌표",
  );
  const a = q,
    c = -p,
    b = v * (u + c) - a * u;
  need(b !== a * c, "상수함수 제외");
  return { a, b, c };
}

export function graphKey(p: number, q: number, u: number, v: number) {
  const dx = Math.abs(u - p),
    dy = Math.abs(v - q);
  let a = dx,
    b = dy;
  while (b) {
    const r = a % b;
    a = b;
    b = r;
  }
  return [dx / a, dy / a].sort((i, j) => i - j).join(":");
}
