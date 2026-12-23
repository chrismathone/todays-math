/**
 * HC10213 이차함수의 최대·최소(2) — 확장 판 (공통수학1 3만 문항 계획 3절).
 *
 * 공개한 `q13.ts`는 고치지 않는다. 공개한 유형마다 새 조건을 고르는 법(`more`)을 적고, 새 구조는 `x13extra.ts`에
 * 둔다. «같은 수» 열쇠는 유형마다 판단을 정하는 꼴만 남긴다: 범위에서 이차함수를 살피는 유형은 축에서 범위의 두
 * 끝까지의 거리의 비(`xsame.ts`의 `geo`), 그 밖의 유형은 한 문자를 없앤 뒤의 식의 꼴이다. 평행이동 · 좌우 대칭 ·
 * 부호 · 배수 · 더하는 상수만 다른 문항은 같은 열쇠를 가진다.
 *
 * 한 유형에서 «상수만 달라 판단이 같은 묶음»은 늘린 문항만 세어 갈래마다 다섯까지다(총괄 기준).
 * 고르기 전에 발문 변조 거름(`xmut.ts`)을 지난다.
 *
 * 늘리지 않는 유형과 까닭:
 * - rectangle-with-changing-sides · wire-into-square-and-rectangle · fence-with-partitions ·
 *   inner-quadrilateral-smallest-area · rectangle-in-right-triangle · open-box-side-area · two-moving-points-triangle ·
 *   square-and-rectangle-on-segment · two-bikes-at-crossing · triangle-in-square · board-on-house-wall ·
 *   demand-line-from-graph: 그림(치수선 · 점의 자리)이 조건과 함께 바뀌어야 하고, 길이를 바꾼 것은 넓이의 배수이거나
 *   범위의 꼴이 같은 문항이다. 그림의 꼴을 바꾸는 것은 새 구조로 따로 세운다.
 * - profit-with-price-limits · whole-steps-two-prices · tax-in-two-stages · stretch-rate-from-maximum: 값의 단위
 *   (가격 · 비율)를 함께 맞추어야 하는 조건이라 수만 바꾸면 «가격을 몇 배 한 같은 문항»이 된다.
 * - statements-on-fixed-sum: 명제 표(`claims`)에 얼린 문항이다.
 * - conjugate-condition-minimum: 판단을 정하는 꼴(허수부분의 계수 m)이 다섯 문항에 이미 다 쓰였다.
 * - group-fare-with-capacity: 정원에서 최대가 되는 갈래는 답(인원)이 발문의 정원 그대로여서 쓸 수 없고, 꼭짓점 갈래만으로는
 *   공개한 판(3 · 2)과 합쳐 반을 넘길 수 없어 하나밖에 늘지 않는다.
 * - gap-of-two-real-roots: 공개한 다섯 문항의 정답이 이미 ⑤에 셋이다. (α-β)²의 최댓값과 최솟값의 합은 늘 양수라
 *   오답(차 · 최댓값 · 판별식의 4분의 1)보다 커서 늘린 문항도 ⑤가 되어 쏠림을 키운다.
 * - three-variables-two-conditions: 공개한 다섯 문항 가운데 넷이 «아래쪽 끝이 0» 갈래라 이미 반을 넘었다. 다른 갈래로
 *   셋 이상을 더해야 하는데, z의 범위 · 축의 꼴이 서로 다른 조건이 둘뿐이다(끝이 정수인 조건이 드물다).
 */
import { more, type HighExpansion } from "../../spec";
import { grid, span } from "../grid";
import { at, peak, product2, top, type Tri } from "./kit";
import { geo, pick, ranges, within } from "./xsame";
import { q13 } from "./q13";
import { x13Extra } from "./x13extra";
import { guarded } from "./xmut";

const UNDER = [0, 1, 2, 3, 4];
const off = (h: number, lo: number, hi: number) => h !== lo && h !== hi;
/** 축이 반정수 이하의 분수가 아니어서 `geo`로 꼴을 읽을 수 있다 */
const half = (h: number) => Number.isInteger(2 * h);
const values = (f: Tri, lo: number, hi: number) => {
  const [h, k] = top(f);
  return [at(f, lo), at(f, hi), ...(lo < h && h < hi ? [k] : [])];
};
const sq = (v: number) => v >= 0 && Number.isInteger(Math.sqrt(v));

/** 고르기 전에 발문 변조 거름(`xmut.ts`)을 지나게 한다. */
export const x13: HighExpansion = guarded(
  {
    lesson: "HC10213",
    more: {
      "linear-condition-two-variables": more<[number, number, number, number, number, number]>({
        domain: "x+my=s(m은 ±1~±3, s는 2~6), 식 Ax²+By²+Cx(A, B는 ±1, ±2, C는 -4~4)",
        when: "y를 남긴 이차식의 이차항의 계수가 0이 아니고, 꼭짓점의 y좌표와 그때의 값이 정수이다.",
        branch: "최솟값을 구함 / 최댓값을 구함",
        load: "답과 상수항의 절댓값 40 이하",
        each: () =>
          pick(
            grid([1, -1, 2, -2, 3, -3], span(2, 6), [1, -1, 2, -2], [1, -1, 2, -2], span(-4, 4), UNDER),
            "linear-condition-two-variables",
          ),
        test: (m, s, A, B, C) => {
          const g: Tri = [A * m * m + B, -2 * A * s * m - C * m || 0, A * s * s + C * s];
          if (!g[0]) return "이차식이 아님";
          const [h, k] = top(g);
          return (!Number.isInteger(h) && "꼭짓점이 정수가 아님") || (!within(40, k, g[2]) && "값이 큼");
        },
        // 식 전체의 부호를 바꾼 것(최대 ↔ 최소)과 조건식의 부호(m의 부호)는 같은 판단이다.
        twin: (m, _s, A, B, C) => lcKey(m, A, B, C),
        same: (m, _s, A, B, C) => [lcKey(m, A, B, C)],
        // 공개한 다섯 문항이 3 · 2로 나뉘어 갈래마다 반(넷)까지 채우면 셋이 끝이다.
        count: 3,
      }),
      "height-between-two-times": more<[number, number, number, number]>({
        domain: "높이 -5(t-h)²+k(h는 2~5초, k는 45~180의 5의 배수), 시간 lo~hi(lo는 1~6, 길이 2~4)",
        when: "가장 높은 때가 시간의 양 끝이 아니고, 그 시간 동안 공이 지면 위에 있다.",
        branch: "가장 높은 때가 주어진 시간에 속함 / 속하지 않음",
        load: "높이 200 m 이하",
        each: () =>
          pick(
            grid([2, 3, 4, 5], span(9, 36).map((v) => 5 * v), ranges(1, 6, 4)).map(
              ([h, k, [lo, hi]]) => [h, k, lo, hi] as [number, number, number, number],
            ),
            "height-between-two-times",
          ),
        test: (h, k, lo, hi) => {
          const f = peak(-5, h, k);
          return (
            (!off(h, lo, hi) && "축이 끝") ||
            // 던지는 때(t=0)의 높이도 0 이상이어야 한다(공개한 판의 식은 모두 그렇다).
            (Math.min(at(f, 0), at(f, lo), at(f, hi)) < 0 && "지면 아래") ||
            (k > 200 && "값이 큼")
          );
        },
        // 높이의 차는 꼭짓점의 높이 k에 닿지 않는다. 축에서 두 끝까지의 거리의 비만 판단을 정한다.
        twin: (h, _k, lo, hi) => `ht:${geo(h, lo, hi)}`,
        same: (h, _k, lo, hi) => [`ht:${geo(h, lo, hi)}`],
        // 공개한 판(3 · 2)과 합쳐 갈래마다 반을 넘기지 않으면 하나뿐이다.
        count: 1,
      }),
      "price-for-largest-sales": more<[number, number, number, number, 1 | -1]>({
        domain: "가격 p는 600~2400, 판매량 c는 60~300, 한 번에 바꾸는 값 d는 50, 100, 판매량의 변화 e는 2, 4, 5, 10",
        when: "판매 금액이 최대인 횟수가 자연수이고 판매량(올릴 때)이나 가격(내릴 때)이 0이 되는 횟수보다 작다.",
        branch: "가격을 올릴 때 / 내릴 때",
        load: "횟수 30 이하",
        each: () =>
          pick(
            grid(
              [600, 800, 900, 1000, 1200, 1500, 2000, 2400],
              span(3, 15).map((v) => 20 * v),
              [50, 100],
              [2, 4, 5, 10],
              [1, -1] as const,
            ),
            "price-for-largest-sales",
          ),
        test: (p, c, d, e, way) => {
          const [h] = top(product2(p, way * d, c, -way * e));
          const limit = way > 0 ? c / e : p / d;
          return (
            ((!Number.isInteger(h) || h <= 0) && "횟수가 자연수가 아님") ||
            (h >= limit && "범위 밖") ||
            (h > 30 && "횟수가 큼")
          );
        },
        // 가격과 한 번에 바꾸는 값, 판매량과 그 변화를 같은 배수로 바꾼 것은 같은 문항이다. 남는 것은 횟수의 꼴이다.
        twin: (p, c, d, e, way) => psKey(p, c, d, e, way),
        same: (p, c, d, e, way) => [psKey(p, c, d, e, way)],
        count: 3,
      }),
      "nonnegative-linear-condition": more<[number, number, number, number, number]>({
        domain: "mx+y=s(m은 1~3, s는 2~9, s는 m의 배수), 식 Ax²+By²+Cx(A는 ±1~3, B는 ±1, ±2, C는 -6~6)",
        when: "x를 남긴 이차식의 축이 범위 0≤x≤s/m의 끝이 아니고, 축이 범위 안이면 꼭짓점의 값이 정수이다.",
        branch: "꼭짓점이 범위 안에 있음 / 없음",
        load: "값의 절댓값 40 이하",
        each: () =>
          pick(
            grid([1, 2, 3], span(2, 9), [1, -1, 2, -2, 3, -3], [1, -1, 2, -2], span(-6, 6)),
            "nonnegative-linear-condition",
          ),
        test: (m, s, A, B, C) => {
          if (s % m) return "끝이 정수가 아님";
          const g: Tri = [A + B * m * m, -2 * B * s * m + C, B * s * s];
          if (!g[0]) return "이차식이 아님";
          const [h] = top(g);
          return (
            (!half(h) && "축이 분수") ||
            (!off(h, 0, s / m) && "축이 끝") ||
            (!within(40, ...values(g, 0, s / m)) && "값이 큼")
          );
        },
        twin: (m, s, A, B, C) => nnKey(m, s, A, B, C),
        same: (m, s, A, B, C) => [nnKey(m, s, A, B, C)],
        count: 3,
      }),
      "square-condition-restricts": more<[number, number, number]>({
        domain: "y²=ax+b(a는 ±1~±4, b는 -9~9에서 a의 배수), 식 x²+y²+Cx(C는 -8~8에서 0이 아님)",
        when: "숨은 범위의 끝 -b/a가 정수이고 축과 같지 않으며, 최솟값을 가지는 x에서 y²이 제곱수이다.",
        branch: "꼭짓점이 숨은 범위에 속함 / 속하지 않음",
        load: "값의 절댓값 40 이하",
        each: () =>
          pick(grid([1, -1, 2, -2, 3, -3, 4, -4], span(-9, 9), span(-8, 8)), "square-condition-restricts"),
        test: (a, b, C) => {
          if (!C) return "x항이 없음";
          if (b % a) return "끝이 정수가 아님";
          const bound = -b / a;
          const h = -(a + C) / 2;
          if (!Number.isInteger(h)) return "축이 정수가 아님";
          if (h === bound) return "축이 끝";
          const g: Tri = [1, a + C, b];
          const x = (a > 0 ? h >= bound : h <= bound) ? h : bound;
          return (!sq(a * x + b) && "y가 정수가 아님") || (!within(40, at(g, x)) && "값이 큼");
        },
        twin: (a, b, C) => sqKey(a, b, C),
        same: (a, b, C) => [sqKey(a, b, C)],
        count: 3,
      }),
      "remainder-links-coefficients": more<[number, number, number, number, number]>({
        domain: "x-c(c는 ±1~±3)로 나눈 나머지 R은 -12~12, a의 범위 lo~hi(lo는 -4~4, 길이 2~6)",
        when: "ab의 그래프의 축이 a의 범위의 끝이 아니고, 축이 범위 안이면 꼭짓점의 값이 정수이다.",
        branch: "최댓값(c>0) · 최솟값(c<0)과 꼭짓점이 범위 안에 있음 / 없음",
        load: "값의 절댓값 40 이하",
        each: () =>
          pick(
            grid([1, -1, 2, -2, 3, -3], span(-12, 12), ranges(-4, 4, 6), UNDER).map(
              ([c, R, [lo, hi], u]) => [c, R, lo, hi, u] as [number, number, number, number, number],
            ),
            "remainder-links-coefficients",
          ),
        test: (c, R, lo, hi) => {
          const f: Tri = [-c, R - c * c, 0];
          const [h] = top(f);
          return (
            (!half(h) && "축이 분수") ||
            (!off(h, lo, hi) && "축이 끝") ||
            (!within(40, ...values(f, lo, hi)) && "값이 큼")
          );
        },
        twin: (c, R, lo, hi) => `rl:${geo((R - c * c) / (2 * c), lo, hi)}`,
        same: (c, R, lo, hi) => [`rl:${geo((R - c * c) / (2 * c), lo, hi)}`],
        count: 4,
      }),
      "equal-ratio-three-variables": more<[number, number, number, number, number]>({
        domain: "x-a=(y-b)/p=(z-c)/r(p는 2, 3, r은 2~4, a, b, c는 -9~9에서 0이 아님)",
        when: "공통인 값 t의 꼭짓점이 0이 아닌 정수이고 최솟값이 정수이다.",
        branch: "공통인 값이 양수 / 음수",
        load: "최솟값 200 이하",
        each: () =>
          pick(
            grid(span(-9, 9), span(-9, 9), [2, 3], span(-9, 9), [2, 3, 4]),
            "equal-ratio-three-variables",
          ),
        test: (a, b, p, c, r) => {
          if (!a || !b || !c) return "0인 상수";
          const [h, k] = top([1 + p * p + r * r, -2 * (a + p * b + r * c), a * a + b * b + c * c]);
          return (
            ((!Number.isInteger(h) || !h) && "꼭짓점이 0이 아닌 정수가 아님") ||
            ((!Number.isInteger(k) || k > 200) && "값이 정수가 아니거나 큼")
          );
        },
        // 판단은 «t로 놓고 세 문자를 t의 일차식으로 나타내는 것» 하나이다. 비의 꼴(p, r)과 꼭짓점의 부호만 남긴다.
        twin: (a, b, p, c, r) => erKey(a, b, p, c, r),
        same: (a, b, p, c, r) => [erKey(a, b, p, c, r)],
        count: 3,
      }),
      "sum-of-cubes-fixed-sum": more<[number, number, number]>({
        domain: "x+y=s(s는 2, 4, 6, 8), 식 x³+y³+Bx²y²+Cxy(B는 ±1, ±2, C는 -12~24)",
        when: "곱 p의 범위 0≤p≤s²/4에서 축이 끝이 아니고, 축이 범위 안이면 꼭짓점의 값이 정수이다.",
        branch: "볼록한 방향과 꼭짓점이 범위 안에 있음 / 없음",
        load: "값의 절댓값 600 이하",
        each: () => pick(grid([2, 4, 6, 8], [1, -1, 2, -2], span(-12, 24)), "sum-of-cubes-fixed-sum"),
        test: (s, B, C) => {
          const f: Tri = [B, C - 3 * s, s ** 3];
          const hi = (s * s) / 4;
          const [h] = top(f);
          return (
            (!half(h) && "축이 분수") ||
            (!off(h, 0, hi) && "축이 끝") ||
            (!within(600, ...values(f, 0, hi)) && "값이 큼")
          );
        },
        twin: (s, B, C) => `cb:${Math.sign(B)}|${geo(top([B, C - 3 * s, s ** 3])[0], 0, (s * s) / 4)}`,
        same: (s, B, C) => [`cb:${Math.sign(B)}|${geo(top([B, C - 3 * s, s ** 3])[0], 0, (s * s) / 4)}`],
        count: 4,
      }),
      "cross-term-two-steps": more<[number, number, number, number, number, number, number, number]>({
        domain: "(x-jy-e)²+A(y-h)²+k(j는 ±1, ±2, e는 -3~3, A는 1~3, h는 -3~3, k는 -6~6), y의 범위 lo~hi(lo는 -3~4, 길이 2~6)",
        when: "y에 대한 이차식의 축이 y의 범위의 끝이 아니다.",
        branch: "꼭짓점이 범위 안에 있음 / 없음",
        load: "값의 절댓값 40 이하",
        each: () =>
          pick(
            grid([1, -1, 2, -2], span(-3, 3), [1, 2, 3], span(-3, 3), span(-6, 6), ranges(-3, 4, 6), UNDER).map(
              ([j, e, A, h, k, [lo, hi], u]) =>
                [j, e, A, h, k, lo, hi, u] as [number, number, number, number, number, number, number, number],
            ),
            "cross-term-two-steps",
          ),
        test: (_j, _e, A, h, k, lo, hi) =>
          (!off(h, lo, hi) && "축이 끝") || (!within(40, ...values(peak(A, h, k), lo, hi)) && "값이 큼"),
        twin: (_j, _e, _A, h, _k, lo, hi) => `ct:${geo(h, lo, hi)}`,
        same: (_j, _e, _A, h, _k, lo, hi) => [`ct:${geo(h, lo, hi)}`],
        count: 3,
      }),
    },
    extra: x13Extra,
  },
  q13,
);

/** 조건식 x+my=s에서 식 Ax²+By²+Cx의 꼴(식 전체의 부호를 지운다) */
function lcKey(m: number, A: number, B: number, C: number) {
  const s = Math.sign(A);
  return `lc:${Math.abs(m)}|${A * s}|${B * s}|${C ? 1 : 0}`;
}
function psKey(p: number, c: number, d: number, e: number, way: number) {
  const [h] = top(product2(p, way * d, c, -way * e));
  const limit = way > 0 ? c / e : p / d;
  return `ps:${way}|${h}|${limit}`;
}
function nnKey(m: number, s: number, A: number, B: number, C: number) {
  const g: Tri = [A + B * m * m, -2 * B * s * m + C, B * s * s];
  return `nn:${Math.sign(g[0])}|${geo(top(g)[0], 0, s / m)}`;
}
function sqKey(a: number, b: number, C: number) {
  const bound = -b / a;
  const h = -(a + C) / 2;
  const inside = a > 0 ? h >= bound : h <= bound;
  return `sq:${inside}|${Math.abs(h - bound)}`;
}
function erKey(a: number, b: number, p: number, c: number, r: number) {
  const [h] = top([1 + p * p + r * r, -2 * (a + p * b + r * c), a * a + b * b + c * c]);
  return `er:${p}|${r}|${Math.sign(h)}`;
}
