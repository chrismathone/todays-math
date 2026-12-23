/**
 * HC10215 삼차방정식과 사차방정식(2) — 기본 · 응용.
 *
 * 공통부분의 치환, 네 일차식의 짝짓기, 이차식을 제곱으로 놓는 복이차식, 제곱의 차, 계수가 대칭인 사차식,
 * 허근이 주어진 삼차방정식을 다룬다. 삼차방정식의 근과 계수의 관계는 쓰지 않는다.
 */
import {
  E,
  coef,
  eq,
  n,
  need,
  plus,
  put,
  quadPairs,
  rat,
  res,
  solve,
  times,
  val,
  type Sum,
} from "../../check";
import { spec, type HighSpec } from "../../spec";
import { im, re } from "../equations/check";
import {
  approx,
  conj,
  distinct,
  imags,
  mul,
  prodOf,
  reals,
  reduce,
  rootsOf,
  rootsText,
  same,
  sideOf,
  sumOf,
} from "./check";
import {
  PRE,
  cT,
  discT,
  lin,
  linear,
  mulc,
  orList,
  placed,
  poly,
  prodT,
  quadRoots,
  sgn,
  sqrtT,
  sumT,
  tm,
  conjIdle,
} from "./kit";

/** `(x^2+2x)^2-(x^2+2x)-6`처럼 공통부분 inner로 쓴 이차식 */
export const nest = (inner: string, A: number, B: number) =>
  `(${inner})^2${tm(A, `(${inner})`)}${sgn(B)}`;
/** 이차방정식 x²+px-t=0의 근을 판별식과 함께 적는 말 */
export function branch(p: number, t: number, D = "D") {
  const z = quadRoots(1, p, -t);
  const head = `$x^2${tm(p, "x")}${sgn(-t)}=0$`;
  if (z.kind === "imaginary")
    return {
      z,
      text: `${head}의 판별식을 $${D}$라 하면 $${D}=${discT(1, p, -t)}$로 음수이므로 두 허근 ${orList(z.list)}를 가진다.`,
    };
  if (z.kind === "double")
    return { z, text: `${head}에서 $${lin(Number(z.list[0]))}^2=0$이므로 $x=${z.list[0]}$(중근)이다.` };
  return {
    z,
    text: z.rational
      ? `${head}에서 $${linear(z.list.map(Number))}=0$이므로 ${z.text}이다.`
      : `${head}에서 근의 공식으로 ${orList(z.list)}이다.`,
  };
}
/** 실수 계수의 식에 복소수를 넣은 값이 0이라는 식을 실수부분과 허수부분 둘로 가른다. */
export const parts = (s: Sum) => [re(s), im(s)];
/** 계수가 실수인 삼차방정식의 켤레근을 적는 말 */
export const conjText = (z: string, w: string) =>
  `$P(x)$의 계수가 모두 실수이므로 $\\overline{P(${z})}=P(${w})$이다. $P(${z})=0$이므로 $P(${w})=0$이고, $${w}$도 근이다.`;
/** 두 허근 m±ni를 근으로 하는 이차식의 말 */
export const pairText = (m: number, n: number) =>
  `두 근 $${cT(m, n)}$, $${cT(m, -n)}$의 합은 $${2 * m}$, 곱은 $${m * m + n * n}$이므로 두 수를 근으로 하는 이차방정식은 $${poly([1, -2 * m, m * m + n * n])}=0$이다.`;

export const basics: readonly HighSpec[] = [
  spec({
    key: "real-root-product-by-common-part",
    format: "객관식",
    difficulty: "기본",
    title: "공통부분을 한 문자로 놓아 푼 사차방정식의 실근의 곱",
    ability: "calculation",
    plan: "되풀이되는 이차식을 한 문자로 놓아 이차방정식을 풀고, 되돌린 두 이차방정식을 판별식으로 가려 실근인 쪽의 두 근의 곱을 모은다.",
    why: "공통부분을 찾아 치환해야 하고, 되돌린 이차방정식마다 실근을 가지는지 가려야 한다.",
    concepts: [1, 2],
    pre: [PRE.commonPart, PRE.disc, PRE.vieta],
    prompt: `사차방정식 $@=0$의 실근의 곱은?`,
    args: [
      [2, 3, -2, 0],
      [-4, 5, -6, 0],
      [3, 4, 10, 4],
      [-2, 8, -3, 1],
      [1, 6, -2, 1],
    ] as [p: number, t1: number, t2: number, place: number][],
    make(p: number, t1: number, t2: number, place: number) {
      const inner = `x^2${tm(p, "x")}`;
      const ts = [t1, t2];
      const real = ts.filter((t) => p * p + 4 * t > 0);
      const v = real.reduce((s, t) => s * -t, 1);
      const imag = ts.filter((t) => p * p + 4 * t < 0);
      const [b1, b2] = ts.map((t) => branch(p, t));
      return {
        branch: imag.length ? "한쪽이 허근" : "두 쪽 모두 실근",
        slots: [nest(inner, -(t1 + t2), t1 * t2)],
        answer: `$${v}$`,
        wrong: placed(
          v,
          [
            [t1 * t2, "허근까지 네 근을 모두 곱했다."],
            [real.reduce((s, t) => s * t, 1), "이차방정식의 두 근의 곱을 상수항의 부호를 바꾼 값으로 구했다."],
            ...imag.map((t): [number, string] => [-t, "허근을 가지는 쪽의 두 근의 곱을 골랐다."]),
            ...real.map((t): [number, string] => [-t, "한 이차방정식의 두 근의 곱만 구했다."]),
            [-p * real.length, "곱 대신 실근의 합을 구했다."],
            [t1 + t2, "치환한 문자의 두 값을 더했다."],
            [-v, "곱의 부호를 바꾸어 썼다."],
          ],
          place,
        ),
        steps: [
          `$${inner}$가 되풀이되므로 $${inner}=t$로 놓으면 $t^2${tm(-(t1 + t2), "t")}${sgn(t1 * t2)}=0$이다.`,
          `$${linear(ts, "t")}=0$이므로 $t=${t1}$ 또는 $t=${t2}$이다.`,
          `$t=${t1}$일 때 ${b1.text}`,
          `$t=${t2}$일 때 ${b2.text}`,
          real.length === 1
            ? `따라서 실근은 $x^2${tm(p, "x")}${sgn(-real[0])}=0$의 두 근이고, 그 곱은 $${v}$이다.`
            : `따라서 실근은 네 근 모두이고, 두 이차방정식의 두 근의 곱을 각각 구해 곱하면 $${prodT(real.map((t) => -t))}$이다.`,
        ],
      };
    },
    check([s]) {
      const roots = reals(rootsOf(sideOf(s)));
      return res(prodOf(roots), roots);
    },
  }),
  spec({
    key: "imaginary-product-by-pairing-four-factors",
    format: "객관식",
    difficulty: "기본",
    title: "네 일차식을 둘씩 짝지어 푼 사차방정식의 두 허근의 곱",
    ability: "understanding",
    plan: "상수항의 합이 같은 두 일차식끼리 짝지어 곱하여 공통부분을 만들고, 치환한 이차방정식을 풀어 허근을 가지는 쪽을 가린다.",
    why: "짝을 바르게 지어야 공통부분이 생기고, 되돌린 두 이차방정식 가운데 허근을 가지는 쪽을 판별식으로 골라야 한다.",
    concepts: [1, 2],
    pre: [PRE.fourFactors, PRE.disc, PRE.vieta],
    prompt: `방정식 $@=@$의 두 허근의 곱은?`,
    args: [
      [[-1, 1, 2, 4], 10, 2],
      [[-2, -1, 2, 3], 12, 2],
      [[0, 1, 4, 5], 14, 3],
      [[1, 3, 5, 7], 9, 3],
      [[-4, -2, 1, 3], 20, 4],
    ] as [u: number[], tr: number, place: number][],
    make(u: number[], tr: number, place: number) {
      const [u1, u2, u3, u4] = u;
      need(u1 + u4 === u2 + u3, "짝의 합이 다릅니다.");
      const s = u1 + u4;
      const [P, Q] = [u1 * u4, u2 * u3];
      const k = (tr + P) * (tr + Q);
      const ti = -(P + Q) - tr;
      need(s * s + 4 * tr > 0 && s * s + 4 * ti < 0, "실근과 허근이 갈리지 않습니다.");
      const lhs = u.map((v) => lin(-v)).join("");
      const inner = `x^2${tm(s, "x")}`;
      const v = -ti;
      return {
        branch: s > 0 ? "공통부분의 일차항이 양수" : "공통부분의 일차항이 음수",
        slots: [lhs, k],
        answer: `$${v}$`,
        wrong: placed(
          v,
          [
            [-tr, "실근을 가지는 쪽의 두 근의 곱을 골랐다."],
            [ti, "두 근의 곱의 부호를 바꾸었다."],
            [P * Q - k, "실근까지 네 근을 모두 곱했다."],
            [k, "우변의 수를 답으로 골랐다."],
            [tr, "실근을 가지는 쪽의 치환한 값을 골랐다."],
            [P + Q, "짝지은 두 이차식의 상수항을 더했다."],
          ],
          place,
        ),
        steps: [
          `$${lin(-u1)}${lin(-u4)}=${poly([1, s, P])}$, $${lin(-u2)}${lin(-u3)}=${poly([1, s, Q])}$이므로 이렇게 짝지어 곱하면 $${inner}$가 되풀이된다.`,
          `$${inner}=t$로 놓으면 $${P ? `(t${sgn(P)})` : "t"}${Q ? `(t${sgn(Q)})` : "t"}=${k}$, 곧 $t^2${tm(P + Q, "t")}${sgn(P * Q - k)}=0$이므로 $${linear([tr, ti], "t")}=0$에서 $t=${tr}$ 또는 $t=${ti}$이다.`,
          `$t=${tr}$일 때 $x^2${tm(s, "x")}${sgn(-tr)}=0$의 판별식은 $${discT(1, s, -tr)}$로 양수이므로 이 이차방정식은 두 실근을 가진다.`,
          `$t=${ti}$일 때 $x^2${tm(s, "x")}${sgn(-ti)}=0$의 판별식은 $${discT(1, s, -ti)}$로 음수이므로 두 허근은 이 이차방정식의 근이다.`,
          `따라서 이차방정식의 근과 계수의 관계에서 두 허근의 곱은 $${v}$이다.`,
        ],
      };
    },
    check([lhs, k]) {
      const f = sideOf(`${lhs}=${k}`);
      const all = rootsOf(f);
      const roots = imags(all);
      need(roots.length === 2, "허근이 둘이 아닙니다.");
      const s = halfCubic(f);
      return res(prodOf(roots), distinct(all.map((z) => square(z, s))));
    },
  }),
  spec({
    key: "imaginary-product-of-biquadratic",
    format: "단답형",
    difficulty: "기본",
    title: "x²을 한 문자로 놓아 푼 사차방정식의 두 허근의 곱",
    ability: "calculation",
    plan: "$x^2$을 한 문자로 놓아 이차방정식을 풀고, 음수가 되는 값에서 나오는 두 허근을 구해 곱한다.",
    why: "$x^2$을 한 문자로 놓는 꼴을 알아보고, $x^2$이 음수인 쪽에서 허근이 나온다는 것을 가려야 한다.",
    concepts: [1],
    pre: [PRE.evenQuartic, PRE.factor, PRE.complexMultiply],
    prompt: `사차방정식 $@=0$의 두 허근의 곱을 구하시오.`,
    args: [
      [1, -4],
      [2, -3],
      [4, -9],
      [5, -2],
      [3, -5],
    ] as [t1: number, t2: number][],
    make(t1: number, t2: number) {
      const r = sqrtT(-t2);
      return {
        branch: Number.isInteger(Math.sqrt(t1)) ? "실근이 정수" : "실근이 무리수",
        slots: [poly([1, 0, -(t1 + t2), 0, t1 * t2])],
        answer: `$${-t2}$`,
        steps: [
          `$x^2=t$로 놓으면 $t^2${tm(-(t1 + t2), "t")}${sgn(t1 * t2)}=0$이다.`,
          `$${linear([t1, t2], "t")}=0$이므로 $t=${t1}$ 또는 $t=${t2}$이다.`,
          `$x^2=${t1}$에서 $x=\\pm ${sqrtT(t1)}$로 실근이다.`,
          `$x^2=${t2}$에서 $x=\\pm ${r}i$이므로 두 허근은 $${r}i$, $-${r}i$이다.`,
          `따라서 두 허근의 곱은 $${r}i\\times (-${r}i)=${-t2}$이다.`,
        ],
      };
    },
    check([s]) {
      const all = rootsOf(sideOf(`${s}=0`));
      const roots = imags(all);
      need(roots.length === 2, "허근이 둘이 아닙니다.");
      return res(prodOf(roots), distinct(all.map((z) => mul(z, z))));
    },
  }),
  spec({
    key: "imaginary-part-of-root-by-square-difference",
    format: "단답형",
    difficulty: "기본",
    title: "제곱의 차 꼴로 주어진 사차방정식의 근의 허수부분",
    ability: "understanding",
    plan: "제곱의 차 꼴로 주어진 좌변을 두 이차식의 곱으로 인수분해한 뒤, 근의 공식으로 근을 구해 실수부분과 허수부분이 모두 양수인 것을 고른다.",
    why: "$(x^2+p)^2-(qx)^2$을 제곱의 차로 알아보아 두 이차식의 곱으로 고쳐야 하고, 네 근 가운데 조건에 맞는 근을 골라야 한다.",
    concepts: [5],
    pre: [PRE.squareDiff, PRE.formula, PRE.realImag],
    prompt: `사차방정식 $@=0$의 근 가운데 실수부분과 허수부분이 모두 양수인 것을 $a+bi$라 할 때, 실수 $b$의 값을 구하시오. (단, $a$는 실수이다.)`,
    args: [
      [5, 2],
      [10, 2],
      [5, 4],
      [17, 2],
      [29, 4],
    ] as [p: number, q: number][],
    make(p: number, q: number) {
      const mid = 2 * p - q * q;
      const plus = quadRoots(1, q, p);
      const minusQ = quadRoots(1, -q, p);
      const a = q / 2;
      const b = Math.sqrt(4 * p - q * q) / 2;
      return {
        branch: mid > 0 ? "가운데 항이 양수" : mid < 0 ? "가운데 항이 음수" : "가운데 항이 없음",
        slots: [`(x^2+${p})^2-${q * q}x^2`],
        answer: `$${b}$`,
        steps: [
          `$${q * q}x^2=(${q}x)^2$이므로 제곱의 차로 묶으면 $(x^2+${p})^2-(${q}x)^2=(${poly([1, q, p])})(${poly([1, -q, p])})$이다.`,
          `$${poly([1, q, p])}=0$에서 근의 공식으로 ${orList(plus.list)}이다.`,
          `$${poly([1, -q, p])}=0$에서 근의 공식으로 ${orList(minusQ.list)}이다.`,
          `실수부분과 허수부분이 모두 양수인 근은 $${cT(a, b)}$이므로 $a=${a}$, $b=${b}$이다.`,
        ],
      };
    },
    check([s]) {
      const roots = rootsOf(sideOf(`${s}=0`));
      const pick = roots.filter((z) => approx(z)[0] > 0 && approx(z)[1] > 0);
      need(pick.length === 1, "실수부분과 허수부분이 모두 양수인 근이 하나가 아닙니다.");
      const z = pick[0];
      return res(im(z), [re(z)]);
    },
  }),
  spec({
    key: "all-roots-by-common-part-product",
    format: "서술형",
    difficulty: "기본",
    title: "공통부분이 있는 두 이차식의 곱으로 된 방정식의 모든 근",
    ability: "calculation",
    plan: "두 이차식에 되풀이되는 $x^2+px$를 한 문자로 놓아 이차방정식을 풀고, 되돌린 두 이차방정식을 각각 푼다.",
    why: "공통부분을 찾아 치환하고 전개하여 정리해야 하며, 되돌린 두 이차방정식의 근을 그 종류에 맞게 구해야 한다.",
    concepts: [1],
    pre: [PRE.commonPart, PRE.formula, PRE.factor],
    prompt: `방정식 $@=@$의 근을 모두 구하고, 그 과정을 서술하시오.`,
    args: [
      [1, 2, -3, 2],
      [-3, 4, -5, 3],
      [2, 3, -1, 2],
      [-1, 6, -1, 3],
      [4, 5, -2, 1],
    ] as [p: number, t1: number, t2: number, a: number][],
    make(p: number, t1: number, t2: number, a: number) {
      const b = -(t1 + t2) - a;
      const k = a * b - t1 * t2;
      const inner = `x^2${tm(p, "x")}`;
      const [b1, b2] = [t1, t2].map((t) => branch(p, t));
      const roots = [...b1.z.list, ...b2.z.list];
      const answer = orList(roots);
      const kinds = [b1.z.kind, b2.z.kind];
      return {
        branch: kinds.includes("imaginary") ? "허근이 있음" : kinds.includes("double") ? "중근이 있음" : "무리수인 근이 있음",
        slots: [`(${inner}${sgn(a)})(${inner}${sgn(b)})`, k],
        answer,
        steps: [
          `두 이차식에 $${inner}$가 되풀이되므로 $${inner}=t$로 놓는다.`,
          [
            `$(t${sgn(a)})(t${sgn(b)})=${k}$를 전개하여 정리하면 $t^2${tm(a + b, "t")}${sgn(a * b - k)}=0$, 곧 $${linear([t1, t2], "t")}=0$이므로 $t=${t1}$ 또는 $t=${t2}$이다.`,
            `치환한 식을 세웠으나 전개하여 정리하는 과정에서 $t$의 값을 바르게 구하지 못했다.`,
            `좌변을 전개하여 사차식으로 정리한 뒤, 정수인 근을 찾아 조립제법으로 나누어도 된다.`,
            `우변의 수를 옮기지 않고 $t${sgn(a)}=${k}$ 또는 $t${sgn(b)}=${k}$로 풀었다.`,
          ],
          [
            `$t=${t1}$일 때 ${b1.text}`,
            `$t=${t1}$을 되돌려 이차방정식을 세웠으나 그 근을 바르게 구하지 못했다.`,
            b1.z.kind === "double" || b1.z.rational ? `인수분해 대신 근의 공식을 써도 된다.` : `완전제곱식으로 고쳐 풀어도 된다.`,
            `$${inner}=${t1}$에서 이항하지 않고 $x^2${tm(p, "x")}=0$을 풀었다.`,
          ],
          [
            `$t=${t2}$일 때 ${b2.text}`,
            `$t=${t2}$을 되돌려 이차방정식을 세웠으나 그 근을 바르게 구하지 못했다.`,
            b2.z.kind === "double" || b2.z.rational ? `근의 공식으로 풀어도 된다.` : `완전제곱식으로 고쳐 풀어도 된다.`,
            b2.z.kind === "imaginary"
              ? `판별식이 음수라서 근이 없다고 했다.`
              : b2.z.kind === "double"
                ? `중근을 서로 다른 두 근으로 보아 같은 근을 두 번 적었다.`
                : b2.z.rational
                  ? `인수분해한 뒤 두 근의 부호를 바꾸어 읽었다.`
                  : `근의 공식에서 분모의 $2$를 빠뜨렸다.`,
          ],
          `따라서 구하는 근은 ${answer}이다.`,
        ],
      };
    },
    check([lhs, k]) {
      const f = sideOf(`${lhs}=${k}`);
      const roots = rootsOf(f);
      const s = halfCubic(f);
      const ts = desc(distinct(roots.map((z) => square(z, s))));
      need(ts.length === 2, "치환한 값이 둘이 아닙니다.");
      const rows = ts.map((t) => distinct(roots.filter((z) => same(square(z, s), t))));
      return res(rootsText(distinct(roots)), ts, rows[0], rows[1]);
    },
  }),
  spec({
    key: "all-roots-of-symmetric-quartic",
    format: "서술형",
    difficulty: "기본",
    title: "계수가 대칭인 사차방정식의 실근과 허근",
    ability: "calculation",
    plan: "양변을 $x^2$으로 나누어 $x+\\dfrac{1}{x}$을 한 문자로 놓고, 그 값마다 이차방정식을 세워 푼다.",
    why: "$x=0$이 근이 아님을 확인하고 $x^2$으로 나누어야 하며, $x^2+\\dfrac{1}{x^2}$을 $x+\\dfrac{1}{x}$로 나타내야 한다.",
    concepts: [4],
    pre: [PRE.symmetricQuartic, PRE.cubeOfSum, PRE.formula],
    prompt: [
      `사차방정식 $@=0$의 실근과 허근을 모두 구하고, 그 과정을 서술하시오.`,
      `사차방정식 $@=0$의 근을 중근까지 밝혀 모두 구하고, 그 과정을 서술하시오.`,
    ],
    args: [
      [5, 0],
      [0, -3],
      [4, 1],
      [2, -4],
      [5, -2],
    ] as [t1: number, t2: number][],
    make(t1: number, t2: number) {
      const a = -(t1 + t2);
      const b = t1 * t2 + 2;
      const cs = [1, a, b, a, 1];
      const [z1, z2] = [t1, t2].map((t) => quadRoots(1, -t, 1));
      const say = (t: number, z: typeof z1) =>
        z.kind === "double"
          ? `$${poly([1, -t, 1])}=0$이고, $${lin(Number(z.list[0]))}^2=0$이므로 $x=${z.list[0]}$(중근)이다.`
          : z.kind === "imaginary"
            ? t === 0
              ? `$${poly([1, -t, 1])}=0$이고, $x^2=-1$이므로 ${orList(z.list)}이다.`
              : `$${poly([1, -t, 1])}=0$이고, 그 판별식은 $${discT(1, -t, 1)}$로 음수이므로 근의 공식으로 ${orList(z.list)}이다.`
            : `$${poly([1, -t, 1])}=0$이고, 근의 공식으로 ${orList(z.list)}이다.`;
      const alt = (t: number, z: typeof z1) =>
        z.kind === "double" || (z.kind === "imaginary" && t === 0)
          ? `근의 공식으로 풀어도 된다.`
          : `완전제곱식으로 고쳐 풀어도 된다.`;
      const slip = (t: number, z: typeof z1) =>
        z.kind === "double"
          ? `중근을 서로 다른 두 근으로 보아 같은 근을 두 번 적었다.`
          : z.kind === "imaginary" && t === 0
            ? `$x^2=-1$을 만족하는 수가 없다고 하여 허근을 빠뜨렸다.`
            : `근의 공식에서 분모의 $2$를 빠뜨렸다.`;
      // 중근은 «(중근)»을 붙여 적는다.
      const answer = [z1, z2]
        .flatMap((z) => (z.kind === "double" ? [`$x=${z.list[0]}$(중근)`] : z.list.map((r) => `$x=${r}$`)))
        .join(" 또는 ");
      const hasImag = [z1, z2].some((z) => z.kind === "imaginary");
      return {
        branch: [z1, z2].some((z) => z.kind === "double") ? "중근이 있음" : "허근이 있음",
        form: hasImag ? 0 : 1,
        slots: [poly(cs)],
        answer,
        steps: [
          `$x=0$을 넣으면 좌변이 $1$이므로 $x=0$은 근이 아니다. 양변을 $x^2$으로 나누면 $x^2${tm(a, "x")}${b ? sgn(b) : ""}${a ? `${a < 0 ? "-" : "+"}\\dfrac{${Math.abs(a)}}{x}` : ""}+\\dfrac{1}{x^2}=0$이다.`,
          [
            `$x\\ne 0$이므로 $x^2$으로 나눈 식에서 $x+\\dfrac{1}{x}=t$로 놓으면 $x^2+\\dfrac{1}{x^2}=t^2-2$이므로 $t^2${tm(a, "t")}${sgn(b - 2)}=0$, 곧 $${linear([t1, t2], "t")}=0$이고 $t=${t1}$ 또는 $t=${t2}$이다.`,
            `$x+\\dfrac{1}{x}$을 한 문자로 놓았으나 $t$에 대한 이차방정식을 바르게 세우지 못했거나, $x\\ne 0$을 확인하지 않고 $x^2$으로 나누었다.`,
            `좌변을 $(x^2+mx+1)(x^2+nx+1)$로 놓고 계수를 비교하여 $m$, $n$을 구해도 된다.`,
            `$x^2+\\dfrac{1}{x^2}$을 $t^2$으로 바꾸어 $2$를 빼지 않았다.`,
          ],
          [
            `$x+\\dfrac{1}{x}=${t1}$의 양변에 $x$를 곱하면 ${say(t1, z1)}`,
            `$x+\\dfrac{1}{x}=${t1}$에서 이차방정식을 세웠으나 그 근을 바르게 구하지 못했다.`,
            alt(t1, z1),
            `양변에 $x$를 곱할 때 $\\dfrac{1}{x}$의 항을 빠뜨려 $${poly([1, -t1, 0])}=0$을 풀었다.`,
          ],
          [
            `$x+\\dfrac{1}{x}=${t2}$의 양변에 $x$를 곱하면 ${say(t2, z2)}`,
            `$x+\\dfrac{1}{x}=${t2}$에서 이차방정식을 세웠으나 그 근을 바르게 구하지 못했다.`,
            alt(t2, z2),
            slip(t2, z2),
          ],
          `따라서 구하는 근은 ${answer}이다.`,
        ],
      };
    },
    check([s]) {
      const roots = rootsOf(sideOf(`${s}=0`));
      const inv = (z: Sum) => roots.find((w) => same(mul(z, w), n(1)));
      const ts = desc(
        distinct(
          roots.map((z) => {
            const w = inv(z);
            need(!!w, "역수가 근이 아닙니다.");
            return reduce(plus(z, w!));
          }),
        ),
      );
      need(ts.length === 2, "치환한 값이 둘이 아닙니다.");
      const rows = ts.map((t) =>
        distinct(roots.filter((z) => same(reduce(plus(z, inv(z)!)), t))),
      );
      // 두 번 나오는 근은 중근으로 적는다.
      const twice = (z: Sum) => roots.filter((w) => same(w, z)).length === 2;
      const answer = distinct(roots)
        .map((z) => `${rootsText([z])}${twice(z) ? "(중근)" : ""}`)
        .join(" 또는 ");
      return res(answer, ts, rows[0], rows[1]);
    },
  }),
  spec({
    key: "coefficient-sum-from-given-imaginary-root",
    format: "객관식",
    difficulty: "응용",
    title: "한 허근이 주어진 실계수 삼차방정식의 두 계수의 합",
    ability: "reasoning",
    plan: "켤레복소수도 근임을 밝혀 두 허근을 근으로 하는 이차식을 만들고, 그 이차식과 일차식의 곱으로 놓아 계수를 비교한다.",
    why: "계수가 실수라는 조건에서 켤레복소수도 근임을 끌어내야 하고, 상수항을 비교해 나머지 일차식을 정한 뒤 전개해야 한다.",
    concepts: [3],
    pre: [PRE.conjRule, PRE.fromRoots, PRE.identity],
    idle: conjIdle(1),
    prompt: `삼차방정식 $x^3+ax^2+bx@=0$의 한 근이 $@$일 때, $a+b$의 값은? (단, $a$, $b$는 실수이다.)`,
    args: [
      [1, 2, 2, 2],
      [1, 1, -3, 1],
      [2, 1, 1, 2],
      [-1, 2, -2, 4],
      [-1, 1, 3, 0],
    ] as [m: number, n: number, r: number, place: number][],
    make(m: number, nn: number, r: number, place: number) {
      const qq = m * m + nn * nn;
      const cs = mulc([1, -2 * m, qq], [1, -r]);
      const [, a, b, c] = cs;
      const v = a + b;
      return {
        branch: r > 0 ? "실근이 양수" : "실근이 음수",
        slots: [sgn(c), cT(m, nn)],
        answer: `$${v}$`,
        wrong: placed(
          v,
          [
            [a, "$b$를 빠뜨리고 $a$만 구했다."],
            [b, "$a$를 빠뜨리고 $b$만 구했다."],
            [a - b, "$b$의 부호를 바꾸어 더했다."],
            [b - a, "$a$의 부호를 바꾸어 더했다."],
            [-v, "합의 부호를 바꾸어 썼다."],
          ],
          place,
        ),
        steps: [
          `$P(x)=x^3+ax^2+bx${sgn(c)}$라 하면 ${conjText(cT(m, nn), cT(m, -nn))}`,
          pairText(m, nn),
          `따라서 $P(x)=(${poly([1, -2 * m, qq])})(x+k)$로 놓을 수 있고, 상수항을 비교하면 $${qq}k=${c}$에서 $k=${-r}$이다.`,
          `$(${poly([1, -2 * m, qq])})${lin(r)}=${poly(cs)}$이므로 $a=${a}$, $b=${b}$이다.`,
          `따라서 $a+b=${sumT([a, b])}$이다.`,
        ],
      };
    },
    check([c, z]) {
      const f = E(`x^3+ax^2+bx${c}`);
      const [a, b] = solve(parts(put(f, "x", E(z))), ["a", "b"]);
      return res(rat(a.add(b)), [eq("a", rat(a)), eq("b", rat(b))]);
    },
  }),
  spec({
    key: "real-root-sum-of-symmetric-quartic",
    format: "객관식",
    difficulty: "응용",
    title: "계수가 대칭인 사차방정식의 모든 실근의 합",
    ability: "understanding",
    plan: "양변을 $x^2$으로 나누어 $x+\\dfrac{1}{x}$을 한 문자로 놓고, 그 값마다 되돌린 이차방정식의 판별식으로 실근을 가지는 쪽을 가려 두 근의 합을 쓴다.",
    why: "$x+\\dfrac{1}{x}$로 치환한 뒤, 두 값 가운데 실근이 나오는 쪽을 판별식으로 골라야 한다.",
    concepts: [4, 2],
    pre: [PRE.symmetricQuartic, PRE.disc, PRE.vieta],
    prompt: `사차방정식 $@=0$의 모든 실근의 합은?`,
    args: [
      [3, -1, 3],
      [-4, 1, 1],
      [5, 1, 2],
      [-3, -1, 1],
      [4, 0, 3],
    ] as [tr: number, ti: number, place: number][],
    make(tr: number, ti: number, place: number) {
      const a = -(tr + ti);
      const b = tr * ti + 2;
      return {
        branch: tr > 0 ? "실근의 합이 양수" : "실근의 합이 음수",
        slots: [poly([1, a, b, a, 1])],
        answer: `$${tr}$`,
        wrong: placed(
          tr,
          [
            [tr + ti, "허근까지 모든 근을 더했다."],
            [ti, "허근을 가지는 쪽의 두 근의 합을 골랐다."],
            [-tr, "두 근의 합의 부호를 바꾸었다."],
            [2 * tr, "두 실근마다 $x+\\dfrac{1}{x}$의 값을 더했다."],
            [b - 2, "치환한 이차방정식의 상수항을 골랐다."],
            [1, "두 실근의 곱을 구했다."],
          ],
          place,
        ),
        steps: [
          `$x=0$은 근이 아니므로 양변을 $x^2$으로 나누면 $x^2+\\dfrac{1}{x^2}${tm(a, "\\left(x+\\dfrac{1}{x}\\right)")}${sgn(b)}=0$이다.`,
          `$x+\\dfrac{1}{x}=t$로 놓으면 $t^2-2${tm(a, "t")}${sgn(b)}=0$, 곧 $${linear([tr, ti], "t")}=0$이므로 $t=${tr}$ 또는 $t=${ti}$이다.`,
          `$t=${ti}$일 때 $${poly([1, -ti, 1])}=0$의 판별식은 $${discT(1, -ti, 1)}$로 음수이므로 허근만 나온다.`,
          `$t=${tr}$일 때 $${poly([1, -tr, 1])}=0$의 판별식은 $${discT(1, -tr, 1)}$로 양수이므로 서로 다른 두 실근이 나온다.`,
          `따라서 이차방정식의 근과 계수의 관계에서 모든 실근의 합은 $${tr}$이다.`,
        ],
      };
    },
    check([s]) {
      const roots = distinct(reals(rootsOf(sideOf(`${s}=0`))));
      return res(sumOf(roots));
    },
  }),
  spec({
    key: "remaining-real-root-from-imaginary-root",
    format: "단답형",
    difficulty: "응용",
    title: "한 허근과 이차항의 계수가 주어진 삼차방정식의 나머지 실근",
    ability: "reasoning",
    plan: "켤레복소수도 근이므로 두 허근으로 이차식을 만들고, 그 이차식과 일차식의 곱으로 놓아 이차항의 계수를 비교한다.",
    why: "계수가 실수라는 조건에서 켤레복소수도 근임을 끌어내고, 미지수가 든 계수를 피해 비교할 항을 골라야 한다.",
    concepts: [3],
    pre: [PRE.conjRule, PRE.fromRoots, PRE.identity],
    idle: conjIdle(1),
    prompt: `삼차방정식 $x^3@+ax+b=0$의 한 근이 $@$일 때, 나머지 한 실근을 구하시오. (단, $a$, $b$는 실수이다.)`,
    args: [
      [1, 2, 3],
      [2, 1, -1],
      [-1, 3, 4],
      [1, 1, -3],
      [-2, 1, 5],
    ] as [m: number, n: number, r: number][],
    make(m: number, nn: number, r: number) {
      const qq = m * m + nn * nn;
      const A = -2 * m - r;
      return {
        branch: r > 0 ? "실근이 양수" : "실근이 음수",
        slots: [tm(A, "x^2"), cT(m, nn)],
        answer: `$${r}$`,
        steps: [
          `$P(x)=x^3${tm(A, "x^2")}+ax+b$라 하면 ${conjText(cT(m, nn), cT(m, -nn))}`,
          pairText(m, nn),
          `나머지 실근을 $r$로 놓으면 $P(x)=(${poly([1, -2 * m, qq])})(x-r)$이다.`,
          `우변의 $x^2$의 계수는 $${-2 * m}-r$이므로 $${-2 * m}-r=${A}$이다.`,
          `따라서 나머지 한 실근은 $r=${r}$이다.`,
        ],
      };
    },
    check([x2, z]) {
      const f = E(`x^3${x2}+ax+b`);
      const [a, b] = solve(parts(put(f, "x", E(z))), ["a", "b"]);
      const g = put(put(f, "a", rat(a)), "b", rat(b));
      const left = reals(rootsOf(g));
      need(left.length === 1, "실근이 하나가 아닙니다.");
      // 두 허근을 근으로 하는 이차식: 주어진 근과 그 켤레복소수로 만든다.
      const w = E(z);
      const pair = reduce(times(plus(E("x"), times(w, n(-1))), plus(E("x"), times(conj(w), n(-1)))));
      return res(left[0], [pair]);
    },
  }),
  spec({
    key: "four-consecutive-naturals-from-product",
    format: "단답형",
    difficulty: "응용",
    title: "곱이 주어진 연속하는 네 자연수의 합",
    ability: "problem_solving",
    plan: "가장 작은 수를 $x$로 놓아 네 수의 곱을 세우고, 바깥 두 수와 안쪽 두 수를 짝지어 공통부분을 만든 뒤 자연수 조건으로 근을 고른다.",
    why: "짝을 지어 공통부분을 만들어야 하고, 치환한 값과 $x$의 값 가운데 자연수 조건에 맞는 것을 골라야 한다.",
    concepts: [1],
    pre: [PRE.fourFactors, PRE.consecutive, PRE.factor],
    prompt: `연속하는 네 자연수의 곱이 $@$일 때, 네 자연수의 합을 구하시오.`,
    args: [[2], [3], [4], [5], [6]] as [n: number][],
    make(nn: number) {
      const k = nn * (nn + 1) * (nn + 2) * (nn + 3);
      const t = nn * nn + 3 * nn;
      const s = t + 1;
      const v = 4 * nn + 6;
      return {
        branch: nn % 2 ? "가장 작은 수가 홀수" : "가장 작은 수가 짝수",
        slots: [k],
        answer: `$${v}$`,
        steps: [
          `가장 작은 수를 $x$라 하면 $x(x+1)(x+2)(x+3)=${k}$이다. $x(x+3)=x^2+3x$, $(x+1)(x+2)=x^2+3x+2$이므로 $x^2+3x=t$로 놓으면 $t(t+2)=${k}$이다.`,
          `$t^2+2t+1=${k + 1}$, 곧 $(t+1)^2=${s}^2$이므로 $t+1=${s}$ 또는 $t+1=${-s}$이고, $t=${t}$ 또는 $t=${-s - 1}$이다.`,
          `$x$는 자연수이므로 $t=x^2+3x>0$이고, $t=${t}$이다.`,
          `$x^2+3x-${t}=0$에서 $(x-${nn})(x+${nn + 3})=0$이고, $x$는 자연수이므로 $x=${nn}$이다.`,
          `따라서 네 자연수는 $${nn}$, $${nn + 1}$, $${nn + 2}$, $${nn + 3}$이고, 그 합은 $${v}$이다.`,
        ],
      };
    },
    check([k]) {
      const f = sideOf(`x(x+1)(x+2)(x+3)=${k}`);
      const naturals = reals(rootsOf(f)).filter((z) => {
        const v = approx(z)[0];
        return Number.isInteger(v) && v > 0;
      });
      need(naturals.length === 1, "자연수인 근이 하나가 아닙니다.");
      const x = naturals[0];
      return res(sumOf([0, 1, 2, 3].map((k) => plus(x, n(k)))), [x]);
    },
  }),
  spec({
    key: "solve-quartic-by-difference-of-squares",
    format: "서술형",
    difficulty: "응용",
    title: "완전제곱식과 제곱의 차로 인수분해하여 푸는 사차방정식",
    ability: "calculation",
    plan: "$x^4$과 상수항으로 완전제곱식을 만들고 남는 $x^2$의 항을 빼는 꼴로 고쳐 제곱의 차로 인수분해한 뒤, 두 이차방정식을 근의 공식으로 푼다.",
    why: "$x^2$을 한 문자로 놓으면 그 값이 실수가 아니므로 완전제곱식을 만드는 꼴을 찾아야 하고, 두 이차방정식을 각각 풀어야 한다.",
    concepts: [5],
    pre: [PRE.squareDiff, PRE.formula, PRE.disc],
    prompt: `사차방정식 $@=0$을 풀고, 그 과정을 서술하시오.`,
    args: [
      [1, 1],
      [3, 1],
      [4, 2],
      [2, 1],
      [3, 3],
    ] as [p: number, q: number][],
    make(p: number, q: number) {
      const mid = 2 * p - q * q;
      const [g, h] = [poly([1, q, p]), poly([1, -q, p])];
      const [zg, zh] = [quadRoots(1, q, p), quadRoots(1, -q, p)];
      const answer = orList([...zg.list, ...zh.list]);
      const qx = q === 1 ? "x" : `${q}x`;
      return {
        branch: mid > 0 ? "가운데 항이 양수" : "가운데 항이 음수",
        slots: [poly([1, 0, mid, 0, p * p])],
        answer,
        steps: [
          `$x^2=t$로 놓으면 $t^2${tm(mid, "t")}+${p * p}=0$의 판별식이 $${discT(1, mid, p * p)}$로 음수이므로 $t$가 실수가 아니다. 그래서 완전제곱식을 만든다.`,
          [
            `$${poly([1, 0, mid, 0, p * p])}=(x^2+${p})^2-${q * q === 1 ? "" : q * q}x^2${q === 1 ? "" : `=(x^2+${p})^2-(${qx})^2`}=(${g})(${h})$이므로 $${g}=0$ 또는 $${h}=0$이다.`,
            `완전제곱식을 만들었으나 제곱의 차로 인수분해하지 못했다.`,
            `$(x^2+ax+${p})(x^2+bx+${p})$로 놓고 계수를 비교해도 된다.`,
            `$(x^2+${p})^2$을 만들 때 $x^2$의 계수를 $${p}$로 잘못 계산했다.`,
          ],
          [
            `$${g}=0$의 판별식은 $${discT(1, q, p)}$로 음수이므로 근의 공식으로 ${orList(zg.list)}이다.`,
            `$${g}=0$의 근 가운데 하나만 바르게 구했다.`,
            `완전제곱식으로 고쳐 풀어도 된다.`,
            `판별식이 음수라서 근이 없다고 했다.`,
          ],
          [
            `$${h}=0$의 판별식도 $${discT(1, -q, p)}$로 음수이므로 근의 공식으로 ${orList(zh.list)}이다.`,
            `$${h}=0$의 근 가운데 하나만 바르게 구했다.`,
            `앞의 이차방정식의 근에서 $x$를 $-x$로 바꾸어 구해도 된다.`,
            `두 이차방정식의 근이 같다고 보아 한쪽만 풀었다.`,
          ],
          `따라서 구하는 근은 ${answer}이다.`,
        ],
      };
    },
    check([s]) {
      const f = sideOf(`${s}=0`);
      const pairs = quadPairs(f);
      need(pairs.length > 0, "두 이차식의 곱으로 가를 수 없습니다.");
      // 일차항의 계수가 큰 인수를 먼저 푼다.
      const [g, h] = [...pairs[0]].sort(
        (u, w) => Number(val(coef(w, "x", 1)).n) * Number(val(coef(u, "x", 1)).d) - Number(val(coef(u, "x", 1)).n) * Number(val(coef(w, "x", 1)).d),
      );
      return res(rootsText(distinct(rootsOf(f))), [g, h], distinct(rootsOf(g)), distinct(rootsOf(h)));
    },
  }),
  spec({
    key: "distinct-real-sum-of-common-part-equation",
    format: "서술형",
    difficulty: "응용",
    title: "공통부분을 치환한 사차방정식의 서로 다른 실근의 합",
    ability: "reasoning",
    plan: "공통부분을 한 문자로 놓아 이차방정식을 풀고, 되돌린 이차방정식마다 서로 다른 두 실근 · 중근 · 허근을 가려 서로 다른 실근만 모은다.",
    why: "치환한 뒤 되돌린 두 이차방정식의 근의 종류를 판별식으로 가려야 하고, 중근은 한 번만 세어야 한다.",
    concepts: [1, 2],
    pre: [PRE.commonPart, PRE.disc, PRE.factor],
    prompt: `방정식 $@=@$에서 서로 다른 실근을 모두 더한 값을 구하고, 그 과정을 서술하시오.`,
    args: [
      [-2, 8, -1],
      [-4, -4, -6],
      [4, 5, -3],
      [-6, 7, -10],
      [6, -5, -9],
    ] as [p: number, t1: number, t2: number][],
    make(p: number, t1: number, t2: number) {
      const c = -(t1 + t2);
      const d = -t1 * t2;
      const inner = `x^2${tm(p, "x")}`;
      const [b1, b2] = [t1, t2].map((t) => branch(p, t));
      const all = [b1, b2]
        .filter((b) => b.z.kind !== "imaginary")
        .flatMap((b) => b.z.list.map(Number));
      const set = [...new Set(all)].sort((u, w) => u - w);
      const v = set.reduce((s, x) => s + x, 0);
      const kinds = [b1.z.kind, b2.z.kind];
      // 발문은 실근만 묻으므로, 허근이 나오는 쪽은 판별식으로 실근이 없음만 보인다.
      const say = (t: number, b: typeof b1) =>
        b.z.kind === "imaginary"
          ? `$t=${t}$일 때 $${inner}${sgn(-t)}=0$의 판별식을 $D$라 하면 $D=${discT(1, p, -t)}$로 음수이므로 실근이 없다.`
          : `$t=${t}$일 때 ${b.text}`;
      const miss = (t: number, b: typeof b1) =>
        b.z.kind === "imaginary"
          ? `$t=${t}$을 되돌린 이차방정식의 판별식을 세웠으나 그 값의 부호를 바르게 구하지 못했다.`
          : `$t=${t}$을 되돌린 이차방정식의 근의 종류를 가렸으나 근을 바르게 구하지 못했다.`;
      return {
        branch: kinds.includes("double")
          ? kinds.includes("imaginary")
            ? "중근과 허근"
            : "중근과 두 실근"
          : kinds.includes("imaginary")
            ? "두 실근과 허근"
            : "네 실근",
        slots: [`(${inner})(${inner}${sgn(c)})`, d],
        answer: `$${v}$`,
        steps: [
          `$${inner}=t$로 놓으면 $t(t${sgn(c)})=${d}$, 곧 $t^2${tm(c, "t")}${sgn(-d)}=0$이다.`,
          [
            `$${linear([t1, t2], "t")}=0$이므로 $t=${t1}$ 또는 $t=${t2}$이다.`,
            `치환한 이차방정식을 세웠으나 $t$의 값을 바르게 구하지 못했다.`,
            `근의 공식으로 $t$의 값을 구해도 된다.`,
            `우변의 수를 옮기지 않고 $t=${d}$ 또는 $t${sgn(c)}=${d}$로 풀었다.`,
          ],
          [
            say(t1, b1),
            miss(t1, b1),
            `판별식으로 근의 종류를 먼저 가린 뒤 풀어도 된다.`,
            b1.z.kind === "double" ? `중근을 두 개의 근으로 보아 두 번 더했다.` : `이항할 때 부호를 바꾸지 않았다.`,
          ],
          [
            say(t2, b2),
            miss(t2, b2),
            `판별식으로 근의 종류를 먼저 가린 뒤 풀어도 된다.`,
            b2.z.kind === "imaginary" ? `허근까지 더했다.` : b2.z.kind === "double" ? `중근을 두 번 더했다.` : `이항할 때 부호를 바꾸지 않았다.`,
          ],
          `따라서 서로 다른 실근은 ${orList(set)}이고, 그 합은 $${set.length > 1 ? sumT(set) : v}$이다.`,
        ],
      };
    },
    check([lhs, d]) {
      const f = sideOf(`${lhs}=${d}`);
      const roots = rootsOf(f);
      const s = halfCubic(f);
      const ts = desc(distinct(roots.map((z) => square(z, s))));
      need(ts.length === 2, "치환한 값이 둘이 아닙니다.");
      // 실근이 나오는 쪽은 그 근을, 허근만 나오는 쪽은 되돌린 이차방정식 x²+sx-t=0의 판별식 값을 사실로 둔다.
      const rows = ts.map((t) => {
        const group = distinct(roots.filter((z) => same(square(z, s), t)));
        return reals(group).length ? group : [reduce(plus(n(s * s), times(t, n(4))))];
      });
      const set = distinct(reals(roots));
      return res(sumOf(set), ts, rows[0], rows[1]);
    },
  }),
];

/** x³의 계수의 절반. (x²+sx+…)²꼴이면 공통부분의 일차항의 계수이다. */
export const halfCubic = (f: Sum) => {
  const v = val(coef(f, "x", 3));
  return Number(v.n) / Number(v.d) / 2;
};
/** 실수를 큰 것부터 */
export const desc = (list: readonly Sum[]) =>
  [...list].sort((u, w) => approx(w)[0] - approx(u)[0]);
/** x²+sx의 값 */
export const square =(z: Sum, s: number) => reduce(plus(mul(z, z), times(z, n(s))));
