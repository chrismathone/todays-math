/**
 * 부등식 차시(HC10223~HC10226)의 검산 도구. 인쇄된 부등식만 읽고 저작 쪽(`kit.ts`, `mp.ts`)을 가져오지 않는다.
 *
 * 저작 쪽은 이항하고 양변을 나누거나 범위를 나누어 푼다. 검산은 그렇게 풀지 않는다. 절댓값 안의 식과
 * 양변의 차가 0이 되는 점을 모두 찾아 수직선을 나누고, 그 점들과 그 사이의 한 점에서 부등식이
 * 참인지를 정확한 값으로 따져 해를 모은다. 문자의 범위를 구할 때도 같은 방법으로 문자의 축을 나눈다.
 */
import {
  E,
  Q,
  coef,
  degree,
  isNil,
  minus,
  n,
  need,
  plus,
  put,
  q,
  rat,
  scale,
  times,
  val,
  type Sum,
} from "../../check";
import { approx, quadRoots, isReal, write } from "../equations/check";

export type End = { v: Sum; in: boolean };
/** 구간 하나. 끝이 없으면 그 쪽이 없다. 양 끝이 같으면 한 점이다. */
export type Iv = { lo?: End; hi?: End };
/** 서로 떨어진 구간을 작은 것부터 모은 해 */
export type Region = Iv[];
export type Value = Sum | number | Q;

export const num = (v: Value): Sum =>
  typeof v === "number" ? n(v) : v instanceof Q ? rat(v) : v;
export const size = (v: Value) => approx(num(v))[0];
/** 정확한 값의 부호 */
export function sign(v: Value): -1 | 0 | 1 {
  const s = num(v);
  if (isNil(s)) return 0;
  const a = size(s);
  need(Math.abs(a) > 1e-12, "부호를 정할 수 없습니다.");
  return a > 0 ? 1 : -1;
}
const abs = (v: Sum) => (sign(v) < 0 ? scale(v, -1) : v);

/* ── 읽기 ─────────────────────────────────────────────────────────────── */

const RELATION = /(\\le(?:q)?(?![a-zA-Z])|\\ge(?:q)?(?![a-zA-Z])|<|>)/;
export type Rel = "<" | ">" | "le" | "ge";
const relOf = (t: string): Rel =>
  t === "<" || t === ">" ? t : t.startsWith("\\le") ? "le" : "ge";
const holds = (d: -1 | 0 | 1, r: Rel) =>
  r === "<" ? d < 0 : r === ">" ? d > 0 : r === "le" ? d <= 0 : d >= 0;

type Compiled = { base: Sum; groups: { name: string; inner: Sum }[] };
/** 절댓값 기호 `|…|`을 안쪽부터 새 문자로 바꾸어 읽는다. */
function compile(side: string): Compiled {
  let t = side
    .replace(/\\left|\\right/g, "")
    .replace(/\\lvert|\\rvert/g, "|")
    // 소수는 분수로 읽는다. 0.3x 는 (3/10)x 이다.
    .replace(
      /(\d+)\.(\d+)/g,
      (_, a: string, b: string) => `(\\dfrac{${a}${b}}{${10 ** b.length}})`,
    );
  const groups: Compiled["groups"] = [];
  for (let i = 0; ; i++) {
    const m = /\|([^|]+)\|/.exec(t);
    if (!m) break;
    const name = "ABCDEFGH"[i];
    need(!!name, "절댓값이 너무 많습니다.");
    groups.push({ name, inner: E(m[1]) });
    t = `${t.slice(0, m.index)}(${name})${t.slice(m.index + m[0].length)}`;
  }
  need(!t.includes("|"), "절댓값 기호를 읽을 수 없습니다.");
  return { base: E(t), groups };
}
/** 인쇄된 부등식 하나(`A<B\le C`처럼 이어 쓴 것도 된다)를 읽는다. */
export type Chain = { sides: Compiled[]; rels: Rel[] };
export function chain(text: string): Chain {
  const parts = text.replace(/\$/g, "").split(RELATION);
  need(parts.length >= 3 && parts.length % 2 === 1, "부등식이 아닙니다.");
  return {
    sides: parts.filter((_, i) => i % 2 === 0).map(compile),
    rels: parts.filter((_, i) => i % 2 === 1).map(relOf),
  };
}
const subst = (s: Sum, env: ReadonlyMap<string, Sum>) => {
  let out = s;
  for (const [k, v] of env) out = put(out, k, v);
  return out;
};
/** 문자에 값을 넣은 부등식 */
export function fill(
  c: Chain,
  letters: Readonly<Record<string, Value>>,
): Chain {
  const env = new Map(Object.entries(letters).map(([k, v]) => [k, num(v)]));
  return {
    rels: c.rels,
    sides: c.sides.map((s) => ({
      base: subst(s.base, env),
      groups: s.groups.map((g) => ({
        name: g.name,
        inner: subst(g.inner, env),
      })),
    })),
  };
}
/** x에 정확한 값을 넣은 한 변의 값 */
function valueOf(c: Compiled, x: Sum): Sum {
  const env = new Map<string, Sum>([["x", x]]);
  for (const g of c.groups) env.set(g.name, abs(subst(g.inner, env)));
  const v = subst(c.base, env);
  need(degree(v, "x") <= 0, "x 말고 다른 문자가 남았습니다.");
  for (const k of v.keys())
    need(k.split("|")[1] === "", "값을 정하지 않은 문자가 있습니다.");
  return v;
}
/** x에 값을 넣었을 때 부등식이 참인가 */
export const truthAt = (c: Chain, x: Value) => {
  const values = c.sides.map((s) => valueOf(s, num(x)));
  return c.rels.every((r, i) =>
    holds(sign(minus(values[i], values[i + 1])), r),
  );
};

/* ── 수직선을 나누는 점 ─────────────────────────────────────────────────── */

/** x의 다항식(이차 이하)의 실근 */
export function realRoots(p: Sum): Sum[] {
  const d = degree(p, "x");
  for (const k of p.keys())
    need(/^[^|]*\|x*$/.test(k), "x 말고 다른 문자가 있습니다.");
  if (d <= 0) return [];
  if (d === 1)
    return [
      rat(
        val(coef(p, "x", 0))
          .neg()
          .div(val(coef(p, "x", 1))),
      ),
    ];
  need(d === 2, "삼차 이상의 식은 다루지 않습니다.");
  const [z, w] = quadRoots(p);
  return isReal(z) ? [z, w] : [];
}
/** 점 m 가까이에서 절댓값을 벗긴 한 변의 다항식 */
function polyNear(c: Compiled, m: Sum): Sum {
  const env = new Map<string, Sum>();
  const at = new Map<string, Sum>([["x", m]]);
  for (const g of c.groups) {
    const inner = subst(g.inner, env);
    const s = sign(subst(g.inner, at)) || 1;
    env.set(g.name, scale(inner, s));
    at.set(g.name, abs(subst(g.inner, at)));
  }
  return subst(c.base, env);
}
const sorted = (list: readonly Sum[]) => {
  const out: Sum[] = [];
  for (const v of [...list].sort((a, b) => size(a) - size(b)))
    if (!out.length || !isNil(minus(v, out[out.length - 1]))) out.push(v);
  return out;
};
/** 두 수 사이의 유리수 */
export function between(a: Sum, b: Sum): Sum {
  const [x, y] = [size(a), size(b)];
  const mid = plus(a, b);
  if ([...mid.keys()].every((k) => k.startsWith("1|")))
    return times(mid, n(1, 2));
  for (const d of [2, 10, 100, 1000, 10000]) {
    const t = Math.round(((x + y) / 2) * d);
    if (t / d > x && t / d < y) return n(t, d);
  }
  throw Error("두 점이 너무 가깝습니다.");
}
const probes = (cuts: readonly Sum[]) =>
  cuts.length
    ? [
        n(Math.floor(size(cuts[0])) - 1),
        ...cuts.slice(1).map((c, i) => between(cuts[i], c)),
        n(Math.ceil(size(cuts[cuts.length - 1])) + 1),
      ]
    : [n(0)];
/** 부등식들의 참과 거짓이 바뀔 수 있는 x의 값 */
export function cutsOf(list: readonly Chain[]): Sum[] {
  let cuts: Sum[] = [];
  const sides = list.flatMap((c) => c.sides);
  const depth = Math.max(0, ...sides.map((s) => s.groups.length));
  // 절댓값 안의 식이 0이 되는 점을 안쪽부터 모은다.
  for (let k = 0; k < depth; k++)
    for (const s of sides) {
      if (!s.groups[k]) continue;
      const inner: Compiled = {
        base: s.groups[k].inner,
        groups: s.groups.slice(0, k),
      };
      for (const m of probes(sorted(cuts)))
        cuts.push(...realRoots(polyNear(inner, m)));
    }
  cuts = sorted(cuts);
  // 범위는 절댓값의 경계만으로 정한다. 앞 부등식이 더한 점으로 범위를 다시 나누면 정렬이 깨져
  // 마지막 범위를 건너뛴 적이 있다(두 절댓값 부등식의 연립).
  const zones = probes(cuts);
  for (const c of list)
    for (let i = 0; i + 1 < c.sides.length; i++)
      for (const m of zones)
        cuts.push(
          ...realRoots(
            minus(polyNear(c.sides[i], m), polyNear(c.sides[i + 1], m)),
          ),
        );
  return sorted(cuts);
}

/* ── 해를 모으기 ───────────────────────────────────────────────────────── */

/**
 * 참과 거짓이 바뀔 수 있는 점을 모두 받아, 그 점과 사이의 한 점에서 참인지를 보고 해를 모은다.
 * 점을 빠뜨리면 해가 틀린다. 그래서 점은 식에서 다시 구한 것만 넘긴다.
 */
export function sweep(
  points: readonly Sum[],
  test: (v: Sum) => boolean,
): Region {
  const cuts = sorted(points);
  const probe = probes(cuts);
  const gaps = probe.map(test);
  const out: Region = [];
  let open: Iv | undefined;
  const close = (hi?: End) => {
    if (open) out.push(hi ? { ...open, hi } : open);
    open = undefined;
  };
  // 사이의 점 i 다음에 나누는 점 i가 온다.
  gaps.forEach((gap, i) => {
    if (gap && !open) open = i ? { lo: { v: cuts[i - 1], in: false } } : {};
    const c = cuts[i];
    if (c === undefined) return;
    const on = test(c);
    if (on && !open) open = { lo: { v: c, in: true } };
    if (!on && open) close({ v: c, in: false });
    if (on && open && !gaps[i + 1]) close({ v: c, in: true });
  });
  close();
  // 한 점에서만 참이고 이웃이 거짓인 것은 위에서 lo, hi가 같은 구간이 된다.
  return out;
}
/**
 * 문자에 값을 글자로 넣는다. `\dfrac{1}{a}`처럼 문자로 나눈 식도 값을 넣은 뒤에 읽는다.
 * 명령어(`\dfrac`, `\le`)의 글자는 건드리지 않는다.
 */
export function fillText(
  text: string,
  letters: Readonly<Record<string, Value>>,
) {
  // 명령어는 통째로 건너뛰고, 그 밖의 글자 하나하나를 문자로 본다. `ac`는 a와 c의 곱이다.
  return text.replace(/\\[a-zA-Z]+|[a-zA-Z]/g, (m) =>
    m.length === 1 && m in letters ? `(${write(num(letters[m]))})` : m,
  );
}
/** 부등식들을 모두 만족하는 x의 범위 */
export function solve(
  texts: readonly string[],
  letters: Readonly<Record<string, Value>> = {},
): Region {
  const list = texts.map((t) => chain(fillText(t, letters)));
  return sweep(cutsOf(list), (x) => list.every((c) => truthAt(c, x)));
}
/**
 * 일차부등식 하나를 이항하여 `Ax (부등호) C`로 정리했을 때의 `Ax`와 `C`. 계수가 분수이면
 * 분모의 최소공배수를 곱한 정수 계수로 쓴다. 해설에 이 정리한 식이 있는지 보는 데 쓴다.
 */
export function collected(text: string, by?: number): [Sum, Sum] {
  const { A, C } = linearParts(text);
  const L = by ?? clearing(text);
  return [times(rat(A.mul(q(L))), E("x")), rat(C.mul(q(L)))];
}
function linearParts(text: string) {
  const c = chain(text);
  need(
    c.sides.length === 2 && c.sides.every((s) => !s.groups.length),
    "일차부등식 하나가 아닙니다.",
  );
  const d = minus(c.sides[0].base, c.sides[1].base);
  need(degree(d, "x") === 1, "일차부등식이 아닙니다.");
  return {
    A: val(coef(d, "x", 1)),
    C: val(coef(d, "x", 0)).neg(),
    sides: c.sides,
  };
}
/** 일차부등식을 정리한 식의 계수를 정수로 만드는 가장 작은 수 */
export function clearing(text: string): number {
  const { A, C } = linearParts(text);
  const g = (x: bigint, y: bigint): bigint => (y ? g(y, x % y) : x);
  return Number((A.d * C.d) / g(A.d, C.d));
}
/** 일차부등식의 양변에 수를 곱한 두 식 */
export function bothTimes(text: string, k: number): [Sum, Sum] {
  const { sides } = linearParts(text);
  return [scale(sides[0].base, k), scale(sides[1].base, k)];
}
/** `A<B\le C`처럼 이어 쓴 부등식을 이웃한 두 변의 부등식들로 나눈다. */
export function pieces(text: string): string[] {
  const parts = text.split(RELATION);
  return Array.from({ length: (parts.length - 1) / 2 }, (_, i) =>
    parts.slice(2 * i, 2 * i + 3).join(""),
  );
}
/** 한 변의 식에 수를 곱한 것 */
export const sideTimes = (text: string, k: number) =>
  scale(compile(text).base, k);
/** x가 없는 부등식이 주어진 값들에서 모두 참인가 */
export const always = (
  text: string,
  rows: readonly Readonly<Record<string, Value>>[],
) => rows.every((r) => truthAt(chain(fillText(text, r)), 0));
/** lo 이상 hi 이하에서 1/den 간격의 값 */
export const grid = (lo: number, hi: number, den = 2): Sum[] =>
  Array.from({ length: (hi - lo) * den + 1 }, (_, i) => n(lo * den + i, den));
export const inside = (r: Region, v: Value) =>
  r.some(
    (iv) =>
      (!iv.lo ||
        sign(minus(num(v), iv.lo.v)) > 0 ||
        (iv.lo.in && sign(minus(num(v), iv.lo.v)) === 0)) &&
      (!iv.hi ||
        sign(minus(iv.hi.v, num(v))) > 0 ||
        (iv.hi.in && sign(minus(iv.hi.v, num(v))) === 0)),
  );
/** 해에 드는 정수. 끝없이 이어지는 해이면 던진다. */
export function integers(r: Region, reach = 200): number[] {
  need(
    r.every((iv) => iv.lo && iv.hi),
    "정수인 해가 끝없이 많습니다.",
  );
  const out: number[] = [];
  for (const iv of r)
    for (
      let k = Math.floor(size(iv.lo!.v)) - 1;
      k <= Math.ceil(size(iv.hi!.v)) + 1;
      k++
    ) {
      need(Math.abs(k) <= reach, "정수의 범위가 너무 넓습니다.");
      if (inside([iv], k)) out.push(k);
    }
  return out;
}
const same = (a: Sum, b: Sum) => isNil(minus(a, b));
/** 해가 같은가 */
export function sameRegion(a: Region, b: Region): boolean {
  const end = (x?: End, y?: End) =>
    (!x && !y) || (!!x && !!y && x.in === y.in && same(x.v, y.v));
  return (
    a.length === b.length &&
    a.every((iv, i) => end(iv.lo, b[i].lo) && end(iv.hi, b[i].hi))
  );
}

/* ── 답의 글 ───────────────────────────────────────────────────────────── */

const w = (v: Sum) => write(v);
/** 해를 답의 글로 쓴다. 문자는 x 대신 letter를 쓴다. */
export function writeRegion(r: Region, letter = "x"): string {
  if (!r.length) return "해는 없다";
  if (r.length === 1 && !r[0].lo && !r[0].hi) return "모든 실수";
  if (
    r.length === 2 &&
    !r[0].lo &&
    !r[1].hi &&
    !r[0].hi!.in &&
    !r[1].lo!.in &&
    same(r[0].hi!.v, r[1].lo!.v)
  )
    return `$${letter}\\ne ${w(r[0].hi!.v)}$인 모든 실수`;
  return r
    .map(({ lo, hi }) => {
      if (lo && hi && same(lo.v, hi.v)) return `$${letter}=${w(lo.v)}$`;
      const left = lo ? `${w(lo.v)}${lo.in ? "\\le " : "<"}` : "";
      const right = hi ? `${hi.in ? "\\le " : "<"}${w(hi.v)}` : "";
      if (lo && !hi) return `$${letter}${lo.in ? "\\ge " : ">"}${w(lo.v)}$`;
      return `$${left}${letter}${right}$`;
    })
    .join(" 또는 ");
}
/** 해를 수직선 그림의 해로 쓴다. 끝점은 정수여야 한다. */
export function spansOf(r: Region) {
  const whole = (v: Sum) => {
    const a = size(v);
    need(
      Number.isInteger(Math.round(a)) && same(v, n(Math.round(a))),
      "끝점이 정수가 아닙니다.",
    );
    return Math.round(a);
  };
  return r.map((iv) => ({
    ...(iv.lo && { from: whole(iv.lo.v) }),
    ...(iv.hi && { to: whole(iv.hi.v) }),
    fromIn: !!iv.lo?.in,
    toIn: !!iv.hi?.in,
  }));
}
/** 수직선 그림에서 읽은 해를 구간으로 */
export function regionOf(
  spans: readonly {
    from?: number;
    to?: number;
    fromIn: boolean;
    toIn: boolean;
  }[],
): Region {
  return spans.map((s) => ({
    ...(s.from !== undefined && { lo: { v: n(s.from), in: s.fromIn } }),
    ...(s.to !== undefined && { hi: { v: n(s.to), in: s.toIn } }),
  }));
}

/* ── 문자의 값과 범위 ──────────────────────────────────────────────────── */

/** 일차식 p가 0이 되는 문자의 값. 그 문자에 대한 일차식이 아니면 던진다. */
export function zeroOf(p: Sum, letter: string): Sum | undefined {
  need(degree(p, letter) <= 1, "문자에 대한 일차식이 아닙니다.");
  const a = coef(p, letter, 1);
  if (isNil(a)) return undefined;
  return rat(
    val(coef(p, letter, 0))
      .neg()
      .div(val(a)),
  );
}
/**
 * 부등식의 경계(양변이 같아지는 곳)가 x=x0을 지나게 하는 문자의 값.
 * 부등식이 그 문자에 대하여 일차일 때만 쓴다.
 */
export function boundaryAt(text: string, letter: string, x0: Value): Sum[] {
  const c = chain(text);
  const out: Sum[] = [];
  for (let i = 0; i + 1 < c.sides.length; i++) {
    need(
      c.sides.every((s) => !s.groups.length),
      "절댓값이 든 경계는 이 함수로 구하지 않습니다.",
    );
    const d = put(minus(c.sides[i].base, c.sides[i + 1].base), "x", num(x0));
    const z = zeroOf(d, letter);
    if (z) out.push(z);
  }
  return out;
}
/** 문자 하나의 값에 따라 참과 거짓이 바뀌는 조건의 범위. 바뀔 수 있는 점은 부르는 쪽이 넘긴다. */
export const range = sweep;
/**
 * 바뀔 수 있는 점을 모를 때: lo~hi 의 1/den 간격 점을 모두 나누는 점으로 보고 조건의 범위를 모은다.
 * 경계가 이 점들 밖에 있으면 범위가 틀리므로 저작과 견주어 걸러진다. 범위 밖으로도 조건이 이어진다고 본다.
 */
export const letterRange = (
  test: (v: Sum) => boolean,
  lo = -12,
  hi = 12,
  den = 6,
): Region => sweep(grid(lo, hi, den), test);
/** 연립부등식의 해의 꼴: 해가 없음 · 한 점 · 구간 · 끝없음 */
export const pointOnly = (r: Region) =>
  r.length === 1 && !!r[0].lo && !!r[0].hi && same(r[0].lo.v, r[0].hi.v);

/** x가 없는 조건이 문자의 값에서 참인가 */
export const holdsAt = (
  text: string,
  letters: Readonly<Record<string, Value>>,
) => truthAt(chain(fillText(text, letters)), 0);
/** 조건을 만족시키는 문자 값들(각 문자를 lo~hi 에서 1/den 간격으로) */
export function rowsWhere(
  cond: readonly string[],
  letters: readonly string[],
  lo = -4,
  hi = 4,
  den = 2,
): Record<string, Sum>[] {
  let rows: Record<string, Sum>[] = [{}];
  for (const l of letters)
    rows = rows.flatMap((r) =>
      grid(lo, hi, den).map((v) => ({ ...r, [l]: v })),
    );
  return rows.filter((r) => cond.every((c) => holdsAt(c, r)));
}
/**
 * 문자가 든 부등식의 해를 문자의 식으로. 조건을 만족시키는 여러 값에서 풀어,
 * 해가 늘 같은 꼴(한쪽으로 열린 범위 하나)이고 끝점이 문자의 일차식임을 맞춰 본 뒤 그 식을 돌려준다.
 */
export function letterSolve(
  texts: readonly string[],
  cond: readonly string[],
  letters: readonly string[],
): Region {
  const rows =
    letters.length === 1
      ? rowsWhere(cond, letters, -8, 8)
      : rowsWhere(cond, letters);
  need(rows.length >= letters.length + 2, "조건을 만족시키는 값이 모자랍니다.");
  const shapes = rows.map((r) => {
    const s = solve(texts, r);
    need(
      s.length === 1 && !!s[0].lo !== !!s[0].hi,
      "해가 한쪽으로 열린 범위가 아닙니다.",
    );
    const e = (s[0].lo ?? s[0].hi)!;
    return { up: !!s[0].lo, inc: e.in, v: e.v };
  });
  need(
    shapes.every((s) => s.up === shapes[0].up && s.inc === shapes[0].inc),
    "해의 꼴이 값마다 다릅니다.",
  );
  // 끝점 = c0 + Σ c_i·문자_i. 한 문자만 다른 두 값으로 기울기를 읽는다.
  const at = (r: Record<string, Sum>) => shapes[rows.indexOf(r)].v;
  const besides = (base: Record<string, Sum>, l: string) =>
    rows.find((r) =>
      letters.every((m) =>
        m === l ? !same(r[m], base[m]) : same(r[m], base[m]),
      ),
    );
  const base = rows.find((r) => letters.every((l) => besides(r, l)));
  need(!!base, "기울기를 읽을 값이 없습니다.");
  let form: Sum = at(base!);
  for (const l of letters) {
    const other = besides(base!, l);
    const slope = rat(
      val(minus(at(other!), at(base!))).div(val(minus(other![l], base![l]))),
    );
    form = plus(form, times(slope, minus(E(l), base![l])));
  }
  for (const r of rows) {
    const env = new Map(Object.entries(r));
    need(same(subst(form, env), at(r)), "끝점이 문자의 일차식이 아닙니다.");
  }
  const end = { v: form, in: shapes[0].inc };
  return [shapes[0].up ? { lo: end } : { hi: end }];
}
export { plus, minus, times, scale, n, q, rat, put, E, type Sum };
