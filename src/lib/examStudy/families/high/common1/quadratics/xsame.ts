/**
 * 이차함수 차시(HC10212~)의 확장 판이 쓰는 «같은 꼴» 열쇠와 후보 도구. 공용 `same.ts`는 고치지 않고 여기에 둔다.
 *
 * 제한된 범위에서 이차함수 a(x-h)²+k를 살피는 문항은 축에서 범위의 두 끝까지의 거리 (h-lo, hi-h)만이 풀이의
 * 판단을 정한다. 평행이동(x → x+c), 좌우 대칭(x → c-x), 함숫값의 배수와 더하는 상수(a, k), x의 배수(이차함수에서는
 * 함숫값의 배수와 같다)를 지우면 두 거리의 비만 남는다. 비가 같은 두 문항은 «수만 바꾼 같은 문항»이다.
 */
import { spread } from "../grid";

const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : Math.abs(a));
/**
 * 축 h와 범위 [lo, hi]의 꼴. 두 거리를 최대공약수로 나누고 작은 것부터 쓴다(대칭이면 두 거리가 맞바뀐다).
 * 축이 범위 밖이면 한 거리가 음수이다. 축이 끝에 있으면 `0,1`.
 */
export function geo(h: number, lo: number, hi: number): string {
  const [p, q] = [h - lo, hi - h];
  if (!Number.isInteger(p * 2) || !Number.isInteger(q * 2)) throw Error(`축이 정수가 아닙니다: ${h}`);
  const [u, v] = [p * 2, q * 2];
  const g = gcd(Math.abs(u), Math.abs(v)) || 1;
  const [s, t] = [u / g, v / g];
  return `${Math.min(s, t)},${Math.max(s, t)}`;
}
/** 범위에서 이차함수의 최댓값 · 최솟값을 구하는 문항들이 함께 쓰는 열쇠(묻는 값 · 조건과 답의 자리가 달라도 같다) */
export const core = (h: number, lo: number, hi: number) => `f:${geo(h, lo, hi)}`;

/** 후보를 섞어 앞의 일부만 쓴다. 섞는 차례는 유형마다 정해져 있다. */
export const pick = <T>(list: readonly T[], salt: string, n = 2000): T[] =>
  spread(list, salt).slice(0, n);
/** 범위의 양 끝. 왼쪽 끝은 from~to, 길이는 2~maxL */
export const ranges = (from: number, to: number, maxL: number) => {
  const out: [number, number][] = [];
  for (let lo = from; lo <= to; lo++)
    for (let L = 2; L <= maxL; L++) out.push([lo, lo + L]);
  return out;
};
/** 정수 목록의 절댓값이 모두 lim 이하 */
export const within = (lim: number, ...values: number[]) =>
  values.every((v) => Number.isInteger(v) && Math.abs(v) <= lim);
