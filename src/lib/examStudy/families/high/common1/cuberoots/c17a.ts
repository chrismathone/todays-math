/**
 * HC10217 삼차방정식의 근과 계수의 관계 — 기본.
 *
 * 관계는 $(x-\alpha)(x-\beta)(x-\gamma)$ 의 전개와 항등식의 계수 비교에서 꺼낸다. 사차 이상의 관계와 $\omega$ 는 쓰지 않는다.
 */
import { E, coef, eq, n, res, val, type Sum } from "../../check";
import { spec, type HighSpec } from "../../spec";
import { row, rows, startOf } from "../counting/kit";
import { strictPlaced } from "../cubics/kit";
import {
  cprod,
  csum,
  cmul,
  cdiv,
  cnum,
  realQ,
  rootsText,
  sym3,
} from "./check17";
import { PRE, lin } from "./kit";
import {
  ABG,
  EXPANDED,
  FACTORS,
  P3,
  R3,
  S3,
  combo,
  fromRoots,
  fsg,
  fx,
  poly,
  sgn,
  vieta,
  vieta4,
  wrap,
} from "./kit17";

/** `1+\sqrt{3}`, `-\sqrt{5}` */
export const surd = (u: number, v: number, sign: 1 | -1) =>
  u === 0
    ? `${sign < 0 ? "-" : ""}\\sqrt{${v}}`
    : `${u}${sign < 0 ? "-" : "+"}\\sqrt{${v}}`;
const num = (s: Sum) => {
  const v = val(s);
  return Number(v.n) / Number(v.d);
};
/** 인쇄된 수식에서 x의 계수(높은 차수부터)를 읽는다. 다른 문자는 넣지 않은 채로. */
const xs = (f: Sum) => [3, 2, 1, 0].map((e) => coef(f, "x", e));

export const basics17: readonly HighSpec[] = [
  /* ── 기본 · 객관식 ── */
  spec({
    key: "sum-of-three-symmetric-values-with-leading-coefficient-not-one",
    format: "객관식",
    difficulty: "기본",
    title:
      "최고차항의 계수가 1이 아닌 삼차방정식의 세 근의 합, 두 근씩 곱한 것의 합, 세 근의 곱을 더한 값",
    ability: "calculation",
    plan: "삼차식을 최고차항의 계수와 세 일차식의 곱으로 쓰고 전개하여 같은 차수의 계수를 비교한다.",
    why: "최고차항의 계수로 나누는 것과, 전개한 식의 계수에서 부호가 번갈아 바뀌는 것을 함께 챙겨야 한다.",
    concepts: [1],
    pre: [PRE.factorTheorem, PRE.identity],
    prompt: `삼차방정식 $@=0$의 세 근을 ${ABG}라 할 때, $(${S3})+(${P3})+${R3}$의 값은?`,
    args: [
      [2, -3, 5, -4, 4],
      [3, 6, -3, 12, 0],
      [2, 1, -3, -6, 2],
      [3, -4, 5, -6, 3],
      [2, -5, -1, 8, 1],
    ] as [a: number, b: number, c: number, d: number, place: number][],
    make(a: number, b: number, c: number, d: number, place: number) {
      const cs = [a, b, c, d];
      const { s, p, r } = vieta(cs);
      const v = s + p + r;
      const whole = [s, p, r].every(Number.isInteger);
      return {
        branch: whole ? "세 값이 모두 정수" : "분수인 값이 있음",
        slots: [poly(cs)],
        answer: `$${v}$`,
        wrong: strictPlaced(
          v,
          (
            [
              [
                -b + c - d,
                `최고차항의 계수 $${a}$로 나누지 않고 $${-b}$, $${c}$, $${-d}$를 그대로 더했다.`,
              ],
              [
                s + p - r,
                `세 근의 곱을 상수항을 최고차항의 계수로 나눈 $${fx(-r)}$로 보았다.`,
              ],
              [
                -s + p + r,
                `세 근의 합을 이차항의 계수를 최고차항의 계수로 나눈 $${fx(-s)}$로 보았다.`,
              ],
              [
                s - p + r,
                `두 근씩 곱한 것의 합의 부호를 바꾸어 $${fx(-p)}$로 보았다.`,
              ],
              [
                -s + p - r,
                `세 근의 합과 세 근의 곱을 이차항의 계수와 상수항을 최고차항의 계수로 나눈 값 $${fx(-s)}$, $${fx(-r)}$로 보았다.`,
              ],
              [
                v + 1,
                `구하는 값을 $(1+\\alpha)(1+\\beta)(1+\\gamma)$와 같다고 보았다.`,
              ],
            ] as [number, string][]
          ).filter(([w]) => w !== v),
          place,
        ),
        steps: [
          ...vieta4(cs),
          `따라서 구하는 값은 $${fx(s)}${fsg(p)}${fsg(r)}=${v}$이다.`,
        ],
      };
    },
    check([text]) {
      const [s, p, r] = sym3(rootsText(text)).map((z) => realQ(z));
      return res(
        num(s) + num(p) + num(r),
        [eq(S3, s)],
        [eq(P3, p)],
        [eq(R3, r)],
      );
    },
  }),
  spec({
    key: "coefficient-sum-of-cubic-with-leading-two-from-three-roots",
    format: "객관식",
    difficulty: "기본",
    title: "세 근이 주어진, 최고차항의 계수가 2인 삼차식의 계수의 합",
    ability: "calculation",
    plan: "세 근으로 삼차식을 최고차항의 계수와 세 일차식의 곱으로 쓰고, 세 근의 합 · 두 근씩 곱한 것의 합 · 곱으로 전개한다.",
    why: "세 근의 합 · 두 근씩 곱한 것의 합 · 곱에 최고차항의 계수 2를 곱해야 계수가 된다.",
    concepts: [2],
    pre: [PRE.factorTheorem, PRE.identity],
    prompt: `삼차식 $P(x)=2x^3+ax^2+bx+c$에 대하여 방정식 $P(x)=0$의 세 근이 $@$, $@$, $@$일 때, 상수 $a$, $b$, $c$에 대하여 $a+b+c$의 값은?`,
    args: [
      [-1, 2, 3, 2],
      [-2, -3, -1, 4],
      [2, 3, 4, 0],
      [-3, 2, 5, 3],
      [-2, -3, 4, 1],
    ] as [u: number, v: number, w: number, place: number][],
    make(u: number, v: number, w: number, place: number) {
      const [, b0, c0, d0] = fromRoots([u, v, w]);
      const s = -b0;
      const p = c0;
      const r = -d0;
      const [A, B, C] = [-2 * s, 2 * p, -2 * r];
      const ans = A + B + C;
      const negatives = [u, v, w].filter((t) => t < 0).length;
      return {
        branch:
          negatives === 3
            ? "근이 모두 음수"
            : negatives === 0
              ? "근이 모두 양수"
              : "음수인 근과 양수인 근이 섞임",
        slots: [`${u}`, `${v}`, `${w}`],
        answer: `$${ans}$`,
        wrong: strictPlaced(
          ans,
          (
            [
              [
                -s + p - r,
                `최고차항의 계수 $2$를 곱하지 않고 $${lin(u)}${lin(v)}${lin(w)}$을 전개한 식의 계수를 더했다.`,
              ],
              [
                A + B - C,
                `상수항을 $2\\times ${wrap(r)}$로 보아 $c=${2 * r}$로 구했다.`,
              ],
              [
                -A + B + C,
                `이차항의 계수를 $2\\times ${wrap(s)}$로 보아 $a=${2 * s}$로 구했다.`,
              ],
              [ans + 2, `$P(1)$의 값을 $a+b+c$로 보았다.`],
              [
                A - B + C,
                `두 근씩 곱한 것의 합의 부호를 바꾸어 $b=${-B}$로 구했다.`,
              ],
              [
                2 * s + 2 * p + 2 * r,
                `세 근의 합과 세 근의 곱의 부호를 모두 바꾸어 $a=${2 * s}$, $c=${2 * r}$로 구했다.`,
              ],
            ] as [number, string][]
          ).filter(([t]) => t !== ans),
          place,
        ),
        steps: [
          `방정식 $P(x)=0$의 세 근이 $${u}$, $${v}$, $${w}$이고 $P(x)$의 최고차항의 계수가 $2$이므로 $P(x)=2${lin(u)}${lin(v)}${lin(w)}$이다.`,
          `세 근을 $\\alpha=${u}$, $\\beta=${v}$, $\\gamma=${w}$로 놓으면 $${EXPANDED}$이다.`,
          `$${S3}=${u}${sgn(v)}${sgn(w)}=${s}$, $${P3}=${wrap(u)}\\times ${wrap(v)}+${wrap(v)}\\times ${wrap(w)}+${wrap(w)}\\times ${wrap(u)}=${p}$, $${R3}=${wrap(u)}\\times ${wrap(v)}\\times ${wrap(w)}=${r}$이다.`,
          `따라서 $P(x)=2(${poly([1, -s, p, -r])})=${poly([2, A, B, C])}$이므로 $a=${A}$, $b=${B}$, $c=${C}$이다.`,
          `그러므로 $a+b+c=${A}${sgn(B)}${sgn(C)}=${ans}$이다.`,
        ],
      };
    },
    check(slots) {
      const [u, v, w] = slots;
      const f = E(`2(x-(${u}))(x-(${v}))(x-(${w}))`);
      const [, a, b, c] = xs(f);
      return res(num(a) + num(b) + num(c), [a], [b], [c]);
    },
  }),

  /* ── 기본 · 단답형 ── */
  spec({
    key: "sum-of-reciprocals-of-three-roots",
    format: "단답형",
    difficulty: "기본",
    title: "세 근의 역수의 합",
    ability: "calculation",
    plan: "전개와 계수 비교로 두 근씩 곱한 것의 합과 세 근의 곱을 구하고, 세 역수를 통분한다.",
    why: "세 역수를 통분하면 분모가 세 근의 곱, 분자가 두 근씩 곱한 것의 합이 된다는 것을 보면 된다.",
    concepts: [1, 3],
    pre: [PRE.factorTheorem, PRE.identity],
    prompt: `삼차방정식 $@=0$의 세 근을 ${ABG}라 할 때, $\\dfrac{1}{\\alpha}+\\dfrac{1}{\\beta}+\\dfrac{1}{\\gamma}$의 값을 구하시오.`,
    args: [
      [1, -2, 6, -3],
      [1, 3, -4, 8],
      [1, -5, 9, 6],
      [1, 4, 10, -4],
      [1, -1, -6, -9],
    ] as [a: number, b: number, c: number, d: number][],
    make(a: number, b: number, c: number, d: number) {
      const cs = [a, b, c, d];
      const { p, r } = vieta(cs);
      const v = p / r;
      const [one, , three, four] = vieta4(cs);
      return {
        branch: Number.isInteger(v) ? "역수의 합이 정수" : "역수의 합이 분수",
        slots: [poly(cs)],
        answer: `$${fx(v)}$`,
        steps: [
          one,
          three,
          four,
          `상수항이 $0$이 아니므로 $${R3}\\ne 0$이고, 세 근은 모두 $0$이 아니다.`,
          `통분하면 $\\dfrac{1}{\\alpha}+\\dfrac{1}{\\beta}+\\dfrac{1}{\\gamma}=\\dfrac{\\beta\\gamma+\\gamma\\alpha+\\alpha\\beta}{${R3}}=\\dfrac{${p}}{${r}}=${fx(v)}$이다.`,
        ],
      };
    },
    check([text]) {
      const z = rootsText(text);
      const [, p, r] = sym3(z).map((t) => realQ(t));
      const v = csum(z.map((t) => cdiv(cnum(1), t)));
      // 답은 x²의 계수에 닿지 않으므로, 해설이 발문의 식을 그대로 옮겼는지를 함께 본다.
      return res(realQ(v), [E(text)], [eq(P3, p)], [eq(R3, r)]);
    },
  }),
  spec({
    key: "two-constants-when-two-roots-are-given",
    format: "단답형",
    difficulty: "기본",
    title: "두 근이 주어진 삼차방정식의 두 상수의 합",
    ability: "understanding",
    plan: "나머지 한 근을 세 근의 합에서 먼저 구하고, 두 근씩 곱한 것의 합과 세 근의 곱으로 두 상수를 정한다.",
    why: "이차항의 계수가 정해져 있으므로 세 근의 합에서 나머지 한 근이 바로 나온다는 것을 보면 된다.",
    concepts: [1, 2],
    pre: [PRE.factorTheorem, PRE.identity],
    prompt: `삼차방정식 $x^3@x^2+ax+b=0$의 두 근이 $@$, $@$일 때, 상수 $a$, $b$에 대하여 $a+b$의 값을 구하시오.`,
    args: [
      [6, 2, -1],
      [-2, 3, -1],
      [4, -2, 2],
      [5, 2, -3],
      [-3, -4, 2],
    ] as [m: number, u: number, v: number][],
    make(m: number, u: number, v: number) {
      const g = m - u - v;
      const a = u * v + v * g + g * u;
      const b = -u * v * g;
      return {
        branch: g > 0 ? "나머지 근이 양수" : "나머지 근이 음수",
        slots: [sgn(-m), `${u}`, `${v}`],
        answer: `$${a + b}$`,
        steps: [
          `나머지 한 근을 $t$라 하면 방정식의 세 근이 $${u}$, $${v}$, $t$이므로 $x^3${sgn(-m)}x^2+ax+b=${lin(u)}${lin(v)}(x-t)$이다.`,
          `$${EXPANDED}$이므로, 세 수 $\\alpha$, $\\beta$, $\\gamma$ 대신 $${u}$, $${v}$, $t$를 넣으면 우변을 전개한 식의 $x^2$의 계수는 $-(${u}${sgn(v)}+t)$이다.`,
          `양변의 $x^2$의 계수를 비교하면 $-(${u}${sgn(v)}+t)=${-m}$이므로 $t=${g}$이다.`,
          `양변의 $x$의 계수와 상수항을 비교하면 $a=${wrap(u)}\\times ${wrap(v)}+${wrap(v)}\\times ${wrap(g)}+${wrap(g)}\\times ${wrap(u)}=${a}$, $b=-\\{${wrap(u)}\\times ${wrap(v)}\\times ${wrap(g)}\\}=${b}$이다.`,
          `따라서 $a+b=${a}${sgn(b)}=${a + b}$이다.`,
        ],
      };
    },
    check(slots) {
      const [, u, v] = slots.map((t) => Number(t));
      const m = -Number(slots[0]);
      // f(u)=0, f(v)=0 을 a, b 에 대한 연립일차방정식으로 푼다.
      const f = (x: number) => [x * x * x - m * x * x, x, 1] as const;
      const [c1, a1, b1] = f(u);
      const [c2, a2, b2] = f(v);
      const det = a1 * b2 - a2 * b1;
      const a = (-c1 * b2 + c2 * b1) / det;
      const b = (-a1 * c2 + a2 * c1) / det;
      const z = rootsText(`x^3${sgn(-m)}x^2${sgn(a)}x${sgn(b)}=0`);
      const g = z
        .map((t) => t[0])
        .find((t) => Math.abs(t - u) > 1e-6 && Math.abs(t - v) > 1e-6)!;
      return res(a + b, [eq("t", Math.round(g))], [n(a)], [n(b)]);
    },
  }),

  /* ── 기본 · 서술형 ── */
  spec({
    key: "cubic-from-an-integer-root-and-two-conjugate-irrational-roots",
    format: "서술형",
    difficulty: "기본",
    title: "켤레인 두 무리수와 정수를 세 근으로 하는 삼차방정식",
    ability: "calculation",
    plan: "세 근으로 쓴 꼴을 전개한 계수를 세 근의 합 · 두 근씩 곱한 것의 합 · 곱으로 읽고, 켤레인 두 근은 합과 곱을 먼저 묶는다.",
    why: "켤레인 두 근의 합과 곱이 유리수라는 것을 써야 계산이 짧아진다.",
    concepts: [2, 5],
    pre: [PRE.identity, PRE.fromRoots],
    prompt: `세 근이 $@$, $@$, $@$인 삼차방정식 $x^3+ax^2+bx+c=0$에 대하여 상수 $a$, $b$, $c$의 값을 구하고, 그 과정을 서술하시오.`,
    args: [
      [2, 1, 3],
      [-1, 2, 5],
      [3, -1, 2],
      [-2, 0, 5],
      [4, 3, 7],
    ] as [t: number, u: number, v: number][],
    make(t: number, u: number, v: number) {
      const beta = surd(u, v, 1);
      const gamma = surd(u, v, -1);
      const m = u * u - v;
      const s = t + 2 * u;
      const p = m + 2 * u * t;
      const r = t * m;
      const cs = [1, -s, p, -r];
      return {
        branch:
          u === 0 ? "켤레인 두 근의 합이 0" : "켤레인 두 근의 합이 0이 아님",
        slots: [`${t}`, beta, gamma],
        answer: `$a=${-s}$, $b=${p}$, $c=${-r}$`,
        steps: [
          ...rows(
            row(
              `세 근을 $\\alpha=${t}$, $\\beta=${beta}$, $\\gamma=${gamma}$라 하면 $x^3+ax^2+bx+c=${FACTORS}$이고 $${EXPANDED}$이므로, 계수를 비교하면 $a=-(${S3})$, $b=${P3}$, $c=-${R3}$이다. 세 근의 합은 $${t}+(${beta})+(${gamma})=${s}$이므로 $a=${-s}$이다.`,
              `세 근의 합을 구했으나 $a$의 부호를 바르게 정하지 못했다.`,
              [
                `켤레인 두 근을 근으로 하는 이차방정식이 $${poly([1, -2 * u, m])}=0$이므로 $x^3+ax^2+bx+c=${lin(t)}(${poly([1, -2 * u, m])})$이고, 우변을 전개한 $${poly(cs)}$의 $x^2$의 계수에서 $a=${-s}$이다.`,
                -s,
              ],
              [`세 근의 합을 그대로 $a$로 보아 $a=${s}$로 구했다.`, s],
              -s,
            ),
            row(
              `$\\beta\\gamma=(${beta})(${gamma})=${m}$이고 $\\gamma\\alpha+\\alpha\\beta=\\alpha(\\beta+\\gamma)=${t}\\times ${wrap(2 * u)}=${2 * u * t}$이므로 두 근씩 곱한 것의 합은 $${u * t === 0 ? `${p}` : `${m}${sgn(2 * u * t)}=${p}`}$이고 $b=${p}$이다.`,
              `두 근씩 곱한 것의 합을 세웠으나 켤레인 두 근의 곱을 바르게 계산하지 못했다.`,
              [`전개한 식의 $x$의 계수에서 $b=${p}$이다.`, p],
              [
                `$(${beta})(${gamma})$를 $${u * u + v}$로 계산하여 $b=${u * u + v + 2 * u * t}$로 구했다.`,
                u * u + v + 2 * u * t,
              ],
              p,
            ),
            row(
              `세 근의 곱은 $${R3}=${t}\\times ${wrap(m)}=${r}$이므로 $c=${-r}$이다.`,
              `세 근의 곱을 구했으나 $c$의 부호를 바르게 정하지 못했다.`,
              [`전개한 식의 상수항에서 $c=${-r}$이다.`, -r],
              [`세 근의 곱을 그대로 $c$로 보아 $c=${r}$로 구했다.`, r],
              -r,
            ),
          ),
          `따라서 구하는 삼차방정식은 $${poly(cs)}=0$이다.`,
          `그러므로 $a=${-s}$, $b=${p}$, $c=${-r}$이다.`,
        ],
      };
    },
    check(slots) {
      const [t, beta, gamma] = slots;
      const f = E(`(x-(${t}))(x-(${beta}))(x-(${gamma}))`);
      const [, a, b, c] = xs(f);
      return res(`$a=${num(a)}$, $b=${num(b)}$, $c=${num(c)}$`, [a], [b], [c]);
    },
  }),
  spec({
    key: "sum-of-squares-and-sum-of-cubes-of-three-roots",
    format: "서술형",
    difficulty: "기본",
    title: "세 근의 제곱의 합과 세제곱의 합",
    ability: "calculation",
    plan: "전개와 계수 비교로 세 근의 합 · 두 근씩 곱한 것의 합 · 곱을 구하고, 곱셈공식으로 제곱의 합과 세제곱의 합을 그 셋으로 나타낸다.",
    why: "세제곱의 합은 세 근의 곱이 든 곱셈공식을 써야 한다는 것을 보면 된다.",
    concepts: [1, 3],
    pre: [PRE.identity, PRE.cubeFormula],
    prompt: `삼차방정식 $@=0$의 세 근을 ${ABG}라 할 때, $\\alpha^2+\\beta^2+\\gamma^2$과 $\\alpha^3+\\beta^3+\\gamma^3$의 값을 구하고, 그 과정을 서술하시오.`,
    args: [
      [1, -3, 1, 2],
      [1, 2, -4, -3],
      [1, -1, -5, 4],
      [1, 4, 2, -1],
      [1, -2, -3, -5],
    ] as [a: number, b: number, c: number, d: number][],
    make(a: number, b: number, c: number, d: number) {
      const cs = [a, b, c, d];
      const { s, p, r } = vieta(cs);
      const q2 = s * s - 2 * p;
      const q3 = s * (q2 - p) + 3 * r;
      const [one, two, three, four] = vieta4(cs);
      const SQ = "\\alpha^2+\\beta^2+\\gamma^2";
      const CU = "\\alpha^3+\\beta^3+\\gamma^3";
      const at3 = (t: number) => ((a * t + b) * t + c) * t + d;
      // 정수인 근이 있으면 바로 인수분해하는 풀이가 모든 기준에서 점수를 받게 한다.
      const r0 = [1, -1, 2, -2, 3, -3, 4, -4, 5, -5, 6, -6].find(
        (t) => a === 1 && at3(t) === 0,
      );
      const b1 = r0 === undefined ? 0 : b + r0;
      const c1 = r0 === undefined ? 0 : c + b1 * r0;
      const quad = poly([1, b1, c1]);
      const pairSq = b1 * b1 - 2 * c1;
      const pairCu = -(b1 ** 3) + 3 * c1 * b1;
      const byNewton = `각 근은 방정식을 만족시키므로 $\\alpha^3=${poly([-b, -c, -d], "\\alpha")}$이고 $\\beta$, $\\gamma$도 같다. 세 식을 더하면 $${CU}=${combo(
        [
          [-b, `(${SQ})`],
          [-c, `(${S3})`],
        ],
        -3 * d,
      )}=${q3}$이다.`;
      const alt1: readonly [string, number | string] =
        r0 === undefined
          ? [
              `항등식 $${poly(cs)}=${FACTORS}$의 양변에 $x=0$, $x=1$, $x=-1$을 넣으면 $${R3}=${r}$, $1-(${S3})+(${P3})-${R3}=${at3(1)}$, $-1-(${S3})-(${P3})-${R3}=${at3(-1)}$이다. 뒤의 두 식을 연립하면 $${S3}=${s}$, $${P3}=${p}$이다.`,
              `${s},${p},${r}`,
            ]
          : startOf(
              `$x=${r0}$일 때 $${poly(cs)}$의 값이 $0$이므로 $${poly(cs)}=${lin(r0)}(${quad})$이다. 세 근은 $${r0}$과 이차방정식 $${quad}=0$의 두 근이다.`,
              `${r0};${b1};${c1}`,
            );
      return {
        branch: r > 0 ? "세 근의 곱이 양수" : "세 근의 곱이 음수",
        slots: [poly(cs)],
        answer: `$${SQ}=${q2}$, $${CU}=${q3}$`,
        steps: [
          ...rows(
            row(
              `${one} ${two} ${three} ${four}`,
              `전개하여 계수를 비교했으나 세 값의 부호를 바르게 정하지 못했다.`,
              alt1,
              [
                `상수항을 그대로 세 근의 곱으로 보아 $${R3}=${d}$로 썼다.`,
                `${s},${p},${d}`,
              ],
              `${s},${p},${r}`,
            ),
            row(
              `$(${S3})^2=${SQ}+2(${P3})$이므로 $${SQ}=${wrap(s)}^2-2\\times ${wrap(p)}=${q2}$이다.`,
              `제곱의 합을 세 근의 합과 두 근씩 곱한 것의 합으로 나타냈으나 값을 바르게 계산하지 못했다.`,
              r0 === undefined
                ? [
                    `$(${S3})^2=${s * s}$를 전개한 식에서 $2(${P3})=${2 * p}$를 빼서 $${SQ}=${q2}$를 얻는다.`,
                    q2,
                  ]
                : [
                    `이차방정식 $${quad}=0$의 두 근의 합은 $${-b1}$, 곱은 $${c1}$이므로 두 근의 제곱의 합은 $${wrap(-b1)}^2-2\\times ${wrap(c1)}=${pairSq}$이다. 따라서 $${SQ}=${wrap(r0)}^2${sgn(pairSq)}=${q2}$이다.`,
                    r0 * r0 + pairSq,
                  ],
              [
                `$(${S3})^2$에서 $${P3}$만 빼서 $${s * s - p}$로 구했다.`,
                s * s - p,
              ],
              q2,
            ),
            row(
              `$${CU}-3${R3}=(${S3})\\{${SQ}-(${P3})\\}$이므로 $${CU}=${wrap(s)}\\times (${q2}${sgn(-p)})+3\\times ${wrap(r)}=${q3}$이다.`,
              `세제곱의 합의 곱셈공식을 썼으나 값을 바르게 계산하지 못했다.`,
              r0 === undefined
                ? [byNewton, q3]
                : [
                    // 서로 다른 두 풀이를 한 칸에 이어 적을 때는 «또는»으로 잇는다(2026-12-24 재검토 26 · 28 · 30).
                    `이차방정식 $${quad}=0$의 두 근의 세제곱의 합은 $${wrap(-b1)}^3-3\\times ${wrap(c1)}\\times ${wrap(-b1)}=${pairCu}$이므로 $${CU}=${wrap(r0)}^3${sgn(pairCu)}=${q3}$이다. 또는 ${byNewton}`,
                    r0 ** 3 + pairCu,
                  ],
              [
                `$${CU}-3${R3}$의 $3${R3}$를 빠뜨려 $${s * (q2 - p)}$로 구했다.`,
                s * (q2 - p),
              ],
              q3,
            ),
          ),
          `따라서 제곱의 합은 $${q2}$이고 세제곱의 합은 $${q3}$이다.`,
          `그러므로 $${SQ}=${q2}$, $${CU}=${q3}$이다.`,
        ],
      };
    },
    check([text]) {
      const z = rootsText(text);
      const [s, p, r] = sym3(z).map((t) => realQ(t));
      const q2 = realQ(csum(z.map((t) => cmul(t, t))));
      const q3 = realQ(csum(z.map((t) => cprod([t, t, t]))));
      return res(
        `$\\alpha^2+\\beta^2+\\gamma^2=${num(q2)}$, $\\alpha^3+\\beta^3+\\gamma^3=${num(q3)}$`,
        [eq(S3, s), eq(P3, p), eq(R3, r)],
        [q2],
        [q3],
      );
    },
  }),
];
