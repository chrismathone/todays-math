/**
 * 저작 쪽의 그래프. 조건값에서 `graph-1` 스펙을 만들고 이름표의 자리를 정한다.
 *
 * 그리는 일은 `renderFigureSpec`만 한다. 검산(`graph.ts`)은 이 파일을 가져오지 않는다.
 */
export type Pt = readonly [x: number, y: number];
type Analytic = {
  on: Pt;
  name?: string;
  xShift?: number;
  yShift?: number;
} & (
  | { type: "radical"; amplitude?: number; xScale?: number }
  | { type: "inverse"; k: number }
);
export type Curve =
  | Analytic
  | {
      type?: never;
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
  /** 좌표축이 없는 도형. 길이를 적어야 하면 `shape.ts`로 그린다. */
  axes?: false;
  /** 더 보여야 하는 자리 */
  reach?: readonly Pt[];
  /**
   * y축에 적는 수의 자리 후보(점에서 [dx, dy, 붙는 쪽]). 없으면 지금까지와 같다(`BESIDE`). 확장 판이 이름표가 점 아래로
   * 밀린 그림만 다시 그릴 때 쓴다(HC10211 마감 85 — 5f3de374b).
   */
  ySpots?: readonly (readonly [
    dx: number,
    dy: number,
    anchor: "start" | "middle" | "end",
  ])[];
  /**
   * 좌표축이 있어도 가로와 세로 한 칸의 길이를 같게 그린다(G1). 원 · 직각 · 각 · 같은 길이 표시는 이것을 켜야 쓴다.
   * 아래 칸은 모두 고를 때만 쓰인다. 쓰지 않은 그림의 스펙은 이 칸들이 생기기 전과 글자 하나 다르지 않다.
   */
  equal?: true;
  /** 점선 선분(G2). 좌표를 읽는 점선은 `Dot.guide`가 긋는다. */
  dashed?: readonly (readonly [Pt, Pt])[];
  /** 데이터 단위의 원 */
  circles?: readonly { center: Pt; r: number }[];
  /** 직각 표시(G5). [꼭짓점, 한 반직선 위의 점, 다른 반직선 위의 점] */
  right?: readonly (readonly [Pt, Pt, Pt])[];
  /** 각 표시(G4). 꼭짓점에서 from 쪽 반직선부터 반시계로 to 쪽 반직선까지. 같은 각은 arcs 를 같게 둔다. */
  angles?: readonly Mark[];
  /** 같은 길이 표시(G6). 선분의 가운데에 빗금 count 개. 같은 길이는 count 를 같게 둔다. */
  ticks?: readonly Tick[];
};
export type Mark = { at: Pt; from: Pt; to: Pt; arcs?: 1 | 2 };
export type Tick = { on: readonly [Pt, Pt]; count?: 1 | 2 | 3 };
/** 같은 길이 빗금의 굵기. 검산은 이 굵기로 빗금을 선분과 가른다. */
export const TICK_WIDTH = 1.2;
/** 빗금의 반길이와 빗금 사이(화면 단위) */
const [TICK_HALF, TICK_GAP] = [5, 4];
/** 각 표시의 반지름(화면 단위). 둘째 호는 바깥에 */
const ARC_RADII = [16, 21] as const;
const RIGHT_SIZE = 7;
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
/** 무리함수는 근호 안이 0인 끝점을 포함한다. 쌍곡선은 한 가지씩 그린다. */
function ordinate(curve: Curve, x: number): number {
  if (!curve.type) return value(curve.c, x);
  const dx = x - (curve.xShift ?? 0);
  const y =
    curve.type === "inverse"
      ? curve.k / dx
      : (curve.amplitude ?? 1) * Math.sqrt((curve.xScale ?? 1) * dx);
  return y + (curve.yShift ?? 0);
}
function checkInterval(curve: Analytic) {
  const [a, b] = curve.on,
    h = curve.xShift ?? 0;
  const params =
    curve.type === "inverse"
      ? [curve.k]
      : [curve.amplitude ?? 1, curve.xScale ?? 1];
  if (
    ![a, b, h, curve.yShift ?? 0, ...params].every(
      (v) => Number.isFinite(v) && Math.abs(v) <= 10000,
    ) ||
    a >= b ||
    params.includes(0)
  )
    throw Error("곡선의 계수나 구간이 올바르지 않습니다.");
  if (
    curve.type === "inverse" &&
    ((a <= h && h <= b) || Math.min(Math.abs(a - h), Math.abs(b - h)) <= 1e-8)
  )
    throw Error("반비례 곡선은 점근선의 한쪽씩 그립니다.");
  if (curve.type === "radical" && ((curve.xScale ?? 1) > 0 ? a < h : b > h))
    throw Error("곡선의 범위에서 근호 안이 음수입니다.");
  if (![a, b].every((x) => Number.isFinite(ordinate(curve, x))))
    throw Error("곡선의 끝값을 읽을 수 없습니다.");
}
function xIntercepts(curve: Curve): number[] {
  if (!curve.type) return solveFor(curve.c, 0);
  const h = curve.xShift ?? 0,
    k = curve.yShift ?? 0;
  if (curve.type === "inverse") return k ? [h - curve.k / k] : [];
  const r = -k / (curve.amplitude ?? 1);
  return r < 0 ? [] : [h + (r * r) / (curve.xScale ?? 1)];
}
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
  if (
    !p.equal &&
    (p.circles?.length ||
      p.right?.length ||
      p.angles?.length ||
      p.ticks?.length)
  )
    throw Error(
      "원 · 직각 · 각 · 같은 길이 표시는 같은 축척(equal)에서만 그린다.",
    );
  for (const [v, a, b] of p.right ?? []) {
    const [u, w] = [
      [a[0] - v[0], a[1] - v[1]],
      [b[0] - v[0], b[1] - v[1]],
    ];
    if (
      Math.abs(u[0] * w[0] + u[1] * w[1]) >
      1e-9 * Math.hypot(...u) * Math.hypot(...w)
    )
      throw Error("직각 표시의 두 반직선이 수직이 아니다.");
  }
  for (const { r } of p.circles ?? [])
    if (!(r > 0)) throw Error("원의 반지름은 양수여야 한다.");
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
  const vertices = curves.flatMap((curve): Pt[] => {
    if (curve.type) {
      checkInterval(curve);
      return [];
    }
    const { c, on } = curve;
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
    ...(p.dashed ?? []).flat(),
    ...(p.circles ?? []).flatMap(({ center: [x, y], r }): Pt[] => [
      [x - r, y - r],
      [x + r, y + r],
    ]),
    ...(p.right ?? []).flat(),
    ...(p.angles ?? []).map((m) => m.at),
    ...(p.ticks ?? []).flatMap((t) => t.on),
    ...vertices.filter((v) => !Number.isNaN(v[0])),
    ...curves.flatMap(
      (curve) => curve.on?.map((x) => [x, ordinate(curve, x)] as const) ?? [],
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
  if (!axes || p.equal) {
    // 도형은 가로와 세로의 축척이 같아야 한다. 좌표축이 있어도 equal 이면 같게 한다(G1).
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

  const drawn = curves.map((curve) => {
    if (curve.type) return curve.on;
    if (curve.on) return curve.on;
    const { c } = curve;
    // y축의 이름과 붙지 않도록 그래프는 y축의 끝보다 조금 아래에서 멈춘다.
    const [bottom, ceiling] = [yr[0], yr[1] - 0.08 * (yr[1] - yr[0])];
    const cuts = [
      xr[0],
      xr[1],
      ...[bottom, ceiling].flatMap((v) => solveFor(c, v)),
    ]
      .filter((x) => x >= xr[0] && x <= xr[1])
      .sort((a, b) => a - b);
    const ok = cuts.filter((x) => {
      const y = value(c, x);
      return y >= bottom - 1e-9 && y <= ceiling + 1e-9;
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
  const stroke = (a: Pt, b: Pt, into = ink) => {
    const [s, t] = [px(a), px(b)];
    const n = Math.max(2, Math.ceil(Math.hypot(s[0] - t[0], s[1] - t[1]) / 2));
    for (let i = 0; i <= n; i++)
      into.push([
        s[0] + ((t[0] - s[0]) * i) / n,
        s[1] + ((t[1] - s[1]) * i) / n,
      ]);
  };
  const traces = curves.map((curve, i) => {
    const [a, b] = drawn[i];
    const own: Pt[] = [];
    for (let k = 0; k < 160; k++) {
      const [u, v] = [k, k + 1].map((j) => a + ((b - a) * j) / 160);
      stroke([u, ordinate(curve, u)], [v, ordinate(curve, v)], own);
    }
    return own;
  });
  ink.push(...traces.flat());
  /** 좌표축과 점선 */
  const others: Pt[] = [];
  for (const [a, b] of dashes) stroke(a, b, others);
  if (axes) {
    stroke([xr[0], 0], [xr[1], 0], others);
    stroke([0, yr[0]], [0, yr[1]], others);
  }
  ink.push(...others);
  for (const [a, b] of p.lines ?? []) stroke(a, b);
  for (const poly of p.polygons ?? [])
    poly.forEach((a, i) => stroke(a, poly[(i + 1) % poly.length]));
  /* 공통수학2 의 표시. 쓰지 않으면 아무것도 더하지 않는다. */
  const r4 = (v: number) => Math.round(v * 1e4) / 1e4;
  const back = ([u, v]: Pt): Pt => [
    r4(xr[0] + ((u - PAD) / (W - 2 * PAD)) * (xr[1] - xr[0])),
    r4(yr[0] + ((H - PAD - v) / (H - 2 * PAD)) * (yr[1] - yr[0])),
  ];
  for (const [a, b] of p.dashed ?? []) stroke(a, b);
  for (const {
    center: [x, y],
    r,
  } of p.circles ?? []) {
    const at = (k: number): Pt => [
      x + r * Math.cos((k * Math.PI) / 48),
      y + r * Math.sin((k * Math.PI) / 48),
    ];
    for (let k = 0; k < 96; k++) stroke(at(k), at(k + 1));
  }
  const ticks = (p.ticks ?? []).flatMap(({ on: [a, b], count = 1 }) => {
    const [s, t] = [px(a), px(b)];
    const len = Math.hypot(t[0] - s[0], t[1] - s[1]);
    const [dx, dy] = [(t[0] - s[0]) / len, (t[1] - s[1]) / len];
    const [mx, my] = [(s[0] + t[0]) / 2, (s[1] + t[1]) / 2];
    return Array.from({ length: count }, (_, i) => {
      const o = (i - (count - 1) / 2) * TICK_GAP;
      const [cx, cy] = [mx + dx * o, my + dy * o];
      return [
        back([cx + dy * TICK_HALF, cy - dx * TICK_HALF]),
        back([cx - dy * TICK_HALF, cy + dx * TICK_HALF]),
      ] as const;
    });
  });
  for (const [a, b] of ticks) stroke(a, b);
  const toward = (from: Pt, to: Pt, size: number): Pt => {
    const len = Math.hypot(to[0] - from[0], to[1] - from[1]);
    return [((to[0] - from[0]) / len) * size, ((to[1] - from[1]) / len) * size];
  };
  for (const [v, a, b] of p.right ?? []) {
    const c = px(v);
    const [u, w] = [toward(c, px(a), RIGHT_SIZE), toward(c, px(b), RIGHT_SIZE)];
    for (let k = 0; k <= 6; k++)
      ink.push(
        [c[0] + u[0] + (w[0] * k) / 6, c[1] + u[1] + (w[1] * k) / 6],
        [c[0] + w[0] + (u[0] * k) / 6, c[1] + w[1] + (u[1] * k) / 6],
      );
  }
  for (const { at, from, to, arcs = 1 } of p.angles ?? []) {
    const c = px(at);
    const [a0, a1] = [px(from), px(to)].map((q) =>
      Math.atan2(c[1] - q[1], q[0] - c[0]),
    );
    const sweep = (((a1 - a0) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
    for (const r of ARC_RADII.slice(0, arcs))
      for (let k = 0; k <= 24; k++) {
        const t = a0 + (sweep * k) / 24;
        ink.push([c[0] + r * Math.cos(t), c[1] - r * Math.sin(t)]);
      }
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
  /** y축의 가로 자리 */
  const top = px([0, yr[1]])[0];
  for (const d of p.dots ?? []) {
    const [x, y] = px(d.at);
    boxes.push([x - 4, y - 4, x + 4, y + 4]);
  }
  const labels: Record<string, unknown>[] = [];
  const put = (
    text: string,
    tries: readonly (readonly [Pt, Spot])[],
    fits: (box: Box) => boolean = () => true,
  ) => {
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
        ) ||
        !fits(box)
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
  // 다른 곳에서 x축과 만나는 그래프가 있으면 그 점보다 제 점에 가까워야 한다.
  const cuts = curves.flatMap((curve, i) =>
    xIntercepts(curve).filter((r) => r >= drawn[i][0] && r <= drawn[i][1]),
  );
  for (const x of p.x ?? []) {
    const foot = px([x, 0])[0];
    const others = cuts.map((r) => px([r, 0])[0]);
    put(`$${x}$`, near([x, 0], UNDER), (box) => {
      const mid = (box[0] + box[2]) / 2;
      return others.every(
        (o) =>
          Math.abs(o - foot) < 1 ||
          Math.abs(o - mid) > Math.abs(foot - mid) + 5,
      );
    });
  }
  for (const y of p.y ?? []) put(`$${y}$`, near([0, y], p.ySpots ?? BESIDE));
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
  for (const d of p.dots ?? []) if (d.name) put(d.name, near(d.at, AROUND));
  curves.forEach((curve, i) => {
    const { name } = curve;
    if (!name) return;
    const [a, b] = drawn[i];
    const own = traces[i];
    const gap = (list: readonly Pt[], [l, t, r, d]: Box) =>
      Math.min(
        ...list.map(([u, v]) =>
          Math.hypot(Math.max(l - u, 0, u - r), Math.max(t - v, 0, v - d)),
        ),
      );
    /** 다른 그래프보다 제 그래프에 가깝고, y축의 이름과 이어 읽히지 않는 자리 */
    const clear = (box: Box, more = 5) =>
      traces.every((o, j) => j === i || gap(o, box) > gap(own, box) + more) &&
      !(axes && box[1] < 46 && box[0] < top + 26 && box[2] > top - 48);
    /** 포물선이 볼록한 쪽의 바깥 */
    const outside = (box: Box) => {
      if (curve.type || curve.c.length !== 3) return true;
      const c = curve.c;
      const [u, v] = [(box[0] + box[2]) / 2, (box[1] + box[3]) / 2];
      const up = c[0] > 0;
      const tips = [own[0], own[own.length - 1]];
      // 지면의 위나 아래에서 끝난 그래프는 그 끝의 바로 바깥에 이름을 적어도 된다.
      if (!up && v > H - PAD) return true;
      if (up && tips.some((q) => Math.abs(q[0] - u) < 30 && v < q[1]))
        return true;
      const x = xr[0] + ((u - PAD) / (W - 2 * PAD)) * (xr[1] - xr[0]);
      if (x < a || x > b) return true;
      return v > px([x, value(c, x)])[1] === up;
    };
    /** 축과 점선에서도 떨어진 자리 */
    const free = (box: Box) =>
      gap(others, box) > 5 &&
      labels.every(({ at, dx, dy, text: t }) => {
        const [u, v] = px(at as unknown as Pt);
        return (
          t === "O" ||
          Math.abs(v + Number(dy) - 5 - (box[1] + box[3]) / 2) > 22 ||
          Math.abs(u + Number(dx) - (box[0] + box[2]) / 2) > 50
        );
      });
    // 오른쪽 끝과 왼쪽 끝에서 가운데로 가며 찾는다.
    const tries = Array.from(
      { length: 24 },
      (_, i) => (i % 2 ? i : 100 - i) / 100,
    )
      .concat([0.74, 0.26, 0.7, 0.3, 0.66, 0.34, 0.6, 0.4])
      .flatMap((t) => {
        const x = a + (b - a) * t;
        return near(
          [x, ordinate(curve, x)],
          [...AROUND, [-24, -10, "middle"], [24, -10, "middle"]],
        );
      });
    // 다른 그래프의 끝 옆은 되도록 피한다. 자리가 없을 때만 조건을 하나씩 푼다.
    const rules: readonly ((box: Box) => boolean)[] = [
      (box) => clear(box, 16) && outside(box) && free(box),
      (box) => clear(box) && outside(box) && free(box),
      (box) => clear(box) && outside(box),
      (box) => clear(box) && free(box),
      (box) => clear(box),
    ];
    rules.some((fits, k) => {
      try {
        put(`$${name}$`, tries, fits);
        return true;
      } catch (e) {
        if (k === rules.length - 1) throw e;
        return false;
      }
    });
  });

  return {
    version: "graph-1",
    width: W,
    height: H,
    xRange: xr,
    yRange: yr,
    ...(!axes && { axes: false }),
    ...(curves.length && {
      curves: curves.map((curve, i) => {
        const domain = [...drawn[i]];
        if (!curve.type) return { coefficients: [...curve.c], domain };
        const { type, xShift = 0, yShift = 0 } = curve;
        if (type === "inverse")
          return { type, k: curve.k, xShift, yShift, domain };
        return {
          type,
          amplitude: curve.amplitude ?? 1,
          xScale: curve.xScale ?? 1,
          xShift,
          yShift,
          domain,
        };
      }),
    }),
    ...((dashes.length ||
      p.lines?.length ||
      p.dashed?.length ||
      ticks.length) && {
      segments: [
        ...dashes.map(([a, b]) => ({ from: [...a], to: [...b], dashed: true })),
        ...(p.lines ?? []).map(([a, b]) => ({ from: [...a], to: [...b] })),
        ...(p.dashed ?? []).map(([a, b]) => ({
          from: [...a],
          to: [...b],
          dashed: true,
        })),
        ...ticks.map(([a, b]) => ({
          from: [...a],
          to: [...b],
          strokeWidth: TICK_WIDTH,
        })),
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
    ...(p.circles?.length && {
      circles: p.circles.map(({ center, r }) => ({
        center: [...center],
        radius: r,
      })),
    }),
    ...(p.right?.length && {
      rightAngles: p.right.map(([v, a, b]) => ({
        vertex: [...v],
        points: [[...a], [...b]],
        size: RIGHT_SIZE,
      })),
    }),
    ...(p.angles?.length && {
      angleArcs: p.angles.flatMap(({ at, from, to, arcs = 1 }) =>
        ARC_RADII.slice(0, arcs).map((radius) => ({
          vertex: [...at],
          from: [...from],
          to: [...to],
          radius,
        })),
      ),
    }),
    labels,
  };
}
