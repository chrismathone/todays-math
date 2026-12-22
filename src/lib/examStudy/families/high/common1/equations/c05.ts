/** HC10205 음수의 제곱근. 판별식과 이차부등식은 뒤 차시로 미룬다. */
import {
  E,
  eq,
  int,
  ints,
  minus,
  n,
  need,
  only,
  plus,
  poly,
  range,
  rat,
  res,
  same,
  scale,
  solve,
  times,
  total,
  type Sum,
} from "../../check";
import { P, sgn } from "../../mp";
import { spec, type HighLessonSpecs, type Wrong } from "../../spec";
import { boxed, list, pt, split } from "../kit";
import {
  C,
  R,
  close,
  div,
  gadd,
  gmul,
  gs,
  im,
  mul,
  ndiv,
  re,
  rn,
  show,
  whole,
  type G,
} from "./check";
import { chain, cnum, nearz, ratio, zadd, zmul, zsub, zt, type Z } from "./kit";

const PARTS = "h1-02-01-c3";
const KINDS = "h1-02-01-c4";
const EQUAL = "h1-02-01-c1";
const DIVIDE = "h1-02-02-c1";
const ADD = "h1-02-02-c2";
const MULTIPLY = "h1-02-02-c3";
const CONJ = "h1-02-03-c1";
const CYCLE = "h1-02-04-c1";
const ROOT_MUL = "m3-01-03-c1";
const ROOT_DIV = "m3-01-03-c2";
const ROOT_OUT = "m3-01-03-c3";
const RATIONAL = "m3-01-03-c4";
const ROOT_ADD = "m3-01-03-c5";
const ROOT = "m3-01-01-c1";
const ROOT_SQUARE = "m3-01-01-c10";
const ABS = "m1-02-02-c3";
const SIGNS = "m1-02-04-c1";
const BINOMIAL = "m3-02-01-c1";
const SQUARE = "m3-02-01-c3";
const TWO_SQUARES = "m3-02-01-c5";
const TRANSFORM = "m3-02-01-c9";
const LINEAR = "m1-03-06-c5";

/* ── 저작 쪽 표기와 계산: 부호 규칙으로 값을 정한다. ── */

/** k√m. m은 제곱인 인수가 없는 자연수이다. */
type S = readonly [k: number, m: number];
const rt = (v: number | string) => `\\sqrt{${v}}`;
const frac = (a: string, b: string) => `\\dfrac{${a}}{${b}}`;
function pull(v: number): S {
  if (!Number.isInteger(v) || v <= 0) throw Error(`근호 안의 수 ${v}`);
  let [k, m] = [1, v];
  for (let d = 2; d * d <= m; d++)
    while (m % (d * d) === 0) [k, m] = [k * d, m / (d * d)];
  return [k, m];
}
/** `2\sqrt{3}`, i를 붙이면 `2\sqrt{3}i` */
function surd([k, m]: S, i = false): string {
  if (!k) return "0";
  if (m === 1) return i ? cnum(0, k) : `${k}`;
  return `${k === 1 ? "" : k === -1 ? "-" : k}${rt(m)}${i ? "i" : ""}`;
}
const by = (c: number, [k, m]: S): S => [c * k, m];
const plusSign = (text: string) => (text.startsWith("-") ? text : `+${text}`);
/** 이어서 더하는 식. 음수는 괄호로 묶는다. */
const sums = (...texts: readonly string[]) =>
  texts.map((t, k) => (k && t.startsWith("-") ? `(${t})` : t)).join("+");
/** 실수부분이 정수이고 허수부분이 k√m인 수 */
const mix = (a: number, s: S) =>
  !s[0] ? `${a}` : a ? `${a}${plusSign(surd(s, true))}` : surd(s, true);
/** 근호 안의 음수의 부호만 i로 바꾼 꼴 */
const bare = (v: number) => (v > 0 ? rt(v) : v === -1 ? "i" : `${rt(-v)}i`);
/** `\sqrt{-12}=\sqrt{12}i=2\sqrt{3}i` */
const turn = (v: number) => chain(rt(v), bare(v), surd(pull(-v), true));
const both = (a: number, b: number) => rt(a) + rt(b);
/** 두 제곱근의 곱의 과정 */
function mulText(a: number, b: number): string {
  const v = Math.abs(a * b);
  const s = pull(v);
  const inside = `${bare(a)}\\times ${bare(b)}`;
  if (a < 0 && b < 0)
    return chain(both(a, b), inside, `${rt(v)}i^2`, surd(by(-1, s)));
  if (a < 0 || b < 0)
    return chain(both(a, b), inside, `${rt(v)}i`, surd(s, true));
  return chain(both(a, b), rt(v), surd(s));
}
const quot = (a: number, b: number) => frac(rt(a), rt(b));
/** 두 제곱근의 몫의 과정 */
function divText(a: number, b: number): string {
  const v = Math.abs(a / b);
  const s = pull(v);
  const mid = frac(bare(a), bare(b));
  if (a > 0 && b > 0) return chain(quot(a, b), rt(v), surd(s));
  if (a > 0)
    return chain(quot(a, b), mid, frac(surd(s), "i"), surd(by(-1, s), true));
  if (b < 0) return chain(quot(a, b), mid, rt(v), surd(s));
  return chain(quot(a, b), mid, `${rt(v)}i`, surd(s, true));
}
const integer = ([k, m]: S) => {
  if (m !== 1) throw Error("근호가 남습니다.");
  return k;
};
const mulZ = (a: number, b: number): Z => {
  const k = integer(pull(Math.abs(a * b)));
  return a < 0 && b < 0 ? [-k, 0] : a < 0 || b < 0 ? [0, k] : [k, 0];
};
const divZ = (a: number, b: number): Z => {
  const k = integer(pull(Math.abs(a / b)));
  return a > 0 && b < 0 ? [0, -k] : a < 0 && b > 0 ? [0, k] : [k, 0];
};
const kind = (z: Z) =>
  !z[1] ? "값이 실수" : !z[0] ? "값이 순허수" : "두 부분이 모두 0이 아님";
/** 문자에 대한 일차식 */
const linear = (o: Readonly<Record<string, number>>) =>
  Object.entries(o).reduce((s, [l, k]) => s.plus(P.v(l).times(k)), P.num(0))
    .tex;
/** 부호만 남은 계수 자리 */
const lead = (c: number) => (c === 1 ? "+" : c === -1 ? "-" : sgn(c));
const x0 = (a: number) => `x${sgn(-a)}`;
const DEF = `양수 $a$에 대하여 $\\sqrt{-a}=\\sqrt{a}i$이다.`;
const INV = `$\\dfrac{1}{i}=\\dfrac{i}{i^2}=-i$`;

/* ── 검산 쪽: 근호의 뜻대로 바꾸어 계산하거나 수를 직접 대입한다. ── */
const coefOf = (text: string) =>
  /^[+-]$/.test(text) ? int(`${text}1`) : int(text);
const root = (text: string) => R(`\\sqrt{${text}}`);
const over = (a: string, b: string) => div(root(a), root(b));
const neg = (z: G): G => [-z[0], -z[1]];
/** 곱에서 부호가 바뀌는가 */
const productFlips = (a: number, b: number) =>
  close(gmul(rn(a), rn(b)), neg(rn(a * b)));
/** 몫에서 부호가 바뀌는가 */
const quotientFlips = (a: number, b: number) =>
  b !== 0 && close(ndiv(rn(a), rn(b)), neg(rn(a / b)));
/** 표본에서의 값으로 일차식의 계수를 정한다. 표본 전체와 맞지 않으면 거절한다. */
const fit = (
  letters: readonly string[],
  pts: readonly (readonly number[])[],
  f: (p: readonly number[]) => number,
): Sum =>
  total(
    ...solve(
      pts.map((p) =>
        minus(total(...p.map((v, i) => scale(E(letters[i]), v))), n(f(p))),
      ),
      letters,
    ).map((v, i) => times(rat(v), E(letters[i]))),
  );
const nonzero = [-3, -2, -1, 1, 2, 3];
const alike = (...pairs: readonly (readonly [string, string])[]) =>
  need(
    pairs.every(([a, b]) => a === b),
    "되풀이되는 수가 서로 다릅니다.",
  );
const constant = (values: readonly number[]) => {
  need(values.length > 3);
  const v = whole(values[0]);
  need(values.every((w) => Math.abs(w - v) < 1e-6));
  return v;
};

/* ── <보기>의 명제 ── */
const claims: readonly (readonly [string, boolean, string, string])[] = [
  [
    "$a$가 음수이면 $\\sqrt{a^2}=-a$이다.",
    true,
    "$a^2$의 양의 제곱근은 $a$의 절댓값이고, $a$가 음수이면 그 값은 $-a$이다.",
    "음수를 제곱한 수의 양의 제곱근이 $-a$임을 놓쳤다.",
  ],
  [
    "$a$, $b$가 모두 음수이면 $\\sqrt{a}\\sqrt{b}=\\sqrt{ab}$이다.",
    false,
    "$a=-1$, $b=-4$이면 $\\sqrt{a}\\sqrt{b}=i\\times 2i=-2$이지만 $\\sqrt{ab}=\\sqrt{4}=2$이다.",
    "음수의 제곱근의 곱에서 $i^2$의 부호를 놓쳤다.",
  ],
  [
    "$a$가 양수이고 $b$가 음수이면 $\\dfrac{\\sqrt{b}}{\\sqrt{a}}=\\sqrt{\\dfrac{b}{a}}$이다.",
    true,
    "$\\dfrac{\\sqrt{b}}{\\sqrt{a}}=\\dfrac{\\sqrt{-b}i}{\\sqrt{a}}=\\sqrt{-\\dfrac{b}{a}}i$이고, $\\dfrac{b}{a}$는 음수이므로 이 값은 $\\sqrt{\\dfrac{b}{a}}$와 같다.",
    "분자만 음수의 제곱근일 때에도 부호가 바뀐다고 보았다.",
  ],
  [
    "$a$가 양수이고 $b$가 음수이면 $\\dfrac{\\sqrt{a}}{\\sqrt{b}}=\\sqrt{\\dfrac{a}{b}}$이다.",
    false,
    "$a=4$, $b=-1$이면 $\\dfrac{\\sqrt{a}}{\\sqrt{b}}=\\dfrac{2}{i}=-2i$이지만 $\\sqrt{\\dfrac{a}{b}}=\\sqrt{-4}=2i$이다.",
    "분모에 있는 $i$를 없앨 때 부호가 바뀌는 것을 놓쳤다.",
  ],
  [
    "$a$가 음수이면 $(\\sqrt{a})^2=a$이다.",
    true,
    "$\\sqrt{a}=\\sqrt{-a}i$이므로 $(\\sqrt{a})^2=(-a)\\times i^2=a$이다.",
    "제곱한 값이 양수가 된다고 보았다.",
  ],
  [
    "$a$가 음수이면 $\\sqrt{a}\\sqrt{-a}=-ai$이다.",
    true,
    "$\\sqrt{a}=\\sqrt{-a}i$이므로 $\\sqrt{a}\\sqrt{-a}=(\\sqrt{-a})^2i=-ai$이다.",
    "$-a$가 양수임을 놓쳤다.",
  ],
  [
    "$a$가 $b$보다 작으면 $\\sqrt{a-b}\\sqrt{b-a}=(b-a)i$이다.",
    true,
    "$b-a$는 양수이고 $\\sqrt{a-b}=\\sqrt{b-a}i$이므로 $\\sqrt{a-b}\\sqrt{b-a}=(\\sqrt{b-a})^2i=(b-a)i$이다.",
    "$a-b$가 음수임을 놓쳤다.",
  ],
  [
    "$\\sqrt{a}\\sqrt{b}=\\sqrt{ab}$이면 $a$, $b$ 가운데 적어도 하나는 양수이다.",
    false,
    "$a=0$, $b=-1$이면 양변이 모두 $0$이어서 등식이 성립하지만 양수인 것이 없다.",
    "값이 $0$인 경우를 살피지 않았다.",
  ],
  [
    "$a$가 음수이면 $\\sqrt{a^3}=a\\sqrt{a}$이다.",
    false,
    "$a=-1$이면 $\\sqrt{a^3}=\\sqrt{-1}=i$이지만 $a\\sqrt{a}=-i$이다.",
    "음수를 근호 밖으로 꺼낼 때의 부호를 놓쳤다.",
  ],
];
/** 명제가 이 a, b에서 성립하는가. 조건에 맞지 않는 수에서는 참으로 둔다. */
const holds: readonly ((a: number, b: number) => boolean)[] = [
  (a) => a >= 0 || close(rn(a * a), [-a, 0]),
  (a, b) => a >= 0 || b >= 0 || close(gmul(rn(a), rn(b)), rn(a * b)),
  (a, b) => a <= 0 || b >= 0 || close(ndiv(rn(b), rn(a)), rn(b / a)),
  (a, b) => a <= 0 || b >= 0 || close(ndiv(rn(a), rn(b)), rn(a / b)),
  (a) => a >= 0 || close(gmul(rn(a), rn(a)), [a, 0]),
  (a) => a >= 0 || close(gmul(rn(a), rn(-a)), [0, -a]),
  (a, b) => a >= b || close(gmul(rn(a - b), rn(b - a)), [0, b - a]),
  (a, b) => !close(gmul(rn(a), rn(b)), rn(a * b)) || a > 0 || b > 0,
  (a) => a >= 0 || close(rn(a ** 3), gmul([a, 0], rn(a))),
];
const boxes = [
  [0, 1, 4],
  [3, 2, 5],
  [4, 6, 7],
  [8, 1, 2],
  [5, 0, 6],
];

/** 값이 정해진 식을 고르는 문항의 보기 */
type Form = readonly ["곱" | "몫", number, number];
const formText = ([k, a, b]: Form) => (k === "곱" ? both(a, b) : quot(a, b));
const formValue = ([k, a, b]: Form) => (k === "곱" ? mulZ(a, b) : divZ(a, b));
const formSteps = ([k, a, b]: Form) =>
  k === "곱" ? mulText(a, b) : divText(a, b);

export const c05: HighLessonSpecs = {
  lesson: "HC10205",
  specs: [
    /* ── 기본 ── */
    spec({
      key: "sum-of-roots-of-negatives",
      format: "객관식",
      difficulty: "기본",
      title: "음수의 제곱근의 덧셈과 뺄셈",
      ability: "calculation",
      plan: "근호 안의 음수를 허수단위로 나타내고 근호 안을 간단히 하여 더한다.",
      why: "허수단위를 꺼낸 뒤 근호 안의 제곱인 인수까지 꺼내야 같은 꼴끼리 더할 수 있다.",
      concepts: [2, 4],
      pre: [ROOT_OUT, ROOT_ADD],
      prompt: `$\\sqrt{@}@\\sqrt{@}$의 값은?`,
      args: [
        [-8, 1, -18],
        [-27, -1, -12],
        [-16, -2, -49],
        [-5, 2, -45],
        [-50, -3, -8],
      ] as [a: number, c: number, b: number][],
      make(a: number, c: number, b: number) {
        const [A, B] = [pull(-a), pull(-b)];
        if (A[1] !== B[1]) throw Error("근호 안이 다릅니다.");
        const m = A[1];
        const r: S = [A[0] + c * B[0], m];
        const slip = "근호 밖의 수를 잘못 계산했다.";
        return {
          branch: m === 1 ? "근호가 모두 없어짐" : "근호가 남음",
          slots: [a, lead(c), b],
          answer: `$${surd(r, true)}$`,
          steps: [
            DEF,
            `이를 이용하면 $${turn(a)}$, $${turn(b)}$이다.`,
            `따라서 $${chain(`${rt(a)}${lead(c)}${rt(b)}`, `${surd(A, true)}${plusSign(surd(by(c, B), true))}`, surd(r, true))}$이다.`,
          ],
          wrong: [
            [surd(r), "$i$를 빠뜨렸다."],
            [
              surd([A[0] - c * B[0], m], true),
              "뒤의 항의 부호를 반대로 보았다.",
            ],
            [surd(by(-1, r), true), "전체의 부호를 반대로 썼다."],
            [surd([r[0] + 1, m], true), slip],
            [surd([r[0] - 1, m], true), slip],
            [surd([r[0] + 2, m], true), slip],
          ],
        };
      },
      check([a, c, b]) {
        return res(
          plus(root(a), scale(root(b), coefOf(c))),
          eq(`\\sqrt{${a}}`, root(a)),
          eq(`\\sqrt{${b}}`, root(b)),
        );
      },
    }),
    spec({
      key: "expression-with-given-value",
      format: "객관식",
      difficulty: "기본",
      title: "주어진 값을 가지는 제곱근의 식 고르기",
      ability: "understanding",
      plan: "보기마다 근호 안의 음수를 허수단위로 나타내어 곱이나 몫의 값을 구한다.",
      why: "근호 안의 부호가 달라질 때 값이 실수인지 허수인지와 그 부호를 구별해야 한다.",
      concepts: [1, 2],
      pre: [ROOT_MUL, ROOT_DIV],
      prompt: `다음 중 값이 $@$인 것은?`,
      args: [
        [
          ["곱", -4, -9],
          ["곱", 4, 9],
          ["곱", -4, 9],
          ["몫", -72, -2],
          ["몫", 72, -2],
        ],
        [
          ["몫", 18, -2],
          ["몫", -18, 2],
          ["몫", -18, -2],
          ["곱", -3, 3],
          ["곱", -3, -3],
        ],
        [
          ["곱", -2, 8],
          ["곱", -2, -8],
          ["몫", 32, -2],
          ["몫", -32, -2],
          ["곱", 2, 8],
        ],
        [
          ["몫", -75, -3],
          ["곱", -5, -5],
          ["몫", 75, -3],
          ["몫", -75, 3],
          ["곱", -5, 5],
        ],
        [
          ["몫", 20, -5],
          ["몫", -20, 5],
          ["몫", -20, -5],
          ["곱", -2, 2],
          ["곱", -2, -2],
        ],
      ] as Form[][],
      make(...forms: Form[]) {
        const [right, ...rest] = forms;
        const v = zt(formValue(right));
        return {
          branch: right[0] === "곱" ? "두 제곱근의 곱" : "두 제곱근의 몫",
          slots: [v],
          answer: `$${formText(right)}$`,
          steps: [
            `${DEF} 또 ${INV}이다.`,
            `이를 이용하면 $${formSteps(right)}$이다.`,
            `나머지 식의 값은 ${rest.map((f) => `$${formSteps(f)}$`).join(", ")}이므로 $${v}$가 아니다.`,
          ],
          wrong: rest.map((f): Wrong => {
            if (zt(formValue(f)) === v) throw Error("값이 같은 보기");
            return [
              `$${formText(f)}$`,
              `이 식의 값은 $${zt(formValue(f))}$이다.`,
            ];
          }),
        };
      },
      check([v], _, choices) {
        const value = (c: string) => {
          const [a, b] = [...c.matchAll(/\\sqrt\{(-?\d+)\}/g)].map((m) => m[1]);
          return c.includes("dfrac") ? over(a, b) : mul(root(a), root(b));
        };
        const hit = only(choices.filter((c) => same(value(c), C(v))));
        return res(
          hit,
          choices.map((c) => eq(c.replace(/\$/g, ""), value(c))),
        );
      },
    }),
    spec({
      key: "sum-of-two-root-products",
      format: "단답형",
      difficulty: "기본",
      title: "제곱근의 곱의 합",
      ability: "calculation",
      plan: "근호 안의 음수를 허수단위로 나타내어 곱하고 두 곱을 더한다.",
      why: "근호 안에 음수가 하나인 곱과 둘인 곱을 구별하여 계산해야 한다.",
      concepts: [1],
      pre: [ROOT_MUL, ADD],
      prompt: `$\\sqrt{@}\\sqrt{@}+\\sqrt{@}\\sqrt{@}$의 값을 구하시오.`,
      args: [
        [-2, -8, -3, 12],
        [5, -20, -6, -6],
        [-3, -27, -2, -18],
        [-7, 7, 3, -12],
        [2, -50, -5, -5],
      ] as [a: number, b: number, c: number, d: number][],
      make(a: number, b: number, c: number, d: number) {
        const [A, B] = [mulZ(a, b), mulZ(c, d)];
        const r = zadd(A, B);
        return {
          branch: kind(r),
          slots: [a, b, c, d],
          answer: `$${zt(r)}$`,
          steps: [
            DEF,
            `앞의 곱은 $${mulText(a, b)}$이다.`,
            `뒤의 곱은 $${mulText(c, d)}$이다.`,
            `따라서 구하는 값은 $${chain(sums(zt(A), zt(B)), zt(r))}$이다.`,
          ],
        };
      },
      check([a, b, c, d]) {
        const [A, B] = [mul(root(a), root(b)), mul(root(c), root(d))];
        return res(
          plus(A, B),
          eq(`\\sqrt{${a}}\\sqrt{${b}}`, A),
          eq(`\\sqrt{${c}}\\sqrt{${d}}`, B),
        );
      },
    }),
    spec({
      key: "sum-of-two-root-quotients",
      format: "단답형",
      difficulty: "기본",
      title: "제곱근의 몫의 합",
      ability: "calculation",
      plan: "분모와 분자의 음수의 제곱근을 허수단위로 나타내고 분모의 허수단위를 없앤다.",
      why: "허수단위가 분모에만 있는지, 분자에만 있는지, 모두 있는지에 따라 부호가 달라진다.",
      concepts: [1],
      pre: [ROOT_DIV, DIVIDE],
      prompt: `$\\dfrac{\\sqrt{@}}{\\sqrt{@}}+\\dfrac{\\sqrt{@}}{\\sqrt{@}}$의 값을 구하시오.`,
      args: [
        [18, -2, -12, -3],
        [-50, 2, 45, -5],
        [-48, -3, -32, -2],
        [28, -7, -54, 6],
        [-75, -3, 98, -2],
      ] as [a: number, b: number, c: number, d: number][],
      make(a: number, b: number, c: number, d: number) {
        const [A, B] = [divZ(a, b), divZ(c, d)];
        const r = zadd(A, B);
        return {
          branch: kind(r),
          slots: [a, b, c, d],
          answer: `$${zt(r)}$`,
          steps: [
            `${DEF} 또 ${INV}이다.`,
            `앞의 몫은 $${divText(a, b)}$이다.`,
            `뒤의 몫은 $${divText(c, d)}$이다.`,
            `따라서 구하는 값은 $${chain(sums(zt(A), zt(B)), zt(r))}$이다.`,
          ],
        };
      },
      check([a, b, c, d]) {
        const [A, B] = [over(a, b), over(c, d)];
        return res(
          plus(A, B),
          eq(`\\dfrac{\\sqrt{${a}}}{\\sqrt{${b}}}`, A),
          eq(`\\dfrac{\\sqrt{${c}}}{\\sqrt{${d}}}`, B),
        );
      },
    }),
    spec({
      key: "all-square-roots-of-negative",
      format: "서술형",
      difficulty: "기본",
      title: "음수의 제곱근을 모두 구하기",
      ability: "understanding",
      plan: "구하는 수를 두 실수로 나타내어 제곱하고 실수부분과 허수부분을 견준다.",
      why: "제곱근이 두 개뿐임을 복소수가 서로 같을 조건으로 확인해야 한다.",
      concepts: [2],
      pre: [EQUAL, ROOT, ROOT_OUT],
      prompt: `제곱하여 $@$이 되는 복소수를 모두 구하고, 그 과정을 서술하시오.`,
      args: [[-12], [-25], [-18], [-49], [-45]] as [v: number][],
      make(v: number) {
        const s = pull(-v);
        const [q, minusQ] = [surd(s), surd(by(-1, s))];
        const [r, minusR] = [surd(s, true), surd(by(-1, s), true)];
        return {
          branch: s[1] === 1 ? "근호가 없어짐" : "근호가 남음",
          slots: [v],
          answer: `$${r}$, $${minusR}$`,
          steps: [
            `구하는 수를 두 실수 $p$, $q$에 대하여 $p+qi$라 하면 $(p+qi)^2=p^2-q^2+2pqi$이다.`,
            [
              `이 값이 $${v}$이므로 실수부분과 허수부분을 각각 견주면 $p^2-q^2=${v}$, $2pq=0$이다.`,
              `두 부분 가운데 하나를 바르게 견주었다.`,
              `제곱근의 뜻에서 $i^2=-1$을 이용하여 알맞은 수를 먼저 찾아도 된다.`,
              `허수부분이 $0$이어야 함을 쓰지 않았다.`,
            ],
            `둘째 식에서 $p=0$ 또는 $q=0$이다. $q=0$이면 $p^2=${v}$인데, 실수의 제곱은 음수가 아니므로 이러한 실수 $p$는 없다.`,
            [
              `$p=0$이면 $q^2=${-v}$이므로 $q=${q}$ 또는 $q=${minusQ}$이다.`,
              `$q$의 값 가운데 하나를 바르게 구했다.`,
              `$z^2-(${v})$를 두 일차식의 곱으로 나타내어 구해도 된다.`,
              `양의 제곱근만 구하고 음의 제곱근을 빠뜨렸다.`,
            ],
            `따라서 구하는 복소수는 $${r}$와 $${minusR}$이다. 이 가운데 앞의 수를 $${rt(v)}$로 나타낸다.`,
          ],
        };
      },
      check([v]) {
        const r = root(v);
        need(same(mul(r, r), n(int(v))));
        const m = -int(v);
        return res(
          `$\\sqrt{${m}}i$, $-\\sqrt{${m}}i$`,
          eq("p^2-q^2", int(v)),
          eq("q", E(`-\\sqrt{${m}}`)),
        );
      },
    }),
    spec({
      key: "two-ways-of-multiplying-roots",
      format: "서술형",
      difficulty: "기본",
      title: "제곱근의 곱과 곱의 제곱근의 비교",
      ability: "reasoning",
      plan: "두 식을 정해진 차례대로 따로 계산하고 부호가 달라지는 까닭을 찾는다.",
      why: "양수일 때의 성질을 그대로 쓰지 않고 두 계산의 차이를 근거로 설명해야 한다.",
      concepts: [1, 2],
      pre: [ROOT_MUL, SIGNS],
      prompt: `$\\sqrt{@}\\sqrt{@}$과 $\\sqrt{@\\times (@)}$의 값을 각각 구하고, 두 값이 서로 같은지 까닭과 함께 서술하시오.`,
      args: [
        [-2, -8],
        [3, -12],
        [-5, -20],
        [6, -24],
        [-3, -27],
      ] as [a: number, b: number][],
      make(a: number, b: number) {
        const p = zt(mulZ(a, b));
        const v = a * b;
        const inner = rt(`${a < 0 ? `(${a})` : a}\\times (${b})`);
        const r = v > 0 ? surd(pull(v)) : surd(pull(-v), true);
        const minusBoth = a < 0;
        return {
          branch: minusBoth
            ? "근호 안의 두 수가 모두 음수"
            : "근호 안의 한 수만 음수",
          slots: [a, b, a < 0 ? `(${a})` : a, b],
          answer: `$${both(a, b)}=${p}$, $${inner}=${r}$, 두 값은 서로 ${minusBoth ? "다르다" : "같다"}`,
          steps: [
            DEF,
            [
              `앞의 식은 제곱근을 각각 $i$로 나타낸 뒤 곱하므로 $${mulText(a, b)}$이다.`,
              `음수의 제곱근을 $i$로 바르게 나타냈다.`,
              `두 수를 먼저 간단한 꼴로 고친 뒤 곱해도 된다.`,
              `$i$를 곱한 결과의 부호를 잘못 정했다.`,
            ],
            [
              `뒤의 식은 근호 안의 곱을 먼저 계산하므로 $${chain(inner, rt(v), v > 0 ? r : `${rt(-v)}i`, r)}$이다.`,
              `근호 안의 곱의 부호를 바르게 정했다.`,
              `곱의 부호를 먼저 정하고 절댓값만 곱해도 된다.`,
              `앞의 식과 같은 값이라고 여기고 계산하지 않았다.`,
            ],
            minusBoth
              ? `근호 안의 두 수가 모두 음수이면 앞의 식에서는 $i$가 두 번 곱해져 $i^2=-1$이 생기지만, 뒤의 식에서는 근호 안의 곱이 양수가 되어 $i$가 나타나지 않는다.`
              : `근호 안의 한 수만 음수이면 앞의 식에서 $i$가 한 번만 곱해지고, 뒤의 식에서도 근호 안의 곱이 음수이므로 $i$가 한 번 나타난다.`,
            `따라서 두 값은 ${minusBoth ? "부호가 반대이고 서로 다르다" : "서로 같다"}.`,
          ],
        };
      },
      check([a, b, c, d]) {
        alike([b, d]);
        need(int(a) === int(c));
        const v = int(a) * int(b);
        const [A, B] = [mul(root(a), root(b)), root(`${v}`)];
        const inner = `\\sqrt{${c}\\times (${d})}`;
        return res(
          `$\\sqrt{${a}}\\sqrt{${b}}=${show(A)}$, $${inner}=${show(B)}$, 두 값은 서로 ${same(A, B) ? "같다" : "다르다"}`,
          eq(`\\sqrt{${a}}\\sqrt{${b}}`, A),
          eq(inner, B),
        );
      },
    }),

    /* ── 응용 ── */
    spec({
      key: "product-quotient-and-multiple",
      format: "객관식",
      difficulty: "응용",
      title: "곱과 몫이 섞인 제곱근의 계산",
      ability: "calculation",
      plan: "곱과 몫을 각각 허수단위로 나타내어 정리하고 실수부분과 허수부분끼리 더한다.",
      why: "곱과 몫에서 부호가 정해지는 방식이 서로 달라 항마다 따로 판단해야 한다.",
      concepts: [1, 4],
      pre: [ROOT_MUL, ROOT_DIV, ADD],
      prompt: `$\\sqrt{@}\\sqrt{@}+\\dfrac{\\sqrt{@}}{\\sqrt{@}}@\\sqrt{@}$의 값은?`,
      args: [
        [-3, -27, 32, -2, 2, -9],
        [-2, 18, -45, -5, -1, -16],
        [-5, -20, 48, -3, 3, -4],
        [6, -24, -63, -7, -1, -25],
        [-7, -7, -50, 2, -3, -4],
      ] as [a: number, b: number, c: number, d: number, k: number, e: number][],
      make(a: number, b: number, c: number, d: number, k: number, e: number) {
        const [A, B] = [mulZ(a, b), divZ(c, d)];
        const D: Z = [0, k * integer(pull(-e))];
        const r = zadd(zadd(A, B), D);
        const less = (z: Z) => zt(zsub(r, [2 * z[0], 2 * z[1]]));
        return {
          branch: A[1] ? "곱이 순허수" : "곱이 음의 실수",
          slots: [a, b, c, d, lead(k), e],
          answer: `$${zt(r)}$`,
          steps: [
            `${DEF} 또 ${INV}이다.`,
            `곱은 $${mulText(a, b)}$이다.`,
            `몫은 $${divText(c, d)}$이다.`,
            `$${turn(e)}$이므로 마지막 항은 $${zt(D)}$이다.`,
            `따라서 구하는 값은 $${chain(sums(zt(A), zt(B), zt(D)), zt(r))}$이다.`,
          ],
          wrong: [
            [less(A), "곱의 부호를 반대로 정했다."],
            [less(B), "몫의 부호를 반대로 정했다."],
            [less(zadd(A, B)), "곱과 몫의 부호를 모두 반대로 정했다."],
            [less(D), "마지막 항의 부호를 반대로 보았다."],
            ...nearz(r, "각 항의 값을 더하는 과정에서 잘못 계산했다."),
          ],
        };
      },
      check([a, b, c, d, k, e]) {
        const [A, B] = [mul(root(a), root(b)), over(c, d)];
        return res(
          total(A, B, scale(root(e), coefOf(k))),
          eq(`\\sqrt{${a}}\\sqrt{${b}}`, A),
          eq(`\\dfrac{\\sqrt{${c}}}{\\sqrt{${d}}}`, B),
          eq(`\\sqrt{${e}}`, root(e)),
        );
      },
    }),
    spec({
      key: "root-number-times-conjugate",
      format: "객관식",
      difficulty: "응용",
      title: "제곱근으로 나타낸 수와 켤레복소수의 곱",
      ability: "understanding",
      plan: "식을 실수부분과 허수부분으로 정리한 뒤 켤레복소수를 곱한다.",
      why: "근호의 꼴로는 켤레복소수를 알 수 없으므로 두 부분을 먼저 가려내야 한다.",
      concepts: [1, 4],
      pre: [CONJ, ROOT_MUL, TWO_SQUARES],
      prompt: `복소수 $z=\\sqrt{@}\\sqrt{@}@\\sqrt{@}$에 대하여 $z\\overline{z}$의 값은?`,
      args: [
        [-2, -8, 1, -5, 1],
        [-3, -12, -1, -7, 2],
        [-2, -32, 2, -3, 3],
        [3, -27, 1, -4, 0],
        [2, -50, -1, -16, 4],
      ] as [a: number, b: number, k: number, e: number, under: number][],
      make(a: number, b: number, k: number, e: number, under: number) {
        const A = mulZ(a, b);
        const s = by(k, pull(-e));
        const whole = A[1] !== 0;
        const part: S = whole ? [A[1] + integer(s), 1] : s;
        const [real, sq] = [A[0], part[0] ** 2 * part[1]];
        const v = real * real + sq;
        const z = mix(real, part);
        const zbar = mix(real, by(-1, part));
        return {
          branch: whole ? "z가 순허수" : "두 부분이 모두 0이 아님",
          slots: [a, b, lead(k), e],
          answer: `$${v}$`,
          steps: [
            `${DEF} 이를 이용하면 $${mulText(a, b)}$이고 $${turn(e)}$이다.`,
            `따라서 $z=${z}$이고 켤레복소수는 $\\overline{z}=${zbar}$이다.`,
            whole
              ? `그러므로 $z\\overline{z}=${z}\\times (${zbar})=${-(part[0] ** 2)}i^2=${v}$이다.`
              : `그러므로 $z\\overline{z}=(${real})^2+(${surd([Math.abs(part[0]), part[1]])})^2=${real * real}+${sq}=${v}$이다.`,
          ],
          wrong: split(
            v,
            [
              [
                real * real - sq || v + 5,
                "허수부분의 제곱을 더하지 않고 뺐다.",
              ],
              [
                Math.abs(e) + (whole ? A[1] ** 2 : real * real),
                "허수부분의 계수를 정리하지 않았다.",
              ],
              [v + 2, "두 부분의 제곱을 더하는 과정에서 잘못 계산했다."],
            ],
            under,
          ),
        };
      },
      check([a, b, k, e]) {
        const A = mul(root(a), root(b));
        const z = plus(A, scale(root(e), coefOf(k)));
        return res(
          int(plus(times(re(z), re(z)), times(im(z), im(z)))),
          eq(`\\sqrt{${a}}\\sqrt{${b}}`, A),
          eq("z", z),
        );
      },
    }),
    spec({
      key: "expand-root-binomials",
      format: "단답형",
      difficulty: "응용",
      title: "음수의 제곱근이 있는 두 식의 곱",
      ability: "calculation",
      plan: "분배법칙으로 네 곱을 나누고 음수의 개수에 따라 각각의 값을 구한다.",
      why: "네 곱의 부호가 서로 다르게 정해지므로 실수인 곱과 허수인 곱을 나누어 모아야 한다.",
      concepts: [1, 4],
      pre: [BINOMIAL, ROOT_MUL, ROOT_ADD],
      prompt: `$(\\sqrt{@}+\\sqrt{@})(\\sqrt{@}-\\sqrt{@})$의 값을 구하시오.`,
      args: [
        [2, -3, 8, -12],
        [3, -2, 12, -18],
        [5, -2, 20, -8],
        [2, -6, 18, -24],
        [3, -5, 27, -5],
      ] as [a: number, b: number, c: number, d: number][],
      make(a: number, b: number, c: number, d: number) {
        const [ac, bd] = [integer(pull(a * c)), integer(pull(b * d))];
        const [bc, ad] = [pull(-b * c), pull(-a * d)];
        if (bc[1] !== ad[1]) throw Error("허수부분의 근호가 다릅니다.");
        const rest: S = [bc[0] - ad[0], bc[1]];
        const r = mix(ac + bd, rest);
        return {
          branch: rest[0] ? "허수부분이 남음" : "허수부분이 없어짐",
          slots: [a, b, c, d],
          answer: `$${r}$`,
          steps: [
            `분배법칙으로 전개하면 $${both(a, c)}-${both(a, d)}+${both(b, c)}-${both(b, d)}$이다.`,
            `음수가 없거나 둘 다 음수인 곱은 $${mulText(a, c)}$, $${mulText(b, d)}$이다.`,
            `한 수만 음수인 곱은 $${mulText(a, d)}$, $${mulText(b, c)}$이다.`,
            `따라서 구하는 값은 $${ac}-${surd(ad, true)}+${surd(bc, true)}-(${-bd})=${r}$이다.`,
          ],
        };
      },
      check([a, b, c, d]) {
        const pair = (s: string, t: string) =>
          eq(`\\sqrt{${s}}\\sqrt{${t}}`, mul(root(s), root(t)));
        return res(
          mul(plus(root(a), root(b)), minus(root(c), root(d))),
          pair(a, c),
          pair(b, d),
          pair(a, d),
          pair(b, c),
        );
      },
    }),
    spec({
      key: "radicand-from-product",
      format: "단답형",
      difficulty: "응용",
      title: "곱의 값에서 근호 안의 수 구하기",
      ability: "understanding",
      plan: "곱이 실수인지 순허수인지로 미지수의 부호를 정한 뒤 크기를 구한다.",
      why: "양변을 제곱하면 부호의 정보가 없어지므로 미지수의 부호를 먼저 판단해야 한다.",
      concepts: [1],
      pre: [KINDS, ROOT_MUL, LINEAR],
      prompt: `실수 $x$가 $\\sqrt{@}\\sqrt{x}=@$을 만족할 때, $x$의 값을 구하시오.`,
      args: [
        [-3, -12],
        [-3, 48],
        [-2, -50],
        [5, -20],
        [-7, 28],
      ] as [a: number, x: number][],
      make(a: number, x: number) {
        const t = mulZ(a, x);
        const size = Math.abs(t[0] || t[1]);
        const [A, X] = [Math.abs(a), x < 0 ? "(-x)" : "x"];
        const why =
          a > 0
            ? `$${a}$는 양수이므로, $x$가 $0$ 이상이면 좌변은 $0$ 이상의 실수이다. 우변은 순허수이므로 $x$는 음수이다.`
            : x < 0
              ? `$${bare(a)}$에 $\\sqrt{x}$를 곱한 값이 음의 실수이다. $x$가 $0$ 이상이면 좌변은 $0$이거나 순허수이므로 $x$는 음수이다.`
              : `$${bare(a)}$에 $\\sqrt{x}$를 곱한 값이 순허수이다. $x$가 음수이면 $i$가 두 번 곱해져 좌변이 실수가 되므로 $x$는 양수이다.`;
        const left =
          a > 0
            ? `${rt(a)}\\times \\sqrt{-x}i=\\sqrt{${a}\\times (-x)}i`
            : x < 0
              ? `${bare(a)}\\times \\sqrt{-x}i=-\\sqrt{${A}\\times (-x)}`
              : `${bare(a)}\\times \\sqrt{x}=\\sqrt{${A}x}i`;
        return {
          branch: x < 0 ? "x가 음수" : "x가 양수",
          slots: [a, zt(t)],
          answer: `$${x}$`,
          steps: [
            why,
            `따라서 좌변은 $${left}$이다.`,
            `이 값이 $${zt(t)}$이므로 $${x < 0 ? `\\sqrt{${A}\\times (-x)}` : `\\sqrt{${A}x}`}=${size}$이고, 양변을 제곱하면 $${x < 0 ? `${A}\\times ${X}` : `${A}x`}=${size * size}$이다.`,
            `그러므로 $x=${x}$이다.`,
          ],
        };
      },
      check([a, t]) {
        const T = C(t);
        const hit = only(
          range(-150, 150).filter((v) => same(mul(root(a), root(`${v}`)), T)),
        );
        return res(hit, Math.abs(int(a) * hit), eq("x", hit));
      },
    }),
    spec({
      key: "quotient-of-root-binomials",
      format: "서술형",
      difficulty: "응용",
      title: "분모에 음수의 제곱근이 있는 분수",
      ability: "calculation",
      plan: "음수의 제곱근을 허수단위로 나타내고 분모의 켤레복소수를 분모와 분자에 곱한다.",
      why: "근호와 허수단위가 함께 있는 식의 켤레복소수를 정하고 두 부분으로 정리해야 한다.",
      concepts: [2, 4],
      pre: [DIVIDE, MULTIPLY, TWO_SQUARES, RATIONAL],
      prompt: `$\\dfrac{@+\\sqrt{@}}{@-\\sqrt{@}}$을 두 실수 $a$, $b$에 대하여 $a+bi$의 꼴로 나타내고, 그 과정을 서술하시오.`,
      args: [
        [1, 2, 1],
        [2, 3, 1],
        [3, 5, 3],
        [1, 7, 5],
        [2, 2, 2],
      ] as [p: number, m: number, q: number][],
      make(p: number, m: number, q: number) {
        const [A, B] = [`${p}+${rt(m)}i`, `${q}-${rt(m)}i`];
        const c = `${q}+${rt(m)}i`;
        const [real, k, d] = [p * q - m, p + q, q * q + m];
        const top = `${real}+${surd([k, m], true)}`;
        const g = [2, 3, 4, 5, 6, 7, 8]
          .filter((v) => k % v === 0 && d % v === 0)
          .at(-1);
        const [kk, dd] = [k / (g ?? 1), d / (g ?? 1)];
        const answer = `${ratio(real, d)}+\\dfrac{${surd([kk, m])}}{${dd}}i`;
        return {
          branch:
            p === q
              ? "분자가 분모의 켤레복소수"
              : "분자와 분모의 실수부분이 다름",
          slots: [p, -m, q, -m],
          answer: `$${answer}$`,
          steps: [
            `$\\sqrt{${-m}}=${rt(m)}i$이므로 주어진 식은 $${frac(A, B)}$이다.`,
            `분모의 켤레복소수 $${c}$를 분모와 분자에 곱한다.`,
            [
              `분모는 $(${B})(${c})=${q}^2+(${rt(m)})^2=${d}$이다.`,
              `분모의 켤레복소수를 바르게 정했다.`,
              `분모를 그대로 전개하여 $i^2=-1$을 대입해도 된다.`,
              `$i^2=-1$을 쓰지 않아 두 제곱의 차로 계산했다.`,
            ],
            [
              `분자는 $(${A})(${c})=${p * q}+${surd([k, m], true)}+${m}i^2=${top}$이다.`,
              `네 곱 가운데 셋 이상을 바르게 구했다.`,
              `실수부분과 허수부분을 따로 계산하여 모아도 된다.`,
              `$i^2$의 항을 실수부분에 모으지 않았다.`,
            ],
            `따라서 주어진 식은 $${frac(top, `${d}`)}=${answer}$이다.`,
          ],
        };
      },
      check([p, a, q, b]) {
        alike([a, b]);
        const [A, B] = [plus(C(p), root(a)), minus(C(q), root(b))];
        const c = plus(C(q), root(b));
        const m = -int(a);
        return res(
          div(A, B),
          eq(`(${q}-\\sqrt{${m}}i)(${q}+\\sqrt{${m}}i)`, mul(B, c)),
          eq(`(${p}+\\sqrt{${m}}i)(${q}+\\sqrt{${m}}i)`, mul(A, c)),
        );
      },
    }),
    spec({
      key: "simplify-with-sign-condition",
      format: "서술형",
      difficulty: "응용",
      title: "제곱근의 등식에서 부호를 정하여 식 간단히 하기",
      ability: "reasoning",
      plan: "등식이 성립하는 두 수의 부호를 정하고 절댓값과 제곱근을 부호에 맞게 푼다.",
      why: "등식을 부호의 조건으로 바꾼 다음 절댓값 안의 식의 부호까지 판단해야 한다.",
      concepts: [3],
      pre: [ABS, ROOT_SQUARE, "m1-03-03-c6"],
      prompt: [
        `$0$이 아닌 두 실수 $a$, $b$에 대하여 $\\sqrt{a}\\sqrt{b}=-\\sqrt{ab}$일 때, $@|a|@\\sqrt{b^2}@|a+b|$를 간단히 하고, 그 과정을 서술하시오.`,
        `$0$이 아닌 두 실수 $a$, $b$에 대하여 $\\dfrac{\\sqrt{a}}{\\sqrt{b}}=-\\sqrt{\\dfrac{a}{b}}$일 때, $@|a|@\\sqrt{b^2}@|a-b|$를 간단히 하고, 그 과정을 서술하시오.`,
      ],
      args: [
        [0, 2, 3, -4],
        [1, 3, -2, 2],
        [0, 5, -2, -3],
        [1, 2, 5, -3],
        [0, 3, 4, 2],
      ] as [form: number, p: number, q: number, r: number][],
      make(form: number, p: number, q: number, r: number) {
        const s = form ? 1 : -1;
        const group = form ? "a-b" : "a+b";
        const [A, B] = [linear({ a: s * p }), linear({ b: -q })];
        const D = `${s * r}(${group})`;
        const v = linear(
          form ? { a: p + r, b: -q - r } : { a: -p - r, b: -q - r },
        );
        const first = `${p}|a|`;
        const second = `${q}\\sqrt{b^2}`;
        const third = `${r}|${group}|`;
        return {
          branch: form ? "a가 양수이고 b가 음수" : "a와 b가 모두 음수",
          form,
          slots: [p, sgn(q), sgn(r)],
          answer: `$${v}$`,
          steps: [
            form
              ? `$b$가 양수이거나 $a$, $b$가 모두 음수이면 $\\dfrac{\\sqrt{a}}{\\sqrt{b}}$와 $\\sqrt{\\dfrac{a}{b}}$의 값은 같다. $a$가 양수이고 $b$가 음수이면 분모의 $i$를 없앨 때 부호가 바뀌어 $\\dfrac{\\sqrt{a}}{\\sqrt{b}}=-\\sqrt{\\dfrac{a}{b}}$이다.`
              : `$a$, $b$ 가운데 양수가 있으면 $\\sqrt{a}\\sqrt{b}$와 $\\sqrt{ab}$의 값은 같다. $a$, $b$가 모두 음수이면 $i$가 두 번 곱해져 $\\sqrt{a}\\sqrt{b}=-\\sqrt{ab}$이다.`,
            form
              ? `$\\sqrt{\\dfrac{a}{b}}$는 $0$이 아니므로 주어진 등식은 뒤의 경우에만 성립한다. 따라서 $a$는 양수, $b$는 음수이다.`
              : `$\\sqrt{ab}$는 $0$이 아니므로 주어진 등식은 뒤의 경우에만 성립한다. 따라서 $a$, $b$는 모두 음수이다.`,
            [
              `그러므로 $${first}=${A}$, $${second}=${B}$이다.`,
              `두 식 가운데 하나를 부호에 맞게 풀었다.`,
              `$\\sqrt{b^2}$을 $|b|$로 고친 뒤 부호를 정해도 된다.`,
              `$\\sqrt{b^2}$을 부호와 관계없이 $b$로 고쳤다.`,
            ],
            [
              `또 $${group}$는 ${form ? "양수" : "음수"}이므로 $${third}=${D}$이다.`,
              `$${group}$의 부호를 바르게 판단했다.`,
              `조건에 맞는 수를 하나 넣어 부호를 확인한 뒤 풀어도 된다.`,
              `절댓값 기호 안의 부호를 살피지 않고 기호만 없앴다.`,
            ],
            `따라서 주어진 식은 $${A}${plusSign(B)}${plusSign(D)}=${v}$이다.`,
          ],
        };
      },
      check([p, q, r], form) {
        const flips = form ? quotientFlips : productFlips;
        const pts = nonzero.flatMap((a) =>
          nonzero.filter((b) => flips(a, b)).map((b) => [a, b]),
        );
        const f = (g: (a: number, b: number) => number) =>
          fit(["a", "b"], pts, ([a, b]) => g(a, b));
        const [c, d, e] = [int(p), int(q), int(r)];
        const A = f((a) => c * Math.abs(a));
        const B = f((_, b) => d * rn(b * b)[0]);
        const D = f((a, b) => e * Math.abs(form ? a - b : a + b));
        return res(
          total(A, B, D),
          [eq(`${c}|a|`, A), eq(`${d}\\sqrt{b^2}`, B)],
          eq(`${e}|${form ? "a-b" : "a+b"}|`, D),
        );
      },
    }),

    /* ── 심화하 ── */
    spec({
      key: "judge-root-rules",
      format: "객관식",
      difficulty: "심화하",
      title: "음수의 제곱근에 대한 명제의 참과 거짓",
      ability: "reasoning",
      plan: "음수의 제곱근을 허수단위로 나타내어 확인하고 거짓인 것은 반례를 찾는다.",
      why: "부호의 조건마다 성질이 달라지고 값이 0인 경우도 따로 살펴야 한다.",
      concepts: [1, 3],
      pre: [ROOT_SQUARE, ABS, SIGNS],
      prompt: boxes.map(
        (keys) =>
          `두 실수 $a$, $b$에 대하여 <보기>에서 옳은 것만을 있는 대로 고른 것은?\n\n<보기>\n${keys.map((k, i) => `${"ㄱㄴㄷ"[i]}. ${claims[k][0]}`).join("\n")}`,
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
            ? "부호를 살펴 모두 보임"
            : "반례로 거짓임을 보임",
          form,
          slots: [],
          answer,
          steps: [
            ...three.map(
              (c, i) =>
                `${"ㄱㄴㄷ"[i]}. ${c[2]} ${"ㄱㄴㄷ"[i]}은 ${c[1] ? "옳다" : "옳지 않다"}.`,
            ),
            `그러므로 옳은 것은 ${answer}이다.`,
          ],
          wrong,
        };
      },
      check(_, form) {
        const r = range(-6, 6);
        const ok = boxes[form].map((k) =>
          r.every((a) => r.every((b) => holds[k](a, b))),
        );
        return res(["ㄱ", "ㄴ", "ㄷ"].filter((_, i) => ok[i]).join(", "));
      },
    }),
    spec({
      key: "integers-satisfying-quotient-rule",
      format: "객관식",
      difficulty: "심화하",
      title: "몫의 등식을 만족하는 정수의 개수",
      ability: "problem_solving",
      plan: "몫에서 부호가 바뀌는 조건을 두 일차식의 부호로 옮기고 분자가 0인 경우를 더한다.",
      why: "분자가 0일 때에도 등식이 성립하고 분모는 0이 될 수 없음을 함께 살펴야 한다.",
      concepts: [1, 3],
      pre: ["m2-03-02-c3", ROOT_DIV],
      prompt: [
        `$\\dfrac{\\sqrt{x@}}{\\sqrt{x@}}=-\\sqrt{\\dfrac{x@}{x@}}$을 만족하는 정수 $x$의 개수는?`,
        `$\\dfrac{\\sqrt{@-x}}{\\sqrt{@-x}}=-\\sqrt{\\dfrac{@-x}{@-x}}$을 만족하는 정수 $x$의 개수는?`,
      ],
      args: [
        [0, -2, 5, 1],
        [0, 3, 12, 2],
        [1, 6, -2, 3],
        [1, 9, 3, 1],
        [0, -7, -2, 2],
      ] as [form: number, a: number, b: number, under: number][],
      make(form: number, a: number, b: number, under: number) {
        const v = Math.abs(a - b);
        const [lo, hi] = form ? [b + 1, a] : [a, b - 1];
        const term = (r: number) => (form ? `${r}-x` : x0(r));
        const slot = (r: number) => (form ? r : sgn(-r));
        return {
          branch: form ? "x의 계수가 음수" : "x의 계수가 양수",
          form,
          slots: [slot(a), slot(b), slot(a), slot(b)],
          answer: `$${v}$`,
          steps: [
            `분자와 분모의 근호 안이 모두 $0$이 아닐 때, 분자의 근호 안이 양수이고 분모의 근호 안이 음수이면 $i$가 분모에만 있어 부호가 바뀌므로 등식이 성립한다. 부호가 이와 다르면 좌변은 $\\sqrt{\\dfrac{${term(a)}}{${term(b)}}}$과 같으므로 등식이 성립하지 않는다.`,
            `분자가 $0$이 되는 $x=${a}$에서는 분모의 근호 안이 $${-v}$이고 양변이 모두 $0$이므로 등식이 성립한다. 분모는 $0$이 될 수 없으므로 $x=${b}$는 제외한다.`,
            `따라서 $${term(a)}$는 $0$ 이상이고 $${term(b)}$는 음수이므로, $x$는 ${form ? `$${b}$보다 크고 $${a}$ 이하인` : `$${a}$ 이상이고 $${b}$보다 작은`} 정수이다.`,
            `이러한 정수는 $${lo}$부터 $${hi}$까지이므로 구하는 개수는 $${hi}-${lo < 0 ? `(${lo})` : lo}+1=${v}$이다.`,
          ],
          wrong: split(
            v,
            [
              [v - 1, "분자가 0이 되는 정수를 빠뜨렸다."],
              [v + 1, "분모가 0이 되는 정수까지 세었다."],
              [v + 2, "두 경계의 바깥쪽 정수까지 세었다."],
            ],
            under,
          ),
        };
      },
      check(slots, form) {
        const [a, b, c, d] = slots.map((s) => int(s));
        need(a === c && b === d);
        const at = (r: number, x: number) => (form ? r - x : x + r);
        const hit = range(-60, 60).filter((x) =>
          quotientFlips(at(a, x), at(b, x)),
        );
        return res(hit.length, hit[0], hit[hit.length - 1]);
      },
    }),
    spec({
      key: "constant-from-root-condition",
      format: "단답형",
      difficulty: "심화하",
      title: "제곱근의 등식에서 정해지는 식의 값",
      ability: "reasoning",
      plan: "등식에서 두 일차식의 부호를 정하고 절댓값과 제곱근을 풀어 미지수를 없앤다.",
      why: "미지수의 값을 구할 수 없으므로 부호만으로 식을 정리하여 일정한 값을 찾아야 한다.",
      concepts: [3],
      pre: [ABS, ROOT_SQUARE],
      prompt: [
        `실수 $x$가 $\\dfrac{\\sqrt{x@}}{\\sqrt{x@}}=-\\sqrt{\\dfrac{x@}{x@}}$을 만족할 때, $\\sqrt{(x@)^2}+|x@|$의 값을 구하시오.`,
        `실수 $x$에 대하여 $\\sqrt{x@}\\sqrt{x@}=-\\sqrt{(x@)(x@)}$이고 이 등식의 양변이 $0$이 아닐 때, $\\sqrt{(x@)^2}-|x@|$의 값을 구하시오.`,
      ],
      args: [
        [0, -3, 4],
        [1, 3, -5],
        [0, 2, 11],
        [1, -4, 2],
        [0, -8, -3],
      ] as [form: number, a: number, b: number][],
      make(form: number, a: number, b: number) {
        const v = form ? a - b : b - a;
        const [A, B] = [x0(a), x0(b)];
        const [ta, tb] = [sgn(-a), sgn(-b)];
        const open = (r: number) => `-(${x0(r)})`;
        return {
          branch: form ? "두 식이 모두 음수" : "앞의 식만 0 이상",
          form,
          slots: [ta, tb, ta, tb, ta, tb],
          answer: `$${v}$`,
          steps: form
            ? [
                `$${A}$와 $${B}$ 가운데 양수가 있으면 좌변은 $\\sqrt{(${A})(${B})}$와 같다. 이 값은 $0$이 아니므로 주어진 등식이 성립할 수 없다.`,
                `두 식이 모두 음수이면 $i$가 두 번 곱해져 등식이 성립한다. 따라서 $${A}$와 $${B}$는 모두 음수이다.`,
                `그러므로 $\\sqrt{(${A})^2}=${open(a)}$이고 $|${B}|=${open(b)}$이다.`,
                `구하는 값은 $${open(a)}+(${B})=${v}$로 $x$의 값에 관계없이 일정하다.`,
              ]
            : [
                `분모는 $0$이 아니고, 분자의 근호 안이 $0$ 이상이며 분모의 근호 안이 음수일 때 주어진 등식이 성립한다. 그 밖의 경우에는 좌변이 $\\sqrt{\\dfrac{${A}}{${B}}}$과 같고 이 값이 $0$이 아니므로 성립하지 않는다.`,
                `따라서 $${A}$는 $0$ 이상이고 $${B}$는 음수이다.`,
                `그러므로 $\\sqrt{(${A})^2}=${A}$이고 $|${B}|=${open(b)}$이다.`,
                `구하는 값은 $(${A})-(${B})=${v}$로 $x$의 값에 관계없이 일정하다.`,
              ],
        };
      },
      check(slots, form) {
        const [a, b, c, d, e, f] = slots.map((s) => int(s));
        need(a === c && b === d && a === e && b === f);
        const xs = range(-60, 60)
          .map((k) => k / 2)
          .filter((x) =>
            form
              ? (x + a) * (x + b) !== 0 && productFlips(x + a, x + b)
              : quotientFlips(x + a, x + b),
          );
        const v = constant(
          xs.map(
            (x) => rn((x + a) ** 2)[0] + (form ? -1 : 1) * Math.abs(x + b),
          ),
        );
        return res(v, eq(`|x${slots[1]}|`, minus(n(-b), E("x"))));
      },
    }),
    spec({
      key: "chain-of-root-products",
      format: "단답형",
      difficulty: "심화하",
      title: "여러 제곱근의 곱",
      ability: "calculation",
      plan: "음수의 개수만큼 허수단위를 모으고 근호 안의 절댓값을 한꺼번에 곱한다.",
      why: "두 개씩 곱할 때마다 부호를 따지지 않고 음수의 개수로 부호와 허수단위를 정해야 한다.",
      concepts: [1, 4],
      pre: [CYCLE, ROOT_MUL, "m1-01-02-c7"],
      prompt: `$@$의 값을 구하시오.`,
      args: [
        [[-2, -3, -6]],
        [[-2, -4, -8, -9]],
        [[-2, -5, 3, -10, 3]],
        [[-2, -3, -6, -5, -5]],
        [[-2, 6, -5, 15]],
      ] as [vs: number[]][],
      make(vs: number[]) {
        const k = vs.filter((v) => v < 0).length;
        const abs = vs.map(Math.abs);
        const product = abs.reduce((a, b) => a * b, 1);
        const s = integer(pull(product));
        const unit: Z = (
          [
            [1, 0],
            [0, 1],
            [-1, 0],
            [0, -1],
          ] as const
        )[k % 4];
        const r = zmul([s, 0], unit);
        return {
          branch: unit[1] ? "음수가 홀수 개" : "음수가 짝수 개",
          slots: [vs.map(rt).join("\\times ")],
          answer: `$${zt(r)}$`,
          steps: [
            `음수 하나마다 $\\sqrt{-a}=\\sqrt{a}i$에서 $i$가 하나씩 나온다. 근호 안이 음수인 것은 모두 $${k}$개이므로 $i$를 $${k}$번 곱한다.`,
            `$i^{${k}}=${zt(unit)}$이다.`,
            `근호 안의 절댓값의 곱은 $${abs.join("\\times ")}=${product}$이고, $\\sqrt{${product}}=${s}$이다.`,
            `따라서 구하는 값은 $${s}\\times ${zt(unit).startsWith("-") ? `(${zt(unit)})` : zt(unit)}=${zt(r)}$이다.`,
          ],
        };
      },
      check([text]) {
        const vs = [...text.matchAll(/\\sqrt\{(-?\d+)\}/g)].map((m) => m[1]);
        const k = vs.filter((v) => int(v) < 0).length;
        const all = (list: Sum[]) => list.reduce(mul);
        return res(
          all(vs.map(root)),
          eq(`i^{${k}}`, all(range(1, k).map(() => E("i")))),
          Math.abs(vs.reduce((a, v) => a * int(v), 1)),
        );
      },
    }),
    spec({
      key: "real-unknowns-with-root-values",
      format: "서술형",
      difficulty: "심화하",
      title: "제곱근이 있는 등식의 두 실수",
      ability: "problem_solving",
      plan: "제곱근의 곱과 몫을 먼저 정리하고 실수부분과 허수부분을 견주어 연립방정식을 세운다.",
      why: "부호에 주의하여 계수를 정리한 뒤 복소수가 서로 같을 조건을 써야 한다.",
      concepts: [1, 4],
      pre: [EQUAL, ROOT_MUL, ROOT_DIV, "m2-03-02-c3"],
      prompt: `두 실수 $x$, $y$에 대하여 $x(\\sqrt{@}\\sqrt{@}+\\sqrt{@})+y\\times \\dfrac{\\sqrt{@}}{\\sqrt{@}}=@$이다. $x$, $y$의 값을 각각 구하고, 그 과정을 서술하시오.`,
      args: [
        [-2, -8, -9, 18, -2, -2, 1],
        [-3, -12, -4, -50, -2, 1, 3],
        [-5, -5, -16, 48, -3, 2, -1],
        [-2, -32, -25, -27, -3, -1, -2],
        [-7, -7, -4, -63, 7, 1, 2],
      ] as [
        a: number,
        b: number,
        c: number,
        d: number,
        e: number,
        x: number,
        y: number,
      ][],
      make(
        a: number,
        b: number,
        c: number,
        d: number,
        e: number,
        x: number,
        y: number,
      ) {
        const A = zadd(mulZ(a, b), [0, integer(pull(-c))]);
        const B = divZ(d, e);
        const T = zadd(zmul([x, 0], A), zmul([y, 0], B));
        const row = (k: 0 | 1) => linear({ x: A[k], y: B[k] });
        const single = B[1] ? 0 : 1;
        const name = ["실수부분", "허수부분"];
        return {
          branch: B[1] ? "y의 계수가 순허수" : "y의 계수가 실수",
          slots: [a, b, c, d, e, zt(T)],
          answer: `$x=${x}$, $y=${y}$`,
          steps: [
            `${DEF} 또 ${INV}이다.`,
            [
              `먼저 $x$의 계수를 정리하면 $${mulText(a, b)}$, $${turn(c)}$에서 $${zt(A)}$이다.`,
              `두 값 가운데 하나를 바르게 구했다.`,
              `$x$를 괄호 안에 나누어 곱한 뒤 정리해도 된다.`,
              `음수의 제곱근의 곱을 양수로 계산했다.`,
            ],
            [
              `$y$의 계수는 $${divText(d, e)}$이다.`,
              `분자와 분모를 허수단위로 바르게 나타냈다.`,
              `분모와 분자에 분모의 제곱근을 곱하여 정리해도 된다.`,
              `분모의 허수단위를 없앨 때 부호를 바꾸지 않았다.`,
            ],
            `$x$, $y$가 실수이므로 양변의 두 부분을 각각 견주면 실수부분에서 $${row(0)}=${T[0]}$, 허수부분에서 $${row(1)}=${T[1]}$이다.`,
            [
              `${name[single]}의 식에서 $x=${x}$이고, 이를 ${name[1 - single]}의 식에 대입하면 $y=${y}$이다.`,
              `두 미지수 가운데 하나를 바르게 구했다.`,
              `한 미지수를 다른 미지수로 나타내어 대입해도 된다.`,
              `실수부분과 허수부분을 섞어 식을 세웠다.`,
            ],
            `따라서 $x=${x}$, $y=${y}$이다.`,
          ],
        };
      },
      check([a, b, c, d, e, t]) {
        const p = mul(root(a), root(b));
        const [A, B, T] = [plus(p, root(c)), over(d, e), C(t)];
        const eqn = (f: (z: Sum) => Sum) =>
          minus(plus(times(E("x"), f(A)), times(E("y"), f(B))), f(T));
        const [x, y] = ints([eqn(re), eqn(im)], ["x", "y"]);
        return res(
          `$x=${x}$, $y=${y}$`,
          [eq(`\\sqrt{${a}}\\sqrt{${b}}`, p), eq(`\\sqrt{${c}}`, root(c))],
          eq(`\\dfrac{\\sqrt{${d}}}{\\sqrt{${e}}}`, B),
          [eq("x", x), eq("y", y)],
        );
      },
    }),
    spec({
      key: "three-signs-from-two-rules",
      format: "서술형",
      difficulty: "심화하",
      title: "두 등식에서 정하는 세 수의 부호",
      ability: "reasoning",
      plan: "두 등식에서 세 수의 부호를 차례로 정하고 절댓값 안의 식의 부호를 판단한다.",
      why: "두 조건을 이어 세 수의 부호를 모두 정하고 세 절댓값을 각각 풀어야 한다.",
      concepts: [3],
      pre: [ABS, ROOT_SQUARE, "m1-03-03-c6"],
      prompt: [
        `$0$이 아닌 세 실수 $a$, $b$, $c$에 대하여 $\\sqrt{a}\\sqrt{b}=-\\sqrt{ab}$, $\\dfrac{\\sqrt{c}}{\\sqrt{b}}=-\\sqrt{\\dfrac{c}{b}}$일 때, $@|a+b|@|b-c|@\\sqrt{(a-c)^2}$을 간단히 하고, 그 과정을 서술하시오.`,
        `$0$이 아닌 세 실수 $a$, $b$, $c$에 대하여 $\\dfrac{\\sqrt{a}}{\\sqrt{b}}=-\\sqrt{\\dfrac{a}{b}}$, $\\sqrt{b}\\sqrt{c}=-\\sqrt{bc}$일 때, $@|a-b|@|b+c|@\\sqrt{(a-c)^2}$을 간단히 하고, 그 과정을 서술하시오.`,
      ],
      args: [
        [0, 2, 3, -2],
        [1, 2, -3, -2],
        [0, 3, -2, 2],
        [1, 3, 2, -4],
        [0, 4, -2, -3],
      ] as [form: number, p: number, q: number, r: number][],
      make(form: number, p: number, q: number, r: number) {
        const s = form ? 1 : -1;
        const [g1, g2] = form ? ["a-b", "b+c"] : ["a+b", "b-c"];
        const [A, B, D] = [`${s * p}(${g1})`, `${-q}(${g2})`, `${s * r}(a-c)`];
        const v = linear(
          form
            ? { a: p + r, b: -p - q, c: -q - r }
            : { a: -p - r, b: -p - q, c: q + r },
        );
        const mulRule = (l: string, m: string) =>
          `$${l}$, $${m}$ 가운데 양수가 있으면 $\\sqrt{${l}}\\sqrt{${m}}=\\sqrt{${l}${m}}$이고 이 값은 $0$이 아니므로, $\\sqrt{${l}}\\sqrt{${m}}=-\\sqrt{${l}${m}}$가 성립하려면 $${l}$, $${m}$가 모두 음수이어야 한다.`;
        const divRule = (l: string, m: string) =>
          `부호가 바뀌는 몫은 $i$가 분모에만 있을 때뿐이므로, $\\dfrac{\\sqrt{${l}}}{\\sqrt{${m}}}=-\\sqrt{\\dfrac{${l}}{${m}}}$에서 $${l}$는 양수이고 $${m}$는 음수이다.`;
        return {
          branch: form ? "a만 양수" : "c만 양수",
          form,
          slots: [p, sgn(q), sgn(r)],
          answer: `$${v}$`,
          steps: [
            form ? divRule("a", "b") : mulRule("a", "b"),
            form ? mulRule("b", "c") : divRule("c", "b"),
            [
              `따라서 $${g1}$는 ${form ? "양수" : "음수"}, $${g2}$는 음수이므로 $${p}|${g1}|=${A}$, $${q}|${g2}|=${B}$이다.`,
              `두 식 가운데 하나를 부호에 맞게 풀었다.`,
              `조건에 맞는 세 수를 넣어 부호를 확인한 뒤 풀어도 된다.`,
              `절댓값 기호 안의 부호를 살피지 않고 기호만 없앴다.`,
            ],
            [
              `또 $a-c$는 ${form ? "양수" : "음수"}이므로 $${r}\\sqrt{(a-c)^2}=${D}$이다.`,
              `$a-c$의 부호를 바르게 판단했다.`,
              `제곱근을 절댓값으로 고친 뒤 풀어도 된다.`,
              `제곱의 제곱근을 부호와 관계없이 $a-c$로 고쳤다.`,
            ],
            `그러므로 주어진 식은 $${A}${plusSign(B)}${plusSign(D)}=${v}$이다.`,
          ],
        };
      },
      check([p, q, r], form) {
        const pts = nonzero.flatMap((a) =>
          nonzero.flatMap((b) =>
            nonzero
              .filter((c) =>
                form
                  ? quotientFlips(a, b) && productFlips(b, c)
                  : productFlips(a, b) && quotientFlips(c, b),
              )
              .map((c) => [a, b, c]),
          ),
        );
        const f = (g: (a: number, b: number, c: number) => number) =>
          fit(["a", "b", "c"], pts, ([a, b, c]) => g(a, b, c));
        const [k, l, m] = [int(p), int(q), int(r)];
        const A = f((a, b) => k * Math.abs(form ? a - b : a + b));
        const B = f((_, b, c) => l * Math.abs(form ? b + c : b - c));
        const D = f((a, _, c) => m * rn((a - c) ** 2)[0]);
        const [g1, g2] = form ? ["a-b", "b+c"] : ["a+b", "b-c"];
        return res(
          total(A, B, D),
          [eq(`${k}|${g1}|`, A), eq(`${l}|${g2}|`, B)],
          eq(`${m}\\sqrt{(a-c)^2}`, D),
        );
      },
    }),

    /* ── 심화중 ── */
    spec({
      key: "zero-cases-in-product-rule",
      format: "객관식",
      difficulty: "심화중",
      title: "곱의 등식을 만족하는 정수의 개수",
      ability: "problem_solving",
      plan: "두 일차식이 모두 음수인 범위에 값이 0이 되는 경우를 더하여 센다.",
      why: "두 식이 모두 음수인 범위에서 떨어져 있는 해가 하나 더 있음을 찾아내야 한다.",
      concepts: [1, 3],
      pre: ["m2-03-02-c3", ABS, ROOT_MUL],
      prompt: [
        `$\\sqrt{x@}\\sqrt{x@}=-\\sqrt{(x@)(x@)}$을 만족하고 절댓값이 $@$ 이하인 정수 $x$의 개수는?`,
        `$\\sqrt{@-x}\\sqrt{@-x}=-\\sqrt{(@-x)(@-x)}$을 만족하고 절댓값이 $@$ 이하인 정수 $x$의 개수는?`,
      ],
      args: [
        [0, -2, 3, 10, 3],
        [0, 1, 6, 8, 2],
        [1, -4, 2, 9, 2],
        [1, -5, -1, 7, 3],
        [0, -5, -1, 12, 1],
      ] as [form: number, a: number, b: number, N: number, under: number][],
      make(form: number, a: number, b: number, N: number, under: number) {
        const run = form ? N - b + 1 : a + N + 1;
        const v = run + 1;
        const lone = form ? a : b;
        const edge = form ? b : a;
        const term = (r: number) => (form ? `${r}-x` : x0(r));
        const slot = (r: number) => (form ? r : sgn(-r));
        const w = (r: number) => (r < 0 ? `(${r})` : r);
        return {
          branch: form ? "x의 계수가 음수" : "x의 계수가 양수",
          form,
          slots: [slot(a), slot(b), slot(a), slot(b), N],
          answer: `$${v}$`,
          steps: [
            `$${term(a)}$와 $${term(b)}$가 모두 음수이면 $i$가 두 번 곱해지므로 주어진 등식이 성립한다. 두 식이 모두 $0$이 아니고 양수가 있으면 좌변은 $\\sqrt{(${term(a)})(${term(b)})}$과 같으므로 등식이 성립하지 않는다.`,
            `두 식 가운데 하나가 $0$이면 양변이 모두 $0$이므로 등식이 성립한다. 따라서 $x=${a}$와 $x=${b}$도 알맞다.`,
            `두 식이 모두 음수인 것은 $x$가 $${edge}$보다 ${form ? "클" : "작을"} 때이다. 그러므로 조건에 맞는 정수는 $${edge}$ ${form ? "이상" : "이하"}인 정수와 $${lone}$이다.`,
            form
              ? `절댓값이 $${N}$ 이하인 것은 $${edge}$부터 $${N}$까지의 $${N}-${w(edge)}+1=${run}$개와 $${lone}$이므로, 구하는 개수는 $${run}+1=${v}$이다.`
              : `절댓값이 $${N}$ 이하인 것은 $${-N}$부터 $${edge}$까지의 $${edge}-(${-N})+1=${run}$개와 $${lone}$이므로, 구하는 개수는 $${run}+1=${v}$이다.`,
          ],
          wrong: split(
            v,
            [
              [v - 1, "떨어져 있는 정수 하나를 빠뜨렸다."],
              [v - 2, "값이 0이 되는 두 정수를 모두 빠뜨렸다."],
              [v + 1, "절댓값의 조건에서 끝의 정수를 하나 더 세었다."],
              [2 * N + 1, "부호의 조건을 살피지 않고 모든 정수를 세었다."],
            ],
            under,
          ),
        };
      },
      check(slots, form) {
        const [a, b, c, d, N] = slots.map((s) => int(s));
        need(a === c && b === d);
        const at = (r: number, x: number) => (form ? r - x : x + r);
        const hit = range(-N, N).filter((x) =>
          productFlips(at(a, x), at(b, x)),
        );
        const zero = form ? a : -b;
        need(hit.includes(zero));
        return res(hit.length, hit.length - 1, eq("x", zero), N);
      },
    }),
    spec({
      key: "sums-from-signs-and-product",
      format: "객관식",
      difficulty: "심화중",
      title: "부호의 조건과 곱이 주어진 두 정수",
      ability: "problem_solving",
      plan: "등식에서 두 정수의 부호를 정하고 곱에 맞는 순서쌍을 약수로 모두 찾는다.",
      why: "부호의 조건으로 가능한 쌍을 좁힌 뒤 서로 같은 값이 겹치지 않게 모아야 한다.",
      concepts: [3],
      pre: ["m1-01-02-c5", SIGNS, "m1-02-03-c5"],
      prompt: [
        `두 정수 $a$, $b$가 $\\sqrt{a}\\sqrt{b}=-\\sqrt{ab}$, $ab=@$을 만족할 때, $a+b$의 값이 될 수 있는 서로 다른 모든 수의 합은?`,
        `두 정수 $a$, $b$가 $\\dfrac{\\sqrt{a}}{\\sqrt{b}}=-\\sqrt{\\dfrac{a}{b}}$, $ab=@$을 만족할 때, $a-b$의 값이 될 수 있는 서로 다른 모든 수의 합은?`,
      ],
      args: [
        [0, 12, 1],
        [1, -18, 2],
        [0, 20, 3],
        [1, -16, 1],
        [0, 30, 2],
      ] as [form: number, v: number, under: number][],
      make(form: number, v: number, under: number) {
        const N = Math.abs(v);
        const ps = range(1, N)
          .filter((d) => N % d === 0 && d * d <= N)
          .map((d) => [d, N / d] as const);
        const s = form ? 1 : -1;
        const values = ps.map(([a, b]) => s * (a + b));
        const t = values.reduce((a, b) => a + b, 0);
        const dropped = values[values.length - 1];
        return {
          branch: form ? "a가 양수이고 b가 음수" : "a와 b가 모두 음수",
          form,
          slots: [v],
          answer: `$${t}$`,
          steps: [
            form
              ? `$ab$가 $0$이 아니므로 $a$, $b$는 모두 $0$이 아니다. 몫의 부호가 바뀌는 것은 $i$가 분모에만 있을 때이므로 $a$는 양수이고 $b$는 음수이다.`
              : `$ab$가 $0$이 아니므로 $a$, $b$는 모두 $0$이 아니다. 곱의 부호가 바뀌는 것은 $i$가 두 번 곱해질 때이므로 $a$, $b$는 모두 음수이다.`,
            `$|a|$와 $|b|$는 곱이 $${N}$인 두 자연수이므로, 순서를 생각하지 않으면 ${ps.map((p) => `$${p[0]}$과 $${p[1]}$`).join(", ")}이다.`,
            form
              ? `$a-b=|a|+|b|$이므로 $a-b$의 값이 될 수 있는 수는 ${ps.map(([a, b], i) => `$${a}+${b}=${values[i]}$`).join(", ")}이다.`
              : `$a+b=-(|a|+|b|)$이므로 $a+b$의 값이 될 수 있는 수는 ${ps.map(([a, b], i) => `$-(${a}+${b})=${values[i]}$`).join(", ")}이다.`,
            `두 수의 순서를 바꾸어도 값은 같으므로 구하는 합은 $${sums(...values.map(String))}=${t}$이다.`,
          ],
          wrong: split(
            t,
            [
              [-t, "두 수의 부호를 반대로 정했다."],
              [t - dropped, "약수의 쌍 가운데 하나를 빠뜨렸다."],
              [t - values[0], "1이 들어 있는 약수의 쌍을 빠뜨렸다."],
              [2 * t, "순서를 바꾼 쌍의 값을 두 번 더했다."],
            ],
            under,
          ),
        };
      },
      check([t], form) {
        const v = int(t);
        const N = Math.abs(v);
        const values = new Set<number>();
        for (const a of range(-N, N))
          for (const b of range(-N, N))
            if (
              a * b === v &&
              (form ? quotientFlips(a, b) : productFlips(a, b))
            )
              values.add(form ? a - b : a + b);
        return res(
          [...values].reduce((a, b) => a + b, 0),
          [...values],
        );
      },
    }),
    spec({
      key: "square-of-root-and-root-of-square",
      format: "단답형",
      difficulty: "심화중",
      title: "제곱근의 제곱과 제곱의 제곱근의 합",
      ability: "problem_solving",
      plan: "근호 안의 부호가 바뀌는 곳을 기준으로 함수의 식을 나누고 각각 더한다.",
      why: "제곱근의 제곱과 제곱의 제곱근이 음수에서 서로 다르다는 것을 식의 값에 반영해야 한다.",
      concepts: [2, 3],
      pre: [ROOT_SQUARE, "m1-03-01-c4"],
      prompt: `자연수 $n$에 대하여 $f(n)=(\\sqrt{n-@})^2@\\sqrt{(n-@)^2}$이라 할 때, $f(1)+f(2)+f(3)+\\cdots+f(@)$의 값을 구하시오.`,
      args: [
        [5, 1, 12],
        [6, 2, 10],
        [8, 1, 20],
        [4, -2, 9],
        [7, 3, 11],
      ] as [a: number, c: number, N: number][],
      make(a: number, c: number, N: number) {
        const sum = (k: number) => (k * (k + 1)) / 2;
        const [up, down] = [sum(N - a), sum(a - 1)];
        const [p, q] = [1 + c, c - 1];
        const v = p * up + q * down;
        const k = (m: number) => (m === 1 ? "" : m === -1 ? "-" : m);
        const part = (m: number, s: number) =>
          Math.abs(m) === 1 ? `${m * s}` : `${m}\\times ${s}=${m * s}`;
        const upTo = (m: number) =>
          m > 3 ? `1+2+\\cdots+${m}` : range(1, m).join("+");
        return {
          branch: q ? "두 범위의 합이 모두 남음" : "한 범위의 값이 모두 0",
          slots: [a, lead(c), a, N],
          answer: `$${v}$`,
          steps: [
            `근호 안이 음수이어도 $\\sqrt{n-${a}}$를 제곱하면 $n-${a}$가 되므로 $(\\sqrt{n-${a}})^2=n-${a}$이다. 그러나 $\\sqrt{(n-${a})^2}$은 $n-${a}$의 절댓값이다.`,
            `$n$이 $${a}$ 이상이면 $\\sqrt{(n-${a})^2}=n-${a}$이므로 $f(n)=${k(p)}(n-${a})$이다.`,
            `$n$이 $${a}$보다 작으면 $\\sqrt{(n-${a})^2}=${a}-n$이므로 $f(n)=n-${a}${plusSign(`${k(c)}(${a}-n)`)}=${q === 1 ? `${a}-n` : q ? `${k(q)}(${a}-n)` : "0"}$이다.`,
            q
              ? `$n$이 $1$부터 $${a - 1}$까지일 때 $${a}-n$의 합은 $${upTo(a - 1)}=${down}$이므로 이 범위의 합은 $${part(q, down)}$이다.`
              : `따라서 $n$이 $1$부터 $${a - 1}$까지일 때의 값은 모두 $0$이다.`,
            `$n$이 $${a}$부터 $${N}$까지일 때 $n-${a}$의 합은 $${upTo(N - a)}=${up}$이므로 이 범위의 합은 $${part(p, up)}$이다.`,
            `그러므로 구하는 값은 $${q ? chain(sums(`${q * down}`, `${p * up}`), `${v}`) : v}$이다.`,
          ],
        };
      },
      check([a, c, b, N]) {
        alike([a, b]);
        const [r, k] = [int(a), coefOf(c)];
        const f = (m: number) => {
          const u = rn(m - r);
          return whole(gmul(u, u)[0]) + k * whole(rn((m - r) ** 2)[0]);
        };
        const part = (lo: number, hi: number) =>
          range(lo, hi).reduce((s, m) => s + f(m), 0);
        const [low, high] = [part(1, r - 1), part(r, int(N))];
        return res(low + high, low, high);
      },
    }),
    spec({
      key: "cubic-value-at-root-number",
      format: "단답형",
      difficulty: "심화중",
      title: "음수의 제곱근이 있는 수를 대입한 삼차식의 값",
      ability: "understanding",
      plan: "주어진 수가 만족하는 이차식을 만들고 삼차식을 그 이차식으로 나눈 나머지를 이용한다.",
      why: "직접 대입하지 않고 근호를 없앤 이차식을 만들어 차수를 낮추는 과정을 스스로 찾아야 한다.",
      concepts: [2, 4],
      pre: [SQUARE, MULTIPLY, "h1-01-03-c1"],
      prompt: `$x=@+\\sqrt{@}$일 때, $x^3@x^2@x@$의 값을 구하시오.`,
      args: [
        [1, 2, -3, 0, 7],
        [2, 3, 1, 2, -5],
        [3, 5, -2, 0, 10],
        [1, 6, 4, -1, 2],
        [2, 10, -1, 3, 1],
      ] as [p: number, m: number, r: number, u: number, v: number][],
      make(p: number, m: number, r: number, u: number, v: number) {
        const s = p * p + m;
        const g = P.coef([1, -2 * p, s]);
        const rest = P.coef([u, v]);
        const f = g.times(P.coef([1, r])).plus(rest);
        const c = [2, 1, 0].map((k) => f.at("x", k).n);
        const value = mix(u * p + v, [u, m]);
        const restText = rest.tex;
        return {
          branch: u ? "나머지가 일차식" : "나머지가 상수",
          slots: [p, -m, ...c.map(sgn)],
          answer: `$${value}$`,
          steps: [
            `$x-${p}=\\sqrt{${-m}}$이므로 양변을 제곱하면 $(x-${p})^2=${-m}$이다.`,
            `이를 정리하면 $${g.tex}=0$이다.`,
            `주어진 삼차식을 $${g.tex}$로 나누면 $${f.tex}=(${g.tex})(x${sgn(r)})${plusSign(restText)}$이다.`,
            u
              ? `$${g.tex}=0$이므로 식의 값은 $${restText}$의 값과 같다. $x=${p}+${surd([1, m], true)}$를 대입하면 $${value}$이다.`
              : `$${g.tex}=0$이므로 식의 값은 나머지와 같은 $${value}$이다.`,
          ],
        };
      },
      check([p, a, c2, c1, c0]) {
        const x = plus(C(p), root(a));
        const xx = mul(x, x);
        const value = total(
          mul(xx, x),
          scale(xx, int(c2)),
          scale(x, int(c1)),
          C(c0),
        );
        const b = int(p);
        return res(
          value,
          poly([1, -2 * b, b * b - int(a)]),
          eq(`(x-${p})^2`, int(a)),
        );
      },
    }),
    spec({
      key: "prove-sign-rule-then-use",
      format: "서술형",
      difficulty: "심화중",
      title: "제곱근의 곱과 몫의 성질의 증명과 이용",
      ability: "reasoning",
      plan: "음수를 양수에 음의 부호를 붙인 수로 놓고 허수단위로 나타내어 성질을 증명한다.",
      why: "문자로 성질을 증명한 뒤 전개하거나 나눈 식의 알맞은 항에만 그 성질을 써야 한다.",
      concepts: [1],
      pre: [ROOT_MUL, ROOT_DIV, SQUARE],
      prompt: [
        `두 실수 $a$, $b$가 모두 음수일 때 $\\sqrt{a}\\sqrt{b}=-\\sqrt{ab}$임을 증명하고, 이를 이용하여 $(\\sqrt{@}+\\sqrt{@})^2$의 값을 구하시오.`,
        `$a$가 양수이고 $b$가 음수일 때 $\\dfrac{\\sqrt{a}}{\\sqrt{b}}=-\\sqrt{\\dfrac{a}{b}}$임을 증명하고, 이를 이용하여 $\\dfrac{\\sqrt{@}+\\sqrt{@}}{\\sqrt{@}}$의 값을 구하시오.`,
      ],
      args: [
        [0, [-2, -8]],
        [1, [12, -27, -3]],
        [0, [-3, -12]],
        [1, [50, -32, -2]],
        [0, [-5, -20]],
      ] as [form: number, vs: number[]][],
      make(form: number, vs: number[]) {
        const [a, b, d] = vs;
        if (!form) {
          const k = -mulZ(a, b)[0];
          const v = a + b - 2 * k;
          return {
            branch: "두 음수의 곱",
            form,
            slots: vs,
            answer: `$${v}$`,
            steps: [
              `두 양수 $m$, $n$에 대하여 $a=-m$, $b=-n$이라 하면 $\\sqrt{a}=\\sqrt{m}i$, $\\sqrt{b}=\\sqrt{n}i$이다.`,
              `두 수를 곱하면 $\\sqrt{a}\\sqrt{b}=\\sqrt{m}\\sqrt{n}i^2=-\\sqrt{mn}$이다. $ab=(-m)(-n)=mn$이므로 $\\sqrt{a}\\sqrt{b}=-\\sqrt{ab}$이다.`,
              `이제 주어진 식을 전개하면 $(${rt(a)}+${rt(b)})^2=(${rt(a)})^2+2${both(a, b)}+(${rt(b)})^2$이다.`,
              [
                `증명한 성질에서 $${both(a, b)}=-${rt(a * b)}=${-k}$이다.`,
                `두 제곱근의 곱의 부호를 바르게 정했다.`,
                `두 제곱근을 각각 $i$로 나타내어 직접 곱해도 된다.`,
                `$\\sqrt{ab}$로 바꾸면서 음의 부호를 빠뜨렸다.`,
              ],
              [
                `또 $(${rt(a)})^2=${a}$, $(${rt(b)})^2=${b}$이므로 구하는 값은 $${a}+2\\times (${-k})+(${b})=${v}$이다.`,
                `두 제곱의 값을 바르게 구했다.`,
                `두 제곱근을 먼저 더하여 하나의 순허수로 고친 뒤 제곱해도 된다.`,
                `음수의 제곱근을 제곱한 값을 양수로 계산했다.`,
              ],
            ],
          };
        }
        const [A, B] = [divZ(a, d), divZ(b, d)];
        const r = zadd(A, B);
        return {
          branch: "양수를 음수로 나눈 몫",
          form,
          slots: vs,
          answer: `$${zt(r)}$`,
          steps: [
            `양수 $n$에 대하여 $b=-n$이라 하면 $\\sqrt{b}=\\sqrt{n}i$이므로 $\\dfrac{\\sqrt{a}}{\\sqrt{b}}=\\dfrac{\\sqrt{a}}{\\sqrt{n}i}=\\dfrac{\\sqrt{a}i}{\\sqrt{n}i^2}=-\\sqrt{\\dfrac{a}{n}}i$이다.`,
            `한편 $\\dfrac{a}{b}=-\\dfrac{a}{n}$는 음수이므로 $\\sqrt{\\dfrac{a}{b}}=\\sqrt{\\dfrac{a}{n}}i$이다. 따라서 $\\dfrac{\\sqrt{a}}{\\sqrt{b}}=-\\sqrt{\\dfrac{a}{b}}$이다.`,
            `이제 주어진 식을 두 분수로 나누면 $${quot(a, d)}+${quot(b, d)}$이다.`,
            [
              `앞의 분수는 증명한 성질에서 $${quot(a, d)}=-${rt(a / d)}=${zt(A)}$이다.`,
              `앞의 분수의 부호를 바르게 정했다.`,
              `분모와 분자에 $i$를 곱하여 직접 계산해도 된다.`,
              `$\\sqrt{\\dfrac{a}{b}}$로 바꾸면서 음의 부호를 빠뜨렸다.`,
            ],
            [
              `뒤의 분수는 분모와 분자의 $i$가 약분되므로 $${divText(b, d)}$이다. 따라서 구하는 값은 $${chain(sums(zt(A), zt(B)), zt(r))}$이다.`,
              `뒤의 분수의 값을 바르게 구했다.`,
              `분자를 하나의 복소수로 정리한 뒤 나누어도 된다.`,
              `증명한 성질을 뒤의 분수에도 써서 부호를 바꾸었다.`,
            ],
          ],
        };
      },
      check(slots, form) {
        const [a, b, d] = slots;
        if (!form) {
          const s = plus(root(a), root(b));
          return res(
            mul(s, s),
            eq(`\\sqrt{${a}}\\sqrt{${b}}`, mul(root(a), root(b))),
            [int(a), int(b), mul(s, s)],
          );
        }
        const [A, B] = [over(a, d), over(b, d)];
        return res(plus(A, B), eq(`\\dfrac{\\sqrt{${a}}}{\\sqrt{${d}}}`, A), [
          eq(`\\dfrac{\\sqrt{${b}}}{\\sqrt{${d}}}`, B),
          plus(A, B),
        ]);
      },
    }),
    spec({
      key: "real-or-imaginary-with-roots",
      format: "서술형",
      difficulty: "심화중",
      title: "실수가 되는 조건과 순허수가 되는 조건",
      ability: "problem_solving",
      plan: "식을 전개하여 두 부분을 일차식으로 나타내고 각 부분이 0이 되는 조건을 푼다.",
      why: "근호 안이 다른 두 수를 같은 근호로 정리한 뒤 두 조건을 구별하여 확인해야 한다.",
      concepts: [1, 4],
      pre: [KINDS, PARTS, BINOMIAL, LINEAR],
      prompt: [
        `실수 $x$에 대하여 $z=(x+\\sqrt{@})(@+\\sqrt{@})$이다. $z$가 실수가 되는 $x$의 값과 순허수가 되는 $x$의 값을 각각 구하고, 그 과정을 서술하시오.`,
        `실수 $x$에 대하여 $z=(x+\\sqrt{@})(@-\\sqrt{@})$이다. $z$가 실수가 되는 $x$의 값과 순허수가 되는 $x$의 값을 각각 구하고, 그 과정을 서술하시오.`,
      ],
      args: [
        [1, 2, 2, 4, 1],
        [1, 3, 2, 3, -1],
        [2, 1, 3, 6, 1],
        [3, 1, 2, -2, -1],
        [1, 1, 5, 5, 1],
      ] as [p: number, q: number, m: number, c: number, e: 1 | -1][],
      make(p: number, q: number, m: number, c: number, e: 1 | -1) {
        const [a, d] = [-p * p * m, -q * q * m];
        const real = P.coef([c, -e * p * q * m]);
        const imag = P.coef([e * q, p * c]);
        const [u, w] = [(-p * c) / (e * q), (e * p * q * m) / c];
        if (!Number.isInteger(u) || !Number.isInteger(w) || u === w)
          throw Error("정수인 값이 아닙니다.");
        const at = (f: P, v: number) => f.put("x", v).n;
        const other = at(imag, w);
        return {
          branch: e > 0 ? "두 제곱근의 부호가 같음" : "두 제곱근의 부호가 다름",
          form: e > 0 ? 0 : 1,
          slots: [a, c, d],
          answer: `실수가 되는 $x$의 값은 $${u}$, 순허수가 되는 $x$의 값은 $${w}$`,
          steps: [
            a === d ? `$${turn(a)}$이다.` : `$${turn(a)}$, $${turn(d)}$이다.`,
            [
              `이를 넣어 전개하고 정리하면 $z$의 실수부분은 $${real.tex}$, 허수부분은 $(${imag.tex})${rt(m)}$이다.`,
              `두 부분 가운데 하나를 바르게 정리했다.`,
              `전개하기 전에 네 곱을 표로 나누어 모아도 된다.`,
              `두 음수의 제곱근의 곱을 양수로 계산했다.`,
            ],
            [
              `$z$가 실수이려면 허수부분이 $0$이어야 하므로 $${imag.tex}=0$에서 $x=${u}$이다.`,
              `허수부분이 $0$이라는 조건을 세웠다.`,
              `$z$와 켤레복소수가 같다는 조건을 써도 된다.`,
              `실수부분이 $0$이라는 조건과 바꾸어 썼다.`,
            ],
            [
              `$z$가 순허수이려면 실수부분이 $0$이고 허수부분은 $0$이 아니어야 한다. $${real.tex}=0$에서 $x=${w}$이고, 이때 허수부분은 $${surd([other, m])}$로 $0$이 아니다.`,
              `실수부분이 $0$이라는 조건을 세웠다.`,
              `$z$와 켤레복소수의 합이 $0$이라는 조건을 써도 된다.`,
              `허수부분이 $0$이 아님을 확인하지 않았다.`,
            ],
            `따라서 $z$는 $x=${u}$일 때 실수이고, $x=${w}$일 때 순허수이다.`,
          ],
        };
      },
      check([a, c, d], form) {
        const z = mul(
          plus(E("x"), root(a)),
          plus(C(c), scale(root(d), form ? -1 : 1)),
        );
        const free = times(im(z), E(`\\sqrt{${-int(a)}}`));
        const [u] = ints([free], ["x"]);
        const [w] = ints([re(z)], ["x"]);
        const rest = im(
          mul(plus(n(w), root(a)), plus(C(c), scale(root(d), form ? -1 : 1))),
        );
        need(rest.size > 0 && u !== w);
        return res(
          `실수가 되는 $x$의 값은 $${u}$, 순허수가 되는 $x$의 값은 $${w}$`,
          [re(z), im(z)],
          eq("x", u),
          [eq("x", w), rest],
        );
      },
    }),

    /* ── 심화상 ── */
    spec({
      key: "telescoping-root-fractions",
      format: "객관식",
      difficulty: "심화상",
      title: "분모가 음수의 제곱근의 합인 분수의 합",
      ability: "problem_solving",
      plan: "각 항에서 허수단위를 떼어 내고 분모를 유리화하여 이웃한 항이 지워지게 한다.",
      why: "허수단위의 역수의 부호를 정하고 유리화한 항들이 서로 지워지는 구조를 찾아야 한다.",
      concepts: [2, 4],
      pre: [RATIONAL, "m3-02-01-c8", DIVIDE],
      prompt: `$\\dfrac{1}{\\sqrt{@}+\\sqrt{@}}+\\dfrac{1}{\\sqrt{@}+\\sqrt{@}}+\\cdots+\\dfrac{1}{\\sqrt{@}+\\sqrt{@}}$의 값은?`,
      args: [
        [1, 5, 1],
        [2, 8, 1],
        [1, 7, 2],
        [3, 13, 2],
        [2, 11, 1],
      ] as [m: number, M: number, h: number][],
      make(m: number, M: number, h: number) {
        const [s, t] = [m * m, M * M];
        const v = (M - m) / h;
        if ((t - s) % h) throw Error("항이 이어지지 않습니다.");
        const slip = "양 끝에 남는 제곱근을 잘못 골랐다.";
        const diff = `\\sqrt{k+${h}}-\\sqrt{k}`;
        return {
          branch: h === 1 ? "근호 안의 차가 1" : "근호 안의 차가 2",
          slots: [-s, -s - h, -s - h, -s - 2 * h, h - t, -t],
          answer: `$${cnum(0, -v)}$`,
          steps: [
            `자연수 $k$에 대하여 $\\sqrt{-k}+\\sqrt{-(k+${h})}=(\\sqrt{k}+\\sqrt{k+${h}})i$이고 $\\dfrac{1}{i}=-i$이므로 $\\dfrac{1}{\\sqrt{-k}+\\sqrt{-(k+${h})}}=-\\dfrac{1}{\\sqrt{k}+\\sqrt{k+${h}}}i$이다.`,
            `분모와 분자에 $${diff}$를 곱하면 분모는 $(k+${h})-k=${h}$이므로, 이 값은 $${h === 1 ? `-(${diff})i` : `-\\dfrac{${diff}}{${h}}i`}$이다.`,
            `$k$에 $${s}$, $${s + h}$, $${s + 2 * h}$, …, $${t - h}$를 차례로 넣어 더하면 이웃한 항의 제곱근이 서로 지워지고 처음과 마지막 제곱근만 남는다.`,
            `$\\sqrt{${s}}=${m}$, $\\sqrt{${t}}=${M}$이므로 구하는 값은 $${h === 1 ? `-(${M}-${m})i` : `-\\dfrac{${M}-${m}}{${h}}i`}=${cnum(0, -v)}$이다.`,
          ],
          wrong: [
            [cnum(0, v), "$i$의 역수를 $i$로 보았다."],
            [`${-v}`, "$i$를 빠뜨렸다."],
            [cnum(0, -v - 1), slip],
            [
              cnum(0, h === 1 ? -(M + m) : -(M - m)),
              h === 1
                ? "처음과 마지막 제곱근을 빼지 않고 더했다."
                : "유리화한 뒤 분모 2로 나누지 않았다.",
            ],
            [cnum(0, 1 - v), slip],
          ],
        };
      },
      check(slots) {
        const vs = slots.map((s) => -int(s));
        const [a, b, c, d, e, f] = vs;
        const h = b - a;
        need(h > 0 && b === c && d - c === h && f - e === h);
        need((e - a) % h === 0 && e > c);
        let all: G = [0, 0];
        for (let k = a; k <= e; k += h)
          all = gadd(all, ndiv([1, 0], gadd(rn(-k), rn(-k - h))));
        const v = gs([whole(all[0]), whole(all[1])]);
        return res(
          v,
          eq(`\\sqrt{${a}}`, whole(Math.sqrt(a))),
          eq(`\\sqrt{${f}}`, whole(Math.sqrt(f))),
        );
      },
    }),
    spec({
      key: "two-root-rules-at-once",
      format: "객관식",
      difficulty: "심화상",
      title: "두 제곱근의 등식을 함께 만족하는 정수",
      ability: "reasoning",
      plan: "몫의 등식과 곱의 등식을 각각 정수의 범위로 옮기고 공통인 정수를 찾는다.",
      why: "등식마다 값이 0이 되는 예외가 다르므로 떨어져 있는 해가 다른 조건에 맞는지 살펴야 한다.",
      concepts: [1, 3],
      pre: ["m2-03-02-c3", ROOT_MUL, ROOT_DIV],
      prompt: `두 등식 $\\dfrac{\\sqrt{x@}}{\\sqrt{x@}}=-\\sqrt{\\dfrac{x@}{x@}}$, $\\sqrt{x@}\\sqrt{x@}=-\\sqrt{(x@)(x@)}$을 모두 만족하는 정수 $x$의 값을 모두 더하면?`,
      args: [
        [-3, 6, 1, 4, 1],
        [-1, 5, 3, 8, 2],
        [2, 9, 4, 7, 3],
        [-5, 3, -2, 5, 1],
        [1, 10, 3, 9, 2],
      ] as [a: number, b: number, c: number, d: number, under: number][],
      make(a: number, b: number, c: number, d: number, under: number) {
        if (!(a < c && c < b && c < d)) throw Error("경계의 차례");
        const base = range(a, Math.min(c, b - 1));
        const extra = d < b;
        const all = extra ? [...base, d] : base;
        const v = all.reduce((s, x) => s + x, 0);
        const [A, B, K, D] = [a, b, c, d].map(x0);
        const [s, t, u, w] = [a, b, c, d].map((r) => sgn(-r));
        return {
          branch: extra
            ? "떨어져 있는 해가 다른 조건에도 맞음"
            : "떨어져 있는 해가 다른 조건에 맞지 않음",
          slots: [s, t, s, t, u, w, u, w],
          answer: `$${v}$`,
          steps: [
            `첫째 등식에서 분모는 $0$이 아니다. 분자의 근호 안 $${A}$가 양수이고 분모의 근호 안 $${B}$가 음수이면 등식이 성립하고, $x=${a}$이면 양변이 모두 $0$이므로 성립한다. 그 밖의 경우에는 좌변과 우변의 부호가 반대이므로 성립하지 않는다.`,
            `따라서 첫째 등식을 만족하는 정수는 $${a}$ 이상이고 $${b}$보다 작은 정수이다.`,
            `둘째 등식은 $${K}$와 $${D}$가 모두 음수일 때 성립하고, 둘 가운데 하나가 $0$이면 양변이 모두 $0$이므로 성립한다. 따라서 둘째 등식을 만족하는 정수는 $${c}$ 이하인 정수와 $${d}$이다.`,
            extra
              ? `$${d}$는 $${a}$ 이상이고 $${b}$보다 작으므로 첫째 등식도 만족한다. 두 등식을 모두 만족하는 정수는 ${list(all)}이다.`
              : `$${d}$는 $${b}$보다 작지 않으므로 첫째 등식을 만족하지 않는다. 두 등식을 모두 만족하는 정수는 ${list(all)}이다.`,
            `그러므로 구하는 합은 $${v}$이다.`,
          ],
          wrong: split(
            v,
            [
              [
                extra ? v - d : v + d,
                extra
                  ? "떨어져 있는 정수를 빠뜨렸다."
                  : "떨어져 있는 정수가 첫째 등식에 맞는지 살피지 않았다.",
              ],
              [v - c, "둘째 등식에서 두 식이 모두 음수인 경우만 생각했다."],
              [v - a, "첫째 등식에서 분자가 0인 경우를 빠뜨렸다."],
              [v + 1, "정수의 값을 더하는 과정에서 잘못 계산했다."],
            ],
            under,
          ),
        };
      },
      check(slots) {
        const [a, b, a2, b2, c, d, c2, d2] = slots.map((s) => int(s));
        need(a === a2 && b === b2 && c === c2 && d === d2);
        const hit = range(-60, 60).filter(
          (x) => quotientFlips(x + a, x + b) && productFlips(x + c, x + d),
        );
        return res(
          hit.reduce((s, x) => s + x, 0),
          hit,
          -d,
          -b,
        );
      },
    }),
    spec({
      key: "values-over-square-root-choices",
      format: "단답형",
      difficulty: "심화상",
      title: "제곱이 주어진 세 복소수의 식의 값",
      ability: "problem_solving",
      plan: "세 수를 순허수로 나타내고 부호를 고르는 경우를 서로 다른 것만 나누어 계산한다.",
      why: "제곱근이 두 개씩이므로 부호를 고르는 경우를 모두 살피되 값이 같은 경우를 묶어야 한다.",
      concepts: [2, 4],
      pre: [ROOT, MULTIPLY, SIGNS],
      prompt: `세 복소수 $z$, $w$, $u$가 $z^2=@$, $w^2=@$, $u^2=@$을 만족할 때, $zw+wu+uz$의 값이 될 수 있는 수를 모두 구하시오.`,
      args: [
        [1, 2, 3],
        [1, 2, 2],
        [2, 3, 4],
        [1, 3, 3],
        [1, 2, 5],
      ] as [p: number, q: number, r: number][],
      make(p: number, q: number, r: number) {
        const cases = [
          [1, 1],
          [1, -1],
          [-1, 1],
          [-1, -1],
        ].map(([s, t]) => {
          const [w, u] = [s * q, t * r];
          const parts = [-p * w, -w * u, -u * p];
          return { w, u, parts, v: parts.reduce((a, b) => a + b, 0) };
        });
        const values = [...new Set(cases.map((c) => c.v))].sort(
          (a, b) => a - b,
        );
        return {
          branch:
            values.length < 4 ? "값이 겹치는 경우가 있음" : "네 값이 모두 다름",
          slots: [-p * p, -q * q, -r * r],
          answer: list(values),
          steps: [
            `제곱하여 음수가 되는 수는 순허수이므로 $z=${cnum(0, p)}$ 또는 $z=${cnum(0, -p)}$, $w=${cnum(0, q)}$ 또는 $w=${cnum(0, -q)}$, $u=${cnum(0, r)}$ 또는 $u=${cnum(0, -r)}$이다.`,
            `세 수의 부호를 한꺼번에 바꾸어도 $zw$, $wu$, $uz$의 값은 변하지 않는다. 따라서 $z=${cnum(0, p)}$인 경우만 살피면 된다.`,
            ...cases.map(
              (c) =>
                `$w=${cnum(0, c.w)}$, $u=${cnum(0, c.u)}$이면 $zw+wu+uz=${sums(...c.parts.map(String))}=${c.v}$이다.`,
            ),
            `그러므로 구하는 수는 ${list(values)}이다.`,
          ],
        };
      },
      check(slots) {
        const roots = slots.map((s) => {
          const r = rn(int(s));
          const g: G = [whole(r[0]), whole(r[1])];
          return [g, neg(g)];
        });
        const found = new Set<number>();
        for (const z of roots[0])
          for (const w of roots[1])
            for (const u of roots[2]) {
              const v = gadd(gmul(z, w), gmul(w, u), gmul(u, z));
              need(!v[1]);
              found.add(v[0]);
            }
        const values = [...found].sort((a, b) => a - b);
        return res(values.map((v) => `$${v}$`).join(", "), values);
      },
    }),
    spec({
      key: "alternating-radicand-sequence",
      format: "단답형",
      difficulty: "심화상",
      title: "근호 안의 부호가 번갈아 바뀌는 수의 곱의 합",
      ability: "reasoning",
      plan: "번호가 짝수인지 홀수인지에 따라 수의 꼴을 정하고 이웃한 두 곱씩 묶어 더한다.",
      why: "근호 안의 부호가 번갈아 바뀌는 규칙을 곱의 부호로 옮기고 묶음의 합을 식으로 나타내야 한다.",
      concepts: [1, 2],
      pre: ["m1-02-04-c5", BINOMIAL, TWO_SQUARES],
      prompt: `자연수 $n$에 대하여 $a_n=\\sqrt{(-1)^n\\times n^2}$이라 할 때, $a_1a_3+a_2a_4+a_3a_5+\\cdots+a_{@}a_{@}$의 값을 구하시오.`,
      args: [[10], [15], [20], [13], [24]] as [N: number][],
      make(N: number) {
        const M = Math.floor(N / 2);
        const pairs = 2 * M * (M + 1) + M;
        const odd = N % 2 === 1;
        const last = N * (N + 2);
        const v = odd ? pairs - last : pairs;
        return {
          branch: odd ? "마지막 항이 남음" : "두 항씩 모두 묶임",
          slots: [N, N + 2],
          answer: `$${v}$`,
          steps: [
            `$n$이 짝수이면 $a_n=\\sqrt{n^2}=n$이고, $n$이 홀수이면 $a_n=\\sqrt{-n^2}=ni$이다.`,
            `$n$과 $n+2$는 함께 짝수이거나 함께 홀수이다. 따라서 $n$이 짝수이면 $a_na_{n+2}=n(n+2)$이고, $n$이 홀수이면 $a_na_{n+2}=n(n+2)i^2=-n(n+2)$이다.`,
            `자연수 $m$에 대하여 $n=2m-1$일 때와 $n=2m$일 때의 두 항을 묶으면 $-(2m-1)(2m+1)+2m(2m+2)=-(4m^2-1)+(4m^2+4m)=4m+1$이다.`,
            `$m$이 $1$부터 $${M}$까지일 때 이 값을 모두 더하면 $4(1+2+3+\\cdots+${M})+${M}=4\\times \\dfrac{${M}\\times ${M + 1}}{2}+${M}=${pairs}$이다.`,
            odd
              ? `마지막 항 $a_{${N}}a_{${N + 2}}=-${N}\\times ${N + 2}=${-last}$가 남으므로 구하는 값은 $${pairs}-${last}=${v}$이다.`
              : `항의 수는 $${N}=2\\times ${M}$이므로 남는 항이 없다. 따라서 구하는 값은 $${v}$이다.`,
          ],
        };
      },
      check([a, b]) {
        const N = int(a);
        need(int(b) === N + 2);
        const t = (k: number) => rn((-1) ** k * k * k);
        const upTo = (K: number) =>
          range(1, K).reduce<G>(
            (s, k) => gadd(s, gmul(t(k), t(k + 2))),
            [0, 0],
          );
        const [all, even] = [upTo(N), upTo(N - (N % 2))];
        need(Math.abs(all[1]) < 1e-6);
        return res(whole(all[0]), whole(even[0]));
      },
    }),
    spec({
      key: "roots-from-sum-and-product",
      format: "서술형",
      difficulty: "심화상",
      title: "합과 곱이 주어진 두 실수의 제곱근의 식",
      ability: "reasoning",
      plan: "합과 곱의 부호로 두 수가 모두 음수임을 밝히고 제곱근의 곱의 부호를 바르게 쓴다.",
      why: "두 수를 직접 구하지 않고 부호를 추론해야 하며 양수일 때의 성질을 그대로 쓰면 틀린다.",
      concepts: [1, 3, 4],
      pre: [SQUARE, TRANSFORM, SIGNS],
      prompt: [
        `두 실수 $x$, $y$에 대하여 $x+y=@$, $xy=@$일 때, $\\sqrt{x}+\\sqrt{y}$의 값을 구하고, 그 과정을 서술하시오.`,
        `두 실수 $x$, $y$에 대하여 $x+y=@$, $xy=@$일 때, $\\dfrac{\\sqrt{y}}{\\sqrt{x}}+\\dfrac{\\sqrt{x}}{\\sqrt{y}}$의 값을 구하고, 그 과정을 서술하시오.`,
      ],
      args: [
        [0, -7, 4],
        [1, -15, 9],
        [0, -10, 9],
        [1, -8, 4],
        [0, -9, 16],
      ] as [form: number, s: number, p: number][],
      make(form: number, s: number, p: number) {
        if (s * s < 4 * p) throw Error("두 수가 실수가 아닙니다.");
        const k = integer(pull(p));
        const K = -s + 2 * k;
        const value = form ? `${-s / k}` : surd(pull(K), true);
        const product: readonly [string, string, string, string] = [
          `두 수가 모두 음수이므로 $\\sqrt{x}\\sqrt{y}=\\sqrt{-x}i\\times \\sqrt{-y}i=-\\sqrt{xy}=${-k}$이다.`,
          `두 제곱근의 곱의 부호가 바뀜을 알았다.`,
          `$x=-m$, $y=-n$으로 놓고 양수의 제곱근으로 고쳐 계산해도 된다.`,
          `$\\sqrt{x}\\sqrt{y}$를 $\\sqrt{xy}$로 계산했다.`,
        ];
        return {
          branch: form ? "두 제곱근의 비의 합" : "두 제곱근의 합",
          form,
          slots: [s, p],
          answer: `$${value}$`,
          steps: [
            `$xy=${p}$은 양수이므로 $x$, $y$의 부호는 같다. 그런데 $x+y=${s}$은 음수이므로 $x$, $y$는 모두 음수이다.`,
            product,
            ...(form
              ? [
                  `구하는 식을 통분하면 $\\dfrac{\\sqrt{y}}{\\sqrt{x}}+\\dfrac{\\sqrt{x}}{\\sqrt{y}}=\\dfrac{(\\sqrt{y})^2+(\\sqrt{x})^2}{\\sqrt{x}\\sqrt{y}}$이다.`,
                  `제곱근의 뜻에서 $(\\sqrt{x})^2=x$, $(\\sqrt{y})^2=y$이므로 분자는 $x+y=${s}$이다.`,
                  [
                    `따라서 구하는 값은 $\\dfrac{${s}}{${-k}}=${value}$이다.`,
                    `분자를 두 수의 합으로 바르게 고쳤다.`,
                    `두 분수를 각각 $\\sqrt{\\dfrac{y}{x}}$, $\\sqrt{\\dfrac{x}{y}}$로 고친 뒤 제곱하여 구해도 된다.`,
                    `분모의 부호를 양수로 보아 음수로 답했다.`,
                  ] as const,
                ]
              : [
                  [
                    `구하는 식을 제곱하면 $(\\sqrt{x}+\\sqrt{y})^2=x+y+2\\sqrt{x}\\sqrt{y}=${s}+2\\times (${-k})=${-K}$이다.`,
                    `제곱한 식을 합과 곱으로 바르게 나타냈다.`,
                    `$\\sqrt{-x}+\\sqrt{-y}$의 제곱을 먼저 구한 뒤 $i$를 곱해도 된다.`,
                    `$2\\sqrt{x}\\sqrt{y}$를 양수로 더했다.`,
                  ] as const,
                  `한편 $\\sqrt{x}+\\sqrt{y}=(\\sqrt{-x}+\\sqrt{-y})i$이고 $\\sqrt{-x}+\\sqrt{-y}$는 양수이다.`,
                  `따라서 제곱하여 $${-K}$이 되는 두 수 가운데 $i$의 계수가 양수인 $${chain(rt(-K), value)}$가 구하는 값이다.`,
                ]),
          ],
        };
      },
      check([s, p], form) {
        const [S, T] = [int(s), int(p)];
        const D = S * S - 4 * T;
        need(D >= 0);
        const [a, b] = [(S + Math.sqrt(D)) / 2, (S - Math.sqrt(D)) / 2];
        const [u, v] = [rn(a), rn(b)];
        const product = eq("\\sqrt{x}\\sqrt{y}", whole(gmul(u, v)[0]));
        if (form) {
          const r = gadd(ndiv(v, u), ndiv(u, v));
          need(Math.abs(r[1]) < 1e-6);
          return res(whole(r[0]), product, whole(r[0]));
        }
        const t = gadd(u, v);
        const sq = whole(gmul(t, t)[0]);
        need(sq < 0 && t[1] > 0);
        return res(root(`${sq}`), product, eq("(\\sqrt{x}+\\sqrt{y})^2", sq));
      },
    }),
    spec({
      key: "integer-pairs-with-root-equation",
      format: "서술형",
      difficulty: "심화상",
      title: "제곱근의 곱이 있는 등식의 정수해",
      ability: "problem_solving",
      plan: "부호를 나누어 두 수가 모두 음수임을 밝히고 곱의 제곱근의 범위를 좁혀 모든 경우를 확인한다.",
      why: "부호의 추론, 제곱근이 자연수라는 관찰, 범위를 좁히는 과정을 이어서 다른 해가 없음을 보여야 한다.",
      concepts: [1, 3],
      pre: [TRANSFORM, SIGNS, "m2-03-02-c3"],
      prompt: `$0$이 아닌 두 정수 $a$, $b$가 $a\\le b$이고 $a+b+\\sqrt{a}\\sqrt{b}=@$을 만족한다. 순서쌍 $(a, b)$를 모두 구하고, 그 과정을 서술하시오.`,
      args: [[-14], [-21], [-19], [-13], [-12]] as [v: number][],
      make(v: number) {
        const k = -v;
        const top = Math.floor(k / 3);
        const rows = range(1, top).map((r) => {
          const d2 = (k - 3 * r) * (k + r);
          return { r, d2, d: Math.round(Math.sqrt(d2)) };
        });
        const good = rows.filter(({ d2, d }) => d * d === d2);
        const pairs = good.map(({ r, d2, d }) => ({
          r,
          d2,
          d,
          m: (k - r + d) / 2,
          n: (k - r - d) / 2,
        }));
        const found = pairs.map(({ m, n }) => `$${pt(-m, -n)}$`).join(", ");
        const mn = pairs
          .map(({ r, m, n }) => `$r=${r}$이면 $m=${m}$, $n=${n}$`)
          .join("이고, ");
        return {
          branch: pairs.length > 1 ? "순서쌍이 여럿" : "순서쌍이 하나",
          slots: [v],
          answer: found,
          steps: [
            `$a$, $b$가 모두 양수이면 좌변은 양수이다. 한 수만 음수이면 $\\sqrt{a}\\sqrt{b}$는 $0$이 아닌 순허수이므로 좌변은 실수가 아니다. 우변은 음의 실수이므로 $a$, $b$는 모두 음수이다.`,
            `$a=-m$, $b=-n$이라 하면 $m$, $n$은 자연수이고 $m$은 $n$ 이상이다. $\\sqrt{a}\\sqrt{b}=-\\sqrt{mn}$이므로 주어진 등식은 $m+n+\\sqrt{mn}=${k}$이다.`,
            `$\\sqrt{mn}=${k}-(m+n)$은 정수이고 양수이므로 자연수이다. 이 값을 $r$라 하면 $m+n=${k}-r$, $mn=r^2$이다.`,
            [
              `$(m-n)^2=(m+n)^2-4mn=(${k}-r)^2-4r^2=(${k}-3r)(${k}+r)$이고 이 값은 $0$ 이상이므로 $r$는 $${top}$ 이하인 자연수이다.`,
              `$(m-n)^2$을 $r$의 식으로 나타냈다.`,
              `$m+n$이 $2r$ 이상이라는 것에서 범위를 구해도 된다.`,
              `$r$의 범위를 정하지 않고 몇 가지 값만 넣어 보았다.`,
            ],
            [
              `$r$가 $1$부터 $${top}$까지일 때 이 값은 차례로 ${list(rows.map((w) => w.d2))}이다. 이 가운데 어떤 정수의 제곱인 것은 ${pairs.map((w) => `$${w.d2}=${w.d}^2$`).join(", ")}뿐이다.`,
              `조건에 맞는 $r$의 값 가운데 하나를 찾았다.`,
              `$mn$이 제곱인 수가 되는 두 자연수를 하나씩 확인해도 된다.`,
              `값이 정수의 제곱이어야 한다는 조건을 쓰지 않았다.`,
            ],
            [
              `$m+n$과 $m-n$의 값에서 ${mn}이다. 이 값은 모두 $m+n+\\sqrt{mn}=${k}$를 만족한다.`,
              `한 경우의 두 수를 바르게 구했다.`,
              `합과 곱이 정해진 두 수를 찾아 구해도 된다.`,
              `두 수에 음의 부호를 붙이지 않고 답했다.`,
            ],
            `따라서 구하는 순서쌍은 ${found}이다.`,
          ],
        };
      },
      check([t]) {
        const v = int(t);
        const K = Math.abs(v);
        const hits = range(-K, K).flatMap((a) =>
          range(a, K)
            .filter(
              (b) =>
                a * b !== 0 &&
                close(gadd([a + b, 0], gmul(rn(a), rn(b))), [v, 0]),
            )
            .map((b) => [a, b] as const),
        );
        need(hits.length > 0);
        return res(
          hits.map(([a, b]) => `$(${a}, ${b})$`).join(", "),
          Math.floor(K / 3),
          hits.map(([a, b]) => (a - b) ** 2),
          hits.flatMap(([a, b]) => [eq("m", -a), eq("n", -b)]),
        );
      },
    }),
  ],
};
