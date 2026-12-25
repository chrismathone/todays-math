/**
 * HC10214 삼차방정식과 사차방정식(1) — 확장 판 (공통수학1 3만 문항 계획 3절).
 *
 * 공개한 `c14a~d.ts`는 고치지 않는다. 공개한 유형마다 새 조건을 고르는 법(`more`)을 적고, 새 구조는 `x14extra.ts`에
 * 둔다. «같은 수» 열쇠는 좌변을 이루는 근과 인수의 꼴만 남긴다: 모든 근을 같은 배로 늘이거나(x → λx) 부호를 모두
 * 바꾸어도(x → -x) 같은 열쇠가 된다. 좌변의 꼴이 같은 유형끼리는 열쇠를 함께 쓴다 — 일차인수 하나와 이차식
 * (`rq`), 같은 일차인수 둘과 이차식(`dq`), 서로 다른 일차인수 둘과 이차식(`qq`), 세 정수인 근(`same.ts`의 `triple`).
 * 그래서 다른 유형이라도 좌변이 같은 수이면 고르지 않는다(묻는 값만 다른 문항).
 *
 * 한 유형에서 «상수만 달라 판단이 같은 묶음»은 늘린 문항만 세어 갈래마다 다섯까지다(총괄 기준).
 * 공개한 다섯 문항이 두 갈래에 3 · 2로 나뉘어 있어 갈래마다 반(넷)까지 채우면 셋이 끝이다(모든 유형이 셋).
 * 고르기 전에 발문 변조 거름(`../quadratics/xmut.ts`)을 지난다.
 *
 * 늘리지 않는 유형과 까닭:
 * - shifted-product-of-cube-imaginary-roots · reciprocal-sum-of-imaginary-roots-of-scaled-cube ·
 *   k-for-exactly-two-distinct-real-roots-of-cube-difference-equation: 좌변이 x³±k³ 꼴이라 상수를 바꾼 것은 근을 같은
 *   배로 늘인 것(x → λx)이다. 판단을 바꾸는 수가 없다.
 * - real-and-pure-imaginary-roots-by-grouping · non-integer-root-by-candidates · rational-and-irrational-roots-of-non-monic-cubic ·
 *   all-roots-of-quartic-by-two-factors: 공개한 다섯 문항이 좌변의 꼴(묶는 항 · 분수인 근의 분모 · 허근의 꼴)을 이미
 *   갈래마다 나누어 썼고, 남은 꼴은 근을 같은 배로 늘인 것이다.
 * - box(상자) · 길이 유형 가운데 natural-cut-side-of-square-sheet-box · square-base-box-height-from-volume-and-surface ·
 *   box-whose-volume-differs-from-surface · two-valid-cut-sides-of-rectangle-sheet-box: 길이의 조건(자연수 · 양수 · 두 근이
 *   모두 맞음)을 맞추는 수가 몇 개뿐이고, 늘이면 길이를 같은 배로 늘인 문항이다.
 * - keep-common-factor-instead-of-dividing · consecutive-naturals-product-and-sum · equal-values-then-shifted-equation ·
 *   largest-root-after-linear-substitution · sum-of-k-for-common-root · roots-of-equation-at-equal-value ·
 *   distinct-real-sum-of-product-with-shifted-copy · extreme-real-roots-product-of-non-monic-quartic ·
 *   cubic-from-values-on-a-line: 공개한 판이 갈래마다 꼴을 하나씩 정해 두었고(겹치는 값 · 넣는 일차식 · 무리수의 어림),
 *   남은 조건은 같은 꼴을 평행이동하거나 같은 배로 늘인 것이다. 판단이 다른 꼴은 새 구조로 따로 세운다.
 */
import { rewrong } from "../../more";
import { more, type HighCase, type HighExpansion } from "../../spec";
import { grid, span } from "../grid";
import { guarded } from "../quadratics/xmut";
import { pick } from "../quadratics/xsame";
import { frac, triple } from "../same";
import { c14 } from "./index";
import { deflate, fromRoots, mulc, quadRoots } from "./kit";
import { x14Extra } from "./x14extra";

const PLACE = [0, 1, 2, 3, 4];
const NZ = (lo: number, hi: number) => span(lo, hi).filter((v) => v !== 0);
const square = (v: number) => v >= 0 && Number.isInteger(Math.sqrt(v));
/** 계수가 모두 lim 이하 */
const small = (lim: number, cs: readonly number[]) =>
  cs.every((c) => Math.abs(c) <= lim);
/** 세 정수인 근의 열쇠 */
const roots3 = (a: number, b: number, c: number) =>
  triple(a + b + c, a * b + b * c + c * a, a * b * c);
/** 일차인수 하나(근 r)와 이차식 x²+sx+t */
const rq = (r: number, s: number, t: number) =>
  `rq:${frac(s, r)},${frac(t, r * r)}`;
/** 같은 일차인수 둘(중근 r)과 이차식 x²+sx+t */
const dq = (r: number, s: number, t: number) =>
  `dq:${frac(s, r)},${frac(t, r * r)}`;
/** 서로 다른 일차인수 둘(근 p, q)과 이차식 x²+Sx+T. p, q의 차례를 지운다. */
const qq = (p: number, q: number, S: number, T: number) =>
  [p, q]
    .map((u) => {
      const w = u === p ? q : p;
      return `qq:${frac(w, u)},${frac(S, u)},${frac(T, u * u)}`;
    })
    .sort()[0];
/** 세 근 사이의 간격(평행이동 · 부호 · 배를 지운 것) */
const gapKey = (rs: readonly number[]) => {
  const [a, b, c] = [...rs].sort((x, y) => x - y);
  const gs = [b - a, c - b];
  const g = gcdOf(gs[0], gs[1]);
  return `gp:${gs
    .map((v) => v / g)
    .sort((x, y) => x - y)
    .join(",")}`;
};
const gcdOf = (a: number, b: number): number =>
  b ? gcdOf(b, a % b) : Math.abs(a);
/** 이차식 x²+sx+t의 값이 x=r에서 0 */
const hits = (r: number, s: number, t: number) => r * r + s * r + t === 0;

/** 고르기 전에 발문 변조 거름(`xmut.ts`)을 지나게 한다. */
export const x14: HighExpansion = guarded(
  {
    lesson: "HC10214",
    more: {
      "gap-of-extreme-roots-by-grouping": more<[number, number, number]>({
        domain: "(x+r)(x²-m²)를 전개한 식(r은 ±1~±9, m은 1~6)",
        when: "따로 묶은 근 -r이 ±m과 다르다.",
        branch: "따로 묶은 근이 가운데 / 끝",
        load: "계수의 절댓값 300 이하",
        each: () =>
          pick(
            grid(NZ(-9, 9), span(1, 6), PLACE),
            "gap-of-extreme-roots-by-grouping",
          ),
        test: (r, m) =>
          (Math.abs(r) === m && "근이 겹침") ||
          (!small(300, fromRoots([r, m, -m])) && "계수가 큼"),
        twin: (r, m) => gapKey([r, m, -m]),
        // HC10214 재검토 7: 답(가장 큰 근과 가장 작은 근의 차)은 평행이동에 변하지 않아, 세 근을 옮긴 공개한 문항과 같은
        // 문항이었다. 근 사이의 간격(평행이동 · 부호 · 배를 지운 것)으로도 견준다.
        same: (r, m) => [...roots3(r, m, -m), gapKey([r, m, -m])],
        // HC10214 재검토 9: 오답 설명의 문자 a는 발문에도 해설에도 없다. 그 문항의 수로 적는다.
        patch: (item: HighCase, _r: number, m: number) =>
          rewrong(
            rewrong(
              item,
              "$x^2=a^2$의 근을 양수 하나만 썼다.",
              `$x^2=${m * m}$의 근을 양수 $${m}$ 하나만 썼다.`,
            ),
            "$x^2=a^2$에서 $x=\\pm a^2$이라고 보았다.",
            `$x^2=${m * m}$의 근을 $x=${m * m}$, $x=-${m * m}$의 둘로 보았다.`,
          ),
        count: 3,
      }),
      "three-integer-roots-by-factor-theorem": more<[number[]]>({
        domain: "서로 다른 세 정수인 근(-6~6에서 0이 아님)",
        when: "세 근의 곱의 절댓값이 90 이하이다.",
        branch: "처음 찾은 근이 양수 / 음수",
        load: "상수항의 절댓값 90 이하",
        each: () =>
          pick(
            grid(NZ(-6, 6), NZ(-6, 6), NZ(-6, 6))
              .filter(([a, b, c]) => a < b && b < c)
              .map((r) => [r] as [number[]]),
            "three-integer-roots-by-factor-theorem",
          ),
        // HC10214 재검토 8: 두 근의 합이 0이면 두 항씩 묶어 바로 인수분해된다(유형의 뜻인 인수정리가 쓰이지 않는다).
        test: ([a, b, c]) =>
          (Math.abs(a * b * c) > 90 && "상수항이 큼") ||
          ((a + b) * (b + c) * (c + a) === 0 && "두 항씩 묶임"),
        twin: ([a, b, c]) => roots3(a, b, c).join("|"),
        same: ([a, b, c]) => roots3(a, b, c),
        count: 3,
      }),
      "sum-of-imaginary-roots-of-shifted-cube": more<[number, number]>({
        domain: "(x+a)³=b³(a는 ±1~±4, b는 ±1~±6)",
        when: "실근 b-a가 0이 아니다.",
        branch: "우변이 양수 / 음수",
        load: "우변의 절댓값 216 이하",
        each: () =>
          pick(
            grid(NZ(-4, 4), NZ(-6, 6)),
            "sum-of-imaginary-roots-of-shifted-cube",
          ),
        test: (a, b) => a === b && "실근이 0",
        // 근을 같은 배로 늘이면 (a, b)가 같은 배가 되고, x → -x이면 둘의 부호가 바뀐다.
        // HC10214 재검토 7: 우변의 부호만 바꾼 것(4 = 공개-11)도 같은 문항으로 본다.
        twin: (a, b) => `cs:${frac(Math.abs(a), Math.abs(b))}`,
        same: (a, b) => [`cs:${frac(Math.abs(a), Math.abs(b))}`],
        count: 3,
      }),
      "constant-from-root-then-product-of-others": more<
        [number, number, number, number]
      >({
        domain: "(x-r)(x²+sx+t)(r은 ±1~±3, s는 -5~5, t는 ±1~±9)",
        when: "x의 계수와 상수항이 0이 아니고, r이 이차식의 근이 아니다(나머지 두 근이 하나로 정해진다).",
        branch: "나머지 두 근이 허근 / 실근",
        load: "계수의 절댓값 60 이하",
        each: () =>
          pick(
            grid(NZ(-3, 3), span(-5, 5), NZ(-9, 9), PLACE),
            "constant-from-root-then-product-of-others",
          ),
        test: (r, s, t) => {
          const cs = mulc([1, -r], [1, s, t]);
          return (
            (hits(r, s, t) && "근이 겹침") ||
            ((!cs[2] || !cs[3]) && "계수가 0") ||
            (!small(60, cs) && "계수가 큼")
          );
        },
        twin: (r, s, t) => rq(r, s, t),
        same: (r, s, t) => [rq(r, s, t)],
        count: 3,
      }),
      "two-roots-of-quartic-then-product-of-others": more<
        [number, number, number, number]
      >({
        domain:
          "(x-p)(x-q)(x²+Sx+T)(p, q는 ±1~±3에서 서로 다름, S는 -4~4, T는 ±1~±9)",
        when: "x의 계수와 상수항이 0이 아니고, p, q가 이차식의 근이 아니다.",
        branch: "나머지 두 근이 허근 / 실근",
        load: "계수의 절댓값 80 이하",
        each: () =>
          pick(
            grid(NZ(-3, 3), NZ(-3, 3), span(-4, 4), NZ(-9, 9)).filter(
              ([p, q]) => p !== q,
            ),
            "two-roots-of-quartic-then-product-of-others",
          ),
        test: (p, q, S, T) => {
          const cs = mulc(fromRoots([p, q]), [1, S, T]);
          return (
            ((hits(p, S, T) || hits(q, S, T)) && "근이 겹침") ||
            ((!cs[3] || !cs[4]) && "계수가 0") ||
            (!small(80, cs) && "계수가 큼")
          );
        },
        twin: (p, q, S, T) => qq(p, q, S, T),
        // HC10214 재검토 7: 나머지 두 근의 곱은 상수항과 주어진 두 근만으로 정해져(18 = 공개-46), 주어진 근의 비로도 견준다.
        same: (p, q, S, T) => [
          qq(p, q, S, T),
          `pq:${[frac(p, q), frac(q, p)].sort()[0]}`,
        ],
        count: 3,
      }),
      "box-length-from-volume": more<[number, number, number]>({
        domain:
          "가로는 높이보다 a(1~8), 세로는 높이보다 b(1~4) 짧음, 높이 h는 b+1~9",
        when: "나머지 이차식이 양수인 근을 가지지 않는다(허근이거나, 두 계수가 양수).",
        branch: "나머지 근이 허근 / 음수",
        load: "부피 700 이하",
        each: () =>
          pick(
            grid(span(1, 8), span(1, 4), span(2, 9)).filter(
              ([, b, h]) => h > b,
            ),
            "box-length-from-volume",
          ),
        test: (a, b, h) => {
          const V = h * (h + a) * (h - b);
          const rest = deflate([1, a - b, -a * b, -V], h);
          const z = quadRoots(1, rest[1], rest[2]);
          return (
            (V > 700 && "부피가 큼") ||
            (z.kind !== "imaginary" &&
              !(rest[1] > 0 && rest[2] > 0) &&
              "양수인 다른 근")
          );
        },
        twin: (a, b, h) => `bx:${frac(a, h)},${frac(b, h)}`,
        same: (a, b, h) => [`bx:${frac(a, h)},${frac(b, h)}`],
        count: 3,
      }),
      "conjugate-sum-plus-product-in-quartic": more<
        [number, number, number, number, number]
      >({
        domain:
          "(x-p)(x-q)(x²+bx+c)(p, q는 ±1~±3에서 서로 다름, b는 -4~4, c는 1~12에서 b²<4c)",
        when: "남은 이차식의 판별식이 음수이다(켤레인 두 허근).",
        branch: "두 실근의 부호가 같음 / 다름",
        load: "계수의 절댓값 80 이하",
        each: () =>
          pick(
            grid(NZ(-3, 3), NZ(-3, 3), span(-4, 4), span(1, 12), PLACE).filter(
              ([p, q, b, c]) => p !== q && b * b < 4 * c,
            ),
            "conjugate-sum-plus-product-in-quartic",
          ),
        test: (p, q, b, c) =>
          !small(80, mulc(fromRoots([p, q]), [1, b, c])) && "계수가 큼",
        twin: (p, q, b, c) => qq(p, q, b, c),
        same: (p, q, b, c) => [qq(p, q, b, c)],
        count: 3,
      }),
      "distinct-real-sum-with-double-root": more<[number, number, number]>({
        domain: "(x-p)²(x²+bx+c)(p는 ±1~±4, b는 -6~6, c는 ±1~±9)",
        when: "이차식의 판별식이 0이 아니고, 실근이면 정수이며, p가 이차식의 근이 아니다.",
        branch: "남은 근이 허근 / 실근",
        load: "계수의 절댓값 120 이하",
        each: () =>
          pick(
            grid(NZ(-4, 4), span(-6, 6), NZ(-9, 9)),
            "distinct-real-sum-with-double-root",
          ),
        test: (p, b, c) => {
          const D = b * b - 4 * c;
          return (
            (D === 0 && "중근") ||
            // HC10214 재검토 8: 남은 근이 허근이면 서로 다른 실근이 처음 찾은 중근 하나뿐이라, 첫 근에서 멈춰도 답이 맞다.
            (D < 0 && "실근이 하나뿐") ||
            (D > 0 && !square(D) && "무리수인 근") ||
            (hits(p, b, c) && "근이 겹침") ||
            (!small(120, mulc(fromRoots([p, p]), [1, b, c])) && "계수가 큼")
          );
        },
        twin: (p, b, c) => dq(p, b, c),
        same: (p, b, c) => [dq(p, b, c)],
        // HC10214 재검토 8로 뺐다: 남은 근이 실근인 갈래는 공개한 다섯 가운데 넷이 이미 써서 더할 수 없고, 허근인 갈래는
        // 서로 다른 실근이 하나뿐이라 첫 근에서 멈춰도 답이 맞는다.
        count: 0,
      }),
      "double-root-quartic-by-coefficient-comparison": more<
        [number, number, number, number]
      >({
        domain: "(x-r)²(x²+sx+t)(r은 ±1~±3, s는 -5~5, t는 ±1~±9)",
        when: "r이 이차식의 근이 아니고(나머지 두 근이 r이 아님), x의 계수가 0이 아니다.",
        branch: "두 근의 곱이 양수 / 음수",
        load: "계수의 절댓값 120 이하",
        each: () =>
          pick(
            grid(NZ(-3, 3), span(-5, 5), NZ(-9, 9), PLACE),
            "double-root-quartic-by-coefficient-comparison",
          ),
        test: (r, s, t) => {
          const cs = mulc(fromRoots([r, r]), [1, s, t]);
          return (
            (hits(r, s, t) && "근이 겹침") ||
            (!cs[3] && "x의 계수가 0") ||
            (!small(120, cs) && "계수가 큼")
          );
        },
        twin: (r, s, t) => dq(r, s, t),
        same: (r, s, t) => [dq(r, s, t)],
        count: 3,
      }),
      "reduce-cubic-expression-at-irrational-root": more<
        [number, number, number]
      >({
        domain:
          "(x-r)(x²-2mx+m²-k)(r은 ±1~±5, m은 ±1~±3, k는 2~12에서 제곱수가 아님)",
        when: "무리수인 두 근 m±√k가 나온다.",
        branch: "근의 실수 부분이 양수 / 음수",
        load: "계수의 절댓값 150 이하",
        each: () =>
          pick(
            grid(NZ(-5, 5), NZ(-3, 3), span(2, 12)).filter(
              ([, , k]) => !square(k),
            ),
            "reduce-cubic-expression-at-irrational-root",
          ),
        test: (r, m, k) =>
          (m * m === k && "상수항이 0") ||
          (!small(150, mulc([1, -r], [1, -2 * m, m * m - k])) && "계수가 큼"),
        twin: (r, m, k) => `rc:${frac(r, m)},${frac(k, m * m)}`,
        // HC10214 재검토 7: 묻는 식은 무리수인 근 α만으로 정해져 정수인 근은 답에 쓰이지 않는다(38 ≒ 공개-140, α → -α).
        same: (r, m, k) => [
          `rc:${frac(r, m)},${frac(k, m * m)}`,
          `rq2:${Math.abs(m)},${k}`,
        ],
        count: 3,
      }),
    },
    extra: x14Extra,
    // 차시 전체 «같은 수» 열쇠를 켠다(HC10212 · HC10213 검토와 같은 기준). 좌변의 꼴이 같은 유형끼리는 위의
    // `rq` · `dq` · `qq` · `triple` 열쇠를 함께 쓰므로, 다른 유형이라도 좌변이 같은 수이면 고르지 않는다.
    same: {},
  },
  c14,
);
