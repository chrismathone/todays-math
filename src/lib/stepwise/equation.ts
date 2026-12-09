/**
 * 일차방정식의 «겉모양»을 그대로 들고 다니는 식 — 괄호 · 항의 차례가 지면에 보이는 그대로다.
 * 같은 뜻인지는 해집합으로 가린다(`equivalent`) — 다른 맞는 길을 오답으로 만들지 않기 위해.
 */
import {
  add,
  absLatex,
  isNeg,
  isZero,
  mul,
  neg,
  ONE,
  rat,
  ratEq,
  sub,
  div,
  ZERO,
  type Rat,
} from "./rational";

export type Term =
  | { readonly k: "x"; readonly c: Rat }
  | { readonly k: "n"; readonly v: Rat }
  | { readonly k: "g"; readonly m: Rat; readonly t: readonly Term[] };

export type Side = readonly Term[];

export interface Eq {
  readonly l: Side;
  readonly r: Side;
}

export const xt = (c: Rat | number): Term => ({
  k: "x",
  c: typeof c === "number" ? rat(c) : c,
});
export const nt = (v: Rat | number): Term => ({
  k: "n",
  v: typeof v === "number" ? rat(v) : v,
});
export const gt = (m: Rat | number, t: Term[]): Term => ({
  k: "g",
  m: typeof m === "number" ? rat(m) : m,
  t,
});
export const eq = (l: Side, r: Side): Eq => ({ l, r });

/* ── 그리기 ─────────────────────────────────────────────── */

function termBody(t: Term): { neg: boolean; body: string } {
  if (t.k === "n") return { neg: isNeg(t.v), body: absLatex(t.v) };
  if (t.k === "x") {
    const one = Math.abs(t.c.n) === 1 && t.c.d === 1;
    return { neg: isNeg(t.c), body: one ? "x" : `${absLatex(t.c)}x` };
  }
  const one = Math.abs(t.m.n) === 1 && t.m.d === 1;
  return {
    neg: isNeg(t.m),
    body: `${one ? "" : absLatex(t.m)}(${sideLatex(t.t)})`,
  };
}

export function sideLatex(side: Side): string {
  if (side.length === 0) return "0";
  return side
    .map((t, i) => {
      const { neg: n, body } = termBody(t);
      if (i === 0) return (n ? "-" : "") + body;
      return (n ? " - " : " + ") + body;
    })
    .join("");
}

export function toLatex(e: Eq): string {
  return `${sideLatex(e.l)} = ${sideLatex(e.r)}`;
}

/** 한 변의 항들 — 차례를 뺀 꼴(부호를 붙인 항 글자의 정렬). */
function sideShape(side: Side): string {
  return side
    .map((t) => {
      const { neg: n, body } = termBody(t);
      return (n ? "-" : "+") + body;
    })
    .sort()
    .join(" ");
}

/**
 * 같은 줄인가 — 항의 차례 · 양변의 자리만 다른 것은 같은 줄로 본다(`3x + 18 = 30` 과 `18 + 3x = 30`).
 * 글자 비교로 «다른 줄»이라 하면 맞는 줄을 오답으로 낼 수 있다(Codex 2026-11-26).
 */
export function sameForm(p: Eq, q: Eq): boolean {
  return formKey(p) === formKey(q);
}

/** `sameForm` 의 열쇠 — 같은 줄이면 같은 글자. */
export function formKey(e: Eq): string {
  return [sideShape(e.l), sideShape(e.r)].sort().join(" = ");
}

/* ── 값 · 해 ─────────────────────────────────────────────── */

/** 한 변을 A·x + B 로 — 겉모양을 버린 «뜻». */
export function linearOf(side: Side): { a: Rat; b: Rat } {
  let a = ZERO;
  let b = ZERO;
  for (const t of side) {
    if (t.k === "x") a = add(a, t.c);
    else if (t.k === "n") b = add(b, t.v);
    else {
      const inner = linearOf(t.t);
      a = add(a, mul(t.m, inner.a));
      b = add(b, mul(t.m, inner.b));
    }
  }
  return { a, b };
}

export function evalSide(side: Side, x: Rat): Rat {
  const { a, b } = linearOf(side);
  return add(mul(a, x), b);
}

export type Solution =
  { kind: "one"; x: Rat } | { kind: "none" } | { kind: "all" };

export function solutionOf(e: Eq): Solution {
  const l = linearOf(e.l);
  const r = linearOf(e.r);
  const a = sub(l.a, r.a);
  const b = sub(r.b, l.b);
  if (isZero(a)) return isZero(b) ? { kind: "all" } : { kind: "none" };
  return { kind: "one", x: div(b, a) };
}

/** 같은 해집합인가 — 등식의 성질을 바르게 쓴 모든 식은 서로 같은 뜻이다. */
export function equivalent(p: Eq, q: Eq): boolean {
  const a = solutionOf(p);
  const b = solutionOf(q);
  if (a.kind !== b.kind) return false;
  return a.kind !== "one" || ratEq(a.x, (b as { x: Rat }).x);
}

/* ── 바른 조작 ─────────────────────────────────────────────── */

function scaleTerm(t: Term, f: Rat): Term {
  if (t.k === "x") return xt(mul(t.c, f));
  if (t.k === "n") return nt(mul(t.v, f));
  return gt(mul(t.m, f), [...t.t]);
}

/** 괄호를 푼다(분배법칙) — 항을 모으지는 않는다. */
export function expandSide(side: Side): Term[] {
  return side.flatMap((t) =>
    t.k === "g" ? t.t.map((u) => scaleTerm(u, t.m)) : [t],
  );
}

/** 동류항끼리 — x 항이 먼저, 0 인 항은 지운다. */
export function combineSide(side: Side): Term[] {
  const { a, b } = linearOf(side);
  const out: Term[] = [];
  if (!isZero(a)) out.push(xt(a));
  if (!isZero(b)) out.push(nt(b));
  return out;
}

export const expand = (e: Eq): Eq => eq(expandSide(e.l), expandSide(e.r));
export const combine = (e: Eq): Eq => eq(combineSide(e.l), combineSide(e.r));

/** 양변에 같은 항을 더하고 정리한다(뺄 때는 음수 항). */
export function addBoth(e: Eq, t: Term): Eq {
  return combine(eq([...e.l, t], [...e.r, t]));
}

/** 양변에 같은 수를 곱하고 정리한다(나눌 때는 역수). */
export function mulBoth(e: Eq, f: Rat): Eq {
  return combine(
    eq(
      e.l.map((t) => scaleTerm(t, f)),
      e.r.map((t) => scaleTerm(t, f)),
    ),
  );
}

export { ONE, neg };
