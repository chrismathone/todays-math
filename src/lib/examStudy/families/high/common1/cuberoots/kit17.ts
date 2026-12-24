/**
 * 삼차방정식의 근과 계수의 관계(HC10217) 저작 파일이 함께 쓰는 표기.
 *
 * 관계는 외운 공식으로 쓰지 않는다. 해설마다 $(x-\alpha)(x-\beta)(x-\gamma)$ 의 전개와 항등식의 계수 비교에서 꺼낸다.
 * 검산은 `check17.ts`에 따로 두고 이 파일을 가져오지 않는다.
 */
import { fx } from "./c16a";
import { kpoly, sgn, wrap } from "./kit";

export { fx, sgn, wrap };
export const S3 = "\\alpha+\\beta+\\gamma";
export const P3 = "\\alpha\\beta+\\beta\\gamma+\\gamma\\alpha";
export const R3 = "\\alpha\\beta\\gamma";
export const ABG = "$\\alpha$, $\\beta$, $\\gamma$";
export const FACTORS = "(x-\\alpha)(x-\\beta)(x-\\gamma)";
/** $(x-\alpha)(x-\beta)(x-\gamma)=x^3-(\alpha+\beta+\gamma)x^2+\cdots$ */
export const EXPANDED = `${FACTORS}=x^3-(${S3})x^2+(${P3})x-${R3}`;

/** 정수 계수(높은 차수부터)의 다항식 글 */
export const poly = (cs: readonly number[], x = "x") =>
  kpoly(
    cs.map((c) => [c, 0] as const),
    x,
  );
/** 최고차항의 계수의 글: 1 → "", -1 → "-" */
export const lead = (a: number) => (a === 1 ? "" : a === -1 ? "-" : `${a}`);
/** 세 근의 합, 두 근씩 곱한 것의 합, 곱 */
export function vieta(cs: readonly number[]) {
  const [a, b, c, d] = cs;
  return { s: -b / a, p: c / a, r: -d / a };
}
/** 세 근이 주어진 최고차항의 계수가 1인 삼차식의 계수 */
export function fromRoots(list: readonly number[]): number[] {
  const [u, v, w] = list;
  return [1, -(u + v + w), u * v + v * w + w * u, -u * v * w];
}
/**
 * 전개와 계수 비교의 두 단계. 첫 단계는 삼차식을 세 근으로 쓰고 전개하며, 둘째 단계는 계수를 비교한다.
 * `name`이 있으면 그 이름의 삼차식으로 쓴다.
 */
export function vietaSteps(
  cs: readonly number[],
  roots = ABG,
): [string, string] {
  const [a, b, c, d] = cs;
  const { s, p, r } = vieta(cs);
  const first = `방정식의 세 근이 ${roots}이므로 $${poly(cs)}=${lead(a)}${FACTORS}$이고, $${EXPANDED}$이다.`;
  const values = `$${S3}=${fx(s)}$, $${P3}=${fx(p)}$, $${R3}=${fx(r)}$`;
  if (a === 1)
    return [
      first,
      `양변의 $x^2$의 계수, $x$의 계수, 상수항을 비교하면 ${values}이다.`,
    ];
  return [
    first,
    `양변의 $x^2$의 계수, $x$의 계수, 상수항을 비교하면 $-${a}(${S3})=${b}$, $${a}(${P3})=${c}$, $-${a}${R3}=${d}$이므로 ${values}이다.`,
  ];
}
/** 분수도 쓰는 수를 더하는 글: `+\dfrac{3}{2}`, `-2` */
export const fsg = (v: number) => (v < 0 ? `-${fx(-v)}` : `+${fx(v)}`);
/** 분수도 쓰는 수의 괄호 글 */
export const fwrap = (v: number) => (v < 0 ? `\\left(${fx(v)}\\right)` : fx(v));
/**
 * 세 근으로 쓴 꼴을 세우는 단계와, 계수를 하나씩 비교하는 세 단계.
 */
export function vieta4(
  cs: readonly number[],
  roots = ABG,
): [string, string, string, string] {
  const [a, b, c, d] = cs;
  const { s, p, r } = vieta(cs);
  const k = a === 1 ? "" : `${a}`;
  return [
    `방정식의 세 근이 ${roots}이므로 $${poly(cs)}=${lead(a)}${FACTORS}$이고, $${EXPANDED}$이다.`,
    `양변의 $x^2$의 계수를 비교하면 $-${k}(${S3})=${b}$이므로 $${S3}=${fx(s)}$이다.`,
    a === 1
      ? `양변의 $x$의 계수를 비교하면 $${P3}=${c}$이다.`
      : `양변의 $x$의 계수를 비교하면 $${k}(${P3})=${c}$이므로 $${P3}=${fx(p)}$이다.`,
    `양변의 상수항을 비교하면 $-${k}${R3}=${d}$이므로 $${R3}=${fx(r)}$이다.`,
  ];
}
/**
 * 정수 계수를 붙인 항들의 합: `combo([[3, "(A)"], [-1, "(B)"]], -6)` → `3(A)-(B)-6`. 계수가 0인 항은 뺀다.
 */
export function combo(
  terms: readonly (readonly [number, string])[],
  constant = 0,
): string {
  const out: string[] = [];
  for (const [c, body] of terms) {
    if (c === 0) continue;
    const head = c === 1 ? "" : c === -1 ? "-" : `${c}`;
    const t = `${head}${body}`;
    out.push(out.length === 0 || t.startsWith("-") ? t : `+${t}`);
  }
  if (constant) out.push(out.length ? sgn(constant) : `${constant}`);
  return out.join("") || "0";
}
/** 계수 비교 한 문장(최고차항의 계수가 1) */
export const compareMonic = (s: number, p: number, r: number) =>
  `$${S3}=${fx(s)}$, $${P3}=${fx(p)}$, $${R3}=${fx(r)}$`;
