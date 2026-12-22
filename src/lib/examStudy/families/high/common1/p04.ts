/** HC10104 곱셈공식의 변형 */
import {
  E,
  divide,
  eq,
  int,
  need,
  only,
  plus,
  range,
  res,
  times,
} from "../check";
import { sgn, wrap } from "../mp";
import { spec, type HighLessonSpecs } from "../spec";
import { near, place, pt } from "./kit";

const SQUARE = "m3-02-01-c3";
const SQUARE_CHANGE = "m3-02-01-c9";
const ROOT = "m3-01-01-c1";
const RATIONAL = "m3-02-01-c8";
const VALUE = "m2-01-08-c3";
const SYSTEM = "m2-03-01-c5";
const DIVISORS = "m1-01-02-c5";
const BY_FACTOR = "m3-03-01-c5";
const isSquare = (v: number) => v >= 0 && Number.isInteger(Math.sqrt(v));
/** 제곱하여 v가 되는 0 이상의 정수 */
const root = (v: number) => only(range(0, 400).filter((r) => r * r === v));
const natural = (s: number, m: number) =>
  isSquare(s * s - 4 * m) ? "두 값이 정수" : "두 값이 무리수";
const bySign = (m: number) => (m > 0 ? "곱이 양수" : "곱이 음수");
const cube = (s: number, m: number) => s ** 3 - 3 * m * s;

export const p04: HighLessonSpecs = {
  lesson: "HC10104",
  specs: [
    /* ── 기본 ── */
    spec({
      key: "gap-from-sum-and-product",
      format: "객관식",
      difficulty: "기본",
      title: "합과 곱으로 구하는 두 수의 차",
      ability: "calculation",
      plan: "차의 제곱을 합의 제곱과 곱으로 나타내고 크기 조건으로 부호를 정한다.",
      why: "변형식 하나를 적용하고 양의 제곱근을 고르면 된다.",
      concepts: [1],
      pre: [SQUARE_CHANGE, ROOT],
      prompt:
        "$x>y$인 두 실수 $x$, $y$에 대하여 $x+y=@$, $xy=@$일 때, $x-y$의 값은?",
      args: [
        [9, 14],
        [4, -5],
        [-7, 10],
        [2, -24],
        [11, 18],
      ],
      make(s, m) {
        const g = s * s - 4 * m;
        const d = Math.sqrt(g);
        return {
          branch: bySign(m),
          slots: [s, m],
          answer: `$${d}$`,
          steps: [
            `$(x-y)^2=(x+y)^2-4xy=${wrap(s)}^2-4\\times ${wrap(m)}=${g}$이다.`,
            `$x>y$에서 $x-y$는 양수이므로 $x-y=${d}$이다.`,
          ],
          wrong: [
            [-d, "$x>y$라는 조건을 쓰지 않고 음의 제곱근을 골랐다."],
            [g, "차의 제곱을 구하고 제곱근을 구하지 않았다."],
            [s * s - 2 * m, "두 수의 제곱의 합을 구했다."],
            [s - m, "합에서 곱을 뺐다."],
            ...near(d, "곱의 네 배를 잘못 계산했다."),
          ],
        };
      },
      check([s, m]) {
        const g = int(s) ** 2 - 4 * int(m);
        return res(root(g), g);
      },
    }),
    spec({
      key: "product-from-gap-and-squares",
      format: "객관식",
      difficulty: "기본",
      title: "차와 제곱의 합으로 구하는 곱",
      ability: "understanding",
      plan: "차의 제곱을 전개한 식을 곱에 대하여 정리한다.",
      why: "변형식을 거꾸로 읽어 곱을 구하는 한 번의 적용이다.",
      concepts: [1],
      pre: [SQUARE_CHANGE],
      prompt: "$x-y=@$, $x^2+y^2=@$일 때, $xy$의 값은?",
      args: [
        [3, 29],
        [6, 20],
        [-2, 34],
        [-5, 13],
        [4, 40],
      ],
      make(d, Q) {
        const m = (Q - d * d) / 2;
        return {
          branch: bySign(m),
          slots: [d, Q],
          answer: `$${m}$`,
          steps: [
            `$(x-y)^2=x^2+y^2-2xy$이므로 $2xy=x^2+y^2-(x-y)^2$이다.`,
            `값을 대입하면 $2xy=${Q}-${wrap(d)}^2=${2 * m}$이므로 $xy=${m}$이다.`,
          ],
          wrong: [
            [-m, "이항할 때 부호를 바꾸지 않았다."],
            [2 * m, "곱의 두 배를 구하고 $2$로 나누지 않았다."],
            ...(m % 2 ? [] : [[m / 2, "$2$로 두 번 나누었다."] as const]),
            [(Q + d * d) / 2, "제곱의 합에 차의 제곱을 더했다."],
            [(Q - d) / 2, "차를 제곱하지 않았다."],
            ...near(m, "나눗셈을 잘못 계산했다."),
          ],
        };
      },
      check([d, Q]) {
        const twice = int(Q) - int(d) ** 2;
        return res(twice / 2, eq("2xy", twice));
      },
    }),
    spec({
      key: "volume-gap-of-two-cubes",
      format: "단답형",
      difficulty: "기본",
      title: "직사각형의 두 변으로 만든 정육면체의 부피의 차",
      ability: "understanding",
      plan: "두 변의 차와 넓이를 차와 곱으로 읽고 세제곱의 차를 구한다.",
      why: "길이의 조건을 두 문자의 차와 곱으로 옮기면 변형식에 대입하는 것으로 끝난다.",
      concepts: [2],
      pre: [VALUE],
      prompt:
        "가로의 길이가 세로의 길이보다 $@$만큼 길고 넓이가 $@$인 직사각형이 있다. 가로를 한 모서리로 하는 정육면체의 부피에서 세로를 한 모서리로 하는 정육면체의 부피를 뺀 값을 구하시오.",
      args: [
        [2, 5],
        [3, 10],
        [4, 3],
        [2, 15],
        [5, 2],
      ],
      make(d, m) {
        const r = d ** 3 + 3 * m * d;
        return {
          branch: isSquare(d * d + 4 * m)
            ? "두 변의 길이가 자연수"
            : "두 변의 길이가 무리수",
          slots: [d, m],
          answer: `$${r}$`,
          steps: [
            `가로의 길이를 $x$, 세로의 길이를 $y$라 하면 $x-y=${d}$, $xy=${m}$이고, 구하는 값은 $x^3-y^3$이다.`,
            `$(x-y)^3=x^3-y^3-3xy(x-y)$이므로 $x^3-y^3=(x-y)^3+3xy(x-y)=${d}^3+3\\times ${m}\\times ${d}=${r}$이다.`,
          ],
        };
      },
      check([d, m]) {
        const [gap, area] = [int(d), int(m)];
        need(gap > 0 && area > 0);
        // 세로 y는 y^2+dy-m=0의 양수인 해이다. 이 식으로 차수를 낮추어 (y+d)^3-y^3의 값을 구한다.
        const wide = E(`y+${gap}`);
        const f = plus(times(wide, times(wide, wide)), E("y^3"), -1);
        const [, rest] = divide(f, E(`y^2+${gap}y-${area}`), "y");
        const r = int(rest);
        return res(r, eq("x-y", gap), eq("xy", area), eq("x^3-y^3", r));
      },
    }),
    spec({
      key: "squares-of-three-gaps",
      format: "단답형",
      difficulty: "기본",
      title: "세 수의 차의 제곱의 합",
      ability: "understanding",
      plan: "차의 제곱의 합을 세 수의 합과 두 수씩의 곱의 합으로 나타낸다.",
      why: "세 제곱을 전개하고 이미 아는 변형식을 한 번 쓰면 된다.",
      concepts: [4],
      pre: [SQUARE, VALUE],
      prompt:
        "$a+b+c=@$, $ab+bc+ca=@$일 때, $(a-b)^2+(b-c)^2+(c-a)^2$의 값을 구하시오.",
      args: [
        [6, 11],
        [2, -5],
        [-4, 1],
        [8, 17],
        [3, -10],
      ],
      make(s, e) {
        const Q = s * s - 2 * e;
        const r = 2 * (Q - e);
        return {
          branch: e > 0 ? "곱의 합이 양수" : "곱의 합이 음수",
          slots: [s, e],
          answer: `$${r}$`,
          steps: [
            `$a^2+b^2+c^2=(a+b+c)^2-2(ab+bc+ca)=${wrap(s)}^2-2\\times ${wrap(e)}=${Q}$이다.`,
            `주어진 식을 전개하면 $2(a^2+b^2+c^2)-2(ab+bc+ca)$이므로 그 값은 $2\\times ${Q}-2\\times ${wrap(e)}=${r}$이다.`,
          ],
        };
      },
      check([s, e]) {
        const Q = int(s) ** 2 - 2 * int(e);
        return res(2 * Q - 2 * int(e), Q);
      },
    }),
    spec({
      key: "squares-on-rectangle-sides",
      format: "서술형",
      difficulty: "기본",
      title: "직사각형의 두 변 위의 정사각형",
      ability: "problem_solving",
      plan: "둘레와 넓이를 두 변의 합과 곱으로 읽고 제곱의 합을 구한다.",
      why: "도형의 조건을 합과 곱으로 바꾸어 변형식 하나를 쓰면 된다.",
      concepts: [1],
      pre: [SQUARE_CHANGE, VALUE],
      prompt:
        "둘레의 길이가 $@$이고 넓이가 $@$인 직사각형이 있다. 이 직사각형의 가로를 한 변으로 하는 정사각형과 세로를 한 변으로 하는 정사각형의 넓이의 합을 구하고, 그 과정을 서술하시오.",
      args: [
        [18, 20],
        [16, 11],
        [22, 24],
        [14, 9],
        [20, 21],
      ],
      make(L, A) {
        const s = L / 2;
        const Q = s * s - 2 * A;
        return {
          branch: natural(s, A),
          slots: [L, A],
          answer: `$${Q}$`,
          steps: [
            `직사각형의 가로의 길이를 $x$, 세로의 길이를 $y$라 한다.`,
            [
              `둘레의 길이에서 $2(x+y)=${L}$이므로 $x+y=${s}$이다.`,
              `둘레의 길이를 $x$, $y$의 식으로 나타내었다.`,
              `이웃한 두 변의 길이의 합이 둘레의 절반임을 바로 써도 된다.`,
              `둘레의 길이를 두 변의 합으로 보았다.`,
            ],
            `넓이에서 $xy=${A}$이다.`,
            [
              `두 정사각형의 넓이의 합은 $x^2+y^2=(x+y)^2-2xy=${s}^2-2\\times ${A}=${Q}$이다.`,
              `넓이의 합을 $x^2+y^2$으로 나타내고 변형식을 세웠다.`,
              `한 변이 $x+y$인 정사각형을 네 조각으로 나누어 설명해도 된다.`,
              `두 변의 곱을 한 번만 뺐다.`,
            ],
            `따라서 두 정사각형의 넓이의 합은 $${Q}$이다.`,
          ],
        };
      },
      check([L, A]) {
        const s = int(L) / 2;
        need(s * s >= 4 * int(A));
        const Q = s * s - 2 * int(A);
        return res(Q, eq("x+y", s), eq("x^2+y^2", Q));
      },
    }),
    spec({
      key: "two-squares-from-reciprocal-gap",
      format: "서술형",
      difficulty: "기본",
      title: "역수와의 차를 제곱하기",
      ability: "calculation",
      plan: "주어진 식의 양변을 제곱하고 역수와의 곱이 일정함을 쓴다.",
      why: "양변을 제곱한 결과를 이어 쓰면 두 값이 차례로 나온다.",
      concepts: [3],
      pre: [SQUARE_CHANGE, VALUE],
      prompt:
        "$x-\\dfrac{1}{x}=@$일 때, $x^2+\\dfrac{1}{x^2}$의 값과 $\\left(x+\\dfrac{1}{x}\\right)^2$의 값을 차례로 구하고, 그 과정을 서술하시오.",
      args: [[3], [-2], [5], [-4], [6]],
      make(k) {
        const Q = k * k + 2;
        return {
          branch: k > 0 ? "차가 양수" : "차가 음수",
          slots: [k],
          answer: `$${Q}$, $${Q + 2}$`,
          steps: [
            `$x$와 $\\dfrac{1}{x}$의 곱은 $x$의 값에 관계없이 $1$이다.`,
            [
              `$x-\\dfrac{1}{x}=${k}$의 양변을 제곱하면 $x^2-2+\\dfrac{1}{x^2}=${k * k}$이다.`,
              `좌변을 제곱하여 세 항으로 전개하였다.`,
              `$x^2+\\dfrac{1}{x^2}$을 차의 제곱에 $2$를 더한 식으로 바로 써도 된다.`,
              `두 수의 곱의 두 배인 $2$를 빠뜨렸다.`,
            ],
            `$2$를 이항하면 $x^2+\\dfrac{1}{x^2}=${k * k}+2=${Q}$이다.`,
            [
              `합의 제곱을 전개하면 $x^2+2+\\dfrac{1}{x^2}$이므로 그 값은 $${Q}+2=${Q + 2}$이다.`,
              `합의 제곱을 바르게 전개하였다.`,
              `합의 제곱이 차의 제곱보다 $4$만큼 큼을 이용해도 된다.`,
              `합의 제곱과 제곱의 합을 같은 것으로 보았다.`,
            ],
            `따라서 구하는 값은 차례로 $${Q}$, $${Q + 2}$이다.`,
          ],
        };
      },
      check([k]) {
        const v = int(k);
        return res(
          `$${v * v + 2}$, $${v * v + 4}$`,
          [eq("x-\\dfrac{1}{x}", v), v * v],
          v * v + 4,
        );
      },
    }),
    /* ── 응용 ── */
    spec({
      key: "conjugates-after-rationalizing",
      format: "객관식",
      difficulty: "응용",
      title: "분모를 유리화한 두 수의 대칭식",
      ability: "problem_solving",
      plan: "두 수를 유리화하여 합과 곱을 구하고 식을 합과 곱으로 고친다.",
      why: "유리화로 합과 곱을 먼저 만들고 대칭식의 변형을 이어 써야 한다.",
      concepts: [1],
      pre: [RATIONAL, SQUARE_CHANGE],
      prompt:
        "$x=\\dfrac{@}{@-\\sqrt{@}}$, $y=\\dfrac{@}{@+\\sqrt{@}}$일 때, $x^2-xy+y^2$의 값은?",
      args: [
        [4, 3, 5],
        [2, 3, 7],
        [10, 4, 11],
        [6, 5, 19],
        [4, 4, 14],
      ],
      make(k, a, b) {
        const D = a * a - b;
        const u = k / D;
        const s = 2 * a * u;
        const m = (k * k) / D;
        const r = s * s - 3 * m;
        const say = (t: string) =>
          u === 1
            ? `${a}${t}\\sqrt{${b}}`
            : `${u}(${a}${t}\\sqrt{${b}})=${u * a}${t}${u}\\sqrt{${b}}`;
        return {
          branch: u === 1 ? "분자와 분모가 약분됨" : "약분한 뒤 계수가 남음",
          slots: [k, a, b, k, a, b],
          answer: `$${r}$`,
          steps: [
            `분모를 각각 유리화하면 $x=${say("+")}$, $y=${say("-")}$이다.`,
            `두 수의 합과 곱은 $x+y=${s}$, $xy=${m}$이다.`,
            `$x^2-xy+y^2=(x+y)^2-3xy$이므로 구하는 값은 $${s}^2-3\\times ${m}=${r}$이다.`,
          ],
          wrong: place(
            [
              [s * s - 4 * m, "차의 제곱을 구했다."],
              [2 * s - 3 * m, "합을 제곱하지 않고 $2$배 했다."],
              [s - 3 * m, "합을 제곱하지 않았다."],
              [m, "두 수의 곱을 답으로 썼다."],
            ],
            [
              [s * s - 2 * m, "$x^2+y^2$의 값까지만 구했다."],
              [s * s - m, "곱을 한 번만 뺐다."],
              [s * s, "합의 제곱을 그대로 답으로 썼다."],
              [s * s + m, "곱을 빼지 않고 더했다."],
            ],
            // 정답이 ③, ④, ⑤번 가운데 놓이도록 유형마다 나눈다.
            2 + (b % 3),
          ),
        };
      },
      check([k, a, b, l, c, d]) {
        const X = E(`\\dfrac{${k}}{${a}-\\sqrt{${b}}}`);
        const Y = E(`\\dfrac{${l}}{${c}+\\sqrt{${d}}}`);
        const [s, m] = [int(plus(X, Y)), int(times(X, Y))];
        return res(s * s - 3 * m, eq("x+y", s), eq("xy", m));
      },
    }),
    spec({
      key: "gap-square-from-a-factor-of-cubes",
      format: "객관식",
      difficulty: "응용",
      title: "세제곱의 합을 나누어 찾는 합과 곱",
      ability: "reasoning",
      plan: "세제곱의 합이 주어진 식과 합의 곱임을 써서 합을 구하고, 다시 곱을 찾는다.",
      why: "합도 곱도 주어지지 않아 두 식의 관계에서 합을 먼저 찾고 다른 변형식으로 이어야 한다.",
      concepts: [1, 2],
      pre: [SQUARE_CHANGE, "m2-02-01-c3"],
      prompt:
        "두 실수 $x$, $y$에 대하여 $x^3+y^3=@$, $x^2-xy+y^2=@$일 때, $(x-y)^2$의 값은?",
      args: [
        [28, 7],
        [-26, 13],
        [35, 7],
        [45, 15],
        [-40, 10],
      ],
      make(c, t) {
        const s = c / t;
        const m = (s * s - t) / 3;
        const r = s * s - 4 * m;
        return {
          branch: bySign(m),
          slots: [c, t],
          answer: `$${r}$`,
          steps: [
            `$x^3+y^3=(x+y)(x^2-xy+y^2)$이므로 $${c}=${t}(x+y)$에서 $x+y=${s}$이다.`,
            `$x^2-xy+y^2=(x+y)^2-3xy$이므로 $${t}=${s * s}-3xy$에서 $xy=${m}$이다.`,
            `따라서 $(x-y)^2=(x+y)^2-4xy=${s * s}-4\\times ${wrap(m)}=${r}$이다.`,
          ],
          wrong: [
            [t + m, "제곱의 합을 구했다."],
            [s * s + 4 * m, "곱의 네 배를 빼지 않고 더했다."],
            [t - 2 * m, "$x^2-xy+y^2$에서 곱을 한 번 더 뺐다."],
            [t, "$x^2-xy+y^2$을 차의 제곱으로 보았다."],
            ...near(r, "곱을 구할 때 나눗셈을 잘못했다."),
          ],
        };
      },
      check([c, t]) {
        const [cubes, form] = [int(c), int(t)];
        // 정수인 합과 곱을 모두 넣어 두 조건에 맞는 것을 찾는다.
        const hits = range(-20, 20).flatMap((s) =>
          range(-60, 60)
            .filter(
              (m) =>
                s * s - 3 * m === form &&
                s ** 3 - 3 * m * s === cubes &&
                s * s >= 4 * m,
            )
            .map((m) => [s, m]),
        );
        const [s, m] = only(hits);
        return res(s * s - 4 * m, eq("x+y", s), eq("xy", m));
      },
    }),
    spec({
      key: "cubes-of-two-fractions-with-fixed-product",
      format: "단답형",
      difficulty: "응용",
      title: "곱이 일정한 두 분수의 세제곱의 차",
      ability: "understanding",
      plan: "두 분수의 곱이 문자에 관계없이 일정함을 찾고 세제곱의 차를 차와 곱으로 나타낸다.",
      why: "두 분수의 곱이 1인 경우와 아닌 경우가 있어 역수의 공식을 그대로 쓰지 못하고 곱의 값을 스스로 찾아야 한다.",
      concepts: [2, 3],
      pre: ["m2-02-01-c3", VALUE],
      prompt:
        "$\\dfrac{x}{@}-\\dfrac{@}{x}=@$일 때, $\\dfrac{x^3}{@}-\\dfrac{@}{x^3}$의 값을 구하시오.",
      args: [
        [2, 4, 3],
        [2, 6, -2],
        [3, 3, 2],
        [3, 6, -4],
        [2, 10, 1],
      ],
      make(a, b, k) {
        const m = b / a;
        const r = k ** 3 + 3 * m * k;
        const [u, v] = [`\\dfrac{x}{${a}}`, `\\dfrac{${b}}{x}`];
        return {
          branch: m === 1 ? "두 분수의 곱이 1" : "두 분수의 곱이 1이 아님",
          slots: [a, b, k, a ** 3, b ** 3],
          answer: `$${r}$`,
          steps: [
            `$\\dfrac{x^3}{${a ** 3}}$과 $\\dfrac{${b ** 3}}{x^3}$은 각각 $${u}$와 $${v}$의 세제곱이고, 두 분수의 곱은 $${u}\\times ${v}=\\dfrac{${b}}{${a}}=${m}$으로 $x$의 값에 관계없이 일정하다.`,
            `따라서 $\\left(${u}\\right)^3-\\left(${v}\\right)^3=\\left(${u}-${v}\\right)^3+3\\times ${m}\\times \\left(${u}-${v}\\right)=${wrap(k)}^3+3\\times ${m}\\times ${wrap(k)}=${r}$이다.`,
          ],
        };
      },
      check([a, b, k, c, d]) {
        const [p, q, gap] = [int(a), int(b), int(k)];
        need(int(c) === p ** 3 && int(d) === q ** 3 && q % p === 0);
        // t=x/a로 놓으면 b/x=(b/a)/t=t-k이다. t^2=kt+b/a로 차수를 낮추어 t^3-(t-k)^3의 값을 구한다.
        const y = E(`t-(${gap})`);
        const f = plus(E("t^3"), times(y, times(y, y)), -1);
        const [, rest] = divide(f, E(`t^2-(${gap})t-${q / p}`), "t");
        return res(int(rest), eq(`\\dfrac{${q}}{${p}}`, q / p));
      },
    }),
    spec({
      key: "squares-from-reciprocal-sum",
      format: "단답형",
      difficulty: "응용",
      title: "역수의 합에서 찾는 곱",
      ability: "reasoning",
      plan: "역수의 합을 통분하여 곱을 구하고 제곱의 합으로 잇는다.",
      why: "통분한 식에서 곱을 읽어 내어 다른 변형식에 써야 한다.",
      concepts: [1, 3],
      pre: [SQUARE_CHANGE, "m2-02-01-c3"],
      prompt:
        "$0$이 아닌 두 실수 $x$, $y$에 대하여 $x+y=@$, $\\dfrac{1}{x}+\\dfrac{1}{y}=@$일 때, $x^2+y^2$의 값을 구하시오.",
      args: [
        [6, 2],
        [6, -1],
        [10, 2],
        [-6, 3],
        [8, 4],
      ],
      make(s, k) {
        const m = s / k;
        const r = s * s - 2 * m;
        return {
          branch: bySign(m),
          slots: [s, k],
          answer: `$${r}$`,
          steps: [
            `역수의 합을 통분하면 $\\dfrac{1}{x}+\\dfrac{1}{y}=\\dfrac{x+y}{xy}$이므로 $\\dfrac{${s}}{xy}=${k}$에서 $xy=${m}$이다.`,
            `따라서 $x^2+y^2=(x+y)^2-2xy=${wrap(s)}^2-2\\times ${wrap(m)}=${r}$이다.`,
          ],
        };
      },
      check([s, k]) {
        const m = int(s) / int(k);
        need(Number.isInteger(m));
        return res(int(s) ** 2 - 2 * m, eq("xy", m));
      },
    }),
    spec({
      key: "box-diagonal-from-edges-and-surface",
      format: "서술형",
      difficulty: "응용",
      title: "모서리의 합과 겉넓이로 구하는 대각선",
      ability: "problem_solving",
      plan: "모서리의 합과 겉넓이를 세 수의 합과 곱의 합으로 읽어 제곱의 합을 구한다.",
      why: "입체도형의 두 조건을 식으로 바꾸고 피타고라스 정리와 이어야 한다.",
      concepts: [4],
      pre: ["m2-08-01-c1", "m1-07-04-c3", ROOT],
      prompt:
        "모든 모서리의 길이의 합이 $@$이고 겉넓이가 $@$인 직육면체가 있다. 이 직육면체의 대각선의 길이를 구하고, 그 과정을 서술하시오.",
      args: [
        [1, 2, 2],
        [1, 2, 3],
        [2, 3, 6],
        [2, 3, 4],
        [1, 4, 8],
      ],
      make(a, b, c) {
        const s = a + b + c;
        const S = 2 * (a * b + b * c + c * a);
        const Q = s * s - S;
        const d = isSquare(Q) ? `${Math.sqrt(Q)}` : `\\sqrt{${Q}}`;
        return {
          branch: isSquare(Q) ? "길이가 자연수" : "길이가 무리수",
          slots: [4 * s, S],
          answer: `$${d}$`,
          steps: [
            `한 꼭짓점에서 만나는 세 모서리의 길이를 $a$, $b$, $c$라 한다.`,
            [
              `길이가 같은 모서리가 네 개씩 있으므로 $4(a+b+c)=${4 * s}$에서 $a+b+c=${s}$이다.`,
              `모서리의 길이의 합을 $a$, $b$, $c$의 식으로 나타내었다.`,
              `한 꼭짓점에서 만나는 세 모서리의 길이의 합이 전체의 사분의 일임을 써도 된다.`,
              `길이가 같은 모서리를 두 개씩으로 세었다.`,
            ],
            [
              `겉넓이에서 $2(ab+bc+ca)=${S}$이다.`,
              `겉넓이를 세 쌍의 직사각형의 넓이의 합으로 나타내었다.`,
              `밑넓이와 옆넓이로 나누어 식을 세워도 된다.`,
              `마주 보는 면을 한 번만 세었다.`,
            ],
            [
              `피타고라스 정리를 두 번 쓰면 대각선의 길이의 제곱은 $a^2+b^2+c^2=(a+b+c)^2-2(ab+bc+ca)=${s}^2-${S}=${Q}$이다.`,
              `길이의 제곱을 세 모서리의 길이의 제곱의 합으로 나타내었다.`,
              `밑면의 대각선의 길이의 제곱을 먼저 구하고 높이의 제곱을 더해도 된다.`,
              `길이의 제곱을 한 면의 대각선의 길이의 제곱으로 보았다.`,
            ],
            `길이는 양수이므로 직육면체의 대각선의 길이는 $${d}$이다.`,
          ],
        };
      },
      check([L, S]) {
        const s = int(L) / 4;
        const Q = s * s - int(S);
        need(Q > 0);
        return res(
          E(`\\sqrt{${Q}}`),
          eq("a+b+c", s),
          eq("2(ab+bc+ca)", int(S)),
          eq("a^2+b^2+c^2", Q),
        );
      },
    }),
    spec({
      key: "right-triangle-area-from-perimeter",
      format: "서술형",
      difficulty: "응용",
      title: "빗변과 둘레로 구하는 직각삼각형의 넓이",
      ability: "problem_solving",
      plan: "직각을 낀 두 변의 합과 제곱의 합에서 곱을 구한다.",
      why: "두 변의 길이를 따로 구하지 않고 넓이에 필요한 곱만 끌어내야 한다.",
      concepts: [1],
      pre: ["m2-08-01-c1", SQUARE_CHANGE],
      prompt:
        "빗변의 길이가 $@$이고 둘레의 길이가 $@$인 직각삼각형의 넓이를 구하고, 그 과정을 서술하시오.",
      args: [
        [13, 30],
        [10, 22],
        [17, 40],
        [7, 16],
        [9, 20],
      ],
      make(h, L) {
        const s = L - h;
        const m = (s * s - h * h) / 2;
        return {
          branch: natural(s, m),
          slots: [h, L],
          answer: `$${m / 2}$`,
          steps: [
            `직각을 낀 두 변의 길이를 $x$, $y$라 한다.`,
            [
              `둘레의 길이에서 $x+y=${L}-${h}=${s}$이다.`,
              `둘레의 길이에서 빗변의 길이를 빼는 식을 세웠다.`,
              `한 변을 $x$로 놓고 다른 변을 $x$의 식으로 나타내어도 된다.`,
              `둘레의 길이를 직각을 낀 두 변의 합으로 보았다.`,
            ],
            `피타고라스 정리에 의하여 $x^2+y^2=${h}^2=${h * h}$이다.`,
            [
              `$2xy=(x+y)^2-(x^2+y^2)=${s}^2-${h * h}=${2 * m}$이므로 $xy=${m}$이다.`,
              `두 변의 곱을 합과 제곱의 합으로 나타내었다.`,
              `두 변의 길이를 이차방정식으로 구한 뒤 곱해도 된다.`,
              `제곱의 합을 합의 제곱과 같다고 보았다.`,
            ],
            `따라서 넓이는 $\\dfrac{1}{2}xy=\\dfrac{1}{2}\\times ${m}=${m / 2}$이다.`,
          ],
        };
      },
      check([h, L]) {
        const s = int(L) - int(h);
        const m = (s * s - int(h) ** 2) / 2;
        need(m > 0 && s * s >= 4 * m);
        return res(m / 2, eq("x+y", s), eq("xy", m));
      },
    }),
    /* ── 심화하 ── */
    spec({
      key: "cubes-with-sign-condition",
      format: "객관식",
      difficulty: "심화하",
      title: "부호 조건으로 합을 정하는 세제곱의 합",
      ability: "reasoning",
      plan: "합의 제곱을 구한 뒤 두 수의 부호로 합을 하나로 정한다.",
      why: "합이 주어지지 않아 제곱에서 역추적하고 부호 조건으로 한 값을 버려야 한다.",
      concepts: [1, 2],
      pre: [ROOT, SQUARE_CHANGE],
      prompt: [
        "두 양수 $x$, $y$에 대하여 $x^2+y^2=@$, $xy=@$일 때, $x^3+y^3$의 값은?",
        "두 음수 $x$, $y$에 대하여 $x^2+y^2=@$, $xy=@$일 때, $x^3+y^3$의 값은?",
      ],
      args: [
        [14, 1, 0],
        [30, 3, 1],
        [17, 4, 0],
        [21, 2, 1],
        [43, 3, 0],
      ],
      make(Q, m, form) {
        const t = Math.sqrt(Q + 2 * m);
        const s = form ? -t : t;
        const r = cube(s, m);
        const word = form ? "음수" : "양수";
        return {
          branch: `두 ${word}`,
          form,
          slots: [Q, m],
          answer: `$${r}$`,
          steps: [
            `$(x+y)^2=x^2+y^2+2xy=${Q}+2\\times ${m}=${t * t}$이다. 두 수가 모두 ${word}이므로 $x+y$도 ${word}이고 $x+y=${s}$이다.`,
            `따라서 $x^3+y^3=(x+y)^3-3xy(x+y)=${wrap(s)}^3-3\\times ${m}\\times ${wrap(s)}=${r}$이다.`,
          ],
          wrong: [
            [
              -r,
              `합이 ${word}라는 것을 쓰지 않고 부호가 반대인 제곱근을 골랐다.`,
            ],
            [s ** 3, "합의 세제곱을 세제곱의 합으로 보았다."],
            [s ** 3 + 3 * m * s, "빼야 할 항을 더했다."],
            [s ** 3 - m * s, "곱과 합의 곱에 $3$을 곱하지 않았다."],
            ...near(r, "세제곱을 잘못 계산했다."),
          ],
        };
      },
      check([Q, m], form) {
        const t = root(int(Q) + 2 * int(m));
        const s = form ? -t : t;
        return res(cube(s, int(m)), eq("x+y", s));
      },
    }),
    spec({
      key: "fifth-powers-by-two-steps",
      format: "객관식",
      difficulty: "심화하",
      title: "제곱의 합과 세제곱의 합을 곱하기",
      ability: "problem_solving",
      plan: "제곱의 합과 세제곱의 합을 곱하여 다섯제곱의 합을 끌어낸다.",
      why: "공식에 없는 다섯제곱을 두 변형식의 곱으로 만들고 남는 항을 처리해야 한다.",
      concepts: [1, 2],
      pre: ["m2-01-05-c1", "m2-01-08-c1"],
      prompt: "$x+y=@$, $xy=@$일 때, $x^5+y^5$의 값은?",
      args: [
        [2, -1],
        [3, 1],
        [1, -3],
        [4, 2],
        [-3, -2],
      ],
      make(s, m) {
        const [Q, C] = [s * s - 2 * m, cube(s, m)];
        const r = Q * C - m * m * s;
        return {
          branch: bySign(m),
          slots: [s, m],
          answer: `$${r}$`,
          steps: [
            `$x^2+y^2=(x+y)^2-2xy=${Q}$이고, $x^3+y^3=(x+y)^3-3xy(x+y)=${C}$이다.`,
            `두 식을 곱하면 $(x^2+y^2)(x^3+y^3)=x^5+y^5+x^2y^3+x^3y^2=x^5+y^5+(xy)^2(x+y)$이다.`,
            `따라서 $x^5+y^5=${Q}\\times ${wrap(C)}-${wrap(m)}^2\\times ${wrap(s)}=${r}$이다.`,
          ],
          wrong: [
            [C, "세제곱의 합을 답으로 썼다."],
            [Q * C - 2 * m * m * s, "가운데 항을 두 번 뺐다."],
            [Q * C, "두 식을 곱할 때 생기는 가운데 항을 빼지 않았다."],
            [Q * C + m * m * s, "가운데 항을 빼지 않고 더했다."],
            [Q * C - m * s, "가운데 항에서 곱을 제곱하지 않았다."],
            [s ** 5, "합의 다섯제곱을 다섯제곱의 합으로 보았다."],
            ...near(r, "두 값의 곱을 잘못 계산했다."),
          ],
        };
      },
      check([s, m]) {
        // 거듭제곱의 합을 한 차수씩 올려 확인한다.
        const [a, b] = [int(s), int(m)];
        const t = [2, a];
        for (const i of range(2, 5)) t[i] = a * t[i - 1] - b * t[i - 2];
        return res(t[5], eq("x^2+y^2", t[2]), eq("x^3+y^3", t[3]));
      },
    }),
    spec({
      key: "reciprocal-cube-gap-by-range",
      format: "단답형",
      difficulty: "심화하",
      title: "수의 범위로 정하는 역수와의 차",
      ability: "reasoning",
      plan: "차의 제곱을 구하고 수의 범위에서 차의 부호를 판단한다.",
      why: "제곱에서 차를 되찾을 때 수의 범위로 부호를 가려야 한다.",
      concepts: [2, 3],
      pre: [ROOT, SQUARE_CHANGE],
      prompt: [
        "$x>1$이고 $x^2+\\dfrac{1}{x^2}=@$일 때, $x^3-\\dfrac{1}{x^3}$의 값을 구하시오.",
        "$0<x<1$이고 $x^2+\\dfrac{1}{x^2}=@$일 때, $x^3-\\dfrac{1}{x^3}$의 값을 구하시오.",
      ],
      args: [
        [11, 0],
        [18, 1],
        [27, 0],
        [6, 1],
        [38, 1],
      ],
      make(Q, form) {
        const t = Math.sqrt(Q - 2);
        const k = form ? -t : t;
        const r = k ** 3 + 3 * k;
        return {
          branch: form ? "차가 음수" : "차가 양수",
          form,
          slots: [Q],
          answer: `$${r}$`,
          steps: [
            `$\\left(x-\\dfrac{1}{x}\\right)^2=x^2+\\dfrac{1}{x^2}-2=${Q}-2=${Q - 2}$이다.`,
            form
              ? `$0<x<1$이면 $\\dfrac{1}{x}>1$이므로 $x-\\dfrac{1}{x}$은 음수이다. 따라서 $x-\\dfrac{1}{x}=${k}$이다.`
              : `$x>1$이면 $\\dfrac{1}{x}<1$이므로 $x-\\dfrac{1}{x}$은 양수이다. 따라서 $x-\\dfrac{1}{x}=${k}$이다.`,
            `$x^3-\\dfrac{1}{x^3}=\\left(x-\\dfrac{1}{x}\\right)^3+3\\left(x-\\dfrac{1}{x}\\right)=${wrap(k)}^3+3\\times ${wrap(k)}=${r}$이다.`,
          ],
        };
      },
      check([Q], form) {
        const t = root(int(Q) - 2);
        const k = form ? -t : t;
        return res(k ** 3 + 3 * k, eq("x-\\dfrac{1}{x}", k));
      },
    }),
    spec({
      key: "cubes-from-shifted-product",
      format: "단답형",
      difficulty: "심화하",
      title: "평행하게 옮긴 두 수의 곱",
      ability: "understanding",
      plan: "같은 수를 더한 두 수의 곱을 전개하여 원래의 곱을 구한다.",
      why: "겉으로 드러나지 않은 곱을 전개로 찾아 세제곱의 합까지 이어야 한다.",
      concepts: [1, 2],
      pre: ["m3-02-01-c6", VALUE],
      prompt: "$x+y=@$, $(x+@)(y+@)=@$일 때, $x^3+y^3$의 값을 구하시오.",
      args: [
        [3, 2, 11],
        [4, 1, 2],
        [5, 3, 26],
        [2, 4, 16],
        [-3, 5, 12],
      ],
      make(s, k, v) {
        const m = v - k * s - k * k;
        const r = cube(s, m);
        return {
          branch: bySign(m),
          slots: [s, k, k, v],
          answer: `$${r}$`,
          steps: [
            `좌변을 전개하면 $(x+${k})(y+${k})=xy+${k}(x+y)+${k * k}$이므로 $xy${sgn(k * s)}+${k * k}=${v}$에서 $xy=${m}$이다.`,
            `따라서 $x^3+y^3=(x+y)^3-3xy(x+y)=${wrap(s)}^3-3\\times ${wrap(m)}\\times ${wrap(s)}=${r}$이다.`,
          ],
        };
      },
      check([s, k, l, v]) {
        need(int(k) === int(l));
        const m = int(v) - int(k) * int(s) - int(k) ** 2;
        return res(cube(int(s), m), eq("xy", m));
      },
    }),
    spec({
      key: "two-cubes-volume-from-surface",
      format: "서술형",
      difficulty: "심화하",
      title: "두 정육면체의 겉넓이와 부피",
      ability: "problem_solving",
      plan: "겉넓이의 합에서 제곱의 합을, 다시 곱을 구하여 부피의 합을 얻는다.",
      why: "길이, 겉넓이, 부피의 조건을 차례로 옮기며 두 변형식을 이어야 한다.",
      concepts: [1, 2],
      pre: ["m1-07-04-c3", SQUARE_CHANGE],
      prompt:
        "두 정육면체의 한 모서리의 길이의 합이 $@$이고 겉넓이의 합이 $@$이다. 두 정육면체의 부피의 합을 구하고, 그 과정을 서술하시오.",
      args: [
        [6, 120],
        [6, 132],
        [7, 150],
        [5, 90],
        [8, 204],
      ],
      make(s, S) {
        const Q = S / 6;
        const m = (s * s - Q) / 2;
        const r = cube(s, m);
        return {
          branch: natural(s, m),
          slots: [s, S],
          answer: `$${r}$`,
          steps: [
            `두 정육면체의 한 모서리의 길이를 각각 $x$, $y$라 하면 $x+y=${s}$이다.`,
            [
              `겉넓이의 합에서 $6x^2+6y^2=${S}$이므로 $x^2+y^2=${Q}$이다.`,
              `정육면체의 겉넓이를 한 모서리의 길이로 나타내었다.`,
              `한 면의 넓이의 합이 겉넓이의 합의 육분의 일임을 써도 된다.`,
              `정육면체의 면을 네 개로 세었다.`,
            ],
            [
              `$2xy=(x+y)^2-(x^2+y^2)=${s}^2-${Q}=${2 * m}$이므로 $xy=${m}$이다.`,
              `두 길이의 곱을 합과 제곱의 합으로 나타내었다.`,
              `한 길이를 $x$로 놓고 이차방정식을 세워 곱을 구해도 된다.`,
              `$2xy$의 값을 $xy$의 값으로 썼다.`,
            ],
            [
              `부피의 합은 $x^3+y^3=(x+y)^3-3xy(x+y)=${s}^3-3\\times ${m}\\times ${s}=${r}$이다.`,
              `부피의 합을 $x^3+y^3$으로 나타내고 변형식을 세웠다.`,
              `$(x+y)(x^2-xy+y^2)$에 값을 대입해도 된다.`,
              `길이의 합을 세제곱한 값을 부피의 합으로 보았다.`,
            ],
            `따라서 두 정육면체의 부피의 합은 $${r}$이다.`,
          ],
        };
      },
      check([s, S]) {
        const Q = int(S) / 6;
        const m = (int(s) ** 2 - Q) / 2;
        need(m > 0 && Q >= 2 * m);
        return res(
          int(s) * (Q - m),
          eq("x^2+y^2", Q),
          eq("xy", m),
          eq("x^3+y^3", int(s) * (Q - m)),
        );
      },
    }),
    spec({
      key: "constant-by-two-gaps",
      format: "서술형",
      difficulty: "심화하",
      title: "두 차만으로 정해지는 식의 값",
      ability: "reasoning",
      plan: "식의 두 배를 세 차의 제곱의 합으로 고치고 셋째 차를 구한다.",
      why: "세 수를 알 수 없어도 값이 정해지는 까닭을 차로 나타내어 설명해야 한다.",
      concepts: [4],
      pre: ["m3-02-02-c5", VALUE],
      prompt:
        "세 수 $a$, $b$, $c$에 대하여 $a-b=@$, $b-c=@$이다. $a^2+b^2+c^2-ab-bc-ca$의 값이 $a$, $b$, $c$의 값에 관계없이 일정함을 설명하고, 그 값을 구하시오.",
      args: [
        [2, 3],
        [1, -4],
        [5, 2],
        [-3, -4],
        [6, -1],
      ],
      make(u, v) {
        const w = u + v;
        const all = u * u + v * v + w * w;
        return {
          branch: u * v > 0 ? "두 차의 부호가 같음" : "두 차의 부호가 다름",
          slots: [u, v],
          answer: `$${all / 2}$`,
          steps: [
            [
              `주어진 식에 $2$를 곱하면 $2(a^2+b^2+c^2-ab-bc-ca)=(a-b)^2+(b-c)^2+(a-c)^2$이다.`,
              `세 완전제곱식의 합으로 나누어 묶으려 하였다.`,
              `$a$, $b$를 $c$의 식으로 나타내어 대입하고 $c$가 없어짐을 보여도 된다.`,
              `주어진 식을 $2$배 하지 않고 세 제곱의 합과 같다고 썼다.`,
            ],
            [
              `두 조건을 변끼리 더하면 $a-c=${u}+${wrap(v)}=${w}$이다.`,
              `두 차를 더하여 셋째 차를 얻는 식을 세웠다.`,
              `$a=b${sgn(u)}$, $c=b${sgn(-v)}$로 놓고 빼도 된다.`,
              `두 차를 더하지 않고 뺐다.`,
            ],
            `세 차가 모두 정해지므로 식의 값은 $a$, $b$, $c$의 값에 관계없이 일정하다.`,
            [
              `세 차의 제곱의 합은 $${wrap(u)}^2+${wrap(v)}^2+${wrap(w)}^2=${all}$이다.`,
              `세 차를 식에 바르게 대입하였다.`,
              `두 차만 써서 $(a-b)^2+(a-b)(b-c)+(b-c)^2$으로 구해도 된다.`,
              `음수를 제곱할 때 부호를 그대로 두었다.`,
            ],
            `따라서 구하는 값은 $\\dfrac{1}{2}\\times ${all}=${all / 2}$이다.`,
          ],
        };
      },
      check([u, v]) {
        // c를 0으로 두고 값을 직접 대입하여 확인한다.
        const [b, a] = [int(v), int(u) + int(v)];
        const f = a * a + b * b - a * b;
        return res(f, E("2(a^2+b^2+c^2-ab-bc-ca)"), eq("a-c", a), 2 * f);
      },
    }),
    /* ── 심화중 ── */
    spec({
      key: "real-pairs-from-sum-plus-product",
      format: "객관식",
      difficulty: "심화중",
      title: "합과 곱의 합으로 정하는 실수의 곱",
      ability: "reasoning",
      plan: "합을 한 문자로 놓아 이차방정식을 세우고 실수 조건으로 값을 가려낸다.",
      why: "변형식과 이차방정식을 잇고, 얻은 값마다 실수가 되는지를 나누어 따져야 한다.",
      concepts: [1],
      pre: [BY_FACTOR, SYSTEM, SQUARE_CHANGE],
      prompt:
        "두 실수 $x$, $y$에 대하여 $x+y+xy=@$, $x^2+y^2=@$일 때, 가능한 모든 $xy$의 값의 합은?",
      args: [
        [1, 3],
        [2, -1],
        [1, 4],
        [3, -2],
        [2, 4],
      ],
      make(x0, y0) {
        const [A, Q] = [x0 + y0 + x0 * y0, x0 * x0 + y0 * y0];
        const s = x0 + y0;
        const t = -s - 2;
        const cases = [s, t].map((v) => ({
          v,
          m: A - v,
          gap: v * v - 4 * (A - v),
        }));
        const ok = cases.filter((c) => c.gap >= 0);
        const r = ok.reduce((sum, c) => sum + c.m, 0);
        return {
          branch: ok.length > 1 ? "두 경우가 모두 가능" : "한 경우만 가능",
          slots: [A, Q],
          answer: `$${r}$`,
          steps: [
            `$x+y=s$로 놓으면 $xy=${A}-s$이다. $x^2+y^2=s^2-2xy$이므로 $s^2-2(${A}-s)=${Q}$, 곧 $s^2+2s${sgn(-(Q + 2 * A))}=0$이다.`,
            `좌변을 인수분해하면 $(s${sgn(-s)})(s${sgn(-t)})=0$이므로 $s=${s}$ 또는 $s=${t}$이다. $x$, $y$가 실수이려면 $(x-y)^2=s^2-4xy$가 $0$ 이상이어야 한다.`,
            `${cases.map((c) => `$s=${c.v}$이면 $xy=${c.m}$이고 $s^2-4xy=${c.gap}$이므로 ${c.gap >= 0 ? "실수 $x$, $y$가 있다" : "실수 $x$, $y$가 없다"}.`).join(" ")} 따라서 구하는 합은 $${r}$이다.`,
          ],
          wrong: [
            [
              cases[0].m + cases[1].m - (ok.length > 1 ? 2 * cases[1].m : 0),
              ok.length > 1
                ? "두 곱을 더하지 않고 뺐다."
                : "실수가 되지 않는 경우까지 더했다.",
            ],
            ...(ok.length > 1
              ? []
              : [
                  [t, "실수가 되지 않는 경우의 합을 답으로 썼다."] as const,
                  [s + t, "곱이 아니라 두 합을 더했다."] as const,
                ]),
            [cases[1].m, "합이 음수인 경우만 답으로 골랐다."],
            [
              ok.reduce((sum, c) => sum + c.v, 0),
              "곱이 아니라 합의 값을 더했다.",
            ],
            [cases[0].m, "합이 양수인 경우만 답으로 골랐다."],
            [A, "주어진 값을 곱으로 보았다."],
            ...near(r, "곱을 구할 때 이항을 잘못했다."),
          ],
        };
      },
      check([A, Q]) {
        const [a, q] = [int(A), int(Q)];
        const all = range(-60, 60).filter((s) => s * s - 2 * (a - s) === q);
        need(all.length === 2);
        const ok = all.filter((s) => s * s >= 4 * (a - s));
        return res(
          ok.reduce((sum, s) => sum + a - s, 0),
          ...all.map((s) => eq("xy", a - s)),
        );
      },
    }),
    spec({
      key: "sum-from-fourth-power-factors",
      format: "객관식",
      difficulty: "심화중",
      title: "네제곱 식을 두 이차식의 곱으로 보기",
      ability: "problem_solving",
      plan: "네제곱 식을 두 이차식의 곱으로 고쳐 제곱의 합과 곱을 연립한다.",
      why: "곱셈공식의 구조를 거꾸로 찾아 새 식을 만들고 두 식을 연립해야 한다.",
      concepts: [1],
      pre: ["m3-02-01-c5", SYSTEM, ROOT],
      prompt:
        "두 양수 $x$, $y$에 대하여 $x^2+xy+y^2=@$, $x^4+x^2y^2+y^4=@$일 때, $x+y$의 값은?",
      args: [
        [3, 2],
        [4, 2],
        [4, 3],
        [6, 4],
        [5, 6],
      ],
      make(s, m) {
        const Q = s * s - 2 * m;
        const [U, V] = [Q + m, Q - m];
        return {
          branch: natural(s, m),
          slots: [U, U * V],
          answer: `$${s}$`,
          steps: [
            `$x^4+x^2y^2+y^4=(x^2+y^2)^2-(xy)^2=(x^2+xy+y^2)(x^2-xy+y^2)$이므로 $x^2-xy+y^2=\\dfrac{${U * V}}{${U}}=${V}$이다.`,
            `이 식을 $x^2+xy+y^2=${U}$와 변끼리 더하고 빼면 $x^2+y^2=${Q}$, $xy=${m}$이다.`,
            `$(x+y)^2=${Q}+2\\times ${m}=${s * s}$이고 $x+y$는 양수이므로 $x+y=${s}$이다.`,
          ],
          wrong: [
            [s * s, "합의 제곱을 구하고 제곱근을 구하지 않았다."],
            [m, "합이 아니라 곱을 답으로 썼다."],
            ...(isSquare(s * s - 4 * m)
              ? [
                  [
                    Math.sqrt(s * s - 4 * m),
                    "합이 아니라 두 수의 차를 구했다.",
                  ] as const,
                ]
              : []),
            [Q, "제곱의 합을 답으로 썼다."],
            [V, "나눗셈으로 얻은 식의 값을 답으로 썼다."],
            [U, "주어진 식의 값을 합으로 보았다."],
            ...near(s, "제곱근을 잘못 구했다."),
          ],
        };
      },
      check([U, W]) {
        const [u, w] = [int(U), int(W)];
        need(w % u === 0);
        const v = w / u;
        const m = (u - v) / 2;
        need(m > 0 && v >= m);
        return res(root(u + m), eq("x^2-xy+y^2", v), eq("xy", m));
      },
    }),
    spec({
      key: "squares-from-three-pair-sums",
      format: "단답형",
      difficulty: "심화중",
      title: "두 수씩 더한 것의 곱에서 찾는 제곱의 합",
      ability: "reasoning",
      plan: "두 수의 합을 전체 합에서 남은 수를 뺀 것으로 고쳐 곱의 합을 구한다.",
      why: "조건식을 전체 합으로 다시 쓰는 전략을 찾고 두 변형식을 이어야 한다.",
      concepts: [4],
      pre: ["m2-01-08-c6", "m2-02-01-c3"],
      prompt:
        "세 수 $a$, $b$, $c$에 대하여 $a+b+c=@$, $abc=@$, $(a+b)(b+c)(c+a)=@$일 때, $a^2+b^2+c^2$의 값을 구하시오.",
      args: [
        [1, 2, 3],
        [2, -1, 3],
        [1, 1, 4],
        [-1, -2, 5],
        [-3, 1, 4],
      ],
      make(a, b, c) {
        const [s, e, m] = [a + b + c, a * b + b * c + c * a, a * b * c];
        const K = (a + b) * (b + c) * (c + a);
        const r = s * s - 2 * e;
        return {
          branch: m > 0 ? "세 수의 곱이 양수" : "세 수의 곱이 음수",
          slots: [s, m, K],
          answer: `$${r}$`,
          steps: [
            `$a+b+c=s$라 하면 $(a+b)(b+c)(c+a)=(s-c)(s-a)(s-b)$이다. 이를 전개하면 $s^3-(a+b+c)s^2+(ab+bc+ca)s-abc$이고, $a+b+c=s$이므로 $(ab+bc+ca)s-abc$와 같다.`,
            `값을 대입하면 $${K}=${s}(ab+bc+ca)${sgn(-m)}$이므로 $ab+bc+ca=${e}$이다.`,
            `따라서 $a^2+b^2+c^2=(a+b+c)^2-2(ab+bc+ca)=${wrap(s)}^2-2\\times ${wrap(e)}=${r}$이다.`,
          ],
        };
      },
      check([s, m, K]) {
        const e = (int(K) + int(m)) / int(s);
        need(Number.isInteger(e));
        return res(int(s) ** 2 - 2 * e, eq("ab+bc+ca", e));
      },
    }),
    spec({
      key: "pair-sum-from-fourth-powers",
      format: "단답형",
      difficulty: "심화중",
      title: "합이 0인 세 수의 네제곱의 합",
      ability: "reasoning",
      plan: "곱의 합을 제곱하여 네제곱의 합과 잇고 부호를 판단한다.",
      why: "제곱을 두 번 쓰는 관계를 세우고 실수의 제곱의 합으로 부호를 가려야 한다.",
      concepts: [4],
      pre: [SQUARE, ROOT, "m2-01-08-c6"],
      prompt: [
        "세 실수 $a$, $b$, $c$에 대하여 $a+b+c=0$, $a^4+b^4+c^4=@$일 때, $ab+bc+ca$의 값을 구하시오.",
        "세 실수 $a$, $b$, $c$에 대하여 $a+b=c$, $a^4+b^4+c^4=@$일 때, $ab-bc-ca$의 값을 구하시오.",
      ],
      args: [
        [98, 0],
        [50, 1],
        [338, 0],
        [18, 1],
        [288, 0],
      ],
      make(F, form) {
        const q = Math.sqrt(F / 2);
        const c = form ? "-bc-ca" : "+bc+ca";
        const whole = form ? "a+b-c" : "a+b+c";
        return {
          branch: form ? "한 수의 부호를 바꾸어 봄" : "세 수의 합이 0",
          form,
          slots: [F],
          answer: `$${-q}$`,
          steps: [
            `$q=ab${c}$라 한다. $${whole}=0$의 양변을 제곱하면 $a^2+b^2+c^2+2q=0$이므로 $a^2+b^2+c^2=-2q$이다.`,
            `$q^2=a^2b^2+b^2c^2+c^2a^2${form ? "-" : "+"}2abc(${whole})=a^2b^2+b^2c^2+c^2a^2$이다. $a^2+b^2+c^2=-2q$의 양변을 제곱하면 $a^4+b^4+c^4+2q^2=4q^2$이므로 $2q^2=${F}$, $q^2=${F / 2}$이다.`,
            `$-2q=a^2+b^2+c^2$은 $0$ 이상이므로 $q$는 $0$ 이하이다. 따라서 $q=${-q}$이다.`,
          ],
        };
      },
      check([F]) {
        const half = int(F) / 2;
        return res(-root(half), eq("q^2", half));
      },
    }),
    spec({
      key: "least-value-with-reciprocal-range",
      format: "서술형",
      difficulty: "심화중",
      title: "역수와의 합의 범위에서 구하는 최솟값",
      ability: "problem_solving",
      plan: "역수와의 합을 한 문자로 놓고 그 문자의 범위에서 이차식의 최솟값을 구한다.",
      why: "치환한 문자의 범위를 밝히고 꼭짓점이 범위 안에 있는지에 따라 나누어야 한다.",
      concepts: [3],
      pre: ["m3-04-03-c5", "m3-02-03-c2", "m3-02-02-c5"],
      prompt:
        "$x>0$일 때, $x^2+\\dfrac{1}{x^2}-@\\left(x+\\dfrac{1}{x}\\right)@$의 최솟값을 구하고, 그 과정을 서술하시오.",
      args: [
        [6, 12],
        [2, 5],
        [8, 9],
        [2, -3],
        [10, 30],
      ],
      make(m, k) {
        const h = m / 2;
        const inside = h >= 2;
        const low = k - 2 - h * h;
        const r = inside ? low : 4 - 2 * m + k - 2;
        return {
          branch: inside ? "꼭짓점이 범위 안" : "꼭짓점이 범위 밖",
          slots: [m, sgn(k)],
          answer: `$${r}$`,
          steps: [
            `$t=x+\\dfrac{1}{x}$로 놓는다.`,
            [
              `$x>0$이므로 $t-2=\\dfrac{(x-1)^2}{x}\\ge 0$이다. 따라서 $t\\ge 2$이고, $x=1$일 때 $t=2$이다.`,
              `$t$의 값에 제한이 있음을 밝혔다.`,
              `$t^2=\\left(x-\\dfrac{1}{x}\\right)^2+4\\ge 4$와 $t>0$을 써서 보여도 된다.`,
              `$t$가 모든 실수의 값을 가진다고 보았다.`,
            ],
            [
              `$x^2+\\dfrac{1}{x^2}=t^2-2$이므로 주어진 식은 $t^2-${m}t${sgn(k - 2)}=(t-${h})^2${sgn(low)}$이다.`,
              `주어진 식을 $t$의 이차식으로 바르게 고쳤다.`,
              `$t^2-${m}t$의 부분만 완전제곱식으로 고친 뒤 상수항을 더해도 된다.`,
              `$x^2+\\dfrac{1}{x^2}$을 $t^2$으로 놓았다.`,
            ],
            [
              inside
                ? `$t=${h}$는 $t\\ge 2$를 만족하므로 이 식은 $t=${h}$일 때 가장 작은 값 $${r}$을 가진다. 이때 $x^2-${h}x+1=0$이고, 근의 공식의 근호 안의 수 $${h}^2-4=${h * h - 4}$가 양수이므로 이를 만족하는 $x$가 있다.`
                : `$t=${h}$는 $t\\ge 2$를 만족하지 않는다. $t\\ge 2$에서 $t$가 커지면 $(t-${h})^2$도 커지므로 이 식은 $t=2$일 때 가장 작은 값 $${r}$을 가진다.`,
              `이차식이 가장 작아지는 $t$의 값을 찾았다.`,
              `이차함수의 그래프에서 $t\\ge 2$인 부분을 살펴 설명해도 된다.`,
              inside
                ? `그 값을 가지는 $x$가 있는지 확인하지 않았다.`
                : `$t$의 범위를 살피지 않고 꼭짓점의 값을 답으로 썼다.`,
            ],
            `따라서 구하는 최솟값은 $${r}$이다.`,
          ],
        };
      },
      check([m, k]) {
        const [a, c] = [int(m), int(k)];
        // 꼭짓점이 2 이상이면 그 값을, 아니면 끝의 값을 고른다.
        const at = (t: number) => t * t - a * t + c - 2;
        const best = a / 2 >= 2 ? at(a / 2) : at(2);
        return res(best, 2, E(`t^2-${a}t+(${c - 2})`), best);
      },
    }),
    spec({
      key: "naturals-from-sum-and-gap-form",
      format: "서술형",
      difficulty: "심화중",
      title: "차의 식과 합으로 찾는 세 자연수",
      ability: "reasoning",
      plan: "이차식을 이웃한 두 차로 나타내어 가능한 차를 모두 찾고 합으로 가려낸다.",
      why: "식의 변형과 자연수의 조건을 묶고 차의 모든 경우를 나누어 조사해야 한다.",
      concepts: [4],
      pre: ["m2-01-08-c6", "m2-03-01-c1"],
      prompt:
        "$a\\le b\\le c$인 세 자연수 $a$, $b$, $c$에 대하여 $a+b+c=@$, $a^2+b^2+c^2-ab-bc-ca=@$이다. 순서쌍 $(a, b, c)$를 모두 구하고, 그 과정을 서술하시오.",
      args: [
        [13, 7],
        [14, 4],
        [16, 13],
        [22, 49],
        [15, 12],
      ],
      make(s, N) {
        const gaps = range(0, N)
          .flatMap((u) => range(0, N).map((v) => [u, v]))
          .filter(([u, v]) => u * u + u * v + v * v === N);
        const found = gaps
          .map(([u, v]) => ({ u, v, a: (s - 2 * u - v) / 3 }))
          .map((g) => ({ ...g, ok: Number.isInteger(g.a) && g.a > 0 }));
        const good = found.filter((g) => g.ok);
        const top = Math.floor(Math.sqrt(N));
        const answer = good
          .map((g) => `$${pt(g.a, g.a + g.u, g.a + g.u + g.v)}$`)
          .join(", ");
        return {
          branch: good.length > 1 ? "맞는 것이 여럿" : "맞는 것이 하나",
          slots: [s, N],
          answer,
          steps: [
            `$b-a=p$, $c-b=q$로 놓으면 $p$, $q$는 $0$ 이상의 정수이고 $c-a=p+q$이다.`,
            [
              `$a^2+b^2+c^2-ab-bc-ca=\\dfrac{1}{2}(p^2+q^2+(p+q)^2)=p^2+pq+q^2$이므로 $p^2+pq+q^2=${N}$이다.`,
              `주어진 식을 세 차의 제곱의 합으로 나타내었다.`,
              `$b=a+p$, $c=a+p+q$를 대입하여 정리해도 된다.`,
              `세 차의 제곱의 합에 $\\dfrac{1}{2}$을 곱하지 않았다.`,
            ],
            [
              `$p^2\\le ${N}$이므로 $p$는 $${top}$ 이하이다. $p$에 $0$부터 $${top}$까지의 정수를 차례로 대입하면 순서쌍 $(p, q)$는 ${gaps.map(([u, v]) => `$${pt(u, v)}$`).join(", ")}이다.`,
              `가능한 순서쌍 가운데 하나를 찾았다.`,
              `$p$와 $q$의 순서를 바꾸어도 식이 같음을 써서 절반만 조사해도 된다.`,
              `한 차가 $0$인 경우나 두 차를 바꾼 경우를 빠뜨렸다.`,
            ],
            [
              `$a+b+c=3a+2p+q=${s}$이다. ${found
                .map(
                  (g) =>
                    `$(p, q)=${pt(g.u, g.v)}$이면 $3a=${s - 2 * g.u - g.v}$이므로 ${g.ok ? `$a=${g.a}$이다` : "맞는 자연수 $a$가 없다"}.`,
                )
                .join(" ")}`,
              `합을 $a$와 두 차의 식으로 나타내었다.`,
              `$c$를 기준으로 세 수를 나타내어 풀어도 된다.`,
              `두 차의 순서를 바꾸어도 합이 같다고 보았다.`,
            ],
            `따라서 구하는 순서쌍은 ${answer}이다.`,
          ],
        };
      },
      check([S, M]) {
        const [s, N] = [int(S), int(M)];
        const all = range(1, s).flatMap((a) =>
          range(a, s).flatMap((b) => {
            const c = s - a - b;
            const f = a * a + b * b + c * c - a * b - b * c - c * a;
            return c >= b && f === N ? [[a, b, c]] : [];
          }),
        );
        need(all.length > 0);
        return res(
          all.map((t) => `$${pt(...t)}$`).join(", "),
          eq("p^2+pq+q^2", N),
          range(0, N).filter((v) => v * v <= N).length - 1,
          eq("a+b+c", s),
        );
      },
    }),
    /* ── 심화상 ── */
    spec({
      key: "integer-pairs-with-cube-sum",
      format: "객관식",
      difficulty: "심화상",
      title: "세제곱의 합이 주어진 정수의 순서쌍",
      ability: "reasoning",
      plan: "세제곱의 합을 합과 곱의 식으로 묶어 합을 약수로 한정하고 모두 조사한다.",
      why: "합의 범위를 스스로 찾아 유한한 경우로 줄이고 음의 정수까지 빠짐없이 조사해야 한다.",
      concepts: [1, 2],
      pre: [DIVISORS, "m3-02-02-c3", BY_FACTOR],
      prompt:
        "$x\\ge y$인 두 정수 $x$, $y$에 대하여 $x^3+y^3=@$을 만족하는 순서쌍 $(x, y)$의 개수는?",
      args: [[91], [152], [65], [189], [728]],
      make(N) {
        const sums = range(1, N).filter((s) => N % s === 0 && s ** 3 <= 4 * N);
        const top = Math.max(...range(1, N).filter((s) => s ** 3 <= 4 * N));
        const all = sums.map((s) => {
          const triple = s * s - N / s;
          const m = triple / 3;
          const g = s * s - 4 * m;
          const ok = Number.isInteger(m) && isSquare(g);
          const d = Math.sqrt(g);
          return { s, m, triple, ok, x: (s + d) / 2, y: (s - d) / 2 };
        });
        const good = all.filter((c) => c.ok);
        const bad = all.filter((c) => !c.ok);
        const r = good.length;
        return {
          branch: r > 1 ? "순서쌍이 여럿" : "순서쌍이 하나",
          slots: [N],
          answer: `$${r}$`,
          steps: [
            `$x+y=s$, $xy=m$이라 하면 $x^3+y^3=s(s^2-3m)=${N}$이다. $s^2-3m=x^2-xy+y^2$은 $0$ 이상이므로 $s$는 양수이고 $${N}$의 약수이다.`,
            `$(x-y)^2=s^2-4m\\ge 0$에서 $m\\le \\dfrac{s^2}{4}$이므로 $s^2-3m\\ge \\dfrac{s^2}{4}$이고, $s^3\\le 4\\times ${N}=${4 * N}$이다. 따라서 $s$는 $${top}$ 이하인 약수 ${sums.map((s) => `$${s}$`).join(", ")} 가운데 하나이다.`,
            `$3m=s^2-\\dfrac{${N}}{s}$으로 $m$을 구하여 조사한다. ${good.map((c) => `$s=${c.s}$이면 $m=${c.m}$이므로 $(x, y)=${pt(c.x, c.y)}$이다.`).join(" ")}${bad.length ? ` $s$가 ${bad.map((c) => `$${c.s}$`).join(", ")}일 때에는 맞는 정수 $x$, $y$가 없다.` : ""} 따라서 순서쌍의 개수는 $${r}$이다.`,
          ],
          wrong: [
            ...good
              .slice(1)
              .map(
                (_, i) =>
                  [
                    r - 1 - i,
                    "음의 정수가 들어 있는 순서쌍을 빠뜨렸다.",
                  ] as const,
              ),
            [2 * r, "두 수의 순서를 바꾼 것도 따로 세었다."],
            [sums.length, "합으로 가능한 약수의 개수를 그대로 답으로 썼다."],
            [r + 1, "곱이 정수가 되지 않는 경우를 하나 더 세었다."],
            [r + 2, "두 수가 정수가 되는지 확인하지 않았다."],
            [r + 3, "약수를 모두 순서쌍으로 세었다."],
            [r + 4, "음의 약수까지 합으로 보았다."],
          ],
        };
      },
      check([N]) {
        const v = int(N);
        const all = range(-60, 60).flatMap((a) =>
          range(-60, a).filter((b) => a ** 3 + b ** 3 === v),
        );
        return res(all.length, eq("s(s^2-3m)", v));
      },
    }),
    spec({
      key: "greatest-of-three-reals",
      format: "객관식",
      difficulty: "심화상",
      title: "합과 제곱의 합이 주어진 실수의 최댓값",
      ability: "reasoning",
      plan: "나머지 두 수의 차의 제곱이 0 이상임을 써서 한 수의 범위를 구한다.",
      why: "한 수를 고정하고 나머지 두 수가 실수일 조건을 찾아 등호가 되는 경우까지 확인해야 한다.",
      concepts: [1, 4],
      pre: ["m3-02-02-c5", ROOT, "m2-02-01-c7"],
      prompt:
        "세 실수 $a$, $b$, $c$에 대하여 $a+b+c=@$, $a^2+b^2+c^2=@$일 때, $c$의 최댓값은?",
      args: [
        [1, 2],
        [2, 4],
        [-1, 2],
        [1, 4],
        [-2, 6],
      ],
      make(k, g) {
        const s = 3 * k;
        const Q = (3 * g * g + 6 * k * k) / 2;
        const r = k + g;
        const pair = (s - r) / 2;
        return {
          branch: k > 0 ? "세 수의 합이 양수" : "세 수의 합이 음수",
          slots: [s, Q],
          answer: `$${r}$`,
          steps: [
            `$a+b=${s}-c$, $a^2+b^2=${Q}-c^2$이고, $a$, $b$는 실수이므로 $(a-b)^2=2(a^2+b^2)-(a+b)^2\\ge 0$이다.`,
            `대입하면 $2(${Q}-c^2)-(${s}-c)^2\\ge 0$이고, 좌변을 정리하면 $-3c^2${sgn(2 * s)}c${sgn(2 * Q - s * s)}=-3(c${sgn(-k)})^2+${3 * g * g}$이다. 따라서 $(c${sgn(-k)})^2\\le ${g * g}$이다.`,
            `제곱하여 $${g * g}$ 이하가 되는 실수는 $${-g}$ 이상 $${g}$ 이하이므로 $c$는 $${r}$ 이하이다. $a=b=${pair}$, $c=${r}$이면 두 조건을 모두 만족하므로 $c$의 최댓값은 $${r}$이다.`,
          ],
          wrong: [
            [k - g, "최솟값을 답으로 썼다."],
            [g, "완전제곱식 안의 상수를 옮기지 않았다."],
            [k, "세 수가 같을 때의 값을 최댓값으로 보았다."],
            [k + g * g, "제곱근을 구하지 않고 더했다."],
            [g - k, "상수를 옮길 때 부호를 바꾸지 않았다."],
            ...near(r, "완전제곱식으로 고칠 때 잘못 계산했다."),
          ],
        };
      },
      check([S, Q]) {
        const [s, q] = [int(S), int(Q)];
        // 등호는 a=b일 때이므로 a=b인 경우의 c를 모두 구하고 큰 것을 고른다.
        const all = range(-200, 200)
          .map((t) => t / 2)
          .filter((a) => 2 * a * a + (s - 2 * a) ** 2 === q)
          .map((a) => s - 2 * a);
        need(all.length > 0);
        const c = Math.max(...all);
        return res(c, eq("a+b", E(`${s}-c`)), eq("c", c));
      },
    }),
    spec({
      key: "cyclic-reciprocal-product",
      format: "단답형",
      difficulty: "심화상",
      title: "돌아가며 역수를 더한 세 식의 곱",
      ability: "problem_solving",
      plan: "세 식을 모두 곱하여 세 수의 곱과 그 역수의 합을 끌어낸다.",
      why: "세 수를 구할 수 없는 조건에서 모두 곱하는 전략을 발견하고 다시 제곱해야 한다.",
      concepts: [3],
      pre: ["m2-01-08-c1", SQUARE_CHANGE],
      prompt:
        "$0$이 아닌 세 실수 $x$, $y$, $z$에 대하여 $x+\\dfrac{1}{y}=@$, $y+\\dfrac{1}{z}=@$, $z+\\dfrac{1}{x}=@$일 때, $(xyz)^2+\\dfrac{1}{(xyz)^2}$의 값을 구하시오.",
      args: [
        [3, 2, 4],
        [1, 4, -2],
        [2, 3, 5],
        [-1, 3, 5],
        [3, 3, 4],
      ],
      make(a, b, c) {
        const [all, s] = [a * b * c, a + b + c];
        const v = all - s;
        return {
          branch: v > 0 ? "역수와의 합이 양수" : "역수와의 합이 음수",
          slots: [a, b, c],
          answer: `$${v * v - 2}$`,
          steps: [
            `세 식의 좌변을 모두 곱하여 전개하면 $xyz+\\dfrac{1}{xyz}+\\left(x+\\dfrac{1}{y}\\right)+\\left(y+\\dfrac{1}{z}\\right)+\\left(z+\\dfrac{1}{x}\\right)$이다.`,
            `우변의 곱은 $${a}\\times ${wrap(b)}\\times ${wrap(c)}=${all}$이고, 괄호로 묶은 세 식의 합은 $${a}+${wrap(b)}+${wrap(c)}=${s}$이므로 $xyz+\\dfrac{1}{xyz}=${all}-${wrap(s)}=${v}$이다.`,
            `양변을 제곱하면 $(xyz)^2+2+\\dfrac{1}{(xyz)^2}=${v * v}$이므로 구하는 값은 $${v * v}-2=${v * v - 2}$이다.`,
          ],
        };
      },
      check(slots) {
        const [a, b, c] = slots.map((t) => int(t));
        const v = a * b * c - (a + b + c);
        // 실수인 세 수가 있어야 한다.
        need(v * v >= 4 && b * c !== 1);
        return res(v * v - 2, eq("xyz+\\dfrac{1}{xyz}", v));
      },
    }),
    spec({
      key: "integer-reciprocal-sum-from-cubes",
      format: "단답형",
      difficulty: "심화상",
      title: "세제곱에서 되찾는 정수인 역수와의 합",
      ability: "reasoning",
      plan: "역수와의 합을 정수 미지수로 놓아 하나로 정하고 다섯제곱의 식까지 올린다.",
      why: "정수 조건으로 삼차의 식을 풀고 하나뿐인 까닭을 밝힌 뒤 새 곱을 만들어야 한다.",
      concepts: [2, 3],
      pre: [DIVISORS, "m3-02-02-c3", VALUE],
      prompt:
        "$0$이 아닌 실수 $x$에 대하여 $x+\\dfrac{1}{x}$이 정수이고 $x^3+\\dfrac{1}{x^3}=@$일 때, $x^5+\\dfrac{1}{x^5}$의 값을 구하시오.",
      args: [[18], [-52], [110], [-18], [198]],
      make(C) {
        const t = only(range(-20, 20).filter((v) => v ** 3 - 3 * v === C));
        const Q = t * t - 2;
        const r = Q * C - t;
        return {
          branch: t > 0 ? "합이 양수" : "합이 음수",
          slots: [C],
          answer: `$${r}$`,
          steps: [
            `$x+\\dfrac{1}{x}=t$라 하면 $x^3+\\dfrac{1}{x^3}=t^3-3t=t(t^2-3)=${C}$이다. $t^2=\\left(x-\\dfrac{1}{x}\\right)^2+4\\ge 4$이므로 $t^2-3$은 양수이고 $t$는 ${t > 0 ? "양수" : "음수"}이다.`,
            `$t$의 절댓값이 커지면 $t^2-3$도 커지므로 이를 만족하는 정수는 하나뿐이고, $${t}\\times ${t * t - 3}=${C}$이므로 $t=${t}$이다. 이때 $x^2+\\dfrac{1}{x^2}=t^2-2=${Q}$이다.`,
            `$\\left(x^2+\\dfrac{1}{x^2}\\right)\\left(x^3+\\dfrac{1}{x^3}\\right)=x^5+\\dfrac{1}{x^5}+x+\\dfrac{1}{x}$이므로 구하는 값은 $${Q}\\times ${wrap(C)}-${wrap(t)}=${r}$이다.`,
          ],
        };
      },
      check([C]) {
        const t = only(
          range(-60, 60).filter((v) => v * v >= 4 && v ** 3 - 3 * v === int(C)),
        );
        const w = [2, t];
        for (const i of range(2, 5)) w[i] = t * w[i - 1] - w[i - 2];
        return res(w[5], eq("t", t), eq("t^2-2", w[2]));
      },
    }),
    spec({
      key: "existence-of-three-reals",
      format: "서술형",
      difficulty: "심화상",
      title: "합과 곱의 합이 주어진 세 실수의 존재",
      ability: "reasoning",
      plan: "합의 제곱과 곱의 합의 세 배를 견주는 부등식을 보이고 등호 조건으로 판단한다.",
      why: "모든 실수에서 성립하는 관계를 증명하고 등호와 모순을 나누어 존재를 가려야 한다.",
      concepts: [4],
      pre: ["m3-02-02-c5", "m2-02-01-c7"],
      prompt:
        "세 실수 $a$, $b$, $c$에 대하여 $(a+b+c)^2\\ge 3(ab+bc+ca)$임을 설명하시오. 또 $a+b+c=@$, $ab+bc+ca=@$를 만족하는 세 실수 $a$, $b$, $c$의 순서쌍 $(a, b, c)$를 모두 구하고, 없으면 없다고 쓰시오.",
      args: [
        [6, 12],
        [4, 6],
        [-9, 27],
        [5, 9],
        [12, 48],
      ],
      make(s, e) {
        const equal = s * s === 3 * e;
        const k = s / 3;
        return {
          branch: equal ? "등호가 성립함" : "부등식에 어긋남",
          slots: [s, e],
          answer: equal ? `$${pt(k, k, k)}$` : "없다",
          steps: [
            [
              `좌변에서 우변을 빼면 $(a+b+c)^2-3(ab+bc+ca)=a^2+b^2+c^2-ab-bc-ca$이다.`,
              `두 식의 차를 세워 크기를 견주려 하였다.`,
              `$a^2+b^2+c^2$과 $ab+bc+ca$의 크기를 먼저 견주어도 된다.`,
              `합의 제곱을 전개할 때 두 수씩 곱한 것의 두 배를 빠뜨렸다.`,
            ],
            [
              `이 식의 두 배는 $2(a^2+b^2+c^2-ab-bc-ca)=(a-b)^2+(b-c)^2+(c-a)^2$이므로 $0$ 이상이고, $a=b=c$일 때에만 $0$이다. 따라서 $(a+b+c)^2\\ge 3(ab+bc+ca)$이다.`,
              `완전제곱식의 합이 $0$ 이상임을 밝혔다.`,
              `$a$에 대한 완전제곱식을 먼저 만들어 보여도 된다.`,
              `등호가 성립하는 경우를 밝히지 않았다.`,
            ],
            [
              `주어진 값에서 $(a+b+c)^2=${wrap(s)}^2=${s * s}$이고, $3(ab+bc+ca)=3\\times ${e}=${3 * e}$이다.`,
              `두 값 가운데 하나를 바르게 구하였다.`,
              `$a^2+b^2+c^2$의 값을 구하여 $ab+bc+ca$의 값과 견주어도 된다.`,
              `곱의 합에 $3$을 곱하지 않고 견주었다.`,
            ],
            equal
              ? `두 값이 같으므로 등호가 성립하는 경우이고 $a=b=c$이다. $a+b+c=${s}$이므로 세 수는 모두 $${k}$이다.`
              : `$${s * s}<${3 * e}$이므로 모든 실수에 대하여 성립하는 부등식에 어긋난다.`,
            equal
              ? `따라서 구하는 순서쌍은 $${pt(k, k, k)}$뿐이다.`
              : `따라서 조건을 만족하는 세 실수는 없다.`,
          ],
        };
      },
      check([S, M]) {
        const [s, e] = [int(S), int(M)];
        need(s * s <= 3 * e, "세 실수가 하나로 정해지지 않습니다.");
        const k = s / 3;
        return res(
          s * s === 3 * e ? `$${pt(k, k, k)}$` : "없다",
          E("a^2+b^2+c^2-ab-bc-ca"),
          E("2(a^2+b^2+c^2-ab-bc-ca)"),
          [
            eq("(a+b+c)^2", E(`(${s})^2`)),
            E(`(${s})^2`),
            eq("3(ab+bc+ca)", 3 * e),
          ],
        );
      },
    }),
    spec({
      key: "two-cases-from-cubic-relation",
      format: "서술형",
      difficulty: "심화상",
      title: "삼차의 관계식이 나누는 두 경우",
      ability: "reasoning",
      plan: "상수를 세제곱으로 보아 세 수의 공식으로 묶고 두 경우를 모두 조사한다.",
      why: "상수를 셋째 수로 보는 구조를 발견하고 두 경우가 전부임을 밝혀 정수를 모두 찾아야 한다.",
      concepts: [1, 4],
      pre: ["m3-02-02-c5", "m3-03-01-c4", BY_FACTOR],
      prompt:
        "두 정수 $x$, $y$에 대하여 $x^3+y^3@xy@=0$, $x^2+y^2=@$이고 $x\\ge y$이다. 순서쌍 $(x, y)$를 모두 구하고, 다른 순서쌍이 없는 이유를 서술하시오.",
      args: [
        [1, 13],
        [2, 8],
        [2, 20],
        [3, 18],
        [-2, 10],
      ],
      make(k, Q) {
        const m = (k * k - Q) / 2;
        const g = k * k - 4 * m;
        const equal = Q === 2 * k * k;
        const d = Math.sqrt(g);
        const [x0, y0] = equal ? [k, k] : [(-k + d) / 2, (-k - d) / 2];
        const K = wrap(k);
        const kk = Math.abs(k) === 1 ? "" : Math.abs(k);
        const less = k > 0 ? "-" : "+";
        const left = `x^3+y^3${sgn(-3 * k)}xy${sgn(k ** 3)}`;
        const second = `x^2+y^2+${k * k}-xy${less}${kk}y${less}${kk}x`;
        return {
          branch: equal ? "두 수가 같은 경우" : "합이 정해지는 경우",
          slots: [sgn(-3 * k), sgn(k ** 3), Q],
          answer: `$${pt(x0, y0)}$`,
          steps: [
            [
              `$${k ** 3}=${K}^3$이므로 좌변은 세 수 $x$, $y$, $${k}$의 세제곱의 합에서 세 수의 곱의 세 배를 뺀 것이다. 곱셈공식에 의하여 $${left}=(x+y${sgn(k)})(${second})$이다.`,
              `상수항을 세제곱으로 보고 공식의 꼴을 찾았다.`,
              `$x^3+y^3$을 $(x+y)^3-3xy(x+y)$로 고쳐 공통인 인수를 찾아도 된다.`,
              `셋째 수의 부호를 반대로 정하였다.`,
            ],
            [
              `둘째 인수의 두 배는 $2(${second})=(x-y)^2+(y${sgn(-k)})^2+(x${sgn(-k)})^2$이다. 따라서 곱이 $0$이면 $x+y=${-k}$이거나 $x=y=${k}$이다.`,
              `둘째 인수를 완전제곱식의 합으로 나타내었다.`,
              `둘째 인수를 $x$에 대한 완전제곱식으로 고쳐 설명해도 된다.`,
              `첫째 인수가 $0$인 경우만 생각하였다.`,
            ],
            [
              `$x=y=${k}$이면 $x^2+y^2=${2 * k * k}$이므로 ${equal ? "조건을 만족한다" : "조건을 만족하지 않는다"}.`,
              `두 수가 같은 경우를 따로 조사하였다.`,
              `두 수가 같다고 놓고 $x^2+y^2$의 값에서 거꾸로 구해도 된다.`,
              `두 수가 같은 경우를 확인하지 않았다.`,
            ],
            [
              equal
                ? `$x+y=${-k}$이면 $2xy=${K}^2-${Q}=${2 * m}$이고 $(x-y)^2=${Q}${sgn(-2 * m)}=${g}$이다. $${g}$는 정수의 제곱이 아니므로 맞는 정수가 없다.`
                : `$x+y=${-k}$이면 $2xy=${K}^2-${Q}=${2 * m}$이고 $(x-y)^2=${Q}${sgn(-2 * m)}=${g}$이다. $x\\ge y$이므로 $x-y=${d}$이고, 두 식을 연립하면 $x=${x0}$, $y=${y0}$이다.`,
              `합과 제곱의 합에서 $2xy$의 값을 구하였다.`,
              `$y$를 $x$의 식으로 나타내어 이차방정식을 풀어도 된다.`,
              `두 수가 정수인지 확인하지 않았다.`,
            ],
            `두 경우를 모두 조사하였으므로 구하는 순서쌍은 $${pt(x0, y0)}$뿐이다.`,
          ],
        };
      },
      check([u, v, Q]) {
        const [a, b, q] = [int(u), int(v), int(Q)];
        const all = range(-40, 40).flatMap((c) =>
          range(-40, c)
            .filter(
              (d) =>
                c ** 3 + d ** 3 + a * c * d + b === 0 && c * c + d * d === q,
            )
            .map((d) => `$${pt(c, d)}$`),
        );
        need(all.length > 0);
        const k = -a / 3;
        need(k ** 3 === b);
        return res(
          all.join(", "),
          E(`x^3+y^3+(${a})xy+(${b})`),
          eq("x+y", -k),
          eq("x^2+y^2", 2 * k * k),
          eq("2xy", k * k - q),
        );
      },
    }),
  ],
};
