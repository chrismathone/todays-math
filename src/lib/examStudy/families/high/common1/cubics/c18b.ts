/**
 * HC10218 허근의 성질 x³=1, x³=-1 — 심화하 · 심화중.
 *
 * 자연수 n이 든 식의 합과 개수, 켤레복소수와 섞인 분수식, 나누는 식의 허근을 넣어 나머지를 정하는 문제를 다룬다.
 * 판단은 둘 이상이다. 검산은 인쇄된 방정식의 허근을 실제로 거듭제곱해 하나하나 더하거나 센다.
 */
import { E, coef, eq, n, need, plus, put, q, rat, res, solve, times, val, type Sum } from "../../check";
import { spec, type HighSpec } from "../../spec";
import { im, re } from "../equations/check";
import {
  bothOmega,
  conj,
  div,
  isReal,
  mul,
  omegaValue,
  powerOf,
  reduce,
  same,
  write,
} from "./check";
import { PRE, fracAnswer, fx, placed, poly, sgn, sumT, tm, wrap } from "./kit";
import { CUBE_MINUS, CUBE_ONE, QUAD_MINUS, basis, conjText, cyc, rootOf } from "./c18a";

/** 1부터 N까지 k를 늘리며 ω^k를 넘긴다. */
function each(w: Sum, N: number, at: (p: Sum, k: number) => void) {
  let p = n(1);
  for (let k = 1; k <= N; k++) {
    p = mul(p, w);
    at(p, k);
  }
}
const zero = (z: Sum) => !reduce(z).size;
/** 복소수 z를 실수 u, v로 z=u+v\omega 꼴로 나눈다. */
function inBasis(z: Sum, w: Sum): [Sum, Sum] {
  const v = reduce(div(im(z), im(w)));
  need(isReal(v), "ω의 계수가 실수가 아닙니다.");
  return [reduce(plus(re(z), mul(n(-1), mul(v, re(w))))), v];
}
/** 실수인 유리수의 값 */
const num = (z: Sum) => {
  need(isReal(z), "실수가 아닙니다.");
  const v = val(reduce(z));
  return Number(v.n) / Number(v.d);
};
/** 분수로 쓸 수 있는 오답만 남긴다. */
const writable = (list: readonly (readonly [number, string])[]) =>
  list.filter(([v]) => {
    for (let d = 1; d <= 60; d++) if (Math.abs(Math.round(v * d) - v * d) < 1e-9) return true;
    return false;
  });

export const deeper: readonly HighSpec[] = [
  spec({
    key: "sum-of-power-over-one-plus-double-power",
    format: "객관식",
    difficulty: "심화하",
    title: "ω^n을 1+ω^{2n}으로 나눈 값을 차례로 더한 합",
    ability: "reasoning",
    plan: "$n$을 $3$으로 나눈 나머지로 경우를 나누어 $1+\\omega^{2n}$을 $\\omega^2+\\omega+1=0$으로 바꾸어 각 값을 구하고, 나머지마다 몇 개인지 세어 더한다.",
    why: "나머지에 따라 분모를 바꾸는 판단과, 같은 값이 몇 번 나오는지 세는 판단이 함께 든다.",
    concepts: [2, 4],
    pre: [PRE.factor, PRE.iCycle, PRE.complexDivide],
    prompt: `방정식 $x^3=1$의 한 허근을 $\\omega$라 하고, 자연수 $n$에 대하여 $f(n)=\\dfrac{\\omega^{n}}{1+\\omega^{2n}}$이라 할 때, $f(1)+f(2)+f(3)+\\cdots+f(@)$의 값은?`,
    args: [
      [10, 2],
      [12, 1],
      [20, 0],
      [16, 2],
      [15, 1],
    ] as [N: number, place: number][],
    make(N: number, place: number) {
      const k = Math.floor(N / 3);
      const v = k / 2 - (N - k);
      const one = N - k - Math.floor((N + 1) / 3);
      return {
        branch: N % 3 ? "끝이 3의 배수가 아님" : "끝이 3의 배수",
        slots: [N],
        answer: fracAnswer(v),
        wrong: placed(
          v,
          writable([
            [2 * k - N, "$n$이 $3$의 배수일 때의 값을 $1$로 보았다."],
            [-N, "$n$이 $3$의 배수일 때도 값을 $-1$로 보았다."],
            [-k / 2 - (N - k), "$n$이 $3$의 배수일 때의 값을 $-\\dfrac{1}{2}$로 보았다."],
            [k / 2 + (N - k), "$1+\\omega^2=\\omega$로 부호를 잘못 써서 나머지가 $1$, $2$일 때의 값을 $1$로 보았다."],
            [k / 2 - one, "나머지가 $1$인 $n$만 $-1$로 세고 나머지가 $2$인 $n$을 빠뜨렸다."],
            ...(N % 3
              ? ([[-N / 2, `한 묶음의 합 $-\\dfrac{3}{2}$에 $\\dfrac{${N}}{3}$을 곱해 남는 항까지 묶음으로 보았다.`]] as const)
              : []),
            [(k + 1) / 2 - (N - k - 1), "$3$의 배수의 개수를 하나 많게 셌다."],
          ]),
          place,
        ),
        steps: [
          CUBE_ONE,
          "$n$이 $3$의 배수이면 $\\omega^{n}=1$, $\\omega^{2n}=1$이므로 $f(n)=\\dfrac{1}{2}$이다.",
          "$n=3m+1$이면 $\\omega^{n}=\\omega$, $\\omega^{2n}=\\omega^2$이고 $1+\\omega^2=-\\omega$이므로 $f(n)=\\dfrac{\\omega}{-\\omega}=-1$이다.",
          "$n=3m+2$이면 $\\omega^{n}=\\omega^2$, $\\omega^{2n}=\\omega^{6m+4}=\\omega$이고 $1+\\omega=-\\omega^2$이므로 $f(n)=\\dfrac{\\omega^2}{-\\omega^2}=-1$이다.",
          `$${N}$ 이하에서 $3$의 배수는 $${k}$개, $3$의 배수가 아닌 수는 $${N - k}$개이므로 구하는 값은 $\\dfrac{1}{2}\\times ${k}-${N - k}=${fx(v)}$이다.`,
        ],
      };
    },
    check([N]) {
      return res(
        bothOmega("x^3=1", (w) => {
          let sum = n(0);
          each(w, Number(N), (p) => {
            sum = plus(sum, div(p, plus(n(1), mul(p, p))));
          });
          return reduce(sum);
        }),
      );
    },
  }),
  spec({
    key: "ordered-pairs-with-power-times-conjugate-power-one",
    format: "객관식",
    difficulty: "심화하",
    title: "ω^m과 켤레복소수의 n제곱의 곱이 1이 되는 순서쌍의 개수",
    ability: "problem_solving",
    plan: "$\\overline{\\omega}=\\omega^2$을 밝혀 조건을 $\\omega^{m+2n}=1$로 바꾸고, $m+2n$이 $3$의 배수인 것이 $m$, $n$을 $3$으로 나눈 나머지가 같을 때임을 써서 나머지마다 센다.",
    why: "켤레복소수를 $\\omega$의 거듭제곱으로 바꾸는 판단과, 조건을 나머지의 짝으로 옮겨 세는 판단이 함께 든다.",
    concepts: [3, 2],
    pre: [PRE.conjRule, PRE.vieta, PRE.iCycle],
    prompt: `방정식 $x^3=1$의 한 허근을 $\\omega$라 할 때, $\\omega^{m}\\overline{\\omega}^{n}=1$을 만족시키는 $@$ 이하의 두 자연수 $m$, $n$의 순서쌍 $(m, n)$의 개수는?`,
    args: [
      [7, 4],
      [5, 3],
      [10, 4],
      [8, 2],
      [13, 3],
    ] as [N: number, place: number][],
    make(N: number, place: number) {
      const c = [0, 1, 2].map((r) =>
        Array.from({ length: N }, (_, i) => i + 1).filter((k) => k % 3 === r).length,
      );
      const v = c[0] ** 2 + c[1] ** 2 + c[2] ** 2;
      return {
        branch: N % 3 === 1 ? "끝을 3으로 나눈 나머지가 1" : "끝을 3으로 나눈 나머지가 1이 아님",
        slots: [N],
        answer: `$${v}$`,
        wrong: placed(
          v,
          [
            [c[0] ** 2, "$m$, $n$이 모두 $3$의 배수인 경우만 셌다."],
            [c[0] ** 2 + 2 * c[1] * c[2], "$\\overline{\\omega}$를 $\\omega$로 보아 $m+n$이 $3$의 배수인 경우를 셌다."],
            [N, "$m=n$인 경우만 셌다."],
            [(v + N) / 2, "$m\\le n$인 경우만 세어 순서쌍의 차례를 생각하지 않았다."],
            [c[1] ** 2 + c[2] ** 2, "$m$, $n$이 모두 $3$의 배수인 경우를 빠뜨렸다."],
            [v + N, "$m=n$인 경우를 따로 세어 한 번 더 더했다."],
            [N * N - v, "$m$, $n$을 $3$으로 나눈 나머지가 서로 다른 경우를 셌다."],
          ],
          place,
        ),
        steps: [
          `${CUBE_ONE} 계수가 실수이므로 $\\overline{\\omega}$도 $x^2+x+1=0$의 근이고, $\\omega\\overline{\\omega}=1$이므로 $\\overline{\\omega}=\\dfrac{1}{\\omega}=\\dfrac{\\omega^3}{\\omega}=\\omega^2$이다.`,
          "따라서 $\\omega^{m}\\overline{\\omega}^{n}=\\omega^{m+2n}$이고, 이 값이 $1$인 것은 $m+2n$이 $3$의 배수일 때뿐이다.",
          "$m+2n=(m-n)+3n$이므로 $m+2n$이 $3$의 배수인 것은 $m$, $n$을 $3$으로 나눈 나머지가 같을 때이다.",
          `$${N}$ 이하에서 $3$으로 나눈 나머지가 $0$, $1$, $2$인 수는 차례로 $${c[0]}$개, $${c[1]}$개, $${c[2]}$개이다.`,
          `따라서 구하는 개수는 $${c[0]}^2+${c[1]}^2+${c[2]}^2=${v}$이다.`,
        ],
      };
    },
    check([N]) {
      return res(
        bothOmega("x^3=1", (w) => {
          const powers: Sum[] = [];
          const bars: Sum[] = [];
          each(w, Number(N), (p) => powers.push(p));
          each(conj(w), Number(N), (p) => bars.push(p));
          let c = 0;
          for (const a of powers) for (const b of bars) if (same(mul(a, b), n(1))) c++;
          return n(c);
        }),
      );
    },
  }),
  spec({
    key: "sum-of-squared-power-pairs-for-minus-one",
    format: "단답형",
    difficulty: "심화하",
    title: "x²-x+1=0의 근과 켤레복소수의 거듭제곱의 합을 제곱해 더한 값",
    ability: "calculation",
    plan: "켤레복소수도 근임을 써서 $n=1$, $2$, $3$일 때의 값을 구하고, $\\omega^3=-1$에서 $f(n+3)=f(n)$임을 밝혀 세 항씩 묶어 더한다.",
    why: "앞의 세 값을 두 근의 합과 곱으로 구하는 판단과, 부호가 바뀌어도 제곱하면 값이 되풀이된다는 판단이 함께 든다.",
    concepts: [2, 3],
    pre: [PRE.conjRule, PRE.vieta, PRE.vietaValue],
    prompt: `방정식 $x^2-x+1=0$의 한 근을 $\\omega$라 하고, 자연수 $n$에 대하여 $f(n)=\\left(\\omega^{n}+\\overline{\\omega}^{n}\\right)^{2}$이라 할 때, $f(1)+f(2)+f(3)+\\cdots+f(@)$의 값을 구하시오.`,
    args: [[7], [10], [12], [14], [20]] as [N: number][],
    make(N: number) {
      const k = Math.floor(N / 3);
      const r = N % 3;
      const tail = [0, 1, 2][r];
      const v = 6 * k + tail;
      return {
        branch: r ? "끝이 3의 배수가 아님" : "끝이 3의 배수",
        slots: [N],
        answer: `$${v}$`,
        steps: [
          `${QUAD_MINUS} ${conjText(-1)}`,
          "$f(1)=(\\omega+\\overline{\\omega})^2=1$, $f(2)=(\\omega^2+\\overline{\\omega}^2)^2=\\left\\{(\\omega+\\overline{\\omega})^2-2\\omega\\overline{\\omega}\\right\\}^2=1$, $f(3)=(-1-1)^2=4$이다.",
          "$\\omega^{n+3}=-\\omega^{n}$, $\\overline{\\omega}^{n+3}=-\\overline{\\omega}^{n}$이므로 $f(n+3)=f(n)$이고, 연속한 세 항의 합은 $1+1+4=6$이다.",
          `$${N}=3\\times ${k}${r ? `+${r}` : ""}$이므로 세 항씩 $${k}$묶음${r ? `과 앞의 $${r}$항` : ""}이 있다.`,
          `따라서 구하는 값은 $${sumT(r ? [6 * k, tail] : [6 * k])}$이다.`,
        ],
      };
    },
    check([N]) {
      return res(
        bothOmega("x^2-x+1=0", (w) => {
          const ps: Sum[] = [];
          const bs: Sum[] = [];
          each(w, Number(N), (p) => ps.push(p));
          each(conj(w), Number(N), (p) => bs.push(p));
          let sum = n(0);
          ps.forEach((p, i) => {
            const s = plus(p, bs[i]);
            sum = plus(sum, mul(s, s));
          });
          return reduce(sum);
        }),
      );
    },
  }),
  spec({
    key: "conjugate-weighted-reciprocal-sum-for-minus-one",
    format: "단답형",
    difficulty: "심화하",
    title: "x²-x+1=0의 근과 켤레복소수를 엇갈려 놓은 두 분수의 합",
    ability: "understanding",
    plan: "통분한 분자를 $p(\\omega+\\overline{\\omega})+\\omega^2+\\overline{\\omega}^2$으로, 분모를 두 근의 합과 곱으로 나타내고 근과 계수의 관계로 값을 넣는다.",
    why: "켤레복소수가 다른 한 근이라는 판단과, 분자에 생기는 $\\omega^2+\\overline{\\omega}^2$을 두 근의 합과 곱으로 바꾸는 판단이 함께 든다.",
    concepts: [3, 4],
    pre: [PRE.conjRule, PRE.vieta, PRE.vietaValue],
    prompt: `방정식 $x^2-x+1=0$의 한 근을 $\\omega$라 할 때, $\\dfrac{\\overline{\\omega}}{@+\\omega}+\\dfrac{\\omega}{@+\\overline{\\omega}}$의 값을 구하시오.`,
    args: [[2], [3], [5], [-2], [-3]] as [p: number][],
    make(p: number) {
      const top = p - 1;
      const bottom = p * p + p + 1;
      const v = top / bottom;
      return {
        branch: p > 0 ? "더하는 수가 양수" : "더하는 수가 음수",
        slots: [p, p],
        answer: fracAnswer(v),
        steps: [
          conjText(-1),
          "$\\omega^2+\\overline{\\omega}^2=(\\omega+\\overline{\\omega})^2-2\\omega\\overline{\\omega}=1-2=-1$이다.",
          `통분하면 분자는 $\\overline{\\omega}(${p}+\\overline{\\omega})+\\omega(${p}+\\omega)=${p}(\\omega+\\overline{\\omega})+\\omega^2+\\overline{\\omega}^2=${sumT([p, -1])}$이다.`,
          `분모는 $(${p}+\\omega)(${p}+\\overline{\\omega})=${p * p}${tm(p, "(\\omega+\\overline{\\omega})")}+\\omega\\overline{\\omega}=${sumT([p * p, p, 1])}$이다.`,
          `따라서 구하는 값은 ${fracAnswer(v)}이다.`,
        ],
      };
    },
    check([p, p2]) {
      return res(
        bothOmega("x^2-x+1=0", (w) =>
          omegaValue(`\\dfrac{\\overline{\\omega}}{${p}+\\omega}+\\dfrac{\\omega}{${p2}+\\overline{\\omega}}`, w),
        ),
      );
    },
  }),
  spec({
    key: "exponents-for-divisibility-by-quadratic-factor",
    format: "서술형",
    difficulty: "심화하",
    title: "xⁿ+x+1이 x²+x+1로 나누어떨어지는 지수의 개수",
    ability: "reasoning",
    plan: "$x^2+x+1$의 두 허근을 넣은 값이 모두 $0$일 조건으로 바꾸고, 계수가 실수라 한 근만 보면 됨을 밝힌 뒤, $\\omega^{n}=\\omega^2$이 되는 $n$을 $3$으로 나눈 나머지로 가려 센다.",
    why: "나누어떨어짐을 허근을 넣은 값으로 옮기는 판단과, $\\omega^{n}=\\omega^2$이 되는 나머지를 가리는 판단이 함께 든다.",
    concepts: [1, 2],
    pre: [PRE.factorTheorem, PRE.conjRule, PRE.iCycle],
    prompt: `다항식 $x^{n}+x+1$이 $x^2+x+1$로 나누어떨어지도록 하는 $@$ 이하의 자연수 $n$의 개수를 구하고, 그 과정을 서술하시오.`,
    args: [[22], [31], [49], [40], [100]] as [N: number][],
    make(N: number) {
      const v = Math.floor((N + 1) / 3);
      const last = 3 * (v - 1) + 2;
      return {
        branch: N % 2 ? "끝이 홀수" : "끝이 짝수",
        slots: [N],
        answer: `$${v}$`,
        steps: [
          [
            "$x^2+x+1=0$의 판별식이 음수이므로 두 근은 서로 켤레복소수인 허근이다. 그 하나를 $\\omega$라 하면 $\\overline{\\omega}$도 근이고, $\\omega^2+\\omega+1=0$의 양변에 $\\omega-1$을 곱하면 $\\omega^3=1$이다.",
            "허근 $\\omega$를 정했으나 $\\omega^3=1$을 끌어내지 못했다.",
            "$x^3-1=(x-1)(x^2+x+1)$에서 $\\omega^3=1$을 얻어도 된다.",
            "$\\omega^3=-1$로 보았다.",
          ],
          "$P(x)=x^{n}+x+1$이 $(x-\\omega)(x-\\overline{\\omega})$로 나누어떨어지는 것은 $P(\\omega)=0$, $P(\\overline{\\omega})=0$일 때이다. $P(x)$의 계수가 실수이므로 $P(\\overline{\\omega})$는 $P(\\omega)$의 켤레복소수이고, $P(\\omega)=0$이면 $P(\\overline{\\omega})=0$이다. 또 $P(\\omega)=0$은 $\\omega^{n}=-\\omega-1=\\omega^2$과 같다.",
          [
            "$n$을 $3$으로 나눈 나머지가 $0$, $1$, $2$이면 $\\omega^{n}$은 차례로 $1$, $\\omega$, $\\omega^2$이고 이 셋은 서로 다르므로, $\\omega^{n}=\\omega^2$인 것은 나머지가 $2$일 때뿐이다.",
            "나머지로 경우를 나누었으나 세 값이 서로 다름을 밝히지 않았다.",
            "$\\omega^{n}=\\omega^2$의 양변에 $\\omega$를 곱해 $\\omega^{n+1}=1$로 바꾸어 $n+1$이 $3$의 배수임을 써도 된다.",
            "$\\omega^{n}=\\omega$로 세워 나머지가 $1$인 $n$을 셌다.",
          ],
          `$${N}$ 이하에서 $3$으로 나눈 나머지가 $2$인 자연수는 $2$, $5$, $\\cdots$, $${last}$이다.`,
          [
            `따라서 구하는 개수는 $${v}$이다.`,
            "조건에 맞는 $n$을 찾았으나 개수를 잘못 셌다.",
            `$${last}=3\\times ${v - 1}+2$에서 개수를 세어도 된다.`,
            "$3$의 배수인 $n$까지 넣어 셌다.",
          ],
        ],
      };
    },
    check([N]) {
      const w = rootOf("x^2+x+1=0");
      const residue = [0, 1, 2].find((r) => same(powerOf(w, r), mul(w, w)));
      return res(
        bothOmega("x^2+x+1=0", (z) => {
          let c = 0;
          each(z, Number(N), (p) => {
            if (zero(plus(plus(p, z), n(1)))) c++;
          });
          return n(c);
        }),
        [eq("\\omega^3", powerOf(w, 3))],
        [n(residue ?? -1)],
        [
          n(
            (() => {
              let c = 0;
              each(w, Number(N), (p) => {
                if (zero(plus(plus(p, w), n(1)))) c++;
              });
              return c;
            })(),
          ),
        ],
      );
    },
  }),
  spec({
    key: "real-pair-from-reciprocals-of-root-and-conjugate",
    format: "서술형",
    difficulty: "심화하",
    title: "근과 그 켤레복소수의 역수로 쓴 식이 주어진 복소수와 같게 하는 실수",
    ability: "problem_solving",
    plan: "두 근의 곱이 $1$임에서 $\\dfrac{1}{\\omega}=\\overline{\\omega}$, $\\dfrac{1}{\\overline{\\omega}}=\\omega$를 얻고, $\\overline{\\omega}=-1-\\omega$로 바꾸어 $\\omega$에 대하여 정리한 뒤 실수부분과 $\\omega$의 계수를 비교한다.",
    why: "역수를 켤레복소수로 바꾸는 판단과, $\\omega$가 허수임을 써서 계수를 비교하는 판단이 함께 든다.",
    concepts: [3],
    pre: [PRE.conjRule, PRE.vieta, PRE.complexEqual],
    prompt: `방정식 $x^2+x+1=0$의 한 근을 $\\omega$라 할 때, 실수 $a$, $b$가 $\\dfrac{a}{\\omega}+\\dfrac{b}{\\overline{\\omega}}=@$를 만족시킨다. $a$, $b$의 값을 구하고, 그 과정을 서술하시오.`,
    args: [
      [2, 3],
      [-1, 2],
      [3, 1],
      [-2, -3],
      [1, -4],
    ] as [p: number, q: number][],
    make(p: number, qq: number) {
      const a = -p;
      const b = qq - p;
      return {
        branch: p > 0 ? "실수부분이 양수" : "실수부분이 음수",
        slots: [`${p}${tm(qq, "\\omega")}`],
        answer: `$a=${a}$, $b=${b}$`,
        steps: [
          [
            `${conjText(1)} 따라서 $\\dfrac{1}{\\omega}=\\overline{\\omega}$, $\\dfrac{1}{\\overline{\\omega}}=\\omega$이다.`,
            "켤레복소수가 근임은 밝혔으나 역수를 켤레복소수로 바꾸지 못했다.",
            "분모를 $\\omega\\overline{\\omega}$로 통분해도 된다.",
            "$\\dfrac{1}{\\omega}=\\omega$로 보았다.",
          ],
          "좌변은 $a\\overline{\\omega}+b\\omega$이고, $\\overline{\\omega}=-1-\\omega$를 넣으면 $-a+(b-a)\\omega$이다.",
          [
            `$a$, $b$가 실수이고 $\\omega$가 허수이므로 $-a=${p}$, $b-a=${qq}$이다. 따라서 $a=${a}$이다.`,
            "식을 정리했으나 계수를 비교하지 않았다.",
            "켤레복소수를 넣은 식과 연립해도 된다.",
            "$\\omega$의 계수를 $b$로 보았다.",
          ],
          `$b=${qq}+${wrap(a)}=${b}$이다.`,
          [
            `따라서 $a=${a}$, $b=${b}$이다.`,
            "$a$는 구했으나 $b$를 구하지 못했다.",
            "구한 값을 넣어 처음 식이 성립하는지 확인해도 된다.",
            "$b-a$의 값을 $b$로 답했다.",
          ],
        ],
      };
    },
    check([rhs]) {
      const w = rootOf("x^2+x+1=0");
      const split = (z: Sum) => inBasis(z, w);
      const [u1, u2] = split(div(n(1), w));
      const [v1, v2] = split(div(n(1), conj(w)));
      const [p1, p2] = split(omegaValue(rhs, w));
      const row = (x: Sum, y: Sum, c: Sum) =>
        plus(plus(times(E("a"), x), times(E("b"), y)), mul(n(-1), c));
      const [a, b] = solve([row(u1, v1, p1), row(u2, v2, p2)], ["a", "b"]);
      return res(
        `$a=${write(rat(a))}$, $b=${write(rat(b))}$`,
        [eq("\\omega\\overline{\\omega}", mul(w, conj(w)))],
        [eq("a", rat(a))],
        [eq("b", rat(b))],
      );
    },
  }),
];

export const middle18: readonly HighSpec[] = [
  spec({
    key: "count-where-one-plus-root-power-is-real",
    format: "객관식",
    difficulty: "심화중",
    title: "1+ω의 거듭제곱이 실수가 되는 지수의 개수",
    ability: "reasoning",
    plan: "$1+\\omega=-\\omega^2$으로 바꾸어 $(1+\\omega)^{n}=(-1)^{n}\\omega^{2n}$으로 나타내고, $\\omega^{2n}$이 실수인 것이 $n$이 $3$의 배수일 때뿐임을 밝혀 센다.",
    why: "밑을 $-\\omega^2$으로 바꾸는 판단과, 부호 $(-1)^{n}$은 실수 여부에 영향이 없고 $\\omega^{2n}$만 가리면 된다는 판단이 함께 든다.",
    concepts: [2, 1],
    pre: [PRE.factor, PRE.iCycle],
    prompt: `방정식 $x^3=1$의 한 허근을 $\\omega$라 할 때, $(1+\\omega)^{n}$이 실수가 되도록 하는 $@$ 이하의 자연수 $n$의 개수는?`,
    args: [
      [47, 2],
      [95, 1],
      [69, 2],
      [41, 0],
      [87, 1],
    ] as [N: number, place: number][],
    make(N: number, place: number) {
      const v = Math.floor(N / 3);
      return {
        branch: N % 3 ? "끝이 3의 배수가 아님" : "끝이 3의 배수",
        slots: [N],
        answer: `$${v}$`,
        wrong: placed(
          v,
          [
            [Math.floor(N / 6), "값이 $1$인 경우만 셌다."],
            [Math.floor((N + 3) / 6), "값이 $-1$인 경우만 셌다."],
            [Math.floor(N / 2), "$(-1)^{n}$만 보고 $n$이 짝수인 경우를 셌다."],
            [Math.ceil(N / 2), "$(-1)^{n}$만 보고 $n$이 홀수인 경우를 셌다."],
            [N - v, "$n$이 $3$의 배수가 아닌 경우를 셌다."],
            [Math.floor(N / 2) + v - Math.floor(N / 6), "$n$이 짝수이거나 $3$의 배수인 경우를 셌다."],
          ],
          place,
        ),
        steps: [
          CUBE_ONE,
          "$\\omega^2+\\omega+1=0$에서 $1+\\omega=-\\omega^2$이므로 $(1+\\omega)^{n}=(-1)^{n}\\omega^{2n}$이고, 이것이 실수인 것은 $\\omega^{2n}$이 실수일 때이다.",
          "$2n$을 $3$으로 나눈 나머지가 $0$, $1$, $2$이면 $\\omega^{2n}$은 $1$, $\\omega$, $\\omega^2$이고, $\\omega$, $\\omega^2$은 허수이다.",
          "따라서 $2n$이 $3$의 배수, 곧 $n$이 $3$의 배수일 때만 실수이다.",
          `$${N}$ 이하의 $3$의 배수는 $${v}$개이므로 구하는 개수는 $${v}$이다.`,
        ],
      };
    },
    check([N]) {
      return res(
        bothOmega("x^3=1", (w) => {
          let c = 0;
          each(plus(n(1), w), Number(N), (p) => {
            if (isReal(p)) c++;
          });
          return n(c);
        }),
        // 끝이 3의 배수이면 하나 늘려도 개수가 같으므로, 풀이가 인쇄된 끝 수까지 셌는지 본다.
        [n(Number(N))],
      );
    },
  }),
  spec({
    key: "product-of-two-real-numbers-from-norm-and-sum",
    format: "객관식",
    difficulty: "심화중",
    title: "두 실수의 합과 켤레복소수로 만든 곱이 주어질 때 두 실수의 곱",
    ability: "problem_solving",
    plan: "켤레복소수도 근임을 써서 $(a+b\\omega)(a+b\\overline{\\omega})$를 $a^2-ab+b^2$으로 바꾸고, $(a+b)^2-3ab$로 고쳐 주어진 합을 넣는다.",
    why: "켤레복소수 쌍의 곱을 두 근의 합 · 곱으로 바꾸는 판단과, 대칭식을 합과 곱으로 고치는 판단이 함께 든다.",
    concepts: [3, 4],
    pre: [PRE.conjRule, PRE.vieta, PRE.vietaValue],
    prompt: `방정식 $x^2+x+1=0$의 한 근을 $\\omega$라 할 때, 두 실수 $a$, $b$가 $a+b=@$, $(a+b\\omega)(a+b\\overline{\\omega})=@$를 만족시킨다. $ab$의 값은?`,
    args: [
      [4, 7, 2],
      [5, 13, 1],
      [6, 12, 0],
      [2, 7, 2],
      [7, 19, 1],
    ] as [s: number, k: number, place: number][],
    make(s: number, k: number, place: number) {
      const v = (s * s - k) / 3;
      need(Number.isInteger(v) && s * s - 4 * v >= 0, "두 실수가 없습니다.");
      return {
        branch: v > 0 ? "곱이 양수" : "곱이 음수",
        slots: [s, k],
        answer: `$${v}$`,
        wrong: placed(
          v,
          writable([
            [s * s - k, "$\\omega+\\overline{\\omega}=1$로 보아 $a^2+ab+b^2=k$로 세웠다."],
            [(s * s - k) / 2, "가운데 항을 빠뜨려 $a^2+b^2$이 주어진 값과 같다고 보았다."],
            [(k - s * s) / 3, "$(a+b)^2-3ab$에서 부호를 거꾸로 옮겼다."],
            [s * s - 2 * v, "$ab$ 대신 $a^2+b^2$의 값을 구했다."],
            [(s * s + k) / 3, "$a^2-ab+b^2=(a+b)^2+3ab$로 고쳤다."],
            [k - s * s, "$a^2-ab+b^2=(a+b)^2+ab$로 고쳤다."],
          ]),
          place,
        ),
        steps: [
          conjText(1),
          "$(a+b\\omega)(a+b\\overline{\\omega})=a^2+ab(\\omega+\\overline{\\omega})+b^2\\omega\\overline{\\omega}=a^2-ab+b^2$이다.",
          "$a^2-ab+b^2=(a+b)^2-3ab$이다.",
          `주어진 값을 넣으면 $${s * s}-3ab=${k}$이다.`,
          `따라서 $ab=${v}$이다.`,
        ],
      };
    },
    check([s, k]) {
      const w = rootOf("x^2+x+1=0");
      // b = s - a를 넣어 a에 대한 식으로 만들고, 실수인 a에서 ab를 구한다.
      const a = E("a");
      const b = plus(n(Number(s)), mul(n(-1), a));
      const z = mul(plus(a, mul(b, w)), plus(a, mul(b, conj(w))));
      const g = reduce(plus(z, n(-Number(k))));
      need(!im(g).size, "곱이 실수가 아닙니다.");
      const f = (e: number) => num(coef(re(g), "a", e));
      const [c0, c1, c2] = [f(0), f(1), f(2)];
      const disc = c1 * c1 - 4 * c2 * c0;
      need(c2 !== 0 && disc >= 0, "실수인 a가 없습니다.");
      // 실수 a를 실제로 구해 b=s-a와 곱한다.
      const root = (-c1 + Math.sqrt(disc)) / (2 * c2);
      const ab = root * (Number(s) - root);
      need(Math.abs(ab * 3 - Math.round(ab * 3)) < 1e-6, "곱이 유리수가 아닙니다.");
      return res(rat(q(Math.round(ab * 3), 3)));
    },
  }),
  spec({
    key: "remainder-by-quadratic-for-minus-one-evaluated",
    format: "단답형",
    difficulty: "심화중",
    title: "x²-x+1로 나눈 나머지의 값",
    ability: "calculation",
    plan: "나눗셈의 항등식에 $x^2-x+1=0$의 한 허근 $\\omega$를 넣고, $\\omega^3=-1$로 지수를 줄이되 몫의 홀짝으로 부호를 정한 뒤 $\\omega^2=\\omega-1$로 정리해 계수를 비교한다.",
    why: "$\\omega^3=-1$이라 부호가 바뀌는 것을 가리는 판단과, 허수 $\\omega$의 계수를 비교해 나머지를 정하는 판단이 함께 든다.",
    concepts: [1, 4],
    pre: [PRE.divisionIdentity, PRE.complexEqual, PRE.factor],
    prompt: `다항식 $P(x)=@$에 대하여 $P(x)$를 $x^2-x+1$로 나눈 나머지를 $R(x)$라 할 때, $R(@)$의 값을 구하시오.`,
    args: [
      [10, 5, 2, 2],
      [8, 7, -4, 3],
      [14, 6, -3, -2],
      [16, 3, 5, -3],
      [20, 1, 3, 4],
    ] as [a: number, b: number, c: number, p: number][],
    make(a: number, b: number, c: number, p: number) {
      const [x, y] = [basis(a, true), basis(b, true)];
      const [nn, m] = [x[0] + y[0] + c, x[1] + y[1]];
      need(m !== 0, "나머지가 상수입니다.");
      const v = m * p + nn;
      const [A, B] = [cyc(a, true), cyc(b, true)];
      const term = (k: number) => (k === 1 ? "x" : `x^{${k}}`);
      const wt = (k: number) => (k === 1 ? "\\omega" : `\\omega^{${k}}`);
      return {
        branch: m > 0 ? "일차항의 계수가 양수" : "일차항의 계수가 음수",
        slots: [`${term(a)}+${term(b)}${sgn(c)}`, p],
        answer: `$${v}$`,
        steps: [
          `몫을 $Q(x)$, 나머지를 $R(x)=mx+n$($m$, $n$은 실수)이라 하면 $P(x)=(x^2-x+1)Q(x)+mx+n$이다. $x^2-x+1=0$의 한 허근을 $\\omega$라 할 때, ${QUAD_MINUS}`,
          `$x=\\omega$를 넣으면 $${wt(a)}+${wt(b)}${sgn(c)}=m\\omega+n$이다.`,
          `$${A.text}$${b >= 3 ? `, $${B.text}$` : ""}이고 $\\omega^2=\\omega-1$이므로 좌변은 $${poly([m, nn], "\\omega")}$이다.`,
          `$\\omega$는 허수이고 $m$, $n$은 실수이므로 $m=${m}$, $n=${nn}$이고 $R(x)=${poly([m, nn])}$이다.`,
          `따라서 $R(${p})=${m === 1 ? "" : m === -1 ? "-" : `${m}\\times `}${wrap(p)}${sgn(nn)}=${v}$이다.`,
        ],
      };
    },
    check([P, p]) {
      const w = rootOf("x^2-x+1=0");
      const z = reduce(put(E(P), "x", w));
      const m = reduce(div(im(z), im(w)));
      const nn = reduce(plus(re(z), mul(m, mul(n(-1), re(w)))));
      need(isReal(m) && isReal(nn), "나머지의 계수가 실수가 아닙니다.");
      return res(reduce(plus(mul(m, n(Number(p))), nn)), [eq("m", m), eq("n", nn)]);
    },
  }),
  spec({
    key: "sum-of-exponents-giving-one-for-minus-one",
    format: "단답형",
    difficulty: "심화중",
    title: "x²-x+1=0의 근의 거듭제곱이 1이 되는 지수의 합",
    ability: "reasoning",
    plan: "$\\omega^3=-1$에서 $\\omega^6=1$을 얻고, $\\omega$부터 $\\omega^5$까지가 $1$이 아님을 밝혀 $\\omega^{n}=1$인 것이 $n$이 $6$의 배수일 때뿐임을 보인 뒤 그 합을 구한다.",
    why: "주기가 $3$이 아니라 $6$이라는 판단과, 조건에 맞는 수의 합을 등차인 수의 합으로 구하는 판단이 함께 든다.",
    concepts: [1, 2],
    pre: [PRE.factor, PRE.iCycle],
    prompt: `방정식 $x^2-x+1=0$의 한 근을 $\\omega$라 할 때, $\\omega^{n}=1$을 만족시키는 $@$ 이하의 모든 자연수 $n$의 합을 구하시오.`,
    args: [[23], [35], [41], [53], [29]] as [N: number][],
    make(N: number) {
      const m = Math.floor(N / 6);
      const v = 3 * m * (m + 1);
      return {
        branch: m % 2 ? "6의 배수가 홀수 개" : "6의 배수가 짝수 개",
        slots: [N],
        answer: `$${v}$`,
        steps: [
          `${QUAD_MINUS} 따라서 $\\omega^6=(\\omega^3)^2=1$이다.`,
          "$\\omega$, $\\omega^2=\\omega-1$은 허수이고, $\\omega^3=-1$, $\\omega^4=-\\omega$, $\\omega^5=-\\omega^2$이므로 $\\omega$부터 $\\omega^5$까지는 $1$이 아니다.",
          "$n$을 $6$으로 나눈 나머지를 $r$라 하면 $\\omega^{n}=\\omega^{r}$이므로, $\\omega^{n}=1$인 것은 $n$이 $6$의 배수일 때뿐이다.",
          `$${N}$ 이하의 $6$의 배수는 $6$, $12$, $\\cdots$, $${6 * m}$의 $${m}$개이다.`,
          m <= 4
            ? `따라서 구하는 합은 $${Array.from({ length: m }, (_, i) => 6 * (i + 1)).join("+")}=${v}$이다.`
            : `따라서 구하는 합은 $6\\times (1+2+\\cdots+${m})=6\\times ${(m * (m + 1)) / 2}=${v}$이다.`,
        ],
      };
    },
    check([N]) {
      return res(
        bothOmega("x^2-x+1=0", (w) => {
          let s = 0;
          each(w, Number(N), (p, k) => {
            if (same(p, n(1))) s += k;
          });
          return n(s);
        }),
      );
    },
  }),
  spec({
    key: "remainder-by-cube-minus-one-from-two-remainders",
    format: "서술형",
    difficulty: "심화중",
    title: "x-1과 x²+x+1로 나눈 나머지로 x³-1로 나눈 나머지 구하기",
    ability: "problem_solving",
    plan: "$x^3-1$로 나눈 나머지를 $ax^2+bx+c$로 놓고, $x=1$과 $x^2+x+1=0$의 한 허근 $\\omega$를 넣어 두 나머지와 견주어 세 식을 세운다.",
    why: "$x^3-1$의 인수를 가려 넣을 수를 정하는 판단과, $\\omega$를 넣은 식에서 실수 계수를 비교해 두 식을 얻는 판단이 함께 든다.",
    concepts: [1, 4],
    pre: [PRE.divisionIdentity, PRE.remainder, PRE.complexEqual],
    prompt: `다항식 $P(x)$를 $x-1$로 나눈 나머지는 $@$이고, $x^2+x+1$로 나눈 나머지는 $@$이다. $P(x)$를 $x^3-1$로 나눈 나머지를 구하고, 그 과정을 서술하시오.`,
    args: [
      [7, 1, 3],
      [2, -1, 0],
      [-4, 2, -3],
      [11, -2, 4],
      [0, 3, -6],
    ] as [r: number, m: number, n: number][],
    make(r: number, m: number, nn: number) {
      const a = (r - m - nn) / 3;
      need(Number.isInteger(a), "나머지의 계수가 정수가 아닙니다.");
      const [b, c] = [a + m, a + nn];
      const rest = poly([a, b, c]);
      return {
        branch: a > 0 ? "이차항의 계수가 양수" : "이차항의 계수가 음수",
        slots: [r, poly([m, nn])],
        answer: `$${rest}$`,
        steps: [
          [
            "몫을 $Q(x)$, 나머지를 $ax^2+bx+c$($a$, $b$, $c$는 실수)라 하면 $P(x)=(x^3-1)Q(x)+ax^2+bx+c$이다. $x^3-1=(x-1)(x^2+x+1)$이고, $x^2+x+1=0$의 한 허근을 $\\omega$라 하면 $\\omega^2+\\omega+1=0$, $\\omega^3=1$이다.",
            "나눗셈의 항등식은 세웠으나 $x^3-1$의 인수를 쓰지 못했다.",
            `나머지를 $a(x^2+x+1)${m < 0 ? "" : "+"}${poly([m, nn])}$로 놓고 $x=1$만 넣어도 된다.`,
            "나머지를 일차식으로 놓았다.",
          ],
          `나머지 정리에서 $P(1)=${r}$이고, $x=1$을 넣으면 $a+b+c=${r}$이다.`,
          [
            `$P(x)$를 $x^2+x+1$로 나눈 나머지가 $${poly([m, nn])}$이므로 $P(\\omega)=${poly([m, nn], "\\omega")}$이다. 한편 $x=\\omega$를 넣으면 $P(\\omega)=a\\omega^2+b\\omega+c=(c-a)+(b-a)\\omega$이므로, 실수 계수를 비교하면 $c-a=${nn}$, $b-a=${m}$이다.`,
            "$\\omega$를 넣었으나 계수를 비교하지 못했다.",
            "켤레복소수 $\\overline{\\omega}$를 넣은 식과 함께 풀어도 된다.",
            "$\\omega^2$을 $\\omega+1$로 바꾸어 부호가 틀렸다.",
          ],
          `$a+b+c=3a+(b-a)+(c-a)$이므로 $3a${sgn(m + nn)}=${r}$에서 $a=${a}$, $b=${b}$, $c=${c}$이다.`,
          [
            `따라서 구하는 나머지는 $${rest}$이다.`,
            "세 식은 세웠으나 연립하여 풀지 못했다.",
            "구한 나머지를 $x^2+x+1$로 나누어 나머지가 맞는지 확인해도 된다.",
            "$b-a$, $c-a$의 값을 $b$, $c$로 답했다.",
          ],
        ],
      };
    },
    check([r, rest]) {
      const w = rootOf("x^2+x+1=0");
      const f = E("ax^2+bx+c");
      // a\omega^2+b\omega+c를 실제 근으로 계산한 \omega^2의 1, \omega 성분으로 나누어 견준다.
      const [s1, s2] = inBasis(mul(w, w), w);
      const [n0, m0] = inBasis(reduce(put(E(rest), "x", w)), w);
      const [a, b, c] = solve(
        [
          plus(put(f, "x", n(1)), n(-Number(r))),
          plus(plus(times(E("a"), s1), E("c")), mul(n(-1), n0)),
          plus(plus(times(E("a"), s2), E("b")), mul(n(-1), m0)),
        ],
        ["a", "b", "c"],
      );
      const [A, B, C] = [rat(a), rat(b), rat(c)];
      return res(
        reduce(plus(plus(mul(A, E("x^2")), mul(B, E("x"))), C)),
        [eq("\\omega^3", powerOf(w, 3))],
        [eq("c-a", reduce(plus(C, mul(n(-1), A)))), eq("b-a", reduce(plus(B, mul(n(-1), A))))],
        [reduce(plus(plus(mul(A, E("x^2")), mul(B, E("x"))), C))],
      );
    },
  }),
  spec({
    key: "count-of-exponents-making-minus-one-quadratic-zero",
    format: "서술형",
    difficulty: "심화중",
    title: "ω^{2n}-ω^n+1=0을 만족시키는 지수의 개수",
    ability: "understanding",
    plan: "$t=\\omega^{n}$으로 놓으면 $t$가 $x^2-x+1=0$의 근이어야 하므로 $\\omega^{n}$이 $\\omega$ 또는 $\\overline{\\omega}$이고, $\\overline{\\omega}=\\omega^5$임을 밝혀 $n$을 $6$으로 나눈 나머지로 센다.",
    why: "조건을 같은 이차방정식의 근으로 바꾸어 읽는 판단과, 켤레복소수를 $\\omega^5$로 나타내는 판단이 함께 든다.",
    concepts: [1, 3],
    pre: [PRE.factor, PRE.conjRule, PRE.vieta],
    prompt: `방정식 $x^3=-1$의 한 허근을 $\\omega$라 할 때, $\\omega^{2n}-\\omega^{n}+1=0$을 만족시키는 $@$ 이하의 자연수 $n$의 개수를 구하고, 그 과정을 서술하시오.`,
    args: [[24], [30], [40], [36], [52]] as [N: number][],
    make(N: number) {
      const count = (r: number) => (N >= r ? Math.floor((N - r) / 6) + 1 : 0);
      const [c1, c5] = [count(1), count(5)];
      const v = c1 + c5;
      return {
        branch: N % 6 ? "끝이 6의 배수가 아님" : "끝이 6의 배수",
        slots: [N],
        answer: `$${v}$`,
        steps: [
          [
            `${CUBE_MINUS} 양변을 제곱하면 $\\omega^6=1$이다.`,
            "$\\omega^3=-1$은 구했으나 $\\omega^6=1$을 쓰지 않았다.",
            "$\\omega^{n}$의 값을 $n=1$부터 $6$까지 차례로 구해도 된다.",
            "$\\omega^3=1$로 보았다.",
          ],
          "$\\omega^{n}$은 $n$을 $6$으로 나눈 나머지가 $0$, $1$, $2$, $3$, $4$, $5$일 때 차례로 $1$, $\\omega$, $\\omega^2$, $-1$, $-\\omega$, $-\\omega^2$이고, 이 여섯 값은 서로 다르다.",
          [
            "$t=\\omega^{n}$으로 놓으면 $t^2-t+1=0$이므로 $\\omega^{n}$은 $x^2-x+1=0$의 근 $\\omega$ 또는 $\\overline{\\omega}$이다. 계수가 실수이므로 $\\overline{\\omega}$도 근이고 $\\omega\\overline{\\omega}=1$이므로 $\\overline{\\omega}=\\dfrac{1}{\\omega}=\\dfrac{\\omega^6}{\\omega}=\\omega^5$이다.",
            "$\\omega^{n}=\\omega$인 경우 하나만 찾고 켤레복소수인 경우를 빠뜨렸다.",
            "나머지가 $0$부터 $5$까지인 여섯 경우에 $\\omega^{2n}-\\omega^{n}+1$의 값을 하나하나 구해도 된다.",
            "$\\overline{\\omega}=\\omega^2$으로 보았다.",
          ],
          "따라서 $n$을 $6$으로 나눈 나머지가 $1$ 또는 $5$이다.",
          [
            `$${N}$ 이하에서 나머지가 $1$인 수는 $${c1}$개, $5$인 수는 $${c5}$개이므로 구하는 개수는 $${c1}+${c5}=${v}$이다.`,
            "나머지는 바르게 찾았으나 개수를 잘못 셌다.",
            "$6$개씩 묶을 때마다 두 개씩 들어 있음을 써서 세어도 된다.",
            "나머지가 $1$인 수만 셌다.",
          ],
        ],
      };
    },
    check([N]) {
      const w = rootOf("x^3=-1");
      let c = 0;
      each(w, Number(N), (p) => {
        if (zero(plus(plus(mul(p, p), mul(n(-1), p)), n(1)))) c++;
      });
      return res(
        bothOmega("x^3=-1", (z) => {
          let k = 0;
          each(z, Number(N), (p) => {
            if (zero(plus(plus(mul(p, p), mul(n(-1), p)), n(1)))) k++;
          });
          return n(k);
        }),
        [eq("\\omega^3", powerOf(w, 3))],
        [eq("\\omega\\overline{\\omega}", mul(w, conj(w)))],
        [n(c)],
      );
    },
  }),
];
