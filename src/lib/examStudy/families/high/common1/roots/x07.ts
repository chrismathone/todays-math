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
import { more, type HighCase, type HighExpansion } from "../../spec";
import { sgn } from "../../mp";
import { reline, retext } from "../../more";
import {
  absorb,
  fits,
  lead as prefix,
  remarks,
  rewrite,
  wrongs,
} from "../equations/xgkit";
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

const gcdOf = (x: number, y: number): number =>
  y ? gcdOf(y, x % y) : Math.abs(x);
/**
 * 일차식의 절댓값 |ax+b|=c의 두 근의 곱 — 실제 잘못 넷 또는 다섯(x의 계수가 1이면 «나누지 않음»이 정답과 같다).
 * 보기 넷은 `aim`이 정답 자리에 맞춰 고른다.
 */
const PRODUCT = {
  sum: "두 근의 곱이 아니라 합을 구했다.",
  plus: "우변이 양수인 식 하나만 풀었다.",
  minus: "우변이 음수인 식 하나만 풀었다.",
  twice: "우변이 양수인 식 하나만 풀고 그 근을 두 번 곱했다.",
  undivided: "두 일차방정식에서 $x$의 계수로 나누지 않은 채 곱했다.",
} as const;
function productWrong(a: number, b: number, c: number): [string, string][] {
  const [r, s] = [(c - b) / a, (-c - b) / a];
  return [
    [`$${r + s}$`, PRODUCT.sum],
    [`$${r}$`, PRODUCT.plus],
    [`$${s}$`, PRODUCT.minus],
    [`$${r * r}$`, PRODUCT.twice],
    ...(a > 1
      ? ([[`$${(c - b) * (-c - b)}$`, PRODUCT.undivided]] as [string, string][])
      : []),
  ];
}
/** x²+Bx+C=0의 두 정수근(작은 것부터). 정수근이 아니거나 중근이면 없음 */
function intRoots(B: number, C: number): [number, number] | undefined {
  const D = B * B - 4 * C;
  if (D <= 0) return undefined;
  const s = Math.sqrt(D);
  if (!Number.isInteger(s) || (B + s) % 2) return undefined;
  return [(-B - s) / 2, (-B + s) / 2];
}
/** x²+bx+e=|x-c|의 두 범위의 근 */
function quadAbs(b: number, e: number, c: number) {
  const hi = intRoots(b - 1, e + c);
  const lo = intRoots(b + 1, e - c);
  if (!hi || !lo) return undefined;
  const kept = [...lo.filter((v) => v < c), ...hi.filter((v) => v >= c)];
  const w = kept.reduce((p, v) => p * v, 1);
  return { hi, lo, kept, w };
}
const QUAD = {
  hi: "경계 이상인 범위의 식만 풀고 근을 견주지 않았다.",
  lo: "경계 미만인 범위의 식만 풀고 근을 견주지 않았다.",
  all: "두 범위의 근을 범위와 견주지 않고 넷 모두 곱했다.",
  sum: "실근의 곱이 아니라 합을 구했다.",
} as const;
function quadWrong(b: number, e: number, c: number): [string, string][] {
  const { hi, lo, kept } = quadAbs(b, e, c)!;
  return [
    [`$${hi[0] * hi[1]}$`, QUAD.hi],
    [`$${lo[0] * lo[1]}$`, QUAD.lo],
    [`$${hi[0] * hi[1] * lo[0] * lo[1]}$`, QUAD.all],
    [`$${kept[0] + kept[1]}$`, QUAD.sum],
  ];
}

export const x07: HighExpansion = {
  lesson: "HC10207",
  same: {},
  more: {
    /* ── 기본 ── */
    "product-of-two-solutions": more<[number, number, number, number]>({
      domain:
        "|ax+b|=c에서 a는 2~5, b는 ±1~20, c는 1~20(마지막 수는 정답 자리로 바뀐다)",
      when: "두 근 (c-b)/a, (-c-b)/a가 정수이고 곱이 0이 아니다. 세 수의 최대공약수는 1. 보기 다섯(정답과 실제 잘못 넷)이 서로 다르고, 정답의 부호만 바꾼 값이 보기에 없다.",
      branch: "두 근의 부호가 같음 / 다름",
      load: "곱의 절댓값 200 이하",
      each: () =>
        spread(
          grid(span(2, 5), nonzero(20), span(1, 20)).map(
            ([a, b, c]) => [a, b, c, 0] as [number, number, number, number],
          ),
          "x07-product-two",
        ),
      test: (a, b, c) => {
        const [r, s] = [(c - b) / a, (-c - b) / a];
        if (!Number.isInteger(r) || !Number.isInteger(s))
          return "근이 정수가 아님";
        if (gcdOf(gcdOf(a, b), c) !== 1) return "공약수";
        const w = r * s;
        if (!w || Math.abs(w) > 200) return "곱이 0이거나 큼";
        const vs = productWrong(a, b, c).map(([v]) =>
          Number(v.replace(/\$/g, "")),
        );
        if (new Set([w, ...vs]).size < vs.length + 1) return "보기가 겹침";
        if (vs.includes(-w)) return "정답의 부호를 바꾼 값이 보기에 있음";
        // 잘못 다섯 가운데 넷을 정답 자리에 맞춰 고른다. 조건이 정한 자리에 놓을 수 있는 것만.
        return (
          !fits(w, productWrong(a, b, c), [a, b, c]) &&
          "정답 자리를 놓을 수 없음"
        );
      },
      same: (a, b, c) => [absKey([(c - b) / a, (-c - b) / a])],
      // x를 x+h로 옮기면 b만 a의 배수만큼 바뀌고(두 근이 정수이려면 b는 a로 나눈 나머지가 정해진다), x를 -x로 바꾸면
      // b의 부호만 바뀐다. 남는 것은 a와 c다.
      twin: (a, _b, c) => `${a}|${c}`,
      // 공개한 보기의 «곱의 부호» 오답은 정답과 짝을 이루어 풀지 않고 둘 가운데서 고르게 한다. x의 계수로 나누지
      // 않은 잘못으로 바꾼다(x의 계수가 2 이상인 것만 고른다).
      patch: (item: HighCase, a: number, b: number, c: number) =>
        rewrite(item, productWrong(a, b, c), [a, b, c]),
      audit: (a, b, c) => {
        const [r, s] = [(c - b) / a, (-c - b) / a];
        return wrongs(
          { answer: `$${r * s}$`, wrong: productWrong(a, b, c) },
          {
            [PRODUCT.sum]: r + s,
            [PRODUCT.plus]: r,
            [PRODUCT.minus]: s,
            [PRODUCT.twice]: r * r,
            [PRODUCT.undivided]: a * r * (a * s),
          },
        );
      },
      count: 5,
    }),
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
      // HC10207 검토 11~15: 제곱하는 풀이와 범위를 나누는 풀이는 두 해를 한꺼번에 낸다. 두 풀이를 두 기준에 모두
      // 적어 해 하나를 바르게 얻을 때마다 그 기준의 점수를 받게 하고, 기준마다 출발하는 식을 적는다.
      patch: (item: HighCase, a: number, b: number, c: number, d: number) => {
        const [f, g] = [line(a, b), line(c, d)];
        const both = `양변을 제곱한 $(${f})^2=(${g})^2$을 정리하여 이차방정식으로 풀거나, 절댓값 안의 두 식이 $0$이 되는 $x$의 값으로 범위를 나누어 풀어`;
        const [r, s] = [(d - b) / (a - c), (-b - d) / (a + c)];
        // 둘째 기준의 만점 글이 «이를 정리하면»으로 시작해 출발하는 식이 없다.
        return retext(
          remarks(item, [
            [1, 2, `${both} $x=${r}$을 얻어도 된다.`],
            [3, 2, `${both} $x=${s}$를 얻어도 된다.`],
          ]),
          "이를 정리하면",
          `$${f}=${line(-c, -d)}$에서 이항하여 정리하면`,
        );
      },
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
      // HC10207 검토 6~10: 기준마다 출발하는 식을 적는다. 뒤의 식에 실근이 없는 갈래는 그 까닭(실수의 제곱은
      // 음수가 아님)을 둘째 기준의 만점에 넣고, 맞는 다른 풀이(x²-m≥-m)를 허용한다. «양수만 생각했다»는 이
      // 갈래에서 답이 그대로여서 오류로 쓰지 않는다.
      patch: (item: HighCase, m: number, k: number) => {
        const [u, v] = [m + k, m - k];
        const base = remarks(item, [
          [1, 0, `앞의 식 $x^2${sgn(-m)}=${k}$에서 $x^2=${u}$이다.`],
          [3, 0, `뒤의 식 $x^2${sgn(-m)}=${-k}$에서 $x^2=${v}$이다.`],
        ]);
        if (v > 0) return base;
        return absorb(
          remarks(base, [
            [
              3,
              1,
              `뒤의 식에서 $x^2=${v}$을 얻었으나 실수의 제곱은 음수가 될 수 없어 실근이 없다는 까닭을 쓰지 않았거나, 뒤의 식은 세웠으나 계산을 잘못했다.`,
            ],
            [
              3,
              2,
              `$x^2${sgn(-m)}\\geq ${-m}$이므로 좌변이 $${-k}$가 될 수 없다고 바로 버려도 되고, $x^2=t$라 하고 $|t${sgn(-m)}|=${k}$를 먼저 풀어도 된다.`,
            ],
            [
              3,
              3,
              `뒤의 식 $x^2=${v}$에서 $x=\\pm ${Number.isInteger(Math.sqrt(-v)) ? Math.sqrt(-v) : `\\sqrt{${-v}}`}$인 두 수를 실근으로 보았다.`,
            ],
          ]),
          3,
          [4],
        );
      },
      count: 5,
    }),
    /* ── 응용 ── */
    "quadratic-equals-linear-absolute": more<
      [number, number, number, number, number, number, number, number]
    >({
      domain:
        "x²+bx+e=|x-c|에서 b는 ±1~14, e는 ±1~40, c는 ±1~9(마지막 수는 정답 자리로 바뀐다)",
      when: "두 범위의 이차방정식이 모두 서로 다른 두 정수근을 갖고, 범위마다 근이 하나씩 남는다(한 범위의 근만 남으면 «그 범위만 풀었다» 오답이 정답과 같아진다). 곱이 0이 아니고, 보기 다섯(정답과 실제 잘못 넷)이 서로 다르며, 정답의 부호만 바꾼 값이 보기에 없다.",
      branch: "남은 두 근의 부호가 같음 / 다름",
      load: "곱의 절댓값 200 이하",
      each: () =>
        spread(
          grid(nonzero(14), nonzero(40), nonzero(9)).flatMap(([b, e, c]) => {
            const g = quadAbs(b, e, c);
            return g
              ? [
                  [b, e, c, ...g.hi, ...g.lo, 0] as [
                    number,
                    number,
                    number,
                    number,
                    number,
                    number,
                    number,
                    number,
                  ],
                ]
              : [];
          }),
          "x07-quad-abs",
        ),
      test: (b, e, c) => {
        const g = quadAbs(b, e, c);
        if (!g) return "정수근이 아님";
        const all = [...g.hi, ...g.lo];
        if (new Set(all).size < 4) return "두 범위의 근이 겹침";
        if (g.kept.length !== 2) return "남는 근이 둘이 아님";
        if (!g.lo.some((v) => v < c) || !g.hi.some((v) => v >= c))
          return "한 범위의 근만 남음";
        if (!g.w || Math.abs(g.w) > 200) return "곱이 0이거나 큼";
        const vs = quadWrong(b, e, c).map(([v]) =>
          Number(v.replace(/\$/g, "")),
        );
        if (new Set([g.w, ...vs]).size < 5) return "보기가 겹침";
        if (vs.includes(-g.w)) return "정답의 부호를 바꾼 값이 보기에 있음";
        return (
          !fits(g.w, quadWrong(b, e, c), [b, e, c]) &&
          "정답 자리를 놓을 수 없음"
        );
      },
      same: (b, e, c) => {
        const g = quadAbs(b, e, c)!;
        return [
          absKey(
            g.kept,
            [...g.hi, ...g.lo].filter((v) => !g.kept.includes(v)),
          ),
        ];
      },
      // x를 x+t로 옮기면 네 근과 경계가 함께 옮겨진다. 경계에서 잰 네 근만 남긴다.
      twin: (_b, _e, c, h1, h2, l1, l2) =>
        `${h1 - c},${h2 - c}|${l1 - c},${l2 - c}`,
      // 공개한 보기의 «곱의 부호» · «상수항을 잘못 계산» 오답 대신, 범위와 견주지 않고 네 근을 모두 곱한 잘못을 둔다.
      patch: (item: HighCase, b: number, e: number, c: number) => ({
        ...rewrite(item, quadWrong(b, e, c), [b, e, c]),
        branch:
          quadAbs(b, e, c)!.w > 0
            ? "남은 두 근의 부호가 같음"
            : "남은 두 근의 부호가 다름",
      }),
      audit: (b, e, c) => {
        const { hi, lo, kept, w } = quadAbs(b, e, c)!;
        return wrongs(
          { answer: `$${w}$`, wrong: quadWrong(b, e, c) },
          {
            [QUAD.hi]: hi[0] * hi[1],
            [QUAD.lo]: lo[0] * lo[1],
            [QUAD.all]: hi[0] * hi[1] * lo[0] * lo[1],
            [QUAD.sum]: kept[0] + kept[1],
          },
        );
      },
      // 갈래가 둘이라 한 갈래가 둘까지만 들어가고, 차시 전체의 열쇠 · 정답 자리를 지키면 둘이 남는다.
      count: 2,
    }),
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
      // HC10207 검토 21~25: «두 식»이 무엇인지 앞에 없다.
      patch: (item: HighCase) =>
        retext(item, "두 식은 모두", "절댓값 기호 안의 두 식은 모두"),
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
      // x를 x+h로 옮기면 p만 바뀐다(답은 바뀌어도 판단은 같다). t의 두 값을 같은 배로 늘인 것(x-p를 같은 배로
      // 늘임)도 같은 문항이다(HC10207 검토 19와 공개-42 — t=6, -4와 t=3, -2).
      twin: (_p, u, v) => {
        const g = (x: number, y: number): number =>
          y ? g(y, x % y) : Math.abs(x);
        const d = g(u, v);
        return [`${u}|${v}`, `r${u / d}|${v / d}`];
      },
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
      // HC10207 검토 26~30: 구한 근을 범위와 견주어 고르는 판단을 두 기준의 만점에 넣는다. 한 범위의 식이 그 범위에서
      // 0이 될 수 없으면(세 항의 부호가 같음) 근을 구하지 않고 버리는 맞는 풀이를 허용한다.
      patch: (item: HighCase, b: number, e: number) => {
        const none = (range: string, text: string) =>
          `$${range}$이면 $${text}$의 항이 모두 ${range === "x<0" ? "음수이므로" : "$0$ 이상이고 상수항이 양수이므로"} 좌변이 $0$이 될 수 없다고 근을 구하지 않고 버려도 된다.`;
        const hiNone = b > 0 && e > 0;
        const loNone = b > 0 && e < 0;
        // 풀이는 다섯 줄 이상이어야 한다. 앞 범위의 고르는 줄은 그 기준에 접고(여섯 줄 → 다섯 줄), 뒤 범위의 고르는
        // 말은 마지막 줄에서 떼어 그 기준의 만점 글 뒤에 붙인다.
        const last = item.steps[5] as string;
        const cut = last.indexOf(" 따라서 ");
        const [said, therefore] =
          cut < 0 ? ["", last] : [last.slice(0, cut), last.slice(cut + 1)];
        return absorb(
          reline(
            prefix(
              remarks(item, [
                [
                  1,
                  1,
                  "$x\\geq 0$일 때의 이차방정식의 근을 구했으나 $x\\geq 0$과 견주어 고르지 않았거나, 이차방정식은 세웠으나 근을 바르게 구하지 못했다.",
                ],
                ...(hiNone
                  ? ([
                      [
                        1,
                        2,
                        `근의 공식으로 두 근을 구해도 되고, ${none("x\\geq 0", `x^2${sgn(b)}x${sgn(e)}`)}`,
                      ],
                    ] as const)
                  : []),
                [
                  4,
                  1,
                  "$x<0$일 때의 이차방정식의 근을 구했으나 $x<0$과 견주어 고르지 않았거나, 이차항의 부호가 바뀐 식은 세웠으나 근을 바르게 구하지 못했다.",
                ],
                ...(loNone
                  ? ([
                      [
                        4,
                        2,
                        `$x=-t$라 하고 양수 $t$에 대한 방정식으로 바꾸어도 되고, ${none("x<0", `-x^2${sgn(b)}x${sgn(e)}`)}`,
                      ],
                    ] as const)
                  : []),
              ]),
              4,
              "",
              said ? ` ${said}` : "",
            ),
            5,
            therefore,
          ),
          1,
          [2],
        );
      },
      count: 5,
    }),
  },
  extra: x07Extra,
};
