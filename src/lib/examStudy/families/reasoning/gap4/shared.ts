/**
 * 중등 보강 4차(2026-12-25) 서술형 갈래의 공용 도우미 — 은행에 없던 다섯 유형의 서술형 판.
 * 같은 유형의 객관식·단답은 `src/lib/middle/gap2/midF.ts` 에 있고, 여기 사례는 그 수치와 겹치지 않게 골랐다.
 */
import type { MethodMark, ReasoningCase } from "../types";

export const m = String.raw;

/** 점 이름 — `\mathrm{AB}` */
export const r = (s: string) => m`\mathrm{${s}}`;
export const seg = (s: string) => m`\overline{\mathrm{${s}}}`;
export const ang = (s: string) => m`\angle\mathrm{${s}}`;
export const line = (s: string) => m`\overleftrightarrow{\mathrm{${s}}}`;
export const arc = (s: string) => m`\overset{\frown}{\mathrm{${s}}}`;
export const tri = (s: string) => m`\triangle\mathrm{${s}}`;
export const deg = (n: number | string) => m`${n}^{\circ}`;

export const mark = (
  full: string,
  partial: string,
  alternative: string,
  error: string,
): MethodMark => ({ full, partial, alternative, error });

export function fail(): never {
  throw Error("주어진 조건으로 답이 하나로 정해지지 않는다.");
}
export function need(ok: boolean): asserts ok {
  if (!ok) fail();
}

/** 정규식 하나로 발문 전체를 읽는다 — 한 글자라도 다르면 던진다. */
export function readAll(content: string, re: RegExp): string[] {
  const hit = re.exec(content);
  if (!hit) fail();
  return hit.slice(1);
}

export const gcd = (a: number, b: number): number =>
  b ? gcd(b, a % b) : Math.abs(a);
/** 기약분수 `\dfrac{p}{q}` (q=1 이면 정수) */
export function frac(p: number, q: number): string {
  const g = gcd(p, q);
  const [a, b] = [p / g, q / g];
  return b === 1 ? `${a}` : m`\dfrac{${a}}{${b}}`;
}

export type Case = ReasoningCase;
