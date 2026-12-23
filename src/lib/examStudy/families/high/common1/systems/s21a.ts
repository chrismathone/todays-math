/**
 * HC10221 인수분해가 되지 않는 연립이차방정식 — 기본과 응용.
 *
 * 두 식이 모두 그대로는 인수분해되지 않는 것을 다룬다. 첫 결정은 두 식을 더하거나 빼거나 바꾸어 일차식이나
 * 인수분해되는 식을 새로 만드는 것이다. 이차항을 없애 일차식을 만들고, 상수항을 없애 상수항이 없는 이차식을 만들고,
 * x+y와 xy로 바꾸어 이차방정식의 두 근으로 본다. 원과 직선이라는 말, 이차부등식을 풀어야 하는 조건은 쓰지 않는다.
 */
import { coef, eq, n, need, plus, res, times, type Sum } from "../../check";
import { spec, type HighSpec } from "../../spec";
import {
  express,
  factors,
  isWhole,
  pairsText,
  real,
  reduced,
  side,
  size,
  solveSystem,
  toSumProduct,
  X,
  Y,
  type Pair,
} from "./check";
import {
  SYSTEM,
  asFrac,
  discV,
  factorT,
  ft,
  intoX,
  linT,
  plusBy,
  pts,
  putX,
  putY,
  quadIn,
  quotFr,
  rootsOf,
  rootsT,
  settle,
  sgn,
  slips,
  times1,
  wrapT,
  xy,
} from "./kit";
import { DISC, FACTOR, FORMULA, PYTHAGORAS, SUBST, VIETA, close, realPairs } from "./s19a";
import { kOf, lf, lineT, plusMinus } from "./s20a";

/** 두 수를 근으로 하는 이차방정식(HC10210) */
export const ROOTS_OF = "h1-02-10-c1";
/** 두 수의 합과 곱을 이용한 곱셈공식의 변형(HC10104) */
export const SUM_PRODUCT = "h1-01-04-c1";

const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : Math.abs(a));
/** 이차식 `[x^2, xy, y^2]`에 점을 넣은 값 */
export const atQ = ([A, B, C]: readonly number[], x: number, y: number) =>
  A * x * x + B * x * y + C * y * y;
/** 두 식 Ax^2+Bxy+Cy^2+…=c 가 인수분해되지 않는다(두 일차식의 곱이 아니다). */
export function unfactored(...eqs: readonly string[]) {
  for (const e of eqs) need(!factors(side(e)), `${e} 가 인수분해됩니다.`);
}
/** 덧셈식 `a+b-c`. 0인 항은 쓰지 않는다. */
export const sumT = (list: readonly number[]) => {
  const keep = list.filter((v) => v !== 0);
  return keep.length ? keep.map((v, i) => (i ? sgn(v) : `${v}`)).join("") : "0";
};
/** 이차방정식 t^2-ut+v=0 의 두 근의 글. 유리수이면 `t=1 또는 t=3`, 아니면 `t=2\pm\sqrt{3}` */
export function tRoots(u: number, v: number): string {
  const D = u * u - 4 * v;
  const s = Math.round(Math.sqrt(D));
  if (s * s === D) return rootsT([1, -u, v], "t");
  let k = 1;
  let m = D;
  for (let f = 2; f * f <= m; f++)
    while (m % (f * f) === 0) {
      m /= f * f;
      k *= f;
    }
  const surd = (c: number) => `${c === 1 ? "" : c}\\sqrt{${m}}`;
  if (u % 2 === 0 && k % 2 === 0)
    return `$t=${u ? `${u / 2}` : ""}\\pm ${surd(k / 2)}$`;
  return `$t=\\dfrac{${u ? `${u}` : ""}\\pm ${surd(k)}}{2}$`;
}
/** 상수항을 없애는 결합의 글. 첫째 식에 mf, 둘째 식에 mg를 곱하여 뺀다. */
export function cancelText(mf: number, mg: number): string {
  if (mf === 1 && mg === 1) return "첫째 식에서 둘째 식을 빼면";
  if (mf === 1 && mg === -1) return "두 식을 더하면";
  if (mf === 1) return `둘째 식의 양변에 $${mg}$를 곱하여 첫째 식에서 빼면`;
  if (mg === 1) return `첫째 식의 양변에 $${mf}$를 곱하여 둘째 식을 빼면`;
  return `첫째 식의 양변에 $${mf}$를, 둘째 식의 양변에 $${mg}$를 곱하여 빼면`;
}
/**
 * 상수항이 c1, c2인 두 식 Q1=c1, Q2=c2에서 상수항을 없앤 이차식. 곱하는 수와, 그 식을 공약수로 나눈 계수,
 * 그리고 두 일차식으로 나눈 x=ay의 a 둘(정수)을 준다.
 */
export function noConstant(Q1: readonly number[], c1: number, Q2: readonly number[], c2: number) {
  const g = gcd(c1, c2) * Math.sign(c1);
  const [mf, mg] = [c2 / g, c1 / g];
  const raw = [0, 1, 2].map((i) => mf * Q1[i] - mg * Q2[i]);
  const k = gcd(gcd(raw[0], raw[1]), raw[2]) * Math.sign(raw[0] || 1);
  const H = raw.map((v) => v / k + 0);
  const [[n1, d1], [n2, d2]] = rootsOf(H);
  need(d1 === 1 && d2 === 1 && H[0] === 1, "상수항을 없앤 식이 정수 계수의 일차식으로 나누어지지 않습니다.");
  const text = `${cancelText(mf, mg)} $${xy([...raw, 0, 0, 0])}=0$${k === 1 ? "" : `, 곧 $${xy([...H, 0, 0, 0])}=0$`}`;
  return { mf, mg, H, lines: [n1, n2] as [number, number], text };
}
/**
 * 상수항이 없는 이차식 Q에 x=ay를 넣어 Q=c를 정리한 글. y^2의 계수가 1이면 «곧»을 쓰지 않는다.
 * (`s20a`의 `intoHomo`와 같은 글을 내되, 같은 식을 두 번 쓰지 않는다.)
 */
export function homoInto(g: readonly number[], a: number, c: number) {
  const K = kOf(g, a);
  const put1 =
    a === 1
      ? g
          .map((v, i) => (v ? `${i && v > 0 ? "+" : v < 0 ? "-" : ""}${times1(Math.abs(v), "y^2")}` : ""))
          .join("")
      : putX([...g, 0, 0, 0], times1(a, "y"));
  return K === 1
    ? `$${put1}=${c}$이고, 정리하면 $y^2=${c}$`
    : `$${put1}=${c}$이고, 정리하면 $${times1(K, "y^2")}=${c}$, 곧 $y^2=${ft(c / K)}$`;
}
/** 검산: x, y의 식에서 x^i y^j 의 계수(수) */
export const coefXY = (f: Sum, i: number, j: number) =>
  size(coef(coef(f, "x", i), "y", j));
/**
 * 검산: 일차항이 없는 두 식 f=0, g=0에서 상수항을 없앤 식. x^2 의 계수가 양수이고 정수 계수가 서로소이다.
 */
export function homogeneous(f: Sum, g: Sum): Sum {
  const [cf, cg] = [coefXY(f, 0, 0), coefXY(g, 0, 0)];
  need(cf !== 0 && cg !== 0, "상수항이 없는 식이 있습니다.");
  const h = plus(times(f, n(cg)), times(g, n(-cf)));
  const cs = [coefXY(h, 2, 0), coefXY(h, 1, 1), coefXY(h, 0, 2)].map((v) => Math.round(v));
  const k = gcd(gcd(cs[0], cs[1]), cs[2]) * (Math.sign(cs[0]) || 1);
  const H = plus(plus(times(n(cs[0] / k), times(X, X)), times(n(cs[1] / k), times(X, Y))), times(n(cs[2] / k), times(Y, Y)));
  need(!plus(h, times(H, n(-k))).size, "상수항을 없앤 식에 일차항이 남습니다.");
  return H;
}

export const basics21: readonly HighSpec[] = [
  /* ── 기본 ── */
  spec({
    key: "sum-of-coordinates-after-cancelling-squares",
    format: "객관식",
    difficulty: "기본",
    title: "이차항이 같은 두 식을 빼서 얻은 일차식으로 구한 해의 좌표의 합",
    ability: "calculation",
    plan: "두 식의 이차항이 같으므로 한 식에서 다른 식을 빼 일차식을 얻고, 이것을 y에 대하여 풀어 이차항만 있는 식에 대입한다.",
    why: "두 식을 빼면 이차항이 모두 없어져 일차방정식 하나가 남으므로 대입은 한 번이다.",
    concepts: [1],
    pre: [SUBST, FACTOR],
    prompt: `연립방정식 $${SYSTEM}$의 두 해에서 $x$의 값과 $y$의 값을 모두 더한 값은?`,
    args: [
      [1, -1, -2, -3, 1, -2, -1, 0],
      [-3, 1, 2, 1, 2, -1, 2, 0],
      [-3, -1, -3, -1, 1, -1, 4, 2],
      [1, 2, -1, 2, 1, -2, 5, 4],
      [-1, -1, -2, 1, 3, 0, 3, 1],
    ] as [B: number, C: number, m: number, k: number, t: number, x1: number, x2: number, under: number][],
    make(B: number, C: number, m: number, k: number, t: number, x1: number, x2: number, under: number) {
      const Q = [1, B, C];
      const [y1, y2] = [m * x1 + k, m * x2 + k];
      const c = atQ(Q, x1, y1);
      need(c !== 0 && close(c, atQ(Q, x2, y2)), "두 점에서 이차식의 값이 다릅니다.");
      const slots = [`${xy([1, B, C, -t * m, t, 0])}=${c + t * k}`, `${xy([1, B, C, 0, 0, 0])}=${c}`];
      unfactored(...slots);
      const cs = [1 + B * m + C * m * m, (B + 2 * C * m) * k, C * k * k - c];
      const [said, p] = settle(cs);
      const ans = x1 + y1 + x2 + y2;
      const flip = [cs[0], -cs[1], C * k * k - c];
      const flipD = flip[1] * flip[1] - 4 * flip[0] * flip[2];
      const flipSum = flipD >= 0 ? (-flip[1] / flip[0]) * (1 + m) - 2 * k : NaN;
      const vietaSign = (cs[1] / cs[0]) * (1 + m) + 2 * k;
      return {
        branch: t === 1 ? "일차식의 계수가 그대로" : "일차식의 계수에 공약수가 있음",
        slots,
        answer: `$${ans}$`,
        steps: [
          `두 식의 이차항이 같으므로 첫째 식에서 둘째 식을 빼면 $${xy([0, 0, 0, -t * m, t, 0])}=${t * k}$이므로 $y=${linT(m, k)}$이다.`,
          `이것을 둘째 식에 대입하면 $${putY([1, B, C, 0, 0, 0], linT(m, k))}=${c}$이고, 정리하면 ${said}이다. 좌변을 인수분해하면 $${factorT(p)}=0$이므로 ${rootsT(p)}이다.`,
          `$x=${x1}$이면 $y=${y1}$이고, $x=${x2}$이면 $y=${y2}$이므로 해는 ${pts([[x1, y1], [x2, y2]])}이다.`,
          `따라서 구하는 값은 $${sumT([x1, y1, x2, y2])}=${ans}$이다.`,
        ],
        wrong: slips(
          ans,
          [
            [x1 + x2, "두 해의 $x$의 값만 더했다."],
            [y1 + y2, "두 해의 $y$의 값만 더했다."],
            [flipSum, `두 식을 뺄 때 우변의 부호를 반대로 써서 $y=${linT(m, -k)}$를 대입했다.`],
            [vietaSign, "대입하여 얻은 이차방정식에서 두 근의 합의 부호를 반대로 썼다."],
            [x2 + y2, `해 $${`(${x2}, ${y2})`}$ 하나에서만 $x$의 값과 $y$의 값을 더했다.`],
            [x1 + y1, `해 $${`(${x1}, ${y1})`}$ 하나에서만 $x$의 값과 $y$의 값을 더했다.`],
          ],
          under,
        ),
      };
    },
    check([a, b]) {
      const pairs = realPairs(side(a), side(b));
      need(pairs.length === 2, "해가 두 쌍이 아닙니다.");
      const total = pairs.reduce((s, [x, y]) => plus(plus(s, x), y), n(0));
      return res(total, pairs.map(([x]) => eq("x", x)));
    },
  }),
  spec({
    key: "larger-value-from-sum-and-difference-of-squares",
    format: "객관식",
    difficulty: "기본",
    title: "곱이 주어진 연립방정식에서 합과 차의 제곱으로 구한 해",
    ability: "understanding",
    plan: "xy의 값을 넣어 x^2+y^2의 값을 구하고, (x+y)^2과 (x-y)^2을 계산하여 부호 조건으로 x+y와 x-y를 정한다.",
    why: "x+y와 x-y를 구하면 두 식을 더하여 x를 바로 얻는다.",
    concepts: [3],
    pre: [SUM_PRODUCT, SUBST],
    prompt: `연립방정식 $${SYSTEM}$의 해 가운데 $x>y>0$인 해에서 $x$의 값은?`,
    args: [
      [-3, 11, 7, 4],
      [-1, 9, 5, 0],
      [3, 11, 1, 2],
      [1, 13, 9, 3],
      [4, 11, 5, 1],
    ] as [k: number, s: number, d: number, under: number][],
    make(k: number, s: number, d: number, under: number) {
      const B = (s * s - d * d) / 4;
      const A = s * s + (k - 2) * B;
      const [x, y] = [(s + d) / 2, (s - d) / 2];
      need(Number.isInteger(x) && y > 0, "해가 양의 정수가 아닙니다.");
      const sum2 = A - k * B;
      const root = (v: number) => {
        const r = Math.round(Math.sqrt(v));
        return v >= 0 && r * r === v ? r : NaN;
      };
      const flipped = ((t) => (root(t + 2 * B) + root(t - 2 * B)) / 2)(A + k * B);
      return {
        branch: k > 0 ? "xy항의 계수가 양수" : "xy항의 계수가 음수",
        slots: [`${xy([1, k, 1, 0, 0, 0])}=${A}`, `xy=${B}`],
        answer: `$${x}$`,
        steps: [
          `둘째 식에서 $xy=${B}$이므로 첫째 식은 $x^2+y^2=${A}${plusBy(-k, `${B}`)}=${sum2}$이다.`,
          `$(x+y)^2=x^2+y^2+2xy=${sum2}+${2 * B}=${s * s}$이고 $x+y>0$이므로 $x+y=${s}$이다.`,
          `$(x-y)^2=x^2+y^2-2xy=${sum2}-${2 * B}=${d * d}$이고 $x>y$이므로 $x-y=${d}$이다.`,
          `두 식을 더하면 $2x=${s + d}$이므로 $x=${x}$이고, 이때 $y=${y}$이다.`,
        ],
        wrong: slips(
          x,
          [
            [y, "$x+y$와 $x-y$를 구한 뒤 $y$의 값을 $x$의 값으로 썼다."],
            [s + d, "$x+y$와 $x-y$를 더한 뒤 $2$로 나누지 않았다."],
            [flipped, `첫째 식에서 $${times1(k, "xy")}$를 옮길 때 부호를 바꾸지 않았다.`],
            [s, "$x+y$의 값을 $x$의 값으로 썼다."],
            [d, "$x-y$의 값을 $x$의 값으로 썼다."],
            [s - d, `$x+y=${s}$에서 $x-y=${d}$를 빼서 얻은 값을 $x$의 값으로 썼다.`],
            [sum2, "$(x+y)^2$과 $(x-y)^2$의 값을 제곱근을 구하지 않고 더하여 $2$로 나누었다."],
            [(s * s + d) / 2, `$(x+y)^2=${s * s}$에서 제곱근을 구하지 않고 $x+y=${s * s}$로 썼다.`],
            ...Array.from({ length: B }, (_, i) => i + 1)
              .filter((b) => B % b === 0 && B / b > b)
              .map((b): [number, string] => [
                B / b,
                `둘째 식만 보고 곱이 $${B}$인 두 자연수 $${B / b}$, $${b}$를 해로 고르고 첫째 식에 맞는지 확인하지 않았다.`,
              ]),
          ],
          under,
        ),
      };
    },
    check([a, b]) {
      const pick = realPairs(side(a), side(b)).filter(
        ([x, y]) => size(y) > 0 && size(x) > size(y),
      );
      need(pick.length === 1, "x>y>0인 해가 하나가 아닙니다.");
      const [[x, y]] = pick;
      return res(x, [eq("x+y", plus(x, y)), eq("x-y", plus(x, times(y, n(-1))))]);
    },
  }),
  spec({
    key: "positive-pair-after-cancelling-constants",
    format: "단답형",
    difficulty: "기본",
    title: "상수항을 없애 인수분해한 식으로 구한 양수인 해",
    ability: "calculation",
    plan: "두 식의 상수항을 같게 하여 빼서 상수항이 없는 이차식을 만들고, 인수분해하여 x를 y의 식으로 나타낸 뒤 한 식에 대입한다.",
    why: "일차항이 없는 두 식은 상수항을 없애면 인수분해되는 식이 생긴다.",
    concepts: [2],
    pre: [FACTOR, SUBST],
    prompt: `연립방정식 $${SYSTEM}$의 해 가운데 $x$, $y$가 모두 양수인 해를 $(p, q)$라 할 때, $p+q$의 값을 구하시오.`,
    args: [
      [[1, 2, -1], [2, 1, -3], 2, 2],
      [[1, -1, -3], [1, -3, 1], 3, 2],
      [[1, -2, -2], [1, -3, 2], 3, 1],
      [[1, 1, -2], [1, 2, -2], 2, 1],
      [[1, -3, 3], [2, -2, 1], 1, 1],
    ] as [Q1: number[], Q2: number[], a: number, t: number][],
    make(Q1: number[], Q2: number[], a: number, t: number) {
      const [c1, c2] = [atQ(Q1, a * t, t), atQ(Q2, a * t, t)];
      const slots = [`${xy([...Q1, 0, 0, 0])}=${c1}`, `${xy([...Q2, 0, 0, 0])}=${c2}`];
      unfactored(...slots);
      const cut = noConstant(Q1, c1, Q2, c2);
      const b = cut.lines.find((r) => r !== a)!;
      need(cut.lines.includes(a), "양수인 해의 직선이 아닙니다.");
      const Kb = kOf(Q1, b);
      const other =
        c1 / Kb < 0
          ? `$${lineT(b)}$를 첫째 식에 대입하면 ${homoInto(Q1, b, c1)}이므로 실수인 $y$가 없다.`
          : `$${lineT(b)}$이면 $x$와 $y$의 부호가 서로 다르므로 $x$, $y$가 모두 양수인 해가 아니다.`;
      need(c1 / Kb < 0 || b < 0, "다른 경우에도 양수인 해가 있습니다.");
      return {
        branch: c1 / Kb < 0 ? "다른 경우는 실수인 해가 없음" : "다른 경우의 해는 부호가 다름",
        slots,
        answer: `$${a * t + t}$`,
        steps: [
          `${cut.text}이다.`,
          `좌변을 인수분해하면 $(${lf(cut.lines[0])})(${lf(cut.lines[1])})=0$이므로 $${lineT(cut.lines[0])}$ 또는 $${lineT(cut.lines[1])}$이다.`,
          other,
          `$${lineT(a)}$를 첫째 식에 대입하면 ${homoInto(Q1, a, c1)}이므로 ${plusMinus("y", t)}이다. $y>0$이므로 $y=${t}$이고, 이때 $x=${a * t}$이다.`,
          `따라서 $p=${a * t}$, $q=${t}$이므로 $p+q=${a * t + t}$이다.`,
        ],
      };
    },
    check([a, b]) {
      const pos = realPairs(side(a), side(b)).filter(
        ([x, y]) => size(x) > 0 && size(y) > 0,
      );
      need(pos.length === 1, "x, y가 모두 양수인 해가 하나가 아닙니다.");
      const [[x, y]] = pos;
      return res(plus(x, y), [eq("p", x), eq("q", y)]);
    },
  }),
  spec({
    key: "integer-pair-after-sum-and-product-substitution",
    format: "단답형",
    difficulty: "기본",
    title: "x+y를 새 문자로 놓아 푸는 연립방정식의 정수인 해",
    ability: "calculation",
    plan: "x+y=u로 놓고 x^2+y^2을 u와 xy로 나타내 u에 대한 이차방정식을 풀고, u의 값마다 x, y를 두 근으로 하는 이차방정식을 세운다.",
    why: "u의 두 값 가운데 x, y가 정수가 되는 것을 근의 공식으로 가려야 한다.",
    concepts: [3],
    pre: [SUM_PRODUCT, ROOTS_OF, FORMULA],
    prompt: `연립방정식 $${SYSTEM}$의 해 가운데 $x$, $y$가 모두 정수인 해에서 $x+y$의 값을 구하시오.`,
    args: [
      [1, 2, 3],
      [-2, -1, 4],
      [3, -2, -5],
      [-1, 1, -3],
      [2, 3, 4],
    ] as [c: number, p: number, r: number][],
    make(c: number, p: number, r: number) {
      const B = p * r;
      const u1 = p + r;
      const u2 = -c - u1;
      const A = u1 * u1 - 2 * B + c * u1;
      const D2 = u2 * u2 - 4 * B;
      const s2 = Math.round(Math.sqrt(D2));
      need(u1 !== u2 && (D2 < 0 || s2 * s2 !== D2), "다른 값에서도 유리수인 해가 나옵니다.");
      const cs = [1, c, -(A + 2 * B)];
      const t1 = [1, -u1, B];
      return {
        branch: D2 < 0 ? "다른 값에서는 실수인 해가 없음" : "다른 값에서는 무리수인 해",
        slots: [`${xy([1, 0, 1, c, c, 0])}=${A}`, `xy=${B}`],
        answer: `$${u1}$`,
        steps: [
          `$x+y=u$로 놓으면 $x^2+y^2=u^2-2xy=${quadIn([1, 0, -2 * B], "u")}$이므로 첫째 식은 $${quadIn([1, c, -2 * B], "u")}=${A}$, 곧 $${quadIn(cs as [number, number, number], "u")}=0$이다.`,
          `좌변을 인수분해하면 $${factorT(cs, "u")}=0$이므로 ${rootsT(cs, "u")}이다.`,
          `$u=${u1}$이면 $x$, $y$는 $t$에 대한 이차방정식 $${quadIn(t1 as [number, number, number], "t")}=0$의 두 근이고, $${factorT(t1, "t")}=0$에서 ${rootsT(t1, "t")}이므로 $x$, $y$는 정수이다.`,
          D2 < 0
            ? `$u=${u2}$이면 $${quadIn([1, -u2, B], "t")}=0$의 판별식이 $${discV([1, -u2, B])}$로 음수이므로 실수인 해가 없다.`
            : `$u=${u2}$이면 $${quadIn([1, -u2, B], "t")}=0$의 근은 ${tRoots(u2, B)}이므로 정수가 아니다.`,
          `따라서 $x$, $y$가 모두 정수인 해에서 $x+y=${u1}$이다.`,
        ],
      };
    },
    check([a, b]) {
      const all = solveSystem(side(a), side(b));
      const ints = real(all).filter(([x, y]) => isWhole(x) && isWhole(y));
      need(ints.length > 0, "정수인 해가 없습니다.");
      const sums = [...new Set(ints.map(([x, y]) => size(plus(x, y))))];
      need(sums.length === 1, "정수인 해의 x+y가 하나로 정해지지 않습니다.");
      const us = [...new Set(all.map(([x, y]) => size(plus(x, y))))];
      return res(plus(ints[0][0], ints[0][1]), us.map((u) => eq("u", u)));
    },
  }),
  spec({
    key: "all-pairs-after-cancelling-squares",
    format: "서술형",
    difficulty: "기본",
    title: "이차항이 같은 두 식을 빼서 푸는 연립방정식의 모든 해",
    ability: "calculation",
    plan: "두 식을 빼서 이차항을 없애 일차식을 얻고, y에 대하여 푼 일차식을 한 식에 대입하여 x의 이차방정식을 푼다.",
    why: "두 식이 모두 인수분해되지 않지만 이차항이 같으므로 빼기만 하면 일차식이 나온다.",
    concepts: [1],
    pre: [SUBST, FACTOR],
    prompt: `연립방정식 $${SYSTEM}$의 해를 모두 구하시오. 이때 해는 순서쌍 $(x, y)$로 쓰시오. 그 과정을 서술하시오.`,
    args: [
      [-1, 1, 2, 3, 1, -2, 1, -3, 1],
      [2, -1, 1, -1, 3, -3, 2, -3, 3],
      [-2, -3, 1, -1, -3, 3, -1, -1, 3],
      [-1, 1, -1, 3, 2, -1, 1, -1, 3],
      [-2, -2, -2, 3, -1, -2, 1, 3, 4],
    ] as [B: number, C: number, m: number, k: number, d: number, e: number, t: number, x1: number, x2: number][],
    make(B: number, C: number, m: number, k: number, d: number, e: number, t: number, x1: number, x2: number) {
      const g6 = [1, B, C, d, e, 0];
      const [y1, y2] = [m * x1 + k, m * x2 + k];
      const at = (x: number, y: number) => atQ([1, B, C], x, y) + d * x + e * y;
      const c = at(x1, y1);
      need(close(c, at(x2, y2)), "두 점에서 둘째 식의 값이 다릅니다.");
      const f6 = [1, B, C, d - t * m, e + t, 0];
      const slots = [`${xy(f6)}=${c + t * k}`, `${xy(g6)}=${c}`];
      unfactored(...slots);
      const cs = [1 + B * m + C * m * m, (B + 2 * C * m) * k + d + e * m, C * k * k + e * k - c];
      const [said, p] = settle(cs);
      const list: [number, number][] = [
        [x1, y1],
        [x2, y2],
      ];
      return {
        branch: t === 1 ? "뺀 식이 그대로 일차식" : "뺀 식을 공약수로 나눔",
        slots,
        answer: pts(list),
        steps: [
          "두 식의 이차항이 같으므로 빼서 일차식을 만들고, 그 일차식을 $y$에 대하여 풀어 둘째 식에 대입한다.",
          [
            `첫째 식에서 둘째 식을 빼면 $${xy([0, 0, 0, -t * m, t, 0])}=${t * k}$이므로 $y=${linT(m, k)}$이다.`,
            "두 식을 빼서 일차식을 얻었으나 한 문자에 대하여 나타내지 못했다.",
            "일차식을 $x$에 대하여 풀어 대입해도 된다.",
            "두 식을 뺄 때 우변의 부호를 반대로 써서 다른 일차식을 얻었다.",
          ],
          [
            `이것을 둘째 식에 대입하면 $${putY(g6, linT(m, k))}=${c}$이고, 정리하면 ${said}이다.`,
            "대입은 하였으나 정리를 마치지 못했다.",
            "첫째 식에 대입해도 같은 이차방정식을 얻는다. $x$를 없앴으면 $y$에 대한 이차방정식을 얻어도 된다.",
            `$(${linT(m, k)})^2$을 전개할 때 가운데 항을 빠뜨렸다.`,
          ],
          [
            `좌변을 인수분해하면 $${factorT(p)}=0$이므로 ${rootsT(p)}이고, $x=${x1}$이면 $y=${y1}$, $x=${x2}$이면 $y=${y2}$이다.`,
            "한 문자의 값은 구했으나 다른 문자의 값을 구하지 못했다.",
            "근의 공식으로 $x$의 값을 구해도 된다. $y$의 값을 먼저 구한 뒤 $x$의 값을 구해도 된다.",
            "$x$의 값을 일차식에 넣을 때 상수항의 부호를 바꾸어 $y$의 값을 잘못 구했다.",
          ],
          `따라서 연립방정식의 해는 ${pts(list)}이다.`,
        ],
      };
    },
    check([a, b]) {
      const [f, g] = [side(a), side(b)];
      const lin = plus(f, times(g, n(-1)));
      const [, yv] = express(lin, "y");
      const pairs = realPairs(f, g);
      need(pairs.length === 2, "해가 두 쌍이 아닙니다.");
      return res(
        pairsText(pairs),
        [eq("y", yv)],
        [eq("", reduced(lin, g, "y"))],
        pairs.flatMap(([x, y]) => [eq("x", x), eq("y", y)]),
      );
    },
  }),
  spec({
    key: "real-pairs-from-square-sum-and-sum-plus-product",
    format: "서술형",
    difficulty: "기본",
    title: "x+y와 xy로 바꾸어 푸는 연립방정식의 해",
    ability: "calculation",
    plan: "x+y=u, xy=v로 놓아 u, v의 연립방정식을 풀고, u, v의 값마다 x, y를 두 근으로 하는 이차방정식을 세워 근을 구한다.",
    why: "두 식을 u, v의 식으로 바꾸는 것이 첫 결정이고, 그 뒤는 두 경우 모두 인수분해로 해가 나온다.",
    concepts: [3],
    pre: [SUM_PRODUCT, ROOTS_OF],
    prompt: `연립방정식 $${SYSTEM}$의 해를 모두 순서쌍 $(x, y)$로 구하시오. 그 과정을 서술하시오.`,
    args: [
      [1, -4, -3],
      [3, -10, -5],
      [2, -9, -8],
      [-1, -9, -2],
      [-4, -11, 7],
    ] as [a: number, p: number, r: number][],
    make(a: number, p: number, r: number) {
      const [u1, v1] = [p + r, p * r];
      const B = a * u1 + v1;
      const A = u1 * u1 - 2 * v1;
      need(B + a * a !== 0, "둘째 식이 인수분해됩니다.");
      const cs = [1, 2 * a, -(A + 2 * B)];
      const us = rootsOf(cs).map(([m, d]) => m / d);
      need(us.every(Number.isInteger) && us[0] !== us[1], "u의 값이 서로 다른 정수가 아닙니다.");
      const cases = us.map((u) => {
        const v = B - a * u;
        const t = [1, -u, v];
        const [[m1, d1], [m2, d2]] = rootsOf(t);
        const [r1, r2] = [m1 / d1, m2 / d2];
        need(u * u - 4 * v > 0 && Number.isInteger(r1) && Number.isInteger(r2), "근이 서로 다른 정수가 아닙니다.");
        return {
          u,
          text: `$u=${u}$, $v=${v}$이면 $x$, $y$는 $${quadIn(t as [number, number, number], "t")}=0$의 두 근이고, $${factorT(t, "t")}=0$에서 $t=${r1}$ 또는 $t=${r2}$이므로 해는 ${pts([[r1, r2], [r2, r1]])}이다.`,
          pairs: [
            [r1, r2],
            [r2, r1],
          ] as [number, number][],
        };
      });
      const all = cases.flatMap((c) => c.pairs);
      const lin = a === 1 ? "x+y+xy" : a === -1 ? "xy-x-y" : a > 0 ? `${a}x+${a}y+xy` : `xy${a}x${a}y`;
      const linUV = `${times1(a, "u")}+v`;
      return {
        branch: Math.abs(a) === 1 ? "x+y의 계수의 절댓값이 1" : "x+y의 계수의 절댓값이 2 이상",
        slots: [`x^2+y^2=${A}`, `${lin}=${B}`],
        answer: pts(all),
        steps: [
          "두 식은 $x$와 $y$를 바꾸어도 그대로이므로 $x+y=u$, $xy=v$로 놓고 $u$, $v$의 연립방정식으로 바꾼다.",
          [
            `$x^2+y^2=(x+y)^2-2xy$이므로 두 식은 $u^2-2v=${A}$, $${linUV}=${B}$이다.`,
            "$u$, $v$로 놓았으나 $x^2+y^2$을 $u$, $v$로 나타내지 못했다.",
            `첫째 식의 양변에 $2xy$를 더하여 $(x+y)^2=${A}+2xy$로 나타내도 된다.`,
            "$x^2+y^2=u^2+2v$로 잘못 바꾸었다.",
          ],
          [
            `둘째 식에서 $v=${B}${times1(-a, "u").replace(/^(?!-)/, "+")}$를 첫째 식에 대입하면 $${quadIn(cs as [number, number, number], "u")}=0$, $${factorT(cs, "u")}=0$이므로 $u=${cases[0].u}$ 또는 $u=${cases[1].u}$이다.`,
            "$u$에 대한 이차방정식을 세웠으나 두 근 가운데 하나만 구했다.",
            "근의 공식으로 $u$의 값을 구해도 된다.",
            "$v$를 대입할 때 $-2v$의 부호를 바꾸지 않아 다른 이차방정식을 얻었다.",
          ],
          [
            `${cases[0].text} 또 ${cases[1].text}`,
            "두 경우 가운데 하나를 풀어 그 해만 구했다.",
            "근의 공식으로 $t$의 값을 구해도 된다.",
            "$x$와 $y$를 바꾼 해를 같은 해로 보아 경우마다 하나씩만 썼다.",
          ],
          `따라서 연립방정식의 해는 ${pts(all)}이다.`,
        ],
      };
    },
    check([a, b]) {
      const [f, g] = [side(a), side(b)];
      const uv = toSumProduct(f);
      const all = solveSystem(f, g);
      const pairs = real(all);
      need(pairs.length === all.length, "실수가 아닌 해가 있습니다.");
      const us = [...new Set(pairs.map(([x, y]) => size(plus(x, y))))].sort((s, t) => s - t);
      return res(
        pairsText(pairs),
        [eq("u^2-2v", -size(coef(coef(uv, "u", 0), "v", 0)))],
        us.map((u) => eq("u", u)),
        pairs.map(([x]) => eq("t", x)),
      );
    },
  }),
];

export const applied21: readonly HighSpec[] = [
  /* ── 응용 ── */
  spec({
    key: "sum-of-products-over-four-pairs-after-cancelling-constants",
    format: "객관식",
    difficulty: "응용",
    title: "상수항을 없애 나눈 두 경우에서 해마다 구한 xy의 값의 합",
    ability: "understanding",
    plan: "상수항을 없애 인수분해한 두 일차식 x=ay를 한 식에 넣어 y^2을 구하고, 각 경우의 두 해에서 xy=ay^2이 같음을 이용한다.",
    why: "y의 값을 구하지 않아도 y^2만으로 xy가 정해지고, 네 해가 두 경우에 두 쌍씩 나뉨을 알아야 한다.",
    concepts: [2],
    pre: [FACTOR, SUBST],
    prompt: `연립방정식 $${SYSTEM}$의 실수인 해 네 쌍을 $(x_1, y_1)$, $(x_2, y_2)$, $(x_3, y_3)$, $(x_4, y_4)$라 할 때, $x_1y_1+x_2y_2+x_3y_3+x_4y_4$의 값은?`,
    args: [
      [[1, 0, 1], [1, -1, -1], 3, 1, 1],
      [[1, -2, 3], [2, -1, 3], 2, 2, 3],
      [[1, -2, 3], [1, -1, 1], -1, 2, 2],
      [[1, -3, -2], [2, 1, 1], -1, 2, 0],
      [[1, -1, 1], [1, 2, -1], 3, 2, 4],
    ] as [Q1: number[], Q2: number[], a: number, t: number, under: number][],
    make(Q1: number[], Q2: number[], a: number, t: number, under: number) {
      const [c1, c2] = [atQ(Q1, a * t, t), atQ(Q2, a * t, t)];
      const slots = [`${xy([...Q1, 0, 0, 0])}=${c1}`, `${xy([...Q2, 0, 0, 0])}=${c2}`];
      unfactored(...slots);
      const cut = noConstant(Q1, c1, Q2, c2);
      need(cut.lines.includes(a), "주어진 해의 직선이 아닙니다.");
      const sq = cut.lines.map((r) => c1 / kOf(Q1, r));
      need(sq.every((v) => v > 0), "실수인 해가 없는 경우가 있습니다.");
      const xys = cut.lines.map((r, i) => r * sq[i]);
      const ans = 2 * (xys[0] + xys[1]);
      // 인수분해의 부호를 반대로 쓴 풀이. y^2이 정수로 나올 때만 보기로 쓴다.
      const flipped = cut.lines.map((r) => [-r, c1 / kOf(Q1, -r)]).filter(([, v]) => v > 0);
      const flip = flipped.every(([, v]) => Number.isInteger(v))
        ? flipped.reduce((s, [r, v]) => s + 2 * r * v, 0)
        : NaN;
      return {
        branch: Number.isInteger(sq[0]) && Number.isInteger(sq[1]) ? "y^2의 값이 모두 정수" : "y^2의 값에 분수가 있음",
        slots,
        answer: `$${ft(ans)}$`,
        steps: [
          `${cut.text}이다. 좌변을 인수분해하면 $(${lf(cut.lines[0])})(${lf(cut.lines[1])})=0$이므로 $${lineT(cut.lines[0])}$ 또는 $${lineT(cut.lines[1])}$이다.`,
          ...cut.lines.map(
            (r, i) =>
              `$${lineT(r)}$를 첫째 식에 대입하면 ${homoInto(Q1, r, c1)}이므로 해가 두 쌍이고, 두 해에서 모두 $xy=${times1(r, "y^2")}=${ft(xys[i])}$이다.`,
          ),
          `따라서 $x_1y_1+x_2y_2+x_3y_3+x_4y_4=2\\times ${wrapT(ft(xys[0]))}+2\\times ${wrapT(ft(xys[1]))}=${ft(ans)}$이다.`,
        ],
        wrong: slips(
          ans,
          [
            [xys[0] + xys[1], "한 경우에서 해를 한 쌍씩만 세었다."],
            [2 * xys[0], `$${lineT(cut.lines[1])}$인 경우를 빠뜨렸다.`],
            [2 * xys[1], `$${lineT(cut.lines[0])}$인 경우를 빠뜨렸다.`],
            [2 * (sq[0] + sq[1]), "$xy$ 대신 $y^2$의 값을 더했다."],
            [2 * cut.lines.reduce((s, r, i) => s + r * r * sq[i], 0), "$xy$ 대신 $x^2$의 값을 더했다."],
            [flip || NaN, "인수분해할 때 부호를 반대로 써서 두 일차식을 잘못 얻었다."],
          ],
          under,
          asFrac,
        ),
      };
    },
    check([a, b]) {
      const pairs = realPairs(side(a), side(b));
      need(pairs.length === 4, "실수인 해가 네 쌍이 아닙니다.");
      const total = pairs.reduce((s, [x, y]) => plus(s, times(x, y)), n(0));
      return res(total, [eq("", homogeneous(side(a), side(b)))]);
    },
  }),
  spec({
    key: "square-sum-for-real-pairs-of-symmetric-system",
    format: "객관식",
    difficulty: "응용",
    title: "x+y와 xy로 바꾼 연립방정식에서 실수인 해의 x^2+y^2의 값",
    ability: "reasoning",
    plan: "x+y=u, xy=v로 놓아 두 식을 더하면 u의 이차방정식이 되고, u의 두 값마다 t^2-ut+v=0의 판별식으로 x, y가 실수인지 가린 뒤 u^2-2v를 계산한다.",
    why: "u의 두 값 가운데 하나는 x, y가 허수가 되므로 판별식으로 버려야 한다.",
    concepts: [3],
    pre: [SUM_PRODUCT, ROOTS_OF, DISC],
    prompt: `연립방정식 $${SYSTEM}$에서 $x$, $y$가 실수일 때, $x^2+y^2$의 값은?`,
    args: [
      [3, -1, 4],
      [2, -1, 3],
      [6, 8, 0],
      [5, 4, 1],
      [6, 5, 2],
    ] as [u1: number, v1: number, under: number][],
    make(u1: number, v1: number, under: number) {
      const [A, B] = [u1 * u1 - v1, u1 + v1];
      const u2 = -1 - u1;
      const v2 = B - u2;
      const [D1, D2] = [u1 * u1 - 4 * v1, u2 * u2 - 4 * v2];
      need(D1 >= 0 && D2 < 0, "실수인 해가 한 경우에서만 나오지 않습니다.");
      const cs = [1, 1, -(A + B)];
      const ans = u1 * u1 - 2 * v1;
      const cx = u2 * u2 - 2 * v2;
      // u의 두 근의 부호를 반대로 읽은 풀이. 판별식으로 남는 경우가 하나일 때만 쓴다.
      const kept = [-u1, 1 + u1].map((u) => [u, B - u]).filter(([u, v]) => u * u - 4 * v >= 0);
      const flip = kept.length === 1 ? kept[0][0] ** 2 - 2 * kept[0][1] : NaN;
      return {
        branch: Math.sqrt(D1) % 1 ? "실수인 해가 무리수" : "실수인 해가 정수",
        slots: [`x^2+xy+y^2=${A}`, `x+y+xy=${B}`],
        answer: `$${ans}$`,
        steps: [
          `$x+y=u$, $xy=v$로 놓으면 $x^2+xy+y^2=(x+y)^2-xy$이므로 두 식은 $u^2-v=${A}$, $u+v=${B}$이다.`,
          `두 식을 더하면 $u^2+u=${A + B}$, 곧 $${quadIn(cs as [number, number, number], "u")}=0$이고, $${factorT(cs, "u")}=0$에서 $u=${u1}$ 또는 $u=${u2}$이다.`,
          `$u=${u2}$이면 $v=${v2}$이고, $x$, $y$는 $${quadIn([1, -u2, v2], "t")}=0$의 두 근인데 판별식이 $${discV([1, -u2, v2])}$로 음수이므로 실수가 아니다.`,
          `$u=${u1}$이면 $v=${v1}$이고, $${quadIn([1, -u1, v1], "t")}=0$의 판별식이 $${discV([1, -u1, v1])}$로 ${D1 ? "양수" : "0"}이므로 $x$, $y$는 실수이다.`,
          `따라서 $x^2+y^2=(x+y)^2-2xy=${u1}^2-2\\times ${wrapT(`${v1}`)}=${ans}$이다.`,
        ],
        wrong: slips(
          ans,
          [
            [cx, "$x$, $y$가 실수가 아닌 경우의 $u$, $v$로 계산했다."],
            [ans + cx, "두 경우에서 구한 값을 모두 더했다."],
            [u1 * u1, "$x^2+y^2=(x+y)^2$으로 계산하여 $-2xy$를 빠뜨렸다."],
            [u1 * u1 + 2 * v1, "$x^2+y^2=(x+y)^2+2xy$로 계산했다."],
            [u1 * u1 - 4 * v1, "$(x-y)^2=(x+y)^2-4xy$와 헷갈려 $x^2+y^2=u^2-4v$로 계산했다."],
            [flip, "$u$에 대한 이차방정식을 인수분해한 뒤 두 근의 부호를 반대로 읽었다."],
            [u1 - 2 * v1, "$x^2+y^2=(x+y)^2-2xy$에 넣을 때 $u$의 값을 제곱하지 않았다."],
          ],
          under,
        ),
      };
    },
    check([a, b]) {
      const pairs = realPairs(side(a), side(b));
      need(pairs.length > 0, "실수인 해가 없습니다.");
      const sq2 = ([x, y]: Pair) => plus(times(x, x), times(y, y));
      const vs = [...new Set(pairs.map((p) => size(sq2(p))))];
      need(vs.length === 1, "실수인 해의 x^2+y^2이 하나로 정해지지 않습니다.");
      const us = [...new Set(solveSystem(side(a), side(b)).map(([x, y]) => size(plus(x, y))))];
      return res(sq2(pairs[0]), us.map((u) => eq("u", u)));
    },
  }),
  spec({
    key: "product-of-y-after-scaling-to-cancel-squares",
    format: "단답형",
    difficulty: "응용",
    title: "이차항의 계수를 맞추어 빼서 얻은 일차식으로 구한 두 해의 y의 곱",
    ability: "calculation",
    plan: "한 식에 수를 곱하여 이차항을 같게 한 뒤 빼서 일차식을 얻고, x에 대하여 푼 일차식을 대입한 y의 이차방정식에 근과 계수의 관계를 쓴다.",
    why: "이차항의 계수의 비를 보고 곱할 수를 정해야 하고, 해가 무리수여도 y의 값의 곱은 계수로 바로 구한다.",
    concepts: [1],
    pre: [SUBST, DISC, VIETA],
    prompt: `연립방정식 $${SYSTEM}$의 두 해를 $(x_1, y_1)$, $(x_2, y_2)$라 할 때, $y_1y_2$의 값을 구하시오.`,
    args: [
      [[1, 2, -2], 3, 1, 2, 0, 1, 1, -4],
      [[1, 1, -1], 2, -1, 0, -2, 2, 1, 3],
      [[1, -1, 2], 3, 1, 1, 1, 1, -2, 5],
      [[1, 1, -1], 3, 1, 2, 0, -2, -1, 8],
      [[1, 2, -2], 2, -1, 1, -1, -2, 2, 4],
    ] as [Q: number[], s: number, t: number, d: number, e: number, p: number, r: number, c: number][],
    make(Q: number[], s: number, t: number, d: number, e: number, p: number, r: number, c: number) {
      const g6 = [...Q, d, e, -c];
      const f6 = [s * Q[0], s * Q[1], s * Q[2], s * d + t, s * e - t * p, 0];
      const slots = [`${xy(f6)}=${s * c + t * r}`, `${xy([...Q, d, e, 0])}=${c}`];
      unfactored(...slots);
      const cs = intoX(g6, p, r);
      const [said, k] = settle(cs, "y");
      const D = k[1] * k[1] - 4 * k[0] * k[2];
      need(D > 0, "서로 다른 두 실근이 아닙니다.");
      const ans = k[2] / k[0];
      return {
        branch: Number.isInteger(Math.sqrt(D)) ? "해가 유리수" : "해가 무리수",
        slots,
        answer: `$${ft(ans)}$`,
        steps: [
          `둘째 식의 양변에 $${s}$를 곱하면 이차항이 첫째 식과 같아지므로, 첫째 식에서 빼면 $${xy([0, 0, 0, t, -t * p, 0])}=${t * r}$, 곧 $x=${linT(p, r, "y")}$이다.`,
          `이것을 둘째 식에 대입하면 $${putX([...Q, d, e, 0], linT(p, r, "y"))}=${c}$이고, 정리하면 ${said}이다.`,
          `이 이차방정식의 판별식은 $D=${discV(k)}$로 양수이므로 해는 두 쌍이고, $y_1$, $y_2$는 이 방정식의 두 근이다.`,
          `따라서 근과 계수의 관계에서 $y_1y_2=${quotFr(k[2], k[0])}$이다.`,
        ],
      };
    },
    check([a, b]) {
      const [f, g] = [side(a), side(b)];
      const s = coefXY(f, 2, 0) / coefXY(g, 2, 0);
      const [, xv] = express(plus(f, times(g, n(-s))), "x");
      const pairs = realPairs(f, g);
      need(pairs.length === 2, "실수인 해가 두 쌍이 아닙니다.");
      const prod = times(pairs[0][1], pairs[1][1]);
      return res(prod, [eq("x", xv), eq("y_1y_2", prod)]);
    },
  }),
  spec({
    key: "perimeter-of-right-triangle-from-hypotenuse-and-area",
    format: "단답형",
    difficulty: "응용",
    title: "빗변의 길이와 넓이로 구하는 직각삼각형의 둘레의 길이",
    ability: "problem_solving",
    plan: "두 직각변의 길이를 x, y로 놓아 제곱의 합과 곱을 식으로 세우고, (x+y)^2을 계산하여 x+y를 구한다.",
    why: "두 직각변의 길이를 하나씩 구하지 않아도 합만으로 둘레의 길이가 정해진다.",
    concepts: [3, 5],
    pre: [PYTHAGORAS, SUM_PRODUCT],
    prompt: "빗변의 길이가 $@$이고 넓이가 $@$인 직각삼각형의 둘레의 길이를 구하시오.",
    args: [
      [16, 22],
      [19, 25],
      [18, 24],
      [21, 29],
      [24, 32],
    ] as [c: number, s: number][],
    make(c: number, s: number) {
      const S = (s * s - c * c) / 4;
      need(Number.isInteger(S) && 2 * c * c > s * s, "넓이가 정수가 아니거나 직각삼각형이 없습니다.");
      return {
        branch: c % 2 ? "빗변의 길이가 홀수" : "빗변의 길이가 짝수",
        slots: [`${c}`, `${S}`],
        answer: `$${s + c}$`,
        steps: [
          `두 직각변의 길이를 $x$, $y$라 하면 $x^2+y^2=${c * c}$, $\\dfrac{1}{2}xy=${S}$이므로 $xy=${2 * S}$이다.`,
          `$(x+y)^2=x^2+y^2+2xy=${c * c}+${4 * S}=${s * s}$이고 $x+y>0$이므로 $x+y=${s}$이다.`,
          `이때 $x$, $y$는 $${quadIn([1, -s, 2 * S], "t")}=0$의 두 근 ${tRoots(s, 2 * S)}이고, 이 두 수는 모두 양수이므로 이런 직각삼각형이 있다.`,
          `따라서 둘레의 길이는 $x+y+${c}=${s}+${c}=${s + c}$이다.`,
        ],
      };
    },
    check([cT, ST]) {
      // 두 직각변을 근으로 하는 t^2-st+2S=0 을 s 대신 넓이와 빗변에서 다시 세운다: s^2=c^2+4S
      const [c, S] = [Number(cT), Number(ST)];
      const s = Math.sqrt(c * c + 4 * S);
      need(Number.isInteger(s), "두 직각변의 길이의 합이 정수가 아닙니다.");
      const D = s * s - 8 * S;
      need(D > 0, "두 직각변의 길이가 정해지지 않습니다.");
      const legs = [(s - Math.sqrt(D)) / 2, (s + Math.sqrt(D)) / 2];
      need(legs[0] > 0 && close(legs[0] ** 2 + legs[1] ** 2, c * c), "두 직각변이 빗변과 맞지 않습니다.");
      // 둘레가 xy 나 넓이와 같으면 식을 세우지 않고도 발문의 수나 중간값을 답으로 고를 수 있다.
      need(s + c !== 2 * S && s + c !== S, "둘레의 길이가 xy 나 넓이와 같습니다.");
      return res(n(s + c), [eq("x+y", s), eq("xy", 2 * S)]);
    },
  }),
  spec({
    key: "all-pairs-after-cancelling-constants",
    format: "서술형",
    difficulty: "응용",
    title: "상수항을 없애 인수분해한 두 경우에서 구하는 네 쌍의 해",
    ability: "calculation",
    plan: "두 식의 상수항을 같게 하여 빼서 상수항이 없는 이차식을 만들고, 인수분해한 두 경우를 각각 첫째 식에 대입한다.",
    why: "일차항이 없는 두 식이 모두 인수분해되지 않으므로 상수항을 없애는 결합을 스스로 정해야 하고, 두 경우에서 해를 모두 모아야 한다.",
    concepts: [2],
    pre: [FACTOR, SUBST],
    prompt: `연립방정식 $${SYSTEM}$의 해를 모두 구하시오. 이때 해는 순서쌍 $(x, y)$로 나타내고, 그 과정을 서술하시오.`,
    args: [
      [[1, 1, 4], [2, -1, 1], -1, 2],
      [[1, -3, -2], [1, -1, 4], 5, 1],
      [[1, -1, 2], [2, 1, 3], 3, 1],
      [[1, -3, -1], [2, 2, 3], -1, 3],
      [[2, 4, -3], [1, 0, 2], 1, 3],
    ] as [Q1: number[], Q2: number[], a: number, t: number][],
    make(Q1: number[], Q2: number[], a: number, t: number) {
      const [c1, c2] = [atQ(Q1, a * t, t), atQ(Q2, a * t, t)];
      const slots = [`${xy([...Q1, 0, 0, 0])}=${c1}`, `${xy([...Q2, 0, 0, 0])}=${c2}`];
      unfactored(...slots);
      const cut = noConstant(Q1, c1, Q2, c2);
      const [r1, r2] = [...cut.lines].sort((u, v) => u - v);
      const ys = [r1, r2].map((r) => Math.sqrt(c1 / kOf(Q1, r)));
      need(ys.every(Number.isInteger), "해가 정수가 아닙니다.");
      const pairs = [r1, r2].flatMap((r, i): [number, number][] => [
        [r * ys[i], ys[i]],
        [-r * ys[i], -ys[i]],
      ]);
      const caseText = (r: number, y: number) =>
        `$${lineT(r)}$를 첫째 식에 대입하면 ${homoInto(Q1, r, c1)}이므로 ${plusMinus("y", y)}이고, $y=${y}$이면 $x=${r * y}$, $y=${-y}$이면 $x=${-r * y}$이다.`;
      return {
        branch: r1 * r2 < 0 ? "두 일차식의 기울기 부호가 다름" : "두 일차식의 기울기 부호가 같음",
        slots,
        answer: pts(pairs),
        steps: [
          "두 식에 일차항이 없으므로 상수항을 없애 인수분해되는 식을 만들고, 두 경우를 각각 첫째 식에 대입한다.",
          [
            `${cut.text}이다.`,
            "상수항을 없앨 결합은 정했으나 계산을 마치지 못했다.",
            "두 식의 양변을 각각 상수항으로 나눈 뒤 빼도 된다.",
            "두 식을 뺄 때 $xy$항의 계수를 잘못 계산하여 다른 이차식을 얻었다.",
          ],
          [
            `좌변을 인수분해하면 $(${lf(r1)})(${lf(r2)})=0$이므로 $${lineT(r1)}$ 또는 $${lineT(r2)}$이다.`,
            "인수분해하였으나 두 경우로 나누어 나타내지 못했다.",
            "$x$에 대한 이차방정식으로 보고 근의 공식으로 풀어도 같은 두 경우를 얻는다.",
            `인수분해할 때 부호를 잘못 넣어 $${lineT(-r1)}$ 또는 $${lineT(-r2)}$로 나누었다.`,
          ],
          [
            `${caseText(r1, ys[0])} 또 ${caseText(r2, ys[1])}`,
            "두 경우 가운데 하나를 풀어 그 해만 구했다.",
            "둘째 식에 대입해도 같은 해를 얻는다.",
            "$y^2$의 값에서 $y$를 양수인 값 하나만 구했다.",
          ],
          `따라서 연립방정식의 해는 ${pts(pairs)}이다.`,
        ],
      };
    },
    check([a, b]) {
      const [f, g] = [side(a), side(b)];
      const pairs = realPairs(f, g);
      need(pairs.length === 4, "해가 네 쌍이 아닙니다.");
      const ratio = ([x, y]: Pair) => size(x) / size(y);
      const slopes = [...new Set(pairs.map((p) => Math.round(ratio(p) * 1e9) / 1e9))].sort((u, v) => u - v);
      need(slopes.length === 2, "두 경우로 나뉘지 않습니다.");
      const row = (k: number) =>
        pairs.filter((p) => close(ratio(p), k)).flatMap(([x, y]) => [eq("y", y), eq("x", x)]);
      return res(
        pairsText(pairs),
        [eq("", homogeneous(f, g))],
        slopes.map((k) => eq("x", times(n(k), Y))),
        [...row(slopes[0]), ...row(slopes[1])],
      );
    },
  }),
  spec({
    key: "two-digit-number-from-digit-squares-and-product",
    format: "서술형",
    difficulty: "응용",
    title: "각 자리의 숫자의 제곱의 합에서 곱을 뺀 값과 곱으로 찾는 두 자리 자연수",
    ability: "problem_solving",
    plan: "두 자리의 숫자를 x, y로 놓아 x^2-xy+y^2과 xy의 식을 세우고, (x+y)^2과 (x-y)^2으로 합과 차를 구한다.",
    why: "주어진 식을 (x+y)^2, (x-y)^2으로 바꾸는 계수를 정해야 하고, 숫자가 0 이상이라는 것과 십의 자리의 숫자가 더 크다는 조건으로 합과 차의 부호를 정해야 한다.",
    concepts: [3, 5],
    pre: [SUM_PRODUCT, SUBST],
    prompt:
      "두 자리 자연수가 있다. 이 수의 십의 자리의 숫자와 일의 자리의 숫자의 제곱의 합에서 두 숫자의 곱을 뺀 값은 $@$이고, 두 숫자의 곱은 $@$이다. 십의 자리의 숫자가 일의 자리의 숫자보다 클 때, 이 자연수를 구하시오. 그 과정을 서술하시오.",
    args: [
      [3, 2],
      [4, 3],
      [6, 4],
      [8, 1],
      [9, 2],
    ] as [a: number, b: number][],
    make(a: number, b: number) {
      const [S, P] = [a * a - a * b + b * b, a * b];
      const [s, d] = [a + b, a - b];
      return {
        branch: d === 1 ? "두 숫자의 차가 1" : "두 숫자의 차가 2 이상",
        slots: [`${S}`, `${P}`],
        answer: `$${10 * a + b}$`,
        steps: [
          "주어진 두 값으로 두 숫자의 합과 차를 먼저 구한다.",
          [
            `십의 자리의 숫자를 $x$, 일의 자리의 숫자를 $y$라 하면 $x^2-xy+y^2=${S}$, $xy=${P}$이고, $x>y$, $y\\ge 0$이다.`,
            "미지수를 정하였으나 식을 하나만 세웠다.",
            "일의 자리의 숫자를 먼저 미지수로 놓아도 된다.",
            `곱의 조건을 $10x\\times y=${P}$로 세웠다.`,
          ],
          [
            `$(x+y)^2=(x^2-xy+y^2)+3xy=${S}+${3 * P}=${s * s}$이고 $x+y\\ge 0$이므로 $x+y=${s}$이다.`,
            "$(x+y)^2$의 값은 구했으나 $x+y$의 값을 정하지 못했다.",
            `$x=\\dfrac{${P}}{y}$를 첫째 식에 넣은 $y^4-${S + P}y^2+${P * P}=0$을 $y^2$에 대한 이차방정식으로 풀어 $x$, $y$를 구해도 된다.`,
            "$(x+y)^2=(x^2-xy+y^2)+2xy$로 계산했다.",
          ],
          [
            `$(x-y)^2=(x^2-xy+y^2)-xy=${S}-${P}=${d * d}$이고 $x>y$이므로 $x-y=${d}$이다.`,
            "$(x-y)^2$의 값은 구했으나 $x-y$의 부호를 정하지 못했다.",
            `$x+y=${s}$, $xy=${P}$이므로 $x$, $y$를 $t^2-${s}t+${P}=0$의 두 근으로 구하거나, 앞 단계에서 $y^2$에 대한 이차방정식으로 $x$, $y$를 구했으면 그 가운데 $x>y$인 것을 골라도 된다.`,
            `$x-y=${-d}$를 골라 십의 자리의 숫자가 더 작은 수를 얻었다.`,
          ],
          [
            `두 식을 더하면 $2x=${s + d}$이므로 $x=${a}$이고, $y=${b}$이다.`,
            "한 숫자는 구했으나 다른 숫자를 구하지 못했다.",
            "두 식을 빼서 $y$의 값을 먼저 구하거나, 이차방정식의 두 근으로 이미 구한 $x$, $y$의 값을 써도 된다.",
            "두 식을 더한 뒤 $2$로 나누지 않았다.",
          ],
          `따라서 구하는 자연수는 $${10 * a + b}$이다.`,
        ],
      };
    },
    check([ST, PT]) {
      const [S, P] = [Number(ST), Number(PT)];
      // 두 자리 자연수를 모두 넣어, 조건 셋이 모두 있어야 답이 하나로 정해지는지 본다.
      const F = (x: number, y: number) => x * x - x * y + y * y;
      const ds = Array.from({ length: 90 }, (_, i) => [Math.floor(i / 10) + 1, i % 10] as const);
      const count = (useF: boolean, useP: boolean, useOrder: boolean) =>
        ds.filter(([x, y]) => (!useF || F(x, y) === S) && (!useP || x * y === P) && (!useOrder || x > y)).length;
      need(count(false, true, true) >= 2, "곱의 조건만으로 답이 정해집니다.");
      need(count(true, false, true) >= 2, "첫째 조건만으로 답이 정해집니다.");
      need(count(true, true, false) >= 2, "크기 조건이 없어도 답이 정해집니다.");
      const pick = realPairs(side(`x^2-xy+y^2=${S}`), side(`xy=${P}`)).filter(
        ([x, y]) => isWhole(x) && isWhole(y) && size(x) > size(y) && size(y) >= 0 && size(x) <= 9,
      );
      need(pick.length === 1 && count(true, true, true) === 1, "조건에 맞는 숫자가 하나로 정해지지 않습니다.");
      const [[x, y]] = pick;
      return res(
        plus(times(x, n(10)), y),
        [eq("x^2-xy+y^2", S), eq("xy", P)],
        [eq("x+y", plus(x, y))],
        [eq("x-y", plus(x, times(y, n(-1))))],
        [eq("x", x), eq("y", y)],
      );
    },
  }),
];
