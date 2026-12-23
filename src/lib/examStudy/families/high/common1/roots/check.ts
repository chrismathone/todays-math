/**
 * 판별식과 근과 계수의 관계 문항의 검산 도구. 인쇄된 글만 읽는다.
 *
 * 저작 쪽은 `b^2-4ac`와 `-b/a`, `c/a`를 쓰므로 여기에서는 그 식을 쓰지 않는다. 판별식은 도함수 꼴의
 * 항등식 `(2ax+b)^2-4a f(x)`로, 근의 종류는 일차항을 없앤 식으로, 근 사이의 식은 두 근을 실제로 구해 확인한다.
 */
import {
  E,
  coef,
  degree,
  isNil,
  minus,
  n,
  need,
  plus,
  put,
  q,
  range,
  rat,
  scale,
  show,
  times,
  total,
  val,
  type Q,
  type Sum,
} from "../../check";
import {
  approx,
  bothRoots,
  gadd,
  gmul,
  mul,
  quadRoots,
  rn,
  square,
  type G,
} from "../equations/check";

export const X = E("x");
export const K = E("k");
/** 이차식의 판별식. 계수에 다른 문자가 있어도 된다. */
export function discOf(f: Sum, letter = "x"): Sum {
  need(degree(f, letter) === 2, "이차식이 아닙니다.");
  const [b, a] = [1, 2].map((e) => coef(f, letter, e));
  const slope = plus(times(scale(a, 2), E(letter)), b);
  const d = minus(times(slope, slope), times(scale(a, 4), f));
  need(degree(d, letter) <= 0, "판별식에 미지수가 남았습니다.");
  return d;
}
export const quarter = (d: Sum) => times(d, n(1, 4));
/** 이차항의 계수로 나눈 뒤 구한 정수인 근 */
export function intRoots(f: Sum, letter = "x"): number[] {
  const top = val(coef(f, letter, 2));
  return bothRoots(times(f, rat(q(1).div(top))), letter);
}
const zero = q(0);
export const signOf = (v: Q) => v.cmp(zero);
/** 1 서로 다른 두 실근, 0 중근, -1 서로 다른 두 허근 */
export const kindOf = (f: Sum, letter = "x") => signOf(square(f, letter).v);
export const kindName = (s: number) =>
  ["서로 다른 두 허근", "중근", "서로 다른 두 실근"][s + 1];
/** 문자 k에 정수를 넣었을 때 조건에 맞는 값 */
export const having = (
  f: Sum,
  ok: (kind: number, k: number) => boolean,
  from = -80,
  to = 80,
  letter = "k",
) =>
  range(from, to).filter((k) => {
    const g = put(f, letter, k);
    return degree(g, "x") === 2 && ok(kindOf(g), k);
  });
/** 문자가 하나인 일차식의 값이 0이 되는 수 */
export function zeroOf(f: Sum, letter = "k"): Q {
  need(degree(f, letter) === 1, "일차식이 아닙니다.");
  return val(coef(f, letter, 0))
    .div(val(coef(f, letter, 1)))
    .neg();
}
export const text = (v: Q) =>
  v.d === BigInt(1)
    ? `${v.n}`
    : `${v.n < BigInt(0) ? "-" : ""}\\dfrac{${v.n < BigInt(0) ? -v.n : v.n}}{${v.d}}`;
/** 근삿값으로 구한 이차방정식의 두 근 */
export const near = (a: number, b: number, c: number): [G, G] => {
  const h = -b / (2 * a);
  const r = rn(h * h - c / a);
  return [gadd([h, 0], r), gadd([h, 0], [-r[0], -r[1]])];
};
/** 이차식의 두 근의 합과 곱. 두 근을 실제로 구해 더하고 곱한다. */
export function sumProduct(f: Sum, letter = "x"): [Sum, Sum] {
  const [z, w] = quadRoots(f, letter);
  return [plus(z, w), mul(z, w)];
}
/** (x-z)(x-w) */
export const through = (z: Sum, w: Sum) => mul(minus(X, z), minus(X, w));
/** 두 근에 같은 계산을 하여 새 이차식을 만든다. */
export const mapped = (f: Sum, g: (z: Sum, w: Sum) => Sum): Sum => {
  const [z, w] = quadRoots(f);
  return through(g(z, w), g(w, z));
};
export const vanish = (f: Sum, k: Q | number, letter = "k") =>
  isNil(put(f, letter, k instanceof Object ? rat(k) : k));
export const quadOf = (b: Sum | number, c: Sum | number): Sum =>
  total(
    E("x^2"),
    times(typeof b === "number" ? n(b) : b, X),
    typeof c === "number" ? n(c) : c,
  );
/** `$x^2-3x+1=0$`과 같은 답의 글. 항의 차례와 관계없이 견준다. */
export const equation = (f: Sum) => show(f).replace(/\$$/, "=0$");
/** 두 근의 정수 거듭제곱의 합. 실제로 거듭 곱하여 더한다. */
export const powerSum = (f: Sum, e: number): Sum => {
  const [z, w] = quadRoots(f);
  const up = (v: Sum) =>
    Array.from({ length: e }, () => v).reduce((a, b) => mul(a, b), n(1));
  return plus(up(z), up(w));
};
export const size = (z: Sum): G => approx(z);
export const gsub = (a: G, b: G): G => gadd(a, gmul([-1, 0], b));
