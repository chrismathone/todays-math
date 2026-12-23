/** 연립이차방정식 차시(HC10219~HC10221)의 저작 파일이 함께 쓰는 표기 도구. 검산은 `check.ts`에 따로 둔다. */
import { sgn, wrap } from "../../mp";
import type { Wrong } from "../../spec";
import { ratio } from "../equations/kit";

/** 연립방정식. 뒤에는 «의»만 붙인다(`cases`의 끝 글자로 조사를 고를 수 없다). */
export const cases = (a: string, b: string) =>
  `\\begin{cases} ${a} \\\\ ${b} \\end{cases}`;
/** 발문 틀에 쓰는 연립방정식의 자리 */
export const SYSTEM = cases("@", "@");

/** 계수 하나와 문자. 첫 항이면 부호를 앞에 붙이지 않는다. */
function term(c: number, body: string, first: boolean): string {
  if (!c) return "";
  const size = Math.abs(c);
  const head = body && size === 1 ? "" : `${size}`;
  const sign = c < 0 ? "-" : first ? "" : "+";
  return `${sign}${head}${body}`;
}
/** 차수가 높은 항부터 적은 x, y의 식. `[x^2, xy, y^2, x, y, 상수]`의 계수 */
export type Q6 = readonly [number, number, number, number, number, number];
export function xy(cs: Q6 | readonly number[]): string {
  const bodies = ["x^2", "xy", "y^2", "x", "y", ""];
  let out = "";
  cs.forEach((c, i) => {
    out += term(c, bodies[i], !out);
  });
  return out || "0";
}
/** `ax+by` */
export const lineXY = (a: number, b: number) => xy([0, 0, 0, a, b, 0]);
/** `ax+by=c` */
export const lineEq = (a: number, b: number, c: number) =>
  `${lineXY(a, b)}=${c}`;
/** `y=mx+n` */
export const yEq = (m: number, k: number) =>
  `y=${term(m, "x", true) || ""}${m ? sgn(k) : k}`;
/** 값을 넣은 이차식 */
export const valueOf = (cs: Q6, x: number, y: number) =>
  cs[0] * x * x + cs[1] * x * y + cs[2] * y * y + cs[3] * x + cs[4] * y + cs[5];
/** 약분한 유리수 */
export const fr = (n: number, d = 1) => ratio(n, d);
/** 음수이면 괄호로 묶는다. */
export { wrap, sgn };
/** 순서쌍 */
export const pt = (x: number | string, y: number | string) =>
  `${x}${y}`.includes("\\dfrac") ? `\\left(${x}, ${y}\\right)` : `(${x}, ${y})`;
/** `$(1, 2)$, $(3, -1)$` */
export const pts = (list: readonly (readonly [number | string, number | string])[]) =>
  list.map(([x, y]) => `$${pt(x, y)}$`).join(", ");
/** `$x=1$, $y=2$` */
export const sol = (x: number | string, y: number | string, a = "x", b = "y") =>
  `$${a}=${x}$, $${b}=${y}$`;

/** 계수와 문자의 곱. 계수 1은 쓰지 않는다. */
export const times1 = (c: number, body: string) =>
  c === 1 ? body : c === -1 ? `-${body}` : `${c}${body}`;
/** `mx+n`, `py+d` 같은 일차식의 글 */
export const linT = (m: number, n: number, letter = "x") => {
  const head = m ? times1(m, letter) : "";
  return head ? `${head}${n ? sgn(n) : ""}` : `${n}`;
};
/** 음수이면 괄호로 묶는다. 분수는 높은 괄호로 묶는다. */
export const wrapT = (t: string) =>
  !t.startsWith("-") ? t : t.includes("\\dfrac") ? `\\left(${t}\\right)` : `(${t})`;
const gcd2 = (a: number, b: number): number => (b ? gcd2(b, a % b) : Math.abs(a));
/** 공약수로 나누고 첫 계수를 양수로 만든 정수 계수 */
export function prim(cs: readonly number[]): number[] {
  const g = cs.reduce((a, c) => gcd2(a, c), 0) || 1;
  const first = cs.find((c) => c !== 0) ?? 1;
  return cs.map((c) => (c / g) * Math.sign(first) + 0);
}
/** `[x^2, xy, y^2, x, y, 상수]`의 식에 y=mx+n을 넣어 정리한 x의 이차식의 계수 */
export function intoY(
  [A, B, C, D, Ey, F]: readonly number[],
  m: number,
  n: number,
): [number, number, number] {
  return [A + B * m + C * m * m, B * n + 2 * C * m * n + D + Ey * m, C * n * n + Ey * n + F];
}
/** `[x^2, xy, y^2, x, y, 상수]`의 식에 x=py+d를 넣어 정리한 y의 이차식의 계수 */
export function intoX(
  [A, B, C, D, Ey, F]: readonly number[],
  p: number,
  d: number,
): [number, number, number] {
  return [A * p * p + B * p + C, 2 * A * p * d + B * d + D * p + Ey, A * d * d + D * d + F];
}
/** y 대신 일차식을 넣은 글. 계수는 `[x^2, xy, y^2, x, y, 상수]` */
export function putY(cs: readonly number[], lin: string): string {
  const L = `(${lin})`;
  const bodies = ["x^2", `x${L}`, `${L}^2`, "x", L, ""];
  let out = "";
  cs.forEach((c, i) => {
    out += term(c, bodies[i], !out);
  });
  return out;
}
/** x 대신 일차식을 넣은 글 */
export function putX(cs: readonly number[], lin: string): string {
  const L = `(${lin})`;
  const bodies = [`${L}^2`, `${L}y`, "y^2", L, "y", ""];
  let out = "";
  cs.forEach((c, i) => {
    out += term(c, bodies[i], !out);
  });
  return out;
}
/** 유리수 근을 가진 정수 계수 이차식의 두 근. 분자와 분모로 */
export function rootsOf([a, b, c]: readonly number[]): [[number, number], [number, number]] {
  const D = b * b - 4 * a * c;
  const s = Math.round(Math.sqrt(D));
  if (D < 0 || s * s !== D) throw Error(`유리수 근이 아닙니다. ${a} ${b} ${c}`);
  const one = (top: number): [number, number] => {
    const bottom = 2 * a;
    const g = gcd2(top, bottom) * Math.sign(bottom) || 1;
    return [top / g + 0, bottom / g];
  };
  return [one(-b - s), one(-b + s)].sort((u, v) => u[0] / u[1] - v[0] / v[1]) as [
    [number, number],
    [number, number],
  ];
}
/** 근의 글 */
export const rootT = ([n, d]: readonly [number, number]) => fr(n, d);
/** 유리수 근을 가진 이차식의 인수분해 */
export function factorT(cs: readonly number[], letter = "x"): string {
  const [[n1, d1], [n2, d2]] = rootsOf(cs);
  const k = cs[0] / (d1 * d2);
  const lead = k === 1 ? "" : k === -1 ? "-" : `${k}`;
  const one = (n: number, d: number) =>
    n ? `(${times1(d, letter)}${sgn(-n)})` : letter;
  if (n1 * d2 === n2 * d1) return `${lead}${one(n1, d1)}^2`;
  const [p, q] = [one(n1, d1), one(n2, d2)];
  // 문자 하나뿐인 인수를 앞에 둔다.
  return `${lead}${n2 === 0 ? q + p : p + q}`;
}
/** 유리수 근의 «또는» 글 */
export const rootsT = (cs: readonly number[], letter = "x") =>
  either(
    letter,
    rootsOf(cs).map(([n, d]) => fr(n, d)),
  );
/** 판별식의 글. `b^2-4ac` */
export function discT([a, b, c]: readonly number[]): string {
  const head = b ? `${wrap(b)}^2` : "";
  const tail = a === 1 ? `4\\times ${wrap(c)}` : `4\\times ${wrap(a)}\\times ${wrap(c)}`;
  return `${head}-${tail}`;
}
/** 정리한 이차방정식의 글과 공약수로 나눈 계수. 나눌 것이 있으면 «곧»으로 잇는다. */
export function settle(cs: readonly number[], letter = "x"): [string, number[]] {
  const p = prim(cs);
  const raw = `$${quadIn(cs as [number, number, number], letter)}=0$`;
  return [
    p.every((c, i) => c === cs[i])
      ? raw
      : `${raw}, 곧 $${quadIn(p as [number, number, number], letter)}=0$`,
    p,
  ];
}
/** 계수와 값의 곱의 글. 계수 1과 -1은 쓰지 않는다. */
export const by = (m: number, v: string) =>
  m === 1 ? v : m === -1 ? `-${wrapT(v)}` : `${m}\\times ${wrapT(v)}`;
/** 앞에 더하는 항으로서의 계수와 값의 곱 */
export const plusBy = (m: number, v: string) =>
  m > 0 ? `+${by(m, v)}` : `-${by(-m, v)}`;
/** 두 근을 가진 이차식의 계수. 앞의 수가 이차항의 계수이다. */
export const fromRoots = (a: number, r: number, s: number) =>
  [a, -a * (r + s), a * r * s] as const;
/** 한 문자의 이차식 `ax^2+bx+c`(문자 letter) */
export const quadIn = (
  [a, b, c]: readonly [number, number, number],
  letter = "x",
) => {
  let out = term(a, `${letter}^2`, true);
  out += term(b, letter, !out);
  out += term(c, "", !out);
  return out || "0";
};
/** 이차방정식을 인수분해한 꼴. `(x-1)(x+3)`, 같은 근이면 제곱 */
export function factored(a: number, r: number, s: number, letter = "x") {
  const one = (v: number) => (v ? `(${letter}${sgn(-v)})` : letter);
  const lead = a === 1 ? "" : a === -1 ? "-" : `${a}`;
  if (r === s) return `${lead}${one(r)}^2`;
  return `${lead}${r === 0 ? one(r) + one(s) : s === 0 ? one(s) + one(r) : one(r) + one(s)}`;
}
/** `$x=1$ 또는 $x=-3$` */
export const either = (letter: string, list: readonly (number | string)[]) =>
  [...new Set(list.map(String))].map((v) => `$${letter}=${v}$`).join(" 또는 ");

/**
 * 실제 계산 실수에서 나온 수만으로 오답 넷을 고른다. 정답에 이웃한 수로 채우지 않으므로 서로 다른 것이 넷보다
 * 적으면 던진다. under는 정답보다 작은 것을 몇 개 쓸지이고, 모자라면 다른 쪽에서 더 쓴다. 분수도 받는다.
 */
export function slips(
  v: number,
  list: readonly (readonly [number, string])[],
  under: number,
  show: (w: number) => string | number = (w) => w,
): Wrong[] {
  const close = (a: number, b: number) => Math.abs(a - b) < 1e-9;
  const once = list.filter(
    ([w], i) =>
      Number.isFinite(w) &&
      !close(w, v) &&
      list.findIndex(([u]) => close(u, w)) === i,
  );
  const [small, large] = [
    once.filter(([w]) => w < v),
    once.filter(([w]) => w > v),
  ];
  if (once.length < 4)
    throw Error(`정답 ${v}의 오답이 ${once.map(([w]) => w).join()}뿐입니다.`);
  const take = Math.min(small.length, Math.max(under, 4 - large.length));
  return [...small.slice(0, take), ...large.slice(0, 4 - take)].map(
    ([w, why]): Wrong => [show(w), why],
  );
}
/** 분모가 작은 유리수의 글. 수식 기호는 붙이지 않는다. */
export const ft = (w: number) => {
  for (let d = 1; d <= 60; d++) {
    const n = Math.round(w * d);
    if (Math.abs(n / d - w) < 1e-9) return fr(n, d);
  }
  throw Error(`분수로 쓸 수 없는 값 ${w}`);
};
/** 분수까지 쓰는 보기의 글 */
export const asFrac = (w: number) => `$${ft(w)}$`;
/** 일차식의 제곱 */
export const sq = (t: string) => `(${t})^2`;
/** 약분하기 전의 몫. 분모가 1이면 분자만 */
export const quot = (top: number, bottom: number) =>
  bottom === 1
    ? `${top}`
    : top < 0
      ? `-\\dfrac{${-top}}{${bottom}}`
      : `\\dfrac{${top}}{${bottom}}`;
/** 약분하기 전의 몫과 약분한 값. 같으면 한 번만 */
export const quotFr = (top: number, bottom: number) => {
  const [raw, done] = [quot(top, bottom), ft(top / bottom)];
  return raw === done ? raw : `${raw}=${done}`;
};
/** 판별식의 글과 값. `b^2-4ac=값` */
export const discV = (cs: readonly number[]) =>
  `${discT(cs)}=${cs[1] * cs[1] - 4 * cs[0] * cs[2]}`;
/**
 * 문자 k가 든 x의 이차식 `Ax^2+bkx+ck^2+d`의 글. 계수가 0인 항은 쓰지 않는다.
 */
export function withK(A: number, b: number, c: number, d: number): string {
  const part = (v: number, body: string) =>
    v ? `${v > 0 ? "+" : "-"}${Math.abs(v) === 1 ? "" : Math.abs(v)}${body}` : "";
  return `${times1(A, "x^2")}${part(b, "kx")}${part(c, "k^2")}${d ? sgn(d) : ""}`;
}
