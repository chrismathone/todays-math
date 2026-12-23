import type { ArithmeticV2Answer } from "../../types";
import {
  coprime,
  isSurd,
  shown,
  surd,
  surdText,
  surdValue,
} from "./algebraShared";
import { power } from "./calculusShared";
import { point, type End } from "./solutions";

/** 기하의 답은 좌표 · 길이 · 방정식의 묶음이다. 좌표와 길이는 모두 (n + k√r)/d 의 네 정수로 적는다. */
export const whole = (n: number, d = 1): End => point(n, d);
export const root = (n: number, d = 1): End => surd(0, 1, n * d, d);
export const isWhole = (n: number) => Number.isInteger(Math.sqrt(n));

export const near = (a: number, b: number, e = 1e-7) =>
  Math.abs(a - b) <= e * Math.max(1, Math.abs(a), Math.abs(b));
export const distance = (a: readonly number[], b: readonly number[]) =>
  Math.hypot(...a.map((x, i) => x - b[i]));
export const dot = (a: readonly number[], b: readonly number[]) =>
  a.reduce((sum, x, i) => sum + x * b[i], 0);

// ───────────────────────── 답의 조각 ─────────────────────────

export type Field = {
  size: number;
  text: (v: readonly number[], t: boolean) => string;
  ok: (v: readonly number[]) => boolean;
  /** 검산에 쓰는 값. */
  values: (v: readonly number[]) => number[];
};
const COMMA = (t: boolean) => (t ? ",\\ \\allowbreak " : ", ");
const split = (v: readonly number[], fields: readonly Field[]) => {
  let at = 0;
  return fields.map((f) => v.slice(at, (at += f.size)));
};
const chain = (
  fields: readonly Field[],
  text: (parts: string[], t: boolean) => string,
): Field => ({
  size: fields.reduce((sum, f) => sum + f.size, 0),
  text: (v, t) =>
    text(
      split(v, fields).map((part, i) => fields[i].text(part, t)),
      t,
    ),
  ok: (v) => split(v, fields).every((part, i) => fields[i].ok(part)),
  values: (v) => split(v, fields).flatMap((part, i) => fields[i].values(part)),
});

/** 수 하나 (n + k√r)/d. */
export const NUMBER: Field = {
  size: 4,
  text: surdText,
  ok: isSurd,
  values: (v) => [surdValue(v)],
};
/** 좌표 또는 성분 (a, b) · (a, b, c). */
export const spotField = (dimension: number): Field =>
  chain(Array<Field>(dimension).fill(NUMBER), (parts, t) => tuple(parts, t));
/** 같은 꼴 여럿. 값이 큰 것부터 놓인 것만 받는다. */
export const several = (n: number, field: Field): Field => {
  const all = chain(Array<Field>(n).fill(field), (parts, t) =>
    parts.map((p) => (t ? `{${p}}` : p)).join(COMMA(t)),
  );
  return {
    ...all,
    ok(v) {
      if (!all.ok(v)) return false;
      const list = split(v, Array<Field>(n).fill(field)).map(field.values);
      return list.every((x, i) => !i || order(list[i - 1], x) < 0);
    },
  };
};
export const order = (a: readonly number[], b: readonly number[]) => {
  for (let i = 0; i < a.length; i++) if (!near(a[i], b[i])) return b[i] - a[i];
  return 0;
};
/** 좌표축에 수직인 직선: [0 | 1, 수] = x=수 | y=수. */
export const LEVEL: Field = {
  size: 5,
  text: ([axis, ...v], t) => `${axis ? "y" : "x"}=${surdText(v, t)}`,
  ok: ([axis, ...v]) => (axis === 0 || axis === 1) && isSurd(v),
  values: ([axis, ...v]) => [axis, surdValue(v)],
};
export const named = (label: string, field: Field): Field => ({
  ...field,
  text: (v, t) =>
    t
      ? `{\\text{${label}: }{${field.text(v, t)}}}`
      : `${label}: ${field.text(v, t)}`,
});

/** 조각을 이어 답 하나로. */
export const answerOf = (...fields: readonly Field[]) => {
  const all =
    fields.length === 1
      ? fields[0]
      : chain(fields, (parts, t) => parts.join(COMMA(t)));
  const form = shown(
    fields.length === 1 && fields[0] === NUMBER ? "surd" : "expression",
    all.text,
    (v) => v.length === all.size && all.ok(v),
  );
  return {
    write: (...v: readonly (number | readonly number[])[]) =>
      form.write(...v.flatMap((x) => (typeof x === "number" ? [x] : [...x]))),
    read(answer: ArithmeticV2Answer): number[] | null {
      const v = form.read(answer);
      return v && all.values(v);
    },
  };
};
export const ONE = answerOf(NUMBER);
/** 답이 수 하나이고 그 값이 x 인가. */
export const isOne = (answer: ArithmeticV2Answer, x: number) => {
  const v = ONE.read(answer);
  return v !== null && near(v[0], x);
};
/** 여러 점을 답의 차례(값이 큰 것부터)로 늘어놓는다. */
export const sorted = (list: readonly (readonly End[])[]) =>
  [...list]
    .sort((a, b) => order(a.map(surdValue), b.map(surdValue)))
    .map((p) => p.flat());

// ───────────────────────── 글 ─────────────────────────

export const tuple = (v: readonly (number | string)[], t: boolean) =>
  `(${v.join(t ? ",\\ " : ", ")})`;
/** 이름 붙은 점 A(1, 2, 3). */
export const spotOf = (
  name: string,
  v: readonly (number | string)[],
  t: boolean,
) => `${t ? `\\mathrm{${name}}` : name}${tuple(v, t)}`;
/** 이름표가 붙은 조건 여럿: «초점: (3, 0), 준선: x=-3». */
export const facts = (
  list: readonly (readonly [string, string])[],
  t: boolean,
) =>
  list
    .map(([label, body]) =>
      t ? `{\\text{${label}: }{${body}}}` : `${label}: ${body}`,
    )
    .join(t ? ",\\quad\\allowbreak " : ", ");

/** 계수와 몸으로 된 항들의 합. 몸이 "" 이면 상수항이다. */
export const sumOf = (terms: readonly (readonly [number, string])[]) => {
  let out = "";
  for (const [k, body] of terms) {
    if (!k) continue;
    const size = Math.abs(k);
    const one = `${size === 1 && body ? "" : size}${body}`;
    out += out ? ` ${k < 0 ? "-" : "+"} ${one}` : `${k < 0 ? "-" : ""}${one}`;
  }
  return out || "0";
};
/** (x − p). p 가 0 이면 괄호 없이 x. */
export const moved = (letter: string, p: number) =>
  p ? `(${letter} ${p < 0 ? "+" : "-"} ${Math.abs(p)})` : letter;
/** k(x − p) */
export const scaled = (k: number, letter: string, p: number) => {
  const body = moved(letter, p);
  if (k === 1) return p ? body.slice(1, -1) : body;
  return `${k === -1 ? "-" : k}${body}`;
};
/** 수 계수를 문자 앞에 붙인다: 2x, √2x, (3/4)x. */
export const lead = (v: readonly number[], body: string, t: boolean) => {
  const s = surdText(v, t);
  if (s === "1") return body;
  if (s === "-1") return `-${body}`;
  if (t || (v[3] === 1 && (v[0] === 0 || v[1] === 0))) return `${s}${body}`;
  return s.startsWith("-") ? `-(${s.slice(1)})${body}` : `(${s})${body}`;
};

// ───────────────────────── 포물선 ─────────────────────────

/** [축, k, p, q]: 축 0 = (y−q)²=k(x−p), 축 1 = (x−p)²=k(y−q). */
export type Parabola = readonly [number, number, number, number];
export const parabolaText = ([axis, k, p, q]: readonly number[], t: boolean) =>
  axis
    ? `${power(moved("x", p), 2, t)}=${scaled(k, "y", q)}`
    : `${power(moved("y", q), 2, t)}=${scaled(k, "x", p)}`;
export const PARABOLA: Field = {
  size: 4,
  text: parabolaText,
  ok: ([axis, k]) => (axis === 0 || axis === 1) && k !== 0,
  values: (v) => [...v],
};
/** 곡선 위의 점 여럿. */
export const onParabola = ([axis, k, p, q]: readonly number[]) =>
  [-5, -2, 0, 1, 3, 7].map((s) =>
    axis ? [p + s, q + (s * s) / k] : [p + (s * s) / k, q + s],
  );
/** 초점 · 준선 (분수). */
export const focusOf = ([axis, k, p, q]: readonly number[]): [End, End] =>
  axis ? [whole(p), whole(4 * q + k, 4)] : [whole(4 * p + k, 4), whole(q)];
export const directrixOf = ([axis, k, p, q]: readonly number[]) => [
  axis,
  ...whole(4 * (axis ? q : p) - k, 4),
];
/** 축 0: y² + Ey + Dx + F = 0, 축 1: x² + Dx + Ey + F = 0. [축, D, E, F] */
export const generalParabola = (
  [axis, D, E, F]: readonly number[],
  t: boolean,
) =>
  `${sumOf(
    axis
      ? [
          [1, power("x", 2, t)],
          [D, "x"],
          [E, "y"],
          [F, ""],
        ]
      : [
          [1, power("y", 2, t)],
          [E, "y"],
          [D, "x"],
          [F, ""],
        ],
  )}=0`;
export const GENERAL_PARABOLA: Field = {
  size: 4,
  text: generalParabola,
  ok: ([axis]) => axis === 0 || axis === 1,
  values: (v) => [...v],
};

// ───────────────────────── 타원 · 쌍곡선 ─────────────────────────

/** [종류, A, B, p, q]: 0 = 타원, 1 = 쌍곡선(=1), 2 = 쌍곡선(=−1). A 는 x, B 는 y 아래의 수. */
export type Conic = readonly [number, number, number, number, number];
const under = (letter: string, p: number, d: number, t: boolean) => {
  const top = power(moved(letter, p), 2, t);
  return d === 1 ? top : t ? `\\frac{${top}}{${d}}` : `${top}/${d}`;
};
export const conicText = ([kind, A, B, p, q]: readonly number[], t: boolean) =>
  `${under("x", p, A, t)} ${kind ? "-" : "+"} ${under("y", q, B, t)}=${kind === 2 ? -1 : 1}`;
export const CONIC: Field = {
  size: 5,
  text: conicText,
  ok: ([kind, A, B]) =>
    A > 0 && B > 0 && (kind === 0 ? A !== B : kind === 1 || kind === 2),
  values: (v) => [...v],
};
export const onConic = ([kind, A, B, p, q]: readonly number[]): number[][] => {
  const [a, b] = [Math.sqrt(A), Math.sqrt(B)];
  if (!kind)
    return [0.3, 1.2, 2.5, 3.9, 5.1].map((s) => [
      p + a * Math.cos(s),
      q + b * Math.sin(s),
    ]);
  return [-0.7, 0.4, 1.1].flatMap((s) =>
    [1, -1].map((sign) =>
      kind === 1
        ? [p + sign * a * Math.cosh(s), q + b * Math.sinh(s)]
        : [p + a * Math.sinh(s), q + sign * b * Math.cosh(s)],
    ),
  );
};
/** 두 초점. */
export const fociOf = ([kind, A, B, p, q]: readonly number[]): End[][] => {
  const across = kind === 0 ? A > B : kind === 1;
  const w = kind === 0 ? Math.abs(A - B) : A + B;
  return [1, -1].map((s) =>
    across ? [surd(p, s, w, 1), whole(q)] : [whole(p), surd(q, s, w, 1)],
  );
};
/** 두 초점에서의 거리의 합(타원) · 차(쌍곡선)가 곡선 위에서 한결같은가. 두 초점은 이것으로 정해진다. */
export const areFoci = (
  curve: readonly number[],
  f: readonly number[],
  g: readonly number[],
) => {
  if (distance(f, g) < 1e-6) return false;
  const sizes = onConic(curve).map((p) =>
    curve[0]
      ? Math.abs(distance(p, f) - distance(p, g))
      : distance(p, f) + distance(p, g),
  );
  return sizes[0] > 1e-6 && sizes.every((s) => near(s, sizes[0], 1e-6));
};
/** mx² ± ny² + Dx + Ey + F = 0 */
export const generalConic = ([m, n, D, E, F]: readonly number[], t: boolean) =>
  `${sumOf([
    [m, power("x", 2, t)],
    [n, power("y", 2, t)],
    [D, "x"],
    [E, "y"],
    [F, ""],
  ])}=0`;

// ───────────────────────── 공간 ─────────────────────────

/** ax + by + cz + d */
export const spaceText = ([a, b, c, d]: readonly number[]) =>
  sumOf([
    [a, "x"],
    [b, "y"],
    [c, "z"],
    [d, ""],
  ]);
export const spaceEquation = (v: readonly number[]) => `${spaceText(v)}=0`;
/** 서로소로 줄이고 맨 앞의 계수를 양수로. */
export const reduced = (v: readonly number[]) => {
  const g = v.reduce((m, n) => {
    let [x, y] = [Math.abs(m), Math.abs(n)];
    while (y) [x, y] = [y, x % y];
    return x;
  }, 0);
  const s = (v.find((n) => n) ?? 1) < 0 ? -g : g;
  return v.map((n) => n / s || 0);
};
/** 평면 [a, b, c, d]: ax + by + cz + d = 0. */
export const SPACE_PLANE: Field = {
  size: 4,
  text: spaceEquation,
  ok: (v) =>
    v.slice(0, 3).some((n) => n) && coprime(...v) && v.find((n) => n)! > 0,
  values: (v) => [...v],
};
/** (x−a)² + (y−b)² + (z−c)² = r² */
export const sphereText = ([a, b, c, w]: readonly number[], t: boolean) =>
  `${[
    ["x", a],
    ["y", b],
    ["z", c],
  ]
    .map(([l, p]) => power(moved(l as string, p as number), 2, t))
    .join(" + ")}=${w}`;
export const SPHERE: Field = {
  size: 4,
  text: sphereText,
  ok: (v) => v[3] > 0,
  values: (v) => [...v],
};
/** x² + y² + z² + Ax + By + Cz + D = 0 */
export const generalSphere = (
  [A, B, C, D]: readonly number[],
  t: boolean,
  last = "",
) =>
  `${sumOf([
    [1, power("x", 2, t)],
    [1, power("y", 2, t)],
    [1, power("z", 2, t)],
    [A, "x"],
    [B, "y"],
    [C, "z"],
    [D, last],
  ])}=0`;
/** 구 위의 점 여럿. */
export const onSphere = ([a, b, c, w]: readonly number[]) => {
  const r = Math.sqrt(w);
  return [
    [0.4, 0.3],
    [1.3, 2.1],
    [2.2, 4],
    [2.9, 5.5],
    [0.9, 3.2],
  ].map(([u, s]) => [
    a + r * Math.sin(u) * Math.cos(s),
    b + r * Math.sin(u) * Math.sin(s),
    c + r * Math.cos(u),
  ]);
};

// ───────────────────────── 벡터 ─────────────────────────

/** 벡터 a. 글에서는 화살표를 결합 문자로 얹는다. */
export const vec = (name: string, t: boolean) =>
  t ? `\\vec{${name}}` : `${name}\u20d7`;
export const arrow = (name: string, t: boolean) =>
  t ? `\\overrightarrow{\\mathrm{${name}}}` : `${name}\u20d7`;
export const size = (body: string, t: boolean) =>
  // 세로줄의 높이가 문자마다 달라지지 않게 늘어나지 않는 줄을 쓰고, 줄 끝에서 끊기지 않게 묶는다.
  t ? `{|${body}|}` : `|${body}|`;
