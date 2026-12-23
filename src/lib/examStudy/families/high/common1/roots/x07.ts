/**
 * HC10207 절댓값 기호를 포함한 방정식 — 확장 판 (공통수학1 3만 문항 계획 3절).
 *
 * 공개한 `c07a.ts` · `c07b.ts`는 고치지 않는다. 공개한 유형마다 새 조건을 고르는 법(`more`)을 적고, 새 구조는
 * `x07extra.ts`에 둔다. 차시 전체의 «같은 수» 열쇠는 방정식이 실제로 내는 실근과 버린 값의 목록에서 배수 · 부호
 * (x를 -x로)를 지운 것이다(`absKey`). 평행이동(x를 x+h로)은 유형마다 `twin`이 막는다. 상수만 다른 묶음은 늘린
 * 문항을 다섯까지 둔다.
 *
 * 늘리지 않는 유형과 까닭은 보고서(`high-common1-expand-g-20261224.md`)의 HC10207 절에 적었다 — 공개한 객관식은
 * 보기를 이웃한 수로 채워(`split`) 실제 잘못의 값 넷을 새로 지어야 하고, 심화 유형은 조건이 여럿에 얽혀 있다.
 */
import { more, type HighExpansion } from "../../spec";
import { sgn } from "../../mp";
import { grid, nonzero, span, spread } from "../grid";
import { rootsOf, size, type Solved } from "./absolute";
import { line } from "./c07kit";
import { x07Extra } from "./x07extra";

const isSquare = (v: number) => v >= 0 && Number.isInteger(Math.sqrt(v));
/**
 * 실근(과 버린 값)의 목록에서 배수와 부호를 지운 «같은 수» 열쇠. 실근 둘인 문항과 그 실근을 같은 배로 늘이거나
 * 부호를 바꾼 문항이 같은 열쇠가 된다.
 */
export function absKey(
  kept: readonly number[],
  cast: readonly number[] = [],
): string {
  const all = [...kept, ...cast];
  const big = Math.max(...all.map(Math.abs), 0);
  if (!big) return `a:${kept.length}:0`;
  const write = (sign: number) => {
    const f = (vs: readonly number[]) =>
      vs
        .map((v) => (sign * v) / big)
        .sort((a, b) => a - b)
        .map((v) => (Math.abs(v) < 1e-9 ? 0 : v).toFixed(6))
        .join(",");
    return `${f(kept)}|${f(cast)}`;
  };
  return `a:${[write(1), write(-1)].sort()[0]}`;
}
const keyOf = (r: Solved) => absKey(r.kept.map(size), r.cast.map(size));
const keyOfText = (equation: string) => [keyOf(rootsOf(equation))];
const lead = (b: number) =>
  `${b > 0 ? "+" : "-"}${Math.abs(b) === 1 ? "" : Math.abs(b)}`;

export const x07: HighExpansion = {
  lesson: "HC10207",
  same: {},
  more: {
    /* ── 기본 ── */
    "linear-with-one-side-absolute": more<[number, number, number]>({
      domain: "|x-p|=ax+q에서 p는 ±1~6, a는 ±2, ±3, q는 ±1~10",
      when: "두 범위에서 구한 값 x=(q+p)/(1-a), x=(p-q)/(1+a)가 정수이고 그 가운데 꼭 하나만 제 범위에 든다.",
      branch: "경계 이상에서 해가 나옴 / 경계 미만에서 해가 나옴",
      load: "해의 절댓값 15 이하",
      each: () =>
        spread(grid(nonzero(6), [-3, -2, 2, 3], nonzero(10)), "x07-one-side"),
      test: (p, a, q) => {
        const [hi, lo] = [(q + p) / (1 - a), (p - q) / (1 + a)];
        if (!Number.isInteger(hi) || !Number.isInteger(lo))
          return "해가 정수가 아님";
        if (hi >= p === lo < p) return "두 범위에서 모두 나오거나 모두 버림";
        return Math.max(Math.abs(hi), Math.abs(lo)) > 15 && "해가 큼";
      },
      same: (p, a, q) => keyOfText(`|x${sgn(-p)}|=${line(a, q)}`),
      // x를 x+p로 옮기면 |x|=ax+(q+ap). x를 -x로 바꾸면 (p, a)의 부호가 함께 바뀌어 q+ap는 그대로다.
      twin: (p, a, q) => `${Math.abs(a)}|${q + a * p}`,
      count: 5,
    }),
    "two-linear-absolutes-equal": more<[number, number, number, number]>({
      domain: "|ax+b|=|cx+d|에서 a는 2~5, c는 1~a-1, b, d는 ±1~12",
      when: "두 해 (d-b)/(a-c), (-b-d)/(a+c)가 서로 다른 정수이다. 네 수의 최대공약수는 1.",
      branch: "두 해의 부호가 같음 / 다름",
      load: "해의 절댓값 15 이하",
      each: () =>
        spread(
          grid(span(2, 5), span(1, 4), nonzero(12), nonzero(12)).filter(
            ([a, c]) => c < a,
          ),
          "x07-two-equal",
        ),
      test: (a, b, c, d) => {
        const [r, s] = [(d - b) / (a - c), (-b - d) / (a + c)];
        if (!Number.isInteger(r) || !Number.isInteger(s) || r === s)
          return "해가 정수가 아니거나 같음";
        const g = (x: number, y: number): number =>
          y ? g(y, x % y) : Math.abs(x);
        if (g(g(a, b), g(c, d)) !== 1) return "공약수";
        return (
          (!r || !s || Math.max(Math.abs(r), Math.abs(s)) > 15) &&
          "해가 0이거나 큼"
        );
      },
      same: (a, b, c, d) => keyOfText(`|${line(a, b)}|=|${line(c, d)}|`),
      // x를 x+h로 옮겨도 a, c, ad-bc는 그대로이고, x를 -x로 바꾸면 ad-bc의 부호만 바뀐다.
      twin: (a, b, c, d) => `${a}|${c}|${Math.abs(a * d - b * c)}`,
      count: 5,
    }),
    "absolute-of-square-minus-constant": more<[number, number]>({
      domain: "|x²-m|=k에서 m은 1~40, k는 1~40",
      when: "m+k는 제곱수, m-k는 0이 아닌 제곱수이거나 음수(실근 없음)이다.",
      branch: "한쪽에서는 실근이 없음 / 양쪽에서 모두 실근이 나옴",
      load: "m, k 40 이하",
      each: () => spread(grid(span(1, 40), span(1, 40)), "x07-square-minus"),
      test: (m, k) =>
        (!isSquare(m + k) && "m+k가 제곱수가 아님") ||
        (m - k === 0 && "중근") ||
        (m - k > 0 && !isSquare(m - k) && "m-k가 제곱수가 아님"),
      // 실근이 ±√u, ±√v뿐이라 실근의 목록으로 견주면 «한쪽에서는 실근이 없음»이 모두 같은 열쇠가 된다.
      // x²이 가질 두 값 u=m+k, v=m-k의 비로 견준다(실근을 t배 하면 u, v가 t²배).
      same: (m, k) => {
        const [u, v] = [m + k, m - k];
        const g = (x: number, y: number): number =>
          y ? g(y, x % y) : Math.abs(x);
        return [`a:sq:${u / g(u, v)}|${v / g(u, v)}`];
      },
      twin: (m, k) => `${m}|${k}`,
      count: 5,
    }),
    /* ── 응용 ── */
    "sum-of-two-absolutes": more<[number, number, number]>({
      domain: "|x-p|+|x-q|=k에서 p<q는 ±8 이하, k는 q-p+1~20",
      when: "k>q-p(가운데 범위에는 해가 없다). p+q±k가 짝수(해가 정수).",
      branch: "두 경계의 부호가 같음 / 다름",
      load: "k 20 이하",
      each: () =>
        spread(
          grid(span(-8, 8), span(-8, 8), span(2, 20)).filter(
            ([p, q, k]) => p < q && p && q && k > q - p,
          ),
          "x07-sum-two",
        ),
      test: (p, q, k) => (p + q + k) % 2 !== 0 && "해가 정수가 아님",
      same: (p, q, k) => keyOfText(`|x${sgn(-p)}|+|x${sgn(-q)}|=${k}`),
      // x를 x+h로 옮기거나 -x로 바꾸어도 두 경계의 거리와 k는 그대로다.
      twin: (p, q, k) => `${q - p}|${k}`,
      count: 5,
    }),
    "shifted-square-substitution": more<[number, number, number]>({
      domain:
        "(x-p)²-(u+v)|x-p|+uv=0에서 p는 ±1~5, u는 1~6, v는 -5~6(0, u 제외, v<u)",
      when: "t=|x-p|의 두 값 u, v 가운데 u는 양수, v는 양수(모두 씀)이거나 음수(버림). 실근에 0이 없다.",
      branch: "치환한 두 값이 모두 양수 / 치환한 값 하나를 버림",
      load: "모든 실근의 곱의 절댓값 3000 이하",
      each: () =>
        spread(
          grid(nonzero(5), span(1, 6), span(-5, 6)).filter(
            ([, u, v]) => v && v < u,
          ),
          "x07-shifted-square",
        ),
      test: (p, u, v) => {
        const all = [u, v].filter((t) => t > 0).flatMap((t) => [p - t, p + t]);
        const prod = all.reduce((a, b) => a * b, 1);
        return (!prod && "실근에 0") || (Math.abs(prod) > 3000 && "곱이 큼");
      },
      same: (p, u, v) =>
        keyOfText(`(x${sgn(-p)})^2${lead(-u - v)}|x${sgn(-p)}|${sgn(u * v)}=0`),
      // x를 x+h로 옮기면 p만 바뀐다(답은 바뀌어도 판단은 같다).
      twin: (_p, u, v) => `${u}|${v}`,
      count: 5,
    }),
    "x-times-absolute-x": more<[number, number]>({
      domain: "x|x|+bx+e=0에서 b는 ±2~12의 짝수, e는 ±1~30",
      when: "두 범위의 이차방정식 x²+bx+e=0, x²-bx-e=0이 모두 실근을 갖고(근호 안이 양수) 근이 겹치지 않는다.",
      branch: "실근이 한 개 / 두 개 / 세 개",
      load: "e 30 이하",
      each: () =>
        spread(
          grid([-12, -10, -8, -6, -4, -2, 2, 4, 6, 8, 10, 12], nonzero(30)),
          "x07-x-abs",
        ),
      test: (b, e) => {
        const h = b / 2;
        return (
          (h * h - e <= 0 || h * h + e <= 0) &&
          "한 범위의 근호 안이 양수가 아님"
        );
      },
      same: (b, e) => keyOfText(`x|x|${lead(b)}x${sgn(e)}=0`),
      // x를 -x로 바꾸면 x|x|+bx-e=0이 된다.
      twin: (b, e) => `${b}|${Math.abs(e)}`,
      count: 5,
    }),
  },
  extra: x07Extra,
};
