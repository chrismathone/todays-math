/**
 * HC10103 곱셈공식 — 확장 판의 새 구조 (공통수학1 3만 문항 계획 3절).
 *
 * 공개한 유형과 뼈대와 첫 판단이 다른 구조를 칸마다 하나씩 둔다. `args`는 비우고 `more`로 조건을 고른다. 각 구조의
 * 머리 주석에 «무엇이 새로운가»를 적는다. HC10101 · HC10102 검토에서 배운 것을 처음부터 지킨다: 부분 점수는
 * «덜 된 상태», 흔한 오류는 정답에 이르지 않는 값, 오답 설명은 그 보기의 값을 계산한 까닭이다.
 */
import { E, minus, power, product, res } from "../check";
import { P, sgn } from "../mp";
import { spec, type HighSpec } from "../spec";
import { grid, span, spread } from "./grid";

const EXPAND = "m2-01-08-c1";
const SQUARE = "m3-02-01-c3";
const SQUARE_GAP = "m3-02-01-c5";
const X = P.v("x");
const lin = (m: number, r: number) => X.times(m).plus(r);
const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : Math.abs(a));

export const x03Extra: readonly HighSpec[] = [
  /* ── 기본 · 객관식 ──
   * 새로운 것: 합차 공식을 두 번 잇달아 쓴다(앞의 두 식의 곱이 셋째 식과 다시 합차 꼴이 된다). 공개한 기본
   * 객관식은 세 항의 제곱(square-of-three-terms)과 두 세제곱의 차(gap-of-conjugate-cubes)이다. */
  spec<[number, number]>({
    key: "chain-of-conjugates",
    format: "객관식",
    difficulty: "기본",
    title: "합차 공식을 잇달아 쓰는 곱",
    ability: "calculation",
    plan: "앞의 두 식을 합차 공식으로 곱한 뒤, 그 결과와 셋째 식을 다시 합차 공식으로 곱한다.",
    why: "한 번 쓴 공식의 결과가 다시 같은 공식의 꼴이 되는 것을 알아보는 것이 목표이다.",
    concepts: [1],
    pre: [SQUARE_GAP],
    prompt: "$(@)(@)(@)$를 전개한 식은?",
    args: [],
    more: {
      domain: "(mx+a)(mx-a)(m²x²+a²)에서 m은 2~5, a는 2~6이고 m, a는 서로소",
      when: "m 또는 a가 1이면 «계수를 제곱하지 않음» · «상수를 한 번만 제곱함»이 정답과 같아지므로 뺀다. m, a가 공약수를 가지면 (2x+2)(2x-2)(4x²+4)처럼 더 작은 식의 상수배이므로 뺀다(HC10103 검토 2-7의 2 · 4).",
      branch: "x의 계수가 상수보다 작음 / 크거나 같음",
      load: "계수의 절댓값 1300 이하",
      each: () =>
        spread(
          grid(span(2, 5), span(2, 6)).filter(([m, a]) => gcd(m, a) === 1) as [number, number][],
          "chain-of-conjugates",
        ),
      count: 10,
    },
    make(mm, a) {
      const [s, t, u] = [lin(mm, a).tex, lin(mm, -a).tex, X.pow(2).times(mm * mm).plus(a * a).tex];
      const half = X.pow(2).times(mm * mm).minus(a * a);
      const f = X.pow(4).times(mm ** 4).minus(a ** 4);
      return {
        branch: mm < a ? "x의 계수가 상수보다 작음" : "x의 계수가 상수보다 크거나 같음",
        slots: [s, t, u],
        answer: `$${f.tex}$`,
        steps: [
          `앞의 두 식은 합과 차의 곱이므로 $(${s})(${t})=${half.tex}$이다.`,
          `이 결과와 셋째 식도 합과 차의 곱이므로 $(${half.tex})(${u})=${f.tex}$이다.`,
        ],
        wrong: [
          [X.pow(4).times(mm ** 4).plus(a ** 4).tex, "마지막 곱에서 상수항의 제곱을 빼지 않고 더했다."],
          [X.pow(4).times(mm * mm).minus(a ** 4).tex, "$x^2$의 계수 $" + mm * mm + "$을 다시 제곱하지 않았다."],
          [X.pow(4).times(mm ** 4).minus(a * a).tex, "상수 $" + a * a + "$을 다시 제곱하지 않았다."],
          [half.tex, "앞의 두 식만 곱하고 셋째 식을 곱하지 않았다."],
          [
            X.pow(4).times(mm ** 4).minus(X.pow(2).times(2 * mm * mm * a * a)).plus(a ** 4).tex,
            "마지막 곱을 차의 제곱으로 전개했다.",
          ],
        ],
      };
    },
    check([s, t, u]) {
      const f = product(E(s), E(t), E(u));
      return res(f, product(E(s), E(t)));
    },
  }),

  /* ── 기본 · 단답형 ──
   * 새로운 것: 두 제곱의 곱을 «곱의 제곱»으로 바꾸어 합차 공식 뒤에 완전제곱 공식을 쓴다. 공개한 기본 단답형은
   * 세제곱의 합 · 차 꼴(two-cube-products)과 세 일차식의 곱(three-linear-product)이다. */
  spec<[number, number]>({
    key: "square-of-conjugate-product",
    format: "단답형",
    difficulty: "기본",
    title: "합과 차의 제곱의 곱",
    ability: "calculation",
    plan: "(mx+a)²(mx-a)²={(mx+a)(mx-a)}²으로 묶어 합차 공식을 쓴 뒤 그 결과를 제곱한다.",
    why: "제곱끼리의 곱을 곱의 제곱으로 바꾸면 공식 두 개로 짧게 전개된다.",
    concepts: [1],
    pre: [SQUARE, SQUARE_GAP, "m2-01-05-c1"],
    prompt: "$(@)^2(@)^2$을 전개하시오.",
    args: [],
    more: {
      domain: "m은 1~3, a는 1~9이고 m, a는 서로소",
      when: "공개한 유형과 겹치는 조건이 없다. m, a가 공약수를 가지면 더 작은 식의 상수배이므로 뺀다.",
      branch: "x의 계수가 1 / 1이 아님",
      load: "계수의 절댓값 1300 이하",
      each: () =>
        spread(
          grid(span(1, 3), span(1, 9)).filter(([m, a]) => gcd(m, a) === 1).map(([m, a]) => [m, a] as [number, number]),
          "square-of-conjugate-product",
        ),
      count: 10,
    },
    make(m, a) {
      const [s, t] = [lin(m, a), lin(m, -a)];
      const half = X.pow(2).times(m * m).minus(a * a);
      const f = half.times(half);
      return {
        branch: m === 1 ? "x의 계수가 1" : "x의 계수가 1이 아님",
        slots: [s.tex, t.tex],
        answer: `$${f.tex}$`,
        steps: [
          `두 제곱의 곱은 곱의 제곱이고, 합차 공식으로 $(${s.tex})(${t.tex})=${half.tex}$이므로 $(${s.tex})^2(${t.tex})^2=(${half.tex})^2$이다.`,
          `차의 제곱 공식으로 전개하면 $(${half.tex})^2=${f.tex}$이다.`,
        ],
      };
    },
    check([s, t]) {
      const inner = product(E(s), E(t));
      return res(power(inner, 2), inner);
    },
  }),

  /* ── 기본 · 서술형 ──
   * 새로운 것: 두 넓이를 공식으로 전개해 뺐을 때 x항이 지워져 차가 x에 관계없이 일정함을 보인다. 공개한 기본
   * 서술형은 부피의 차를 식으로 나타내거나(volume-of-cut-cube) 한 문자로 놓고 전개한다(square-by-one-letter). */
  spec<[string, string, string]>({
    key: "rectangle-versus-square",
    format: "서술형",
    difficulty: "기본",
    title: "넓이의 차가 일정한 직사각형과 정사각형",
    ability: "problem_solving",
    plan: "정사각형의 넓이는 완전제곱 공식으로, 직사각형의 넓이는 (x+a)(x+b) 공식으로 전개하여 뺀다.",
    why: "두 공식을 각각 쓰고, 정사각형의 한 변이 두 변의 평균이라 x항이 지워지는 까닭까지 밝혀야 한다.",
    concepts: [1],
    pre: [SQUARE, EXPAND],
    prompt:
      "가로, 세로의 길이가 각각 $@$, $@$인 직사각형과 한 변의 길이가 $@$인 정사각형이 있다. 정사각형의 넓이에서 직사각형의 넓이를 뺀 값이 $x$의 값에 관계없이 일정함을 곱셈공식을 이용하여 보이고, 그 값을 구하시오. (단, 각 변의 길이는 양수이다.)",
    args: [],
    more: {
      domain: "직사각형의 두 변 x+a, x+b(a>b, a는 1~14, b는 -5~6, a+b는 0이 아닌 짝수), 정사각형의 한 변 x+(a+b)/2",
      when: "b가 0이면 «상수항의 부호를 잘못 씀»이 정답과 같아지므로 뺀다. a+b가 0이면 정사각형의 변이 x가 되어 공식을 쓰지 않으므로 뺀다.",
      branch: "세로의 상수항이 양수 / 음수",
      load: "값 49 이하",
      each: () =>
        spread(
          grid(span(1, 14), span(-5, 6)).flatMap(([a, b]) => {
            const c = (a + b) / 2;
            if (a <= b || !b || !c || !Number.isInteger(c)) return [];
            return [[lin(1, a).tex, lin(1, b).tex, lin(1, c).tex] as [string, string, string]];
          }),
          "rectangle-versus-square",
        ),
      count: 10,
      // 차가 같은 두 조건은 x를 옮긴 것일 뿐이다(x+a, x+b, x+c를 x+1만큼 밀어도 같은 꼴).
      twin: (s, t) => {
        const [a, b] = [s, t].map((v) => Number(v.replace("x", "") || 0));
        return `${a - b}|${Math.sign(b)}`;
      },
    },
    make(s, t, u) {
      const [a, b, c] = [s, t, u].map((v) => Number(v.replace("x", "") || 0));
      const sq = lin(1, c).times(lin(1, c));
      const rect = lin(1, a).times(lin(1, b));
      const d = c * c - a * b;
      // 기준 3의 대안(정사각형의 변을 X로 놓음)으로 풀면 두 넓이를 따로 전개하지 않는다. 그 길도 기준 1 · 2를 준다
      // (HC10103 검토 2-4의 57~66).
      const both = "정사각형의 한 변을 $X$로 놓고 차를 바로 구했으면 이 기준도 만점으로 한다.";
      return {
        branch: b > 0 ? "세로의 상수항이 양수" : "세로의 상수항이 음수",
        slots: [s, t, u],
        answer: `$${d}$`,
        steps: [
          `두 넓이를 각각 곱셈공식으로 전개하여 뺀다.`,
          [
            `정사각형의 넓이는 $(${u})^2=${sq.tex}$이다.`,
            `정사각형의 넓이를 $(${u})^2$으로 나타냈으나 전개하지 않았다.`,
            `$(${u})^2=x^2+2\\times ${c < 0 ? `(${c})` : c}\\times x+${c < 0 ? `(${c})` : c}^2$으로 공식에 넣어 써도 된다. ${both}`,
            `$(${u})^2$을 $x^2+${c * c}$로 전개하였다.`,
          ],
          [
            `직사각형의 넓이는 $(${s})(${t})=${rect.tex}$이다.`,
            `직사각형의 넓이를 $(${s})(${t})$로 나타냈으나 전개하지 않았다.`,
            `$x^2+(${a}${sgn(b)})x+${a}\\times ${b < 0 ? `(${b})` : b}$로 공식에 넣어 써도 된다. ${both}`,
            `두 상수의 곱의 부호를 바꾸어 상수항을 $${-a * b}$로 썼다.`,
          ],
          [
            // 만점에 «상수의 평균»을 요구하지 않는다. 부분 점수는 덜 된 상태(검토 2-3 · 2-6의 57~66).
            `넓이의 차는 $(${sq.tex})-(${rect.tex})=${d}$이다. 두 식의 $x$항이 모두 $${2 * c}x$로 같아 지워지므로, 차는 $x$의 값에 관계없이 일정하다.`,
            `두 넓이의 차를 세웠으나 정리하지 못했다.`,
            `정사각형의 변을 $X=${u}$로 놓으면 직사각형의 두 변은 $X+${(a - b) / 2}$, $X-${(a - b) / 2}$이므로 차는 $X^2-(X^2-${((a - b) / 2) ** 2})=${d}$이다.`,
            `직사각형의 넓이에서 정사각형의 넓이를 빼서 $${-d}$라 하였다.`,
          ],
          `따라서 넓이의 차는 $x$의 값에 관계없이 $${d}$로 일정하다.`,
        ],
      };
    },
    check([s, t, u]) {
      const sq = power(E(u), 2);
      const rect = product(E(s), E(t));
      return res(minus(sq, rect), [sq], [rect], [minus(sq, rect)]);
    },
  }),
];
