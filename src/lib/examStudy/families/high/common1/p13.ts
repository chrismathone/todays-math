/** HC10113 여러 가지 인수분해 2: 인수정리, 한 문자로 정리, 문자를 돌려 쓰는 식, 대칭인 사차식 */
import {
  E,
  at,
  cells,
  coef,
  coefOf,
  degree,
  divide,
  divisors,
  eq,
  int,
  ints,
  isNil,
  minus,
  n,
  need,
  only,
  plus,
  primes,
  product,
  put,
  quadPairs,
  range,
  rat,
  res,
  same,
  scale,
  squareRoot,
  times,
  type Sum,
} from "../check";
import { P, frac, num, sgn, wrap } from "../mp";
import { spec, type HighLessonSpecs } from "../spec";
import { mulAll, prime, primeFactors, prod, rootOf, span } from "./factor";
import { boxed, list, pt, split } from "./kit";
import { C, V, X, run, value } from "./linear";

const EXPAND = "m2-01-08-c1";
const COMMON = "m3-02-02-c3";
const CROSS = "m3-02-02-c7";
const COMPLETE = "m3-02-02-c5";
const GAP = "m3-02-02-c6";
const ARRANGE = "m3-02-03-c1";
const SUB = "m3-02-03-c2";
const NUMBER = "m3-02-03-c3";
const FOUR = "m3-02-03-c4";
const VALUE = "m3-02-03-c5";
const ZERO = "m3-03-01-c4";
const DIVISORS = "m1-01-02-c5";
const PRIMES = "m1-01-02-c3";
const PAIRS = "m2-03-01-c5";
const POWER = "m1-01-01-c5";

const Y = V("y");
const coefsOf = (f: P) =>
  Array.from({ length: f.deg() + 1 }, (_, i) => f.at("x", f.deg() - i).n);
const lead = (k: number) => (k === 1 ? "+" : k === -1 ? "-" : sgn(k));
const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);
const c4 = (f: Sum, e: number, l = "x") => int(coef(f, l, e));
const rootsIn = (f: Sum, r = 60) =>
  range(-r, r).filter((v) => at(f, "x", v) === 0);
const lineAt = (r: number) => E(`x-(${r})`);
const cof = (f: Sum, m: string) => int(rat(coefOf(f, m)));
const bare = (s: string) => s.replace(/\$/g, "");
/** 다른 문자가 계수에 든 식을 x의 최고차항의 계수가 1인 식으로 나눈 몫. 나머지가 있으면 거절한다. */
const quotient = (a: Sum, b: Sum): Sum => {
  const d = degree(b);
  need(same(coef(b, "x", d), n(1)));
  let rest = a;
  let out = n(0);
  while (!isNil(rest)) {
    const e = degree(rest);
    need(e >= d, "나누어떨어지지 않습니다.");
    const term = times(coef(rest, "x", e), e > d ? E(`x^${e - d}`) : n(1));
    out = plus(out, term);
    rest = minus(rest, times(term, b));
  }
  return out;
};
/** 문자 셋을 돌려 쓰는 검산용 대입 */
const abc = (f: Sum, a: number, b: number, c: number) =>
  int(put(put(put(f, "a", a), "b", b), "c", c));

export const p13: HighLessonSpecs = {
  lesson: "HC10113",
  specs: [
    /* ── 기본 ── */
    spec({
      key: "quadratic-factor-of-a-cubic",
      format: "객관식",
      difficulty: "기본",
      title: "삼차식의 이차식인 인수",
      ability: "calculation",
      plan: "상수항의 약수를 대입하여 일차식인 인수를 찾고 나누어 이차식인 인수를 구한다.",
      why: "값이 0이 되는 정수를 하나 찾으면 나눗셈 한 번으로 끝난다.",
      concepts: [1],
      pre: ["m3-02-02-c1", "m1-03-01-c4"],
      prompt: "다음 중 다항식 $@$의 인수인 것은?",
      args: [
        [1, 3, 4],
        [2, -1, 3],
        [-1, 2, 5],
        [-2, -3, 6],
        [3, 1, 2],
      ],
      make(r, p, k) {
        const G = C(1, p, k);
        const F = X.minus(r).times(G);
        const cs = coefsOf(F);
        return {
          branch: r > 0 ? "값이 0이 되는 수가 양수" : "값이 0이 되는 수가 음수",
          slots: [F.tex],
          answer: `$${G.tex}$`,
          steps: [
            `$f(x)=${F.tex}$라 하고 상수항 $${-r * k}$의 약수를 대입하면 $f(${r})=${run(cs, r)}$이므로 $${X.minus(r).tex}$는 $f(x)$의 인수이다.`,
            `$f(x)$를 $${X.minus(r).tex}$로 나눈 몫은 $${G.tex}$이므로 $f(x)=${prod(X.minus(r), G)}$이다.`,
            `$${G.tex}$는 정수의 범위에서 더 나눌 수 없으므로 보기 가운데 인수인 것은 $${G.tex}$이다.`,
          ],
          wrong: [
            [C(1, -p, k).tex, "나눗셈에서 일차항의 계수의 부호를 반대로 썼다."],
            [C(1, p, -k).tex, "상수항의 부호를 반대로 썼다."],
            [X.plus(r).tex, "값이 0이 되는 수의 부호를 그대로 붙였다."],
            [
              C(1, p - 2 * r, k).tex,
              "나눗셈에서 빼야 할 수를 더하여 몫을 구했다.",
            ],
            [C(1, p + 1, k).tex, "몫의 일차항의 계수를 잘못 계산했다."],
          ],
        };
      },
      check([F], _, choices) {
        const f = E(F);
        const hit = only(
          choices.filter((c) => isNil(divide(f, E(bare(c)))[1])),
        );
        const r = only(rootsIn(f));
        const [g] = divide(f, lineAt(r));
        return res(hit, eq(`f(${r})`, 0), lineAt(r), g);
      },
    }),
    spec({
      key: "arrange-by-the-lower-degree-letter",
      format: "객관식",
      difficulty: "기본",
      title: "차수가 낮은 문자로 정리하여 묶기",
      ability: "understanding",
      plan: "차수가 낮은 문자에 대하여 정리하고 남은 이차식을 인수분해하여 공통인수로 묶는다.",
      why: "어떤 문자로 정리할지만 정하면 공통인수가 바로 드러난다.",
      concepts: [2],
      pre: [ARRANGE, COMMON],
      prompt:
        "다항식 $@$를 인수분해하면 $(x+a)(x+by+c)$일 때, 상수 $a$, $b$, $c$에 대하여 $a+b-c$의 값은?",
      args: [
        [2, 1, 3, 1],
        [-1, 2, 4, 2],
        [3, -1, -2, 3],
        [-4, 1, -1, 1],
        [1, 3, -5, 2],
      ],
      make(a, b, c, under) {
        const [A, B] = [X.plus(a), X.plus(Y.times(b)).plus(c)];
        const F = A.times(B);
        const G = C(1, a + c, a * c);
        const yA = Y.times(b).times(A);
        const out = a + b - c;
        return {
          branch:
            b > 0
              ? "차수가 낮은 문자의 계수가 양수"
              : "차수가 낮은 문자의 계수가 음수",
          slots: [F.tex],
          answer: `$${out}$`,
          steps: [
            `$x$에 대하여는 이차식이고 $y$에 대하여는 일차식이므로 $y$에 대하여 정리한다. $y$가 들어 있는 항은 $${yA.tex}=${b === 1 ? "" : b === -1 ? "-" : b}y(${A.tex})$이다.`,
            `$y$가 없는 항은 $${G.tex}=${prod(A, X.plus(c))}$이다.`,
            `두 부분에 공통인 $${A.tex}$로 묶으면 주어진 식은 $(${A.tex})(${B.tex})$이다. 따라서 $a=${a}$, $b=${b}$, $c=${c}$이고 $a+b-c=${out}$이다.`,
          ],
          wrong: split(
            out,
            [
              [a + b + c, "마지막 상수를 빼지 않고 더했다."],
              [c + b - a, "두 일차식의 상수항을 서로 바꾸었다."],
              [a - b - c, "문자의 계수의 부호를 반대로 보았다."],
              [out + 1, "상수항을 두 수의 곱으로 나눌 때 잘못 골랐다."],
              [-a + b - c, "묶어 낸 일차식의 부호를 반대로 썼다."],
            ],
            under,
          ),
        };
      },
      check([F]) {
        const f = E(F);
        const a = only(range(-20, 20).filter((v) => isNil(put(f, "x", -v))));
        const g = quotient(f, E(`x+(${a})`));
        const [b, c] = [cof(g, "y"), int(put(put(g, "x", 0), "y", 0))];
        return res(
          a + b - c,
          put(f, "y", 0),
          eq("a", a),
          eq("b", b),
          eq("c", c),
        );
      },
    }),
    spec({
      key: "cubic-into-three-linear-factors",
      format: "단답형",
      difficulty: "기본",
      title: "세 일차식의 곱으로 나누어지는 삼차식",
      ability: "calculation",
      plan: "값이 0이 되는 정수로 한 번 나누고 남은 이차식을 다시 인수분해한다.",
      why: "일차식인 인수 하나를 찾은 뒤에는 이차식의 인수분해만 남는다.",
      concepts: [1],
      pre: [CROSS, "m1-03-01-c4"],
      prompt:
        "다항식 $@$를 인수분해하면 $(x+a)(x+b)(x+c)$일 때, $a<b<c$인 정수 $a$, $b$, $c$에 대하여 $ab-c$의 값을 구하시오.",
      args: [
        [-3, 1, 2],
        [-4, -1, 2],
        [1, 3, 5],
        [-5, -2, -1],
        [-1, 4, 6],
      ],
      make(a, b, c) {
        const roots = [a, b, c];
        const r = [1, -1, 2, -2].find((v) => roots.includes(-v))!;
        const rest = roots.filter((v) => v !== -r);
        const F = mulAll(...roots.map((v) => X.plus(v)));
        const G = mulAll(...rest.map((v) => X.plus(v)));
        return {
          branch: a * b * c > 0 ? "상수항이 양수" : "상수항이 음수",
          slots: [F.tex],
          answer: `$${a * b - c}$`,
          steps: [
            `$f(x)=${F.tex}$라 하면 $f(${r})=${run(coefsOf(F), r)}$이므로 $${X.minus(r).tex}$는 $f(x)$의 인수이다.`,
            `$f(x)$를 $${X.minus(r).tex}$로 나눈 몫은 $${G.tex}=${prod(...rest.map((v) => X.plus(v)))}$이다.`,
            `따라서 $f(x)=${prod(...roots.map((v) => X.plus(v)))}$이고, $a<b<c$이므로 $a=${a}$, $b=${b}$, $c=${c}$이다. 그러므로 $ab-c=${a * b - c}$이다.`,
          ],
        };
      },
      check([F]) {
        const rs = rootsIn(E(F));
        need(rs.length === 3);
        const [a, b, c] = rs.map((r) => -r).sort((u, v) => u - v);
        need(same(E(F), product(...rs.map(lineAt))));
        return res(a * b - c, eq("a", a), eq("b", b), eq("c", c));
      },
    }),
    spec({
      key: "cubic-value-at-a-near-round-number",
      format: "단답형",
      difficulty: "기본",
      title: "인수분해하여 구하는 삼차식의 값",
      ability: "calculation",
      plan: "인수정리로 식을 먼저 인수분해하고 대입하여 계산하기 쉬운 수의 곱으로 바꾼다.",
      why: "인수분해한 뒤 수를 대입하면 간단한 곱셈만 남는다.",
      concepts: [5, 1],
      pre: [VALUE, POWER],
      prompt: "$x=@$일 때, 다항식 $@$의 값을 구하시오.",
      args: [
        [98, 2, -1],
        [101, -1, 2],
        [47, 3, 1],
        [99, 1, 4],
        [32, -2, 3],
      ],
      make(v, a, b) {
        const F = X.plus(a).pow(2).times(X.plus(b));
        const [s, t] = [v + a, v + b];
        const G = X.plus(a).times(X.plus(b));
        return {
          branch: a > 0 ? "더하여 간단한 수가 됨" : "빼어 간단한 수가 됨",
          slots: [v, F.tex],
          answer: `$${s * s * t}$`,
          steps: [
            `$f(x)=${F.tex}$라 하면 $f(${-a})=${run(coefsOf(F), -a)}$이므로 $${X.plus(a).tex}$는 $f(x)$의 인수이다.`,
            `$f(x)$를 $${X.plus(a).tex}$로 나눈 몫은 $${G.tex}=${prod(X.plus(a), X.plus(b))}$이므로 $f(x)=${prod(X.plus(a), X.plus(a), X.plus(b))}$이다.`,
            `$x=${v}$를 대입하면 $${X.plus(a).tex}=${s}$, $${X.plus(b).tex}=${t}$이므로 구하는 값은 $${s}^2\\times ${t}=${s * s * t}$이다.`,
          ],
        };
      },
      check([v, F]) {
        const f = E(F);
        const w = int(v);
        const r = only(
          rootsIn(f).filter((t) => at(divide(f, lineAt(t))[0], "x", t) === 0),
        );
        const [g] = divide(f, lineAt(r));
        return res(at(f, "x", w), eq(`f(${r})`, 0), g, w - r);
      },
    }),
    spec({
      key: "explain-quartic-by-two-trials",
      format: "서술형",
      difficulty: "기본",
      title: "인수정리를 두 번 써서 사차식 나누기",
      ability: "understanding",
      plan: "값이 0이 되는 두 정수를 찾아 차례로 나누고 남은 이차식을 확인한다.",
      why: "같은 방법을 두 번 되풀이하며 각 단계의 근거만 밝히면 된다.",
      concepts: [1],
      pre: ["m3-02-02-c1", "m1-03-01-c7"],
      prompt:
        "값이 $0$이 되는 정수를 찾아 다항식 $@$를 계수가 정수인 범위에서 더 나눌 수 없을 때까지 인수분해하고, 그 과정을 서술하시오.",
      args: [
        [1, -2, 1, 3],
        [1, 2, 2, 4],
        [-1, 3, -1, 1],
        [1, -3, 0, 2],
        [-1, 2, 3, 5],
      ],
      make(r, s, p, k) {
        const G = C(1, p, k);
        const H = X.minus(s).times(G);
        const F = X.minus(r).times(H);
        return {
          branch: r * s > 0 ? "두 정수의 부호가 같음" : "두 정수의 부호가 다름",
          slots: [F.tex],
          answer: `$${prod(X.minus(r), X.minus(s), G)}$`,
          steps: [
            [
              `$f(x)=${F.tex}$라 하면 $f(${r})=${run(coefsOf(F), r)}$이므로 $${X.minus(r).tex}$는 $f(x)$의 인수이다.`,
              `상수항의 약수를 대입하였다.`,
              `조립제법의 나머지가 $0$인지 살펴도 된다.`,
              `대입한 값이 $0$이 아닌데 인수로 보았다.`,
            ],
            [
              `$f(x)$를 $${X.minus(r).tex}$로 나누면 몫은 $${H.tex}$이다.`,
              `나눗셈의 식을 바르게 세웠다.`,
              `몫의 계수를 문자로 놓고 비교하여도 된다.`,
              `나눗셈에서 빠진 차수의 자리를 $0$으로 채우지 않았다.`,
            ],
            [
              `이 몫에 $x=${s}$를 대입하면 $${run(coefsOf(H), s)}$이므로 $${X.minus(s).tex}$도 인수이고, 다시 나눈 몫은 $${G.tex}$이다.`,
              `몫에 다시 인수정리를 썼다.`,
              `처음 식에 두 정수를 모두 대입하고 두 일차식의 곱으로 나누어도 된다.`,
              `몫이 삼차식인데 인수분해를 끝냈다.`,
            ],
            [
              `$${G.tex}=0$을 만족시키는 정수가 없으므로 이 이차식은 계수가 정수인 일차식으로 더 나눌 수 없다.`,
              `남은 이차식을 더 나눌 수 있는지 살폈다.`,
              `완전제곱식으로 고쳐 확인하여도 된다.`,
              `남은 이차식을 확인하지 않았다.`,
            ],
            `따라서 $f(x)=${prod(X.minus(r), X.minus(s), G)}$이다.`,
          ],
        };
      },
      check([F]) {
        const f = E(F);
        const rs = rootsIn(f);
        need(rs.length === 2);
        const [g, left] = divide(f, product(...rs.map(lineAt)));
        need(isNil(left) && rootsIn(g).length === 0);
        // 어느 정수로 먼저 나누어도 되므로 해설이 고른 차례를 따른다.
        const first = Math.abs(rs[0]) === 1 ? rs[0] : rs[1];
        const other = rs[0] + rs[1] - first;
        return res(
          times(product(...rs.map(lineAt)), g),
          eq(`f(${first})`, 0),
          times(lineAt(other), g),
          [lineAt(other), g],
          g,
        );
      },
    }),
    spec({
      key: "choose-the-letter-to-arrange",
      format: "서술형",
      difficulty: "기본",
      title: "정리할 문자를 고르는 까닭",
      ability: "reasoning",
      plan: "두 문자의 차수를 견주어 정리할 문자를 고르고 공통인수로 묶은 뒤 제곱의 차를 나눈다.",
      why: "차수를 견주어 문자를 고르는 까닭과 두 번의 인수분해만 설명하면 된다.",
      concepts: [2],
      pre: [ARRANGE, GAP],
      prompt:
        "다항식 $@$를 어느 문자에 대하여 정리하는 것이 좋은지 까닭과 함께 말하고, 인수분해하는 과정을 서술하시오.",
      args: [
        [1, 2],
        [2, 1],
        [-1, 3],
        [3, 2],
        [-2, 5],
      ],
      make(k, p) {
        const [L, M] = [X.plus(Y.times(k)), X.pow(2).minus(p * p)];
        const F = L.times(M);
        const head = k === 1 ? "" : k === -1 ? "-" : `${k}`;
        const out = prod(L, X.plus(p), X.minus(p));
        return {
          branch:
            k > 0
              ? "차수가 낮은 문자의 계수가 양수"
              : "차수가 낮은 문자의 계수가 음수",
          slots: [F.tex],
          answer: `$${out}$`,
          steps: [
            [
              `주어진 식은 $x$에 대하여 삼차식, $y$에 대하여 일차식이다. 차수가 낮은 문자로 정리하면 계수에서 공통인수를 찾기 쉬우므로 $y$에 대하여 정리하는 것이 좋다.`,
              `두 문자의 차수를 견주었다.`,
              `$x$에 대하여 정리하고 두 항씩 묶어도 된다.`,
              `항의 개수만 보고 문자를 골랐다.`,
            ],
            [
              `$y$에 대하여 정리하면 $${F.tex}=${head}(${M.tex})y+(${M.times(X).tex})$이다.`,
              `$y$가 들어 있는 항을 모았다.`,
              `$y$가 없는 항을 먼저 묶어도 된다.`,
              `$y$가 들어 있는 항의 부호를 잘못 옮겼다.`,
            ],
            [
              `$${M.times(X).tex}=x(${M.tex})$이므로 두 부분에 $${M.tex}$이 공통으로 들어 있고, 이것으로 묶으면 $(${L.tex})(${M.tex})$이다.`,
              `남은 부분에서 공통인수를 찾았다.`,
              `$x=${-k}y$를 대입한 값이 $0$임을 이용하여도 된다.`,
              `공통인수로 묶은 뒤 남는 식을 잘못 썼다.`,
            ],
            [
              `$${M.tex}=${prod(X.plus(p), X.minus(p))}$이므로 $${F.tex}=${out}$이다.`,
              `제곱의 차를 인수분해하였다.`,
              `$x$에 $${p}$와 $${-p}$를 대입하여 확인하여도 된다.`,
              `제곱의 차를 나누지 않고 끝냈다.`,
            ],
            `세 인수는 모두 일차식이므로 더 나눌 수 없다.`,
          ],
        };
      },
      check([F]) {
        const f = E(F);
        const g = coef(f, "y", 1);
        const k = c4(g, 2);
        const m = times(g, n(1, k));
        const p = squareRoot(-int(put(m, "x", 0)))!;
        const l = quotient(f, m);
        need(degree(f) === 3);
        return res(
          product(l, E(`x+${p}`), E(`x-${p}`)),
          E("y"),
          f,
          times(l, m),
          f,
        );
      },
    }),
    /* ── 응용 ── */
    spec({
      key: "two-letter-quadratic-into-two-lines",
      format: "객관식",
      difficulty: "응용",
      title: "두 문자의 이차식을 두 일차식의 곱으로",
      ability: "calculation",
      plan: "한 문자에 대하여 정리한 뒤 상수항에 해당하는 식을 인수분해하여 합이 맞게 나눈다.",
      why: "문자가 든 식을 상수항으로 보고 두 번 이어서 인수분해해야 한다.",
      concepts: [2],
      pre: ["m3-02-02-c9", ARRANGE],
      prompt:
        "다항식 $@$를 인수분해하면 $(x+ay+b)(x+cy+d)$일 때, $a<c$인 상수 $a$, $b$, $c$, $d$에 대하여 $ad-bc$의 값은?",
      args: [
        [1, 3, 2, -1, 2],
        [-1, 2, 2, 5, 1],
        [-2, 1, 1, 4, 3],
        [1, -4, 3, 2, 0],
        [-3, 2, -1, -3, 3],
      ],
      make(a, b, c, d, under) {
        const [A, B] = [X.plus(Y.times(a)).plus(b), X.plus(Y.times(c)).plus(d)];
        const F = A.times(B);
        const [u, w] = [Y.times(a).plus(b), Y.times(c).plus(d)];
        const out = a * d - b * c;
        const mid = u.plus(w);
        return {
          branch: a * c > 0 ? "두 계수의 부호가 같음" : "두 계수의 부호가 다름",
          slots: [F.tex],
          answer: `$${out}$`,
          steps: [
            `$x$에 대하여 정리하면 $x^2+(${mid.tex})x+(${u.times(w).tex})$이다.`,
            `$x$가 없는 부분을 $y$에 대한 이차식으로 보고 인수분해하면 $${u.times(w).tex}=(${u.tex})(${w.tex})$이고, 두 인수의 합은 $(${u.tex})+(${w.tex})=${mid.tex}$로 $x$의 계수와 같다.`,
            `따라서 주어진 식은 $(${A.tex})(${B.tex})$이다. $a<c$이므로 $a=${a}$, $b=${b}$, $c=${c}$, $d=${d}$이고 $ad-bc=${out}$이다.`,
          ],
          wrong: split(
            out,
            [
              [a * d + b * c, "두 곱의 차가 아니라 합을 구했다."],
              [-out, "두 일차식의 차례를 바꾸었다."],
              [a * b - c * d, "같은 일차식 안의 두 수를 곱했다."],
              [out + 1, "합이 맞는지 확인하지 않고 두 인수를 골랐다."],
              [a * c - b * d, "계수끼리, 상수항끼리 곱했다."],
            ],
            under,
          ),
        };
      },
      check([F]) {
        const f = E(F);
        const hits = range(-9, 9).flatMap((a) => {
          const c = cof(f, "xy") - a;
          if (a >= c || a * c !== cof(f, "y^2")) return [];
          return range(-20, 20)
            .filter((b) =>
              same(
                times(
                  E(`x+(${a})y+(${b})`),
                  E(`x+(${c})y+(${c4(put(f, "y", 0), 1) - b})`),
                ),
                f,
              ),
            )
            .map((b) => [a, b, c, c4(put(f, "y", 0), 1) - b]);
        });
        const [a, b, c, d] = only(hits);
        return res(
          a * d - b * c,
          put(f, "x", 0),
          eq("a", a),
          eq("b", b),
          eq("c", c),
          eq("d", d),
        );
      },
    }),
    spec({
      key: "cyclic-square-expression-from-gaps",
      format: "객관식",
      difficulty: "응용",
      title: "두 차로 구하는 문자를 돌려 쓴 식의 값",
      ability: "problem_solving",
      plan: "한 문자에 대하여 정리하여 세 차의 곱으로 인수분해하고 주어진 차를 대입한다.",
      why: "세 문자의 값을 모르므로 식을 차의 곱으로 바꾸는 판단이 먼저 필요하다.",
      concepts: [3, 2],
      pre: [ARRANGE, CROSS],
      prompt:
        "세 수 $a$, $b$, $c$에 대하여 $a-b=@$, $b-c=@$일 때, $a^2(b-c)+b^2(c-a)+c^2(a-b)$의 값은?",
      args: [
        [2, 3, 3],
        [1, 4, 2],
        [3, -1, 2],
        [-2, 5, 1],
        [4, 2, 3],
      ],
      make(p, k, under) {
        const out = p * k * (p + k);
        return {
          branch: p * k > 0 ? "두 차의 부호가 같음" : "두 차의 부호가 다름",
          slots: [p, k],
          answer: `$${out}$`,
          steps: [
            `$a$에 대하여 정리하면 주어진 식은 $(b-c)a^2-(b^2-c^2)a+bc(b-c)$이고, $b^2-c^2=(b+c)(b-c)$이므로 $b-c$로 묶으면 $(b-c)\\{a^2-(b+c)a+bc\\}$이다.`,
            `괄호 안의 식은 더하여 $b+c$, 곱하여 $bc$가 되는 두 식 $b$, $c$로 인수분해되므로 주어진 식은 $(b-c)(a-b)(a-c)$이다.`,
            `$a-c=(a-b)+(b-c)=${p}+${wrap(k)}=${p + k}$이므로 구하는 값은 $${wrap(k)}\\times ${wrap(p)}\\times ${wrap(p + k)}=${out}$이다.`,
          ],
          wrong: split(
            out,
            [
              [-out, "마지막 인수를 거꾸로 뺀 값으로 계산했다."],
              [p * k * (p - k), "두 차의 합이 아니라 차를 곱했다."],
              [p * k, "세 인수 가운데 하나를 빠뜨렸다."],
              [p * p * k + k * k, "주어진 차를 식에 잘못 넣었다."],
              [out + p, "묶어 낸 식을 정리할 때 항을 잘못 더했다."],
            ],
            under,
          ),
        };
      },
      check([p, k]) {
        const f = E("a^2(b-c)+b^2(c-a)+c^2(a-b)");
        const g = put(put(f, "a", E(`b+(${p})`)), "b", E(`c+(${k})`));
        const v = int(g);
        return res(
          v,
          E("(b-c)a^2-(b^2-c^2)a+bc(b-c)"),
          times(E("b-c"), times(E("a-b"), E("a-c"))),
          eq("a-c", int(p) + int(k)),
        );
      },
    }),
    spec({
      key: "symmetric-quartic-by-reciprocal",
      format: "단답형",
      difficulty: "응용",
      title: "계수가 앞뒤로 같은 사차식의 인수분해",
      ability: "reasoning",
      plan: "가운데 차수로 묶어 역수와의 합을 한 문자로 놓고 이차식으로 바꾼다.",
      why: "정수를 대입해서는 인수가 나오지 않으므로 계수의 대칭을 이용해야 한다.",
      concepts: [4],
      pre: [SUB, "m3-02-01-c9"],
      prompt:
        "다항식 $@$를 인수분해하면 $(x^2+ax+1)(x^2+bx+1)$일 때, $a<b$인 정수 $a$, $b$에 대하여 $2a+b$의 값을 구하시오.",
      args: [
        [1, 3],
        [-3, 1],
        [3, 5],
        [-4, -1],
        [-1, 4],
      ],
      make(a, b) {
        const F = C(1, a, 1).times(C(1, b, 1));
        const T = V("t");
        const [s, m] = [a + b, a * b];
        const G = T.pow(2).plus(T.times(s)).plus(m);
        return {
          branch: a * b > 0 ? "두 계수의 부호가 같음" : "두 계수의 부호가 다름",
          slots: [F.tex],
          answer: `$${2 * a + b}$`,
          steps: [
            `$x^2$으로 묶으면 주어진 식은 $x^2\\left(x^2+\\dfrac{1}{x^2}${lead(s)}\\left(x+\\dfrac{1}{x}\\right)${sgn(m + 2)}\\right)$이다. 이 정리는 $x$가 $0$이 아닐 때 하지만, 마지막에 얻는 등식은 두 다항식이 같다는 뜻이므로 $x=0$에서도 성립한다.`,
            `$x+\\dfrac{1}{x}=t$로 놓으면 $x^2+\\dfrac{1}{x^2}=t^2-2$이므로 괄호 안의 식은 $t^2-2${lead(s)}t${sgn(m + 2)}=${G.tex}=${prod(T.plus(a), T.plus(b))}$이다.`,
            `두 인수에 $x$를 하나씩 곱하면 주어진 식은 $(${C(1, a, 1).tex})(${C(1, b, 1).tex})$이다. 따라서 $a=${a}$, $b=${b}$이고 $2a+b=${2 * a + b}$이다.`,
          ],
        };
      },
      check([F]) {
        const f = E(F);
        const [g, h] = only(
          quadPairs(f).filter((w) => w.every((e) => c4(e, 0) === 1)),
        );
        const [a, b] = [c4(g, 1), c4(h, 1)].sort((u, v) => u - v);
        return res(
          2 * a + b,
          E(`t^2+(${a + b})t+(${a * b})`),
          eq("a", a),
          eq("b", b),
        );
      },
    }),
    spec({
      key: "square-based-box-from-volume",
      format: "단답형",
      difficulty: "응용",
      title: "밑면이 정사각형인 직육면체의 부피",
      ability: "problem_solving",
      plan: "부피를 인수분해하여 두 번 나오는 인수를 밑면의 한 변으로 보고 높이에서 값을 되찾는다.",
      why: "인수분해한 결과를 도형의 길이로 해석하고 방정식을 이어서 풀어야 한다.",
      concepts: [1],
      pre: ["m1-07-04-c2", COMPLETE, "m2-02-01-c3"],
      prompt:
        "부피가 $@$이고 밑면이 정사각형인 직육면체가 있다. 밑면의 한 변의 길이와 높이가 모두 $x$의 계수가 $1$인 $x$에 대한 일차식이고 높이가 $@$일 때, 밑면의 넓이를 구하시오.",
      args: [
        [2, 5, 9],
        [-1, 3, 8],
        [3, -2, 4],
        [-3, 1, 11],
        [1, -4, 5],
      ],
      make(a, b, h) {
        const F = X.plus(a).pow(2).times(X.plus(b));
        const v = h - b;
        const s = v + a;
        const r = [a, b].sort((u, w) => Math.abs(u) - Math.abs(w))[0];
        const G = F.div(X.plus(r))[0];
        const rest = r === a ? [X.plus(a), X.plus(b)] : [X.plus(a), X.plus(a)];
        return {
          branch:
            a > b
              ? "밑면의 한 변이 높이보다 긺"
              : "밑면의 한 변이 높이보다 짧음",
          slots: [F.tex, h],
          answer: `$${s * s}$`,
          steps: [
            `$f(x)=${F.tex}$라 하면 $f(${-r})=${run(coefsOf(F), -r)}$이므로 $f(x)$를 $${X.plus(r).tex}$로 나누면 몫은 $${G.tex}=${prod(...rest)}$이다. 따라서 부피는 $(${X.plus(a).tex})^2(${X.plus(b).tex})$이다.`,
            `밑면이 정사각형이므로 두 번 곱해진 $${X.plus(a).tex}$가 밑면의 한 변의 길이이고 $${X.plus(b).tex}$가 높이이다.`,
            `높이가 $${h}$이므로 $${X.plus(b).tex}=${h}$에서 $x=${v}$이다. 밑면의 한 변의 길이는 $${X.plus(a).tex}=${s}$로 양수이고, 밑면의 넓이는 $${s}^2=${s * s}$이다.`,
          ],
        };
      },
      check([F, h]) {
        const f = E(F);
        const r = only(
          rootsIn(f).filter((t) => at(divide(f, lineAt(t))[0], "x", t) === 0),
        );
        const [high] = divide(f, times(lineAt(r), lineAt(r)));
        const [v] = ints([minus(high, E(h))], ["x"]);
        const s = at(lineAt(r), "x", v);
        need(s > 0);
        return res(s * s, high, lineAt(r), eq("x", v), s);
      },
    }),
    spec({
      key: "rational-zero-of-a-cubic",
      format: "서술형",
      difficulty: "응용",
      title: "값이 0이 되는 분수를 찾아 인수분해하기",
      ability: "reasoning",
      plan: "정수로는 값이 0이 되지 않음을 확인하고 최고차항의 계수의 약수를 분모로 하는 분수를 대입한다.",
      why: "대입할 수를 분수로 넓히고 나눈 결과의 계수를 고쳐 쓰는 판단이 필요하다.",
      concepts: [1],
      pre: ["m1-03-01-c4", COMMON],
      prompt:
        "정수를 대입해서는 값이 $0$이 되지 않는 다항식 $@$에 대하여, 값이 $0$이 되는 분수를 찾는 방법을 설명하고 계수가 정수인 두 다항식의 곱으로 인수분해하시오.",
      args: [
        [2, 1, 1, 3],
        [2, -1, -1, 2],
        [3, 1, 2, 2],
        [3, -2, 1, 1],
        [2, 3, 2, 5],
      ],
      make(k, m, p, c) {
        const [L, G] = [X.times(k).minus(m), C(1, p, c)];
        const F = L.times(G);
        const r = num(frac(m, k));
        const lone = `\\left(x${m > 0 ? "-" : "+"}${num(frac(Math.abs(m), k))}\\right)`;
        const at0 = `f\\left(${r}\\right)`;
        const terms = coefsOf(F)
          .map((v, i) => frac(v * m ** (3 - i), k ** (3 - i)))
          .filter((v) => v.n)
          .map((v, i) => {
            const size = num(frac(Math.abs(v.n), v.d));
            return v.n < 0 ? `-${size}` : i ? `+${size}` : size;
          })
          .join("");
        return {
          branch:
            m > 0 ? "값이 0이 되는 분수가 양수" : "값이 0이 되는 분수가 음수",
          slots: [F.tex],
          answer: `$${prod(L, G)}$`,
          steps: [
            [
              `계수가 정수인 일차식 $${k}x-m$이 인수라면 $x=\\dfrac{m}{${k}}$일 때 값이 $0$이고, $m$은 상수항 $${-m * c}$의 약수이다. 따라서 분모가 최고차항의 계수의 약수이고 분자가 상수항의 약수인 분수를 대입한다.`,
              `분모와 분자의 후보를 하나 이상 바르게 말하였다.`,
              `두 다항식의 곱을 문자로 놓고 양 끝의 계수를 비교하여도 된다.`,
              `상수항의 약수인 정수만 대입하고 멈추었다.`,
            ],
            [
              `$f(x)=${F.tex}$라 하면 $${at0}=${terms}=0$이다.`,
              `분수를 식에 바르게 대입하였다.`,
              `조립제법으로 나머지가 $0$임을 확인하여도 된다.`,
              `분수의 거듭제곱을 잘못 계산하였다.`,
            ],
            [
              `$f(x)$를 $x${m > 0 ? "-" : "+"}${num(frac(Math.abs(m), k))}$로 나눈 몫은 $${G.times(k).tex}$이다.`,
              `일차식으로 나누어 몫을 구하였다.`,
              `$${L.tex}$로 직접 나누어도 된다.`,
              `몫의 계수를 잘못 구하였다.`,
            ],
            [
              `$f(x)=${lone}(${G.times(k).tex})$에서 몫의 공통인수 $${k}$를 앞의 일차식에 곱하면 $f(x)=${prod(L, G)}$이다.`,
              `몫에서 공통인수를 찾아 묶었다.`,
              `두 인수의 곱을 전개하여 확인하여도 된다.`,
              `공통인수를 앞의 일차식에 곱하지 않고 버렸다.`,
            ],
            `$${G.tex}=0$을 만족시키는 유리수가 없으므로 이 이차식은 더 나눌 수 없다.`,
          ],
        };
      },
      check([F]) {
        const f = E(F);
        need(rootsIn(f).length === 0);
        const k = c4(f, 3);
        const m = only(
          range(-30, 30).filter((v) => isNil(put(f, "x", n(v, k)))),
        );
        const [g, left] = divide(f, E(`${k}x-(${m})`));
        need(isNil(left));
        return res(
          times(E(`${k}x-(${m})`), g),
          n(c4(f, 0)),
          0,
          scale(g, k),
          times(E(`${k}x-(${m})`), g),
        );
      },
    }),
    spec({
      key: "isosceles-from-cyclic-products",
      format: "서술형",
      difficulty: "응용",
      title: "세 변의 곱의 관계식이 정하는 삼각형",
      ability: "problem_solving",
      plan: "한 문자에 대하여 정리하여 인수분해하고 0이 될 수 있는 인수로 삼각형의 모양을 정한다.",
      why: "세 문자의 식을 인수분해한 뒤 길이가 양수라는 조건으로 인수를 가려야 한다.",
      concepts: [2, 3],
      pre: [ARRANGE, ZERO, "m2-08-02-c2"],
      prompt:
        "세 변의 길이가 $a$, $b$, $c$인 삼각형에서 $ab(a+b)-bc(b+c)-ca(c-a)=0$이 성립한다. 이 삼각형이 어떤 삼각형인지 말하고, $b=@$이고 둘레의 길이가 $@$일 때 넓이를 구하시오. 그 과정도 서술하시오.",
      args: [
        [6, 5],
        [8, 5],
        [10, 13],
        [24, 13],
        [16, 17],
      ],
      make(b, a) {
        const h = rootOf(a * a - (b / 2) ** 2)!;
        const area = (b * h) / 2;
        return {
          branch: b > a ? "밑변이 다른 변보다 긺" : "밑변이 다른 변보다 짧음",
          slots: [b, 2 * a + b],
          answer: `$a=c$인 이등변삼각형, 넓이 $${area}$`,
          steps: [
            [
              `좌변을 $a$에 대하여 정리하면 $(b+c)a^2+(b^2-c^2)a-bc(b+c)$이다.`,
              `한 문자를 골라 내림차순으로 정리하였다.`,
              `$b$에 대하여 정리하여도 된다.`,
              `괄호를 풀 때 부호를 잘못 옮겼다.`,
            ],
            [
              `$b^2-c^2=(b+c)(b-c)$이므로 $b+c$로 묶으면 $(b+c)\\{a^2+(b-c)a-bc\\}=(b+c)(a+b)(a-c)$이다.`,
              `공통인수로 묶었다.`,
              `$a=c$를 대입한 값이 $0$임을 이용하여 인수를 찾아도 된다.`,
              `공통인수로 묶은 뒤 남은 이차식을 나누지 않았다.`,
            ],
            [
              `$b+c$와 $a+b$는 양수이므로 $a-c=0$, 즉 $a=c$인 이등변삼각형이다.`,
              `$0$이 될 수 있는 인수를 골랐다.`,
              `양변을 $(b+c)(a+b)$로 나누어도 되며, 이때 이 식이 $0$이 아님을 밝힌다.`,
              `세 인수가 모두 $0$이 될 수 있다고 보았다.`,
            ],
            [
              `둘레의 길이에서 $2a+${b}=${2 * a + b}$이므로 $a=${a}$이다. 밑변을 $b$로 하면 높이의 제곱은 $${a}^2-${b / 2}^2=${h * h}$이므로 높이는 $${h}$이고, 넓이는 $\\dfrac{1}{2}\\times ${b}\\times ${h}=${area}$이다.`,
              `같은 두 변의 길이를 구하였다.`,
              `이등변삼각형을 합동인 두 직각삼각형으로 나누어 구하여도 된다.`,
              `높이를 구할 때 밑변을 반으로 나누지 않았다.`,
            ],
            `$${a}+${a}>${b}$이므로 이러한 삼각형이 실제로 있다.`,
          ],
        };
      },
      check([bb, l]) {
        const [b, L] = [int(bb), int(l)];
        const f = E("ab(a+b)-bc(b+c)-ca(c-a)");
        const hits = range(1, L - b - 1)
          .map((a) => [a, L - b - a])
          .filter(([a, c]) => abc(f, a, b, c) === 0);
        const [a, c] = only(hits);
        need(a + c > b);
        const h = squareRoot(a * a - (b / 2) ** 2)!;
        return res(
          `$a=c$인 이등변삼각형, 넓이 $${(b * h) / 2}$`,
          f,
          times(times(E("b+c"), E("a+b")), E("a-c")),
          eq("a-c", a - c),
          [eq("a", a), h, (b * h) / 2],
        );
      },
    }),
    /* ── 심화하 ── */
    spec({
      key: "statements-on-a-cubic-with-parameter",
      format: "객관식",
      difficulty: "심화하",
      title: "문자가 든 삼차식의 인수에 관한 옳은 말",
      ability: "reasoning",
      plan: "상수에 대하여 정리하여 늘 인수인 일차식을 찾고 남은 이차식을 조건마다 살핀다.",
      why: "상수의 값에 따라 달라지는 인수를 세 가지 물음에 맞추어 따로 판단해야 한다.",
      concepts: [1, 2],
      pre: ["m3-02-02-c8", CROSS],
      prompt:
        "상수 $k$에 대하여 다항식 $f(x)=x^3+(k@)x^2+(@)x@$에 대한 설명으로 옳은 것만을 <보기>에서 있는 대로 고른 것은?\n\n<보기>\nㄱ. $k$의 값에 관계없이 $@$는 $f(x)$의 인수이다.\nㄴ. $k=@$이면 $f(x)$는 계수가 정수인 세 일차식의 곱으로 인수분해된다.\nㄷ. $f(x)$가 어떤 일차식의 제곱을 인수로 갖도록 하는 상수 $k$는 $@$개이다.",
      args: [
        [1, 2, 1, 5, 3],
        [2, 2, 1, 3, 2],
        [3, 2, 0, -5, 3],
        [-1, 3, 1, 10, 2],
        [-3, 3, 1, 8, 2],
      ],
      make(r, t, good, K, N) {
        const m = t * t;
        const L = good ? X.minus(r) : X.plus(r);
        const kk = V("k");
        const mid = kk.times(-r).plus(m).print(["k"]);
        const r2 = rootOf(K * K - 4 * m);
        const splits = r2 !== undefined;
        const third = frac(-(r * r + m), r);
        const ks = [2 * t, -2 * t, third.d === 1 ? third.n : NaN];
        const count = new Set(
          [frac(2 * t), frac(-2 * t), third].map((v) => num(v)),
        ).size;
        const G = C(1, K, m);
        const { answer, wrong } = boxed(
          [good === 1, splits, count === N],
          [
            "늘 인수인 일차식의 부호를 잘못 판단했다.",
            "남은 이차식이 일차식으로 나누어지는지 잘못 판단했다.",
            "남은 이차식과 늘 인수인 일차식이 겹치는 경우를 잘못 세었다.",
          ],
        );
        const dup = ks.slice(0, 2).includes(ks[2]);
        return {
          branch: dup ? "두 조건의 상수가 겹침" : "두 조건의 상수가 모두 다름",
          slots: [sgn(-r), mid, sgn(-r * m), L.tex, K, N],
          answer,
          steps: [
            `$k$에 대하여 정리하면 $f(x)=k(x^2${lead(-r)}x)+(${C(1, -r, m, -r * m).tex})=${prod(X.minus(r), C(1, 0, m))}+kx(${X.minus(r).tex})$이므로 $f(x)=(${X.minus(r).tex})(x^2+kx+${m})$이다. 따라서 $k$의 값에 관계없이 인수인 일차식은 $${X.minus(r).tex}$${good ? "이고, ㄱ은 옳다" : `뿐이다. $${L.tex}$은 그렇지 않으므로 ㄱ은 옳지 않다`}.`,
            splits
              ? `$k=${K}$이면 $x^2+kx+${m}=${G.tex}=${prod(X.plus((K - r2!) / 2), X.plus((K + r2!) / 2))}$이므로 $f(x)$는 세 일차식의 곱이 되고, ㄴ은 옳다.`
              : `$k=${K}$이면 $x^2+kx+${m}=${G.tex}$이고, 더하여 $${K}$, 곱하여 $${m}$이 되는 두 정수가 없으므로 ㄴ은 옳지 않다.`,
            `일차식의 제곱이 인수가 되는 것은 $x^2+kx+${m}$이 완전제곱식이거나 $${X.minus(r).tex}$를 인수로 가질 때이다. 앞의 경우는 $k=${2 * t}$ 또는 $k=${-2 * t}$이고, 뒤의 경우는 $x=${r}$을 대입하여 $k=${num(third)}$이다. ${dup ? "겹치는 값을 한 번만 세면" : "세 값은 모두 다르므로"} 상수 $k$는 $${count}$개이고, ㄷ은 ${count === N ? "옳다" : "옳지 않다"}.`,
            `따라서 옳은 것은 ${answer}이다.`,
          ],
          wrong,
        };
      },
      check([a, b, c, l, kk, nn]) {
        const f = E(`x^3+(k${a})x^2+(${b})x${c}`);
        const g0 = coef(f, "k", 1);
        const r = only(rootsIn(g0).filter((v) => isNil(put(f, "x", v))));
        const always = isNil(put(f, "x", ints([E(l)], ["x"])[0]));
        const K = int(kk);
        const fk = put(f, "k", K);
        const rs = rootsIn(fk);
        const total = rs.reduce((s, v) => {
          let [h, e] = [fk, 0];
          while (degree(h) > 0 && at(h, "x", v) === 0) {
            h = divide(h, lineAt(v))[0];
            e++;
          }
          return s + e;
        }, 0);
        const q0 = quotient(f, lineAt(r));
        const m = int(put(put(q0, "x", 0), "k", 0));
        const t = squareRoot(m)!;
        const set = new Set([`${2 * t}`, `${-2 * t}`]);
        const third = -(r * r + m) / r;
        set.add(`${third}`);
        const ok = [always, total === 3, set.size === int(nn)];
        return res(
          ["ㄱ", "ㄴ", "ㄷ"].filter((_, i) => ok[i]).join(", "),
          times(lineAt(r), q0),
          E(l),
          put(q0, "k", K),
          eq("k", 2 * t),
          eq("k", -2 * t),
          set.size,
        );
      },
    }),
    spec({
      key: "greatest-common-divisor-of-values",
      format: "객관식",
      difficulty: "심화하",
      title: "모든 자연수에서 다항식의 값을 나누는 수",
      ability: "problem_solving",
      plan: "다항식을 일차식의 곱으로 고쳐 배수의 성질을 밝히고 작은 값에서 더 클 수 없음을 확인한다.",
      why: "인수분해로 늘 나누어떨어짐을 보이는 것과 가장 큼을 보이는 것을 모두 해야 한다.",
      concepts: [1, 5],
      pre: ["m1-01-03-c1", PRIMES, COMMON],
      prompt:
        "모든 자연수 $n$에 대하여 $@$의 값을 나누어떨어지게 하는 자연수 가운데 가장 큰 것은?",
      args: [
        [0, 1],
        [1, 3],
        [2, 1],
        [3, 2],
        [4, 0],
      ],
      make(i, under) {
        const as = [
          [0, 1, 2],
          [0, 1, 2, 3],
          [0, 2, 4],
          [0, 1, 5],
          [0, 1, 3],
        ][i];
        const N = V("n");
        const F = mulAll(...as.map((a) => N.plus(a)));
        const f = (v: number) => F.put("n", v).n;
        const out = gcd(f(1), f(2));
        const why = [
          "이어진 세 자연수의 곱이다. 이 가운데 적어도 하나는 $2$의 배수이고 하나는 $3$의 배수이므로 값은 늘 $6$의 배수이다.",
          "이어진 네 자연수의 곱이다. 이 가운데 두 짝수는 하나가 $4$의 배수이므로 곱이 $8$의 배수이고, 적어도 하나는 $3$의 배수이므로 값은 늘 $24$의 배수이다.",
          "세 수를 $3$으로 나눈 나머지는 모두 다르므로 이 가운데 하나는 $3$의 배수이고, 값은 늘 $3$의 배수이다.",
          "$n$과 $n+1$ 가운데 하나는 짝수이다. 또 $n+5$를 $3$으로 나눈 나머지는 $n+2$를 $3$으로 나눈 나머지와 같으므로 세 수 가운데 하나는 $3$의 배수이다. 따라서 값은 늘 $6$의 배수이다.",
          "$n$과 $n+1$ 가운데 하나는 짝수이므로 값은 늘 $2$의 배수이다.",
        ][i];
        return {
          branch: i < 2 ? "인수가 모두 이어진 수" : "인수 사이가 벌어진 수",
          slots: [F.tex],
          answer: `$${out}$`,
          steps: [
            `$n$으로 묶고 남은 식에서 값이 $0$이 되는 정수를 찾아 나누면 $${F.tex}=${prod(...as.map((a) => N.plus(a)))}$이다.`,
            why,
            `$n=1$일 때의 값은 $${f(1)}$, $n=2$일 때의 값은 $${f(2)}$이다. 구하는 수는 두 값의 공약수여야 하고 $${f(1)}$과 $${f(2)}$의 최대공약수는 $${out}$이므로 $${out}$보다 클 수 없다. 따라서 구하는 수는 $${out}$이다.`,
          ],
          wrong: split(
            out,
            [
              [2 * out, "작은 값 하나에서만 나누어떨어짐을 확인했다."],
              [f(1), "첫째 값만 보고 정했다."],
              [
                out === 2 ? 1 : out / (out % 2 ? 3 : 2),
                "짝수인 인수를 살피지 않았다.",
              ],
              [4 * out, "인수에 들어 있는 짝수의 개수를 더 많게 보았다."],
              [out + 1, "공약수를 잘못 구했다."],
            ],
            under,
          ),
        };
      },
      check([F]) {
        const f = put(E(F), "n", E("x"));
        const vs = range(1, 60).map((v) => at(f, "x", v));
        const g = vs.reduce((a, b) => gcd(a, b), 0);
        const rs = rootsIn(f);
        need(rs.length === degree(f));
        return res(g, product(...rs.map((r) => E(`n-(${r})`))), vs[0], vs[1]);
      },
    }),
    spec({
      key: "constant-that-splits-into-two-lines",
      format: "단답형",
      difficulty: "심화하",
      title: "두 일차식의 곱이 되게 하는 상수항",
      ability: "reasoning",
      plan: "이차인 세 항에서 두 일차식의 문자 부분을 정하고 일차항의 계수를 비교하여 상수를 구한다.",
      why: "상수항을 모르는 채로 인수의 꼴을 정하고 두 조건을 연립하여야 한다.",
      concepts: [2],
      pre: [PAIRS, "m3-02-02-c9"],
      prompt:
        "다항식 $@+k$가 계수가 정수인 $x$, $y$에 대한 두 일차식의 곱으로 인수분해될 때, 상수 $k$의 값을 구하시오.",
      args: [
        [1, 2, 3, -1],
        [-1, 4, 2, 1],
        [-2, 3, 1, 5],
        [2, -3, 5, 1],
        [-3, -2, -1, 4],
      ],
      make(a, b, c, d) {
        const [A, B] = [X.plus(Y.times(a)), X.plus(Y.times(c))];
        const F = A.plus(b)
          .times(B.plus(d))
          .minus(b * d);
        const [r, s] = [b + d, a * d + b * c];
        const [p, q] = [V("p"), V("q")];
        const eq2 = p.times(c).plus(q.times(a)).print(["p", "q"]);
        return {
          branch:
            b * d > 0 ? "두 상수항의 부호가 같음" : "두 상수항의 부호가 다름",
          slots: [F.tex],
          answer: `$${b * d}$`,
          steps: [
            `이차인 세 항은 $${A.times(B).tex}=${prod(A, B)}$이므로, 주어진 식은 $(${A.tex}+p)(${B.tex}+q)$의 꼴로 인수분해된다.`,
            `이 식을 전개하여 $x$의 계수를 비교하면 $p+q=${r}$이고, $y$의 계수를 비교하면 $${eq2}=${s}$이다.`,
            `두 식을 연립하여 풀면 $p=${b}$, $q=${d}$이다. 상수항을 비교하면 $k=pq=${wrap(b)}\\times ${wrap(d)}=${b * d}$이다.`,
          ],
        };
      },
      check([F]) {
        const f = E(F);
        const a = only(
          range(-9, 9).filter((v) => {
            const c = cof(f, "xy") - v;
            return v <= c && v * c === cof(f, "y^2");
          }),
        );
        const c = cof(f, "xy") - a;
        const [p, q0] = ints(
          cells(
            minus(times(E(`x+(${a})y+p`), E(`x+(${c})y+q`)), plus(f, E("pq"))),
            ["x", "y"],
          ),
          ["p", "q"],
        );
        const lines = times(E(`x+(${a})y`), E(`x+(${c})y`));
        const sums = eq("p+q", p + q0);
        return res(p * q0, lines, sums, eq("k", p * q0), ...[p, q0]);
      },
    }),
    spec({
      key: "skew-symmetric-quartic",
      format: "단답형",
      difficulty: "심화하",
      title: "일차항의 부호만 반대인 대칭 사차식",
      ability: "problem_solving",
      plan: "가운데 차수로 묶어 역수와의 차를 한 문자로 놓고 이차식으로 바꾸어 인수분해한다.",
      why: "부호가 다른 대칭을 알아보고 합이 아니라 차를 치환해야 한다.",
      concepts: [4],
      pre: [SUB, "m3-02-01-c9"],
      prompt:
        "다항식 $@$를 인수분해하면 $(x^2+ax+b)(x^2+cx+d)$일 때, $a<c$인 정수 $a$, $b$, $c$, $d$에 대하여 $ac+b+d$의 값을 구하시오.",
      args: [
        [1, 3],
        [-2, 3],
        [2, 5],
        [-5, -1],
        [-1, 4],
      ],
      make(p, k) {
        const F = C(1, p, -1).times(C(1, k, -1));
        const T = V("t");
        const [s, m] = [p + k, p * k];
        const G = T.pow(2).plus(T.times(s)).plus(m);
        return {
          branch:
            m > 0
              ? "두 일차항의 계수의 부호가 같음"
              : "두 일차항의 계수의 부호가 다름",
          slots: [F.tex],
          answer: `$${m - 2}$`,
          steps: [
            `$x^3$의 계수와 $x$의 계수는 절댓값이 같고 부호가 반대이다. $x$가 $0$이 아닐 때 $x^2$으로 묶으면 주어진 식은 $x^2\\left(x^2+\\dfrac{1}{x^2}${lead(s)}\\left(x-\\dfrac{1}{x}\\right)${sgn(m - 2)}\\right)$이다.`,
            `$x-\\dfrac{1}{x}=t$로 놓으면 $x^2+\\dfrac{1}{x^2}=t^2+2$이므로 괄호 안의 식은 $t^2+2${lead(s)}t${sgn(m - 2)}=${G.tex}=${prod(T.plus(p), T.plus(k))}$이다.`,
            `두 인수에 $x$를 하나씩 곱하면 주어진 식은 $(${C(1, p, -1).tex})(${C(1, k, -1).tex})$이고, 두 다항식이 같으므로 이 등식은 $x=0$에서도 성립한다.`,
            `따라서 $a=${p}$, $b=-1$, $c=${k}$, $d=-1$이고 $ac+b+d=${m}-1-1=${m - 2}$이다.`,
          ],
        };
      },
      check([F]) {
        const [g, h] = only(quadPairs(E(F))).sort(
          (u, w) => c4(u, 1) - c4(w, 1),
        );
        const [a, b, c, d] = [c4(g, 1), c4(g, 0), c4(h, 1), c4(h, 0)];
        return res(
          a * c + b + d,
          E(`t^2+(${a + c})t+(${a * c})`),
          eq("a", a),
          eq("b", b),
          eq("c", c),
          eq("d", d),
        );
      },
    }),
    spec({
      key: "gaps-from-a-cyclic-product",
      format: "서술형",
      difficulty: "심화하",
      title: "문자를 돌려 쓴 식의 값과 두 차",
      ability: "reasoning",
      plan: "한 문자에 대하여 정리하여 세 차의 곱으로 고치고 가능한 자연수의 짝을 모두 찾는다.",
      why: "인수분해한 뒤 두 차를 자연수로 놓고 크기로 경우를 줄여 빠짐없이 찾아야 한다.",
      concepts: [3, 5],
      pre: [DIVISORS, ARRANGE],
      prompt:
        "세 자연수 $a$, $b$, $c$가 $a>b>c$이고 $ab(a-b)+bc(b-c)+ca(c-a)=@$를 만족시킬 때, 좌변을 인수분해하고 $(a-b, b-c)$로 가능한 순서쌍을 모두 구하시오. 그 과정도 서술하시오.",
      args: [[6], [16], [20], [30], [84]],
      make(N) {
        const all = span(1, 40).flatMap((p) =>
          span(1, 40)
            .filter((k) => p * k * (p + k) === N)
            .map((k) => [p, k]),
        );
        const top = Math.max(...span(1, 40).filter((p) => p * (p + 1) <= N));
        const text = all.map((v) => `$${pt(...v)}$`).join(", ");
        const rows = span(1, top)
          .filter((p) => N % p === 0)
          .map((p) => ({ p, w: N / p, k: all.find(([u]) => u === p)?.[1] }));
        return {
          branch:
            all.length > 1 ? "가능한 순서쌍이 둘 이상" : "가능한 순서쌍이 하나",
          slots: [N],
          answer: `$(a-b)(b-c)(a-c)$, ${text}`,
          steps: [
            [
              `좌변을 $a$에 대하여 정리하면 $(b-c)a^2-(b^2-c^2)a+bc(b-c)$이다.`,
              `한 문자에 대하여 내림차순으로 정리하였다.`,
              `$b$나 $c$에 대하여 정리하여도 된다.`,
              `전개할 때 $ca(c-a)$의 부호를 잘못 썼다.`,
            ],
            [
              `$b-c$로 묶으면 $(b-c)\\{a^2-(b+c)a+bc\\}=(a-b)(b-c)(a-c)$이다.`,
              `공통인수로 묶었다.`,
              `$a=b$, $b=c$, $a=c$를 대입한 값이 $0$임을 이용하여도 된다.`,
              `남은 이차식의 두 인수의 부호를 반대로 썼다.`,
            ],
            [
              `$a-b=p$, $b-c=q$라 하면 $p$, $q$는 자연수이고 $a-c=p+q$이므로 $pq(p+q)=${N}$이다.`,
              `두 차를 문자로 놓고 나머지 차를 나타내었다.`,
              `세 인수가 $${N}$의 약수임을 이용하여 바로 짝을 찾아도 된다.`,
              `$a-c$를 두 차의 합으로 나타내지 않았다.`,
            ],
            [
              `$p$는 $${N}$의 약수이고 $p(p+1)\\leq ${N}$이므로 $p$로 가능한 수는 ${list(rows.map((r) => r.p))}이다. $q(q+p)$의 값은 차례로 ${list(rows.map((r) => r.w))}이고, 자연수 $q$가 있는 것은 ${rows
                .filter((r) => r.k !== undefined)
                .map((r) => `$p=${r.p}$일 때 $q=${r.k}$`)
                .join(", ")}이다. 따라서 가능한 순서쌍은 ${text}이다.`,
              `$p$의 범위를 정하고 한 경우를 찾았다.`,
              `$p+q$의 값을 약수로 놓고 살펴도 된다.`,
              `두 차를 바꾼 순서쌍을 빠뜨렸다.`,
            ],
            `각 순서쌍에 대하여 $c$를 아무 자연수로 정하면 $b$, $a$도 자연수가 되므로 모두 알맞다.`,
          ],
        };
      },
      check([s]) {
        const N = int(s);
        const f = E("ab(a-b)+bc(b-c)+ca(c-a)");
        const hits = range(1, 30).flatMap((q0) =>
          range(1, 30)
            .filter((p) => abc(f, p + q0 + 1, q0 + 1, 1) === N)
            .map((p) => [p, q0]),
        );
        const g = times(times(E("a-b"), E("b-c")), E("a-c"));
        hits.sort((u, w) => u[0] - w[0]);
        return res(
          `$(a-b)(b-c)(a-c)$, ${hits.map(([p, k]) => `$(${p}, ${k})$`).join(", ")}`,
          f,
          g,
          eq("pq(p+q)", N),
          hits.map(([, k]) => eq("q", k)),
        );
      },
    }),
    spec({
      key: "cubic-values-that-are-squares",
      format: "서술형",
      difficulty: "심화하",
      title: "삼차식의 값이 제곱수가 되는 자연수",
      ability: "problem_solving",
      plan: "두 번 나오는 일차식을 찾아 묶고 남은 일차식이 제곱수가 되는 조건으로 개수를 센다.",
      why: "제곱인 인수를 떼어 낸 뒤 남은 인수의 조건을 범위와 함께 해석해야 한다.",
      concepts: [1, 5],
      pre: [POWER, PRIMES, COMPLETE],
      prompt:
        "$@$ 이하의 자연수 $n$ 가운데 $@$의 값이 어떤 자연수의 제곱이 되는 것의 개수를 구하고, 그 과정을 서술하시오.",
      args: [
        [100, 1, 3],
        [45, 1, -2],
        [80, 3, 1],
        [120, 1, 5],
        [60, 4, 2],
      ],
      make(M, a, b) {
        const N = V("n");
        const F = N.plus(a).pow(2).times(N.plus(b));
        const [lo, hi] = [1 + b, M + b];
        const ks = span(1, 40).filter((k) => k * k >= lo && k * k <= hi);
        const Lb = N.plus(b).tex;
        const G = N.plus(a).times(N.plus(b));
        const cs = [3, 2, 1, 0].map((e) => F.at("n", e).n);
        return {
          branch:
            b > 0
              ? "남은 일차식의 상수항이 양수"
              : "남은 일차식의 상수항이 음수",
          slots: [M, F.tex],
          answer: `$${ks.length}$`,
          steps: [
            [
              `$f(n)=${F.tex}$이라 하면 $f(${-a})=${run(cs, -a)}$이므로 $${N.plus(a).tex}$는 $f(n)$의 인수이고, 나눈 몫은 $${G.tex}$이다.`,
              `값이 $0$이 되는 정수를 찾았다.`,
              `상수항의 다른 약수를 대입하여 먼저 다른 인수를 찾아도 된다.`,
              `값이 $0$이 되는 수의 부호를 잘못 써서 인수를 정하였다.`,
            ],
            [
              `$${G.tex}=${prod(N.plus(a), N.plus(b))}$이므로 $f(n)=(${N.plus(a).tex})^2(${Lb})$이다.`,
              `몫을 다시 인수분해하였다.`,
              `두 번 나오는 인수를 조립제법으로 확인하여도 된다.`,
              `몫을 인수분해하지 않고 끝냈다.`,
            ],
            [
              `$${N.plus(a).tex}$는 $0$이 아닌 정수이므로 $f(n)$이 자연수의 제곱이려면 $${Lb}$이 자연수의 제곱이어야 하고, 거꾸로 $${Lb}$이 자연수의 제곱이면 $f(n)$도 자연수의 제곱이다.`,
              `남은 인수가 제곱수여야 함을 알았다.`,
              `소인수의 지수가 모두 짝수여야 함을 이용하여 설명하여도 된다.`,
              `두 인수가 모두 제곱수여야 한다고 보았다.`,
            ],
            [
              `$n$이 $1$부터 $${M}$까지이면 $${Lb}$은 $${lo}$부터 $${hi}$까지이다. 이 범위의 제곱수는 $${ks[0]}^2=${ks[0] ** 2}$부터 $${ks.at(-1)}^2=${ks.at(-1)! ** 2}$까지이므로 모두 $${ks.length}$개이다.`,
              `남은 인수의 범위를 바르게 구하였다.`,
              `알맞은 $n$의 값을 모두 적어 세어도 된다.`,
              `$n$의 범위에서 제곱수를 세었다.`,
            ],
            `제곱수마다 $n$의 값이 하나씩 정해지므로 구하는 자연수 $n$의 개수는 $${ks.length}$이다.`,
          ],
        };
      },
      check([m, F]) {
        const M = int(m);
        const f = put(E(F), "n", E("x"));
        const ns = range(1, M).filter((v) => {
          const r = squareRoot(at(f, "x", v));
          return r !== undefined && r > 0;
        });
        const r = only(
          rootsIn(f).filter((t) => at(divide(f, lineAt(t))[0], "x", t) === 0),
        );
        const [g] = divide(f, times(lineAt(r), lineAt(r)));
        const inN = (e: Sum) => put(e, "x", E("n"));
        const sq = ns.map((v) => at(g, "x", v));
        return res(
          ns.length,
          [eq(`f(${r})`, 0), inN(times(lineAt(r), g))],
          inN(f),
          inN(g),
          [at(g, "x", 1), at(g, "x", M), sq[0], sq.at(-1)!, ns.length],
        );
      },
    }),
    /* ── 심화중 ── */
    spec({
      key: "integer-pairs-from-two-lines",
      format: "객관식",
      difficulty: "심화중",
      title: "두 일차식의 곱이 정해진 정수의 순서쌍",
      ability: "problem_solving",
      plan: "두 일차식의 곱이 되도록 상수를 더하고 약수의 짝마다 연립하여 정수인 것을 고른다.",
      why: "인수분해가 되도록 상수를 스스로 정하고 음의 약수와 정수 조건까지 살펴야 한다.",
      concepts: [2, 5],
      pre: [DIVISORS, PAIRS, FOUR],
      prompt: "$@=@$을 만족시키는 두 정수 $x$, $y$의 순서쌍 $(x, y)$의 개수는?",
      args: [
        [1, 1, 2, 3, 6, 3],
        [1, 2, 3, -1, 8, 2],
        [-1, 2, 1, 4, 12, 1],
        [1, -1, 2, 2, 5, 3],
        [-1, 1, 2, 3, 10, 2],
      ],
      make(a, b, c, d, N, under) {
        const [A, B] = [X.plus(Y.times(a)).plus(b), X.plus(Y.times(c)).plus(d)];
        const F = A.times(B).minus(b * d);
        const D = c - a;
        const us = span(1, Math.abs(N)).filter((v) => N % v === 0);
        const all = [...us, ...us.map((v) => -v)].map((u) => {
          const w = N / u;
          // x+ay+b=u, x+cy+d=w
          const y = frac(w - u - (d - b), D);
          return { u, w, ok: y.d === 1 };
        });
        const good = all.filter((r) => r.ok);
        const out = good.length;
        const wide = D === 1;
        const gap = B.minus(A);
        return {
          branch: wide
            ? "모든 약수의 짝에서 정수를 얻음"
            : "일부 약수의 짝에서만 정수를 얻음",
          slots: [F.tex, N - b * d],
          answer: `$${out}$`,
          steps: [
            `이차인 세 항은 $${
              F.at("x", 2)
                .times(X.pow(2))
                .plus(X.times(Y).times(a + c))
                .plus(Y.pow(2).times(a * c)).tex
            }=${prod(X.plus(Y.times(a)), X.plus(Y.times(c)))}$이고, 일차항의 계수를 비교하면 좌변은 $(${A.tex})(${B.tex})${sgn(-b * d)}$이다.`,
            `따라서 주어진 등식은 $(${A.tex})(${B.tex})=${N}$이 되고, 두 인수는 정수이므로 $${N}$의 약수의 짝이다. 음의 약수까지 생각하면 $(${A.tex}, ${B.tex})$로 가능한 짝은 모두 $${all.length}$개이다.`,
            wide
              ? `뒤의 인수에서 앞의 인수를 빼면 $${gap.tex}$이므로 $y$는 늘 정수로 정해지고, 이때 $x$도 정수이다. 따라서 짝마다 순서쌍이 하나씩 있으므로 구하는 개수는 $${out}$이다.`
              : `뒤의 인수에서 앞의 인수를 빼면 $${gap.tex}$이므로, 두 인수의 차에서 $${wrap(d - b)}$을 뺀 수가 $${D}$의 배수일 때만 $y$가 정수이다. 이를 만족시키는 두 인수의 짝은 ${good.map((r) => `$${pt(r.u, r.w)}$`).join(", ")}이고 이때 $x$도 정수이므로 구하는 개수는 $${out}$이다.`,
          ],
          wrong: split(
            out,
            [
              [us.length, "양의 약수만 생각했다."],
              [
                wide ? out / 2 + 1 : all.length,
                wide
                  ? "음의 약수의 짝을 일부만 세었다."
                  : "정수가 되지 않는 짝까지 모두 세었다.",
              ],
              [out + 2, "약수의 짝을 겹쳐 세었다."],
              [out - 1, "약수의 짝 하나를 빠뜨렸다."],
              [out + 1, "약수의 짝을 하나 더 세었다."],
            ],
            under,
          ),
        };
      },
      check([F, s]) {
        const f = minus(E(F), E(s));
        const co = ["x^2", "xy", "y^2", "x", "y"].map((m) => cof(f, m));
        const k = int(put(put(f, "x", 0), "y", 0));
        const hits = range(-120, 120).flatMap((x) =>
          range(-120, 120)
            .filter(
              (y) =>
                co[0] * x * x +
                  co[1] * x * y +
                  co[2] * y * y +
                  co[3] * x +
                  co[4] * y +
                  k ===
                0,
            )
            .map((y) => [x, y]),
        );
        need(hits.every(([x, y]) => Math.abs(x) < 80 && Math.abs(y) < 80));
        const a = only(
          range(-9, 9).filter(
            (v) => v < co[1] - v && v * (co[1] - v) === co[2],
          ),
        );
        const c = co[1] - a;
        const [p, q0] = ints(
          [E(`p+q-(${co[3]})`), E(`(${c})p+(${a})q-(${co[4]})`)],
          ["p", "q"],
        );
        const N = p * q0 - k;
        return res(
          hits.length,
          N,
          times(E(`x+(${a})y+(${p})`), E(`x+(${c})y+(${q0})`)),
          2 * divisors(N).length,
        );
      },
    }),
    spec({
      key: "sum-of-three-from-pair-sums",
      format: "객관식",
      difficulty: "심화중",
      title: "두 수씩 더한 값의 곱으로 되찾는 세 자연수",
      ability: "reasoning",
      plan: "세 문자의 식을 두 문자씩 더한 식의 곱으로 고치고 약수의 조합을 조건으로 가려낸다.",
      why: "인수분해한 뒤 약수의 조합에서 홀짝과 크기의 조건을 스스로 찾아 써야 한다.",
      concepts: [3, 5],
      pre: [PRIMES, ARRANGE, "m2-02-06-c3"],
      prompt:
        "세 자연수 $a$, $b$, $c$가 $a^2(b+c)+b^2(c+a)+c^2(a+b)+2abc=@$을 만족시킬 때, $a+b+c$의 값은?",
      args: [
        [1, 2, 3, 2],
        [1, 2, 4, 1],
        [1, 3, 4, 3],
        [2, 3, 4, 2],
        [1, 2, 5, 3],
      ],
      make(a, b, c, under) {
        const N = (a + b) * (b + c) * (c + a);
        const out = a + b + c;
        const sets = span(2, N).flatMap((u) =>
          N % u || u ** 3 > N
            ? []
            : span(u, N / u)
                .filter((v) => (N / u) % v === 0 && v * v <= N / u)
                .map((v) => [u, v, N / u / v]),
        );
        const good = sets.filter(
          ([u, v, w]) => u + v > w && (u + v + w) % 2 === 0,
        );
        if (good.length !== 1) throw Error("조합이 하나가 아닙니다.");
        const near2 = sets.filter(([u, v, w]) => u + v > w);
        const show = (t: number[]) => `$${t.join("\\times ")}$`;
        return {
          branch:
            near2.length > 1
              ? "홀짝으로 한 번 더 가림"
              : "크기의 조건만으로 정해짐",
          slots: [N],
          answer: `$${out}$`,
          steps: [
            `$a$에 대하여 정리하면 좌변은 $(b+c)a^2+(b^2+2bc+c^2)a+bc(b+c)$이고, $b^2+2bc+c^2=(b+c)^2$이므로 $b+c$로 묶어 $(b+c)\\{a^2+(b+c)a+bc\\}=(a+b)(b+c)(c+a)$이다.`,
            `$a+b$, $b+c$, $c+a$는 모두 $2$ 이상의 자연수이고 곱이 $${N}$이다. 또 두 식의 합에서 나머지 식을 빼면 $a$, $b$, $c$ 가운데 하나의 $2$배이므로, 두 수의 합은 나머지 수보다 크고 세 수의 합 $2(a+b+c)$는 짝수이다.`,
            `$${N}$을 $2$ 이상의 세 자연수의 곱으로 나타내었을 때 작은 두 수의 합이 가장 큰 수보다 큰 것은 ${
              near2.length > 1
                ? `${near2.map(show).join(", ")}이고, 이 가운데 세 수의 합이 짝수인 것은 ${show(good[0])}이다.`
                : `${show(good[0])}뿐이고, 세 수의 합도 짝수이다.`
            }`,
            `따라서 $2(a+b+c)=${good[0].join("+")}=${2 * out}$이므로 $a+b+c=${out}$이다. 이때 세 자연수는 $${a}$, $${b}$, $${c}$이다.`,
          ],
          wrong: split(
            out,
            [
              [2 * out, "세 식의 합을 반으로 나누지 않았다."],
              [out + 1, "세 수의 합이 짝수여야 함을 살피지 않았다."],
              [out - 1, "크기의 조건을 확인하지 않고 약수를 골랐다."],
              [a * b * c, "세 수의 합이 아니라 곱을 구했다."],
              [out + 3, "약수의 조합을 잘못 골랐다."],
            ],
            under,
          ),
        };
      },
      check([s]) {
        const N = int(s);
        const hits = range(1, 30).flatMap((a) =>
          range(a, 30).flatMap((b) =>
            range(b, 120)
              .filter(
                (c) =>
                  a * a * (b + c) +
                    b * b * (c + a) +
                    c * c * (a + b) +
                    2 * a * b * c ===
                  N,
              )
              .map((c) => [a, b, c]),
          ),
        );
        const [a, b, c] = only(hits);
        return res(
          a + b + c,
          E("a^2(b+c)+b^2(c+a)+c^2(a+b)+2abc"),
          eq("2(a+b+c)", 2 * (a + b + c)),
          a,
          b,
          c,
        );
      },
    }),
    spec({
      key: "primes-of-a-palindromic-number",
      format: "단답형",
      difficulty: "심화중",
      title: "숫자가 앞뒤로 같은 수의 소인수",
      ability: "problem_solving",
      plan: "자릿값을 문자로 보아 수를 대칭인 사차식의 값으로 고치고 인수분해하여 소인수를 찾는다.",
      why: "수를 다항식의 값으로 바꾸는 발상과 대칭 사차식의 인수분해를 함께 써야 한다.",
      concepts: [4, 5],
      pre: [PRIMES, SUB, NUMBER],
      prompt:
        "자연수 $@$을 다항식의 인수분해를 이용하여 소인수분해할 때, 서로 다른 소인수의 합을 구하시오.",
      args: [
        [1, 2],
        [1, 3],
        [2, 3],
        [0, 1],
        [0, 3],
      ],
      make(p, k) {
        const [G, H] = [C(1, p, 1), C(1, k, 1)];
        const F = G.times(H);
        const [N, u, w] = [F, G, H].map((f) => value(f, 10));
        const T = V("t");
        const [s, m] = [p + k, p * k];
        const split1 = (v: number) => {
          let r = v;
          return primeFactors(v)
            .map((q) => {
              let e = 0;
              for (; r % q === 0; r /= q) e++;
              return e > 1 ? `${q}^${e}` : `${q}`;
            })
            .join("\\times ");
        };
        const tell = (v: number) =>
          prime(v) ? `$${v}$은 소수` : `$${v}=${split1(v)}$`;
        const ps = primeFactors(N);
        const out = ps.reduce((a, b) => a + b, 0);
        const quad = T.pow(2).plus(T.times(s)).plus(m);
        return {
          branch: p
            ? "두 이차식에 모두 일차항이 있음"
            : "한 이차식에 일차항이 없음",
          slots: [N],
          answer: `$${out}$`,
          steps: [
            `각 자리의 숫자를 계수로 보면 $${N}$은 $f(x)=${F.tex}$에 $x=10$을 대입한 값이다.`,
            `$f(x)$의 계수는 앞뒤로 같으므로 $x^2$으로 묶고 $x+\\dfrac{1}{x}=t$로 놓으면 $f(x)=x^2(t^2-2${lead(s)}t${sgn(m + 2)})$이다. 괄호 안의 식은 $${quad.tex}=${prod(T.plus(p), T.plus(k))}$이므로 $f(x)=(${G.tex})(${H.tex})$이다.`,
            `$x=10$을 대입하면 $${N}=${u}\\times ${w}$이고, ${tell(u)}, ${tell(w)}이다.`,
            `따라서 서로 다른 소인수는 ${list(ps)}이고 그 합은 $${out}$이다.`,
          ],
        };
      },
      check([s]) {
        const N = int(s);
        const ds = s.split("").map(Number);
        need(ds.length === 5 && ds.join("") === [...ds].reverse().join(""));
        const f = E(ds.map((d, i) => `${d}x^${4 - i}`).join("+"));
        const [g, h] = only(
          quadPairs(f).filter((w) => w.every((e) => c4(e, 1) >= 0)),
        );
        const ps = primes(N);
        need(at(g, "x", 10) * at(h, "x", 10) === N);
        return res(
          ps.reduce((a, b) => a + b, 0),
          f,
          N,
          ...ps,
        );
      },
    }),
    spec({
      key: "ratio-from-a-homogeneous-cubic",
      format: "단답형",
      difficulty: "심화중",
      title: "삼차의 관계식이 정하는 두 양수",
      ability: "reasoning",
      plan: "두 문자의 삼차식을 한 문자의 식처럼 보아 인수분해하고 양수 조건으로 비를 정한다.",
      why: "다른 문자의 배수를 대입하여 인수를 찾고 남은 인수가 0이 될 수 없음을 밝혀야 한다.",
      concepts: [1, 2],
      pre: [ZERO, PAIRS, "m2-01-08-c6"],
      prompt:
        "두 양수 $x$, $y$가 $@=0$, $x-y=@$를 만족시킬 때, $x^2+y^2$의 값을 구하시오.",
      args: [
        [2, 1, 3, 3],
        [3, 2, 1, 4],
        [2, 3, 2, 5],
        [4, 1, 1, 6],
        [3, 1, 5, 8],
      ],
      make(p, a, b, d) {
        const [L, G] = [
          X.minus(Y.times(p)),
          X.pow(2).plus(X.times(Y).times(a)).plus(Y.pow(2).times(b)),
        ];
        const F = L.times(G);
        const y = d / (p - 1);
        const x = p * y;
        const cs = [3, 2, 1, 0].map((e) => F.at("x", e).at("y", 3 - e).n);
        return {
          branch:
            x % 2 === y % 2 ? "두 수의 홀짝이 같음" : "두 수의 홀짝이 다름",
          slots: [F.tex, d],
          answer: `$${x * x + y * y}$`,
          steps: [
            `$x$에 대한 삼차식으로 보고 $x=${p}y$를 대입하면 $y^3$의 계수가 $${run(cs, p)}$이므로 $${L.tex}$는 주어진 식의 인수이다. 나눈 몫은 $${G.tex}$이므로 $(${L.tex})(${G.tex})=0$이다.`,
            `$x$, $y$가 양수이면 $${G.tex}$의 모든 항이 양수이므로 이 식은 $0$이 될 수 없다. 따라서 $x=${p}y$이다.`,
            `$x-y=${d}$에 대입하면 $${p === 2 ? "" : p - 1}y=${d}$이므로 $y=${y}$, $x=${x}$이다. 따라서 $x^2+y^2=${x * x}+${y * y}=${x * x + y * y}$이다.`,
          ],
        };
      },
      check([F, s]) {
        const f = E(F);
        const d = int(s);
        const g = put(f, "x", E(`y+${d}`));
        const y = only(range(1, 60).filter((v) => at(g, "y", v) === 0));
        const x = y + d;
        need(x % y === 0);
        const m = quotient(f, E(`x-${x / y}y`));
        need(["x^2", "xy", "y^2"].every((t) => cof(m, t) > 0));
        return res(
          x * x + y * y,
          m,
          eq("x", E(`${x / y}y`)),
          eq("y", y),
          eq("x", x),
        );
      },
    }),
    spec({
      key: "natural-pairs-on-a-cubic-relation",
      format: "서술형",
      difficulty: "심화중",
      title: "삼차의 관계식을 만족하는 자연수의 순서쌍",
      ability: "problem_solving",
      plan: "차수가 낮은 문자로 정리하여 세 일차식의 곱으로 고치고 약수가 되는 자연수를 모두 살핀다.",
      why: "정리할 문자를 고른 뒤 한 문자의 범위를 좁혀 모든 경우를 확인해야 한다.",
      concepts: [2, 5],
      pre: [DIVISORS, GAP, ARRANGE],
      prompt:
        "$@=@$을 만족시키는 두 자연수 $x$, $y$의 순서쌍 $(x, y)$를 모두 구하고, 그 과정을 서술하시오.",
      args: [
        [1, 1, 120],
        [1, 1, 48],
        [2, 1, 96],
        [1, 2, 60],
        [3, 1, 72],
      ],
      make(k, p, N) {
        const [L, M] = [X.plus(Y.times(k)), X.pow(2).minus(p * p)];
        const F = L.times(M);
        const rows = span(p + 1, 40)
          .filter((x) => N % (x * x - p * p) === 0 && x * (x * x - p * p) < N)
          .map((x) => {
            const w = N / (x * x - p * p);
            const y = (w - x) / k;
            return { x, w, y: Number.isInteger(y) && y > 0 ? y : undefined };
          });
        const good = rows.filter((r) => r.y !== undefined);
        if (!good.length) throw Error("순서쌍이 없습니다.");
        const text = good.map((r) => `$${pt(r.x, r.y!)}$`).join(", ");
        const head = k === 1 ? "" : `${k}`;
        const three = prod(X.plus(p), X.minus(p), L);
        return {
          branch: good.length > 1 ? "순서쌍이 둘 이상" : "순서쌍이 하나",
          slots: [F.tex, N],
          answer: text,
          steps: [
            [
              `좌변은 $y$에 대하여 일차식이므로 $y$에 대하여 정리하면 $${head}(${M.tex})y+(${M.times(X).tex})$이다.`,
              `차수가 낮은 문자를 골라 정리하였다.`,
              `$x$에 대하여 정리하고 두 항씩 묶어도 된다.`,
              `좌변을 묶지 않고 수를 넣어 찾기 시작하였다.`,
            ],
            [
              `$${M.times(X).tex}=x(${M.tex})$이므로 $${M.tex}$로 묶으면 좌변은 $(${M.tex})(${L.tex})=${three}$이다.`,
              `공통인수로 묶었다.`,
              `$x=${p}$과 $x=${-p}$를 대입한 값이 $0$임을 이용하여도 된다.`,
              `공통인수로 묶을 때 남는 식을 잘못 썼다.`,
            ],
            [
              `우변이 양수이고 $${L.tex}$가 양수이므로 $${M.tex}$도 양수이고 $x$는 $${p + 1}$ 이상이다. 또 $${L.tex}$는 $x$보다 크므로 $x(${M.tex})<${N}$이고, $${M.tex}$은 $${N}$의 약수이다. 이를 만족시키는 $x$는 ${list(rows.map((r) => r.x))}이다.`,
              `$x$의 범위를 하나 이상 바르게 정하였다.`,
              `$x+${p}$와 $x-${p}$가 모두 약수임을 이용하여 좁혀도 된다.`,
              `$x$의 범위를 정하지 않고 몇 개만 확인하였다.`,
            ],
            [
              `이때 $${L.tex}$의 값은 차례로 ${list(rows.map((r) => r.w))}이므로 자연수 $y$가 정해지는 것은 ${good.map((r) => `$x=${r.x}$일 때 $y=${r.y}$`).join(", ")}이다.`,
              `한 경우의 $y$의 값을 구하였다.`,
              `각 경우를 처음 식에 대입하여 확인하여도 된다.`,
              `$y$가 자연수가 아닌 경우를 함께 답하였다.`,
            ],
            `따라서 구하는 순서쌍은 ${text}이다.`,
          ],
        };
      },
      check([F, s]) {
        const f = E(F);
        const N = int(s);
        const [u, w] = [coef(f, "y", 1), coef(f, "y", 0)];
        const hits = range(1, 60).flatMap((x) => {
          const [a, b] = [at(u, "x", x), at(w, "x", x)];
          const y = (N - b) / a;
          return a !== 0 && Number.isInteger(y) && y > 0 ? [[x, y]] : [];
        });
        const k = c4(u, 2);
        const m = times(u, n(1, k));
        return res(
          hits.map(([x, y]) => `$(${x}, ${y})$`).join(", "),
          f,
          f,
          hits.map(([x]) => x),
          hits.map(([, y]) => eq("y", y)),
          ...(same(times(m, E(`x+${k}y`)), f) ? [] : [n(-999999)]),
        );
      },
    }),
    spec({
      key: "nonnegative-symmetric-quartic",
      format: "서술형",
      difficulty: "심화중",
      title: "늘 0 이상인 대칭 사차식",
      ability: "reasoning",
      plan: "값이 0이 되는 정수로 두 번 나누어 완전제곱인 인수를 찾고 남은 이차식의 부호를 밝힌다.",
      why: "인수분해에 이어 모든 실수에서의 부호와 등호가 성립하는 경우까지 증명해야 한다.",
      concepts: [4, 1],
      pre: ["m3-03-01-c9", COMPLETE, "m2-02-01-c7"],
      prompt:
        "다항식 $@$를 인수분해하고, 모든 실수 $x$에 대하여 이 식의 값이 $0$ 이상임을 설명하시오. 또 값이 $0$이 되는 실수 $x$를 모두 구하시오.",
      args: [
        [1, 1],
        [-1, 1],
        [1, -1],
        [-1, 0],
        [-1, -1],
      ],
      make(s, p) {
        const [L, G] = [X.plus(s), C(1, p, 1)];
        const H = L.times(G);
        const F = L.times(H);
        const sq =
          p === 0
            ? "x^2+1"
            : `\\left(x${p > 0 ? "+" : "-"}\\dfrac{1}{2}\\right)^2+\\dfrac{3}{4}`;
        return {
          branch:
            s > 0 ? "값이 0이 되는 실수가 음수" : "값이 0이 되는 실수가 양수",
          slots: [F.tex],
          answer: `$${prod(L, L, G)}$, $x=${-s}$`,
          steps: [
            [
              `$f(x)=${F.tex}$라 하면 $f(${-s})=${run(coefsOf(F), -s)}$이므로 $${L.tex}$로 나눌 수 있고, 몫은 $${H.tex}$이다.`,
              `값이 $0$이 되는 정수를 찾았다.`,
              `계수가 앞뒤로 같으므로 $x+\\dfrac{1}{x}$을 한 문자로 놓아도 된다.`,
              `값이 $0$이 되는 정수의 부호를 잘못 옮겨 인수를 정하였다.`,
            ],
            [
              `이 몫에 $x=${-s}$를 대입한 값도 $${run(coefsOf(H), -s)}$이므로 한 번 더 나누면 $f(x)=${prod(L, L, G)}$이다.`,
              `몫에 같은 수를 다시 대입하였다.`,
              `몫의 항을 두 개씩 묶어 인수분해하여도 된다.`,
              `한 번만 나누고 인수분해를 끝냈다.`,
            ],
            [
              p === 0
                ? `$x^2$은 $0$ 이상이므로 $${sq}$은 모든 실수 $x$에 대하여 $0$보다 크다.`
                : `$${G.tex}=${sq}$이므로 이 이차식은 모든 실수 $x$에 대하여 $0$보다 크다.`,
              `이차식의 부호를 밝히려고 식을 고쳤다.`,
              `이차함수의 최솟값이 양수임을 이용하여도 된다.`,
              `몇 개의 수를 넣어 보고 늘 양수라고 하였다.`,
            ],
            [
              `$(${L.tex})^2$은 $0$ 이상이고 다른 인수는 양수이므로 $f(x)$의 값은 $0$ 이상이다. 값이 $0$이 되는 것은 $${L.tex}=0$일 때뿐이므로 $x=${-s}$이다.`,
              `두 인수의 부호를 각각 말하였다.`,
              `$x$가 $${-s}$이 아니면 값이 양수임을 보여도 된다.`,
              `값이 $0$이 되는 경우를 확인하지 않았다.`,
            ],
            `따라서 주어진 식은 $${prod(L, L, G)}$로 인수분해되고, 값이 $0$이 되는 실수는 $${-s}$ 하나뿐이다.`,
          ],
        };
      },
      check([F]) {
        const f = E(F);
        const r = only(rootsIn(f));
        const [h] = divide(f, lineAt(r));
        const [g, left] = divide(h, lineAt(r));
        need(isNil(left));
        const [p, c] = [c4(g, 1), c4(g, 0)];
        need(4 * c - p * p > 0);
        const text = `(x-(${r}))^2(x^2+(${p})x+(${c}))`;
        need(same(E(text), f));
        return res(
          `$${text}$, $x=${r}$`,
          [eq(`f(${r})`, 0), h],
          times(times(lineAt(r), lineAt(r)), g),
          g,
          eq("x", r),
        );
      },
    }),
    /* ── 심화상 ── */
    spec({
      key: "ordered-triples-from-one-added",
      format: "객관식",
      difficulty: "심화상",
      title: "세 자연수의 곱과 합이 섞인 관계식",
      ability: "problem_solving",
      plan: "양변에 1을 더하여 세 일차식의 곱으로 고치고 약수의 조합과 놓는 차례를 모두 센다.",
      why: "인수분해가 되도록 1을 더하는 발상과, 같은 수가 있는 조합을 따로 세는 판단이 필요하다.",
      concepts: [2, 5],
      pre: [PRIMES, FOUR, "m2-09-02-c1"],
      prompt:
        "$xyz+xy+yz+zx+x+y+z=@$을 만족시키는 세 자연수 $x$, $y$, $z$의 순서쌍 $(x, y, z)$의 개수는?",
      args: [
        [29, 1],
        [23, 2],
        [35, 3],
        [47, 2],
        [59, 1],
      ],
      make(M, under) {
        const N = M + 1;
        const sets = span(2, N).flatMap((u) =>
          N % u || u ** 3 > N
            ? []
            : span(u, N / u)
                .filter((v) => (N / u) % v === 0 && v * v <= N / u)
                .map((v) => [u, v, N / u / v]),
        );
        const twin = sets.filter(([u, v, w]) => u === v || v === w);
        const free = sets.filter(([u, v, w]) => u !== v && v !== w);
        const out = 3 * twin.length + 6 * free.length;
        const show = (ts: number[][]) =>
          ts.map((t) => `$${t.join("\\times ")}$`).join(", ");
        return {
          branch: twin.length
            ? "같은 수가 있는 조합이 있음"
            : "세 수가 모두 다름",
          slots: [M],
          answer: `$${out}$`,
          steps: [
            `좌변을 $x$에 대하여 정리하면 $x(yz+y+z+1)+(yz+y+z)$이다. 양변에 $1$을 더하면 좌변은 $x(yz+y+z+1)+(yz+y+z+1)=(x+1)(yz+y+z+1)$이고, $yz+y+z+1=(y+1)(z+1)$이므로 $(x+1)(y+1)(z+1)=${N}$이다.`,
            `$x$, $y$, $z$가 자연수이므로 세 인수는 모두 $2$ 이상이다. $${N}$을 $2$ 이상의 세 자연수의 곱으로 나타내는 방법을 차례를 생각하지 않고 모두 적으면 ${show(sets)}이다.`,
            `${free.length ? `세 수가 모두 다른 것은 ${show(free)}이고, 각각 놓는 차례가 $6$가지이다. ` : ""}${twin.length ? `두 수가 같은 것은 ${show(twin)}이고, 각각 놓는 차례가 $3$가지이다. ` : ""}따라서 순서쌍의 개수는 $${free.length && twin.length ? `6\\times ${free.length}+3\\times ${twin.length}=${out}` : `6\\times ${free.length}=${out}`}$이다.`,
          ],
          wrong: split(
            out,
            [
              [sets.length, "세 수를 놓는 차례를 생각하지 않았다."],
              [
                twin.length ? 6 * sets.length : out / 2,
                twin.length
                  ? "두 수가 같은 조합도 여섯 가지로 세었다."
                  : "놓는 차례를 반만 세었다.",
              ],
              [out + 3, "인수가 1인 조합을 함께 세었다."],
              [out - 3, "약수의 조합 하나를 빠뜨렸다."],
              [out + 6, "약수의 조합을 겹쳐 세었다."],
            ],
            under,
          ),
        };
      },
      check([s]) {
        const M = int(s);
        const hits = range(1, M).flatMap((x) =>
          range(1, M).flatMap((y) => {
            const z = (M - x * y - x - y) / (x * y + x + y + 1);
            return Number.isInteger(z) && z > 0 ? [[x, y, z]] : [];
          }),
        );
        return res(
          hits.length,
          eq("(x+1)(y+1)(z+1)", M + 1),
          E("(x+1)(yz+y+z+1)"),
          ...hits.map((t) => product(...t.map((v) => n(v + 1)))),
        );
      },
    }),
    spec({
      key: "integers-splitting-a-symmetric-quartic",
      format: "객관식",
      difficulty: "심화상",
      title: "대칭 사차식이 나누어지게 하는 정수의 개수",
      ability: "reasoning",
      plan: "두 이차식의 상수항이 모두 1인 경우와 모두 음의 1인 경우로 나누어 계수를 비교한다.",
      why: "상수항의 두 경우를 빠짐없이 나누고 두 경우에서 나온 정수가 겹치는지 가려야 한다.",
      concepts: [4],
      pre: [DIVISORS, EXPAND, "m1-02-04-c4"],
      prompt:
        "다항식 $x^4+kx^3@x^2+kx+1$이 계수가 정수인 두 이차식의 곱으로 인수분해되도록 하는 정수 $k$의 개수는?",
      args: [
        [8, 2],
        [-2, 1],
        [-6, 3],
        [14, 2],
        [-18, 2],
      ],
      make(m, under) {
        const c = m - 2;
        const ps = span(-Math.abs(c), Math.abs(c)).filter(
          (v) => v && c % v === 0 && v <= c / v,
        );
        const first = [...new Set(ps.map((v) => v + c / v))].sort(
          (a, b) => a - b,
        );
        const e = rootOf(-(m + 2));
        const all = [...new Set([...first, ...(e === undefined ? [] : [0])])];
        const out = all.length;
        const both = e !== undefined && first.includes(0);
        return {
          branch:
            e === undefined
              ? "상수항이 음수인 경우가 없음"
              : both
                ? "두 경우에서 같은 정수가 나옴"
                : "두 경우의 정수가 겹치지 않음",
          slots: [sgn(m)],
          answer: `$${out}$`,
          steps: [
            `두 이차식의 이차항의 계수를 모두 $1$로 할 수 있고 상수항의 곱이 $1$이므로, 두 이차식은 $(x^2+px+1)(x^2+qx+1)$이거나 $(x^2+px-1)(x^2+qx-1)$이다.`,
            `상수항이 모두 $1$이면 $k=p+q$, $pq+2=${m}$이므로 $pq=${c}$이다. 이를 만족시키는 정수 $p$, $q$의 짝은 차례를 생각하지 않으면 ${ps.map((v) => `$${pt(v, c / v)}$`).join(", ")}이고, $k$의 값은 ${list(first)}이다.`,
            `상수항이 모두 $-1$이면 $x^3$의 계수에서 $k=p+q$, $x$의 계수에서 $k=-(p+q)$이므로 $k=0$이고 $q=-p$이다. $x^2$의 계수에서 $-p^2-2=${m}$, 즉 $p^2=${-(m + 2)}$이다. ${e === undefined ? "제곱이 음수가 되는 정수는 없으므로 이 경우의 $k$는 없다." : `이를 만족시키는 정수 $p$가 있으므로 $k=0$도 알맞다.`}`,
            `${both ? "두 경우에서 함께 나온 $k=0$을 한 번만 세면" : "두 경우에서 겹치는 값은 없으므로"} 정수 $k$의 개수는 $${out}$이다.`,
          ],
          wrong: split(
            out,
            [
              [
                e === undefined ? out / 2 : both ? out + 1 : out - 1,
                e === undefined
                  ? "음의 정수의 짝을 빠뜨렸다."
                  : both
                    ? "겹치는 정수를 두 번 세었다."
                    : "상수항이 모두 음수인 경우를 빠뜨렸다.",
              ],
              [ps.length * 2, "두 수를 바꾼 짝을 따로 세었다."],
              [out + 2, "정수가 되지 않는 짝을 함께 세었다."],
              [out - 2, "약수의 짝을 일부 빠뜨렸다."],
              [out + 3, "약수의 짝을 겹쳐 세었다."],
            ],
            under,
          ),
        };
      },
      check([s]) {
        const m = int(E(`0${s}`));
        const ks = range(-40, 40).filter(
          (k) => quadPairs(E(`x^4+(${k})x^3+(${m})x^2+(${k})x+1`)).length > 0,
        );
        return res(ks.length, eq("pq", m - 2), eq("p^2", -m - 2), ...ks);
      },
    }),
    spec({
      key: "two-equal-integers-from-a-cycle",
      format: "단답형",
      difficulty: "심화상",
      title: "문자를 돌려 쓴 식이 0일 때의 세 정수",
      ability: "problem_solving",
      plan: "문자를 돌려 쓴 식을 인수분해하여 두 수가 같음을 찾고, 합과 곱에서 얻은 삼차식을 다시 인수분해한다.",
      why: "두 번의 인수분해를 잇고 정수라는 조건으로 남은 이차식을 없애야 한다.",
      concepts: [3, 1, 5],
      pre: [ZERO, PAIRS, DIVISORS],
      prompt:
        "세 정수 $a$, $b$, $c$가 $a^2(b-c)+b^2(c-a)+c^2(a-b)=0$, $a+b+c=@$, $abc=@$를 만족시킬 때, $a^2+b^2+c^2$의 값을 구하시오.",
      args: [
        [2, 3],
        [3, -4],
        [-2, 5],
        [1, 4],
        [4, 1],
      ],
      make(t, u) {
        const [S, Q] = [2 * t + u, t * t * u];
        const T = V("t");
        const F = T.pow(3).times(2).minus(T.pow(2).times(S)).plus(Q);
        const even = S % 2 === 0 && Q % 2 === 0;
        const G = even ? F.over(2) : F;
        const [H] = G.div(T.minus(t), "t");
        const out = 2 * t * t + u * u;
        const cs = [3, 2, 1, 0].map((e) => G.at("t", e).n);
        const [h2, h1, h0] = [2, 1, 0].map((e) => H.at("t", e).n);
        const D = h1 * h1 - 4 * h2 * h0;
        const sq = T.times(2 * h2).plus(h1);
        return {
          branch:
            D < 0
              ? "남은 이차식이 0이 되는 실수가 없음"
              : "남은 이차식이 0이 되는 수가 정수가 아님",
          slots: [S, Q],
          answer: `$${out}$`,
          steps: [
            `첫째 식의 좌변을 $a$에 대하여 정리하여 $b-c$로 묶으면 $(b-c)\\{a^2-(b+c)a+bc\\}=(b-c)(a-b)(a-c)$이다. 이 값이 $0$이므로 세 정수 가운데 적어도 두 수는 같다.`,
            `같은 두 수를 $t$라 하면 나머지 수는 $${S}-2t$이고, 세 수의 곱에서 $t^2(${S}-2t)=${Q}$이다. 정리하면 $${F.tex}=0$${even ? `, 즉 $${G.tex}=0$` : ""}이다.`,
            `$t=${t}$을 대입하면 좌변은 $${run(cs, t)}$이므로 $${T.minus(t).tex}$로 나누어 $(${T.minus(t).tex})(${H.tex})=0$이다.`,
            `$${H.tex}=0$의 양변에 $${4 * h2}$를 곱하여 정리하면 $(${sq.tex})^2=${D}$이고, $${D}$${D < 0 ? "는 음수이므로" : "는 어떤 정수의 제곱도 아니므로"} 이를 만족시키는 정수 $t$는 없다. 따라서 $t=${t}$이고 나머지 수는 $${u}$이므로 $a^2+b^2+c^2=2\\times ${wrap(t)}^2+${wrap(u)}^2=${out}$이다.`,
          ],
        };
      },
      check([s, q]) {
        const [S, Q] = [int(s), int(q)];
        const f = E("a^2(b-c)+b^2(c-a)+c^2(a-b)");
        const hits = range(-40, 40).flatMap((a) =>
          range(a, 40).flatMap((b) => {
            const c = S - a - b;
            return c >= b && a * b * c === Q && abc(f, a, b, c) === 0
              ? [[a, b, c]]
              : [];
          }),
        );
        const [a, b, c] = only(hits);
        const t = b;
        const u = S - 2 * t;
        const cubic = E(`2t^3-(${S})t^2+(${Q})`);
        const [h] = divide(cubic, E(`t-(${t})`), "t");
        const w =
          c4(h, 0, "t") % 2 || c4(h, 1, "t") % 2 ? h : times(h, n(1, 2));
        return res(
          a * a + b * b + c * c,
          times(times(E("b-c"), E("a-b")), E("a-c")),
          cubic,
          w,
          eq("t", t),
          u,
        );
      },
    }),
    spec({
      key: "least-middle-coefficient",
      format: "단답형",
      difficulty: "심화상",
      title: "늘 0 이상이 되게 하는 가운데 계수의 최솟값",
      ability: "reasoning",
      plan: "역수와의 합으로 치환하고 그 합이 가질 수 있는 범위에서 이차식의 최솟값을 살핀다.",
      why: "치환한 문자의 범위에 따라 최솟값을 갖는 자리가 달라지므로 경우를 나누어야 한다.",
      concepts: [4],
      pre: ["m3-04-03-c5", "m2-02-01-c7", COMPLETE],
      prompt:
        "모든 실수 $x$에 대하여 다항식 $x^4@x^3+kx^2@x+1$의 값이 $0$ 이상이 되도록 하는 실수 $k$의 최솟값을 구하시오.",
      args: [[6], [2], [-3], [-8], [10]],
      make(a) {
        const big = Math.abs(a) >= 4;
        const edge = a > 0 ? -2 : 2;
        const k = big ? 2 + (a * a) / 4 : 2 * Math.abs(a) - 2;
        const h = -a / 2;
        const T = V("t");
        const g = T.pow(2).plus(T.times(a)).minus(2).tex;
        return {
          branch: big ? "꼭짓점이 범위 안에 있음" : "꼭짓점이 범위 밖에 있음",
          slots: [lead(a), lead(a)],
          answer: `$${k}$`,
          steps: [
            `$x=0$이면 값은 $1$이므로 조건을 만족시킨다. $x$가 $0$이 아니면 $x^2$이 양수이므로 $x^2$으로 묶은 식 $x^2+\\dfrac{1}{x^2}${lead(a)}\\left(x+\\dfrac{1}{x}\\right)+k$가 $0$ 이상이면 된다.`,
            `$x+\\dfrac{1}{x}=t$로 놓으면 이 식은 $${g}+k$이다. $t^2-4=\\left(x-\\dfrac{1}{x}\\right)^2\\geq 0$이므로 $t$는 $2$ 이상이거나 $-2$ 이하이고, 거꾸로 이 범위의 모든 $t$에 대하여 $x^2-tx+1=0$인 실수 $x$가 있다.`,
            big
              ? `$${g}+k=\\left(t${h > 0 ? "-" : "+"}${num(frac(Math.abs(h) * 2, 2))}\\right)^2-${(a * a) / 4 + 2}+k$이고, $t=${h}$는 위의 범위에 들어 있으므로 이때 가장 작은 값 $k-${(a * a) / 4 + 2}$를 갖는다.`
              : `$${g}+k=\\left(t${h > 0 ? "-" : "+"}${num(frac(Math.abs(a), 2))}\\right)^2-${num(frac(a * a + 8, 4))}+k$이고, $t=${num(frac(-a, 2))}$은 위의 범위에 들어 있지 않다. 범위에서 이 수에 가장 가까운 $t=${edge}$일 때 가장 작은 값 $4${sgn(a * edge)}-2+k=k-${k}$를 갖는다.`,
            `이 값이 $0$ 이상이어야 하므로 $k\\geq ${k}$이다. 따라서 실수 $k$의 최솟값은 $${k}$이다.`,
          ],
        };
      },
      check([s, t]) {
        need(s === t);
        const a = c4(E(`0${s}x`), 1);
        // x가 0이 아닌 모든 실수에서 k ≥ -(x^4+ax^3+ax+1)/x^2
        const need1 = (x: number) =>
          -(x ** 4 + a * x ** 3 + a * x + 1) / (x * x);
        let best = -Infinity;
        for (let i = 1; i <= 40000; i++)
          for (const x of [i / 2000, -i / 2000])
            best = Math.max(best, need1(x));
        const k = Math.round(best * 4) / 4;
        need(Math.abs(best - k) < 1e-3);
        const far = Math.abs(a) >= 4 ? -a / 2 : a > 0 ? -2 : 2;
        return res(k, eq("t", far), E(`t^2+(${a})t-2+k`), E(`k-${k}`));
      },
    }),
    spec({
      key: "all-triples-on-a-cyclic-cube-expression",
      format: "서술형",
      difficulty: "심화상",
      title: "세제곱을 돌려 쓴 식을 만족하는 세 자연수",
      ability: "reasoning",
      plan: "한 문자에 대하여 정리하여 세 차와 합의 곱으로 고치고 두 차로 경우를 나누어 모두 찾는다.",
      why: "사차의 식을 끝까지 인수분해하고 두 차와 합이 함께 만족해야 하는 조건으로 경우를 줄여야 한다.",
      concepts: [3, 5],
      pre: [DIVISORS, "m3-02-02-c1", "m2-03-01-c2"],
      prompt:
        "$a^3(b-c)+b^3(c-a)+c^3(a-b)$를 인수분해하고, 이를 이용하여 $a>b>c$이고 이 식의 값이 $@$인 세 자연수 $a$, $b$, $c$의 순서쌍 $(a, b, c)$를 모두 구하시오. 그 과정도 서술하시오.",
      args: [[12], [60], [48], [30], [84]],
      make(N) {
        const rows = span(1, 30).flatMap((p) =>
          span(1, 30)
            .filter((k) => N % (p * k * (p + k)) === 0)
            .map((k) => {
              const s = N / (p * k * (p + k));
              const c = (s - p - 2 * k) / 3;
              return {
                p,
                k,
                s,
                c: Number.isInteger(c) && c > 0 ? c : undefined,
              };
            }),
        );
        const good = rows.filter((r) => r.c !== undefined);
        const triples = good
          .map((r) => [r.c! + r.k + r.p, r.c! + r.k, r.c!])
          .sort((u, v) => u[0] - v[0]);
        const text = triples.map((t) => `$${pt(...t)}$`).join(", ");
        const low = rows.filter((r) => r.c === undefined);
        return {
          branch: good.length > 1 ? "순서쌍이 둘 이상" : "순서쌍이 하나",
          slots: [N],
          answer: `$(a-b)(b-c)(a-c)(a+b+c)$, ${text}`,
          steps: [
            [
              `$a$에 대하여 정리하면 주어진 식은 $(b-c)a^3-(b^3-c^3)a+bc(b^2-c^2)$이고, $b-c$로 묶으면 $(b-c)\\{a^3-(b^2+bc+c^2)a+bc(b+c)\\}$이다.`,
              `한 문자에 대하여 정리하고 공통인수를 찾았다.`,
              `$a=b$를 대입한 값이 $0$임을 먼저 이용하여도 된다.`,
              `세제곱의 차를 인수분해하지 않아 공통인수를 찾지 못하였다.`,
            ],
            [
              `괄호 안의 식은 $a=b$, $a=c$일 때 $0$이므로 $a-b$, $a-c$로 나누어지고, 나눈 몫은 $a+b+c$이다. 따라서 주어진 식은 $(a-b)(b-c)(a-c)(a+b+c)$이다.`,
              `괄호 안의 식에서 인수를 하나 찾았다.`,
              `괄호 안의 식을 $b$에 대하여 다시 정리하여 묶어도 된다.`,
              `마지막에 남는 일차식의 인수를 빠뜨렸다.`,
            ],
            [
              `$a-b=p$, $b-c=q$라 하면 $p$, $q$는 자연수이고 $a-c=p+q$, $a+b+c=3c+p+2q$이다. 따라서 $pq(p+q)(3c+p+2q)=${N}$이다.`,
              `두 차로 나머지 인수를 나타내었다.`,
              `$a$를 기준으로 나머지 두 수를 나타내어도 된다.`,
              `네 인수를 서로 관계없는 약수로 보았다.`,
            ],
            [
              `$pq(p+q)$가 $${N}$의 약수인 $(p, q)$는 ${rows.map((r) => `$${pt(r.p, r.k)}$`).join(", ")}이고, $3c+p+2q$의 값은 차례로 ${list(rows.map((r) => r.s))}이다. 자연수 $c$가 정해지는 것은 ${good.map((r) => `$(p, q)=${pt(r.p, r.k)}$일 때 $c=${r.c}$`).join(", ")}이다. 따라서 구하는 순서쌍은 ${text}이다.`,
              `두 차의 짝을 하나 이상 찾아 세 수를 구하였다.`,
              `$a+b+c$의 값을 약수로 놓고 살펴도 된다.`,
              `$c$가 자연수인지 확인하지 않았다.`,
            ],
            low.length
              ? `나머지 짝에서는 $c$가 자연수가 되지 않으므로 다른 순서쌍은 없다.`
              : `두 차의 짝을 모두 살폈으므로 다른 순서쌍은 없다.`,
          ],
        };
      },
      check([s]) {
        const N = int(s);
        const f = E("a^3(b-c)+b^3(c-a)+c^3(a-b)");
        const val0 = (a: number, b: number, c: number) =>
          a ** 3 * (b - c) + b ** 3 * (c - a) + c ** 3 * (a - b);
        need(abc(f, 5, 3, 2) === val0(5, 3, 2));
        const hits = range(1, 60).flatMap((c) =>
          range(c + 1, 62).flatMap((b) =>
            range(b + 1, 64)
              .filter((a) => val0(a, b, c) === N)
              .map((a) => [a, b, c]),
          ),
        );
        hits.sort((u, v) => u[0] - v[0]);
        need(hits.length > 0);
        const g = "(a-b)(b-c)(a-c)(a+b+c)";
        need(same(E(g), f));
        return res(
          `$${g}$, ${hits.map((t) => `$(${t.join(", ")})$`).join(", ")}`,
          f,
          f,
          eq("pq(p+q)(3c+p+2q)", N),
          hits.map(([, , c]) => eq("c", c)),
        );
      },
    }),
    spec({
      key: "prove-cubic-has-no-integer-factor",
      format: "서술형",
      difficulty: "심화상",
      title: "정수 계수로 나눌 수 없는 삼차식과 나눌 수 있는 조건",
      ability: "reasoning",
      plan: "인수분해된다면 일차식인 인수가 있어야 함을 밝히고 상수항의 약수를 모두 대입하여 판정한다.",
      why: "나눌 수 없음을 모든 약수에서 증명하고 같은 방법으로 가능한 계수를 빠짐없이 찾아야 한다.",
      concepts: [1],
      pre: [DIVISORS, "m1-02-04-c4", "m2-02-01-c3"],
      prompt:
        "다항식 $@$가 계수가 정수이고 차수가 $1$ 이상인 두 다항식의 곱으로 인수분해되지 않음을 설명하시오. 또 $x$의 계수를 정수 $k$로 바꾼 식이 이러한 두 다항식의 곱으로 인수분해되도록 하는 $k$의 값을 모두 구하시오.",
      args: [
        [2, 2],
        [1, 3],
        [-1, 5],
        [2, 4],
        [1, 6],
      ],
      make(K, c) {
        const F = C(1, 0, K, c);
        const ds = span(1, c).filter((v) => c % v === 0);
        const rs = ds.flatMap((v) => [v, -v]);
        const f = (r: number) => r ** 3 + K * r + c;
        const ks = rs.map((r) => -(r ** 3 + c) / r);
        const all = [...new Set(ks)].sort((a, b) => a - b);
        const twin = all.length < ks.length;
        return {
          branch: twin
            ? "서로 다른 약수에서 같은 계수가 나옴"
            : "약수마다 다른 계수가 나옴",
          slots: [F.tex],
          answer: list(all),
          steps: [
            [
              `삼차식이 차수가 $1$ 이상인 두 다항식의 곱이면 두 차수의 합이 $3$이므로 한 인수는 일차식이다. 삼차항의 계수가 $1$이므로 이 일차식은 정수 $r$에 대하여 $x-r$로 놓을 수 있고, $r$은 상수항 $${c}$의 약수이다.`,
              `일차식인 인수가 있어야 함을 알았다.`,
              `$(x-r)(x^2+px+q)$로 놓고 계수를 비교하여도 된다.`,
              `두 이차식의 곱으로 놓고 시작하였다.`,
            ],
            [
              `$f(x)=${F.tex}$라 하고 $${c}$의 약수를 모두 대입하면 ${rs.map((r) => `$f(${r})=${f(r)}$`).join(", ")}이다.`,
              `약수를 대입하여 값을 구하였다.`,
              `조립제법으로 나머지를 구하여도 된다.`,
              `양의 약수만 대입하였다.`,
            ],
            `이 값이 모두 $0$이 아니므로 $f(x)$는 계수가 정수인 일차식을 인수로 갖지 않고, 따라서 조건에 맞는 두 다항식의 곱으로 인수분해되지 않는다.`,
            [
              `$x$의 계수가 $k$인 식이 인수분해되면 같은 까닭으로 $r^3+kr+${c}=0$인 약수 $r$이 있으므로 $k=-r^2-\\dfrac{${c}}{r}$이다.`,
              `계수를 약수에 대한 식으로 나타내었다.`,
              `약수마다 방정식을 세워 $k$를 구하여도 된다.`,
              `상수항을 옮길 때 부호를 잘못 썼다.`,
            ],
            [
              `$r$에 ${list(rs)}를 차례로 넣으면 $k$의 값은 ${list(ks)}이다. ${twin ? "겹치는 값을 한 번만 쓰면" : "이 값은 모두 다르므로"} 구하는 $k$의 값은 ${list(all)}이다.`,
              `약수 가운데 둘 이상에서 바르게 계산하였다.`,
              `구한 $k$의 값을 넣어 실제로 인수분해하여 확인하여도 된다.`,
              `음의 약수에서 얻는 값을 빠뜨렸다.`,
            ],
          ],
        };
      },
      check([F]) {
        const f = E(F);
        need(rootsIn(f, 80).length === 0 && c4(f, 3) === 1 && c4(f, 2) === 0);
        const c = c4(f, 0);
        const ks = range(-300, 300).filter(
          (k) => rootsIn(E(`x^3+(${k})x+(${c})`), 20).length > 0,
        );
        const rs = divisors(c).flatMap((v) => [v, -v]);
        return res(
          ks.map((k) => `$${k}$`).join(", "),
          c,
          rs.map((r) => eq(`f(${r})`, at(f, "x", r))),
          0,
          ks,
        );
      },
    }),
  ],
};
