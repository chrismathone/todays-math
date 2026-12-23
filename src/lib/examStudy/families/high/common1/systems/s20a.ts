/**
 * HC10220 미지수가 2개인 연립이차방정식(2) — 기본과 응용.
 *
 * 두 이차방정식 가운데 하나가 두 일차식의 곱으로 인수분해되는 것과, 두 이차방정식의 공통인 근을 다룬다.
 * 인수분해되는 식을 찾아 일차식 둘로 나누고, 각각을 다른 식에 대입하는 것이 첫 결정이다.
 * 원과 직선이라는 말, 이차부등식을 풀어야 하는 조건은 쓰지 않는다.
 */
import {
  E,
  coef,
  eq,
  minus,
  need,
  plus,
  put,
  q,
  rat,
  res,
  solve,
  times,
  val,
  type Sum,
} from "../../check";
import { isReal, quadRoots } from "../equations/check";
import { spec, type HighSpec } from "../../spec";
import {
  express,
  factors,
  onLine,
  pairsText,
  real,
  side,
  size,
  solveSystem,
  tex,
} from "./check";
import {
  SYSTEM,
  asFrac,
  factorT,
  ft,
  linT,
  pts,
  putX,
  quadIn,
  rootsOf,
  rootsT,
  settle,
  slips,
  times1,
  wrap,
  wrapT,
  xy,
} from "./kit";
import { FACTOR, SUBST, close, realPairs } from "./s19a";

/** 이차방정식의 근을 구하는 중학교 개념(인수분해를 이용한 풀이) */
export const ROOTS = FACTOR;

/** 일차식 하나를 x에 대하여, 안 되면 y에 대하여 푼 것 */
export function solvedLine(l: Sum): ["x" | "y", Sum] {
  return coef(l, "x", 1).size ? express(l, "x") : express(l, "y");
}
/** 분모가 12 이하인 유리수의 양의 제곱근. 없으면 NaN */
export function rootQ(v: number): number {
  if (!(v > 0)) return NaN;
  for (let d = 1; d <= 12; d++) {
    const top = Math.round(Math.sqrt(v * d * d));
    if (close(top * top, v * d * d)) return top / d;
  }
  return NaN;
}
/** `x-ay` 꼴 */
export const lf = (a: number) =>
  a ? `x${a > 0 ? "-" : "+"}${times1(Math.abs(a), "y")}` : "x";
/** `(x-ay)(x-by)` 를 전개한 계수 */
export const homo = (a: number, b: number) => [1, -(a + b), a * b, 0, 0, 0];
/** 동차식 g0x^2+g1xy+g2y^2 에 x=ay 를 넣은 y^2 의 계수 */
export const kOf = (g: readonly number[], a: number) =>
  g[0] * a * a + g[1] * a + g[2];
/** `x=ay` */
export const lineT = (a: number) => `x=${times1(a, "y")}`;
/** 동차식에 x=ay 를 넣고 정리한 글 `$(2y)^2+…=8$이고, 정리하면 $8y^2=8$, 곧 $y^2=1$` */
export function intoHomo(g: readonly number[], a: number, c: number) {
  const K = kOf(g, a);
  // x=y 이면 괄호 없이 y^2 으로 적는다.
  const put1 =
    a === 1
      ? g
          .map((v, i) => (v ? `${i && v > 0 ? "+" : v < 0 ? "-" : ""}${times1(Math.abs(v), "y^2")}` : ""))
          .join("")
      : putX([...g, 0, 0, 0], times1(a, "y"));
  // 정리한 식의 y^2의 계수가 1이면 나눌 것이 없으므로 «곧»으로 같은 식을 되풀이하지 않는다.
  return K === 1
    ? `$${put1}=${c}$이고, 정리하면 $y^2=${c}$`
    : `$${put1}=${c}$이고, 정리하면 $${times1(K, "y^2")}=${c}$, 곧 $y^2=${ft(c / K)}$`;
}
/** 두 정수의 최대공약수에 첫 수의 부호를 붙인 것. 묶어 낼 공통인수 */
export function common(a: number, b: number): number {
  let [u, v] = [Math.abs(a), Math.abs(b)];
  while (v) [u, v] = [v, u % v];
  return a < 0 ? -u : u;
}
/** ±t 의 글 */
export const plusMinus = (letter: string, t: number) =>
  `$${letter}=${ft(t)}$ 또는 $${letter}=${ft(-t)}$`;

export const basics20: readonly HighSpec[] = [
  /* ── 기본 ── */
  spec({
    key: "positive-pair-of-homogeneous-factor",
    format: "객관식",
    difficulty: "기본",
    title: "인수분해되는 이차식으로 나누어 구한 양수인 해",
    ability: "calculation",
    plan: "상수항이 없는 이차식을 두 일차식의 곱으로 인수분해하여 x를 y의 식으로 나타내고, 부호가 맞는 경우만 다른 식에 대입한다.",
    why: "인수분해한 두 경우 가운데 x, y가 같은 부호인 경우만 대입하면 된다.",
    concepts: [1],
    pre: [FACTOR, SUBST],
    prompt: `연립방정식 $${SYSTEM}$의 해 가운데 $x$, $y$가 모두 양수인 해를 $x=\\alpha$, $y=\\beta$라 할 때, $\\alpha+\\beta$의 값은?`,
    args: [
      [2, -1, [1, 1, 2], 2, 0],
      [3, -1, [2, -1, 1], 2, 0],
      [4, -1, [2, -2, 3], 2, 0],
      [2, -3, [2, -2, -3], 4, 4],
      [2, -1, [1, 0, -2], 3, 3],
    ] as [a: number, b: number, g: number[], t: number, under: number][],
    make(a: number, b: number, g: number[], t: number, under: number) {
      const K = kOf(g, a);
      const c = K * t * t;
      const s = rootQ(c / kOf(g, b));
      const flip = rootQ(c / kOf(g, -b));
      const noXY = g[1] ? rootQ(c / (g[0] * a * a + g[2])) : NaN;
      const ans = (a + 1) * t;
      const other =
        c / kOf(g, b) > 0
          ? `$${lineT(b)}$이면 $x$와 $y$의 부호가 서로 다르므로 $x$, $y$가 모두 양수인 해가 아니다.`
          : `$${lineT(b)}$를 둘째 식에 대입하면 ${intoHomo(g, b, c)}이므로 실수인 $y$가 없다.`;
      return {
        branch: c / kOf(g, b) > 0 ? "다른 경우의 해는 부호가 다름" : "다른 경우는 실수인 해가 없음",
        slots: [`${xy(homo(a, b))}=0`, `${xy(g)}=${c}`],
        answer: `$${ans}$`,
        steps: [
          `첫째 식의 좌변을 인수분해하면 $(${lf(a)})(${lf(b)})=0$이므로 $${lineT(a)}$ 또는 $${lineT(b)}$이다.`,
          other,
          `$${lineT(a)}$를 둘째 식에 대입하면 ${intoHomo(g, a, c)}이므로 ${plusMinus("y", t)}이다. $y$가 양수이므로 $y=${t}$이고, 이때 $x=${a * t}$이다.`,
          `따라서 $\\alpha=${a * t}$, $\\beta=${t}$이고 $\\alpha+\\beta=${a * t}+${t}=${ans}$이다.`,
        ],
        wrong: slips(
          ans,
          [
            [(b + 1) * s, `$${lineT(b)}$에서 얻은 해 가운데 $y$가 양수인 것을 골랐다.`],
            [a * t, "$\\alpha$의 값만 답했다."],
            [t, "$\\beta$의 값만 답했다."],
            [(1 - b) * flip, `인수분해할 때 부호를 바꾸어 $${lineT(-b)}$를 대입했다.`],
            [(a + 1) * t * t, "$y^2$의 값을 $y$의 값으로 썼다."],
            [-(a + 1) * t, `$y$가 양수라는 조건을 쓰지 않고 $y=${-t}$인 해를 골랐다.`],
            [(a + 1) * rootQ(c), "둘째 식에 대입한 뒤 $y^2$의 계수로 나누지 않았다."],
            [t + t / a, `$x$의 값을 구할 때 $${lineT(a)}$를 $y=${times1(a, "x")}$로 잘못 보았다.`],
            [(a + 1) * noXY, "둘째 식에 대입할 때 $xy$항을 빠뜨렸다."],
            [a * t * t, "$\\alpha+\\beta$ 대신 $\\alpha\\beta$의 값을 구했다."],
            [
              (a + 1) * rootQ(c / (g[0] * a + g[1] * a + g[2])),
              `둘째 식에 대입할 때 $(${times1(a, "y")})^2$을 $${times1(a, "y^2")}$으로 계산했다.`,
            ],
            // 두 양수의 합이므로 0 이하인 값은 풀지 않고 지워진다. 보기에 넣지 않는다.
          ].filter(([v]) => !((v as number) <= 0)) as [number, string][],
          under,
          asFrac,
        ),
      };
    },
    check([f, g]) {
      const pos = realPairs(side(f), side(g)).filter(
        ([x, y]) => size(x) > 0 && size(y) > 0,
      );
      need(pos.length === 1, "x, y가 모두 양수인 해가 하나가 아닙니다.");
      const [[x, y]] = pos;
      return res(plus(x, y), [eq("\\alpha", x), eq("\\beta", y)]);
    },
  }),
  spec({
    key: "product-xy-from-perfect-square",
    format: "객관식",
    difficulty: "기본",
    title: "완전제곱식이 되는 이차식에서 정해지는 xy의 값",
    ability: "understanding",
    plan: "완전제곱식에서 x를 y의 식으로 나타내 다른 식에 대입하고, y의 두 값에서 xy의 값이 같음을 확인한다.",
    why: "완전제곱식이 0이면 일차식 하나가 0이므로 대입은 한 번이다.",
    concepts: [1],
    pre: [FACTOR, SUBST],
    prompt: `연립방정식 $${SYSTEM}$의 해를 $x=\\alpha$, $y=\\beta$라 할 때, $\\alpha\\beta$의 값은?`,
    args: [
      [2, [1, -1, 3], 20, 2],
      [-3, [1, 2, 2], 15, 1],
      [3, [1, -3, 2], 8, 4],
      [-2, [2, 1, 1], 14, 0],
      [-1, [1, -3, 1], 10, 4],
    ] as [a: number, g: number[], c: number, under: number][],
    make(a: number, g: number[], c: number, under: number) {
      const K = kOf(g, a);
      const y2 = c / K;
      need(y2 > 0, "실수인 해가 없습니다.");
      const ans = a * y2;
      const t = Math.sqrt(y2);
      const yT = Number.isInteger(t) ? `${t}` : `\\sqrt{${ft(y2)}}`;
      const xT = (sign: number) =>
        Number.isInteger(t) ? `${sign * a * t}` : `${times1(sign * a, `\\sqrt{${ft(y2)}}`)}`;
      const flipK = kOf(g, -a);
      return {
        branch: a > 0 ? "x와 y가 같은 부호" : "x와 y가 다른 부호",
        slots: [`${xy([1, -2 * a, a * a, 0, 0, 0])}=0`, `${xy(g)}=${c}`],
        answer: `$${ans}$`,
        steps: [
          `첫째 식의 좌변은 $(${lf(a)})^2$이므로 $${lineT(a)}$이다.`,
          `이것을 둘째 식에 대입하면 ${intoHomo(g, a, c)}이므로 $y=${yT}$ 또는 $y=-${yT}$이다.`,
          `$y=${yT}$이면 $x=${xT(1)}$이고, $y=-${yT}$이면 $x=${xT(-1)}$이다. 두 해에서 모두 $\\alpha\\beta=${times1(a, "\\beta^2")}=${Math.abs(a) === 1 ? "" : `${a}\\times ${ft(y2)}=`}${ans}$이다.`,
          `따라서 $\\alpha\\beta=${ans}$이다.`,
        ],
        wrong: slips(
          ans,
          [
            [y2, `$\\alpha\\beta=${times1(a, "\\beta^2")}$에서 $${a}$를 곱하지 않았다.`],
            [flipK && (-a * c) / flipK > 0 ? (-a * c) / flipK : NaN, `완전제곱식을 $(${lf(-a)})^2$으로 보아 $${lineT(-a)}$를 대입했다.`],
            [g[1] ? (a * c) / (g[0] * a * a + g[2]) : NaN, "둘째 식에 대입할 때 $xy$항을 빠뜨렸다."],
            [2 * ans, "두 해에서 얻은 $\\alpha\\beta$의 값을 더했다."],
            [a * c, "둘째 식에 대입한 뒤 $y^2$의 계수로 나누지 않았다."],
            [a * a * y2, "$\\alpha\\beta$ 대신 $\\alpha^2$의 값을 구했다."],
            [-ans, `$\\alpha=${times1(a, "\\beta")}$를 곱할 때 부호를 바꾸어 $\\alpha\\beta=${times1(-a, "\\beta^2")}$로 계산했다.`],
            [
              Number.isInteger(t) ? a * t : NaN,
              `$\\alpha=${times1(a, "\\beta")}$에 $\\beta$를 곱하지 않고 $\\beta=${t}$인 해의 $\\alpha$의 값을 답으로 했다.`,
            ],
          ],
          under,
          asFrac,
        ),
      };
    },
    check([f, g]) {
      const pairs = realPairs(side(f), side(g));
      need(pairs.length === 2, "실수인 해가 두 쌍이 아닙니다.");
      const products = pairs.map(([x, y]) => times(x, y));
      need(close(size(products[0]), size(products[1])), "두 해의 xy가 다릅니다.");
      const [x, y] = pairs[0];
      return res(products[0], [eq("y^2", times(y, y)), eq("\\alpha\\beta", times(x, y))]);
    },
  }),
  spec({
    key: "extreme-sum-from-grouped-factors",
    format: "단답형",
    difficulty: "기본",
    title: "묶어서 인수분해되는 식이 있는 연립방정식의 해",
    ability: "calculation",
    plan: "공통인수로 묶어 두 일차식의 곱으로 나타내고, x의 값이나 y의 값이 정해지는 두 경우를 각각 다른 식에 넣는다.",
    why: "인수분해한 두 경우마다 한 문자의 값이 정해지므로 다른 식에서 나머지 문자를 구하면 된다.",
    concepts: [1],
    pre: [FACTOR, SUBST],
    // 운영의 교과서 문항과 문장 뼈대가 같아(compare-live sameWording) 묻는 말을 바꿨다.
    prompt: [
      `연립방정식 $${SYSTEM}$의 해 $(x, y)$마다 $x+y$의 값을 구할 때, 그 가운데 가장 큰 값을 구하시오.`,
      `연립방정식 $${SYSTEM}$의 해 $(x, y)$마다 $x+y$의 값을 구할 때, 그 가운데 가장 작은 값을 구하시오.`,
    ],
    args: [
      [1, 5, 50, 0],
      [4, 1, 65, 1],
      [6, 6, 100, 0],
      [3, 7, 130, 1],
      [2, -2, 29, 0],
    ] as [p: number, q: number, r: number, form: number][],
    make(p: number, q: number, r: number, form: number) {
      need(p * p + q * q !== r, "두 경우에 같은 해가 있습니다.");
      const [yv, xv] = [Math.sqrt(r - p * p), Math.sqrt(r - q * q)];
      need(Number.isInteger(yv) && Number.isInteger(xv), "제곱근이 정수가 아닙니다.");
      const list: [number, number][] = [
        [p, yv],
        [p, -yv],
        [xv, q],
        [-xv, q],
      ];
      const sums = list.map(([x, y]) => x + y);
      const ans = form ? Math.min(...sums) : Math.max(...sums);
      return {
        branch: q === p ? "두 수가 같음" : "두 수가 다름",
        form,
        slots: [`${xy([0, 1, 0, -q, -p, p * q])}=0`, `x^2+y^2=${r}`],
        answer: `$${ans}$`,
        steps: [
          `첫째 식의 좌변을 인수분해하면 $(${linT(1, -p)})(${linT(1, -q, "y")})=0$이므로 $x=${p}$ 또는 $y=${q}$이다.`,
          `$x=${p}$이면 둘째 식에서 $${p * p}+y^2=${r}$, $y^2=${r - p * p}$이므로 ${plusMinus("y", yv)}이다.`,
          `$y=${q}$이면 둘째 식에서 $x^2+${q * q}=${r}$, $x^2=${r - q * q}$이므로 ${plusMinus("x", xv)}이다.`,
          `따라서 해는 ${pts(list)}이고, $x+y$의 값은 ${sums.map((v) => `$${v}$`).join(", ")}이므로 그 가운데 가장 ${form ? "작은" : "큰"} 값은 $${ans}$이다.`,
        ],
      };
    },
    check([f, g], form) {
      const pairs = realPairs(side(f), side(g));
      need(pairs.length === 4, "해가 네 쌍이 아닙니다.");
      const sums = pairs.map(([x, y]) => plus(x, y));
      const pick = sums.reduce((m, s) =>
        (form ? size(s) < size(m) : size(s) > size(m)) ? s : m,
      );
      return res(pick, [...sums]);
    },
  }),
  spec({
    key: "constant-from-common-root",
    format: "단답형",
    difficulty: "기본",
    title: "공통인 근을 갖는 두 이차방정식의 상수",
    ability: "understanding",
    plan: "공통인 근을 문자로 놓고 두 방정식에 넣은 뒤, 상수를 소거하여 근에 대한 방정식을 얻는다.",
    why: "상수를 없애면 근에 대한 방정식이 인수분해되고, 상수가 0이 아니라는 조건으로 근을 고른다.",
    concepts: [3],
    pre: [FACTOR, SUBST],
    prompt: `두 이차방정식 $@=0$, $@=0$이 공통인 근을 가질 때, 상수 $k$의 값을 구하시오. (단, $k\\ne 0$)`,
    args: [
      [-3, -5, 2],
      [1, 5, 3],
      [-2, 1, -2],
      [4, 2, 3],
      [-1, 4, -1],
    ] as [b: number, d: number, m: number][],
    make(b: number, d: number, m: number) {
      const alpha = (d - m * b) / (m - 1);
      need(alpha !== 0, "공통인 근이 0입니다.");
      const k = -alpha * alpha - b * alpha;
      need(k !== 0, "k가 0입니다.");
      const one = `x^2${b ? `${b > 0 ? "+" : "-"}${times1(Math.abs(b), "x")}` : ""}+k`;
      const two = `x^2${d ? `${d > 0 ? "+" : "-"}${times1(Math.abs(d), "x")}` : ""}${m > 0 ? "+" : "-"}${times1(Math.abs(m), "k")}`;
      const at = (s: string) => s.replaceAll("x", "\\alpha");
      // 첫째 식의 m배에서 둘째 식을 뺀다. m=-1이면 두 식을 더한 것(부호가 반대)으로 적는다.
      const lead = m === -1 ? 2 : m - 1;
      const mid = m === -1 ? b + d : m * b - d;
      return {
        branch: Number.isInteger(alpha) ? "공통인 근이 정수" : "공통인 근이 분수",
        slots: [one, two],
        answer: asFrac(k),
        steps: [
          `공통인 근을 $\\alpha$라 하면 $${at(one)}=0$, $${at(two)}=0$이다.`,
          `${m === -1 ? "두 식을 더하면" : `첫째 식의 양변에 $${m}$을 곱한 식에서 둘째 식을 빼면`} $${times1(lead, "\\alpha^2")}${mid ? `${mid > 0 ? "+" : "-"}${times1(Math.abs(mid), "\\alpha")}` : ""}=0$, 곧 $${times1(common(lead, mid), "\\alpha")}(${linT(lead / common(lead, mid), mid / common(lead, mid), "\\alpha")})=0$이므로 $\\alpha=0$ 또는 $\\alpha=${ft(alpha)}$이다.`,
          `$\\alpha=0$이면 첫째 식에서 $k=0$이 되어 조건에 맞지 않는다. 따라서 $\\alpha=${ft(alpha)}$이고, 첫째 식에서 $k=-\\alpha^2${b ? `${b > 0 ? "-" : "+"}${times1(Math.abs(b), "\\alpha")}` : ""}=${ft(k)}$이다.`,
        ],
      };
    },
    check([a, b]) {
      const K = E("y");
      const f = put(side(`${a}=0`), "k", K);
      const g = put(side(`${b}=0`), "k", K);
      const pairs = solveSystem(f, g).filter(([, k]) => !close(size(k), 0));
      need(pairs.length === 1, "0이 아닌 k가 하나가 아닙니다.");
      const [[x, k]] = pairs;
      return res(k, [eq("\\alpha", x)]);
    },
  }),
  spec({
    key: "three-pairs-from-grouped-factors",
    format: "서술형",
    difficulty: "기본",
    title: "묶어서 인수분해한 두 경우에서 얻는 세 쌍의 해",
    ability: "calculation",
    plan: "첫째 식을 두 일차식의 곱으로 나타내고, x의 값이 정해지는 경우와 y의 값이 정해지는 경우를 각각 둘째 식에 넣는다.",
    why: "한 경우는 일차방정식, 다른 경우는 이차방정식이 되어 해가 모두 세 쌍이다.",
    concepts: [1],
    pre: [FACTOR, SUBST],
    // HC10219 의 «해를 모두 구하시오» 발문과 뼈대가 겹치지 않게 순서쌍으로 묻는다.
    prompt: `연립방정식 $${SYSTEM}$의 해가 되는 순서쌍 $(x, y)$를 모두 구하시오. 그 과정을 서술하시오.`,
    args: [
      [2, -1, 6],
      [-3, 1, 12],
      [1, -2, 8],
      [-3, 3, 10],
      [1, -3, 4],
    ] as [p: number, q: number, s: number][],
    make(p: number, q: number, s: number) {
      need(p * p + p * q !== s, "두 경우에 같은 해가 있습니다.");
      const yp = (s - p * p) / p;
      const cs = [1, q, -s];
      const [[n1, d1], [n2, d2]] = rootsOf(cs);
      const [r1, r2] = [n1 / d1, n2 / d2];
      const list: [number, number][] = [
        [p, yp],
        [r1, q],
        [r2, q],
      ];
      const pair = pts(list.map(([x, y]) => [ft(x), ft(y)]));
      return {
        branch: Number.isInteger(yp) ? "x가 정해지는 경우의 y가 정수" : "x가 정해지는 경우의 y가 분수",
        slots: [`${xy([0, 1, 0, -q, -p, p * q])}=0`, `x^2+xy=${s}`],
        answer: pair,
        steps: [
          "첫째 식은 상수항이 있지만 공통인수로 묶으면 인수분해된다. 인수분해하여 얻은 두 경우를 각각 둘째 식에 넣는다.",
          [
            `첫째 식의 좌변을 인수분해하면 $(${linT(1, -p)})(${linT(1, -q, "y")})=0$이므로 $x=${p}$ 또는 $y=${q}$이다.`,
            "좌변을 묶었으나 두 일차식의 곱으로 나타내지 못했다.",
            `$x(${linT(1, -q, "y")})${p > 0 ? "-" : "+"}${times1(Math.abs(p), `(${linT(1, -q, "y")})`)}=0$처럼 $y$의 일차식으로 묶어도 같은 두 경우를 얻는다.`,
            `인수분해할 때 부호를 잘못 넣어 $x=${-p}$ 또는 $y=${-q}$로 나누었다.`,
          ],
          [
            `$x=${p}$이면 둘째 식에서 $${p * p}${p > 0 ? "+" : "-"}${times1(Math.abs(p), "y")}=${s}$이므로 $y=${ft(yp)}$이다.`,
            "$x$의 값을 넣었으나 $y$에 대한 일차방정식을 바르게 풀지 못했다.",
            `둘째 식을 $x(x+y)=${s}$로 보고 $x+y=${ft(s / p)}$를 먼저 구해도 된다.`,
            `$x=${p}$을 넣을 때 $x^2$항을 빠뜨려 $y=${ft(s / p)}$를 얻었다.`,
          ],
          [
            `$y=${q}$이면 둘째 식에서 $${quadIn([1, q, -s])}=0$이고, 좌변을 인수분해하면 $${factorT(cs)}=0$이므로 ${rootsT(cs)}이다.`,
            "이차방정식을 세웠으나 두 근 가운데 하나만 바르게 구했다.",
            "근의 공식으로 $x$의 값을 구해도 된다.",
            "인수분해한 뒤 근의 부호를 바꾸지 않아 둘째 식을 만족시키지 않는 해를 얻었다.",
          ],
          `따라서 연립방정식의 해는 ${pair}이다.`,
        ],
      };
    },
    check([a, b]) {
      const [f, g] = [side(a), side(b)];
      const split = factors(f);
      need(!!split, "첫째 식이 인수분해되지 않습니다.");
      const lines = split!.map(solvedLine);
      const parts = split!.map((l) => real(onLine(l, g)));
      const pairs = realPairs(f, g);
      need(pairs.length === 3, "해가 세 쌍이 아닙니다.");
      const xLine = lines.findIndex(([v]) => v === "x");
      need(xLine >= 0, "x의 값이 정해지는 경우가 없습니다.");
      return res(
        pairsText(pairs),
        lines.map(([v, s]) => eq(v, s)),
        parts[xLine].map(([, y]) => eq("y", y)),
        parts[1 - xLine].map(([x]) => eq("x", x)),
      );
    },
  }),
  spec({
    key: "real-pairs-when-one-case-fails",
    format: "서술형",
    difficulty: "기본",
    title: "인수분해한 한 경우에서만 실수인 해가 나오는 연립방정식",
    ability: "reasoning",
    plan: "인수분해한 두 경우를 각각 둘째 식에 대입하고, y^2이 음수가 되는 경우는 실수인 해가 없다고 밝힌다.",
    why: "두 경우를 모두 조사해야 실수인 해를 빠짐없이 모을 수 있다.",
    concepts: [1, 2],
    pre: [FACTOR, SUBST],
    prompt: `연립방정식 $${SYSTEM}$에서 $x$, $y$가 모두 실수인 해를 모두 구하시오. 그 과정을 서술하시오.`,
    args: [
      [4, -1, [1, 1, -1], 1],
      [5, 1, [1, 0, -2], 1],
      [-5, -2, [1, 2, -1], 1],
      [2, -2, [1, 2, -1], 2],
      [-2, 3, [1, 2, -1], 2],
    ] as [a: number, b: number, g: number[], t: number][],
    make(a: number, b: number, g: number[], t: number) {
      const [K1, K2] = [kOf(g, a), kOf(g, b)];
      const c = K1 * t * t;
      need(c / K2 < 0, "다른 경우에도 실수인 해가 있습니다.");
      const list: [number, number][] = [
        [a * t, t],
        [-a * t, -t],
      ];
      const pair = pts(list);
      return {
        branch: a > 0 ? "실수인 해의 x, y가 같은 부호" : "실수인 해의 x, y가 다른 부호",
        slots: [`${xy(homo(a, b))}=0`, `${xy(g)}=${c}`],
        answer: pair,
        steps: [
          "첫째 식은 모든 항이 $x$, $y$에 대한 이차항이고 좌변이 인수분해되므로 $x$를 $y$의 식으로 나타내고, 두 경우를 각각 둘째 식에 대입한다.",
          [
            `첫째 식의 좌변을 인수분해하면 $(${lf(a)})(${lf(b)})=0$이므로 $${lineT(a)}$ 또는 $${lineT(b)}$이다.`,
            "인수분해하였으나 두 경우로 나누어 나타내지 못했다.",
            "첫째 식을 $x$에 대한 이차방정식으로 보고 근의 공식으로 풀어도 같은 두 경우를 얻는다.",
            a === -b
              ? `$x^2=${a * a}y^2$에서 제곱근을 구하지 않고 $${lineT(a * a)}$ 또는 $${lineT(-a * a)}$로 나누었다.`
              : `인수분해할 때 부호를 잘못 넣어 $${lineT(-a)}$ 또는 $${lineT(-b)}$로 나누었다.`,
          ],
          [
            `$${lineT(a)}$를 둘째 식에 대입하면 ${intoHomo(g, a, c)}이므로 ${plusMinus("y", t)}이다. $y=${t}$이면 $x=${a * t}$이고, $y=${-t}$이면 $x=${-a * t}$이다.`,
            "$y$의 두 값은 구했으나 그에 맞는 $x$의 값을 하나만 구했다.",
            `둘째 식에 $y=${Math.abs(a) === 1 ? times1(a, "x") : `${a < 0 ? "-" : ""}\\dfrac{x}{${Math.abs(a)}}`}$를 넣어 $x$의 값을 먼저 구해도 된다.`,
            "$y^2$의 값에서 양수인 $y$만 구하여 해를 하나만 적었다.",
          ],
          [
            `$${lineT(b)}$를 둘째 식에 대입하면 ${intoHomo(g, b, c)}이다. 실수의 제곱은 음수가 될 수 없으므로 이 경우에는 실수인 해가 없다.`,
            "대입하여 $y^2$의 값을 구했으나 실수인 해가 없다는 결론을 내리지 못했다.",
            "이 경우의 $y$에 대한 이차방정식의 판별식이 음수임을 보여도 된다.",
            "$y^2$이 음수인데도 제곱근을 구해 실수인 해로 적었다.",
          ],
          `따라서 $x$, $y$가 모두 실수인 해는 ${pair}이다.`,
        ],
      };
    },
    check([a, b]) {
      const [f, g] = [side(a), side(b)];
      const split = factors(f);
      need(!!split, "첫째 식이 인수분해되지 않습니다.");
      const lines = split!.map(solvedLine);
      const pairs = realPairs(f, g);
      need(pairs.length === 2, "실수인 해가 두 쌍이 아닙니다.");
      const dead = split!.find((l) => !real(onLine(l, g)).length);
      need(!!dead, "실수인 해가 없는 경우가 없습니다.");
      const [, value] = solvedLine(dead!);
      const y2 = put(g, "x", value);
      // g 에 x=by 를 넣으면 K y^2 - c 꼴이다.
      const k2 = coef(y2, "y", 2);
      const c0 = coef(y2, "y", 0);
      return res(
        pairsText(pairs),
        lines.map(([v, s]) => eq(v, s)),
        pairs.map(([, y]) => eq("y", y)),
        [eq("y^2", val(c0).div(val(k2)).mul(q(-1)))],
      );
    },
  }),
];

/** `x^2-2xy+y^2=d^2` 의 두 갈래 x=y+e 에서 y 에 대한 이차식의 계수 */
const shiftedY = (g: readonly number[], e: number, c: number) => [
  g[0] + g[1] + g[2],
  2 * g[0] * e + g[1] * e,
  g[0] * e * e - c,
];
/** `x+ky` 꼴의 글. k=0 이면 x */
const plusK = (k: number, body = "x") =>
  `${body}${k ? `${k > 0 ? "+" : "-"}${Math.abs(k)}` : ""}`;

export const applied20: readonly HighSpec[] = [
  /* ── 응용 ── */
  spec({
    key: "constants-from-roots-of-known-equation",
    format: "객관식",
    difficulty: "응용",
    title: "한 방정식의 근이 공통인 근이 되게 하는 상수",
    ability: "calculation",
    plan: "상수가 없는 방정식을 먼저 풀고, 그 두 근을 각각 다른 방정식에 넣어 상수를 구한다.",
    why: "공통인 근은 상수가 없는 방정식의 두 근 가운데 하나이므로 두 경우를 모두 넣어 보면 된다.",
    concepts: [3],
    pre: [FACTOR, SUBST],
    prompt: `두 이차방정식 $@=0$, $@=0$이 공통인 근을 갖도록 하는 모든 상수 $k$의 값의 합은?`,
    args: [
      [1, 2, -6, 2],
      [1, 3, 6, 0],
      [-1, 2, -8, 3],
      [-3, 1, -12, 0],
      [-2, 3, -3, 4],
    ] as [r1: number, r2: number, j: number, under: number][],
    make(r1: number, r2: number, j: number, under: number) {
      const kOfRoot = (r: number, jj = j) => -(r * r + jj) / r;
      const [k1, k2] = [kOfRoot(r1), kOfRoot(r2)];
      need(!close(k1, k2), "두 근에서 같은 k가 나옵니다.");
      const ans = k1 + k2;
      const first = [1, -(r1 + r2), r1 * r2] as [number, number, number];
      const at = (r: number, k: number) =>
        `$x=${r}$이 둘째 방정식의 근이면 $${r * r}${r < 0 ? "-" : "+"}${times1(Math.abs(r), "k")}${j > 0 ? "+" : "-"}${Math.abs(j)}=0$이므로 $k=${ft(k)}$이다.`;
      return {
        branch: Number.isInteger(ans) ? "합이 정수" : "합이 분수",
        slots: [quadIn(first), `x^2+kx${j > 0 ? "+" : "-"}${Math.abs(j)}`],
        answer: asFrac(ans),
        steps: [
          `첫째 방정식의 좌변을 인수분해하면 $${factorT(first)}=0$이므로 $x=${r1}$ 또는 $x=${r2}$이다. 공통인 근은 이 두 수 가운데 하나이다.`,
          at(r1, k1),
          at(r2, k2),
          `따라서 모든 $k$의 값의 합은 $${ft(k1)}+${wrapT(ft(k2))}=${ft(ans)}$이다.`,
        ],
        wrong: slips(
          ans,
          [
            [k1, `공통인 근을 $x=${r1}$인 경우만 생각했다.`],
            [k2, `공통인 근을 $x=${r2}$인 경우만 생각했다.`],
            [-ans, "$k$에 대하여 풀 때 이항하면서 부호를 바꾸지 않았다."],
            [k1 * k2, "두 $k$의 값을 곱했다."],
            [kOfRoot(r1, -j) + kOfRoot(r2, -j), "둘째 방정식의 상수항의 부호를 반대로 넣었다."],
            [-(r1 + r2), "공통인 근을 구하지 않고 두 방정식의 $x$의 계수를 같게 놓았다."],
          ],
          under,
          asFrac,
        ),
      };
    },
    check([a, b]) {
      const f = side(`${a}=0`);
      const g = put(side(`${b}=0`), "k", E("y"));
      const pairs = solveSystem(f, g);
      need(pairs.length === 2, "k의 값이 둘이 아닙니다.");
      return res(plus(pairs[0][1], pairs[1][1]), [
        ...pairs.map(([, k]) => eq("k", k)),
      ]);
    },
  }),
  spec({
    key: "gap-of-pair-from-difference-and-sum-factors",
    format: "객관식",
    difficulty: "응용",
    title: "x-y와 x+y의 인수로 나누어지는 연립방정식",
    ability: "understanding",
    plan: "첫째 식을 x-y로 묶어 x=y인 경우와 x+y가 정해지는 경우로 나누고, 조건에 맞는 경우만 둘째 식과 함께 푼다.",
    why: "x=y인 경우에는 x<y인 해가 없으므로 x+y가 정해지는 경우만 풀면 된다.",
    concepts: [1],
    pre: [FACTOR, SUBST],
    prompt: `연립방정식 $${SYSTEM}$의 해 가운데 $x<y$인 해를 $x=\\alpha$, $y=\\beta$라 할 때, $\\beta-\\alpha$의 값은?`,
    args: [
      [5, 6, 0],
      [1, -6, 3],
      [-2, -8, 0],
      [7, 10, 1],
      [10, -24, 4],
    ] as [k: number, m: number, under: number][],
    make(k: number, m: number, under: number) {
      const D = k * k - 4 * m;
      const r = Math.sqrt(D);
      need(Number.isInteger(r) && r > 0, "두 근이 정수가 아닙니다.");
      const [t1, t2] = [(k - r) / 2, (k + r) / 2];
      const ans = t2 - t1;
      const cs = [1, -k, m];
      return {
        branch: m > 0 ? "x=y인 경우에도 실수인 해가 있음" : "x=y인 경우에는 실수인 해가 없음",
        slots: [`${xy([1, 0, -1, -k, k, 0])}=0`, `xy=${m}`],
        answer: `$${ans}$`,
        steps: [
          `첫째 식의 좌변을 $(x-y)(x+y)${k > 0 ? "-" : "+"}${times1(Math.abs(k), "(x-y)")}$로 묶어 인수분해하면 $(x-y)(${plusK(-k, "x+y")})=0$이므로 $x=y$ 또는 $x+y=${k}$이다.`,
          "$x=y$이면 $x<y$가 될 수 없으므로 이 경우의 해는 조건에 맞지 않는다.",
          `$x+y=${k}$이면 $y=${linT(-1, k)}$를 둘째 식에 대입하여 정리하면 $${quadIn(cs as [number, number, number])}=0$이고, $${factorT(cs)}=0$이므로 $x=${t1}$ 또는 $x=${t2}$이다. 이때 해는 $(${t1}, ${t2})$, $(${t2}, ${t1})$이고, $x<y$인 해는 $(${t1}, ${t2})$이다.`,
          `따라서 $\\alpha=${t1}$, $\\beta=${t2}$이고 $\\beta-\\alpha=${t2}-${wrap(t1)}=${ans}$이다.`,
        ],
        wrong: slips(
          ans,
          [
            [-ans, "$x>y$인 해를 골랐다."],
            [t1, "$\\alpha$의 값만 답했다."],
            [t2, "$\\beta$의 값만 답했다."],
            [k, "$\\alpha+\\beta$의 값을 답했다."],
            [D, "$(\\beta-\\alpha)^2$의 값을 구하고 제곱근을 구하지 않았다."],
            [m > 0 ? 0 : NaN, "$x=y$인 경우의 해를 골랐다."],
            [m, "$\\beta-\\alpha$ 대신 $\\alpha\\beta$의 값을 구했다."],
            [
              rootQ(k * k - 2 * m),
              "$(\\beta-\\alpha)^2$을 $(\\alpha+\\beta)^2-2\\alpha\\beta$로 계산하고 제곱근을 구했다.",
            ],
            [
              rootQ(k * k + 4 * m),
              "$(\\beta-\\alpha)^2$을 $(\\alpha+\\beta)^2+4\\alpha\\beta$로 계산하고 제곱근을 구했다.",
            ],
            [2 * r, "근의 공식으로 두 근을 구할 때 분모의 $2$를 빠뜨렸다."],
            [r / 2, `근의 공식에서 $\\pm$ 뒤의 값 $\\dfrac{\\sqrt{${D}}}{2}$를 두 근의 차로 보았다.`],
            // x<y이므로 β-α는 양수이다. 0 이하인 값은 풀지 않고 지워지므로 보기에 넣지 않는다.
          ].filter(([v]) => !((v as number) <= 0)) as [number, string][],
          under,
          asFrac,
        ),
      };
    },
    check([f, g]) {
      const pairs = realPairs(side(f), side(g)).filter(
        ([x, y]) => size(x) < size(y),
      );
      need(pairs.length === 1, "x<y인 해가 하나가 아닙니다.");
      const [[x, y]] = pairs;
      return res(plus(y, times(x, E("-1"))), [eq("\\alpha", x), eq("\\beta", y)]);
    },
  }),
  spec({
    key: "integer-constant-from-solution-at-given-x",
    format: "단답형",
    difficulty: "응용",
    title: "x의 값이 주어진 해로 정하는 정수인 상수",
    ability: "calculation",
    plan: "인수분해한 두 경우에 주어진 x의 값을 넣어 y의 값을 각각 구하고, 경우마다 다른 식에서 k의 값을 구한 뒤 정수인 것을 고른다.",
    why: "두 경우에서 k의 값이 하나씩 나오므로 둘 다 구한 뒤 k가 정수라는 조건으로 하나를 골라야 한다.",
    concepts: [2],
    pre: [FACTOR, SUBST],
    prompt: `연립방정식 $${SYSTEM}$의 해 가운데 $x=@$인 것이 있을 때, 정수 $k$의 값을 구하시오.`,
    args: [
      [2, -3, 6, 54],
      [3, -4, 6, 32],
      [1, 4, 4, 9],
      [-2, 5, 10, 175],
      [4, -2, 4, 10],
    ] as [a: number, b: number, p: number, c: number][],
    make(a: number, b: number, p: number, c: number) {
      const N = c - p * p;
      need(N !== 0, "k가 0입니다.");
      const ys = [p / a, p / b];
      const ks = ys.map((y) => N / (y * y));
      const whole = ks.map((k) => Number.isInteger(k));
      need(whole[0] !== whole[1], "정수인 k가 하나가 아닙니다.");
      const k = whole[0] ? ks[0] : ks[1];
      const kT = (y: number) => (y * y === 1 ? "k" : `${ft(y * y)}k`);
      const each = ys.map(
        (y, i) =>
          `$y=${ft(y)}$이면 $${p * p}+${kT(y)}=${c}$이므로 $k=${ft(ks[i])}$`,
      );
      return {
        branch: k > 0 ? "상수가 양수" : "상수가 음수",
        slots: [`${xy(homo(a, b))}=0`, `x^2+ky^2=${c}`, p],
        answer: `$${k}$`,
        steps: [
          `첫째 식의 좌변을 인수분해하면 $(${lf(a)})(${lf(b)})=0$이므로 $${lineT(a)}$ 또는 $${lineT(b)}$이다.`,
          `$x=${p}$이면 $${lineT(a)}$에서 $y=${ft(ys[0])}$이고, $${lineT(b)}$에서 $y=${ft(ys[1])}$이다.`,
          `$x=${p}$와 각 $y$의 값을 둘째 식에 넣는다. ${each[0]}이고, ${each[1]}이다.`,
          `$k$는 정수이므로 정수가 아닌 $k=${ft(whole[0] ? ks[1] : ks[0])}$는 버리고 $k=${k}$이다.`,
        ],
      };
    },
    check([f, g, p]) {
      const F = put(side(f), "x", E(`${p}`));
      const ys = quadRoots(F, "y");
      need(ys.length === 2 && ys.every(isReal), "y의 값이 두 개가 아닙니다.");
      const ks = ys.map((y) =>
        rat(solve([put(put(side(g), "x", E(`${p}`)), "y", y)], ["k"])[0]),
      );
      const whole = ks.filter((k) => Math.abs(size(k) - Math.round(size(k))) < 1e-9);
      need(whole.length === 1, "정수인 k가 하나가 아닙니다.");
      return res(whole[0], ys.map((y) => eq("y", y)));
    },
  }),
  spec({
    key: "rectangle-perimeter-from-square-areas",
    format: "단답형",
    difficulty: "응용",
    title: "정사각형의 넓이 사이의 관계로 정하는 직사각형",
    ability: "problem_solving",
    plan: "가로와 세로의 길이를 x, y로 놓아 넓이의 관계를 상수항이 없는 이차식으로 세우고, 인수분해하여 x를 y의 식으로 나타낸다.",
    why: "넓이의 관계식이 인수분해되므로 길이가 양수인 경우만 넓이의 식에 넣으면 된다.",
    concepts: [4],
    pre: [FACTOR, SUBST],
    prompt: `직사각형의 가로의 길이를 한 변으로 하는 정사각형의 넓이는 이 직사각형의 넓이에, 세로의 길이를 한 변으로 하는 정사각형의 넓이의 $@$배를 더한 것과 같다. 이 직사각형의 넓이가 $@$일 때, 직사각형의 둘레의 길이를 구하시오.`,
    args: [
      [2, 32],
      [3, 12],
      [4, 36],
      [5, 45],
      [6, 24],
    ] as [a: number, S: number][],
    make(a: number, S: number) {
      const m = a * (a - 1);
      const t = Math.sqrt(S / a);
      need(Number.isInteger(t), "세로의 길이가 정수가 아닙니다.");
      const ans = 2 * (a + 1) * t;
      return {
        branch: a % 2 ? "가로가 세로의 홀수 배" : "가로가 세로의 짝수 배",
        slots: [m, S],
        answer: `$${ans}$`,
        steps: [
          `가로의 길이를 $x$, 세로의 길이를 $y$라 하면 $x^2=xy+${m}y^2$, $xy=${S}$이다. 길이이므로 $x>0$, $y>0$이다.`,
          `첫째 식에서 $x^2-xy-${m}y^2=0$이고, 좌변을 인수분해하면 $(${lf(a)})(${lf(1 - a)})=0$이므로 $${lineT(a)}$ 또는 $${lineT(1 - a)}$이다. $x$, $y$가 모두 양수이므로 $${lineT(a)}$이다.`,
          `$${lineT(a)}$를 $xy=${S}$에 대입하면 $${a}y^2=${S}$, $y^2=${t * t}$이고 $y>0$이므로 $y=${t}$, $x=${a * t}$이다.`,
          `따라서 둘레의 길이는 $2(${a * t}+${t})=${ans}$이다.`,
        ],
      };
    },
    check([m, S]) {
      const pairs = realPairs(
        side(`x^2=xy+${m}y^2`),
        side(`xy=${S}`),
      ).filter(([x, y]) => size(x) > 0 && size(y) > 0);
      need(pairs.length === 1, "길이가 양수인 해가 하나가 아닙니다.");
      const [[x, y]] = pairs;
      return res(times(plus(x, y), E("2")), [eq("y", y), eq("x", x)]);
    },
  }),
  spec({
    key: "four-pairs-from-square-of-difference",
    format: "서술형",
    difficulty: "응용",
    title: "차의 제곱이 주어진 연립방정식의 네 쌍의 해",
    ability: "calculation",
    plan: "첫째 식을 (x-y)^2에서 제곱수를 뺀 꼴로 보고 두 일차식의 곱으로 인수분해한 뒤, 두 경우를 각각 둘째 식에 대입한다.",
    why: "x-y의 값이 두 가지로 정해지므로 대입을 두 번 하면 된다.",
    concepts: [1],
    pre: [FACTOR, SUBST],
    // HC10219 의 «해를 모두 구하시오» 발문과 뼈대가 겹치지 않게 순서쌍으로 나타내게 한다.
    prompt: `연립방정식 $${SYSTEM}$의 해를 순서쌍 $(x, y)$로 모두 나타내시오. 그 과정을 서술하시오.`,
    args: [
      [1, [1, -1, 1], 7],
      [2, [1, 1, 0], 12],
      [2, [1, 1, 1], 13],
      [1, [1, 1, 0], 10],
      [2, [1, 0, 2], 24],
    ] as [d: number, g: number[], c: number][],
    make(d: number, g: number[], c: number) {
      const branch = (e: number) => {
        const cs = shiftedY(g, e, c);
        const [[n1, d1], [n2, d2]] = rootsOf(cs);
        const ys = [n1 / d1, n2 / d2];
        return { cs, ys, list: ys.map((y) => [y + e, y] as [number, number]) };
      };
      const [up, down] = [branch(d), branch(-d)];
      const all = [...up.list, ...down.list];
      const pair = pts(all.map(([x, y]) => [ft(x), ft(y)]));
      const lin = (e: number) => plusK(e, "y");
      const solveText = (e: number, b: ReturnType<typeof branch>) => {
        const [text, p] = settle(b.cs, "y");
        return `$x=${lin(e)}$를 둘째 식에 대입하면 $${putX([...g, 0, 0, 0], lin(e))}=${c}$이고, 정리하면 ${text}이다. 좌변을 인수분해하면 $${factorT(p, "y")}=0$이므로 ${rootsT(p, "y")}이고, ${b.list.map(([x, y]) => `$y=${ft(y)}$이면 $x=${ft(x)}$`).join(", ")}이다.`;
      };
      return {
        branch: all.every(([x, y]) => Number.isInteger(x) && Number.isInteger(y))
          ? "해가 모두 정수"
          : "해에 분수가 있음",
        slots: [`x^2-2xy+y^2=${d * d}`, `${xy(g)}=${c}`],
        answer: pair,
        steps: [
          "첫째 식은 $x-y$의 제곱이 상수인 꼴이므로, 상수를 이항하여 두 일차식의 곱으로 인수분해한다.",
          [
            `첫째 식에서 $(x-y)^2-${d * d}=0$이므로 $(x-y-${d})(x-y+${d})=0$이고, $x=${lin(d)}$ 또는 $x=${lin(-d)}$이다.`,
            "$(x-y)^2$으로 묶었으나 $x-y$의 두 값으로 나누지 못했다.",
            `$(x-y)^2=${d * d}$에서 $x-y=${d}$ 또는 $x-y=-${d}$라 해도 같다.`,
            `$(x-y)^2=${d * d}$에서 $x-y=${d}$만 생각하여 해를 두 쌍만 구했다.`,
          ],
          [
            solveText(d, up),
            "$y$에 대한 이차방정식을 세웠으나 두 근 가운데 하나만 바르게 구했다.",
            "근의 공식으로 $y$의 값을 구해도 된다.",
            `$(${lin(d)})^2$의 전개에서 가운데 항을 빠뜨려 다른 이차방정식을 얻었다.`,
          ],
          [
            solveText(-d, down),
            "$y$에 대한 이차방정식을 세웠으나 두 근 가운데 하나만 바르게 구했다.",
            "근의 공식으로 $y$의 값을 구해도 된다.",
            "인수분해한 뒤 근의 부호를 바꾸지 않아 둘째 식을 만족시키지 않는 해를 얻었다.",
          ],
          `따라서 연립방정식의 해는 ${pair}이다.`,
        ],
      };
    },
    check([a, b]) {
      const [f, g] = [side(a), side(b)];
      const split = factors(f);
      need(!!split, "첫째 식이 인수분해되지 않습니다.");
      const pairs = realPairs(f, g);
      need(pairs.length === 4, "해가 네 쌍이 아닙니다.");
      // x-y의 값이 큰 갈래부터 적는다.
      const gapOf = (l: Sum) => size(minus(solvedLine(l)[1], E("y")));
      const lines = [...split!].sort((u, v) => gapOf(v) - gapOf(u));
      const parts = lines.map((l) => real(onLine(l, g)));
      return res(
        pairsText(pairs),
        lines.map((l) => eq("x", solvedLine(l)[1])),
        parts[0].map(([, y]) => eq("y", y)),
        parts[1].map(([, y]) => eq("y", y)),
      );
    },
  }),
  spec({
    key: "only-one-common-root-and-constant",
    format: "서술형",
    difficulty: "응용",
    title: "오직 하나의 공통인 근을 갖는 두 이차방정식",
    ability: "reasoning",
    plan: "두 방정식을 빼서 인수분해하고, 두 방정식이 같아지는 경우는 공통인 근이 둘이므로 버린다.",
    why: "뺀 식이 상수와 근의 곱으로 인수분해되므로 두 경우를 나누어 따지면 된다.",
    concepts: [3],
    pre: [FACTOR, SUBST],
    prompt: `두 이차방정식 $@=0$, $@=0$이 오직 하나의 공통인 근을 가질 때, 상수 $k$의 값과 그 공통인 근을 구하시오. 그 과정을 서술하시오.`,
    args: [
      [2, 1],
      [2, 3],
      [3, -1],
      [-3, 2],
      [6, -2],
    ] as [c: number, m: number][],
    make(c: number, m: number) {
      // x^2+kx+cm=0, x^2+cx+km=0. 두 식의 차는 (k-c)(x-m)
      const k = -m - c;
      need(k !== c && c !== m && c !== k, "다른 근이 겹칩니다.");
      const sign = (v: number) => (v > 0 ? "+" : "-");
      const one = `x^2+kx${sign(c * m)}${Math.abs(c * m)}`;
      const two = `x^2${sign(c)}${times1(Math.abs(c), "x")}${sign(m)}${times1(Math.abs(m), "k")}`;
      const at = (s: string) => s.replaceAll("x", "\\alpha");
      const kc = `(k${sign(-c)}${Math.abs(c)})`;
      const same = [1, c, c * m] as [number, number, number];
      const D = c * c - 4 * c * m;
      need(D !== 0, "같아지는 경우에 중근입니다.");
      return {
        branch: D < 0 ? "같아지는 경우의 근이 허근" : "같아지는 경우의 근이 실근",
        slots: [one, two],
        answer: `$k=${k}$, 공통인 근 $${m}$`,
        steps: [
          `두 방정식을 빼면 이차항이 없어지고, 남은 식이 $${kc.slice(1, -1)}$를 공통인수로 가진다. 두 방정식이 같아지는 경우를 따로 따진다.`,
          [
            `공통인 근을 $\\alpha$라 하면 $${at(one)}=0$, $${at(two)}=0$이다. 첫째 식에서 둘째 식을 빼면 $${kc}\\alpha${sign(-m)}${times1(Math.abs(m), kc)}=0$, 곧 $${kc}(\\alpha${sign(-m)}${Math.abs(m)})=0$이므로 $k=${c}$ 또는 $\\alpha=${m}$이다.`,
            "두 식을 뺐으나 인수분해하여 두 경우로 나누지 못했다.",
            "둘째 식에서 $k$를 $\\alpha$의 식으로 나타내어 첫째 식에 넣고, 얻은 삼차방정식을 인수분해해도 된다.",
            `두 식을 빼면서 상수항의 부호를 잘못 넣어 $\\alpha=${-m}$을 얻었다.`,
          ],
          [
            `$k=${c}$이면 두 방정식이 모두 $${quadIn(same)}=0$으로 같아진다. 이 방정식의 판별식이 $${D}$이므로 ${D < 0 ? "서로 다른 두 허근" : "서로 다른 두 실근"}을 가지고, 두 근이 모두 공통인 근이 되어 조건에 맞지 않는다.`,
            "두 방정식이 같아진다는 것은 밝혔으나 공통인 근이 둘이라는 까닭을 적지 않았다.",
            `$k=${c}$를 넣은 방정식의 두 근을 직접 구해 공통인 근이 둘임을 보여도 된다.`,
            `$k=${c}$인 경우를 버리지 않고 답에 넣었다.`,
          ],
          [
            `$\\alpha=${m}$이면 첫째 식에서 $${m * m}${sign(m)}${times1(Math.abs(m), "k")}${sign(c * m)}${Math.abs(c * m)}=0$이므로 $k=${k}$이다. 이때 첫째 방정식은 $${quadIn([1, k, c * m])}=0$, 곧 $${factorT([1, k, c * m])}=0$이고, 둘째 방정식은 $${quadIn([1, c, k * m])}=0$, 곧 $${factorT([1, c, k * m])}=0$이므로 공통인 근은 $${m}$ 하나뿐이다.`,
            "$k$의 값은 구했으나 공통인 근이 하나뿐인지 확인하지 않았다.",
            `두 방정식의 근과 계수의 관계에서 공통인 근이 아닌 근이 각각 $${c}$, $${k}$로 서로 다름을 보여도 된다.`,
            `$k$에 대하여 풀 때 이항하면서 부호를 바꾸지 않아 $k=${m + c}$을 얻었다.`,
          ],
          `따라서 $k=${k}$이고, 공통인 근은 $${m}$이다.`,
        ],
      };
    },
    check([a, b]) {
      // k를 y로 두면 공통인 근 x와 k는 두 식을 함께 만족시킨다. 두 식의 차를 인수분해하여 푼다.
      const f = put(side(`${a}=0`), "k", E("y"));
      const g = put(side(`${b}=0`), "k", E("y"));
      const split = factors(minus(f, g));
      need(!!split, "두 식의 차가 인수분해되지 않습니다.");
      const all = split!.flatMap((l) => onLine(l, f));
      // 공통인 근이 오직 하나인 k만 남긴다. 두 방정식이 같아지는 k는 근이 둘이다.
      const ks = all.filter(
        ([, k]) => all.filter(([, j]) => same2(j, k)).length === 1,
      );
      need(ks.length === 1, "공통인 근이 하나인 k가 하나가 아닙니다.");
      const [[x, k]] = ks;
      const dead = all.find(([, j]) => !same2(j, k));
      need(
        !!dead && same2(put(f, "y", dead[1]), put(g, "y", dead[1])),
        "버린 k에서 두 방정식이 같아지지 않습니다.",
      );
      return res(
        `$k=${tex(k)}$, 공통인 근 $${tex(x)}$`,
        [eq("\\alpha", x), eq("k", dead![1])],
        [eq("k", dead![1])],
        [eq("k", k)],
      );
    },
  }),
];

/** 두 식이 같은가 */
const same2 = (a: Sum, b: Sum) => !minus(a, b).size;
