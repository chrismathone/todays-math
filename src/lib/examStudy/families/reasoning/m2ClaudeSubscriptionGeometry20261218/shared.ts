import { stableStringify } from "../../../identity";
import type { MethodMark } from "../types";

/** Shared notation and figure helpers for the 2026-12-18 subscription geometry cohort. */
export const tex = String.raw;
export const R = (name: string) => `\\mathrm{${name}}`;
/** A point name standing alone in prose. */
export const pt = (name: string) => `$${R(name)}$`;
export const seg = (name: string) => `\\overline{${R(name)}}`;
export const line = (name: string) => `\\overleftrightarrow{${R(name)}}`;
export const ray = (name: string) => `\\overrightarrow{${R(name)}}`;
export const ang = (name: string) => `\\angle ${R(name)}`;
export const tri = (name: string) => `\\triangle ${R(name)}`;
export const quad = (name: string) => `\\square ${R(name)}`;
export const deg = (value: number) => `${value}^{\\circ}`;

export function mark(
  full: string,
  partial: string,
  alternative: string,
  error: string,
): MethodMark {
  return { full, partial, alternative, error };
}

export type XY = readonly [number, number];
// No tick marks: adoption counts every <line> as a segment, so ticks would let a
// missing segment pass unnoticed. Equal lengths are stated in the prompt.
type SegmentStyle = { dash?: true };
export interface FigureInput {
  /** Mathematical coordinates with y pointing up. */
  points: Record<string, XY>;
  /** Points that receive a letter. Every other point is an unnamed helper. */
  labelled: string;
  segments: readonly (readonly [string, string, SegmentStyle?])[];
  rights?: readonly (readonly [string, string, string])[];
  arcs?: readonly (readonly [string, string, string, number])[];
  /** Turn the drawing so that base[0] → base[1] runs left to right, with `up` above it. */
  base?: readonly [string, string];
  up?: string;
  /** Circles as [centre, radius in the same units as the points]. */
  circles?: readonly (readonly [string, number])[];
}

function orient(input: FigureInput): Record<string, XY> {
  if (!input.base) return input.points;
  const [p, q] = input.base.map((n) => input.points[n]);
  const t = -Math.atan2(q[1] - p[1], q[0] - p[0]);
  const turned: Record<string, [number, number]> = {};
  for (const [n, [x, y]] of Object.entries(input.points))
    turned[n] = [
      x * Math.cos(t) - y * Math.sin(t),
      x * Math.sin(t) + y * Math.cos(t),
    ];
  const flip = input.up && turned[input.up][1] < turned[input.base[0]][1];
  if (flip) for (const n of Object.keys(turned)) turned[n][1] *= -1;
  return turned;
}

// The engine checks collinearity to 1e-7 of a segment, so keep six decimals.
const round = (value: number) => Math.round(value * 1e6) / 1e6 || 0;

/** Fit the drawing in a fixed box and place each letter away from the figure. */
export function figure(input: FigureInput) {
  const source = orient(input);
  const names = Object.keys(source);
  const rim = (input.circles ?? []).flatMap(([c, r]) => [
    [source[c][0] - r, source[c][1] - r],
    [source[c][0] + r, source[c][1] + r],
  ]);
  const xs = [...names.map((n) => source[n][0]), ...rim.map((p) => p[0])];
  const ys = [...names.map((n) => source[n][1]), ...rim.map((p) => p[1])];
  const [x0, x1, y0, y1] = [
    Math.min(...xs),
    Math.max(...xs),
    Math.min(...ys),
    Math.max(...ys),
  ];
  const scale = 260 / Math.max(x1 - x0, y1 - y0);
  const points: Record<string, [number, number]> = {};
  for (const n of names) {
    const [x, y] = source[n];
    points[n] = [round((x - x0) * scale), round((y1 - y) * scale)];
  }
  // The engine searches label positions that clear every line and label.
  const labels: Record<string, { text: string }> = {};
  for (const n of Array.from(input.labelled)) labels[n] = { text: n };
  const segments: Record<string, unknown> = {};
  for (const [p, q, style] of input.segments) {
    segments[p + q] = style?.dash ? { points: [p, q], dash: "4 3" } : [p, q];
  }
  const angles: Record<string, unknown> = {};
  for (const [v, p, q] of input.rights ?? [])
    angles[`r${v}${p}${q}`] = {
      vertex: v,
      points: [p, q],
      right: true,
      radius: 9,
    };
  for (const [v, p, q, count] of input.arcs ?? [])
    angles[`a${v}${p}${q}`] = {
      vertex: v,
      points: [p, q],
      arcs: count,
      radius: 16,
    };
  return {
    version: 2,
    style: { font_size: 15, padding: 22 },
    points,
    labels,
    segments,
    ...(Object.keys(angles).length && { angles }),
    ...(input.circles?.length && {
      circles: Object.fromEntries(
        input.circles.map(([c, r]) => [
          `o${c}`,
          { center: c, radius: round(r * scale) },
        ]),
      ),
    }),
  };
}

export const sameFigure = (a: unknown, b: unknown) =>
  stableStringify(a ?? null) === stableStringify(b ?? null);

/** Read every integer printed as `=N$` or `$N$` in order. */
export function printedIntegers(content: string): number[] {
  return Array.from(
    content.matchAll(/(?:=|\$)(-?\d+)(?:\^\{\\circ\})?\$/gu),
    ([, n]) => Number(n),
  );
}

export const near = (a: number, b: number) => Math.abs(a - b) < 1e-6;
export const dist = (p: XY, q: XY) => Math.hypot(p[0] - q[0], p[1] - q[1]);
/** Foot of the perpendicular from p to line ab. */
export function foot(p: XY, a: XY, b: XY): XY {
  const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
  const t = ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy);
  return [a[0] + t * dx, a[1] + t * dy];
}
/** Intersection of lines ab and cd. */
export function meet(a: XY, b: XY, c: XY, d: XY): XY {
  const [r, s] = [
    [b[0] - a[0], b[1] - a[1]],
    [d[0] - c[0], d[1] - c[1]],
  ];
  const det = r[0] * s[1] - r[1] * s[0];
  const t = ((c[0] - a[0]) * s[1] - (c[1] - a[1]) * s[0]) / det;
  return [a[0] + t * r[0], a[1] + t * r[1]];
}
/** Angle at v between rays vp and vq, in degrees. */
export function angleAt(v: XY, p: XY, q: XY) {
  const a = Math.atan2(p[1] - v[1], p[0] - v[0]);
  const b = Math.atan2(q[1] - v[1], q[0] - v[0]);
  let d = Math.abs(a - b) * (180 / Math.PI);
  if (d > 180) d = 360 - d;
  return d;
}
export const polar = (r: number, degrees: number): XY => [
  r * Math.cos((degrees * Math.PI) / 180),
  r * Math.sin((degrees * Math.PI) / 180),
];
/** Twice the signed area of triangle abc. */
export const cross = (a: XY, b: XY, c: XY) =>
  (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
export const area = (...ps: XY[]) =>
  Math.abs(
    ps.reduce(
      (s, p, i) =>
        s +
        p[0] * ps[(i + 1) % ps.length][1] -
        ps[(i + 1) % ps.length][0] * p[1],
      0,
    ),
  ) / 2;
export function integer(value: number, what: string) {
  const n = Math.round(value);
  if (!near(value, n)) throw Error(`${what}이(가) 정수가 아닙니다.`);
  return n;
}
