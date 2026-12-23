/** HC10209 이차방정식의 근과 계수의 관계 — 기본, 응용, 심화하 */
import {
  E,
  eq,
  int,
  minus,
  n,
  need,
  only,
  plus,
  put,
  range,
  rat,
  res,
  scale,
  times,
  total,
  val,
  type Sum,
} from "../../check";
import { P, sgn, wrap } from "../../mp";
import { spec, type HighSpec } from "../../spec";
import { boxed, list, split } from "../kit";
import {
  gadd,
  isReal,
  mul,
  ndiv,
  quadRoots,
  show,
  whole,
} from "../equations/check";
import { factored } from "../equations/kit";
import { X, intRoots, kindOf, powerSum, size, sumProduct } from "./check";
import {
  PRE,
  PROD,
  SUM,
  bySP,
  disc,
  head,
  lead,
  over,
  paren,
  powerBase,
  tri,
  vieta,
} from "./kit";

type Tri = readonly [a: number, b: number, c: number];
const A = "\\alpha";
const B = "\\beta";
const ROOTS = "두 근을 $\\alpha$, $\\beta$라 할 때";
/** 두 근을 실제로 구해 더하고 곱한 값 */
const both = (f: Sum) => {
  const [s, p] = sumProduct(f);
  return [eq(SUM, s), eq(PROD, p)];
};

/* ── 두 근에 대한 명제 ── x^2-Sx+P=0, S와 P는 실수 */
const claims: readonly (readonly [string, boolean, string, string])[] = [
  [
    "두 근이 허근이면 $\\alpha\\beta$는 양수이다.",
    true,
    "두 근이 허근이면 $(\\alpha+\\beta)^2-4\\alpha\\beta$가 음수이고 $(\\alpha+\\beta)^2$은 $0$ 이상이므로 $\\alpha\\beta$는 양수이다.",
    "판별식이 음수인 조건에서 두 근의 곱의 부호를 끌어내지 못했다.",
  ],
  [
    "$\\alpha+\\beta=0$이면 두 근은 모두 실수이다.",
    false,
    "$x^2+1=0$의 두 근은 $i$와 $-i$로 합이 $0$이지만 실수가 아니다.",
    "합이 0인 두 수를 실수로만 생각했다.",
  ],
  [
    "$\\alpha\\beta$가 음수이면 두 근은 서로 다른 실수이다.",
    true,
    "$(\\alpha+\\beta)^2$은 $0$ 이상이고 $-4\\alpha\\beta$는 양수이므로 판별식 $(\\alpha+\\beta)^2-4\\alpha\\beta$가 양수이다.",
    "두 근의 곱이 음수일 때 판별식의 부호를 확인하지 않았다.",
  ],
  [
    "$\\alpha\\beta$가 양수이면 두 근은 모두 실수이다.",
    false,
    "$x^2+x+1=0$에서 $\\alpha\\beta=1$이지만 판별식이 $-3$이므로 두 근은 허근이다.",
    "두 근의 곱이 양수이면 부호가 같은 두 실수라고 단정했다.",
  ],
  [
    "$\\alpha^2+\\beta^2$이 음수이면 두 근은 허근이다.",
    true,
    "두 근이 실수이면 $\\alpha^2+\\beta^2$은 $0$ 이상이므로, 이 값이 음수이면 두 근은 실수가 아니다.",
    "실수의 제곱의 합이 0 이상임을 쓰지 않았다.",
  ],
  [
    "두 근이 허근이면 $\\alpha^2+\\beta^2$은 음수이다.",
    false,
    "$x^2-2x+2=0$의 두 근은 허근이지만 $\\alpha^2+\\beta^2=2^2-2\\times 2=0$이다.",
    "허수의 제곱의 합은 늘 음수라고 보았다.",
  ],
  [
    "두 근이 허근이고 $\\alpha+\\beta=2$이면 $\\alpha\\beta>1$이다.",
    true,
    "두 근이 허근이므로 $2^2-4\\alpha\\beta<0$이고, 이를 풀면 $\\alpha\\beta>1$이다.",
    "두 근의 합과 곱으로 판별식을 나타내지 않았다.",
  ],
  [
    "두 근이 실수이고 $|\\alpha|=|\\beta|$이면 $\\alpha+\\beta=0$이다.",
    false,
    "$x^2-2x+1=0$은 중근 $x=1$을 가지므로 $\\alpha=\\beta=1$이고 합은 $2$이다.",
    "두 근이 같은 경우를 살피지 않았다.",
  ],
];
const holds: readonly ((s: number, p: number) => boolean)[] = [
  (s, p) => s * s >= 4 * p || p > 0,
  (s, p) => s !== 0 || s * s >= 4 * p,
  (s, p) => p >= 0 || s * s > 4 * p,
  (s, p) => p <= 0 || s * s >= 4 * p,
  (s, p) => s * s - 2 * p >= 0 || s * s < 4 * p,
  (s, p) => s * s >= 4 * p || s * s - 2 * p < 0,
  (s, p) => s * s >= 4 * p || s !== 2 || p > 1,
  (s, p) => {
    const d = s * s - 4 * p;
    if (d < 0) return true;
    const [u, v] = [(s + Math.sqrt(d)) / 2, (s - Math.sqrt(d)) / 2];
    return Math.abs(Math.abs(u) - Math.abs(v)) > 1e-9 || s === 0;
  },
];
const boxes = [
  [0, 1, 2],
  [3, 5, 4],
  [1, 6, 7],
  [2, 4, 6],
  [0, 7, 5],
];

export const basics: readonly HighSpec[] = [
  /* ── 기본 ── */
  spec({
    key: "sum-of-reciprocals",
    format: "객관식",
    difficulty: "기본",
    title: "이차방정식의 두 근의 역수의 합",
    ability: "calculation",
    plan: "두 근의 합과 곱을 계수에서 읽고 통분한 식에 넣는다.",
    why: "근과 계수의 관계를 쓰고 역수의 합을 통분하면 바로 구할 수 있다.",
    concepts: [1, 2],
    pre: ["h1-01-04-c3", PRE.quadratic],
    prompt: `이차방정식 $@=0$의 ${ROOTS}, $\\dfrac{1}{\\alpha}+\\dfrac{1}{\\beta}$의 값은?`,
    args: [
      [3, -5, 1, 4],
      [1, 4, -2, 3],
      [5, 6, 2, 0],
      [3, -8, -2, 1],
      [4, 3, -3, 2],
    ] as [a: number, b: number, c: number, less: number][],
    make(a: number, b: number, c: number, less: number) {
      const w = -b / c;
      return {
        branch: w > 0 ? "값이 양수" : "값이 음수",
        slots: [tri(a, b, c)],
        answer: `$${w}$`,
        steps: [
          vieta(a, b, c),
          `두 역수의 합을 통분하면 $\\dfrac{1}{\\alpha}+\\dfrac{1}{\\beta}=\\dfrac{\\alpha+\\beta}{\\alpha\\beta}$이다.`,
          `두 값을 넣으면 $${paren(over(-b, a))}\\div ${paren(over(c, a))}=${w}$이다.`,
        ],
        wrong: split(
          w,
          [
            [-w, "두 근의 합의 부호를 바꾸지 않았다."],
            [w - 1, "통분할 때 분자를 1만큼 작게 계산했다."],
            [w + 1, "두 근의 합에 1을 더하여 계산했다."],
            [w * 2, "두 역수의 합을 두 번 더했다."],
            [w - 3, "이차항의 계수를 분자에서 빼고 계산했다."],
            [w + 3, "이차항의 계수를 분자에 더하고 계산했다."],
            [w - 5, "상수항의 부호를 잘못 읽고 계산했다."],
            [w + 5, "일차항의 계수의 부호를 잘못 읽고 계산했다."],
          ],
          less,
        ),
      };
    },
    check([s]) {
      const f = E(s);
      const [z, w] = quadRoots(f).map(size);
      const v = gadd(ndiv([1, 0], z), ndiv([1, 0], w));
      need(whole(v[1]) === 0);
      return res(whole(v[0]), both(f));
    },
  }),
  spec({
    key: "odd-one-out-by-sum",
    format: "객관식",
    difficulty: "기본",
    title: "두 근의 합이 정해진 값이 아닌 이차방정식 고르기",
    ability: "understanding",
    plan: "이차항의 계수로 나누어 보기의 두 근의 합을 각각 구하고 견준다.",
    why: "이차항의 계수가 1이 아닌 식에서 합을 바르게 읽는지만 확인하면 된다.",
    concepts: [1],
    pre: [PRE.quadratic, PRE.solution],
    prompt: `다음 이차방정식 가운데 두 근의 합이 $@$이 아닌 것은?`,
    args: [
      [
        [
          [1, 2, -3],
          [1, -2, -5],
          [2, -4, 1],
          [-1, 2, 7],
          [3, -6, -2],
        ],
      ],
      [
        [
          [3, -9, 1],
          [1, 3, 1],
          [2, 6, -5],
          [-1, -3, 4],
          [3, 9, 2],
        ],
      ],
      [
        [
          [3, -2, -2],
          [2, -3, -1],
          [4, -6, 1],
          [-2, 3, 5],
          [6, -9, -2],
        ],
      ],
      [
        [
          [2, -1, 1],
          [2, 1, -3],
          [4, 2, -1],
          [-2, -1, 6],
          [6, 3, 1],
        ],
      ],
      [
        [
          [4, -1, 3],
          [1, -4, 1],
          [2, -8, 3],
          [-1, 4, 2],
          [3, -12, 5],
        ],
      ],
    ] as [rows: Tri[]][],
    make(rows: Tri[]) {
      const [odd, ...rest] = rows;
      const s = over(-rest[0][1], rest[0][0]);
      const sum = ([a, b]: Tri) => over(-b, a);
      return {
        branch: s.includes("dfrac") ? "합이 분수" : "합이 정수",
        slots: [s],
        answer: `$${tri(...odd)}=0$`,
        steps: [
          `이차방정식 $ax^2+bx+c=0$의 두 근의 합은 $-\\dfrac{b}{a}$이다.`,
          `보기의 두 근의 합을 구하면 ${rest.map((r) => `$${tri(...r)}=0$`).join(", ")}에서는 모두 $${s}$이다.`,
          `$${tri(...odd)}=0$에서는 두 근의 합이 $${sum(odd)}$이므로 구하는 방정식은 $${tri(...odd)}=0$이다.`,
        ],
        wrong: rest.map((r) => [
          `$${tri(...r)}=0$`,
          r[0] < 0
            ? "이차항의 계수의 부호를 빠뜨리고 합을 구했다."
            : r[0] === 1
              ? "일차항의 계수의 부호를 바꾸지 않고 합을 구했다."
              : `$${-r[1]}$을 $${r[0]}$으로 나누지 않고 두 근의 합으로 보았다.`,
        ]),
      };
    },
    check([s], _, choices) {
      const want = E(s);
      const f = (c: string) => E(c.replace(/\$/g, "").replace(/=0$/, ""));
      const other = choices.filter(
        (c) => minus(sumProduct(f(c))[0], want).size,
      );
      return res(only(other), [want, sumProduct(f(only(other)))[0]]);
    },
  }),
  spec({
    key: "other-root-from-sum",
    format: "단답형",
    difficulty: "기본",
    title: "한 근을 알 때 합에서 얻는 다른 근과 상수항",
    ability: "understanding",
    plan: "두 근의 합에서 다른 근을 먼저 구하고 두 근의 곱으로 상수를 정한다.",
    why: "한 근이 주어져 있으므로 합과 곱을 차례로 쓰면 된다.",
    concepts: [1, 3],
    pre: [PRE.byRoot, PRE.linear],
    prompt: `이차방정식 $@+k=0$의 한 근이 $@$이고 다른 한 근이 $\\beta$일 때, $k+\\beta$의 값을 구하시오. (단, $k$는 상수이다.)`,
    args: [
      [-7, 3],
      [2, -5],
      [-1, 4],
      [6, -2],
      [-3, -2],
    ] as [b: number, r: number][],
    make(b: number, r: number) {
      const t = -b - r;
      const k = r * t;
      return {
        branch: k > 0 ? "상수가 양수" : "상수가 음수",
        slots: [tri(1, b, 0), r],
        answer: `$${k + t}$`,
        steps: [
          `두 근의 합은 $${-b}$이므로 $${r}+\\beta=${-b}$에서 $\\beta=${t}$이다.`,
          `두 근의 곱은 $k$이므로 $k=${wrap(r)}\\times ${wrap(t)}=${k}$이다.`,
          `따라서 $k+\\beta=${k}+${wrap(t)}=${k + t}$이다.`,
        ],
      };
    },
    check([s, r]) {
      const f = plus(E(s), E("k"));
      const at = put(f, "x", int(r));
      const k = -int(put(at, "k", 0));
      const two = intRoots(put(f, "k", k));
      const t =
        two.length === 1 ? two[0] : only(two.filter((v) => v !== int(r)));
      return res(k + t, [eq("k", k), eq(B, t)]);
    },
  }),
  spec({
    key: "coefficients-from-sum-and-product",
    format: "단답형",
    difficulty: "기본",
    title: "두 근의 합과 곱에서 정하는 두 계수",
    ability: "calculation",
    plan: "합과 곱을 계수의 식으로 나타내어 두 계수를 각각 구한다.",
    why: "근과 계수의 관계를 계수에 대한 두 일차방정식으로 읽으면 된다.",
    concepts: [1, 3],
    pre: [PRE.quadratic, PRE.linear],
    prompt: `이차방정식 $@x^2+ax+b=0$의 두 근의 합이 $@$, 두 근의 곱이 $@$일 때, 두 상수 $a$, $b$에 대하여 $a+b$의 값을 구하시오.`,
    args: [
      [2, -3, -8],
      [3, 6, -1],
      [2, 5, 4],
      [4, -2, -3],
      [5, 10, -4],
    ] as [m: number, a: number, b: number][],
    make(m: number, a: number, b: number) {
      return {
        branch: a > 0 ? "두 근의 합이 음수" : "두 근의 합이 양수",
        slots: [m, over(-a, m), over(b, m)],
        answer: `$${a + b}$`,
        steps: [
          `근과 계수의 관계에서 두 근의 합은 $-\\dfrac{a}{${m}}$이고 두 근의 곱은 $\\dfrac{b}{${m}}$이다.`,
          `$-\\dfrac{a}{${m}}=${over(-a, m)}$에서 $a=${a}$이고, $\\dfrac{b}{${m}}=${over(b, m)}$에서 $b=${b}$이다.`,
          `따라서 $a+b=${a}+${wrap(b)}=${a + b}$이다.`,
        ],
      };
    },
    check([m, s, t]) {
      // 두 근 u, v에 대하여 m(x-u)(x-v)를 전개한 식과 견준다.
      const [a, b] = [scale(times(E(m), E(s)), -1), times(E(m), E(t))];
      const f = total(times(E(m), E("x^2")), times(a, X), b);
      const [x, y] = sumProduct(f);
      need(!minus(x, E(s)).size && !minus(y, E(t)).size);
      return res(plus(a, b), [eq("a", a), eq("b", b), E(s), E(t)]);
    },
  }),
  spec({
    key: "sum-of-squares-and-square-of-difference",
    format: "서술형",
    difficulty: "기본",
    title: "두 근의 제곱의 합과 차의 제곱",
    ability: "calculation",
    plan: "합과 곱을 구한 뒤 곱셈 공식의 변형에 넣어 두 값을 차례로 구한다.",
    why: "두 근을 직접 구하지 않고 합과 곱만으로 식의 값을 계산하면 된다.",
    concepts: [1, 2],
    pre: [PRE.symmetric, "m3-02-01-c9"],
    prompt: `이차방정식 $@=0$의 ${ROOTS}, $\\alpha^2+\\beta^2$과 $(\\alpha-\\beta)^2$의 값을 각각 구하고, 그 과정을 서술하시오.`,
    args: [
      [1, -4, 1],
      [2, -6, 3],
      [1, 3, 5],
      [2, 4, -1],
      [1, -1, -3],
    ] as Tri[],
    make(a: number, b: number, c: number) {
      const [S, T] = [over(-b, a), over(c, a)];
      const u = (b * b) / (a * a) - (2 * c) / a;
      const v = (b * b) / (a * a) - (4 * c) / a;
      return {
        branch: v > 0 ? "두 근이 실수" : "두 근이 허수",
        slots: [tri(a, b, c)],
        answer: `$\\alpha^2+\\beta^2=${u}$, $(\\alpha-\\beta)^2=${v}$`,
        steps: [
          [
            vieta(a, b, c),
            `두 근의 합과 곱 가운데 하나를 바르게 구했다.`,
            `근의 공식으로 두 근을 구하여 더하고 곱해도 된다.`,
            `두 근의 합의 부호를 바꾸지 않았다.`,
          ],
          `$(\\alpha+\\beta)^2=\\alpha^2+2\\alpha\\beta+\\beta^2$이므로 $\\alpha^2+\\beta^2=(\\alpha+\\beta)^2-2\\alpha\\beta$이다.`,
          [
            `두 값을 넣으면 $\\alpha^2+\\beta^2=${powerBase(S)}^2-2\\times ${paren(T)}=${u}$이다.`,
            `제곱의 합을 합과 곱의 식으로 바꾸었으나 값을 잘못 계산했다.`,
            `두 근이 방정식을 만족함을 이용하여 차수를 낮추어도 된다.`,
            `$2\\alpha\\beta$를 빼지 않고 더했다.`,
          ],
          `또 $(\\alpha-\\beta)^2=\\alpha^2+\\beta^2-2\\alpha\\beta$이다.`,
          [
            `앞에서 구한 값을 넣으면 $(\\alpha-\\beta)^2=${u}-2\\times ${paren(T)}=${v}$이다.`,
            `차의 제곱을 이미 구한 값의 식으로 바꾸었으나 값을 잘못 계산했다.`,
            `$(\\alpha+\\beta)^2-4\\alpha\\beta$에 바로 넣어도 된다.`,
            `차의 제곱에서 곱의 항을 한 번만 뺐다.`,
          ],
        ],
      };
    },
    check([s]) {
      const f = E(s);
      const [z, w] = quadRoots(f);
      const u = plus(mul(z, z), mul(w, w));
      const gap = minus(z, w);
      const v = mul(gap, gap);
      return res(
        `$\\alpha^2+\\beta^2=${show(u)}$, $(\\alpha-\\beta)^2=${show(v)}$`,
        both(f),
        eq("\\alpha^2+\\beta^2", u),
        eq("(\\alpha-\\beta)^2", v),
      );
    },
  }),
  spec({
    key: "sum-is-multiple-of-product",
    format: "서술형",
    difficulty: "기본",
    title: "두 근의 합이 곱의 몇 배일 때의 상수",
    ability: "understanding",
    plan: "합과 곱을 문자의 식으로 나타내고 주어진 관계를 일차방정식으로 옮겨 푼다.",
    why: "계수에 문자가 있어도 합과 곱을 읽어 일차방정식 하나를 세우면 된다.",
    concepts: [1, 3],
    pre: [PRE.linear, PRE.solution],
    prompt: `이차방정식 $x^2-(m@)x@m@=0$의 두 근의 합이 두 근의 곱의 $@$배일 때, 상수 $m$의 값을 구하고, 그 과정을 서술하시오.`,
    args: [
      [5, 1, 1, 2],
      [-3, 2, 3, 2],
      [2, -1, 4, 2],
      [3, 1, -3, 3],
      [4, 1, -4, 3],
    ] as [u: number, v: number, w: number, k: number][],
    make(u: number, v: number, w: number, k: number) {
      const m = (k * w - u) / (1 - k * v);
      const [S, T] = [m + u, v * m + w];
      const last = P.coef([v, w], "m").tex;
      return {
        branch: m > 0 ? "상수가 양수" : "상수가 음수",
        slots: [sgn(u), lead(v), sgn(w), k],
        answer: `$${m}$`,
        steps: [
          [
            `두 근을 $\\alpha$, $\\beta$라 하면 $${SUM}=m${sgn(u)}$, $${PROD}=${last}$이다.`,
            `두 근의 합과 곱 가운데 하나만 바르게 나타냈다.`,
            `두 근을 문자로 두고 인수분해된 식을 전개하여 견주어도 된다.`,
            `두 근의 합을 $-m${sgn(-u)}$로 썼다.`,
          ],
          [
            `두 근의 합이 곱의 $${k}$배이므로 $m${sgn(u)}=${k}(${last})$이다.`,
            `합과 곱의 관계를 등식으로 옮겼으나 $m$의 식을 넣을 때 괄호를 빠뜨렸다.`,
            `곱을 합으로 나눈 비로 식을 세워도 된다.`,
            `곱이 합의 $${k}$배라고 거꾸로 옮겼다.`,
          ],
          `괄호를 풀면 $m${sgn(u)}=${P.coef([k * v, k * w], "m").tex}$이다.`,
          [
            `이 일차방정식을 풀면 $m=${m}$이다.`,
            `일차방정식을 바르게 이항했으나 마지막 계산이 틀렸다.`,
            `양변에 같은 수를 더하고 빼는 과정으로 풀어도 된다.`,
            `괄호를 풀 때 상수항에 $${k}$를 곱하지 않았다.`,
          ],
          `이때 주어진 방정식은 $${bySP(S, T)}=0$이고 두 근의 합 $${S}$는 두 근의 곱 $${T}$의 $${k}$배이므로 조건에 맞는다.`,
        ],
      };
    },
    check([u, v, w, k]) {
      const f = total(
        E("x^2"),
        times(scale(E(`m${u}`), -1), X),
        E(`${v}m${w}`),
      );
      const good = range(-40, 40).filter((m) => {
        const [s, t] = sumProduct(put(f, "m", m));
        return !minus(s, times(t, E(k))).size;
      });
      const m = only(good);
      const [s, t] = [E(`m${u}`), E(`${v}m${w}`)];
      return res(m, [eq(SUM, s), eq(PROD, t)], times(t, E(k)), eq("m", m));
    },
  }),
  /* ── 응용 ── */
  spec({
    key: "sum-of-cubes",
    format: "객관식",
    difficulty: "응용",
    title: "이차방정식의 두 근의 세제곱의 합",
    ability: "calculation",
    plan: "세제곱의 합을 합과 곱의 식으로 바꾸어 계산한다.",
    why: "두 근을 구하지 않고 곱셈 공식의 변형을 골라 써야 한다.",
    concepts: [1, 2],
    pre: [PRE.cube, PRE.quadratic],
    prompt: `이차방정식 $@=0$의 ${ROOTS}, $\\alpha^3+\\beta^3$의 값은?`,
    args: [
      [-3, 1, 2],
      [2, -1, 1],
      [-4, 2, 0],
      [-1, 3, 4],
      [5, 3, 3],
    ] as [b: number, c: number, less: number][],
    make(b: number, c: number, less: number) {
      const S = -b;
      const w = S ** 3 - 3 * c * S;
      return {
        branch: disc(1, b, c) > 0 ? "두 근이 실수" : "두 근이 허수",
        slots: [tri(1, b, c)],
        answer: `$${w}$`,
        steps: [
          vieta(1, b, c),
          `$\\alpha^3+\\beta^3=(\\alpha+\\beta)^3-3\\alpha\\beta(\\alpha+\\beta)$로 고칠 수 있다.`,
          `두 값을 넣으면 $${wrap(S)}^3-3\\times ${wrap(c)}\\times ${wrap(S)}=${S ** 3}${sgn(-3 * c * S)}=${w}$이다.`,
        ],
        wrong: split(
          w,
          [
            [S ** 3, "세 배의 곱을 빼지 않고 합만 세제곱했다."],
            [S ** 3 + 3 * c * S, "세 배의 곱을 빼지 않고 더했다."],
            [-w, "두 근의 합의 부호를 바꾸지 않았다."],
            [S ** 3 - c * S, "곱셈 공식의 변형에서 계수 3을 빠뜨렸다."],
            [S ** 3 - 3 * c, "두 근의 합을 곱하지 않고 곱만 뺐다."],
            [S ** 3 - 2 * c * S, "제곱의 합의 변형과 섞어 계수를 2로 썼다."],
          ],
          less,
        ),
      };
    },
    check([s]) {
      const f = E(s);
      return res(powerSum(f, 3), both(f));
    },
  }),
  spec({
    key: "ratio-of-two-roots",
    format: "객관식",
    difficulty: "응용",
    title: "두 근의 비가 주어진 이차방정식의 상수항",
    ability: "problem_solving",
    plan: "비에 맞게 두 근을 한 문자로 두고 합에서 문자를, 곱에서 상수를 구한다.",
    why: "비를 한 문자로 나타내어 두 관계식을 차례로 연결해야 한다.",
    concepts: [1, 3],
    pre: [PRE.linear, PRE.solution],
    prompt: `이차방정식 $@+k=0$의 두 근의 비가 $@:@$일 때, 상수 $k$의 값은?`,
    args: [
      [1, 2, 3, 3],
      [2, 3, -2, 4],
      [1, 3, 4, 1],
      [3, 4, -1, 2],
      [2, 5, 2, 0],
    ] as [m: number, l: number, t: number, less: number][],
    make(m: number, l: number, t: number, less: number) {
      const S = (m + l) * t;
      const k = m * l * t * t;
      const one = (c: number) => `${head(c)}t`;
      return {
        branch: t > 0 ? "두 근이 양수" : "두 근이 음수",
        slots: [tri(1, -S, 0), m, l],
        answer: `$${k}$`,
        steps: [
          `두 근의 비가 $${m}:${l}$이므로 두 근을 $${one(m)}$, $${one(l)}$로 놓을 수 있다. 이때 $t$는 $0$이 아니다.`,
          `두 근의 합은 $${S}$이므로 $${one(m)}+${one(l)}=${S}$에서 $t=${t}$이다.`,
          `두 근은 $${m * t}$, $${l * t}$이고 $k$는 두 근의 곱이므로 $k=${wrap(m * t)}\\times ${wrap(l * t)}=${k}$이다.`,
        ],
        wrong: split(
          k,
          [
            [-k, "두 근의 곱의 부호를 바꾸었다."],
            [m * l * Math.abs(t), "비를 나타낸 문자를 한 번만 곱했다."],
            [k + Math.abs(S), "두 근의 곱에 합을 더했다."],
            [k - Math.abs(S), "두 근의 곱에서 합을 뺐다."],
            [k * 2, "두 근의 곱을 두 배로 계산했다."],
            [k + 3, "두 근 가운데 하나를 잘못 구했다."],
            [k - 3, "비에 맞는 두 근을 잘못 정했다."],
          ],
          less,
        ),
      };
    },
    check([s, m, l]) {
      const f = plus(E(s), E("k"));
      const [u, v] = [E(m), E(l)];
      const good = range(-150, 150).filter((k) => {
        if (!k) return false;
        const [z, w] = quadRoots(put(f, "k", k));
        return [
          [z, w],
          [w, z],
        ].some(([a, b]) => !minus(times(a, v), times(b, u)).size);
      });
      const k = only(good);
      return res(k, [eq("k", k), ...intRoots(put(f, "k", k)), E(`${m}t`)]);
    },
  }),
  spec({
    key: "difference-of-roots-given",
    format: "단답형",
    difficulty: "응용",
    title: "두 근의 차에서 구하는 일차항의 계수",
    ability: "understanding",
    plan: "차의 제곱을 합과 곱의 식으로 바꾸어 일차항의 계수를 구한다.",
    why: "차에 대한 조건을 합과 곱에 대한 식으로 옮기고 부호 조건을 살펴야 한다.",
    concepts: [1, 2, 3],
    pre: ["m3-02-01-c9", PRE.squareRoot],
    prompt: `이차방정식 $x^2-kx@=0$의 두 근의 차가 $@$일 때, 양수 $k$의 값을 구하시오.`,
    args: [
      [6, 1],
      [-4, 5],
      [10, 3],
      [-12, 8],
      [8, 2],
    ] as [c: number, d: number][],
    make(c: number, d: number) {
      const k = Math.sqrt(d * d + 4 * c);
      return {
        branch: c > 0 ? "두 근의 곱이 양수" : "두 근의 곱이 음수",
        slots: [sgn(c), d],
        answer: `$${k}$`,
        steps: [
          `두 근을 $\\alpha$, $\\beta$라 하면 $${SUM}=k$, $${PROD}=${c}$이다.`,
          `두 근의 차가 $${d}$이므로 $(\\alpha-\\beta)^2=${d}^2$이고, $(\\alpha-\\beta)^2=(\\alpha+\\beta)^2-4\\alpha\\beta$이다.`,
          `따라서 $k^2-4\\times ${wrap(c)}=${d * d}$에서 $k^2=${k * k}$이다.`,
          `$k$는 양수이므로 $k=${k}$이다.`,
        ],
      };
    },
    check([c, d]) {
      const f = E(`x^2-kx${c}`);
      const good = range(1, 60).filter((k) => {
        const g = put(f, "k", k);
        if (kindOf(g) < 0) return false;
        const [z, w] = quadRoots(g);
        return !minus(minus(z, w), E(d)).size;
      });
      const k = only(good);
      return res(k, [eq(PROD, E(`0${c}`)), eq("k^2", k * k), eq("k", k)]);
    },
  }),
  spec({
    key: "reduce-before-multiplying",
    format: "단답형",
    difficulty: "응용",
    title: "근을 대입하여 차수를 낮춘 두 식의 곱",
    ability: "reasoning",
    plan: "두 근이 방정식을 만족함을 이용해 각 인수를 일차식으로 바꾼 뒤 합과 곱을 쓴다.",
    why: "전개하기 전에 근의 뜻으로 식을 간단히 하는 판단이 필요하다.",
    concepts: [1, 4],
    pre: [PRE.byRoot, PRE.expand],
    prompt: `이차방정식 $@=0$의 ${ROOTS}, $(\\alpha^2@\\alpha@)(\\beta^2@\\beta@)$의 값을 구하시오.`,
    args: [
      [3, -2, 1, 4],
      [-5, 3, 2, -1],
      [-1, 4, -1, 3],
      [2, 6, 3, -2],
      [-4, -1, 1, -3],
    ] as [b: number, c: number, s: number, u: number][],
    make(b: number, c: number, s: number, u: number) {
      const w = s * s * c - s * u * b + u * u;
      const [m, k] = [b + s, c + u];
      const line = (l: string) => `${head(s)}${l}${sgn(u)}`;
      return {
        branch:
          s > 0 ? "남은 일차항의 계수가 양수" : "남은 일차항의 계수가 음수",
        slots: [tri(1, b, c), lead(m), sgn(k), lead(m), sgn(k)],
        answer: `$${w}$`,
        steps: [
          `$\\alpha$는 주어진 방정식의 근이므로 $\\alpha^2${lead(b)}\\alpha${sgn(c)}=0$이다. 따라서 $\\alpha^2${lead(m)}\\alpha${sgn(k)}=${line(A)}$이다.`,
          `$\\beta$도 근이므로 같은 방법으로 $\\beta^2${lead(m)}\\beta${sgn(k)}=${line(B)}$이다.`,
          `또 $${SUM}=${-b}$, $${PROD}=${c}$이다.`,
          `따라서 구하는 값은 $(${line(A)})(${line(B)})=${head(s * s)}\\alpha\\beta${lead(s * u)}(\\alpha+\\beta)+${u * u}=${s * s * c}${sgn(-s * u * b)}+${u * u}=${w}$이다.`,
        ],
      };
    },
    check([s, m, k, m2, k2]) {
      const f = E(s);
      const [z, w] = quadRoots(f);
      const one = put(E(`x^2${m}x${k}`), "x", z);
      const two = put(E(`x^2${m2}x${k2}`), "x", w);
      return res(mul(one, two), both(f));
    },
  }),
  spec({
    key: "one-root-linear-in-other",
    format: "서술형",
    difficulty: "응용",
    title: "한 근이 다른 근의 몇 배보다 크거나 작을 때",
    ability: "problem_solving",
    plan: "두 근의 관계와 합을 연립하여 두 근을 구하고 곱에서 상수를 정한다.",
    why: "말로 주어진 관계를 식으로 옮기고 합과 연립하여 풀어야 한다.",
    concepts: [1, 3],
    pre: ["m2-03-02-c2", PRE.linear],
    prompt: ["크다", "작다"].map(
      (w) =>
        `이차방정식 $@+k=0$의 두 근 가운데 한 근이 다른 한 근의 $@$배보다 $@$만큼 ${w}. 두 근과 상수 $k$의 값을 구하고, 그 과정을 서술하시오.`,
    ),
    args: [
      [2, 3, 1],
      [3, -3, 4],
      [2, 4, -3],
      [4, 1, -6],
      [2, -5, 3],
    ] as [m: number, r: number, h: number][],
    make(m: number, r: number, h: number) {
      const t = m * r + h;
      const S = r + t;
      const k = r * t;
      return {
        branch: k > 0 ? "두 근의 부호가 같음" : "두 근의 부호가 다름",
        form: h > 0 ? 0 : 1,
        slots: [tri(1, -S, 0), m, Math.abs(h)],
        answer: `$k=${k}$, 두 근 ${list([r, t].sort((x, y) => x - y))}`,
        steps: [
          [
            `다른 한 근을 $t$라 하면 한 근은 $${m}t${sgn(h)}$이다.`,
            `두 근을 한 문자로 나타내려고 했으나 더하거나 빼는 수를 빠뜨렸다.`,
            `두 근을 $\\alpha$, $t$로 두고 $\\alpha=${m}t${sgn(h)}$를 세워도 된다.`,
            `더하거나 뺄 수의 부호를 거꾸로 썼다.`,
          ],
          [
            `두 근의 합은 $${S}$이므로 $(${m}t${sgn(h)})+t=${S}$이다.`,
            `두 근의 합은 계수에서 바르게 읽었으나 $t$에 대한 식을 세우지 못했다.`,
            `한 근을 방정식에 대입한 식과 연립해도 된다.`,
            `두 근의 합의 부호를 바꾸지 않았다.`,
          ],
          `정리하면 $${m + 1}t=${S - h}$이므로 $t=${r}$이다.`,
          `한 근은 $${m}\\times ${wrap(r)}${sgn(h)}=${t}$이다.`,
          [
            `$k$는 두 근의 곱이므로 $k=${wrap(r)}\\times ${wrap(t)}=${k}$이다.`,
            `$k$가 두 근의 곱임은 썼으나 값을 잘못 계산했다.`,
            `한 근을 방정식에 대입하여 $k$를 구해도 된다.`,
            `두 근의 곱의 부호를 잘못 계산했다.`,
          ],
        ],
      };
    },
    check([s, m, h], form) {
      const f = plus(E(s), E("k"));
      const line = E(`${m}x${form ? "-" : "+"}${h}`);
      const good = range(-150, 150).flatMap((k) => {
        const g = put(f, "k", k);
        if (kindOf(g) <= 0) return [];
        const [z, w] = quadRoots(g);
        return [
          [z, w],
          [w, z],
        ]
          .filter(([a, b]) => !minus(a, put(line, "x", b)).size)
          .map(([a, b]) => [k, int(a), int(b)]);
      });
      const [k, a, b] = only(good);
      return res(
        `$k=${k}$, 두 근 ${[a, b]
          .sort((x, y) => x - y)
          .map((v) => `$${v}$`)
          .join(", ")}`,
        E(`${m}t${form ? "-" : "+"}${h}`),
        n(a + b),
        eq("k", k),
      );
    },
  }),
  spec({
    key: "rectangle-with-sides-as-roots",
    format: "서술형",
    difficulty: "응용",
    title: "두 근이 직사각형의 이웃한 두 변의 길이일 때의 대각선",
    ability: "problem_solving",
    plan: "두 근이 양수임을 확인하고 대각선의 길이의 제곱을 두 근의 제곱의 합으로 구한다.",
    why: "도형의 길이를 두 근의 식으로 옮기고 길이가 될 수 있는지도 살펴야 한다.",
    concepts: [1, 2],
    pre: ["m2-05-01-c1", PRE.symmetric, PRE.disc],
    prompt: `이차방정식 $@=0$의 두 근이 직사각형의 이웃한 두 변의 길이일 때, 이 직사각형의 넓이와 대각선의 길이를 구하고, 그 과정을 서술하시오.`,
    args: [
      [8, 14],
      [9, 16],
      [10, 18],
      [11, 20],
      [12, 22],
    ] as [S: number, T: number][],
    make(S: number, T: number) {
      const d = Math.sqrt(S * S - 2 * T);
      return {
        branch: S % 2 ? "두 근의 합이 홀수" : "두 근의 합이 짝수",
        slots: [bySP(S, T)],
        answer: `넓이 $${T}$, 대각선의 길이 $${d}$`,
        steps: [
          [
            `두 근을 $\\alpha$, $\\beta$라 하면 $${SUM}=${S}$, $${PROD}=${T}$이다.`,
            `두 근의 합과 곱 가운데 하나를 바르게 구했다.`,
            `근의 공식으로 두 변의 길이를 직접 구해도 된다.`,
            `두 근의 합의 부호를 바꾸지 않았다.`,
          ],
          `판별식의 값이 $${S * S - 4 * T}$로 양수이므로 두 근은 실수이고, 합과 곱이 모두 양수이므로 두 근은 모두 양수이다. 따라서 두 근은 변의 길이가 될 수 있다.`,
          `직사각형의 넓이는 $\\alpha\\beta=${T}$이다.`,
          [
            `대각선의 길이를 $l$이라 하면 피타고라스 정리에서 $l^2=\\alpha^2+\\beta^2=(\\alpha+\\beta)^2-2\\alpha\\beta=${S}^2-2\\times ${T}=${d * d}$이다.`,
            `대각선의 길이의 제곱을 두 근의 제곱의 합으로 나타냈으나 값을 잘못 계산했다.`,
            `두 변의 길이를 직접 구한 뒤 각각 제곱하여 더해도 된다.`,
            `두 변의 길이의 합을 대각선의 길이로 보았다.`,
          ],
          [
            `$l$은 양수이므로 대각선의 길이는 $l=${d}$이다.`,
            `제곱근은 구했으나 길이가 양수라는 까닭을 적지 않았다.`,
            `$${d}^2=${d * d}$임을 확인하여 답해도 된다.`,
            `제곱근을 구하지 않고 $${d * d}$를 길이로 답했다.`,
          ],
        ],
      };
    },
    check([s]) {
      const f = E(s);
      const [z, w] = quadRoots(f);
      need(isReal(z) && size(w)[0] > 0);
      const area = mul(z, w);
      const square = plus(mul(z, z), mul(w, w));
      const l = whole(Math.sqrt(int(square)));
      return res(
        `넓이 $${int(area)}$, 대각선의 길이 $${l}$`,
        both(f),
        eq("l^2", square),
        eq("l", l),
      );
    },
  }),
  /* ── 심화하 ── */
  spec({
    key: "crossed-fractions-of-roots",
    format: "객관식",
    difficulty: "심화하",
    title: "분모에 두 근이 엇갈려 든 분수식의 값",
    ability: "calculation",
    plan: "통분한 뒤 분자와 분모를 각각 합과 곱의 식으로 정리하여 값을 구한다.",
    why: "분자에 제곱의 합이 나오고 분모도 전개해야 하므로 식을 두 번 바꾸어야 한다.",
    concepts: [1, 2],
    pre: [PRE.symmetric, "h1-01-04-c3"],
    prompt: `이차방정식 $@=0$의 ${ROOTS}, $\\dfrac{\\beta}{\\alpha@}+\\dfrac{\\alpha}{\\beta@}$의 값은?`,
    args: [
      [-3, 1, 1, 1],
      [-5, 2, 1, 2],
      [2, -5, 2, 3],
      [-4, 5, 1, 0],
      [1, -4, 1, 4],
    ] as [b: number, c: number, p: number, less: number][],
    make(b: number, c: number, p: number, less: number) {
      const S = -b;
      const top = S * S - 2 * c - p * S;
      const low = c - p * S + p * p;
      const w = top / low;
      return {
        branch: low > 0 ? "분모의 값이 양수" : "분모의 값이 음수",
        slots: [tri(1, b, c), sgn(-p), sgn(-p)],
        answer: `$${w}$`,
        steps: [
          vieta(1, b, c),
          `주어진 식을 통분하면 분자는 $\\beta(\\beta${sgn(-p)})+\\alpha(\\alpha${sgn(-p)})=\\alpha^2+\\beta^2${lead(-p)}(\\alpha+\\beta)$이고, 분모는 $(\\alpha${sgn(-p)})(\\beta${sgn(-p)})=\\alpha\\beta${lead(-p)}(\\alpha+\\beta)+${p * p}$이다.`,
          `분자의 값은 $${wrap(S)}^2-2\\times ${wrap(c)}${sgn(-p * S)}=${top}$이고, 분모의 값은 $${c}${sgn(-p * S)}+${p * p}=${low}$이다.`,
          `따라서 구하는 값은 $\\dfrac{${top}}{${low}}=${w}$이다.`,
        ],
        wrong: split(
          w,
          [
            [-w, "분모의 부호를 잘못 계산했다."],
            [w + low, "분수의 값에 분모의 값을 더했다."],
            [w - 2, "분자에서 두 근의 곱의 두 배를 잘못 뺐다."],
            [w + 2, "분자에서 두 근의 합을 잘못 계산했다."],
            [w - 4, "제곱의 합을 구할 때 곱을 네 배 하여 뺐다."],
            [w + 5, "분모를 전개할 때 상수항을 빠뜨렸다."],
            [w - 7, "통분할 때 분자의 한 항을 빠뜨렸다."],
            [w + 7, "분자의 두 항을 더할 때 부호를 잘못 썼다."],
          ],
          less,
        ),
      };
    },
    check([s, p, p2]) {
      const f = E(s);
      const [z, w] = quadRoots(f);
      const low = [put(E(`x${p}`), "x", z), put(E(`x${p2}`), "x", w)];
      const top = plus(mul(w, low[1]), mul(z, low[0]));
      const under = mul(low[0], low[1]);
      return res(rat(val(top).div(val(under))), [...both(f), top, under]);
    },
  }),
  spec({
    key: "claims-on-sum-and-product",
    format: "객관식",
    difficulty: "심화하",
    title: "두 근의 합과 곱의 부호에 대한 명제",
    ability: "reasoning",
    plan: "명제를 합과 곱의 식으로 옮겨 판별식의 부호와 견주고 거짓이면 반례를 든다.",
    why: "허근까지 생각하여 합과 곱의 부호가 알려 주는 것과 알려 주지 않는 것을 갈라야 한다.",
    concepts: [1, 2],
    pre: [PRE.disc, "h1-02-08-c2", PRE.kinds],
    prompt: boxes.map(
      (keys) =>
        `계수가 실수인 이차방정식의 ${ROOTS}, <보기>에서 옳은 것만을 있는 대로 고른 것은?\n\n<보기>\n${keys.map((k, i) => `${"ㄱㄴㄷ"[i]}. ${claims[k][0]}`).join("\n")}`,
    ),
    args: [[0], [1], [2], [3], [4]] as [form: number][],
    make(form: number) {
      const three = boxes[form].map((k) => claims[k]);
      const ok = three.map((c) => c[1]);
      const { answer, wrong } = boxed(
        ok,
        three.map((c) => c[3]) as [string, string, string],
      );
      return {
        branch: ok.every(Boolean)
          ? "세 명제를 모두 보임"
          : "반례로 거짓임을 보임",
        form,
        slots: [],
        answer,
        steps: [
          `이차항의 계수를 $1$로 고치면 이 방정식은 $x^2-(\\alpha+\\beta)x+\\alpha\\beta=0$이고, 판별식은 $(\\alpha+\\beta)^2-4\\alpha\\beta$이다.`,
          ...three.map(
            (c, i) =>
              `${"ㄱㄴㄷ"[i]}. ${c[2]} ${"ㄱㄴㄷ"[i]}은 ${c[1] ? "옳다" : "옳지 않다"}.`,
          ),
          `따라서 옳은 것은 ${answer}이다.`,
        ],
        wrong,
      };
    },
    check(_, form) {
      const all = range(-16, 16).flatMap((s) =>
        range(-40, 40).map((p) => [s / 2, p / 4] as const),
      );
      return res(
        boxes[form]
          .flatMap((k, i) =>
            all.every((v) => holds[k](...v)) ? ["ㄱㄴㄷ"[i]] : [],
          )
          .join(", "),
      );
    },
  }),
  spec({
    key: "sum-of-squares-with-real-condition",
    format: "단답형",
    difficulty: "심화하",
    title: "두 실근의 제곱의 합이 주어진 상수와 실근의 조건",
    ability: "problem_solving",
    plan: "제곱의 합으로 상수의 후보를 구하고 판별식으로 실근인 것만 남긴다.",
    why: "이차방정식을 풀어 얻은 두 값 가운데 실근의 조건에 맞지 않는 것을 버려야 한다.",
    concepts: [2, 3],
    pre: [PRE.symmetric, PRE.disc, PRE.factor],
    prompt: `이차방정식 $x^2-(m@)x@m@=0$의 두 실근의 제곱의 합이 $@$일 때, 상수 $m$의 값을 구하시오.`,
    args: [
      [2, -6, 10, 1],
      [-1, 7, 13, 2],
      [3, -7, 17, -1],
      [4, 8, 10, 2],
      [-3, 9, 29, -2],
    ] as [S: number, R: number, N: number, u: number][],
    make(S: number, R: number, N: number, u: number) {
      const v = (S + R) / 2;
      const w = v * u - (N + S * R) / 2;
      const [m, r] = [S - u, R - u];
      const last = P.coef([v, w], "m").tex;
      const [low, high] = [Math.min(m, r), Math.max(m, r)];
      return {
        branch: m > r ? "큰 값이 알맞음" : "작은 값이 알맞음",
        slots: [sgn(u), lead(v), sgn(w), N],
        answer: `$${m}$`,
        steps: [
          `두 근을 $\\alpha$, $\\beta$라 하면 $${SUM}=m${sgn(u)}$, $${PROD}=${last}$이다.`,
          `$\\alpha^2+\\beta^2=(m${sgn(u)})^2-2(${last})=${N}$을 정리하면 $${P.coef([1, 2 * (u - v), u * u - 2 * w - N], "m").tex}=0$이고, $${factored(low, high, "m")}=0$에서 $m=${low}$ 또는 $m=${high}$이다.`,
          `$m=${r}$이면 $${bySP(R, (R * R - N) / 2)}=0$의 판별식이 $${2 * N - R * R}$로 음수이므로 두 근이 실수가 아니다.`,
          `$m=${m}$이면 $${bySP(S, (S * S - N) / 2)}=0$의 판별식이 $${2 * N - S * S}$로 양수이다. 따라서 구하는 값은 $m=${m}$이다.`,
        ],
      };
    },
    check([u, v, w, N]) {
      const f = total(
        E("x^2"),
        times(scale(E(`m${u}`), -1), X),
        E(`${v}m${w}`),
      );
      const good = range(-40, 40).filter(
        (m) => !minus(powerSum(put(f, "m", m), 2), E(N)).size,
      );
      const real = good.filter((m) => kindOf(put(f, "m", m)) >= 0);
      need(good.length === 2);
      return res(only(real), [
        eq(SUM, E(`m${u}`)),
        eq(PROD, E(`${v}m${w}`)),
        ...good.map((m) => eq("m", m)),
      ]);
    },
  }),
  spec({
    key: "fifth-powers-inside-crossed-fractions",
    format: "단답형",
    difficulty: "심화하",
    title: "통분하면 다섯제곱의 합이 나오는 두 근의 분수식",
    ability: "calculation",
    plan: "통분하여 나온 다섯제곱의 합을 제곱의 합과 세제곱의 합의 곱에서 구한다.",
    why: "통분한 분자의 차수에 맞는 공식이 없어 낮은 차수의 두 식의 곱으로 만들어 내야 한다.",
    concepts: [1, 2],
    pre: [PRE.symmetric, PRE.cube],
    prompt: `이차방정식 $@=0$의 ${ROOTS}, $\\dfrac{\\alpha^3}{\\beta^2}+\\dfrac{\\beta^3}{\\alpha^2}$의 값을 구하시오.`,
    args: [
      [1, -1],
      [-2, 2],
      [-4, 2],
      [-3, 1],
      [2, -2],
    ] as [b: number, c: number][],
    make(b: number, c: number) {
      const S = -b;
      const two = S * S - 2 * c;
      const three = S ** 3 - 3 * c * S;
      const five = two * three - c * c * S;
      const w = five / (c * c);
      return {
        branch: disc(1, b, c) > 0 ? "두 근이 실수" : "두 근이 허수",
        slots: [tri(1, b, c)],
        answer: `$${w}$`,
        steps: [
          vieta(1, b, c),
          `$\\alpha^2+\\beta^2=${wrap(S)}^2-2\\times ${wrap(c)}=${two}$이고, $\\alpha^3+\\beta^3=${wrap(S)}^3-3\\times ${wrap(c)}\\times ${wrap(S)}=${three}$이다.`,
          `$(\\alpha^2+\\beta^2)(\\alpha^3+\\beta^3)=\\alpha^5+\\beta^5+\\alpha^2\\beta^2(\\alpha+\\beta)$이므로 $\\alpha^5+\\beta^5=${wrap(two)}\\times ${wrap(three)}-${wrap(c)}^2\\times ${wrap(S)}=${five}$이다.`,
          `주어진 식을 통분하면 $\\dfrac{\\alpha^5+\\beta^5}{(\\alpha\\beta)^2}$이므로 구하는 값은 $\\dfrac{${five}}{${wrap(c)}^2}=${w}$이다.`,
        ],
      };
    },
    check([s]) {
      const f = E(s);
      const [z, w] = quadRoots(f);
      // 두 근의 곱이 유리수이므로 1/w는 z를 그 곱으로 나눈 값이다.
      const over = rat(val(n(1)).div(val(mul(z, w))));
      const [iz, iw] = [times(w, over), times(z, over)];
      const cube = (v: Sum) => mul(mul(v, v), v);
      const value = plus(mul(cube(z), mul(iw, iw)), mul(cube(w), mul(iz, iz)));
      return res(value, [
        ...both(f),
        eq("\\alpha^5+\\beta^5", powerSum(f, 5)),
        eq("\\alpha^2+\\beta^2", powerSum(f, 2)),
        eq("\\alpha^3+\\beta^3", powerSum(f, 3)),
      ]);
    },
  }),
  spec({
    key: "sum-and-product-as-roots-of-another",
    format: "서술형",
    difficulty: "심화하",
    title: "두 근의 합과 곱이 다른 이차방정식의 두 근일 때",
    ability: "reasoning",
    plan: "합과 곱이 될 수 있는 두 경우를 나누고 실근의 조건으로 하나를 고른다.",
    why: "합과 곱의 자리를 바꾼 경우까지 살피고 실근을 갖는지 확인하여 버려야 한다.",
    concepts: [1, 3],
    pre: [PRE.factor, PRE.disc],
    prompt: `두 실근을 갖는 이차방정식 $x^2+ax+b=0$의 ${ROOTS}, 이차방정식 $@=0$의 두 근이 $\\alpha+\\beta$, $\\alpha\\beta$이다. 두 상수 $a$, $b$의 값을 구하고, 그 과정을 서술하시오.`,
    args: [
      [5, 2],
      [7, -2],
      [6, 3],
      [5, -3],
      [9, 5],
    ] as [S: number, T: number][],
    make(S: number, T: number) {
      return {
        branch: T > 0 ? "두 근의 곱이 양수" : "두 근의 곱이 음수",
        slots: [bySP(S + T, S * T)],
        answer: `$a=${-S}$, $b=${T}$`,
        steps: [
          `근과 계수의 관계에서 $\\alpha+\\beta=-a$, $\\alpha\\beta=b$이다.`,
          [
            `$${bySP(S + T, S * T)}=0$의 좌변을 인수분해하면 $${factored(T, S)}=0$이므로 두 근은 $${T}$, $${S}$이다.`,
            `뒤의 이차방정식의 두 근 가운데 하나만 바르게 구했다.`,
            `합이 $${S + T}$이고 곱이 $${S * T}$인 두 수를 찾아도 된다.`,
            `인수분해한 뒤 근의 부호를 바꾸지 않았다.`,
          ],
          [
            `$\\alpha+\\beta=${T}$, $\\alpha\\beta=${S}$이면 처음 방정식은 $${bySP(T, S)}=0$이고, 판별식이 $${T * T - 4 * S}$로 음수이므로 두 실근을 갖는다는 조건에 맞지 않는다.`,
            `한 경우를 버렸으나 실근을 갖지 않는다는 까닭을 적지 않았다.`,
            `실수 $\\alpha$, $\\beta$에 대하여 $(\\alpha+\\beta)^2\\ge 4\\alpha\\beta$임을 써도 된다.`,
            `실근의 조건을 확인하지 않고 두 경우를 모두 답했다.`,
          ],
          `$\\alpha+\\beta=${S}$, $\\alpha\\beta=${T}$이면 처음 방정식은 $${bySP(S, T)}=0$이고, 판별식이 $${S * S - 4 * T}$로 양수이므로 조건에 맞는다.`,
          [
            `따라서 $a=${-S}$, $b=${T}$이다.`,
            `$a$, $b$의 값 가운데 하나만 바르게 구했다.`,
            `구한 방정식을 $x^2+ax+b=0$과 견주어 답해도 된다.`,
            `$a$를 두 근의 합과 같다고 했다.`,
          ],
        ],
      };
    },
    check([s]) {
      const two = intRoots(E(s));
      need(two.length === 2);
      const good = [two, [...two].reverse()].filter(
        ([u, v]) => u * u - 4 * v >= 0,
      );
      const [u, v] = only(good);
      need(kindOf(E(`x^2-(${u})x+(${v})`)) >= 0);
      return res(
        `$a=${-u}$, $b=${v}$`,
        two.map((x) => n(x)),
        [eq(SUM, v), eq(PROD, u)],
        [eq("a", -u), eq("b", v)],
      );
    },
  }),
  spec({
    key: "sum-of-absolute-values-of-roots",
    format: "서술형",
    difficulty: "심화하",
    title: "두 실근의 절댓값의 합이 주어진 이차방정식",
    ability: "reasoning",
    plan: "두 근의 곱의 부호로 절댓값의 합을 합 또는 차로 바꾸어 계수를 구한다.",
    why: "곱의 부호에서 두 근의 부호를 판단해야 절댓값 기호를 없앨 수 있다.",
    concepts: [1, 2, 3],
    pre: [PRE.absolute, "m1-02-02-c3", PRE.squareRoot],
    prompt: `이차방정식 $x^2+kx@=0$의 두 실근의 절댓값의 합이 $@$일 때, 모든 실수 $k$의 값을 구하고, 그 과정을 서술하시오.`,
    args: [
      [-6, 5],
      [6, 7],
      [-10, 7],
      [8, 9],
      [-3, 4],
    ] as [c: number, N: number][],
    make(c: number, N: number) {
      const same = c > 0;
      const k = same ? N : Math.sqrt(N * N + 4 * c);
      return {
        branch: same ? "두 근의 부호가 같음" : "두 근의 부호가 다름",
        slots: [sgn(c), N],
        answer: `$k=${-k}$ 또는 $k=${k}$`,
        steps: [
          [
            `두 실근을 $\\alpha$, $\\beta$라 하면 $${SUM}=-k$, $${PROD}=${c}$이다.`,
            `두 근의 합과 곱 가운데 하나를 바르게 구했다.`,
            `근의 공식으로 두 근을 $k$의 식으로 나타내어도 된다.`,
            `두 근의 합을 $k$라고 썼다.`,
          ],
          same
            ? `두 근의 곱이 양수이므로 두 근의 부호는 같고, $|\\alpha|+|\\beta|=|\\alpha+\\beta|$이다.`
            : `두 근의 곱이 음수이므로 두 근의 부호는 서로 다르고, $|\\alpha|+|\\beta|=|\\alpha-\\beta|$이다.`,
          [
            same
              ? `양변을 제곱하면 $(\\alpha+\\beta)^2=${N * N}$이다.`
              : `양변을 제곱하면 $(\\alpha-\\beta)^2=(\\alpha+\\beta)^2-4\\alpha\\beta=${N * N}$이다.`,
            `절댓값의 합은 두 근의 부호에 맞게 바꾸었으나 제곱한 식을 바르게 세우지 못했다.`,
            `$(|\\alpha|+|\\beta|)^2=\\alpha^2+\\beta^2+2|\\alpha\\beta|$를 이용해도 된다.`,
            `두 근의 부호를 살피지 않고 절댓값 기호를 없앴다.`,
          ],
          [
            same
              ? `$${SUM}=-k$를 넣으면 $k^2=${k * k}$이다.`
              : `합과 곱을 넣으면 $k^2-4\\times ${wrap(c)}=${N * N}$이므로 $k^2=${k * k}$이다.`,
            `합과 곱을 넣은 식은 세웠으나 $k^2$의 값을 잘못 계산했다.`,
            `합과 곱을 먼저 구한 뒤 $k$로 바꾸어도 된다.`,
            `곱의 부호를 잘못 넣어 계산했다.`,
          ],
          `따라서 $k=${-k}$ 또는 $k=${k}$이다. 이때 판별식의 값은 $${k * k - 4 * c}$로 양수이므로 두 근은 실수이다.`,
        ],
      };
    },
    check([c, N]) {
      const f = E(`x^2+kx${c}`);
      const good = range(-60, 60).filter((k) => {
        const g = put(f, "k", k);
        if (kindOf(g) < 0) return false;
        const [z, w] = quadRoots(g).map(size);
        return Math.abs(Math.abs(z[0]) + Math.abs(w[0]) - int(E(N))) < 1e-9;
      });
      need(good.length === 2);
      const last = int(E(`0${c}`));
      const wide = int(E(N)) ** 2;
      return res(
        `$k=${good[0]}$ 또는 $k=${good[1]}$`,
        eq(PROD, last),
        n(wide),
        eq("k^2", good[0] ** 2),
      );
    },
  }),
];
