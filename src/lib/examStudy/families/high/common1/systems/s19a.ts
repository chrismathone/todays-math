/**
 * HC10219 미지수가 2개인 연립이차방정식(1) — 기본과 응용.
 *
 * 일차방정식 하나와 이차방정식 하나로 이루어진 연립방정식만 다룬다. 일차식을 한 문자에 대하여 풀어 대입하는 것이
 * 첫 결정이다. 원과 직선이라는 말, 이차부등식을 풀어야 하는 조건은 쓰지 않는다.
 */
import {
  E,
  eq,
  n,
  need,
  plus,
  put,
  rat,
  res,
  solve,
  times,
  type Sum,
} from "../../check";
import { spec, type HighSpec } from "../../spec";
import { quadRoots } from "../equations/check";
import {
  disc,
  distinct,
  express,
  isWhole,
  order,
  pairsText,
  ratOf,
  real,
  reduced,
  side,
  size,
  solveSystem,
  tex,
  type Pair,
} from "./check";
import {
  SYSTEM,
  asFrac,
  by,
  discV,
  either,
  factorT,
  fr,
  ft,
  intoX,
  intoY,
  lineEq,
  linT,
  plusBy,
  pts,
  putX,
  putY,
  quadIn,
  rootsOf,
  rootsT,
  settle,
  sgn,
  pt,
  slips,
  sq,
  times1,
  wrap,
  wrapT,
  xy,
  yEq,
} from "./kit";

export const SUBST = "m2-03-02-c2";
export const GIVEN = "m2-03-04-c1";
export const FACTOR = "m3-03-01-c5";
export const FORMULA = "m3-03-02-c1";
export const PYTHAGORAS = "m2-08-01-c1";
export const DIAGONAL = "m2-08-02-c1";
export const DIFFERENCE = "m3-02-02-c6";
export const DISC = "h1-02-08-c1";
export const DISC_PARAMETER = "h1-02-08-c3";
export const VIETA = "h1-02-09-c1";
export const VIETA_VALUES = "h1-02-09-c2";
export const VIETA_COEF = "h1-02-09-c3";

/** 두 수가 같은지 */
export const close = (a: number, b: number) => Math.abs(a - b) < 1e-9;
/** 실수인 해. 같은 해는 한 번만 */
export const realPairs = (f: Sum, g: Sum) => distinct(real(solveSystem(f, g)));
/** 일차방정식을 앞에 둔다. */
export function split(a: string, b: string): [Sum, Sum] {
  const [f, g] = [side(a), side(b)];
  return order(f) > 1 ? [g, f] : [f, g];
}
/** x가 작은 해부터 */
export const byX = (list: readonly Pair[]) =>
  [...list].sort((p, r) => size(p[0]) - size(r[0]));
/** `$y=1$이면 $x=4$이고, $y=-3$이면 $x=0$이다.` */
export const thenOther = (
  given: string,
  found: string,
  list: readonly (readonly [string, string])[],
) =>
  list
    .map(
      ([u, v], i) =>
        `$${given}=${u}$이면 $${found}=${v}$${i < list.length - 1 ? "이고" : "이다."}`,
    )
    .join(", ");
/** 일차식을 y에 대하여 푼 꼴 `y=λx+μ`의 계수 */
export const solvedY = (a: number, b: number, c: number) => {
  need(b === 1 || b === -1, "y의 계수가 1이나 -1이 아닙니다.");
  return [-a / b, c / b] as const;
};

export const basics: readonly HighSpec[] = [
  /* ── 기본 ── */
  spec({
    key: "larger-sum-of-two-pairs",
    format: "객관식",
    difficulty: "기본",
    title: "일차식을 대입하여 구한 두 해에서 x+y의 큰 값과 작은 값",
    ability: "calculation",
    plan: "일차방정식을 x에 대하여 풀어 이차방정식에 대입하고, 두 해에서 x+y의 값을 견준다.",
    why: "한 문자를 소거한 이차방정식을 인수분해로 풀고 두 값을 견주면 된다.",
    concepts: [1],
    pre: [SUBST, FACTOR],
    prompt: [
      `연립방정식 $${SYSTEM}$의 해를 $x=\\alpha$, $y=\\beta$라 할 때, $\\alpha+\\beta$의 최댓값은?`,
      `연립방정식 $${SYSTEM}$의 해를 $x=\\alpha$, $y=\\beta$라 할 때, $\\alpha+\\beta$의 최솟값은?`,
    ],
    args: [
      [2, 1, -3, 0, 4],
      [3, 1, -2, 1, 0],
      [2, -5, -3, 0, 2],
      [3, -1, 3, 1, 0],
      [5, 1, -3, 0, 0],
    ] as [k: number, y1: number, y2: number, form: number, under: number][],
    make(k: number, y1: number, y2: number, form: number, under: number) {
      const d = (-(1 + k) * (y1 + y2)) / 2;
      const c = d * d - (1 + k) * y1 * y2;
      const [x1, x2] = [y1 + d, y2 + d];
      const [s1, s2] = [x1 + y1, x2 + y2];
      const pickFirst = form ? s1 < s2 : s1 > s2;
      const [top, low] = pickFirst ? [s1, s2] : [s2, s1];
      const [xt, yt] = pickFirst ? [x1, y1] : [x2, y2];
      const Q = [1, 0, k, 0, 0, 0];
      const lin = linT(1, d, "y");
      const [text, p] = settle([1 + k, 2 * d, d * d - c], "y");
      const flip = form
        ? d - 2 * Math.max(y1, y2)
        : d - 2 * Math.min(y1, y2);
      return {
        branch:
          s1 * s2 < 0
            ? "두 값의 부호가 다름"
            : s1 * s2 > 0
              ? "두 값의 부호가 같음"
              : "한 값이 0",
        form,
        slots: [lineEq(1, -1, d), `${xy(Q)}=${c}`],
        answer: `$${top}$`,
        steps: [
          `첫째 식에서 $x=${lin}$이다. 이것을 둘째 식에 대입하면 $${putX(Q, lin)}=${c}$이다.`,
          `전개하여 정리하면 ${text}이고, 좌변을 인수분해하면 $${factorT(p, "y")}=0$이므로 ${rootsT(p, "y")}이다.`,
          thenOther("y", "x", [
            [`${y1}`, `${x1}`],
            [`${y2}`, `${x2}`],
          ]),
          `따라서 $\\alpha+\\beta$의 값은 $${x1}+${wrap(y1)}=${s1}$ 또는 $${x2}+${wrap(y2)}=${s2}$이고, 그 ${form ? "최솟값" : "최댓값"}은 $${top}$이다.`,
        ],
        wrong: slips(
          top,
          [
            [low, `$\\alpha+\\beta$의 두 값 가운데 ${form ? "큰" : "작은"} 것을 골랐다.`],
            [-low, `첫째 식을 $x=${linT(1, -d, "y")}$로 잘못 옮겨 대입했다.`],
            [xt, "구하는 값을 주는 해에서 $\\alpha$의 값만 답했다."],
            [yt, "구하는 값을 주는 해에서 $\\beta$의 값만 답했다."],
            [s1 + s2, "두 해에서 얻은 $\\alpha+\\beta$의 값을 더했다."],
            [
              flip,
              "인수분해한 뒤 근의 부호를 바꾸지 않아 $y$의 값의 부호가 반대로 나왔다.",
            ],
          ],
          under,
        ),
      };
    },
    check([a, b], form) {
      const [f, g] = split(a, b);
      const pairs = realPairs(f, g);
      need(pairs.length === 2, "실수인 해가 두 쌍이 아닙니다.");
      const sums = pairs.map(([x, y]) => plus(x, y));
      const pick = sums.reduce((m, s) =>
        (form ? size(s) < size(m) : size(s) > size(m)) ? s : m,
      );
      return res(pick, [...pairs.map(([, y]) => eq("y", y)), ...sums]);
    },
  }),
  spec({
    key: "y-of-pair-with-larger-x",
    format: "객관식",
    difficulty: "기본",
    title: "이차식으로 주어진 y와 일차식을 같게 놓아 구한 해",
    ability: "understanding",
    plan: "두 식이 모두 y에 대하여 풀려 있으므로 우변끼리 같게 놓아 x에 대한 이차방정식을 푼다.",
    why: "y를 소거한 이차방정식을 인수분해하고 일차식에 x를 넣으면 된다.",
    concepts: [1],
    pre: [SUBST, FACTOR],
    prompt: `연립방정식 $${SYSTEM}$의 해 가운데 $x$의 값이 큰 것을 $x=p$, $y=q$라 할 때, $q$의 값은?`,
    args: [
      [1, -1, 3, 2, 1, 3],
      [1, -2, 1, -1, 3, 3],
      [2, -1, 2, 3, -2, 2],
      [-1, 0, 4, -2, 5, 0],
      [1, -4, -3, -2, -5, 0],
    ] as [a: number, r1: number, r2: number, m: number, n: number, under: number][],
    make(a: number, r1: number, r2: number, m: number, n: number, under: number) {
      const quad = [a, -a * (r1 + r2) + m, a * r1 * r2 + n] as const;
      const [y1, y2] = [m * r1 + n, m * r2 + n];
      const [text, p] = settle([a, quad[1] - m, quad[2] - n]);
      return {
        branch: m > 0 ? "일차식의 기울기가 양수" : "일차식의 기울기가 음수",
        slots: [`y=${quadIn(quad)}`, yEq(m, n)],
        answer: `$${y2}$`,
        steps: [
          `두 식의 좌변이 모두 $y$이므로 우변끼리 같게 놓으면 $${quadIn(quad)}=${linT(m, n)}$이다.`,
          `이항하여 정리하면 ${text}이고, 좌변을 인수분해하면 $${factorT(p)}=0$이므로 ${either("x", [r1, r2])}이다.`,
          `$x$의 값이 큰 것은 $x=${r2}$이므로 $p=${r2}$이다.`,
          `$x=${r2}$를 둘째 식에 넣으면 $q=${by(m, `${r2}`)}${sgn(n)}=${y2}$이다.`,
        ],
        wrong: slips(
          y2,
          [
            [y1, "$x$의 값이 작은 해의 $y$의 값을 답했다."],
            [r2, "$p$의 값을 답했다."],
            [
              m * r2 - n,
              "$p$의 값을 일차식에 넣을 때 상수항의 부호를 반대로 썼다.",
            ],
            [y1 + y2, "두 해의 $y$의 값을 더했다."],
            [
              -m * r1 + n,
              "인수분해한 뒤 근의 부호를 바꾸지 않아 $x$의 값의 부호가 반대로 나왔다.",
            ],
            [m * r2, "$p$의 값을 일차식에 넣을 때 상수항을 빠뜨렸다."],
          ],
          under,
        ),
      };
    },
    check([a, b]) {
      const [f, g] = split(a, b);
      const pairs = byX(realPairs(f, g));
      need(pairs.length === 2, "실수인 해가 두 쌍이 아닙니다.");
      const [p, q] = pairs[1];
      return res(q, [...pairs.map(([x]) => eq("x", x)), eq("p", p), eq("q", q)]);
    },
  }),
  spec({
    key: "integer-solution-only",
    format: "단답형",
    difficulty: "기본",
    title: "두 해 가운데 x와 y가 모두 정수인 해",
    ability: "calculation",
    plan: "일차방정식을 y에 대하여 풀어 대입한 이차방정식을 풀고, 정수가 아닌 근에서 나온 해를 버린다.",
    why: "대입하여 얻은 이차방정식을 인수분해하고 두 근 가운데 정수인 것을 고르면 된다.",
    concepts: [1],
    pre: [SUBST, FACTOR],
    prompt: `연립방정식 $${SYSTEM}$의 해 가운데 $x$, $y$가 모두 정수인 것을 $x=\\alpha$, $y=\\beta$라 할 때, $\\alpha\\beta$의 값을 구하시오.`,
    args: [
      [1, 2, 2, 1],
      [2, 3, 3, 2],
      [1, 2, -4, -1],
      [2, 5, 5, 2],
      [1, 4, 6, 1],
    ] as [a: number, k: number, d: number, r: number][],
    make(a: number, k: number, d: number, r: number) {
      const M = k + a * a;
      const u = 2 * a * d - r * M;
      const c = d * d - r * u;
      need(u % M !== 0, "다른 근도 정수입니다.");
      const yr = d - a * r;
      const Q = [k, 0, 1, 0, 0, 0];
      const lin = linT(-a, d);
      const [text, p] = settle([M, -2 * a * d, d * d - c]);
      const other = u / M;
      return {
        branch: r > other ? "정수인 근이 큰 쪽" : "정수인 근이 작은 쪽",
        slots: [lineEq(a, 1, d), `${xy(Q)}=${c}`],
        answer: `$${r * yr}$`,
        steps: [
          `첫째 식에서 $y=${lin}$이다. 이것을 둘째 식에 대입하면 $${putY(Q, lin)}=${c}$이다.`,
          `전개하여 정리하면 ${text}이고, 좌변을 인수분해하면 $${factorT(p)}=0$이므로 ${rootsT(p)}이다.`,
          `${thenOther("x", "y", [
            [`${r}`, `${yr}`],
            [fr(u, M), ft(d - a * other)],
          ])} 뒤의 해는 $x$, $y$가 정수가 아니므로 버린다.`,
          `따라서 $\\alpha=${r}$, $\\beta=${yr}$이고 $\\alpha\\beta=${r}\\times ${wrap(yr)}=${r * yr}$이다.`,
        ],
      };
    },
    check([a, b]) {
      const [f, g] = split(a, b);
      const pairs = realPairs(f, g);
      need(pairs.length === 2, "해가 두 쌍이 아닙니다.");
      const whole = pairs.filter(([x, y]) => isWhole(x) && isWhole(y));
      need(whole.length === 1, "정수인 해가 하나가 아닙니다.");
      const [[x, y]] = whole;
      return res(times(x, y), [
        ...pairs.map(([x]) => eq("x", x)),
        eq("\\alpha", x),
        eq("\\beta", y),
      ]);
    },
  }),
  spec({
    key: "difference-of-squares-and-difference",
    format: "단답형",
    difficulty: "기본",
    title: "이차식이 일차식의 곱으로 나누어지는 연립방정식",
    ability: "understanding",
    plan: "이차식을 첫째 식의 좌변과 다른 일차식의 곱으로 나타내어, 둘째 식을 일차방정식으로 바꾼다.",
    why: "합차 공식으로 이차식을 나누어 두 일차방정식을 연립하면 된다.",
    concepts: [1],
    pre: [DIFFERENCE, SUBST],
    prompt: `연립방정식 $${SYSTEM}$의 해를 $x=\\alpha$, $y=\\beta$라 할 때, $\\alpha\\beta$의 값을 구하시오.`,
    args: [
      [1, 2, 16],
      [1, -3, 21],
      [2, 1, 15],
      [2, -1, 7],
      [3, 2, 20],
    ] as [p: number, b: number, a: number][],
    make(p: number, b: number, a: number) {
      const t = a / b;
      need(Number.isInteger(t), "나누어떨어지지 않습니다.");
      const [x2, yTop] = [b + t, t - b];
      const xT = fr(x2, 2);
      const yT = fr(yTop, 2 * p);
      const prod = fr(x2 * yTop, 4 * p);
      const py = times1(p, "y");
      return {
        branch: Number.isInteger(yTop / (2 * p)) ? "해가 정수" : "해에 분수가 있음",
        slots: [lineEq(1, -p, b), `${xy([1, 0, -p * p, 0, 0, 0])}=${a}`],
        answer: `$${prod}$`,
        steps: [
          `둘째 식의 좌변을 인수분해하면 $(x-${py})(x+${py})=${a}$이다.`,
          b === 1
            ? `첫째 식에서 $x-${py}=1$이므로 이것을 넣으면 $x+${py}=${t}$이다.`
            : `첫째 식에서 $x-${py}=${b}$이므로 이것을 넣으면 $${b}(x+${py})=${a}$, 곧 $x+${py}=${t}$이다.`,
          `$x-${py}=${b}$와 $x+${py}=${t}$를 변끼리 더하면 $2x=${x2}$이므로 $x=${xT}$이고, 변끼리 빼면 $${2 * p}y=${yTop}$이므로 $y=${yT}$이다.`,
          `따라서 $\\alpha\\beta=${xT}\\times ${wrapT(yT)}=${prod}$이다.`,
        ],
      };
    },
    check([a, b]) {
      const [f, g] = split(a, b);
      const pairs = realPairs(f, g);
      need(pairs.length === 1, "해가 한 쌍이 아닙니다.");
      const [[x, y]] = pairs;
      return res(times(x, y), [eq("x", x), eq("y", y)]);
    },
  }),
  spec({
    key: "solve-every-pair",
    format: "서술형",
    difficulty: "기본",
    title: "x에 대하여 푼 일차식을 대입하여 구하는 모든 해",
    ability: "calculation",
    plan: "일차방정식을 x에 대하여 풀어 이차방정식에 대입하고, y에 대한 이차방정식의 두 근에서 x를 구한다.",
    why: "대입하여 정리한 이차방정식을 인수분해하고 각 근에서 x의 값을 구하면 된다.",
    concepts: [1],
    pre: [SUBST, FACTOR],
    prompt: `연립방정식 $${SYSTEM}$의 해를 모두 구하시오. 그 과정을 서술하시오.`,
    args: [
      [2, -1, 1, 1, 1, -2],
      [-1, 2, -1, 3, 1, -1],
      [1, -2, 2, 2, 3, -3],
      [3, -1, -1, -1, 2, -1],
      [-2, 1, 1, 1, 3, -2],
    ] as [p: number, e: number, f: number, d: number, y1: number, y2: number][],
    make(p: number, e: number, f: number, d: number, y1: number, y2: number) {
      const Q = [1, e, f, 0, 0, 0];
      const A = p * p + e * p + f;
      const B = 2 * d * p + e * d;
      need(A !== 0 && -B === A * (y1 + y2), "근의 합이 맞지 않습니다.");
      const c = d * d - A * y1 * y2;
      const [x1, x2] = [d + p * y1, d + p * y2];
      const lin = linT(p, d, "y");
      const [text, cs] = settle([A, B, d * d - c], "y");
      const pair = pts([
        [x1, y1],
        [x2, y2],
      ]);
      return {
        branch: B === 0 ? "y의 두 값의 절댓값이 같음" : "y의 두 값의 절댓값이 다름",
        slots: [lineEq(1, -p, d), `${xy(Q)}=${c}`],
        answer: pair,
        steps: [
          "첫째 식이 일차방정식이므로 한 문자에 대하여 풀어 둘째 식에 대입하면 한 문자에 대한 이차방정식이 된다.",
          [
            `첫째 식에서 $x=${lin}$이다. 이것을 둘째 식에 대입하면 $${putX(Q, lin)}=${c}$이고, 전개하여 정리하면 ${text}이다.`,
            `$x=${lin}$를 대입했으나 $y$에 대한 이차방정식으로 정리하지 못했다.`,
            `$y$를 $x$에 대한 식으로 나타내어 대입하면 $x$에 대한 이차방정식을 얻고, 같은 해가 나온다.`,
            `$${sq(lin)}$을 전개할 때 가운데 항을 빠뜨려 다른 이차방정식을 얻었다.`,
          ],
          [
            `좌변을 인수분해하면 $${factorT(cs, "y")}=0$이므로 ${either("y", [y1, y2])}이다.`,
            "이차방정식을 인수분해했으나 두 근 가운데 하나만 바르게 구했다.",
            "근의 공식으로 $y$의 값을 구해도 된다.",
            B === 0
              ? `$y^2=${y1 * y1}$에서 $y=${Math.abs(y1)}$만 얻어 음수인 근을 빠뜨렸다.`
              : "인수분해한 뒤 근의 부호를 바꾸지 않아 $y$의 두 값을 반대 부호로 얻었다.",
          ],
          [
            thenOther("y", "x", [
              [`${y1}`, `${x1}`],
              [`${y2}`, `${x2}`],
            ]),
            "$y$의 두 값은 구했으나 그에 맞는 $x$의 값을 하나만 구했다.",
            "$y$의 값을 둘째 식에 넣어 $x$를 구할 때는 첫째 식도 만족시키는 값만 고른다.",
            "$y$의 값을 둘째 식에 넣어 얻은 $x$의 두 값을 모두 해로 적어, 첫째 식을 만족시키지 않는 해까지 넣었다.",
          ],
          `따라서 연립방정식의 해는 ${pair}이다.`,
        ],
      };
    },
    check([a, b]) {
      const [f, g] = split(a, b);
      const pairs = realPairs(f, g);
      need(pairs.length === 2, "해가 두 쌍이 아닙니다.");
      return res(
        pairsText(pairs),
        [reduced(f, g, "x")],
        pairs.map(([, y]) => eq("y", y)),
        pairs.map(([x]) => eq("x", x)),
      );
    },
  }),
  spec({
    key: "count-real-pairs-by-discriminant",
    format: "서술형",
    difficulty: "기본",
    title: "판별식으로 조사하는 실수인 해의 개수",
    ability: "understanding",
    plan: "y를 소거한 x에 대한 이차방정식의 판별식의 부호로 실수인 해의 개수를 정하고, 있으면 구한다.",
    why: "대입한 이차방정식 하나의 판별식을 계산하여 부호를 읽으면 된다.",
    concepts: [1, 2],
    pre: [SUBST, DISC],
    prompt: `연립방정식 $${SYSTEM}$에서 $x$, $y$가 모두 실수인 해의 개수를 판별식으로 조사하고, 그러한 해가 있으면 모두 구하시오. 그 과정을 서술하시오.`,
    args: [
      [1, 2, 6],
      [2, -4, -4],
      [-1, 6, -3],
      [4, -2, 7],
      [-2, 3, 10],
    ] as [d: number, a: number, c: number][],
    make(d: number, a: number, c: number) {
      // y=x-d 를 x^2+ay=c 에 넣는다.
      const cs = [1, a, -a * d - c];
      const D = cs[1] * cs[1] - 4 * cs[2];
      const lin = linT(1, -d);
      const slots = [lineEq(1, -1, d), `x^2${sgn(a)}y=${c}`];
      const plan =
        "첫째 식을 $y$에 대하여 풀어 둘째 식에 대입하면 $x$에 대한 이차방정식이 된다. $x$의 값 하나에 $y$의 값이 하나씩 정해지므로, 실수인 해의 개수는 이 이차방정식의 서로 다른 실근의 개수와 같다.";
      const first = [
        `첫째 식에서 $y=${lin}$이다. 이것을 둘째 식에 대입하면 $x^2${sgn(a)}(${lin})=${c}$이고, 정리하면 $${quadIn(cs as [number, number, number])}=0$이다.`,
        `$y=${lin}$를 대입했으나 $x$에 대한 이차방정식으로 정리하지 못했다.`,
        `첫째 식을 $x$에 대하여 풀어 대입하면 $y$에 대한 이차방정식을 얻고, 그 판별식으로 조사해도 된다.`,
        `$${a}(${lin})$을 전개할 때 상수항의 부호를 잘못 넣었다.`,
      ] as const;
      const second = [
        `이 이차방정식의 판별식을 $D$라 하면 $D=${discV(cs)}$이므로 ${D > 0 ? "$D>0$이고, 서로 다른 두 실근을 가진다" : D ? "$D<0$이고, 실근을 갖지 않는다" : "중근을 가진다"}.`,
        "판별식의 값은 구했으나 그 부호로 실근의 개수를 밝히지 않았다.",
        "근의 공식에 계수를 넣어 근호 안의 수의 부호를 보아도 된다.",
        "판별식을 계산할 때 상수항의 부호를 잘못 넣어 부호가 다르게 나왔다.",
      ] as const;
      if (D < 0)
        return {
          branch: "실수인 해가 없음",
          slots,
          answer: "$0$개",
          steps: [
            plan,
            first,
            second,
            [
              "판별식이 $D<0$이므로 실수인 $x$가 없고, 따라서 $x$, $y$가 모두 실수인 해는 없다.",
              "실근이 없다고 했으나 연립방정식의 실수인 해의 개수로 잇지 못했다.",
              "이차방정식을 완전제곱식으로 고쳐 좌변이 항상 양수임을 보여도 된다.",
              "판별식이 음수인데도 근의 공식으로 실수인 해를 구하려 했다.",
            ],
            `이 이차방정식의 두 허근을 $y=${lin}$에 넣으면 $y$도 허수가 된다.`,
            "따라서 $x$, $y$가 모두 실수인 해의 개수는 $0$이다.",
          ],
        };
      const roots = rootsOf(cs);
      const list = (D ? roots : [roots[0]]).map(([u, v]) => {
        const x = u / v;
        return [x, x - d] as const;
      });
      const pair = pts(list);
      return {
        branch: D ? "실수인 해가 두 쌍" : "실수인 해가 한 쌍",
        slots,
        answer: `$${list.length}$개, ${pair}`,
        steps: [
          plan,
          first,
          second,
          [
            `좌변을 인수분해하면 $${factorT(cs)}=0$이므로 ${rootsT(cs)}이다. ${thenOther(
              "x",
              "y",
              list.map(([x, y]) => [`${x}`, `${y}`]),
            )}`,
            D
              ? "이차방정식의 두 근 가운데 하나에서만 해를 바르게 구했다."
              : "중근은 구했으나 그에 맞는 $y$의 값을 구하지 못했다.",
            "근의 공식으로 $x$의 값을 구해도 된다.",
            D
              ? "인수분해한 뒤 근의 부호를 바꾸지 않아 둘째 식을 만족시키지 않는 해를 얻었다."
              : "중근을 두 번 세어 해가 두 쌍이라고 했다.",
          ],
          `따라서 $x$, $y$가 모두 실수인 해는 ${pair}의 $${list.length}$개이다.`,
        ],
      };
    },
    check([a, b]) {
      const [f, g] = split(a, b);
      const poly = reduced(f, g, "y");
      const D = disc(poly, "x");
      const pairs = realPairs(f, g);
      const v = size(D);
      if (v < 0) {
        need(!pairs.length, "실수인 해가 있습니다.");
        return res("$0$개", [poly], [eq("D", D)], [n(0)]);
      }
      need(pairs.length === (v ? 2 : 1), "해의 개수가 판별식과 다릅니다.");
      return res(
        `$${pairs.length}$개, ${pairsText(pairs)}`,
        [poly],
        [eq("D", D)],
        [...pairs.map(([x]) => eq("x", x)), ...pairs.map(([, y]) => eq("y", y))],
      );
    },
  }),
];

export const applied: readonly HighSpec[] = [
  /* ── 응용 ── */
  spec({
    key: "product-of-y-by-vieta",
    format: "객관식",
    difficulty: "응용",
    title: "두 해의 y의 값의 곱을 근과 계수의 관계로",
    ability: "understanding",
    plan: "y를 소거한 x의 이차방정식에서 두 근의 합과 곱을 구하고, y를 x의 일차식으로 나타낸 두 식의 곱을 전개하여 넣는다.",
    why: "근이 무리수라 직접 풀지 않고 근과 계수의 관계로 x의 합과 곱을 구한 뒤 y의 곱으로 옮기면 된다.",
    concepts: [3],
    pre: [SUBST, VIETA],
    prompt: `연립방정식 $${SYSTEM}$의 두 해를 $x=\\alpha_1$, $y=\\beta_1$과 $x=\\alpha_2$, $y=\\beta_2$라 할 때, $\\beta_1\\beta_2$의 값은?`,
    args: [
      [2, -1, 3, [1, -1, 0, -1, 0, 0], -2, 0],
      [1, 1, 2, [1, 2, 0, -1, 0, 0], 1, 2],
      [2, 1, 1, [1, 1, 0, 3, 0, 0], 2, 3],
      [1, -1, -3, [1, 1, 0, -5, 0, 0], 2, 4],
      [2, -1, -1, [1, -1, 0, 4, 0, 0], -1, 4],
    ] as [a: number, b: number, c: number, Q: number[], r: number, under: number][],
    make(a: number, b: number, c: number, Q: number[], r: number, under: number) {
      const [lam, mu] = solvedY(a, b, c);
      const raw = intoY(Q, lam, mu);
      raw[2] -= r;
      const [text, p] = settle(raw);
      const D = p[1] * p[1] - 4 * p[0] * p[2];
      need(D > 0, "서로 다른 두 실근이 아닙니다.");
      const [S, P] = [-p[1] / p[0], p[2] / p[0]];
      const lm = lam * mu;
      const ans = lam * lam * P + lm * S + mu * mu;
      const lin = linT(lam, mu);
      const shape = `${times1(lam * lam, "\\alpha_1\\alpha_2")}${lm > 0 ? "+" : "-"}${times1(Math.abs(lm), "(\\alpha_1+\\alpha_2)")}+${mu * mu}`;
      return {
        branch: lm > 0 ? "y의 일차식의 두 계수의 부호가 같음" : "y의 일차식의 두 계수의 부호가 다름",
        slots: [lineEq(a, b, c), `${xy(Q)}=${r}`],
        answer: `$${ans}$`,
        steps: [
          `첫째 식에서 $y=${lin}$이다. 이것을 둘째 식에 대입하면 $${putY(Q, lin)}=${r}$이고, 정리하면 ${text}이다.`,
          `이 이차방정식의 판별식은 $${discV(p)}$로 양수이므로 서로 다른 두 실근 $\\alpha_1$, $\\alpha_2$를 가진다. 두 근이 무리수이므로 근과 계수의 관계를 쓴다.`,
          `$\\alpha_1+\\alpha_2=${ft(S)}$, $\\alpha_1\\alpha_2=${ft(P)}$이다.`,
          `$\\beta_1=${linT(lam, mu, "\\alpha_1")}$, $\\beta_2=${linT(lam, mu, "\\alpha_2")}$이므로 $\\beta_1\\beta_2=(${linT(lam, mu, "\\alpha_1")})(${linT(lam, mu, "\\alpha_2")})=${shape}=${by(lam * lam, ft(P))}${plusBy(lm, `${S}`)}+${mu * mu}=${ans}$이다.`,
        ],
        wrong: slips(
          ans,
          [
            [P, "$\\alpha_1\\alpha_2$의 값을 답했다."],
            [lam * lam * P + mu * mu, "전개할 때 $\\alpha_1+\\alpha_2$가 든 가운데 항을 빠뜨렸다."],
            [
              lam * P + mu,
              `$\\beta_1\\beta_2$를 $${linT(lam, mu, "\\alpha_1\\alpha_2")}$로 계산했다.`,
            ],
            [lam * lam * P - lm * S + mu * mu, "두 근의 합의 부호를 반대로 썼다."],
            [-lam * lam * P + lm * S + mu * mu, "두 근의 곱의 부호를 반대로 썼다."],
          ],
          under,
          asFrac,
        ),
      };
    },
    check([a, b]) {
      const [f, g] = split(a, b);
      const pairs = realPairs(f, g);
      need(pairs.length === 2, "서로 다른 두 실수인 해가 아닙니다.");
      const [p1, p2] = pairs;
      const sx = rat(ratOf(plus(p1[0], p2[0])));
      const px = rat(ratOf(times(p1[0], p2[0])));
      const py = rat(ratOf(times(p1[1], p2[1])));
      return res(py, [
        eq("\\alpha_1+\\alpha_2", sx),
        eq("\\alpha_1\\alpha_2", px),
        eq("\\beta_1\\beta_2", py),
      ]);
    },
  }),
  spec({
    key: "other-pair-from-given-pair",
    format: "객관식",
    difficulty: "응용",
    title: "한 해가 주어진 연립방정식의 다른 한 해",
    ability: "calculation",
    plan: "주어진 해를 두 식에 넣어 미정계수를 정하고, 연립방정식을 풀어 주어진 해가 아닌 것을 고른다.",
    why: "주어진 해로 두 상수를 따로 정한 뒤 대입하여 풀면 된다.",
    concepts: [4],
    pre: [GIVEN, SUBST],
    prompt: `연립방정식 $${SYSTEM}$의 한 해가 $x=@$, $y=@$일 때, 다른 한 해를 $x=\\alpha$, $y=\\beta$라 하자. $\\alpha+\\beta$의 값은? (단, $a$, $b$는 상수이다.)`,
    args: [
      [1, 2, -1, 3, 2],
      [2, -3, 2, -1, 0],
      [1, -1, -1, -3, 4],
      [-3, -2, 2, -2, 0],
      [3, -1, 2, 4, 4],
    ] as [s: number, t: number, a: number, b: number, under: number][],
    make(s: number, t: number, a: number, b: number, under: number) {
      const p = s + a * t;
      const q = s * s + b * t * t;
      const Q = [1, 0, b, 0, 0, 0];
      const raw = intoX(Q, -a, p);
      raw[2] -= q;
      const [text, cs] = settle(raw, "y");
      const other = rootsOf(cs)
        .map(([u, v]) => u / v)
        .filter((y) => !close(y, t));
      need(other.length === 1, "다른 한 해가 하나가 아닙니다.");
      const [beta] = other;
      const alpha = p - a * beta;
      const ans = alpha + beta;
      const lin = linT(-a, p, "y");
      return {
        branch: Number.isInteger(beta) ? "다른 해가 정수" : "다른 해에 분수가 있음",
        slots: [`x+ay=${p}`, `x^2+by^2=${q}`, s, t],
        answer: asFrac(ans),
        steps: [
          `$x=${s}$, $y=${t}$을 첫째 식에 넣으면 $${s}${sgn(t)}a=${p}$이므로 $a=${a}$이고, 둘째 식에 넣으면 $${s * s}+${t * t}b=${q}$이므로 $b=${b}$이다.`,
          `이때 첫째 식은 $${lineEq(1, a, p)}$이므로 $x=${lin}$이다. 이것을 둘째 식 $${xy(Q)}=${q}$에 대입하여 정리하면 ${text}이다.`,
          `좌변을 인수분해하면 $${factorT(cs, "y")}=0$이므로 ${rootsT(cs, "y")}이다. $y=${t}$은 주어진 해의 $y$의 값이고, $y=${ft(beta)}$이면 $x=${ft(alpha)}$이다.`,
          `따라서 $\\alpha=${ft(alpha)}$, $\\beta=${ft(beta)}$이고 $\\alpha+\\beta=${ft(alpha)}+${wrapT(ft(beta))}=${ft(ans)}$이다.`,
        ],
        wrong: slips(
          ans,
          [
            [s + t, "주어진 해에서 $x+y$의 값을 답했다."],
            [alpha, "$\\alpha$의 값만 답했다."],
            [beta, "$\\beta$의 값만 답했다."],
            [s + t + ans, "두 해의 $x+y$의 값을 모두 더했다."],
            [t + beta, "$y$에 대한 이차방정식의 두 근의 합을 답했다."],
          ],
          under,
          asFrac,
        ),
      };
    },
    check([a, b, s, t]) {
      const [S, T] = [E(s), E(t)];
      const at = (f: Sum) => put(put(f, "x", S), "y", T);
      const [f0, g0] = [side(a), side(b)];
      const [av] = solve([at(f0)], ["a"]);
      const [bv] = solve([at(g0)], ["b"]);
      const [f, g] = [put(f0, "a", rat(av)), put(g0, "b", rat(bv))];
      const pairs = realPairs(f, g);
      need(pairs.length === 2, "해가 두 쌍이 아닙니다.");
      const other = pairs.filter(
        ([x, y]) => !(close(size(x), size(S)) && close(size(y), size(T))),
      );
      need(other.length === 1, "주어진 해가 연립방정식의 해가 아닙니다.");
      const [[x, y]] = other;
      return res(plus(x, y), [
        eq("a", av),
        eq("b", bv),
        eq("\\alpha", x),
        eq("\\beta", y),
      ]);
    },
  }),
  spec({
    key: "constant-for-single-pair",
    format: "단답형",
    difficulty: "응용",
    title: "해가 한 쌍뿐이도록 하는 일차식의 상수항",
    ability: "understanding",
    plan: "y를 소거한 x의 이차방정식이 중근을 가질 조건을 판별식으로 세우고, 부호 조건으로 하나를 고른다.",
    why: "판별식을 문자에 대한 식으로 정리하여 0으로 놓으면 된다.",
    concepts: [2],
    pre: [SUBST, DISC_PARAMETER],
    prompt: [
      `연립방정식 $${SYSTEM}$의 해가 한 쌍뿐일 때, 상수 $k$의 값을 구하시오. (단, $k$는 양수이다.)`,
      `연립방정식 $${SYSTEM}$의 해가 한 쌍뿐일 때, 상수 $k$의 값을 구하시오. (단, $k$는 음수이다.)`,
    ],
    args: [
      [1, [-1, 1, 1, -2], 2, 0],
      [2, [0, -1, -2, 0], 2, 1],
      [1, [1, 1, -1, 1], 3, 1],
      [-1, [2, 2, 1, 1], 2, 1],
      [2, [0, 2, 2, 0], 1, 0],
    ] as [m: number, Q: number[], r: number, form: number][],
    make(m: number, [e, f, d, g]: number[], r: number, form: number) {
      const Q = [1, e, f, d, g, 0];
      const lin = `${times1(m, "x")}+k`;
      // 정리한 식 A x^2 + (L k + M) x + (f k^2 + g k - r) = 0, 이차항의 계수를 양수로
      const raw = [1 + e * m + f * m * m, e + 2 * f * m, d + g * m, f, g, -r];
      const [A, L, M, F, G, R] = raw[0] < 0 ? raw.map((v) => -v + 0) : raw;
      need(L !== 0, "x의 계수에 k가 없습니다.");
      const xPart = L && M ? `${L > 0 ? "+" : "-"}(${linT(Math.abs(L), Math.sign(L) * M, "k")})x` : L ? `${L > 0 ? "+" : "-"}${times1(Math.abs(L), "k")}x` : `${sgn(M)}x`;
      const cPart = quadIn([F, G, R], "k");
      const poly = `${times1(A, "x^2")}${xPart}${cPart.startsWith("-") ? "" : "+"}${cPart}`;
      const bSq = L && M ? `(${linT(L, M, "k")})^2` : L === 1 ? "k^2" : `(${times1(L, "k")})^2`;
      const four = A === 1 ? "4" : `4\\times ${A}\\times `;
      const Dk = [L * L - 4 * A * F, 2 * L * M - 4 * A * G, M * M - 4 * A * R];
      const [text, p] = settle(Dk, "k");
      const ks = rootsOf(p).map(([u, v]) => u / v);
      const k = ks.find((v) => (form ? v < 0 : v > 0))!;
      need(ks.filter((v) => (form ? v < 0 : v > 0)).length === 1, "조건에 맞는 k가 하나가 아닙니다.");
      return {
        branch: form ? "음수 조건" : "양수 조건",
        form,
        slots: [`y=${lin}`, `${xy(Q)}=${r}`],
        answer: `$${k}$`,
        steps: [
          `첫째 식을 둘째 식에 대입하면 $${putY(Q, lin)}=${r}$이고, 정리하면 $${poly}=0$이다.`,
          `$x$의 값 하나에 첫째 식으로 $y$의 값이 하나씩 정해지므로, 연립방정식의 해가 한 쌍뿐이려면 이 $x$에 대한 이차방정식이 중근을 가져야 한다.`,
          `판별식을 $D$라 하면 $D=${bSq}-${four}(${cPart})=${quadIn(Dk as [number, number, number], "k")}$이다.`,
          `$D=0$에서 ${text}이고, 좌변을 인수분해하면 $${factorT(p, "k")}=0$이므로 ${rootsT(p, "k")}이다. $k$는 ${form ? "음수" : "양수"}이므로 $k=${k}$이다.`,
        ],
      };
    },
    check([a, b], form) {
      const [f, g] = split(a, b);
      const [letter, value] = express(f);
      need(letter === "y", "일차식을 y에 대하여 풀 수 없습니다.");
      const D = disc(put(g, "y", value), "x");
      const ks = quadRoots(D, "k").filter((z) =>
        form ? size(z) < 0 : size(z) > 0,
      );
      need(ks.length === 1, "조건에 맞는 k가 하나가 아닙니다.");
      const [k] = ks;
      const pairs = distinct(solveSystem(put(f, "k", k), put(g, "k", k)));
      need(pairs.length === 1, "해가 한 쌍이 아닙니다.");
      return res(k, [eq("D", D), eq("k", k)]);
    },
  }),
  spec({
    key: "rectangle-from-diagonal",
    format: "단답형",
    difficulty: "응용",
    title: "대각선의 길이를 아는 직사각형의 넓이",
    ability: "problem_solving",
    plan: "두 변의 길이를 문자로 놓아 일차 관계와 피타고라스 정리의 식을 연립하고, 음수인 길이를 버린다.",
    why: "식을 세우는 것이 일이고, 세운 뒤에는 대입하여 인수분해하면 된다.",
    concepts: [1, 5],
    pre: [PYTHAGORAS, DIAGONAL, SUBST],
    prompt: [
      `가로의 길이가 세로의 길이보다 $@$만큼 길고 대각선의 길이가 $@$인 직사각형의 넓이를 구하시오.`,
      `둘레의 길이가 $@$이고 대각선의 길이가 $@$인 직사각형의 넓이를 구하시오.`,
    ],
    args: [
      [0, 3, 15],
      [0, 7, 13],
      [1, 82, 29],
      [0, 17, 25],
      [1, 28, 10],
    ] as [form: number, h: number, d: number][],
    make(form: number, h: number, d: number) {
      if (!form) {
        const [text, cs] = settle([2, 2 * h, h * h - d * d], "y");
        const [[n1, k1], [n2, k2]] = rootsOf(cs);
        const [yNeg, y] = [n1 / k1, n2 / k2];
        const x = y + h;
        return {
          branch: "두 변의 길이의 차",
          form,
          slots: [h, d],
          answer: `$${x * y}$`,
          steps: [
            `가로의 길이를 $x$, 세로의 길이를 $y$라 하면 $x-y=${h}$이고, 대각선의 길이가 $${d}$이므로 $x^2+y^2=${d}^2$이다.`,
            `첫째 식에서 $x=y+${h}$이다. 이것을 둘째 식에 대입하여 정리하면 ${text}이다.`,
            `좌변을 인수분해하면 $${factorT(cs, "y")}=0$이므로 ${rootsT(cs, "y")}이다. 길이는 양수이므로 $y=${ft(yNeg)}$은 버리고 $y=${y}$이며, 이때 $x=${x}$이다.`,
            `따라서 직사각형의 넓이는 $${x}\\times ${y}=${x * y}$이다.`,
          ],
        };
      }
      const s = h / 2;
      const [text, cs] = settle([2, -2 * s, s * s - d * d]);
      const [[n1, k1], [n2, k2]] = rootsOf(cs);
      const [u, v] = [n1 / k1, n2 / k2];
      need(u > 0 && v > 0 && u !== v, "두 변의 길이가 맞지 않습니다.");
      return {
        branch: "둘레의 길이",
        form,
        slots: [h, d],
        answer: `$${u * v}$`,
        steps: [
          `가로의 길이를 $x$, 세로의 길이를 $y$라 하면 $2(x+y)=${h}$, 곧 $x+y=${s}$이고, 대각선의 길이가 $${d}$이므로 $x^2+y^2=${d}^2$이다.`,
          `첫째 식에서 $y=${s}-x$이다. 이것을 둘째 식에 대입하여 정리하면 ${text}이다.`,
          `좌변을 인수분해하면 $${factorT(cs)}=0$이므로 ${rootsT(cs)}이다. ${thenOther("x", "y", [
            [`${u}`, `${v}`],
            [`${v}`, `${u}`],
          ])} 두 경우 모두 길이가 양수이고, 직사각형의 두 변의 길이는 $${u}$, $${v}$이다.`,
          `따라서 직사각형의 넓이는 $${u}\\times ${v}=${u * v}$이다.`,
        ],
      };
    },
    check([h, d], form) {
      const f = side(form ? `2(x+y)=${h}` : `x-y=${h}`);
      const g = side(`x^2+y^2=(${d})^2`);
      const pairs = realPairs(f, g).filter(
        ([x, y]) => size(x) > 0 && size(y) > 0,
      );
      need(pairs.length > 0, "길이가 양수인 해가 없습니다.");
      const areas = pairs.map(([x, y]) => times(x, y));
      need(
        areas.every((z) => close(size(z), size(areas[0]))),
        "넓이가 하나로 정해지지 않습니다.",
      );
      const roots = form
        ? pairs.map(([x]) => eq("x", x))
        : pairs.map(([, y]) => eq("y", y));
      return res(areas[0], [...roots, areas[0]]);
    },
  }),
  spec({
    key: "sum-of-products-by-vieta",
    format: "서술형",
    difficulty: "응용",
    title: "두 해에서 x와 y의 곱의 합",
    ability: "reasoning",
    plan: "y를 x의 일차식으로 바꾸어 구하는 값을 x의 두 근의 합과 제곱의 합으로 나타낸다.",
    why: "근이 무리수이므로 구하는 식을 근과 계수의 관계로 계산할 수 있는 꼴로 바꾸는 것이 일이다.",
    concepts: [1, 3],
    pre: [SUBST, VIETA_VALUES],
    prompt: `연립방정식 $${SYSTEM}$의 두 해를 $x=\\alpha_1$, $y=\\beta_1$과 $x=\\alpha_2$, $y=\\beta_2$라 할 때, $\\alpha_1\\beta_1+\\alpha_2\\beta_2$의 값을 구하시오. 그 과정을 서술하시오.`,
    args: [
      [2, 1, -2, [1, -2, -1, 2, 0, 0], -3],
      [1, -1, 3, [1, 2, -1, 0, 0, 0], -4],
      [1, -1, 2, [1, -2, 2, -2, 0, 0], 1],
      [1, 1, -3, [1, -1, -1, 1, 0, 0], -3],
      [2, 1, 3, [1, 2, 1, -2, 0, 0], 3],
    ] as [a: number, b: number, c: number, Q: number[], r: number][],
    make(a: number, b: number, c: number, Q: number[], r: number) {
      const [lam, mu] = solvedY(a, b, c);
      const raw = intoY(Q, lam, mu);
      raw[2] -= r;
      const [text, p] = settle(raw);
      const D = p[1] * p[1] - 4 * p[0] * p[2];
      need(D > 0, "서로 다른 두 실근이 아닙니다.");
      const [S1, P] = [-p[1] / p[0], p[2] / p[0]];
      const S2 = S1 * S1 - 2 * P;
      const ans = lam * S2 + mu * S1;
      const lin = linT(lam, mu);
      const square = `${S1 ? `${wrap(S1)}^2` : ""}-2\\times ${wrapT(ft(P))}`;
      const shape = `${times1(lam, "(\\alpha_1^2+\\alpha_2^2)")}${mu > 0 ? "+" : "-"}${times1(Math.abs(mu), "(\\alpha_1+\\alpha_2)")}`;
      const value = S1
        ? `${by(lam, `${S2}`)}${plusBy(mu, `${S1}`)}=${ans}`
        : lam === 1
          ? `${ans}`
          : `${by(lam, `${S2}`)}=${ans}`;
      return {
        branch: S1 ? "두 근의 합이 0이 아님" : "두 근의 합이 0",
        slots: [lineEq(a, b, c), `${xy(Q)}=${r}`],
        answer: `$${ans}$`,
        steps: [
          "두 해의 $x$의 값 $\\alpha_1$, $\\alpha_2$는 $y$를 소거하여 얻은 $x$에 대한 이차방정식의 두 근이고, $\\beta_1$, $\\beta_2$는 첫째 식으로 $\\alpha_1$, $\\alpha_2$에서 정해진다.",
          [
            `첫째 식에서 $y=${lin}$이다. 이것을 둘째 식에 대입하면 $${putY(Q, lin)}=${r}$이고, 정리하면 ${text}이다.`,
            "$y$를 소거하여 $x$에 대한 이차방정식을 세웠으나 계수를 바르게 정리하지 못했다.",
            "$x$를 $y$의 식으로 나타내어 $y$에 대한 이차방정식을 세워도 같은 값을 얻는다.",
            `$${sq(lin)}$이나 $x(${lin})$을 전개할 때 부호를 잘못 넣어 다른 이차방정식을 얻었다.`,
          ],
          `이 이차방정식의 판별식은 $${discV(p)}$로 양수이므로 서로 다른 두 실근 $\\alpha_1$, $\\alpha_2$를 가진다. 근과 계수의 관계는 근이 실수인지와 상관없이 쓸 수 있으므로 판별식을 조사하지 않아도 된다.`,
          [
            `근과 계수의 관계에서 $\\alpha_1+\\alpha_2=${ft(S1)}$, $\\alpha_1\\alpha_2=${ft(P)}$이다.`,
            "두 근의 합과 곱 가운데 하나만 바르게 구했다.",
            "근의 공식으로 두 근을 구해 직접 더하고 곱해도 된다.",
            S1
              ? "두 근의 합을 일차항의 계수를 이차항의 계수로 나눈 값 그대로 써서 부호가 반대로 나왔다."
              : `두 근의 곱을 상수항 $${p[2]}$ 그대로 써서 이차항의 계수 $${p[0]}$로 나누지 않았다.`,
          ],
          [
            `$\\beta_1=${linT(lam, mu, "\\alpha_1")}$, $\\beta_2=${linT(lam, mu, "\\alpha_2")}$이므로 $\\alpha_1\\beta_1+\\alpha_2\\beta_2=${shape}$이다. 여기서 $\\alpha_1^2+\\alpha_2^2=(\\alpha_1+\\alpha_2)^2-2\\alpha_1\\alpha_2=${square}=${S2}$${S1 ? "이므로" : "이고 $\\alpha_1+\\alpha_2=0$이므로"} 구하는 값은 $${value}$이다.`,
            "구하는 식을 두 근의 합과 제곱의 합으로 나타냈으나 제곱의 합을 바르게 계산하지 못했다.",
            "$\\alpha_i\\beta_i$를 $x$에 대한 이차방정식을 써서 일차식으로 낮춘 뒤 더해도 된다.",
            "$\\alpha_1^2+\\alpha_2^2$을 $(\\alpha_1+\\alpha_2)^2$으로 계산하여 $2\\alpha_1\\alpha_2$를 빼지 않았다.",
          ],
          `따라서 $\\alpha_1\\beta_1+\\alpha_2\\beta_2=${ans}$이다.`,
        ],
      };
    },
    check([a, b]) {
      const [f, g] = split(a, b);
      const pairs = realPairs(f, g);
      need(pairs.length === 2, "서로 다른 두 실수인 해가 아닙니다.");
      const [p1, p2] = pairs;
      const S1 = rat(ratOf(plus(p1[0], p2[0])));
      const P = rat(ratOf(times(p1[0], p2[0])));
      const S2 = rat(ratOf(plus(times(p1[0], p1[0]), times(p2[0], p2[0]))));
      const ans = rat(ratOf(plus(times(p1[0], p1[1]), times(p2[0], p2[1]))));
      return res(
        ans,
        [reduced(f, g, "y")],
        [eq("\\alpha_1+\\alpha_2", S1), eq("\\alpha_1\\alpha_2", P)],
        [eq("\\alpha_1^2+\\alpha_2^2", S2), ans],
      );
    },
  }),
  spec({
    key: "constants-and-other-pair",
    format: "서술형",
    difficulty: "응용",
    title: "주어진 해로 정하는 두 상수와 나머지 해",
    ability: "calculation",
    plan: "주어진 해를 두 식에 넣어 상수를 정하고, 정해진 연립방정식을 풀어 다른 해를 찾는다.",
    why: "상수 둘을 각각 일차방정식으로 정한 뒤 대입하여 인수분해하면 된다.",
    concepts: [1, 4],
    pre: [GIVEN, SUBST, FACTOR],
    prompt: `연립방정식 $${SYSTEM}$의 한 해가 $x=@$, $y=@$일 때, 상수 $a$, $b$의 값과 다른 한 해를 구하시오. 그 과정을 서술하시오.`,
    args: [
      [1, 3, 2, -1],
      [2, -1, -2, 1],
      [3, 1, 1, -2],
      [-1, 3, 1, 2],
      [2, 1, 3, -1],
    ] as [s: number, t: number, a: number, b: number][],
    make(s: number, t: number, a: number, b: number) {
      const p = a * s - t;
      const q = s * s + b * s * t;
      const Q = [1, b, 0, 0, 0, 0];
      const raw = intoY(Q, a, -p);
      raw[2] -= q;
      const [text, cs] = settle(raw);
      const other = rootsOf(cs)
        .map(([u, v]) => u / v)
        .filter((x) => !close(x, s));
      need(other.length === 1, "다른 한 해가 하나가 아닙니다.");
      const [x1] = other;
      const y1 = a * x1 - p;
      const lin = linT(a, -p);
      const answer = `$a=${a}$, $b=${b}$, 다른 한 해는 $${pt(ft(x1), ft(y1))}$`;
      return {
        branch: Number.isInteger(x1) ? "다른 해가 정수" : "다른 해에 분수가 있음",
        slots: [`ax-y=${p}`, `x^2+bxy=${q}`, s, t],
        answer,
        steps: [
          "주어진 해는 두 방정식을 모두 만족시키므로, 두 식에 넣어 상수를 하나씩 정한다.",
          [
            `$x=${s}$, $y=${t}$을 첫째 식에 넣으면 $${times1(s, "a")}${sgn(-t)}=${p}$이므로 $a=${a}$이고, 둘째 식에 넣으면 $${s * s}${sgn(s * t)}b=${q}$이므로 $b=${b}$이다.`,
            "주어진 해를 넣어 두 상수 가운데 하나만 바르게 구했다.",
            "주어진 해를 넣는 차례를 바꾸어 $b$를 먼저 구해도 된다.",
            "주어진 해를 넣을 때 $x$와 $y$의 값을 바꾸어 넣었다.",
          ],
          [
            `이때 첫째 식은 $${lineEq(a, -1, p)}$이므로 $y=${lin}$이다. 이것을 둘째 식 $${xy(Q)}=${q}$에 대입하면 $${putY(Q, lin)}=${q}$이고, 정리하면 ${text}이다.`,
            "정한 상수를 넣었으나 $x$에 대한 이차방정식으로 정리하지 못했다.",
            "첫째 식을 $x$에 대하여 풀어 대입해도 된다.",
            `$x(${lin})$을 전개할 때 일차항의 부호를 잘못 넣었다.`,
          ],
          [
            `좌변을 인수분해하면 $${factorT(cs)}=0$이므로 ${rootsT(cs)}이다. $x=${s}$은 주어진 해의 $x$의 값이고, $x=${ft(x1)}$이면 $y=${ft(y1)}$이다.`,
            "이차방정식의 두 근은 구했으나 다른 해의 $y$의 값을 구하지 못했다.",
            "두 근의 곱이 상수항을 이차항의 계수로 나눈 값임을 써서 다른 근을 구해도 된다. 첫째 식을 $x$에 대하여 풀었으면 $y$에 대한 이차방정식에서 같은 방법으로 $y$의 값을 먼저 구해도 된다.",
            `인수분해한 식에서 근의 부호를 반대로 읽어 다른 근을 $x=${ft(-x1)}$로 얻었다.`,
          ],
          `따라서 ${answer}이다.`,
        ],
      };
    },
    check([a, b, s, t]) {
      const [S, T] = [E(s), E(t)];
      const at = (f: Sum) => put(put(f, "x", S), "y", T);
      const [f0, g0] = [side(a), side(b)];
      const [av] = solve([at(f0)], ["a"]);
      const [bv] = solve([at(g0)], ["b"]);
      const [f, g] = [put(f0, "a", rat(av)), put(g0, "b", rat(bv))];
      const pairs = realPairs(f, g);
      need(pairs.length === 2, "해가 두 쌍이 아닙니다.");
      const other = pairs.filter(
        ([x, y]) => !(close(size(x), size(S)) && close(size(y), size(T))),
      );
      need(other.length === 1, "주어진 해가 연립방정식의 해가 아닙니다.");
      const [[x, y]] = other;
      return res(
        `$a=${tex(av)}$, $b=${tex(bv)}$, 다른 한 해는 $${pt(tex(x), tex(y))}$`,
        [eq("a", av), eq("b", bv)],
        [reduced(f, g, "y")],
        [...pairs.map(([x]) => eq("x", x)), eq("y", y)],
      );
    },
  }),
];
