/**
 * 이차부등식의 해의 조건 · 제한된 범위 · 실근의 부호 · 실근의 위치(HC10228 · HC10229 · HC10231 · HC10232)의 검산 도구.
 * 인쇄된 글만 읽고 저작 쪽 표기 도구(`kit.ts`, `mp.ts`)를 가져오지 않는다.
 *
 * 이차부등식을 푸는 공식(판별식의 부호표, 근과 계수의 관계, 경계값의 함숫값 조건)을 되풀이하지 않는다.
 * 문자에 수 하나를 넣으면 그 이차식은 수 계수가 되고, 그때
 *  - 모든 실수 x 에서 성립하는지, 해가 몇 개인지는 꼭짓점의 값(완전제곱식)으로,
 *  - 정해진 범위에서 성립하는지는 범위의 양 끝과 범위 안의 꼭짓점에서의 값으로,
 *  - 근의 부호와 위치는 근 h±√s 를 직접 만들어 정확한 유리수 비교로
 * 확인한다. 문자의 범위는 «값이 바뀔 수 있는 자리»(이차항의 계수가 0, 꼭짓점의 값이 0, 경계값에서의 값이 0,
 * 축이 경계값 …)와 그 양옆, 범위 안팎의 유리수를 모두 넣어 다시 세운다.
 */
import { E, Q, coef, degree, minus, n, need, put, q, rat, scale, times, val, type Sum } from "../../check";

export { E };
export type Rel = "<" | ">" | "\\le" | "\\ge";
const RELS: readonly Rel[] = ["\\le", "\\ge", "<", ">"];
const zero = q(0);
const one = q(1);

/** 인쇄된 부등식 `A<B` 를 좌변에서 우변을 뺀 식과 부등호로 읽는다. */
export function readIneq(text: string): { f: Sum; rel: Rel } {
  const t = text.replace(/\$/g, "").replace(/\\leq?(?![a-z])/g, "\\le").replace(/\\geq?(?![a-z])/g, "\\ge");
  for (const rel of RELS) {
    const parts = t.split(rel === "<" ? /<(?!=)/ : rel === ">" ? />(?!=)/ : rel);
    if (parts.length === 2 && !RELS.some((r) => r !== rel && parts.some((p) => p.includes(r))))
      return { f: minus(E(parts[0]), E(parts[1])), rel };
  }
  throw Error("부등식을 읽을 수 없습니다.");
}
/** 값 v 가 0 과 그 관계에 있는가 */
export const holds = (v: Q, rel: Rel) => {
  const s = v.cmp(zero);
  return rel === "<" ? s < 0 : rel === ">" ? s > 0 : rel === "\\le" ? s <= 0 : s >= 0;
};
/** x 의 이차 · 일차 · 상수항의 계수(다른 문자의 식) */
export const tri = (f: Sum, x = "x"): [Sum, Sum, Sum] => {
  need(degree(f, x) <= 2, "이차 이하가 아닙니다.");
  return [coef(f, x, 2), coef(f, x, 1), coef(f, x, 0)];
};
/** 문자 k 에 유리수를 넣은 값. 다른 문자가 남으면 던진다. */
export const atK = (s: Sum, v: Q, k = "k"): Q => val(put(s, k, rat(v)));
export const numOf = (s: Sum): Q => val(s);
export const Qn = (v: number, d = 1) => q(v, d);

/* ── 수 계수의 이차식 하나 ─────────────────────────────────────────────── */

export type Coefs = readonly [A: Q, B: Q, C: Q];
/** 꼭짓점의 x좌표와 꼭짓점의 값. 완전제곱식 A(x-h)^2+m 에서 읽는다. */
export const vertex = ([A, B, C]: Coefs): [h: Q, m: Q] => {
  const h = B.neg().div(A.mul(q(2)));
  return [h, C.sub(B.mul(B).div(A.mul(q(4))))];
};
export const valueAt = ([A, B, C]: Coefs, x: Q) => A.mul(x).mul(x).add(B.mul(x)).add(C);
/** Ax^2+Bx+C rel 0 을 만족시키는 실수 x 의 모양. 판별식을 쓰지 않고 함숫값이 가지는 값의 범위로 가른다. */
export type Shape = "none" | "one" | "many" | "all";
export function shapeOf(c: Coefs, rel: Rel): Shape {
  const [A, B, C] = c;
  if (A.eq(zero)) return B.eq(zero) ? (holds(C, rel) ? "all" : "none") : "many";
  // 함숫값은 A>0 이면 [m, ∞), A<0 이면 (-∞, m] 의 값을 모두 가지고, m 은 꼭짓점에서 한 번만 가진다.
  const [, m] = vertex(c);
  const up = A.cmp(zero) > 0;
  const far = up ? m.add(one).mul(q(2)).add(q(1000)) : m.sub(one).mul(q(2)).sub(q(1000));
  const atM = holds(m, rel);
  const beyond = holds(far, rel);
  // 함숫값의 범위 안에서 rel 을 만족시키는 값: 0 을 경계로 한쪽이므로 끝 m 과 먼 쪽만 보면 된다.
  // m 바로 안쪽의 값. m 이 0 이 아니면 m 과 부호가 같다.
  const inner = m.eq(zero) ? holds(up ? one : one.neg(), rel) : atM;
  if (atM && beyond && inner) return "all";
  if (!atM && !beyond && !inner) return "none";
  if (atM && !beyond && !inner) return "one";
  return "many";
}
/** 근 h±√s. 실근이 없으면 null. s 가 0 이면 중근이다. */
export function rootsOf(c: Coefs): { h: Q; s: Q } | null {
  const [A] = c;
  need(!A.eq(zero), "이차식이 아닙니다.");
  const [h, m] = vertex(c);
  const s = m.neg().div(A);
  return s.cmp(zero) < 0 ? null : { h, s };
}
/** h+e√s(e=±1)와 p 의 대소. 1, 0, -1 */
export function cmpRoot(r: { h: Q; s: Q }, e: 1 | -1, p: Q): number {
  // h+e√s - p 의 부호: d=h-p 와 e√s 의 합
  const d = r.h.sub(p);
  if (r.s.eq(zero)) return d.cmp(zero);
  const ds = d.cmp(zero);
  if (ds === e || ds === 0) return e;
  // 부호가 다르면 |d| 와 √s 의 대소, 곧 d^2 과 s
  const c = d.mul(d).cmp(r.s);
  return c === 0 ? 0 : c > 0 ? ds : e;
}
/** 두 근(중근이면 같은 근 둘)을 p 와 견준 결과. 작은 근부터 */
export const sides = (c: Coefs, p: Q): [number, number] | null => {
  const r = rootsOf(c);
  if (!r) return null;
  return [cmpRoot(r, -1, p), cmpRoot(r, 1, p)];
};
/** 닫힌 범위 [lo, hi] 에서 함숫값의 최솟값과 최댓값(꼭짓점이 안에 있으면 함께 견준다) */
export function spanOn(c: Coefs, lo: Q, hi: Q): [min: Q, max: Q] {
  const xs = [lo, hi];
  if (!c[0].eq(zero)) {
    const [h] = vertex(c);
    if (h.cmp(lo) > 0 && h.cmp(hi) < 0) xs.push(h);
  }
  const vs = xs.map((x) => valueAt(c, x)).sort((a, b) => a.cmp(b));
  return [vs[0], vs[vs.length - 1]];
}

/* ── 문자의 범위를 다시 세운다 ────────────────────────────────────────── */

/** 한 문자의 다항식(계수는 유리수)의 계수, 낮은 차수부터 */
const polyOf = (s: Sum, k: string): Q[] => {
  const d = degree(s, k);
  return Array.from({ length: Math.max(d, 0) + 1 }, (_, e) => val(coef(s, k, e)));
};
const evalP = (p: readonly Q[], v: Q) => p.reduceRight((acc, c) => acc.mul(v).add(c), zero);
const divisors = (v: bigint): bigint[] => {
  const a = v < BigInt(0) ? -v : v;
  const out: bigint[] = [];
  for (let i = BigInt(1); i * i <= a; i++)
    if (a % i === BigInt(0)) out.push(i, a / i);
  return out;
};
/** 유리수 근은 정확히, 나머지 실근은 근삿값으로 */
export function zerosOf(s: Sum, k = "k"): { exact: Q[]; near: number[] } {
  const p = polyOf(s, k);
  while (p.length && p[p.length - 1].eq(zero)) p.pop();
  if (p.length <= 1) return { exact: [], near: [] };
  // 분모를 없애 정수 계수로 만든다.
  const lcm = p.reduce((m, c) => {
    const g = (a: bigint, b: bigint): bigint => (b ? g(b, a % b) : a);
    return (m * c.d) / g(m, c.d);
  }, BigInt(1));
  const ints = p.map((c) => (c.n * lcm) / c.d);
  const exact: Q[] = [];
  let rest: Q[] = ints.map((v) => new Q(v));
  // 0 인 근
  while (rest.length > 1 && rest[0].eq(zero)) {
    exact.push(zero);
    rest = rest.slice(1);
  }
  if (rest.length > 1) {
    const a0 = rest[0].n;
    const an = rest[rest.length - 1].n;
    for (const u of divisors(a0))
      for (const w of divisors(an))
        for (const sign of [1, -1]) {
          const r = new Q(BigInt(sign) * u, w);
          while (rest.length > 1 && evalP(rest, r).eq(zero)) {
            exact.push(r);
            // 조립 없이 (x-r) 로 나눈 몫
            const out: Q[] = [];
            let carry = zero;
            for (let i = rest.length - 1; i >= 1; i--) {
              carry = carry.mul(r).add(rest[i]);
              out.unshift(carry);
            }
            rest = out;
          }
        }
  }
  const near: number[] = [];
  const f = rest.map((c) => Number(c.n) / Number(c.d));
  if (f.length === 3) {
    const [c0, c1, c2] = f;
    const D = c1 * c1 - 4 * c2 * c0;
    if (D >= 0) near.push((-c1 - Math.sqrt(D)) / (2 * c2), (-c1 + Math.sqrt(D)) / (2 * c2));
  } else if (f.length === 2) near.push(-f[0] / f[1]);
  else need(f.length <= 1, "유리수가 아닌 근을 셋 이상 가진 식입니다.");
  return { exact: dedupe(exact), near };
}
const dedupe = (list: Q[]) => list.filter((v, i) => list.findIndex((u) => u.eq(v)) === i);
const toQ = (x: number) => q(Math.round(x * 4096), 4096);
/** 두 실수 사이의 유리수 하나 */
const between = (a: number, b: number) => {
  for (const d of [1, 2, 4, 8, 16, 64, 256, 4096]) {
    const v = Math.floor(a * d) + 1;
    if (v / d < b && v / d > a) return q(v, d);
  }
  return toQ((a + b) / 2);
};

/** 문자의 범위 한 조각. 끝이 null 이면 한없이 뻗는다. lo=hi 이면 한 점이다. */
export type Piece = { lo: Q | null; hi: Q | null; loIn: boolean; hiIn: boolean };
/**
 * cond 를 만족시키는 문자의 값 전체. 값이 바뀔 수 있는 자리를 events 의 근으로 받고, 그 자리와 사이의 수를 모두
 * 넣어 본다. 경계가 유리수가 아니면 던진다(저작이 그런 문항을 만들지 않는다).
 */
export function region(cond: (v: Q) => boolean, events: readonly Sum[], k = "k"): Piece[] {
  const exact: Q[] = [];
  const near: number[] = [];
  for (const e of events) {
    const z = zerosOf(e, k);
    exact.push(...z.exact);
    near.push(...z.near);
  }
  const ex = dedupe(exact).sort((a, b) => a.cmp(b));
  const all = [...ex.map((v) => ({ v: Number(v.n) / Number(v.d), at: v as Q | null })), ...near.map((v) => ({ v, at: null }))]
    .sort((a, b) => a.v - b.v)
    .filter((p, i, l) => i === 0 || Math.abs(p.v - l[i - 1].v) > 1e-9 || (p.at && !l[i - 1].at));
  // 차례대로 [사이, 자리, 사이, 자리, …, 사이] 의 참거짓
  type Cell = { kind: "gap" | "spot"; at: Q | null; ok: boolean };
  const cells: Cell[] = [];
  const first = all.length ? all[0].v : 0;
  cells.push({ kind: "gap", at: null, ok: cond(toQ(Math.floor(first) - 3)) });
  for (let i = 0; i < all.length; i++) {
    const p = all[i];
    if (p.at) cells.push({ kind: "spot", at: p.at, ok: cond(p.at) });
    else cells.push({ kind: "spot", at: null, ok: false });
    const next = i + 1 < all.length ? all[i + 1].v : p.v + 6;
    cells.push({ kind: "gap", at: null, ok: cond(i + 1 < all.length ? between(p.v, next) : toQ(Math.ceil(p.v) + 3)) });
  }
  // 근삿값만 아는 자리에서 참거짓이 바뀌면 경계가 유리수가 아니다.
  for (let i = 1; i < cells.length - 1; i += 2)
    if (!cells[i].at) need(cells[i - 1].ok === cells[i + 1].ok, "범위의 끝이 유리수가 아닙니다.");
  for (let i = 1; i < cells.length - 1; i += 2) if (!cells[i].at) cells[i].ok = cells[i - 1].ok;
  const pieces: Piece[] = [];
  let open: { lo: Q | null; loIn: boolean } | null = null;
  for (let i = 0; i < cells.length; i++) {
    const c = cells[i];
    const spot = c.kind === "spot";
    if (c.ok && !open) open = { lo: i === 0 ? null : spot ? c.at : cells[i - 1].at, loIn: spot };
    if (!c.ok && open) {
      pieces.push({ lo: open.lo, loIn: open.loIn, hi: spot ? c.at : cells[i - 1].at, hiIn: !spot });
      open = null;
    }
  }
  if (open) pieces.push({ lo: open.lo, loIn: open.loIn, hi: null, hiIn: false });
  return pieces;
}
/** 범위 안의 정수. 끝이 없으면 던진다. */
export function integersIn(pieces: readonly Piece[]): number[] {
  const out: number[] = [];
  for (const p of pieces) {
    need(p.lo !== null && p.hi !== null, "정수가 끝없이 많습니다.");
    const [lo, hi] = [p.lo!, p.hi!];
    for (let v = Math.ceil(Number(lo.n) / Number(lo.d)) - 1; v <= Math.floor(Number(hi.n) / Number(hi.d)) + 1; v++) {
      const x = q(v);
      const a = x.cmp(lo);
      const b = x.cmp(hi);
      if ((a > 0 || (a === 0 && p.loIn)) && (b < 0 || (b === 0 && p.hiIn))) out.push(v);
    }
  }
  return out;
}
/** 유리수의 글 */
export const qTex = (v: Q) => {
  const neg = v.n < BigInt(0);
  const a = neg ? -v.n : v.n;
  const body = v.d === BigInt(1) ? `${a}` : `\\dfrac{${a}}{${v.d}}`;
  return neg ? `-${body}` : body;
};
/** 범위의 글. 조각은 « 또는 » 으로 잇는다. */
export function regionText(pieces: readonly Piece[], k = "k"): string {
  need(pieces.length > 0, "범위가 비어 있습니다.");
  return pieces
    .map((p) => {
      if (p.lo && p.hi && p.lo.eq(p.hi)) return `$${k}=${qTex(p.lo)}$`;
      const lo = p.lo ? `${qTex(p.lo)}${p.loIn ? "\\le " : "<"}` : "";
      const hi = p.hi ? `${p.hiIn ? "\\le " : "<"}${qTex(p.hi)}` : "";
      need(!!(lo || hi), "모든 실수입니다.");
      if (!lo) return `$${k}${hi}$`;
      if (!hi) return `$${k}${p.loIn ? "\\ge " : ">"}${qTex(p.lo!)}$`;
      return `$${lo}${k}${hi}$`;
    })
    .join(" 또는 ");
}
/** 수 하나로 이루어진 범위의 끝 전체(작은 것부터) */
export const endsOf = (pieces: readonly Piece[]) =>
  pieces.flatMap((p) => [p.lo, p.hi]).filter((v): v is Q => v !== null);
export const qNum = (v: Q) => Number(v.n) / Number(v.d);
export { n };

/* ── 자주 쓰는 묶음 ───────────────────────────────────────────────────── */

/** 문자 k 가 든 x의 부등식에서, k 에 수를 넣은 해의 모양이 want 를 만족시키는 k 전체. quad 이면 이차항의 계수가 0인 k 는 뺀다. */
export function kRegion(text: string, want: (s: Shape) => boolean, quad: boolean, k = "k"): Piece[] {
  const { f, rel } = readIneq(text);
  return kRegionOf(f, rel, want, quad, k);
}
/** kRegion 과 같고, 좌변에서 우변을 뺀 식과 부등호를 따로 받는다. */
export function kRegionOf(f: Sum, rel: Rel, want: (s: Shape) => boolean, quad: boolean, k = "k"): Piece[] {
  const [A, B, C] = tri(f);
  // 꼭짓점의 값의 분자 4AC-B^2 가 0인 곳과 이차항의 계수가 0인 곳에서만 모양이 바뀔 수 있다.
  const events = [A, minus(times(scale(A, 4), C), times(B, B))];
  return region(
    (v) => {
      const c: Coefs = [atK(A, v, k), atK(B, v, k), atK(C, v, k)];
      return !(quad && c[0].eq(zero)) && want(shapeOf(c, rel));
    },
    events,
    k,
  );
}
/** k 에 수 v 를 넣은 이차식의 꼭짓점의 x좌표(등호가 성립하는 끝에서 접하는 점) */
export function touchX(text: string, v: Q, k = "k"): Q {
  const { f } = readIneq(text);
  const [A, B, C] = tri(f);
  return vertex([atK(A, v, k), atK(B, v, k), atK(C, v, k)])[0];
}
/** 범위의 끝 가운데 접하는 점의 x좌표가 0 이 아닌 것(큰 끝부터) */
export function touchAtEnd(text: string, ends: readonly Q[], k = "k"): Q {
  for (const v of [...ends].reverse()) {
    const h = touchX(text, v, k);
    if (!h.eq(zero) && h.d === BigInt(1)) return h;
  }
  throw Error("접하는 점이 없습니다.");
}
/** 수 계수의 x의 부등식의 해 전체(범위의 조각) */
export function xSet(text: string): Piece[] {
  const { f, rel } = readIneq(text);
  need(degree(f, "x") >= 1, "x가 없습니다.");
  return region((v) => holds(val(put(f, "x", rat(v))), rel), [f], "x");
}
/** 해가 범위 조각들일 때 그 안의 정수의 개수와 합 */
export const intsOf = (pieces: readonly Piece[]) => {
  const list = integersIn(pieces);
  return { list, count: list.length, sum: list.reduce((a, b) => a + b, 0) };
};
/** 수 v 가 범위 조각 안에 있는가 */
export const within = (pieces: readonly Piece[], v: Q) =>
  pieces.some((p) => {
    const a = p.lo ? v.cmp(p.lo) : 1;
    const b = p.hi ? v.cmp(p.hi) : -1;
    return (a > 0 || (a === 0 && p.loIn)) && (b < 0 || (b === 0 && p.hiIn));
  });
/** <보기> 셋의 참 거짓에서 옳은 것만 고른 답의 글 */
export const chosenOf = (truths: readonly boolean[]) => {
  const out = truths.flatMap((t, i) => (t ? ["ㄱㄴㄷ"[i]] : []));
  need(out.length > 0, "옳은 것이 없습니다.");
  return out.join(", ");
};
/** 범위 조각들이 같은가 */
export const samePieces = (a: readonly Piece[], b: readonly Piece[]) =>
  regionText(a, "t") === regionText(b, "t");

/* ── 정해진 범위의 x (HC10229) ─────────────────────────────────────────── */

/** 발문의 x 의 범위. 끝이 null 이면 그쪽으로 끝없다. */
export type Span = Piece;
/** «$0\le x\le 3$», «$-1<x<2$», «$x\ge 1$» 를 읽는다. */
export function spanOf(text: string, x = "x"): Span {
  const t = text.replace(/\$/g, "").replace(/\s/g, "").replace(/\\le/g, "≤").replace(/\\ge/g, "≥");
  const num = (s: string) => {
    const f = /^(-?)\\dfrac\{(\d+)\}\{(\d+)\}$/.exec(s);
    if (f) return q((f[1] ? -1 : 1) * Number(f[2]), Number(f[3]));
    need(/^-?\d+$/.test(s), `범위의 수를 읽을 수 없습니다: ${s}`);
    return q(Number(s));
  };
  const both = new RegExp(`^(.+?)(<|≤)${x}(<|≤)(.+)$`).exec(t);
  if (both) return { lo: num(both[1]), loIn: both[2] === "≤", hi: num(both[4]), hiIn: both[3] === "≤" };
  const one = new RegExp(`^${x}(<|≤|>|≥)(.+)$`).exec(t);
  need(Boolean(one), `범위를 읽을 수 없습니다: ${text}`);
  const [, r, v] = one!;
  return r === "<" || r === "≤"
    ? { lo: null, loIn: false, hi: num(v), hiIn: r === "≤" }
    : { lo: num(v), loIn: r === "≥", hi: null, hiIn: false };
}
const TINY = q(1, 1_000_000);
/**
 * 범위 안에서 넣어 볼 x: 닫힌 끝, 열린 끝의 바로 안쪽, 범위 안의 꼭짓점, 범위를 고르게 나눈 점, 끝없는 쪽의 먼 점.
 * 이차식의 값은 이 점들 사이에서 꼭짓점을 지나지 않으면 한쪽으로만 움직이므로, 이 점들로 범위 전체를 대신한다.
 */
function probes(c: Coefs, s: Span): Q[] {
  const xs: Q[] = [];
  const lo = s.lo ?? (s.hi ? s.hi.sub(q(1000)) : q(-1000));
  const hi = s.hi ?? (s.lo ? s.lo.add(q(1000)) : q(1000));
  xs.push(s.lo && !s.loIn ? lo.add(TINY) : lo, s.hi && !s.hiIn ? hi.sub(TINY) : hi);
  for (let i = 1; i < 40; i++) xs.push(lo.add(hi.sub(lo).mul(q(i, 40))));
  if (!c[0].eq(zero)) {
    const [h] = vertex(c);
    if (h.cmp(lo) > 0 && h.cmp(hi) < 0) xs.push(h);
  }
  return xs;
}
/** 범위의 모든 x 에서 c(x) rel 0 인가 */
export const allOn = (c: Coefs, rel: Rel, s: Span) => probes(c, s).every((x) => holds(valueAt(c, x), rel));
/** 범위의 어떤 x 에서 c(x) rel 0 인가 */
export const someOn = (c: Coefs, rel: Rel, s: Span) => probes(c, s).some((x) => holds(valueAt(c, x), rel));
/**
 * 범위의 모든 x(또는 어떤 x)에서 f rel 0 이 되는 문자의 범위. 값이 바뀔 수 있는 자리는 이차항의 계수가 0, 범위의 끝에서의 값이 0,
 * 꼭짓점의 값이 0, 축이 범위의 끝인 곳이다. quad 이면 이차항의 계수가 0 인 값은 뺀다.
 */
export function kOnSpan(f: Sum, rel: Rel, s: Span, mode: "all" | "some", quad: boolean, k = "k"): Piece[] {
  const [A, B, C] = tri(f);
  const ends = [s.lo, s.hi].filter((v): v is Q => v !== null);
  const events = [
    A,
    minus(times(scale(A, 4), C), times(B, B)),
    ...ends.map((e) => put(f, "x", rat(e))),
    ...ends.map((e) => plusSum(B, times(scale(A, 2), rat(e)))),
  ];
  return region(
    (v) => {
      const c: Coefs = [atK(A, v, k), atK(B, v, k), atK(C, v, k)];
      if (quad && c[0].eq(zero)) return false;
      return mode === "all" ? allOn(c, rel, s) : someOn(c, rel, s);
    },
    events,
    k,
  );
}
const plusSum = (a: Sum, b: Sum) => minus(a, times(b, n(-1)));
/** k+q 의 식 */
export const kPlus = (v: Q, k = "k"): Sum => minus(E(k), rat(v.neg()));
/** 발문의 수(글)로 x 의 범위를 만든다. 끝이 null 이면 그쪽으로 끝없다. */
export const spanN = (lo: string | number | null, loIn: boolean, hi: string | number | null, hiIn: boolean): Span => ({
  lo: lo === null ? null : val(E(String(lo))),
  loIn,
  hi: hi === null ? null : val(E(String(hi))),
  hiIn,
});
/** 위로 끝없는 한 조각 [lo, ∞) 의 끝 */
export function lowEnd(pieces: readonly Piece[]): { v: Q; inc: boolean } {
  need(pieces.length === 1 && pieces[0].lo !== null && pieces[0].hi === null, "위로 끝없는 범위가 아닙니다.");
  return { v: pieces[0].lo!, inc: pieces[0].loIn };
}
/** 아래로 끝없는 한 조각 (-∞, hi] 의 끝 */
export function highEnd(pieces: readonly Piece[]): { v: Q; inc: boolean } {
  need(pieces.length === 1 && pieces[0].lo === null && pieces[0].hi !== null, "아래로 끝없는 범위가 아닙니다.");
  return { v: pieces[0].hi!, inc: pieces[0].hiIn };
}
/** 끝 v 위쪽(inc 이면 v 포함)의 가장 작은 정수 */
export const intAbove = ({ v, inc }: { v: Q; inc: boolean }) => {
  const f = Math.floor(qNum(v));
  return v.d === BigInt(1) ? (inc ? Number(v.n) : Number(v.n) + 1) : f + 1;
};
/** 끝 v 아래쪽(inc 이면 v 포함)의 가장 큰 정수 */
export const intBelow = ({ v, inc }: { v: Q; inc: boolean }) => {
  const c = Math.ceil(qNum(v));
  return v.d === BigInt(1) ? (inc ? Number(v.n) : Number(v.n) - 1) : c - 1;
};

/* ── 실근의 부호 (HC10231) ─────────────────────────────────────────────── */

/**
 * 수 계수의 방정식 Ax^2+Bx+C=0 의 실근. 판별식 · 근과 계수의 관계를 쓰지 않고 근을 h±√s 로 직접 만들어 0 과 견준다.
 *  - kind "none": 실근이 없다(이차이고 s<0, 또는 A=B=0, C≠0)
 *  - kind "all": 모든 실수가 근이다(A=B=C=0)
 *  - kind "roots": 서로 다른 실근의 부호(작은 것부터, -1·0·1)와 «양수인 근의 절댓값 - 음수인 근의 절댓값»의 부호(abs),
 *    중근이면 double. 일차이면 근 하나.
 */
export type RootSigns =
  | { kind: "none" }
  | { kind: "all" }
  | { kind: "roots"; signs: number[]; double: boolean; abs: number };
/**
 * 시험 전용: 근의 부호를 학생이 흔히 틀리는 방식으로 읽게 하는 자리(검토 2026-12-24 — «판별식의 등호 · 이차항의 계수의 부호 ·
 * 두 근의 합의 부호 · 두 근의 곱의 부호를 하나씩 빼거나 바꾸면 답이 바뀌는가»). 기본은 비어 있어 검산은 그대로다.
 * hit 는 틀린 읽기가 한 번이라도 참과 다른 값을 낸 적이 있는지를 적는다.
 */
export const signFault: { f: ((c: Coefs, right: RootSigns) => RootSigns) | null; hit: boolean } = { f: null, hit: false };
export function rootSigns(c: Coefs): RootSigns {
  const right = trueRootSigns(c);
  if (!signFault.f) return right;
  const w = signFault.f(c, right);
  if (JSON.stringify(w) !== JSON.stringify(right)) signFault.hit = true;
  return w;
}
function trueRootSigns(c: Coefs): RootSigns {
  const [A, B, C] = c;
  if (A.eq(zero)) {
    if (B.eq(zero)) return { kind: C.eq(zero) ? "all" : "none" };
    const r = C.neg().div(B);
    return { kind: "roots", signs: [r.cmp(zero)], double: false, abs: 0 };
  }
  const r = rootsOf(c);
  if (!r) return { kind: "none" };
  if (r.s.eq(zero)) return { kind: "roots", signs: [r.h.cmp(zero)], double: true, abs: 0 };
  const signs = [cmpRoot(r, -1, zero), cmpRoot(r, 1, zero)];
  // 두 근 h-√s<h+√s 의 절댓값: (h+√s)^2-(h-√s)^2 = 4h√s 의 부호는 h 의 부호다.
  return { kind: "roots", signs, double: false, abs: r.h.cmp(zero) };
}
/** 인쇄된 방정식 `L=R` 을 좌변에서 우변을 뺀 식으로 읽는다. */
export function readEq(text: string): Sum {
  const parts = text.replace(/\$/g, "").split("=");
  need(parts.length === 2, "방정식을 읽을 수 없습니다.");
  return minus(E(parts[0]), E(parts[1]));
}
/**
 * 문자 k 가 계수에 든 x 의 방정식에서, k 에 수를 넣었을 때 실근의 모양이 want 를 만족시키는 k 전체.
 * 모양이 바뀔 수 있는 자리는 이차항의 계수 · 상수항 · 일차항의 계수 · 꼭짓점의 값의 분자가 0 인 곳이다.
 * quad 이면 이차항의 계수가 0 인 k 는 뺀다.
 */
export function kSigns(f: Sum, want: (r: RootSigns) => boolean, quad: boolean, k = "k", only?: (abc: [Sum, Sum, Sum]) => Sum[]): Piece[] {
  const [A, B, C] = tri(f);
  // only: 조건이 바뀔 수 있는 자리를 저작이 좁혀 줄 때(예: 두 근의 합이 0 인 곳에서만 참인 조건)
  const events = only ? only([A, B, C]) : [A, B, C, minus(times(scale(A, 4), C), times(B, B))];
  return region(
    (v) => {
      const c: Coefs = [atK(A, v, k), atK(B, v, k), atK(C, v, k)];
      return !(quad && c[0].eq(zero)) && want(rootSigns(c));
    },
    events,
    k,
  );
}
/* ── 실근의 위치 (HC10232) ─────────────────────────────────────────────── */

/**
 * 수 계수의 방정식 Ax^2+Bx+C=0 의 실근을 수 ps 와 견준 결과. 판별식 · 축 · 경계값을 쓰지 않고 근 h±√s 를 직접 만들어 견준다.
 *  - kind "roots": 서로 다른 실근마다(작은 것부터) ps 의 각 수와의 대소(-1·0·1). 중근이면 double. 일차이면 근 하나.
 */
export type RootPos = { kind: "none" } | { kind: "all" } | { kind: "roots"; at: number[][]; double: boolean };
export function rootPos(c: Coefs, ps: readonly Q[]): RootPos {
  const [A, B, C] = c;
  if (A.eq(zero)) {
    if (B.eq(zero)) return { kind: C.eq(zero) ? "all" : "none" };
    const r = C.neg().div(B);
    return { kind: "roots", at: [ps.map((p) => r.cmp(p))], double: false };
  }
  const r = rootsOf(c);
  if (!r) return { kind: "none" };
  if (r.s.eq(zero)) return { kind: "roots", at: [ps.map((p) => r.h.cmp(p))], double: true };
  return { kind: "roots", at: [-1, 1].map((e) => ps.map((p) => cmpRoot(r, e as 1 | -1, p))), double: false };
}
/** 두 근(중근이면 같은 근 둘)의 위치. 실근이 없거나 일차이면 null */
export const twoPos = (r: RootPos): [number[], number[]] | null =>
  r.kind !== "roots" ? null : r.double ? [r.at[0], r.at[0]] : r.at.length === 2 ? [r.at[0], r.at[1]] : null;
/** 두 근의 위치를 작은 근 · 큰 근의 차례로(작은 근은 어느 수와 견주어도 큰 근보다 크지 않다). 실근이 없거나 일차이면 null */
export const lohi = (r: RootPos): [number[], number[]] | null => {
  const t = twoPos(r);
  if (!t) return null;
  const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);
  return sum(t[0]) <= sum(t[1]) ? t : [t[1], t[0]];
};
/** 수 v 가 열린 범위 (ps[i], ps[j]) 안인가(위치 목록에서) */
export const inside = (at: readonly number[], i: number, j: number) => at[i] > 0 && at[j] < 0;
/**
 * 문자 k 가 계수에 든 x 의 방정식에서, k 에 수를 넣었을 때 실근의 위치가 want 를 만족시키는 k 전체.
 * 위치가 바뀔 수 있는 자리는 이차항의 계수 · 꼭짓점의 값의 분자 · 각 수에서의 값 · 축이 각 수인 곳이다.
 * quad 이면 이차항의 계수가 0 인 k 는 뺀다.
 */
export function kPos(f: Sum, ps: readonly Q[], want: (r: RootPos) => boolean, quad: boolean, k = "k"): Piece[] {
  const [A, B, C] = tri(f);
  const events = [
    A,
    minus(times(scale(A, 4), C), times(B, B)),
    ...ps.map((p) => put(f, "x", rat(p))),
    ...ps.map((p) => plusSum(B, times(scale(A, 2), rat(p)))),
  ];
  return region(
    (v) => {
      const c: Coefs = [atK(A, v, k), atK(B, v, k), atK(C, v, k)];
      return !(quad && c[0].eq(zero)) && want(rootPos(c, ps));
    },
    events,
    k,
  );
}
/** 여러 이차방정식의 근의 위치 조건을 함께 만족시키는 k 의 범위(kPos 의 사건을 모두 모은다) */
export function kPosMany(
  list: readonly { f: Sum; ps: readonly Q[]; want: (r: RootPos) => boolean }[],
  k = "k",
): Piece[] {
  const parts = list.map(({ f, ps }) => ({ c: tri(f), ps }));
  const events = parts.flatMap(({ c: [A, B, C], ps }) => [
    A,
    minus(times(scale(A, 4), C), times(B, B)),
    ...ps.map((p) => plusSum(times(plusSum(times(A, rat(p)), B), rat(p)), C)),
    ...ps.map((p) => plusSum(B, times(scale(A, 2), rat(p)))),
  ]);
  return region(
    (v) =>
      parts.every(({ c: [A, B, C], ps }, i) => {
        const c: Coefs = [atK(A, v, k), atK(B, v, k), atK(C, v, k)];
        return !c[0].eq(zero) && list[i].want(rootPos(c, ps));
      }),
    events,
    k,
  );
}
/**
 * 견줄 수가 k 자신(과 k 의 일차식)일 때의 kPos. at 은 k 에 넣은 값에서 견줄 수의 목록을 돌려준다.
 * 위치가 바뀔 수 있는 자리는 이차항의 계수 · 꼭짓점의 값의 분자 · 견줄 수에서의 값 · 축이 견줄 수인 곳이다.
 */
export function kPosAt(f: Sum, points: readonly Sum[], want: (r: RootPos) => boolean, quad: boolean, k = "k"): Piece[] {
  const [A, B, C] = tri(f);
  const events = [
    A,
    minus(times(scale(A, 4), C), times(B, B)),
    ...points.map((p) => put(f, "x", p)),
    ...points.map((p) => plusSum(B, times(scale(A, 2), p))),
  ];
  return region(
    (v) => {
      const c: Coefs = [atK(A, v, k), atK(B, v, k), atK(C, v, k)];
      return !(quad && c[0].eq(zero)) && want(rootPos(c, points.map((p) => atK(p, v, k))));
    },
    events,
    k,
  );
}
/** 검산 쪽: 각 수에서의 값 · 판별식의 분자 · 축이 그 수인 곳의 k(해설에 적힌 범위의 끝) */
export function posEdges(f: Sum, ps: readonly Q[], k = "k"): Q[] {
  const [A, B, C] = tri(f);
  const list = [
    minus(times(scale(A, 4), C), times(B, B)),
    ...ps.map((p) => put(f, "x", rat(p))),
    ...ps.map((p) => plusSum(B, times(scale(A, 2), rat(p)))),
  ];
  return dedupe(list.flatMap((e) => zerosOf(e, k).exact));
}

/** 실근의 부호 목록(서로 다른 것, 중근은 한 번) */
export const signsOf = (r: RootSigns) => (r.kind === "roots" ? r.signs : []);
/** 서로 다른 두 실근이거나 중근인 두 근(두 근)의 부호. 실근이 없거나 일차이면 null */
export const twoSigns = (r: RootSigns): [number, number] | null =>
  r.kind !== "roots" ? null : r.double ? [r.signs[0], r.signs[0]] : r.signs.length === 2 ? [r.signs[0], r.signs[1]] : null;
