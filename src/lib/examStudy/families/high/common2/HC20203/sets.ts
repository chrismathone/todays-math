/**
 * HC20203 저작 쪽의 집합 자료구조와 지면 글(유형이 아니다 — spec 이 없다). 검산(`check`)은 이 파일을 쓰지 않는다.
 *
 * 원소는 정수 또는 집합(집합을 원소로 갖는 집합)이다. 집합은 늘 정규화한다 — 같은 원소는 하나, 열쇠 차례.
 * ∈ · ⊂ 의 판정은 이 자료구조로 계산한다(글자로 판정하지 않는다).
 */

export type SetV = { readonly set: readonly El[] };
export type El = number | SetV;

export function keyOf(e: El): string {
  if (typeof e === "number") return `${e + 0}`;
  return `{${e.set.map(keyOf).join(",")}}`;
}
function order(a: El, b: El): number {
  if (typeof a === "number" && typeof b === "number") return a - b;
  if (typeof a === "number") return -1;
  if (typeof b === "number") return 1;
  if (a.set.length !== b.set.length) return a.set.length - b.set.length;
  const [x, y] = [keyOf(a), keyOf(b)];
  return x < y ? -1 : x > y ? 1 : 0;
}
export function setOf(list: readonly El[]): SetV {
  const seen = new Map<string, El>();
  for (const e of list) if (!seen.has(keyOf(e))) seen.set(keyOf(e), e);
  return { set: [...seen.values()].sort(order) };
}
export const EMPTY: SetV = { set: [] };
export const has = (a: SetV, e: El) => a.set.some((x) => keyOf(x) === keyOf(e));
/** a ⊂ b */
export const within = (a: SetV, b: SetV) => a.set.every((x) => has(b, x));
export const sameSet = (a: SetV, b: SetV) => keyOf(a) === keyOf(b);
export const size = (a: SetV) => a.set.length;
export const nums = (a: SetV): number[] =>
  a.set.map((e) => {
    if (typeof e !== "number") throw Error("수가 아닌 원소입니다.");
    return e;
  });

/** 원소 하나의 TeX — 공집합은 \varnothing */
export function elTex(e: El): string {
  if (typeof e === "number") return `${e}`;
  return e.set.length ? setTex(e) : "\\varnothing";
}
/** 집합의 TeX — \{1, 2\}. 공집합은 \varnothing */
export function setTex(a: SetV): string {
  if (!a.set.length) return "\\varnothing";
  return `\\{${a.set.map(elTex).join(", ")}\\}`;
}
/** 원소나열(작은 것부터) */
export const rosterTex = (xs: readonly (number | string)[]) =>
  `\\{${xs.join(", ")}\\}`;

/* ── 수 ─────────────────────────────────────────────────────────────── */

export const span = (lo: number, hi: number) =>
  Array.from({ length: Math.max(0, hi - lo + 1) }, (_, i) => lo + i);
export const divisors = (n: number) =>
  span(1, Math.abs(n)).filter((d) => n % d === 0);
export const sum = (xs: readonly number[]) => xs.reduce((a, b) => a + b, 0);
export const isPrime = (v: number) => v > 1 && divisors(v).length === 2;
/** 조합의 수 nCk */
export function choose(n: number, k: number): number {
  if (k < 0 || k > n) return 0;
  let r = 1;
  for (let i = 1; i <= k; i += 1) r = (r * (n - k + i)) / i;
  return Math.round(r);
}
/** 원소를 더하는 식 — 0 은 더하지 않고, +- 는 - 로 */
export const sumTex = (xs: readonly number[]) =>
  xs
    .filter((v) => v !== 0)
    .join("+")
    .replace(/\+-/g, "-") || "0";
/** 이어 쓰는 항의 부호 */
export const signed = (v: number) => (v < 0 ? `${v}` : `+${v}`);
/** 곱의 식에서 음수를 괄호로 */
export const term = (v: number) => (v < 0 ? `(${v})` : `${v}`);
/** 수 목록을 «$1$, $2$»로 */
export const listMath = (xs: readonly (number | string)[]) =>
  xs.map((v) => `$${v}$`).join(", ");
/** 모든 부분집합(원소 차례대로, 공집합부터) */
export function subsetsOf<T>(xs: readonly T[]): T[][] {
  const out: T[][] = [];
  for (let m = 0; m < 1 << xs.length; m += 1)
    out.push(xs.filter((_, i) => m & (1 << i)));
  return out;
}

/**
 * 수 오답 후보에서 넷을 고른다. 보기는 크기 차례로 놓이므로, 늘 앞의 넷만 쓰면 정답 번호가 한두 자리에 몰린다.
 * t=0 은 앞의 넷 · 1 은 작은 넷 · 2 는 큰 넷. 고른 오답은 모두 그 설명대로 계산한 값이다.
 */
/**
 * 보기가 수의 차례로 설 때 정답이 d 번째(0 부터)에 오도록 오답 넷을 고른다 — 정답보다 작은 오답 d 개와 큰 오답 4−d 개.
 * 그렇게 고를 수 없으면 d 에서 가장 가까운 자리로. 조건의 꼴로 정답 번호가 정해지지 않게 문항마다 d 를 달리 준다.
 */
export function pickAt<W extends readonly [number, string]>(list: readonly W[], right: number, d: number): W[] {
  // 정답에 가까운 오답부터 쓴다(목록의 앞쪽 = 흔한 잘못이 먼저 오도록 목록 차례는 지키지 않는다)
  const lo = list.filter((w) => w[0] < right).sort((a, b) => b[0] - a[0]);
  const hi = list.filter((w) => w[0] > right).sort((a, b) => a[0] - b[0]);
  const fits = (k: number) => k >= 0 && k <= 4 && lo.length >= k && hi.length >= 4 - k;
  const want = ((d % 5) + 5) % 5;
  const order = [0, 1, -1, 2, -2, 3, -3, 4, -4].map((x) => want + x).filter(fits);
  if (!order.length) return list.slice(0, 4) as W[];
  const k = order[0];
  return [...lo.slice(0, k), ...hi.slice(0, 4 - k)];
}
export function pickFour<W extends readonly [number, string]>(list: readonly W[], t: number): W[] {
  if (list.length <= 4) return [...list];
  const sorted = [...list].sort((a, b) => a[0] - b[0]);
  return t % 3 === 1 ? sorted.slice(0, 4) : t % 3 === 2 ? sorted.slice(-4) : list.slice(0, 4);
}
