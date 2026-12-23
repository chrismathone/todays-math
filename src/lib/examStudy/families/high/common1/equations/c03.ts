/** HC10203 켤레복소수의 성질. i의 거듭제곱의 규칙, 판별식, 근과 계수의 관계는 뒤 차시로 미룬다. */
import {
  E,
  coef,
  eq,
  int,
  isNil,
  minus,
  n,
  need,
  only,
  plus,
  put,
  range,
  rat,
  res,
  same,
  scale,
  solve,
  times as mulSum,
  val,
  type Sum,
} from "../../check";
import { P, sgn, wrap } from "../../mp";
import { spec, type HighLessonSpecs } from "../../spec";
import { boxed, list, near, pt } from "../kit";
import { C, bothRoots, conj, div, im, mul, re, show } from "./check";
import {
  cnum,
  either,
  elim,
  factored,
  flip,
  nearz,
  product,
  quad,
  quotient,
  ratio,
  size,
  zadd,
  zmul,
  zp,
  zsub,
  zt,
  type Z,
} from "./kit";

const EQUAL = "h1-02-01-c1";
const PARTS = "h1-02-01-c3";
const KINDS = "h1-02-01-c4";
const DIVIDE = "h1-02-02-c1";
const ADD = "h1-02-02-c2";
const MULTIPLY = "h1-02-02-c3";
const LAWS = "h1-02-02-c4";
const SYSTEM = "m2-03-02-c3";
const SOLVE2 = "m3-03-01-c5";
const ROOT2 = "m3-03-01-c7";
const VARIANT = "m3-02-01-c9";
const COMMON = "m3-02-02-c3";

const B = "\\overline{z}";
const W = "\\overline{w}";
const X = P.v("x");
const Y = P.v("y");
const row = (a: number, b: number, c: number) =>
  X.times(a).plus(Y.times(b)).minus(c);
const real = (v: number): Z => [v, 0];
const kindOf = (z: Z) => (z[1] ? (z[0] ? "둘 다 있음" : "순허수") : "실수");
/** 문자가 든 켤레복소수 문제를 두 부분으로 푸는 미지수 */
const UNKNOWN = "x+yi";
const norm = (z: Sum) => mul(z, conj(z));
const solveXY = (z: Sum) =>
  solve([re(z), im(z)], ["x", "y"]).map((v) => int(rat(v)));
const zi = (a: number, b: number): Sum => plus(n(a), mulSum(n(b), E("i")));
/** 두 정수의 제곱의 합이 v인 쌍 */
const lattice = (v: number) => {
  const r = Math.floor(Math.sqrt(v));
  return range(-r, r).flatMap((a) =>
    range(-r, r)
      .filter((b) => a * a + b * b === v)
      .map((b) => [a, b] as const),
  );
};
const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);

/** 두 복소수에 대한 명제. 저작한 참 · 거짓은 검산에서 작은 정수를 모두 넣어 따로 확인한다. */
type Claim = readonly [text: string, ok: boolean, why: string, slip: string];
const claims = {
  zero: [
    `$z${B}=0$이면 $z=0$이다.`,
    true,
    `두 실수 $a$, $b$에 대하여 $z=a+bi$라 하면 $z${B}=a^2+b^2$이다. 실수의 제곱은 음수가 아니므로 이 값이 $0$이면 $a=b=0$이다.`,
    "두 실수의 제곱의 합이 $0$이 되는 경우를 잘못 판단했다.",
  ],
  sumZero: [
    `$z+${B}=0$이면 $z$는 순허수이다.`,
    false,
    `$z+${B}=0$이면 $z$의 실수부분은 $0$이다. 그러나 $z=0$일 때에도 $z+${B}=0$이고, $0$은 순허수가 아니다.`,
    "$z=0$인 경우를 빠뜨렸다.",
  ],
  difference: [
    `$z-${B}$는 순허수이다.`,
    false,
    `$z$의 허수부분을 $b$라 하면 $z-${B}=2bi$이다. $z$가 실수이면 이 값은 $0$이므로 순허수가 아니다.`,
    "$z$가 실수인 경우를 빠뜨렸다.",
  ],
  squares: [
    `$z^2+(${B})^2$은 실수이다.`,
    true,
    `$z^2+(${B})^2=(z+${B})^2-2z${B}$이다. $z+${B}$와 $z${B}$가 모두 실수이므로 이 값도 실수이다.`,
    "제곱의 합을 켤레복소수의 합과 곱으로 고치지 않았다.",
  ],
  sameSquare: [
    `$z^2=(${B})^2$이면 $z$는 실수이다.`,
    false,
    `$z=i$이면 $${B}=-i$이고 $z^2=(${B})^2=-1$이다. 그러나 $i$는 실수가 아니다.`,
    "$z$가 순허수인 경우를 빠뜨렸다.",
  ],
  mixed: [
    `$z${W}+${B}w$는 실수이다.`,
    true,
    `$z${W}$의 켤레복소수는 $${B}w$이다. 따라서 이 식은 서로 켤레인 두 복소수의 합이므로 실수이다.`,
    "두 항이 서로 켤레인 것을 알아보지 못했다.",
  ],
  realSum: [
    `$z+w$가 실수이면 $w=${B}$이다.`,
    false,
    `$z=1+i$, $w=2-i$이면 $z+w=3$은 실수이다. 그러나 $${B}=1-i$는 $w$와 다르다.`,
    "실수부분이 서로 다를 수 있음을 빠뜨렸다.",
  ],
  realBoth: [
    `$z+w$와 $zw$가 모두 실수이면 $w=${B}$이다.`,
    false,
    `$z=1$, $w=2$이면 $z+w$와 $zw$는 모두 실수이다. 그러나 $${B}=1$은 $w$와 다르다.`,
    "두 수가 모두 실수인 경우를 빠뜨렸다.",
  ],
  self: [
    `$${B}=z$이면 $z$는 실수이다.`,
    true,
    `$z$의 허수부분을 $b$라 하면 $${B}=z$에서 $-b=b$이다. 따라서 $b=0$이고 $z$는 실수이다.`,
    "허수부분이 $0$이 되는 것을 확인하지 않았다.",
  ],
  pairReal: [
    `$w=${B}$이면 $z+w$와 $zw$는 모두 실수이다.`,
    true,
    `두 실수 $a$, $b$에 대하여 $z=a+bi$라 하면 $w=a-bi$이다. 이때 $z+w=2a$, $zw=a^2+b^2$으로 모두 실수이다.`,
    "서로 켤레인 두 복소수의 합과 곱을 잘못 계산했다.",
  ],
  positive: [
    `$z${B}$는 양의 실수이다.`,
    false,
    `$z=0$이면 $z${B}=0$이다. $0$은 양의 실수가 아니다.`,
    "$z=0$인 경우를 빠뜨렸다.",
  ],
  productZero: [
    `$zw=0$이면 $${B}=0$ 또는 $${W}=0$이다.`,
    true,
    `$zw=0$이면 $z=0$ 또는 $w=0$이다. $0$의 켤레복소수는 $0$이므로 $${B}=0$ 또는 $${W}=0$이다.`,
    "$0$의 켤레복소수를 잘못 생각했다.",
  ],
} satisfies Record<string, Claim>;
type ClaimKey = keyof typeof claims;
const boxes: readonly (readonly [ClaimKey, ClaimKey, ClaimKey])[] = [
  ["zero", "difference", "squares"],
  ["sumZero", "self", "mixed"],
  ["pairReal", "realSum", "positive"],
  ["sameSquare", "productZero", "realBoth"],
  ["self", "squares", "pairReal"],
];
/** 검산: 명제마다 두 정수 a+bi, c+di를 넣어 반례를 찾는다. 저작한 참 · 거짓을 쓰지 않는다. */
const holds: Record<
  ClaimKey,
  (a: number, b: number, c: number, d: number) => boolean
> = {
  zero: (a, b) => a * a + b * b !== 0 || (a === 0 && b === 0),
  sumZero: (a, b) => a + a !== 0 || (a === 0 && b !== 0),
  difference: (_, b) => b - -b !== 0,
  squares: (a, b) => 2 * a * b + 2 * a * -b === 0,
  sameSquare: (a, b) => 2 * a * b !== -2 * a * b || b === 0,
  mixed: (a, b, c, d) => a * -d + b * c + (a * d + -b * c) === 0,
  realSum: (a, b, c, d) => b + d !== 0 || (c === a && d === -b),
  realBoth: (a, b, c, d) =>
    b + d !== 0 || a * d + b * c !== 0 || (c === a && d === -b),
  self: (_, b) => -b !== b || b === 0,
  pairReal: (a, b, c, d) =>
    c !== a || d !== -b || (b + d === 0 && a * d + b * c === 0),
  positive: (a, b) => a * a + b * b > 0,
  productZero: (a, b, c, d) =>
    a * c - b * d !== 0 ||
    a * d + b * c !== 0 ||
    (a === 0 && -b === 0) ||
    (c === 0 && -d === 0),
};

export const c03: HighLessonSpecs = {
  lesson: "HC10203",
  specs: [
    /* ── 기본 ── */
    spec({
      key: "combination-with-conjugate",
      format: "객관식",
      difficulty: "기본",
      title: "복소수와 그 켤레복소수의 실수배의 합",
      ability: "calculation",
      plan: "허수부분의 부호만 바꾸어 켤레복소수를 쓰고 두 부분을 따로 계산한다.",
      why: "실수부분은 그대로 두고 허수부분의 부호만 바꾸어 계산해야 한다.",
      concepts: [2],
      pre: [ADD, PARTS],
      prompt: `복소수 $z=@$에 대하여 $@z@${B}$의 값은?`,
      args: [
        [[3, -2], 2, 3],
        [[4, 1], 1, -2],
        [[-1, 2], 3, -2],
        [[2, 3], 5, -3],
        [[-2, -3], 1, 4],
      ] as [z: Z, u: number, v: number][],
      make(z: Z, u: number, v: number) {
        const c = flip(z);
        const [A, D] = [zmul(real(u), z), zmul(real(v), c)];
        const r = zadd(A, D);
        return {
          branch: v > 0 ? "켤레복소수의 배수를 더함" : "켤레복소수의 배수를 뺌",
          slots: [zt(z), u, sgn(v)],
          answer: `$${zt(r)}$`,
          steps: [
            `켤레복소수는 허수부분의 부호만 바꾼 수이므로 $${B}=${zt(c)}$이다.`,
            `앞에 있는 실수를 두 부분에 모두 곱하면 $${u}z=${zt(A)}$, $${v}${B}=${zt(D)}$이다.`,
            `따라서 $${u}z${sgn(v)}${B}=(${zt(A)})+(${zt(D)})=${zt(r)}$이다.`,
          ],
          wrong: [
            [
              zt(zmul(real(u + v), z)),
              "켤레복소수로 바꾸지 않고 $z$를 그대로 넣었다.",
            ],
            [zt(flip(r)), "$z$와 켤레복소수를 서로 바꾸어 넣었다."],
            [zt(zsub(A, D)), "켤레복소수에 곱한 수의 부호를 틀렸다."],
            ...nearz(r, "두 부분을 더할 때 계산을 잘못했다."),
          ],
        };
      },
      check([t, u, v]) {
        const z = C(t);
        return res(
          plus(scale(z, int(u)), scale(conj(z), int(v))),
          eq(B, conj(z)),
        );
      },
    }),
    spec({
      key: "sum-and-product-of-conjugates",
      format: "객관식",
      difficulty: "기본",
      title: "켤레복소수와의 곱에 합의 배수를 더한 값",
      ability: "calculation",
      plan: "서로 켤레인 두 수의 합과 곱이 실수임을 이용하여 두 값을 따로 구해 넣는다.",
      why: "곱에서 허수부분의 제곱이 더해지는 것과 합에서 실수부분이 두 배가 되는 것을 구별해야 한다.",
      concepts: [4],
      pre: [MULTIPLY, "m3-02-01-c5"],
      prompt: `복소수 $z=@$와 그 켤레복소수 $${B}$에 대하여 $z${B}@(z+${B})$의 값은?`,
      args: [
        [[3, -2], 2],
        [[-2, 5], 3],
        [[4, 1], -1],
        [[1, 3], -4],
        [[-3, -1], 5],
      ] as [z: Z, v: number][],
      make(z: Z, v: number) {
        const [a, b] = z;
        const N = size(z);
        const r = N + 2 * a * v;
        return {
          branch: a > 0 ? "두 수의 합이 양수" : "두 수의 합이 음수",
          slots: [zt(z), sgn(v)],
          answer: `$${r}$`,
          steps: [
            `$${B}=${zt(flip(z))}$이므로 두 수의 합은 $z+${B}=${2 * a}$이다.`,
            `두 수의 곱은 $z${B}=${wrap(a)}^2+${wrap(b)}^2=${N}$이다. 허수부분끼리의 곱에서 $i^2=-1$이므로 두 제곱을 더하게 된다.`,
            `따라서 구하는 값은 $${N}${v < 0 ? "-" : "+"}${Math.abs(v) === 1 ? wrap(2 * a) : `${Math.abs(v)}\\times ${wrap(2 * a)}`}=${r}$이다.`,
          ],
          wrong: [
            [
              a * a - b * b + 2 * a * v,
              "두 수의 곱에서 허수부분의 제곱을 뺐다.",
            ],
            [N - 2 * a * v, "합에 곱한 수의 부호를 틀렸다."],
            [N + a * v, "두 수의 합을 실수부분 하나로만 썼다."],
            [N + 2 * b * v, "두 수의 합을 허수부분으로 계산했다."],
            ...near(r, "마지막 계산을 잘못했다."),
          ],
        };
      },
      check([t, v]) {
        const z = C(t);
        const s = plus(z, conj(z));
        return res(
          plus(norm(z), scale(s, int(v))),
          eq(B, conj(z)),
          eq(`z+${B}`, s),
          eq(`z${B}`, norm(z)),
        );
      },
    }),
    spec({
      key: "conjugate-of-quotient",
      format: "단답형",
      difficulty: "기본",
      title: "분수로 주어진 복소수의 켤레복소수",
      ability: "calculation",
      plan: "분모를 실수로 고쳐 두 부분을 드러낸 뒤 허수부분의 부호를 바꾼다.",
      why: "분수 꼴에서는 허수부분이 드러나지 않으므로 먼저 두 부분으로 정리해야 한다.",
      concepts: [2],
      pre: [DIVIDE],
      prompt: `복소수 $z=\\dfrac{@}{@}$의 켤레복소수 $${B}$를 구하시오.`,
      args: [
        [
          [2, 1],
          [1, 3],
        ],
        [
          [3, -4],
          [2, -1],
        ],
        [
          [-1, 2],
          [0, 3],
        ],
        [
          [1, -5],
          [3, 1],
        ],
        [
          [4, 3],
          [0, -2],
        ],
      ] as [q: Z, w: Z][],
      make(q: Z, w: Z) {
        const top = zmul(q, w);
        return {
          branch: w[0] ? "분모에 두 부분이 모두 있음" : "분모가 순허수",
          slots: [zt(top), zt(w)],
          answer: `$${zt(flip(q))}$`,
          steps: [
            `분모를 실수로 고치면 $z=${quotient(top, w)}$이다.`,
            `허수부분의 부호만 바꾸면 $${B}=${zt(flip(q))}$이다.`,
            `분모와 분자를 각각 켤레복소수로 바꾸어 계산해도 $${quotient(flip(top), flip(w))}$로 결과가 같다.`,
          ],
        };
      },
      check([a, b]) {
        const z = div(C(a), C(b));
        return res(conj(z), eq("z", z));
      },
    }),
    spec({
      key: "number-from-sum-and-difference",
      format: "단답형",
      difficulty: "기본",
      title: "켤레복소수와의 합과 차로 정하는 복소수",
      ability: "understanding",
      plan: "두 등식을 변끼리 더하여 켤레복소수를 없앤다.",
      why: "합에는 실수부분, 차에는 허수부분만 두 배로 남는 것을 읽어야 한다.",
      concepts: [2, 4],
      pre: [ADD, "m2-03-02-c1"],
      prompt: `복소수 $z$에 대하여 $z+${B}=@$, $z-${B}=@$일 때, $z$를 구하시오.`,
      args: [[[3, 2]], [[-4, 1]], [[5, -3]], [[-2, -6]], [[1, 7]]] as [z: Z][],
      make(z: Z) {
        const [a, b] = z;
        return {
          branch: b > 0 ? "허수부분이 양수" : "허수부분이 음수",
          slots: [2 * a, cnum(0, 2 * b)],
          answer: `$${zt(z)}$`,
          steps: [
            `두 등식을 변끼리 더하면 $${B}$가 없어지고 $2z=${cnum(2 * a, 2 * b)}$이다.`,
            `양변을 $2$로 나누면 $z=${zt(z)}$이다.`,
            `이때 $${B}=${zt(flip(z))}$이므로 $z+${B}=${2 * a}$, $z-${B}=${cnum(0, 2 * b)}$로 두 등식이 모두 성립한다.`,
          ],
        };
      },
      check([s, d]) {
        const two = plus(C(s), C(d));
        const z = div(two, n(2));
        need(same(plus(z, conj(z)), C(s)) && same(minus(z, conj(z)), C(d)));
        return res(z, eq("2z", two), eq(B, conj(z)));
      },
    }),
    spec({
      key: "real-sum-real-product-shown",
      format: "서술형",
      difficulty: "기본",
      title: "켤레복소수와의 합, 곱, 차의 종류",
      ability: "understanding",
      plan: "켤레복소수를 쓰고 합, 곱, 차를 계산하여 허수부분이 남는지 살핀다.",
      why: "세 계산에서 허수부분이 없어지는 경우와 남는 경우를 설명해야 한다.",
      concepts: [2, 4],
      pre: [KINDS, MULTIPLY],
      prompt: `복소수 $z=@$의 켤레복소수 $${B}$를 구하시오. 또 $z+${B}$, $z${B}$, $z-${B}$를 각각 계산하고, 그 결과가 실수인지 순허수인지 서술하시오.`,
      args: [[[3, 2]], [[-1, 4]], [[2, -5]], [[-4, -3]], [[6, 1]]] as [z: Z][],
      make(z: Z) {
        const [a, b] = z;
        const c = flip(z);
        const N = size(z);
        return {
          branch: b > 0 ? "허수부분이 양수" : "허수부분이 음수",
          slots: [zt(z)],
          answer: `$${B}=${zt(c)}$, $z+${B}=${2 * a}$, $z${B}=${N}$, $z-${B}=${cnum(0, 2 * b)}$`,
          steps: [
            [
              `켤레복소수는 허수부분의 부호만 바꾼 수이므로 $${B}=${zt(c)}$이다.`,
              `실수부분을 그대로 두었다.`,
              `$z$의 두 부분을 따로 쓴 뒤 허수부분에 $-1$을 곱해도 된다.`,
              `실수부분의 부호까지 바꾸었다.`,
            ],
            [
              `$z+${B}=(${zt(z)})+(${zt(c)})=${2 * a}$이다. 허수부분의 합이 $0$이 되므로 이 값은 실수이다.`,
              `두 허수부분의 합이 $0$임을 보였다.`,
              `실수부분의 두 배라고 설명해도 된다.`,
              `허수부분을 더하지 않고 뺐다.`,
            ],
            [
              `$z${B}=${product(z, c)}$이다. $i$가 있는 두 항의 합이 $0$이 되므로 이 값도 실수이다.`,
              `두 수의 곱을 바르게 전개했다.`,
              `합과 차의 곱을 구하는 곱셈 공식을 써도 된다.`,
              `$i^2$을 $-1$로 바꾸지 않았다.`,
            ],
            [
              `$z-${B}=(${zt(z)})-(${zt(c)})=${cnum(0, 2 * b)}$이다. 실수부분의 차가 $0$이고 허수부분이 $0$이 아니므로 이 값은 순허수이다.`,
              `두 실수부분의 차가 $0$임을 보였다.`,
              `허수부분의 두 배에 $i$를 곱한 수라고 설명해도 된다.`,
              `빼는 수의 허수부분의 부호를 바꾸지 않았다.`,
            ],
            `그러므로 $z+${B}$와 $z${B}$는 실수이고, $z-${B}$는 순허수이다.`,
          ],
        };
      },
      check([t]) {
        const z = C(t);
        const c = conj(z);
        need(!isNil(im(z)));
        const [s, m, d] = [plus(z, c), norm(z), minus(z, c)];
        return res(
          `$${B}=${show(c)}$, $z+${B}=${show(s)}$, $z${B}=${show(m)}$, $z-${B}=${show(d)}$`,
          eq(B, c),
          eq(`z+${B}`, s),
          eq(`z${B}`, m),
          eq(`z-${B}`, d),
        );
      },
    }),
    spec({
      key: "conjugate-of-sum-and-product",
      format: "서술형",
      difficulty: "기본",
      title: "합과 곱의 켤레복소수",
      ability: "reasoning",
      plan: "먼저 계산한 뒤 켤레를 구한 값과 켤레를 구한 뒤 계산한 값을 나란히 견준다.",
      why: "계산의 차례를 바꾸어도 결과가 같다는 성질을 두 가지 계산에서 모두 확인해야 한다.",
      concepts: [1],
      pre: [ADD, MULTIPLY],
      prompt: `두 복소수 $z=@$, $w=@$에 대하여 $\\overline{z+w}$와 $${B}+${W}$가 같고, $\\overline{zw}$와 $${B}\\times ${W}$가 같음을 각각 계산하여 보이시오.`,
      args: [
        [
          [2, 3],
          [1, -1],
        ],
        [
          [4, -1],
          [-2, 1],
        ],
        [
          [-1, 2],
          [3, 2],
        ],
        [
          [3, 5],
          [2, -5],
        ],
        [
          [1, -4],
          [-3, -2],
        ],
      ] as [z: Z, w: Z][],
      make(z: Z, w: Z) {
        const [s, m] = [zadd(z, w), zmul(z, w)];
        const [a, b] = [flip(z), flip(w)];
        return {
          branch: s[1] ? "합이 허수" : "합이 실수",
          slots: [zt(z), zt(w)],
          answer: `$\\overline{z+w}=${B}+${W}=${zt(flip(s))}$, $\\overline{zw}=${B}\\times ${W}=${zt(flip(m))}$`,
          steps: [
            `두 수의 켤레복소수는 $${B}=${zt(a)}$, $${W}=${zt(b)}$이다.`,
            [
              `$z+w=${zt(s)}$이므로 $\\overline{z+w}=${zt(flip(s))}$이다.${s[1] ? "" : " 실수의 켤레복소수는 자기 자신이다."}`,
              `두 수의 합을 바르게 구했다.`,
              `합의 허수부분에 $-1$을 곱해도 된다.`,
              `합을 구한 뒤 허수부분의 부호를 바꾸지 않았다.`,
            ],
            [
              `$${B}+${W}=(${zt(a)})+(${zt(b)})=${zt(flip(s))}$이다.`,
              `두 켤레복소수를 바르게 썼다.`,
              `실수부분과 허수부분을 따로 더해도 된다.`,
              `한 수만 켤레복소수로 바꾸었다.`,
            ],
            [
              `$zw=${product(z, w)}$이므로 $\\overline{zw}=${zt(flip(m))}$이다.`,
              `두 수의 곱을 바르게 구했다.`,
              `곱의 두 부분을 구하는 식에 바로 넣어도 된다.`,
              `$i^2$을 $1$로 계산하였다.`,
            ],
            [
              `$${B}\\times ${W}=${product(a, b)}$이다.`,
              `두 켤레복소수의 곱을 바르게 전개했다.`,
              `분배법칙으로 한 항씩 곱해도 된다.`,
              `허수부분끼리의 곱의 부호를 틀렸다.`,
            ],
            `따라서 두 경우 모두 켤레복소수를 먼저 구하든 나중에 구하든 결과가 같다.`,
          ],
        };
      },
      check([a, b]) {
        const [z, w] = [C(a), C(b)];
        const [s, m] = [plus(conj(z), conj(w)), mul(conj(z), conj(w))];
        return res(
          `$\\overline{z+w}=${B}+${W}=${show(s)}$, $\\overline{zw}=${B}\\times ${W}=${show(m)}$`,
          eq("\\overline{z+w}", conj(plus(z, w))),
          eq(`${B}+${W}`, s),
          eq("\\overline{zw}", conj(mul(z, w))),
          eq(`${B}\\times ${W}`, m),
        );
      },
    }),

    /* ── 응용 ── */
    spec({
      key: "linear-equation-with-conjugate",
      format: "객관식",
      difficulty: "응용",
      title: "켤레복소수가 있는 일차 등식",
      ability: "problem_solving",
      plan: "구하는 수를 두 실수로 놓아 켤레복소수까지 나타내고 두 부분을 견준다.",
      why: "켤레복소수는 복소수의 식만으로 없앨 수 없어 두 실수를 미지수로 삼아야 한다.",
      concepts: [2],
      pre: [EQUAL, SYSTEM],
      prompt: `복소수 $z$가 $(@)z@${B}=@$를 만족할 때, $z$의 실수부분과 허수부분의 합은?`,
      args: [
        [[1, 1], 2, [3, 1]],
        [[2, 1], 2, [1, -2]],
        [[3, -1], -2, [2, 3]],
        [[2, 3], -2, [-1, 4]],
        [[1, -2], 3, [4, -1]],
      ] as [p: Z, q: number, z: Z][],
      make(p: Z, q: number, z: Z) {
        const r = zadd(zmul(p, z), zmul(real(q), flip(z)));
        const [f, g] = [
          [p[0] + q, -p[1]],
          [p[1], p[0] - q],
        ];
        const [F, G] = [row(f[0], f[1], r[0]), row(g[0], g[1], r[1])];
        const one = f.includes(0) || g.includes(0);
        const v = z[0] + z[1];
        return {
          branch: one ? "한 등식에 문자가 하나뿐임" : "두 등식에서 문자를 없앰",
          slots: [zt(p), sgn(q), zt(r)],
          answer: `$${v}$`,
          steps: [
            `두 실수 $x$, $y$에 대하여 $z=x+yi$라 하면 $${B}=x-yi$이다.`,
            `좌변에 넣어 정리하면 실수부분은 $${row(f[0], f[1], 0).tex}$, 허수부분은 $${row(g[0], g[1], 0).tex}$이다.`,
            `$x$, $y$가 실수이므로 두 부분을 각각 견주면 $${row(f[0], f[1], 0).tex}=${r[0]}$, $${row(g[0], g[1], 0).tex}=${r[1]}$이다.`,
            `${elim(F, G)}이다.`,
            `따라서 $z=${zt(z)}$이고, 두 부분의 합은 $${z[0]}${sgn(z[1])}=${v}$이다.`,
          ],
          wrong: [
            [
              z[0] - z[1],
              "켤레복소수의 두 부분을 구하는 수의 두 부분으로 읽었다.",
            ],
            [-v, "이항할 때 부호를 바꾸지 않았다."],
            [z[0], "실수부분만 답으로 썼다."],
            [z[1], "허수부분만 답으로 썼다."],
            ...near(v, "연립방정식을 풀 때 계산을 잘못했다."),
          ],
        };
      },
      check([p, q, r]) {
        const z = E(UNKNOWN);
        const lhs = plus(mul(C(p), z), scale(conj(z), int(q)));
        const [x, y] = solveXY(minus(lhs, C(r)));
        return res(x + y, eq("x", x), eq("y", y), eq("z", zi(x, y)));
      },
    }),
    spec({
      key: "shifted-product-from-conjugates",
      format: "객관식",
      difficulty: "응용",
      title: "두 켤레복소수의 합과 곱으로 구하는 식의 값",
      ability: "calculation",
      plan: "합과 곱의 켤레를 구하여 처음 두 수의 합과 곱을 얻고 전개한 식에 넣는다.",
      why: "두 수를 따로 구하지 않고 켤레복소수의 성질로 합과 곱을 되돌려야 한다.",
      concepts: [1],
      pre: [LAWS, "m3-02-01-c6"],
      prompt: `두 복소수 $z$, $w$에 대하여 $${B}+${W}=@$, $${B}\\times ${W}=@$일 때, $(z@)(w@)$의 값은?`,
      args: [
        [[2, 1], [1, 3], 1],
        [[3, -2], [2, 1], -2],
        [[1, 1], [2, -3], 3],
        [[4, -1], [-1, -1], -1],
        [[-1, 2], [3, 2], 2],
      ] as [z: Z, w: Z, c: number][],
      make(z: Z, w: Z, c: number) {
        const [s, m] = [zadd(z, w), zmul(z, w)];
        const make = (m: Z, s: Z) =>
          zadd(zadd(m, zmul(real(c), s)), real(c * c));
        const r = make(m, s);
        const cs = zmul(real(c), s);
        return {
          branch: c > 0 ? "두 수에 양수를 더함" : "두 수에서 양수를 뺌",
          slots: [zt(flip(s)), zt(flip(m)), sgn(c), sgn(c)],
          answer: `$${zt(r)}$`,
          steps: [
            `켤레복소수의 켤레복소수는 처음의 수이다. 또 $${B}+${W}=\\overline{z+w}$, $${B}\\times ${W}=\\overline{zw}$이다.`,
            `따라서 두 값의 켤레복소수를 구하면 $z+w=${zt(s)}$, $zw=${zt(m)}$이다.`,
            `구하는 식을 전개하면 $(z${sgn(c)})(w${sgn(c)})=zw${sgn(c)}(z+w)+${c * c}$이다.`,
            `$${c === 1 ? "z+w" : `${c}(z+w)`}=${zt(cs)}$이므로 식의 값은 $(${zt(m)})+(${zt(cs)})+${c * c}=${zt(r)}$이다.`,
          ],
          wrong: [
            [
              zt(flip(r)),
              "주어진 두 값을 켤레복소수로 바꾸지 않고 그대로 넣었다.",
            ],
            [zt(make(flip(m), s)), "곱을 켤레복소수로 바꾸지 않았다."],
            [zt(make(m, flip(s))), "합을 켤레복소수로 바꾸지 않았다."],
            [zt(zsub(r, real(c * c))), "더한 수의 제곱을 빠뜨렸다."],
            ...nearz(r, "두 부분을 더할 때 계산을 잘못했다."),
          ],
        };
      },
      check([s, m, c, d]) {
        const [u, v] = [int(c), int(d)];
        need(u === v, "두 괄호의 수가 다릅니다.");
        const [S, M] = [conj(C(s)), conj(C(m))];
        return res(
          plus(plus(M, scale(S, u)), n(u * v)),
          eq("z+w", S),
          eq("zw", M),
        );
      },
    }),
    spec({
      key: "number-from-real-sum-and-product",
      format: "단답형",
      difficulty: "응용",
      title: "켤레복소수와의 합과 곱이 주어진 복소수",
      ability: "problem_solving",
      plan: "합에서 실수부분을 정하고 곱에서 허수부분의 제곱을 구한 뒤 부호 조건으로 고른다.",
      why: "곱만으로는 허수부분의 부호가 정해지지 않으므로 마지막 조건을 써야 한다.",
      concepts: [4],
      pre: [PARTS, ROOT2],
      prompt: [
        `허수부분이 양수인 복소수 $z$에 대하여 $z+${B}=@$, $z${B}=@$일 때, $z$를 구하시오.`,
        `허수부분이 음수인 복소수 $z$에 대하여 $z+${B}=@$, $z${B}=@$일 때, $z$를 구하시오.`,
      ],
      args: [
        [0, 2, 3],
        [1, 3, 1],
        [0, -4, 2],
        [1, -1, 5],
        [0, 5, 6],
      ] as [form: number, a: number, h: number][],
      make(form: number, a: number, h: number) {
        const z: Z = [a, form ? -h : h];
        const N = size(z);
        return {
          branch: form ? "음수인 허수부분을 고름" : "양수인 허수부분을 고름",
          form,
          slots: [2 * a, N],
          answer: `$${zt(z)}$`,
          steps: [
            `두 실수 $a$, $b$에 대하여 $z=a+bi$라 하면 $z+${B}=2a$이고 $z${B}=a^2+b^2$이다.`,
            `$2a=${2 * a}$에서 $a=${a}$이다. 이를 $a^2+b^2=${N}$에 넣으면 $b^2=${h * h}$이므로 ${either("b", [h, -h])}이다.`,
            `허수부분이 ${form ? "음수" : "양수"}이므로 $b=${z[1]}$이고, 구하는 수는 $z=${zt(z)}$이다.`,
          ],
        };
      },
      check([s, t], form) {
        const a = int(div(C(s), n(2)));
        const b = only(
          range(1, 40)
            .map((v) => (form ? -v : v))
            .filter((v) => a * a + v * v === int(t)),
        );
        return res(zi(a, b), eq("a", a), eq("b^2", b * b));
      },
    }),
    spec({
      key: "group-four-conjugate-terms",
      format: "단답형",
      difficulty: "응용",
      title: "켤레복소수가 섞인 네 항의 식",
      ability: "calculation",
      plan: "네 항을 두 괄호의 곱으로 묶고 한 괄호가 다른 괄호의 켤레임을 이용한다.",
      why: "항을 하나씩 계산하지 않고 공통인 인수로 묶어 서로 켤레인 두 수의 곱으로 고쳐야 한다.",
      concepts: [1, 4],
      pre: [COMMON, "m3-02-03-c4"],
      prompt: [
        `두 복소수 $z=@$, $w=@$에 대하여 $z${B}+z${W}+${B}w+w${W}$의 값을 구하시오.`,
        `두 복소수 $z=@$, $w=@$에 대하여 $z${B}-z${W}-${B}w+w${W}$의 값을 구하시오.`,
      ],
      args: [
        [0, [3, 1], [2, -4]],
        [1, [5, 2], [1, -3]],
        [0, [-2, 7], [6, -4]],
        [1, [1, -6], [4, 1]],
        [0, [4, 3], [-9, 2]],
      ] as [form: number, z: Z, w: Z][],
      make(form: number, z: Z, w: Z) {
        const s = form ? zsub(z, w) : zadd(z, w);
        const o = form ? "-" : "+";
        return {
          branch: form ? "두 수의 차로 묶음" : "두 수의 합으로 묶음",
          form,
          slots: [zt(z), zt(w)],
          answer: `$${size(s)}$`,
          steps: [
            `앞의 두 항과 뒤의 두 항을 묶으면 $z(${B}${o}${W})${o}w(${B}${o}${W})=(z${o}w)(${B}${o}${W})$이다.`,
            `$${B}${o}${W}=\\overline{z${o}w}$이므로 구하는 값은 $z${o}w$와 그 켤레복소수의 곱이다.`,
            `$z${o}w=(${zt(z)})${o}(${zt(w)})=${zt(s)}$이므로 식의 값은 $${zp(s)}${zp(flip(s))}=${wrap(s[0])}^2+${wrap(s[1])}^2=${size(s)}$이다.`,
          ],
        };
      },
      check([a, b], form) {
        const [z, w] = [C(a), C(b)];
        const k = form ? -1 : 1;
        const all = [
          mul(z, conj(z)),
          scale(mul(z, conj(w)), k),
          scale(mul(conj(z), w), k),
          mul(w, conj(w)),
        ].reduce((x, y) => plus(x, y));
        return res(all, eq(form ? "z-w" : "z+w", plus(z, scale(w, k))));
      },
    }),
    spec({
      key: "real-sum-of-conjugate-quotients",
      format: "서술형",
      difficulty: "응용",
      title: "켤레복소수로 나눈 두 몫의 합이 실수인 까닭",
      ability: "reasoning",
      plan: "두 분수를 통분하여 분모와 분자를 켤레복소수와의 합과 곱으로 나타낸다.",
      why: "특정한 수의 계산이 아니라 합과 곱이 실수라는 성질로 실수임을 보여야 한다.",
      concepts: [3, 4],
      pre: [DIVIDE, VARIANT],
      prompt: `$0$이 아닌 복소수 $z$에 대하여 $\\dfrac{${B}}{z}+\\dfrac{z}{${B}}$가 실수임을 보이고, $z=@$일 때 이 식의 값을 구하시오.`,
      args: [[[2, 1]], [[1, 3]], [[-3, 1]], [[2, -3]], [[1, -4]]] as [z: Z][],
      make(z: Z) {
        const [a, b] = z;
        const N = size(z);
        const top = 2 * (a * a - b * b);
        return {
          branch: top > 0 ? "식의 값이 양수" : "식의 값이 음수",
          slots: [zt(z)],
          answer: `$${ratio(top, N)}$`,
          steps: [
            `통분하면 $\\dfrac{${B}}{z}+\\dfrac{z}{${B}}=\\dfrac{z^2+(${B})^2}{z${B}}$이고, 곱셈 공식을 변형하면 $z^2+(${B})^2=(z+${B})^2-2z${B}$이다.`,
            `두 실수 $a$, $b$에 대하여 $z=a+bi$라 하면 $z+${B}=2a$,$z${B}=a^2+b^2$이므로 두 값은 모두 실수이다. $z$가 $0$이 아니면 분모 $z${B}$도 $0$이 아니다. 따라서 주어진 식은 실수를 $0$이 아닌 실수로 나눈 값이므로 실수이다.`,
            [
              `$z=${zt(z)}$이면 $${B}=${zt(flip(z))}$이므로 $z+${B}=${2 * a}$, $z${B}=${N}$이다.`,
              `합과 곱 가운데 하나를 바르게 구했다.`,
              `실수부분과 허수부분의 제곱을 이용하여 구해도 된다.`,
              `곱을 두 제곱의 차로 계산하였다.`,
            ],
            [
              `분자는 $z^2+(${B})^2=${wrap(2 * a)}^2-2\\times ${N}=${top}$이다.`,
              `곱셈 공식의 변형에 두 값을 바르게 넣었다.`,
              `$z^2$과 $(${B})^2$을 직접 계산하여 더해도 된다.`,
              `두 배한 곱을 빼지 않았다.`,
            ],
            [
              `따라서 식의 값은 $\\dfrac{${top}}{${N}}${top > 0 && gcd(top, N) === 1 ? "" : `=${ratio(top, N)}`}$이다.`,
              `분모와 분자를 바르게 넣었다.`,
              `두 분수를 각각 계산하여 더해도 된다.`,
              `분모와 분자를 바꾸어 썼다.`,
            ],
          ],
        };
      },
      check([t]) {
        const z = C(t);
        const c = conj(z);
        const top = plus(mul(z, z), mul(c, c));
        const v = plus(div(c, z), div(z, c));
        need(isNil(im(v)));
        return res(
          v,
          [eq(B, c), eq(`z+${B}`, plus(z, c)), eq(`z${B}`, norm(z))],
          eq(`z^2+(${B})^2`, top),
          v,
        );
      },
    }),
    spec({
      key: "real-or-pure-by-conjugate",
      format: "서술형",
      difficulty: "응용",
      title: "켤레복소수의 조건으로 판별하는 복소수",
      ability: "understanding",
      plan: "켤레복소수와의 합이나 차가 0이라는 조건을 한 부분이 0이라는 조건으로 바꾼다.",
      why: "조건을 두 부분에 대한 식으로 옮기고 0이 되는 값을 빼야 한다.",
      concepts: [3],
      pre: [KINDS, SOLVE2],
      prompt: [
        `실수 $x$에 대하여 $0$이 아닌 복소수 $z=(@)+(@)i$가 $z+${B}=0$을 만족한다. $x$의 값을 모두 구하고, 그 과정을 서술하시오.`,
        `실수 $x$에 대하여 $0$이 아닌 복소수 $z=(@)+(@)i$가 $z-${B}=0$을 만족한다. $x$의 값을 모두 구하고, 그 과정을 서술하시오.`,
      ],
      args: [
        [0, [2, 3], [3, -1]],
        [1, [1, -4], [1, 5]],
        [0, [-2, 4], [1, 3]],
        [1, [2, 6], [-3, 2]],
        [0, [5, -1], [-1, 2]],
      ] as [
        form: number,
        r: readonly [number, number],
        s: readonly [number, number],
      ][],
      make(
        form: number,
        r: readonly [number, number],
        s: readonly [number, number],
      ) {
        const [A, D] = [quad(...r), quad(...s)];
        const [zero, other] = form ? [s, r] : [r, s];
        const [Q, O] = form ? [D, A] : [A, D];
        const kept = zero.filter((v) => !other.includes(v));
        const lost = zero.filter((v) => other.includes(v));
        const [zn, on] = form ? ["허수", "실수"] : ["실수", "허수"];
        const order = [...kept].sort((a, b) => a - b);
        return {
          branch: lost.length ? "0이 되는 값을 뺌" : "두 값이 모두 맞음",
          form,
          slots: [A.tex, D.tex],
          answer: order.map((v) => `$x=${v}$`).join(" 또는 "),
          steps: [
            `$x$가 실수이므로 $z$의 실수부분은 $${A.tex}$, 허수부분은 $${D.tex}$이다.`,
            [
              form
                ? `$z-${B}$는 허수부분의 두 배에 $i$를 곱한 수이므로 $z-${B}=0$이면 $${D.tex}=0$이다.`
                : `$z+${B}$는 실수부분의 두 배이므로 $z+${B}=0$이면 $${A.tex}=0$이다.`,
              `${zn}부분이 $0$이라는 조건을 얻었다.`,
              `$z$와 $${B}$의 두 부분을 각각 쓴 뒤 계산해도 된다.`,
              `두 부분이 모두 $0$이라고 하였다.`,
            ],
            [
              `$${Q.tex}=${factored(...zero)}=0$이므로 ${either("x", zero)}이다.`,
              `이차식을 바르게 인수분해했다.`,
              `근의 공식을 써서 구해도 된다.`,
              `인수분해한 식에서 근의 부호를 반대로 썼다.`,
            ],
            [
              zero
                .map((v) => {
                  const o = (v - other[0]) * (v - other[1]);
                  return `$x=${v}$이면 $${O.tex}=${o}$`;
                })
                .join("이고, ") + "이다.",
              `한 값에서 ${on}부분을 바르게 구했다.`,
              `${on}부분을 인수분해하여 $0$이 되는 값을 견주어도 된다.`,
              `${on}부분을 확인하지 않았다.`,
            ],
            lost.length
              ? `$x=${lost[0]}$이면 $z=0$이 되어 조건에 맞지 않는다. 따라서 구하는 값은 $x=${kept[0]}$이다.`
              : `두 값에서 모두 ${on}부분이 $0$이 아니므로 $z$는 $0$이 아니다. 따라서 구하는 값은 ${either("x", order)}이다.`,
          ],
        };
      },
      check([a, b], form) {
        const z = plus(E(a), mulSum(E(b), E("i")));
        const c = scale(conj(z), form ? -1 : 1);
        const cond = plus(z, c);
        const half = scale(form ? im(cond) : re(cond), 1);
        need(isNil(form ? re(cond) : im(cond)));
        const Q = mulSum(half, n(1, 2));
        const zero = bothRoots(Q);
        const O = form ? re(z) : im(z);
        const hits = zero.filter((v) => !isNil(put(z, "x", v)));
        need(hits.length > 0);
        return res(
          hits.map((v) => `$x=${v}$`).join(" 또는 "),
          [Q],
          zero.map((v) => eq("x", v)),
          zero.map((v) => put(O, "x", v)),
        );
      },
    }),

    /* ── 심화하 ── */
    spec({
      key: "judge-conjugate-claims",
      format: "객관식",
      difficulty: "심화하",
      title: "켤레복소수에 대한 명제의 참과 거짓",
      ability: "reasoning",
      plan: "참인 것은 두 부분이나 켤레복소수의 성질로 보이고 거짓인 것은 반례를 찾는다.",
      why: "0이나 실수, 순허수와 같은 특별한 경우까지 살펴야 옳고 그름을 가를 수 있다.",
      concepts: [1, 3],
      pre: [KINDS, LAWS],
      prompt: boxes.map(
        (keys) =>
          `두 복소수 $z$, $w$에 대하여 <보기>에서 옳은 것만을 있는 대로 고른 것은?\n\n<보기>\n${keys.map((k, i) => `${"ㄱㄴㄷ"[i]}. ${claims[k][0]}`).join("\n")}`,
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
            ? "성질로 모두 보임"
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
        const r = range(-3, 3);
        const ok = boxes[form].map((k) =>
          r.every((a) =>
            r.every((b) =>
              r.every((c) => r.every((d) => holds[k](a, b, c, d))),
            ),
          ),
        );
        return res(["ㄱ", "ㄴ", "ㄷ"].filter((_, i) => ok[i]).join(", "));
      },
    }),
    spec({
      key: "reciprocal-sum-with-equal-products",
      format: "객관식",
      difficulty: "심화하",
      title: "켤레복소수와의 곱이 같은 두 수의 역수의 합",
      ability: "problem_solving",
      plan: "켤레복소수와의 곱이 일정하다는 조건으로 역수를 켤레복소수로 바꾼다.",
      why: "두 수를 구하지 않고 분수를 켤레복소수로 바꾸는 관계를 스스로 찾아야 한다.",
      concepts: [1, 4],
      pre: [DIVIDE, LAWS],
      prompt: `두 복소수 $z$, $w$가 $z${B}=@$, $w${W}=@$, $z+w=@$를 만족할 때, $\\dfrac{@}{z}+\\dfrac{@}{w}$의 값은?`,
      args: [
        [[3, 1], 5, 1],
        [[1, -2], 2, 3],
        [[4, 2], 10, 2],
        [[2, -3], 5, 1],
        [[-1, 3], 3, 2],
      ] as [s: Z, N: number, k: number][],
      make(s: Z, N: number, k: number) {
        const c = flip(s);
        const r = zmul(real(k), c);
        return {
          branch:
            k === 1
              ? "바로 켤레복소수의 합이 됨"
              : "켤레복소수의 합의 배수가 됨",
          slots: [N, N, zt(s), k * N, k * N],
          answer: `$${zt(r)}$`,
          steps: [
            `$z${B}=${N}$이므로 $z$는 $0$이 아니고, 양변을 $z$로 나누면 $\\dfrac{${N}}{z}=${B}$이다. 같은 방법으로 $\\dfrac{${N}}{w}=${W}$이다.`,
            `켤레복소수의 성질에서 $${B}+${W}=\\overline{z+w}=${zt(c)}$이다.`,
            k === 1
              ? `따라서 $\\dfrac{${N}}{z}+\\dfrac{${N}}{w}=${B}+${W}=${zt(c)}$이다.`
              : `$${k * N}=${k}\\times ${N}$이므로 $\\dfrac{${k * N}}{z}+\\dfrac{${k * N}}{w}=${k}(${B}+${W})=${zt(r)}$이다.`,
          ],
          wrong: [
            [
              zt(zmul(real(k), s)),
              "켤레복소수의 합을 처음 두 수의 합으로 썼다.",
            ],
            [
              zt(zmul(real(k * N), c)),
              "분자의 수를 나누지 않고 그대로 곱했다.",
            ],
            [zt(zmul(real(-1), r)), "역수를 구할 때 부호를 바꾸었다."],
            [zt(zmul(real(k + 1), c)), "두 분수에 곱해진 수를 잘못 구했다."],
            ...nearz(r, "두 부분에 수를 곱할 때 계산을 잘못했다."),
          ],
        };
      },
      check([N, N2, s, a, b]) {
        const [v, S] = [int(N), C(s)];
        need(int(N2) === v && a === b, "두 조건의 수가 다릅니다.");
        need(int(norm(S)) <= 4 * v && !isNil(S), "그런 두 수가 없습니다.");
        return res(
          mulSum(conj(S), n(int(a), v)),
          eq(`${B}+${W}`, conj(S)),
          eq(`z${B}`, v),
        );
      },
    }),
    spec({
      key: "product-plus-multiple-equation",
      format: "단답형",
      difficulty: "심화하",
      title: "켤레복소수와의 곱이 있는 등식",
      ability: "problem_solving",
      plan: "허수부분에서 한 실수를 정하고 실수부분에 넣어 이차방정식을 푼다.",
      why: "켤레복소수와의 곱이 실수라는 점을 이용하여 두 부분의 식을 차례로 풀어야 한다.",
      concepts: [4],
      pre: [EQUAL, SOLVE2],
      prompt: `$z${B}@z=@$를 만족하는 복소수 $z$를 모두 구하시오.`,
      args: [
        [1, 2, 2],
        [-4, 1, 3],
        [2, 2, -1],
        [-1, -3, 2],
        [-1, -1, 3],
      ] as [a: number, a2: number, b: number][],
      make(a: number, a2: number, b: number) {
        const c = -(a + a2);
        const r: Z = [b * b - a * a2, c * b];
        const all = [...new Set([a, a2])].sort((x, y) => x - y);
        return {
          branch: a === a2 ? "실수부분이 한 가지" : "실수부분이 두 가지",
          slots: [sgn(c), zt(r)],
          answer: list(all.map((v) => cnum(v, b))),
          steps: [
            `두 실수 $x$, $y$에 대하여 $z=x+yi$라 하면 $z${B}=x^2+y^2$은 실수이다.`,
            `좌변의 실수부분은 $x^2+y^2${sgn(c)}x$, 허수부분은 $${c}y$이므로 $x^2+y^2${sgn(c)}x=${r[0]}$, $${c}y=${r[1]}$이다.`,
            `뒤의 식에서 $y=${b}$이고, 이를 앞의 식에 넣어 정리하면 $${quad(a, a2).tex}=0$이다.`,
            `인수분해하면 $${factored(a, a2)}=0$이므로 ${either("x", all)}이다.`,
            `따라서 구하는 복소수는 ${list(all.map((v) => cnum(v, b)))}이다.`,
          ],
        };
      },
      check([c, r]) {
        const z = E(UNKNOWN);
        const f = minus(plus(norm(z), scale(z, int(c))), C(r));
        const y = only(
          solve([put(im(f), "x", 0)], ["y"]).map((v) => int(rat(v))),
        );
        const g = put(re(f), "y", y);
        const xs = bothRoots(g);
        return res(xs.map((x) => `$${show(zi(x, y))}$`).join(", "), [
          eq("y", y),
          g,
          ...xs.map((x) => eq("x", x)),
        ]);
      },
    }),
    spec({
      key: "number-from-square-sum-and-product",
      format: "단답형",
      difficulty: "심화하",
      title: "켤레복소수와의 제곱의 합과 곱으로 정하는 복소수",
      ability: "calculation",
      plan: "제곱의 합과 곱을 합의 제곱과 차의 제곱으로 고쳐 두 부분을 얻는다.",
      why: "곱셈 공식의 변형을 두 번 쓰고 차의 제곱이 음수가 되는 것을 허수부분으로 읽어야 한다.",
      concepts: [4],
      pre: [VARIANT, ROOT2],
      prompt: [
        `실수부분과 허수부분이 모두 양수인 복소수 $z$가 $z^2+(${B})^2=@$, $z${B}=@$을 만족할 때, $z$를 구하시오.`,
        `실수부분이 양수이고 허수부분이 음수인 복소수 $z$가 $z^2+(${B})^2=@$, $z${B}=@$을 만족할 때, $z$를 구하시오.`,
      ],
      args: [
        [0, 3, 1],
        [1, 2, 5],
        [0, 1, 4],
        [1, 5, 2],
        [0, 6, 5],
      ] as [form: number, a: number, h: number][],
      make(form: number, a: number, h: number) {
        const z: Z = [a, form ? -h : h];
        const [S, N] = [2 * (a * a - h * h), size(z)];
        return {
          branch: S > 0 ? "제곱의 합이 양수" : "제곱의 합이 음수",
          form,
          slots: [S, N],
          answer: `$${zt(z)}$`,
          steps: [
            `곱셈 공식을 변형하면 $(z+${B})^2=z^2+(${B})^2+2z${B}=${S}+${2 * N}=${4 * a * a}$이다.`,
            `$z+${B}$는 실수부분의 두 배이고 실수부분이 양수이므로 $z+${B}=${2 * a}$이고, 실수부분은 $${a}$이다.`,
            `같은 방법으로 $(z-${B})^2=z^2+(${B})^2-2z${B}=${S}-${2 * N}=${-4 * h * h}$이다.`,
            `$z$의 허수부분을 $b$라 하면 $z-${B}=2bi$이므로 $-4b^2=${-4 * h * h}$에서 $b^2=${h * h}$이다. 허수부분이 ${form ? "음수" : "양수"}이므로 $b=${z[1]}$이다.`,
            `따라서 $z=${zt(z)}$이다.`,
          ],
        };
      },
      check([s, t], form) {
        const [S, N] = [int(s), int(t)];
        const [a, h] = only(
          range(1, 40).flatMap((a) =>
            range(1, 40)
              .filter((b) => 2 * (a * a - b * b) === S && a * a + b * b === N)
              .map((b) => [a, b] as const),
          ),
        );
        return res(zi(a, form ? -h : h), [
          eq(`(z+${B})^2`, S + 2 * N),
          eq(`(z-${B})^2`, S - 2 * N),
          eq("b^2", h * h),
        ]);
      },
    }),
    spec({
      key: "system-after-taking-conjugate",
      format: "서술형",
      difficulty: "심화하",
      title: "켤레복소수가 섞인 두 등식",
      ability: "problem_solving",
      plan: "한 등식의 양변에서 켤레복소수를 구하여 두 등식의 미지수를 같게 맞춘다.",
      why: "두 등식에 있는 수가 서로 켤레여서 바로 없앨 수 없으므로 등식 전체의 켤레를 생각해야 한다.",
      concepts: [1],
      pre: [DIVIDE, "m2-03-02-c1"],
      prompt: `두 복소수 $z$, $w$가 $${B}+w=@$, $z+(@)${W}=@$를 만족한다. $z$, $w$를 각각 구하고, 그 과정을 서술하시오.`,
      args: [
        [
          [2, 1],
          [1, 3],
          [2, 1],
        ],
        [
          [3, -1],
          [2, 1],
          [1, 2],
        ],
        [
          [-1, 2],
          [4, -1],
          [3, -1],
        ],
        [
          [1, -3],
          [-2, 1],
          [1, -1],
        ],
        [
          [4, 1],
          [1, -2],
          [2, 3],
        ],
      ] as [z: Z, w: Z, k: Z][],
      make(z: Z, w: Z, k: Z) {
        const c = flip(w);
        const p = zadd(flip(z), w);
        const q = zadd(z, zmul(k, c));
        const m = zsub(k, real(1));
        const d = zsub(q, flip(p));
        return {
          branch: m[0]
            ? "나누는 수에 두 부분이 모두 있음"
            : "나누는 수가 순허수",
          slots: [zt(p), zt(k), zt(q)],
          answer: `$z=${zt(z)}$, $w=${zt(w)}$`,
          steps: [
            `두 복소수가 서로 같으면 그 켤레복소수도 서로 같다. 그러므로 앞의 등식의 양변에서 켤레복소수를 구하여 $z$와 $${W}$에 대한 등식으로 바꾼다.`,
            [
              `켤레복소수의 켤레복소수는 처음의 수이므로 $z+${W}=${zt(flip(p))}$이다.`,
              `좌변의 켤레복소수를 바르게 구했다.`,
              `뒤의 등식의 양변에서 켤레복소수를 구하여 $${B}$와 $w$의 식으로 맞추어도 된다.`,
              `우변의 켤레복소수를 구하지 않았다.`,
            ],
            [
              `이 등식을 뒤의 등식에서 변끼리 빼면 $\\{(${zt(k)})-1\\}${W}=(${zt(q)})-(${zt(flip(p))})$이므로 $${zp(m)}${W}=${zt(d)}$이다.`,
              `$z$를 없앤 식을 세웠다.`,
              `$z$를 $${W}$의 식으로 나타내어 대입해도 된다.`,
              `$${W}$의 계수를 뺄 때 $1$을 빠뜨렸다.`,
            ],
            [
              `따라서 $${W}=${quotient(d, m)}$이고, $w=${zt(w)}$이다.`,
              `$${W}$를 바르게 구했다.`,
              `$${W}$를 두 실수로 놓고 두 부분을 견주어도 된다.`,
              `$${W}$의 값을 $w$의 값으로 그대로 썼다.`,
            ],
            [
              `$z=(${zt(flip(p))})-(${zt(c)})=${zt(z)}$이다.`,
              `구한 값을 알맞은 등식에 넣었다.`,
              `뒤의 등식에 넣어 구해도 된다.`,
              `$${W}$ 대신 $w$를 넣었다.`,
            ],
            `이 값을 처음의 두 등식에 넣으면 $${B}+w=(${zt(flip(z))})+(${zt(w)})=${zt(p)}$이고 $z+(${zt(k)})${W}=(${zt(z)})+(${zt(zmul(k, c))})=${zt(q)}$이므로 모두 성립한다.`,
          ],
        };
      },
      check([a, b, d]) {
        const [p, k, q] = [C(a), C(b), C(d)];
        const m = minus(k, n(1));
        need(!isNil(m), "하나로 정해지지 않습니다.");
        const right = minus(q, conj(p));
        const cw = div(right, m);
        const [w, z] = [conj(cw), minus(conj(p), cw)];
        need(same(plus(conj(z), w), p));
        need(same(plus(z, mul(k, conj(w))), q));
        return res(
          `$z=${show(z)}$, $w=${show(w)}$`,
          eq(`z+${W}`, conj(p)),
          right,
          [eq(W, cw), eq("w", w)],
          eq("z", z),
        );
      },
    }),
    spec({
      key: "real-sum-and-product-force-conjugate",
      format: "서술형",
      difficulty: "심화하",
      title: "합과 곱이 모두 실수인 두 수",
      ability: "reasoning",
      plan: "구하는 수를 두 실수로 놓고 합과 곱의 허수부분이 모두 0이라는 조건을 차례로 쓴다.",
      why: "합의 조건과 곱의 조건을 모두 써야 하고 허수부분이 0이 아니라는 조건으로 나누어야 한다.",
      concepts: [3, 4],
      pre: [KINDS, MULTIPLY],
      prompt:
        "허수 $z=@$와 복소수 $w$의 합과 곱이 모두 실수이다. $w$가 $z$의 켤레복소수임을 보이고, $z+w$와 $zw$의 값을 구하시오.",
      args: [[[3, 2]], [[-1, 5]], [[4, -3]], [[2, -7]], [[-5, 1]]] as [z: Z][],
      make(z: Z) {
        const [a, b] = z;
        const N = size(z);
        const D = P.v("c")
          .times(b)
          .minus(a * b);
        return {
          branch: b > 0 ? "허수부분이 양수" : "허수부분이 음수",
          slots: [zt(z)],
          answer: `$w=${zt(flip(z))}$, $z+w=${2 * a}$, $zw=${N}$`,
          steps: [
            `두 실수 $c$, $d$에 대하여 $w=c+di$라 한다.`,
            [
              `$z+w$의 허수부분은 $d${sgn(b)}$이다. $z+w$가 실수이므로 $d${sgn(b)}=0$에서 $d=${-b}$이다.`,
              `합의 허수부분이 $0$이라는 식을 세웠다.`,
              `실수에서 $z$를 뺀 수로 $w$를 나타내어도 된다.`,
              `두 허수부분이 서로 같다고 하였다.`,
            ],
            [
              `이때 $zw$의 허수부분은 $${a}\\times ${wrap(-b)}${sgn(b)}c=${D.tex}=${b}(c${sgn(-a)})$이다. $zw$가 실수이므로 이 값은 $0$이고, $c=${a}$이다.`,
              `곱의 허수부분을 $c$의 식으로 나타냈다.`,
              `$d$를 정하기 전에 곱의 허수부분을 두 문자로 써도 된다.`,
              `곱의 실수부분을 $0$으로 놓았다.`,
            ],
            [
              `따라서 $w=${zt(flip(z))}$이고, 이 수는 $z$의 허수부분의 부호만 바꾼 수이므로 $z$의 켤레복소수이다.`,
              `$w$의 두 부분을 모두 바르게 구했다.`,
              `$w=${B}$일 때 조건이 성립함을 함께 확인해도 된다.`,
              `$w$를 구하지 않고 켤레복소수라고만 하였다.`,
            ],
            [
              `그러므로 $z+w=${2 * a}$, $zw=${wrap(a)}^2+${wrap(b)}^2=${N}$이다.`,
              `두 값 가운데 하나를 바르게 구했다.`,
              `두 수를 직접 더하고 곱해도 된다.`,
              `곱을 두 제곱의 차로 계산하였다.`,
            ],
          ],
        };
      },
      check([t]) {
        const z = C(t);
        need(!isNil(im(z)), "허수가 아닙니다.");
        const w = E("c+di");
        const d = solve([im(plus(z, w))], ["d"])[0];
        const f = put(im(mul(z, w)), "d", rat(d));
        const c = solve([f], ["c"])[0];
        const v = plus(rat(c), mulSum(rat(d), E("i")));
        return res(
          `$w=${show(v)}$, $z+w=${show(plus(z, v))}$, $zw=${show(mul(z, v))}$`,
          eq("d", rat(d)),
          [f, eq("c", rat(c))],
          eq("w", v),
          [eq("z+w", plus(z, v)), eq("zw", mul(z, v))],
        );
      },
    }),

    /* ── 심화중 ── */
    spec({
      key: "pure-quotient-gives-product",
      format: "객관식",
      difficulty: "심화중",
      title: "몫이 순허수일 때 켤레복소수와의 곱",
      ability: "reasoning",
      plan: "순허수는 켤레복소수와의 합이 0이라는 조건을 분수에 적용하여 합과 곱의 식을 얻는다.",
      why: "순허수의 조건을 등식으로 바꾸고 분모를 없앤 식을 켤레복소수와의 합과 곱으로 정리해야 한다.",
      concepts: [1, 3],
      pre: [DIVIDE, "m3-02-01-c1"],
      prompt: `허수 $z$에 대하여 $\\dfrac{z@}{z@}$가 순허수이고 $z+${B}=@$일 때, $z${B}$의 값은?`,
      args: [
        [1, -3, 2],
        [-5, 1, 1],
        [1, 3, -4],
        [2, -6, -1],
        [1, 4, -4],
      ] as [p: number, q: number, s: number][],
      make(p: number, q: number, s: number) {
        const [t, m] = [p + q, p * q];
        const r = -m - (t * s) / 2;
        const lhs = `2z${B}${sgn(t)}(z+${B})${sgn(2 * m)}`;
        return {
          branch: m > 0 ? "두 상수항의 곱이 양수" : "두 상수항의 곱이 음수",
          slots: [sgn(p), sgn(q), s],
          answer: `$${r}$`,
          steps: [
            `순허수와 그 켤레복소수의 합은 $0$이다. 주어진 분수의 켤레복소수는 $\\dfrac{${B}${sgn(p)}}{${B}${sgn(q)}}$이므로 $\\dfrac{z${sgn(p)}}{z${sgn(q)}}+\\dfrac{${B}${sgn(p)}}{${B}${sgn(q)}}=0$이다.`,
            `양변에 $(z${sgn(q)})(${B}${sgn(q)})$를 곱하면 $(z${sgn(p)})(${B}${sgn(q)})+(${B}${sgn(p)})(z${sgn(q)})=0$이다.`,
            `전개하여 $z+${B}$와 $z${B}$로 정리하면 $${lhs}=0$이다.`,
            `$z+${B}=${s}$를 넣으면 $2z${B}=${2 * r}$이므로 $z${B}=${r}$이다.`,
          ],
          wrong: [
            [m + (t * s) / 2, "이항할 때 부호를 바꾸지 않았다."],
            [-m + (t * s) / 2, "합이 있는 항의 부호를 틀렸다."],
            [m - (t * s) / 2, "상수항의 부호를 틀렸다."],
            [2 * r, "마지막에 $2$로 나누지 않았다."],
            [-m, "합이 있는 항을 빠뜨렸다."],
            ...near(r, "합의 값을 넣을 때 계산을 잘못했다."),
          ],
        };
      },
      check([p, q, s]) {
        const z = E(UNKNOWN);
        const f = re(mul(plus(z, n(int(p))), conj(plus(z, n(int(q))))));
        const x = n(int(s), 2);
        const y2 = scale(coef(put(f, "x", x), "y", 0), -1);
        need(Number(val(y2).n) > 0, "허수가 아닙니다.");
        need(int(p) !== int(q));
        const N = plus(mulSum(x, x), y2);
        return res(N, eq(`2z${B}`, scale(N, 2)), eq(`z+${B}`, int(s)));
      },
    }),
    spec({
      key: "count-integer-parts-by-completing",
      format: "객관식",
      difficulty: "심화중",
      title: "켤레복소수와의 합과 곱을 묶어 세는 복소수",
      ability: "problem_solving",
      plan: "양변에 같은 수를 더해 서로 켤레인 두 수의 곱으로 묶고 두 제곱수의 합으로 센다.",
      why: "식을 인수분해할 상수를 스스로 정하고 부호와 0인 경우까지 빠짐없이 세어야 한다.",
      concepts: [1, 4],
      pre: ["m3-02-03-c4", PARTS],
      prompt: `두 정수 $a$, $b$에 대하여 $z=a+bi$가 $z${B}@(z+${B})=@$을 만족할 때, 이러한 복소수 $z$의 개수는?`,
      args: [
        [2, 5],
        [-1, 25],
        [3, 10],
        [-2, 9],
        [4, 65],
      ] as [c: number, M: number][],
      make(c: number, M: number) {
        const all = lattice(M);
        const abs = [
          ...new Set(
            all.map(([a, b]) =>
              pt(...[a, b].map(Math.abs).sort((x, y) => x - y)),
            ),
          ),
        ];
        const axis = all.filter(([a, b]) => !a || !b).length;
        const r = all.length;
        return {
          branch: axis
            ? "0인 정수가 있는 경우를 셈"
            : "두 정수가 모두 0이 아님",
          slots: [sgn(c), M - c * c],
          answer: `$${r}$`,
          steps: [
            `양변에 $${c * c}$을 더하면 $z${B}${sgn(c)}(z+${B})+${c * c}=${M}$이고, 좌변을 인수분해하면 $(z${sgn(c)})(${B}${sgn(c)})=${M}$이다.`,
            `$${B}${sgn(c)}$은 $z${sgn(c)}$의 켤레복소수이고 $z${sgn(c)}=(a${sgn(c)})+bi$이므로 $(a${sgn(c)})^2+b^2=${M}$이다.`,
            `제곱의 합이 $${M}$인 두 정수의 절댓값을 작은 수부터 짝지어 쓰면 ${list(abs)}${abs.length > 1 ? "이다" : "뿐이다"}.`,
            axis
              ? `절댓값의 차례와 부호를 정하면 한 수가 $0$인 경우는 $${axis}$개이고${r > axis ? `, 두 수가 모두 $0$이 아닌 경우는 $${r - axis}$개` : ", 두 수가 모두 $0$이 아닌 경우는 없"}${r > axis ? "이다" : "다"}.`
              : `두 수의 차례를 정하는 방법과 부호를 정하는 방법이 각각 $2$가지, $4$가지이므로 절댓값의 쌍마다 $8$개씩 있다.`,
            `$a${sgn(c)}$과 $b$가 정해지면 $a$와 $b$도 하나씩 정해지므로 구하는 복소수의 개수는 $${r}$이다.`,
          ],
          wrong: [
            [r / 2, "음수인 경우의 절반을 빠뜨렸다."],
            [r * 2, "두 수의 차례를 두 번 세었다."],
            [r + 4, "$0$인 정수가 있는 경우를 잘못 더했다."],
            [r / 4, "부호를 정하는 방법을 생각하지 않았다."],
            [r - 2, "두 경우를 빠뜨리고 세었다."],
            [r + 2, "두 경우를 겹쳐 세었다."],
          ],
        };
      },
      check([c, R]) {
        const [k, v] = [int(c), int(R)];
        const reach =
          Math.abs(k) + Math.ceil(Math.sqrt(Math.max(0, v + k * k)));
        const all = range(-reach, reach);
        const hits = all.flatMap((a) =>
          all.filter((b) => a * a + b * b + 2 * k * a === v),
        );
        return res(hits.length, eq(`(z${sgn(k)})(${B}${sgn(k)})`, v + k * k));
      },
    }),
    spec({
      key: "expanded-product-of-combination",
      format: "단답형",
      difficulty: "심화중",
      title: "두 복소수를 모른 채 구하는 켤레복소수와의 곱",
      ability: "calculation",
      plan: "합의 조건을 전개하여 섞인 두 항의 합을 하나의 값으로 구하고 새 식에 넣는다.",
      why: "두 수를 정할 수 없으므로 섞인 두 항의 합을 통째로 구하여 다시 써야 한다.",
      concepts: [1, 4],
      pre: [LAWS, "m3-02-03-c5"],
      prompt: `두 복소수 $z$, $w$가 $z${B}=@$, $w${W}=@$, $(z+w)(${B}+${W})=@$을 만족할 때, $(z@w)(${B}@${W})$의 값을 구하시오.`,
      args: [
        [2, 3, 9, 2],
        [5, 1, 4, 3],
        [4, 3, 10, -2],
        [1, 6, 5, -3],
        [3, 5, 6, -2],
      ] as [a: number, b: number, M: number, k: number][],
      make(a: number, b: number, M: number, k: number) {
        const T = M - a - b;
        const r = a + k * k * b + k * T;
        const mix = `z${W}+${B}w`;
        return {
          branch: k > 0 ? "양수를 곱하여 더함" : "음수를 곱하여 더함",
          slots: [a, b, M, sgn(k), sgn(k)],
          answer: `$${r}$`,
          steps: [
            `$(z+w)(${B}+${W})=z${B}+${mix}+w${W}$이다. 주어진 값을 넣으면 $${a}+(${mix})+${b}=${M}$이므로 $${mix}=${T}$이다.`,
            `구하는 식을 전개하면 $(z${sgn(k)}w)(${B}${sgn(k)}${W})=z${B}${sgn(k)}(${mix})+${k * k}w${W}$이다.`,
            `따라서 식의 값은 $${a}${k < 0 ? "-" : "+"}${Math.abs(k)}\\times ${wrap(T)}+${k * k}\\times ${b}=${r}$이다.`,
          ],
        };
      },
      check([a, b, m, c, d]) {
        const [u, v, M, k] = [a, b, m, c].map((t) => int(t));
        need(k === int(d), "두 괄호의 수가 다릅니다.");
        const T = M - u - v;
        need(u > 0 && v > 0 && T * T <= 4 * u * v, "그런 두 수가 없습니다.");
        return res(u + k * T + k * k * v, eq(`z${W}+${B}w`, T));
      },
    }),
    spec({
      key: "multiplier-between-number-and-conjugate",
      format: "단답형",
      difficulty: "심화중",
      title: "켤레복소수의 실수배가 되는 복소수가 있을 조건",
      ability: "reasoning",
      plan: "등식과 그 켤레를 변끼리 곱하여 구하는 수의 곱을 없애고 실수의 제곱을 얻는다.",
      why: "0이 아닌 수가 있다는 조건만으로 식을 세워야 하고 얻은 값에서 실제로 성립하는지 확인해야 한다.",
      concepts: [1, 4],
      pre: [MULTIPLY, ROOT2],
      prompt: [
        `$(@)z=k${B}$를 만족하는 $0$이 아닌 복소수 $z$가 있도록 하는 양수 $k$의 값을 구하시오.`,
        `$(@)z=k${B}$를 만족하는 $0$이 아닌 복소수 $z$가 있도록 하는 음수 $k$의 값을 구하시오.`,
      ],
      args: [
        [0, [2, 1]],
        [1, [3, 2]],
        [0, [1, -4]],
        [1, [2, -3]],
        [0, [4, 1]],
      ] as [form: number, u: Z][],
      make(form: number, u: Z) {
        const p = zmul(u, u);
        const k = form ? -size(u) : size(u);
        const s = form ? zmul([0, 1], flip(u)) : flip(u);
        const z: Z = s[0] < 0 ? [-s[0], -s[1]] : s;
        const both = zmul(p, z);
        return {
          branch: form ? "음수인 값을 고름" : "양수인 값을 고름",
          form,
          slots: [zt(p)],
          answer: `$${k}$`,
          steps: [
            `$k$가 실수이므로 양변의 켤레복소수를 구하면 $(${zt(flip(p))})${B}=kz$이다.`,
            `이 등식과 처음의 등식을 변끼리 곱하면 $(${zt(p)})(${zt(flip(p))})z${B}=k^2z${B}$이다.`,
            `$z$가 $0$이 아니므로 $z${B}$도 $0$이 아니다. 양변을 $z${B}$로 나누면 $k^2=${wrap(p[0])}^2+${wrap(p[1])}^2=${k * k}$이다.`,
            `$k$는 ${form ? "음수" : "양수"}이므로 $k=${k}$이다.`,
            `실제로 $z=${zt(z)}$이면 $(${zt(p)})z=${zt(both)}$이고 $${k}${B}=${k}(${zt(flip(z))})=${zt(both)}$이므로 그러한 복소수가 있다.`,
          ],
        };
      },
      check([t], form) {
        const p = C(t);
        const [c, d] = [int(re(p)), int(im(p))];
        const k = only(
          range(1, 60)
            .map((v) => (form ? -v : v))
            .filter((v) => v * v === c * c + d * d),
        );
        // 등식을 만족하는 정수 가운데 실수부분이 양수이고 가장 작은 것
        const hit = range(1, 30)
          .flatMap((a) => range(-30, 30).map((b) => [a, b] as const))
          .find(
            ([a, b]) => c * a - d * b === k * a && c * b + d * a === -k * b,
          );
        need(!!hit, "그런 복소수가 없습니다.");
        return res(k, eq("k^2", k * k), eq("z", zi(hit![0], hit![1])));
      },
    }),
    spec({
      key: "fraction-real-when-products-equal",
      format: "서술형",
      difficulty: "심화중",
      title: "켤레복소수와의 곱이 같은 두 수로 만든 실수",
      ability: "reasoning",
      plan: "켤레복소수를 분수로 바꾸어 식의 켤레가 처음 식과 같아짐을 보인다.",
      why: "두 부분을 계산하지 않고 켤레복소수가 자기 자신과 같다는 것으로 실수임을 증명해야 한다.",
      concepts: [1, 3],
      pre: [DIVIDE, LAWS],
      prompt: `두 복소수 $z$, $w$에 대하여 $z${B}=@$, $w${W}=@$이고 $zw$는 $@$와 같지 않다. $\\dfrac{z+w}{@+zw}$가 실수임을 보이고, $z=@$, $w=@$일 때 그 값을 구하시오.`,
      args: [
        [
          [2, 1],
          [1, 2],
        ],
        [
          [3, 4],
          [5, 0],
        ],
        [
          [2, 1],
          [2, -1],
        ],
        [
          [2, 1],
          [-1, 2],
        ],
        [
          [3, 2],
          [2, 3],
        ],
      ] as [z: Z, w: Z][],
      make(z: Z, w: Z) {
        const N = size(z);
        const [U, m] = [zadd(z, w), zmul(z, w)];
        const V = zadd(real(N), m);
        const r = quotient(U, V).split("=").at(-1)!;
        return {
          branch: `두 수의 곱이 ${kindOf(m) === "둘 다 있음" ? "순허수가 아닌 허수" : kindOf(m)}`,
          slots: [N, N, -N, N, zt(z), zt(w)],
          answer: `$${r}$`,
          steps: [
            `$z${B}=${N}$, $w${W}=${N}$이므로 $${B}=\\dfrac{${N}}{z}$, $${W}=\\dfrac{${N}}{w}$이다. 분자의 켤레복소수는 $${B}+${W}=\\dfrac{${N}}{z}+\\dfrac{${N}}{w}=\\dfrac{${N}(z+w)}{zw}$이다.`,
            [
              `$z${B}=${N}$에서 얻은 위의 관계를 쓰면 분모의 켤레복소수는 $${N}+${B}\\times ${W}=${N}+\\dfrac{${N * N}}{zw}=\\dfrac{${N}(zw+${N})}{zw}$이다.`,
              `분모와 분자 가운데 하나의 켤레복소수를 $z$, $w$로 나타냈다.`,
              `분모와 분자에 $${B}\\times ${W}$를 곱하여 정리해도 된다.`,
              `분모에 있는 실수의 켤레복소수를 $0$으로 보았다.`,
            ],
            `그러므로 주어진 식의 켤레복소수는 $\\dfrac{${N}(z+w)}{${N}(zw+${N})}=\\dfrac{z+w}{${N}+zw}$로 처음의 식과 같다. 켤레복소수가 자기 자신과 같은 수는 실수이므로 주어진 식은 실수이다.`,
            [
              `$z=${zt(z)}$, $w=${zt(w)}$이면 $z+w=${zt(U)}$이고 $zw=${zt(m)}$이다.`,
              `합과 곱 가운데 하나를 바르게 구했다.`,
              `두 부분을 따로 계산하여 구해도 된다.`,
              `곱에서 $i^2$을 $1$로 계산하였다.`,
            ],
            [
              `따라서 식의 값은 $${quotient(U, V)}$이다.`,
              `분모와 분자를 바르게 넣었다.`,
              `분자가 분모의 실수배임을 이용해도 된다.`,
              `분모에서 $${N}$을 더하지 않았다.`,
            ],
          ],
        };
      },
      check([a, b, c, d, s, t]) {
        const [z, w] = [C(s), C(t)];
        const N = int(a);
        need(int(b) === N && int(c) === -N && int(d) === N);
        need(int(norm(z)) === N && int(norm(w)) === N, "주어진 곱과 다릅니다.");
        const m = mul(z, w);
        const v = div(plus(z, w), plus(n(N), m));
        need(isNil(im(v)));
        return res(
          v,
          eq(`z${B}`, norm(z)),
          [eq("z+w", plus(z, w)), eq("zw", m)],
          v,
        );
      },
    }),
    spec({
      key: "smallest-product-with-real-parameter",
      format: "서술형",
      difficulty: "심화중",
      title: "실수에 따라 변하는 켤레복소수와의 곱의 최솟값",
      ability: "problem_solving",
      plan: "켤레복소수와의 곱을 실수에 대한 이차식으로 정리하고 완전제곱식을 만들어 비교한다.",
      why: "켤레복소수를 문자가 있는 식으로 구하고 제곱이 음수가 아님을 이용해 가장 작은 값을 찾아야 한다.",
      concepts: [2, 4],
      pre: ["m3-02-02-c5", "m3-03-01-c9"],
      prompt: `실수 $t$에 대하여 $z=(@)+t(@)$이다. $z${B}$의 값이 가장 작을 때의 $t$의 값과 그때의 $z${B}$의 값을 구하고, 그 과정을 서술하시오.`,
      args: [
        [[1, 2], 1, 2],
        [[2, -1], 2, -1],
        [[1, 1], 3, -2],
        [[3, 1], 1, 1],
        [[1, -3], -1, 3],
      ] as [w: Z, m: number, t: number][],
      make(w: Z, m: number, t: number) {
        const low: Z = [-m * w[1], m * w[0]];
        const p = zsub(low, zmul(real(t), w));
        const [S, L] = [size(w), size(low)];
        const T = P.v("t");
        const [re, im] = [0, 1].map((i) => T.times(w[i]).plus(p[i]));
        const f = re.times(re).plus(im.times(im));
        return {
          branch: t > 0 ? "양수에서 가장 작음" : "음수에서 가장 작음",
          slots: [zt(p), zt(w)],
          answer: `$t=${t}$, $z${B}=${L}$`,
          steps: [
            `$t$가 실수이므로 두 부분을 정리하면 $z=(${re.tex})+(${im.tex})i$이고, $z${B}$는 두 부분의 제곱의 합이다.`,
            [
              `따라서 $z${B}=(${re.tex})^2+(${im.tex})^2=${f.tex}$이다.`,
              `두 부분의 제곱의 합으로 식을 세웠다.`,
              `$z$와 $${B}$를 $t$의 식으로 쓴 뒤 분배법칙으로 전개해도 된다.`,
              `두 부분의 제곱의 차로 계산하였다.`,
            ],
            [
              `이 식을 완전제곱식을 이용하여 고치면 $${S}(t${sgn(-t)})^2+${L}$이다.`,
              `$t^2$의 계수로 묶어 완전제곱식을 만들었다.`,
              `이차함수의 그래프의 꼭짓점을 구해도 된다.`,
              `묶어 낸 수를 상수항에 곱하지 않았다.`,
            ],
            [
              `$(t${sgn(-t)})^2$은 $0$ 이상이므로 $z${B}$의 값은 $t=${t}$일 때 가장 작고, 그 값은 $${L}$이다.`,
              `제곱이 $0$ 이상임을 이용하였다.`,
              `다른 실수를 넣은 값이 이보다 작지 않음을 식으로 보여도 된다.`,
              `$t$의 값의 부호를 반대로 썼다.`,
            ],
            `이때 $z=${zt(low)}$이고, 실제로 $z${B}=${wrap(low[0])}^2+${wrap(low[1])}^2=${L}$이다.`,
          ],
        };
      },
      check([a, b]) {
        const f = norm(plus(C(a), mulSum(E("t"), C(b))));
        const [A, D] = [int(coef(f, "t", 2)), int(coef(f, "t", 1))];
        need(A > 0);
        const t = int(n(-D, 2 * A));
        const low = int(put(f, "t", t));
        return res(`$t=${t}$, $z${B}=${low}$`, eq(`z${B}`, f), f, [
          eq("t", t),
          low,
        ]);
      },
    }),

    /* ── 심화상 ── */
    spec({
      key: "pure-mixed-product-splits-sum",
      format: "객관식",
      difficulty: "심화상",
      title: "한 수와 다른 수의 켤레의 곱이 순허수인 두 수",
      ability: "problem_solving",
      plan: "순허수 조건으로 섞인 두 항을 없애 합의 식을 두 곱의 합으로 바꾸고 차와 연립한다.",
      why: "순허수 조건, 합의 켤레복소수, 주어진 차를 하나의 연립방정식으로 엮어야 한다.",
      concepts: [1, 3, 4],
      pre: [LAWS, "m2-03-02-c1"],
      prompt: `두 복소수 $z$, $w$에 대하여 $z${W}$가 순허수이고 $z+w=@$, $z${B}-w${W}=@$일 때, $(@z-w)(@${B}-${W})$의 값은?`,
      args: [
        [[3, 1], 4, 2],
        [[2, -4], -6, 3],
        [[5, 2], 7, 2],
        [[1, -4], -5, 3],
        [[4, 3], -9, 2],
      ] as [s: Z, D: number, k: number][],
      make(s: Z, D: number, k: number) {
        const S = size(s);
        const [u, v] = [(S + D) / 2, (S - D) / 2];
        const r = k * k * u + v;
        return {
          branch: D > 0 ? "앞의 수의 곱이 더 큼" : "뒤의 수의 곱이 더 큼",
          slots: [zt(s), D, k, k],
          answer: `$${r}$`,
          steps: [
            `$z${W}$의 켤레복소수는 $${B}w$이다. $z${W}$가 순허수이므로 두 수의 합은 $0$이고, $z${W}+${B}w=0$이다.`,
            `$${B}+${W}=\\overline{z+w}=${zt(flip(s))}$이므로 $(z+w)(${B}+${W})=${wrap(s[0])}^2+${wrap(s[1])}^2=${S}$이다. 좌변을 전개하면 $z${B}+(z${W}+${B}w)+w${W}$이므로 $z${B}+w${W}=${S}$이다.`,
            `이 등식과 $z${B}-w${W}=${D}$를 변끼리 더하면 $2z${B}=${2 * u}$이므로 $z${B}=${u}$, $w${W}=${v}$이다.`,
            `구하는 식을 전개하면 $${k * k}z${B}-${k}(z${W}+${B}w)+w${W}$이고 가운데 항은 $0$이다.`,
            `따라서 식의 값은 $${k * k}\\times ${u}+${v}=${r}$이다.`,
          ],
          wrong: [
            [k * k * v + u, "두 수의 곱을 서로 바꾸어 넣었다."],
            [k * k * u - v, "마지막 항의 부호를 틀렸다."],
            [k * u + v, "앞의 항의 계수를 제곱하지 않았다."],
            [S, "주어진 합에 대한 값을 그대로 썼다."],
            [(k - 1) ** 2 * S, "두 수가 서로 같은 것처럼 계산했다."],
            ...near(r, "두 곱을 구할 때 계산을 잘못했다."),
          ],
        };
      },
      check([t, d, a, b]) {
        const [s, D, k] = [C(t), int(d), int(a)];
        need(k === int(b), "두 괄호의 수가 다릅니다.");
        const S = int(norm(s));
        // u+v=S, u-v=D
        const [u, v] = solve(
          [E(`x+y-${S}`), minus(E("x-y"), n(D))],
          ["x", "y"],
        ).map((q) => int(rat(q)));
        need(u > 0 && v > 0, "그런 두 수가 없습니다.");
        return res(
          k * k * u + v,
          eq("\\overline{z+w}", conj(s)),
          eq(`z${B}`, u),
          eq(`w${W}`, v),
        );
      },
    }),
    spec({
      key: "extreme-product-of-difference",
      format: "객관식",
      difficulty: "심화상",
      title: "두 부분이 정수인 복소수와의 차에 대한 최댓값과 최솟값",
      ability: "problem_solving",
      plan: "식을 전개하여 변하는 부분만 남기고 절댓값의 쌍과 부호를 따로 정해 비교한다.",
      why: "정수의 쌍을 모두 찾고 부호와 짝을 함께 정해야 가장 크거나 작은 값을 놓치지 않는다.",
      concepts: [1, 4],
      pre: ["m1-02-02-c1", LAWS],
      prompt: [
        `두 정수 $a$, $b$에 대하여 $z=a+bi$이고 $z${B}=@$이다. $w=@$일 때, $(z-w)(${B}-${W})$의 최댓값은?`,
        `두 정수 $a$, $b$에 대하여 $z=a+bi$이고 $z${B}=@$이다. $w=@$일 때, $(z-w)(${B}-${W})$의 최솟값은?`,
      ],
      args: [
        [0, 25, [1, 2]],
        [1, 25, [2, -1]],
        [0, 10, [1, 4]],
        [1, 65, [2, 3]],
        [1, 50, [3, -2]],
      ] as [form: number, N: number, w: Z][],
      make(form: number, N: number, w: Z) {
        const [c, d] = w.map(Math.abs);
        const abs = lattice(N).filter(([a, b]) => a >= 0 && b >= 0);
        const worth = abs.map(([a, b]) => c * a + d * b);
        const top = Math.max(...worth);
        const [a, b] = abs[worth.indexOf(top)];
        const way = form ? 1 : -1;
        const z: Z = [way * a * Math.sign(w[0]), way * b * Math.sign(w[1])];
        const base = N + size(w);
        const r = base - 2 * way * top;
        const inner = P.v("a").times(w[0]).plus(P.v("b").times(w[1])).tex;
        return {
          branch: form ? "가장 작은 값" : "가장 큰 값",
          form,
          slots: [N, zt(w)],
          answer: `$${r}$`,
          steps: [
            `식을 전개하면 $(z-w)(${B}-${W})=z${B}+w${W}-(z${W}+${B}w)$이고, $z${B}+w${W}=${N}+${size(w)}=${base}$이다.`,
            `$z${W}$와 $${B}w$는 서로 켤레이므로 그 합은 $z${W}$의 실수부분의 두 배이고, $z${W}+${B}w=2(${inner})$이다. 따라서 $${inner}$가 가장 ${form ? "클" : "작을"} 때를 찾으면 된다.`,
            `$a^2+b^2=${N}$인 두 정수의 절댓값의 순서쌍은 ${list(abs.map((v) => pt(...v)))}이다. 각 쌍에서 $${inner}$의 절댓값이 가장 큰 경우는 두 항의 부호가 같을 때이고, 그 값은 차례로 ${list(worth)}이다.`,
            `이 가운데 가장 큰 것은 $${top}$이므로 $${inner}$의 ${form ? "최댓값" : "최솟값"}은 $${way * top}$이고, 이때 $z=${zt(z)}$이다.`,
            `그러므로 구하는 값은 $${base}-2\\times ${wrap(way * top)}=${r}$이다.`,
          ],
          wrong: [
            [base + 2 * way * top, "가장 큰 경우와 가장 작은 경우를 바꾸었다."],
            [base - way * top, "섞인 두 항의 합을 두 배로 쓰지 않았다."],
            [
              base - 2 * way * [...worth].sort((x, y) => y - x)[1],
              "절댓값의 쌍 가운데 한 경우를 빠뜨렸다.",
            ],
            [base, "섞인 두 항의 합을 $0$으로 보았다."],
            ...near(r, "마지막 계산을 잘못했다."),
          ],
        };
      },
      check([N, t], form) {
        const w = C(t);
        const [c, d] = [int(re(w)), int(im(w))];
        const all = lattice(int(N)).map(([a, b]) => ({
          a,
          b,
          v: (a - c) ** 2 + (b - d) ** 2,
        }));
        need(all.length > 0, "그런 정수가 없습니다.");
        const best = (form ? Math.min : Math.max)(...all.map((h) => h.v));
        const z = only(all.filter((h) => h.v === best));
        return res(best, eq("z", zi(z.a, z.b)));
      },
    }),
    spec({
      key: "square-plus-conjugate-is-real",
      format: "단답형",
      difficulty: "심화상",
      title: "제곱과 켤레복소수의 배수의 합이 실수인 허수",
      ability: "reasoning",
      plan: "실수는 켤레복소수와 같다는 조건을 인수분해하여 합을 얻고 식과 그 켤레를 더해 값을 구한다.",
      why: "허수를 직접 구할 수 없어 실수 조건에서 합을 이끌어 내고 구하는 값도 켤레와 묶어 계산해야 한다.",
      concepts: [1, 3, 4],
      pre: ["m3-02-02-c6", VARIANT],
      prompt: `허수 $z$에 대하여 $z^2@${B}$가 실수이고 $z${B}=@$일 때, $z^2@${B}$의 값을 구하시오.`,
      args: [
        [2, 5],
        [-4, 7],
        [6, 13],
        [-3, 4],
        [4, 20],
      ] as [k: number, N: number][],
      make(k: number, N: number) {
        const r = k * k - N;
        return {
          branch:
            k > 0 ? "켤레복소수의 양수배를 더함" : "켤레복소수의 음수배를 더함",
          slots: [sgn(k), N, sgn(k)],
          answer: `$${r}$`,
          steps: [
            `실수는 자신의 켤레복소수와 같으므로 $z^2${sgn(k)}${B}=(${B})^2${sgn(k)}z$이다.`,
            `우변을 좌변으로 옮겨 인수분해하면 $(z-${B})(z+${B})${sgn(-k)}(z-${B})=(z-${B})(z+${B}${sgn(-k)})=0$이다.`,
            `$z$는 허수이므로 $z-${B}$는 $0$이 아니다. 따라서 $z+${B}=${k}$이다.`,
            `구하는 값을 $m$이라 하면 $m$은 $z^2${sgn(k)}${B}$와도 같고 $(${B})^2${sgn(k)}z$와도 같다. 두 식을 더하면 $2m=z^2+(${B})^2${sgn(k)}(z+${B})$이다.`,
            `$z^2+(${B})^2=${wrap(k)}^2-2\\times ${N}=${k * k - 2 * N}$이므로 $2m=${k * k - 2 * N}+${k * k}=${2 * r}$이고, $m=${r}$이다.`,
          ],
        };
      },
      check([a, N, b]) {
        const k = int(a);
        need(k === int(b), "두 식의 수가 다릅니다.");
        const z = E(UNKNOWN);
        const f = plus(mul(z, z), scale(conj(z), k));
        // 허수부분은 y로 묶인다. y가 0이 아니므로 나머지 인수가 0이다.
        const x = solve([coef(im(f), "y", 1)], ["x"])[0];
        const g = put(re(f), "x", rat(x));
        const y2 = minus(n(int(N)), mulSum(rat(x), rat(x)));
        need(Number(val(y2).n) > 0, "허수가 아닙니다.");
        const v = plus(coef(g, "y", 0), mulSum(coef(g, "y", 2), y2));
        return res(v, eq(`z+${B}`, scale(rat(x), 2)), eq("2m", scale(v, 2)));
      },
    }),
    spec({
      key: "repeat-conjugate-then-add",
      format: "단답형",
      difficulty: "심화상",
      title: "켤레복소수를 구하여 더하는 계산의 되풀이",
      ability: "understanding",
      plan: "두 번 계산한 결과를 켤레복소수의 성질로 정리하여 일정하게 늘어나는 실수를 찾는다.",
      why: "한 번씩 계산하지 않고 두 번을 한 묶음으로 보아 규칙을 세우고 남은 횟수를 처리해야 한다.",
      concepts: [1, 4],
      pre: [ADD, "m1-02-01-c1"],
      prompt:
        "복소수의 켤레복소수를 구하여 $@$를 더하는 계산을 되풀이한다. $@$에서 시작하여 이 계산을 $@$번 한 결과를 구하시오.",
      args: [
        [[3, -1], [1, 2], 20],
        [[-1, 4], [2, -3], 15],
        [[2, 5], [-4, 1], 31],
        [[-3, 1], [5, -2], 12],
        [[1, -2], [0, 3], 25],
      ] as [c: Z, z: Z, count: number][],
      make(c: Z, z: Z, count: number) {
        const m = Math.floor(count / 2);
        const one = zadd(flip(z), c);
        const up = 2 * c[0];
        const odd = count % 2;
        const start = odd ? one : z;
        const r = zadd(start, real(m * up));
        return {
          branch: odd ? "홀수 번 되풀이함" : "짝수 번 되풀이함",
          slots: [zt(c), zt(z), count],
          answer: `$${zt(r)}$`,
          steps: [
            `더하는 수를 $c=${zt(c)}$라 하고 어떤 차례의 수를 $z$라 하면, 한 번 계산한 결과는 $${B}+c$이다.`,
            `한 번 더 계산하면 $\\overline{${B}+c}+c=z+\\overline{c}+c$이다. $\\overline{c}+c=${up}$이므로 두 번 계산할 때마다 처음의 수에 $${up}$이 더해진다.`,
            `처음의 수가 $${zt(z)}$일 때 한 번 계산한 결과는 $(${zt(flip(z))})+(${zt(c)})=${zt(one)}$이다.`,
            odd
              ? `$${count}=2\\times ${m}+1$이므로 한 번 계산한 결과 $${zt(one)}$에 $${up}$을 $${m}$번 더하면 된다.`
              : `$${count}=2\\times ${m}$이므로 처음의 수 $${zt(z)}$에 $${up}$을 $${m}$번 더하면 된다.`,
            `따라서 구하는 결과는 $(${zt(start)})+${m}\\times ${wrap(up)}=${zt(r)}$이다.`,
          ],
        };
      },
      check([c, z, k]) {
        const add = C(c);
        let v = C(z);
        const one = plus(conj(v), add);
        for (let i = 0; i < int(k); i++) v = plus(conj(v), add);
        return res(v, one, eq("\\overline{c}+c", plus(conj(add), add)));
      },
    }),
    spec({
      key: "conjugate-satisfies-same-cubic",
      format: "서술형",
      difficulty: "심화상",
      title: "켤레복소수도 만족하는 삼차 등식",
      ability: "reasoning",
      plan: "계수가 실수인 등식의 켤레를 구하여 두 등식을 만들고 변끼리 빼서 계수를 정한다.",
      why: "세제곱을 직접 계산하지 않고 두 등식의 차를 인수분해하여 합과 곱으로 계수를 나타내야 한다.",
      concepts: [1, 4],
      pre: ["h1-01-11-c2", LAWS],
      prompt: `두 실수 $p$, $q$와 복소수 $z=@$에 대하여 $z^3+pz+q=0$이다. $(${B})^3+p${B}+q=0$도 성립함을 보이고, 두 등식을 이용하여 $p$, $q$의 값을 구하시오.`,
      args: [[[1, 2]], [[2, -1]], [[-1, 3]], [[1, -1]], [[-3, 2]]] as [z: Z][],
      make(z: Z) {
        const [a] = z;
        const [N, s] = [size(z), 2 * a];
        const [p, q] = [N - s * s, N * s];
        return {
          branch: p > 0 ? "일차항의 계수가 양수" : "일차항의 계수가 음수",
          slots: [zt(z)],
          answer: `$p=${p}$, $q=${q}$`,
          steps: [
            `$z^3+pz+q=0$의 양변의 켤레복소수는 서로 같다. 켤레복소수의 성질에서 곱과 합의 켤레복소수는 각각의 켤레복소수의 곱과 합이고, 실수 $p$, $q$의 켤레복소수는 자기 자신이므로 $(${B})^3+p${B}+q=0$이다.`,
            [
              `$${B}=${zt(flip(z))}$이므로 $z+${B}=${s}$, $z${B}=${N}$이다.`,
              `켤레복소수와의 합과 곱 가운데 하나를 구했다.`,
              `두 부분의 제곱을 이용하여 곱을 구해도 된다.`,
              `곱을 두 제곱의 차로 계산하였다.`,
            ],
            `두 등식을 변끼리 빼면 $z^3-(${B})^3+p(z-${B})=0$이고, 인수분해하면 $(z-${B})\\{z^2+z${B}+(${B})^2+p\\}=0$이다. $z$는 허수이므로 $z-${B}$는 $0$이 아니다.`,
            [
              `따라서 $p=-\\{z^2+z${B}+(${B})^2\\}=-\\{(z+${B})^2-z${B}\\}=-(${wrap(s)}^2-${N})=${p}$이다.`,
              `$p$를 합과 곱의 식으로 나타냈다.`,
              `$z^3$을 직접 계산하여 허수부분을 견주어도 된다.`,
              `괄호 앞의 음의 부호를 빠뜨렸다.`,
            ],
            [
              `$z^2+p=-z${B}-(${B})^2=-${B}(z+${B})$이므로 $q=-z(z^2+p)=z${B}(z+${B})=${N}\\times ${wrap(s)}=${q}$이다.`,
              `$q$를 $z$와 $p$의 식으로 나타냈다.`,
              `구한 $p$의 값을 처음 등식에 넣어 계산해도 된다.`,
              `$q$를 이항할 때 부호를 바꾸지 않았다.`,
            ],
          ],
        };
      },
      check([t]) {
        const z = C(t);
        need(!isNil(im(z)));
        const cube = mul(mul(z, z), z);
        const f = plus(plus(cube, mulSum(E("p"), z)), E("q"));
        const [p, q] = solve([re(f), im(f)], ["p", "q"]).map((v) =>
          int(rat(v)),
        );
        return res(
          `$p=${p}$, $q=${q}$`,
          [
            eq(B, conj(z)),
            eq(`z+${B}`, plus(z, conj(z))),
            eq(`z${B}`, norm(z)),
          ],
          eq("p", p),
          eq("q", q),
        );
      },
    }),
    spec({
      key: "coprime-parts-with-whole-quotient",
      format: "서술형",
      difficulty: "심화상",
      title: "켤레복소수로 나눈 몫의 두 부분이 정수가 되는 자연수",
      ability: "problem_solving",
      plan: "몫을 두 부분으로 나타내고 서로소라는 조건으로 분모가 될 수 있는 약수를 가려낸다.",
      why: "두 부분이 정수라는 조건에서 약수 조건을 이끌어 내고 그 조건이면 충분한지도 확인해야 한다.",
      concepts: [2, 4],
      pre: ["m1-01-03-c4", DIVIDE],
      prompt: `서로소인 두 자연수 $a$, $b$에 대하여 $z=a+bi$이다. $\\dfrac{@z}{${B}}$의 실수부분과 허수부분이 모두 정수가 되는 순서쌍 $(a, b)$를 모두 구하고, 그 과정을 서술하시오.`,
      args: [[5], [3], [13], [17], [25]] as [M: number][],
      make(M: number) {
        const good = (v: number) =>
          lattice(v).filter(([a, b]) => a > 0 && b > 0 && gcd(a, b) === 1);
        const sums = range(2, 2 * M).filter(
          (v) => (2 * M) % v === 0 && good(v).length,
        );
        const pairs = sums.flatMap(good);
        return {
          branch: pairs.length > 1 ? "순서쌍이 여럿임" : "순서쌍이 하나뿐임",
          slots: [M],
          answer: list(pairs.map((v) => pt(...v))),
          steps: [
            `분모와 분자에 $z$를 곱하면 $\\dfrac{${M}z}{${B}}=\\dfrac{${M}z^2}{z${B}}$이다. 따라서 실수부분은 $\\dfrac{${M}(a^2-b^2)}{a^2+b^2}$, 허수부분은 $\\dfrac{${2 * M}ab}{a^2+b^2}$이다.`,
            [
              `실수부분이 정수이면 여기에 $${M}$을 더한 $\\dfrac{${2 * M}a^2}{a^2+b^2}$도 정수이다. $a$, $b$가 서로소이므로 $a^2$과 $a^2+b^2$도 서로소이다. 그러므로 $a^2+b^2$은 $${2 * M}$의 약수이다.`,
              `두 부분을 $a$, $b$의 분수로 바르게 나타냈다.`,
              `$${M}$에서 실수부분을 뺀 수를 이용해도 된다.`,
              `서로소라는 조건을 쓰지 않고 약수라고 하였다.`,
            ],
            [
              `$${2 * M}$의 약수 가운데 서로소인 두 자연수의 제곱의 합인 것을 찾는다. ${sums.map((v) => `$a^2+b^2=${v}$이면 순서쌍은 ${list(good(v).map((w) => pt(...w)))}`).join("이고, ")}이다. 다른 약수는 이렇게 나타낼 수 없다.`,
              `알맞은 약수를 하나 이상 찾았다.`,
              `$a$의 값을 작은 수부터 넣어 찾아도 된다.`,
              `두 수의 차례를 바꾼 순서쌍을 빠뜨렸다.`,
            ],
            [
              `거꾸로 $a^2+b^2$이 $${2 * M}$의 약수라 한다. $a^2+b^2$이 홀수이면 $${M}$의 약수이므로 두 부분이 모두 정수이다. $a^2+b^2$이 짝수이면 $a$, $b$는 모두 홀수이고 $a^2-b^2$과 $2ab$가 짝수이므로 이때에도 두 부분이 모두 정수이다. 예를 들어 $a=b=1$이면 몫은 $\\dfrac{${M}(1+i)}{1-i}=${M}i$이다.`,
              `찾은 순서쌍이 조건에 맞는지 확인하였다.`,
              `찾은 순서쌍을 하나씩 넣어 두 부분을 계산해도 된다.`,
              `약수라는 조건만으로 답을 정하고 확인하지 않았다.`,
            ],
            `그러므로 구하는 순서쌍은 ${list(pairs.map((v) => pt(...v)))}이다.`,
          ],
        };
      },
      check([m]) {
        const M = int(m);
        const r = range(1, Math.ceil(Math.sqrt(2 * M)) + 3);
        const hits = r
          .flatMap((a) => r.map((b) => [a, b] as const))
          .filter(
            ([a, b]) =>
              !range(2, Math.min(a, b)).some(
                (d) => a % d === 0 && b % d === 0,
              ) &&
              (M * (a * a - b * b)) % (a * a + b * b) === 0 &&
              (M * 2 * a * b) % (a * a + b * b) === 0,
          );
        need(hits.length > 0);
        return res(
          hits.map(([a, b]) => `$(${a}, ${b})$`).join(", "),
          2 * M,
          [...new Set(hits.map(([a, b]) => a * a + b * b))].map((v) =>
            eq("a^2+b^2", v),
          ),
          mul(n(M), E("i")),
        );
      },
    }),
  ],
};
