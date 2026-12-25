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
import { reline, remark, retext } from "../../more";
import { more, type HighCase, type HighExpansion } from "../../spec";
import { grid, span } from "../grid";
import { at, ends, lineT, peak, product2, split, top, type Tri } from "./kit";
import { addTo, foldForward, geo, pick, ranges, within } from "./xsame";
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
      "linear-condition-two-variables": more<
        [number, number, number, number, number, number]
      >({
        domain:
          "x+my=s(m은 ±1~±3, s는 2~6), 식 Ax²+By²+Cx(A, B는 ±1, ±2, C는 -4~4)",
        when: "y를 남긴 이차식의 이차항의 계수가 0이 아니고, 꼭짓점의 y좌표와 그때의 값이 정수이다.",
        branch: "최솟값을 구함 / 최댓값을 구함",
        load: "답과 상수항의 절댓값 40 이하",
        each: () =>
          pick(
            grid(
              [1, -1, 2, -2, 3, -3],
              span(2, 6),
              [1, -1, 2, -2],
              [1, -1, 2, -2],
              span(-4, 4),
              UNDER,
            ),
            "linear-condition-two-variables",
          ),
        test: (m, s, A, B, C) => {
          const g: Tri = [
            A * m * m + B,
            -2 * A * s * m - C * m || 0,
            A * s * s + C * s,
          ];
          if (!g[0]) return "이차식이 아님";
          const [h, k] = top(g);
          const x0 = s - m * h;
          return (
            (!Number.isInteger(h) && "꼭짓점이 정수가 아님") ||
            (!within(40, k, g[2]) && "값이 큼") ||
            // HC10213 검토: 최대(최소)가 되는 x나 y가 0이면 «한 문자를 0으로 놓은» 잘못으로도 정답이 나온다.
            ((h === 0 || x0 === 0) && "최대가 되는 문자가 0") ||
            // 문자의 값을 답해도 맞는 문항
            ((k === h || k === x0) && "답이 문자의 값과 같음")
          );
        },
        // 식 전체의 부호를 바꾼 것(최대 ↔ 최소)과 조건식의 부호(m의 부호)는 같은 판단이다. HC10213 검토: x를 평행이동하면
        // x의 일차항이 생기므로(공개-2와 1이 그 짝), 일차항의 유무는 열쇠에서 지운다.
        twin: (m, _s, A, B) => lcKey(m, A, B),
        same: (m, _s, A, B) => [lcKey(m, A, B)],
        // HC10213 검토: 오답을 적힌 잘못대로 다시 계산한다.
        patch: (
          item: HighCase,
          m: number,
          s: number,
          A: number,
          B: number,
          C: number,
          under: number,
        ) => {
          const g: Tri = [
            A * m * m + B,
            -2 * A * s * m - C * m || 0,
            A * s * s + C * s,
          ];
          const [h, k] = top(g);
          const noC: Tri = [A * m * m + B, -2 * A * s * m || 0, A * s * s];
          const kc = top(noC)[1];
          const name = g[0] > 0 ? "최솟값" : "최댓값";
          return rewrongs(item, () =>
            split(
              k,
              [
                [g[2], "$y$의 값을 $0$으로 놓고 그때의 식의 값을 답했다."],
                [2 * g[2] - k, "완전제곱식으로 고칠 때 빼야 할 수를 더했다."],
                [h, `식의 값이 아니라 ${name}을 가지는 $y$의 값을 답했다.`],
                [
                  s - m * h,
                  `식의 값이 아니라 ${name}을 가지는 $x$의 값을 답했다.`,
                ],
                ...(C && Number.isInteger(kc)
                  ? [
                      [
                        kc,
                        "$x$의 일차항을 빠뜨리고 남은 식의 " +
                          name +
                          "을 구했다.",
                      ] as [number, string],
                    ]
                  : []),
              ],
              under,
            ),
          );
        },
        // 공개한 다섯 문항이 3 · 2로 나뉘어 갈래마다 반(넷)까지 채우면 셋이 끝이다.
        count: 3,
      }),
      "height-between-two-times": more<[number, number, number, number]>({
        domain:
          "높이 -5(t-h)²+k(h는 2~5초, k는 45~180의 5의 배수), 시간 lo~hi(lo는 1~6, 길이 2~4)",
        when: "가장 높은 때가 시간의 양 끝이 아니고, 그 시간 동안 공이 지면 위에 있다.",
        branch: "가장 높은 때가 주어진 시간에 속함 / 속하지 않음",
        load: "높이 200 m 이하",
        each: () =>
          pick(
            grid(
              [2, 3, 4, 5],
              span(9, 36).map((v) => 5 * v),
              ranges(1, 6, 4),
            ).map(
              ([h, k, [lo, hi]]) =>
                [h, k, lo, hi] as [number, number, number, number],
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
        // HC10213 검토: 발문이 단위(m)를 물었으므로 결론에 단위를 붙인다.
        patch: (
          item: HighCase,
          h: number,
          k: number,
          lo: number,
          hi: number,
        ) => {
          const e = ends(peak(-5, h, k), lo, hi);
          return reline(
            item,
            item.steps.length - 1,
            `따라서 두 높이의 차는 $${e.max}-${e.min}=${e.max - e.min}\\,\\mathrm{m}$이다.`,
          );
        },
        // 공개한 판(3 · 2)과 합쳐 갈래마다 반을 넘기지 않으면 하나뿐이다.
        count: 1,
      }),
      "price-for-largest-sales": more<[number, number, number, number, 1 | -1]>(
        {
          domain:
            "가격 p는 600~2400, 판매량 c는 60~300, 한 번에 바꾸는 값 d는 50, 100, 판매량의 변화 e는 2, 4, 5, 10",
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
          // HC10213 검토: 가격과 판매량의 관계(판매량 = c - e(P-p)/d)가 같으면 출발 가격과 올리고 내리는 방향만 다른 같은
          // 문항이다(공개-18과 5). 판매량이 0이 되는 가격으로도 막는다.
          same: (p, c, d, e, way) => [
            psKey(p, c, d, e, way),
            `pz:${p + (c * d) / e}`,
          ],
          // 결론에 단위(원)를 붙인다.
          patch: (item: HighCase) =>
            retext(item, /=(\d+)\$이고, 이때/, "=$1$$원이고, 이때"),
          count: 3,
        },
      ),
      "nonnegative-linear-condition": more<
        [number, number, number, number, number]
      >({
        domain:
          "mx+y=s(m은 1~3, s는 2~9, s는 m의 배수), 식 Ax²+By²+Cx(A는 ±1~3, B는 ±1, ±2, C는 -6~6)",
        when: "x를 남긴 이차식의 축이 범위 0≤x≤s/m의 끝이 아니고, 축이 범위 안이면 꼭짓점의 값이 정수이다.",
        branch: "꼭짓점이 범위 안에 있음 / 없음",
        load: "값의 절댓값 40 이하",
        each: () =>
          pick(
            grid(
              [1, 2, 3],
              span(2, 9),
              [1, -1, 2, -2, 3, -3],
              [1, -1, 2, -2],
              span(-6, 6),
            ),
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
        domain:
          "y²=ax+b(a는 ±1~±4, b는 -9~9에서 a의 배수), 식 x²+y²+Cx(C는 -8~8에서 0이 아님)",
        when: "숨은 범위의 끝 -b/a가 정수이고 축과 같지 않으며, 최솟값을 가지는 x에서 y²이 제곱수이다.",
        branch: "꼭짓점이 숨은 범위에 속함 / 속하지 않음",
        load: "값의 절댓값 40 이하",
        each: () =>
          pick(
            grid([1, -1, 2, -2, 3, -3, 4, -4], span(-9, 9), span(-8, 8)),
            "square-condition-restricts",
          ),
        test: (a, b, C) => {
          if (!C) return "x항이 없음";
          if (b % a) return "끝이 정수가 아님";
          const bound = -b / a;
          const h = -(a + C) / 2;
          if (!Number.isInteger(h)) return "축이 정수가 아님";
          if (h === bound) return "축이 끝";
          const g: Tri = [1, a + C, b];
          const inside = a > 0 ? h >= bound : h <= bound;
          const x = inside ? h : bound;
          return (
            (!sq(a * x + b) && "y가 정수가 아님") ||
            (!within(40, at(g, x)) && "값이 큼") ||
            // HC10213 검토: 꼭짓점이 숨은 범위에 들면 «x가 모든 실수»로 풀어도 답이 같아 범위가 답에 쓰이지 않는다.
            (inside && "꼭짓점이 범위 안")
          );
        },
        twin: (a, b, C) => sqKey(a, b, C),
        same: (a, b, C) => [sqKey(a, b, C)],
        // HC10213 검토: y²=t(t≥0)로 놓는 풀이와 축을 말하지 않는 풀이를 허용하고, g(x)를 세우는 단계를 기준 2에 넣는다.
        patch: (item: HighCase) =>
          addTo(
            foldForward(
              addTo(
                item,
                0,
                2,
                "$y^2=t$로 놓고 $t\\ge 0$을 밝혀 $x$를 $t$의 식으로 나타낸 뒤 $t$의 이차함수로 풀어도 된다.",
              ),
              1,
            ),
            1,
            2,
            "축을 말하지 않고, 완전제곱식에서 $x$가 범위의 끝에서 멀어질수록 제곱하는 부분이 커짐을 들어 범위의 끝에서 최솟값을 가짐을 보여도 된다.",
          ),
        // 꼭짓점이 숨은 범위 밖인 갈래 하나만 남아 갈래 상한(공개분과 합친 수의 절반)에 맞춘다. 공개분에 그 갈래가
        // 이미 셋이어서 하나만 더할 수 있다.
        count: 1,
      }),
      "remainder-links-coefficients": more<
        [number, number, number, number, number]
      >({
        domain:
          "x-c(c는 ±1~±3)로 나눈 나머지 R은 -12~12, a의 범위 lo~hi(lo는 -4~4, 길이 2~6)",
        when: "ab의 그래프의 축이 a의 범위의 끝이 아니고, 축이 범위 안이면 꼭짓점의 값이 정수이다.",
        branch: "최댓값(c>0) · 최솟값(c<0)과 꼭짓점이 범위 안에 있음 / 없음",
        load: "값의 절댓값 40 이하",
        each: () =>
          pick(
            grid(
              [1, -1, 2, -2, 3, -3],
              span(-12, 12),
              ranges(-4, 4, 6),
              UNDER,
            ).map(
              ([c, R, [lo, hi], u]) =>
                [c, R, lo, hi, u] as [number, number, number, number, number],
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
        // HC10213 검토: 공개 판의 오답 가운데 «부호를 잘못 썼다» · «이차항을 빠뜨렸다»는 그 잘못으로 세운 식의 최댓값
        // (최솟값)이 아니라 정답의 a에서의 값이었고, «축이 범위에 드는지 살피지 않았다»는 축이 안일 때와 밖일 때의 잘못이
        // 다른데 글이 같았다. 적힌 잘못대로 세운 식을 범위에서 다시 풀어 보기를 짓는다.
        patch: (
          item: HighCase,
          c: number,
          R: number,
          lo: number,
          hi: number,
          under: number,
        ) => {
          const B = R - c * c;
          const up = c < 0;
          const best = (f: Tri) => {
            const e = ends(f, lo, hi);
            return up ? e.min : e.max;
          };
          const f: Tri = [-c, B, 0];
          const e = ends(f, lo, hi);
          const v = best(f);
          const name = up ? "최솟값" : "최댓값";
          const tips = [at(f, lo), at(f, hi)];
          return rewrongs(item, () =>
            split(
              v,
              [
                [
                  up ? e.max : e.min,
                  `${name} 대신 ${up ? "최댓값" : "최솟값"}을 답했다.`,
                ],
                e.inside
                  ? [
                      up ? Math.min(...tips) : Math.max(...tips),
                      "꼭짓점을 살피지 않고 양 끝의 값만 견주었다.",
                    ]
                  : [e.k, "축이 범위 밖에 있는데도 꼭짓점의 값을 답했다."],
                [
                  best([c, B, 0]),
                  `나머지정리로 얻은 식에서 $a$의 부호를 잘못 써 $b=${lineT(c, B, "a")}$로 놓고 ${name}을 구했다.`,
                ],
                [
                  best([-c, R, 0]),
                  `나머지정리에서 $x^2$에 넣은 값 $${c * c}$를 빠뜨려 $b=${lineT(-c, R, "a")}$로 놓고 ${name}을 구했다.`,
                ],
                [
                  B - c * (up ? e.minAt : e.maxAt),
                  `$ab$의 ${name}이 아니라 그때의 $b$의 값을 답했다.`,
                ],
              ],
              under,
            ),
          );
        },
        count: 4,
      }),
      "equal-ratio-three-variables": more<
        [number, number, number, number, number]
      >({
        domain:
          "x-a=(y-b)/p=(z-c)/r(p는 2, 3, r은 2~4, a, b, c는 -9~9에서 0이 아님)",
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
          const [h, k] = top([
            1 + p * p + r * r,
            -2 * (a + p * b + r * c),
            a * a + b * b + c * c,
          ]);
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
        domain:
          "x+y=s(s는 2, 4, 6, 8), 식 x³+y³+Bx²y²+Cxy(B는 ±1, ±2, C는 -12~24)",
        when: "곱 p의 범위 0≤p≤s²/4에서 축이 끝이 아니고, 축이 범위 안이면 꼭짓점의 값이 정수이다.",
        branch: "볼록한 방향과 꼭짓점이 범위 안에 있음 / 없음",
        load: "값의 절댓값 600 이하",
        each: () =>
          pick(
            grid([2, 4, 6, 8], [1, -1, 2, -2], span(-12, 24)),
            "sum-of-cubes-fixed-sum",
          ),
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
        twin: (s, B, C) =>
          `cb:${Math.sign(B)}|${geo(top([B, C - 3 * s, s ** 3])[0], 0, (s * s) / 4)}`,
        same: (s, B, C) => [
          `cb:${Math.sign(B)}|${geo(top([B, C - 3 * s, s ** 3])[0], 0, (s * s) / 4)}`,
        ],
        count: 4,
      }),
      "cross-term-two-steps": more<
        [number, number, number, number, number, number, number, number]
      >({
        domain:
          "(x-jy-e)²+A(y-h)²+k(j는 ±1, ±2, e는 -3~3, A는 1~3, h는 -3~3, k는 -6~6), y의 범위 lo~hi(lo는 -3~4, 길이 2~6)",
        when: "y에 대한 이차식의 축이 y의 범위의 끝이 아니다.",
        branch: "꼭짓점이 범위 안에 있음 / 없음",
        load: "값의 절댓값 40 이하",
        each: () =>
          pick(
            grid(
              [1, -1, 2, -2],
              span(-3, 3),
              [1, 2, 3],
              span(-3, 3),
              span(-6, 6),
              ranges(-3, 4, 6),
              UNDER,
            ).map(
              ([j, e, A, h, k, [lo, hi], u]) =>
                [j, e, A, h, k, lo, hi, u] as [
                  number,
                  number,
                  number,
                  number,
                  number,
                  number,
                  number,
                  number,
                ],
            ),
            "cross-term-two-steps",
          ),
        test: (j, e, A, h, k, lo, hi) => {
          if (!off(h, lo, hi)) return "축이 끝";
          const G = peak(A, h, k);
          if (!within(40, ...values(G, lo, hi))) return "값이 큼";
          const r = ends(G, lo, hi);
          // HC10213 검토: 최소가 되는 x가 0이면 x=0을 넣기만 해도, 더한 식 (jy+e)²을 통째로 빼지 않아도 정답이 나온다.
          const xs = j * r.minAt + e;
          const kept: Tri = [G[0] + j * j, G[1] + 2 * j * e, G[2] + e * e];
          return (
            (xs === 0 && "최소가 되는 x가 0") ||
            (ends(kept, lo, hi).min === r.min &&
              "더한 식을 빼지 않아도 같음") ||
            ((r.min === xs || r.min === r.minAt) && "답이 문자의 값과 같음")
          );
        },
        // HC10213 재검토 5: 상수항 · 평행이동 · 부호를 빼고 이차항의 계수와 꼭짓점이 범위 안인지로 견준다(33 = 공개-126).
        twin: (j, _e, A, h, _k, lo, hi) => ctKey(j, A, h, lo, hi),
        same: (j, _e, A, h, _k, lo, hi) => [ctKey(j, A, h, lo, hi)],
        // HC10213 검토: 오답을 적힌 잘못대로 다시 계산한다. «축이 범위에 드는지 살피지 않았다»는 축이 안일 때와 밖일 때를
        // 나누고, «더한 수를 빼지 않았다»는 상수 e²만 빼지 않은 것으로 좁히며, 최댓값은 G(y)의 최댓값이라고 적는다.
        patch: (
          item: HighCase,
          j: number,
          e: number,
          A: number,
          h: number,
          k: number,
          lo: number,
          hi: number,
          under: number,
        ) => {
          const G = peak(A, h, k);
          const r = ends(G, lo, hi);
          const v = r.min;
          const tips = [at(G, lo), at(G, hi)];
          return rewrongs(item, () =>
            split(
              v,
              [
                r.inside
                  ? [
                      Math.min(...tips),
                      "꼭짓점을 살피지 않고 $G(y)$의 양 끝의 값만 견주었다.",
                    ]
                  : [
                      k,
                      "축이 범위 밖에 있는데도 $G(y)$의 꼭짓점의 값을 답했다.",
                    ],
                ...(e
                  ? [
                      [
                        v + e * e,
                        `완전제곱식을 만들며 빼야 할 식 가운데 상수 $${e * e}$를 빼지 않았다.`,
                      ] as [number, string],
                    ]
                  : []),
                [r.max, "$G(y)$의 최솟값이 아니라 최댓값을 답했다."],
                ...(lo <= 0 && 0 <= hi
                  ? [
                      [G[2], "$y=0$을 넣은 $G(0)$의 값을 답했다."] as [
                        number,
                        string,
                      ],
                    ]
                  : []),
                [
                  j * r.minAt + e,
                  "식의 값이 아니라 최솟값을 가지는 $x$의 값을 답했다.",
                ],
                [
                  r.minAt,
                  "식의 값이 아니라 최솟값을 가지는 $y$의 값을 답했다.",
                ],
              ],
              under,
            ),
          );
        },
        count: 3,
      }),
    },
    extra: x13Extra,
    // 차시 전체 «같은 수» 열쇠를 켠다(HC10213 검토 — HC10212와 같은 기준). 유형마다 제 머리글자의 열쇠를 쓴다.
    same: {},
  },
  q13,
);

/** 조건식 x+my=s에서 식 Ax²+By²(+Cx)의 꼴(식 전체의 부호를 지우고, 평행이동으로 생기는 일차항은 보지 않는다) */
function lcKey(m: number, A: number, B: number) {
  const s = Math.sign(A);
  return `lc:${Math.abs(m)}|${A * s}|${B * s}`;
}
/**
 * 오답을 다시 지을 때 실제 잘못이 넷보다 적으면 보기를 비운다(고르는 단계가 `realWrong`으로 버린다). 공개한 조건을
 * 다시 만들 때(갈래와 답을 셀 때)는 보기를 쓰지 않으므로 던지지 않는다.
 */
function rewrongs(item: HighCase, make: () => HighCase["wrong"]): HighCase {
  try {
    return { ...item, wrong: make() };
  } catch {
    return { ...item, wrong: [] };
  }
}
function psKey(p: number, c: number, d: number, e: number, way: number) {
  const [h] = top(product2(p, way * d, c, -way * e));
  const limit = way > 0 ? c / e : p / d;
  return `ps:${way}|${h}|${limit}`;
}
/** cross-term-two-steps: x를 없앤 뒤 y의 이차식의 계수(A)와 x의 짝(|j|), 꼭짓점이 범위 안인지만 남긴다 */
function ctKey(j: number, A: number, h: number, lo: number, hi: number) {
  return `ct:${A}|${Math.abs(j)}|${lo < h && h < hi ? "in" : "out"}`;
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
  const [h] = top([
    1 + p * p + r * r,
    -2 * (a + p * b + r * c),
    a * a + b * b + c * c,
  ]);
  return `er:${p}|${r}|${Math.sign(h)}`;
}
