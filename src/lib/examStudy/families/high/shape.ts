/**
 * 저작 쪽의 도형 그림. 길이가 적힌 도형은 도형 엔진(`version: 2`)의 치수선 부품으로 그린다.
 *
 * 치수선은 꼭짓점에서 꼭짓점까지 얕게 휜 가는 점선이고, 수는 그 곡선 위에 놓인다. 변의 일부에 점이나
 * 다른 도형이 붙어 있어도 어디부터 어디까지의 길이인지 그림에서 정해진다.
 * 검산(`shapeCheck.ts`)은 이 파일을 가져오지 않는다.
 */
import type { Pt } from "./plot";

export type Side = "N" | "NE" | "E" | "SE" | "S" | "SW" | "W" | "NW";
export type Shape = {
  /** 도형의 꼭짓점. 길이의 단위로 적고 위쪽이 y의 양의 방향이다. */
  polygons: readonly (readonly Pt[])[];
  lines?: readonly (readonly [Pt, Pt])[];
  /** 길이를 적는 두 꼭짓점. 수는 두 점 사이의 거리이고 도형의 바깥에 놓인다. */
  lengths: readonly (readonly [Pt, Pt])[];
  /** 점의 이름과, 점에서 이름이 놓이는 쪽 */
  names?: readonly (readonly [at: Pt, name: string, side: Side])[];
};
export type ShapeSpec = Record<string, unknown> & { version: 2 };

/** 폭은 그래프와 같은 320이다. 폭과 글자 크기가 같으므로 지면에서도 글자가 같은 크기로 찍힌다. */
const [W, WIDE, TALL, EDGE] = [320, 216, 172, 48];
/** 수를 곡선 위에 놓고도 변에 닿지 않는 가장 얕은 높이. 수의 반폭과 반높이를 변에 수직인 쪽으로 잰다. */
const rise = (a: Pt, b: Pt, digits: number) => {
  const long = Math.hypot(a[0] - b[0], a[1] - b[1]);
  const [across, down] = [a[1] - b[1], a[0] - b[0]].map(
    (v) => Math.abs(v) / long,
  );
  return across * 4.6 * digits + down * 6.5 + 6;
};
const round = (v: number) => Math.round(v * 1000) / 1000;
const meet = (a: Pt, b: Pt) => Math.hypot(a[0] - b[0], a[1] - b[1]) < 1e-9;
/** 점이 선분 위에 있는지 */
const on = ([a, b]: readonly [Pt, Pt], p: Pt) =>
  Math.abs(
    Math.hypot(a[0] - p[0], a[1] - p[1]) +
      Math.hypot(b[0] - p[0], b[1] - p[1]) -
      Math.hypot(a[0] - b[0], a[1] - b[1]),
  ) < 1e-9;

export function shape(s: Shape): ShapeSpec {
  const all = s.polygons.flat();
  const [xs, ys] = [all.map((p) => p[0]), all.map((p) => p[1])];
  const [x0, x1, y0, y1] = [
    Math.min(...xs),
    Math.max(...xs),
    Math.min(...ys),
    Math.max(...ys),
  ];
  const unit = Math.min(WIDE / (x1 - x0), TALL / (y1 - y0));
  const left = (W - unit * (x1 - x0)) / 2;
  const height = Math.round(unit * (y1 - y0) + 2 * EDGE);
  const top = (height - unit * (y1 - y0)) / 2;
  const page = ([x, y]: Pt): Pt => [
    round(left + unit * (x - x0)),
    round(top + unit * (y1 - y)),
  ];

  const spots: Pt[] = [];
  const key = (p: Pt) => {
    let i = spots.findIndex((q) => meet(p, q));
    if (i < 0) i = spots.push(p) - 1;
    return `p${i}`;
  };
  // 다른 변 위에 놓인 변은 한 번만 그린다.
  const edges: (readonly [Pt, Pt])[] = [];
  for (const edge of [
    ...s.polygons.flatMap((p) =>
      p.map((a, i) => [a, p[(i + 1) % p.length]] as const),
    ),
    ...(s.lines ?? []),
  ])
    if (!edges.some((e) => on(e, edge[0]) && on(e, edge[1]))) edges.push(edge);

  const segments = Object.fromEntries(
    edges.map(([a, b], i) => [`s${i}`, [key(a), key(b)]]),
  );
  const dimensions = Object.fromEntries(
    s.lengths.map(([a, b], i) => {
      const length = Math.hypot(a[0] - b[0], a[1] - b[1]);
      const text = `${round(length)}`;
      const bow = Math.max(0.12, rise(a, b, text.length) / (length * unit));
      return [
        `d${i}`,
        {
          points: [key(a), key(b)],
          label: `$${text}$`,
          stroke: "dot",
          bow: Math.ceil(bow * 100) / 100,
          side: "out",
        },
      ];
    }),
  );
  const labels = Object.fromEntries(
    (s.names ?? []).map(([at, text, position]) => [
      key(at),
      { text, position },
    ]),
  );
  return {
    version: 2,
    canvas: { width: W, height },
    points: Object.fromEntries(spots.map((p, i) => [`p${i}`, [...page(p)]])),
    segments,
    dimensions,
    ...(s.names?.length && { labels }),
  };
}

/**
 * 움직이는 길이를 그림에 그릴 때의 값. 범위 안에서 고르되 답이 되는 자리와는 뚜렷이 떨어뜨린다.
 * 그림이 답을 알려 주지 않고, 범위 밖의 모양을 보이지도 않게 한다.
 */
export function sample(
  lo: number,
  hi: number,
  best: readonly number[],
): number {
  const far = (t: number) =>
    Math.min(...best.map((b) => Math.abs(lo + t * (hi - lo) - b) / (hi - lo)));
  const tries = [0.6, 0.4, 0.5, 0.7, 0.3, 0.75, 0.25];
  const t =
    tries.find((v) => far(v) >= 0.2) ?? tries.find((v) => far(v) >= 0.1);
  if (t === undefined) throw Error("그림에 그릴 값이 없습니다.");
  return lo + t * (hi - lo);
}
