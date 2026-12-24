/**
 * 집합과 명제(HC202xx) 저작 쪽의 집합 자료구조 — 공용 틀에 기대지 않는 순수 함수.
 *
 * 원소는 정수 · 유리수 · 가우스 정수(a+bi) · 집합(집합을 원소로 갖는 집합)이다. 집합은 늘 정규화한다:
 * 같은 원소는 하나만 두고 열쇠 차례로 놓는다. 오답은 정규화 «전»의 목록에서 만든다(같은 값을 두 번 센 오류).
 * 검산(`h20201check.ts` 등)은 이 파일을 가져오지 않는다.
 */

/** 가우스 정수 a+bi */
export type Gauss = { readonly re: number; readonly im: number };
export type SetV = { readonly set: readonly El[] };
export type El = number | Gauss | SetV;

const isSet = (e: El): e is SetV => typeof e === "object" && "set" in e;
const isGauss = (e: El): e is Gauss => typeof e === "object" && "re" in e;

/** 원소의 열쇠. 수는 값, 가우스 정수는 a+bi, 집합은 원소 열쇠를 차례로 놓은 {…} */
export function keyOf(e: El): string {
  if (typeof e === "number") {
    if (!Number.isFinite(e)) throw Error("유한한 수가 아닙니다.");
    return `${e + 0}`;
  }
  if (isGauss(e))
    return e.im === 0
      ? `${e.re + 0}`
      : `${e.re + 0}${e.im < 0 ? "" : "+"}${e.im + 0}i`;
  return `{${e.set.map(keyOf).join(",")}}`;
}

/** 정렬 차례: 수(작은 것부터) → 가우스 정수 → 집합 */
function rank(e: El): [number, number, number, string] {
  if (typeof e === "number") return [0, e, 0, ""];
  if (isGauss(e)) return e.im === 0 ? [0, e.re, 0, ""] : [1, e.re, e.im, ""];
  return [2, e.set.length, 0, keyOf(e)];
}
function order(a: El, b: El): number {
  const [x, y] = [rank(a), rank(b)];
  for (let i = 0; i < 3; i += 1)
    if (x[i] !== y[i]) return (x[i] as number) - (y[i] as number);
  return x[3] < y[3] ? -1 : x[3] > y[3] ? 1 : 0;
}

/** 목록을 집합으로 — 같은 원소는 하나, 열쇠 차례. 허수부가 0 인 가우스 정수는 수로 바꾼다. */
export function setOf(list: readonly El[]): SetV {
  const seen = new Map<string, El>();
  for (const raw of list) {
    const e = isGauss(raw) && raw.im === 0 ? raw.re : raw;
    const k = keyOf(e);
    if (!seen.has(k)) seen.set(k, e);
  }
  return { set: [...seen.values()].sort(order) };
}
export const size = (a: SetV) => a.set.length;
export const has = (a: SetV, e: El) => a.set.some((x) => keyOf(x) === keyOf(e));
/** a ⊂ b */
export const within = (a: SetV, b: SetV) => a.set.every((x) => has(b, x));
export const sameSet = (a: SetV, b: SetV) => keyOf(a) === keyOf(b);
export const nums = (a: SetV): number[] =>
  a.set.map((e) => {
    if (typeof e !== "number") throw Error("수가 아닌 원소입니다.");
    return e;
  });

/** lo 이상 hi 이하의 정수 */
export const span = (lo: number, hi: number) =>
  Array.from({ length: Math.max(0, hi - lo + 1) }, (_, i) => lo + i);
export const divisors = (n: number) =>
  span(1, Math.abs(n)).filter((d) => n % d === 0);
export const sum = (xs: readonly number[]) => xs.reduce((a, b) => a + b, 0);
export const gcd = (a: number, b: number): number =>
  b === 0 ? Math.abs(a) : gcd(b, a % b);

/** {x op y ∣ x∈A, y∈B} — 정규화 전의 값 목록과 집합 */
export function opSet(
  a: readonly number[],
  b: readonly number[],
  op: (x: number, y: number) => number,
): { values: number[]; set: SetV } {
  const values = a.flatMap((x) => b.map((y) => op(x, y)));
  return { values, set: setOf(values) };
}

/** 가우스 정수의 곱과 거듭제곱(지수는 정수 — 음수이면 켤레를 쓴다: i⁻¹ = −i) */
export const g = (re: number, im = 0): Gauss => ({ re, im });
export const gAdd = (x: Gauss, y: Gauss) => g(x.re + y.re, x.im + y.im);
export const gMul = (x: Gauss, y: Gauss) =>
  g(x.re * y.re - x.im * y.im, x.re * y.im + x.im * y.re);
/** iᵏ (k 는 정수) */
export function iPow(k: number): Gauss {
  const r = ((k % 4) + 4) % 4;
  return [g(1), g(0, 1), g(-1), g(0, -1)][r];
}
/** 가우스 정수의 TeX — 0 · 1 · i · −i · 1+i · 2i … */
export function gTex(x: Gauss): string {
  const im =
    x.im === 0 ? "" : x.im === 1 ? "i" : x.im === -1 ? "-i" : `${x.im}i`;
  if (x.re === 0) return im || "0";
  if (!im) return `${x.re}`;
  return `${x.re}${im.startsWith("-") ? "" : "+"}${im}`;
}
/** 집합의 TeX — \{1, 2, 3\} */
export function setTex(a: SetV): string {
  const one = (e: El): string =>
    typeof e === "number" ? `${e}` : isSet(e) ? setTex(e) : gTex(e);
  return `\\{${a.set.map(one).join(", ")}\\}`;
}
