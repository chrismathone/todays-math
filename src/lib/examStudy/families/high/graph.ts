/**
 * 그림의 검산. 인쇄되는 `graph-1` 스펙과 SVG 만 읽고 저작 쪽(`plot.ts`)을 가져오지 않는다.
 * 치수선이 있는 도형(`version: 2`)은 `shapeCheck.ts`가 맡고, 부르는 쪽은 이 파일의 함수만 안다.
 *
 * `readGraph`는 학생이 그림에서 읽을 수 있는 것(축에 적힌 수, 이름이 있는 점, 변의 길이)만 돌려준다.
 * 곡선의 계수는 돌려주지 않는다. 검산이 발문과 읽은 수로 식을 다시 구하면 `graphFaults`가 그려진
 * 곡선, 꼭짓점, 교점, 끝점과 맞는지 견준다. `svgFaults`는 실제 그림의 좌표를 다시 읽는다.
 */
import { stripLabels, svgLabels } from "@/lib/figure/svgLabels";
import { approx } from "./common1/equations/check";
import { coef, degree, rat, Q, type Sum } from "./check";
import { glyphFaults } from "./glyphs";
import { isShape, readShape, shapeFaults, shapeSvgFaults } from "./shapeCheck";
import { isLine, lineFaults, readLine, type ReadSpan } from "./lineCheck";
import {
  isMapping,
  mappingFaults,
  mappingSvgFaults,
  readMapping,
  type Mapping,
} from "./mapping";
import { isVenn, readVenn, vennFaults, type ReadVenn, type Venn } from "./venn";
import type { Checked } from "./spec";

type Pt = readonly [number, number];

type Equation =
  | {
      type: "radical";
      amplitude?: number;
      xScale?: number;
      xShift?: number;
      yShift?: number;
    }
  | { type: "inverse"; k: number; xShift?: number; yShift?: number };
type PrintedCurve = (
  { coefficients: number[]; type?: "polynomial" } | Equation
) & { domain: Pt };
type Raw = {
  version: string;
  axes?: boolean;
  width: number;
  height: number;
  xRange: Pt;
  yRange: Pt;
  curves?: PrintedCurve[];
  segments?: { from: Pt; to: Pt; dashed?: boolean; strokeWidth?: number }[];
  polygons?: { points: Pt[] }[];
  points?: { at: Pt; open?: boolean }[];
  labels: { at: Pt; text: string; dx: number; dy: number; anchor: string }[];
  circles?: { center: Pt; radius: number }[];
  rightAngles?: { vertex: Pt; points: Pt[]; size?: number }[];
  angleArcs?: { vertex: Pt; from: Pt; to: Pt; radius?: number }[];
};
/** 같은 길이 빗금의 굵기(`plot.ts`의 `TICK_WIDTH`). 이 굵기의 선분은 선분이 아니라 표시다. */
const TICK = 1.2;
const isTick = (g: { strokeWidth?: number }) => g.strokeWidth === TICK;
/** 그림에서 읽은 것 */
export type Graph = {
  /** 좌표축에 적힌 수. 작은 것부터 */
  x: number[];
  y: number[];
  /** 두 좌표를 모두 읽을 수 있는 점. 점선이 두 축의 적힌 수에 닿는 것만 넣는다. 왼쪽부터 */
  marks: (readonly [number, number])[];
  /** 그 가운데 속이 빈 점 */
  hollow: (readonly [number, number])[];
  /** 그림에 적힌 이름 */
  names: string[];
  /** 도형의 치수선에 적힌 길이. 적힌 차례대로 */
  sides: number[];
  /** 도형 안에 그은 실선의 수 */
  bars: number;
  /** 치수선이 있는 도형의 점. 왼쪽 아래를 원점으로 하고 적힌 길이의 단위로 잰다. */
  points: (readonly [number, number])[];
  /** 수직선에 나타낸 해. 아래에 그은 것부터. 수직선 그림에서만 온다(`lineCheck.ts`). */
  spans?: ReadSpan[];
  /** 대응 그림에서 다시 세운 대응. 대응 그림에서만 온다(`mapping.ts`). */
  mapping?: Mapping;
  /** 벤 그림에서 다시 읽은 칸 · 빗금. 벤 그림에서만 온다(`venn.ts`). */
  venn?: ReadVenn;
};
type Value = number | Q | Sum;
/** 발문과 그림에서 다시 구한, 그림에 있어야 하는 것 */
export type Drawn = {
  curves?: readonly ((
    | { f: Sum; type?: never; on?: readonly [Value, Value] }
    | (Equation & { on: readonly [Value, Value] })
  ) & { name?: string })[];
  dots?: readonly {
    at: readonly [Value, Value];
    open?: boolean;
    name?: string;
  }[];
  polygons?: readonly (readonly (readonly [Value, Value])[])[];
  lines?: readonly (readonly [
    readonly [Value, Value],
    readonly [Value, Value],
  ])[];
  /** 치수선이 재는 두 꼭짓점 */
  lengths?: readonly (readonly [
    readonly [Value, Value],
    readonly [Value, Value],
  ])[];
  x?: readonly number[];
  y?: readonly number[];
  /** 수직선에 있어야 하는 해. 아래에 긋는 것부터 */
  spans?: readonly ReadSpan[];
  /** 공통수학2 의 표시. `plot.ts`의 같은 이름 칸과 뜻이 같다. */
  equal?: boolean;
  /** 대응 그림이 나타내야 하는 대응(`mapping.ts`) */
  mapping?: Mapping;
  /** 벤 그림이 나타내야 하는 것(`venn.ts`) */
  venn?: Venn;
  dashed?: readonly (readonly [
    readonly [Value, Value],
    readonly [Value, Value],
  ])[];
  circles?: readonly { center: readonly [Value, Value]; r: Value }[];
  right?: readonly (readonly [
    readonly [Value, Value],
    readonly [Value, Value],
    readonly [Value, Value],
  ])[];
  angles?: readonly {
    at: readonly [Value, Value];
    from: readonly [Value, Value];
    to: readonly [Value, Value];
    arcs?: number;
  }[];
  ticks?: readonly {
    on: readonly [readonly [Value, Value], readonly [Value, Value]];
    count?: number;
  }[];
};
export type CheckedFigure = Checked & { drawn: Drawn };
export const withGraph = (c: Checked, drawn: Drawn): CheckedFigure => ({
  ...c,
  drawn,
});

const size = (v: Value): number =>
  typeof v === "number" ? v : approx(v instanceof Q ? rat(v) : v)[0];
const spot = (p: readonly [Value, Value]): Pt => [size(p[0]), size(p[1])];
const near = (a: number, b: number, e = 1e-6) => Math.abs(a - b) < e;
const at = (a: Pt, b: Pt) => near(a[0], b[0]) && near(a[1], b[1]);
const numeric = (text: string) => {
  const m = /^\$(-?\d+)\$$/.exec(text);
  return m ? Number(m[1]) : null;
};
const height = (c: readonly number[], x: number) =>
  c.reduce((s, k) => s * x + k, 0);

function graphY(g: PrintedCurve, x: number) {
  if (g.type === "radical")
    return (
      (g.yShift ?? 0) +
      (g.amplitude ?? 1) * Math.sqrt((g.xScale ?? 1) * (x - (g.xShift ?? 0)))
    );
  if (g.type === "inverse")
    return (g.yShift ?? 0) + g.k / (x - (g.xShift ?? 0));
  return height(g.coefficients, x);
}
function matchesCurve(c: PrintedCurve, e: Equation) {
  if (
    c.type !== e.type ||
    "coefficients" in c ||
    !near(c.xShift ?? 0, e.xShift ?? 0) ||
    !near(c.yShift ?? 0, e.yShift ?? 0)
  )
    return false;
  if (c.type === "inverse" && e.type === "inverse")
    return near(c.k, e.k) && c.k !== 0;
  return (
    c.type === "radical" &&
    e.type === "radical" &&
    near(c.amplitude ?? 1, e.amplitude ?? 1) &&
    near(c.xScale ?? 1, e.xScale ?? 1) &&
    (c.amplitude ?? 1) !== 0 &&
    (c.xScale ?? 1) !== 0
  );
}
function visible(c: Equation & { domain: Pt }, sheet: Raw) {
  if (!Array.isArray(c.domain) || c.domain.length !== 2) return false;
  const [a, b] = c.domain,
    h = c.xShift ?? 0;
  if (!(a < b && a >= sheet.xRange[0] && b <= sheet.xRange[1])) return false;
  if (
    c.type === "inverse" &&
    (c.k === 0 ||
      (a <= h && b >= h) ||
      Math.min(Math.abs(a - h), Math.abs(b - h)) <= 1e-8)
  )
    return false;
  return [a, b].every((x) => {
    const y = graphY(c, x);
    return y >= sheet.yRange[0] && y <= sheet.yRange[1];
  });
}
const sorted = (list: readonly number[]) => [...list].sort((a, b) => a - b);

export function readGraph(spec: unknown): Graph {
  const out: Graph = {
    x: [],
    y: [],
    marks: [],
    hollow: [],
    names: [],
    sides: [],
    bars: 0,
    points: [],
  };
  if (isShape(spec)) {
    const { sides, names, points } = readShape(spec);
    return { ...out, sides, names, points };
  }
  if (isMapping(spec)) {
    const s = spec as Raw;
    return {
      ...out,
      names: s.labels.map((l) => l.text),
      mapping: readMapping(spec).mapping,
    };
  }
  if (isVenn(spec)) {
    const s = spec as Raw;
    return {
      ...out,
      names: s.labels.map((l) => l.text),
      venn: readVenn(spec).venn,
    };
  }
  if (isLine(spec)) {
    const { x, spans } = readLine(spec);
    return { ...out, x, spans };
  }
  const s = spec as Raw | null | undefined;
  if (!s || s.version !== "graph-1" || !Array.isArray(s.labels))
    throw Error("풀이에 필요한 그림이 없습니다.");
  out.bars = (s.segments ?? []).filter((g) => !g.dashed && !isTick(g)).length;
  for (const { at: p, text } of s.labels) {
    const v = numeric(text);
    if (v === null) out.names.push(text);
    else if (s.axes === false)
      throw Error("길이는 치수선으로 나타내야 합니다.");
    else if (near(p[1], 0) && near(p[0], v)) out.x.push(v);
    else if (near(p[0], 0) && near(p[1], v)) out.y.push(v);
    else throw Error(`축에 적힌 수와 자리가 다릅니다. ${text}`);
  }
  const touches = (p: Pt, foot: Pt) =>
    at(p, foot) ||
    !!s.segments?.some((g) => g.dashed && at(g.from, p) && at(g.to, foot));
  for (const { at: p, open } of s.points ?? []) {
    const x = out.x.find((v) => near(v, p[0]));
    const y = out.y.find((v) => near(v, p[1]));
    if (x === undefined || y === undefined) continue;
    if (!touches(p, [x, 0]) || !touches(p, [0, y])) continue;
    out.marks.push([x, y]);
    if (open) out.hollow.push([x, y]);
  }
  out.marks.sort((a, b) => a[0] - b[0]);
  return { ...out, x: sorted(out.x), y: sorted(out.y) };
}

export function graphFaults(spec: unknown, want: Drawn | undefined): string[] {
  const s = spec as Raw;
  if (!want) return ["그림에 있어야 하는 것을 검산하지 않았습니다."];
  if (isShape(spec))
    return shapeFaults(spec, {
      polygons: (want.polygons ?? []).map((p) => p.map(spot)),
      lines: (want.lines ?? []).map(([a, b]) => [spot(a), spot(b)]),
      lengths: (want.lengths ?? []).map(([a, b]) => [spot(a), spot(b)]),
      names: (want.dots ?? []).map((d) => ({
        at: spot(d.at),
        name: d.name ?? "",
      })),
    });
  if (isLine(spec)) return lineFaults(spec, want);
  if (isMapping(spec)) return mappingFaults(spec, want.mapping);
  if (isVenn(spec)) return vennFaults(spec, want.venn);
  const out: string[] = [];
  const same = (name: string, a: readonly number[], b: readonly number[]) => {
    if (sorted(a).join() !== sorted(b).join())
      out.push(`${name}에 적힌 수가 다릅니다. ${a.join()} / ${b.join()}`);
  };
  const read = readGraph(s);
  if (s.axes !== false) {
    same("x축", read.x, want.x ?? []);
    same("y축", read.y, want.y ?? []);
  }
  /* 곡선과 직선 */
  const curves = s.curves ?? [];
  const wanted = want.curves ?? [];
  if (curves.length !== wanted.length) out.push("곡선의 수가 다릅니다.");
  wanted.forEach((wantedCurve, i) => {
    const c = curves[i];
    if (!c) return;
    if (wantedCurve.type) {
      if (!matchesCurve(c, wantedCurve))
        out.push(i + 1 + "번째 그래프의 식이 다릅니다.");
      if (c.type !== "inverse" && c.type !== "radical") return;
      if (
        !Array.isArray(c.domain) ||
        c.domain.length !== 2 ||
        !c.domain.every((x, k) => near(x, size(wantedCurve.on[k]!))) ||
        !visible(c, s)
      )
        out.push(i + 1 + "번째 그래프의 범위가 다릅니다.");
      return;
    }
    if (
      c.type === "inverse" ||
      c.type === "radical" ||
      !Array.isArray(c.coefficients)
    ) {
      out.push(i + 1 + "번째 그래프의 식이 다릅니다.");
      return;
    }
    const { f, on } = wantedCurve;
    const d = Math.max(1, degree(f));
    const k = Array.from({ length: d + 1 }, (_, e) =>
      size(coef(f, "x", d - e)),
    );
    if (
      c.coefficients.length !== k.length ||
      !k.every((v, e) => near(v, c.coefficients[e]))
    )
      out.push(`${i + 1}번째 그래프의 식이 다릅니다.`);
    const [lo, hi] = c.domain;
    if (on) {
      if (!near(lo, size(on[0])) || !near(hi, size(on[1])))
        out.push(`${i + 1}번째 그래프의 범위가 다릅니다.`);
      return;
    }
    // 전체를 그린 그래프는 양쪽이 지면 끝에 닿아야 하고 축이 그 안에 있어야 한다.
    // 위쪽에서는 y축의 이름을 비켜 y축의 끝보다 8%만큼 아래에서 멈춘다.
    const [low, high] = s.yRange;
    const edge = (x: number) =>
      s.xRange.some((v) => near(v, x, 1e-3)) ||
      [low, high - 0.08 * (high - low)].some((v) =>
        near(v, height(c.coefficients, x), 1e-3),
      );
    const axis = d === 2 ? -k[1] / (2 * k[0]) : (lo + hi) / 2;
    if (!edge(lo) || !edge(hi) || !(lo < axis && axis < hi))
      out.push(`${i + 1}번째 그래프가 잘렸습니다.`);
  });
  /* 점과 끝점 */
  const dots = s.points ?? [];
  const marks = want.dots ?? [];
  // 점과 이름표를 함께 옮겨도, 좌표로 적힌 이름은 실제 점의 위치와 같아야 한다.
  for (const label of s.labels) {
    const pair = /^\$\((-?\d+),\s*(-?\d+)\)\$$/.exec(label.text);
    if (!pair) continue;
    const location: Pt = [Number(pair[1]), Number(pair[2])];
    if (!at(label.at, location) || !dots.some((d) => at(d.at, location)))
      out.push(`점과 이름표에 적힌 좌표가 다릅니다. ${label.text}`);
  }
  if (dots.length !== marks.length) out.push("표시한 점의 수가 다릅니다.");
  for (const m of marks) {
    const p = spot(m.at);
    const hit = dots.find((d) => at(d.at, p));
    if (!hit) out.push(`점이 제자리에 없습니다. ${m.name ?? p.join()}`);
    else if (!!hit.open !== !!m.open)
      out.push(`끝점의 포함 여부가 다릅니다. ${p.join()}`);
    if (m.name && !s.labels.some((l) => l.text === m.name && at(l.at, p)))
      out.push(`점의 이름이 제자리에 없습니다. ${m.name}`);
  }
  /* 도형과 선분 */
  const polygons = s.polygons ?? [];
  const shapes = want.polygons ?? [];
  if (
    polygons.length !== shapes.length ||
    !shapes.every(
      (shape, i) =>
        shape.length === polygons[i].points.length &&
        shape.every((p, j) => at(spot(p), polygons[i].points[j])),
    )
  )
    out.push("도형의 꼭짓점이 다릅니다.");
  const solid = (s.segments ?? []).filter((g) => !g.dashed && !isTick(g));
  const lines = (want.lines ?? []).map((l) => l.map(spot));
  if (
    solid.length !== lines.length ||
    !lines.every(([a, b]) => solid.some((g) => at(g.from, a) && at(g.to, b)))
  )
    out.push("선분이 다릅니다.");
  const dashed = (want.dashed ?? []).map((l) => l.map(spot));
  const isDashed = (g: { from: Pt; to: Pt }) =>
    dashed.some(([a, b]) => at(g.from, a) && at(g.to, b));
  if (
    !dashed.every(([a, b]) =>
      (s.segments ?? []).some((g) => g.dashed && at(g.from, a) && at(g.to, b)),
    )
  )
    out.push("점선 선분이 다릅니다.");
  for (const g of s.segments ?? []) {
    if (!g.dashed || isDashed(g)) continue;
    const [p, foot] = [g.from, g.to];
    const known = marks.some((m) => at(spot(m.at), p));
    const down = near(p[0], foot[0]) && near(foot[1], 0);
    const side = near(p[1], foot[1]) && near(foot[0], 0);
    if (!known || !(down || side)) out.push("점선이 좌표를 가리키지 않습니다.");
  }
  out.push(...markFaults(s, want));
  /* 글자 */
  const allowed = new Set([
    ...(s.axes === false ? [] : ["O"]),
    ...marks.flatMap((m) => (m.name ? [m.name] : [])),
  ]);
  for (const l of s.labels) {
    if (numeric(l.text) !== null || allowed.has(l.text)) continue;
    const i = wanted.findIndex((c) => c.name && `$${c.name}$` === l.text);
    if (i < 0) out.push(`까닭 없는 이름표 ${l.text}`);
    else if (curves[i] && !near(graphY(curves[i], l.at[0]), l.at[1]))
      out.push(`그래프의 이름이 다른 곳에 있습니다. ${l.text}`);
  }
  const texts = s.labels.map((l) => l.text);
  for (const t of [
    ...allowed,
    ...wanted.flatMap((c) => (c.name ? [`$${c.name}$`] : [])),
  ])
    if (texts.filter((v) => v === t).length !== 1) out.push(`이름표 ${t}`);
  return out;
}

/**
 * 같은 축척 · 원 · 직각 · 각 · 같은 길이 표시(공통수학2). 발문에서 다시 구한 것과 견주고,
 * 같은 표시끼리 정말 같은지(같은 수의 호는 같은 각, 같은 수의 빗금은 같은 길이)도 그림에서 다시 잰다.
 */
function markFaults(s: Raw, want: Drawn): string[] {
  const out: string[] = [];
  const ticks = (s.segments ?? []).filter(isTick);
  const marked =
    !!s.circles?.length ||
    !!s.rightAngles?.length ||
    !!s.angleArcs?.length ||
    ticks.length > 0;
  const [u, v] = [
    (s.xRange[1] - s.xRange[0]) / (s.width - 96),
    (s.yRange[1] - s.yRange[0]) / (s.height - 96),
  ];
  if ((want.equal || marked) && Math.abs(u - v) > 1e-9 * Math.max(u, v))
    out.push("가로와 세로의 축척이 다릅니다.");
  const sub = (a: Pt, b: Pt): Pt => [a[0] - b[0], a[1] - b[1]];
  const dot = (a: Pt, b: Pt) => a[0] * b[0] + a[1] * b[1];
  const cross = (a: Pt, b: Pt) => a[0] * b[1] - a[1] * b[0];
  const len = (a: Pt) => Math.hypot(a[0], a[1]);
  /* 원 */
  const circles = (want.circles ?? []).map((c) => ({
    center: spot(c.center),
    r: size(c.r),
  }));
  if (
    (s.circles ?? []).length !== circles.length ||
    !circles.every((c) =>
      (s.circles ?? []).some(
        (d) => at(d.center, c.center) && near(d.radius, c.r),
      ),
    )
  )
    out.push("원이 다릅니다.");
  /* 직각 */
  const right = (want.right ?? []).map((r) => r.map(spot));
  if (
    (s.rightAngles ?? []).length !== right.length ||
    !right.every(([c, a, b]) =>
      (s.rightAngles ?? []).some(
        (m) =>
          at(m.vertex, c) &&
          m.points.length === 2 &&
          ((at(m.points[0], a) && at(m.points[1], b)) ||
            (at(m.points[0], b) && at(m.points[1], a))),
      ),
    )
  )
    out.push("직각 표시가 다릅니다.");
  for (const m of s.rightAngles ?? []) {
    const [a, b] = m.points.map((q) => sub(q, m.vertex));
    if (!a || !b || Math.abs(dot(a, b)) > 1e-6 * len(a) * len(b))
      out.push("직각이 아닌 곳에 직각 표시가 있습니다.");
  }
  /* 각 */
  const arcs = s.angleArcs ?? [];
  const angles = (want.angles ?? []).map((m) => ({
    at: spot(m.at),
    from: spot(m.from),
    to: spot(m.to),
    arcs: m.arcs ?? 1,
  }));
  const same = (m: (typeof angles)[number]) => (a: (typeof arcs)[number]) =>
    at(a.vertex, m.at) && at(a.from, m.from) && at(a.to, m.to);
  if (
    arcs.length !== angles.reduce((n, m) => n + m.arcs, 0) ||
    !angles.every((m) => arcs.filter(same(m)).length === m.arcs)
  )
    out.push("각 표시가 다릅니다.");
  const measure = (m: (typeof angles)[number]) => {
    const [a, b] = [sub(m.from, m.at), sub(m.to, m.at)];
    const t = Math.atan2(cross(a, b), dot(a, b));
    return t < 0 ? t + 2 * Math.PI : t;
  };
  for (const k of new Set(angles.map((m) => m.arcs))) {
    const list = angles.filter((m) => m.arcs === k).map(measure);
    if (list.some((t) => !near(t, list[0], 1e-6)))
      out.push("같은 표시의 각이 크기가 다릅니다.");
  }
  /* 같은 길이 */
  const want6 = (want.ticks ?? []).map((t) => ({
    on: t.on.map(spot) as [Pt, Pt],
    count: t.count ?? 1,
  }));
  const across =
    ([a, b]: [Pt, Pt]) =>
    (g: { from: Pt; to: Pt }) => {
      const d = sub(b, a);
      const m: Pt = [(g.from[0] + g.to[0]) / 2, (g.from[1] + g.to[1]) / 2];
      const t = dot(sub(m, a), d) / dot(d, d);
      const e = 1e-3 * len(d);
      return (
        Math.abs(cross(sub(m, a), d)) / len(d) < e &&
        t > 0.3 &&
        t < 0.7 &&
        Math.abs(dot(sub(g.to, g.from), d)) < e * len(sub(g.to, g.from))
      );
    };
  if (
    ticks.length !== want6.reduce((n, t) => n + t.count, 0) ||
    !want6.every((t) => ticks.filter(across(t.on)).length === t.count)
  )
    out.push("같은 길이 표시가 다릅니다.");
  for (const k of new Set(want6.map((t) => t.count))) {
    const list = want6
      .filter((t) => t.count === k)
      .map((t) => len(sub(t.on[1], t.on[0])));
    if (list.some((l) => !near(l, list[0])))
      out.push("같은 표시의 선분이 길이가 다릅니다.");
  }
  return out;
}

/* ── 실제 그림 ─────────────────────────────────────────────────────────── */

const attr = (tag: string, name: string) =>
  Number(new RegExp(`\\s${name}="(-?[\\d.]+)"`).exec(tag)?.[1] ?? NaN);
/** 화면 좌표에서 허용하는 어긋남 */
const TOL = 0.8;

/** SVG의 좌표축, 곡선, 점, 선분, 글자를 다시 읽어 스펙과 견준다. */
export function svgFaults(spec: unknown, svg: string): string[] {
  if (isShape(spec)) return shapeSvgFaults(spec, svg);
  const s = spec as Raw;
  const out: string[] = [];
  if (!svg || !/<\/svg>\s*$/.test(svg)) return ["그림이 비어 있습니다."];
  const view = /viewBox="0 0 ([\d.]+) ([\d.]+)"/.exec(svg);
  if (!view || Number(view[1]) !== s.width || Number(view[2]) !== s.height)
    return ["그림의 크기가 다릅니다."];
  if (/\s(?:clip-path|opacity|visibility|display)=/.test(svg))
    out.push("보이지 않을 수 있는 표시가 있습니다.");
  const body = stripLabels(svg);
  const lines = (body.match(/<line\b[^>]*>/g) ?? []).map((tag) => ({
    a: [attr(tag, "x1"), attr(tag, "y1")] as Pt,
    b: [attr(tag, "x2"), attr(tag, "y2")] as Pt,
    dashed: /stroke-dasharray/.test(tag),
    axis: attr(tag, "stroke-width") === 1.4,
  }));
  /* 좌표축에서 눈금을 정한다. 축이 없는 도형은 여백에서 정한다. */
  let [x0, x1, y0, y1] = [48, s.width - 48, s.height - 48, 48];
  const axes = lines.filter((l) => l.axis);
  if (s.axes !== false) {
    const [h, v] = [
      axes.find((l) => near(l.a[1], l.b[1], 0.01)),
      axes.find((l) => near(l.a[0], l.b[0], 0.01)),
    ];
    if (!h || !v || axes.length !== 2) return ["좌표축이 없습니다."];
    [x0, x1, y0, y1] = [h.a[0], h.b[0], v.a[1], v.b[1]];
  }
  const px = ([x, y]: Pt): Pt => [
    x0 + ((x - s.xRange[0]) / (s.xRange[1] - s.xRange[0])) * (x1 - x0),
    y0 + ((y - s.yRange[0]) / (s.yRange[1] - s.yRange[0])) * (y1 - y0),
  ];
  const close = (a: Pt, b: Pt, e = TOL) =>
    Math.abs(a[0] - b[0]) <= e && Math.abs(a[1] - b[1]) <= e;
  if (s.axes !== false) {
    const [h, v] = axes;
    const o = px([0, 0]);
    if (!axes.every((l) => l === h || l === v) || Number.isNaN(o[0]))
      out.push("좌표축을 읽을 수 없습니다.");
    if (
      !axes.some((l) => near(l.a[1], o[1], TOL)) ||
      !axes.some((l) => near(l.a[0], o[0], TOL))
    )
      out.push("원점의 자리가 다릅니다.");
  }
  /* 곡선. 각 표시의 호(` A `가 든 경로)는 곡선이 아니다. */
  const tags = body.match(/<path\b[^>]*>/g) ?? [];
  const arcTags = tags.filter((tag) => /\sd="M [^"]* A /.test(tag));
  const paths = tags
    .filter((tag) => !arcTags.includes(tag))
    .map((tag) =>
      [
        ...(/\sd="([^"]*)"/.exec(tag)?.[1] ?? "").matchAll(
          /(-?[\d.]+) (-?[\d.]+)/g,
        ),
      ].map((m): Pt => [Number(m[1]), Number(m[2])]),
    );
  if (paths.length !== (s.curves ?? []).length) out.push("곡선이 빠졌습니다.");
  (s.curves ?? []).forEach((curve, i) => {
    const path = paths[i];
    if (curve.type === "radical" || curve.type === "inverse") {
      if (!path || path.length < 2 || !visible(curve, s))
        return out.push("곡선이 끊겼습니다.");
      const [start, end] = curve.domain;
      const first = px([start, graphY(curve, start)]),
        last = px([end, graphY(curve, end)]);
      if (!close(first, path[0]) || !close(last, path[path.length - 1]))
        out.push("곡선의 끝이 다릅니다.");
      // 표본을 지면에서 다시 읽는다. 수직에 가까운 곳은 가로 오차로도 확인한다.
      const high = curve.yShift ?? 0,
        shift = curve.xShift ?? 0;
      // 표본이 빠져 두 끝만 잇는 현상도 확인한다.
      const probes: Pt[] = [path[0]];
      for (let j = 1; j < path.length; j++) {
        const [u, v] = path[j - 1],
          [s, t] = path[j];
        probes.push([(u + s) / 2, (v + t) / 2], path[j]);
      }
      let prev = first[0];
      for (const [u, v] of probes) {
        const x =
          s.xRange[0] + ((u - x0) / (x1 - x0)) * (s.xRange[1] - s.xRange[0]);
        const y =
          s.yRange[0] + ((v - y0) / (y1 - y0)) * (s.yRange[1] - s.yRange[0]);
        const root =
          curve.type === "radical" ? (y - high) / (curve.amplitude ?? 1) : 0;
        const back =
          curve.type === "radical"
            ? shift + (root * root) / (curve.xScale ?? 1)
            : shift + curve.k / (y - high);
        const vertical = Math.abs(px([x, graphY(curve, x)])[1] - v);
        const horizontal = Math.abs(px([back, y])[0] - u);
        if (
          u < prev - TOL ||
          u > last[0] + TOL ||
          !(vertical <= TOL || (root >= 0 && horizontal <= TOL))
        )
          return out.push("곡선이 식과 다릅니다.");
        prev = u;
      }
      return;
    }
    const { coefficients, domain } = curve;
    if (!path || path.length < 100) return out.push("곡선이 끊겼습니다.");
    for (const [u, v] of path) {
      const x =
        s.xRange[0] + ((u - x0) / (x1 - x0)) * (s.xRange[1] - s.xRange[0]);
      const slope = Math.abs(
        px([x + 1e-4, height(coefficients, x + 1e-4)])[1] -
          px([x, height(coefficients, x)])[1],
      );
      const step = Math.abs(px([x + 1e-4, 0])[0] - px([x, 0])[0]);
      // 가파른 곳은 가로로 0.1 어긋난 것이 세로로 크게 보인다.
      const allow = TOL * Math.max(1, slope / step);
      if (Math.abs(px([x, height(coefficients, x)])[1] - v) > allow)
        return out.push("곡선이 식과 다릅니다.");
    }
    const ends = domain.map((x) => px([x, 0])[0]);
    if (
      Math.abs(path[0][0] - ends[0]) > 1.5 ||
      Math.abs(path[path.length - 1][0] - ends[1]) > 1.5
    )
      out.push("곡선의 끝이 다릅니다.");
  });
  /* 점 */
  const circles = (body.match(/<circle\b[^>]*>/g) ?? []).map((tag) => ({
    at: [attr(tag, "cx"), attr(tag, "cy")] as Pt,
    open: /fill="#(?:fff|ffffff)"/i.test(tag),
  }));
  if (circles.length !== (s.points ?? []).length) out.push("점이 빠졌습니다.");
  for (const p of s.points ?? [])
    if (!circles.some((c) => close(c.at, px(p.at)) && c.open === !!p.open))
      out.push("점의 자리나 채움이 다릅니다.");
  /* 선분과 도형 */
  const rest = lines.filter((l) => s.axes === false || !l.axis);
  if (rest.length !== (s.segments ?? []).length) out.push("선분이 빠졌습니다.");
  for (const g of s.segments ?? [])
    if (
      !rest.some(
        (l) =>
          close(l.a, px(g.from)) &&
          close(l.b, px(g.to)) &&
          l.dashed === !!g.dashed,
      )
    )
      out.push("선분의 자리가 다릅니다.");
  const shapes = (body.match(/<polygon\b[^>]*>/g) ?? [])
    .filter((tag) => /fill="none"/.test(tag))
    .map((tag) =>
      [...tag.matchAll(/(-?[\d.]+)[ ,](-?[\d.]+)/g)].map((m): Pt => [
        Number(m[1]),
        Number(m[2]),
      ]),
    );
  if (shapes.length !== (s.polygons ?? []).length)
    out.push("도형이 빠졌습니다.");
  (s.polygons ?? []).forEach(({ points }, i) => {
    if (!points.every((p, j) => shapes[i]?.[j] && close(px(p), shapes[i][j])))
      out.push("도형의 꼭짓점 자리가 다릅니다.");
  });
  /* 원 · 직각 · 각 표시 */
  const ellipses = (body.match(/<ellipse\b[^>]*>/g) ?? []).map((tag) => ({
    at: [attr(tag, "cx"), attr(tag, "cy")] as Pt,
    rx: attr(tag, "rx"),
    ry: attr(tag, "ry"),
  }));
  if (ellipses.length !== (s.circles ?? []).length)
    out.push("원이 빠졌습니다.");
  for (const c of s.circles ?? []) {
    // 데이터 단위의 원. 가로와 세로의 축척이 다르면 타원이 된다(대응 그림 — `mapping.ts`).
    const rx = (c.radius / (s.xRange[1] - s.xRange[0])) * (x1 - x0);
    const ry = (c.radius / (s.yRange[1] - s.yRange[0])) * Math.abs(y1 - y0);
    if (
      !ellipses.some(
        (e) =>
          close(e.at, px(c.center)) &&
          near(e.rx, rx, TOL) &&
          near(e.ry, ry, TOL),
      )
    )
      out.push("원의 자리나 크기가 다릅니다.");
  }
  const corners = (body.match(/<polyline\b[^>]*>/g) ?? []).map((tag) =>
    [...tag.matchAll(/(-?[\d.]+),(-?[\d.]+)/g)].map((m): Pt => [
      Number(m[1]),
      Number(m[2]),
    ]),
  );
  if (corners.length !== (s.rightAngles ?? []).length)
    out.push("직각 표시가 빠졌습니다.");
  for (const m of s.rightAngles ?? []) {
    const c = px(m.vertex);
    const d = (q: Pt) => Math.hypot(q[0] - c[0], q[1] - c[1]);
    if (
      !corners.some(
        (q) =>
          q.length === 3 && d(q[0]) < 13 && d(q[2]) < 13 && d(q[1]) > d(q[0]),
      )
    )
      out.push("직각 표시의 자리가 다릅니다.");
  }
  const arcStarts = arcTags.map((tag) => {
    const m = /\sd="M (-?[\d.]+) (-?[\d.]+) A ([\d.]+)/.exec(tag);
    return { at: [Number(m?.[1]), Number(m?.[2])] as Pt, r: Number(m?.[3]) };
  });
  if (arcStarts.length !== (s.angleArcs ?? []).length)
    out.push("각 표시가 빠졌습니다.");
  for (const a of s.angleArcs ?? []) {
    const c = px(a.vertex);
    const r = a.radius ?? 18;
    if (
      !arcStarts.some(
        (q) =>
          near(q.r, r, 0.01) &&
          near(Math.hypot(q.at[0] - c[0], q.at[1] - c[1]), r, TOL),
      )
    )
      out.push("각 표시의 자리가 다릅니다.");
  }
  /* 글자의 모양, 자리와 겹침 */
  out.push(...glyphFaults(svg));
  const labels = svgLabels(svg);
  const own = s.axes === false ? [] : ["x", "y"];
  if (
    [...s.labels.map((l) => l.text.replaceAll("$", "")), ...own]
      .sort()
      .join() !==
    labels
      .map((l) => l.text.replaceAll("$", ""))
      .sort()
      .join()
  )
    out.push("이름표가 다릅니다.");
  for (const l of s.labels) {
    const [x, y] = px(l.at);
    if (
      !labels.some(
        (v) =>
          v.text.replaceAll("$", "") === l.text.replaceAll("$", "") &&
          close([v.x, v.y], [x + l.dx, y + l.dy]),
      )
    )
      out.push(`이름표의 자리가 다릅니다. ${l.text}`);
  }
  const boxes = labels.map((l) => {
    const w = l.width ?? l.text.length * l.fontSize * 0.55;
    const left =
      l.anchor === "start" ? l.x : l.anchor === "end" ? l.x - w : l.x - w / 2;
    return {
      text: l.text,
      box: [
        left,
        l.baseline - (l.ascent ?? l.fontSize * 0.7),
        left + w,
        l.baseline + (l.descent ?? 0),
      ] as const,
    };
  });
  const strokes: Pt[] = [
    ...[
      // 곡선의 꺾은 점 사이도 이어서 본다. 점만 보면 작은 글자를 지나쳐도 모른다.
      ...paths.flatMap((q) => q.slice(1).map((b, i) => [q[i], b] as const)),
    ].flatMap(([a, b]) =>
      Array.from({ length: 12 }, (_, i): Pt => [
        a[0] + ((b[0] - a[0]) * i) / 11,
        a[1] + ((b[1] - a[1]) * i) / 11,
      ]),
    ),
    ...ellipses.flatMap((e) =>
      Array.from({ length: 120 }, (_, i): Pt => [
        e.at[0] + e.rx * Math.cos((i * Math.PI) / 60),
        e.at[1] + e.ry * Math.sin((i * Math.PI) / 60),
      ]),
    ),
    ...[
      ...corners.flatMap((q) => q.slice(1).map((b, i) => [q[i], b] as const)),
      ...lines.map((l) => [l.a, l.b] as const),
      ...shapes.flatMap((p) =>
        p.map((a, i) => [a, p[(i + 1) % p.length]] as const),
      ),
    ].flatMap(([a, b]) =>
      Array.from({ length: 200 }, (_, i): Pt => [
        a[0] + ((b[0] - a[0]) * i) / 199,
        a[1] + ((b[1] - a[1]) * i) / 199,
      ]),
    ),
  ];
  boxes.forEach(({ text, box }, i) => {
    if (box[0] < 0 || box[1] < 0 || box[2] > s.width || box[3] > s.height)
      out.push(`이름표가 밖으로 나갑니다. ${text}`);
    if (
      strokes.some(
        ([u, v]) => u > box[0] && u < box[2] && v > box[1] && v < box[3],
      )
    )
      out.push(`이름표가 선과 겹칩니다. ${text}`);
    for (const o of boxes.slice(i + 1))
      if (
        o.box[0] < box[2] &&
        o.box[2] > box[0] &&
        o.box[1] < box[3] &&
        o.box[3] > box[1]
      )
        out.push(`이름표끼리 겹칩니다. ${text} ${o.text}`);
  });
  if (s.axes !== false) out.push(...reading(s, px, paths, boxes));
  if (isMapping(spec)) out.push(...mappingSvgFaults(svg));
  return [...new Set(out)];
}

type Named = { text: string; box: readonly [number, number, number, number] };
/** 겹치지 않아도 다른 것의 이름으로 읽히는 이름표 */
function reading(
  s: Raw,
  px: (p: Pt) => Pt,
  paths: readonly Pt[][],
  boxes: readonly Named[],
): string[] {
  const out: string[] = [];
  const plain = (text: string) => text.replaceAll("$", "").replace(/\s/g, "");
  const away = (path: readonly Pt[], [l, t, r, d]: Named["box"]) =>
    Math.min(
      ...path.slice(1).flatMap((b, i) =>
        Array.from({ length: 5 }, (_, k) => {
          const [u, v] = [0, 1].map(
            (e) => path[i][e] + ((b[e] - path[i][e]) * k) / 4,
          );
          return Math.hypot(
            Math.max(l - u, 0, u - r),
            Math.max(t - v, 0, v - d),
          );
        }),
      ),
    );
  const mark = boxes.find((b) => plain(b.text) === "y");
  for (const l of s.labels) {
    const label = boxes.find((b) => plain(b.text) === plain(l.text));
    if (!label || !mark) continue;
    const { box } = label;
    const mid = (box[0] + box[2]) / 2;
    if (plain(l.text).includes("=")) {
      const own = (s.curves ?? []).findIndex(
        (c) =>
          (!c.type ||
            c.type === "polynomial" ||
            (l.at[0] >= c.domain[0] && l.at[0] <= c.domain[1])) &&
          near(graphY(c, l.at[0]), l.at[1]),
      );
      const list = paths.map((p) => away(p, box));
      if (own < 0 || list.some((d, i) => i !== own && d < list[own] + 3))
        out.push(`이름이 다른 그래프에 더 가깝습니다. ${l.text}`);
      if (list[own] > 16) out.push(`이름이 그래프에서 멉니다. ${l.text}`);
      if (
        box[1] < mark.box[3] &&
        box[3] > mark.box[1] &&
        box[0] < mark.box[2] + 20 &&
        box[2] > mark.box[0] - 20
      )
        out.push(`이름이 y축의 이름과 이어 읽힙니다. ${l.text}`);
    } else if (numeric(l.text) !== null && near(l.at[1], 0)) {
      const foot = px(l.at);
      for (const path of paths)
        path.slice(1).forEach((b, i) => {
          const a = path[i];
          if ((a[1] - foot[1]) * (b[1] - foot[1]) > 0) return;
          const cut = (a[0] + b[0]) / 2;
          if (
            Math.abs(cut - foot[0]) > 2 &&
            Math.abs(cut - mid) < Math.abs(foot[0] - mid) + 3
          )
            out.push(`x축의 수가 다른 점에 더 가깝습니다. ${l.text}`);
        });
    }
  }
  return out;
}
