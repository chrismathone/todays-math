/** HC10105 다항식의 나눗셈(1) */
import {
  E,
  coef,
  degree,
  divide,
  eq,
  identity,
  int,
  minus,
  n,
  need,
  plus,
  power,
  product,
  put,
  range,
  res,
  same,
  scale,
  solve,
  times,
  x,
  type Sum,
} from "../check";
import { P, p, sgn } from "../mp";
import { spec, type HighLessonSpecs } from "../spec";
import { list, near, place, pt } from "./kit";

const EXPAND = "m2-01-08-c1";
const VALUE = "m2-01-08-c3";
const PUT = "m2-01-08-c6";
const MINUS = "m2-01-07-c3";
const SUMS = "m2-01-07-c2";
const DIVISORS = "m1-01-02-c5";
const COMMON = "m3-02-02-c3";
const EQUATION = "m2-02-01-c3";
const X = P.v("x");

/** 최고차항부터 맞추어 빼 나가는 과정을 문장으로 쓴다. */
function trail(A: P, B: P): string {
  const lead = B.at("x", B.deg()).n;
  const parts: string[] = [];
  let rest = A;
  while (!rest.zero && rest.deg() >= B.deg()) {
    const e = rest.deg();
    const t = X.pow(e - B.deg()).times(rest.at("x", e).n / lead);
    rest = rest.minus(t.times(B));
    const taken = t.eq(1) ? B.tex : `${t.eq(-1) ? "-" : t.tex}(${B.tex})`;
    parts.push(
      `${parts.length ? "여기에서" : `$${A.tex}$에서`} $${taken}$를 빼면 $${rest.tex}$`,
    );
  }
  return `${parts.join("이 남고, ")}이 남는다.`;
}
const missing = (A: P) =>
  range(0, A.deg()).some((e) => A.at("x", e).zero)
    ? "나누어지는 식에 빠진 항이 있음"
    : "나누어지는 식에 빠진 항이 없음";
/** 정수 계수인 한 문자의 식을 답의 글로 쓴다. */
const show = (s: Sum, letter = "x") =>
  `$${
    identity(s, letter)
      .map((c, e) => `(${int(c)})${e ? `${letter}^${e}` : ""}`)
      .join("+") || "0"
  }$`;
const at = (s: Sum, letter: string, v: number) => int(put(s, letter, v));
const divisors = (v: number) =>
  range(1, Math.abs(v)).filter((d) => v % d === 0);

export const p05: HighLessonSpecs = {
  lesson: "HC10105",
  specs: [
    /* ── 기본 ── */
    spec({
      key: "remainder-by-quadratic",
      format: "객관식",
      difficulty: "기본",
      title: "이차식으로 나눈 나머지",
      ability: "calculation",
      plan: "최고차항부터 차례로 맞추어 빼고 남는 식을 읽는다.",
      why: "나눗셈의 과정을 그대로 두 번 되풀이하면 된다.",
      concepts: [1, 3],
      pre: [EXPAND, MINUS],
      prompt: "$@$를 $@$로 나누었을 때의 나머지는?",
      args: [
        ["x+2", "x^2-x+3", "x-4"],
        ["x-1", "x^2+x+1", "2x+3"],
        ["2x-1", "x^2+2", "-3x+5"],
        ["x-2", "x^2+2x-1", "-x+4"],
        ["3x+1", "x^2-2", "x+7"],
      ],
      make(q, b, r) {
        const [Q, B, R] = [p(q), p(b), p(r)];
        const A = Q.times(B).plus(R);
        const c = R.at("x", 0);
        return {
          branch: missing(A),
          slots: [A.tex, b],
          answer: `$${r}$`,
          steps: [
            trail(A, B),
            `남은 식의 차수가 나누는 식의 차수보다 낮으므로 나눗셈이 끝나고, 나머지는 $${r}$이다.`,
          ],
          wrong: [
            [R.times(-1).tex, "빼는 차례를 바꾸어 부호가 모두 반대가 되었다."],
            [R.minus(c.times(2)).tex, "상수항을 뺄 때 부호를 바꾸지 않았다."],
            [c.times(2).minus(R).tex, "일차항을 뺄 때 부호를 바꾸지 않았다."],
            [Q.tex, "나머지가 아니라 몫을 답으로 썼다."],
          ],
        };
      },
      check([A, B]) {
        const [Q, R] = divide(E(A), E(B));
        need(degree(Q) === 1);
        return res(R, R);
      },
    }),
    spec({
      key: "dividend-from-quotient",
      format: "객관식",
      difficulty: "기본",
      title: "몫과 나머지로 되찾는 다항식",
      ability: "understanding",
      plan: "나누는 식과 몫의 곱에 나머지를 더한다.",
      why: "나눗셈의 관계식에 주어진 세 식을 넣고 전개하면 된다.",
      concepts: [2],
      pre: [EXPAND, SUMS],
      prompt:
        "다항식 $A$를 $@$로 나누었을 때의 몫이 $@$이고 나머지가 $@$이다. 다항식 $A$는?",
      args: [
        ["x^2+x-2", "x+3", "2x-1"],
        ["x-2", "x^2+3x+1", "5"],
        ["x^2-3", "2x+1", "x+4"],
        ["2x+1", "x^2-x+2", "-3"],
        ["x^2+2x+2", "x-1", "-x+3"],
      ],
      make(b, q, r) {
        const [B, Q, R] = [p(b), p(q), p(r)];
        const BQ = B.times(Q);
        const A = BQ.plus(R);
        return {
          branch: R.deg() ? "나머지가 일차식" : "나머지가 상수",
          slots: [b, q, r],
          answer: `$${A.tex}$`,
          steps: [
            `나누어지는 식은 나누는 식과 몫의 곱에 나머지를 더한 것이므로 $A=(${b})(${q})${R.tex.startsWith("-") ? "" : "+"}${R.tex}$이다.`,
            `두 식의 곱은 $${BQ.tex}$이고, 여기에 나머지를 더하면 $A=${A.tex}$이다.`,
          ],
          wrong: [
            [BQ.tex, "나머지를 더하지 않았다."],
            [BQ.minus(R).tex, "나머지를 더하지 않고 뺐다."],
            [B.times(R).plus(Q).tex, "몫과 나머지의 자리를 바꾸어 썼다."],
            [B.times(Q.plus(R)).tex, "나머지에도 나누는 식을 곱했다."],
          ],
        };
      },
      check([B, Q, R]) {
        need(degree(E(R)) < degree(E(B)));
        const f = product(E(B), E(Q));
        return res(plus(f, E(R)), f);
      },
    }),
    spec({
      key: "quotient-by-linear",
      format: "단답형",
      difficulty: "기본",
      title: "일차식으로 나눈 몫",
      ability: "calculation",
      plan: "최고차항부터 차례로 맞추어 빼며 몫의 항을 하나씩 정한다.",
      why: "일차식으로 나누는 과정을 차례로 따르면 된다.",
      concepts: [1],
      pre: [EXPAND, MINUS],
      prompt: "$@$를 $@$로 나누었을 때의 몫을 구하시오.",
      args: [
        ["x^2+3x-2", "x-1", "4"],
        ["x^2-2x+5", "x+2", "0"],
        ["2x^2+x-3", "x+1", "6"],
        ["x^2+4x+1", "x-4", "0"],
        ["x^2-x+3", "2x+1", "-5"],
      ],
      make(q, b, r) {
        const [Q, B, R] = [p(q), p(b), p(r)];
        const A = Q.times(B).plus(R);
        return {
          branch: R.zero ? "나누어떨어짐" : "나머지가 남음",
          slots: [A.tex, b],
          answer: `$${q}$`,
          steps: [
            trail(A, B),
            `나누는 식에 차례로 곱한 식을 모으면 몫은 $${q}$이다.`,
          ],
        };
      },
      check([A, B]) {
        const [Q, R] = divide(E(A), E(B));
        return res(Q, R);
      },
    }),
    spec({
      key: "values-of-quotient-and-remainder",
      format: "단답형",
      difficulty: "기본",
      title: "몫과 나머지에 수를 대입한 값의 합",
      ability: "understanding",
      plan: "나눗셈으로 몫과 나머지를 구한 뒤 각각에 수를 대입한다.",
      why: "나눗셈을 한 번 하고 두 식의 값을 더하면 된다.",
      concepts: [1],
      pre: [MINUS, VALUE],
      prompt:
        "$@$를 $@$로 나누었을 때의 몫을 $Q(x)$, 나머지를 $R(x)$라 하자. $Q(@)+R(@)$의 값을 구하시오.",
      args: [
        ["x+4", "x^2-2x+3", "x-6", 2],
        ["2x-3", "x^2+x+1", "4", 3],
        ["x-5", "x^2+3", "2x+9", -1],
        ["x^2+x-2", "x^2-1", "-7", 2],
        ["3x+2", "x^2-x-1", "5x+1", -2],
      ],
      make(q, b, r, k) {
        const [Q, B, R] = [p(q), p(b), p(r)];
        const A = Q.times(B).plus(R);
        const [qk, rk] = [Q.put("x", k).n, R.put("x", k).n];
        return {
          branch: R.deg() ? "나머지가 일차식" : "나머지가 상수",
          slots: [A.tex, b, k, k],
          answer: `$${qk + rk}$`,
          steps: [
            trail(A, B),
            `따라서 $Q(x)=${q}$, $R(x)=${r}$이다. $x=${k}$를 대입하면 $Q(${k})=${qk}$, $R(${k})=${rk}$이므로 구하는 값은 $${qk + rk}$이다.`,
          ],
        };
      },
      check([A, B, k, l]) {
        const [Q, R] = divide(E(A), E(B));
        need(k === l);
        return res(at(Q, "x", int(k)) + at(R, "x", int(l)), Q, R);
      },
    }),
    spec({
      key: "division-and-its-check",
      format: "서술형",
      difficulty: "기본",
      title: "나눗셈과 검산",
      ability: "calculation",
      plan: "나눗셈으로 몫과 나머지를 구하고 다시 전개하여 확인한다.",
      why: "나눗셈의 과정과 관계식을 차례로 쓰면 되는 기본 과정이다.",
      concepts: [1, 2],
      pre: [EXPAND, MINUS],
      prompt:
        "$@$를 $@$로 나누었을 때의 몫과 나머지를 차례로 구하고, 나누는 식과 몫의 곱을 이용하여 결과가 맞는지 확인하시오.",
      args: [
        ["x+1", "x^2+2x-3", "4x+5"],
        ["2x+3", "x^2-x+2", "-x+1"],
        ["x-3", "x^2+3x+4", "2x-1"],
        ["x+5", "x^2-5x+1", "3x+2"],
        ["3x-2", "x^2+1", "x+6"],
      ],
      make(q, b, r) {
        const [Q, B, R] = [p(q), p(b), p(r)];
        const A = Q.times(B).plus(R);
        const BQ = B.times(Q);
        return {
          branch: missing(A),
          slots: [A.tex, b],
          answer: `$${q}$, $${r}$`,
          steps: [
            `나누어지는 식의 최고차항이 없어지도록 나누는 식에 알맞은 단항식을 곱하여 차례로 뺀다.`,
            [
              trail(A, B),
              `첫째 뺄셈을 바르게 하였다.`,
              `계수만 써서 같은 차수끼리 자리를 맞추어 계산해도 된다.`,
              `빠진 항의 자리를 비워 두지 않고 다른 차수끼리 뺐다.`,
            ],
            `남은 식의 차수가 나누는 식의 차수보다 낮으므로 몫은 $${q}$, 나머지는 $${r}$이다.`,
            [
              `나누는 식과 몫의 곱은 $(${b})(${q})=${BQ.tex}$이고, 여기에 나머지를 더하면 $${A.tex}$가 된다.`,
              `나누는 식과 몫의 곱을 바르게 전개하였다.`,
              `나누어지는 식에서 나머지를 뺀 식이 두 식의 곱과 같음을 확인해도 된다.`,
              `곱에 나머지를 더하지 않고 나누어지는 식과 견주었다.`,
            ],
            `처음의 식과 같으므로 구한 몫과 나머지가 맞다.`,
          ],
        };
      },
      check([A, B]) {
        const [Q, R] = divide(E(A), E(B));
        return res(`${show(Q)}, ${show(R)}`, R, [times(E(B), Q), E(A)]);
      },
    }),
    spec({
      key: "height-from-volume",
      format: "서술형",
      difficulty: "기본",
      title: "부피와 밑넓이로 구하는 높이",
      ability: "problem_solving",
      plan: "부피를 밑넓이로 나누어 높이를 식으로 나타낸다.",
      why: "부피의 식을 나눗셈으로 바꾸고 계산하면 된다.",
      concepts: [1],
      pre: ["m1-07-04-c2", MINUS],
      prompt:
        "부피가 $@$이고 밑넓이가 $@$인 직육면체의 높이를 $x$에 대한 식으로 나타내고, 그 과정을 서술하시오. (단, $x>3$)",
      args: [
        ["x+2", "x^2+3x+1"],
        ["2x-1", "x^2+x+3"],
        ["x-2", "x^2+2x+4"],
        ["x+4", "x^2-4x+6"],
        ["3x+1", "x^2+2"],
      ],
      make(h, b) {
        const [H, B] = [p(h), p(b)];
        const V = H.times(B);
        return {
          branch: missing(V),
          slots: [V.tex, b],
          answer: `$${h}$`,
          steps: [
            `직육면체의 부피는 밑넓이와 높이의 곱이므로 높이는 부피를 밑넓이로 나눈 것이다.`,
            [
              trail(V, B),
              `부피의 식을 밑넓이의 식으로 나누었다.`,
              `높이를 $ax+b$로 놓고 밑넓이와의 곱을 부피와 견주어도 된다.`,
              `이차항을 뺄 때 부호를 잘못 정하였다.`,
            ],
            `나머지가 $0$이므로 부피는 밑넓이로 나누어떨어진다.`,
            [
              `나누는 식에 차례로 곱한 식을 모으면 높이는 $${h}$이다.`,
              `몫의 일차항을 바르게 구하였다.`,
              `$(${b})(${h})$를 전개하여 부피와 같음을 확인해도 된다.`,
              `몫의 상수항을 빠뜨렸다.`,
            ],
            `$x>3$일 때 $${h}$는 양수이므로 높이가 될 수 있다.`,
          ],
        };
      },
      check([V, B]) {
        const [H, R] = divide(E(V), E(B));
        need(!R.size);
        // 첫째 뺄셈 뒤에 남는 식을 따로 만든다.
        const first = minus(E(V), product(coef(E(V), "x", 3), x, E(B)));
        return res(H, first, H);
      },
    }),
    /* ── 응용 ── */
    spec({
      key: "divisor-from-quotient",
      format: "객관식",
      difficulty: "응용",
      title: "나누는 식 구하기",
      ability: "reasoning",
      plan: "나머지를 뺀 식이 나누는 식과 몫의 곱임을 이용하여 다시 나눈다.",
      why: "관계식을 나누는 식에 대하여 고쳐 쓰고 새 나눗셈을 해야 한다.",
      concepts: [2],
      pre: [MINUS, EQUATION],
      prompt:
        "$@$를 다항식 $B$로 나누었을 때의 몫이 $@$이고 나머지가 $@$이다. 다항식 $B$는?",
      args: [
        ["x^2+x+2", "x-3", "2x+1"],
        ["x^2-2x+4", "x+1", "-3x+2"],
        ["x^2+3x-1", "2x+1", "6"],
        ["x^2-5", "x+4", "x-2"],
        ["2x^2+x-1", "x-2", "5"],
      ],
      make(b, q, r) {
        const [B, Q, R] = [p(b), p(q), p(r)];
        const BQ = B.times(Q);
        const A = BQ.plus(R);
        const c = B.at("x", 0);
        const m = B.at("x", 1).times(X);
        return {
          branch: R.deg() ? "나머지가 일차식" : "나머지가 상수",
          slots: [A.tex, q, r],
          answer: `$${b}$`,
          steps: [
            `나눗셈의 관계식에서 $${A.tex}=B(${q})${R.tex.startsWith("-") ? "" : "+"}${R.tex}$이므로 $B(${q})=${BQ.tex}$이다.`,
            `$B$는 이 식을 $${q}$로 나눈 몫이다. ${trail(BQ, Q)} 따라서 $B=${b}$이다.`,
          ],
          wrong: [
            [B.minus(c.times(2)).tex, "상수항의 부호를 잘못 정했다."],
            [
              m.zero ? B.plus(X).tex : B.minus(m.times(2)).tex,
              "일차항을 뺄 때 부호를 잘못 정했다.",
            ],
            [B.plus(R).tex, "나머지를 빼지 않고 몫에 더했다."],
            [B.minus(R).tex, "나머지를 나눗셈이 끝난 뒤에 뺐다."],
            [B.plus(Q).tex, "나누는 식과 몫을 더했다."],
          ],
        };
      },
      check([A, Q, R]) {
        const f = minus(E(A), E(R));
        const [B, rest] = divide(f, E(Q));
        need(!rest.size && degree(B) > degree(E(R)));
        return res(B, f);
      },
    }),
    spec({
      key: "scaled-divisor",
      format: "객관식",
      difficulty: "응용",
      title: "나누는 식의 계수를 바꾼 나눗셈",
      ability: "understanding",
      plan: "나누는 식의 계수를 묶어 몫으로 옮기고 나머지는 그대로 둔다.",
      why: "관계식을 고쳐 써서 몫만 바뀌고 나머지는 바뀌지 않음을 알아야 한다.",
      concepts: [2, 4],
      pre: [COMMON, EXPAND],
      prompt:
        "다항식 $f(x)$를 $@$로 나누었을 때의 몫이 $@$이고 나머지가 $@$이다. $f(x)$를 $@$로 나누었을 때의 몫과 나머지의 합은?",
      args: [
        [2, 3, "x^2+x-1", 5],
        [3, -2, "x^2-2x+3", 4],
        [-2, 1, "x^2+3x+2", 7],
        [4, -1, "x^2-x+1", -3],
        [-3, 2, "x^2+2x-4", 8],
      ],
      make(k, a, q, r) {
        const Q = p(q);
        const L = X.minus(a);
        const B = L.times(k);
        const f = Q.times(k).plus(r);
        return {
          branch: k > 0 ? "묶어 낸 수가 양수" : "묶어 낸 수가 음수",
          slots: [B.tex, q, r, L.tex],
          answer: `$${f.tex}$`,
          steps: [
            `$${B.tex}=${k}(${L.tex})$이므로 $f(x)=${k}(${L.tex})(${q})${sgn(r)}=(${L.tex})(${Q.times(k).tex})${sgn(r)}$이다.`,
            `나머지 $${r}$은 상수이므로 $f(x)$를 $${L.tex}$로 나눈 몫은 $${Q.times(k).tex}$이고 나머지는 $${r}$이다. 따라서 구하는 합은 $${f.tex}$이다.`,
          ],
          wrong: [
            [Q.plus(r).tex, "나누는 식이 달라져도 몫이 그대로라고 보았다."],
            [Q.times(k).plus(r * k).tex, "나머지에도 같은 수를 곱했다."],
            [Q.plus(r * k).tex, "몫은 그대로 두고 나머지에만 수를 곱했다."],
            [Q.times(k).tex, "나머지를 더하지 않았다."],
            [Q.times(-k).plus(r).tex, "묶어 낸 수의 부호를 반대로 썼다."],
          ],
        };
      },
      check([B, Q, R, L]) {
        const f = plus(product(E(B), E(Q)), E(R));
        const [q, r] = divide(f, E(L));
        return res(plus(q, r), q);
      },
    }),
    spec({
      key: "coefficients-by-exact-division",
      format: "단답형",
      difficulty: "응용",
      title: "나누어떨어지는 삼차식의 계수",
      ability: "reasoning",
      plan: "몫의 꼴을 정하고 곱을 전개하여 계수를 견준다.",
      why: "나누어떨어지는 조건을 곱의 식으로 바꾸고 상수항부터 몫을 정해야 한다.",
      concepts: [2],
      pre: [EXPAND, EQUATION],
      prompt:
        "두 상수 $a$, $b$에 대하여 $x^3+ax^2+bx@$가 $@$로 나누어떨어질 때, $ab$의 값을 구하시오.",
      args: [
        ["x^2+2x+3", 4],
        ["x^2-x+2", -3],
        ["x^2+x-4", 2],
        ["x^2-3x+1", -5],
        ["x^2+4x-1", 3],
      ],
      make(b, c) {
        const B = p(b);
        const L = X.plus(c);
        const f = B.times(L);
        const [s, t] = [f.at("x", 2).n, f.at("x", 1).n];
        const m = f.at("x", 0).n;
        const d = B.at("x", 0).n;
        return {
          branch: c > 0 ? "몫의 상수항이 양수" : "몫의 상수항이 음수",
          slots: [sgn(m), b],
          answer: `$${s * t}$`,
          steps: [
            `삼차식을 이차식으로 나누므로 몫은 일차식이고, $x^3$의 계수가 $1$이므로 몫을 $x+c$로 놓을 수 있다. 상수항을 견주면 ${d === 1 ? "" : `$${d === -1 ? "-" : d}c=${m}$에서 `}$c=${c}$이다.`,
            `$(${b})(${L.tex})=${f.tex}$이므로 $a=${s}$, $b=${t}$이다. 따라서 $ab=${s * t}$이다.`,
          ],
        };
      },
      check([m, B]) {
        const f = minus(E(`x^3+ax^2+bx${m}`), product(E(B), E("x+c")));
        const [a, b, c] = solve(identity(f), ["a", "b", "c"]).map((q) =>
          int(n(Number(q.n), Number(q.d))),
        );
        return res(a * b, eq("a", a), eq("b", b), eq("c", c));
      },
    }),
    spec({
      key: "value-at-a-root",
      format: "단답형",
      difficulty: "응용",
      title: "나눗셈으로 차수를 낮추어 구하는 식의 값",
      ability: "problem_solving",
      plan: "값이 0이 되는 이차식을 찾아 그 식으로 나눈 나머지만 계산한다.",
      why: "근을 그대로 대입하지 않고 나눗셈으로 식을 간단히 하는 방법을 골라야 한다.",
      concepts: [2],
      pre: [VALUE, "m3-01-01-c8"],
      prompt: [
        "$@=0$일 때, $@$의 값을 구하시오.",
        "$x=@+\\sqrt{@}$일 때, $@$의 값을 구하시오.",
      ],
      args: [
        [0, 0, 0, "x^2-3x+1", "x+2", 5],
        [1, 2, 3, "x^2-4x+1", "x-1", 4],
        [0, 0, 0, "x^2+x-4", "2x-3", -6],
        [1, 1, 5, "x^2-2x-4", "x+3", 9],
        [1, 3, 2, "x^2-6x+7", "2x+1", -8],
      ],
      make(form, a, b, d, q, r) {
        const [D, Q] = [p(d), p(q)];
        const A = D.times(Q).plus(r);
        return {
          branch: form ? "무리수가 주어짐" : "이차방정식이 주어짐",
          form,
          slots: form ? [a, b, A.tex] : [d, A.tex],
          answer: `$${r}$`,
          steps: [
            form
              ? `$x-${a}=\\sqrt{${b}}$의 양변을 제곱하면 $(x-${a})^2=${b}$이고, 정리하면 $${d}=0$이다.`
              : `주어진 조건에서 $${d}$의 값이 $0$이므로 값을 구하는 식을 $${d}$로 나누어 본다.`,
            trail(A, D),
            `따라서 $${A.tex}=(${d})(${q})${sgn(r)}$이고 $${d}=0$이므로 구하는 값은 $${r}$이다.`,
          ],
        };
      },
      check(slots, form) {
        if (form) {
          const v = E(`${slots[0]}+\\sqrt{${slots[1]}}`);
          const a = int(slots[0]);
          const d = E(`x^2-(${2 * a})x+(${a * a - int(slots[1])})`);
          return res(put(E(slots[2]), "x", v), d);
        }
        const [Q, R] = divide(E(slots[1]), E(slots[0]));
        need(degree(R) < 1);
        return res(R, times(E(slots[0]), Q).size ? R : Q, E(slots[0]));
      },
    }),
    spec({
      key: "remainder-after-multiplying",
      format: "서술형",
      difficulty: "응용",
      title: "일차식을 곱한 다항식의 나머지",
      ability: "reasoning",
      plan: "곱한 식에서 나누어떨어지는 부분을 떼어 내고 남은 곱을 다시 나눈다.",
      why: "나머지에 일차식을 곱하면 차수가 높아져 한 번 더 나누어야 함을 알아야 한다.",
      concepts: [2, 3],
      pre: [EXPAND, MINUS],
      prompt:
        "다항식 $f(x)$를 $@$로 나누었을 때의 나머지가 $@$이다. $(@)f(x)$를 $@$로 나누었을 때의 나머지를 구하고, 그 과정을 서술하시오.",
      args: [
        ["x^2+x+1", "2x+3", "x+1"],
        ["x^2-3", "x-2", "x+4"],
        ["x^2-2x+5", "x+1", "x-3"],
        ["x^2+4", "3x-1", "x+2"],
        ["x^2+3x-2", "-x+2", "x-1"],
      ],
      make(b, r, l) {
        const [B, R, L] = [p(b), p(r), p(l)];
        const M = L.times(R);
        const [k, last] = M.div(B);
        return {
          branch: B.at("x", 1).zero
            ? "나누는 식에 일차항이 없음"
            : "나누는 식에 일차항이 있음",
          slots: [b, r, l, b],
          answer: `$${last.tex}$`,
          steps: [
            `$f(x)$를 $${b}$로 나눈 몫을 $Q(x)$라 하면 $f(x)=(${b})Q(x)${r.startsWith("-") ? "" : "+"}${r}$이다.`,
            `양변에 $${l}$을 곱하면 $(${l})f(x)=(${b})(${l})Q(x)+(${l})(${r})$이고, 앞의 항은 $${b}$로 나누어떨어진다.`,
            [
              `남은 곱을 전개하면 $(${l})(${r})=${M.tex}$이다.`,
              `나누어떨어지는 부분을 떼어 내고 남은 곱을 세웠다.`,
              `$f(x)$의 자리에 나머지를 바로 넣어 생각해도 된다.`,
              `나머지에 일차식을 곱하지 않았다.`,
            ],
            [
              `이 식은 이차식이므로 한 번 더 나눈다. $${M.tex}=${k.n === 1 ? "" : k.n === -1 ? "-" : k.n}(${b})${last.tex.startsWith("-") ? "" : "+"}${last.tex}$이다.`,
              `남은 이차식을 나누는 식으로 다시 나누었다.`,
              `이차항을 $${B.minus(X.pow(2)).times(-1).tex}$로 바꾸어 정리해도 된다.`,
              `이차식을 그대로 나머지로 썼다.`,
            ],
            `따라서 구하는 나머지는 $${last.tex}$이다.`,
          ],
        };
      },
      check([B, R, L, C]) {
        need(same(E(B), E(C)) && degree(E(R)) < degree(E(B)));
        // 몫을 임의의 식으로 두 번 바꾸어도 같은 나머지가 나오는지 확인한다.
        const [r, s] = ["x+1", "x^2-7"].map(
          (q) => divide(times(E(L), plus(times(E(B), E(q)), E(R))), E(C))[1],
        );
        need(same(r, s));
        const M = times(E(L), E(R));
        return res(r, M, plus(times(divide(M, E(C))[0], E(C)), r));
      },
    }),
    spec({
      key: "repair-of-wrong-divisor",
      format: "서술형",
      difficulty: "응용",
      title: "잘못 나눈 결과로 되찾는 바른 몫과 나머지",
      ability: "problem_solving",
      plan: "잘못 나눈 결과에서 처음의 식을 되찾고 바른 식으로 다시 나눈다.",
      why: "잘못된 계산을 거꾸로 되돌린 뒤 새 나눗셈으로 이어야 한다.",
      concepts: [1, 2],
      pre: [EXPAND, MINUS],
      prompt:
        "어떤 다항식을 $@$로 나누어야 할 것을 잘못하여 $@$로 나누어 $@$를 몫으로, $@$를 나머지로 얻었다. 바르게 나누었을 때의 몫과 나머지를 차례로 구하고, 그 과정을 서술하시오.",
      args: [
        ["x^2-1", "x^2+1", "x+2", "3x-1"],
        ["x^2+x", "x^2-x", "x+3", "x+5"],
        ["x^2+2", "x^2-2", "2x-1", "x+4"],
        ["x-2", "x+2", "x^2-x+3", "1"],
        ["x+1", "x-1", "x^2+2x-2", "6"],
      ],
      make(c, b, q, r) {
        const [C, B, Q, R] = [p(c), p(b), p(q), p(r)];
        const A = B.times(Q).plus(R);
        const [u, v] = A.div(C);
        return {
          branch: C.deg() > 1 ? "나누는 식이 이차식" : "나누는 식이 일차식",
          slots: [c, b, q, r],
          answer: `$${u.tex}$, $${v.tex}$`,
          steps: [
            `잘못 나눈 결과도 나눗셈의 관계식을 만족하므로 처음의 다항식을 되찾을 수 있다.`,
            [
              `처음의 다항식은 $(${b})(${q})${r.startsWith("-") ? "" : "+"}${r}=${A.tex}$이다.`,
              `잘못 나눈 식과 몫의 곱에 나머지를 더하는 식을 세웠다.`,
              `나누는 식의 차 $${C.minus(B).tex}$을 이용하여 관계식을 바로 고쳐도 된다.`,
              `처음의 다항식을 구할 때 나머지를 더하지 않았다.`,
            ],
            `이제 이 식을 $${c}$로 나눈다.`,
            [
              trail(A, C),
              `바른 식으로 나누는 첫째 뺄셈을 하였다.`,
              `몫의 계수를 미지수로 놓고 전개한 식과 견주어도 된다.`,
              `나누는 식의 상수항이나 일차항의 부호를 잘못 옮겼다.`,
            ],
            `따라서 바른 몫은 $${u.tex}$이고 나머지는 $${v.tex}$이다.`,
          ],
        };
      },
      check([C, B, Q, R]) {
        need(degree(E(R)) < degree(E(B)));
        const A = plus(times(E(B), E(Q)), E(R));
        const [q, r] = divide(A, E(C));
        return res(`${show(q)}, ${show(r)}`, A, r);
      },
    }),
    /* ── 심화하 ── */
    spec({
      key: "integer-valued-fraction",
      format: "객관식",
      difficulty: "심화하",
      title: "분수의 값이 정수가 되는 자연수",
      ability: "reasoning",
      plan: "분자를 분모로 나누어 나머지만 분수로 남기고 약수를 조사한다.",
      why: "식의 나눗셈을 정수의 약수 조건으로 바꾸고 분모의 범위로 경우를 걸러야 한다.",
      concepts: [2],
      pre: [DIVISORS, MINUS],
      prompt: "$\\dfrac{@}{@}$의 값이 정수가 되도록 하는 자연수 $n$의 개수는?",
      args: [
        [2, "n+3", 12],
        [1, "n-4", 10],
        [3, "2n+1", 20],
        [2, "n+5", -18],
        [4, "3n-2", 24],
      ],
      make(k, q, r) {
        const N = P.v("n");
        const [L, Q] = [N.plus(k), p(q)];
        const A = L.times(Q).plus(r);
        const all = divisors(r);
        const good = all.filter((d) => d > k);
        const c = good.length;
        return {
          branch: r > 0 ? "나머지가 양수" : "나머지가 음수",
          slots: [A.tex, L.tex],
          answer: `$${c}$`,
          steps: [
            `분자를 분모로 나누면 $${A.tex}=(${L.tex})(${q})${sgn(r)}$이므로 주어진 식은 $${q}${r > 0 ? "+" : "-"}\\dfrac{${Math.abs(r)}}{${L.tex}}$이다.`,
            `$${q}$는 정수이므로 $${L.tex}$가 $${Math.abs(r)}$의 약수이면 된다. $n$은 자연수이므로 $${L.tex}$는 $${k + 1}$ 이상이고, 가능한 값은 ${list(good)}이다.`,
            `각각에 대하여 $n$은 ${list(good.map((d) => d - k))}이므로 자연수 $n$의 개수는 $${c}$이다.`,
          ],
          wrong: place(
            [
              [c - 1, "분모가 가장 큰 약수가 되는 경우를 빠뜨렸다."],
              [c - 2, "가장 작은 분모와 가장 큰 분모의 경우를 빠뜨렸다."],
            ],
            [
              [all.length, "분모가 될 수 없는 작은 약수까지 세었다."],
              [2 * all.length, "음의 약수까지 모두 세었다."],
              [c + 1, "약수 하나를 거듭 세었다."],
              [c + 3, "분모가 될 수 없는 약수를 걸러 내지 못했다."],
              [c + 4, "약수가 아닌 수까지 세었다."],
            ],
            k % 3,
          ),
        };
      },
      check([A, B]) {
        const [f, g] = [E(A), E(B)];
        const all = range(1, 300).filter(
          (v) => at(f, "n", v) % at(g, "n", v) === 0,
        );
        const [Q, R] = divide(f, g, "n");
        return res(all.length, Q, Math.abs(int(R)));
      },
    }),
    spec({
      key: "swapped-divisor-and-quotient",
      format: "객관식",
      difficulty: "심화하",
      title: "몫이었던 식으로 다시 나누기",
      ability: "reasoning",
      plan: "관계식을 고쳐 쓰고 나머지였던 식을 새로 나누는 식으로 한 번 더 나눈다.",
      why: "나누는 식과 몫의 자리를 바꾸면 나머지의 차수 조건이 깨짐을 알아차려야 한다.",
      concepts: [2, 3],
      pre: [EXPAND, MINUS],
      prompt:
        "다항식 $f(x)$를 $@$로 나누었을 때의 몫이 $@$이고 나머지가 $@$이다. $f(x)$를 $@$로 나누었을 때의 몫과 나머지의 합은?",
      args: [
        ["x^2+x+3", "x-2", "3x+1"],
        ["x^2-2x+2", "x+1", "2x-5"],
        ["x^2+4", "x-3", "-2x+7"],
        ["x^2+3x-1", "x+2", "4x+3"],
        ["x^2-x+6", "x-4", "-x-2"],
      ],
      make(b, l, r) {
        const [B, L, R] = [p(b), p(l), p(r)];
        const m = R.at("x", 1).n;
        const c = R.div(L)[1].n;
        const f = B.plus(m).plus(c);
        const head = m === 1 ? "" : m === -1 ? "-" : m;
        return {
          branch: m > 0 ? "몫이 커짐" : "몫이 작아짐",
          slots: [b, l, r, l],
          answer: `$${f.tex}$`,
          steps: [
            `$f(x)=(${l})(${b})${r.startsWith("-") ? "" : "+"}${r}$이다. 나누는 식이 일차식 $${l}$이면 나머지는 상수이어야 하므로 $${r}$을 한 번 더 나눈다.`,
            `$${r}=${head}(${l})${sgn(c)}$이므로 $f(x)=(${l})(${B.plus(m).tex})${sgn(c)}$이다.`,
            `따라서 몫은 $${B.plus(m).tex}$, 나머지는 $${c}$이고, 그 합은 $${f.tex}$이다.`,
          ],
          wrong: [
            [B.plus(R).tex, "일차식인 나머지를 그대로 나머지로 썼다."],
            [B.plus(c).tex, "나머지를 다시 나눈 몫을 더하지 않았다."],
            [B.plus(m).tex, "나머지를 더하지 않았다."],
            [
              B.minus(m).plus(c).tex,
              "나머지를 다시 나눈 몫을 더하지 않고 뺐다.",
            ],
            [B.plus(m).minus(c).tex, "나머지의 부호를 반대로 썼다."],
          ],
        };
      },
      check([B, Q, R, L]) {
        need(same(E(Q), E(L)) && degree(E(R)) < degree(E(B)));
        const [q, r] = divide(plus(product(E(B), E(Q)), E(R)), E(L));
        return res(plus(q, r), q, r);
      },
    }),
    spec({
      key: "remainder-of-a-product",
      format: "단답형",
      difficulty: "심화하",
      title: "두 다항식의 곱의 나머지",
      ability: "reasoning",
      plan: "두 관계식을 곱하여 나머지끼리의 곱만 남기고 다시 나눈다.",
      why: "두 식을 알 수 없으므로 나누어떨어지는 부분을 묶어 내고 차수를 다시 낮추어야 한다.",
      concepts: [2, 3],
      pre: [EXPAND, COMMON],
      prompt:
        "두 다항식 $f(x)$, $g(x)$를 $@$로 나누었을 때의 나머지가 각각 $@$, $@$이다. $f(x)g(x)$를 $@$로 나누었을 때의 나머지를 구하시오.",
      args: [
        ["x^2+1", "x+2", "2x-1"],
        ["x^2-x+3", "x-4", "x+1"],
        ["x^2-5", "2x+1", "x+3"],
        ["x^2+2x-1", "x+3", "3x-2"],
        ["x^2-3x+4", "x-1", "2x+5"],
      ],
      make(b, r, s) {
        const [B, R, S] = [p(b), p(r), p(s)];
        const M = R.times(S);
        const [k, last] = M.div(B);
        const head = k.n === 1 ? "" : k.n === -1 ? "-" : k.n;
        return {
          branch: B.at("x", 1).zero
            ? "나누는 식에 일차항이 없음"
            : "나누는 식에 일차항이 있음",
          slots: [b, r, s, b],
          answer: `$${last.tex}$`,
          steps: [
            `두 몫을 $P$, $Q$라 하고 $B=${b}$라 하면 $f(x)=BP+(${r})$, $g(x)=BQ+(${s})$이다. 두 식을 곱하여 전개하면 $(${r})(${s})$를 뺀 나머지 항은 모두 $B$를 인수로 가진다.`,
            `따라서 $f(x)g(x)$의 나머지는 $(${r})(${s})=${M.tex}$를 $B$로 나눈 나머지와 같다.`,
            `$${M.tex}=${head}(${b})${last.tex.startsWith("-") ? "" : "+"}${last.tex}$이므로 구하는 나머지는 $${last.tex}$이다.`,
          ],
        };
      },
      check([B, R, S, C]) {
        need(same(E(B), E(C)));
        const grow = (r: string, q: string) => plus(times(E(B), E(q)), E(r));
        const last = divide(times(grow(R, "x+1"), grow(S, "x-2")), E(C))[1];
        return res(last, times(E(R), E(S)));
      },
    }),
    spec({
      key: "constant-remainder-with-sign",
      format: "단답형",
      difficulty: "심화하",
      title: "나머지가 양수인 상수가 되는 조건",
      ability: "reasoning",
      plan: "미지수가 있는 채로 나누어 일차항의 계수를 0으로 놓고 상수의 부호로 고른다.",
      why: "문자가 든 식으로 직접 나누고 두 후보 가운데 부호 조건에 맞는 것을 가려야 한다.",
      concepts: [1, 3],
      pre: ["m3-01-01-c1", MINUS],
      prompt:
        "상수 $a$에 대하여 $x^3@x@$를 $x^2+ax@$로 나누었을 때의 나머지가 양수인 상수일 때, $a$의 값을 구하시오.",
      args: [
        [2, 3, 1],
        [-3, -2, 4],
        [1, 4, -2],
        [-5, -3, 6],
        [4, 5, 3],
      ],
      make(b, t, q) {
        // a=t이면 양수, a=-t이면 음수가 되는 조건값만 쓴다.
        const m = b - t * t;
        const v = (a: number) => q + a * b;
        const B = `x^2+ax${sgn(b)}`;
        return {
          branch: t > 0 ? "양수인 값이 맞음" : "음수인 값이 맞음",
          slots: [sgn(m), sgn(q), sgn(b)],
          answer: `$${t}$`,
          steps: [
            `$x^3${sgn(m)}x${sgn(q)}$에서 $x(${B})$를 빼면 $-ax^2${sgn(m - b)}x${sgn(q)}$이 남고, 여기에 $a(${B})$를 더하면 나머지는 $(a^2${sgn(m - b)})x${b === 1 ? "+" : sgn(b)}a${sgn(q)}$이다.`,
            `나머지가 상수이려면 $a^2=${t * t}$이어야 하므로 $a=${Math.abs(t)}$ 또는 $a=${-Math.abs(t)}$이다.`,
            `$a=${Math.abs(t)}$이면 나머지는 $${v(Math.abs(t))}$, $a=${-Math.abs(t)}$이면 나머지는 $${v(-Math.abs(t))}$이다. 나머지가 양수이어야 하므로 $a=${t}$이다.`,
          ],
        };
      },
      check([m, q, b]) {
        const f = E(`x^3${m}x${q}`);
        const rest = (a: number) => divide(f, E(`x^2+(${a})x${b}`))[1];
        const flat = range(-30, 30).filter((a) => degree(rest(a)) < 1);
        const good = flat.filter((a) => int(rest(a)) > 0);
        need(good.length === 1);
        return res(good[0], ...flat.map((a) => rest(a)), eq("a", good[0]));
      },
    }),
    spec({
      key: "two-divisions-in-a-row",
      format: "서술형",
      difficulty: "심화하",
      title: "이어서 한 두 번의 나눗셈을 하나로",
      ability: "reasoning",
      plan: "둘째 나눗셈의 식을 첫째 식에 넣어 두 일차식의 곱으로 나눈 식을 만든다.",
      why: "두 관계식을 이어 하나의 나눗셈으로 고치고 나머지의 차수를 확인해야 한다.",
      concepts: [2, 3],
      pre: [PUT, EXPAND],
      prompt:
        "다항식 $f(x)$를 $@$로 나누었을 때의 몫이 $Q(x)$, 나머지가 $@$이고, $Q(x)$를 $@$로 나누었을 때의 나머지가 $@$이다. $f(x)$를 $(@)(@)$로 나누었을 때의 나머지를 구하고, 그 과정을 서술하시오.",
      args: [
        ["x+1", 2, "x-2", 3],
        ["x-3", 5, "x+4", -2],
        ["x+2", -1, "x+5", 4],
        ["x-1", 7, "x-4", -3],
        ["x+3", -4, "x-1", 5],
      ],
      make(l, r, m, s) {
        const last = p(l).times(s).plus(r);
        return {
          branch: s > 0 ? "둘째 나머지가 양수" : "둘째 나머지가 음수",
          slots: [l, r, m, s, l, m],
          answer: `$${last.tex}$`,
          steps: [
            `첫째 나눗셈에서 $f(x)=(${l})Q(x)${sgn(r)}$이다.`,
            `$Q(x)$를 $${m}$으로 나눈 몫을 $T(x)$라 하면 $Q(x)=(${m})T(x)${sgn(s)}$이다.`,
            [
              `둘째 식을 첫째 식에 대입하면 $f(x)=(${l})(${m})T(x)${sgn(s)}(${l})${sgn(r)}$이다. 뒤의 두 항을 정리하면 $${s}(${l})${sgn(r)}=${last.tex}$이다.`,
              `둘째 관계식을 첫째 식에 대입하였다.`,
              `$f(x)$에서 두 일차식의 곱으로 나누어떨어지는 부분을 빼어 구해도 된다.`,
              `둘째 나머지에 $${l}$을 곱하지 않고 두 나머지를 더하였다.`,
            ],
            [
              `$(${l})(${m})=${p(l).times(p(m)).tex}$는 이차식이고 $${last.tex}$는 일차식이므로 나머지의 조건을 만족한다.`,
              `나머지의 차수와 나누는 식의 차수를 견주었다.`,
              `나머지가 일차 이하의 식임을 먼저 밝히고 시작해도 된다.`,
              `나머지의 차수를 확인하지 않았다.`,
            ],
            `따라서 구하는 나머지는 $${last.tex}$이다.`,
          ],
        };
      },
      check([l, r, m, s, c, d]) {
        need(same(E(l), E(c)) && same(E(m), E(d)));
        const Q = plus(times(E(m), E("x^2+3")), E(s));
        const B = product(E(c), E(d));
        const last = divide(plus(times(E(l), Q), E(r)), B)[1];
        return res(last, last, B);
      },
    }),
    spec({
      key: "unfinished-division",
      format: "서술형",
      difficulty: "심화하",
      title: "끝나지 않은 나눗셈 바로잡기",
      ability: "understanding",
      plan: "나머지의 차수 조건으로 잘못을 찾고 남은 식을 더 나누어 몫을 고친다.",
      why: "등식이 맞아도 나눗셈의 결과가 아닐 수 있음을 설명하고 고쳐야 한다.",
      concepts: [2, 3],
      pre: [EXPAND, SUMS],
      prompt:
        "수아는 $@=(@)(@)+(@)$임을 확인하고, 좌변의 식을 $@$로 나눈 몫을 $@$로, 나머지를 $@$로 답하였다. 수아의 답이 옳지 않은 이유를 설명하고, 바른 몫과 나머지를 차례로 구하시오.",
      args: [
        ["x^2+1", "x+2", "x^2+3x"],
        ["x^2-x+2", "x-1", "2x^2+x-3"],
        ["x^2+2x+3", "x+4", "-x^2+x+5"],
        ["x^2-3", "2x+1", "3x^2-x+1"],
        ["x^2+x-1", "x-5", "-2x^2+3x+4"],
      ],
      make(b, q, r) {
        const [B, Q, R] = [p(b), p(q), p(r)];
        const A = B.times(Q).plus(R);
        const [k, last] = R.div(B);
        const head = k.n === 1 ? "" : k.n === -1 ? "-" : k.n;
        return {
          branch: k.n > 0 ? "몫에 양수를 더함" : "몫에 음수를 더함",
          slots: [A.tex, b, q, r, b, q, r],
          answer: `$${Q.plus(k).tex}$, $${last.tex}$`,
          steps: [
            `나머지는 $0$이거나 나누는 식보다 차수가 낮아야 한다.`,
            `$${r}$은 이차식이고 나누는 식 $${b}$도 이차식이므로 $${r}$은 나머지가 될 수 없다. 등식은 맞지만 나눗셈이 끝나지 않은 것이다.`,
            [
              `남은 식을 한 번 더 나누면 $${r}=${head}(${b})${last.tex.startsWith("-") ? "" : "+"}${last.tex}$이다.`,
              `나머지의 차수가 낮아지도록 한 번 더 나누려 하였다.`,
              `좌변의 식을 처음부터 다시 나누어도 된다.`,
              `이차항만 없애고 일차항과 상수항은 그대로 두었다.`,
            ],
            [
              `이를 대입하여 $${b}$로 묶으면 좌변의 식은 $(${b})(${Q.plus(k).tex})${last.tex.startsWith("-") ? "" : "+"}${last.tex}$이다.`,
              `새로 나온 몫을 처음의 몫에 더하였다.`,
              `전개하여 좌변의 식과 같음을 확인해도 된다.`,
              `몫은 고치지 않고 나머지만 바꾸었다.`,
            ],
            `$${last.tex}$는 차수가 나누는 식보다 낮으므로 바른 몫은 $${Q.plus(k).tex}$, 나머지는 $${last.tex}$이다.`,
          ],
        };
      },
      check([A, B, Q, R, C, S, T]) {
        need(same(E(B), E(C)) && same(E(Q), E(S)) && same(E(R), E(T)));
        need(same(E(A), plus(times(E(B), E(Q)), E(R))));
        const [q, r] = divide(E(A), E(B));
        return res(`${show(q)}, ${show(r)}`, E(R), E(A));
      },
    }),
    /* ── 심화중 ── */
    spec({
      key: "quadratic-divisors-of-quartic",
      format: "객관식",
      difficulty: "심화중",
      title: "사차식을 나누어떨어지게 하는 이차식",
      ability: "reasoning",
      plan: "몫의 꼴을 계수 비교로 정하고 상수항의 두 부호를 모두 조사한다.",
      why: "나누는 식과 몫이 모두 미지수인 상태에서 관계를 찾고 두 경우를 나누어야 한다.",
      concepts: [1, 2],
      pre: ["m3-01-01-c1", EXPAND, EQUATION],
      prompt:
        "자연수 $p$와 정수 $q$에 대하여 $x^4@x^2+@$가 $x^2+px+q$로 나누어떨어질 때, 가능한 모든 $p$의 값의 합은?",
      args: [
        [-7, 3],
        [-10, 3],
        [1, 5],
        [-20, 8],
        [-13, 2],
      ],
      make(a, c) {
        const cases = [c, -c].map((q) => {
          const s = 2 * q - a;
          const t = Math.sqrt(s);
          return { q, s, t, ok: s > 0 && Number.isInteger(t) };
        });
        const good = cases.filter((k) => k.ok);
        const r = good.reduce((sum, k) => sum + k.t, 0);
        return {
          branch: good.length > 1 ? "두 부호가 모두 가능" : "한 부호만 가능",
          slots: [sgn(a), c * c],
          answer: `$${r}$`,
          steps: [
            `몫도 이차항의 계수가 $1$인 이차식이고, $x^3$의 항이 없으므로 몫을 $x^2-px+r$로 놓을 수 있다. $(x^2+px+q)(x^2-px+r)=x^4+(q+r-p^2)x^2+p(r-q)x+qr$이다.`,
            `$x$의 계수가 $0$이고 $p$는 자연수이므로 $r=q$이다. 따라서 $q^2=${c * c}$, $2q-p^2=${a}$이다.`,
            `${cases.map((k) => `$q=${k.q}$이면 $p^2=${k.s}$${k.ok ? `이므로 $p=${k.t}$이다.` : `이 되어 맞는 자연수 $p$가 없다.`}`).join(" ")} 따라서 구하는 합은 $${r}$이다.`,
          ],
          wrong: [
            [
              good.length > 1 ? good[0].t : r + c,
              good.length > 1
                ? "상수항이 양수인 경우만 조사했다."
                : "$p$의 값에 $q$의 값을 더했다.",
            ],
            [
              good.length > 1 ? good[1].t : 2 * r,
              good.length > 1
                ? "상수항이 음수인 경우만 조사했다."
                : "$p$의 두 부호를 모두 더했다.",
            ],
            [r * r, "$p^2$의 값을 답으로 썼다."],
            [c, "상수항의 제곱근을 답으로 썼다."],
            ...near(r, "계수를 견줄 때 $p^2$의 부호를 잘못 옮겼다."),
          ],
        };
      },
      check([a, c]) {
        const f = E(`x^4${a}x^2+${c}`);
        const all = range(1, 12).flatMap((s) =>
          range(-12, 12)
            .filter((t) => t && int(c) % t === 0)
            .filter((t) => !divide(f, E(`x^2+${s}x+(${t})`))[1].size)
            .map((t) => [s, t]),
        );
        need(all.length > 0);
        return res(
          all.reduce((sum, [s]) => sum + s, 0),
          eq("q^2", int(c)),
          ...all.map(([s]) => eq("p", s)),
        );
      },
    }),
    spec({
      key: "high-powers-by-three-cycle",
      format: "객관식",
      difficulty: "심화중",
      title: "거듭제곱의 나머지",
      ability: "problem_solving",
      plan: "나누는 식이 세제곱에서 1을 뺀 식의 인수임을 이용하여 지수를 낮춘다.",
      why: "직접 나눌 수 없는 높은 차수를 곱셈공식과 이어 낮추는 방법을 찾아야 한다.",
      concepts: [2, 3],
      pre: ["m2-01-05-c1", COMMON],
      prompt: "$x^{@}+x^{@}$을 $x^2+x+1$로 나누었을 때의 나머지는?",
      args: [
        [20, 10],
        [31, 12],
        [14, 9],
        [25, 16],
        [17, 8],
      ],
      make(m, k) {
        const [u, v] = [m % 3, k % 3];
        const low = X.pow(u).plus(X.pow(v));
        const B = p("x^2+x+1");
        const last = low.div(B)[1];
        const show1 = (e: number) => (e === 0 ? "1" : e === 1 ? "x" : "x^2");
        const others = ["x+1", "-x", "-1", "2x", "-2x-2", "2"].filter(
          (t) => t !== last.tex,
        );
        return {
          branch:
            low.deg() > 1 ? "낮춘 뒤 한 번 더 나눔" : "낮추면 바로 나머지",
          slots: [m, k],
          answer: `$${last.tex}$`,
          steps: [
            `$x^3-1=(x-1)(x^2+x+1)$이다. 자연수 $j$에 대하여 $x^{3j}-1$은 $x^3-1$을 인수로 가지므로 $x^{3j}$를 $x^2+x+1$로 나눈 나머지는 $1$이다.`,
            `$${m}=3\\times ${(m - u) / 3}${sgn(u)}$, $${k}=3\\times ${(k - v) / 3}${sgn(v)}$이므로 $x^{${m}}$과 $x^{${k}}$의 나머지는 ${u === v ? `모두 $${show1(u)}$` : `각각 $${show1(u)}$, $${show1(v)}$`}를 나눈 나머지와 같다.`,
            low.deg() > 1
              ? `두 식의 합 $${low.tex}$를 $x^2+x+1$로 나누면 나머지는 $${last.tex}$이다.`
              : `두 식의 합 $${low.tex}$는 일차 이하의 식이므로 그대로 구하는 나머지이다.`,
          ],
          wrong: [
            ...(low.deg() > 1
              ? [
                  [
                    low.tex,
                    "차수가 나누는 식과 같은 식을 나머지로 썼다.",
                  ] as const,
                ]
              : []),
            ...others.map(
              (t) => [t, "지수를 $3$으로 나눈 나머지를 잘못 구했다."] as const,
            ),
          ],
        };
      },
      check([m, k]) {
        const down = (e: number) => {
          need(e > 0);
          // 한 번 곱할 때마다 x^2을 -x-1로 바꾼다.
          let [a, b] = [0, 1];
          for (let i = 0; i < e; i++) [a, b] = [b - a, -a];
          return E(`(${a})x+(${b})`);
        };
        const [i, j] = [int(m), int(k)];
        return res(plus(down(i), down(j)), [
          plus(power(x, i % 3), power(x, j % 3)),
          E("(x-1)(x^2+x+1)"),
        ]);
      },
    }),
    spec({
      key: "unknown-coefficient-of-remainder",
      format: "단답형",
      difficulty: "심화중",
      title: "두 나눗셈의 식을 이어 정하는 계수",
      ability: "problem_solving",
      plan: "같은 삼차식을 두 관계식으로 쓰고 계수를 차례로 견준다.",
      why: "두 몫을 각각 미지수로 놓고 같은 식의 계수를 견주어 모두 정해야 한다.",
      concepts: [2],
      pre: ["m2-03-01-c5", EXPAND],
      prompt:
        "$x^3$의 계수가 $1$인 삼차식 $f(x)$를 $x^2+@$으로 나누었을 때의 나머지가 $@$이고, $x^2@x$로 나누었을 때의 나머지가 $kx@$이다. 상수 $k$의 값을 구하시오.",
      args: [
        [2, 3, 1, "4x-1"],
        [-3, 1, 2, "x+5"],
        [4, 2, -3, "-x+3"],
        [-1, 5, 4, "2x+7"],
        [3, 4, -2, "5x-9"],
      ],
      make(a, m, q, r) {
        const [u, v] = [p(r).at("x", 1).n, p(r).at("x", 0).n];
        const s = m * a + v;
        const b = a - q;
        const k = m + u - q * b;
        const qq = q === 1 ? "" : q === -1 ? "-" : q;
        const mm = m === 1 ? "" : m;
        return {
          branch: q > 0 ? "둘째 식의 계수가 양수" : "둘째 식의 계수가 음수",
          slots: [m, r, sgn(q), sgn(s)],
          answer: `$${k}$`,
          steps: [
            `두 몫은 $x$의 계수가 $1$인 일차식이므로 각각 $x+a$, $x+b$로 놓는다. $f(x)=(x^2+${m})(x+a)${r.startsWith("-") ? "" : "+"}${r}=x^3+ax^2${sgn(m + u)}x+${mm}a${sgn(v)}$이다.`,
            `또 $f(x)=(x^2${sgn(q)}x)(x+b)+kx${sgn(s)}=x^3+(b${sgn(q)})x^2+(${qq}b+k)x${sgn(s)}$이다.`,
            `상수항에서 $${mm}a${sgn(v)}=${s}$이므로 $a=${a}$이다. $x^2$의 계수에서 $b${sgn(q)}=${a}$이므로 $b=${b}$이다. $x$의 계수에서 $${qq}b+k=${m + u}$이므로 $k=${k}$이다.`,
          ],
        };
      },
      check([m, r, q, s]) {
        const f = minus(
          plus(product(E(`x^2+${m}`), E("x+a")), E(r)),
          plus(product(E(`x^2${q}x`), E("x+b")), E(`kx${s}`)),
        );
        const [a, b, k] = solve(identity(f), ["a", "b", "k"]).map((v) =>
          int(n(Number(v.n), Number(v.d))),
        );
        return res(k, eq("a", a), eq("b", b));
      },
    }),
    spec({
      key: "common-remainder",
      format: "단답형",
      difficulty: "심화중",
      title: "나머지가 같은 두 삼차식",
      ability: "reasoning",
      plan: "두 식의 차가 나누는 식으로 나누어떨어짐을 이용하여 나누는 식을 찾는다.",
      why: "나머지가 같다는 조건을 두 식의 차로 바꾸는 발상과 이어지는 나눗셈이 필요하다.",
      concepts: [2, 3],
      pre: [MINUS, COMMON],
      prompt:
        "$x^2$의 계수가 $1$인 이차식 $B$에 대하여 두 다항식 $@$, $@$를 $B$로 나누었을 때의 나머지가 같다. 그 나머지를 구하시오.",
      args: [
        ["x^2+2x-1", "x+3", 2, "x+4"],
        ["x^2-x+3", "x-1", -3, "2x+1"],
        ["x^2+4", "x+2", 3, "-x+5"],
        ["x^2-3x-2", "x+5", -2, "3x-4"],
        ["x^2+x+5", "x-4", 4, "-2x+3"],
      ],
      make(b, q, k, r) {
        const [B, Q, R] = [p(b), p(q), p(r)];
        const F = B.times(Q).plus(R);
        const G = B.times(Q.minus(k)).plus(R);
        const D = F.minus(G);
        return {
          branch: k > 0 ? "차의 계수가 양수" : "차의 계수가 음수",
          slots: [F.tex, G.tex],
          answer: `$${r}$`,
          steps: [
            `나머지가 같으므로 두 관계식을 변끼리 빼면 나머지가 없어지고, 두 다항식의 차는 $B$로 나누어떨어진다.`,
            `앞의 식에서 뒤의 식을 빼면 $${D.tex}=${k}(${b})$이다. $B$는 $x^2$의 계수가 $1$인 이차식이므로 $B=${b}$이다.`,
            `${trail(F, B)} 따라서 구하는 나머지는 $${r}$이다.`,
          ],
        };
      },
      check([F, G]) {
        const D = minus(E(F), E(G));
        need(degree(D) === 2);
        const k = int(coef(D, "x", 2));
        const B = divide(D, n(k))[0];
        const [r, s] = [divide(E(F), B)[1], divide(E(G), B)[1]];
        need(same(r, s));
        return res(r, D, B);
      },
    }),
    spec({
      key: "all-exact-quadratic-divisors",
      format: "서술형",
      difficulty: "심화중",
      title: "삼차식을 나누어떨어지게 하는 이차식 모두",
      ability: "reasoning",
      plan: "문자가 든 채로 나누어 두 조건을 세우고 약수를 모두 조사한다.",
      why: "나머지의 두 계수를 함께 0으로 만드는 정수를 약수의 조건으로 줄여 조사해야 한다.",
      concepts: [1, 2],
      pre: [DIVISORS, PUT],
      prompt:
        "두 정수 $a$, $b$에 대하여 $x^3@x@$이 $x^2+ax+b$로 나누어떨어진다. 순서쌍 $(a, b)$를 모두 구하고, 그 과정을 서술하시오.",
      args: [
        [-7, 6],
        [-1, -6],
        [-13, 12],
        [2, 3],
        [-3, 2],
      ],
      make(m, q) {
        const all = divisors(q).flatMap((d) => [d, -d]);
        const good = all
          .filter((a) => a ** 3 + m * a + q === 0)
          .sort((s, t) => s - t);
        const pairs = good.map((a) => `$${pt(a, m + a * a)}$`).join(", ");
        const mm = m === 1 ? "+" : m === -1 ? "-" : sgn(m);
        return {
          branch: good.length > 1 ? "순서쌍이 여럿" : "순서쌍이 하나",
          slots: [sgn(m), sgn(q)],
          answer: pairs,
          steps: [
            `삼차식에 $x^2$의 항이 없으므로 몫은 $x-a$이다.`,
            [
              `$(x^2+ax+b)(x-a)=x^3+(b-a^2)x-ab$이므로 $b-a^2=${m}$, $ab=${-q}$이다.`,
              `나누는 식과 몫의 곱을 전개하여 계수를 견주었다.`,
              `직접 나누어 나머지의 두 계수를 $0$으로 놓아도 된다.`,
              `몫의 상수항의 부호를 반대로 정하였다.`,
            ],
            [
              `첫째 식에서 $b=a^2${sgn(m)}$을 둘째 식에 대입하면 $a^3${mm}a${sgn(q)}=0$이다. 이 식을 $a(a^2${sgn(m)})=${-q}$로 고치면 정수 $a$는 $${Math.abs(q)}$의 약수이거나 약수에 음의 부호를 붙인 수이다.`,
              `한 문자를 없애 $a$에 대한 식을 얻었다.`,
              `$ab=${-q}$를 만족하는 정수의 순서쌍을 먼저 모두 적고 걸러도 된다.`,
              `음의 정수를 조사하지 않았다.`,
            ],
            [
              `이 수들을 차례로 대입하면 등식이 성립하는 것은 ${good.map((a) => `$a=${a}$`).join(", ")}뿐이다. $b=a^2${sgn(m)}$에서 ${good.map((a) => `$a=${a}$이면 $b=${m + a * a}$`).join("이고, ")}이다.`,
              `조건을 만족하는 $a$의 값을 하나 찾았다.`,
              `찾은 $a$의 값으로 직접 나누어 나머지가 $0$임을 확인해도 된다.`,
              `조건을 만족하는 값을 하나만 찾고 조사를 멈추었다.`,
            ],
            `따라서 구하는 순서쌍은 ${pairs}이다.`,
          ],
        };
      },
      check([m, q]) {
        const [u, v] = [int(coef(E(`x^3${m}x${q}`), "x", 1)), int(q)];
        const all = range(-60, 60).flatMap((a) => {
          const b = u + a * a;
          return a * b === -v ? [[a, b]] : [];
        });
        need(all.length > 0);
        return res(
          all.map((t) => `$${pt(...t)}$`).join(", "),
          [eq("b-a^2", u), eq("ab", -v)],
          eq("b", E(`a^2+(${u})`)),
          all.map(([, b]) => eq("b", b)),
        );
      },
    }),
    spec({
      key: "remainder-by-product-of-quadratics",
      format: "서술형",
      difficulty: "심화중",
      title: "두 이차식의 곱으로 나눈 나머지",
      ability: "problem_solving",
      plan: "사차식으로 나눈 나머지를 한 이차식으로 묶어 쓰고 다른 이차식으로 다시 나눈다.",
      why: "나머지의 꼴을 정해 미지수를 줄이고 두 이차식의 차를 이용해야 한다.",
      concepts: [2, 3],
      pre: [EXPAND, EQUATION],
      prompt:
        "다항식 $f(x)$를 $x^2+@$로 나누었을 때의 나머지가 $@$이고, $x^2-@$로 나누었을 때의 나머지가 $@$이다. $f(x)$를 $(x^2+@)(x^2-@)$로 나누었을 때의 나머지를 구하고, 그 과정을 서술하시오.",
      args: [
        [1, "x+3", "3x+1", 1],
        [2, "2x-1", "-x+8", 1],
        [1, "-x+4", "5x-5", 2],
        [3, "x-2", "9x+6", 1],
        [2, "3x+5", "-5x+13", 2],
      ],
      make(c, r, s, d) {
        const gap = c + d;
        const L = p(s).minus(p(r)).over(gap);
        const last = X.pow(2).plus(c).times(L).plus(p(r));
        const plusR = `${r.startsWith("-") ? "" : "+"}${r}`;
        return {
          branch:
            L.at("x", 1).n > 0
              ? "삼차항의 계수가 양수"
              : "삼차항의 계수가 음수",
          slots: [c, r, d, s, c, d],
          answer: `$${last.tex}$`,
          steps: [
            `사차식으로 나눈 나머지는 삼차 이하의 식이다. $f(x)$를 $x^2+${c}$로 나눈 나머지가 $${r}$이므로 구하는 나머지는 일차 이하의 식 $L$을 써서 $(x^2+${c})L${plusR}$로 나타낼 수 있다.`,
            [
              `$x^2+${c}=(x^2-${d})+${gap}$이므로 이 식을 $x^2-${d}$로 나눈 나머지는 $${gap}L${plusR}$이다.`,
              `구하는 나머지를 다른 이차식으로 다시 나누려 하였다.`,
              `$L$을 $ax+b$로 놓고 전개하여 나누어도 된다.`,
              `$(x^2+${c})L$이 $x^2-${d}$로 나누어떨어진다고 보았다.`,
            ],
            [
              `이것이 $${s}$와 같으므로 $${gap}L=${p(s).minus(p(r)).tex}$이고, $L=${L.tex}$이다.`,
              `두 나머지를 같게 놓는 식을 세웠다.`,
              `$x$의 계수와 상수항을 따로 견주어도 된다.`,
              `두 나머지의 차를 $${gap}$으로 나누지 않았다.`,
            ],
            [
              `$(x^2+${c})(${L.tex})${plusR}=${last.tex}$이다.`,
              `구한 일차식을 나머지의 식에 대입하였다.`,
              `전개한 식을 두 이차식으로 각각 나누어 확인해도 된다.`,
              `마지막에 $${r}$을 더하지 않았다.`,
            ],
            `따라서 구하는 나머지는 $${last.tex}$이다.`,
          ],
        };
      },
      check([c, r, d, s, u, v]) {
        need(c === u && d === v);
        const f = E("ex^3+gx^2+hx+k");
        // 삼차식의 계수 넷을 미지수로 두고 두 나머지의 조건을 한꺼번에 푼다.
        const down = (m: number) => E(`(h+(${m})e)x+(k+(${m})g)`);
        const rows = [
          ...identity(minus(down(-int(c)), plus(E(r), n(0)))),
          ...identity(minus(down(int(d)), plus(E(s), n(0)))),
        ];
        const got = solve(rows, ["e", "g", "h", "k"]).map((w) =>
          int(n(Number(w.n), Number(w.d))),
        );
        const last = ["e", "g", "h", "k"].reduce(
          (t, l, i) => put(t, l, got[i]),
          f,
        );
        const gap = int(c) + int(d);
        const L = divide(last, E(`x^2+${c}`))[0];
        return res(last, plus(scale(E("L"), gap), E(r)), eq("L", L), last);
      },
    }),
    /* ── 심화상 ── */
    spec({
      key: "integers-dividing-quadratic-value",
      format: "객관식",
      difficulty: "심화상",
      title: "이차식의 값으로 나누어떨어지는 정수",
      ability: "reasoning",
      plan: "나머지인 일차식에 알맞은 식을 곱해 상수의 약수로 줄이고 후보를 다시 확인한다.",
      why: "나머지가 일차식이라 약수 조건이 바로 나오지 않아 필요한 조건을 만들고 거꾸로 확인해야 한다.",
      concepts: [2],
      pre: [DIVISORS, "m3-02-01-c5"],
      prompt: "$\\dfrac{@}{@}$의 값이 정수가 되도록 하는 정수 $n$의 개수는?",
      args: [
        [1, 3, 2],
        [2, 2, 1],
        [1, 2, 4],
        [2, 4, 3],
        [1, 7, 1],
      ],
      make(c, e, a) {
        const N = P.v("n");
        const B = N.pow(2).plus(c);
        const A = B.times(N.plus(a)).plus(N).plus(e);
        const m = c + e * e;
        const tried = range(-60, 60).filter((v) => m % (v * v + c) === 0);
        const good = tried.filter((v) => (v + e) % (v * v + c) === 0);
        const bad = tried.filter((v) => !good.includes(v));
        const r = good.length;
        return {
          branch:
            c === 1 ? "분모가 1이 되는 경우가 있음" : "분모가 늘 1보다 큼",
          slots: [A.tex, B.tex],
          answer: `$${r}$`,
          steps: [
            `분자를 분모로 나누면 $${A.tex}=(${B.tex})(n+${a})+n+${e}$이므로 $n+${e}$가 $${B.tex}$의 배수이면 된다.`,
            `이때 $(n+${e})(n-${e})=n^2-${e * e}$도 $${B.tex}$의 배수이고, $n^2-${e * e}=(${B.tex})-${m}$이므로 $${B.tex}$는 $${m}$의 약수이다. 이를 만족하는 정수 $n$은 ${list(tried)}이다.`,
            `거꾸로 이 수들이 $n+${e}$에 대한 조건을 만족하는지 확인한다. ${bad.length ? `${list(bad)}은 $n+${e}$가 $${B.tex}$의 배수가 아니므로 버린다. ` : ""}남는 것은 ${list(good)}이므로 정수 $n$의 개수는 $${r}$이다.`.replace(
              "$은 $n+",
              "$일 때에는 $n+",
            ),
          ],
          wrong: place(
            [
              [
                good.filter((v) => v > 0).length || r + 5,
                "자연수인 경우만 세었다.",
              ],
              [r - 1 || r + 6, "분자의 나머지가 $0$이 되는 경우를 빠뜨렸다."],
            ],
            [
              [tried.length, "후보를 거꾸로 확인하지 않았다."],
              [divisors(m).length, "상수의 약수의 개수를 답으로 썼다."],
              [r + 1, "확인할 때 한 수를 잘못 남겼다."],
              [r + 2, "확인할 때 두 수를 잘못 남겼다."],
              [r + 3, "음수를 양수와 같게 보고 확인했다."],
              [r + 4, "후보를 세는 과정에서 거듭 세었다."],
            ],
            (a + e) % 3,
          ),
        };
      },
      check([A, B]) {
        const [f, g] = [E(A), E(B)];
        const all = range(-100, 100).filter(
          (v) => at(f, "n", v) % at(g, "n", v) === 0,
        );
        const R = divide(f, g, "n")[1];
        return res(all.length, R);
      },
    }),
    spec({
      key: "count-of-possible-divisors",
      format: "객관식",
      difficulty: "심화상",
      title: "나머지가 정해진 나눗셈의 나누는 식의 개수",
      ability: "reasoning",
      plan: "나머지를 뺀 식을 인수분해하고 차수 조건을 만족하는 인수를 모두 센다.",
      why: "나누는 식의 차수를 스스로 제한하고 같은 인수가 겹치는 경우까지 빠짐없이 세어야 한다.",
      concepts: [2, 3],
      pre: [COMMON, "m3-02-02-c2"],
      prompt:
        "$@$를 최고차항의 계수가 $1$인 다항식 $B$로 나누었을 때의 나머지가 $@$이다. 다항식 $B$의 개수는?",
      args: [
        [2, 3, "x+4"],
        [1, 1, "2x-5"],
        [-1, 4, "3"],
        [2, 2, "7"],
        [-3, 5, "-x+2"],
      ],
      make(s, t, r) {
        const R = p(r);
        const F = X.times(X.minus(s)).times(X.minus(t));
        const A = F.plus(R);
        const low = R.deg() + 1;
        const roots = [0, s, t];
        const seen = new Map<string, number>();
        for (const mask of range(1, 7)) {
          const pick = roots.filter((_, i) => mask & (1 << i));
          const k = pick
            .slice()
            .sort((u, v) => u - v)
            .join("|");
          seen.set(k, pick.length);
        }
        const by = (d: number) =>
          [...seen.values()].filter((v) => v === d).length;
        const total = range(low, 3).reduce((sum, d) => sum + by(d), 0);
        const every = seen.size;
        const inner = X.minus(s).times(X.minus(t));
        const factor =
          s === t
            ? `x(${X.minus(s).tex})^2`
            : `x(${X.minus(s).tex})(${X.minus(t).tex})`;
        return {
          branch: R.deg()
            ? s === t
              ? "일차식인 나머지와 겹친 인수"
              : "일차식인 나머지"
            : "상수인 나머지",
          slots: [A.tex, r],
          answer: `$${total}$`,
          steps: [
            `나머지를 뺀 식 $${F.tex}$은 $B$로 나누어떨어진다. 이를 인수분해하면 $x(${inner.tex})=${factor}$이므로 $B$는 이 식의 인수이다.`,
            `나머지 $${r}$은 ${R.deg() ? "일차식" : "$0$이 아닌 상수"}이므로 $B$는 ${R.deg() ? "이차 이상" : "일차 이상"}의 식이어야 한다.`,
            `최고차항의 계수가 $1$인 인수는 ${R.deg() ? "" : `일차식이 $${by(1)}$개, `}이차식이 $${by(2)}$개, 삼차식이 $${by(3)}$개이다. 따라서 $B$의 개수는 $${total}$이다.`,
          ],
          wrong: place(
            [
              [total - 1, "나머지를 뺀 식 자신을 빠뜨렸다."],
              [by(2), "이차식인 경우만 세었다."],
              [by(3), "나머지를 뺀 식 자신만 나누는 식으로 보았다."],
            ],
            [
              R.deg()
                ? [every, "나머지와 차수가 같은 일차식까지 세었다."]
                : [total + 1, "상수 $1$도 나누는 식으로 세었다."],
              [every + 1, "상수와 일차식까지 모두 세었다."],
              [total + 2, "같은 인수를 서로 다른 것으로 세었다."],
              [total + 3, "인수의 차례를 바꾼 것도 따로 세었다."],
              [total + 4, "인수의 상수배도 다른 식으로 세었다."],
            ],
            t % 3,
          ),
        };
      },
      check([A, R]) {
        const F = minus(E(A), E(R));
        const roots = range(-20, 20).filter((v) => at(F, "x", v) === 0);
        // 계수가 정수인 나누는 식을 근의 조합으로 만들어 실제로 나누어 본다.
        const linear = roots.map((v) => E(`x-(${v})`));
        const pool = [
          ...linear,
          ...linear.flatMap((u, i) => linear.slice(i).map((v) => times(u, v))),
          F,
        ];
        const good = pool.filter((B) => {
          const [, r] = divide(E(A), B);
          return same(r, E(R)) && degree(E(R)) < degree(B);
        });
        return res(good.length, F);
      },
    }),
    spec({
      key: "possible-common-divisors",
      format: "단답형",
      difficulty: "심화상",
      title: "두 식의 값의 최대공약수로 가능한 수",
      ability: "problem_solving",
      plan: "나눗셈의 나머지로 최대공약수를 상수의 약수로 줄이고 모두 나타남을 확인한다.",
      why: "식의 나눗셈을 수의 공약수와 잇고, 가능한 값이 실제로 모두 나타나는지도 밝혀야 한다.",
      concepts: [2],
      pre: ["m1-01-03-c2", DIVISORS],
      prompt:
        "자연수 $n$에 대하여 두 수 $@$, $@$의 최대공약수를 $d$라 하자. $n$이 모든 자연수의 값을 가질 때, $d$로 가능한 모든 값의 합을 구하시오.",
      args: [
        [2, 3, 6],
        [3, 1, 10],
        [2, 5, -8],
        [1, 4, 12],
        [4, 5, -15],
      ],
      make(k, j, r) {
        const N = P.v("n");
        const L = N.plus(k);
        const A = L.times(N.plus(j)).plus(r);
        const c = Math.abs(r);
        const all = divisors(c);
        const s = all.reduce((u, v) => u + v, 0);
        return {
          branch: r > 0 ? "나머지가 양수" : "나머지가 음수",
          slots: [A.tex, L.tex],
          answer: `$${s}$`,
          steps: [
            `앞의 식을 뒤의 식으로 나누면 $${A.tex}=(${L.tex})(n+${j})${sgn(r)}$이다. $d$는 두 수를 모두 나누므로 $${c}$도 나눈다. 따라서 $d$는 $${c}$의 약수이다.`,
            `거꾸로 $${L.tex}$와 $${c}$의 공약수는 $${A.tex}$도 나누므로, $d$는 $${L.tex}$와 $${c}$의 최대공약수와 같다. $${c}$의 약수 $e$에 대하여 $${L.tex}=${c}+e$가 되도록 $n$을 정하면 $n$은 자연수이고 $d=e$이다.`,
            `그러므로 $${c}$의 약수가 모두 $d$의 값이 될 수 있고, 구하는 합은 $${all.join("+")}=${s}$이다.`,
          ],
        };
      },
      check([A, B]) {
        const gcd = (u: number, v: number): number => (v ? gcd(v, u % v) : u);
        const [f, g] = [E(A), E(B)];
        const seen = new Set(
          range(1, 120).map((v) => gcd(at(f, "n", v), at(g, "n", v))),
        );
        const r = divide(f, g, "n")[1];
        const s = [...seen].reduce((u, v) => u + v, 0);
        return res(s, Math.abs(int(r)), g, s);
      },
    }),
    spec({
      key: "remainder-of-a-power",
      format: "단답형",
      difficulty: "심화상",
      title: "다항식의 거듭제곱의 나머지",
      ability: "problem_solving",
      plan: "나머지의 거듭제곱으로 바꾼 뒤 제곱할 때마다 차수를 낮춘다.",
      why: "알 수 없는 다항식의 거듭제곱을 나머지만의 계산으로 바꾸고 되풀이되는 꼴을 찾아야 한다.",
      concepts: [2, 3],
      pre: ["m2-01-05-c1", "m3-02-01-c3"],
      prompt:
        "다항식 $f(x)$를 $x^2+1$로 나누었을 때의 나머지가 $@$이다. $\\{f(x)\\}^{@}$을 $x^2+1$로 나누었을 때의 나머지를 구하시오.",
      args: [
        ["x+1", 8],
        ["x-1", 10],
        ["x+1", 6],
        ["x-1", 12],
        ["x+1", 14],
      ],
      make(r, m) {
        const half = m / 2;
        const u = r === "x+1" ? 2 : -2;
        // (ux)^half 에서 x^2을 -1로 바꾼다.
        const sign = Math.floor(half / 2) % 2 ? -1 : 1;
        const c = u ** half * sign;
        const last = half % 2 ? X.times(c) : P.num(c);
        const odd = half % 2;
        const e = (half - odd) / 2;
        return {
          branch: odd ? "나머지가 일차식" : "나머지가 상수",
          slots: [r, m],
          answer: `$${last.tex}$`,
          steps: [
            `$f(x)$를 $x^2+1$로 나눈 몫을 $Q$라 하면 $f(x)=(x^2+1)Q+(${r})$이다. 거듭제곱을 전개하면 $(${r})^{${m}}$을 뺀 나머지 항은 모두 $x^2+1$을 인수로 가지므로 $(${r})^{${m}}$의 나머지를 구하면 된다.`,
            `$(${r})^2=x^2${sgn(u)}x+1$이므로 이를 $x^2+1$로 나눈 나머지는 $${u}x$이다. 따라서 $(${r})^{${m}}$의 나머지는 $(${u}x)^{${half}}=${u ** half}x^{${half}}$의 나머지와 같다.`,
            `$x^2=(x^2+1)-1$이므로 $x^2$의 나머지는 $-1$이고, $x^{${2 * e}}$의 나머지는 $(-1)^{${e}}=${sign}$이다. 그러므로 구하는 나머지는 $${last.tex}$이다.`,
          ],
        };
      },
      check([r, m]) {
        // 한 번 곱할 때마다 나누어 차수를 낮춘다.
        const B = E("x^2+1");
        need(int(m) > 0);
        let out = n(1);
        for (let i = 0; i < int(m); i++) out = divide(times(out, E(r)), B)[1];
        return res(out, divide(power(E(r), 2), B)[1]);
      },
    }),
    spec({
      key: "uniqueness-of-division",
      format: "서술형",
      difficulty: "심화상",
      title: "몫과 나머지가 하나뿐인 이유",
      ability: "reasoning",
      plan: "두 가지로 나누어진다고 놓고 양변의 차수를 견주어 같음을 보인 뒤 계수를 정한다.",
      why: "나눗셈의 결과가 하나뿐임을 차수로 증명하고 그 사실을 근거로 계수를 정해야 한다.",
      concepts: [1, 2, 3],
      pre: [MINUS, EXPAND],
      prompt:
        "다항식을 이차식 $B$로 나누었을 때의 몫과 나머지가 각각 하나뿐임을 차수를 이용하여 설명하시오. 또 이를 이용하여 $@=(@)(ax+b)+cx+d$를 만족하는 상수 $a$, $b$, $c$, $d$의 값을 구하시오.",
      args: [
        ["2x-1", "x^2+3", "4x+5"],
        ["x+4", "x^2-x+1", "-2x+3"],
        ["3x+2", "x^2-2", "x-7"],
        ["x-5", "x^2+2x-1", "6x+1"],
        ["-x+3", "x^2+x+4", "2x-9"],
      ],
      make(q, b, r) {
        const [Q, B, R] = [p(q), p(b), p(r)];
        const A = Q.times(B).plus(R);
        const [u, v] = [Q.at("x", 1).n, Q.at("x", 0).n];
        const [s, t] = [R.at("x", 1).n, R.at("x", 0).n];
        return {
          branch: B.at("x", 1).zero
            ? "나누는 식에 일차항이 없음"
            : "나누는 식에 일차항이 있음",
          slots: [A.tex, b],
          answer: `$a=${u}$, $b=${v}$, $c=${s}$, $d=${t}$`,
          steps: [
            `어떤 다항식을 $B$로 나눈 결과가 $BQ+R$와 $BS+T$의 두 가지라고 한다. $R$와 $T$는 일차 이하의 식이다.`,
            [
              `두 식이 같으므로 $B(Q-S)=T-R$이다. $Q-S$가 $0$이 아니면 좌변은 이차 이상의 식이고, 우변은 일차 이하의 식이므로 같을 수 없다.`,
              `두 결과를 같게 놓고 한 변으로 모았다.`,
              `몫의 최고차항이 다르면 곱의 최고차항도 다름을 써서 보여도 된다.`,
              `두 식이 같으면 몫도 같다고 이유 없이 썼다.`,
            ],
            [
              `따라서 $Q-S=0$이고, 이때 $T-R=0$이다. 그러므로 $Q=S$, $R=T$가 되어 몫과 나머지는 각각 하나뿐이다.`,
              `몫이 같음을 이끌어 냈다.`,
              `나머지가 다르다고 놓고 같은 모순을 보여도 된다.`,
              `나머지도 같다는 것을 밝히지 않았다.`,
            ],
            [
              `$cx+d$는 일차 이하의 식이므로 $ax+b$와 $cx+d$는 나눗셈의 몫과 나머지이다. 실제로 나누면 ${trail(A, B)}`,
              `주어진 등식을 나눗셈의 관계식으로 보았다.`,
              `우변을 전개하여 양변의 계수를 견주어도 된다.`,
              `몫의 상수항을 구할 때 부호를 잘못 정하였다.`,
            ],
            `몫은 $${q}$, 나머지는 $${r}$이므로 $a=${u}$, $b=${v}$, $c=${s}$, $d=${t}$이다.`,
          ],
        };
      },
      check([A, B]) {
        const [Q, R] = divide(E(A), E(B));
        const [a, b] = [1, 0].map((e) => int(coef(Q, "x", e)));
        const [c, d] = [1, 0].map((e) => int(coef(R, "x", e)));
        return res(
          `$a=${a}$, $b=${b}$, $c=${c}$, $d=${d}$`,
          E("T-R"),
          E("Q-S"),
          R,
        );
      },
    }),
    spec({
      key: "square-values-of-quartic",
      format: "서술형",
      difficulty: "심화상",
      title: "사차식의 값이 제곱수가 되는 자연수",
      ability: "reasoning",
      plan: "사차식에 가장 가까운 이차식의 제곱을 찾아 이웃한 제곱수 사이에 가둔다.",
      why: "몫과 나누는 식이 같은 나눗셈을 만들고, 제곱수 사이에 다른 제곱수가 없음을 이용해야 한다.",
      concepts: [2, 3],
      pre: ["m3-02-01-c3", "m2-02-01-c7"],
      prompt:
        "자연수 $n$에 대하여 $@$이 어떤 자연수의 제곱이 되도록 하는 $n$의 값을 모두 구하고, 없으면 없다고 쓰시오. 또 그 이유를 서술하시오.",
      args: [
        ["n^2+n+1", "-n+4"],
        ["n^2+2n+3", "-2n+10"],
        ["n^2+2n+2", "n+1"],
        ["n^2+n+2", "-3n+9"],
        ["n^2+3", "-n+6"],
      ],
      make(g, r) {
        const [G, R] = [p(g), p(r)];
        const A = G.times(G).plus(R);
        const [u, v] = [R.at("n", 1).n, R.at("n", 0).n];
        const hit = -v / u;
        const ok = Number.isInteger(hit) && hit > 0;
        const above = G.times(2).plus(1).minus(R);
        const below = G.times(2).minus(1).plus(R);
        const [hi, lo] = [above, below].map((s) => s.put("n", 1).n);
        return {
          branch: ok ? "제곱수가 되는 값이 있음" : "제곱수가 되는 값이 없음",
          slots: [A.tex],
          answer: ok ? `$${hit}$` : "없다",
          steps: [
            [
              `$n^3$과 $n^2$의 계수가 맞도록 이차식을 정하면 $(${g})^2=${G.times(G).tex}$이다. 따라서 주어진 식은 $(${g})^2+(${r})$이다.`,
              `주어진 식을 이차식의 제곱과 일차 이하의 식의 합으로 나타내려 하였다.`,
              `이차식을 $n^2+an+b$로 놓고 전개하여 계수를 견주어도 된다.`,
              `이차식의 제곱을 전개할 때 $n^2$의 계수를 잘못 구하였다.`,
            ],
            `$G=${g}$로 놓고 주어진 식이 $(G-1)^2$과 $(G+1)^2$ 사이에 있음을 보인다.`,
            [
              `$(G+1)^2$에서 주어진 식을 빼면 $${above.tex}$이고, 주어진 식에서 $(G-1)^2$을 빼면 $${below.tex}$이다. $n\\ge 1$에서 $n$이 커지면 두 식의 값도 커지고, $n=1$일 때의 값이 각각 $${hi}$, $${lo}$이므로 모두 양수이다.`,
              `이웃한 두 제곱수 가운데 하나와의 차를 바르게 구하였다.`,
              `일차 이하의 식의 절댓값이 $2G-1$보다 작음을 보여도 된다.`,
              `한쪽 제곱수와만 견주었다.`,
            ],
            [
              `$(G-1)^2$과 $(G+1)^2$ 사이에 있는 자연수의 제곱은 $G^2$뿐이므로 주어진 식이 제곱수이려면 $${r}=0$이어야 한다. ${ok ? `이를 풀면 $n=${hit}$이다.` : `그런데 $n$이 자연수이면 $${r}$은 양수이므로 이를 만족하는 $n$이 없다.`}`,
              `사이에 있는 제곱수가 하나뿐임을 밝혔다.`,
              `이웃한 두 자연수의 제곱 사이에는 제곱수가 없음을 두 번 써도 된다.`,
              `몇 개의 수만 대입해 보고 결론을 내렸다.`,
            ],
            ok
              ? `따라서 구하는 $n$의 값은 $${hit}$뿐이다.`
              : `따라서 조건을 만족하는 자연수 $n$은 없다.`,
          ],
        };
      },
      check([A]) {
        const f = E(A);
        const good = range(1, 200).filter((v) => {
          const w = at(f, "n", v);
          const t = Math.round(Math.sqrt(w));
          return t * t === w;
        });
        // 사차식에서 이차식을 다시 세운다.
        const [b, c] = [3, 2].map((e) => int(coef(f, "n", e)));
        const h = b / 2;
        const k = (c - h * h) / 2;
        need(Number.isInteger(h) && Number.isInteger(k));
        const G = E(`n^2+(${h})n+(${k})`);
        const R = minus(f, power(G, 2));
        need(degree(R, "n") < 2);
        return res(
          good.length ? good.map((v) => `$${v}$`).join(", ") : "없다",
          power(G, 2),
          [
            minus(power(plus(G, n(1)), 2), f),
            minus(f, power(minus(G, n(1)), 2)),
          ],
          R,
        );
      },
    }),
  ],
};
