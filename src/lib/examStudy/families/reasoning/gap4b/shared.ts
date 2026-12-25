/**
 * 중등 보강 2차 중3-1 서술형(2026-12-26) 공용 도우미 — 1차 서술형(`../gap4/shared.ts`)의 도우미에
 * 다항식 · 분수 · 값 목록을 쓰는 것만 더한다. 같은 유형의 객관식 · 단답은 `src/lib/middle/gap2/midG.ts` · `midH.ts` ·
 * `midI.ts` · `midJ.ts` 에 있고, 여기 사례는 그 수치와 겹치지 않게 골랐다.
 */
export {
  carry,
  fail,
  gcd,
  m,
  mark,
  need,
  readAll,
  type Case,
} from "../gap4/shared";
import { fail, gcd } from "../gap4/shared";

/** 항 `[계수, 문자]` 를 이어 쓴 다항식 — 계수 0 은 빼고, 1 · −1 은 문자 앞에서 숨긴다. */
export function poly(terms: readonly (readonly [number, string])[]): string {
  let out = "";
  for (const [c, v] of terms) {
    if (c === 0) continue;
    const abs = Math.abs(c);
    const body = v && abs === 1 ? v : `${abs}${v}`;
    out += c < 0 ? `-${body}` : out ? `+${body}` : body;
  }
  return out || "0";
}

/** 기약분수 — 부호는 앞으로, 분모가 1 이면 정수. */
export function fracTex(p: number, q: number): string {
  if (q === 0) fail();
  const g = gcd(p, q);
  let [a, b] = [p / g, q / g];
  if (b < 0) [a, b] = [-a, -b];
  if (b === 1) return `${a}`;
  return `${a < 0 ? "-" : ""}\\dfrac{${Math.abs(a)}}{${b}}`;
}

/** `k-3` · `k+2` · `k` — 문자에서 수를 뺀 일차식 */
export function minus(v: string, n: number): string {
  return n === 0 ? v : `${v}${n > 0 ? "-" : "+"}${Math.abs(n)}`;
}

/** 값 목록 `-4, -1, 1` */
export const values = (xs: readonly number[]) => xs.join(", ");

/** 정수 근을 범위 안에서 찾는다 — 답을 공식으로 꺼내지 않고 대어 본다(독립 풀이에서 쓴다). */
export function integerRoots(
  f: (k: number) => number,
  lo = -60,
  hi = 60,
): number[] {
  const out: number[] = [];
  for (let k = lo; k <= hi; k += 1) if (f(k) === 0) out.push(k);
  return out;
}
