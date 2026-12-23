/**
 * 저작 쪽의 그래프. 조건값에서 `graph-1` 스펙을 만들고 이름표의 자리를 정한다.
 *
 * 그리는 일은 `renderFigureSpec`만 한다. 검산(`graph.ts`)은 이 파일을 가져오지 않는다.
 */
export type Pt = readonly [x: number, y: number];
export type Curve = {
  /** 높은 차수부터의 계수. 둘이면 직선이다. */
  c: readonly number[];
  /** 그리는 범위. 없으면 지면 끝까지 그린다. */
  on?: readonly [number, number];
  name?: string;
};
export type Dot = {
  at: Pt;
  open?: boolean;
  name?: string;
  /** 좌표축까지 긋는 점선 */
  guide?: "x" | "y" | "xy";
};
export type Plot = {
  curves?: readonly Curve[];
  /** 좌표축에 적는 수 */
  x?: readonly number[];
  y?: readonly number[];
  dots?: readonly Dot[];
  lines?: readonly (readonly [Pt, Pt])[];
  polygons?: readonly (readonly Pt[])[];
  /** 좌표축이 없는 도형에서 변의 길이. 두 끝점과 길이 */
  sides?: readonly (readonly [Pt, Pt, number])[];
  axes?: false;
  /** 더 보여야 하는 자리 */
  reach?: readonly Pt[];
};
export type GraphSpec = Record<string, unknown> & { version: "graph-1" };

/** 폭 320은 지면에서 64mm가 되고, 글자 17은 본문보다 작지 않다. */
const [W, H, PAD, SIZE] = [320, 280, 48, 17];
type Box = readonly [x0: number, y0: number, x1: number, y1: number];
type Spot = readonly [
  dx: number,
  dy: number,
  anchor: "start" | "middle" | "end",
];

const UNDER: readonly Spot[] = [20, -8].flatMap((dy) =>
  [0, -11, 11, -17, 17].map((dx) => [dx, dy, "middle"] as const),
);
const BESIDE: readonly Spot[] = (["end", "start"] as const).flatMap((a) =>
  [6, -6, 18].map((dy) => [a === "end" ? -7 : 7, dy, a] as const),
);
const AROUND: readonly Spot[] = [
  [0, -10, "middle"],
  [9, -6, "start"],
  [-9, -6, "end"],
  [9, 17, "start"],
  [-9, 17, "end"],
  [0, 21, "middle"],
  [11, 6, "start"],
  [-11, 6, "end"],
];
const value = (c: readonly number[], x: number) =>
  c.reduce((s, k) => s * x + k, 0);
/** 글자마다의 폭(em). 조판기가 그린 이름표의 폭을 재어 그보다 조금 넓게 잡았다. */
const EM: readonly (readonly [RegExp, number])[] = [
  [/=/, 1.34],
  [/[-+]/, 0.8],
  [/[()]/, 0.4],
  [/[A-Z]/, 0.8],
];
const wide = (text: string) =>
  [...text.replace(/[$^{}\\]/g, "")].reduce(
    (w, ch) => w + (EM.find(([re]) => re.test(ch))?.[1] ?? 0.58),
    0,
  ) * SIZE;

/** f가 v가 되는 x. 이차 이하만 다룬다. */
function solveFor(c: readonly number[], v: number): number[] {
  if (c.length === 2) return c[0] ? [(v - c[1]) / c[0]] : [];
  const D = c[1] ** 2 - 4 * c[0] * (c[2] - v);
  if (D < 0) return [];
  return [-1, 1].map((s) => (-c[1] + s * Math.sqrt(D)) / (2 * c[0]));
}

/** 이름표가 들어갈 때까지 여백을 바꾸어 본다. 앞의 것이 먼저이다. */
const GAPS: readonly (readonly [low: number, high: number])[] = [
  [0.2, 0.2],
  [0.2, 0.3],
  [0.28, 0.28],
  [0.2, 0.4],
  [0.3, 0.2],
  [0.35, 0.35],
];
export function plot(p: Plot): GraphSpec {
  let last: unknown;
  for (const gap of GAPS)
    try {
      return draw(p, gap);
    } catch (e) {
      last = e;
    }
  throw last;
}

function draw(p: Plot, [low, high]: readonly [number, number]): GraphSpec {
  const axes = p.axes !== false;
  const curves = p.curves ?? [];
  const vertices = curves.flatMap(({ c, on }): Pt[] => {
    const at = c.length === 3 ? -c[1] / (2 * c[0]) : NaN;
    return on && !(at >= on[0] && at <= on[1]) ? [] : [[at, value(c, at)]];
  });
  const keys: Pt[] = [
    ...(axes ? [[0, 0] as const] : []),
    ...(p.x ?? []).map((x) => [x, 0] as const),
    ...(p.y ?? []).map((y) => [0, y] as const),
    ...(p.dots ?? []).map((d) => d.at),
    ...(p.lines ?? []).flat(),
    ...(p.polygons ?? []).flat(),
    ...(p.reach ?? []),
    ...vertices.filter((v) => !Number.isNaN(v[0])),
    ...curves.flatMap(({ c, on }) =>
      on ? on.map((x) => [x, value(c, x)] as const) : [],
    ),
  ];
  const span = (vs: readonly number[]): [number, number] => {
    const [a, b] = [Math.min(...vs), Math.max(...vs)];
    const [l, h] = axes ? [low, high] : [0.05, 0.05];
    return [a - l * (b - a), b + h * (b - a)].map(
      (v) => Math.round(v * 1000) / 1000,
    ) as [number, number];
  };
  let [xr, yr] = [span(keys.map((k) => k[0])), span(keys.map((k) => k[1]))];
  if (!axes) {
    // 도형은 가로와 세로의 축척이 같아야 한다.
    const unit = Math.max(
      (xr[1] - xr[0]) / (W - 96),
      (yr[1] - yr[0]) / (H - 96),
    );
    const fit = ([a, b]: [number, number], px: number): [number, number] => {
      const mid = (a + b) / 2;
      return [mid - (unit * px) / 2, mid + (unit * px) / 2];
    };
    [xr, yr] = [fit(xr, W - 96), fit(yr, H - 96)];
  }
  const px = ([x, y]: Pt): Pt => [
    PAD + ((x - xr[0]) / (xr[1] - xr[0])) * (W - 2 * PAD),
    H - PAD - ((y - yr[0]) / (yr[1] - yr[0])) * (H - 2 * PAD),
  ];

  const drawn = curves.map(({ c, on }) => {
    if (on) return on;
    const cuts = [xr[0], xr[1], ...yr.flatMap((v) => solveFor(c, v))]
      .filter((x) => x >= xr[0] && x <= xr[1])
      .sort((a, b) => a - b);
    const ok = cuts.filter((x) => {
      const y = value(c, x);
      return y >= yr[0] - 1e-9 && y <= yr[1] + 1e-9;
    });
    return [ok[0], ok[ok.length - 1]] as const;
  });
  const dashes = (p.dots ?? []).flatMap(({ at: [x, y], guide }) => [
    ...(guide?.includes("x") && y
      ? [
          [
            [x, y],
            [x, 0],
          ] as const,
        ]
      : []),
    ...(guide?.includes("y") && x
      ? [
          [
            [x, y],
            [0, y],
          ] as const,
        ]
      : []),
  ]);

  /* 이름표가 피해야 하는 잉크 */
  const ink: Pt[] = [];
  const stroke = (a: Pt, b: Pt) => {
    const [s, t] = [px(a), px(b)];
    const n = Math.max(2, Math.ceil(Math.hypot(s[0] - t[0], s[1] - t[1]) / 2));
    for (let i = 0; i <= n; i++)
      ink.push([
        s[0] + ((t[0] - s[0]) * i) / n,
        s[1] + ((t[1] - s[1]) * i) / n,
      ]);
  };
  curves.forEach(({ c }, i) => {
    const [a, b] = drawn[i];
    for (let k = 0; k < 160; k++) {
      const [u, v] = [k, k + 1].map((j) => a + ((b - a) * j) / 160);
      stroke([u, value(c, u)], [v, value(c, v)]);
    }
  });
  for (const [a, b] of [...(p.lines ?? []), ...dashes]) stroke(a, b);
  for (const poly of p.polygons ?? [])
    poly.forEach((a, i) => stroke(a, poly[(i + 1) % poly.length]));
  if (axes) {
    stroke([xr[0], 0], [xr[1], 0]);
    stroke([0, yr[0]], [0, yr[1]]);
  }
  const boxes: Box[] = axes
    ? [
        [
          px([xr[1], 0])[0] - 6,
          px([xr[1], 0])[1] + 6,
          W,
          px([xr[1], 0])[1] + 28,
        ],
        [px([0, yr[1]])[0] - 22, 20, px([0, yr[1]])[0] - 4, 46],
      ]
    : [];
  if (
    boxes.some((b) =>
      ink.some(([u, v]) => u > b[0] && u < b[2] && v > b[1] && v < b[3]),
    )
  )
    throw Error("축의 이름이 그래프와 겹칩니다.");
  for (const d of p.dots ?? []) {
    const [x, y] = px(d.at);
    boxes.push([x - 4, y - 4, x + 4, y + 4]);
  }
  const labels: Record<string, unknown>[] = [];
  const put = (text: string, tries: readonly (readonly [Pt, Spot])[]) => {
    const w = wide(text);
    for (const [at, [dx, dy, anchor]] of tries) {
      const [x, y] = [px(at)[0] + dx, px(at)[1] + dy];
      const left =
        anchor === "start" ? x : anchor === "end" ? x - w : x - w / 2;
      const box: Box = [left - 1.5, y - 14, left + w + 1.5, y + 4];
      if (box[0] < 2 || box[2] > W - 2 || box[1] < 2 || box[3] > H - 2)
        continue;
      if (
        ink.some(
          ([u, v]) => u > box[0] && u < box[2] && v > box[1] && v < box[3],
        ) ||
        boxes.some(
          (b) =>
            b[0] < box[2] && b[2] > box[0] && b[1] < box[3] && b[3] > box[1],
        )
      )
        continue;
      boxes.push(box);
      labels.push({ at: [...at], text, dx, dy, size: SIZE, anchor });
      return;
    }
    throw Error(`이름표를 놓을 자리가 없습니다. ${text}`);
  };
  const near = (at: Pt, spots: readonly Spot[]) =>
    spots.map((s) => [at, s] as const);
  for (const x of p.x ?? []) put(`$${x}$`, near([x, 0], UNDER));
  for (const y of p.y ?? []) put(`$${y}$`, near([0, y], BESIDE));
  if (axes && !(p.dots ?? []).some((d) => d.name === "O"))
    put(
      "O",
      near(
        [0, 0],
        [
          [-7, 18, "end"],
          [7, 18, "start"],
          [-7, -6, "end"],
          [7, -6, "start"],
          [-20, 18, "end"],
          [20, 18, "start"],
        ],
      ),
    );
  for (const [a, b, length] of p.sides ?? []) {
    const mid: Pt = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    put(
      `$${length}$`,
      near(mid, a[1] === b[1] ? UNDER : [...BESIDE, ...AROUND]),
    );
  }
  for (const d of p.dots ?? []) if (d.name) put(d.name, near(d.at, AROUND));
  curves.forEach(({ c, name }, i) => {
    if (!name) return;
    const [a, b] = drawn[i];
    put(
      `$${name}$`,
      // 오른쪽 끝과 왼쪽 끝에서 가운데로 가며 찾는다.
      Array.from({ length: 24 }, (_, i) => (i % 2 ? i : 100 - i) / 100)
        .concat([0.74, 0.26, 0.7, 0.3, 0.66, 0.34, 0.6, 0.4])
        .flatMap((t) => {
          const x = a + (b - a) * t;
          return near(
            [x, value(c, x)],
            [...AROUND, [-24, -10, "middle"], [24, -10, "middle"]],
          );
        }),
    );
  });

  return {
    version: "graph-1",
    width: W,
    height: H,
    xRange: xr,
    yRange: yr,
    ...(!axes && { axes: false }),
    ...(curves.length && {
      curves: curves.map(({ c }, i) => ({
        coefficients: [...c],
        domain: [...drawn[i]],
      })),
    }),
    ...((dashes.length || p.lines?.length) && {
      segments: [
        ...dashes.map(([a, b]) => ({ from: [...a], to: [...b], dashed: true })),
        ...(p.lines ?? []).map(([a, b]) => ({ from: [...a], to: [...b] })),
      ],
    }),
    ...(p.polygons?.length && {
      polygons: p.polygons.map((points) => ({
        points: points.map((q) => [...q]),
      })),
    }),
    ...(p.dots?.length && {
      points: p.dots.map(({ at, open }) => ({
        at: [...at],
        ...(open && { open }),
      })),
    }),
    labels,
  };
}
