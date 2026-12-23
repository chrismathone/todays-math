/** HC10210 이차방정식의 식 구하기 — 기본, 응용, 심화하 */
import {
  E,
  coef,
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
import { sgn, wrap } from "../../mp";
import { spec, type HighSpec } from "../../spec";
import { boxed, split } from "../kit";
import { C, conj, isReal, mul, quadRoots, write } from "../equations/check";
import { factored, pull, surd } from "../equations/kit";
import {
  X,
  equation,
  intRoots,
  mapped,
  powerSum,
  size,
  sumProduct,
  through,
} from "./check";
import {
  PRE,
  PROD,
  SUM,
  bySP,
  head,
  lead,
  over,
  paren,
  tri,
  vieta,
} from "./kit";

type Tri = readonly [a: number, b: number, c: number];
const ROOTS = "두 근을 $\\alpha$, $\\beta$라 할 때";
const eqn = (f: Tri) => `$${tri(...f)}=0$`;
const both = (f: Sum) => {
  const [s, p] = sumProduct(f);
  return [eq(SUM, s), eq(PROD, p)];
};
/** 근호 안이 v인 수를 더하거나 뺀 수. v가 음수이면 허수이다. */
const part = (v: number) => surd(pull(Math.abs(v)), v < 0);
const pairText = (p: number, v: number) => [
  `${p}+${part(v)}`,
  `${p}-${part(v)}`,
];
/** 무리수인 근의 근호 부분의 부호를 바꾼 수 */
const flip = (z: Sum): Sum =>
  new Map([...z].map(([k, c]) => [k, k.startsWith("1|") ? c : c.neg()]));
/** 한 근과 그 켤레를 두 근으로 하는 이차식 */
const fromOne = (z: Sum) => through(z, isReal(z) ? flip(z) : conj(z));

/* ── 켤레인 근에 대한 명제 ── */
const claims: readonly (readonly [string, boolean, string, string])[] = [
  [
    "계수가 유리수이고 한 근이 $1+\\sqrt{2}$이면 다른 한 근은 $1-\\sqrt{2}$이다.",
    true,
    "계수가 유리수인 이차방정식의 한 근이 $1+\\sqrt{2}$이면 근호 앞의 부호만 다른 $1-\\sqrt{2}$도 근이다.",
    "유리수인 계수에서 근호 앞의 부호만 다른 수도 근이 됨을 떠올리지 못했다.",
  ],
  [
    "계수가 실수이고 한 근이 $1+\\sqrt{2}$이면 다른 한 근은 $1-\\sqrt{2}$이다.",
    false,
    "$x^2-(1+\\sqrt{2})x=0$은 계수가 실수이고 한 근이 $1+\\sqrt{2}$이지만 다른 한 근은 $0$이다.",
    "계수가 유리수라는 조건이 있어야 함을 놓쳤다.",
  ],
  [
    "계수가 실수이고 한 근이 $2+i$이면 다른 한 근은 $2-i$이다.",
    true,
    "계수가 실수인 이차방정식의 한 근이 허수이면 그 켤레복소수도 근이다.",
    "계수가 실수일 때 켤레복소수도 근이 됨을 떠올리지 못했다.",
  ],
  [
    "한 근이 $2+i$이면 계수에 관계없이 다른 한 근은 $2-i$이다.",
    false,
    "$x^2-(2+i)x=0$의 두 근은 $0$과 $2+i$이다. 계수가 실수가 아니면 켤레복소수가 근이 아닐 수 있다.",
    "계수가 실수라는 조건이 있어야 함을 놓쳤다.",
  ],
  [
    "두 근의 합과 곱이 모두 유리수이면 두 근도 모두 유리수이다.",
    false,
    "$x^2-2x-1=0$의 두 근의 합은 $2$, 곱은 $-1$이지만 두 근은 $1+\\sqrt{2}$, $1-\\sqrt{2}$로 무리수이다.",
    "합과 곱이 유리수인 두 무리수가 있음을 놓쳤다.",
  ],
  [
    "계수가 실수이고 한 근이 $3i$이면 일차항의 계수는 $0$이다.",
    true,
    "다른 한 근은 켤레복소수인 $-3i$이므로 두 근의 합이 $0$이고, 일차항의 계수도 $0$이다.",
    "두 근의 합과 일차항의 계수의 관계를 쓰지 않았다.",
  ],
  [
    "계수가 유리수이고 한 근이 $\\sqrt{3}$이면 일차항의 계수는 $0$이다.",
    true,
    "다른 한 근은 $-\\sqrt{3}$이므로 두 근의 합이 $0$이고, 일차항의 계수도 $0$이다.",
    "근호 앞의 부호가 다른 수가 다른 근임을 쓰지 않았다.",
  ],
  [
    "계수가 유리수이고 두 근의 합이 $4$이면 한 근은 $2+\\sqrt{3}$이다.",
    false,
    "$x^2-4x+3=0$의 두 근은 $1$과 $3$으로 합이 $4$이지만 $2+\\sqrt{3}$은 근이 아니다.",
    "합만으로는 두 근이 정해지지 않음을 놓쳤다.",
  ],
];
const boxes = [
  [0, 1, 2],
  [5, 6, 3],
  [4, 0, 7],
  [2, 6, 5],
  [1, 3, 5],
];
/** 두 근이 z, w인 방정식을 여럿 만들어 명제가 늘 맞는지 본다. */
const values = [
  "0",
  "1",
  "3",
  "4",
  "-1",
  "\\sqrt{3}",
  "-\\sqrt{3}",
  "1+\\sqrt{2}",
  "1-\\sqrt{2}",
  "2+\\sqrt{3}",
  "2-\\sqrt{3}",
  "2+i",
  "2-i",
  "3i",
  "-3i",
  "1+i",
];
const rational = (z: Sum) => [...z.keys()].every((k) => k === "1|");
function holds(k: number): boolean {
  const all = values.map(C);
  return all.every((z) =>
    all.every((w) => {
      const [s, p] = [plus(z, w), mul(z, w)];
      const inQ = rational(s) && rational(p);
      const inR = isReal(s) && isReal(p);
      const is = (u: Sum, t: string) => !minus(u, C(t)).size;
      return [
        () => !inQ || !is(z, "1+\\sqrt{2}") || is(w, "1-\\sqrt{2}"),
        () => !inR || !is(z, "1+\\sqrt{2}") || is(w, "1-\\sqrt{2}"),
        () => !inR || !is(z, "2+i") || is(w, "2-i"),
        () => !is(z, "2+i") || is(w, "2-i"),
        () => !inQ || (rational(z) && rational(w)),
        () => !inR || !is(z, "3i") || !s.size,
        () => !inQ || !is(z, "\\sqrt{3}") || !s.size,
        () =>
          !inQ || !is(s, "4") || is(z, "2+\\sqrt{3}") || is(w, "2+\\sqrt{3}"),
      ][k]();
    }),
  );
}

export const basics: readonly HighSpec[] = [
  /* ── 기본 ── */
  spec({
    key: "equation-from-two-rational-roots",
    format: "객관식",
    difficulty: "기본",
    title: "두 유리수를 근으로 하는 이차방정식",
    ability: "calculation",
    plan: "두 근의 합과 곱으로 식을 세우고 이차항의 계수를 곱한다.",
    why: "합과 곱을 구하여 식에 넣고 주어진 계수를 곱하면 된다.",
    concepts: [1],
    pre: [PRE.fromRoots, PRE.sumProduct],
    prompt: `두 수 $@$, $@$를 근으로 하고 $x^2$의 계수가 $@$인 이차방정식은?`,
    args: [
      [2, 1, 2, -3],
      [3, -2, 3, 1],
      [4, 3, 2, -1],
      [5, 1, 5, 4],
      [6, -1, 2, -2],
    ] as [m: number, u: number, d: number, s: number][],
    make(m: number, u: number, d: number, s: number) {
      const [S, T] = [(m * (u + s * d)) / d, (m * u * s) / d];
      return {
        branch: T > 0 ? "두 근의 곱이 양수" : "두 근의 곱이 음수",
        slots: [over(u, d), s, m],
        answer: eqn([m, -S, T]),
        steps: [
          `두 근의 합은 $${over(u, d)}+${wrap(s)}=${over(u + s * d, d)}$이고, 두 근의 곱은 $${paren(over(u, d))}\\times ${wrap(s)}=${over(u * s, d)}$이다.`,
          `$x^2$의 계수가 $${m}$이므로 구하는 이차방정식은 $${m}\\left\\{x^2-${paren(over(u + s * d, d))}x${u * s > 0 ? "+" : ""}${over(u * s, d)}\\right\\}=0$이다.`,
          `괄호를 풀면 ${eqn([m, -S, T])}이다.`,
        ],
        wrong: [
          [eqn([m, S, T]), "두 근의 합의 부호를 바꾸지 않았다."],
          [eqn([m, -S, -T]), "두 근의 곱의 부호를 바꾸었다."],
          [eqn([m, S, -T]), "두 근의 합과 곱의 부호를 모두 잘못 썼다."],
          [eqn([m, T, -S]), "두 근의 합과 곱의 자리를 바꾸었다."],
        ],
      };
    },
    check([u, s, m]) {
      const [z, w] = [E(u), E(s)];
      const f = times(through(z, w), E(m));
      return res(equation(f), [plus(z, w), mul(z, w)]);
    },
  }),
  spec({
    key: "coefficients-from-given-pair",
    format: "객관식",
    difficulty: "기본",
    title: "근호나 허수단위가 든 두 근에서 구하는 두 계수",
    ability: "calculation",
    plan: "두 근의 합과 곱을 계산하여 일차항의 계수와 상수항을 정한다.",
    why: "합에서 근호나 허수단위가 없어지고 곱은 합과 차의 곱으로 계산된다.",
    concepts: [1],
    pre: [PRE.sumProduct, PRE.expand],
    prompt: `이차방정식 $x^2+ax+b=0$의 두 근이 $@$, $@$일 때, 두 상수 $a$, $b$에 대하여 $b-a$의 값은?`,
    args: [
      [2, 5, 2],
      [1, -4, 1],
      [-3, 2, 3],
      [-1, -3, 0],
      [4, 8, 4],
    ] as [p: number, v: number, less: number][],
    make(p: number, v: number, less: number) {
      const [a, b] = [-2 * p, p * p - v];
      const w = b - a;
      const [z, y] = pairText(p, v);
      return {
        branch: v > 0 ? "두 근이 무리수" : "두 근이 허수",
        slots: [z, y],
        answer: `$${w}$`,
        steps: [
          `두 근의 합은 $(${z})+(${y})=${2 * p}$이므로 $a=${a}$이다.`,
          `두 근의 곱은 $(${z})(${y})=${wrap(p)}^2-(${part(v)})^2=${b}$이므로 $b=${b}$이다.`,
          `따라서 $b-a=${b}-${wrap(a)}=${w}$이다.`,
        ],
        wrong: split(
          w,
          [
            [b + a, "일차항의 계수의 부호를 바꾸지 않았다."],
            [
              p * p + v - a,
              "근호나 허수단위가 든 수의 제곱의 부호를 잘못 썼다.",
            ],
            [b, "상수항만 답했다."],
            [a, "일차항의 계수만 답했다."],
            [w + 2, "두 근의 합을 계산할 때 틀렸다."],
            [w - 3, "두 근의 곱을 계산할 때 틀렸다."],
            [w + 5, "합과 차의 곱을 잘못 전개했다."],
          ],
          less,
        ),
      };
    },
    check([s, t]) {
      const f = through(C(s), C(t));
      const [a, b] = [coef(f, "x", 1), coef(f, "x", 0)];
      return res(minus(b, a), [eq("a", a), eq("b", b)]);
    },
  }),
  spec({
    key: "rational-coefficients-one-surd-root",
    format: "단답형",
    difficulty: "기본",
    title: "계수가 유리수인 이차방정식의 한 무리수 근",
    ability: "understanding",
    plan: "근호 앞의 부호만 다른 수가 다른 근임을 이용해 합과 곱을 구한다.",
    why: "계수가 유리수라는 조건에서 다른 근을 바로 정할 수 있다.",
    concepts: [1, 3],
    pre: [PRE.sumProduct, PRE.irrational],
    prompt: `두 유리수 $a$, $b$에 대하여 이차방정식 $x^2+ax+b=0$의 한 근이 $@$일 때, $a+b$의 값을 구하시오.`,
    args: [
      [2, 3],
      [-1, 5],
      [3, 2],
      [4, 6],
      [-3, 7],
    ] as [p: number, v: number][],
    make(p: number, v: number) {
      const [a, b] = [-2 * p, p * p - v];
      const [z, y] = pairText(p, v);
      return {
        branch: b > 0 ? "두 근의 곱이 양수" : "두 근의 곱이 음수",
        slots: [z],
        answer: `$${a + b}$`,
        steps: [
          `$a$, $b$가 유리수이므로 다른 한 근은 $${y}$이다.`,
          `두 근의 합에서 $-a=${2 * p}$이므로 $a=${a}$이다.`,
          `두 근의 곱에서 $b=(${z})(${y})=${p * p}-${v}=${b}$이다.`,
          `따라서 $a+b=${a}+${wrap(b)}=${a + b}$이다.`,
        ],
      };
    },
    check([s]) {
      const f = fromOne(E(s));
      const [a, b] = [coef(f, "x", 1), coef(f, "x", 0)];
      need(rational(a) && rational(b));
      return res(plus(a, b), [flip(E(s)), eq("a", a), eq("b", b)]);
    },
  }),
  spec({
    key: "two-numbers-with-sum-and-product",
    format: "단답형",
    difficulty: "기본",
    title: "합과 곱이 주어진 두 수",
    ability: "understanding",
    plan: "두 수를 근으로 하는 이차방정식을 세우고 인수분해하여 푼다.",
    why: "합과 곱을 계수로 하는 이차방정식을 만들면 두 수가 그 근이 된다.",
    concepts: [1],
    pre: [PRE.fromRoots, PRE.factor],
    prompt: `합이 $@$이고 곱이 $@$인 두 수 가운데 큰 수를 구하시오.`,
    args: [
      [7, -2],
      [9, 4],
      [-3, -8],
      [6, -11],
      [12, -5],
    ] as [u: number, v: number][],
    make(u: number, v: number) {
      const [S, T] = [u + v, u * v];
      return {
        branch: T > 0 ? "두 수의 부호가 같음" : "두 수의 부호가 다름",
        slots: [S, T],
        answer: `$${u}$`,
        steps: [
          `두 수를 근으로 하고 $x^2$의 계수가 $1$인 이차방정식은 $${bySP(S, T)}=0$이다.`,
          `좌변을 인수분해하면 $${factored(v, u)}=0$이므로 $x=${v}$ 또는 $x=${u}$이다.`,
          `두 수 $${v}$, $${u}$의 합은 $${S}$, 곱은 $${T}$이므로 조건에 맞고, 큰 수는 $${u}$이다.`,
        ],
      };
    },
    check([s, t]) {
      const f = total(E("x^2"), scale(times(E(s), X), -1), E(t));
      const two = intRoots(f);
      return res(Math.max(...two), [f, ...two.map((v) => eq("x", v))]);
    },
  }),
  spec({
    key: "roots-shifted-by-constant",
    format: "서술형",
    difficulty: "기본",
    title: "두 근에 같은 수를 더한 두 수를 근으로 하는 이차방정식",
    ability: "calculation",
    plan: "새 두 근의 합과 곱을 처음 두 근의 합과 곱으로 나타내어 식을 세운다.",
    why: "새 근의 합과 곱을 한 번씩 계산하여 식에 넣으면 된다.",
    concepts: [1, 2],
    pre: [PRE.sumProduct, PRE.expand],
    prompt: `이차방정식 $@=0$의 ${ROOTS}, 두 수 $\\alpha@$, $\\beta@$를 근으로 하고 $x^2$의 계수가 $1$인 이차방정식을 구하고, 그 과정을 서술하시오.`,
    args: [
      [-3, 1, 2],
      [4, 2, 1],
      [-1, 4, -2],
      [2, -5, 3],
      [-5, 3, -1],
    ] as [b: number, c: number, h: number][],
    make(b: number, c: number, h: number) {
      const S = -b;
      const [U, V] = [S + 2 * h, c + h * S + h * h];
      return {
        branch: h > 0 ? "더한 수가 양수" : "더한 수가 음수",
        slots: [tri(1, b, c), sgn(h), sgn(h)],
        answer: `$${bySP(U, V)}=0$`,
        steps: [
          [
            vieta(1, b, c),
            `처음 두 근의 합과 곱 가운데 하나를 바르게 구했다.`,
            `$x$ 대신 $x${sgn(-h)}$를 처음 방정식에 넣어 구해도 된다.`,
            `두 근의 합의 부호를 바꾸지 않았다.`,
          ],
          [
            `새 두 근의 합은 $(\\alpha${sgn(h)})+(\\beta${sgn(h)})=(\\alpha+\\beta)${sgn(2 * h)}=${U}$이다.`,
            `새 두 근의 합을 처음 합의 식으로 나타냈으나 값을 잘못 계산했다.`,
            `두 근을 직접 구하여 더해도 된다.`,
            h > 0 ? `더한 수를 한 번만 더했다.` : `뺀 수를 한 번만 뺐다.`,
          ],
          `새 두 근의 곱은 $(\\alpha${sgn(h)})(\\beta${sgn(h)})=\\alpha\\beta${lead(h)}(\\alpha+\\beta)+${h * h}$이다.`,
          [
            `값을 넣으면 새 두 근의 곱은 $${c}${sgn(h * S)}+${h * h}=${V}$이다.`,
            `새 두 근의 곱을 바르게 전개했으나 값을 잘못 계산했다.`,
            `두 근을 직접 구하여 곱해도 된다.`,
            `전개할 때 두 근의 합이 든 항을 빠뜨렸다.`,
          ],
          `따라서 구하는 이차방정식은 $${bySP(U, V)}=0$이다.`,
        ],
      };
    },
    check([s, h, h2]) {
      const f = E(s);
      const [z, w] = quadRoots(f);
      const g = through(put(E(`x${h}`), "x", z), put(E(`x${h2}`), "x", w));
      const [u, v] = sumProduct(g);
      return res(equation(g), both(f), u, v);
    },
  }),
  spec({
    key: "factor-over-complex-numbers",
    format: "서술형",
    difficulty: "기본",
    title: "이차식을 근을 이용하여 두 일차식의 곱으로 나타내기",
    ability: "understanding",
    plan: "이차식을 0으로 둔 방정식의 두 근을 구하고 근으로 일차식을 만든다.",
    why: "근의 공식으로 구한 두 근을 인수분해된 꼴에 넣으면 된다.",
    concepts: [1, 4],
    pre: [PRE.formula, PRE.fromRoots],
    prompt: `이차식 $@$를 복소수의 범위에서 두 일차식의 곱으로 인수분해하고, 그 과정을 서술하시오.`,
    args: [
      [2, -3],
      [-1, -2],
      [3, 5],
      [1, -4],
      [-2, 7],
    ] as [p: number, v: number][],
    make(p: number, v: number) {
      const T = p * p - v;
      const f = bySP(2 * p, T);
      const r = part(v);
      const one = `(x${sgn(-p)}-${r})(x${sgn(-p)}+${r})`;
      const [z, y] = pairText(p, v);
      return {
        branch: v > 0 ? "두 근이 실수" : "두 근이 허수",
        slots: [f],
        answer: `$${one}$`,
        steps: [
          `이차방정식 $${f}=0$의 두 근을 구한다.`,
          [
            `근의 공식에서 $x=${p}\\pm\\sqrt{${wrap(p)}^2-${wrap(T)}}=${p}\\pm\\sqrt{${v}}$이므로 두 근은 $${z}$, $${y}$이다.`,
            `근의 공식에 계수는 바르게 넣었으나 두 근을 잘못 정리했다.`,
            `완전제곱식으로 고쳐 두 근을 구해도 된다.`,
            `근호 안의 상수항의 부호를 잘못 썼다.`,
          ],
          `$x^2$의 계수가 $1$이므로 이차식은 $\\{x-(${z})\\}\\{x-(${y})\\}$ 꼴로 나타낼 수 있다.`,
          [
            `안쪽 괄호를 풀면 $${f}=${one}$이다.`,
            `두 근으로 일차식 두 개를 만들었으나 안쪽 괄호를 풀 때 부호를 잘못 썼다.`,
            `이차식을 제곱의 차의 꼴로 고쳐 인수분해해도 된다.`,
            `근의 부호를 바꾸지 않고 일차식을 만들었다.`,
          ],
          `우변을 전개하면 $(x${sgn(-p)})^2-(${r})^2=${f}$가 되어 처음 식과 같다.`,
        ],
      };
    },
    check([s]) {
      const f = E(s);
      const [z, w] = quadRoots(f);
      need(!minus(through(z, w), f).size);
      return res(`$(x-(${write(z)}))(x-(${write(w)}))$`, [z, w], f);
    },
  }),
  /* ── 응용 ── */
  spec({
    key: "roots-from-multiple-of-reciprocals",
    format: "객관식",
    difficulty: "응용",
    title: "두 근의 역수에 같은 수를 곱한 두 수를 근으로 하는 이차방정식",
    ability: "calculation",
    plan: "새 두 근의 합과 곱을 통분하여 구하고 주어진 이차항의 계수를 곱한다.",
    why: "분수인 새 근의 합과 곱을 구하고 계수를 맞추는 두 단계가 이어진다.",
    concepts: [1, 2],
    pre: [PRE.sumProduct, "h1-01-04-c3"],
    prompt: `이차방정식 $@=0$의 ${ROOTS}, 두 수 $\\dfrac{@}{\\alpha}$, $\\dfrac{@}{\\beta}$를 근으로 하고 $x^2$의 계수가 $@$인 이차방정식은?`,
    args: [
      [[1, -3, 5], 2],
      [[2, 1, 3], 2],
      [[1, 4, 2], 3],
      [[3, -1, 5], 2],
      [[2, -5, 4], 3],
    ] as [f: Tri, k: number][],
    make(f: Tri, k: number) {
      const [a, b, c] = f;
      const right: Tri = [c, k * b, k * k * a];
      return {
        branch: b < 0 ? "두 근의 합이 양수" : "두 근의 합이 음수",
        slots: [tri(...f), k, k, c],
        answer: eqn(right),
        steps: [
          vieta(a, b, c),
          `새 두 근의 합은 $\\dfrac{${k}}{\\alpha}+\\dfrac{${k}}{\\beta}=\\dfrac{${k}(\\alpha+\\beta)}{\\alpha\\beta}=${over(-k * b, c)}$이고, 새 두 근의 곱은 $\\dfrac{${k * k}}{\\alpha\\beta}=${over(k * k * a, c)}$이다.`,
          `$x^2$의 계수가 $${c}$이므로 일차항의 계수는 $${c}\\times ${paren(over(k * b, c))}=${k * b}$, 상수항은 $${c}\\times ${paren(over(k * k * a, c))}=${k * k * a}$이다. 따라서 구하는 이차방정식은 ${eqn(right)}이다.`,
        ],
        wrong: [
          [
            eqn([c, -k * b, k * k * a]),
            "새 두 근의 합의 부호를 바꾸지 않았다.",
          ],
          [
            eqn([c, k * b, k * a]),
            "새 두 근의 곱에서 곱한 수를 한 번만 곱했다.",
          ],
          [eqn([c, b, k * k * a]), "새 두 근의 합에 곱한 수를 빠뜨렸다."],
          [eqn([c, b, a]), "역수만 근으로 하는 이차방정식을 구했다."],
        ],
      };
    },
    check([s, k, k2, m]) {
      const f = E(s);
      const [z, w] = quadRoots(f);
      // 두 근의 역수는 다른 근을 두 근의 곱으로 나눈 값이다.
      const under = val(mul(z, w));
      const inv = (u: Sum) => times(u, rat(val(n(1)).div(under)));
      const g = through(times(E(k), inv(w)), times(E(k2), inv(z)));
      const [u, v] = sumProduct(g);
      return res(equation(times(g, E(m))), [...both(f), u, v]);
    },
  }),
  spec({
    key: "roots-squared-coefficient-sum",
    format: "객관식",
    difficulty: "응용",
    title: "두 근의 제곱을 근으로 하는 이차방정식의 두 계수의 합",
    ability: "calculation",
    plan: "제곱한 두 수의 합과 곱을 구해 새 이차방정식의 계수를 정한다.",
    why: "제곱의 합을 합과 곱으로 바꾸고 새 식의 계수의 부호를 정해야 한다.",
    concepts: [1, 2],
    pre: [PRE.sumProduct, PRE.symmetric],
    prompt: `이차방정식 $@=0$의 ${ROOTS}, 두 수 $\\alpha^2$, $\\beta^2$을 근으로 하는 이차방정식은 $x^2+px+q=0$이다. 두 상수 $p$, $q$에 대하여 $p+q$의 값은?`,
    args: [
      [-3, 1, 1],
      [1, -3, 0],
      [-2, 4, 3],
      [5, 2, 2],
      [-1, 3, 4],
    ] as [b: number, c: number, less: number][],
    make(b: number, c: number, less: number) {
      const s = b * b - 2 * c;
      const [p, q] = [-s, c * c];
      const w = p + q;
      return {
        branch: s > 0 ? "제곱의 합이 양수" : "제곱의 합이 음수",
        slots: [tri(1, b, c)],
        answer: `$${w}$`,
        steps: [
          vieta(1, b, c),
          `새 두 근의 합은 $\\alpha^2+\\beta^2=(\\alpha+\\beta)^2-2\\alpha\\beta=${wrap(-b)}^2-2\\times ${wrap(c)}=${s}$이므로 $p=${p}$이다.`,
          `새 두 근의 곱은 $\\alpha^2\\beta^2=(\\alpha\\beta)^2=${wrap(c)}^2=${q}$이므로 $q=${q}$이다.`,
          `따라서 $p+q=${p}+${q}=${w}$이다.`,
        ],
        wrong: split(
          w,
          [
            [s + q, "일차항의 계수의 부호를 바꾸지 않았다."],
            [-b * b + q, "제곱의 합에서 두 근의 곱의 두 배를 빼지 않았다."],
            [p + c, "두 근의 곱을 제곱하지 않았다."],
            [p, "일차항의 계수만 답했다."],
            [q, "상수항만 답했다."],
            [w + 4, "두 근의 곱의 두 배를 더하고 뺄 때 틀렸다."],
            [w - 5, "두 근의 합을 제곱할 때 틀렸다."],
            [w + 9, "두 근의 합의 제곱을 빠뜨렸다."],
          ],
          less,
        ),
      };
    },
    check([s]) {
      const f = E(s);
      const g = mapped(f, (z) => mul(z, z));
      const [p, q] = [coef(g, "x", 1), coef(g, "x", 0)];
      return res(plus(p, q), [...both(f), eq("p", p), eq("q", q)]);
    },
  }),
  spec({
    key: "root-with-surd-denominator",
    format: "단답형",
    difficulty: "응용",
    title: "분모에 근호가 있는 수를 근으로 갖는 이차방정식",
    ability: "problem_solving",
    plan: "분모를 유리화하여 근을 간단히 한 뒤 다른 근을 정하고 합과 곱을 구한다.",
    why: "근을 먼저 정리해야 다른 근이 보이므로 두 개념을 차례로 써야 한다.",
    concepts: [1, 3],
    pre: [PRE.rationalize, PRE.sumProduct],
    prompt: `두 유리수 $a$, $b$에 대하여 이차방정식 $x^2+ax+b=0$의 한 근이 $\\dfrac{@}{@}$일 때, $a+b$의 값을 구하시오.`,
    args: [
      [1, 3, 2],
      [2, 2, 3],
      [1, 4, 11],
      [2, 3, 5],
      [3, 2, 2],
    ] as [j: number, p: number, m: number][],
    make(j: number, p: number, m: number) {
      const d = p * p - m;
      const k = j * d;
      const [a, b] = [-2 * j * p, j * j * d];
      const s = `${head(j)}\\sqrt{${m}}`;
      const [z, y] = [`${j * p}-${s}`, `${j * p}+${s}`];
      return {
        branch:
          j === 1 ? "유리화한 근의 계수가 1" : "유리화한 근의 계수가 1이 아님",
        slots: [k, `${p}+\\sqrt{${m}}`],
        answer: `$${a + b}$`,
        steps: [
          `분모와 분자에 $${p}-\\sqrt{${m}}$을 곱하면 $\\dfrac{${k}}{${p}+\\sqrt{${m}}}=\\dfrac{${k}(${p}-\\sqrt{${m}})}{${p * p}-${m}}=${z}$이다.`,
          `$a$, $b$가 유리수이므로 다른 한 근은 $${y}$이다.`,
          `두 근의 합이 $${2 * j * p}$이므로 $a=${a}$이고, 두 근의 곱이 $${(j * p) ** 2}-${j * j * m}=${b}$이므로 $b=${b}$이다.`,
          `따라서 $a+b=${a}+${b}=${a + b}$이다.`,
        ],
      };
    },
    check([k, u]) {
      const low = E(u);
      const other = flip(low);
      const z = times(
        times(E(k), other),
        rat(val(n(1)).div(val(times(low, other)))),
      );
      need(!minus(mul(z, low), E(k)).size);
      const f = fromOne(z);
      const [a, b] = [coef(f, "x", 1), coef(f, "x", 0)];
      return res(plus(a, b), [
        eq(`\\dfrac{${k}}{${u}}`, z),
        eq("a", a),
        eq("b", b),
      ]);
    },
  }),
  spec({
    key: "constant-from-sum-and-square-sum",
    format: "단답형",
    difficulty: "응용",
    title: "두 근의 합과 제곱의 합에서 구하는 상수항",
    ability: "understanding",
    plan: "두 근의 곱을 먼저 구하고 이차항의 계수를 곱해 상수항을 정한다.",
    why: "주어진 두 값에서 곱을 끌어내고 이차항의 계수까지 챙겨야 한다.",
    concepts: [1, 2],
    pre: [PRE.symmetric, PRE.linear],
    prompt: `두 근의 합이 $@$이고 두 근의 제곱의 합이 $@$이며 $x^2$의 계수가 $@$인 이차방정식의 상수항을 구하시오.`,
    args: [
      [3, 11, 2],
      [4, 10, 3],
      [-2, 12, 5],
      [5, 15, 2],
      [-3, 5, 4],
    ] as [S: number, N: number, m: number][],
    make(S: number, N: number, m: number) {
      const T = (S * S - N) / 2;
      return {
        branch: T > 0 ? "두 근의 곱이 양수" : "두 근의 곱이 음수",
        slots: [S, N, m],
        answer: `$${m * T}$`,
        steps: [
          `두 근을 $\\alpha$, $\\beta$라 하면 $(\\alpha+\\beta)^2=\\alpha^2+\\beta^2+2\\alpha\\beta$이다.`,
          `$${wrap(S)}^2=${N}+2\\alpha\\beta$이므로 $\\alpha\\beta=${T}$이다.`,
          `$x^2$의 계수가 $${m}$이므로 이차방정식은 $${m}(${bySP(S, T)})=0$, 곧 $${tri(m, -m * S, m * T)}=0$이다.`,
          `따라서 상수항은 $${m * T}$이다.`,
        ],
      };
    },
    check([S, N, m]) {
      const T = only(
        range(-60, 60).filter((t) => {
          const f = total(E("x^2"), scale(times(E(S), X), -1), n(t));
          return !minus(powerSum(f, 2), E(N)).size;
        }),
      );
      const f = times(total(E("x^2"), scale(times(E(S), X), -1), n(T)), E(m));
      return res(coef(f, "x", 0), [eq(PROD, T), f]);
    },
  }),
  spec({
    key: "roots-plus-crossed-reciprocals",
    format: "서술형",
    difficulty: "응용",
    title: "한 근과 다른 근의 역수의 합을 근으로 하는 이차방정식",
    ability: "problem_solving",
    plan: "새 두 근의 합과 곱을 각각 전개하고 통분하여 합과 곱의 식으로 고친다.",
    why: "곱을 전개할 때 상수가 나오고 분수의 계산이 이어져 식을 차례로 정리해야 한다.",
    concepts: [1, 2],
    pre: [PRE.sumProduct, "h1-01-04-c3"],
    prompt: `이차방정식 $@=0$의 ${ROOTS}, 두 수 $\\alpha+\\dfrac{1}{\\beta}$, $\\beta+\\dfrac{1}{\\alpha}$을 근으로 하고 $x^2$의 계수가 $@$인 이차방정식을 구하고, 그 과정을 서술하시오.`,
    args: [
      [-5, 2],
      [2, 3],
      [-1, 4],
      [4, 2],
      [-3, 5],
    ] as [b: number, c: number][],
    make(b: number, c: number) {
      const S = -b;
      const [U, V] = [S * (c + 1), (c + 1) ** 2];
      return {
        branch: S > 0 ? "두 근의 합이 양수" : "두 근의 합이 음수",
        slots: [tri(1, b, c), c],
        answer: eqn([c, -U, V]),
        steps: [
          [
            vieta(1, b, c),
            `처음 두 근의 합과 곱 가운데 하나를 바르게 구했다.`,
            `$\\alpha+\\dfrac{1}{\\beta}=\\dfrac{\\alpha\\beta+1}{\\beta}$로 먼저 고쳐도 된다.`,
            `두 근의 합의 부호를 바꾸지 않았다.`,
          ],
          [
            `새 두 근의 합은 $(\\alpha+\\beta)+\\dfrac{\\alpha+\\beta}{\\alpha\\beta}=${S}+${paren(over(S, c))}=${over(U, c)}$이다.`,
            `두 역수의 합은 바르게 통분했으나 새 두 근의 합을 잘못 계산했다.`,
            `두 수를 각각 통분한 뒤 더해도 된다.`,
            `두 역수의 합을 $\\dfrac{1}{\\alpha+\\beta}$로 계산했다.`,
          ],
          `새 두 근의 곱을 전개하면 $\\alpha\\beta+1+1+\\dfrac{1}{\\alpha\\beta}=\\alpha\\beta+2+\\dfrac{1}{\\alpha\\beta}$이다.`,
          [
            `값을 넣으면 새 두 근의 곱은 $${c}+2+\\dfrac{1}{${c}}=${over(V, c)}$이다.`,
            `새 두 근의 곱은 바르게 전개했으나 값을 잘못 계산했다.`,
            `$\\dfrac{(\\alpha\\beta+1)^2}{\\alpha\\beta}$으로 고쳐 계산해도 된다.`,
            `전개할 때 가운데의 두 항을 빠뜨렸다.`,
          ],
          `$x^2$의 계수가 $${c}$이므로 구하는 이차방정식은 ${eqn([c, -U, V])}이다.`,
        ],
      };
    },
    check([s, m]) {
      const f = E(s);
      const [z, w] = quadRoots(f);
      const under = val(n(1)).div(val(mul(z, w)));
      const g = through(
        plus(z, times(z, rat(under))),
        plus(w, times(w, rat(under))),
      );
      const [u, v] = sumProduct(g);
      return res(equation(times(g, E(m))), both(f), u, v);
    },
  }),
  spec({
    key: "swap-coefficients-after-surd-root",
    format: "서술형",
    difficulty: "응용",
    title: "한 무리수 근으로 정한 두 계수를 바꾸어 놓은 이차방정식",
    ability: "problem_solving",
    plan: "다른 근을 정해 두 계수를 구하고 계수를 바꾼 방정식을 세워 푼다.",
    why: "한 방정식에서 얻은 결과를 다른 방정식의 계수로 옮겨 다시 풀어야 한다.",
    concepts: [1, 3],
    pre: [PRE.sumProduct, PRE.factor],
    prompt: `두 유리수 $a$, $b$에 대하여 이차방정식 $x^2+ax+b=0$의 한 근이 $@$이다. 이차방정식 $x^2+bx+a=0$의 두 근을 구하고, 그 과정을 서술하시오.`,
    args: [
      [1, 2],
      [3, 10],
      [2, 7],
      [6, 35],
      [3, 14],
    ] as [p: number, v: number][],
    make(p: number, v: number) {
      const [a, b] = [-2 * p, p * p - v];
      const d = Math.sqrt(b * b - 4 * a);
      const [r, s] = [(-b - d) / 2, (-b + d) / 2];
      const [z, y] = pairText(p, v);
      return {
        branch: b > 0 ? "두 근의 곱이 양수" : "두 근의 곱이 음수",
        slots: [z],
        answer: `$x=${r}$ 또는 $x=${s}$`,
        steps: [
          [
            `$a$, $b$가 유리수이므로 다른 한 근은 $${y}$이다.`,
            `다른 한 근은 바르게 썼으나 계수가 유리수라는 까닭을 적지 않았다.`,
            `주어진 근을 대입하여 유리수 부분과 무리수 부분을 견주어도 된다.`,
            `부호를 모두 바꾼 수를 다른 근으로 보았다.`,
          ],
          [
            `두 근의 합이 $${2 * p}$이므로 $a=${a}$이다.`,
            `두 근의 합은 바르게 구했으나 $a$의 값을 정하지 못했다.`,
            `$x${sgn(-p)}=${part(v)}$의 양변을 제곱하여 계수를 구해도 된다.`,
            `합의 부호를 바꾸지 않고 $a$로 답했다.`,
          ],
          `두 근의 곱에서 $b=(${z})(${y})=${b}$이다.`,
          `따라서 $x^2+bx+a=0$은 $${tri(1, b, a)}=0$이다.`,
          [
            `좌변을 인수분해하면 $${factored(r, s)}=0$이므로 $x=${r}$ 또는 $x=${s}$이다.`,
            `계수를 바꾼 방정식은 세웠으나 두 근 가운데 하나만 바르게 구했다.`,
            `근의 공식으로 두 근을 구해도 된다.`,
            `계수를 바꾸지 않은 방정식을 풀었다.`,
          ],
        ],
      };
    },
    check([s]) {
      const z = E(s);
      const f = fromOne(z);
      const [a, b] = [coef(f, "x", 1), coef(f, "x", 0)];
      const two = intRoots(total(E("x^2"), times(b, X), a));
      return res(
        `$x=${two[0]}$ 또는 $x=${two[1]}$`,
        flip(z),
        eq("a", a),
        two.map((v) => eq("x", v)),
      );
    },
  }),
  /* ── 심화하 ── */
  spec({
    key: "claims-on-conjugate-roots",
    format: "객관식",
    difficulty: "심화하",
    title: "계수의 조건과 짝이 되는 근에 대한 명제",
    ability: "reasoning",
    plan: "계수가 유리수인지 실수인지에 따라 짝이 되는 근이 있는지 판단하고 반례를 든다.",
    why: "계수에 대한 조건이 왜 필요한지 이해하고 조건이 빠진 경우의 반례를 찾아야 한다.",
    concepts: [1, 3],
    pre: [PRE.sumProduct, "h1-02-03-c2", PRE.irrational],
    prompt: boxes.map(
      (keys) =>
        `$x^2$의 계수가 $1$인 이차방정식에 대하여 <보기>에서 옳은 것만을 있는 대로 고른 것은?\n\n<보기>\n${keys.map((k, i) => `${"ㄱㄴㄷ"[i]}. ${claims[k][0]}`).join("\n")}`,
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
      return res(
        boxes[form]
          .flatMap((k, i) => (holds(k) ? ["ㄱㄴㄷ"[i]] : []))
          .join(", "),
      );
    },
  }),
  spec({
    key: "roots-as-reciprocals-of-shifted",
    format: "객관식",
    difficulty: "심화하",
    title: "두 근에서 같은 수를 뺀 수의 역수를 근으로 하는 이차방정식",
    ability: "problem_solving",
    plan: "두 근에서 수를 뺀 값의 곱을 이차식의 값으로 구하고 새 근의 합과 곱을 정한다.",
    why: "분모의 곱을 인수분해된 꼴에 수를 넣은 값으로 읽으면 계산이 이어진다.",
    concepts: [1, 2],
    pre: [PRE.sumProduct, PRE.expand, "h1-01-04-c3"],
    prompt: `이차방정식 $@=0$의 ${ROOTS}, 두 수 $\\dfrac{1}{\\alpha@}$, $\\dfrac{1}{\\beta@}$을 근으로 하고 $x^2$의 계수가 $@$인 이차방정식은?`,
    args: [
      [-3, 4, 1],
      [1, -1, 2],
      [-5, 3, -1],
      [4, 1, 1],
      [-1, 5, 3],
    ] as [b: number, c: number, h: number][],
    make(b: number, c: number, h: number) {
      const S = -b;
      const w = h * h + b * h + c;
      const t = S - 2 * h;
      const right: Tri = [w, -t, 1];
      return {
        branch: t > 0 ? "새 두 근의 합이 양수" : "새 두 근의 합이 음수",
        slots: [tri(1, b, c), sgn(-h), sgn(-h), w],
        answer: eqn(right),
        steps: [
          vieta(1, b, c),
          `분모의 곱은 $(\\alpha${sgn(-h)})(\\beta${sgn(-h)})=\\alpha\\beta${lead(-h)}(\\alpha+\\beta)+${h * h}=${c}${sgn(-h * S)}+${h * h}=${w}$이다.`,
          `새 두 근의 합은 $\\dfrac{(\\alpha${sgn(-h)})+(\\beta${sgn(-h)})}{${w}}=${over(t, w)}$이고, 새 두 근의 곱은 $\\dfrac{1}{${w}}$이다.`,
          `$x^2$의 계수가 $${w}$이므로 구하는 이차방정식은 ${eqn(right)}이다.`,
        ],
        wrong: [
          [eqn([w, t, 1]), "새 두 근의 합의 부호를 바꾸지 않았다."],
          [eqn([w, -S, 1]), "분자에서 뺀 수를 정리하지 않았다."],
          [eqn([w, h - S, 1]), "분자에서 수를 한 번만 뺐다."],
          [eqn([w, -t, w]), "새 두 근의 곱을 1로 보았다."],
        ],
      };
    },
    check([s, h, h2, m]) {
      const f = E(s);
      const [z, w] = quadRoots(f);
      const low = [put(E(`x${h}`), "x", z), put(E(`x${h2}`), "x", w)];
      const under = val(n(1)).div(val(mul(low[0], low[1])));
      const g = through(times(low[1], rat(under)), times(low[0], rat(under)));
      const [u, v] = sumProduct(g);
      return res(equation(times(g, E(m))), [...both(f), u, v]);
    },
  }),
  spec({
    key: "recover-from-misremembered-formula",
    format: "단답형",
    difficulty: "심화하",
    title: "근의 공식을 잘못 기억하여 얻은 두 근에서 찾는 처음 방정식",
    ability: "reasoning",
    plan: "잘못 쓴 공식으로 얻은 두 근의 합과 곱을 계수로 나타내어 처음 계수를 구한다.",
    why: "잘못된 공식에서도 합과 곱을 식으로 계산하여 어느 값이 달라지는지 알아내야 한다.",
    concepts: [1],
    pre: [PRE.formula, PRE.difference, PRE.sumProduct],
    prompt: `어떤 학생이 이차방정식 $x^2+ax+b=0$을 푸는데 근의 공식을 $x=\\dfrac{-a\\pm\\sqrt{a^2-b}}{2}$로 잘못 기억하여 두 근 $@$, $@$를 얻었다. 두 상수 $a$, $b$에 대하여 $a+b$의 값을 구하시오.`,
    args: [
      [4, -1],
      [3, 2],
      [-2, 1],
      [5, -3],
      [2, 1],
    ] as [u: number, v: number][],
    make(u: number, v: number) {
      const [a, b] = [-(u + v), 4 * u * v];
      return {
        branch: b > 0 ? "상수항이 양수" : "상수항이 음수",
        slots: [u, v],
        answer: `$${a + b}$`,
        steps: [
          `잘못 얻은 두 근의 합은 $\\dfrac{-a+\\sqrt{a^2-b}}{2}+\\dfrac{-a-\\sqrt{a^2-b}}{2}=-a$이므로 $-a=${u}+${wrap(v)}=${u + v}$에서 $a=${a}$이다.`,
          `잘못 얻은 두 근의 곱은 $\\dfrac{(-a)^2-(a^2-b)}{4}=\\dfrac{b}{4}$이다.`,
          `$\\dfrac{b}{4}=${wrap(u)}\\times ${wrap(v)}=${u * v}$이므로 $b=${b}$이다.`,
          `따라서 $a+b=${a}+${wrap(b)}=${a + b}$이다.`,
        ],
      };
    },
    check([s, t]) {
      const [u, v] = [int(E(s)), int(E(t))].sort((x, y) => x - y);
      // 두 근의 차는 sqrt(a^2-b), 합은 -a이다.
      const good = range(-40, 40).flatMap((a) =>
        range(-200, 200)
          .filter(
            (b) =>
              a * a - b >= 0 &&
              Math.abs((-a - Math.sqrt(a * a - b)) / 2 - u) < 1e-9 &&
              Math.abs((-a + Math.sqrt(a * a - b)) / 2 - v) < 1e-9,
          )
          .map((b) => [a, b] as const),
      );
      const [a, b] = only(good);
      return res(a + b, [eq("a", a), eq("b", b)]);
    },
  }),
  spec({
    key: "quadratic-with-two-fixed-values",
    format: "단답형",
    difficulty: "심화하",
    title: "함숫값이 자신과 같아지는 두 수로 정하는 이차식",
    ability: "problem_solving",
    plan: "이차식에서 x를 뺀 식을 두 근으로 인수분해하고 남은 조건으로 계수를 정한다.",
    why: "주어진 방정식을 이차식에서 x를 뺀 식의 근에 대한 조건으로 바꾸어 읽어야 한다.",
    concepts: [1, 4],
    pre: [PRE.fromRoots, PRE.linear, "h1-01-10-c2"],
    prompt: `이차식 $f(x)$에 대하여 이차방정식 $f(x)=x$의 두 근이 $@$, $@$이고 $f(@)=@$일 때, $f(@)$의 값을 구하시오.`,
    args: [
      [1, 3, 2, 0, 4],
      [-2, 1, 1, 2, -1],
      [2, 5, -1, 1, 3],
      [-1, 4, 3, 3, 1],
      [-3, -1, 2, 1, -2],
    ] as [r: number, s: number, m: number, k: number, t: number][],
    make(r: number, s: number, m: number, k: number, t: number) {
      const at = (x: number) => (x - r) * (x - s);
      const N = m * at(k) + k;
      const w = m * at(t) + t;
      const F = factored(r, s);
      const c = m === 1 ? "" : m === -1 ? "-" : `${m}`;
      return {
        branch: m > 0 ? "이차항의 계수가 양수" : "이차항의 계수가 음수",
        slots: [r, s, k, N, t],
        answer: `$${w}$`,
        steps: [
          `$f(x)-x=0$의 두 근이 $${r}$, $${s}$이므로 이차항의 계수를 $a$라 하면 $f(x)-x=a${F}$이다.`,
          `$x=${k}$를 넣으면 $f(${k})-${wrap(k)}=${N - k}$이고 우변은 $${at(k)}a$이므로 $a=${m}$이다.`,
          `따라서 $f(x)=${c}${F}+x$이다.`,
          `$x=${t}$를 넣으면 $f(${t})=${m === 1 ? at(t) : `${c}${m === -1 ? "" : "\\times "}${wrap(at(t))}`}+${wrap(t)}=${w}$이다.`,
        ],
      };
    },
    check([r, s, k, N, t]) {
      const g = through(E(r), E(s));
      const a = val(minus(E(N), E(k))).div(val(put(g, "x", int(E(k)))));
      const f = plus(times(g, rat(a)), X);
      need(!minus(put(f, "x", int(E(r))), E(r)).size);
      return res(put(f, "x", int(E(t))), [eq("a", a), eq("f(x)", f)]);
    },
  }),
  spec({
    key: "ratio-of-conjugate-roots-as-new-roots",
    format: "서술형",
    difficulty: "심화하",
    title: "한 근만 주어진 이차방정식에서 두 근의 비를 근으로 하는 방정식",
    ability: "reasoning",
    plan: "계수의 조건으로 다른 근을 정하고 두 근의 비의 합과 곱을 구해 식을 세운다.",
    why: "계수가 유리수인지 실수인지에 따라 다른 근을 정한 뒤 비의 합을 합과 곱으로 바꾸어야 한다.",
    concepts: [1, 2, 3],
    pre: [PRE.sumProduct, PRE.symmetric, PRE.conj],
    prompt: ["유리수", "실수"].map(
      (w) =>
        `두 ${w} $a$, $b$에 대하여 이차방정식 $x^2+ax+b=0$의 한 근이 $@$이다. 이 방정식의 ${ROOTS}, 두 수 $\\dfrac{\\beta}{\\alpha}$, $\\dfrac{\\alpha}{\\beta}$를 근으로 하고 $x^2$의 계수가 $b$인 이차방정식을 구하고, 그 과정을 서술하시오.`,
    ),
    args: [
      [3, 2],
      [2, -3],
      [1, -4],
      [4, 5],
      [-1, -1],
    ] as [p: number, v: number][],
    make(p: number, v: number) {
      const [S, T] = [2 * p, p * p - v];
      const U = S * S - 2 * T;
      const [z, y] = pairText(p, v);
      return {
        branch: v > 0 ? "계수가 유리수인 경우" : "계수가 실수인 경우",
        form: v > 0 ? 0 : 1,
        slots: [z],
        answer: eqn([T, -U, T]),
        steps: [
          [
            `$a$, $b$가 ${v > 0 ? "유리수" : "실수"}이므로 다른 한 근은 $${y}$이다.`,
            `다른 한 근은 바르게 썼으나 계수의 조건을 까닭으로 적지 않았다.`,
            `주어진 근을 대입하여 $a$, $b$를 먼저 구해도 된다.`,
            `부호를 모두 바꾼 수를 다른 근으로 보았다.`,
          ],
          `따라서 $${SUM}=${S}$, $${PROD}=${T}$이고 $b=${T}$이다.`,
          [
            `새 두 근의 합은 $\\dfrac{\\beta}{\\alpha}+\\dfrac{\\alpha}{\\beta}=\\dfrac{(\\alpha+\\beta)^2-2\\alpha\\beta}{\\alpha\\beta}=${over(U, T)}$이다.`,
            `새 두 근의 합을 합과 곱의 식으로 고쳤으나 값을 잘못 계산했다.`,
            `두 근의 비를 직접 계산하여 더해도 된다.`,
            `분자의 제곱의 합을 $(\\alpha+\\beta)^2$으로 계산했다.`,
          ],
          `새 두 근의 곱은 $\\dfrac{\\beta}{\\alpha}\\times \\dfrac{\\alpha}{\\beta}=1$이다.`,
          [
            `$x^2$의 계수가 $${T}$이므로 구하는 이차방정식은 ${eqn([T, -U, T])}이다.`,
            `합과 곱으로 식을 세웠으나 이차항의 계수를 주어진 수로 고치지 않았다.`,
            `$x^2$의 계수가 $1$인 식을 먼저 세운 뒤 양변에 $${T}$를 곱해도 된다.`,
            `상수항에 이차항의 계수를 곱하지 않았다.`,
          ],
        ],
      };
    },
    check([s], form) {
      const z = C(s);
      need(isReal(z) === !form);
      const f = fromOne(z);
      const w = minus(scale(coef(f, "x", 1), -1), z);
      const b = coef(f, "x", 0);
      const under = rat(val(n(1)).div(val(b)));
      const g = through(times(mul(w, w), under), times(mul(z, z), under));
      return res(equation(times(g, b)), w, sumProduct(g)[0], times(g, b));
    },
  }),
  spec({
    key: "two-numbers-with-same-relation",
    format: "서술형",
    difficulty: "심화하",
    title: "같은 꼴의 등식을 만족하는 서로 다른 두 수",
    ability: "reasoning",
    plan: "두 수가 한 이차방정식의 두 근임을 밝히고 합과 곱으로 식의 값을 구한다.",
    why: "두 등식을 한 방정식의 두 근으로 묶어 보고 서로 다르다는 조건의 구실을 설명해야 한다.",
    concepts: [1, 2],
    pre: [PRE.solution, PRE.sumProduct, PRE.cube],
    prompt: `서로 다른 두 수 $p$, $q$가 $@=0$, $@=0$을 만족할 때, $\\dfrac{q^2}{p}+\\dfrac{p^2}{q}$의 값을 구하고, 그 과정을 서술하시오.`,
    args: [
      [-4, 2],
      [-3, -1],
      [-6, 3],
      [2, -2],
      [3, -3],
    ] as [b: number, c: number][],
    make(b: number, c: number) {
      const S = -b;
      const top = S ** 3 - 3 * c * S;
      const w = top / c;
      return {
        branch: c > 0 ? "두 수의 곱이 양수" : "두 수의 곱이 음수",
        slots: [tri(1, b, c, "p"), tri(1, b, c, "q")],
        answer: `$${w}$`,
        steps: [
          [
            `두 등식의 꼴이 같으므로 $p$, $q$는 모두 이차방정식 $${tri(1, b, c)}=0$의 근이고, 서로 다르므로 이 방정식의 두 근이다.`,
            `두 수가 한 이차방정식의 근임은 말했으나 서로 다르다는 조건을 쓰지 않았다.`,
            `두 등식을 변끼리 빼어 $p+q$의 값을 먼저 구해도 된다.`,
            `두 수가 서로 다르다는 조건을 쓰지 않았다.`,
          ],
          [
            `따라서 $p+q=${S}$, $pq=${c}$이다.`,
            `두 수의 합과 곱 가운데 하나만 바르게 구했다.`,
            `두 등식을 더하고 빼어 합과 곱을 구해도 된다.`,
            `두 수의 합의 부호를 바꾸지 않았다.`,
          ],
          `주어진 식을 통분하면 $\\dfrac{p^3+q^3}{pq}$이다.`,
          [
            `$p^3+q^3=(p+q)^3-3pq(p+q)=${wrap(S)}^3-3\\times ${wrap(c)}\\times ${wrap(S)}=${top}$이다.`,
            `세제곱의 합을 합과 곱의 식으로 바꾸었으나 값을 잘못 계산했다.`,
            `등식에 $p$, $q$를 곱하여 세제곱을 일차식으로 낮추어도 된다.`,
            `세제곱의 합을 $(p+q)^3$으로 계산했다.`,
          ],
          `따라서 구하는 값은 $\\dfrac{${top}}{${c}}=${w}$이다.`,
        ],
      };
    },
    check([s, t]) {
      const [f, g] = [put(E(s), "p", X), put(E(t), "q", X)];
      need(!minus(f, g).size);
      const [p, q] = quadRoots(f);
      need(minus(p, q).size > 0 && size(p)[1] === 0);
      const three = powerSum(f, 3);
      const c = mul(p, q);
      return res(rat(val(three).div(val(c))), f, [plus(p, q), c], three);
    },
  }),
];
