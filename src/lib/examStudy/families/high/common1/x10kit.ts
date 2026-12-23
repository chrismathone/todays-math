/** HC10110 확장 판(`x10.ts` · `x10extra.ts`)이 함께 쓰는 열쇠와 작은 도구 */
import { aim, seat } from "../more";
import { P } from "../mp";
import type { HighCase } from "../spec";

export const gcd = (a: number, b: number): number =>
  b ? gcd(b, a % b) : Math.abs(a);
/**
 * 차시 전체의 «같은 수» 열쇠: 근 rs와 그 근에서의 함숫값 vs. 모든 근에 같은 수를 더한 것, 근의 부호를 모두 바꾼 것
 * (x를 -x로), 함숫값을 모두 같은 수배한 것(부호 포함)을 같은 열쇠로 본다. 나머지를 주고 함숫값을 묻는 문항과
 * 함숫값을 주고 나머지를 묻는 문항이 같은 열쇠가 된다(조건과 답을 맞바꾼 문항).
 */
export function points(rs: readonly number[], vs: readonly number[]): string {
  const g = vs.reduce((a, v) => gcd(a, v), 0) || 1;
  const forms = [1, -1].map((dir) => {
    const p = rs
      .map((r, i) => [dir * r, vs[i]] as const)
      .sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const lo = p[0][0];
    const first = p.find(([, v]) => v !== 0)?.[1] ?? 1;
    const k = Math.sign(first) * g;
    return p.map(([r, v]) => `${r - lo}:${v / k}`).join(",");
  });
  return `p:${forms.sort()[0]}`;
}
/** 근들만의 열쇠(나누어떨어지는 문항). 평행이동과 x를 -x로 바꾼 것을 지운다. */
export const zerosKey = (rs: readonly number[]) =>
  points(
    rs,
    rs.map(() => 0),
  ).replace("p:", "z:");
/**
 * 유형 안의 열쇠: 점 (근, 함숫값)들에서 평행이동, x를 -x로 바꾼 것, 함숫값에 모두 같은 수를 더한 것(`shift`)을
 * 지운다. 배수는 지우지 않는다(유형 안에서는 수가 다른 문항으로 센다).
 */
export function shape(
  rs: readonly number[],
  vs: readonly number[],
  shift = false,
  extra: readonly number[] = [],
): string {
  return [1, -1]
    .map((dir) => {
      const p = rs
        .map((r, i) => [dir * r, vs[i]] as const)
        .sort((a, b) => a[0] - b[0]);
      const lo = p[0][0];
      const base = shift ? p[0][1] : 0;
      return `${p.map(([r, v]) => `${r - lo}:${v - base}`).join(",")}|${extra.map((e) => dir * e - lo)}`;
    })
    .sort()[0];
}
/** 두 글 가운데 작은 것 */
export const least = (...keys: string[]) => [...keys].sort()[0];
export const distinct = (vs: readonly number[]) =>
  new Set(vs).size === vs.length;
/** 정답 자리를 조건마다 돌린다(수가 보기인 객관식). */
export const turn = (item: HighCase, ...args: unknown[]) =>
  aim(item, seat(args));
/** 두 점 (r, u), (s, v)를 지나는 일차 이하의 식의 계수 [m, b]. 정수가 아니면 undefined */
export function line(
  r: number,
  u: number,
  s: number,
  v: number,
): [number, number] | undefined {
  if (r === s || (u - v) % (r - s) !== 0) return undefined;
  const m = (u - v) / (r - s);
  return [m, u - m * r];
}
/** 세 점을 지나는 이차 이하의 식의 계수 [a, b, c]. 정수가 아니면 undefined */
export function quad(
  rs: readonly number[],
  vs: readonly number[],
): [number, number, number] | undefined {
  const [r, s, t] = rs;
  const [u, v, w] = vs;
  if (!distinct([r, s, t])) return undefined;
  const den = (s - r) * (t - r) * (t - s);
  const num = (w - u) * (s - r) - (v - u) * (t - r);
  if (num % den !== 0) return undefined;
  const a = num / den;
  const d1 = v - u - a * (s * s - r * r);
  if (d1 % (s - r) !== 0) return undefined;
  const b = d1 / (s - r);
  const c = u - a * r * r - b * r;
  return [a, b, c];
}
/** 계수 목록의 식에 v를 넣은 값 */
export const evalAt = (cs: readonly number[], v: number) =>
  cs.reduce((acc, c) => acc * v + c, 0);
/** 일차 이하 · 이차 이하의 식을 글로 (계수 목록, 높은 차수부터) */
export const texOf = (cs: readonly number[]) => P.coef(cs).tex;
/** 계수 목록끼리 같은가 */
export const sameCs = (a: readonly number[], b: readonly number[]) => {
  const pad = (c: readonly number[]) =>
    [...Array(Math.max(0, 4 - c.length)).fill(0), ...c].join(",");
  return pad(a) === pad(b);
};
