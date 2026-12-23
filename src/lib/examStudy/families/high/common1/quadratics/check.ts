/**
 * 이차함수 차시의 검산 도구. 인쇄된 글만 읽고 저작 쪽 표기 도구(`kit.ts`, `mp.ts`)를 가져오지 않는다.
 *
 * 접하는 조건은 판별식 대신 축에서의 함숫값으로, 최댓값과 최솟값은 완전제곱식 대신 후보가 되는 점의
 * 함숫값을 모두 견주어 구한다.
 */
import {
  E,
  Q,
  coef,
  degree,
  eq,
  int,
  minus,
  need,
  plus,
  put,
  q,
  rat,
  scale,
  squareRoot,
  times,
  val,
  type Sum,
} from "../../check";
import type { Fact } from "../../spec";
import { approx, isReal, quadRoots } from "../equations/check";

export const X = E("x");
/** 이차식의 축. 이차항의 계수만 수이면 다른 계수에는 문자가 있어도 된다. */
export function axis(f: Sum, letter = "x"): Sum {
  need(degree(f, letter) === 2, "이차식이 아닙니다.");
  const a = val(coef(f, letter, 2));
  return times(coef(f, letter, 1), rat(q(-1).div(a.mul(q(2)))));
}
/** 축에서의 함숫값. 그래프가 x축에 접하면 0이다. */
export const low = (f: Sum, letter = "x") => put(f, letter, axis(f, letter));
/** 축에서의 함숫값으로 구한 판별식 */
export const disc = (f: Sum, letter = "x") =>
  scale(times(low(f, letter), coef(f, letter, 2)), -4);
/** 직선이나 다른 그래프와 만나는 x좌표. 작은 것부터이며 실수가 아니면 던진다. */
export function meets(f: Sum, g: Sum = new Map()): [Sum, Sum] {
  const [z, w] = quadRoots(minus(f, g));
  need(isReal(z), "만나지 않습니다.");
  return approx(z)[0] < approx(w)[0] ? [z, w] : [w, z];
}
/** 두 수에서 0이 되고 이차항의 계수가 a인 식 */
export const span = (a: Sum, p: Sum | number, r: Sum | number) =>
  times(a, times(minus(X, num(p)), minus(X, num(r))));
export const num = (v: Sum | number | Q): Sum =>
  typeof v === "number" ? rat(q(v)) : v instanceof Q ? rat(v) : v;
/** 두 점을 지나는 직선 */
export function lineThrough(
  [x1, y1]: readonly [number, number],
  [x2, y2]: readonly [number, number],
): Sum {
  need(x1 !== x2, "세로로 놓인 두 점입니다.");
  return plus(times(num(q(y2 - y1, x2 - x1)), minus(X, num(x1))), num(y1));
}
export const size = (v: Sum | number | Q) => approx(num(v))[0];
/** 정수에서의 함숫값 */
export const valueAt = (f: Sum, v: number) => int(put(f, "x", v));

/** 범위 안의 최댓값과 최솟값. 양 끝 값과, 범위 안에 있는 축에서의 값만 후보이다. */
export function extremes(
  f: Sum,
  lo: Sum | number | Q,
  hi: Sum | number | Q,
  letter = "x",
) {
  need(size(lo) < size(hi), "범위의 양 끝이 바뀌었습니다.");
  const spots = [num(lo), num(hi)];
  if (degree(f, letter) === 2) {
    const m = axis(f, letter);
    if (size(m) > size(lo) && size(m) < size(hi)) spots.push(m);
  }
  const values = spots
    .map((x) => ({ x, y: put(f, letter, x) }))
    .sort((s, t) => size(s.y) - size(t.y));
  return { min: values[0], max: values[values.length - 1] };
}
/* ── 도형 그림 ─────────────────────────────────────────────────────────── */

/** 도형의 한 변 위에 놓인 점의 자리. 변의 양 끝은 빼고 작은 것부터 준다. */
export const onEdge = (
  points: readonly (readonly [number, number])[],
  along: 0 | 1,
  at: number,
  end: number,
) =>
  points
    .filter(
      (p) =>
        Math.abs(p[1 - along] - at) < 5e-3 &&
        p[along] > 5e-3 &&
        p[along] < end - 5e-3,
    )
    .map((p) => p[along])
    .sort((a, b) => a - b);
/**
 * 그림에 그린, 움직이는 길이의 값. 발문과 그림의 조건이 정하는 범위의 안쪽이어야 하고, 최댓값이나
 * 최솟값을 가지는 자리여서 그림이 답을 알려 주면 안 된다.
 */
export function shown(
  v: number | undefined,
  lo: Sum | number | Q,
  hi: Sum | number | Q,
  best: readonly (Sum | number | Q)[],
): number {
  const [a, b] = [size(lo), size(hi)];
  need(
    v !== undefined && a < v && v < b,
    "그림의 값이 발문의 범위에 들지 않습니다.",
  );
  need(
    best.every((x) => Math.abs(v! - size(x)) > (b - a) / 20),
    "그림이 답이 되는 자리를 보입니다.",
  );
  return v!;
}
/** 정수로 떨어지는 제곱근. 떨어지지 않으면 거절한다. */
export function wholeRoot(v: number): number {
  const r = squareRoot(v);
  if (r === undefined) throw Error("제곱근이 정수가 아닙니다.");
  return r;
}
/** 끝점이 없는 범위의 최댓값이나 최솟값. 축이 그 범위 안에 있어야 값이 있다. */
export function inner(
  f: Sum,
  lo: Sum | number | Q,
  hi: Sum | number | Q,
  letter = "x",
) {
  const x = axis(f, letter);
  need(size(lo) < size(x) && size(x) < size(hi), "축이 범위 밖에 있습니다.");
  return { x, y: put(f, letter, x) };
}
/** 해설에 `f(3)=…=5`처럼 쓰여 있어야 하는, 양 끝과 범위 안의 꼭짓점에서의 함숫값 */
export function readings(
  f: Sum,
  lo: number,
  hi: number,
  name = "f",
  letter = "x",
): Fact[] {
  const list = [num(lo), num(hi)];
  if (degree(f, letter) === 2) {
    const m = axis(f, letter);
    if (size(m) > lo && size(m) < hi) list.push(m);
  }
  return list.map((v) => eq(`${name}(${int(v)})`, put(f, letter, v)));
}
