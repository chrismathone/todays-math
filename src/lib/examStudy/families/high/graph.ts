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
import type { Checked } from "./spec";

type Pt = readonly [number, number];
type Raw = {
  version: string;
  axes?: boolean;
  width: number;
  height: number;
  xRange: Pt;
  yRange: Pt;
  curves?: { coefficients: number[]; domain: Pt }[];
  segments?: { from: Pt; to: Pt; dashed?: boolean }[];
  polygons?: { points: Pt[] }[];
  points?: { at: Pt; open?: boolean }[];
  labels: { at: Pt; text: string; dx: number; dy: number; anchor: string }[];
};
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
};
type Value = number | Q | Sum;
/** 발문과 그림에서 다시 구한, 그림에 있어야 하는 것 */
export type Drawn = {
  curves?: readonly {
    f: Sum;
    on?: readonly [Value, Value];
    name?: string;
  }[];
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
  if (isLine(spec)) {
    const { x, spans } = readLine(spec);
    return { ...out, x, spans };
  }
  const s = spec as Raw | null | undefined;
  if (!s || s.version !== "graph-1" || !Array.isArray(s.labels))
    throw Error("풀이에 필요한 그림이 없습니다.");
  out.bars = (s.segments ?? []).filter((g) => !g.dashed).length;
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
  wanted.forEach(({ f, on }, i) => {
    const c = curves[i];
    if (!c) return;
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
  const solid = (s.segments ?? []).filter((g) => !g.dashed);
  const lines = (want.lines ?? []).map((l) => l.map(spot));
  if (
    solid.length !== lines.length ||
    !lines.every(([a, b]) => solid.some((g) => at(g.from, a) && at(g.to, b)))
  )
    out.push("선분이 다릅니다.");
  for (const g of s.segments ?? []) {
    if (!g.dashed) continue;
    const [p, foot] = [g.from, g.to];
    const known = marks.some((m) => at(spot(m.at), p));
    const down = near(p[0], foot[0]) && near(foot[1], 0);
    const side = near(p[1], foot[1]) && near(foot[0], 0);
    if (!known || !(down || side)) out.push("점선이 좌표를 가리키지 않습니다.");
  }
  /* 글자 */
  const allowed = new Set([
    ...(s.axes === false ? [] : ["O"]),
    ...marks.flatMap((m) => (m.name ? [m.name] : [])),
  ]);
  for (const l of s.labels) {
    if (numeric(l.text) !== null || allowed.has(l.text)) continue;
    const i = wanted.findIndex((c) => c.name && `$${c.name}$` === l.text);
    if (i < 0) out.push(`까닭 없는 이름표 ${l.text}`);
    else if (
      curves[i] &&
      !near(height(curves[i].coefficients, l.at[0]), l.at[1])
    )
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
  /* 곡선 */
  const paths = (body.match(/<path\b[^>]*>/g) ?? []).map((tag) =>
    [
      ...(/\sd="([^"]*)"/.exec(tag)?.[1] ?? "").matchAll(
        /(-?[\d.]+) (-?[\d.]+)/g,
      ),
    ].map((m): Pt => [Number(m[1]), Number(m[2])]),
  );
  if (paths.length !== (s.curves ?? []).length) out.push("곡선이 빠졌습니다.");
  (s.curves ?? []).forEach(({ coefficients, domain }, i) => {
    const path = paths[i];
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
    ...[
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
      const own = (s.curves ?? []).findIndex((c) =>
        near(height(c.coefficients, l.at[0]), l.at[1]),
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
