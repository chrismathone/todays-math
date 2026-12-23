/**
 * 연립이차방정식 차시(HC10219~HC10221)의 검산 도구. 인쇄된 글만 읽고 저작 쪽 표기 도구(`kit.ts`, `mp.ts`)를
 * 가져오지 않는다.
 *
 * 저작 쪽은 눈으로 찾은 인수분해와 정해 둔 소거로 푼다. 여기에서는 식의 꼴만 보고 길을 고른다.
 * 인수분해는 한 문자에 대한 근의 공식으로 찾고(판별식이 완전제곱식인지 본다), 소거는 두 식의 이차항이나
 * 상수항의 비로 정하며, 얻은 해는 모두 처음 두 식에 다시 넣어 확인한다.
 */
import {
  E,
  Q,
  coef,
  degree,
  minus,
  n,
  need,
  plus,
  put,
  q,
  rat,
  same,
  times,
  val,
  type Sum,
} from "../../check";
import { approx, gap, isReal, quadRoots, reduce } from "../equations/check";

export type Pair = readonly [x: Sum, y: Sum];
export const X = E("x");
export const Y = E("y");
/** 인쇄된 등식의 좌변에서 우변을 뺀 식 */
export const side = (text: string) => gap(text);

/** 한 항의 x, y의 차수 */
const powerOf = (k: string) => {
  const letters = k.split("|")[1];
  return [...letters].filter((l) => l === "x" || l === "y").length;
};
/** x, y에 대한 차수. 다른 문자는 계수로 본다. */
export const order = (f: Sum) =>
  Math.max(0, ...[...f.keys()].map((k) => powerOf(k)));
/** 차수가 e인 항만 */
export const part = (f: Sum, e: number): Sum =>
  new Map([...f].filter(([k]) => powerOf(k) === e));
/** 문자가 없는 유리수 */
export const isConstant = (f: Sum) =>
  [...f.keys()].every((k) => k.split("|")[1] === "" && k.startsWith("1|"));

/** 유리수의 제곱근이 유리수이면 그 값 */
export function sqrtQ(v: Q): Q | undefined {
  if (v.n < BigInt(0)) return undefined;
  const r = (b: bigint) => {
    const s = BigInt(Math.round(Math.sqrt(Number(b))));
    return s * s === b ? s : undefined;
  };
  const [a, b] = [r(v.n), r(v.d)];
  return a === undefined || b === undefined ? undefined : new Q(a, b);
}

/** 일차식에서 y(없으면 x)를 나머지 문자의 식으로 나타낸다. letter를 주면 그 문자를 나타낸다. */
export function express(lin: Sum, letter?: "x" | "y"): ["x" | "y", Sum] {
  need(order(lin) === 1, "일차식이 아닙니다.");
  for (const one of letter ? [letter] : (["y", "x"] as const)) {
    const a = coef(lin, one, 1);
    if (!a.size) continue;
    need(isConstant(a), "계수에 문자가 있습니다.");
    const rest = minus(lin, times(a, E(one)));
    return [one, times(rest, rat(q(-1).div(val(a))))];
  }
  throw Error("일차식이 아닙니다.");
}

/**
 * 일차식 lin=0을 letter에 대하여 풀어 f에 넣고, 남은 문자에 대한 식을 정수 계수의 공약수로 나누어 첫 계수를
 * 양수로 만든 것. 해설에 «정리하면 …=0»으로 쓰는 식이다.
 */
export function reduced(lin: Sum, f: Sum, letter: "x" | "y"): Sum {
  const [, value] = express(lin, letter);
  return primitive(put(f, letter, value), letter === "x" ? "y" : "x");
}
/** 한 문자의 유리수 계수 다항식을 서로소인 정수 계수로, 최고차항의 계수를 양수로 */
export function primitive(f: Sum, letter: string): Sum {
  const top = degree(f, letter);
  const cs = Array.from({ length: top + 1 }, (_, e) => val(coef(f, letter, e)));
  const gcd = (a: bigint, b: bigint): bigint =>
    b ? gcd(b, a % b) : a < BigInt(0) ? -a : a;
  const den = cs.reduce((l, c) => (l * c.d) / gcd(l, c.d), BigInt(1));
  const num = cs.reduce((g, c) => gcd(g, (c.n * den) / c.d), BigInt(0));
  const sign = cs[top].n < BigInt(0) ? BigInt(-1) : BigInt(1);
  return times(f, rat(new Q(den * sign, num)));
}
/** 한 문자에 대한 이차식의 판별식. 계수에 다른 문자가 있어도 된다. */
export function disc(f: Sum, letter: string): Sum {
  const [a, b, c] = [2, 1, 0].map((e) => coef(f, letter, e));
  return minus(times(b, b), times(n(4), times(a, c)));
}

/** 일차방정식 lin=0과 방정식 f=0을 함께 만족시키는 해. 복소수도 넣는다. */
export function onLine(lin: Sum, f: Sum, pick?: "x" | "y"): Pair[] {
  const [letter, value] = express(lin, pick);
  const other = letter === "y" ? "x" : "y";
  const g = put(f, letter, value);
  const top = order(g);
  const roots: Sum[] =
    top === 2
      ? quadRoots(g, other)
      : top === 1
        ? [
            times(
              coef(g, other, 0),
              rat(q(-1).div(val(coef(g, other, 1)))),
            ),
          ]
        : [];
  if (top === 0) need(!!g.size, "해가 끝없이 많습니다.");
  const pairs = roots.map((r): Pair => {
    const v = put(value, other, r);
    return other === "x" ? [r, v] : [v, r];
  });
  return distinct(pairs);
}

/**
 * 이차식을 두 일차식의 곱으로 나눈다. 한 문자에 대한 이차식으로 보고 근의 공식의 판별식이 다른 문자의
 * 완전제곱식인지 본다. 나누어지지 않으면 undefined.
 */
export function factors(f: Sum): [Sum, Sum] | undefined {
  if (order(f) !== 2) return undefined;
  for (const [u, v] of [
    ["x", "y"],
    ["y", "x"],
  ] as const) {
    const A = coef(f, u, 2);
    if (!A.size) continue;
    const a = val(A);
    const B = coef(f, u, 1);
    const C = coef(f, u, 0);
    const D = minus(times(B, B), times(rat(a.mul(q(4))), C));
    // D = p v^2 + r v + s 가 (m v + c)^2 꼴인가
    const [p, r, s] = [2, 1, 0].map((e) => val(coef(D, v, e)));
    let root: Sum | undefined;
    if (p.n === BigInt(0)) {
      if (r.n !== BigInt(0)) return undefined;
      const c = sqrtQ(s);
      if (!c) return undefined;
      root = rat(c);
    } else {
      const m = sqrtQ(p);
      if (!m || !r.mul(r).eq(p.mul(s).mul(q(4)))) return undefined;
      root = plus(times(rat(m), E(v)), rat(r.div(m.mul(q(2)))));
    }
    const half = rat(q(1).div(a.mul(q(2))));
    const one = times(plus(times(B, n(-1)), root), half);
    const two = times(minus(times(B, n(-1)), root), half);
    return [minus(E(u), one), minus(E(u), two)];
  }
  // 제곱항이 없으면 axy+bx+cy+d
  const a = val(coef(coef(f, "x", 1), "y", 1));
  const [b, c, d] = [
    val(coef(coef(f, "x", 1), "y", 0)),
    val(coef(coef(f, "x", 0), "y", 1)),
    val(coef(coef(f, "x", 0), "y", 0)),
  ];
  if (!a.mul(d).eq(b.mul(c))) return undefined;
  return [
    plus(times(rat(a), X), rat(c)),
    plus(Y, rat(b.div(a))),
  ];
}

const keyOf = (p: Pair) =>
  p.map((z) => [...reduce(z)].map(([k, v]) => `${k}:${v}`).sort().join(";")).join("#");
export function distinct(list: readonly Pair[]): Pair[] {
  const seen = new Set<string>();
  return list.filter((p) => {
    const k = keyOf(p);
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}
/** 해를 두 식에 넣어 0인지 본다. */
export function holds(p: Pair, ...fs: readonly Sum[]) {
  return fs.every((f) => !reduce(put(put(f, "x", p[0]), "y", p[1])).size);
}
/** x와 y를 바꾸어도 같은 식인가 */
export const symmetric = (f: Sum) =>
  same(f, put(put(put(f, "x", E("w")), "y", X), "w", Y));

/**
 * 두 방정식 f=0, g=0의 모든 해(복소수 포함). 꼴을 보고 길을 고른다.
 * 일차식이 있으면 대입, 인수분해되면 나누어 대입, 이차항의 비가 같으면 빼서 일차식, 일차항이 없으면
 * 상수항을 없애 인수분해, 둘 다 대칭이면 합과 곱으로 바꾼다.
 */
export function solveSystem(f: Sum, g: Sum): Pair[] {
  const out = route(f, g);
  for (const p of out) need(holds(p, f, g), "구한 해가 방정식을 만족시키지 않습니다.");
  return distinct(out);
}
function route(f: Sum, g: Sum): Pair[] {
  if (order(f) === 1) return onLine(f, g);
  if (order(g) === 1) return onLine(g, f);
  for (const [h, other] of [
    [f, g],
    [g, f],
  ] as const) {
    const split = factors(h);
    if (split) return distinct(split.flatMap((l) => onLine(l, other)));
  }
  // 이차항의 비가 같으면 한 식에서 다른 식의 몇 배를 빼 이차항을 없앤다.
  const [F2, G2] = [part(f, 2), part(g, 2)];
  const [lead] = [...F2.keys()];
  const top = G2.get(lead);
  const ratio = top && F2.get(lead)!.div(top);
  if (ratio && same(F2, times(G2, rat(ratio)))) {
    const h = minus(f, times(g, rat(ratio)));
    need(order(h) === 1, "이차항을 없앤 식이 일차식이 아닙니다.");
    return onLine(h, f);
  }
  // 일차항이 없으면 상수항을 없애 동차식을 만든다.
  if (!part(f, 1).size && !part(g, 1).size) {
    const [cf, cg] = [val(part(f, 0)), val(part(g, 0))];
    if (cf.n && cg.n) {
      const h = minus(times(f, rat(cg)), times(g, rat(cf)));
      const split = factors(h);
      if (split) return distinct(split.flatMap((l) => onLine(l, f)));
      // 동차식이 인수분해되지 않아도 두 식이 대칭이면 x+y, xy로 푼다(HC10221).
      need(symmetric(f) && symmetric(g), "상수항을 없앤 식이 인수분해되지 않습니다.");
    }
  }
  if (symmetric(f) && symmetric(g)) return bySumProduct(f, g);
  throw Error("이 꼴의 연립방정식을 풀 수 없습니다.");
}

/** 대칭식을 u=x+y, v=xy의 식으로 바꾼다. 차수는 2 이하만 다룬다. */
export function toSumProduct(f: Sum): Sum {
  need(order(f) <= 2 && symmetric(f), "대칭인 이차식이 아닙니다.");
  const square = val(coef(f, "x", 2));
  const cross = val(coef(coef(f, "x", 1), "y", 1));
  const single = val(coef(coef(f, "x", 1), "y", 0));
  const free = val(coef(coef(f, "x", 0), "y", 0));
  // a(x^2+y^2)+bxy+c(x+y)+d = a(u^2-2v)+bv+cu+d
  const U = E("u");
  const V = E("v");
  return [
    times(rat(square), minus(times(U, U), times(n(2), V))),
    times(rat(cross), V),
    times(rat(single), U),
    rat(free),
  ].reduce((s, t) => plus(s, t));
}
function bySumProduct(f: Sum, g: Sum): Pair[] {
  const [F, G] = [f, g].map((h) => rename(toSumProduct(h)));
  const uv = solveSystem(F, G); // u는 x, v는 y의 자리에 둔다.
  return distinct(
    uv.flatMap(([u, v]) => {
      need(isConstant(u) && isConstant(v), "합과 곱이 유리수가 아닙니다.");
      const t = plus(minus(times(X, X), times(u, X)), v);
      const [z, w] = quadRoots(t);
      return [
        [z, w],
        [w, z],
      ] as Pair[];
    }),
  );
}
const rename = (h: Sum) => put(put(h, "u", X), "v", Y);

/* ── 해를 고르고 읽는다 ── */

export const real = (list: readonly Pair[]) =>
  list.filter((p) => isReal(p[0]) && isReal(p[1]));
export const size = (z: Sum) => approx(z)[0];
/** 유리수인 값 */
export const ratOf = (z: Sum): Q => val(reduce(z));
/** 정수인 값 */
export function whole(z: Sum): number {
  const v = ratOf(z);
  need(v.d === BigInt(1), "정수가 아닙니다.");
  return Number(v.n);
}
export const isWhole = (z: Sum) => {
  try {
    whole(z);
    return true;
  } catch {
    return false;
  }
};
/** 유리수를 답의 글로 쓴다. */
export function tex(z: Sum | Q | number): string {
  const v = typeof z === "number" ? q(z) : z instanceof Q ? z : ratOf(z);
  if (v.d === BigInt(1)) return `${v.n}`;
  const top = v.n < BigInt(0) ? -v.n : v.n;
  return `${v.n < BigInt(0) ? "-" : ""}\\dfrac{${top}}{${v.d}}`;
}
/** 순서쌍들을 `$(1, 2)$, $(3, -1)$`로 쓴다. 차례는 답을 견줄 때 따지지 않는다. */
export const pairsText = (list: readonly Pair[]) =>
  list
    .map(([x, y]) => [tex(x), tex(y)])
    .map(([x, y]) =>
      `${x}${y}`.includes("\\dfrac")
        ? `$\\left(${x}, ${y}\\right)$`
        : `$(${x}, ${y})$`,
    )
    .join(", ");
/** 문자 k가 든 식에 값을 넣는다. */
export const at = (f: Sum, letter: string, v: number | Q | Sum) =>
  put(f, letter, typeof v === "number" ? n(v) : v instanceof Q ? rat(v) : v);
