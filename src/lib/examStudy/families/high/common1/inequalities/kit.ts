/**
 * 부등식 차시(HC10223~HC10226)의 저작 도구. 이항하고 양변을 나누는 손풀이를 그대로 계산하고 지면의 글을 쓴다.
 * 검산은 `check.ts`에 따로 있고 이 파일을 가져오지 않는다.
 *
 * 틀린 보기는 이 파일의 잘못된 풀이(부등호를 뒤집지 않음, 끝점을 잘못 넣음 …)를 실제로 계산해 만든다.
 */
import {
  add,
  frac,
  less,
  lead as leadF,
  mul,
  num,
  type Frac,
} from "../../../reasoning/high/tex";
import { P, sgn, wrap } from "../../mp";
import type { Span } from "../../line";
import type { Wrong } from "../../spec";

export { frac, num, type Frac };
export const F = (n: number, d = 1) => frac(n, d);
export const fneg = (a: Frac) => frac(-a.n, a.d);
export const fsub = (a: Frac, b: Frac) => add(a, fneg(b));
export const fdiv = (a: Frac, b: Frac) => {
  if (!b.n) throw Error("0으로 나눌 수 없습니다.");
  return frac(a.n * b.d, a.d * b.n);
};
export { add as fadd, mul as fmul, less as fless };
export const feq = (a: Frac, b: Frac) => a.n === b.n && a.d === b.d;
export const fv = (a: Frac) => a.n / a.d;
export const isInt = (a: Frac) => a.d === 1;
/** 정수인 Frac의 값 */
export const whole = (a: Frac) => {
  if (a.d !== 1) throw Error(`정수가 아닙니다. ${a.n}/${a.d}`);
  return a.n;
};
/** 수의 글. 분수는 `\dfrac` */
export const t = (a: Frac | number) => num(typeof a === "number" ? F(a) : a);
/** 음수이면 괄호로 묶은 수의 글 */
export const tw = (a: Frac | number) => {
  const f = typeof a === "number" ? F(a) : a;
  return f.n < 0 ? `\\left(${num(f)}\\right)` : num(f);
};
export { sgn, wrap, leadF };

/* ── 부등호 ───────────────────────────────────────────────────────────── */

export type Rel = "<" | ">" | "\\le" | "\\ge";
export const flip = (r: Rel): Rel =>
  r === "<" ? ">" : r === ">" ? "<" : r === "\\le" ? "\\ge" : "\\le";
export const strict = (r: Rel) => r === "<" || r === ">";
/** 등호를 바꾼 부등호 */
export const toggle = (r: Rel): Rel =>
  r === "<" ? "\\le" : r === "\\le" ? "<" : r === ">" ? "\\ge" : ">";
/** `\le` 뒤에는 수식이 붙지 않게 빈칸을 둔다. */
export const rs = (r: Rel) => (strict(r) ? r : `${r} `);
export const holds = (d: number, r: Rel) =>
  r === "<" ? d < 0 : r === ">" ? d > 0 : r === "\\le" ? d <= 0 : d >= 0;
/** 부등식의 글 */
export const ineq = (left: string, r: Rel, right: string) =>
  `${left}${rs(r)}${right}`;

/* ── 해 ───────────────────────────────────────────────────────────────── */

/** 끝점. 무리수 끝점은 v에 근삿값, t에 글을 둔다. */
export type End = { v: number; t: string; in: boolean };
export type Iv = { lo?: End; hi?: End };
export type Region = Iv[];
export const end = (v: Frac | number, inside: boolean): End => {
  const f = typeof v === "number" ? F(v) : v;
  return { v: fv(f), t: num(f), in: inside };
};
export const ALL: Region = [{}];
export const NONE: Region = [];
/** a x (r) b의 해. a가 0이면 모든 실수이거나 해가 없다. */
export function linear(a: Frac | number, r: Rel, b: Frac | number): Region {
  const [A, B] = [a, b].map((v) => (typeof v === "number" ? F(v) : v));
  if (!A.n) return holds(-fv(B), r) ? ALL : NONE;
  const c = fdiv(B, A);
  const rr = A.n < 0 ? flip(r) : r;
  return single(rr, c);
}
/** x (r) c의 해 */
export function single(r: Rel, c: Frac | number): Region {
  const e = end(c, !strict(r));
  return r === "<" || r === "\\le" ? [{ hi: e }] : [{ lo: e }];
}
const before = (a: End, b: End) => a.v < b.v - 1e-12;
const sameV = (a: End, b: End) => Math.abs(a.v - b.v) < 1e-12;
/** 두 해의 공통부분 */
export function meet(p: Region, q: Region): Region {
  const out: Region = [];
  for (const a of p)
    for (const b of q) {
      const lo = !a.lo
        ? b.lo
        : !b.lo
          ? a.lo
          : before(a.lo, b.lo)
            ? b.lo
            : before(b.lo, a.lo)
              ? a.lo
              : { ...a.lo, in: a.lo.in && b.lo.in };
      const hi = !a.hi
        ? b.hi
        : !b.hi
          ? a.hi
          : before(a.hi, b.hi)
            ? a.hi
            : before(b.hi, a.hi)
              ? b.hi
              : { ...a.hi, in: a.hi.in && b.hi.in };
      if (lo && hi && (before(hi, lo) || (sameV(lo, hi) && !(lo.in && hi.in))))
        continue;
      out.push({ ...(lo && { lo }), ...(hi && { hi }) });
    }
  return out.sort((x, y) => (x.lo?.v ?? -Infinity) - (y.lo?.v ?? -Infinity));
}
export const meetAll = (...list: Region[]) => list.reduce(meet, ALL);
/** 두 해를 합친 것. 이어지는 구간은 하나로 잇는다. */
export function join(p: Region, q: Region): Region {
  const all = [...p, ...q].sort(
    (x, y) => (x.lo?.v ?? -Infinity) - (y.lo?.v ?? -Infinity),
  );
  const out: Iv[] = [];
  for (const iv of all) {
    const last = out[out.length - 1];
    const touches =
      last &&
      (!last.hi ||
        !iv.lo ||
        before(iv.lo, last.hi) ||
        (sameV(iv.lo, last.hi) && (iv.lo.in || last.hi.in)));
    if (!touches) {
      out.push({ ...iv });
      continue;
    }
    const hi =
      !last.hi || !iv.hi
        ? undefined
        : before(last.hi, iv.hi)
          ? iv.hi
          : before(iv.hi, last.hi)
            ? last.hi
            : { ...iv.hi, in: iv.hi.in || last.hi.in };
    out[out.length - 1] = {
      ...(last.lo && { lo: last.lo }),
      ...(hi && { hi }),
    };
  }
  return out;
}
/** 해를 답의 글로 쓴다. 검산의 `writeRegion`과 같은 꼴이다. */
export function regionT(r: Region, letter = "x"): string {
  if (!r.length) return "해는 없다";
  if (r.length === 1 && !r[0].lo && !r[0].hi) return "모든 실수";
  if (
    r.length === 2 &&
    !r[0].lo &&
    !r[1].hi &&
    !r[0].hi!.in &&
    !r[1].lo!.in &&
    sameV(r[0].hi!, r[1].lo!)
  )
    return `$${letter}\\ne ${r[0].hi!.t}$인 모든 실수`;
  return r.map((iv) => `$${ivT(iv, letter)}$`).join(" 또는 ");
}
/** 구간 하나의 글 */
export function ivT({ lo, hi }: Iv, letter = "x"): string {
  if (lo && hi && sameV(lo, hi)) return `${letter}=${lo.t}`;
  if (lo && !hi) return `${letter}${lo.in ? "\\ge " : ">"}${lo.t}`;
  if (!lo && hi) return `${letter}${hi.in ? "\\le " : "<"}${hi.t}`;
  if (!lo && !hi) return "모든 실수";
  return `${lo!.t}${lo!.in ? "\\le " : "<"}${letter}${hi!.in ? "\\le " : "<"}${hi!.t}`;
}
/** 해에 드는 정수 */
export function ints(r: Region, reach = 200): number[] {
  const out: number[] = [];
  for (const { lo, hi } of r) {
    if (!lo || !hi) throw Error("정수인 해가 끝없이 많습니다.");
    for (let k = Math.ceil(lo.v - 1e-9); k <= Math.floor(hi.v + 1e-9); k++) {
      if (Math.abs(k) > reach) throw Error("정수의 범위가 너무 넓습니다.");
      if (Math.abs(k - lo.v) < 1e-9 && !lo.in) continue;
      if (Math.abs(k - hi.v) < 1e-9 && !hi.in) continue;
      out.push(k);
    }
  }
  return out;
}
export const total = (vs: readonly number[]) => vs.reduce((a, b) => a + b, 0);
/** 수직선 그림의 해. 끝점은 정수여야 한다. */
export const spans = (r: Region): Span[] =>
  r.map(({ lo, hi }) => {
    for (const e of [lo, hi])
      if (e && !Number.isInteger(e.v)) throw Error("끝점이 정수가 아닙니다.");
    return {
      ...(lo && { from: lo.v, fromIn: lo.in }),
      ...(hi && { to: hi.v, toIn: hi.in }),
    };
  });
/** 해가 같은가 */
export const sameRegion = (p: Region, q: Region) => regionT(p) === regionT(q);

/* ── 식의 글 ──────────────────────────────────────────────────────────── */

/** 높은 차수부터의 정수 계수로 쓴 식 */
export const expr = (cs: readonly number[], letter = "x") =>
  P.coef([...cs], letter).tex;
/** 일차식 ax+b */
export const lin = (a: number, b: number, letter = "x") => expr([a, b], letter);
/** 계수 a를 x 앞에 쓴 글. 1은 쓰지 않고 -1은 부호만 쓴다. */
export const cx = (a: number, letter = "x") =>
  a === 1 ? letter : a === -1 ? `-${letter}` : `${a}${letter}`;

/** 정리하지 않은 항을 차례로 이어 쓴다. 예: `3x-3-4x-2` */
export function seq(
  parts: readonly (readonly [number | Frac, string])[],
): string {
  let out = "";
  for (const [c, letter] of parts) {
    const f = typeof c === "number" ? F(c) : c;
    const body = letter
      ? `${f.d === 1 && Math.abs(f.n) === 1 ? (f.n < 0 ? "-" : "") : num(f)}${letter}`
      : num(f);
    out += out && !body.startsWith("-") ? `+${body}` : body;
  }
  return out;
}

/* ── 보기 ─────────────────────────────────────────────────────────────── */

/**
 * 수로 된 오답을 정답보다 작은 것과 큰 것으로 나누고 작은 것을 under개 먼저 쓴다. 보기는 크기 순으로 놓이므로
 * 정답은 under+1번이 된다. 정답과 같거나 서로 같은 값은 버린다.
 */
export function ordered(
  v: Frac | number,
  list: readonly (readonly [Frac | number, string])[],
  under: number,
): Wrong[] {
  const V = typeof v === "number" ? F(v) : v;
  const seen = new Set([num(V)]);
  const once: [Frac, string][] = [];
  for (const [w, why] of list) {
    const W = typeof w === "number" ? F(w) : w;
    if (seen.has(num(W))) continue;
    seen.add(num(W));
    once.push([W, why]);
  }
  const small = once.filter(([w]) => less(w, V));
  const large = once.filter(([w]) => less(V, w));
  if (small.length < under || large.length < 4 - under)
    throw Error(
      `정답 ${num(V)}을 ${under + 1}번에 놓을 수 없습니다. ${once.map(([w]) => num(w)).join(", ")}`,
    );
  return [...small.slice(0, under), ...large.slice(0, 4 - under)].map(
    ([w, why]): Wrong => [num(w), why],
  );
}
/** 잘못된 풀이로 얻은 값이 정답과 같으면 그 문항을 만들지 않는다. */
export function apart(answer: string, error: string, what: string) {
  if (answer === error)
    throw Error(`${what}의 결과가 정답과 같습니다. ${answer}`);
}

/** 계산을 줄이지 않은 합 `5-3`, `-2+7`. 더하는 수가 0 이면 앞의 수만. */
export const sumT = (a: number | string, b: number) =>
  b === 0 ? `${a}` : `${a}${b > 0 ? "+" : ""}${b}`;
/** 분수 `\dfrac{위}{아래}`. 위가 음수이면 부호를 앞으로 뺀다(아래가 수이고 음수이면 그것도). */
export const fracT = (top: number, bottom: number | string) => {
  const neg = top < 0 !== (typeof bottom === "number" && bottom < 0);
  const b = typeof bottom === "number" ? Math.abs(bottom) : bottom;
  return `${neg ? "-" : ""}\\dfrac{${Math.abs(top)}}{${b}}`;
};
/** «…보았다.» 를 이어 쓰는 꼴 «…보아» 로 */
export function linked(sentence: string): string {
  const s = sentence.replace(/\.$/, "");
  const ends: readonly (readonly [string, string])[] = [
    ["보았다", "보아"],
    ["놓쳤다", "놓쳐"],
    ["않았다", "않아"],
    ["못했다", "못해"],
    ["바꾸었다", "바꾸어"],
    ["넣었다", "넣어"],
    ["뺐다", "빼"],
    ["곱했다", "곱해"],
    ["나누었다", "나누어"],
    ["적었다", "적어"],
    ["따졌다", "따져"],
    ["잡았다", "잡아"],
    ["세웠다", "세워"],
    ["구했다", "구해"],
    ["옮겼다", "옮겨"],
    ["빠뜨렸다", "빠뜨려"],
    ["더했다", "더해"],
    ["썼다", "써"],
  ];
  const hit = ends.find(([e]) => s.endsWith(e));
  if (!hit) throw Error(`이어 쓸 수 없는 끝맺음입니다. ${sentence}`);
  return s.slice(0, -hit[0].length) + hit[1];
}
/**
 * <보기>형 객관식. 오답마다 정답과 판단이 다른 ㄱ, ㄴ, ㄷ 을 모두 적는다 —
 * «(잘못 본 까닭)아 ㄴ을 옳다고 보았고, (까닭)아 ㄷ을 옳지 않다고 보았다.» 적힌 판단만으로 그 보기의 조합이 나온다.
 * 정답에 가까운 조합(다른 판단이 적은 것)부터 고른다.
 */
export function boxAll(
  claims: readonly (readonly [string, boolean, string, string])[],
  place: number,
): { answer: string; wrong: Wrong[] } {
  const sets = [[0], [1], [2], [0, 1], [0, 2], [1, 2], [0, 1, 2]];
  const label = "ㄱㄴㄷ";
  const text = (s: readonly number[]) => s.map((i) => label[i]).join(", ");
  const missed = (s: readonly number[]) =>
    [0, 1, 2].filter((i) => s.includes(i) !== claims[i][1]);
  const right = sets.findIndex((s) => !missed(s).length);
  if (right < 0) throw Error("옳은 것이 없습니다.");
  const nearest = (list: readonly number[][], count: number) => {
    if (list.length < count) throw Error("정답을 놓을 수 없는 자리입니다.");
    return [...list]
      .sort((a, b) => missed(a).length - missed(b).length)
      .slice(0, count);
  };
  const because = (s: readonly number[]) => {
    const parts = missed(s).map(
      (i) =>
        `${linked(claims[i][3])} ${label[i]}을 ${claims[i][1] ? "옳지 않다고" : "옳다고"} 보았`,
    );
    return `${parts.map((p, i) => p + (i === parts.length - 1 ? "다." : "고,")).join(" ")}`;
  };
  return {
    answer: text(sets[right]),
    wrong: [
      ...nearest(sets.slice(0, right), place - 1),
      ...nearest(sets.slice(right + 1), 5 - place),
    ].map((s): Wrong => [text(s), because(s)]),
  };
}

/**
 * 글로 된 오답(부등식, 해의 꼴)을 모은다. 정답과 같은 글이나 서로 같은 글은 버리고, 넷이 안 되면 던진다.
 * 까닭은 그 오답을 실제로 만든 잘못된 풀이이다.
 */
export function texts(
  answer: string,
  list: readonly (readonly [string, string])[],
): Wrong[] {
  const seen = new Set([answer]);
  const out: Wrong[] = [];
  for (const [v, why] of list) {
    if (seen.has(v)) continue;
    seen.add(v);
    out.push([v, why]);
  }
  if (out.length < 4)
    throw Error(
      `정답 ${answer}의 오답이 ${out.map(([v]) => v).join(" / ")}뿐입니다.`,
    );
  return out;
}
