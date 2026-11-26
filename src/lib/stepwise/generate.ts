/**
 * 단계별 풀이 고르기 — 일차방정식 엔진 (2026-11-25 · /dev 시안용).
 *
 * 풀이 단계와 오답 보기를 **계산으로** 짓는다. 오답은 «실수 규칙»(이항 부호 · 한쪽만 계산 · 분배 누락 …)을
 * 적용한 식이고, 바른 식과 해집합이 같으면(다른 맞는 길) 오답에서 뺀다. 같은 씨앗은 같은 문항.
 * 근거: docs/planning/stepwise-solve-handoff-20261125.md §3 · §5 · 2026-11-25 Codex 합의(컴퓨터만 30분).
 */
import {
  addBoth,
  combine,
  equivalent,
  eq as mkEq,
  expand,
  formKey,
  gt,
  linearOf,
  mulBoth,
  nt,
  sameForm,
  solutionOf,
  toLatex,
  xt,
  type Eq,
  type Term,
} from "./equation";
import {
  objectParticle,
  toParticle,
  topicParticle,
  withParticle,
} from "./josa";
import {
  abs,
  absLatex,
  absPlain,
  add,
  div,
  isInt,
  isNeg,
  isZero,
  mul,
  neg,
  ONE,
  rat,
  ratEq,
  ratLatex,
  sub,
  type Rat,
} from "./rational";

/* ── 씨앗 ─────────────────────────────────────────────── */

export function rng(seed: number) {
  let s = seed >>> 0 || 0x9e3779b9;
  const next = () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const int = (lo: number, hi: number) =>
    lo + Math.floor(next() * (hi - lo + 1));
  const nonZero = (lo: number, hi: number) => {
    for (;;) {
      const v = int(lo, hi);
      if (v !== 0) return v;
    }
  };
  function shuffle<T>(xs: readonly T[]): T[] {
    const a = [...xs];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(next() * (i + 1));
      [a[i], a[j]] = [a[j]!, a[i]!];
    }
    return a;
  }
  return {
    next,
    int,
    nonZero,
    shuffle,
    pick: <T>(xs: readonly T[]) => xs[Math.floor(next() * xs.length)]!,
  };
}
export type Rng = ReturnType<typeof rng>;

/* ── 문제 ─────────────────────────────────────────────── */

/** 1 쉬움 → 4 어려움: 1 양수 · 괄호 하나, 2 괄호 + 상수 정리, 3 음수, 4 양변에 x. */
export type Tier = 1 | 2 | 3 | 4;

export type StepKind =
  "distribute" | "combine" | "moveX" | "moveConst" | "divide";

export const STEP_KINDS: readonly StepKind[] = [
  "distribute",
  "combine",
  "moveX",
  "moveConst",
  "divide",
];

export const STEP_KIND_LABEL: Record<StepKind, string> = {
  distribute: "괄호 풀기",
  combine: "동류항 정리",
  moveX: "x항 옮기기",
  moveConst: "상수항 옮기기",
  divide: "계수로 나누기",
};

export interface Problem {
  eq: Eq;
  x: number;
  tier: Tier;
}

const inner = (b: number): Term[] => [xt(1), nt(b)];

export function makeProblem(tier: Tier, seed: number): Problem {
  const r = rng(seed * 2654435761 + tier);
  for (;;) {
    const p = draw(tier, r);
    if (p) return { ...p, tier };
  }
}

function draw(tier: Tier, r: Rng): { eq: Eq; x: number } | null {
  if (tier === 1) {
    if (r.next() < 0.5) {
      const a = r.int(2, 6),
        x = r.int(1, 9),
        b = r.int(1, 9);
      return { eq: mkEq([xt(a), nt(b)], [nt(a * x + b)]), x };
    }
    const a = r.int(2, 5),
      b = r.int(1, 6),
      x = r.int(1, 8);
    return { eq: mkEq([gt(a, inner(b))], [nt(a * (x + b))]), x };
  }
  if (tier === 2) {
    const a = r.int(2, 5),
      b = r.int(1, 6),
      e = r.int(1, 9),
      x = r.int(1, 8);
    if (r.next() < 0.25)
      return { eq: mkEq([gt(a, inner(b))], [nt(a * (x + b))]), x };
    return { eq: mkEq([gt(a, inner(b)), nt(e)], [nt(a * (x + b) + e)]), x };
  }
  if (tier === 3) {
    const x = r.nonZero(-6, 9);
    const b = r.nonZero(-7, 7);
    const e = r.nonZero(-9, 9);
    const a = r.next() < 0.35 ? -r.int(2, 5) : r.int(2, 5);
    const f = r.int(0, 2);
    let out: { eq: Eq; x: number };
    if (f === 0) out = { eq: mkEq([xt(a), nt(b)], [nt(a * x + b)]), x };
    else if (f === 1)
      out = { eq: mkEq([gt(a, inner(b))], [nt(a * (x + b))]), x };
    else out = { eq: mkEq([gt(a, inner(b)), nt(e)], [nt(a * (x + b) + e)]), x };
    const hasNeg = x < 0 || b < 0 || a < 0 || (f === 2 && e < 0);
    return hasNeg ? out : null;
  }
  // tier 4 — 양변에 x
  const x = r.nonZero(-5, 9);
  const c = r.next() < 0.25 ? -r.int(1, 3) : r.int(1, 4);
  const a = c + r.int(2, 5);
  if (a === 0) return null;
  if (r.next() < 0.5) {
    const b = r.nonZero(-9, 9);
    const d = (a - c) * x + b;
    if (d === 0) return null;
    return { eq: mkEq([xt(a), nt(b)], [xt(c), nt(d)]), x };
  }
  if (a < 2) return null;
  const b = r.nonZero(-5, 6);
  const d = a * (x + b) - c * x;
  if (d === 0) return null;
  return { eq: mkEq([gt(a, inner(b))], [xt(c), nt(d)]), x };
}

/* ── 바른 다음 단계 ─────────────────────────────────────────────── */

const consts = (side: readonly Term[]) => side.filter((t) => t.k === "n");
const xs = (side: readonly Term[]) => side.filter((t) => t.k === "x");
const hasGroup = (e: Eq) => [...e.l, ...e.r].some((t) => t.k === "g");

/** 이 식에서 할 다음 일 — 겉모양만 보고 정한다. 끝(x = v)이면 null. */
export function nextKind(e: Eq): StepKind | null {
  if (hasGroup(e)) return "distribute";
  if (
    consts(e.l).length > 1 ||
    xs(e.l).length > 1 ||
    consts(e.r).length > 1 ||
    xs(e.r).length > 1
  )
    return "combine";
  if (xs(e.r).length > 0) return "moveX";
  if (consts(e.l).length > 0 && xs(e.l).length > 0) return "moveConst";
  const lx = xs(e.l)[0];
  if (lx && lx.k === "x" && !ratEq(lx.c, ONE)) return "divide";
  return null;
}

export function applyKind(e: Eq, kind: StepKind): Eq {
  switch (kind) {
    case "distribute":
      return expand(e);
    case "combine":
      return combine(e);
    case "moveX":
      return addBoth(e, xt(neg(linearOf(e.r).a)));
    case "moveConst":
      return addBoth(e, nt(neg(linearOf(e.l).b)));
    case "divide":
      return mulBoth(e, div(ONE, linearOf(e.l).a));
  }
}

/** 바른 풀이의 줄들(마지막은 x = v). 열 줄 넘으면 끊는다. */
export function solvePath(e: Eq): { kind: StepKind; eq: Eq }[] {
  const out: { kind: StepKind; eq: Eq }[] = [];
  let cur = e;
  for (let i = 0; i < 10; i++) {
    const k = nextKind(cur);
    if (!k) break;
    cur = applyKind(cur, k);
    out.push({ kind: k, eq: cur });
  }
  return out;
}

/* ── 글 ─────────────────────────────────────────────── */

const m = (latex: string) => `$${latex}$`;
/** 크기만(부호 뺀) x 항 — LaTeX 와 읽는 글. */
function xWord(c: Rat) {
  const one = Math.abs(c.n) === 1 && c.d === 1;
  return {
    latex: one ? "x" : `${absLatex(c)}x`,
    plain: one ? "x" : `${absPlain(c)}x`,
  };
}
const numWord = (v: Rat) => ({ latex: absLatex(v), plain: absPlain(v) });

/** «양변에서 3을 빼면» / «양변에 3을 더하면» — 더하는 항 `t` 의 부호로 동사를 고른다. */
function addPhrase(t: Term, ending: "면?" | "다") {
  const v = t.k === "x" ? t.c : t.k === "n" ? t.v : ONE;
  const w = t.k === "x" ? xWord(v) : numWord(v);
  return isNeg(v)
    ? `양변에서 ${m(w.latex)}${objectParticle(w.plain)} ${ending === "면?" ? "빼면?" : "뺀다"}`
    : `양변에 ${m(w.latex)}${objectParticle(w.plain)} ${ending === "면?" ? "더하면?" : "더한다"}`;
}

function divisorWord(a: Rat) {
  const latex = ratLatex(a);
  const plain = absPlain(a);
  return { latex, plain };
}

export function promptFor(e: Eq, kind: StepKind): string {
  switch (kind) {
    case "distribute":
      return "괄호를 풀면?";
    case "combine":
      return "동류항끼리 정리하면?";
    case "moveX":
      return addPhrase(xt(neg(linearOf(e.r).a)), "면?");
    case "moveConst":
      return addPhrase(nt(neg(linearOf(e.l).b)), "면?");
    case "divide": {
      const w = divisorWord(linearOf(e.l).a);
      return `양변을 ${m(w.latex)}${toParticle(w.plain)} 나누면?`;
    }
  }
}

/** 풀이 한 줄의 «쓴 규칙 · 한 일» — 실제 풀이처럼(원장님 2026-11-25 «왜 일어났는지, 어떤 법칙이 쓰였는지»). */
export interface StepNote {
  rule: string;
  /** «괄호를 풀면» · «양변에서 $4$를 빼면» — «면»으로 끝난다. */
  act: string;
}

export const STEP_RULE: Record<StepKind, string> = {
  distribute: "분배법칙",
  combine: "동류항 계산",
  moveX: "등식의 성질",
  moveConst: "등식의 성질",
  divide: "등식의 성질",
};

/** 분배법칙의 «한 일» — 괄호 앞의 수를 짚는다(«괄호를 풀면»보다 까닭이 보인다). */
function distributeAct(e: Eq): string {
  const gs = [...e.l, ...e.r].filter((t) => t.k === "g");
  const g = gs[0];
  // 괄호 앞이 1 · −1 뿐이면(활용 문제의 x + (x + 1) …) 곱할 수가 없다 — 괄호만 푼다
  if (gs.every((t) => t.k === "g" && Math.abs(t.m.n) === 1 && t.m.d === 1))
    return "괄호를 풀면";
  if (gs.length !== 1 || !g || g.k !== "g")
    return "괄호 앞의 수를 괄호 안 각 항에 곱하면";
  return `${m(ratLatex(g.m))}${objectParticle(absPlain(g.m))} 괄호 안 각 항에 곱하면`;
}

export function actionFor(e: Eq, kind: StepKind): StepNote {
  const act =
    kind === "combine"
      ? "동류항끼리 계산하면"
      : kind === "distribute"
        ? distributeAct(e)
        : promptFor(e, kind).replace(/\?$/, "");
  return { rule: STEP_RULE[kind], act };
}

/** 이 식에 «할 수 있는» 일들 — 다른 일을 고른 오답을 지을 때 쓴다. */
export function applicableKinds(e: Eq): StepKind[] {
  const out: StepKind[] = [];
  if (hasGroup(e)) return ["distribute"];
  if (
    consts(e.l).length > 1 ||
    xs(e.l).length > 1 ||
    consts(e.r).length > 1 ||
    xs(e.r).length > 1
  )
    out.push("combine");
  if (xs(e.r).length > 0) out.push("moveX");
  if (consts(e.l).length > 0 && xs(e.l).length > 0) out.push("moveConst");
  const lx = xs(e.l)[0];
  if (
    xs(e.l).length === 1 &&
    consts(e.l).length === 0 &&
    xs(e.r).length === 0 &&
    lx &&
    lx.k === "x" &&
    !ratEq(lx.c, ONE)
  )
    out.push("divide");
  return out;
}

/* ── 실수 규칙 ─────────────────────────────────────────────── */

export interface Mistake {
  eq: Eq;
  /** 교사에게 보일 «확인할 단서» — 짧은 명사구. */
  tag: string;
  /** 학생에게 보일 까닭 — 한두 문장. */
  reason: string;
  /** 학생이 실제로 «한 일»이 바른 일과 다를 때 그 말(예: 나누기 대신 «양변에서 $5$를 빼면»). */
  act?: string;
}

function scale(t: Term, f: Rat): Term {
  if (t.k === "x") return xt(mul(t.c, f));
  if (t.k === "n") return nt(mul(t.v, f));
  return t;
}

function replaceFirstGroup(
  e: Eq,
  make: (mm: Rat, inn: readonly Term[]) => Term[],
): Eq | null {
  for (const sideKey of ["l", "r"] as const) {
    const side = e[sideKey];
    const i = side.findIndex((t) => t.k === "g");
    if (i < 0) continue;
    const g = side[i]!;
    if (g.k !== "g") continue;
    const side2 = expandOthers([
      ...side.slice(0, i),
      ...make(g.m, g.t),
      ...side.slice(i + 1),
    ]);
    const other = expandOthers(sideKey === "l" ? e.r : e.l);
    return sideKey === "l" ? mkEq(side2, other) : mkEq(other, side2);
  }
  return null;
}
/** 실수 식에서도 나머지 괄호는 바르게 푼다(한 번에 한 실수). */
function expandOthers(side: readonly Term[]): Term[] {
  return expand(mkEq(side, [])).l as Term[];
}

export function mistakesFor(e: Eq, kind: StepKind): Mistake[] {
  const out: Mistake[] = [];
  const L = linearOf(e.l);
  const R = linearOf(e.r);
  switch (kind) {
    case "distribute": {
      const grp = [...e.l, ...e.r].find((t) => t.k === "g");
      if (!grp || grp.k !== "g") break;
      const mm = grp.m;
      const mW = m(ratLatex(mm));
      const push = (eqv: Eq | null, tag: string, reason: string) =>
        eqv && out.push({ eq: eqv, tag, reason });
      push(
        replaceFirstGroup(e, (k, inn) => [scale(inn[0]!, k), ...inn.slice(1)]),
        "분배를 첫 항에만",
        `괄호 안의 모든 항에 ${mW}${objectParticle(absPlain(mm))} 곱해야 해요.`,
      );
      push(
        replaceFirstGroup(e, (k, inn) => [
          scale(inn[0]!, k),
          ...inn.slice(1).map((t) => scale(scale(t, k), rat(-1))),
        ]),
        "곱할 때 부호",
        `${mW}${withParticle(absPlain(mm))} 괄호 안 수를 곱한 결과의 부호를 다시 확인해 보세요.`,
      );
      push(
        replaceFirstGroup(e, (k, inn) => [
          inn[0]!,
          ...inn.slice(1).map((t) => scale(t, k)),
        ]),
        "x항에 곱하지 않음",
        `x항에도 ${mW}${objectParticle(absPlain(mm))} 곱해야 해요.`,
      );
      push(
        replaceFirstGroup(e, (k, inn) => [
          scale(inn[0]!, k),
          ...inn.slice(1).map((t) => (t.k === "n" ? nt(add(t.v, k)) : t)),
        ]),
        "곱 대신 더함",
        "괄호 앞의 수는 더하는 것이 아니라 곱해요.",
      );
      break;
    }
    case "combine": {
      const cs = consts(e.l).map((t) => (t.k === "n" ? t.v : rat(0)));
      if (cs.length < 2) break;
      const [p, ...more] = cs as [Rat, ...Rat[]];
      const restSum = more.reduce((s, v) => add(s, v), rat(0));
      const xL = L.a;
      const left = (a: Rat, b: Rat): Term[] => [
        ...(isZero(a) ? [] : [xt(a)]),
        ...(isZero(b) ? [] : [nt(b)]),
      ];
      out.push({
        eq: mkEq(left(xL, sub(p, restSum)), e.r),
        tag: "상수항의 부호",
        reason: "상수항끼리 더할 때 부호를 그대로 가져가요.",
      });
      out.push({
        eq: mkEq(left(add(xL, restSum), p), e.r),
        tag: "x항과 상수항 혼동",
        reason: "상수항은 상수항끼리만 더해요. x의 계수와 섞지 않아요.",
      });
      out.push({
        eq: mkEq(left(xL, p), e.r),
        tag: "항 빠뜨림",
        reason: "왼쪽의 상수항을 모두 더해야 해요. 하나가 빠졌어요.",
      });
      out.push({
        eq: mkEq(left(xL, L.b), [...xs(e.r), ...rhs(sub(R.b, restSum))]),
        tag: "한쪽만 정리",
        reason: "왼쪽만 정리하는 단계예요. 오른쪽은 그대로예요.",
      });
      break;
    }
    case "moveConst": {
      const a = L.a,
        b = L.b,
        rb = R.b;
      const bW = numWord(b);
      const verbBoth = isNeg(b) ? "더해야" : "빼야";
      out.push({
        eq: mkEq([xt(a)], rhs(add(rb, b))),
        tag: "이항할 때 부호",
        reason: `왼쪽의 ${m(bW.latex)}${objectParticle(bW.plain)} 없애려면 오른쪽에서도 똑같이 ${verbBoth} 해요.`,
      });
      out.push({
        eq: mkEq([xt(a)], rhs(rb)),
        tag: "한쪽만 계산",
        reason: "양변에 똑같이 계산해야 해요. 오른쪽도 바뀌어요.",
      });
      if (!ratEq(a, b))
        out.push({
          eq: mkEq([xt(sub(a, b))], rhs(sub(rb, b))),
          tag: "계수와 상수항 혼동",
          reason: `상수항만 옮겨요. x의 계수 ${m(ratLatex(a))}${topicParticle(absPlain(a))} 그대로예요.`,
        });
      out.push({
        eq: mkEq([xt(a), nt(b)], rhs(sub(rb, b))),
        tag: "왼쪽은 그대로 둠",
        reason: `왼쪽의 ${m(bW.latex)}도 없어져야 해요.`,
      });
      break;
    }
    case "moveX": {
      const a = L.a,
        b = L.b,
        c = R.a,
        d = R.b;
      const cW = xWord(c);
      const lhs = (k: Rat, s: Rat): Term[] => [
        ...(isZero(k) ? [] : [xt(k)]),
        ...(isZero(s) ? [] : [nt(s)]),
      ];
      out.push({
        eq: mkEq(lhs(add(a, c), b), rhs(d)),
        tag: "이항할 때 부호",
        reason: `오른쪽의 ${m(cW.latex)}${objectParticle(cW.plain)} 옮기면 왼쪽에서는 부호가 바뀌어요.`,
      });
      out.push({
        eq: mkEq(lhs(a, b), rhs(d)),
        tag: "한쪽만 계산",
        reason: "양변에 똑같이 계산해야 해요. 왼쪽도 바뀌어요.",
      });
      out.push({
        eq: mkEq(lhs(a, sub(b, c)), rhs(d)),
        tag: "x항과 상수항 혼동",
        act: addPhrase(nt(neg(c)), "면?").replace(/\?$/, ""),
        reason: `${m(cW.latex)}는 x항이에요. x항은 x항끼리 계산해요.`,
      });
      out.push({
        eq: mkEq(lhs(sub(a, c), b), [xt(c), ...rhs(d)]),
        tag: "오른쪽은 그대로 둠",
        reason: `양변에서 똑같이 계산하면 오른쪽의 ${m(cW.latex)}는 없어져요.`,
      });
      break;
    }
    case "divide": {
      const a = L.a,
        v = R.b;
      const aL = ratLatex(a);
      const aP = absPlain(a);
      out.push({
        eq: mkEq([xt(1)], rhs(sub(v, a))),
        tag: "나누기 대신 빼기",
        act: `양변에서 ${m(aL)}${objectParticle(aP)} 빼면`,
        reason: `${m(`${aL}x`)}는 ${m(aL)}${withParticle(aP)} x의 곱이에요. 나누어야 x만 남아요.`,
      });
      if (!isZero(v))
        out.push({
          eq: mkEq([xt(1)], rhs(div(a, v))),
          tag: "나누는 순서",
          reason: `오른쪽 수를 ${m(aL)}${toParticle(aP)} 나누어요. 거꾸로 나누지 않아요.`,
        });
      out.push({
        eq: mkEq([xt(1)], rhs(mul(v, a))),
        tag: "나누기 대신 곱하기",
        act: `양변에 ${m(aL)}${objectParticle(aP)} 곱하면`,
        reason: `x의 계수 ${m(aL)}${objectParticle(aP)} 없애려면 양변을 ${m(aL)}${toParticle(aP)} 나누어요.`,
      });
      out.push({
        eq: mkEq([xt(1)], rhs(neg(div(v, a)))),
        tag: "나눌 때 부호",
        reason:
          "부호를 다시 확인해 보세요. 부호가 같은 두 수를 나누면 양수예요.",
      });
      break;
    }
  }
  return out;
}

const rhs = (v: Rat): Term[] => (isZero(v) ? [] : [nt(v)]);

/* ── 보기 ─────────────────────────────────────────────── */

/** 보기 = 풀이 한 줄(쓴 규칙 · 한 일 · 결과 식). */
export interface EqChoice extends StepNote {
  eq: Eq;
  latex: string;
  /** 이 보기가 «했다»고 말하는 일. */
  claimed: StepKind;
  tag?: string;
  reason?: string;
}

const MISNAMED_REASON =
  "식은 맞게 바뀌었지만, 이 줄에서 한 일은 그게 아니에요. 무엇이 어떻게 바뀌었는지 보세요.";

/**
 * 바른 줄 하나 + 오답 셋. 오답은 세 갈래:
 *   ㉠ 같은 일을 하다 틀린 결과(실수 규칙) ㉡ 다른 일을 하다 틀린 결과 ㉢ 결과는 맞는데 «한 일»을 잘못 댄 줄.
 * ㉠ · ㉡ 은 지금 식과 해집합이 같으면(다른 맞는 길) 뺀다. ㉢ 은 그 일을 실제로 하면 그 식이 안 나올 때만.
 */
function choicesFor(
  before: Eq,
  kind: StepKind,
  r: Rng,
): { choices: EqChoice[]; answerIndex: number } | null {
  const correctEq = applyKind(before, kind);
  const correct: EqChoice = {
    eq: correctEq,
    latex: toLatex(correctEq),
    claimed: kind,
    ...actionFor(before, kind),
  };
  const key = (c: { act: string; eq: Eq }) => `${c.act}|${formKey(c.eq)}`;
  const wrongResult = (k: StepKind): EqChoice[] => {
    const note = actionFor(before, k);
    return r
      .shuffle(mistakesFor(before, k))
      .filter((mk) => !equivalent(before, mk.eq))
      .map((mk) => ({
        eq: mk.eq,
        latex: toLatex(mk.eq),
        claimed: k,
        ...note,
        act: mk.act ?? note.act,
        tag: mk.tag,
        reason: mk.reason,
      }));
  };
  const same = wrongResult(kind);
  const others = r.shuffle(applicableKinds(before).filter((k) => k !== kind));
  const other = others.flatMap(wrongResult);
  // 옮기는 단계는 «동류항끼리 계산하면»으로 잘못 대기 쉽다 — 할 수 없는 일이어도 그렇게 말하는 줄은 틀린 줄이다.
  const misnameKinds = [
    ...others,
    ...(kind === "moveConst" || kind === "moveX" ? (["combine"] as const) : []),
  ];
  const misnamed: EqChoice[] = [...new Set(misnameKinds)]
    .filter((k) => !sameForm(applyKind(before, k), correctEq))
    .map((k) => ({
      ...correct,
      claimed: k,
      ...actionFor(before, k),
      tag: "한 일 혼동",
      reason: MISNAMED_REASON,
    }))
    .filter((c) => c.act !== correct.act);
  const order: EqChoice[] = [];
  if (misnamed.length && r.next() < 0.5) order.push(misnamed[0]!);
  for (let i = 0; i < Math.max(same.length, other.length); i++) {
    if (same[i]) order.push(same[i]!);
    if (other[i]) order.push(other[i]!);
  }
  const seen = new Set([key(correct)]);
  const pool: EqChoice[] = [];
  for (const c of order) {
    if (pool.length === 3) break;
    if (seen.has(key(c))) continue;
    seen.add(key(c));
    pool.push(c);
  }
  if (pool.length < 3) return null;
  const all = r.shuffle([correct, ...pool]);
  return { choices: all, answerIndex: all.indexOf(correct) };
}

/**
 * 할 수 있는 일이 하나뿐인 단계(괄호 풀기)는 다음 줄을 보여 주고 **까닭**을 고른다(Codex 합의 2026-11-26).
 * 보기마다 «그 일을 실제로 하면 나오는 줄»을 계산해 두고, 그 줄이 보여 준 줄과 같은 꼴이면 뺀다 —
 * 맞는 까닭을 오답으로 만들지 않는다. 틀렸을 때는 그 일의 실제 결과를 보여 준다.
 */
function reasonChoicesFor(
  before: Eq,
  r: Rng,
): { choices: EqChoice[]; answerIndex: number } | null {
  const after = applyKind(before, "distribute");
  const correct: EqChoice = {
    eq: after,
    latex: toLatex(after),
    claimed: "distribute",
    ...actionFor(before, "distribute"),
  };
  const g = before.l.find((t) => t.k === "g");
  if (!g || g.k !== "g" || before.r.some((t) => t.k === "g")) return null;
  const mW = m(ratLatex(g.m));
  const mP = absPlain(g.m);
  const mk = (
    rule: string,
    claimed: StepKind,
    act: string,
    eqv: Eq | null,
    tag: string,
  ): EqChoice | null =>
    eqv && {
      eq: eqv,
      latex: toLatex(eqv),
      claimed,
      rule,
      act,
      tag,
      reason: `그렇게 하면 나오는 줄: ${m(toLatex(eqv))}`,
    };
  const rule = STEP_RULE.distribute;
  const sameRule = [
    mk(
      rule,
      "distribute",
      `${mW}${objectParticle(mP)} 괄호 안 첫 항에만 곱하면`,
      replaceFirstGroup(before, (k, inn) => [
        scale(inn[0]!, k),
        ...inn.slice(1),
      ]),
      "분배를 첫 항에만",
    ),
    mk(
      rule,
      "distribute",
      `${mW}${objectParticle(mP)} 괄호 안 수에만 곱하면`,
      replaceFirstGroup(before, (k, inn) => [
        inn[0]!,
        ...inn.slice(1).map((t) => scale(t, k)),
      ]),
      "x항에 곱하지 않음",
    ),
    mk(
      rule,
      "distribute",
      `${mW}${objectParticle(mP)} 괄호 안 수에 더하면`,
      replaceFirstGroup(before, (k, inn) => [
        inn[0]!,
        ...inn.slice(1).map((t) => (t.k === "n" ? nt(add(t.v, k)) : t)),
      ]),
      "곱 대신 더함",
    ),
  ];
  const outside = before.l.find((t) => t.k === "n");
  const otherRule = [
    outside && outside.k === "n"
      ? mk(
          STEP_RULE.moveConst,
          "moveConst",
          addPhrase(nt(neg(outside.v)), "면?").replace(/\?$/, ""),
          mkEq(
            before.l.filter((t) => t !== outside),
            combine(mkEq([...before.r, nt(neg(outside.v))], [])).l,
          ),
          "한 일 혼동",
        )
      : null,
    !ratEq(abs(g.m), ONE)
      ? mk(
          STEP_RULE.divide,
          "divide",
          `양변을 ${mW}${toParticle(mP)} 나누면`,
          mulBoth(before, div(ONE, g.m)),
          "한 일 혼동",
        )
      : null,
    mk(
      STEP_RULE.combine,
      "combine",
      "동류항끼리 계산하면",
      combine(before),
      "한 일 혼동",
    ),
  ];
  const ok = (c: EqChoice | null): c is EqChoice =>
    !!c && !sameForm(c.eq, after) && c.act !== correct.act;
  const a = r.shuffle(sameRule.filter(ok));
  const b = r.shuffle(otherRule.filter(ok));
  const order: EqChoice[] = [];
  const first = r.next() < 0.5 ? b : a;
  const second = first === a ? b : a;
  for (let i = 0; i < 3; i++) {
    if (first[i]) order.push(first[i]!);
    if (second[i]) order.push(second[i]!);
  }
  const pool = order.slice(0, 3);
  if (pool.length < 3) return null;
  const all = r.shuffle([correct, ...pool]);
  return { choices: all, answerIndex: all.indexOf(correct) };
}

/* ── 문항: 안내 풀이 ─────────────────────────────────────────────── */

export interface GuidedStep {
  kind: StepKind;
  before: Eq;
  /** next — 다음 줄을 고른다 · why — 다음 줄을 보여 주고 그 까닭을 고른다(괄호 풀기). */
  ask: "next" | "why";
  prompt: string;
  choices: EqChoice[];
  answerIndex: number;
  /** 앞에서 처음에 맞힌 종류 — 풀이 노트에 자동으로 채운다(성공으로 세지 않는다). */
  autoFilled: boolean;
}

export interface GuidedItem {
  type: "guided";
  problem: Problem;
  steps: GuidedStep[];
}

/** 자동 채움이 모든 단계를 덮을 때 그래도 물을 단계 — 앞일수록 실수가 잦다. */
const ASK_PRIORITY: StepKind[] = [
  "moveX",
  "moveConst",
  "distribute",
  "combine",
  "divide",
];

/**
 * 주어진 식의 풀이 단계 — 단계마다 보기를 짓는다. 지을 수 없으면 null.
 * 괄호 풀기는 «까닭 고르기»가 먼저, 안 되면(괄호가 오른쪽 · 여럿) «다음 줄», 그것도 안 되고 괄호 앞이 ±1 뿐이면 묻지 않고 채운다.
 */
export function guidedStepsFor(
  eq0: Eq,
  r: Rng,
  mastered: ReadonlySet<StepKind>,
): GuidedStep[] | null {
  const steps: GuidedStep[] = [];
  let cur = eq0;
  for (const { kind, eq: next } of solvePath(eq0)) {
    let why = kind === "distribute";
    let c = why ? reasonChoicesFor(cur, r) : choicesFor(cur, kind, r);
    if (!c && why) {
      why = false;
      c = choicesFor(cur, kind, r);
    }
    if (!c && kind === "distribute") {
      const only: EqChoice = {
        eq: next,
        latex: toLatex(next),
        claimed: kind,
        ...actionFor(cur, kind),
      };
      steps.push({
        kind,
        before: cur,
        ask: "next",
        prompt: "다음 줄은?",
        choices: [only],
        answerIndex: 0,
        autoFilled: true,
      });
      cur = next;
      continue;
    }
    if (!c) return null;
    steps.push({
      kind,
      before: cur,
      ask: why ? "why" : "next",
      prompt: why ? "이 줄이 나온 까닭은?" : "다음 줄은?",
      ...c,
      autoFilled: mastered.has(kind),
    });
    cur = next;
  }
  if (steps.length === 0) return null;
  if (steps.every((s) => s.autoFilled)) {
    const k = ASK_PRIORITY.find((p) =>
      steps.some((s) => s.kind === p && s.choices.length > 1),
    );
    const s = k && steps.find((x) => x.kind === k && x.choices.length > 1);
    if (s) s.autoFilled = false;
  }
  return steps;
}

export function buildGuidedItem(
  tier: Tier,
  seed: number,
  mastered: ReadonlySet<StepKind>,
): GuidedItem {
  for (let t = 0; t < 200; t++) {
    const problem = makeProblem(tier, seed + t * 1000003);
    const steps = guidedStepsFor(problem.eq, rng(seed * 31 + t), mastered);
    if (steps) return { type: "guided", problem, steps };
  }
  throw new Error(`buildGuidedItem: no problem for tier ${tier} seed ${seed}`);
}

/** 한 종류의 단계만 묻는 다시 확인 — 그 단계가 있는 새 문제를 찾는다. */
export function buildRecheckItem(kind: StepKind, seed: number): GuidedItem {
  const tiers: Tier[] =
    kind === "moveX"
      ? [4]
      : kind === "combine"
        ? [2, 3]
        : kind === "distribute"
          ? [3, 2]
          : [3, 4, 2];
  const others = new Set(STEP_KINDS.filter((k) => k !== kind));
  for (let t = 0; t < 400; t++) {
    const tier = tiers[t % tiers.length]!;
    const p = makeProblem(tier, seed + t * 7919);
    if (!solvePath(p.eq).some((s) => s.kind === kind)) continue;
    const item = buildGuidedItem(tier, seed + t * 7919, others);
    if (item.steps.some((s) => s.kind === kind && !s.autoFilled)) return item;
  }
  return buildGuidedItem(3, seed, new Set());
}

/* ── 문항: 틀린 줄 찾기 ─────────────────────────────────────────────── */

export interface FindErrorItem {
  type: "findError";
  problem: Problem;
  /** 풀이의 줄들 — 하나만 틀렸고, 그 뒤 줄은 틀린 줄에서 바르게 이어 간다. */
  lines: Eq[];
  /** 줄마다 쓴 규칙 · 한 일 — 틀린 줄도 «한 일»은 바르게 말하고 결과만 틀린다. */
  notes: StepNote[];
  answerIndex: number;
  kind: StepKind;
  tag: string;
  reason: string;
}

export function buildFindErrorItem(tier: Tier, seed: number): FindErrorItem {
  for (let t = 0; t < 300; t++) {
    const problem = makeProblem(tier, seed + t * 1000033);
    const r = rng(seed * 17 + t);
    const path = solvePath(problem.eq);
    if (path.length < 3 || path.length > 4) continue;
    const k = r.int(0, path.length - 1);
    const before = k === 0 ? problem.eq : path[k - 1]!.eq;
    const kind = path[k]!.kind;
    for (const mk of r.shuffle(mistakesFor(before, kind))) {
      if (equivalent(before, mk.eq)) continue;
      const tail = solvePath(mk.eq);
      const lines = [
        ...path.slice(0, k).map((p) => p.eq),
        mk.eq,
        ...tail.map((p) => p.eq),
      ];
      const kinds = [
        ...path.slice(0, k).map((p) => p.kind),
        kind,
        ...tail.map((p) => p.kind),
      ];
      if (lines.length < 3 || lines.length > 4) continue;
      const last = lines[lines.length - 1]!;
      const sol = solutionOf(last);
      if (nextKind(last) !== null || sol.kind !== "one" || !isInt(sol.x))
        continue;
      if (new Set(lines.map(toLatex)).size !== lines.length) continue;
      const notes = kinds.map((kk, i) =>
        actionFor(i === 0 ? problem.eq : lines[i - 1]!, kk),
      );
      return {
        type: "findError",
        problem,
        lines,
        notes,
        answerIndex: k,
        kind,
        tag: mk.tag,
        reason: mk.reason,
      };
    }
  }
  throw new Error(
    `buildFindErrorItem: no problem for tier ${tier} seed ${seed}`,
  );
}

/* ── 문항: 답 고르기(안내 없이) ─────────────────────────────────────────────── */

export interface ValueChoice {
  value: Rat;
  latex: string;
  tag?: string;
}

export interface AnswerItem {
  type: "answer";
  problem: Problem;
  choices: ValueChoice[];
  answerIndex: number;
  /** 풀이 보기에 보일 바른 줄들. */
  solution: Eq[];
  solutionNotes: StepNote[];
}

/** 한 단계에서 실수하고 나머지를 바르게 푼 값들 — 학생이 실제로 낼 법한 오답. */
function mistakeValues(problem: Problem): { value: Rat; tag: string }[] {
  const path = solvePath(problem.eq);
  const out: { value: Rat; tag: string }[] = [];
  path.forEach((step, k) => {
    const before = k === 0 ? problem.eq : path[k - 1]!.eq;
    for (const mk of mistakesFor(before, step.kind)) {
      const s = solutionOf(mk.eq);
      if (s.kind === "one") out.push({ value: s.x, tag: mk.tag });
    }
  });
  return out;
}

export function buildAnswerItem(tier: Tier, seed: number): AnswerItem {
  const problem = makeProblem(tier, seed);
  const r = rng(seed * 13 + 7);
  const x = rat(problem.x);
  const seen = new Set([ratLatex(x)]);
  const pick: ValueChoice[] = [];
  const consider = (v: Rat, tag?: string) => {
    const latex = ratLatex(v);
    if (seen.has(latex)) return;
    seen.add(latex);
    pick.push({ value: v, latex, tag });
  };
  const fromMistakes = mistakeValues(problem);
  const ints = r.shuffle(
    fromMistakes.filter((m) => isInt(m.value) && Math.abs(m.value.n) <= 60),
  );
  for (const mv of ints) if (pick.length < 3) consider(mv.value, mv.tag);
  for (const mv of r.shuffle(fromMistakes))
    if (pick.length < 3) consider(mv.value, mv.tag);
  for (const v of [
    neg(x),
    add(x, ONE),
    sub(x, ONE),
    add(x, rat(2)),
    sub(x, rat(2)),
  ])
    if (pick.length < 3) consider(v);
  const all = r.shuffle([
    { value: x, latex: ratLatex(x) },
    ...pick.slice(0, 3),
  ]);
  return {
    type: "answer",
    problem,
    choices: all,
    answerIndex: all.findIndex((c) => ratEq(c.value, x)),
    solution: solvePath(problem.eq).map((p) => p.eq),
    solutionNotes: solvePath(problem.eq).map((p, i, all) =>
      actionFor(i === 0 ? problem.eq : all[i - 1]!.eq, p.kind),
    ),
  };
}

/* ── 문항: 무엇을 했나(이유 고르기) ─────────────────────────────────────────────── */

export interface OpChoice {
  text: string;
  apply: (e: Eq) => Eq;
}

export interface WhyItem {
  type: "why";
  problem: Problem;
  before: Eq;
  after: Eq;
  kind: StepKind;
  choices: OpChoice[];
  answerIndex: number;
}

const leftOnly = (e: Eq, f: (side: readonly Term[]) => Term[]) =>
  combine(mkEq(f(e.l), e.r));

function opAdd(t: Term): OpChoice {
  return { text: addPhrase(t, "다"), apply: (e) => addBoth(e, t) };
}
function opMul(f: Rat, text: string): OpChoice {
  return { text, apply: (e) => mulBoth(e, f) };
}

function opsFor(
  before: Eq,
  kind: StepKind,
): { correct: OpChoice; distractors: OpChoice[] } | null {
  const L = linearOf(before.l);
  const R = linearOf(before.r);
  if (kind === "moveConst") {
    const t = nt(neg(L.b));
    const w = numWord(L.b);
    const b = abs(L.b);
    return {
      correct: opAdd(t),
      distractors: [
        opAdd(nt(L.b)),
        {
          text: `왼쪽에서만 ${m(w.latex)}${objectParticle(w.plain)} ${isNeg(L.b) ? "더한다" : "뺀다"}`,
          apply: (e) => leftOnly(e, (s) => [...s, t]),
        },
        opMul(div(ONE, b), `양변을 ${m(w.latex)}${toParticle(w.plain)} 나눈다`),
        opAdd(xt(neg(L.b))),
      ],
    };
  }
  if (kind === "moveX") {
    const t = xt(neg(R.a));
    const cW = xWord(R.a);
    const c = abs(R.a);
    return {
      correct: opAdd(t),
      distractors: [
        opAdd(xt(R.a)),
        {
          text: `왼쪽에서만 ${m(cW.latex)}${objectParticle(cW.plain)} ${isNeg(R.a) ? "더한다" : "뺀다"}`,
          apply: (e) => leftOnly(e, (s) => [...s, t]),
        },
        opAdd(nt(neg(R.a))),
        opMul(
          div(ONE, c),
          `양변을 ${m(absLatex(c))}${toParticle(absPlain(c))} 나눈다`,
        ),
      ],
    };
  }
  if (kind === "divide") {
    const a = L.a;
    const w = divisorWord(a);
    const na = divisorWord(neg(a));
    return {
      correct: opMul(
        div(ONE, a),
        `양변을 ${m(w.latex)}${toParticle(w.plain)} 나눈다`,
      ),
      distractors: [
        opAdd(nt(neg(a))),
        opMul(a, `양변에 ${m(w.latex)}${objectParticle(w.plain)} 곱한다`),
        {
          text: `왼쪽만 ${m(w.latex)}${toParticle(w.plain)} 나눈다`,
          apply: (e) => leftOnly(e, (s) => s.map((u) => scale(u, div(ONE, a)))),
        },
        opMul(
          div(ONE, neg(a)),
          `양변을 ${m(na.latex)}${toParticle(na.plain)} 나눈다`,
        ),
      ],
    };
  }
  return null;
}

export function buildWhyItem(tier: Tier, seed: number): WhyItem {
  for (let t = 0; t < 200; t++) {
    const problem = makeProblem(tier, seed + t * 1000037);
    const r = rng(seed * 19 + t);
    const path = solvePath(problem.eq);
    const idx = r
      .shuffle(path.map((_, i) => i))
      .filter((i) => ["moveConst", "moveX", "divide"].includes(path[i]!.kind));
    for (const k of idx) {
      const before = k === 0 ? problem.eq : path[k - 1]!.eq;
      const after = path[k]!.eq;
      const ops = opsFor(before, path[k]!.kind);
      if (!ops) continue;
      const seen = new Set([ops.correct.text]);
      const ds = r.shuffle(ops.distractors).filter((d) => {
        if (seen.has(d.text)) return false;
        let res: Eq;
        try {
          res = d.apply(before);
        } catch {
          return false;
        }
        if (sameForm(res, after)) return false;
        seen.add(d.text);
        return true;
      });
      if (ds.length < 3) continue;
      const all = r.shuffle([ops.correct, ...ds.slice(0, 3)]);
      return {
        type: "why",
        problem,
        before,
        after,
        kind: path[k]!.kind,
        choices: all,
        answerIndex: all.indexOf(ops.correct),
      };
    }
  }
  throw new Error(`buildWhyItem: no problem for tier ${tier} seed ${seed}`);
}
