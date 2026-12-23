/**
 * HC10218 허근의 성질 x³=1, x³=-1 — 기본 · 응용.
 *
 * 방정식 x³=1, x³=-1의 한 허근 ω가 만족시키는 식(ω³=±1, ω²±ω+1=0), 거듭제곱의 순환, 켤레복소수 ω̄와의
 * 관계(ω+ω̄, ωω̄)를 써서 식의 값을 구한다. 삼차방정식의 근과 계수의 관계는 쓰지 않는다.
 * 검산은 인쇄된 방정식의 두 허근을 따로 구해 식에 넣고, 두 허근 어느 것에서도 값이 같은지 본다.
 */
import { E, coef, eq, n, need, res, type Sum } from "../../check";
import { spec, type HighSpec } from "../../spec";
import { im, re } from "../equations/check";
import {
  bothOmega,
  conj,
  div,
  imaginaryRoots,
  isReal,
  mul,
  omegaValue,
  powerOf,
  reduce,
  same,
  write,
} from "./check";
import { PRE, placed, poly, sgn, sumT, tm, wrap, fracAnswer } from "./kit";
import { plus } from "../../check";

export const W = "\\omega";
export const V = "\\overline{\\omega}";
/** ω^k의 글. k가 0이면 1, 1이면 ω */
export const pw = (k: number, base = W) =>
  k === 0 ? "1" : k === 1 ? base : `${base}^{${k}}`;
/** 방정식 x³=1의 허근이 만족시키는 식 */
export const CUBE_ONE =
  "$x^3-1=(x-1)(x^2+x+1)=0$에서 $\\omega$는 허근이므로 $x^2+x+1=0$의 근이다. 따라서 $\\omega^2+\\omega+1=0$이고 $\\omega^3=1$이다.";
/** 방정식 x³=-1의 허근이 만족시키는 식 */
export const CUBE_MINUS =
  "$x^3+1=(x+1)(x^2-x+1)=0$에서 $\\omega$는 허근이므로 $x^2-x+1=0$의 근이다. 따라서 $\\omega^2-\\omega+1=0$이고 $\\omega^3=-1$이다.";
/** 이차방정식 x²+x+1=0의 근에서 ω³=1을 끌어내는 말 */
export const QUAD_ONE =
  "$\\omega^2+\\omega+1=0$의 양변에 $\\omega-1$을 곱하면 $\\omega^3-1=0$이므로 $\\omega^3=1$이다.";
/** 이차방정식 x²-x+1=0의 근에서 ω³=-1을 끌어내는 말 */
export const QUAD_MINUS =
  "$\\omega^2-\\omega+1=0$의 양변에 $\\omega+1$을 곱하면 $\\omega^3+1=0$이므로 $\\omega^3=-1$이다.";
/** 켤레근과 두 근의 합 · 곱. sign은 x²+sign·x+1=0의 sign */
export const conjText = (sign: 1 | -1) =>
  `$x^2${sign > 0 ? "+" : "-"}x+1=0$의 계수가 모두 실수이므로 $\\omega$의 켤레복소수 $\\overline{\\omega}$도 근이다. 근과 계수의 관계에서 $\\omega+\\overline{\\omega}=${-sign}$, $\\omega\\overline{\\omega}=1$이다.`;
/** ω^k = (ω³)^q ω^r 의 값. minus가 참이면 ω³=-1 */
export function cyc(k: number, minus = false) {
  const q = Math.floor(k / 3);
  const r = k % 3;
  const s = minus && q % 2 ? -1 : 1;
  const value = r === 0 ? `${s}` : `${s < 0 ? "-" : ""}${pw(r)}`;
  const cube = q === 1 ? "\\omega^3" : `(\\omega^3)^{${q}}`;
  const text =
    k < 3 ? `${pw(k)}` : `${pw(k)}=${cube}${r ? pw(r) : ""}=${value}`;
  /** `20=3\times 6+2`. 나머지가 0이면 더하지 않는다. */
  const split = `${k}=3\\times ${q}${r ? `+${r}` : ""}`;
  return { q, r, s, value, text, split };
}
/** ω^k를 1, ω의 결합 [A, B](A+Bω)로. minus면 ω³=-1, ω²=ω-1, 아니면 ω³=1, ω²=-ω-1 */
export function basis(k: number, minus = false): [number, number] {
  const { r, s } = cyc(k, minus);
  const unit: [number, number] =
    r === 0 ? [1, 0] : r === 1 ? [0, 1] : minus ? [-1, 1] : [-1, -1];
  return [s * unit[0], s * unit[1]];
}
/** 인쇄된 방정식의 한 허근 */
export const rootOf = (equation: string) => imaginaryRoots(equation)[0];
/** 실수인 값 */
const realOf = (z: Sum) => {
  need(isReal(z), "값이 실수가 아닙니다.");
  return z;
};
/** 정수 계수 aω²+bω+c의 글 */
export const omegaPoly = (a: number, b: number, c: number) =>
  `${tm(a, "\\omega^2", true)}${tm(b, "\\omega", !a)}${a || b ? sgn(c) : c}`;
/** 지면의 `p\omega+q`에서 p, q를 읽는다. */
export function linearIn(text: string, name = W): [Sum, Sum] {
  const f = reduce(E(text.replaceAll(name, "w")));
  return [coef(f, "w", 1), coef(f, "w", 0)];
}

export const basics: readonly HighSpec[] = [
  spec({
    key: "power-sum-plus-constant-by-cycle",
    format: "객관식",
    difficulty: "기본",
    title: "x³=1의 허근의 두 거듭제곱의 합에 상수를 더한 값",
    ability: "calculation",
    plan: "$\\omega^3=1$을 써서 지수를 $3$으로 나눈 나머지로 거듭제곱을 줄이고, $\\omega^2+\\omega+1=0$으로 남은 식의 값을 구한다.",
    why: "지수를 나머지로 줄이는 한 가지 판단으로 끝난다.",
    concepts: [1, 2],
    pre: [PRE.factor, PRE.iCycle],
    prompt: `방정식 $x^3=1$의 한 허근을 $\\omega$라 할 때, $@$의 값은?`,
    args: [
      [10, 20, 3, 3],
      [31, 62, -2, 1],
      [100, 50, 5, 4],
      [15, 30, 1, 2],
      [44, 22, -4, 0],
    ] as [a: number, b: number, c: number, place: number][],
    make(a: number, b: number, c: number, place: number) {
      const [A, B] = [cyc(a), cyc(b)];
      const both = A.r === 0 && B.r === 0;
      need(both || A.r + B.r === 3, "두 거듭제곱의 합이 실수가 아닙니다.");
      const sum = both ? 2 : -1;
      const v = sum + c;
      return {
        branch: both ? "나머지가 모두 0" : "나머지가 1과 2",
        slots: [`${pw(a)}+${pw(b)}${sgn(c)}`],
        answer: `$${v}$`,
        wrong: placed(
          v,
          both
            ? [
                [-1 + c, `$${pw(a)}+${pw(b)}$를 $\\omega+\\omega^2$로 보아 $-1$로 계산했다.`],
                [c, `$${pw(a)}+${pw(b)}$를 $0$으로 보았다.`],
                [1 + c, "두 거듭제곱 가운데 하나만 $1$로 보고 다른 하나를 $0$으로 보았다."],
                [-2 + c, "두 거듭제곱을 모두 $-1$로 보았다."],
                [-c + 2, "상수항의 부호를 바꾸어 더했다."],
              ]
            : [
                [2 + c, "두 거듭제곱을 모두 $1$로 보았다."],
                [c, "$\\omega+\\omega^2$를 $0$으로 보았다."],
                [1 + c, "$\\omega+\\omega^2=1$로 부호를 잘못 썼다."],
                [-2 + c, "두 거듭제곱을 모두 $-1$로 보았다."],
                [-1 - c, "상수항의 부호를 바꾸어 더했다."],
              ],
          place,
        ),
        steps: [
          CUBE_ONE,
          `$${A.split}$이므로 $${A.text}$이다.`,
          `$${B.split}$이므로 $${B.text}$이다.`,
          both
            ? `따라서 $${pw(a)}+${pw(b)}=1+1=2$이다.`
            : `따라서 $${pw(a)}+${pw(b)}=\\omega+\\omega^2=-1$이다.`,
          `구하는 값은 $${sumT([sum, c])}$이다.`,
        ],
      };
    },
    check([s]) {
      return res(bothOmega("x^3=1", (w) => omegaValue(s, w)));
    },
  }),
  spec({
    key: "product-with-conjugate-shifted",
    format: "객관식",
    difficulty: "기본",
    title: "허근과 그 켤레복소수에 같은 수를 더한 두 수의 곱",
    ability: "understanding",
    plan: "계수가 실수이므로 켤레복소수도 근임을 쓰고, 근과 계수의 관계에서 두 근의 합과 곱을 구해 전개한 식에 넣는다.",
    why: "켤레복소수가 다른 한 근이라는 한 가지 판단으로 끝난다.",
    concepts: [3],
    pre: [PRE.conjRule, PRE.vieta],
    prompt: `방정식 $x^2+x+1=0$의 한 근을 $\\omega$라 할 때, $(@+\\omega)(@+\\overline{\\omega})$의 값은?`,
    args: [
      [3, 3],
      [4, 1],
      [5, 2],
      [6, 3],
      [7, 2],
    ] as [p: number, place: number][],
    make(p: number, place: number) {
      const v = p * p - p + 1;
      return {
        branch: p % 2 ? "더하는 수가 홀수" : "더하는 수가 짝수",
        slots: [p, p],
        answer: `$${v}$`,
        wrong: placed(
          v,
          [
            [p * p + p + 1, "$\\omega+\\overline{\\omega}=1$로 부호를 잘못 썼다."],
            [p * p + 1, `$${p}(\\omega+\\overline{\\omega})$를 빠뜨렸다.`],
            [p * p - p, "$\\omega\\overline{\\omega}$를 $0$으로 보았다."],
            [p * p - p - 1, "$\\omega\\overline{\\omega}=-1$로 보았다."],
            [p * p, `$${p}(\\omega+\\overline{\\omega})$에서 앞의 수를 곱하지 않고 $-1$로 계산했다.`],
            [(p - 1) ** 2, `전개에서 $${p}\\omega$와 $${p}\\overline{\\omega}$를 두 번씩 더해 가운데 항을 $${2 * p}(\\omega+\\overline{\\omega})$로 썼다.`],
          ],
          place,
        ),
        steps: [
          `$x^2+x+1=0$의 계수가 모두 실수이므로 $\\omega$의 켤레복소수 $\\overline{\\omega}$도 이 방정식의 근이다.`,
          `근과 계수의 관계에서 $\\omega+\\overline{\\omega}=-1$, $\\omega\\overline{\\omega}=1$이다.`,
          `$(${p}+\\omega)(${p}+\\overline{\\omega})=${p * p}+${p}(\\omega+\\overline{\\omega})+\\omega\\overline{\\omega}$이다.`,
          `여기에 넣으면 $${p * p}-${p}+1=${v}$이다.`,
          `따라서 구하는 값은 $${v}$이다.`,
        ],
      };
    },
    check([p, p2]) {
      const w = rootOf("x^2+x+1=0");
      const value = bothOmega("x^2+x+1=0", (z) =>
        omegaValue(`(${p}+\\omega)(${p2}+\\overline{\\omega})`, z),
      );
      return res(realOf(value), [
        eq("\\omega+\\overline{\\omega}", reduce(plus(w, conj(w)))),
        eq("\\omega\\overline{\\omega}", mul(w, conj(w))),
      ]);
    },
  }),
  spec({
    key: "sum-of-two-powers-for-cube-root-of-minus-one",
    format: "단답형",
    difficulty: "기본",
    title: "x³=-1의 허근의 두 거듭제곱의 합",
    ability: "calculation",
    plan: "$\\omega^3=-1$을 써서 지수를 $3$으로 나눈 몫의 홀짝으로 부호를 정하고, $\\omega^2-\\omega+1=0$으로 남은 식의 값을 구한다.",
    why: "$\\omega^3=-1$이라 몫이 홀수이면 부호가 바뀐다는 한 가지 판단으로 끝난다.",
    concepts: [1, 2],
    pre: [PRE.factor, PRE.iCycle],
    prompt: `방정식 $x^3+1=0$의 한 허근을 $\\omega$라 할 때, $${W}^{@}+${W}^{@}$의 값을 구하시오.`,
    args: [
      [7, 11],
      [8, 10],
      [12, 18],
      [9, 15],
      [21, 24],
    ] as [a: number, b: number][],
    make(a: number, b: number) {
      const [A, B] = [cyc(a, true), cyc(b, true)];
      const [x, y] = [basis(a, true), basis(b, true)];
      need(x[1] + y[1] === 0, "합이 실수가 아닙니다.");
      const v = x[0] + y[0];
      const tail = B.value.startsWith("-") ? B.value : `+${B.value}`;
      const last =
        A.r && B.r
          ? `$${A.value}${tail}$이고, $\\omega^2-\\omega+1=0$에서 $\\omega^2-\\omega=-1$이므로 그 값은 $${v}$이다.`
          : `$${A.value}${tail}=${v}$이다.`;
      return {
        branch: A.r ? "나머지가 1과 2" : "나머지가 모두 0",
        slots: [a, b],
        answer: `$${v}$`,
        steps: [
          CUBE_MINUS,
          `$${A.split}$이므로 $${A.text}$이다.`,
          `$${B.split}$이므로 $${B.text}$이다.`,
          `두 값을 더하면 ${last}`,
          `따라서 구하는 값은 $${v}$이다.`,
        ],
      };
    },
    check([a, b]) {
      return res(
        realOf(bothOmega("x^3+1=0", (w) => omegaValue(`\\omega^{${a}}+\\omega^{${b}}`, w))),
      );
    },
  }),
  spec({
    key: "count-of-exponents-giving-one",
    format: "단답형",
    difficulty: "기본",
    title: "x³=1의 허근의 거듭제곱이 1이 되는 지수의 개수",
    ability: "reasoning",
    plan: "$\\omega^3=1$이고 $\\omega$, $\\omega^2$가 $1$이 아님을 밝혀, $\\omega^n=1$인 것이 $n$이 $3$의 배수일 때뿐임을 보이고 그 개수를 센다.",
    why: "$\\omega^n=1$이 되는 지수가 $3$의 배수뿐임을 가리는 한 가지 판단으로 끝난다.",
    concepts: [2],
    pre: [PRE.factor, PRE.iCycle],
    prompt: `방정식 $x^3=1$의 한 허근을 $\\omega$라 할 때, $\\omega^{n}=1$을 만족시키는 $@$ 이하의 자연수 $n$의 개수를 구하시오.`,
    args: [[50], [20], [81], [200], [36]] as [N: number][],
    make(N: number) {
      const q = Math.floor(N / 3);
      return {
        branch: N % 3 ? "3의 배수가 아닌 끝" : "3의 배수인 끝",
        slots: [N],
        answer: `$${q}$`,
        steps: [
          CUBE_ONE,
          "$\\omega$는 허수이므로 $\\omega\\ne 1$이다. 또 $\\omega^2=1$이면 $\\omega^3=\\omega$에서 $\\omega=1$이 되어 모순이므로 $\\omega^2\\ne 1$이다.",
          "자연수 $n$을 $3$으로 나눈 나머지가 $0$, $1$, $2$일 때 $\\omega^{n}$은 차례로 $1$, $\\omega$, $\\omega^2$이다. 따라서 $\\omega^{n}=1$인 것은 $n$이 $3$의 배수일 때뿐이다.",
          `$${N}$ 이하의 $3$의 배수는 $3\\times 1$부터 $3\\times ${q}$까지이다.`,
          `따라서 구하는 개수는 $${q}$이다.`,
        ],
      };
    },
    check([N]) {
      const count = (w: Sum) => {
        let p = n(1);
        let c = 0;
        for (let k = 1; k <= Number(N); k++) {
          p = mul(p, w);
          if (same(p, n(1))) c++;
        }
        return n(c);
      };
      // 풀이가 인쇄된 끝 수까지 셌는지 본다(끝이 3의 배수이면 하나 늘려도 개수가 같다).
      return res(bothOmega("x^3=1", count), [n(Number(N))]);
    },
  }),
  spec({
    key: "product-of-three-term-and-its-conjugate-form",
    format: "서술형",
    difficulty: "기본",
    title: "x³=1의 허근으로 쓴 세 항의 식과 차례를 바꾼 식의 곱",
    ability: "calculation",
    plan: "전개한 뒤 $\\omega^3=1$로 $\\omega^4$, $\\omega^3$을 줄이고, 같은 계수끼리 묶어 $\\omega^2+\\omega=-1$을 넣는다.",
    why: "$\\omega^3=1$로 차수를 줄이고 $\\omega^2+\\omega$로 묶는 한 가지 판단으로 끝난다.",
    concepts: [1, 4],
    pre: [PRE.factor, PRE.complexMultiply],
    prompt: `방정식 $x^3=1$의 한 허근을 $\\omega$라 할 때, $(@)(@)$의 값을 구하고, 그 과정을 서술하시오.`,
    args: [
      [1, 2, 3],
      [2, -1, 1],
      [3, 1, -1],
      [1, -2, 2],
      [2, 3, -2],
    ] as [a: number, b: number, c: number][],
    make(a: number, b: number, c: number) {
      const S = a * a + b * b + c * c;
      const P = a * b + b * c + c * a;
      const v = S - P;
      const first = omegaPoly(a, b, c);
      const second = `${tm(a, "\\omega", true)}${tm(b, "\\omega^2")}${sgn(c)}`;
      return {
        branch: P > 0 ? "두 수씩 곱한 합이 양수" : "두 수씩 곱한 합이 음수",
        slots: [first, second],
        answer: `$${v}$`,
        steps: [
          [
            `${CUBE_ONE} 또 $\\omega^2+\\omega=-1$이다.`,
            "$\\omega^3=1$은 구했으나 $\\omega^2+\\omega$의 값을 구하지 않았다.",
            "$\\overline{\\omega}=\\omega^2$을 밝혀 두 식이 서로 켤레복소수임을 써도 된다.",
            "$\\omega^2+\\omega=1$로 부호를 잘못 썼다.",
          ],
          `전개하면 $${wrap(a)}^2\\omega^3+${wrap(b)}^2\\omega^3+${wrap(c)}^2+${wrap(a)}\\times ${wrap(b)}(\\omega^4+\\omega^2)+${wrap(a)}\\times ${wrap(c)}(\\omega^2+\\omega)+${wrap(b)}\\times ${wrap(c)}(\\omega^2+\\omega)$이다.`,
          [
            `$\\omega^3=1$이고 $\\omega^4=\\omega$이므로 세 묶음이 모두 $\\omega^2+\\omega$가 되어, 위 식은 $${wrap(a)}^2+${wrap(b)}^2+${wrap(c)}^2+(${wrap(a)}\\times ${wrap(b)}+${wrap(b)}\\times ${wrap(c)}+${wrap(c)}\\times ${wrap(a)})(\\omega^2+\\omega)$이다.`,
            "전개는 했으나 $\\omega^4$을 $\\omega$로 줄이지 못했다.",
            "$\\omega^2=-\\omega-1$을 넣어 $\\omega$에 대하여 정리해도 된다.",
            "$\\omega^4$을 $1$로 줄였다.",
          ],
          [
            `$${wrap(a)}^2+${wrap(b)}^2+${wrap(c)}^2=${S}$, $${wrap(a)}\\times ${wrap(b)}+${wrap(b)}\\times ${wrap(c)}+${wrap(c)}\\times ${wrap(a)}=${P}$이고, $\\omega^2+\\omega=-1$을 넣으면 위 식은 $${S}${sgn(-P)}$이다.`,
            "두 수의 합은 구했으나 $\\omega^2+\\omega=-1$을 넣어 하나의 수로 정리하지 못했다.",
            "세 수 가운데 두 수씩 곱한 것을 따로 구해 더해도 된다.",
            `$\\omega^2+\\omega$에 $1$을 넣어 $${S}${sgn(P)}$으로 정리했다.`,
          ],
          `따라서 구하는 값은 $${v}$이다.`,
        ],
      };
    },
    check([s1, s2]) {
      const w = rootOf("x^3=1");
      const f = reduce(E(s1.replaceAll(W, "w")));
      const [a, b, c] = [2, 1, 0].map((e) => coef(f, "w", e));
      const S = reduce(plus(plus(mul(a, a), mul(b, b)), mul(c, c)));
      const P = reduce(plus(plus(mul(a, b), mul(b, c)), mul(c, a)));
      const value = bothOmega("x^3=1", (z) => omegaValue(`(${s1})(${s2})`, z));
      return res(
        realOf(value),
        [eq("\\omega^3", powerOf(w, 3)), eq("\\omega^2+\\omega", reduce(plus(mul(w, w), w)))],
        [eq("\\omega^3", powerOf(w, 3))],
        [S, P],
      );
    },
  }),
  spec({
    key: "sum-of-powers-and-conjugate-powers-for-minus-one",
    format: "서술형",
    difficulty: "기본",
    title: "x³=-1의 허근과 그 켤레복소수의 거듭제곱의 합",
    ability: "understanding",
    plan: "켤레복소수도 같은 이차방정식의 근임을 밝혀 두 근의 합과 곱을 구하고, $\\omega^3=-1$로 지수를 줄여 같은 지수끼리 더한다.",
    why: "켤레복소수도 $\\omega^3=-1$을 만족시킨다는 것과 두 근의 합 · 곱을 쓰는 판단이 하나로 이어진다.",
    concepts: [3, 2],
    pre: [PRE.conjRule, PRE.vieta, PRE.vietaValue],
    prompt: `방정식 $x^3=-1$의 한 허근을 $\\omega$라 할 때, $${W}^{@}+${V}^{@}+${W}^{@}+${V}^{@}$의 값을 구하고, 그 과정을 서술하시오.`,
    args: [
      [7, 12],
      [8, 9],
      [13, 11],
      [14, 10],
      [15, 18],
    ] as [a: number, b: number][],
    make(a: number, b: number) {
      const f = (k: number) => {
        const { s, r } = cyc(k, true);
        return s * [2, 1, -1][r];
      };
      const term = (k: number) => {
        const { q, r, s } = cyc(k, true);
        const sign = s < 0 ? "-" : "";
        const inner = r === 1 ? "\\omega+\\overline{\\omega}" : "\\omega^2+\\overline{\\omega}^2";
        const pair = r === 0 ? "" : sign ? `=-(${inner})` : `=${inner}`;
        const cube = q === 1 ? "\\omega^3" : `(\\omega^3)^{${q}}`;
        return `$${cyc(k).split}$이므로 $\\omega^{${k}}+\\overline{\\omega}^{${k}}=${cube}${r ? pw(r) : ""}+${cube.replaceAll("\\omega", "\\overline{\\omega}")}${r ? pw(r, V) : ""}${pair}=${f(k)}$이다.`;
      };
      const v = f(a) + f(b);
      // 잘못된 풀이가 내는 값: 그 값이 정답과 같으면 그 잘못은 채점 기준에 쓰지 않는다.
      const sum = (g: (k: number) => number) => g(a) + g(b);
      const noSign = sum((k) => [2, 1, -1][k % 3]);
      const sumSign = sum((k) => cyc(k, true).s * [2, -1, -1][k % 3]);
      const noTwo = sum((k) => cyc(k, true).s * [2, 1, 1][k % 3]);
      const pick = (list: [number, string][]) => {
        const hit = list.find(([x]) => x !== v);
        need(!!hit, "정답과 다른 값을 내는 잘못이 없습니다.");
        return hit![1];
      };
      const rs = [a % 3, b % 3];
      const needSum = rs.some((r) => r !== 0);
      const needSquare = rs.includes(2);
      const termStep = (k: number): [string, string, string, string] => [
        term(k),
        cyc(k).q % 2
          ? `$(\\omega^3)^{${cyc(k).q}}$으로 지수를 줄였으나 몫이 홀수일 때의 부호 $-1$을 붙이지 못했다.`
          : "지수를 줄였으나 남은 거듭제곱의 합을 바르게 구하지 못했다.",
        "$\\omega^6=(\\omega^3)^2=1$을 써서 지수를 $6$으로 나눈 나머지로 줄여도 된다.",
        pick([
          [v - f(k) + (k >= 3 ? -1 : 1) * [2, 1, -1][k % 3], `$(\\omega^3)^{${cyc(k).q}}$을 $-1$로 보았다.`],
          [v - f(k) + [2, 1, -1][k % 3], `$(\\omega^3)^{${cyc(k).q}}$을 $1$로 보아 부호를 빠뜨렸다.`],
        ]),
      ];
      return {
        branch: f(a) * f(b) > 0 ? "두 묶음의 부호가 같음" : "두 묶음의 부호가 다름",
        slots: [a, a, b, b],
        answer: `$${v}$`,
        steps: [
          [
            `${CUBE_MINUS} 계수가 모두 실수이므로 켤레복소수 $\\overline{\\omega}$도 $x^2-x+1=0$의 근이고 $\\overline{\\omega}^3=-1$이다.`,
            "$\\omega^3=-1$은 구했으나 $\\overline{\\omega}$도 근임을 밝히지 않았다.",
            "$\\overline{\\omega}^3=\\overline{\\omega^3}=-1$로 밝혀도 된다.",
            pick([
              [noSign, "$\\omega+\\overline{\\omega}=1$은 그대로 두고 $\\omega^3=1$로 지수를 줄였다."],
              [sumSign, "$x^2-x+1=0$ 대신 $x^2+x+1=0$의 근으로 보았다."],
            ]),
          ],
          ...(needSum
            ? [
                [
                  `근과 계수의 관계에서 $\\omega+\\overline{\\omega}=1$, $\\omega\\overline{\\omega}=1$이다.${needSquare ? " 또 $\\omega^2+\\overline{\\omega}^2=(\\omega+\\overline{\\omega})^2-2\\omega\\overline{\\omega}=-1$이다." : ""}`,
                  needSquare
                    ? "두 근의 합과 곱은 구했으나 $\\omega^2+\\overline{\\omega}^2$을 구하지 못했다."
                    : "두 근의 합과 곱 가운데 하나만 바르게 구했다.",
                  needSquare
                    ? "$\\omega^2=\\omega-1$, $\\overline{\\omega}^2=\\overline{\\omega}-1$을 더해 구해도 된다."
                    : "$\\omega=\\dfrac{1\\pm\\sqrt{3}i}{2}$로 두 근을 직접 구해 더해도 된다.",
                  pick([
                    [sumSign, "$\\omega+\\overline{\\omega}=-1$로 부호를 잘못 썼다."],
                    [noTwo, "$\\omega^2+\\overline{\\omega}^2$을 $(\\omega+\\overline{\\omega})^2$으로 보아 $2\\omega\\overline{\\omega}$를 빼지 않았다."],
                  ]),
                ] as [string, string, string, string],
              ]
            : [
                `지수 $${a}$, $${b}$는 모두 $3$의 배수이므로 각 거듭제곱은 $\\omega^3$, $\\overline{\\omega}^3$의 거듭제곱으로 바로 줄어든다.`,
              ]),
          termStep(a),
          termStep(b),
          `따라서 구하는 값은 $${sumT([f(a), f(b)])}$이다.`,
        ],
      };
    },
    check([a, a2, b, b2]) {
      const w = rootOf("x^3=-1");
      const one = (k: string | number, k2: string | number) =>
        bothOmega("x^3=-1", (z) => omegaValue(`\\omega^{${k}}+\\overline{\\omega}^{${k2}}`, z));
      const value = bothOmega("x^3=-1", (z) =>
        omegaValue(`\\omega^{${a}}+\\overline{\\omega}^{${a2}}+\\omega^{${b}}+\\overline{\\omega}^{${b2}}`, z),
      );
      // 지수가 모두 3의 배수이면 두 근의 합과 곱을 쓰지 않는다.
      const needSum = [a, b].some((k) => Number(k) % 3 !== 0);
      return res(
        realOf(value),
        [eq("\\omega^3", powerOf(w, 3))],
        ...(needSum
          ? [[eq("\\omega+\\overline{\\omega}", reduce(plus(w, conj(w)))), eq("\\omega\\overline{\\omega}", mul(w, conj(w)))]]
          : []),
        [one(a, a2)],
        [one(b, b2)],
      );
    },
  }),
  spec({
    key: "real-coefficients-of-reduced-power-expression",
    format: "객관식",
    difficulty: "응용",
    title: "거듭제곱의 식을 mω+n 꼴로 나타낼 때의 m+n",
    ability: "problem_solving",
    plan: "$\\omega^3=1$로 지수를 줄이고 $\\omega^2=-\\omega-1$로 바꾸어 $m\\omega+n$ 꼴로 정리한 뒤, $\\omega$가 허수이고 $m$, $n$이 실수임을 써서 계수를 비교한다.",
    why: "지수를 줄이는 판단과, 허수 $\\omega$의 계수를 비교해 $m$, $n$을 정하는 판단이 함께 든다.",
    concepts: [1, 4],
    pre: [PRE.factor, PRE.complexEqual],
    prompt: `방정식 $x^3=1$의 한 허근 $\\omega$에 대하여 $@=m\\omega+n$일 때, 실수 $m$, $n$에 대하여 $m+n$의 값은?`,
    args: [
      [10, 20, -3, 4],
      [11, 16, -4, 0],
      [11, 9, 4, 1],
      [10, 8, -2, 4],
      [14, 16, 3, 2],
    ] as [a: number, b: number, p: number, place: number][],
    make(a: number, b: number, p: number, place: number) {
      const [x, y] = [basis(a), basis(b)];
      const [nn, m] = [x[0] + p * y[0], x[1] + p * y[1]];
      const v = m + nn;
      const wrongBasis = (unit2: [number, number]) => {
        const at = (k: number): [number, number] => {
          const r = k % 3;
          return r === 0 ? [1, 0] : r === 1 ? [0, 1] : unit2;
        };
        const [u, t] = [at(a), at(b)];
        return u[0] + p * t[0] + u[1] + p * t[1];
      };
      const [xm, ym] = [basis(a, true), basis(b, true)];
      const [A, B] = [cyc(a), cyc(b)];
      const expr = `${pw(a)}${tm(p, pw(b))}`;
      const reduced = `${A.value}${B.r ? tm(p, B.value) : sgn(p)}`;
      return {
        branch: A.r === 0 || B.r === 0 ? "나머지가 0인 지수가 있음" : "나머지가 모두 0이 아님",
        slots: [expr],
        answer: `$${v}$`,
        wrong: placed(
          v,
          [
            [wrongBasis([1, -1]), "$\\omega^2=1-\\omega$로 부호를 잘못 바꾸었다."],
            [wrongBasis([-1, 1]), "$\\omega^2=\\omega-1$로 부호를 잘못 바꾸었다."],
            [wrongBasis([1, 1]), "$\\omega^2=\\omega+1$로 두 부호를 모두 잘못 바꾸었다."],
            [m, "$m$의 값만 구했다."],
            [nn, "$n$의 값만 구했다."],
            [xm[0] + p * ym[0] + xm[1] + p * ym[1], "$x^3=-1$의 허근으로 보아 $\\omega^3=-1$, $\\omega^2=\\omega-1$로 지수를 줄이고 정리했다."],
            [m - nn, "$m-n$의 값을 구했다."],
          ],
          place,
        ),
        steps: [
          CUBE_ONE,
          `$${A.text}$, $${B.text}$이므로 주어진 식은 $${reduced}$이다.`,
          `$\\omega^2=-\\omega-1$을 넣어 정리하면 $${poly([m, nn], "\\omega")}$이다.`,
          `$\\omega$는 허수이고 $m$, $n$은 실수이므로 $m=${m}$, $n=${nn}$이다.`,
          `따라서 $m+n=${v}$이다.`,
        ],
      };
    },
    check([s]) {
      const w = rootOf("x^3=1");
      const z = omegaValue(s, w);
      const m = reduce(div(im(z), im(w)));
      const nn = reduce(plus(re(z), mul(m, mul(n(-1), re(w)))));
      need(isReal(m) && isReal(nn), "계수가 실수가 아닙니다.");
      return res(reduce(plus(m, nn)), [eq("m", m), eq("n", nn)]);
    },
  }),
  spec({
    key: "sum-of-reciprocals-of-shifted-root-and-conjugate",
    format: "객관식",
    difficulty: "응용",
    title: "허근과 그 켤레복소수에 같은 수를 더한 두 수의 역수의 합",
    ability: "understanding",
    plan: "두 분수를 통분해 분자를 두 근의 합으로, 분모를 두 근의 합과 곱으로 나타내고, 켤레복소수도 근임을 써서 근과 계수의 관계로 값을 넣는다.",
    why: "통분해 두 근의 합과 곱으로 바꾸는 판단과, 켤레복소수가 다른 한 근이라는 판단이 함께 든다.",
    concepts: [3, 4],
    pre: [PRE.conjRule, PRE.vieta, PRE.complexDivide],
    prompt: `방정식 $x^2+x+1=0$의 한 근을 $\\omega$라 할 때, $\\dfrac{1}{@+\\omega}+\\dfrac{1}{@+\\overline{\\omega}}$의 값은?`,
    args: [
      [2, 3],
      [3, 1],
      [4, 0],
      [-2, 2],
      [5, 3],
    ] as [p: number, place: number][],
    make(p: number, place: number) {
      const top = 2 * p - 1;
      const bottom = p * p - p + 1;
      const v = top / bottom;
      return {
        branch: p > 0 ? "더하는 수가 양수" : "더하는 수가 음수",
        slots: [p, p],
        answer: fracAnswer(v),
        wrong: placed(
          v,
          [
            [(2 * p + 1) / (p * p + p + 1), "$\\omega+\\overline{\\omega}=1$로 부호를 잘못 썼다."],
            [(2 * p) / bottom, "분자에서 $\\omega+\\overline{\\omega}$를 빠뜨렸다."],
            [top / (p * p - p), "분모에서 $\\omega\\overline{\\omega}$를 빠뜨렸다."],
            [top / (p * p + 1), `분모에서 $${p}(\\omega+\\overline{\\omega})$를 빠뜨렸다.`],
            [(2 * p + 1) / bottom, "분자에서만 $\\omega+\\overline{\\omega}=1$로 부호를 잘못 썼다."],
            [top / (p * p - p - 1), "분모에서 $\\omega\\overline{\\omega}=-1$로 보았다."],
            [(p - 1) / bottom, `분자를 통분할 때 $${wrap(p)}$를 한 번만 더했다.`],
          ],
          place,
        ),
        steps: [
          conjText(1),
          `통분하면 분자는 $${wrap(p)}+\\overline{\\omega}+${wrap(p)}+\\omega=${2 * p}+(\\omega+\\overline{\\omega})=${top}$이다.`,
          `분모는 $(${p}+\\omega)(${p}+\\overline{\\omega})=${p * p}${tm(p, "(\\omega+\\overline{\\omega})")}+\\omega\\overline{\\omega}=${bottom}$이다.`,
          `따라서 주어진 식은 $\\dfrac{${top}}{${bottom}}$이다.`,
          `구하는 값은 $${fracAnswer(v).replaceAll("$", "")}$이다.`,
        ],
      };
    },
    check([p, p2]) {
      const w = rootOf("x^2+x+1=0");
      const value = bothOmega("x^2+x+1=0", (z) =>
        omegaValue(`\\dfrac{1}{${p}+\\omega}+\\dfrac{1}{${p2}+\\overline{\\omega}}`, z),
      );
      return res(realOf(value), [
        eq("\\omega+\\overline{\\omega}", reduce(plus(w, conj(w)))),
        eq("\\omega\\overline{\\omega}", mul(w, conj(w))),
      ]);
    },
  }),
  spec({
    key: "product-of-one-plus-consecutive-powers",
    format: "단답형",
    difficulty: "응용",
    title: "1에 x³=1의 허근의 연속한 거듭제곱을 더한 수들의 곱",
    ability: "calculation",
    plan: "$1+\\omega=-\\omega^2$, $1+\\omega^2=-\\omega$, $1+\\omega^3=2$로 바꾸어 연속한 세 인수의 곱이 $2$임을 구하고, 같은 묶음이 몇 번 되풀이되는지 센다.",
    why: "$\\omega^2+\\omega+1=0$으로 각 인수를 바꾸는 판단과, 지수가 $3$마다 되풀이되어 세 인수씩 묶이는 판단이 함께 든다.",
    concepts: [2, 4],
    pre: [PRE.factor, PRE.iCycle],
    prompt: `방정식 $x^3=1$의 한 허근을 $\\omega$라 할 때, $(1+\\omega)(1+\\omega^{2})(1+\\omega^{3})\\times\\cdots\\times(1+\\omega^{@})$의 값을 구하시오.`,
    args: [[6], [9], [12], [15], [18]] as [N: number][],
    make(N: number) {
      const m = N / 3;
      need(Number.isInteger(m), "마지막 지수가 3의 배수가 아닙니다.");
      const v = 2 ** m;
      return {
        branch: m % 2 ? "묶음의 수가 홀수" : "묶음의 수가 짝수",
        slots: [N],
        answer: `$${v}$`,
        steps: [
          CUBE_ONE,
          "$\\omega^2+\\omega+1=0$에서 $1+\\omega=-\\omega^2$, $1+\\omega^2=-\\omega$이고, $1+\\omega^3=2$이다.",
          "따라서 $(1+\\omega)(1+\\omega^2)(1+\\omega^3)=(-\\omega^2)(-\\omega)\\times 2=2\\omega^3=2$이다.",
          `$\\omega^{k+3}=\\omega^{k}$이므로 지수가 $3$씩 커질 때마다 같은 세 인수가 되풀이되고, $1$부터 $${N}$까지에는 이런 묶음이 $${m}$개 있다.`,
          `따라서 구하는 값은 $2^{${m}}=${v}$이다.`,
        ],
      };
    },
    check([t]) {
      const N = Number(t);
      return res(
        bothOmega("x^3=1", (w) => {
          let p = n(1);
          let prod = n(1);
          for (let k = 1; k <= N; k++) {
            p = mul(p, w);
            prod = mul(prod, plus(n(1), p));
          }
          return prod;
        }),
      );
    },
  }),
  spec({
    key: "count-of-exponents-making-three-term-zero",
    format: "단답형",
    difficulty: "응용",
    title: "ω^{2n}+ω^n+1=0을 만족시키는 지수의 개수",
    ability: "reasoning",
    plan: "$n$을 $3$으로 나눈 나머지로 경우를 나누어 $\\omega^{2n}+\\omega^{n}+1$의 값을 구하고, 값이 $0$이 되는 경우의 $n$을 센다.",
    why: "나머지로 경우를 나누는 판단과, 나머지가 $1$, $2$일 때 모두 $\\omega^2+\\omega+1$ 꼴로 돌아간다는 판단이 함께 든다.",
    concepts: [2],
    pre: [PRE.factor, PRE.iCycle],
    prompt: `방정식 $x^3=1$의 한 허근을 $\\omega$라 할 때, $\\omega^{2n}+\\omega^{n}+1=0$을 만족시키는 $@$ 이하의 자연수 $n$의 개수를 구하시오.`,
    args: [[22], [30], [25], [40], [52]] as [N: number][],
    make(N: number) {
      const q = Math.floor(N / 3);
      const v = N - q;
      return {
        branch: N % 3 ? "끝이 3의 배수가 아님" : "끝이 3의 배수",
        slots: [N],
        answer: `$${v}$`,
        steps: [
          CUBE_ONE,
          "$n$이 $3$의 배수이면 $\\omega^{n}=1$, $\\omega^{2n}=1$이므로 $\\omega^{2n}+\\omega^{n}+1=3$이 되어 $0$이 아니다.",
          "$k$가 $0$ 이상의 정수일 때 $n=3k+1$이면 $\\omega^{n}=\\omega$, $\\omega^{2n}=\\omega^{6k+2}=\\omega^2$이므로 $\\omega^{2n}+\\omega^{n}+1=\\omega^2+\\omega+1=0$이다.",
          "$n=3k+2$이면 $\\omega^{n}=\\omega^2$, $\\omega^{2n}=\\omega^{6k+4}=\\omega$이므로 $\\omega^{2n}+\\omega^{n}+1=0$이다.",
          `따라서 $n$은 $3$의 배수가 아닌 자연수이고, $${N}$ 이하의 $3$의 배수가 $${q}$개이므로 구하는 개수는 $${N}-${q}=${v}$이다.`,
        ],
      };
    },
    check([N]) {
      return res(
        bothOmega("x^3=1", (w) => {
          let p = n(1);
          let c = 0;
          for (let k = 1; k <= Number(N); k++) {
            p = mul(p, w);
            if (!reduce(plus(plus(mul(p, p), p), n(1))).size) c++;
          }
          return n(c);
        }),
      );
    },
  }),
  spec({
    key: "quadratic-with-shifted-root-and-conjugate",
    format: "서술형",
    difficulty: "응용",
    title: "허근과 그 켤레복소수로 만든 두 수를 근으로 하는 이차방정식",
    ability: "problem_solving",
    plan: "켤레복소수도 근임을 써서 $\\omega+\\overline{\\omega}$, $\\omega\\overline{\\omega}$를 구하고, 새 두 근의 합과 곱을 그 값으로 나타낸 뒤 근과 계수의 관계로 계수를 정한다.",
    why: "두 수가 서로 켤레복소수임을 알아보는 판단과, 새 두 근의 합 · 곱을 처음 두 근의 합 · 곱으로 바꾸는 판단이 함께 든다.",
    concepts: [3],
    pre: [PRE.conjRule, PRE.vieta, PRE.fromRoots],
    prompt: `방정식 $x^2+x+1=0$의 한 근을 $\\omega$라 할 때, 두 수 $@$, $@$를 두 근으로 하는 이차방정식이 $x^2+ax+b=0$이다. 실수 $a$, $b$의 값을 구하고, 그 과정을 서술하시오.`,
    args: [
      [1, 2],
      [2, 3],
      [3, -1],
      [2, -3],
      [4, -1],
    ] as [p: number, q: number][],
    make(p: number, q: number) {
      const sum = 2 * q - p;
      const prod = p * p - p * q + q * q;
      const z = `${tm(p, "\\omega", true)}${sgn(q)}`;
      const zb = `${tm(p, "\\overline{\\omega}", true)}${sgn(q)}`;
      return {
        branch: q > 0 ? "더하는 수가 양수" : "더하는 수가 음수",
        slots: [z, zb],
        answer: `$a=${-sum}$, $b=${prod}$`,
        steps: [
          [
            conjText(1),
            "켤레복소수가 근임은 밝혔으나 두 근의 합과 곱을 구하지 않았다.",
            "$\\overline{\\omega}=-1-\\omega$를 넣어 계산해도 된다.",
            "$\\omega+\\overline{\\omega}=1$로 부호를 잘못 썼다.",
          ],
          [
            `두 수의 합은 $${p === 1 ? "" : p}(\\omega+\\overline{\\omega})${sgn(2 * q)}=${sumT([-p, 2 * q])}$이다.`,
            "두 수의 합을 세웠으나 계산이 틀렸다.",
            "두 수를 더한 뒤 $\\omega+\\overline{\\omega}$로 묶어도 된다.",
            `상수 $${q}$를 한 번만 더했다.`,
          ],
          [
            `두 수의 곱은 $${p * p === 1 ? "" : p * p}\\omega\\overline{\\omega}${tm(p * q, "(\\omega+\\overline{\\omega})")}+${q * q}=${sumT([p * p, -p * q, q * q])}$이다.`,
            "두 수의 곱을 전개했으나 값을 넣지 못했다.",
            `$\\overline{\\omega}=-1-\\omega$를 넣어 $(${z})(${zb})$를 $\\omega$에 대하여 정리하고 $\\omega^2+\\omega+1=0$을 써도 된다.`,
            "$\\omega\\overline{\\omega}$를 $-1$로 보았다.",
          ],
          `두 근의 합이 $${sum}$, 곱이 $${prod}$이므로 근과 계수의 관계에서 $-a=${sum}$, $b=${prod}$이다.`,
          `따라서 $a=${-sum}$, $b=${prod}$이다.`,
        ],
      };
    },
    check([z1, z2]) {
      const w = rootOf("x^2+x+1=0");
      const [u, v] = [omegaValue(z1, w), omegaValue(z2, w)];
      const sum = realOf(reduce(plus(u, v)));
      const prod = realOf(mul(u, v));
      return res(
        `$a=${write(reduce(mul(n(-1), sum)))}$, $b=${write(prod)}$`,
        [eq("\\omega+\\overline{\\omega}", reduce(plus(w, conj(w)))), eq("\\omega\\overline{\\omega}", mul(w, conj(w)))],
        [sum],
        [prod],
      );
    },
  }),
  spec({
    key: "remainder-of-power-polynomial-by-quadratic-factor",
    format: "서술형",
    difficulty: "응용",
    title: "거듭제곱의 합인 다항식을 x²+x+1로 나눈 나머지",
    ability: "problem_solving",
    plan: "나눗셈의 항등식을 세우고 $x^2+x+1=0$의 한 허근 $\\omega$를 넣어 몫을 지운 뒤, $\\omega^3=1$로 지수를 줄이고 $\\omega$가 허수임을 써서 나머지의 계수를 비교한다.",
    why: "몫을 지우려고 나누는 식의 허근을 넣는 판단과, 실수 계수를 비교해 나머지를 정하는 판단이 함께 든다.",
    concepts: [1, 4],
    pre: [PRE.divisionIdentity, PRE.complexEqual],
    prompt: `다항식 $x^{@}+x^{@}@$를 $x^2+x+1$로 나눈 나머지를 구하고, 그 과정을 서술하시오.`,
    args: [
      [7, 4, 1],
      [11, 6, -3],
      [13, 9, 2],
      [20, 14, 5],
      [16, 12, -4],
    ] as [a: number, b: number, c: number][],
    make(a: number, b: number, c: number) {
      const [x, y] = [basis(a), basis(b)];
      const [nn, m] = [x[0] + y[0] + c, x[1] + y[1]];
      need(m !== 0, "나머지가 상수입니다.");
      const [A, B] = [cyc(a), cyc(b)];
      const rest = poly([m, nn]);
      return {
        branch: m > 0 ? "일차항의 계수가 양수" : "일차항의 계수가 음수",
        slots: [a, b, sgn(c)],
        answer: `$${rest}$`,
        steps: [
          [
            `몫을 $Q(x)$, 나머지를 $mx+n$($m$, $n$은 실수)으로 놓으면 $x^{${a}}+x^{${b}}${sgn(c)}=(x^2+x+1)Q(x)+mx+n$이다. $x^2+x+1=0$의 한 허근을 $\\omega$라 하면 $\\omega^2+\\omega+1=0$이고, 양변에 $\\omega-1$을 곱하면 $\\omega^3-1=0$이므로 $\\omega^3=1$이다.`,
            "나눗셈의 항등식은 세웠으나 넣을 수를 정하지 못했다.",
            "$x^3-1=(x-1)(x^2+x+1)$을 써서 $x^3$을 $1$로 바꾸어 나누어도 된다.",
            "나머지를 상수로 놓았다.",
          ],
          `$x=\\omega$를 넣으면 $\\omega^2+\\omega+1=0$이므로 몫의 항이 지워져 $\\omega^{${a}}+\\omega^{${b}}${sgn(c)}=m\\omega+n$이다.`,
          A.r === 2 || B.r === 2
            ? `$${A.text}$, $${B.text}$이고 $\\omega^2=-\\omega-1$이므로 좌변은 $${poly([m, nn], "\\omega")}$이다.`
            : `$${A.text}$, $${B.text}$이므로 좌변은 $${poly([m, nn], "\\omega")}$이다.`,
          [
            `$\\omega$는 허수이고 $m$, $n$은 실수이므로 $m=${m}$, $n=${nn}$이다.`,
            "좌변을 정리했으나 계수를 비교하지 않았다.",
            "켤레근 $\\overline{\\omega}$도 넣어 두 식을 연립해도 된다.",
            "$m$과 $n$을 바꾸어 맞추었다.",
          ],
          `따라서 나머지는 $${rest}$이다.`,
        ],
      };
    },
    check([a, b, c]) {
      const w = rootOf("x^2+x+1=0");
      const z = omegaValue(`\\omega^{${a}}+\\omega^{${b}}${c}`, w);
      const m = reduce(div(im(z), im(w)));
      const nn = reduce(plus(re(z), mul(m, mul(n(-1), re(w)))));
      need(isReal(m) && isReal(nn), "나머지의 계수가 실수가 아닙니다.");
      return res(
        reduce(plus(mul(m, E("x")), nn)),
        [eq("\\omega^3", powerOf(w, 3))],
        [eq("m", m), eq("n", nn)],
      );
    },
  }),
];
