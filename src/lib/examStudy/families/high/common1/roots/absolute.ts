/**
 * 절댓값 기호를 포함한 방정식(HC10207)의 검산 도구. 인쇄된 글만 읽는다.
 *
 * 저작 쪽은 경계로 범위를 나누거나 치환하여 푼다. 여기에서는 절댓값마다 부호를 하나씩 정한 식을 모두 풀고,
 * 그 부호에 맞는 실근만 남긴 뒤 처음 식에 근삿값을 넣어 다시 확인한다.
 */
import {
  E,
  coef,
  degree,
  eq,
  isNil,
  need,
  plus,
  put,
  range,
  rat,
  same,
  scale,
  val,
  type Sum,
} from "../../check";
import type { Fact } from "../../spec";
import { approx, gap, isReal, mul, quadRoots, write } from "../equations/check";

/** 절댓값을 문자 P, Q로 바꾼 식과, 그 안의 식 */
export type Abs = { f: Sum; insides: readonly Sum[] };
const NAMES = ["P", "Q"];
/** `|x-1|+|x+2|=5`를 (좌변)-(우변)으로 읽는다. 겹친 절댓값은 읽지 않는다. */
export function readAbs(equation: string): Abs {
  const insides: Sum[] = [];
  const text = equation.replace(/\|([^|]+)\|/g, (_, inner: string) => {
    insides.push(E(inner));
    return `(${NAMES[insides.length - 1]})`;
  });
  need(insides.length > 0 && insides.length <= NAMES.length, "절댓값의 개수");
  return { f: gap(text), insides };
}
export const size = (z: Sum) => approx(z)[0];
const ordered = (zs: readonly Sum[]) =>
  zs
    .filter((z, i) => zs.findIndex((w) => same(z, w)) === i)
    .sort((a, b) => size(a) - size(b));
/** 문자에 근삿값을 넣은 식의 값. 많은 점에서 부호만 볼 때 식을 다시 세우지 않는다. */
const valueOf = (f: Sum) => {
  const terms = [...f].map(([k, c]) => {
    const [r, letters] = k.split("|");
    const head = (Number(c.n) / Number(c.d)) * Math.sqrt(Number(r));
    return [head, [...letters]] as const;
  });
  return (at: Readonly<Record<string, number>>) =>
    terms.reduce(
      (t, [head, letters]) => t + letters.reduce((p, l) => p * at[l], head),
      0,
    );
};
export type Solved = {
  /** 작은 것부터 쓴 서로 다른 실근 */
  kept: Sum[];
  /** 부호를 정한 식의 실근이지만 그 부호와 맞지 않는 수 */
  cast: Sum[];
  /** 어떤 범위의 모든 실수가 해인가 */
  many: boolean;
};
export function solveAbs(
  { f, insides }: Abs,
  set: Readonly<Record<string, Sum | number>> = {},
): Solved {
  const fill = (s: Sum) =>
    Object.entries(set).reduce((v, [letter, to]) => put(v, letter, to), s);
  const inner = insides.map(fill);
  const whole = fill(f);
  const kept: Sum[] = [];
  const cast: Sum[] = [];
  let many = false;
  const values = inner.map(valueOf);
  const points = range(-400, 400).map((v) =>
    values.map((f) => f({ x: v / 4 })),
  );
  for (const pattern of range(0, 2 ** inner.length - 1)) {
    const signs = inner.map((_, i) => ((pattern >> i) & 1 ? -1 : 1));
    const g = inner.reduce(
      (v, a, i) => put(v, NAMES[i], scale(a, signs[i])),
      whole,
    );
    const fits = (z: Sum) =>
      inner.every((a, i) => signs[i] * size(put(a, "x", z)) > -1e-9);
    const inside = points.some((p) => p.every((v, i) => signs[i] * v > 0));
    if (isNil(g)) {
      many ||= inside;
      continue;
    }
    // 두 절댓값의 부호가 함께 나올 수 없는 짝은 범위가 아니다.
    if (inner.length > 1 && !inside) continue;
    const d = degree(g);
    need(d <= 2, "이차 이하의 식이 아닙니다.");
    const zs =
      d === 0
        ? []
        : d === 1
          ? [
              rat(
                val(coef(g, "x", 0))
                  .div(val(coef(g, "x", 1)))
                  .neg(),
              ),
            ]
          : quadRoots(g).filter(isReal);
    for (const z of zs) (fits(z) ? kept : cast).push(z);
  }
  const roots = ordered(kept);
  for (const z of roots) {
    const at: Record<string, number> = { x: size(z) };
    inner.forEach((a, i) => (at[NAMES[i]] = Math.abs(size(put(a, "x", z)))));
    need(Math.abs(valueOf(whole)(at)) < 1e-6, "근을 넣은 양변이 다릅니다.");
  }
  return {
    kept: roots,
    cast: ordered(cast).filter((z) => !roots.some((w) => same(z, w))),
    many,
  };
}
export const rootsOf = (equation: string) => solveAbs(readAbs(equation));
/** `$x=1$ 또는 $x=3$` */
export const orX = (zs: readonly Sum[]) =>
  zs.map((z) => `$x=${write(z)}$`).join(" 또는 ");
/** 해설에 있어야 하는 근. 버린 값도 함께 쓴다. */
export const shown = ({ kept, cast }: Solved): Fact[] =>
  [...kept, ...cast].map((z) => eq("x", z));
export const sumOf = (zs: readonly Sum[]) =>
  zs.reduce((a, b) => plus(a, b), E("0"));
export const productOf = (zs: readonly Sum[]) =>
  zs.reduce((a, b) => mul(a, b), E("1"));
/** 되풀이하여 쓴 자리의 글자가 같은가 */
export const alike = (...texts: readonly string[]) =>
  need(new Set(texts).size === 1, "되풀이되는 수가 서로 다릅니다.");
