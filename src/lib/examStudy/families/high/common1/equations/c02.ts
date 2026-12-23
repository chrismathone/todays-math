/** HC10202 복소수의 연산. 부호를 바꾼 수를 곱해 나누되 켤레복소수의 이름과 성질, i의 거듭제곱의 규칙은 다음 차시로 미룬다. */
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
  scale,
  solve,
  times as mulSum,
  val,
  type Sum,
} from "../../check";
import { P, sgn } from "../../mp";
import { spec, type HighLessonSpecs } from "../../spec";
import { boxed, list, near } from "../kit";
import { C, bothRoots, div, im, mul, re, show } from "./check";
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
  size,
  zadd,
  zmul,
  zover,
  zp,
  zsub,
  zt,
  type Z,
} from "./kit";

const SYSTEM = "m2-03-02-c3";
const FACTOR = "m3-02-02-c7";
const SOLVE2 = "m3-03-01-c5";
const EXPAND = "m3-02-01-c1";
const RATIONAL = "m3-02-01-c8";
const EQUAL = "h1-02-01-c1";
const PARTS = "h1-02-01-c3";
const KINDS = "h1-02-01-c4";

const X = P.v("x");
const Y = P.v("y");
const K = P.v("k");
/** ax+by-c */
const row = (a: number, b: number, c: number) =>
  X.times(a).plus(Y.times(b)).minus(c);
const lead = (v: number) => (v === 1 ? "" : v === -1 ? "-" : `${v}`);
const solveXY = (f: Sum, g: Sum) =>
  solve([f, g], ["x", "y"]).map((v) => int(rat(v)));
const kindOf = (z: Z) => (z[1] ? (z[0] ? "둘 다 있음" : "순허수") : "실수");
const sumParts = (z: Sum) => plus(re(z), im(z));
const pair = (a: number, b: number) => `(${a}, ${b})`;
const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);
/** 0이 아닌 수로 나눌 때만 뜻이 있다. */
const nonzero = (z: Sum) => need(!isNil(z), "0으로 나눌 수 없습니다.");

export const c02: HighLessonSpecs = {
  lesson: "HC10202",
  specs: [
    /* ── 기본 ── */
    spec({
      key: "combine-multiples",
      format: "객관식",
      difficulty: "기본",
      title: "실수배한 두 복소수의 합과 차",
      ability: "calculation",
      plan: "괄호 앞의 실수를 두 부분에 모두 곱한 뒤 같은 부분끼리 모은다.",
      why: "음수를 곱할 때 허수부분의 부호까지 바꾸어야 한다.",
      concepts: [2],
      pre: ["m1-03-03-c5", PARTS],
      prompt: "$@(@)@(@)$를 계산한 복소수의 실수부분과 허수부분의 합은?",
      args: [
        [2, [3, -1], -3, [1, 2]],
        [3, [2, 1], 2, [-1, 4]],
        [4, [1, -2], -2, [3, -5]],
        [5, [1, 1], -4, [2, -1]],
        [2, [-4, 3], 3, [1, -3]],
      ] as [u: number, z: Z, v: number, w: Z][],
      make(u: number, z: Z, v: number, w: Z) {
        const [A, B] = [zmul([u, 0], z), zmul([v, 0], w)];
        const s = zadd(A, B);
        const bad = zadd(A, [B[0], -B[1]]);
        const r = s[0] + s[1];
        return {
          branch: v < 0 ? "음수를 곱하여 뺌" : "양수를 곱하여 더함",
          slots: [u, zt(z), sgn(v), zt(w)],
          answer: `$${r}$`,
          steps: [
            `괄호 앞의 실수를 실수부분과 허수부분에 모두 곱하면 $${u}(${zt(z)})=${zt(A)}$, $${v}(${zt(w)})=${zt(B)}$이다.`,
            `실수부분끼리 더하면 $${A[0]}${sgn(B[0])}=${s[0]}$이고, 허수부분끼리 더하면 $${A[1]}${sgn(B[1])}=${s[1]}$이다.`,
            `따라서 계산한 복소수는 $${zt(s)}$이고, 두 부분의 합은 $${s[0]}${sgn(s[1])}=${r}$이다.`,
          ],
          wrong: [
            [
              bad[0] + bad[1],
              "뒤의 괄호를 풀 때 허수부분의 부호를 바꾸지 않았다.",
            ],
            [s[0] - s[1], "허수부분을 더하지 않고 뺐다."],
            [
              s[0] + A[1] + w[1],
              "뒤의 괄호에서 허수부분에 수를 곱하지 않았다.",
            ],
            [s[0], "실수부분만 답으로 썼다."],
            ...near(r, "두 부분을 더할 때 계산을 잘못했다."),
          ],
        };
      },
      check([u, z, v, w]) {
        const s = plus(scale(C(z), int(u)), scale(C(w), int(v)));
        return res(sumParts(s), s);
      },
    }),
    spec({
      key: "product-parts",
      format: "객관식",
      difficulty: "기본",
      title: "두 복소수의 곱의 두 부분",
      ability: "calculation",
      plan: "분배법칙으로 전개하고 허수단위의 제곱을 -1로 바꾸어 두 부분을 읽는다.",
      why: "허수부분끼리의 곱이 실수부분에 부호가 바뀌어 더해진다.",
      concepts: [3],
      pre: [EXPAND, EQUAL],
      prompt: "두 실수 $a$, $b$에 대하여 $(@)(@)=a+bi$일 때, $a@b$의 값은?",
      args: [
        [[2, 1], [3, -2], 1],
        [[1, 4], [2, 3], -1],
        [[3, -1], [1, -5], 1],
        [[-2, 3], [4, 1], 2],
        [[5, 2], [1, -1], -3],
      ] as [z: Z, w: Z, v: number][],
      make(z: Z, w: Z, v: number) {
        const m = zmul(z, w);
        const f = (a: number, b: number) => a + v * b;
        const r = f(...(m as [number, number]));
        const [ac, bd] = [z[0] * w[0], z[1] * w[1]];
        return {
          branch: bd < 0 ? "실수부분이 커짐" : "실수부분이 작아짐",
          slots: [zt(z), zt(w), sgn(v)],
          answer: `$${r}$`,
          steps: [
            `분배법칙으로 전개하면 $${product(z, w)}$이다. 여기에서 $i^2=-1$이므로 $i^2$이 있는 항은 실수부분에 더해진다.`,
            `$a$, $b$가 실수이므로 두 부분을 각각 견주면 $a=${m[0]}$, $b=${m[1]}$이다.`,
            `따라서 $a${v === 1 ? "+" : v === -1 ? "-" : sgn(v)}b=${m[0]}${v < 0 ? "-" : "+"}${Math.abs(v) === 1 ? "" : `${Math.abs(v)}\\times `}${m[1] < 0 ? `(${m[1]})` : m[1]}=${r}$이다.`,
          ],
          wrong: [
            [f(ac + bd, m[1]), "$i^2$을 $1$로 계산했다."],
            [f(ac, m[1]), "허수부분끼리의 곱을 실수부분에 넣지 않았다."],
            [f(ac, bd), "실수부분끼리, 허수부분끼리만 곱했다."],
            [f(m[1], m[0]), "실수부분과 허수부분을 바꾸어 읽었다."],
            ...near(r, "식의 값을 계산할 때 덧셈을 잘못했다."),
          ],
        };
      },
      check([z, w, v]) {
        const m = mul(C(z), C(w));
        return res(
          plus(re(m), scale(im(m), int(v))),
          eq("a", re(m)),
          eq("b", im(m)),
        );
      },
    }),
    spec({
      key: "quotient-standard-form",
      format: "단답형",
      difficulty: "기본",
      title: "복소수의 나눗셈",
      ability: "calculation",
      plan: "분모의 허수부분의 부호를 바꾼 수를 분모와 분자에 곱하여 분모를 실수로 고친다.",
      why: "분모와 분자에 같은 수를 곱해야 하고 전개할 때 부호를 바르게 써야 한다.",
      concepts: [1],
      pre: [RATIONAL, "m1-03-03-c4"],
      prompt: "$\\dfrac{@}{@}$를 $a+bi$ 꼴로 나타내시오. ($a$, $b$는 실수)",
      args: [
        [
          [3, -2],
          [2, 1],
        ],
        [
          [2, 1],
          [1, -3],
        ],
        [
          [-2, -3],
          [0, 2],
        ],
        [
          [-1, 2],
          [3, -2],
        ],
        [
          [1, 4],
          [0, -3],
        ],
      ] as [q: Z, w: Z][],
      make(q: Z, w: Z) {
        const z = zmul(q, w);
        const c = flip(w);
        return {
          branch: w[0] ? "분모에 두 부분이 모두 있음" : "분모가 순허수",
          slots: [zt(z), zt(w)],
          answer: `$${zt(q)}$`,
          steps: [
            w[0]
              ? `$(${zt(w)})(${zt(c)})=${w[0]}^2+${Math.abs(w[1])}^2=${size(w)}$이므로 분모와 분자에 $${zt(c)}$를 곱하면 분모가 실수가 된다.`
              : `$i^2=-1$이므로 분모와 분자에 $i$를 곱하면 분모가 실수가 된다.`,
            `$${quotient(z, w)}$이다.`,
            `실제로 $${product(w, q)}$로 분자와 같으므로 계산이 맞다.`,
          ],
        };
      },
      check([z, w]) {
        nonzero(C(w));
        const r = div(C(z), C(w));
        return res(r, C(z));
      },
    }),
    spec({
      key: "square-plus-multiple",
      format: "단답형",
      difficulty: "기본",
      title: "복소수의 제곱이 있는 식의 계산",
      ability: "calculation",
      plan: "곱셈 공식으로 제곱을 먼저 계산하고 나머지 항과 두 부분을 모은다.",
      why: "제곱을 전개할 때 가운데 항과 허수단위의 제곱을 모두 바르게 써야 한다.",
      concepts: [2, 3],
      pre: ["m3-02-01-c3", "m3-02-01-c4"],
      prompt: "$(@)^2@(@)$를 계산하시오.",
      args: [
        [[2, -3], 4, [1, 3]],
        [[3, 1], -2, [4, 3]],
        [[1, 4], 5, [3, -1]],
        [[4, -1], -3, [5, 2]],
        [[2, 5], 7, [3, -2]],
      ] as [z: Z, v: number, w: Z][],
      make(z: Z, v: number, w: Z) {
        const [A, B] = [zmul(z, z), zmul([v, 0], w)];
        const s = zadd(A, B);
        return {
          branch: kindOf(s),
          slots: [zt(z), sgn(v), zt(w)],
          answer: `$${zt(s)}$`,
          steps: [
            `제곱을 전개하면 $(${zt(z)})^2=${z[0] ** 2}${sgn(2 * z[0] * z[1])}i${sgn(z[1] ** 2)}i^2=${zt(A)}$이다.`,
            `괄호 앞의 수를 두 부분에 모두 곱하면 $${v}(${zt(w)})=${zt(B)}$이다.`,
            `실수부분은 $${A[0]}${sgn(B[0])}=${s[0]}$, 허수부분은 $${A[1]}${sgn(B[1])}=${s[1]}$이므로 계산한 결과는 $${zt(s)}$이다.`,
          ],
        };
      },
      check([z, v, w]) {
        const a = mul(C(z), C(z));
        const b = scale(C(w), int(v));
        return res(plus(a, b), [a, b]);
      },
    }),
    spec({
      key: "product-real-part-explained",
      format: "서술형",
      difficulty: "기본",
      title: "두 복소수의 차와 곱",
      ability: "understanding",
      plan: "차는 같은 부분끼리 계산하고 곱은 전개하여 허수부분끼리의 곱이 실수가 됨을 밝힌다.",
      why: "뺄셈과 곱셈의 계산 방법이 다른 까닭을 허수단위의 제곱으로 설명해야 한다.",
      concepts: [2, 3],
      pre: [EXPAND, PARTS],
      prompt:
        "두 복소수 $z=@$, $w=@$에 대하여 $z-w$와 $zw$를 각각 구하고, $zw$의 실수부분이 $z$, $w$의 실수부분의 곱과 같지 않은 까닭을 서술하시오.",
      args: [
        [
          [3, 2],
          [1, -4],
        ],
        [
          [2, -5],
          [3, -1],
        ],
        [
          [-1, 3],
          [2, 2],
        ],
        [
          [4, 1],
          [-2, 3],
        ],
        [
          [5, -2],
          [1, 3],
        ],
      ] as [z: Z, w: Z][],
      make(z: Z, w: Z) {
        const [d, m] = [zsub(z, w), zmul(z, w)];
        const [ac, bd] = [z[0] * w[0], z[1] * w[1]];
        return {
          branch: bd < 0 ? "실수부분의 곱보다 큼" : "실수부분의 곱보다 작음",
          slots: [zt(z), zt(w)],
          answer: `$z-w=${zt(d)}$, $zw=${zt(m)}$`,
          steps: [
            `뺄셈은 실수부분끼리, 허수부분끼리 계산한다. 곱셈은 분배법칙으로 전개한 뒤 $i^2$을 $-1$로 바꾼다.`,
            [
              `$z-w=(${zt(z)})-(${zt(w)})=${zt(d)}$이다.`,
              `두 부분 가운데 한 부분의 차를 바르게 구했다.`,
              `$z$에 $-w$를 더하는 것으로 계산해도 된다.`,
              `빼는 수의 허수부분의 부호를 바꾸지 않았다.`,
            ],
            [
              `$zw=${product(z, w)}$이다.`,
              `네 항으로 바르게 전개했다.`,
              `실수부분과 허수부분을 구하는 식에 바로 넣어도 된다.`,
              `$i^2$을 $1$로 계산하였다.`,
            ],
            [
              `두 실수부분의 곱은 $${z[0] < 0 ? `(${z[0]})` : z[0]}\\times ${w[0] < 0 ? `(${w[0]})` : w[0]}=${ac}$이다. 그런데 두 허수부분에서 나온 항도 $${bd}i^2=${-bd}$로 실수가 된다.`,
              `허수부분끼리의 곱이 실수가 됨을 밝혔다.`,
              `전개식에서 $i$가 없는 항을 모두 찾아 설명해도 된다.`,
              `허수부분끼리의 곱을 허수라고 하였다.`,
            ],
            `따라서 $zw$의 실수부분은 $${ac}${sgn(-bd)}=${m[0]}$으로, 두 실수부분의 곱 $${ac}$과 같지 않다.`,
          ],
        };
      },
      check([a, b]) {
        const [z, w] = [C(a), C(b)];
        const m = mul(z, w);
        need(!isNil(mulSum(im(z), im(w))));
        return res(
          `$z-w=${show(minus(z, w))}$, $zw=${show(m)}$`,
          eq("z-w", minus(z, w)),
          eq("zw", m),
          [mulSum(re(z), re(w)), minus(n(0), mulSum(im(z), im(w)))],
        );
      },
    }),
    spec({
      key: "make-denominator-real",
      format: "서술형",
      difficulty: "기본",
      title: "분모를 실수로 고치는 까닭과 나눗셈",
      ability: "understanding",
      plan: "곱한 수가 분모를 실수로 만드는지 먼저 확인하고 분자에도 같은 수를 곱한다.",
      why: "분모가 실수가 되는 까닭을 전개식에서 허수부분이 사라지는 것으로 보여야 한다.",
      concepts: [1, 3],
      pre: [RATIONAL, "m3-02-01-c5"],
      prompt:
        "$\\dfrac{@}{@}$를 계산하려고 분모와 분자에 $@$를 곱하였다. 분모가 실수가 됨을 보이고, 계산한 결과를 $a+bi$ 꼴로 나타내시오. ($a$, $b$는 실수)",
      args: [
        [
          [2, -1],
          [1, 2],
        ],
        [
          [1, 3],
          [3, -1],
        ],
        [
          [-3, 1],
          [2, 3],
        ],
        [
          [4, -1],
          [0, 2],
        ],
        [
          [2, 5],
          [0, -4],
        ],
      ] as [q: Z, w: Z][],
      make(q: Z, w: Z) {
        const z = zmul(q, w);
        const c: Z = w[0] ? flip(w) : [0, 1];
        const [N, top] = [zmul(w, c)[0], zmul(z, c)];
        return {
          branch: w[0] ? "분모에 두 부분이 모두 있음" : "분모가 순허수",
          slots: [zt(z), zt(w), zt(c)],
          answer: `$${zt(q)}$`,
          steps: [
            `$0$이 아닌 같은 수를 분모와 분자에 곱하면 분수의 값은 변하지 않는다.`,
            [
              `분모는 $${w[0] ? product(w, c) : `${zp(w)}\\times i=${w[1]}i^2=${N}$`.slice(0, -1)}$${w[0] ? "이다. 전개할 때 $i$가 있는 두 항의 합이 $0$이 되므로 실수만 남는다." : "이다. $i^2$이 실수이므로 분모도 실수이다."}`,
              `분모의 곱을 바르게 전개했다.`,
              w[0]
                ? `합과 차의 곱을 구하는 곱셈 공식을 써도 된다.`
                : `분모에 $-i$를 곱하여 실수로 고쳐도 된다.`,
              `$i^2$을 $-1$로 바꾸지 않았다.`,
            ],
            [
              `분자는 $${w[0] ? product(z, c) : `(${zt(z)})i=${expand2(z)}=${zt(top)}`}$이다.`,
              `분자에도 같은 수를 곱했다.`,
              `분자를 두 항으로 나누어 각각 곱해도 된다.`,
              `분모에만 수를 곱하고 분자는 그대로 두었다.`,
            ],
            [
              `따라서 $\\dfrac{${zt(z)}}{${zt(w)}}=\\dfrac{${zt(top)}}{${N}}=${zt(q)}$이다.`,
              `분모가 실수인 분수로 바르게 고쳤다.`,
              `실수부분과 허수부분을 분모로 각각 나누어 써도 된다.`,
              `한 부분만 분모로 나누었다.`,
            ],
            `구한 수에 분모를 곱하면 $${product(w, q)}$로 처음의 분자가 되므로 결과가 맞다.`,
          ],
        };
      },
      check([a, b, d]) {
        const [z, w, c] = [C(a), C(b), C(d)];
        const N = mul(w, c);
        need(isNil(im(N)) && !isNil(N), "분모가 실수가 되지 않습니다.");
        const r = div(z, w);
        return res(r, N, mul(z, c), r);
      },
    }),
    /* ── 응용 ── */
    spec({
      key: "sum-of-two-quotients",
      format: "객관식",
      difficulty: "응용",
      title: "두 나눗셈의 합",
      ability: "calculation",
      plan: "두 분수의 분모를 각각 실수로 고친 뒤 실수부분끼리, 허수부분끼리 더한다.",
      why: "분모가 서로 다르므로 곱할 수를 각각 정해야 하고 한 번의 부호 실수가 답을 바꾼다.",
      concepts: [1, 2],
      pre: [RATIONAL, "m1-03-03-c7"],
      prompt: "$\\dfrac{@}{@}+\\dfrac{@}{@}$를 계산한 값은?",
      args: [
        [
          [2, -1],
          [1, 1],
          [1, 3],
          [2, -1],
        ],
        [
          [3, 2],
          [1, -2],
          [-3, 1],
          [1, 1],
        ],
        [
          [1, -4],
          [2, 1],
          [2, 4],
          [1, -1],
        ],
        [
          [-1, 2],
          [3, 1],
          [4, 1],
          [1, 2],
        ],
        [
          [2, 5],
          [1, -1],
          [-2, -2],
          [2, 3],
        ],
      ] as [q: Z, w: Z, r: Z, v: Z][],
      make(q: Z, w: Z, r: Z, v: Z) {
        const [z, u] = [zmul(q, w), zmul(r, v)];
        const s = zadd(q, r);
        return {
          branch: kindOf(s),
          slots: [zt(z), zt(w), zt(u), zt(v)],
          answer: `$${zt(s)}$`,
          steps: [
            `각 분수에서 분모의 허수부분의 부호를 바꾼 수를 분모와 분자에 곱하면 분모가 실수가 된다.`,
            `앞의 분수는 $${quotient(z, w)}$이다.`,
            `뒤의 분수는 $${quotient(u, v)}$이다.`,
            `두 결과를 더하면 $(${zt(q)})+(${zt(r)})=${zt(s)}$이다.`,
          ],
          wrong: [
            [zt(zadd(q, flip(r))), "뒤의 분수에서 허수부분의 부호를 틀렸다."],
            [zt(zadd(flip(q), r)), "앞의 분수에서 허수부분의 부호를 틀렸다."],
            [zt(zsub(q, r)), "두 분수를 더하지 않고 뺐다."],
            [zt(q), "앞의 분수만 계산했다."],
            [zt(r), "뒤의 분수만 계산했다."],
            ...nearz(s, "두 부분을 모을 때 계산을 잘못했다."),
          ],
        };
      },
      check([a, b, c, d]) {
        nonzero(C(b));
        nonzero(C(d));
        const [q, r] = [div(C(a), C(b)), div(C(c), C(d))];
        return res(plus(q, r), [q, r]);
      },
    }),
    spec({
      key: "real-coefficients-of-combination",
      format: "객관식",
      difficulty: "응용",
      title: "실수를 곱하여 만든 등식에서 두 실수의 값",
      ability: "calculation",
      plan: "좌변을 두 부분으로 정리하고 서로 같을 조건으로 연립방정식을 만든다.",
      why: "두 복소수에 곱한 실수를 분배하여 두 부분을 새로 정리한 뒤에야 등식을 견줄 수 있다.",
      concepts: [2, 4],
      pre: [SYSTEM, EQUAL],
      prompt: "두 실수 $x$, $y$가 $(@)x+(@)y=@$를 만족할 때, $xy$의 값은?",
      args: [
        [[2, 1], [1, -3], 2, 3],
        [[1, 2], [3, 1], 4, -1],
        [[3, -1], [2, 1], -1, 5],
        [[1, 1], [1, -2], 3, 2],
        [[2, 3], [-1, 1], -2, -3],
      ] as [z: Z, w: Z, x: number, y: number][],
      make(z: Z, w: Z, x: number, y: number) {
        const s = zadd(zmul([x, 0], z), zmul([y, 0], w));
        const [F, G] = [row(z[0], w[0], s[0]), row(z[1], w[1], s[1])];
        const [f, g] = [F.plus(s[0]).tex, G.plus(s[1]).tex];
        return {
          branch: x * y > 0 ? "두 실수의 부호가 같음" : "두 실수의 부호가 다름",
          slots: [zt(z), zt(w), zt(s)],
          answer: `$${x * y}$`,
          steps: [
            `좌변을 실수부분과 허수부분으로 정리하면 $(${f})+(${g})i$이다.`,
            `$x$, $y$가 실수이므로 두 부분을 각각 견주면 $${f}=${s[0]}$, $${g}=${s[1]}$이다.`,
            `${elim(F, G)}이다.`,
            `따라서 $xy=${x < 0 ? `(${x})` : x}\\times ${y < 0 ? `(${y})` : y}=${x * y}$이다.`,
          ],
          wrong: [
            [-x * y, "한 문자의 부호를 반대로 구했다."],
            [x + y, "두 수를 곱하지 않고 더했다."],
            [x, "$x$의 값만 답으로 썼다."],
            [y, "$y$의 값만 답으로 썼다."],
            ...near(x * y, "연립방정식을 풀 때 계산을 잘못했다."),
          ],
        };
      },
      check([a, b, c]) {
        const f = minus(plus(mulSum(C(a), E("x")), mulSum(C(b), E("y"))), C(c));
        const [x, y] = solveXY(re(f), im(f));
        return res(x * y, [eq("x", x), eq("y", y)]);
      },
    }),
    spec({
      key: "solve-for-complex-unknown",
      format: "단답형",
      difficulty: "응용",
      title: "복소수를 미지수로 하는 등식",
      ability: "calculation",
      plan: "미지수가 있는 항을 한 변으로 모아 계수로 묶고 그 계수로 나눈다.",
      why: "미지수의 계수가 복소수이므로 계수를 뺄셈으로 모은 뒤 나눗셈까지 해야 한다.",
      concepts: [1, 2],
      pre: ["m1-03-06-c5", "m3-02-02-c3"],
      prompt: "$(@)z=@z+@$를 만족하는 복소수 $z$를 구하시오.",
      args: [
        [
          [3, 1],
          [2, 0],
          [2, -1],
        ],
        [
          [2, 3],
          [0, 1],
          [1, -1],
        ],
        [
          [4, -1],
          [1, 0],
          [2, 1],
        ],
        [
          [1, 2],
          [3, 0],
          [1, -2],
        ],
        [
          [5, -2],
          [0, -1],
          [1, 1],
        ],
      ] as [A: Z, B: Z, z: Z][],
      make(A: Z, B: Z, z: Z) {
        const D = zsub(A, B);
        const c = zmul(D, z);
        return {
          branch: B[1] ? "우변의 계수가 순허수" : "우변의 계수가 실수",
          slots: [zt(A), zt(B), zt(c)],
          answer: `$${zt(z)}$`,
          steps: [
            `$z$가 있는 항을 좌변으로 모으면 $\\{(${zt(A)})-${zp(B)}\\}z=${zt(c)}$이고, 괄호 안을 정리하면 $(${zt(D)})z=${zt(c)}$이다.`,
            `양변을 $${zt(D)}$로 나누면 $z=${quotient(c, D)}$이다.`,
            `이 값을 넣으면 좌변은 $${product(A, z)}$이고 우변도 $${zt(zadd(zmul(B, z), c))}$이므로 등식이 성립한다.`,
          ],
        };
      },
      check([a, b, c]) {
        const D = minus(C(a), C(b));
        nonzero(D);
        const z = div(C(c), D);
        return res(z, [eq("z", z), mul(C(a), z)]);
      },
    }),
    spec({
      key: "real-product-value",
      format: "단답형",
      difficulty: "응용",
      title: "곱이 실수가 될 때의 값",
      ability: "calculation",
      plan: "곱을 문자에 대하여 두 부분으로 정리하고 허수부분이 0인 값을 다시 넣는다.",
      why: "곱한 뒤의 허수부분을 새로 구해야 하며 처음 두 수의 허수부분만 보아서는 안 된다.",
      concepts: [3],
      pre: ["m1-03-06-c5", KINDS],
      prompt:
        "실수 $k$에 대하여 $(@)(@)$가 실수일 때, 그 실수의 값을 구하시오.",
      args: [
        [0, 3, [2, -1]],
        [0, -2, [1, 2]],
        [0, 4, [3, 2]],
        [1, 4, [2, 1]],
        [1, 6, [3, -2]],
      ] as [type: number, m: number, w: Z][],
      make(type: number, m: number, w: Z) {
        const [c, d] = w;
        const first = type ? `${m}+ki` : `k${m > 0 ? "+" : ""}${cnum(0, m)}`;
        const R = type ? K.times(-d).plus(m * c) : K.times(c).plus(-m * d);
        const I = type ? K.times(c).plus(m * d) : K.times(d).plus(m * c);
        const k = type ? (-m * d) / c : (-m * c) / d;
        const r = R.put("k", k).n;
        return {
          branch: type ? "허수부분에 문자가 있음" : "실수부분에 문자가 있음",
          slots: [first, zt(w)],
          answer: `$${r}$`,
          steps: [
            `$k$가 실수이므로 곱을 전개하여 두 부분으로 정리하면 $(${first})(${zt(w)})=(${R.tex})+(${I.tex})i$이다.`,
            `이 수가 실수이려면 허수부분이 $0$이어야 하므로 $${I.tex}=0$에서 $k=${k}$이다.`,
            `이때 곱은 실수부분과 같으므로 $${R.tex}$에 $k=${k}$를 넣어 $${r}$을 얻는다.`,
          ],
        };
      },
      check([a, b]) {
        const m = mul(C(a), C(b));
        const [k] = solve([im(m)], ["k"]);
        return res(put(re(m), "k", rat(k)), [eq("k", k), re(m)]);
      },
    }),
    spec({
      key: "pure-quotient-value",
      format: "서술형",
      difficulty: "응용",
      title: "나눗셈의 결과가 순허수일 조건",
      ability: "problem_solving",
      plan: "분모를 실수로 고쳐 두 부분을 문자의 식으로 쓰고 순허수의 두 조건을 확인한다.",
      why: "나눈 결과의 실수부분이 0일 뿐 아니라 허수부분이 0이 아님까지 확인해야 한다.",
      concepts: [1],
      pre: ["m1-03-06-c5", KINDS],
      prompt:
        "실수 $k$에 대하여 $\\dfrac{@}{@}$가 순허수이다. $k$의 값과 이 순허수를 구하고, 그 과정을 서술하시오.",
      args: [
        [0, 6, [3, 2]],
        [0, 5, [1, -2]],
        [1, 3, [2, 1]],
        [1, 4, [1, -2]],
        [0, -4, [2, 3]],
      ] as [type: number, m: number, w: Z][],
      make(type: number, m: number, w: Z) {
        const [[c, d], N, f] = [w, size(w), flip(w)];
        const first = type ? `${m}+ki` : `k${m > 0 ? "+" : ""}${cnum(0, m)}`;
        const R = type ? K.times(d).plus(m * c) : K.times(c).plus(m * d);
        const I = type ? K.times(c).plus(-m * d) : K.times(-d).plus(m * c);
        const k = type ? (-m * c) / d : (-m * d) / c;
        const v = I.put("k", k).n;
        const ans = zover([0, v], N);
        return {
          branch: type ? "허수부분에 문자가 있음" : "실수부분에 문자가 있음",
          slots: [first, zt(w)],
          answer: `$k=${k}$, $${ans}$`,
          steps: [
            `분모와 분자에 $${zt(f)}$를 곱하면 분모는 $(${zt(w)})(${zt(f)})=${N}$으로 실수가 된다.`,
            [
              `분자는 $(${first})(${zt(f)})=(${R.tex})+(${I.tex})i$이다.`,
              `분자를 전개하고 $i^2=-1$을 썼다.`,
              `주어진 수를 $ti$로 놓고 양변에 분모를 곱해도 된다.`,
              `전개할 때 $i^2$이 있는 항의 부호를 틀렸다.`,
            ],
            [
              `$k$가 실수이고 분모 $${N}$은 양수이므로, 순허수이려면 $${R.tex}=0$이어야 한다. 따라서 $k=${k}$이다.`,
              `실수부분이 $0$이라는 식을 세웠다.`,
              `실수부분 전체를 분수로 쓴 뒤 $0$으로 놓아도 된다.`,
              `허수부분을 $0$으로 놓았다.`,
            ],
            [
              `$k=${k}$이면 $${I.tex}$의 값은 $${v}$이다. 이 값은 $0$이 아니므로 순허수가 되고, 그 수는 $\\dfrac{${cnum(0, v)}}{${N}}=${ans}$이다.`,
              `$k$의 값을 허수부분에 넣었다.`,
              `$k$의 값을 처음 분수에 넣어 다시 나누어도 된다.`,
              `허수부분이 $0$이 아닌지 확인하지 않았다.`,
            ],
            `그러므로 $k=${k}$이고 구하는 순허수는 $${ans}$이다.`,
          ],
        };
      },
      check([a, b]) {
        const [z, w] = [C(a), C(b)];
        nonzero(w);
        const f = div(z, w);
        const k = int(rat(solve([re(f)], ["k"])[0]));
        const v = put(im(f), "k", k);
        need(!isNil(v), "순허수가 아닙니다.");
        const N = plus(mulSum(re(w), re(w)), mulSum(im(w), im(w)));
        return res(
          `$k=${k}$, $${show(mul(v, E("i")))}$`,
          mul(f, N),
          eq("k", k),
          [mulSum(v, N), mul(v, E("i"))],
        );
      },
    }),
    spec({
      key: "symmetric-expression-of-two",
      format: "서술형",
      difficulty: "응용",
      title: "합과 곱으로 구하는 식의 값",
      ability: "calculation",
      plan: "두 수의 합과 곱을 먼저 구하고 식을 합의 제곱과 곱으로 고쳐 계산한다.",
      why: "식을 합과 곱으로 바꾸는 변형을 스스로 해야 하고 합이나 곱이 허수일 수도 있다.",
      concepts: [2, 3, 4],
      pre: ["m3-02-01-c9", EXPAND],
      prompt:
        "두 복소수 $x=@$, $y=@$에 대하여 $x+y$와 $xy$를 구하고, 이를 이용하여 $x^2@xy+y^2$의 값을 구하는 과정을 서술하시오.",
      args: [
        [[2, 1], [2, -1], 3],
        [[1, 2], [1, -2], -4],
        [[3, 1], [-1, -1], 1],
        [[2, 3], [1, -3], 4],
        [[-1, 3], [-1, -3], 5],
      ] as [x: Z, y: Z, k: number][],
      make(x: Z, y: Z, k: number) {
        const [s, t] = [zadd(x, y), zmul(x, y)];
        const [ss, kt] = [zmul(s, s), zmul([k - 2, 0], t)];
        const v = zadd(ss, kt);
        const form = `(x+y)^2${sgn(k - 2)}xy`;
        return {
          branch: t[1] ? "곱이 허수" : "합과 곱이 모두 실수",
          slots: [zt(x), zt(y), sgn(k)],
          answer: `$${zt(v)}$`,
          steps: [
            `주어진 식은 $x$와 $y$를 바꾸어도 같으므로 $x+y$와 $xy$로 나타낼 수 있다.`,
            [
              `$x+y=(${zt(x)})+(${zt(y)})=${zt(s)}$이고, $xy=${product(x, y)}$이다.`,
              `합과 곱 가운데 하나를 바르게 구했다.`,
              `곱은 두 부분을 구하는 식에 바로 넣어 구해도 된다.`,
              `곱을 구할 때 $i^2$을 $1$로 계산하였다.`,
            ],
            [
              `$x^2+y^2=(x+y)^2-2xy$이므로 $x^2${sgn(k)}xy+y^2=${form}$이다.`,
              `$x^2+y^2$을 합과 곱으로 나타냈다.`,
              `$(x+y)^2$을 전개한 식과 주어진 식의 차를 비교해도 된다.`,
              `$x^2+y^2$을 $(x+y)^2$과 같다고 하였다.`,
            ],
            [
              `구한 값을 넣으면 $(x+y)^2=${zt(ss)}$, $${lead(k - 2)}xy=${zt(kt)}$이므로 식의 값은 $${zt(v)}$이다.`,
              `합의 제곱을 바르게 구했다.`,
              `$x^2$과 $y^2$을 직접 구하여 확인해도 된다.`,
              `곱에 곱하는 수의 부호를 잘못 썼다.`,
            ],
            `직접 계산하면 $x^2=${zt(zmul(x, x))}$, $y^2=${zt(zmul(y, y))}$이고, 여기에 $${lead(k)}xy=${zt(zmul([k, 0], t))}$를 더해도 $${zt(v)}$가 되어 결과가 같다.`,
          ],
        };
      },
      check([a, b, c]) {
        const [x, y, k] = [C(a), C(b), int(c)];
        const [s, t] = [plus(x, y), mul(x, y)];
        const v = plus(plus(mul(x, x), mul(y, y)), scale(t, k));
        return res(v, [eq("x+y", s), eq("xy", t)], E(`(x+y)^2-2xy+(${k})xy`), [
          eq("(x+y)^2", mul(s, s)),
          v,
        ]);
      },
    }),
    /* ── 심화하 ── */
    spec({
      key: "cubic-value-by-quadratic-relation",
      format: "객관식",
      difficulty: "심화하",
      title: "복소수를 넣은 삼차식의 값",
      ability: "calculation",
      plan: "실수부분을 옮겨 제곱한 이차의 등식을 만들고 삼차식을 그 이차식으로 나눈다.",
      why: "세제곱을 직접 전개하지 않고 계수가 실수인 이차식의 값이 0임을 찾아 이용해야 한다.",
      concepts: [3, 4],
      pre: ["h1-01-07-c1", "m3-02-01-c4"],
      prompt: "$x=@$일 때, $x^3@x^2@x@$의 값은?",
      args: [
        [[1, 2], 3, [0, 4]],
        [[2, -1], -1, [0, 7]],
        [[-1, 3], 4, [1, -2]],
        [[3, 1], -4, [0, -6]],
        [[-2, -1], 2, [2, 1]],
      ] as [z: Z, m: number, rest: readonly [number, number]][],
      make(z: Z, m: number, rest: readonly [number, number]) {
        const [a, b] = z;
        const [e, r] = rest;
        const Q = P.coef([1, -2 * a, size(z)]);
        const L = P.coef([e, r]);
        const F = Q.times(X.plus(m)).plus(L);
        const cs = [2, 1, 0].map((d) => F.at("x", d).n);
        const v: Z = [e * a + r, e * b];
        const N = size(z);
        return {
          branch: e ? "나머지에 일차항이 있음" : "나머지가 상수",
          slots: [zt(z), ...cs.map(sgn)],
          answer: `$${zt(v)}$`,
          steps: [
            `실수부분을 좌변으로 옮기면 $x${sgn(-a)}=${cnum(0, b)}$이고, 양변을 제곱하면 $(x${sgn(-a)})^2=${-b * b}$이다.`,
            `이 식을 정리하면 $${Q.tex}=0$이다.`,
            `삼차식을 $${Q.tex}$로 나누면 몫이 $${X.plus(m).tex}$, 나머지가 $${L.tex}$이므로 $${F.tex}=(${Q.tex})(${X.plus(m).tex})${e ? `+${L.tex}` : sgn(r)}$이다.`,
            e
              ? `$${Q.tex}=0$이므로 구하는 값은 $${L.tex}$에 $x=${zt(z)}$를 넣은 $${zt(v)}$이다.`
              : `$${Q.tex}=0$이므로 삼차식의 값은 나머지와 같고, 구하는 값은 $${r}$이다.`,
          ],
          wrong: e
            ? [
                [zt(flip(v)), "나머지에 넣은 수의 허수부분의 부호를 틀렸다."],
                [`${r}`, "나머지의 일차항을 빠뜨렸다."],
                [zt([e * a, e * b]), "나머지의 상수항을 빠뜨렸다."],
                [zt([v[0] - r * 2, v[1]]), "나머지의 상수항의 부호를 틀렸다."],
                ...nearz(v, "나머지에 수를 넣을 때 계산을 잘못했다."),
              ]
            : [
                [-r, "나머지의 부호를 반대로 구했다."],
                [cs[2], "삼차식의 상수항을 그대로 답으로 썼다."],
                [r + N, "이차식의 값을 $0$이 아닌 상수항으로 보았다."],
                [r - N, "이차식의 상수항을 한 번 더 뺐다."],
                ...near(r, "나머지를 구할 때 상수항의 계산을 잘못했다."),
              ],
        };
      },
      check([t, a, b, c]) {
        const x = C(t);
        const x2 = mul(x, x);
        const v = plus(
          plus(mul(x2, x), scale(x2, int(a))),
          plus(scale(x, int(b)), n(int(c))),
        );
        // 허수부분의 부호만 다른 수는 값이 같을 수 있으므로 옮긴 식까지 견준다.
        const r = int(re(x));
        return res(v, [
          eq(`x${r < 0 ? "+" : "-"}${Math.abs(r)}`, mulSum(im(x), E("i"))),
          minus(n(0), mulSum(im(x), im(x))),
        ]);
      },
    }),
    spec({
      key: "judge-three-results",
      format: "객관식",
      difficulty: "심화하",
      title: "제곱, 곱, 나눗셈의 결과의 종류",
      ability: "understanding",
      plan: "세 계산의 결과를 각각 두 부분으로 정리하여 실수인지 순허수인지 판단한다.",
      why: "허수끼리 계산한 결과가 실수나 순허수가 될 수 있으므로 겉모양으로 판단할 수 없다.",
      concepts: [1, 3],
      pre: [KINDS, "m3-02-01-c5"],
      prompt:
        "<보기>에서 옳은 것만을 있는 대로 고른 것은?\n\n<보기>\nㄱ. $(@)^2$은 음의 실수이다.\nㄴ. $(@)(@)$는 실수이다.\nㄷ. $\\dfrac{@}{@}$는 순허수이다.",
      args: [
        [
          [0, 3],
          [2, 1],
          [4, -2],
          [1, 2],
          [2, -1],
        ],
        [
          [1, 1],
          [3, 1],
          [3, -1],
          [3, 1],
          [1, -3],
        ],
        [
          [0, -2],
          [1, 2],
          [2, 1],
          [4, 2],
          [2, 1],
        ],
        [
          [0, 5],
          [1, -3],
          [2, 6],
          [3, 1],
          [1, 1],
        ],
        [
          [2, -1],
          [3, -2],
          [6, 4],
          [5, 5],
          [1, -2],
        ],
      ] as [a: Z, b: Z, c: Z, d: Z, e: Z][],
      make(a: Z, b: Z, c: Z, d: Z, e: Z) {
        const [s, m] = [zmul(a, a), zmul(b, c)];
        const t = zmul(d, flip(e));
        const ok = [!s[1] && s[0] < 0, !m[1], !t[0] && !!t[1]];
        const { answer, wrong } = boxed(ok, [
          "제곱한 결과가 음의 실수인지를 잘못 판단했다.",
          "곱한 결과의 허수부분이 $0$인지를 잘못 판단했다.",
          "나눈 결과의 실수부분이 $0$인지를 잘못 판단했다.",
        ]);
        const end = (i: number) => (ok[i] ? "옳다" : "옳지 않다");
        return {
          branch: `옳은 것이 ${ok.filter(Boolean).length}개`,
          slots: [a, b, c, d, e].map(zt),
          answer,
          steps: [
            `ㄱ. $(${zt(a)})^2=${a[0] ? `${expand2sq(a)}=` : `${a[1] ** 2}i^2=`}${zt(s)}$이다. ${ok[0] ? "이 수는 음의 실수이므로" : "이 수는 허수이므로"} ㄱ은 ${end(0)}.`,
            `ㄴ. $${product(b, c)}$이다. 허수부분이 $${m[1]}$이므로 ㄴ은 ${end(1)}.`,
            `ㄷ. $${quotient(d, e)}$이다. ${ok[2] ? "실수부분이 $0$이고 허수부분이 $0$이 아니므로" : "실수부분이 $0$이 아니므로"} ㄷ은 ${end(2)}.`,
            `그러므로 옳은 것은 ${answer}이다.`,
          ],
          wrong,
        };
      },
      check(s) {
        const [a, b, c, d, e] = s.map(C);
        nonzero(e);
        const [u, v, w] = [mul(a, a), mul(b, c), div(d, e)];
        const ok = [
          isNil(im(u)) && int(re(u)) < 0,
          isNil(im(v)),
          isNil(re(w)) && !isNil(im(w)),
        ];
        return res(["ㄱ", "ㄴ", "ㄷ"].filter((_, i) => ok[i]).join(", "), [
          u,
          v,
          w,
        ]);
      },
    }),
    spec({
      key: "undo-wrong-operation",
      format: "단답형",
      difficulty: "심화하",
      title: "잘못한 계산을 바로잡은 값",
      ability: "problem_solving",
      plan: "잘못한 계산을 거꾸로 하여 처음의 수를 찾고 하려던 계산을 다시 한다.",
      why: "곱셈과 나눗셈의 관계로 처음의 수를 되찾은 뒤 복소수의 계산을 한 번 더 해야 한다.",
      concepts: [1, 3],
      pre: ["m1-02-05-c4", RATIONAL],
      prompt: [
        "어떤 복소수에 $@$를 곱해야 할 것을 잘못하여 이 수로 나누었더니 $@$가 되었다. 바르게 계산한 값을 구하시오.",
        "어떤 복소수를 $@$로 나누어야 할 것을 잘못하여 이 수를 곱하였더니 $@$가 되었다. 바르게 계산한 값을 구하시오.",
      ],
      args: [
        [0, [1, 1], [2, -1]],
        [1, [2, 1], [1, 1]],
        [0, [3, -1], [1, 2]],
        [1, [1, -2], [3, -1]],
        [0, [2, -3], [1, 1]],
      ] as [form: number, w: Z, q: Z][],
      make(form: number, w: Z, q: Z) {
        const z = zmul(q, w);
        const m = zmul(z, w);
        return {
          branch: form ? "곱한 것을 되돌림" : "나눈 것을 되돌림",
          form,
          slots: [zt(w), zt(form ? m : q)],
          answer: `$${zt(form ? q : m)}$`,
          steps: form
            ? [
                `처음의 복소수를 $z$라 하면 잘못한 계산은 $(${zt(w)})z=${zt(m)}$이다.`,
                `양변을 $${zt(w)}$로 나누면 $z=${quotient(m, w)}$이다.`,
                `바르게 계산하면 $${quotient(z, w)}$이다.`,
              ]
            : [
                `처음의 복소수를 $z$라 하면 잘못한 계산은 $\\dfrac{z}{${zt(w)}}=${zt(q)}$이다.`,
                `양변에 $${zt(w)}$를 곱하면 $z=${product(q, w)}$이다.`,
                `바르게 계산하면 $${product(z, w)}$이다.`,
              ],
        };
      },
      check([a, b], form) {
        const [w, t] = [C(a), C(b)];
        nonzero(w);
        const z = form ? div(t, w) : mul(t, w);
        return res(form ? div(z, w) : mul(z, w), eq("z", z));
      },
    }),
    spec({
      key: "system-of-two-complex-unknowns",
      format: "단답형",
      difficulty: "심화하",
      title: "두 복소수를 미지수로 하는 연립방정식",
      ability: "problem_solving",
      plan: "한 등식에 실수를 곱하여 한 문자를 없애고 복소수인 계수로 나눈다.",
      why: "미지수가 복소수이므로 두 부분을 견줄 수 없고 가감법과 나눗셈을 함께 써야 한다.",
      concepts: [1, 2, 4],
      pre: [SYSTEM, "m2-03-02-c1"],
      prompt:
        "두 복소수 $z$, $w$가 $z+w=@$, $iz@w=@$를 만족할 때, $z$, $w$를 각각 구하시오.",
      args: [
        [[2, 1], [1, -3], 2],
        [[1, -1], [2, 3], -1],
        [[3, 2], [-1, 1], 3],
        [[-1, 2], [4, 1], 1],
        [[2, -3], [1, 1], -2],
      ] as [z: Z, w: Z, k: number][],
      make(z: Z, w: Z, k: number) {
        const s = zadd(z, w);
        const t = zadd(zmul([0, 1], z), zmul([k, 0], w));
        const D: Z = [-k, 1];
        const ks = zmul([k, 0], s);
        const c = zsub(t, ks);
        const add = k < 0;
        return {
          branch: add ? "변끼리 더하여 없앰" : "변끼리 빼어 없앰",
          slots: [zt(s), sgn(k), zt(t)],
          answer: `$z=${zt(z)}$, $w=${zt(w)}$`,
          steps: [
            `$z$, $w$는 실수가 아닐 수 있으므로 두 부분을 바로 견줄 수 없다. 대신 $w$를 없앤다.`,
            `앞의 등식${Math.abs(k) === 1 ? "을" : `의 양변에 $${Math.abs(k)}$를 곱하여`} 뒤의 등식${add ? "과 변끼리 더하면" : "에서 변끼리 빼면"} $(${zt(D)})z=${zt(c)}$이다.`,
            `양변을 $${zt(D)}$로 나누면 $z=${quotient(c, D)}$이다.`,
            `앞의 등식에서 $w=(${zt(s)})-(${zt(z)})=${zt(w)}$이다.`,
            `이 값을 넣으면 $iz${sgn(k)}w=${zt(t)}$가 되어 뒤의 등식도 성립한다.`,
          ],
        };
      },
      check([a, b, c]) {
        const [s, k, t] = [C(a), int(b), C(c)];
        const z = div(minus(t, scale(s, k)), minus(E("i"), n(k)));
        const w = minus(s, z);
        return res(`$z=${show(z)}$, $w=${show(w)}$`, [eq("z", z), eq("w", w)]);
      },
    }),
    spec({
      key: "do-not-divide-by-unknown",
      format: "서술형",
      difficulty: "심화하",
      title: "곱이 0인 두 복소수와 등식의 풀이",
      ability: "understanding",
      plan: "한 변으로 모아 묶고 곱이 0이면 두 수 가운데 하나가 0임을 나눗셈으로 보인다.",
      why: "미지수가 0일 수 있어 바로 나눌 수 없음을 알고 곱이 0인 경우를 복소수에서 따져야 한다.",
      concepts: [1, 4],
      pre: ["m3-03-01-c4", "m3-02-02-c3"],
      prompt:
        "민서는 등식 $(@)z^2=(@)z$의 양변을 $z$로 나누어 복소수 $z$의 값을 하나만 구하였다. 이 풀이가 옳지 않은 까닭을 밝히고, 등식을 만족하는 $z$의 값을 모두 구하시오.",
      args: [
        [
          [1, 2],
          [2, -1],
        ],
        [
          [2, -1],
          [1, 3],
        ],
        [
          [3, 1],
          [0, 2],
        ],
        [
          [1, -1],
          [-3, 2],
        ],
        [
          [2, 3],
          [0, -1],
        ],
      ] as [A: Z, z: Z][],
      make(A: Z, z: Z) {
        const c = zmul(A, z);
        return {
          branch: z[0] ? "다른 값에 두 부분이 모두 있음" : "다른 값이 순허수",
          slots: [zt(A), zt(c)],
          answer: `$0$, $${zt(z)}$`,
          steps: [
            `$0$으로는 나눌 수 없는데 $z$가 $0$일 수 있다. 실제로 $z=0$이면 양변이 모두 $0$이므로 등식이 성립한다. 따라서 양변을 $z$로 나누면 이 값을 잃는다.`,
            [
              `우변을 좌변으로 옮겨 $z$로 묶고 $w=(${zt(A)})z-(${zt(c)})$라 하면 등식은 $zw=0$이다. $z$가 $0$이 아니면 양변을 $z$로 나눌 수 있으므로 $w=0$이다. 따라서 $z=0$ 또는 $w=0$이다.`,
              `한 변으로 모아 $z$로 묶었다.`,
              `$z=0$인 경우와 $z$가 $0$이 아닌 경우로 나누어 풀어도 된다.`,
              `곱이 $0$일 때 두 수가 모두 $0$이라고 하였다.`,
            ],
            [
              `$w=0$이면 $(${zt(A)})z=${zt(c)}$이므로 $z=${quotient(c, A)}$이다.`,
              `나눗셈의 식을 바르게 세웠다.`,
              `$z=x+yi$로 놓고 두 부분을 견주어도 된다.`,
              `분모를 실수로 고칠 때 분자에 같은 수를 곱하지 않았다.`,
            ],
            `$z=${zt(z)}$일 때 $(${zt(A)})z=${zt(c)}$이므로 양변에 $z$를 곱한 처음 등식도 성립한다.`,
            `그러므로 구하는 값은 $0$과 $${zt(z)}$이다.`,
          ],
        };
      },
      check([a, b]) {
        const [A, c] = [C(a), C(b)];
        nonzero(A);
        nonzero(c);
        const z = div(c, A);
        return res(
          `$0$, $${show(z)}$`,
          eq("w", minus(mulSum(A, E("z")), c)),
          eq("z", z),
        );
      },
    }),
    spec({
      key: "real-numerators-over-complex",
      format: "서술형",
      difficulty: "심화하",
      title: "분모가 복소수인 등식에서 두 실수의 값",
      ability: "problem_solving",
      plan: "두 분모를 같은 실수로 고쳐 양변에 곱하고 두 부분을 견준다.",
      why: "두 분수를 각각 고쳐야 비로소 미지수가 두 부분에 어떻게 들어가는지 드러난다.",
      concepts: [1, 4],
      pre: [SYSTEM, EQUAL],
      prompt:
        "두 실수 $x$, $y$가 $\\dfrac{x}{@}+\\dfrac{y}{@}=@$를 만족한다. $x$, $y$의 값을 구하고, 그 과정을 서술하시오.",
      args: [
        [[1, 1], [1, -1], 1, 5],
        [[2, 1], [2, -1], 5, 10],
        [[2, 1], [1, -2], 1, 3],
        [[1, 3], [3, 1], 5, 5],
        [[2, 1], [1, -2], 4, -3],
      ] as [z: Z, w: Z, x: number, y: number][],
      make(z: Z, w: Z, x: number, y: number) {
        const [u, v, N] = [flip(z), flip(w), size(z)];
        if (size(w) !== N) throw Error("분모의 크기가 다릅니다.");
        const s = zadd(zmul([x, 0], u), zmul([y, 0], v));
        const c: Z = [s[0] / N, s[1] / N];
        const [F, G] = [row(u[0], v[0], s[0]), row(u[1], v[1], s[1])];
        const [f, g] = [F.plus(s[0]).tex, G.plus(s[1]).tex];
        return {
          branch:
            w[0] === z[0]
              ? "두 분모의 허수부분의 부호만 다름"
              : "두 분모의 두 부분이 바뀜",
          slots: [zt(z), zt(w), zt(c)],
          answer: `$x=${x}$, $y=${y}$`,
          steps: [
            `$(${zt(z)})(${zt(u)})=${N}$, $(${zt(w)})(${zt(v)})=${N}$이므로 두 분모를 모두 $${N}$으로 고칠 수 있다.`,
            [
              `두 분수의 분모를 실수로 고친 뒤 양변에 $${N}$을 곱하면 $(${zt(u)})x+(${zt(v)})y=${zt(s)}$이다.`,
              `한 분수의 분모를 실수로 고쳤다.`,
              `양변에 두 분모의 곱을 곱하여 정리해도 된다.`,
              `우변에 $${N}$을 곱하지 않았다.`,
            ],
            [
              `$x$, $y$가 실수이므로 두 부분을 각각 견주면 $${f}=${s[0]}$, $${g}=${s[1]}$이다.`,
              `한 부분의 식을 바르게 세웠다.`,
              `모든 항을 좌변으로 옮겨 두 부분이 $0$이라고 해도 된다.`,
              `허수부분의 부호를 바꾸어 썼다.`,
            ],
            [
              `${elim(F, G)}이다.`,
              `한 문자의 값을 바르게 구했다.`,
              `한 식을 한 문자에 대하여 풀어 다른 식에 넣어도 된다.`,
              `변끼리 계산할 때 우변의 부호를 틀렸다.`,
            ],
            `이 값을 처음 식의 좌변에 넣으면 $${zt(c)}$가 되므로 구한 값이 맞다.`,
          ],
        };
      },
      check([a, b, c]) {
        const [z, w, t] = [C(a), C(b), C(c)];
        nonzero(z);
        nonzero(w);
        const N = plus(mulSum(re(z), re(z)), mulSum(im(z), im(z)));
        const left = plus(div(E("x"), z), div(E("y"), w));
        const f = mul(minus(left, t), N);
        const [x, y] = solveXY(re(f), im(f));
        return res(
          `$x=${x}$, $y=${y}$`,
          mul(t, N),
          [mul(re(left), N), mul(im(left), N)],
          [eq("x", x), eq("y", y)],
        );
      },
    }),
    /* ── 심화중 ── */
    spec({
      key: "real-shift-and-pure-product",
      format: "객관식",
      difficulty: "심화중",
      title: "두 조건으로 정해지는 복소수",
      ability: "problem_solving",
      plan: "첫 조건으로 허수부분을 정하고 곱의 실수부분이 0인 조건으로 실수부분을 구한다.",
      why: "말로 주어진 두 조건을 두 부분에 대한 식으로 옮기고 순허수의 조건을 끝까지 확인해야 한다.",
      concepts: [2, 3],
      pre: [KINDS, "m1-03-06-c5"],
      prompt:
        "복소수 $z$에 대하여 $z@i$는 실수이고 $(@)z$는 순허수일 때, $z$의 실수부분과 허수부분의 합은?",
      args: [
        [3, [1, 2]],
        [4, [2, -1]],
        [-2, [1, -3]],
        [-3, [3, 2]],
        [2, [2, 3]],
      ] as [s: number, w: Z][],
      make(s: number, w: Z) {
        const [a, b] = w;
        const x = (b * s) / a;
        const z: Z = [x, s];
        const m = zmul(w, z);
        const r = x + s;
        const R = X.times(a).plus(-b * s);
        const I = X.times(b).plus(a * s);
        return {
          branch: s > 0 ? "허수부분이 양수" : "허수부분이 음수",
          slots: [sgn(-s), zt(w)],
          answer: `$${r}$`,
          steps: [
            `$z$의 실수부분을 $x$, 허수부분을 $y$라 하면 $z${sgn(-s)}i=x+(y${sgn(-s)})i$이다. 이 수가 실수이므로 $y=${s}$이다.`,
            `따라서 $z=x${sgn(s)}i$이고, 곱을 전개하여 정리하면 $(${zt(w)})z=(${R.tex})+(${I.tex})i$이다.`,
            `이 수가 순허수이므로 $${R.tex}=0$에서 $x=${x}$이다. 이때 허수부분은 $${m[1]}$로 $0$이 아니므로 조건에 맞다.`,
            `그러므로 $z=${zt(z)}$이고, 두 부분의 합은 $${x}${sgn(s)}=${r}$이다.`,
          ],
          wrong: [
            [-x + s, "실수부분의 부호를 반대로 구했다."],
            [x - s, "허수부분의 부호를 반대로 읽었다."],
            [x, "실수부분만 답으로 썼다."],
            [s, "허수부분만 답으로 썼다."],
            ...near(r, "실수부분을 구하는 식의 계산을 잘못했다."),
          ],
        };
      },
      check([a, b]) {
        const z = plus(E("x"), mulSum(n(-int(a)), E("i")));
        const m = mul(C(b), z);
        const x = rat(solve([re(m)], ["x"])[0]);
        need(!isNil(put(im(m), "x", x)));
        return res(plus(x, n(-int(a))), [
          eq("x", x),
          eq("y", -int(a)),
          put(im(m), "x", x),
        ]);
      },
    }),
    spec({
      key: "sign-of-square",
      format: "객관식",
      difficulty: "심화중",
      title: "제곱한 수가 양수나 음수가 될 조건",
      ability: "reasoning",
      plan: "문자의 식을 두 부분으로 다시 모으고 제곱이 실수가 되는 두 경우를 가려 조건에 맞는 쪽을 고른다.",
      why: "제곱이 양의 실수인지 음의 실수인지가 어느 부분이 0인지로 정해짐을 스스로 밝혀야 한다.",
      concepts: [3, 4],
      pre: [FACTOR, SOLVE2, KINDS],
      prompt: [
        "실수 $x$에 대하여 $z=(1+i)x^2-(@)x+(@)$일 때, $z^2$이 음의 실수가 되도록 하는 모든 $x$의 값의 합은?",
        "실수 $x$에 대하여 $z=(1+i)x^2-(@)x+(@)$일 때, $z^2$이 양의 실수가 되도록 하는 모든 $x$의 값의 합은?",
      ],
      args: [
        [0, [1, 4], [4, -1]],
        [1, [2, 3], [3, -2]],
        [0, [2, 5], [1, 3]],
        [1, [1, -3], [2, 4]],
        [0, [-2, 6], [6, 1]],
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
        const [A, B] = [quad(...r), quad(...s)];
        const [zero, other] = form ? [s, r] : [r, s];
        const kept = zero.filter((v) => !other.includes(v));
        const lost = zero.filter((v) => other.includes(v));
        const sum = (v: readonly number[]) => v.reduce((a, b) => a + b, 0);
        const ans = sum(kept);
        const [zn, on] = form ? ["허수", "실수"] : ["실수", "허수"];
        return {
          branch: lost.length ? "0이 되는 값을 뺌" : "두 값이 모두 맞음",
          form,
          slots: [
            zt([r[0] + r[1], s[0] + s[1]]),
            zt([r[0] * r[1], s[0] * s[1]]),
          ],
          answer: `$${ans}$`,
          steps: [
            `$x$가 실수이므로 $i$가 있는 항과 없는 항을 모으면 $z$의 실수부분은 $${A.tex}$, 허수부분은 $${B.tex}$이다.`,
            `실수부분을 $a$, 허수부분을 $b$라 하면 $z^2=(a^2-b^2)+2abi$이다. $z^2$이 실수이려면 $ab=0$이고, $b=0$이면 $z^2=a^2$은 $0$ 이상, $a=0$이면 $z^2=-b^2$은 $0$ 이하이다.`,
            `따라서 $z^2$이 ${form ? "양" : "음"}의 실수이려면 ${zn}부분은 $0$이고 ${on}부분은 $0$이 아니어야 한다.`,
            `${zn}부분에서 $${(form ? B : A).tex}=${factored(...zero)}=0$이므로 ${either("x", zero)}이다. ${on}부분은 $${(form ? A : B).tex}=${factored(...other)}$이다.`,
            lost.length
              ? `$x=${lost[0]}$이면 ${on}부분도 $0$이 되어 $z^2=0$이므로 맞지 않는다. 따라서 조건에 맞는 값은 $x=${kept[0]}$뿐이고, 구하는 합도 $${ans}$이다.`
              : `두 값에서 ${on}부분이 $0$이 아니므로 둘 다 조건에 맞고, 그 합은 $${kept[0]}${sgn(kept[1])}=${ans}$이다.`,
          ],
          wrong: [
            [sum(zero), `${on}부분이 $0$이 되는 값을 빼지 않았다.`],
            [sum(other), "두 부분의 조건을 서로 바꾸었다."],
            [
              sum(other.filter((v) => !zero.includes(v))),
              "$z^2$의 부호를 반대로 판단했다.",
            ],
            [
              sum([...new Set([...r, ...s])]),
              "두 부분이 $0$이 되는 값을 모두 더했다.",
            ],
            ...near(ans, "인수분해할 때 부호를 잘못 정했다."),
          ],
        };
      },
      check([a, b], form) {
        const z = plus(minus(mul(E("1+i"), E("x^2")), mul(C(a), E("x"))), C(b));
        const [A, B] = [bothRoots(re(z)), bothRoots(im(z))];
        const hits = [...new Set([...A, ...B])].filter((v) => {
          const w = put(z, "x", v);
          const s = mul(w, w);
          return isNil(im(s)) && (form ? int(re(s)) > 0 : int(re(s)) < 0);
        });
        return res(
          hits.reduce((s, v) => s + v, 0),
          [re(z), im(z), ...(form ? B : A).map((v) => eq("x", v))],
        );
      },
    }),
    spec({
      key: "numbers-with-given-square",
      format: "단답형",
      difficulty: "심화중",
      title: "제곱하여 주어진 수가 되는 복소수",
      ability: "problem_solving",
      plan: "두 부분을 문자로 놓아 제곱하고 한 문자를 없앤 식을 제곱에 대한 이차식으로 푼다.",
      why: "두 등식에서 한 문자를 없애면 사차식이 나오고 제곱이 음수가 될 수 없는 조건을 써야 한다.",
      concepts: [3, 4],
      pre: ["m3-02-03-c2", SOLVE2, EQUAL],
      prompt: "$z^2=@$를 만족하는 복소수 $z$를 모두 구하시오.",
      args: [[[2, 1]], [[3, -2]], [[1, 4]], [[2, -5]], [[4, 1]]] as [z: Z][],
      make(z: Z) {
        const [a, b] = z;
        const w = zmul(z, z);
        const h = a * b;
        return {
          branch: w[0] > 0 ? "실수부분이 양수" : "실수부분이 음수",
          slots: [zt(w)],
          answer: `$${zt(z)}$, $${zt([-a, -b])}$`,
          steps: [
            `두 실수 $x$, $y$에 대하여 $z=x+yi$라 하면 $z^2=(x^2-y^2)+2xyi$이다.`,
            `두 부분을 각각 견주면 $x^2-y^2=${w[0]}$, $2xy=${w[1]}$이다. 뒤의 식에서 $x$는 $0$이 아니므로 $y=${h < 0 ? "-" : ""}\\dfrac{${Math.abs(h)}}{x}$이다.`,
            `이를 앞의 식에 넣고 양변에 $x^2$을 곱하면 $x^4${sgn(-w[0])}x^2-${h * h}=0$이고, 인수분해하면 $(x^2-${a * a})(x^2+${b * b})=0$이다.`,
            `$x$는 실수이므로 $x^2$은 음수가 아니다. 따라서 $x^2=${a * a}$이고 ${either("x", [a, -a])}이다.`,
            `$x=${a}$이면 $y=${b}$, $x=${-a}$이면 $y=${-b}$이므로 구하는 복소수는 $${zt(z)}$, $${zt([-a, -b])}$이다.`,
          ],
        };
      },
      check([t]) {
        const w = C(t);
        const [p, q] = [int(re(w)), int(im(w))];
        const hits = range(-30, 30).flatMap((x) =>
          range(-30, 30)
            .filter((y) => x * x - y * y === p && 2 * x * y === q)
            .map((y) => [x, y] as const),
        );
        need(hits.length === 2);
        return res(
          hits
            .map(([x, y]) => `$${show(plus(n(x), mulSum(n(y), E("i"))))}$`)
            .join(", "),
          [eq("x^2-y^2", p), eq("2xy", q), eq("x^2", hits[0][0] ** 2)],
        );
      },
    }),
    spec({
      key: "extreme-imaginary-part",
      format: "단답형",
      difficulty: "심화중",
      title: "실수부분이 정해진 곱의 허수부분",
      ability: "reasoning",
      plan: "실수부분의 식을 만족하는 자연수의 쌍을 찾고 허수부분의 크기를 비교한다.",
      why: "곱의 두 부분을 식으로 쓴 뒤 자연수인 해를 빠짐없이 찾아 변화하는 방향까지 판단해야 한다.",
      concepts: [3],
      pre: ["m2-03-01-c2", PARTS],
      prompt: [
        "두 자연수 $a$, $b$에 대하여 $(a+bi)(@)$의 실수부분이 $@$일 때, 허수부분의 최댓값을 구하시오.",
        "두 자연수 $a$, $b$에 대하여 $(a+bi)(@)$의 실수부분이 $@$일 때, 허수부분의 최솟값을 구하시오.",
      ],
      args: [
        [0, [3, -2], 24],
        [0, [2, -5], 41],
        [0, [4, -3], 50],
        [1, [3, -4], 41],
        [1, [5, -2], 41],
      ] as [form: number, w: Z, R: number][],
      make(form: number, w: Z, R: number) {
        const [c, d] = w;
        const e = -d;
        const all: [number, number][] = [];
        for (let a = 1; c * a < R; a++)
          if ((R - c * a) % e === 0) all.push([a, (R - c * a) / e]);
        const [a, b] = form ? all[all.length - 1] : all[0];
        const v = c * b - e * a;
        return {
          branch: form ? "가장 작은 값" : "가장 큰 값",
          form,
          slots: [zt(w), R],
          answer: `$${v}$`,
          steps: [
            `곱을 전개하면 $(a+bi)(${zt(w)})=(${c}a+${e}b)+(${c}b-${e}a)i$이다.`,
            `실수부분에서 $${c}a+${e}b=${R}$이다. 이를 만족하는 자연수의 순서쌍 $(a, b)$는 ${list(all.map((v) => pair(...v)))}이다.`,
            `허수부분 $${c}b-${e}a$는 $a$가 작고 $b$가 클수록 크다. 위의 순서쌍은 $a$가 커질수록 $b$가 작아지므로, 허수부분은 $a$가 가장 ${form ? "큰" : "작은"} $${pair(a, b)}$에서 가장 ${form ? "작다" : "크다"}.`,
            `따라서 $a=${a}$, $b=${b}$일 때 구하는 값은 $${c}\\times ${b}-${e}\\times ${a}=${v}$이다.`,
          ],
        };
      },
      check([t, r], form) {
        const m = mul(E("a+bi"), C(t));
        const [f, g] = [re(m), im(m)];
        const [c, d, R] = [int(coef(f, "a", 1)), int(coef(f, "b", 1)), int(r)];
        need(c > 0 && d > 0, "가능한 쌍이 끝없이 많습니다.");
        const hits = range(1, R).flatMap((a) =>
          range(1, R)
            .filter((b) => c * a + d * b === R)
            .map((b) => ({ a, b, v: int(put(put(g, "a", a), "b", b)) })),
        );
        need(hits.length > 1);
        const top = (form ? Math.min : Math.max)(...hits.map((h) => h.v));
        const hit = only(hits.filter((h) => h.v === top));
        return res(top, [f, eq("a", hit.a), eq("b", hit.b), n(R)]);
      },
    }),
    spec({
      key: "reciprocal-from-quadratic-relation",
      format: "서술형",
      difficulty: "심화중",
      title: "이차의 등식으로 구하는 나눗셈의 값",
      ability: "reasoning",
      plan: "두 부분을 견주어 이차의 등식을 정하고 양변을 그 수로 나누어 역수를 일차식으로 쓴다.",
      why: "분모를 실수로 고치지 않고 구한 등식을 나눗셈에 다시 쓰는 연결을 찾아야 한다.",
      concepts: [1, 3, 4],
      pre: [EQUAL, "m2-01-08-c5"],
      prompt:
        "복소수 $z=@$가 $z^2+pz+q=0$을 만족하도록 하는 두 실수 $p$, $q$의 값을 구하고, 이 등식을 이용하여 $\\dfrac{@}{z}$의 값을 구하는 과정을 서술하시오.",
      args: [
        [[2, 1], 2],
        [[1, 3], 1],
        [[-1, 2], 3],
        [[3, -2], 2],
        [[-2, -3], -1],
      ] as [z: Z, k: number][],
      make(z: Z, k: number) {
        const [a, b] = z;
        const [s, N] = [zmul(z, z), size(z)];
        const [pp, v] = [-2 * a, zmul([k, 0], flip(z))];
        const shift = `z${sgn(pp)}`;
        return {
          branch: a > 0 ? "실수부분이 양수" : "실수부분이 음수",
          slots: [zt(z), k * N],
          answer: `$p=${pp}$, $q=${N}$, $\\dfrac{${k * N}}{z}=${zt(v)}$`,
          steps: [
            `$z$를 제곱하면 $z^2=(${zt(z)})^2=${zt(s)}$이다.`,
            [
              `등식에 넣어 정리하면 $(${lead(a)}p+q${sgn(s[0])})+(${lead(b)}p${sgn(s[1])})i=0$이다. $p$, $q$가 실수이므로 허수부분에서 $p=${pp}$이고, 이를 실수부분에 넣으면 $q=${N}$이다.`,
              `한 실수의 값을 바르게 구했다.`,
              `$z${sgn(-a)}=${cnum(0, b)}$의 양변을 제곱하여 등식을 얻어도 된다.`,
              `$z^2$의 실수부분에서 $i^2$의 부호를 틀렸다.`,
            ],
            [
              `따라서 $z^2${sgn(pp)}z+${N}=0$이고, $z$로 묶으면 $z(${shift})=${-N}$이다. $z$는 $0$이 아니므로 양변을 $z$로 나누어 $\\dfrac{${N}}{z}=-(${shift})$를 얻는다.`,
              `등식을 $z$로 묶어 상수를 우변으로 옮겼다.`,
              `등식의 각 항을 $z$로 나누어도 같은 식을 얻는다.`,
              `상수를 옮길 때 부호를 바꾸지 않았다.`,
            ],
            [
              `$-(${shift})=${zt(flip(z))}$이므로 $\\dfrac{${k * N}}{z}=${k === 1 ? "" : lead(k)}${k === 1 ? zt(v) : `(${zt(flip(z))})=${zt(v)}`}$이다.`,
              `$z$의 값을 일차식에 바르게 넣었다.`,
              `분모와 분자에 $${zt(flip(z))}$를 곱하여 확인해도 된다.`,
              `분자의 수를 맞추지 않고 답을 썼다.`,
            ],
            `실제로 $${product(z, v)}$이므로 구한 값이 맞다.`,
          ],
        };
      },
      check([t, m]) {
        const z = C(t);
        const f = plus(plus(mul(z, z), mul(z, E("p"))), E("q"));
        const [p, q] = solve([re(f), im(f)], ["p", "q"]).map((v) =>
          int(rat(v)),
        );
        const v = div(n(int(m)), z);
        return res(
          `$p=${p}$, $q=${q}$, $\\dfrac{${int(m)}}{z}=${show(v)}$`,
          [eq("p", p), eq("q", q)],
          n(-q),
          v,
        );
      },
    }),
    spec({
      key: "real-or-pure-quotient-with-size",
      format: "서술형",
      difficulty: "심화중",
      title: "나눈 결과의 종류와 제곱의 합으로 정하는 수",
      ability: "problem_solving",
      plan: "나눈 결과를 한 실수로 놓아 두 부분을 그 실수로 나타내고 제곱의 합의 조건에 넣는다.",
      why: "조건을 미지의 실수배로 바꾸어 두 미지수를 하나로 줄여야 하고 두 부호를 모두 살려야 한다.",
      concepts: [1, 3],
      pre: ["m3-03-01-c7", KINDS],
      prompt: [
        "두 실수 $a$, $b$에 대하여 $\\dfrac{a+bi}{@}$가 실수이고 $a^2+b^2=@$이다. $a+bi$의 값을 모두 구하고, 그 과정을 서술하시오.",
        "두 실수 $a$, $b$에 대하여 $\\dfrac{a+bi}{@}$가 순허수이고 $a^2+b^2=@$이다. $a+bi$의 값을 모두 구하고, 그 과정을 서술하시오.",
      ],
      args: [
        [0, [2, 3], 2],
        [1, [1, 2], 3],
        [0, [3, -1], 3],
        [1, [4, -1], 2],
        [0, [1, -4], 3],
      ] as [form: number, w: Z, k: number][],
      make(form: number, w: Z, k: number) {
        const N = size(w);
        const base = form ? zmul([0, 1], w) : w;
        const z = zmul([k, 0], base);
        const neg = zmul([-k, 0], base);
        const kv = (c: number) => `${lead(c)}k`;
        return {
          branch: form ? "나눈 결과가 순허수" : "나눈 결과가 실수",
          form,
          slots: [zt(w), k * k * N],
          answer: `$${zt(z)}$, $${zt(neg)}$`,
          steps: [
            form
              ? `나눈 결과가 순허수이므로 $0$이 아닌 실수 $k$에 대하여 $\\dfrac{a+bi}{${zt(w)}}=ki$로 놓을 수 있다.`
              : `나눈 결과가 실수이므로 이 실수를 $k$라 하면 $\\dfrac{a+bi}{${zt(w)}}=k$이다.`,
            [
              `양변에 $${zt(w)}$를 곱하면 $a+bi=${form ? "ki" : "k"}(${zt(w)})$이다. $a$, $b$, $k$가 실수이므로 두 부분을 견주면 $a=${kv(base[0])}$, $b=${kv(base[1])}$이다.`,
              `양변에 분모를 곱한 식을 세웠다.`,
              `분모를 실수로 고쳐 ${form ? "실수" : "허수"}부분을 $0$으로 놓아도 된다.`,
              form
                ? `$i^2=-1$을 쓰지 않아 $a$의 부호를 틀렸다.`
                : `$a$, $b$가 실수임을 쓰지 않고 두 부분을 견주었다.`,
            ],
            [
              `이를 $a^2+b^2=${k * k * N}$에 넣으면 $${N}k^2=${k * k * N}$이므로 $k^2=${k * k}$이다.`,
              `한 문자에 대한 식으로 바르게 고쳤다.`,
              `$b$를 $a$로 나타내어 제곱의 합에 넣어도 된다.`,
              `$k$에 곱한 수를 제곱하지 않았다.`,
            ],
            [
              `따라서 ${either("k", [k, -k])}이고, $k=${k}$이면 $a+bi=${zt(z)}$, $k=${-k}$이면 $a+bi=${zt(neg)}$이다.`,
              `한 부호의 값을 바르게 구했다.`,
              `한 값을 구한 뒤 부호를 모두 바꾸어도 조건이 같음을 보여도 된다.`,
              `음수인 $k$를 빠뜨렸다.`,
            ],
            `두 값 모두 $a^2+b^2=${z[0] ** 2}+${z[1] ** 2}=${k * k * N}$을 만족하므로 조건에 맞다.`,
          ],
        };
      },
      check([t, m], form) {
        const [w, M] = [C(t), int(m)];
        nonzero(w);
        const r = div(E("a+bi"), w);
        const zero = form ? re(r) : im(r);
        const hits = range(-40, 40).flatMap((a) =>
          range(-40, 40)
            .filter(
              (b) =>
                a * a + b * b === M && isNil(put(put(zero, "a", a), "b", b)),
            )
            .map((b) => plus(n(a), mulSum(n(b), E("i")))),
        );
        need(hits.length === 2);
        const one = mul(mul(w, E("k")), form ? E("i") : n(1));
        const N = plus(mulSum(re(w), re(w)), mulSum(im(w), im(w)));
        return res(
          hits.map((z) => `$${show(z)}$`).join(", "),
          [eq("a", re(one)), eq("b", im(one))],
          eq("k^2", rat(val(n(M)).div(val(N)))),
          hits.map((z) => eq("a+bi", z)),
        );
      },
    }),
    /* ── 심화상 ── */
    spec({
      key: "integers-making-quotient-whole",
      format: "객관식",
      difficulty: "심화상",
      title: "두 부분이 모두 정수가 되는 나눗셈",
      ability: "reasoning",
      plan: "분모를 실수로 고쳐 정수 조건을 약수 조건으로 바꾸고 후보를 빠짐없이 확인한다.",
      why: "두 부분의 조건을 합쳐 후보를 유한개로 줄인 다음 후보마다 두 조건을 다시 확인해야 한다.",
      concepts: [1],
      pre: ["m1-01-03-c1", PARTS],
      prompt:
        "정수 $n$에 대하여 $\\dfrac{@}{n+i}$의 실수부분과 허수부분이 모두 정수일 때, $n$의 개수는?",
      args: [[[10, 0]], [[7, 1]], [[8, 1]], [[1, 7]], [[34, 0]]] as [z: Z][],
      make(z: Z) {
        const [p, q] = z;
        const S = q ? size(z) : p;
        const N = P.v("n");
        const [R, I] = [N.times(p).plus(q), N.times(q).plus(-p)];
        const reach = range(-Math.abs(S), Math.abs(S)).filter(
          (v) => S % (v * v + 1) === 0,
        );
        const ok = reach.filter(
          (v) =>
            (p * v + q) % (v * v + 1) === 0 && (q * v - p) % (v * v + 1) === 0,
        );
        const lost = reach.filter((v) => !ok.includes(v));
        const divisors = [...new Set(reach.map((v) => v * v + 1))].sort(
          (a, b) => a - b,
        );
        return {
          branch: q ? "분자가 허수" : "분자가 실수",
          slots: [zt(z)],
          answer: `$${ok.length}$`,
          steps: [
            `분모와 분자에 $n-i$를 곱하면 분모는 $n^2+1$, 분자는 $${q ? `(${R.tex})+(${I.tex})i` : `${R.tex}-${p}i`}$가 된다. 따라서 $${R.tex}$${q ? `과 $${I.tex}$이` : `과 $${p}$이`} 모두 $n^2+1$의 배수이어야 한다.`,
            q
              ? `두 수에 각각 $${p}$, $${q}$을 곱하여 더하면 $${lead(p)}(${R.tex})+${lead(q)}(${I.tex})=${S}n$이므로 $${S}n$도 $n^2+1$의 배수이다. $n^2+1$과 $n$의 공약수는 $1$과 $-1$뿐이므로 $n^2+1$은 $${S}$의 약수이다.`
              : `$n^2+1$이 $${p}$의 약수이면 $${p}n$도 $n^2+1$의 배수이므로, $n^2+1$이 $${p}$의 약수인지만 보면 된다.`,
            `$${S}$의 양의 약수 가운데 $n^2+1$ 꼴인 것은 ${list(divisors)}이고, 이때 $n$은 ${list([...reach].sort((a, b) => Math.abs(a) - Math.abs(b) || a - b))}이다.`,
            lost.length
              ? `각 수를 두 식에 넣으면 ${list(lost)}에서는 $${R.tex}$이 $n^2+1$의 배수가 아니고, ${list(ok)}에서는 두 식이 모두 $n^2+1$의 배수이다. 따라서 구하는 $n$의 개수는 $${ok.length}$이다.`
              : `이 수들은 모두 조건에 맞으므로 구하는 $n$의 개수는 $${ok.length}$이다.`,
          ],
          wrong: [
            [reach.length, "후보를 두 조건에 다시 넣어 확인하지 않았다."],
            [ok.filter((v) => v >= 0).length, "음의 정수를 세지 않았다."],
            [ok.filter((v) => v !== 0).length, "$n=0$인 경우를 세지 않았다."],
            [divisors.length, "$n$이 아니라 약수의 개수를 셌다."],
            ...near(ok.length, "$n^2+1$ 꼴인 약수를 빠뜨리거나 더 셌다."),
          ],
        };
      },
      check([t]) {
        const z = C(t);
        const S = int(plus(mulSum(re(z), re(z)), mulSum(im(z), im(z))));
        const whole = (s: Sum) => {
          try {
            int(s);
            return true;
          } catch {
            return false;
          }
        };
        // 두 부분이 정수이면 n²+1은 분자의 두 부분의 제곱의 합을 넘지 않는다.
        const reach = Math.ceil(Math.sqrt(S));
        const ok = range(-reach, reach).filter((v) => {
          const r = div(z, plus(n(v), E("i")));
          return whole(re(r)) && whole(im(r));
        });
        const top = mul(z, E("n-i"));
        return res(ok.length, [
          isNil(im(z)) ? re(z) : n(S),
          re(top),
          ...ok.map((v) => n(v)),
        ]);
      },
    }),
    spec({
      key: "natural-parts-with-pure-product",
      format: "객관식",
      difficulty: "심화상",
      title: "곱이 순허수인 자연수의 순서쌍",
      ability: "reasoning",
      plan: "한 수로 나누어 나머지 두 자연수를 나타내고 최대공약수를 묶어 약수의 조건으로 센다.",
      why: "네 미지수를 둘로 줄이고 서로소인 두 수로 나누어 보아야 약수의 개수로 바꿀 수 있다.",
      concepts: [1, 3],
      pre: ["m1-01-03-c1", "m1-01-03-c4", EQUAL],
      prompt:
        "네 자연수 $a$, $b$, $c$, $d$가 $(a+bi)(c+di)=@i$를 만족할 때, 순서쌍 $(a, b, c, d)$의 개수는?",
      args: [[10], [15], [30], [20], [26]],
      make(N: number) {
        const groups: { s: number; pairs: string[]; ks: number[] }[] = [];
        for (let s = 2; s <= N; s++) {
          if (N % s) continue;
          const pairs = range(1, s).flatMap((m) =>
            range(1, s)
              .filter((v) => m * m + v * v === s && gcd(m, v) === 1)
              .map((v) => pair(m, v)),
          );
          if (pairs.length)
            groups.push({
              s,
              pairs,
              ks: range(1, N / s).filter((k) => (N / s) % k === 0),
            });
        }
        const total = groups.reduce(
          (t, g) => t + g.pairs.length * g.ks.length,
          0,
        );
        const onlyOnes = groups.reduce((t, g) => t + g.pairs.length, 0);
        return {
          branch: N % 2 ? "홀수인 경우" : "짝수인 경우",
          slots: [N],
          answer: `$${total}$`,
          steps: [
            `양변을 $a+bi$로 나누고 분모를 실수로 고치면 $c+di=\\dfrac{${N}i(a-bi)}{a^2+b^2}$이므로 $c=\\dfrac{${N}b}{a^2+b^2}$, $d=\\dfrac{${N}a}{a^2+b^2}$이다. 따라서 $c$, $d$가 자연수가 되는 $a$, $b$를 세면 된다.`,
            `$a$, $b$의 최대공약수를 $k$라 하고 $a=km$, $b=kn$으로 놓으면 $m$, $n$은 서로소이고, $c=\\dfrac{${N}n}{k(m^2+n^2)}$, $d=\\dfrac{${N}m}{k(m^2+n^2)}$이다.`,
            `$k(m^2+n^2)$이 $${N}m$과 $${N}n$의 공약수이고 $m$, $n$이 서로소이므로, $k(m^2+n^2)$은 $${N}$의 약수이다.`,
            ...groups.map(
              (g) =>
                `$m^2+n^2=${g.s}$이면 $(m, n)$은 ${list(g.pairs)}의 $${g.pairs.length}$개이고, $k$는 $${N / g.s}$의 양의 약수이므로 $${g.ks.length}$개이다. 이때 순서쌍은 $${g.pairs.length}\\times ${g.ks.length}=${g.pairs.length * g.ks.length}$개이다.`,
            ),
            `$${N}$의 다른 약수는 서로소인 두 자연수의 제곱의 합으로 쓸 수 없으므로, 구하는 개수는 $${groups.length > 1 ? `${groups.map((g) => g.pairs.length * g.ks.length).join("+")}=` : ""}${total}$이다.`,
          ],
          wrong: [
            [onlyOnes, "$a$, $b$가 서로소인 경우만 셌다."],
            [total / 2, "$a$와 $b$를 바꾼 경우를 세지 않았다."],
            [total * 2, "$a+bi$와 $c+di$를 바꾼 경우를 한 번 더 셌다."],
            [total + 2, "제곱의 합으로 쓸 수 없는 약수를 넣어 셌다."],
            ...near(total, "$k$가 될 수 있는 약수의 개수를 잘못 셌다."),
          ],
        };
      },
      check([t]) {
        const N = int(t);
        // 한 부분의 식 ad+bc=N에서 네 수는 모두 N보다 작다.
        const hits = range(1, N - 1).flatMap((a) =>
          range(1, N - 1).flatMap((b) => {
            const w = div(mul(n(N), E("i")), plus(n(a), mulSum(n(b), E("i"))));
            const [c, d] = [val(re(w)), val(im(w))];
            return c.d === BigInt(1) &&
              d.d === BigInt(1) &&
              c.n > BigInt(0) &&
              d.n > BigInt(0)
              ? [[a, b]]
              : [];
          }),
        );
        return res(hits.length, n(N));
      },
    }),
    spec({
      key: "count-pairs-with-real-expression",
      format: "단답형",
      difficulty: "심화상",
      title: "식의 값이 실수가 되는 정수의 순서쌍",
      ability: "reasoning",
      plan: "식을 두 항으로 나누어 허수부분을 인수분해하고 제곱의 합이 정해진 정수의 쌍을 센다.",
      why: "분수식을 나누어 정리해야 허수부분이 곱으로 드러나고 버릴 경우를 문제의 조건에서 찾아야 한다.",
      concepts: [1, 2],
      pre: ["m3-01-01-c8", KINDS],
      prompt:
        "$b$가 $0$이 아닌 두 정수 $a$, $b$에 대하여 $z=a+bi$이다. $\\dfrac{z^2+@}{z}$가 실수일 때, 순서쌍 $(a, b)$의 개수를 구하시오.",
      args: [[25], [50], [65], [100], [13]],
      make(N: number) {
        const both = range(1, N).flatMap((a) =>
          range(1, N)
            .filter((b) => a * a + b * b === N)
            .map((b) => pair(a, b)),
        );
        const root = Math.sqrt(N);
        const whole = Number.isInteger(root);
        const total = both.length * 4 + (whole ? 2 : 0);
        return {
          branch: whole ? "순허수인 경우도 있음" : "두 부분이 모두 0이 아님",
          slots: [N],
          answer: `$${total}$`,
          steps: [
            `$b$가 $0$이 아니므로 $z$는 $0$이 아니고, $\\dfrac{z^2+${N}}{z}=z+\\dfrac{${N}}{z}$이다.`,
            `$\\dfrac{${N}}{z}=\\dfrac{${N}(a-bi)}{a^2+b^2}$이므로 이 식의 허수부분은 $b-\\dfrac{${N}b}{a^2+b^2}=\\dfrac{b(a^2+b^2-${N})}{a^2+b^2}$이다.`,
            `실수이려면 허수부분이 $0$이어야 하고 $b$는 $0$이 아니므로 $a^2+b^2=${N}$이다.`,
            `$a$, $b$가 모두 $0$이 아닐 때 절댓값의 쌍은 ${list(both)}의 $${both.length}$개이고, 부호를 정하는 방법이 각각 $4$가지이므로 $${both.length * 4}$개이다.`,
            whole
              ? `$a=0$이면 $b=${root}$ 또는 $b=${-root}$로 $2$개이고, $b=0$인 경우는 조건에 맞지 않는다. 따라서 구하는 개수는 $${both.length * 4}+2=${total}$이다.`
              : `$${N}$은 제곱수가 아니므로 $a=0$인 경우는 없다. 따라서 구하는 개수는 $${total}$이다.`,
          ],
        };
      },
      check([t]) {
        const N = int(t);
        const hits = range(-N, N).flatMap((a) =>
          a * a > 4 * N
            ? []
            : range(-N, N).flatMap((b) => {
                if (!b || b * b > 4 * N) return [];
                const z = plus(n(a), mulSum(n(b), E("i")));
                return isNil(im(div(plus(mul(z, z), n(N)), z))) ? [[a, b]] : [];
              }),
        );
        return res(hits.length, eq("a^2+b^2", N));
      },
    }),
    spec({
      key: "squares-from-three-products",
      format: "단답형",
      difficulty: "심화상",
      title: "세 곱이 주어진 복소수의 제곱의 합",
      ability: "problem_solving",
      plan: "두 곱을 곱하여 나머지 곱으로 나누면 한 수의 제곱이 됨을 이용해 세 제곱을 구한다.",
      why: "각 수를 따로 구하지 않고 곱끼리 나누어 제곱을 얻는 관계를 찾아 세 번 적용해야 한다.",
      concepts: [1, 2, 3],
      pre: ["m2-01-06-c5", RATIONAL],
      prompt:
        "세 복소수 $x$, $y$, $z$가 $xy=@$, $yz=@$, $zx=@$를 만족할 때, $x^2+y^2+z^2$의 값을 구하시오.",
      args: [
        [
          [1, 1],
          [2, 1],
          [1, -1],
        ],
        [
          [2, 1],
          [1, 1],
          [1, -2],
        ],
        [
          [1, 2],
          [1, -1],
          [2, 1],
        ],
        [
          [1, -1],
          [1, 2],
          [2, 0],
        ],
        [
          [3, 1],
          [1, 1],
          [1, -1],
        ],
      ] as [x: Z, y: Z, z: Z][],
      make(x: Z, y: Z, z: Z) {
        const [a, b, c] = [zmul(x, y), zmul(y, z), zmul(z, x)];
        const [x2, y2, z2] = [zmul(x, x), zmul(y, y), zmul(z, z)];
        const s = zadd(zadd(x2, y2), z2);
        const line = (u: Z, v: Z, w: Z, l: string) => {
          const m = zmul(u, v);
          return `$${product(u, v)}$이므로 $${l}^2=${quotient(m, w)}$이다.`;
        };
        return {
          branch: [a, b, c].some((v) => !v[0] || !v[1])
            ? "실수나 순허수인 곱이 있음"
            : "세 곱에 두 부분이 모두 있음",
          slots: [zt(a), zt(b), zt(c)],
          answer: `$${zt(s)}$`,
          steps: [
            `세 곱이 모두 $0$이 아니므로 $x$, $y$, $z$도 모두 $0$이 아니다. $(xy)(zx)=x^2\\times yz$이므로 $x^2=\\dfrac{(xy)(zx)}{yz}$이고, 같은 방법으로 $y^2=\\dfrac{(xy)(yz)}{zx}$, $z^2=\\dfrac{(yz)(zx)}{xy}$이다.`,
            line(a, c, b, "x"),
            line(a, b, c, "y"),
            line(b, c, a, "z"),
            `따라서 $x^2+y^2+z^2=${zt(x2)}+${zp(y2)}+${zp(z2)}=${zt(s)}$이다.`,
          ],
        };
      },
      check(t) {
        const [a, b, c] = t.map(C);
        [a, b, c].forEach(nonzero);
        const [x, y, z] = [
          div(mul(a, c), b),
          div(mul(a, b), c),
          div(mul(b, c), a),
        ];
        return res(plus(plus(x, y), z), [
          eq("x^2", x),
          eq("y^2", y),
          eq("z^2", z),
        ]);
      },
    }),
    spec({
      key: "two-sums-of-squares",
      format: "서술형",
      difficulty: "심화상",
      title: "복소수의 곱으로 찾는 제곱의 합",
      ability: "reasoning",
      plan: "곱의 두 부분의 제곱의 합에 대한 등식을 증명하고 부호를 바꾼 곱에도 적용한다.",
      why: "일반적인 등식을 증명한 다음 허수부분의 부호를 바꾸어도 제곱의 합이 같다는 점을 이용해야 한다.",
      concepts: [3, 4],
      pre: ["m3-02-01-c3", "m3-02-03-c4"],
      prompt:
        "네 실수 $a$, $b$, $c$, $d$에 대하여 $(a+bi)(c+di)$의 실수부분과 허수부분의 제곱의 합이 $(a^2+b^2)(c^2+d^2)$과 같음을 보이시오. 또 이를 이용하여 $p^2+q^2=(@^2+@^2)(@^2+@^2)$이고 $p<q$인 두 자연수 $p$, $q$의 순서쌍 $(p, q)$ 두 개를 구하시오.",
      args: [
        [2, 1, 3, 2],
        [2, 1, 4, 1],
        [2, 1, 5, 2],
        [3, 1, 3, 2],
        [3, 2, 4, 1],
      ],
      make(a, b, c, d) {
        const [z, w]: [Z, Z] = [
          [a, b],
          [c, d],
        ];
        const [u, v] = [zmul(z, w), zmul(z, flip(w))];
        const up = (t: Z) =>
          [Math.abs(t[0]), Math.abs(t[1])].sort((x, y) => x - y) as [
            number,
            number,
          ];
        const N = size(z) * size(w);
        const pairs = [up(u), up(v)].sort((s, t) => s[0] - t[0]);
        return {
          branch:
            v[1] < 0
              ? "부호를 바꾼 곱의 허수부분이 음수"
              : "두 곱의 허수부분이 양수",
          slots: [a, b, c, d],
          answer: list(pairs.map((t) => pair(...t))),
          steps: [
            [
              `곱을 전개하면 $(a+bi)(c+di)=(ac-bd)+(ad+bc)i$이므로 실수부분은 $ac-bd$, 허수부분은 $ad+bc$이다.`,
              `곱을 네 항으로 바르게 전개했다.`,
              `분배법칙을 두 번 나누어 써도 된다.`,
              `$i^2=-1$을 쓰지 않아 $bd$의 부호를 틀렸다.`,
            ],
            [
              `두 부분의 제곱의 합은 $(ac-bd)^2+(ad+bc)^2=a^2c^2+b^2d^2+a^2d^2+b^2c^2=(a^2+b^2)(c^2+d^2)$이다. 전개할 때 $-2abcd$와 $2abcd$의 합이 $0$이 된다.`,
              `두 제곱을 바르게 전개했다.`,
              `우변을 전개하여 좌변과 같음을 보여도 된다.`,
              `$abcd$가 있는 두 항을 정리하지 않았다.`,
            ],
            [
              `$${product(z, w)}$이므로 $${Math.abs(u[0])}^2+${Math.abs(u[1])}^2=${N}$이다.`,
              `주어진 수를 두 복소수의 두 부분으로 바르게 놓았다.`,
              `실수부분과 허수부분을 구하는 식에 바로 넣어도 된다.`,
              `네 수를 복소수의 두 부분에 잘못 나누어 넣었다.`,
            ],
            [
              `$d$를 $-d$로 바꾸어도 $c^2+d^2$의 값은 같다. $${product(z, flip(w))}$이므로 $${Math.abs(v[0])}^2+${Math.abs(v[1])}^2=${N}$이다.`,
              `허수부분의 부호를 바꾸어도 제곱의 합이 같음을 알았다.`,
              `$b$의 부호를 바꾸거나 한 수의 두 부분을 바꾸어도 된다.`,
              `처음과 같은 곱만 다시 계산하였다.`,
            ],
            `$p<q$이므로 구하는 순서쌍은 ${list(pairs.map((t) => pair(...t)))}이다.`,
          ],
        };
      },
      check(t) {
        const [a, b, c, d] = t.map(int);
        const N = (a * a + b * b) * (c * c + d * d);
        const hits = range(1, 60).flatMap((p) =>
          range(p + 1, 60)
            .filter((q) => p * p + q * q === N)
            .map((q) => [p, q]),
        );
        need(hits.length === 2, "순서쌍이 두 개가 아닙니다.");
        const m = mul(E("a+bi"), E("c+di"));
        const i = (v: number) => mulSum(n(v), E("i"));
        const [z, w, v] = [
          plus(n(a), i(b)),
          plus(n(c), i(d)),
          plus(n(c), i(-d)),
        ];
        return res(
          hits.map(([p, q]) => `$(${p}, ${q})$`).join(", "),
          [re(m), im(m)],
          plus(mulSum(re(m), re(m)), mulSum(im(m), im(m))),
          [mul(z, w), n(N)],
          [mul(z, v), n(N)],
        );
      },
    }),
    spec({
      key: "repeated-rule-returns",
      format: "서술형",
      difficulty: "심화상",
      title: "되풀이하면 처음으로 돌아오는 계산",
      ability: "reasoning",
      plan: "같은 계산을 두 번 한 결과를 문자로 정리하고 네 번 하면 돌아옴을 보여 횟수를 줄인다.",
      why: "문자로 계산하여 규칙을 증명한 뒤 횟수를 4로 나눈 나머지로 바꾸어야 한다.",
      concepts: [1, 4],
      pre: ["m2-01-08-c6", "m3-02-01-c1"],
      prompt:
        "복소수 $z$를 $\\dfrac{1+z}{1-z}$로 바꾸는 계산을 $z=@$에서 시작하여 되풀이한다. 이 계산을 네 번 하면 처음의 수로 돌아옴을 보이고, $@$번 한 결과를 구하시오.",
      args: [
        [[2, 1], 21],
        [[1, 1], 30],
        [[1, 2], 43],
        [[-2, 1], 24],
        [[3, 1], 50],
      ] as [z: Z, count: number][],
      make(z: Z, count: number) {
        const r = count % 4;
        const top: Z = [1 + z[0], z[1]];
        const bot: Z = [1 - z[0], -z[1]];
        const f = zmul(top, flip(bot));
        const fN = size(bot);
        const one = zover(f, fN);
        // -1/z = -z̄/|z|²
        const two = zover([-z[0], z[1]], size(z));
        const three = zover([-f[0] * fN, f[1] * fN], size(f));
        const ans = [zt(z), one, two, three][r];
        const twoLine = `-\\dfrac{1}{${zt(z)}}=-\\dfrac{${zt(flip(z))}}{${size(z)}}=${two}`;
        const last = [
          `처음의 수가 $${zt(z)}$이므로 구하는 결과도 $${ans}$이다.`,
          `$${count}$번 한 결과는 한 번 한 결과와 같고, 그 값은 $${quotient(top, bot)}$이다.`,
          `$${count}$번 한 결과는 두 번 한 결과와 같고, 그 값은 $${twoLine}$이다.`,
          `$${count}$번 한 결과는 세 번 한 결과와 같다. 한 번 한 결과가 $${quotient(top, bot)}$이고 여기에서 두 번 더 하면 $-\\dfrac{1}{${one}}=${three}$이다.`,
        ][r];
        return {
          branch: `나머지가 ${r}`,
          slots: [zt(z), count],
          answer: `$${ans}$`,
          steps: [
            `$z$가 $0$, $1$, $-1$이 아니면 아래의 분모는 모두 $0$이 아니다. 한 번 한 결과는 $\\dfrac{1+z}{1-z}$이다.`,
            [
              `두 번 한 결과는 $\\dfrac{1+z}{1-z}$를 다시 넣은 것이다. 분모와 분자에 $1-z$를 곱하면 분자는 $(1-z)+(1+z)=2$, 분모는 $(1-z)-(1+z)=-2z$가 되므로 두 번 한 결과는 $-\\dfrac{1}{z}$이다.`,
              `한 번 한 결과를 다시 넣은 식을 세웠다.`,
              `분자와 분모를 각각 통분하여 정리해도 된다.`,
              `분모에서 $1+z$를 뺄 때 $z$의 부호를 바꾸지 않았다.`,
            ],
            `두 번 할 때마다 역수를 구하여 부호를 바꾼 수가 된다. $-\\dfrac{1}{z}$의 역수는 $-z$이고 부호를 바꾸면 $z$이므로, 네 번 한 결과는 $z$이다. 따라서 네 번 하면 처음의 수로 돌아온다.`,
            [
              `$${count}=4\\times ${Math.floor(count / 4)}${sgn(r)}$이므로 $${count}$번 한 결과는 ${r ? `$${r}$번 한 결과` : "처음의 수"}와 같다.`,
              `횟수를 $4$로 나누는 식을 세웠다.`,
              `네 번씩 묶어 남는 횟수를 세어도 된다.`,
              `나머지 대신 몫을 횟수로 썼다.`,
            ],
            [
              last,
              `남은 횟수만큼 계산하는 식을 세웠다.`,
              `처음의 수에서 한 번씩 차례로 계산하여 확인해도 된다.`,
              `분모를 실수로 고칠 때 부호를 틀렸다.`,
            ],
          ],
        };
      },
      check([t, m]) {
        const count = int(m);
        const step = (z: Sum) => {
          const d = minus(n(1), z);
          nonzero(d);
          return div(plus(n(1), z), d);
        };
        let v = C(t);
        for (let i = 0; i < count; i++) v = step(v);
        return res(v, [n(2), E("-2z")], n(count), v);
      },
    }),
  ],
};

/** 순허수로 나눌 때 분자에 i를 곱한 전개식 */
function expand2(z: Z): string {
  return `${lead(z[0])}i${sgn(z[1])}i^2`;
}
/** 두 부분이 모두 있는 수의 제곱의 전개식 */
function expand2sq([a, b]: Z): string {
  return `${a * a}${sgn(2 * a * b)}i+${b * b}i^2`;
}
