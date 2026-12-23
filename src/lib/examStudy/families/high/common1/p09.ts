/** HC10109 나머지와 인수정리(1): 일차식으로 나눈 나머지와 함숫값 */
import {
  E,
  at,
  cells,
  coef,
  divide,
  eq,
  identity,
  int,
  ints,
  isNil,
  minus,
  n,
  need,
  only,
  plus,
  poly,
  power,
  put,
  range,
  rat,
  res,
  root,
  scale,
  show,
  solve,
  times,
  total,
  zeros,
} from "../check";
import { P, frac, lin, num, p, sgn, wrap } from "../mp";
import { spec, type HighLessonSpecs } from "../spec";
import { list, sign, split, tail } from "./kit";
import { C, L, V, X, adds, cf, chain, mult, run, value } from "./linear";

const EXPAND = "m2-01-08-c1";
const VALUE = "m2-01-08-c3";
const PUT = "m2-01-08-c6";
const EQUATION = "m2-02-01-c3";
const SYSTEM = "m2-03-01-c5";
const ZERO = "m3-03-01-c4";
const QUADRATIC = "m3-03-01-c5";
const DIVISORS = "m1-01-02-c5";
const INEQUALITY = "m2-02-02-c3";

export const p09: HighLessonSpecs = {
  lesson: "HC10109",
  specs: [
    /* ── 기본 ── */
    spec({
      key: "which-linear-factor",
      format: "객관식",
      difficulty: "기본",
      title: "삼차식의 일차식인 인수 찾기",
      ability: "understanding",
      plan: "각 일차식이 0이 되는 값을 대입하여 값이 0인 것을 찾는다.",
      why: "대입한 값이 0인지만 보면 인수인지 바로 정해진다.",
      concepts: [2],
      pre: [VALUE],
      prompt: "다음 중 다항식 $f(x)=@$의 인수인 것은?",
      args: [
        [2, 1, 3, [-2, 1, -1, 3]],
        [-1, -2, 4, [1, 2, -2, 4]],
        [3, 1, 1, [-3, 1, -1, 2]],
        [-2, -1, 5, [2, 1, -1, 3]],
        [1, 3, 4, [-1, 2, -2, 4]],
      ],
      make(r, b, c, others) {
        const F = X.minus(r).times(C(1, b, c));
        const cs = [3, 2, 1, 0].map((e) => F.at("x", e).n);
        return {
          branch: sign(r, "대입하는 값"),
          slots: [F.tex],
          answer: `$${L(r)}$`,
          steps: [
            `일차식 $x-k$가 $f(x)$의 인수이면 $f(k)=0$이고, $f(k)=0$이면 $x-k$는 $f(x)$의 인수이다.`,
            `$f(${r})=${run(cs, r)}$이므로 $${L(r)}$는 $f(x)$의 인수이다. 다른 보기의 일차식이 $0$이 되는 값을 각각 대입하면 ${others.map((o) => `$f(${o})=${value(F, o)}$`).join(", ")}이고, 모두 $0$이 아니다.`,
          ],
          wrong: others.map((o) => [
            L(o),
            o === -r
              ? "대입하는 값의 부호를 반대로 보았다."
              : `${o}을 대입한 값이 0이 아닌데 인수로 보았다.`,
          ]),
        };
      },
      check([F], _, choices) {
        const f = E(F);
        const rows = choices.map((c) => {
          const r = root(c.replace(/\$/g, ""));
          return { c, r, v: at(f, "x", r) };
        });
        const hit = only(rows.filter(({ v }) => v === 0));
        return res(hit.c, ...rows.map(({ r, v }) => eq(`f(${r})`, v)));
      },
    }),
    spec({
      key: "which-value-is-the-remainder",
      format: "객관식",
      difficulty: "기본",
      title: "나머지와 같은 함숫값",
      ability: "understanding",
      plan: "나누는 식이 0이 되는 x의 값을 찾아 나눗셈의 식에 대입한다.",
      why: "일차방정식을 풀어 대입할 값 하나를 정하면 된다.",
      concepts: [3],
      pre: [VALUE, "m1-02-05-c4"],
      prompt: "다항식 $f(x)$를 $@$로 나누었을 때의 나머지와 항상 같은 것은?",
      args: [
        [2, -1],
        [3, 2],
        [2, 5],
        [4, -3],
        [5, 1],
      ],
      make(a, b) {
        const D = C(a, b).tex;
        const f = (u: number, v: number) =>
          v === 1 ? `f(${u})` : `f\\left(${num(frac(u, v))}\\right)`;
        const k = num(frac(-b, a));
        const s = Math.sign(b);
        return {
          branch: sign(-b, "대입하는 값"),
          slots: [D],
          answer: `$${f(-b, a)}$`,
          steps: [
            `$f(x)$를 $${D}$로 나누었을 때의 몫을 $Q(x)$, 나머지를 $R$라 하면 나누는 식이 일차식이므로 $R$는 상수이고, $f(x)=(${D})Q(x)+R$이다.`,
            `$${D}=0$이 되는 $x=${k}$를 대입하면 $${D}$의 값이 $0$이므로 $${f(-b, a)}=R$이다.`,
          ],
          wrong: [
            [f(b, a), "대입하는 값의 부호를 반대로 보았다."],
            [
              f(-s * a, Math.abs(b)),
              "분모와 분자를 바꾸어 대입할 값을 구했다.",
            ],
            [f(-b, 1), "일차항의 계수로 나누지 않았다."],
            [f(b, 1), "상수항을 그대로 대입할 값으로 보았다."],
          ],
        };
      },
      check([d]) {
        const [k] = solve([E(d)], ["x"]);
        return res(times(E("f"), rat(k)), eq("x", k));
      },
    }),
    spec({
      key: "remainder-with-large-exponents",
      format: "단답형",
      difficulty: "기본",
      title: "차수가 높은 다항식의 나머지",
      ability: "calculation",
      plan: "나머지를 함숫값으로 바꾸고 -1의 거듭제곱의 부호를 정한다.",
      why: "나눗셈을 하지 않고 지수가 짝수인지 홀수인지만 보면 된다.",
      concepts: [1],
      pre: [VALUE, "m1-01-01-c5"],
      prompt: "다항식 $@$를 $x+1$로 나누었을 때의 나머지를 구하시오.",
      args: [
        [
          [1, 20],
          [-3, 7],
          [5, 0],
        ],
        [
          [2, 15],
          [1, 8],
          [-4, 1],
        ],
        [
          [3, 31],
          [-5, 12],
          [6, 0],
        ],
        [
          [4, 12],
          [-1, 9],
          [2, 3],
          [-7, 0],
        ],
        [
          [-1, 50],
          [6, 21],
          [-3, 10],
        ],
      ],
      make(...terms: number[][]) {
        const F = terms
          .map(([c, e], i) => {
            const body = e > 9 ? `x^{${e}}` : e > 1 ? `x^${e}` : e ? "x" : "";
            return `${i && c > 0 ? "+" : ""}${body ? cf(c) : c}${body}`;
          })
          .join("");
        const vs = terms.map(([c, e]) => (e % 2 ? -c : c));
        const r = vs.reduce((a, b) => a + b, 0);
        return {
          branch: terms.some(([, e]) => !e) ? "상수항이 있음" : "상수항이 없음",
          slots: [F],
          answer: `$${r}$`,
          steps: [
            `주어진 식을 $f(x)$라 하면, $x+1$은 $x=-1$일 때 $0$이 되므로 구하는 나머지는 $f(-1)$이다.`,
            `$-1$을 짝수 번 곱하면 $1$이고 홀수 번 곱하면 $-1$이므로 $f(-1)=${adds(vs)}$이다.`,
          ],
        };
      },
      check([F]) {
        const r = at(E(F), "x", -1);
        return res(r, eq("f(-1)", r));
      },
    }),
    spec({
      key: "remainder-after-using-a-factor",
      format: "단답형",
      difficulty: "기본",
      title: "인수를 가진 식이 섞인 다항식의 나머지",
      ability: "understanding",
      plan: "인수이면 함숫값이 0임을 써서 남는 식의 값만 구한다.",
      why: "0이 되는 부분을 알아보면 한 번의 대입으로 끝난다.",
      concepts: [1, 2],
      pre: [VALUE],
      prompt:
        "다항식 $f(x)$가 $@$를 인수로 가질 때, 다항식 $(@)f(x)@$를 $@$로 나누었을 때의 나머지를 구하시오.",
      args: [
        [2, "x^2+1", [3, -1]],
        [-3, "2x-1", [1, 1, 0]],
        [1, "x^2-5", [-4, 7]],
        [-1, "x+6", [2, 3, 0]],
        [4, "3x+2", [1, -5, -1]],
      ],
      make(r, g, h) {
        const [G, H] = [p(g), C(...h)];
        const out = value(H, r);
        return {
          branch: H.deg() > 1 ? "더한 식이 이차식" : "더한 식이 일차식",
          slots: [L(r), g, tail(H), L(r)],
          answer: `$${out}$`,
          steps: [
            `$f(x)$가 $${L(r)}$를 인수로 가지므로 $f(${r})=0$이다.`,
            `구하는 나머지는 주어진 식에 $x=${r}$를 대입한 값이다. 이때 $${g}=${value(G, r)}$이므로 $(${g})f(x)$의 값은 $${value(G, r)}\\times 0=0$이고 남은 식의 값은 $${run(h, r)}$이므로 구하는 나머지는 $${out}$이다.`,
          ],
        };
      },
      check([a, g, h, b]) {
        const r = root(a);
        need(r === root(b));
        need(!isNil(E(g)));
        const out = at(E(`0${h}`), "x", r);
        return res(out, eq("x", r), eq(`f(${r})`, 0), eq(g, at(E(g), "x", r)));
      },
    }),
    spec({
      key: "why-the-remainder-is-a-value",
      format: "서술형",
      difficulty: "기본",
      title: "나머지가 함숫값과 같은 까닭",
      ability: "reasoning",
      plan: "나눗셈의 식을 쓰고 나누는 식이 0이 되는 값을 대입한다.",
      why: "나눗셈의 식에 값 하나를 대입하는 설명과 간단한 계산으로 이루어진다.",
      concepts: [1],
      pre: [VALUE, EQUATION],
      prompt:
        "다항식 $f(x)$를 $@$로 나누었을 때의 나머지가 $f(@)$와 같음을 나눗셈의 식을 이용하여 설명하고, 이를 이용하여 다항식 $@$를 $@$로 나누었을 때의 나머지를 구하시오.",
      args: [
        [2, [1, -3, 0, 5]],
        [-1, [2, 1, -4, 3]],
        [3, [1, -2, -5, 1]],
        [-2, [1, 4, 0, -6]],
        [1, [3, 0, -7, 2]],
      ],
      make(r, cs) {
        const F = C(...cs);
        const out = value(F, r);
        return {
          branch: sign(r, "대입하는 값"),
          slots: [L(r), r, F.tex, L(r)],
          answer: `$${out}$`,
          steps: [
            [
              `$f(x)$를 $${L(r)}$로 나누었을 때의 몫을 $Q(x)$, 나머지를 $R$라 하면 나누는 식이 일차식이므로 $R$는 상수이고 $f(x)=(${L(r)})Q(x)+R$이다.`,
              `몫과 나머지로 나눗셈의 식을 썼다.`,
              `조립제법의 마지막 수가 함숫값과 같음을 보여도 된다.`,
              `나머지가 상수인 까닭을 쓰지 않았다.`,
            ],
            [
              `이 등식은 $x$에 대한 항등식이므로 $x=${r}$를 대입할 수 있다. 이때 $${L(r)}$의 값이 $0$이므로 $f(${r})=0\\times Q(${r})+R=R$이다.`,
              `나누는 식이 $0$이 되는 값을 대입하였다.`,
              `$f(x)-R$가 $${L(r)}$로 나누어떨어짐을 이용해도 된다.`,
              `대입하는 값의 부호를 반대로 보았다.`,
            ],
            `따라서 $f(x)$를 $${L(r)}$로 나누었을 때의 나머지는 $f(${r})$와 같다.`,
            [
              `이제 $f(x)=${F.tex}$라 하고 $x=${r}$를 대입하면 $f(${r})=${run(cs, r)}$이다.`,
              `주어진 식에 $x=${r}$를 대입하는 식을 바르게 세웠다.`,
              `직접 나누거나 조립제법으로 나머지를 구해도 된다.`,
              `빠진 차수의 항이나 음수의 거듭제곱의 부호를 잘못 계산하였다.`,
            ],
            `그러므로 구하는 나머지는 $${out}$이다.`,
          ],
        };
      },
      check([a, r, F, b]) {
        const k = root(a);
        need(k === int(r) && k === root(b));
        const out = at(E(F), "x", k);
        return res(out, E(`(${a})Q(x)+R`), eq("x", k), eq(`f(${k})`, out));
      },
    }),
    spec({
      key: "coefficient-then-another-remainder",
      format: "서술형",
      difficulty: "기본",
      title: "한 나머지로 계수를 정하고 다른 나머지 구하기",
      ability: "calculation",
      plan: "나머지를 함숫값으로 바꾸어 계수를 정하고 다른 값을 대입한다.",
      why: "같은 원리를 두 번 차례로 쓰고 일차방정식 하나를 푼다.",
      concepts: [1],
      pre: [VALUE, "m2-02-01-c3"],
      prompt:
        "다항식 $f(x)=x^3+ax^2@x@$를 $@$로 나누었을 때의 나머지가 $@$이다. 상수 $a$의 값과 $f(x)$를 $@$로 나누었을 때의 나머지를 구하고, 그 과정을 서술하시오.",
      args: [
        [2, -1, 3, 1, 2],
        [-3, 4, -2, 2, -1],
        [4, 2, -5, -1, 1],
        [-1, -6, 1, 3, 1],
        [1, -5, 2, -2, 3],
      ],
      make(a, b, c, r, s) {
        const F = C(1, a, b, c);
        const [u, v] = [value(F, r), value(F, s)];
        const rest = r ** 3 + b * r + c;
        const A = V("a").times(r * r);
        return {
          branch: sign(r, "처음 대입하는 값"),
          slots: [sgn(b), sgn(c), L(r), u, L(s)],
          answer: `$a=${a}$, 나머지 $${v}$`,
          steps: [
            [
              `$f(x)$를 $${L(r)}$로 나누었을 때의 나머지는 $f(${r})$와 같으므로 $f(${r})=${u}$이다.`,
              `나머지를 함숫값으로 바꾸어 썼다.`,
              `직접 나누어 나머지를 $a$의 식으로 나타내도 된다.`,
              `대입하는 값의 부호를 반대로 보았다.`,
            ],
            [
              `$x=${r}$를 대입하면 $f(${r})=${r ** 3}${tail(A)}${sgn(b * r)}${sgn(c)}=${A.plus(rest).tex}$이다. $${A.plus(rest).tex}=${u}$이므로 $a=${a}$이다.`,
              `$x=${r}$를 대입하여 $a$에 대한 식을 세웠다.`,
              `조립제법으로 나머지를 $a$의 식으로 나타내도 된다.`,
              `$ax^2$에 대입할 때 제곱을 빠뜨렸다.`,
            ],
            `따라서 $f(x)=${F.tex}$이다.`,
            [
              `$f(x)$를 $${L(s)}$로 나누었을 때의 나머지는 $f(${s})=${run([1, a, b, c], s)}$이다.`,
              `구한 $a$의 값을 넣고 $x=${s}$를 대입하였다.`,
              `조립제법으로 나머지를 구해도 된다.`,
              `처음 나눗셈에서 쓴 값을 다시 대입하였다.`,
            ],
            `그러므로 $a=${a}$이고, 구하는 나머지는 $${v}$이다.`,
          ],
        };
      },
      check([b, c, d, u, e]) {
        const f = E(`x^3+ax^2${b}x${c}`);
        const [r, s] = [root(d), root(e)];
        const inA = put(f, "x", r);
        const [a] = ints([minus(inA, E(u))], ["a"]);
        const v = at(put(f, "a", a), "x", s);
        return res(
          `$a=${a}$, 나머지 $${v}$`,
          eq(`f(${r})`, int(u)),
          [inA, eq("a", a)],
          eq(`f(${s})`, v),
        );
      },
    }),
    /* ── 응용 ── */
    spec({
      key: "product-from-sum-and-difference",
      format: "객관식",
      difficulty: "응용",
      title: "합과 차의 조건으로 구하는 곱의 나머지",
      ability: "reasoning",
      plan: "두 조건을 함숫값의 식으로 바꾸어 두 함숫값을 구하고 곱한다.",
      why: "나눗셈의 말을 함숫값의 관계로 바꾼 뒤 두 값을 이어야 한다.",
      concepts: [1, 2],
      pre: [VALUE, SYSTEM],
      prompt:
        "두 다항식 $f(x)$, $g(x)$에 대하여 $f(x)-g(x)$는 $@$로 나누어떨어지고, $f(x)+g(x)$를 $@$로 나누었을 때의 나머지는 $@$이다. $f(x)g(x)$를 $@$로 나누었을 때의 나머지는?",
      args: [
        [2, 6, 2],
        [-1, -8, 0],
        [3, 10, 3],
        [-2, -4, 1],
        [5, 12, 4],
      ],
      make(r, s, under) {
        const h = s / 2;
        const out = h * h;
        return {
          branch: sign(s, "합의 나머지"),
          slots: [L(r), L(r), s, L(r)],
          answer: `$${out}$`,
          steps: [
            `$f(x)-g(x)$가 $${L(r)}$로 나누어떨어지므로 $f(${r})-g(${r})=0$이고, 합의 조건에서 $f(${r})+g(${r})=${s}$이다.`,
            `두 식에서 $f(${r})=${h}$, $g(${r})=${h}$이다. 따라서 $f(x)g(x)$를 $${L(r)}$로 나누었을 때의 나머지는 $f(${r})g(${r})=${wrap(h)}\\times${h < 0 ? "" : " "}${wrap(h)}=${out}$이다.`,
          ],
          wrong: split(
            out,
            [
              [s, "합의 나머지를 그대로 답했다."],
              [h, "한 다항식의 나머지만 구했다."],
              [s * s, "합의 나머지를 제곱했다."],
              [(s * s) / 2, "제곱한 값을 한 번만 나누었다."],
              [-out, "두 나머지의 부호를 다르게 보았다."],
              [out + 1, "두 함숫값의 곱을 잘못 계산했다."],
            ],
            under,
          ),
        };
      },
      check([a, b, s, c]) {
        const r = root(a);
        need(r === root(b) && r === root(c));
        const [f, g] = ints([E("f-g"), minus(E("f+g"), E(s))], ["f", "g"]);
        return res(
          f * g,
          eq(`f(${r})`, f),
          eq(`g(${r})`, g),
          eq(`f(${r})+g(${r})`, int(s)),
        );
      },
    }),
    spec({
      key: "undo-a-multiplier",
      format: "객관식",
      difficulty: "응용",
      title: "곱한 식의 나머지로 정하는 계수",
      ability: "problem_solving",
      plan: "곱한 식의 나머지를 두 함숫값의 곱으로 나누어 함숫값을 되찾는다.",
      why: "곱의 나머지에서 한 식의 함숫값을 되찾은 뒤 계수를 구해야 한다.",
      concepts: [1],
      pre: [VALUE, "m2-02-01-c3"],
      prompt:
        "다항식 $f(x)=x^3+ax@$에 대하여 $(@)f(x)$를 $@$로 나누었을 때의 나머지가 $@$일 때, 상수 $a$의 값은?",
      args: [
        [2, -1, "x^2+1", 2, 1],
        [-3, 4, "x+3", 1, 3],
        [1, 5, "x^2-x", -2, 0],
        [-4, -2, "2x-1", 3, 2],
        [5, 3, "x^2-6", -1, 4],
      ],
      make(a, c, g, r, under) {
        const G = value(p(g), r);
        const f = r ** 3 + a * r + c;
        const inA = V("a")
          .times(r)
          .plus(r ** 3 + c);
        const whole = (v: number, because: string): [number, string][] =>
          Number.isInteger(v) ? [[v, because]] : [];
        return {
          branch: sign(r, "대입하는 값"),
          slots: [sgn(c), g, L(r), G * f],
          answer: `$${a}$`,
          steps: [
            `$(${g})f(x)$에 $x=${r}$를 대입한 값이 나머지이므로 $${G}f(${r})=${G * f}$이고 $f(${r})=${f}$이다.`,
            `$f(${r})=${r ** 3}${tail(V("a").times(r))}${sgn(c)}=${inA.tex}$이므로 $${inA.tex}=${f}$에서 $a=${a}$이다.`,
          ],
          wrong: split(
            a,
            [
              [-a, "이항할 때 부호를 바꾸지 않았다."],
              ...whole(
                (G * f - r ** 3 - c) / r,
                "곱한 식의 값으로 나누지 않았다.",
              ),
              ...whole((f - r ** 3 + c) / r, "상수항의 부호를 반대로 보았다."),
              [f, "함숫값을 그대로 답했다."],
              [a + 1, "일차방정식을 잘못 풀었다."],
            ],
            under,
          ),
        };
      },
      check([c, g, d, R]) {
        const r = root(d);
        const inA = put(E(`x^3+ax${c}`), "x", r);
        const G = at(E(g), "x", r);
        const [a] = ints([minus(scale(inA, G), E(R))], ["a"]);
        const f = int(put(inA, "a", a));
        return res(a, eq(`f(${r})`, f), inA, E(`(${G})f(${r})`), int(R));
      },
    }),
    spec({
      key: "remainder-at-the-opposite-number",
      format: "단답형",
      difficulty: "응용",
      title: "부호가 반대인 두 값에서의 나머지",
      ability: "reasoning",
      plan: "두 함숫값을 더하여 모르는 홀수 차수의 항을 없앤다.",
      why: "계수를 하나씩 구할 수 없음을 알고 두 나머지의 합을 떠올려야 한다.",
      concepts: [1],
      pre: [VALUE, PUT],
      prompt:
        "다항식 $f(x)=@x^4+ax^3@x^2+bx@$를 $@$로 나누었을 때의 나머지가 $@$일 때, $f(x)$를 $@$로 나누었을 때의 나머지를 구하시오. (단, $a$, $b$는 상수이다.)",
      args: [
        [1, 3, -5, 1, 4],
        [2, -4, 3, -1, 7],
        [1, -2, -6, 2, 5],
        [-1, 4, 1, -2, -3],
        [1, -5, 2, 3, 40],
      ],
      make(k, b, c, r, R) {
        const even = [k * r ** 4, b * r * r, c];
        const E2 = even.reduce((x, y) => x + y, 0);
        const out = 2 * E2 - R;
        return {
          branch: sign(r, "주어진 나머지의 대입하는 값"),
          slots: [k, sgn(b), sgn(c), L(r), R, L(-r)],
          answer: `$${out}$`,
          steps: [
            `주어진 나머지에서 $f(${r})=${R}$이고, 구하는 나머지는 $f(${-r})$이다.`,
            `$x=${r}$와 $x=${-r}$를 대입하면 $ax^3$과 $bx$의 값은 부호만 서로 반대이므로 두 함숫값을 더할 때 사라진다. 따라서 $f(${r})+f(${-r})=2(${adds(even).split("=")[0]})=${2 * E2}$이다.`,
            `$${R}+f(${-r})=${2 * E2}$이므로 $f(${-r})=${out}$이다.`,
          ],
        };
      },
      check([k, b, c, d, R, e]) {
        const r = root(d);
        need(root(e) === -r);
        const f = E(`(${k})x^4+ax^3${b}x^2+bx${c}`);
        const both = int(plus(put(f, "x", r), put(f, "x", -r)));
        const out = both - int(R);
        return res(
          out,
          eq(`f(${r})`, int(R)),
          eq(`f(${r})+f(${-r})`, both),
          eq(`f(${-r})`, out),
        );
      },
    }),
    spec({
      key: "factor-in-two-letters",
      format: "단답형",
      difficulty: "응용",
      title: "두 문자의 일차식을 인수로 갖는 식",
      ability: "problem_solving",
      plan: "한 문자를 상수로 보고 일차식이 0이 되는 식을 대입한다.",
      why: "두 문자의 식을 한 문자의 다항식으로 다시 보고 수가 아닌 식을 대입해야 한다.",
      concepts: [2],
      pre: [PUT, EQUATION],
      prompt:
        "$x$, $y$에 대한 다항식 $x^3+ax^2y@xy^2@y^3$이 $@$를 인수로 가질 때, 상수 $a$의 값을 구하시오.",
      args: [
        [2, -3, 4],
        [-1, 5, 2],
        [3, -2, -5],
        [-2, 1, -3],
        [1, 4, -7],
      ],
      make(k, a, b) {
        const c = -(k ** 3 + a * k * k + b * k);
        const D = X.minus(V("y").times(k)).tex;
        const y3 = (v: number) => V("y").pow(3).times(v);
        const inA = V("a")
          .times(k * k)
          .plus(k ** 3 + b * k + c);
        return {
          branch: sign(k, "대입하는 식의 계수"),
          slots: [sgn(b), sgn(c), D],
          answer: `$${a}$`,
          steps: [
            `$y$를 상수로 보면 주어진 식은 $x$에 대한 삼차식이다. $${D}$가 인수이므로 $x=${V("y").times(k).tex}$를 대입한 값은 $y$의 값에 관계없이 $0$이다.`,
            `대입하면 $${y3(k ** 3).tex}${tail(V("a").times(y3(k * k)))}${tail(y3(b * k))}${tail(y3(c))}=(${inA.tex})y^3$이다. 이 식이 항상 $0$이려면 $${inA.tex}=0$이어야 하므로 $a=${a}$이다.`,
          ],
        };
      },
      check([b, c, D]) {
        const d = E(D);
        need(int(coef(put(d, "y", 0), "x", 1)) === 1);
        const k = -int(coef(put(d, "x", 0), "y", 1));
        const f = E(`x^3+ax^2y${b}xy^2${c}y^3`);
        const g = put(f, "x", scale(E("y"), k));
        const inA = coef(g, "y", 3);
        need(isNil(minus(g, times(inA, E("y^3")))));
        const [a] = ints([inA], ["a"]);
        return res(a, eq("x", scale(E("y"), k)), times(inA, E("y^3")));
      },
    }),
    spec({
      key: "two-divisors-same-remainder",
      format: "서술형",
      difficulty: "응용",
      title: "나머지가 같은 두 일차식",
      ability: "reasoning",
      plan: "두 함숫값의 차를 인수분해하여 합을 구하고 한 식에 넣어 곱을 구한다.",
      why: "두 수를 직접 구하지 않고 서로 다르다는 조건으로 합과 곱을 이끌어 낸다.",
      concepts: [1],
      pre: ["m3-02-02-c6", ZERO, PUT],
      prompt:
        "서로 다른 두 실수 $a$, $b$에 대하여 다항식 $f(x)=x^2@x@$를 $x-a$로 나누었을 때의 나머지와 $x-b$로 나누었을 때의 나머지가 모두 $@$이다. $a+b$와 $ab$의 값을 구하고, 그 과정을 서술하시오.",
      args: [
        [-6, 1, -4],
        [4, -3, -2],
        [-5, 2, -2],
        [2, 5, 8],
        [-3, -1, 6],
      ],
      make(b, c, R) {
        const S = -b;
        const at2 = (l: string) => P.coef([1, b, c], l).tex;
        return {
          branch: sign(S, "두 수의 합"),
          slots: [sgn(b), sgn(c), R],
          answer: `$a+b=${S}$, $ab=${c - R}$`,
          steps: [
            [
              `두 나머지는 각각 $f(a)$, $f(b)$와 같으므로 $${at2("a")}=${R}$, $${at2("b")}=${R}$이다.`,
              `두 나머지를 함숫값의 식으로 나타내었다.`,
              `$f(x)-(${R})$가 $x-a$와 $x-b$로 나누어떨어짐을 이용해도 된다.`,
              `나머지를 $f(-a)$, $f(-b)$로 나타내었다.`,
            ],
            [
              `두 식을 변끼리 빼면 $a^2-b^2${sgn(b)}(a-b)=0$이고, 좌변을 인수분해하면 $(a-b)(a+b${sgn(b)})=0$이다.`,
              `두 식을 빼어 상수항을 없앴다.`,
              `$a$, $b$가 이차방정식의 두 근임을 이용하여 식을 세워도 된다.`,
              `$a^2-b^2$을 $(a-b)^2$으로 고쳤다.`,
            ],
            `$a$와 $b$는 서로 다르므로 $a-b$는 $0$이 아니다. 따라서 $a+b${sgn(b)}=0$에서 $a+b=${S}$이다.`,
            [
              `$b=${V("a").times(-1).plus(S).tex}$이므로 $ab=a(${V("a").times(-1).plus(S).tex})=${P.coef([-1, S, 0], "a").tex}$이다. 첫째 식에서 $${P.coef([1, b, 0], "a").tex}=${R - c}$이므로 $ab=${c - R}$이다.`,
              `$b$를 $a$로 나타내어 $ab$를 $a$의 식으로 고쳤다.`,
              `두 식을 변끼리 더하고 $a+b$의 값을 넣어도 된다.`,
              `$ab$와 $a^2$의 부호 관계를 반대로 보았다.`,
            ],
            `따라서 $a+b=${S}$, $ab=${c - R}$이다.`,
          ],
        };
      },
      check([b, c, R]) {
        // 두 수는 f(x)-R의 서로 다른 두 근이다.
        const g = minus(E(`x^2${b}x${c}`), E(R));
        const [s, t] = [-int(coef(g, "x", 1)), int(coef(g, "x", 0))];
        need(s * s - 4 * t > 0);
        const inA = E(`a^2${b}a${c}`);
        return res(
          `$a+b=${s}$, $ab=${t}$`,
          [inA, int(R)],
          E(`(a-b)(a+b${b})`),
          eq("ab", t),
        );
      },
    }),
    spec({
      key: "all-divisors-with-a-remainder",
      format: "서술형",
      difficulty: "응용",
      title: "나머지가 정해진 일차식과 그 몫",
      ability: "problem_solving",
      plan: "나머지의 조건으로 이차방정식을 세우고 나머지를 뺀 식을 인수분해한다.",
      why: "나누는 식을 미지수로 두고 두 경우의 몫까지 한 식에서 읽어야 한다.",
      concepts: [1, 2],
      pre: [QUADRATIC, "m3-02-02-c2"],
      prompt:
        "다항식 $f(x)=x^2@x@$를 $x-k$로 나누었을 때의 나머지가 $@$이 되도록 하는 실수 $k$의 값을 모두 구하고, 각 경우의 몫을 구하시오.",
      args: [
        [-5, 2, -3],
        [1, 6, -4],
        [-4, -3, 5],
        [-1, 4, -6],
        [-5, 3, 8],
      ],
      make(u, v, R) {
        const F = X.minus(u).times(X.minus(v)).plus(R);
        const [b, c] = [F.at("x", 1).n, F.at("x", 0).n];
        const K = (e: number) => P.coef([1, b, e], "k").tex;
        return {
          branch: u * v > 0 ? "두 값의 부호가 같음" : "두 값의 부호가 다름",
          slots: [sgn(b), sgn(c), R],
          answer: `$k=${u}$일 때 $${L(v)}$, $k=${v}$일 때 $${L(u)}$`,
          steps: [
            [
              `$f(x)$를 $x-k$로 나누었을 때의 나머지는 $f(k)$이므로 $${K(c)}=${R}$이다.`,
              `나머지를 $f(k)$로 나타내었다.`,
              `조립제법으로 나머지를 $k$의 식으로 나타내도 된다.`,
              `나머지를 $f(-k)$로 나타내었다.`,
            ],
            [
              `정리하면 $${K(c - R)}=0$이고, 인수분해하면 $${lin(u, "k")}${lin(v, "k")}=0$이므로 $k=${u}$ 또는 $k=${v}$이다.`,
              `이차방정식을 바르게 정리하였다.`,
              `근의 공식으로 풀어도 된다.`,
              `한 값만 구하고 다른 값을 빠뜨렸다.`,
            ],
            [
              `같은 방법으로 $f(x)${sgn(-R)}=${lin(u)}${lin(v)}$이므로 $f(x)=${lin(u)}${lin(v)}${sgn(R)}$이다.`,
              `나머지를 뺀 식을 인수분해하였다.`,
              `각 경우에 직접 나누어 몫을 구해도 된다.`,
              `나머지를 빼지 않고 인수분해하려고 하였다.`,
            ],
            `이 식에서 $k=${u}$이면 몫은 $${L(v)}$이고, $k=${v}$이면 몫은 $${L(u)}$이다.`,
            `따라서 구하는 값과 몫은 $k=${u}$일 때 $${L(v)}$, $k=${v}$일 때 $${L(u)}$이다.`,
          ],
        };
      },
      check([b, c, R]) {
        const f = E(`x^2${b}x${c}`);
        const ks = range(-60, 60).filter((k) => at(f, "x", k) === int(R));
        need(ks.length === 2);
        const qs = ks.map((k) => {
          const [quotient, r] = divide(f, poly([1, -k]));
          need(int(r) === int(R));
          return show(quotient);
        });
        return res(
          ks.map((k, i) => `$k=${k}$일 때 ${qs[i]}`).join(", "),
          put(f, "x", E("k")),
          ks.map((k) => eq("k", k)),
          eq("f(x)", f),
        );
      },
    }),
    /* ── 심화하 ── */
    spec({
      key: "remainders-on-a-line",
      format: "객관식",
      difficulty: "심화하",
      title: "세 나머지에 숨은 일차식",
      ability: "reasoning",
      plan: "세 나머지가 한 일차식의 값임을 찾아 그 식을 뺀 삼차식을 인수의 곱으로 쓴다.",
      why: "세 값의 규칙을 식으로 옮기고 뺀 식에 인수정리를 거꾸로 써야 한다.",
      concepts: [2, 4],
      pre: [VALUE, SYSTEM, EXPAND],
      prompt:
        "$x^3$의 계수가 $@$인 삼차식 $f(x)$를 $@$, $@$, $@$로 나누었을 때의 나머지가 차례로 $@$, $@$, $@$일 때, $f(x)$를 $@$로 나누었을 때의 나머지는?",
      args: [
        [1, [1, 2, 3], 2, 1, 4, 3],
        [2, [-1, 1, 2], -3, 4, 3, 1],
        [-1, [1, 2, 4], 5, -2, 3, 2],
        [1, [-2, 0, 1], 4, 3, -1, 0],
        [3, [1, 3, 4], -2, 5, 2, 4],
      ],
      make(k, rs, m, b, v, under) {
        const line = C(m, b);
        const [t, w] = [k * mult(rs.map((r) => v - r)), value(line, v)];
        const out = t + w;
        const body = `${cf(k)}${chain(rs)}`;
        return {
          branch: sign(k, "삼차항의 계수"),
          slots: [k, ...rs.map(L), ...rs.map((r) => value(line, r)), L(v)],
          answer: `$${out}$`,
          steps: [
            `$f(${rs[0]})=${value(line, rs[0])}$, $f(${rs[1]})=${value(line, rs[1])}$, $f(${rs[2]})=${value(line, rs[2])}$이고, 이 값은 $${line.tex}$에 $x=${rs[0]}$, $x=${rs[1]}$, $x=${rs[2]}$를 대입한 값과 각각 같다.`,
            `따라서 삼차식 $f(x)-(${line.tex})$는 $${L(rs[0])}$, $${L(rs[1])}$, $${L(rs[2])}$를 모두 인수로 갖고 $x^3$의 계수가 $${k}$이므로 $f(x)=${body}${tail(line)}$이다.`,
            `$x=${v}$를 대입하면 $${body}$의 값은 $${t}$, $${line.tex}$의 값은 $${w}$이므로 구하는 나머지는 $f(${v})=${t}${sgn(w)}=${out}$이다.`,
          ],
          wrong: split(
            out,
            [
              [w, "세 나머지의 규칙을 그대로 이어 답했다."],
              [t, "뺀 일차식의 값을 더하지 않았다."],
              [t - w, "일차식을 더하지 않고 뺐다."],
              [t / k + w, "삼차항의 계수를 곱하지 않았다."],
              [out + 1, "인수의 값의 곱을 잘못 계산했다."],
            ],
            under,
          ),
        };
      },
      check([k, a, b, c, u, v, w, d]) {
        const rs = [a, b, c].map(root);
        const vs = [u, v, w].map((t) => int(t));
        const g = plus(scale(E("x^3"), int(k)), E("ax^2+bx+c"));
        const [x2, x1, x0] = ints(
          rs.map((r, i) => minus(put(g, "x", r), n(vs[i]))),
          ["a", "b", "c"],
        );
        const f = poly([int(k), x2, x1, x0]);
        const line = divide(f, zeros(rs))[1];
        need(int(coef(line, "x", 1)) !== 0);
        const t = root(d);
        const out = at(f, "x", t);
        return res(
          out,
          line,
          eq("f(x)", f),
          eq(`f(${t})`, out),
          ...rs.map((r, i) => eq(`f(${r})`, vs[i])),
        );
      },
    }),
    spec({
      key: "both-remainders-positive",
      format: "객관식",
      difficulty: "심화하",
      title: "두 나머지가 모두 양수가 되는 정수",
      ability: "problem_solving",
      plan: "두 나머지를 문자의 일차식으로 나타내고 두 부등식을 함께 푼다.",
      why: "나머지의 조건을 두 부등식으로 옮기고 경계를 넘지 않는 정수를 세어야 한다.",
      concepts: [1],
      pre: [VALUE, INEQUALITY, "m2-02-02-c7"],
      prompt:
        "다항식 $f(x)=x^3+ax^2@ax@$를 $@$로 나누었을 때의 나머지와 $@$로 나누었을 때의 나머지가 모두 양수가 되도록 하는 정수 $a$의 개수는?",
      args: [
        [-3, 4, 1, -1, 2],
        [-2, 5, 1, -1, 0],
        [2, 7, -1, 1, 3],
        [-4, 6, 2, -1, 1],
        [3, 20, -2, 1, 4],
      ],
      make(m, c, r, s, under) {
        const row = (v: number) =>
          V("a")
            .times(v * v + m * v)
            .plus(v ** 3 + c);
        const edge = (v: number) => frac(-(v ** 3 + c), v * v + m * v);
        const [A, B] = [row(r), row(s)];
        const [hi, lo] = [edge(r), edge(s)];
        const top = Math.ceil(hi.n / hi.d) - 1;
        const low = Math.floor(lo.n / lo.d) + 1;
        const out = top - low + 1;
        return {
          branch: low < 0 ? "음의 정수도 있음" : "음의 정수가 없음",
          slots: [sgn(m), sgn(c), L(r), L(s)],
          answer: `$${out}$`,
          steps: [
            `두 나머지는 각각 $f(${r})=${A.tex}$, $f(${s})=${B.tex}$이다.`,
            `$${A.tex}>0$에서 $a<${num(hi)}$이고, $${B.tex}>0$에서 $a>${num(lo)}$이다. 두 부등식을 함께 만족시키는 범위는 $${num(lo)}<a<${num(hi)}$이다.`,
            `이 범위의 정수 $a$는 $${low}$부터 $${top}$까지이므로 그 개수는 $${out}$이다.`,
          ],
          wrong: split(
            out,
            [
              [out - 1, "범위의 양 끝의 정수를 하나 빠뜨렸다."],
              [Math.max(top, 1), "양의 정수만 세었다."],
              [out + 1, "나머지가 0이거나 음수가 되는 정수까지 세었다."],
              [out + 2, "두 경계의 바깥 정수를 하나씩 더 세었다."],
              [out + 3, "부등식의 경계를 잘못 구했다."],
            ],
            under,
          ),
        };
      },
      check([m, c, d, e]) {
        const f = E(`x^3+ax^2${m}ax${c}`);
        const rows = [d, e].map((t) => put(f, "x", root(t)));
        const all = range(-300, 300).filter((a) =>
          rows.every((s) => at(s, "a", a) > 0),
        );
        need(all.length > 0 && all[0] > -300 && all[all.length - 1] < 300);
        const edges = rows.map((s) => rat(solve([s], ["a"])[0]));
        return res(all.length, ...rows, ...edges, all[0], all[all.length - 1]);
      },
    }),
    spec({
      key: "third-factor-from-a-remainder",
      format: "단답형",
      difficulty: "심화하",
      title: "두 인수와 나머지로 정하는 삼차식",
      ability: "problem_solving",
      plan: "두 인수로 삼차식의 꼴을 정하고 나머지로 남은 인수를 구한다.",
      why: "인수의 조건으로 미지수를 하나로 줄이고 나머지의 조건을 이어 써야 한다.",
      concepts: [2, 4],
      pre: [VALUE, "m2-02-01-c3"],
      prompt:
        "$x^3$의 계수가 $1$인 삼차식 $f(x)$가 $@$와 $@$를 모두 인수로 갖고, $f(x)$를 $@$로 나누었을 때의 나머지가 $@$이다. $f(x)$를 $@$로 나누었을 때의 나머지를 구하시오.",
      args: [
        [1, 2, -1, 3, 4],
        [-1, 2, 3, 1, -2],
        [1, -3, 2, -1, 4],
        [-2, 3, 5, 1, 2],
        [2, 4, -3, 3, 1],
      ],
      make(a, b, k, s, v) {
        const front = (s - a) * (s - b);
        const R = front * (s - k);
        const parts = [v - a, v - b, v - k];
        const out = mult(parts);
        return {
          branch: sign(front, "두 인수의 값의 곱"),
          slots: [L(a), L(b), L(s), R, L(v)],
          answer: `$${out}$`,
          steps: [
            `$f(${a})=0$, $f(${b})=0$에서 $f(x)$는 서로 다른 두 일차식의 곱 $${chain([a, b])}$로 나누어떨어지고 $x^3$의 계수가 $1$이므로 $f(x)=${chain([a, b])}(x+c)$로 놓을 수 있다.`,
            `$f(${s})=${R}$이므로 $${front}(${s}+c)=${R}$에서 $${s}+c=${R / front}$이고 $c=${-k}$이다.`,
            `따라서 $f(x)=${chain([a, b, k])}$이고, 구하는 나머지는 $f(${v})=${parts.map((t, i) => (i ? wrap(t) : t)).join("\\times ")}=${out}$이다.`,
          ],
        };
      },
      check([a, b, d, R, e]) {
        const [r, t] = [root(a), root(b)];
        need(r !== t);
        const g = plus(E("x^3"), E("ax^2+bx+c"));
        const [u, v, w] = ints(
          [put(g, "x", r), put(g, "x", t), minus(put(g, "x", root(d)), E(R))],
          ["a", "b", "c"],
        );
        const f = poly([1, u, v, w]);
        const out = at(f, "x", root(e));
        return res(
          out,
          eq(`f(${r})`, 0),
          eq(`f(${t})`, 0),
          eq(`f(${root(d)})`, int(R)),
          eq("f(x)", f),
          eq(`f(${root(e)})`, out),
        );
      },
    }),
    spec({
      key: "natural-root-and-integer-coefficient",
      format: "단답형",
      difficulty: "심화하",
      title: "자연수에서 0이 되는 삼차식의 정수 계수",
      ability: "reasoning",
      plan: "인수의 조건을 계수에 대하여 풀고 정수가 되는 약수를 모두 살핀다.",
      why: "나누어떨어질 조건을 약수의 조건으로 바꾸어 모든 경우를 찾아야 한다.",
      concepts: [2],
      pre: [VALUE, DIVISORS],
      prompt:
        "다항식 $x^3+ax@$가 어떤 자연수 $p$에 대하여 $x-p$로 나누어떨어질 때, 가능한 정수 $a$의 값을 모두 구하시오.",
      args: [[-6], [4], [-9], [10], [-4]],
      make(c) {
        const ps = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].filter((d) => c % d === 0);
        const as = ps.map((d) => -d * d - c / d);
        const size = Math.abs(c);
        return {
          branch: sign(c, "상수항"),
          slots: [sgn(c)],
          answer: list([...as].sort((u, v) => u - v)),
          steps: [
            `주어진 식이 $x-p$로 나누어떨어지므로 $x=p$를 대입한 값이 $0$이고 $p^3+ap${sgn(c)}=0$이다.`,
            `$p$는 $0$이 아니므로 양변을 $p$로 나누어 정리하면 $a=-p^2${c < 0 ? "+" : "-"}\\dfrac{${size}}{p}$이다. $a$와 $p$가 정수이므로 $\\dfrac{${size}}{p}$도 정수이고, $p$는 $${size}$의 약수인 ${list(ps)} 가운데 하나이다.`,
            `각 경우의 $a$의 값은 차례로 ${list(as)}이고, 이때 주어진 식은 모두 $x-p$로 나누어떨어진다.`,
          ],
        };
      },
      check([c]) {
        const f = E(`x^3+ax${c}`);
        const found = range(1, 400).flatMap((k) => {
          const inA = put(f, "x", k);
          const rest = int(put(inA, "a", 0));
          return rest % k === 0 ? [{ k, a: -rest / k }] : [];
        });
        for (const { k, a } of found)
          need(isNil(divide(put(f, "a", a), poly([1, -k]))[1]));
        return res(
          found.map(({ a }) => `$${a}$`).join(", "),
          E(`p^3+ap${c}`),
          ...found.flatMap(({ k, a }) => [k, a]),
        );
      },
    }),
    spec({
      key: "substitute-into-itself",
      format: "서술형",
      difficulty: "심화하",
      title: "자신을 대입한 식의 나머지",
      ability: "problem_solving",
      plan: "안쪽의 함숫값부터 문자로 나타내고 그 값을 다시 대입한다.",
      why: "대입을 두 번 이어 문자가 든 값을 다시 넣고 이차방정식을 풀어야 한다.",
      concepts: [1],
      pre: [PUT, QUADRATIC, "m3-02-01-c3"],
      prompt:
        "이차식 $f(x)=x^2+ax@$의 $x$에 $f(x)$를 대입한 식을 $f(f(x))$라 하자. $f(f(x))$를 $@$로 나누었을 때의 나머지가 $@$일 때, 상수 $a$의 값을 모두 구하고, 그 과정을 서술하시오.",
      args: [
        [1, 1, 1],
        [-3, 1, 4],
        [3, 1, -1],
        [-1, 1, 3],
        [-2, -2, 4],
      ],
      make(c, r, a) {
        const m = r * r + c;
        const T = V("a").times(r).plus(m);
        const S = T.pow(2).plus(V("a").times(T)).plus(c);
        const R = S.put("a", a).n;
        const half = S.minus(R).over(2);
        const other = -half.at("a", 1).n - a;
        const as = [a, other].sort((u, v) => u - v);
        const put2 = m
          ? `(${T.tex})^2+a(${T.tex})${sgn(c)}`
          : `a^2+a\\times a${sgn(c)}`;
        return {
          branch: sign(r, "대입하는 값"),
          slots: [sgn(c), L(r), R],
          answer: `$a=${as[0]}$ 또는 $a=${as[1]}$`,
          steps: [
            [
              `$f(f(x))$를 $${L(r)}$로 나누었을 때의 나머지는 $x=${r}$를 대입한 값 $f(f(${r}))$와 같다. 먼저 $f(${r})=${T.tex}$이다.`,
              `나머지를 $f(f(${r}))$로 나타내었다.`,
              `$f(f(x))$를 전개한 뒤 $x=${r}$를 대입해도 된다.`,
              `나머지를 $f(${r})$의 제곱으로 보았다.`,
            ],
            [
              `이 값을 다시 $f(x)$의 $x$에 대입하면 $f(f(${r}))=${put2}=${S.tex}$이다.`,
              `$f(${r})$의 값을 $f(x)$에 다시 대입하는 식을 세웠다.`,
              `$f(${r})$를 한 문자로 놓고 두 식을 연립해도 된다.`,
              `일차항에 대입할 때 $a$를 곱하지 않았다.`,
            ],
            `나머지가 $${R}$이므로 $${S.tex}=${R}$이고, 정리하면 $${half.tex}=0$이다.`,
            [
              `좌변을 인수분해하면 $${lin(as[0], "a")}${lin(as[1], "a")}=0$이다. 따라서 $a=${as[0]}$ 또는 $a=${as[1]}$이다.`,
              `이차방정식의 한 근을 바르게 구하였다.`,
              `근의 공식이나 완전제곱식으로 풀어도 된다.`,
              `두 값 가운데 하나를 까닭 없이 버렸다.`,
            ],
            `두 값은 모두 조건을 만족시키므로 구하는 값은 $a=${as[0]}$ 또는 $a=${as[1]}$이다.`,
          ],
        };
      },
      check([c, d, R]) {
        const f = E(`x^2+ax${c}`);
        const r = root(d);
        const t = put(f, "x", r);
        const s = put(f, "x", t);
        const as = range(-60, 60).filter((a) => at(s, "a", a) === int(R));
        need(as.length === 2);
        return res(
          as.map((a) => `$a=${a}$`).join(" 또는 "),
          eq(`f(${r})`, t),
          s,
          as.map((a) => eq("a", a)),
        );
      },
    }),
    spec({
      key: "factor-and-equal-remainders",
      format: "서술형",
      difficulty: "심화하",
      title: "인수 하나와 같은 두 나머지로 정하는 계수",
      ability: "reasoning",
      plan: "같은 나머지를 뺀 식을 두 인수의 곱으로 놓고 인수의 조건을 대입한다.",
      why: "두 조건을 하나의 식으로 묶어 미지수를 줄인 뒤 나머지 조건을 이어야 한다.",
      concepts: [2, 4],
      pre: [VALUE, EXPAND, EQUATION],
      prompt:
        "다항식 $f(x)=x^3+ax^2+bx+c$는 $@$로 나누어떨어지고, $f(x)$를 $@$로 나누었을 때의 나머지와 $@$로 나누었을 때의 나머지는 모두 $@$이다. 상수 $a$, $b$, $c$의 값을 구하고, 그 과정을 서술하시오.",
      args: [
        [1, -1, 2, -2],
        [2, 1, -1, 4],
        [-1, 1, 2, 1],
        [3, 1, 2, 5],
        [-2, -1, 1, -4],
      ],
      make(r, s, t, h) {
        const front = (r - s) * (r - t);
        const K = -front * (r - h);
        const F = X.minus(s).times(X.minus(t)).times(X.minus(h)).plus(K);
        const [a, b, c] = [2, 1, 0].map((e) => F.at("x", e).n);
        const two = chain([s, t]);
        return {
          branch: sign(K, "같은 나머지"),
          slots: [L(r), L(s), L(t), K],
          answer: `$a=${a}$, $b=${b}$, $c=${c}$`,
          steps: [
            [
              `$f(${s})=${K}$, $f(${t})=${K}$이므로 $f(x)${sgn(-K)}$는 $${L(s)}$와 $${L(t)}$를 모두 인수로 갖는다. $x^3$의 계수가 $1$이므로 $f(x)=${two}(x+k)${sgn(K)}$로 놓을 수 있다.`,
              `나머지를 뺀 식이 두 일차식을 인수로 가짐을 썼다.`,
              `세 함숫값으로 $a$, $b$, $c$의 연립방정식을 세워도 된다.`,
              `나머지를 빼지 않고 $f(x)$가 두 일차식으로 나누어떨어진다고 하였다.`,
            ],
            `$f(x)$가 $${L(r)}$로 나누어떨어지므로 $f(${r})=0$이다.`,
            [
              `$x=${r}$를 대입하면 $${front}(${r}+k)${sgn(K)}=0$이고, $${r}+k=${-K / front}$에서 $k=${-h}$이다.`,
              `$f(${r})=0$을 $k$에 대한 식으로 나타내었다.`,
              `전개한 식에 $x=${r}$를 대입해도 된다.`,
              `나머지로 더한 수를 빠뜨리고 대입하였다.`,
            ],
            [
              `따라서 $f(x)=${two}${lin(h)}${sgn(K)}=${F.tex}$이다.`,
              `구한 $k$의 값을 넣고 전개를 시작하였다.`,
              `두 일차식의 곱을 먼저 전개한 뒤 곱해도 된다.`,
              `전개한 뒤 나머지를 더하지 않았다.`,
            ],
            `계수를 비교하면 $a=${a}$, $b=${b}$, $c=${c}$이다.`,
          ],
        };
      },
      check([d, e, g, K]) {
        const f = E("x^3+ax^2+bx+c");
        const [r, s, t] = [d, e, g].map(root);
        const [a, b, c] = ints(
          [
            put(f, "x", r),
            minus(put(f, "x", s), E(K)),
            minus(put(f, "x", t), E(K)),
          ],
          ["a", "b", "c"],
        );
        const F = poly([1, a, b, c]);
        const [k] = identity(divide(minus(F, E(K)), zeros([s, t]))[0]);
        return res(
          `$a=${a}$, $b=${b}$, $c=${c}$`,
          [eq(`f(${s})`, int(K)), eq(`f(${t})`, int(K))],
          eq("k", k),
          eq("f(x)", F),
        );
      },
    }),
    /* ── 심화중 ── */
    spec({
      key: "which-remainder-is-possible",
      format: "객관식",
      difficulty: "심화중",
      title: "계수가 정수인 다항식의 가능한 나머지",
      ability: "reasoning",
      plan: "나머지를 뺀 식의 몫도 계수가 정수임을 써서 두 나머지의 차가 가질 약수를 찾는다.",
      why: "식을 알 수 없는 상태에서 계수가 정수라는 조건을 배수의 조건으로 옮겨야 한다.",
      concepts: [5, 1],
      pre: [VALUE, "m1-01-02-c1"],
      prompt:
        "계수가 모두 정수인 다항식 $f(x)$를 $@$로 나누었을 때의 나머지가 $@$이다. 다음 중 $f(x)$를 $@$로 나누었을 때의 나머지가 될 수 있는 것은?",
      args: [
        [2, 3, 7, 18, [12, -5, 9, 4]],
        [-1, 4, 5, -8, [0, 13, -5, 8]],
        [1, -2, 8, 12, [9, 2, 15, 20]],
        [-3, 6, 5, -10, [-20, -12, 0, 10]],
        [4, 1, -5, -26, [-31, -9, 5, 16]],
      ],
      make(a, A, b, out, others) {
        const d = b - a;
        const m = (out - A) / d;
        const size = Math.abs(d);
        return {
          branch: sign(d, "나누는 두 식이 0이 되는 값의 차"),
          slots: [L(a), A, L(b)],
          answer: `$${out}$`,
          steps: [
            `$f(x)${sgn(-A)}$는 $${L(a)}$로 나누어떨어진다. $x$의 계수가 $1$인 일차식으로 나누므로 몫 $Q(x)$의 계수도 모두 정수이고, $f(x)${sgn(-A)}=(${L(a)})Q(x)$이다.`,
            `$x=${b}$를 대입하면 $f(${b})${sgn(-A)}=${d}Q(${b})$이고 $Q(${b})$는 정수이므로 $f(${b})${sgn(-A)}$는 $${size}$의 배수이다. 보기 가운데 이 조건에 맞는 것은 $${out}$뿐이다.`,
            `실제로 $f(x)=${cf(m)}(${L(a)})${sgn(A)}$이면 계수가 모두 정수이고 $f(${a})=${A}$, $f(${b})=${out}$이다.`,
          ],
          wrong: others.map((o) => [
            o,
            `두 나머지의 차가 ${size}의 배수가 아니다.`,
          ]),
        };
      },
      check([c, A, d], _, choices) {
        const [a, b] = [root(c), root(d)];
        const hit = only(
          choices
            .map((t) => int(t.replace(/\$/g, "")))
            .filter((v) => (v - int(A)) % (b - a) === 0),
        );
        const m = (hit - int(A)) / (b - a);
        return res(
          hit,
          Math.abs(b - a),
          eq("f(x)", poly([m, int(A) - m * a])),
          eq(`f(${a})`, int(A)),
          eq(`f(${b})`, hit),
        );
      },
    }),
    spec({
      key: "shared-linear-factor",
      format: "객관식",
      difficulty: "심화중",
      title: "공통인 일차식 인수를 갖는 두 이차식",
      ability: "problem_solving",
      plan: "공통인수가 0이 되는 값에서 두 식을 빼어 그 값을 먼저 정한다.",
      why: "두 미지수가 든 두 식을 빼고 조건으로 한 경우를 버린 뒤 값을 이어 구해야 한다.",
      concepts: [2, 1],
      pre: [ZERO, "m3-02-02-c3", VALUE],
      prompt:
        "$a\\neq @$인 상수 $a$에 대하여 두 다항식 $f(x)=x^2+ax@$, $g(x)=x^2@x@a$가 $x-p$를 공통인 인수로 가질 때, $f(x)g(x)$를 $@$로 나누었을 때의 나머지는? (단, $p$는 상수이다.)",
      args: [
        [1, 3, 2, 1],
        [2, -5, 1, 3],
        [-1, 4, 1, 0],
        [-2, 3, 1, 4],
        [3, 2, 4, 2],
      ],
      make(v, w, t, under) {
        const a = -v - w;
        const [F, G] = [C(1, a, v * w), C(1, w, v * a)];
        const [f, g] = [value(F, t), value(G, t)];
        const out = f * g;
        const va = V("a").times(v);
        return {
          branch: sign(v, "공통인수가 0이 되는 값"),
          slots: [w, sgn(v * w), sgn(w), sgn(v), L(t)],
          answer: `$${out}$`,
          steps: [
            `$f(p)=0$, $g(p)=0$이므로 $p^2+ap${sgn(v * w)}=0$, $${P.coef([1, w, 0], "p").tex}${tail(va)}=0$이다. 두 식을 변끼리 빼면 $(a${sgn(-w)})p${tail(va.times(-1))}${sgn(v * w)}=0$, 즉 $(a${sgn(-w)})(p${sgn(-v)})=0$이다.`,
            `$a$는 $${w}$이 아니므로 $p=${v}$이다. $f(${v})=0$에서 $${v * v}${tail(va)}${sgn(v * w)}=0$이므로 $a=${a}$이다.`,
            `따라서 $f(x)=${F.tex}$, $g(x)=${G.tex}$이고 $f(${t})=${f}$, $g(${t})=${g}$이므로 구하는 나머지는 $f(${t})g(${t})=${out}$이다.`,
          ],
          wrong: split(
            out,
            [
              [f, "첫째 식의 나머지만 구했다."],
              [g, "둘째 식의 나머지만 구했다."],
              [f + g, "두 나머지를 곱하지 않고 더했다."],
              [-out, "곱의 부호를 잘못 정했다."],
              [out + 1, "두 함숫값의 곱을 잘못 계산했다."],
            ],
            under,
          ),
        };
      },
      check([w0, c, w1, v, d]) {
        const [f, g] = [E(`x^2+ax${c}`), E(`x^2${w1}x${v}a`)];
        const w = int(w0);
        // 두 식의 차가 0이 되는 p마다 f(p)=0인 a를 구한다. a=w인 경우는 조건에서 뺀다.
        const found = range(-60, 60).flatMap((k) => {
          if (!k) return [];
          const top = int(put(put(f, "x", k), "a", 0));
          if (top % k) return [];
          const a = -top / k;
          return a !== w && at(put(g, "a", a), "x", k) === 0 ? [{ k, a }] : [];
        });
        const { k, a } = only(found);
        need(w === int(w1));
        const t = root(d);
        const [F, G] = [put(f, "a", a), put(g, "a", a)];
        const [y, z] = [at(F, "x", t), at(G, "x", t)];
        return res(
          y * z,
          eq("p", k),
          eq("a", a),
          eq("f(x)", F),
          eq("g(x)", G),
          eq(`f(${t})`, y),
          eq(`g(${t})`, z),
        );
      },
    }),
    spec({
      key: "values-in-inverse-proportion",
      format: "단답형",
      difficulty: "심화중",
      title: "나머지와 대입한 값의 곱이 일정한 이차식",
      ability: "reasoning",
      plan: "x를 곱한 식에서 일정한 값을 뺀 삼차식을 세 인수의 곱으로 나타낸다.",
      why: "세 나머지의 규칙을 새 삼차식의 인수로 옮기고 남은 계수를 0의 대입으로 정해야 한다.",
      concepts: [2, 4],
      pre: [VALUE, EXPAND],
      prompt:
        "이차식 $f(x)$를 $@$, $@$, $@$로 나누었을 때의 나머지가 차례로 $@$, $@$, $@$일 때, $f(x)$를 $@$로 나누었을 때의 나머지를 구하시오.",
      args: [
        [12, [1, 2, 3], 4],
        [12, [1, 2, -1], 3],
        [24, [1, 3, 4], 2],
        [-6, [1, 2, 3], 5],
        [12, [-1, 3, 4], 2],
      ],
      make(m, rs, v) {
        const all = mult(rs);
        const a = m / all;
        const t = a * mult(rs.map((r) => v - r));
        const out = (m + t) / v;
        const G = `xf(x)${sgn(-m)}`;
        const body = chain(rs);
        return {
          branch: sign(a, "인수의 곱에 곱한 수"),
          slots: [...rs.map(L), ...rs.map((r) => m / r), L(v)],
          answer: `$${out}$`,
          steps: [
            `$x$의 값 ${list(rs)}과 그때의 나머지를 각각 곱하면 모두 $${m}$이다. 따라서 $${G}$는 $${L(rs[0])}$, $${L(rs[1])}$, $${L(rs[2])}$를 모두 인수로 갖는다.`,
            `$f(x)$가 이차식이므로 $${G}$는 삼차식이고 $${G}=a${body}$로 놓을 수 있다. $x=0$을 대입하면 $${-m}=${V("a").times(-all).tex}$이므로 $a=${a}$이다.`,
            `$x=${v}$를 대입하면 $${v}f(${v})${sgn(-m)}=${t}$이므로 $${v}f(${v})=${m + t}$이고, 구하는 나머지는 $f(${v})=${out}$이다.`,
          ],
        };
      },
      check([a, b, c, u, v, w, d]) {
        const rs = [a, b, c].map(root);
        const vs = [u, v, w].map((t) => int(t));
        const m = rs[0] * vs[0];
        need(rs.every((r, i) => r * vs[i] === m));
        const [x2, x1, x0] = ints(
          rs.map((r, i) => minus(put(E("ax^2+bx+c"), "x", r), n(vs[i]))),
          ["a", "b", "c"],
        );
        need(x2 !== 0);
        const t = root(d);
        const out = at(poly([x2, x1, x0]), "x", t);
        return res(
          out,
          m,
          eq("a", x2),
          eq(`${t}f(${t})`, t * out),
          eq(`f(${t})`, out),
        );
      },
    }),
    spec({
      key: "divisor-uses-its-own-value",
      format: "단답형",
      difficulty: "심화중",
      title: "나머지가 나누는 식에 다시 쓰이는 이차식",
      ability: "reasoning",
      plan: "자신의 상수항을 대입한 조건을 곱이 0인 식으로 고쳐 두 경우로 나눈다.",
      why: "나머지가 나누는 식의 문자로 다시 쓰인 조건을 풀어 두 식을 모두 찾아야 한다.",
      concepts: [1, 4],
      pre: [ZERO, "m3-02-02-c3", VALUE],
      prompt:
        "$x^2$의 계수가 $1$인 이차식 $f(x)$를 $x$로 나누었을 때의 나머지를 $b$라 하면, $f(x)$를 $x-b$로 나누었을 때의 나머지도 $b$이다. $f(x)$를 $@$로 나누었을 때의 나머지가 $@$일 때, 가능한 모든 $f(@)$의 값의 합을 구하시오.",
      args: [
        [2, 10, 3],
        [-1, 3, 2],
        [3, 3, 4],
        [-2, 10, 1],
        [2, -4, -1],
      ],
      make(s, R, v) {
        const a = (R - s * s) / s;
        const b = (R - s * s) / (1 - s);
        const [F, G] = [C(1, a, 0), C(1, -b, b)];
        const [f, g] = [value(F, v), value(G, v)];
        return {
          branch: sign(s, "나머지가 주어진 값"),
          slots: [L(s), R, v],
          answer: `$${f + g}$`,
          steps: [
            `$f(0)=b$이므로 $f(x)=x^2+ax+b$로 놓으면 $f(b)=b$에서 $b^2+ab+b=b$이고 $b(a+b)=0$이다. 따라서 $b=0$ 또는 $a=-b$이다.`,
            `$b=0$이면 $f(x)=x^2+ax$이고 $f(${s})=${
              V("a")
                .times(s)
                .plus(s * s).tex
            }=${R}$이므로 $a=${a}$, 즉 $f(x)=${F.tex}$이다. $a=-b$이면 $f(x)=x^2-bx+b$이고 $f(${s})=${
              V("b")
                .times(1 - s)
                .plus(s * s).tex
            }=${R}$이므로 $b=${b}$, 즉 $f(x)=${G.tex}$이다.`,
            `두 식에서 $f(${v})$의 값은 차례로 $${f}$, $${g}$이므로 구하는 합은 $${f + g}$이다.`,
          ],
        };
      },
      check([d, R, v]) {
        const s = root(d);
        const found = range(-60, 60).flatMap((b) => {
          const rest = int(R) - s * s - b;
          if (rest % s) return [];
          const f = poly([1, rest / s, b]);
          return at(f, "x", b) === b ? [f] : [];
        });
        need(found.length === 2);
        const zero = found.findIndex((f) => at(f, "x", 0) === 0);
        need(zero >= 0);
        const vs = found.map((f) => at(f, "x", int(v)));
        return res(vs[0] + vs[1], ...found.map((f) => eq("f(x)", f)), ...vs);
      },
    }),
    spec({
      key: "remainders-swap-the-numbers",
      format: "서술형",
      difficulty: "심화중",
      title: "두 수를 서로 바꾸는 나머지",
      ability: "reasoning",
      plan: "두 조건을 빼어 두 수의 합을 구하고 한 식으로 줄여 푼다.",
      why: "두 문자가 엇갈린 두 식에서 같은 꼴을 찾아 없애고 크기 조건으로 답을 가려야 한다.",
      concepts: [1],
      pre: ["m3-02-02-c6", ZERO, QUADRATIC],
      prompt:
        "두 실수 $a$, $b$에 대하여 $a<b$이다. 다항식 $f(x)=x^2@x@$를 $x-a$로 나누었을 때의 나머지가 $b$이고, $x-b$로 나누었을 때의 나머지가 $a$일 때, $a$, $b$의 값을 구하고, 그 과정을 서술하시오.",
      args: [
        [-3, 1],
        [1, 4],
        [-2, 5],
        [-4, -1],
        [2, 3],
      ],
      make(a, b) {
        const S = a + b;
        const m = -S - 1;
        const c = a * b - m - 1;
        const at2 = (l: string) => P.coef([1, m, c], l).tex;
        const B = V("a").times(-1).plus(S).tex;
        return {
          branch: a * b > 0 ? "두 수의 부호가 같음" : "두 수의 부호가 다름",
          slots: [sgn(m), sgn(c)],
          answer: `$a=${a}$, $b=${b}$`,
          steps: [
            [
              `나머지의 조건에서 $f(a)=b$, $f(b)=a$이므로 $${at2("a")}=b$, $${at2("b")}=a$이다.`,
              `두 나머지를 함숫값의 식으로 나타내었다.`,
              `$f(x)+x$가 두 값에서 같은 값을 가짐을 이용해도 된다.`,
              `$f(a)=a$, $f(b)=b$로 잘못 나타내었다.`,
            ],
            [
              `두 식을 변끼리 빼면 $(a-b)(a+b${sgn(m)})=-(a-b)$이고, $a$와 $b$는 서로 다르므로 양변을 $a-b$로 나누면 $a+b${sgn(m)}=-1$이다. 따라서 $a+b=${S}$이다.`,
              `두 식을 빼고 좌변을 인수분해하였다.`,
              `우변을 이항하여 공통인수 $a-b$로 묶어도 된다.`,
              `우변의 $b-a$를 $a-b$로 보아 부호를 놓쳤다.`,
            ],
            [
              `$b=${B}$를 첫째 식에 대입하면 $${at2("a")}=${B}$이고, 정리하면 $${P.coef([1, m + 1, c - S], "a").tex}=0$이다. 인수분해하면 $${lin(a, "a")}${lin(b, "a")}=0$이므로 $a=${a}$ 또는 $a=${b}$이다.`,
              `$b$를 없애 $a$에 대한 이차방정식을 세웠다.`,
              `두 식을 변끼리 더하여 $ab$의 값을 구한 뒤 풀어도 된다.`,
              `대입한 뒤 우변의 $a$를 이항하지 않았다.`,
            ],
            `$a=${a}$이면 $b=${b}$이고, $a=${b}$이면 $b=${a}$이다.`,
            `$a<b$이므로 $a=${a}$, $b=${b}$이다.`,
          ],
        };
      },
      check([m, c]) {
        const f = E(`x^2${m}x${c}`);
        const rows = range(-60, 60).flatMap((a) => {
          const b = at(f, "x", a);
          return a < b && at(f, "x", b) === a ? [{ a, b }] : [];
        });
        const { a, b } = only(rows);
        const g = plus(put(f, "x", E("a")), E(`a-(${a + b})`));
        return res(
          `$a=${a}$, $b=${b}$`,
          [put(f, "x", E("a")), put(f, "x", E("b"))],
          eq("a+b", a + b),
          [g, eq("a", a)],
        );
      },
    }),
    spec({
      key: "least-sum-of-remainders",
      format: "서술형",
      difficulty: "심화중",
      title: "두 나머지의 합의 최솟값",
      ability: "problem_solving",
      plan: "두 나머지를 한 문자의 식으로 나타내어 더하고 완전제곱식으로 고친다.",
      why: "나머지를 문자의 이차식으로 다시 보고 이차함수의 최솟값과 이어야 한다.",
      concepts: [1],
      pre: [PUT, "m3-04-03-c5", "m3-02-02-c5"],
      prompt:
        "다항식 $f(x)=x^2@x@$를 $x-k$로 나누었을 때의 나머지와 $x-k@$로 나누었을 때의 나머지의 합을 $S$라 하자. $S$가 최소가 되는 실수 $k$의 값과 $S$의 최솟값을 구하고, 그 과정을 서술하시오.",
      args: [
        [-4, 7, 2],
        [2, -1, 4],
        [-6, 3, -2],
        [1, 5, 3],
        [-3, 4, -1],
      ],
      make(b, c, h) {
        const K = V("k");
        const f = (t: P) => t.pow(2).plus(t.times(b)).plus(c);
        const [A, B] = [f(K), f(K.plus(h))];
        const S = A.plus(B);
        const k = -(h + b) / 2;
        const low = S.put("k", k).n;
        const H = K.plus(h).tex;
        return {
          branch: sign(h, "두 일차식이 0이 되는 값의 차"),
          slots: [sgn(b), sgn(c), sgn(-h)],
          answer: `$k=${k}$, 최솟값 $${low}$`,
          steps: [
            [
              `두 나머지는 각각 $f(k)$, $f(${H})$와 같고, $f(k)=${A.tex}$이다.`,
              `두 나머지를 $k$에 대한 함숫값으로 나타내었다.`,
              `조립제법으로 두 나머지를 $k$의 식으로 구해도 된다.`,
              `둘째 나머지를 $f(${K.minus(h).tex})$로 나타내었다.`,
            ],
            `$x=${H}$를 대입하면 $f(${H})=(${H})^2${sgn(b)}(${H})${sgn(c)}=${B.tex}$이다.`,
            [
              `두 식을 더하면 $S=${S.tex}$이다.`,
              `두 나머지의 합을 $k$의 이차식으로 정리하기 시작하였다.`,
              `$f(x)$를 완전제곱식으로 고친 뒤 더해도 된다.`,
              `둘째 나머지를 전개할 때 일차항을 빠뜨렸다.`,
            ],
            [
              `완전제곱식으로 고치면 $S=2${lin(k, "k")}^2${sgn(low)}$이다.`,
              `$k^2$의 계수로 묶어 완전제곱식을 만들었다.`,
              `두 일차식이 $0$이 되는 값의 가운데가 축임을 이용해도 된다.`,
              `괄호 밖으로 나올 때 $2$를 곱하지 않았다.`,
            ],
            `$${lin(k, "k")}^2$은 $0$ 이상이므로 $S$는 $k=${k}$일 때 최소이고, 최솟값은 $${low}$이다.`,
          ],
        };
      },
      check([b, c, e]) {
        const f = E(`x^2${b}x${c}`);
        const other = E(`k-(0${e})`);
        const [A, B] = [put(f, "x", E("k")), put(f, "x", other)];
        const S = plus(A, B);
        const [u, v] = [int(coef(S, "k", 2)), int(coef(S, "k", 1))];
        need(u > 0);
        const k = int(n(-v, 2 * u));
        const low = at(S, "k", k);
        return res(
          `$k=${k}$, 최솟값 $${low}$`,
          A,
          eq("S", S),
          eq("S", plus(scale(power(E(`k-(${k})`), 2), u), n(low))),
        );
      },
    }),
    /* ── 심화상 ── */
    spec({
      key: "candidates-for-an-integer-factor",
      format: "객관식",
      difficulty: "심화상",
      title: "두 나머지가 허락하는 정수 인수",
      ability: "reasoning",
      plan: "인수로 나눈 몫의 계수가 정수임을 써서 두 약수 조건을 얻고 거꾸로 식을 만든다.",
      why: "필요한 조건으로 후보를 줄인 뒤 후보마다 실제 다항식이 있음을 보여야 한다.",
      concepts: [5, 2],
      pre: [DIVISORS, VALUE],
      prompt:
        "계수가 모두 정수인 다항식 $f(x)$를 $@$로 나누었을 때의 나머지가 $@$이고, $@$로 나누었을 때의 나머지가 $@$이다. 정수 $n$에 대하여 $x-n$이 $f(x)$의 인수일 때, 가능한 $n$의 개수는?",
      args: [
        [-1, 12, -4, 3],
        [0, 10, 9, 1],
        [1, 10, -12, 2],
        [2, 20, 12, 4],
        [-2, -10, 4, 0],
      ],
      make(a, A, B, under) {
        const b = a + 1;
        const size = Math.abs(A);
        const all = Array.from({ length: 2 * size + 1 }, (_, i) => i - size)
          .filter((d) => d && A % d === 0)
          .map((d) => a + d);
        const good = all.filter((v) => v !== b && B % (v - b) === 0);
        const out = good.length;
        const N = (v: number) => P.coef([1, -v], "n").tex;
        return {
          branch: sign(A * B, "두 나머지의 곱"),
          slots: [L(a), A, L(b), B],
          answer: `$${out}$`,
          steps: [
            `$f(x)$를 $x-n$으로 나눈 몫 $Q(x)$의 계수도 모두 정수이고 $f(x)=(x-n)Q(x)$이다. $f(${a})=${A}$, $f(${b})=${B}$이므로 $${N(a)}$은 $${A}$의 약수이고 $${N(b)}$은 $${B}$의 약수이다. 이때 약수는 음수인 것도 생각한다.`,
            `첫째 조건을 만족시키는 $n$의 값은 ${list(all)}이고, 이 가운데 $${N(b)}$이 $${B}$의 약수인 것은 ${list(good)}이다.`,
            `거꾸로 이 값마다 $f(${a})$와 $f(${b})$를 만드는 정수 $Q(${a})$와 $Q(${b})$가 정해지고, $Q(${b})-Q(${a})=d$라 할 때 $Q(x)=d${lin(a)}+Q(${a})$로 놓으면 계수가 모두 정수인 $f(x)$를 얻는다. 따라서 가능한 $n$의 개수는 $${out}$이다.`,
          ],
          wrong: split(
            out,
            [
              [
                good.filter((v) => v > a).length,
                "약수 가운데 양수인 것만 생각했다.",
              ],
              [all.length, "첫째 나머지의 조건만 썼다."],
              [out - 1, "조건에 맞는 값을 하나 빠뜨렸다."],
              [out + 1, "둘째 조건에 맞지 않는 값을 하나 더 세었다."],
              [out + 2, "두 약수 조건을 따로 세었다."],
            ],
            under,
          ),
        };
      },
      check([c, A, d, B]) {
        const [a, b] = [root(c), root(d)];
        need(b - a === 1);
        const good = range(a - 80, a + 80).filter((v) => {
          if (v === a || v === b) return false;
          const [y, z] = [int(A) / (a - v), int(B) / (b - v)];
          if (!Number.isInteger(y) || !Number.isInteger(z)) return false;
          const Q = plus(scale(poly([1, -a]), z - y), n(y));
          const f = times(poly([1, -v]), Q);
          return at(f, "x", a) === int(A) && at(f, "x", b) === int(B);
        });
        return res(
          good.length,
          eq(`f(${a})`, int(A)),
          eq(`f(${b})`, int(B)),
          ...good,
        );
      },
    }),
    spec({
      key: "split-four-factors",
      format: "객관식",
      difficulty: "심화상",
      title: "네 인수를 두 이차식에 나누는 방법",
      ability: "problem_solving",
      plan: "곱의 식을 네 인수로 정한 뒤 상수항의 차로 나누는 방법을 가린다.",
      why: "곱의 조건만으로 정해지지 않는 두 식을 모든 나눔을 살펴 하나로 가려야 한다.",
      concepts: [2, 4],
      pre: [VALUE, EXPAND, ZERO],
      prompt:
        "$x^2$의 계수가 모두 $1$인 두 이차식 $f(x)$, $g(x)$에 대하여 $f(x)g(x)$는 $@$, $@$, $@$, $@$로 각각 나누어떨어진다. $f(x)-g(x)$를 $x$로 나누었을 때의 나머지가 $@$일 때, $f(@)$의 값은?",
      args: [
        [[1, 2, 3, 5], [2, 5], 1, 2],
        [[-2, 1, 2, 3], [1, 3], 4, 0],
        [[-1, 2, 3, 4], [3, 4], 1, 3],
        [[-3, -1, 1, 4], [-1, 1], 3, 4],
        [[1, 2, 4, 5], [1, 4], 3, 1],
      ],
      make(rs, mine, v, under) {
        const rest = rs.filter((r) => !mine.includes(r));
        const [m, w] = [mult(mine), mult(rest)];
        const at2 = (s: readonly number[]) => mult(s.map((r) => v - r));
        const out = at2(mine);
        const splits = [1, 2, 3].map((i) => {
          const one = rs[0] * rs[i];
          const two = mult(rs) / one;
          return [one, two, Math.abs(one - two)];
        });
        return {
          branch: sign(m - w, "상수항의 차"),
          slots: [...rs.map(L), m - w, v],
          answer: `$${out}$`,
          steps: [
            `네 일차식은 서로 다르고 $f(x)g(x)$는 $x^4$의 계수가 $1$인 사차식이므로 $f(x)g(x)=${chain(rs)}$이다. 따라서 $f(x)$와 $g(x)$는 네 일차식을 둘씩 나누어 곱한 식이다.`,
            `$f(0)-g(0)=${m - w}$이고 $f(0)$, $g(0)$은 네 수 ${list(rs)}를 둘씩 나누어 곱한 값이다. 두 곱은 ${splits.map(([a, b, d]) => `$${a}$과 $${b}$(차 $${d}$)`).join(", ")}이므로 조건에 맞는 것은 $f(0)=${m}$, $g(0)=${w}$뿐이다.`,
            `따라서 $f(x)=${chain(mine)}$이고 $f(${v})=${out}$이다.`,
          ],
          wrong: split(
            out,
            [
              [at2(rest), "두 이차식을 서로 바꾸어 보았다."],
              [m, "상수항의 값을 답했다."],
              [-out, "인수의 값의 부호를 잘못 보았다."],
              [at2(rest) * out, "두 식의 곱의 값을 구했다."],
              [out + 1, "인수의 값의 곱을 잘못 계산했다."],
            ],
            under,
          ),
        };
      },
      check([a, b, c, d, gap, v]) {
        const rs = [a, b, c, d].map(root);
        need(new Set(rs).size === 4);
        const pairs = rs.flatMap((r, i) =>
          rs.slice(i + 1).map((s) => {
            const other = rs.filter((t) => t !== r && t !== s);
            return { f: zeros([r, s]), g: zeros(other) };
          }),
        );
        const { f, g } = only(
          pairs.filter(
            ({ f: s, g: t }) => at(minus(s, t), "x", 0) === int(gap),
          ),
        );
        const out = at(f, "x", int(v));
        return res(
          out,
          eq("f(x)g(x)", times(f, g)),
          eq("f(0)", at(f, "x", 0)),
          eq("g(0)", at(g, "x", 0)),
          eq("f(x)", f),
          eq(`f(${int(v)})`, out),
        );
      },
    }),
    spec({
      key: "factors-hidden-in-a-shift-rule",
      format: "단답형",
      difficulty: "심화상",
      title: "한 칸 옮긴 식과의 관계에 숨은 인수",
      ability: "reasoning",
      plan: "한쪽이 0이 되는 값과 그 사이의 값을 차례로 대입하여 세 인수를 찾는다.",
      why: "대입할 값을 스스로 정하고 앞에서 얻은 값을 다음 대입에 이어 써야 한다.",
      concepts: [2, 4],
      pre: [VALUE, PUT, EXPAND],
      prompt:
        "삼차식 $f(x)$가 모든 실수 $x$에 대하여 $(@)f(x-1)=(@)f(x)$를 만족시키고, $f(x)$를 $@$로 나누었을 때의 나머지가 $@$이다. $f(x)$를 $@$로 나누었을 때의 나머지를 구하시오.",
      args: [
        [1, 2, 4, 0],
        [-1, 1, 2, 5],
        [2, -1, 1, 6],
        [-2, 3, 1, 2],
        [-4, -2, -1, 0],
      ],
      make(s, c, u, v) {
        const rs = [s, s + 1, s + 2];
        const front = mult(rs.map((r) => u - r));
        const [R, out] = [c * front, c * mult(rs.map((r) => v - r))];
        return {
          branch: sign(c, "삼차항의 계수"),
          slots: [L(s), L(s + 3), L(u), R, L(v)],
          answer: `$${out}$`,
          steps: [
            `$x=${s}$를 대입하면 $0=-3f(${s})$이므로 $f(${s})=0$이다. $x=${s + 3}$을 대입하면 $3f(${s + 2})=0$이므로 $f(${s + 2})=0$이다. 또 $x=${s + 1}$을 대입하면 $f(${s})=-2f(${s + 1})$이므로 $f(${s + 1})=0$이다.`,
            `따라서 삼차식 $f(x)$는 서로 다른 세 일차식을 인수로 갖고, $f(x)=a${chain(rs)}$로 놓을 수 있다. $f(${u})=${V("a").times(front).tex}=${R}$이므로 $a=${c}$이다.`,
            `$f(x)=${cf(c)}${chain(rs)}$은 주어진 등식을 항상 만족시키고, 구하는 나머지는 $f(${v})=${out}$이다.`,
          ],
        };
      },
      check([a, b, d, R, e]) {
        const f = E("ax^3+bx^2+cx+d");
        const rule = minus(times(E(a), put(f, "x", E("x-1"))), times(E(b), f));
        const cs = ints(
          [...cells(rule, ["x"]), minus(put(f, "x", root(d)), E(R))],
          ["a", "b", "c", "d"],
        );
        need(cs[0] !== 0);
        const F = poly(cs);
        const out = at(F, "x", root(e));
        const s = root(a);
        return res(
          out,
          ...[s, s + 1, s + 2].map((r) => {
            need(at(F, "x", r) === 0);
            return eq(`f(${r})`, 0);
          }),
          eq("f(x)", F),
          eq(`f(${root(d)})`, int(R)),
          eq(`f(${root(e)})`, out),
        );
      },
    }),
    spec({
      key: "coefficients-from-two-remainders",
      format: "단답형",
      difficulty: "심화상",
      title: "두 나머지만으로 되찾는 다항식",
      ability: "reasoning",
      plan: "계수의 합으로 각 계수의 크기를 묶고 큰 수를 거듭 나누어 계수를 읽는다.",
      why: "차수도 모르는 다항식이 두 값만으로 정해지는 까닭을 나눗셈의 나머지에서 찾아야 한다.",
      concepts: [1, 5],
      pre: [VALUE, "m1-01-05-c4"],
      prompt:
        "계수가 모두 $0$ 이상의 정수인 다항식 $f(x)$를 $x-1$로 나누었을 때의 나머지가 $@$이고, $@$로 나누었을 때의 나머지가 $@$이다. $f(x)$를 $@$로 나누었을 때의 나머지를 구하시오.",
      args: [
        [[2, 0, 3, 1], 7, 2],
        [[1, 2, 0, 4], 8, -1],
        [[3, 1, 2], 10, -2],
        [[1, 0, 4, 2], 9, 2],
        [[2, 3, 0, 1], 7, -2],
      ],
      make(cs, B, v) {
        const F = C(...cs);
        const s = value(F, 1);
        const N = value(F, B);
        const rows: string[] = [];
        for (let m = N; m >= B; m = Math.floor(m / B))
          rows.push(
            `$${m}=${B}\\times ${Math.floor(m / B)}${m % B ? `+${m % B}` : "+0"}$`,
          );
        const out = value(F, v);
        return {
          branch: sign(v, "마지막에 대입하는 값"),
          slots: [s, L(B), N, L(v)],
          answer: `$${out}$`,
          steps: [
            `$f(1)=${s}$은 모든 계수의 합이고 계수는 $0$ 이상이므로 각 계수는 $${s}$ 이하이다. 따라서 모든 계수는 $${B}$보다 작다.`,
            `$f(${B})=${N}$에서 상수항이 아닌 항의 값은 모두 $${B}$의 배수이므로 상수항은 $${N}$을 $${B}$로 나눈 나머지이다. 그 몫을 다시 $${B}$로 나누면 나머지는 $x$의 계수이고, 이 과정을 되풀이하면 계수가 차례로 하나씩 정해진다.`,
            `${rows.join(", ")}이므로 $f(x)=${F.tex}$이고, 계수의 합도 $${s}$이다. 따라서 구하는 나머지는 $f(${v})=${run(cs, v)}$이다.`,
          ],
        };
      },
      check([s, d, N, e]) {
        const B = root(d);
        need(int(s) < B);
        const cs: number[] = [];
        for (let m = int(N); m > 0; m = Math.floor(m / B)) cs.unshift(m % B);
        need(cs.reduce((a, b) => a + b, 0) === int(s));
        const f = poly(cs);
        const out = at(f, "x", root(e));
        return res(
          out,
          eq("f(1)", int(s)),
          eq(`f(${B})`, int(N)),
          eq("f(x)", f),
          eq(`f(${root(e)})`, out),
        );
      },
    }),
    spec({
      key: "even-remainders-from-two-remainders",
      format: "서술형",
      difficulty: "심화상",
      title: "두 나머지가 정하는 모든 나머지의 홀짝",
      ability: "reasoning",
      plan: "나눗셈의 식에 자연수를 대입하여 두 나머지의 차가 어떤 수의 배수인지 밝히고 홀짝을 나눈다.",
      why: "식을 모르는 채로 모든 자연수에서의 나머지를 두 경우로 나누어 빠짐없이 판단하고 그 까닭을 보여야 한다.",
      concepts: [5, 1],
      pre: [VALUE, "m1-01-02-c1"],
      prompt:
        "계수가 모두 정수인 다항식 $f(x)$를 $@$로 나누었을 때의 나머지가 $@$이고, $@$로 나누었을 때의 나머지가 $@$이다. $@$ 이하의 자연수 $n$ 가운데 $f(x)$를 $x-n$으로 나누었을 때의 나머지가 짝수인 $n$의 개수를 구하고, 그 까닭을 서술하시오.",
      args: [
        [1, 3, 2, 5, 20],
        [-1, 7, 2, 4, 25],
        [3, -4, 6, 5, 31],
        [-2, 8, 3, -2, 18],
        [1, 6, 4, -9, 15],
      ],
      make(a, A, b, B, N) {
        const even = (v: number) => v % 2 === 0;
        const name = (v: number) => (even(v) ? "짝수" : "홀수");
        const hit = [a, b].filter((_, i) => even([A, B][i]));
        const count = (v: number) =>
          even(v) ? Math.floor(N / 2) : Math.ceil(N / 2);
        const out = hit.reduce((s, v) => s + count(v), 0);
        const gap = (k: number) => V("n").minus(k).tex;
        const parity = (k: number, K: number) =>
          `$n$이 ${name(k)}이면 $${gap(k)}$의 값은 짝수이고, 짝수에 정수를 곱한 수도 짝수이다. 따라서 $f(n)$과 $${K}$의 차가 짝수이므로 $f(n)$은 ${name(K)}이다.`;
        const slope = (B - A) / (b - a);
        return {
          branch: [
            "두 나머지가 모두 홀수",
            "두 나머지 가운데 하나만 짝수",
            "두 나머지가 모두 짝수",
          ][hit.length],
          slots: [L(a), A, L(b), B, N],
          answer: `$${out}$`,
          steps: [
            [
              `$f(x)$를 $x-n$으로 나눈 나머지는 $f(n)$이다. $f(x)$를 $${L(a)}$로 나눈 몫을 $Q(x)$라 하면 $x$의 계수가 $1$인 식으로 나누므로 $Q(x)$의 계수도 모두 정수이다. $f(x)=(${L(a)})Q(x)${sgn(A)}$에 $x=n$을 대입하면 $f(n)${sgn(-A)}=(${gap(a)})Q(n)$이고 $Q(n)$은 정수이다.`,
              `구하는 나머지가 $f(n)$임을 쓰고 나눗셈의 식에 $n$을 대입하였다.`,
              `계수가 정수인 다항식에서 두 함숫값의 차가 대입한 두 수의 차의 배수임을 이용해도 된다.`,
              `몫의 계수가 정수인 까닭을 쓰지 않았다.`,
            ],
            [
              parity(a, A),
              `$n$이 ${name(a)}일 때 나머지의 홀짝을 바르게 답하였다.`,
              `$n=${a}+2k$로 놓고 $f(n)$과 $f(${a})$의 차를 살펴도 된다.`,
              `몇 개의 $n$만 확인하고 모든 ${name(a)}에 대하여 성립한다고 하였다.`,
            ],
            [
              `같은 방법으로 $${L(b)}$로 나눈 몫을 $P(x)$라 하면 $f(n)${sgn(-B)}=(${gap(b)})P(n)$이다. ${parity(b, B)}`,
              `$n$이 ${name(b)}일 때 나머지의 홀짝을 바르게 답하였다.`,
              `$n=${b}+2k$로 놓고 $f(n)$과 $f(${b})$의 차를 살펴도 된다.`,
              `두 나머지 가운데 하나만 써서 모든 $n$을 판단하였다.`,
            ],
            [
              `자연수 $n$은 홀수이거나 짝수이므로 모든 경우를 살폈다. $${N}$ 이하의 자연수 가운데 ` +
                [
                  `나머지가 짝수인 $n$은 없으므로 구하는 개수는 $0$이다.`,
                  `나머지가 짝수인 것은 $n$이 ${hit.map(name).join("")}일 때뿐이므로 구하는 개수는 $${out}$이다.`,
                  `어떤 $n$을 택하여도 나머지가 짝수이므로 구하는 개수는 $${out}$이다.`,
                ][hit.length],
              `두 경우의 판단을 모아 조건에 맞는 $n$이 어떤 수인지 밝혔다.`,
              `조건에 맞는 $n$을 작은 수부터 차례로 나열하여 세어도 된다.`,
              `홀수의 개수와 짝수의 개수를 서로 바꾸어 세었다.`,
            ],
            `조건에 맞는 다항식은 실제로 있다. 예를 들어 $f(x)=${C(slope, A - slope * a).tex}$를 $${L(a)}$와 $${L(b)}$로 나눈 나머지는 각각 $${A}$, $${B}$이다.`,
          ],
        };
      },
      check([c, A, d, B, N]) {
        const [a, b] = [root(c), root(d)];
        const [y, z, m] = [int(A), int(B), int(N)];
        need(Math.abs((b - a) % 2) === 1);
        need((z - y) % (b - a) === 0);
        // 조건에 맞는 식 여럿을 실제로 만들어 모든 자연수를 대입한다.
        const base = plus(scale(poly([1, -a]), (z - y) / (b - a)), n(y));
        const both = zeros([a, b]);
        const counts = [n(0), n(1), poly([2, -3]), poly([1, 1, 5])].map((T) => {
          const f = plus(base, times(both, T));
          return range(1, m).filter((v) => at(f, "x", v) % 2 === 0).length;
        });
        const count = only([...new Set(counts)]);
        return res(
          count,
          [E(`(n-(${a}))Q(n)`), E(`f(n)-(${y})`)],
          y,
          [E(`(n-(${b}))P(n)`), E(`f(n)-(${z})`)],
          [m, count],
        );
      },
    }),
    spec({
      key: "largest-of-three-remainders",
      format: "서술형",
      difficulty: "심화상",
      title: "세 나머지의 절댓값을 가장 작게 하는 이차식",
      ability: "reasoning",
      plan: "세 나머지에서 계수를 모두 없앤 관계를 찾아 범위를 정하고 등호가 되는 식을 만든다.",
      why: "모르는 계수를 없애는 조합을 스스로 찾고 최솟값이 실제로 됨까지 보여야 한다.",
      concepts: [1, 4],
      pre: ["m2-02-02-c1", PUT, EXPAND],
      prompt:
        "$x^2$의 계수가 $@$인 이차식 $f(x)$를 $@$, $@$, $@$로 나누었을 때의 나머지의 절댓값이 모두 $M$ 이하이다. $M$의 최솟값과 그때의 $f(x)$를 구하고, 그 과정을 서술하시오.",
      args: [
        [1, 0, 2],
        [2, 1, 1],
        [1, 3, 2],
        [4, 0, 1],
        [2, -1, 2],
      ],
      make(k, c, d) {
        const [u, w] = [c - d, c + d];
        const M = (k * d * d) / 2;
        const F = X.minus(u).times(X.minus(w)).times(k).plus(M);
        const G = X.pow(2).times(k).tex;
        const sub = (v: number) =>
          `${k * v * v ? k * v * v : ""}${v ? (k * v * v ? tail(V("a").times(v)) : V("a").times(v).tex) : ""}${v ? "+" : ""}b`;
        return {
          branch: c ? "가운데 값이 0이 아님" : "가운데 값이 0",
          slots: [k, L(u), L(c), L(w)],
          answer: `$M=${M}$, $f(x)=${F.tex}$`,
          steps: [
            [
              `$f(x)=${G}+ax+b$로 놓으면 세 나머지는 $f(${u})=${sub(u)}$, $f(${c})=${sub(c)}$, $f(${w})=${sub(w)}$이다.`,
              `세 나머지를 함숫값으로 나타내었다.`,
              `가운데 값을 기준으로 식을 고쳐 쓴 뒤 나타내도 된다.`,
              `이차항의 계수를 문자로 두어 조건을 쓰지 않았다.`,
            ],
            [
              `$a$와 $b$를 모두 없애면 $f(${u})-2f(${c})+f(${w})=${2 * k * d * d}$이다.`,
              `두 문자를 없애도록 세 식을 묶으려고 하였다.`,
              `$f(${u})+f(${w})$와 $2f(${c})$를 견주어도 된다.`,
              `가운데 나머지를 한 번만 빼어 문자가 남았다.`,
            ],
            [
              `$f(${u})\\leq M$, $f(${w})\\leq M$이고 $f(${c})\\geq -M$이므로 $${2 * k * d * d}\\leq M+2M+M=4M$이다. 따라서 $M\\geq ${M}$이다.`,
              `세 나머지의 범위를 부등식으로 나타내었다.`,
              `세 나머지의 절댓값이 모두 $${M}$보다 작다고 가정하여 모순을 보여도 된다.`,
              `$-2f(${c})$의 가장 큰 값을 $-2M$으로 보았다.`,
            ],
            `$M=${M}$이려면 $f(${u})=${M}$, $f(${w})=${M}$, $f(${c})=${-M}$이어야 한다. 이때 $f(x)-${M}$은 $${L(u)}$와 $${L(w)}$를 인수로 가지므로 $f(x)=${cf(k)}${chain([u, w])}+${M}=${F.tex}$이다.`,
            `이 식은 $f(${c})=${-M}$도 만족시킨다. 따라서 구하는 값은 $M=${M}$이고 $f(x)=${F.tex}$이다.`,
          ],
        };
      },
      check([k, a, b, c]) {
        const [u, m, w] = [a, b, c].map(root);
        need(w - m === m - u && w > m);
        const g = plus(scale(E("x^2"), int(k)), E("ax+b"));
        const gap = int(
          total(put(g, "x", u), scale(put(g, "x", m), -2), put(g, "x", w)),
        );
        const M = int(n(gap, 4));
        const [y, z] = ints(
          [minus(put(g, "x", u), n(M)), minus(put(g, "x", w), n(M))],
          ["a", "b"],
        );
        const f = poly([int(k), y, z]);
        need(at(f, "x", m) === -M);
        return res(
          `$M=${M}$, $f(x)=${show(f).slice(1, -1)}$`,
          [u, m, w].map((r) => eq(`f(${r})`, put(g, "x", r))),
          gap,
          M,
        );
      },
    }),
  ],
};
