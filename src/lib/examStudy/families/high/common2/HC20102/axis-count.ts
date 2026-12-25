/**
 * 2-10 · 2-27 이 같이 쓰는 셈: 두 점 A(a₁, a₂), B(b₁, b₂) 에 대하여 PA²+PB²=k 인 점 P 가운데 좌표축 위의 점.
 *
 * x축 위의 P(t, 0): 2t² − 2s₁t + K − k = 0 (s₁ = a₁+b₁, K = OA²+OB²) — D₁/4 = s₁² − 2(K−k) = 2(k − m₁), m₁ = K − s₁²/2.
 * y축 위의 P(0, t): 같은 꼴에 s₂ = a₂+b₂ — m₂ = K − s₂²/2. 원점은 두 축에 함께 있고 그 값은 K 이다.
 * 점의 개수 = (x축의 근의 수) + (y축의 근의 수) − (k = K 이면 1).
 */
import { ft, minus } from "./kit";

export type AxisArgs = [a1: number, a2: number, b1: number, b2: number];

export function axisParts(...[a1, a2, b1, b2]: AxisArgs) {
  const s1 = a1 + b1;
  const s2 = a2 + b2;
  const K = a1 * a1 + a2 * a2 + b1 * b1 + b2 * b2;
  const m1 = K - (s1 * s1) / 2;
  const m2 = K - (s2 * s2) / 2;
  const M = Math.max(m1, m2);
  const m = Math.min(m1, m2);
  /** k 에서 좌표축 위의 점의 개수 */
  const count = (k: number) => {
    const c = (mm: number) => (k > mm ? 2 : k === mm ? 1 : 0);
    return c(m1) + c(m2) - (k === K ? 1 : 0);
  };
  return { s1, s2, K, m1, m2, M, m, count };
}

/** 같은 수: K 와 {|s₁|, |s₂|} 가 같으면 축 대칭 · 맞바꿈으로 같은 셈이다 */
export const axisKey = (...x: AxisArgs) => {
  const p = axisParts(...x);
  return `${p.K}:${[Math.abs(p.s1), Math.abs(p.s2)].sort((u, v) => u - v).join(",")}`;
};

/** 꼴이 맞는가: 꼭짓점이 정수이고 원점이 아니며 두 축의 최솟값이 다르다 */
export function axisBad(...x: AxisArgs): string | false {
  const [a1, a2, b1, b2] = x;
  const p = axisParts(...x);
  if ([a1, a2, b1, b2].includes(0)) return "점이 축 위에 있다";
  if (p.s1 % 2 || p.s2 % 2) return "최솟값이 정수가 아니다";
  if (p.s1 === 0 || p.s2 === 0) return "꼭짓점이 원점이다";
  if (Math.abs(p.s1) === Math.abs(p.s2)) return "두 축의 최솟값이 같다";
  if (p.m <= 0) return "최솟값이 양수가 아니다";
  return false;
}

/** 해설의 두 줄: 두 축의 방정식과 판별식 */
export function axisLines(...x: AxisArgs): [string, string] {
  const [a1, a2, b1, b2] = x;
  const p = axisParts(...x);
  const sq = (v: number) => `(${minus("t", v)})^2`;
  const line = (
    D: string,
    axis: string,
    at: string,
    u1: number,
    v1: number,
    u2: number,
    v2: number,
    s: number,
    mm: number,
  ) =>
    `${axis} 위의 점 $\\mathrm{P}${at}$에 대하여 $\\overline{\\mathrm{PA}}^2+\\overline{\\mathrm{PB}}^2=${sq(u1)}+${v1 * v1}+${sq(u2)}+${v2 * v2}=k$, 곧 $2t^2${s > 0 ? "-" : "+"}${2 * Math.abs(s)}t+${p.K}-k=0$이다. 판별식을 $${D}$라 하면 $\\dfrac{${D}}{4}=${s * s}-2(${p.K}-k)=${Number.isInteger(mm) ? `2(k-${mm})` : `2k-${2 * mm}`}$이므로 ${axis} 위의 점은 $k>${ft(mm)}$이면 두 개, $k=${ft(mm)}$이면 한 개, $k<${ft(mm)}$이면 없다.`;
  return [
    line("D_1", "$x$축", "(t, 0)", a1, a2, b1, b2, p.s1, p.m1),
    line("D_2", "$y$축", "(0, t)", a2, a1, b2, b1, p.s2, p.m2),
  ];
}
