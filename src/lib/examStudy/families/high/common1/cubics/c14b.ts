/**
 * HC10214 삼차방정식과 사차방정식(1) — 심화하.
 *
 * 인수분해 공식과 인수정리에 근의 구별(실근과 허근, 유리수와 무리수, 길이의 범위)을 하나 더 얹는다.
 */
import { E, eq, minus, n, need, rat, res, val } from "../../check";
import { spec, type HighSpec } from "../../spec";
import {
  ascending,
  conj,
  distinct,
  imags,
  mul,
  prodOf,
  reals,
  reduce,
  rootsOf,
  sideOf,
  size,
  sumOf,
  whole,
  write,
} from "./check";
import { byTheorem, firstRoot } from "./c14a";
import {
  PRE,
  deflate,
  discT,
  evalT,
  fracAnswer,
  fromRoots,
  fx,
  lin,
  linear,
  mulc,
  orList,
  placed,
  poly,
  prodT,
  quadRoots,
  sgn,
  wrap,
} from "./kit";

/** 유리수인 값인가 */
export function rational(z: ReturnType<typeof n>): boolean {
  try {
    val(reduce(z));
    return true;
  } catch {
    return false;
  }
}

export const lower: readonly HighSpec[] = [
  spec({
    key: "conjugate-sum-plus-product-in-quartic",
    format: "객관식",
    difficulty: "심화하",
    title: "사차방정식의 한 허근과 그 켤레복소수의 합과 곱",
    ability: "understanding",
    plan: "인수정리를 두 번 써서 실근 둘을 떼어 내고, 남은 이차방정식의 두 근이 서로 켤레인 허근임을 써서 합과 곱을 구한다.",
    why: "실근 둘을 차례로 찾아야 하고, 남은 이차방정식의 다른 근이 켤레복소수라는 것을 알아야 한다.",
    concepts: [1, 4],
    pre: [PRE.factorTheorem, PRE.conjPair, PRE.vieta],
    prompt: `사차방정식 $@=0$의 한 허근을 $\\alpha$라 할 때, $\\alpha+\\overline{\\alpha}+\\alpha\\overline{\\alpha}$의 값은? (단, $\\overline{\\alpha}$는 $\\alpha$의 켤레복소수이다.)`,
    args: [
      [1, 2, -2, 2, 2],
      [-1, 3, 2, 5, 2],
      [2, -1, -4, 5, 3],
      [2, -3, 2, 3, 3],
      [-2, 1, -6, 10, 4],
    ] as [p: number, q: number, b: number, c: number, place: number][],
    make(p: number, qq: number, b: number, c: number, place: number) {
      const cs = mulc(fromRoots([p, qq]), [1, b, c]);
      const r1 = firstRoot(cs);
      const one = byTheorem(cs, r1);
      const r2 = firstRoot(one.rest);
      const quad = deflate(one.rest, r2);
      const v = -b + c;
      return {
        branch: r1 * r2 > 0 ? "두 실근의 부호가 같음" : "두 실근의 부호가 다름",
        slots: [poly(cs)],
        answer: `$${v}$`,
        wrong: placed(
          v,
          [
            [b + c, "두 근의 합을 이차방정식의 일차항의 계수 그대로 썼다."],
            [c, "$\\alpha\\overline{\\alpha}$의 값만 구했다."],
            [-b, "$\\alpha+\\overline{\\alpha}$의 값만 구했다."],
            [p + qq + p * qq, "허근 대신 두 실근의 합과 곱을 더했다."],
            [-b * c, "합과 곱을 더하지 않고 곱했다."],
            [c - 2 * b, "두 근의 합을 두 번 더했다."],
            [-b - c, "곱의 부호를 바꾸어 더했다."],
          ],
          place,
        ),
        steps: [
          one.text,
          `$Q(x)=${poly(one.rest)}$라 하면 $${evalT(one.rest, r2, "Q")}$이므로 $x=${r2}$도 근이다. 조립제법으로 나누면 $Q(x)=${lin(r2)}(${poly(quad)})$이므로 $P(x)=${linear([r1, r2])}(${poly(quad)})$이다.`,
          `$${poly(quad)}=0$의 판별식을 $D$라 하면 $D=${discT(1, b, c)}$로 음수이므로, 허근 $\\alpha$는 실근 $x=${r1}$, $x=${r2}$가 아니라 이 이차방정식의 근이다.`,
          `계수가 실수인 이차방정식의 한 허근이 $\\alpha$이면 다른 근은 $\\overline{\\alpha}$이므로, 근과 계수의 관계에서 $\\alpha+\\overline{\\alpha}=${-b}$, $\\alpha\\overline{\\alpha}=${c}$이다.`,
          `따라서 $\\alpha+\\overline{\\alpha}+\\alpha\\overline{\\alpha}=${-b}+${c}=${v}$이다.`,
        ],
      };
    },
    check([s]) {
      const roots = rootsOf(sideOf(s));
      const z = imags(roots);
      need(z.length === 2);
      const [a] = z;
      const add = sumOf([a, conj(a)]);
      const times = mul(a, conj(a));
      return res(
        sumOf([add, times]),
        reals(roots),
        [eq("\\alpha+\\overline{\\alpha}", add), eq("\\alpha\\overline{\\alpha}", times)],
      );
    },
  }),
  spec({
    key: "reciprocal-sum-of-imaginary-roots-of-scaled-cube",
    format: "객관식",
    difficulty: "심화하",
    title: "계수가 세제곱수인 삼차방정식의 두 허근의 역수의 합",
    ability: "calculation",
    plan: "좌변을 일차식의 세제곱과 수의 세제곱의 합이나 차로 보고 인수분해한 뒤, 최고차항의 계수가 1이 아닌 이차방정식의 근과 계수의 관계를 쓴다.",
    why: "세제곱의 꼴을 알아보는 일과, 최고차항의 계수로 나누어 두 근의 합과 곱을 구한 뒤 역수의 합으로 고치는 일을 함께 해야 한다.",
    concepts: [2, 4],
    pre: [PRE.cubeFormula, PRE.vieta, PRE.vietaValue],
    prompt: `삼차방정식 $@=0$의 두 허근을 $\\alpha$, $\\beta$라 할 때, $\\dfrac{1}{\\alpha}+\\dfrac{1}{\\beta}$의 값은?`,
    args: [
      [2, 3, -1, 0],
      [3, 2, 1, 3],
      [2, 5, 1, 1],
      [4, 3, -1, 1],
      [3, 1, -1, 0],
    ] as [k: number, m: number, sign: number, place: number][],
    make(k: number, m: number, sign: number, place: number) {
      // sign -1: (kx)^3-m^3, +1: (kx)^3+m^3
      const cs = [k ** 3, 0, 0, sign * m ** 3];
      const quad = [k * k, -sign * k * m, m * m];
      const s = (sign * m) / k;
      const p = (m * m) / (k * k);
      const v = s / p;
      return {
        branch: sign < 0 ? "세제곱의 차" : "세제곱의 합",
        slots: [poly(cs)],
        answer: fracAnswer(v),
        wrong: placed(
          v,
          [
            [-v, "두 근의 합의 부호를 바꾸어 썼다."],
            [1 / v, "역수의 합을 곱을 합으로 나누어 구했다."],
            [s, "두 근의 합을 답으로 골랐다."],
            [-s, "두 근의 합의 부호를 바꾼 값을 그대로 답으로 골랐다."],
            [p, "두 근의 곱을 답으로 골랐다."],
            [-sign * m * k, "이차식의 일차항의 계수를 그대로 답으로 골랐다."],
            [sign * m * k, "이차식의 일차항의 계수의 부호를 바꾸어 답으로 골랐다."],
            [(sign * k ** 3) / m, "두 근의 곱은 최고차항의 계수로 나누었으나 두 근의 합은 나누지 않았다."],
            [sign / (m * k), "두 근의 합은 최고차항의 계수로 나누었으나 두 근의 곱은 나누지 않았다."],
          ],
          place,
        ),
        steps: [
          `$${poly(cs)}=(${k}x)^3${sign < 0 ? "-" : "+"}${m === 1 ? "1" : `${m}^3`}=(${k}x${sign < 0 ? "-" : "+"}${m})(${poly(quad)})$이므로, 실근은 $x=${fx(-sign * m / k)}$이다.`,
          `$${poly(quad)}=0$의 판별식을 $D$라 하면 $D=${discT(k * k, quad[1], m * m)}$로 음수이므로 두 허근 $\\alpha$, $\\beta$는 이 이차방정식의 근이다.`,
          `이차방정식의 근과 계수의 관계에서 $\\alpha+\\beta=${fx(s)}$, $\\alpha\\beta=${fx(p)}$이다.`,
          `따라서 $\\dfrac{1}{\\alpha}+\\dfrac{1}{\\beta}=\\dfrac{\\alpha+\\beta}{\\alpha\\beta}=${fx(v)}$이다.`,
        ],
      };
    },
    check([s]) {
      const roots = rootsOf(sideOf(s));
      const [a, b] = imags(roots);
      need(Boolean(b));
      const add = val(reduce(sumOf([a, b])));
      const times = val(reduce(prodOf([a, b])));
      return res(rat(add.div(times)), reals(roots), [
        eq("\\alpha+\\beta", rat(add)),
        eq("\\alpha\\beta", rat(times)),
      ]);
    },
  }),
  spec({
    key: "distinct-real-sum-with-double-root",
    format: "단답형",
    difficulty: "심화하",
    title: "같은 근으로 두 번 나누어지는 사차방정식의 서로 다른 실근의 합",
    ability: "reasoning",
    plan: "인수정리로 찾은 근으로 나눈 몫에 같은 수를 다시 넣어 보고, 남은 이차방정식의 근이 실근인지 가린 뒤 같은 근은 한 번만 더한다.",
    why: "한 번 찾은 근이 몫의 근이 되는지 다시 살펴야 하고, 남은 이차방정식의 근을 실근과 허근으로 가려 서로 다른 실근만 모아야 한다.",
    concepts: [1, 4],
    pre: [PRE.factorTheorem, PRE.synthetic, PRE.discSign],
    prompt: `사차방정식 $@=0$의 서로 다른 실근의 합을 구하시오.`,
    args: [
      [1, -1, -6],
      [-1, 2, -3],
      [2, -5, 4],
      [3, -1, -2],
      [-2, -2, 2],
    ] as [p: number, b: number, c: number][],
    make(p: number, b: number, c: number) {
      const cs = mulc(fromRoots([p, p]), [1, b, c]);
      const one = byTheorem(cs, p);
      const quad = deflate(one.rest, p);
      const z = quadRoots(1, b, c);
      const others = z.kind === "imaginary" ? [] : z.list.map(Number);
      const all = [p, ...others].sort((a, d) => a - d);
      const v = all.reduce((s, x) => s + x, 0);
      return {
        branch: z.kind === "imaginary" ? "남은 근이 허근" : "남은 근이 실근",
        slots: [poly(cs)],
        answer: `$${v}$`,
        steps: [
          one.text,
          `$Q(x)=${poly(one.rest)}$라 하면 $${evalT(one.rest, p, "Q")}$이므로 $x=${p}$는 $Q(x)=0$의 근이기도 하다. 조립제법으로 나누면 $Q(x)=${lin(p)}(${poly(quad)})$이므로 $P(x)=${linear([p, p])}(${poly(quad)})$이다.`,
          z.kind === "imaginary"
            ? `$${poly(quad)}=0$의 판별식을 $D$라 하면 $D=${discT(1, b, c)}$로 음수이므로 이 이차방정식의 근은 허근이다. 따라서 서로 다른 실근은 $x=${p}$ 하나뿐이고, 그 합은 $${v}$이다.`
            : `$${poly(quad)}=${linear(others)}$이므로 서로 다른 실근은 ${orList(all)}이고, $x=${p}$는 한 번만 더하면 그 합은 $${all.join("+").replaceAll("+-", "-")}=${v}$이다.`,
        ],
      };
    },
    check([s]) {
      const roots = rootsOf(sideOf(s));
      const real = distinct(reals(roots));
      return res(sumOf(real), real.map(whole));
    },
  }),
  spec({
    key: "natural-cut-side-of-square-sheet-box",
    format: "단답형",
    difficulty: "심화하",
    title: "정사각형 종이로 만든 상자의 부피에서 구하는 잘라 낸 정사각형의 한 변",
    ability: "problem_solving",
    plan: "잘라 낸 길이를 미지수로 두어 부피에 대한 삼차방정식을 세우고, 길이의 범위와 «높이가 밑면의 한 변보다 길다»는 조건을 부등식으로 적은 뒤, 인수정리로 찾은 근과 나머지 두 근을 그 조건으로 가린다.",
    why: "식을 세우는 일, 최고차항의 계수가 1이 아닌 삼차식을 인수정리로 나누는 일, 무리수인 나머지 두 근을 길이의 범위와 높이의 조건으로 하나씩 버리는 일을 함께 해야 한다.",
    concepts: [1, 5],
    pre: [PRE.volume, PRE.factorTheorem, PRE.formula],
    prompt: `한 변의 길이가 $@\\,\\mathrm{cm}$인 정사각형 모양의 종이의 네 귀퉁이에서 한 변의 길이가 $x\\,\\mathrm{cm}$인 정사각형을 잘라 내고, 남은 부분을 접어서 뚜껑이 없는 직육면체 모양의 상자를 만들었다. 상자의 부피가 $@\\,\\mathrm{cm}^3$이고 상자의 높이가 밑면의 한 변의 길이보다 길 때, $x$의 값을 구하시오.`,
    args: [
      [16, 6],
      [22, 8],
      [14, 5],
      [18, 7],
      [20, 9],
    ] as [L: number, x: number][],
    make(L: number, x: number) {
      const V = x * (L - 2 * x) ** 2;
      const cs = [4, -4 * L, L * L, -V];
      const one = byTheorem(cs, x);
      const z = quadRoots(one.rest[0], one.rest[1], one.rest[2]);
      const half = L / 2;
      const third = L / 3;
      need(x > third && x < half, "높이의 조건에 맞지 않습니다.");
      const D = one.rest[1] ** 2 - 4 * one.rest[0] * one.rest[2];
      const [big, small] = z.list;
      const lowRoot = (-one.rest[1] - Math.sqrt(D)) / (2 * one.rest[0]);
      const f = Math.floor(lowRoot);
      need(f + 1 <= third, "작은 근이 높이의 조건으로 걸러지지 않습니다.");
      return {
        branch: Number.isInteger(third) ? "높이의 하한이 정수" : "높이의 하한이 분수",
        slots: [L, V],
        answer: `$${x}$`,
        steps: [
          `상자의 밑면은 한 변의 길이가 $(${L}-2x)\\,\\mathrm{cm}$인 정사각형이고 높이는 $x\\,\\mathrm{cm}$이므로, $0<x<${half}$이다. 또 높이가 밑면의 한 변의 길이보다 길므로 $x>${L}-2x$, 곧 $x>${fx(third)}$이다.`,
          `부피에서 $x(${L}-2x)^2=${V}$이고, 전개하여 정리하면 $${poly(cs)}=0$이다.`,
          one.text,
          `$${poly(one.rest)}=0$의 근은 $x=${big}$ 또는 $x=${small}$이다.`,
          `$${big}>${half}$이므로 앞의 근은 길이의 범위에 맞지 않고, $${f}<${small}<${f + 1}$이므로 뒤의 근은 $${fx(third)}$보다 작아 높이의 조건에 맞지 않는다. $x=${x}$는 $${fx(third)}<${x}<${half}$이므로 두 조건에 맞는다.`,
          `따라서 구하는 $x$의 값은 $${x}$이다.`,
        ],
      };
    },
    check([L, V]) {
      const side = Number(L);
      const f = minus(
        prodOf([E("x"), E(`${side}-2x`), E(`${side}-2x`)]),
        n(Number(V)),
      );
      // 길이의 범위와 «높이가 밑면의 한 변보다 길다»를 모두 만족하는 실근
      const good = reals(rootsOf(f)).filter(
        (z) => size(z) > side / 3 && size(z) < side / 2,
      );
      need(good.length === 1);
      return res(good[0], [f]);
    },
  }),
  spec({
    key: "rational-and-irrational-roots-of-non-monic-cubic",
    format: "서술형",
    difficulty: "심화하",
    title: "최고차항의 계수가 1이 아닌 삼차방정식의 유리수인 근과 무리수인 근",
    ability: "reasoning",
    plan: "정수인 근이 없음을 보고 상수항의 약수를 최고차항의 계수의 약수로 나눈 수를 대입하여 근을 찾고, 조립제법의 몫을 근의 공식으로 푼다.",
    why: "정수를 넣어서는 근이 나오지 않으므로 분수인 후보까지 넓혀야 하고, 남은 이차방정식의 근을 유리수와 무리수로 가려야 한다.",
    concepts: [1, 4],
    pre: [PRE.factorTheorem, PRE.synthetic, PRE.formula],
    prompt: `삼차방정식 $@=0$의 근 가운데 유리수인 것과 무리수인 것을 각각 모두 구하고, 그 과정을 서술하시오.`,
    args: [
      [2, 1, 1, 3],
      [3, 2, -1, 2],
      [2, -3, 2, 5],
      [3, -1, 1, 5],
      [2, 5, -2, 3],
    ] as [d: number, p: number, m: number, k: number][],
    make(d: number, p: number, m: number, k: number) {
      const quad = [1, -2 * m, m * m - k];
      const cs = mulc([d, -p], quad);
      const top = quad.map((c) => c * d);
      const r = fx(p / d);
      const surd = `\\sqrt{${k}}`;
      const plus = `${m}+${surd}`;
      const minusT = `${m}-${surd}`;
      const answer = `유리수인 근은 $x=${r}$, 무리수인 근은 $x=${plus}$ 또는 $x=${minusT}$`;
      const lead = p > 0 ? `x-${fx(p / d)}` : `x+${fx(-p / d)}`;
      return {
        branch: p > 0 ? "유리수인 근이 양수" : "유리수인 근이 음수",
        slots: [poly(cs)],
        answer,
        steps: [
          [
            `$P(x)=${poly(cs)}$라 하면 상수항의 약수인 정수를 넣어서는 $P(x)$가 $0$이 되지 않으므로, 상수항의 약수를 최고차항의 계수 $${d}$의 약수로 나눈 수 가운데에서 근을 찾는다. 조립제법으로 $P(x)$를 $${lead}$로 나누면 나머지가 $0$이고 몫이 $${poly(top)}$이므로 $x=${r}$는 근이다.`,
            `유리수인 근의 후보를 바르게 세웠으나 근이 되는 수를 찾지 못했다.`,
            `$${d}x${sgn(-p)}$로 직접 나누어도 된다.`,
            `최고차항의 계수로 나눈 후보를 빼고 정수만 대입하여 근이 없다고 했다.`,
          ],
          [
            `따라서 $P(x)=\\left(${lead}\\right)(${poly(top)})=(${d}x${sgn(-p)})(${poly(quad)})$이다.`,
            `몫을 구했으나 인수분해한 꼴을 바르게 정리하지 못했다.`,
            `계수를 비교하여 $P(x)=(${d}x${sgn(-p)})(x^2+ax+b)$의 $a$, $b$를 구해도 된다.`,
            `몫의 최고차항의 계수 $${d}$를 빠뜨렸다.`,
          ],
          [
            `$${poly(quad)}=0$에서 근의 공식으로 $x=${m}\\pm\\sqrt{${m * m}${sgn(-(m * m - k))}}$, 곧 $x=${plus}$ 또는 $x=${minusT}$이다.`,
            `근의 공식을 썼으나 두 근 가운데 하나만 바르게 구했다.`,
            `완전제곱식으로 고쳐 $(x${sgn(-m)})^2=${k}$에서 구해도 된다.`,
            `근의 공식에서 일차항의 계수의 부호를 바꾸지 않았다.`,
          ],
          `$x=${r}$는 유리수이고, $\\sqrt{${k}}$는 무리수이므로 $x=${plus}$, $x=${minusT}$는 무리수이다.`,
          `따라서 ${answer}이다.`,
        ],
      };
    },
    check([s]) {
      const roots = rootsOf(sideOf(s));
      need(reals(roots).length === 3);
      const ra = roots.filter(rational);
      const ir = ascending(roots.filter((z) => !rational(z))).reverse();
      need(ra.length === 1 && ir.length === 2);
      return res(
        `유리수인 근은 $x=${write(ra[0])}$, 무리수인 근은 $x=${write(ir[0])}$ 또는 $x=${write(ir[1])}$`,
        [eq("x", ra[0])],
        [sideOf(s)],
        ir,
      );
    },
  }),
  spec({
    key: "k-for-exactly-two-distinct-real-roots-of-cube-difference-equation",
    format: "서술형",
    difficulty: "심화하",
    title: "세제곱의 합이나 차가 든 방정식이 서로 다른 두 실근만 갖게 하는 상수",
    ability: "reasoning",
    plan: "좌변을 세제곱의 합이나 차의 공식으로 인수분해하여 공통인 일차식으로 묶고, 남은 이차방정식이 그 일차식의 근이 아닌 중근을 갖는 경우와 그 근을 근으로 갖는 경우로 나누어 상수를 구한다.",
    why: "공통인수를 드러내는 일에 더해, «서로 다른 실근이 둘뿐»이 되는 경우가 둘임을 가려 내고 경우마다 조건을 세워야 한다.",
    concepts: [2, 4],
    pre: [PRE.cubeFormula, PRE.commonPart, PRE.disc],
    prompt: `방정식 $x^3@=k@$가 서로 다른 두 실근만을 갖도록 하는 실수 $k$의 값을 모두 구하고, 그 과정을 서술하시오.`,
    args: [[2], [-3], [4], [-1], [5]] as [a: number][],
    make(a: number) {
      const [k1, k2] = [(3 * a * a) / 4, 3 * a * a];
      const Q = `${poly([1, a, a * a])}-k`;
      const answer = `$k=${fx(k1)}$ 또는 $k=${k2}$`;
      const half = fx(Math.abs(a) / 2);
      return {
        branch: a > 0 ? "세제곱의 차" : "세제곱의 합",
        slots: [sgn(-(a ** 3)), lin(a)],
        answer,
        steps: [
          [
            `좌변을 인수분해하면 $x^3${sgn(-(a ** 3))}=${lin(a)}(${poly([1, a, a * a])})$이다. 우변을 옮겨 공통인수로 묶으면 $${lin(a)}(${Q})=0$이므로 $x=${a}$는 근이고, 나머지 근은 $Q(x)=${Q}$라 할 때 $Q(x)=0$의 근이다.`,
            `공통인수로 묶었으나 $Q(x)$를 바르게 정리하지 못했다.`,
            `우변을 전개하여 삼차방정식으로 정리한 뒤 $x=${a}$를 넣어 인수정리를 써도 된다.`,
            `양변을 $${lin(a)}$로 나누어 $x=${a}$를 빠뜨렸다.`,
          ],
          [
            `$Q(x)=0$이 허근을 가지면 실근은 $x=${a}$ 하나뿐이고, $x=${a}$가 아닌 서로 다른 두 실근을 가지면 실근은 셋이다. 따라서 서로 다른 실근이 둘뿐인 것은 $Q(x)=0$이 $x=${a}$가 아닌 중근을 가질 때이거나, $x=${a}$와 그와 다른 실근을 근으로 가질 때의 두 경우뿐이다.`,
            `서로 다른 실근이 둘뿐인 경우를 나누었으나 두 경우 가운데 하나만 밝혔다.`,
            `$Q(x)=0$의 근이 허근, 중근, 서로 다른 두 실근인 경우마다 $x=${a}$와 겹치는지 따져 실근의 개수를 세어 경우를 정해도 된다.`,
            `$Q(x)=0$이 중근을 가지는 경우만 서로 다른 실근이 둘이 된다고 보았다.`,
          ],
          [
            `$Q(x)=0$이 중근을 가지면 판별식을 $D$라 할 때 $D=${a * a}-4(${a * a}-k)=4k-${3 * a * a}=0$이므로 $k=${fx(k1)}$이다. 이때 중근은 $x=${fx(-a / 2)}$로 $${a}$와 다르다.`,
            `중근을 가질 조건을 세웠으나 $k$의 값을 바르게 구하지 못했다.`,
            `$Q(x)=\\left(x${a > 0 ? "+" : "-"}${half}\\right)^2+${fx(k1)}-k$로 고쳐 중근을 가질 조건을 구해도 된다.`,
            `판별식을 $${a * a}-4(${a * a}+k)$로 써서 $k$의 부호를 잘못 정했다.`,
          ],
          [
            `$Q(${a})=0$이면 $${3 * a * a}-k=0$이므로 $k=${k2}$이다. 이때 $Q(x)=${poly([1, a, -2 * a * a])}=${linear([a, -2 * a])}$이므로 다른 근은 $x=${-2 * a}$로 $${a}$와 다르다.`,
            `$Q(${a})=0$인 경우를 세웠으나 다른 근이 $${a}$와 다른지 확인하지 못했다.`,
            `$Q(x)$를 조립제법으로 $${lin(a)}$로 나눈 나머지가 $0$일 조건으로 구해도 된다.`,
            `$x=${a}$가 $Q(x)=0$의 근인 경우를 빠뜨려 $k$의 값을 하나만 구했다.`,
          ],
          `따라서 구하는 $k$의 값은 ${answer}이다.`,
        ],
      };
    },
    check([c, right]) {
      const g = sideOf(right);
      const [a] = rootsOf(g);
      const A = whole(a);
      const cube = E(`x^3${c}`);
      // 실근의 개수가 바뀌는 k의 후보(검산 전용): x=ay, k=a^2t로 놓으면 y^3-ty+(t-1)=0이고,
      // 그 판별식 4t^3-27(t-1)^2이 0인 t에 a^2을 곱한다.
      const disc = minus(prodOf([n(4), E("x^3")]), prodOf([n(27), E("x-1"), E("x-1")]));
      const ks = distinct(reals(rootsOf(disc))).map((t) => prodOf([n(A * A), t])).filter((k) => {
        const f = minus(cube, prodOf([k, g]));
        return distinct(reals(rootsOf(f))).length === 2;
      });
      need(ks.length === 2);
      const [k1, k2] = ascending(ks);
      const Q = minus(sumOf([E("x^2"), prodOf([n(A), E("x")]), n(A * A)]), E("k"));
      return res(
        `$k=${write(k1)}$ 또는 $k=${write(k2)}$`,
        [Q],
        [eq("x", A)],
        [eq("k", k1)],
        [eq("k", k2)],
      );
    },
  }),
];
