/**
 * HC20205 저작 쪽의 수와 집합 도움(유형이 아니다 — spec 이 없다). 검산(`check`)은 이 파일의 `parseRoster` 만 쓴다 —
 * 보기의 글을 집합으로 읽는 일이라 답을 내는 계산이 아니다.
 *
 * 집합은 늘 정렬 · 중복 제거한 수 목록이다.
 */

export const span = (lo: number, hi: number) =>
  Array.from({ length: Math.max(0, hi - lo + 1) }, (_, i) => lo + i);
export const sum = (xs: readonly number[]) => xs.reduce((a, b) => a + b, 0);
export const divisors = (n: number) => span(1, Math.abs(n)).filter((d) => n % d === 0);
export const isPrime = (v: number) => v > 1 && divisors(v).length === 2;
/** 정렬 · 중복 제거 */
export const norm = (xs: readonly number[]) => [...new Set(xs)].sort((a, b) => a - b);
export const minus = (a: readonly number[], b: readonly number[]) => norm(a.filter((x) => !b.includes(x)));
export const cap = (a: readonly number[], b: readonly number[]) => norm(a.filter((x) => b.includes(x)));
export const cup = (a: readonly number[], b: readonly number[]) => norm([...a, ...b]);
export const sameSet = (a: readonly number[], b: readonly number[]) => norm(a).join() === norm(b).join();
/** 원소나열 TeX — 공집합은 \varnothing */
export const rosterTex = (xs: readonly number[]) => (xs.length ? `\\{${norm(xs).join(", ")}\\}` : "\\varnothing");
/** 보기 «$\{1, 2\}$» · «$\varnothing$» 를 수 목록으로 */
export function parseRoster(choice: string): number[] | undefined {
  const t = choice.trim().replace(/^\$|\$$/g, "").trim();
  if (t === "\\varnothing") return [];
  const m = /^\\\{([-\d, ]+)\\\}$/.exec(t);
  return m ? m[1].split(",").map((s) => Number(s.trim())) : undefined;
}
/** 조합의 수 nCk */
export function choose(n: number, k: number): number {
  if (k < 0 || k > n) return 0;
  let r = 1;
  for (let i = 1; i <= k; i += 1) r = (r * (n - k + i)) / i;
  return Math.round(r);
}
/** 이어 쓰는 항의 부호 */
export const signed = (v: number) => (v < 0 ? `${v}` : `+${v}`);
/** 수 목록을 «$1$, $2$»로 */
export const listMath = (xs: readonly (number | string)[]) => xs.map((v) => `$${v}$`).join(", ");
/** 원소를 더하는 식 */
export const sumTex = (xs: readonly number[]) => xs.join("+").replace(/\+-/g, "-") || "0";
/** 모든 부분집합 */
export function subsetsOf<T>(xs: readonly T[]): T[][] {
  const out: T[][] = [];
  for (let m = 0; m < 1 << xs.length; m += 1) out.push(xs.filter((_, i) => m & (1 << i)));
  return out;
}
/**
 * 오답 후보에서 넷을 고른다 — 보기가 크기 차례로 놓이는 수 보기에서 정답 번호가 몰리지 않게.
 * t%3 이 0 이면 앞의 넷 · 1 이면 작은 넷 · 2 이면 큰 넷.
 */
export function pickFour<W extends readonly [number, string]>(list: readonly W[], t: number): W[] {
  if (list.length <= 4) return [...list];
  const sorted = [...list].sort((a, b) => a[0] - b[0]);
  return t % 3 === 1 ? sorted.slice(0, 4) : t % 3 === 2 ? sorted.slice(-4) : list.slice(0, 4);
}
/** 값이 같은 오답은 앞의 것 하나만, 정답과 같은 값은 뺀다 */
export function distinctWrongs<W extends readonly [number, string]>(list: readonly W[], right: number): W[] {
  const seen = new Set([right]);
  return list.filter((w) => !seen.has(w[0]) && !!seen.add(w[0]));
}
/**
 * 보기가 수의 차례로 설 때 정답이 d 번째(0 부터)에 오도록 오답 넷을 고른다 — 정답보다 작은 오답 d 개와 큰 오답 4−d 개.
 * 그렇게 고를 수 없으면 d 에서 가장 가까운 자리로(HC20203 `pickAt` 과 같다 — 값이 같은 오답은 먼저 걸러 둔다).
 */
export function pickAt<W extends readonly [number, string]>(list: readonly W[], right: number, d: number): W[] {
  const all = distinctWrongs(list, right);
  const lo = all.filter((w) => w[0] < right).sort((a, b) => b[0] - a[0]);
  const hi = all.filter((w) => w[0] > right).sort((a, b) => a[0] - b[0]);
  const fits = (k: number) => k >= 0 && k <= 4 && lo.length >= k && hi.length >= 4 - k;
  const want = ((d % 5) + 5) % 5;
  const order = [0, 1, -1, 2, -2, 3, -3, 4, -4].map((x) => want + x).filter(fits);
  if (!order.length) return all.slice(0, 4);
  const k = order[0];
  return [...lo.slice(0, k), ...hi.slice(0, 4 - k)];
}
