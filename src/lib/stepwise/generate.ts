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
  subjectParticle,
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

/**
 * 수로 된 보기 — 정답이 크기 순서의 어느 자리에도 고르게 오도록 오답 셋을 고른다(검토 2026-11-26:
 * 정답이 늘 가운데 두 자리면 «가운데를 고르는» 학생이 계산 없이 맞힌다).
 * `cands` 는 그럴듯한 차례 — 같은 쪽(작은 쪽 · 큰 쪽)에서는 앞의 것부터 쓴다. 값이 같은 후보는 하나만.
 */
export function rankBalanced<T extends { value: number }>(
  correct: number,
  cands: readonly T[],
  r: Rng,
): T[] | null {
  const seen = new Set([correct]);
  const below: T[] = [];
  const above: T[] = [];
  for (const c of cands) {
    if (!Number.isFinite(c.value) || seen.has(c.value)) continue;
    seen.add(c.value);
    (c.value < correct ? below : above).push(c);
  }
  const ranks = [0, 1, 2, 3].filter(
    (k) => below.length >= k && above.length >= 3 - k,
  );
  if (ranks.length === 0) return null;
  const k = r.pick(ranks);
  return [...below.slice(0, k), ...above.slice(0, 3 - k)];
}

/** 보기 글을 낱말로 — 수식은 띄어 쓴 조각(«4x», «+», «26»)과 붙은 두 조각(«11 −» · «− x»: 순서가 보이게). */
export function optionTokens(text: string): Set<string> {
  const w = text
    .replace(/\$/g, " ")
    .split(/[\s,·:()]+/)
    .filter(Boolean);
  return new Set([...w, ...w.slice(1).map((x, i) => `${w[i]}_${x}`)]);
}

/** 눈에 보이는 길이 — 수식 명령 · 빈칸 · 중괄호를 뺀 글자 수. */
export const visibleLength = (t: string) =>
  t.replace(/\\[a-z]+/g, "").replace(/[\s${}]/g, "").length;

/** 한눈에 갈리는 모양 — 음수 표지 · 분수 · 괄호. 넷 중 정답만 있거나 정답만 없으면 단서가 된다. */
const SHAPES: ((t: string) => boolean)[] = [
  (t) => /(^|[^\w])-|−/.test(t.replace(/\$/g, "")),
  (t) => /\\frac|\//.test(t),
  (t) => /\(/.test(t),
];

/**
 * 오답 셋을 고른다 — 정답이 «다른 보기들과 가장 많이 겹치는 보기»가 되지 않게(검토 2026-11-26: 오답이 정답에서
 * 한 곳씩만 바뀌면 정답이 가운데에 모여 계산 없이 맞힌다). 정답이 겹침으로 혼자 가장 많지도, 혼자 가장 적지도
 * 않은 묶음 가운데 하나를 고른다. `cands` 는 그럴듯한 차례(앞의 여덟까지만 본다).
 */
export function spreadPick<T>(
  correct: T,
  cands: readonly T[],
  text: (t: T) => string,
  r: Rng,
): T[] | null {
  const seen = new Set([text(correct)]);
  const pool = cands
    .filter((c) => {
      const t = text(c);
      if (seen.has(t)) return false;
      seen.add(t);
      return true;
    })
    .slice(0, 8);
  if (pool.length < 3) return null;
  const tok = new Map<T, Set<string>>(
    [correct, ...pool].map((c) => [c, optionTokens(text(c))]),
  );
  const score = (c: T, group: readonly T[]) =>
    group.reduce(
      (s, o) =>
        o === c
          ? s
          : s + [...tok.get(c)!].filter((w) => tok.get(o)!.has(w)).length,
      0,
    );
  // 묶음마다 «계산 없이 쓰는 규칙»으로 정답을 맞힐 기대값을 재고, 가장 높은 것이 1/3 이하인 묶음 가운데 하나를 고른다.
  //   겹침이 가장 많은 · 가장 적은 보기 · 가장 짧은 · 가장 긴 보기 · 하나만 음수 · 분수 · 괄호인 보기
  const chance = (scores: number[]) => {
    const top = Math.max(...scores);
    const tie = scores.filter((v) => v === top).length;
    return scores[0] === top ? 1 / tie : 0;
  };
  const risks: { trio: T[]; risk: number }[] = [];
  for (let i = 0; i < pool.length; i++)
    for (let j = i + 1; j < pool.length; j++)
      for (let k = j + 1; k < pool.length; k++) {
        const trio = [pool[i]!, pool[j]!, pool[k]!];
        const group = [correct, ...trio];
        const ov = group.map((c) => score(c, group));
        const len = group.map((c) => visibleLength(text(c)));
        const shape = SHAPES.some((f) => {
          const mineF = f(text(correct));
          return trio.every((c) => f(text(c)) !== mineF);
        })
          ? 1
          : 0;
        // 틀(수를 뺀 모양)이 정답과 같은 보기가 적으면 «늘 그 모양을 고른다»로 맞힌다
        const tpl = (t: string) => t.replace(/\d+/g, "#");
        const sameTpl = group.filter(
          (c) => tpl(text(c)) === tpl(text(correct)),
        ).length;
        // 결합 — 정답과 음수 표지가 같은 보기들 안에서 가장 짧은/긴 보기(검토 2026-11-27 2차: «− 없는 것 가운데 가장 긴 식» 600/600).
        // 넷을 두 갈래의 네 조합으로 지으면 한 갈래만으로 둘이 남는 것(1/2)은 피할 수 없어 1/2 까지는 둔다.
        const minus = SHAPES[0]!;
        const same = group.filter(
          (c) => minus(text(c)) === minus(text(correct)),
        );
        const sl = same.map((c) => visibleLength(text(c)));
        const combined = Math.max(chance(sl), chance(sl.map((v) => -v)));
        const risk = Math.max(
          chance(ov),
          chance(ov.map((v) => -v)),
          chance(len),
          chance(len.map((v) => -v)),
          shape,
          1 / sameTpl,
          combined > 0.5 ? combined : 0,
        );
        risks.push({ trio, risk });
      }
  const under = (cap: number) =>
    risks.filter((x) => x.risk <= cap + 1e-9).map((x) => x.trio);
  const good = under(1 / 4).length ? under(1 / 4) : under(1 / 3);
  const least = Math.min(...risks.map((x) => x.risk));
  const fair = risks.filter((x) => x.risk === least).map((x) => x.trio);
  const choice = good.length ? r.pick(good) : fair.length ? r.pick(fair) : null;
  return choice;
}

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
  /**
   * kept — 없애야 할 항을 그대로 둔 줄(«5x + 1 = 40»). 이 단계의 목적을 놓친 실수라 «무엇을 했나» · «이항의 뜻» · «틀린 줄»이 묻고,
   * «다음 줄» 보기에는 계산 실수가 셋 넘으면 넣지 않는다 — 넣으면 «짧은 줄을 고른다»로 맞힌다.
   */
  shape?: "kept";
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

/**
 * 계산 한 번의 실수 두 개 — 바른 값에서 한쪽으로 한 칸 · 두 칸(«8 → 9, 10»). 양쪽(±1)으로 하나씩 두면 바른 값이
 * «이웃한 세 수의 가운데»가 되어 그것만 고르면 맞혔다(검토 2026-11-27 2차: 추격 나눗셈 96.9%). 방향은 값으로 정한다.
 */
function slips(v: Rat, step: number): Rat[] {
  const dir = (Math.abs(v.n) + v.d) % 2 === 0 ? 1 : -1;
  return [rat(dir * step), rat(2 * dir * step)].map((d) => add(v, d));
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
        replaceFirstGroup(e, (k, inn) =>
          inn.map((t) =>
            t.k === "n" ? scale(scale(t, k), rat(-1)) : scale(t, k),
          ),
        ),
        "곱할 때 부호",
        `${mW}${withParticle(absPlain(mm))} 괄호 안 수를 곱한 결과의 부호를 다시 확인해 보세요.`,
      );
      // 항의 자리가 아니라 종류로 — 활용 문제의 «13 − x» 처럼 수가 앞에 오는 괄호도 있다
      push(
        replaceFirstGroup(e, (k, inn) =>
          inn.map((t) => (t.k === "n" ? scale(t, k) : t)),
        ),
        "x항에 곱하지 않음",
        `x항에도 ${mW}${objectParticle(absPlain(mm))} 곱해야 해요.`,
      );
      push(
        replaceFirstGroup(e, (k, inn) =>
          inn.map((t) =>
            t.k === "x" ? scale(t, k) : nt(add(t.k === "n" ? t.v : rat(0), k)),
          ),
        ),
        "곱 대신 더함",
        "괄호 앞의 수는 더하는 것이 아니라 곱해요.",
      );
      // 곱셈 한 번의 실수 — 괄호 안 수에 곱한 값이 한두 묶음 틀림(«4 × 80 = 400»). 정답과 길이 · 부호가 같다
      for (const w of [1, 2]) {
        const dir = (Math.abs(mm.n) % 2 === 0 ? 1 : -1) * w;
        push(
          replaceFirstGroup(e, (k, inn) =>
            inn.map((t) =>
              t.k === "n" && !ratEq(abs(t.v), ONE)
                ? nt(mul(k, add(t.v, rat(isNeg(t.v) ? -dir : dir))))
                : scale(t, k),
            ),
          ),
          "곱셈 계산",
          `괄호 안 수에 ${mW}${objectParticle(absPlain(mm))} 곱한 값을 다시 계산해 보세요.`,
        );
      }
      // 두 실수가 겹친 줄 — 넷이 «x항에 곱했나 × 수의 부호» 네 조합이 되게(검토 2026-11-27: 정답이 가운데에 모였다)
      push(
        replaceFirstGroup(e, (k, inn) =>
          inn.map((t) => (t.k === "n" ? scale(scale(t, k), rat(-1)) : t)),
        ),
        "x항에 곱하지 않음",
        `x항에도 ${mW}${objectParticle(absPlain(mm))} 곱해야 해요. 괄호 안 수를 곱한 결과의 부호도 다시 확인해 보세요.`,
      );
      break;
    }
    case "combine": {
      const left = (a: Rat, b: Rat): Term[] => [
        ...(isZero(a) ? [] : [xt(a)]),
        ...(isZero(b) ? [] : [nt(b)]),
      ];
      // x항이 여럿 — 활용 문제의 «500x + 9100 − 700x» · «x + x + 2 + x + 4»
      const cx = xs(e.l).map((t) => (t.k === "x" ? t.c : rat(0)));
      if (cx.length >= 2) {
        const [p, ...more] = cx as [Rat, ...Rat[]];
        const restSum = more.reduce((s, v) => add(s, v), rat(0));
        const sum = add(p, restSum);
        const bothNeg = more.some((v) => isNeg(v));
        if (bothNeg)
          out.push({
            eq: mkEq(left(sub(p, restSum), L.b), e.r),
            tag: "x항의 부호",
            reason: "x항끼리 더할 때 계수의 부호를 그대로 가져가요.",
          });
        if (!isZero(sum))
          out.push({
            eq: mkEq(left(neg(sum), L.b), e.r),
            tag: "계산 결과의 부호",
            reason: `x의 계수를 더하면 ${m(ratLatex(sum))}예요. 부호를 다시 확인해 보세요.`,
          });
        // 계수 덧셈 한 번의 실수 — 정답과 자릿수 · 부호가 같다(금액 «−200x»가 늘 가장 짧았다 — 검토 2026-11-27 2차)
        const unit = cx.every((v) => isInt(v) && v.n % 100 === 0)
          ? 100
          : cx.every((v) => isInt(v) && v.n % 10 === 0)
            ? 10
            : 1;
        if (!isZero(sum))
          for (const w of slips(sum, unit))
            if (!isZero(w))
              out.push({
                eq: mkEq(left(w, L.b), e.r),
                tag: "덧셈 · 뺄셈 계산",
                reason: "x의 계수끼리 다시 계산해 보세요.",
              });
        out.push({
          eq: mkEq(left(p, L.b), e.r),
          tag: "항 빠뜨림",
          reason:
            more.length === 1
              ? "x항을 모두 더해야 해요. 하나가 빠졌어요."
              : `x항을 모두 더해야 해요. ${more.length}개가 빠졌어요.`,
        });
        if (more.length === 1 && isNeg(p) !== isNeg(restSum))
          out.push({
            eq: mkEq(left(neg(sub(p, restSum)), L.b), e.r),
            tag: "x항의 부호",
            reason: "x항끼리 더할 때 계수의 부호를 그대로 가져가요.",
          });
        if (consts(e.l).length === 1 && !isZero(L.b))
          out.push({
            eq: mkEq(left(add(sum, L.b), rat(0)), e.r),
            tag: "x항과 상수항 혼동",
            reason: "상수항은 x항과 더할 수 없어요. x항끼리만 계산해요.",
          });
      }
      const cs = consts(e.l).map((t) => (t.k === "n" ? t.v : rat(0)));
      if (cs.length < 2) break;
      const [p, ...more] = cs as [Rat, ...Rat[]];
      const restSum = more.reduce((s, v) => add(s, v), rat(0));
      const xL = L.a;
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
        reason:
          more.length === 1
            ? "왼쪽의 상수항을 모두 더해야 해요. 하나가 빠졌어요."
            : `왼쪽의 상수항을 모두 더해야 해요. ${more.length}개가 빠졌어요.`,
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
      // 계산 한 번의 실수 — 정답과 자릿수가 같다(검토 2026-11-27: 빼면 수가 작아져 정답만 짧았다)
      for (const w of slips(sub(rb, b), 1))
        out.push({
          eq: mkEq([xt(a)], rhs(w)),
          tag: "덧셈 · 뺄셈 계산",
          reason: `오른쪽 ${m(`${ratLatex(rb)} ${isNeg(b) ? "+" : "-"} ${absLatex(b)}`)}${objectParticle(absPlain(b))} 다시 계산해 보세요.`,
        });
      if (!ratEq(a, b))
        out.push({
          eq: mkEq([xt(sub(a, b))], rhs(add(rb, b))),
          tag: "계수와 상수항 혼동",
          reason: `상수항만 옮겨요. x의 계수 ${m(ratLatex(a))}${topicParticle(absPlain(a))} 그대로예요. 오른쪽에서도 똑같이 ${verbBoth} 해요.`,
        });
      out.push({
        eq: mkEq([xt(a), nt(b)], rhs(sub(rb, b))),
        tag: "왼쪽은 그대로 둠",
        reason: `왼쪽의 ${m(bW.latex)}도 없어져야 해요.`,
        shape: "kept",
      });
      out.push({
        eq: mkEq([xt(a), nt(b)], rhs(add(rb, b))),
        tag: "한쪽에만 계산",
        reason: `왼쪽은 그대로이고 오른쪽만 바뀌었어요. 양변에서 똑같이 ${verbBoth} 해요.`,
        shape: "kept",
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
        reason: `${m(cW.latex)}는 x항이에요. 상수항이 아니라 x항끼리 계산해요.`,
      });
      // 계수 뺄셈의 한 번 실수 — 정답과 자릿수가 같다(검토 2026-11-27: 정답만 가장 짧아 «짧은 것»으로 맞혔다).
      // 계수가 10의 배수(활용의 속력)면 10 만큼 틀린다.
      const tens = isInt(a) && isInt(c) && a.n % 10 === 0 && c.n % 10 === 0;
      for (const slip of slips(sub(a, c), tens ? 10 : 1)) {
        if (!isZero(slip))
          out.push({
            eq: mkEq(lhs(slip, b), rhs(d)),
            tag: "덧셈 · 뺄셈 계산",
            reason: `x의 계수 ${m(`${ratLatex(a)} ${isNeg(c) ? "+" : "-"} ${absLatex(c)}`)}${objectParticle(absPlain(c))} 다시 계산해 보세요.`,
          });
      }
      if (!isZero(sub(a, c)))
        out.push({
          eq: mkEq(lhs(sub(c, a), b), rhs(d)),
          tag: "빼는 순서",
          reason: `왼쪽 x의 계수는 ${m(`${ratLatex(a)} ${isNeg(c) ? "+" : "-"} ${absLatex(c)}`)}${objectParticle(absPlain(c))} 계산한 값이에요. 거꾸로 빼지 않아요.`,
        });
      out.push({
        eq: mkEq(lhs(sub(a, c), sub(b, c)), rhs(d)),
        tag: "x항과 상수항 혼동",
        reason: `x항은 바르게 옮겼어요. 그런데 상수항까지 바꿨어요 — ${m(cW.latex)}는 x항이라 상수항은 그대로예요.`,
      });
      out.push({
        eq: mkEq(lhs(add(a, c), sub(b, c)), rhs(d)),
        tag: "x항과 상수항 혼동",
        reason: `${m(cW.latex)}는 x항이에요. 상수항은 그대로 두고, x항끼리 계산할 때는 부호도 바뀌어요.`,
      });
      out.push({
        eq: mkEq(lhs(sub(a, c), b), [xt(c), ...rhs(d)]),
        tag: "오른쪽은 그대로 둠",
        reason: `양변에서 똑같이 계산하면 오른쪽의 ${m(cW.latex)}는 없어져요.`,
        shape: "kept",
      });
      out.push({
        eq: mkEq(lhs(add(a, c), b), [xt(c), ...rhs(d)]),
        tag: "한쪽에만 계산",
        reason: `오른쪽은 그대로이고 왼쪽만 바뀌었어요. 양변에서 똑같이 계산해요.`,
        shape: "kept",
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
        reason: `오른쪽 수도 ${m(aL)}${toParticle(aP)} 나누어요. ${m(aL)}${objectParticle(aP)} 빼는 것이 아니에요.`,
      });
      if (!ratEq(a, ONE))
        out.push({
          eq: mkEq([xt(1)], rhs(v)),
          tag: "한쪽만 계산",
          reason: `왼쪽만 나누었어요. 오른쪽 수도 ${m(aL)}${toParticle(aP)} 나누어요.`,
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
        reason: `오른쪽 수도 ${m(aL)}${toParticle(aP)} 나누어요. 곱하는 것이 아니에요.`,
      });
      // 몫을 잘못 셈 — 정답과 자릿수가 같은 오답(검토 2026-11-27: 정답만 가장 짧아 «짧은 것»으로 맞혔다)
      const q = div(v, a);
      if (isInt(q))
        for (const w of slips(q, 1))
          out.push({
            eq: mkEq([xt(1)], rhs(w)),
            tag: "나눗셈 계산",
            reason: `나눗셈을 다시 해 보세요. 고른 값을 ${m(`${aL}x`)}의 x에 넣으면 ${m(ratLatex(v))}${subjectParticle(absPlain(v))} 되지 않아요.`,
          });
      // 두 수의 실제 부호로 말한다(검토 2026-11-26: «부호가 같으면 양수»가 −3x = 6 에도 붙었다)
      out.push({
        eq: mkEq([xt(1)], rhs(neg(div(v, a)))),
        tag: "나눌 때 부호",
        reason:
          isNeg(a) === isNeg(v)
            ? "부호를 다시 확인해 보세요. 부호가 같은 두 수를 나누면 양수예요."
            : "부호를 다시 확인해 보세요. 부호가 다른 두 수를 나누면 음수예요.",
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
  shape?: "kept";
}

/**
 * 바른 줄 하나 + 오답 셋 — 넷 다 같은 «한 일»을 말하고, 오답은 그 일을 하다 계산이 틀린 줄(실수 규칙)이다.
 * 다른 맞는 길(지금 식과 해집합이 같은 식)은 오답에서 뺀다. 무엇을 할지 고르는 것은 «무엇을 했나» · «틀린 줄 찾기»가 묻는다.
 * 검토 2026-11-26 로 뺀 것: «결과는 맞는데 한 일의 이름만 틀린 줄»(정답 식이 두 번 나와 상수항 옮기기 63.7% 가 샜다 ·
 * 식을 맞게 고른 학생을 용어로 틀리게 했다) · 다른 일을 한 오답(그 한 일의 말 «양변에서 26을 빼면»이 정답의 수를 알려 줬다).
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
  const note = actionFor(before, kind);
  const seenForm = new Set([formKey(correctEq)]);
  const cands: EqChoice[] = r
    .shuffle(mistakesFor(before, kind))
    .filter((mk) => !equivalent(before, mk.eq))
    .filter((mk) => {
      const f = formKey(mk.eq);
      if (seenForm.has(f)) return false;
      seenForm.add(f);
      return true;
    })
    .map((mk) => ({
      eq: mk.eq,
      latex: toLatex(mk.eq),
      claimed: kind,
      ...note,
      tag: mk.tag,
      reason: mk.reason,
      shape: mk.shape,
    }));
  const computed = cands.filter((c) => c.shape !== "kept");
  const pool =
    (computed.length >= 3
      ? spreadPick(correct, computed, (c) => c.latex, r)
      : null) ?? spreadPick(correct, cands, (c) => c.latex, r);
  if (!pool) return null;
  const choices = r.shuffle([correct, ...pool]);
  return { choices, answerIndex: choices.indexOf(correct) };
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
  const note = actionFor(before, "distribute");
  const correct: EqChoice = {
    eq: after,
    latex: toLatex(after),
    claimed: "distribute",
    ...note,
    // 보기 넷의 글 길이를 맞춘다(«모든 항에» · «x항에만» · «숫자에만» · «괄호만 풀면») — 길이로 고르지 못하게
    act: note.act.replace("괄호 안 각 항에 곱하면", "괄호 안 모든 항에 곱하면"),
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
  // 보기 넷은 «x항에 곱했나 × 수에 곱했나»의 네 조합 — 모양이 나란해서 한 보기만 튀지 않는다
  // (검토 2026-11-26: 정답만 «각 항»이라는 말을 품어 식을 안 보고 맞혔다).
  const onKinds = (x: boolean, n: boolean) =>
    replaceFirstGroup(before, (k, inn) =>
      inn.map((t) =>
        (t.k === "x" && x) || (t.k === "n" && n) ? scale(t, k) : t,
      ),
    );
  const wrongs = [
    mk(
      rule,
      "distribute",
      `${mW}${objectParticle(mP)} 괄호 안 x항에만 곱하면`,
      onKinds(true, false),
      "x항에만 곱함",
    ),
    mk(
      rule,
      "distribute",
      `${mW}${objectParticle(mP)} 괄호 안 숫자에만 곱하면`,
      onKinds(false, true),
      "x항에 곱하지 않음",
    ),
    mk(
      rule,
      "distribute",
      `${mW}${objectParticle(mP)} 곱하지 않고 괄호만 풀면`,
      onKinds(false, false),
      "괄호만 지움",
    ),
  ];
  const ok = (c: EqChoice | null): c is EqChoice =>
    !!c && !sameForm(c.eq, after) && c.act !== correct.act;
  const pool = wrongs.filter(ok);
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
export interface GuidedOptions {
  /** 괄호 풀기를 어떻게 묻나 — why(까닭 · 근거 꼴, 기본) · next(다음 줄 · 적용 꼴). */
  distributeAsk?: "why" | "next";
}

export function guidedStepsFor(
  eq0: Eq,
  r: Rng,
  mastered: ReadonlySet<StepKind>,
  opts: GuidedOptions = {},
): GuidedStep[] | null {
  const steps: GuidedStep[] = [];
  let cur = eq0;
  for (const { kind, eq: next } of solvePath(eq0)) {
    let why = kind === "distribute" && opts.distributeAsk !== "next";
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
  opts: GuidedOptions = {},
): GuidedItem {
  for (let t = 0; t < 200; t++) {
    const problem = makeProblem(tier, seed + t * 1000003);
    const steps = guidedStepsFor(
      problem.eq,
      rng(seed * 31 + t),
      mastered,
      opts,
    );
    if (steps) return { type: "guided", problem, steps };
  }
  throw new Error(`buildGuidedItem: no problem for tier ${tier} seed ${seed}`);
}

/** 한 종류의 단계만 묻는 다시 확인 — 그 단계가 있는 새 문제를 찾는다. */
export function buildRecheckItem(
  kind: StepKind,
  seed: number,
  opts: GuidedOptions = {},
): GuidedItem {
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
    const item = buildGuidedItem(tier, seed + t * 7919, others, opts);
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
export function mistakeSolutions(eq0: Eq): { value: Rat; tag: string }[] {
  const path = solvePath(eq0);
  const out: { value: Rat; tag: string }[] = [];
  path.forEach((step, k) => {
    const before = k === 0 ? eq0 : path[k - 1]!.eq;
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
  const x = problem.x;
  // 해는 늘 정수 — 분수 오답은 계산 없이 지워지므로 넣지 않는다(검토 2026-11-26).
  const fromMistakes = r
    .shuffle(mistakeSolutions(problem.eq))
    .filter((mv) => isInt(mv.value) && Math.abs(mv.value.n) <= 60)
    .map((mv) => ({ value: mv.value.n, tag: mv.tag as string | undefined }));
  const near = [-x, x + 1, x - 1, x + 2, x - 2, x + 3, x - 3, x + 4, x - 4]
    .filter((v) => v !== x)
    .map((v) => ({ value: v, tag: undefined as string | undefined }));
  const wrong = rankBalanced(x, [...fromMistakes, ...near], r)!;
  const all = r.shuffle([
    { value: rat(x), latex: String(x) } as ValueChoice,
    ...wrong.map((w): ValueChoice => ({
      value: rat(w.value),
      latex: String(w.value),
      tag: w.tag,
    })),
  ]);
  return {
    type: "answer",
    problem,
    choices: all,
    answerIndex: all.findIndex((c) => c.value.n === x && c.value.d === 1),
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

function opAdd(t: Term): OpChoice {
  return { text: addPhrase(t, "다"), apply: (e) => addBoth(e, t) };
}
function opMul(f: Rat, text: string): OpChoice {
  return { text, apply: (e) => mulBoth(e, f) };
}

/** 한쪽 변에만 더한다 — «오른쪽에서만 3x를 뺀다» 같은 보기의 실제 결과. */
function oneSideAdd(side: "l" | "r", t: Term): OpChoice["apply"] {
  return (e) =>
    side === "l"
      ? combine(mkEq([...e.l, t], e.r))
      : combine(mkEq(e.l, [...e.r, t]));
}
function oneSidePhrase(side: "l" | "r", t: Term): string {
  const v = t.k === "x" ? t.c : t.k === "n" ? t.v : ONE;
  const w = t.k === "x" ? xWord(v) : numWord(v);
  const where = side === "l" ? "왼쪽" : "오른쪽";
  return isNeg(v)
    ? `${where}에서만 ${m(w.latex)}${objectParticle(w.plain)} 뺀다`
    : `${where}에만 ${m(w.latex)}${objectParticle(w.plain)} 더한다`;
}

type Verb = "뺀다" | "더한다" | "나눈다";

/** 크기 `w`(양수)로 하는 한 가지 일 — 양변 또는 한쪽(`side`)에만. 나누기는 수로만. */
function verbOp(verb: Verb, w: Term, side?: "l" | "r"): OpChoice | null {
  const v = w.k === "x" ? w.c : w.k === "n" ? w.v : ONE;
  if (verb === "나눈다") {
    if (w.k !== "n" && w.k !== "x") return null;
    const d = divisorWord(v);
    if (!side)
      return opMul(
        div(ONE, v),
        `양변을 ${m(d.latex)}${toParticle(d.plain)} 나눈다`,
      );
    return {
      text: `${side === "l" ? "왼쪽" : "오른쪽"}만 ${m(d.latex)}${toParticle(d.plain)} 나눈다`,
      apply: (e) =>
        side === "l"
          ? combine(
              mkEq(
                e.l.map((u) => scale(u, div(ONE, v))),
                e.r,
              ),
            )
          : combine(
              mkEq(
                e.l,
                e.r.map((u) => scale(u, div(ONE, v))),
              ),
            ),
    };
  }
  const t = verb === "뺀다" ? scale(w, rat(-1)) : w;
  if (!side) return opAdd(t);
  return { text: oneSidePhrase(side, t), apply: oneSideAdd(side, t) };
}

/**
 * 무엇을 했나 — 보기 넷은 «양변 / 한쪽만 × 바른 일 / 다른 일»의 네 조합(검토 2026-11-26: 오답이 정답에서 한 곳씩만
 * 바뀌어 정답이 가운데에 모였다). 다른 일은 나머지 두 동사(뺀다 · 더한다 · 나눈다) 가운데 하나를 고르게 —
 * «곱한다가 보이면 나눈다»처럼 보기의 동사 묶음만 보고 맞히지 못하게(검토 2026-11-27).
 */
function opsFor(
  before: Eq,
  kind: StepKind,
  r: Rng,
  allowed: readonly Verb[] = ["뺀다", "더한다", "나눈다"],
  /** 다른 일에 x항을 섞나 — x항을 옮기는 단계가 있는 4단계만(없는데 섞으면 «x가 보이면 오답»이 된다). */
  mixX = false,
): { correct: OpChoice; distractors: OpChoice[] } | null {
  const L = linearOf(before.l);
  const R = linearOf(before.r);
  let mag: Term;
  let verb: Verb;
  let side: "l" | "r";
  if (kind === "moveConst") {
    mag = nt(abs(L.b));
    verb = isNeg(L.b) ? "더한다" : "뺀다";
    side = "l";
  } else if (kind === "moveX") {
    mag = xt(abs(R.a));
    verb = isNeg(R.a) ? "더한다" : "뺀다";
    side = "r";
  } else if (kind === "divide") {
    mag = nt(L.a);
    verb = "나눈다";
    side = "l";
  } else return null;
  // 다른 일의 동사 — 이 문제 묶음에서 정답이 될 수 있는 동사 가운데서만(2단계는 항이 다 양수라 «더한다»가 정답일 수 없어
  // 보기에 «더한다»가 보이면 그것만 지워졌다 — 검토 2026-11-27 2차).
  const other = r.pick(allowed.filter((v) => v !== verb));
  // 다른 일의 항 — 수 · x항을 반반(옮기기의 x항 · 수 혼동). 나누기는 늘 수로. 보기에 x가 있느냐가 정답을 가리키지 않게.
  const size = mag.k === "x" ? mag.c : mag.k === "n" ? abs(mag.v) : ONE;
  const otherMag =
    other === "나눈다" || !mixX
      ? nt(size)
      : r.next() < 0.5
        ? nt(size)
        : xt(size);
  // 한쪽만 하는 보기의 쪽은 섞는다 — x항 옮기기만 «오른쪽»이면 그 낱말이 단계를 알려 준다(검토 2026-11-27 2차)
  side = r.next() < 0.5 ? "l" : "r";
  const correct = verbOp(verb, mag);
  const ds = [
    verbOp(other, otherMag),
    verbOp(verb, mag, side),
    verbOp(other, otherMag, side),
  ];
  if (!correct || ds.some((d) => !d)) return null;
  return { correct, distractors: ds as OpChoice[] };
}

export function buildWhyItem(tier: Tier, seed: number): WhyItem {
  // 바른 일이 «뺀다 · 더한다 · 나눈다» 가운데 어느 것일지 고르게 — 문제의 항이 대개 양수라 «양변에서 … 뺀다»가
  // 늘 정답이 되면 줄을 안 보고 맞힌다(검토 2026-11-26). 2단계는 항이 모두 양수라 «더한다»를 빼고 둘로.
  const allowed: Verb[] =
    tier <= 2 ? ["뺀다", "나눈다"] : ["뺀다", "더한다", "나눈다"];
  // 씨앗으로 돌려 가며 — 무작위로 뽑으면 몇십 문항 안에서 한쪽으로 쏠린다
  const want = allowed[Math.abs(Math.floor(seed)) % allowed.length]!;
  for (let t = 0; t < 400; t++) {
    const problem = makeProblem(tier, seed + t * 1000037);
    const r = rng(seed * 19 + t);
    const path = solvePath(problem.eq);
    const idx = r
      .shuffle(path.map((_, i) => i))
      .filter((i) => ["moveConst", "moveX", "divide"].includes(path[i]!.kind));
    for (const k of idx) {
      const before = k === 0 ? problem.eq : path[k - 1]!.eq;
      const after = path[k]!.eq;
      const ops = opsFor(before, path[k]!.kind, r, allowed, tier === 4);
      if (!ops) continue;
      if (t < 300 && !ops.correct.text.endsWith(want)) continue;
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
