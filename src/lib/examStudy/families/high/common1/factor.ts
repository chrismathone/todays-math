/** 인수분해 차시들이 함께 쓰는 저작 도구 */
import { P } from "../mp";

/** 인수들의 곱. 단항식은 맨 앞에, 잇달아 같은 인수는 거듭제곱으로 쓴다. */
export function prod(...fs: readonly P[]): string {
  const texts = fs.map((f) => f.par);
  const order = [
    ...texts.filter((t) => !t.startsWith("(")),
    ...texts.filter((t) => t.startsWith("(")),
  ];
  const runs: [string, number][] = [];
  for (const t of order) {
    const last = runs.at(-1);
    if (last && last[0] === t) last[1]++;
    else runs.push([t, 1]);
  }
  return runs.map(([t, k]) => (k > 1 ? `${t}^${k}` : t)).join("");
}
export const mulAll = (...fs: readonly P[]) =>
  fs.reduce((a, b) => a.times(b), P.num(1));
/** 1보다 큰 자연수의 서로 다른 소인수 */
export function primeFactors(v: number): number[] {
  const out: number[] = [];
  for (let p = 2; v > 1; p++)
    if (v % p === 0) {
      out.push(p);
      while (v % p === 0) v /= p;
    }
  return out;
}
export const prime = (v: number) => v > 1 && primeFactors(v)[0] === v;
export const span = (a: number, b: number) =>
  Array.from({ length: Math.max(0, b - a + 1) }, (_, i) => a + i);
/** 제곱수의 양의 제곱근. 제곱수가 아니면 undefined */
export function rootOf(v: number): number | undefined {
  const r = v < 0 ? NaN : Math.round(Math.sqrt(v));
  return r * r === v ? r : undefined;
}
