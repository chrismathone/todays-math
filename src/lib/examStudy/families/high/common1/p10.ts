/** HC10110 나머지와 인수정리(2): 이차 이상의 식으로 나눈 나머지 */
import {
  E,
  at,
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
  same,
  scale,
  show,
  solve,
  times,
  zeros,
  type Sum,
} from "../check";
import { P, frac, lin, num, sgn, wrap } from "../mp";
import { spec, type HighLessonSpecs, type Wrong } from "../spec";
import { boxed, list, pt, sign, split, tail } from "./kit";
import {
  C,
  L,
  V,
  X,
  adds,
  cf,
  chain,
  coefs,
  expand,
  mult,
  run,
  value,
} from "./linear";

const EXPAND = "m2-01-08-c1";
const VALUE = "m2-01-08-c3";
const PUT = "m2-01-08-c6";
const EQUATION = "m2-02-01-c3";
const SYSTEM = "m2-03-01-c5";
const FACTOR = "m3-02-02-c2";
const ZERO = "m3-03-01-c4";
const QUADRATIC = "m3-03-01-c5";
const DIVISORS = "m1-01-02-c5";
const INEQUALITY = "m2-02-02-c3";

/** 이차식 g를 이차항의 계수가 1인 이차식 d로 나눈 나머지(저작용) */
const rest = (g: P, d: P) => g.div(d)[1];
/** 분수일 수 있는 수를 곱한 값의 기약분수 */
const over = (a: number, b: number) => num(frac(a, b));
/** 검산: x²을 c로 바꾸어 일차 이하로 줄인다. */
const reduce = (g: Sum, c: number): Sum =>
  identity(g).reduce(
    (s, k, e) => plus(s, times(scale(k, c ** (e >> 1)), power(E("x"), e % 2))),
    n(0),
  );
const bare = (choice: string) => choice.replace(/\$/g, "");

export const p10: HighLessonSpecs = {
  lesson: "HC10110",
  specs: [
    /* ── 기본 ── */
    spec({
      key: "value-from-a-quadratic-remainder",
      format: "객관식",
      difficulty: "기본",
      title: "이차식으로 나눈 나머지에서 얻는 함숫값",
      ability: "understanding",
      plan: "나누는 이차식을 인수분해하고 나눗셈의 식에 근을 대입한다.",
      why: "나눗셈의 식에 값 하나를 대입하면 나머지만 남는다.",
      concepts: [1, 3],
      pre: [FACTOR, VALUE],
      prompt:
        "다항식 $f(x)$를 $@$로 나누었을 때의 나머지가 $@$이다. $f(x)$를 $@$로 나누었을 때의 나머지는?",
      args: [
        [2, -1, [3, 1], 3],
        [-3, 1, [-2, 4], 4],
        [4, 1, [-1, 6], 1],
        [-1, -2, [5, 2], 2],
        [3, -2, [-3, 5], 0],
      ],
      make(r, s, [m, b], under) {
        const D = expand([r, s]);
        const R = C(m, b);
        const out = value(R, r);
        return {
          branch: sign(r, "대입하는 값"),
          slots: [D.tex, R.tex, L(r)],
          answer: `$${out}$`,
          steps: [
            `나누는 식을 인수분해하면 $${D.tex}=${chain([r, s])}$이므로, 몫을 $Q(x)$라 하면 $f(x)=${chain([r, s])}Q(x)${tail(R)}$이다.`,
            `$x=${r}$를 대입하면 $${chain([r, s])}Q(x)$의 값은 $0$이므로 구하는 나머지는 $f(${r})=${run([m, b], r)}$이다.`,
          ],
          wrong: split(
            out,
            [
              [value(R, -r), "대입하는 값의 부호를 반대로 보았다."],
              [value(R, s), "다른 인수가 0이 되는 값을 대입했다."],
              [b, "나머지의 상수항만 답했다."],
              [m, "나머지의 일차항의 계수만 답했다."],
              [out + 1, "나머지에 대입한 값을 잘못 계산했다."],
            ],
            under,
          ),
        };
      },
      check([D, R, d]) {
        const k = root(d);
        need(at(E(D), "x", k) === 0);
        const out = at(E(R), "x", k);
        return res(out, eq("x", k), eq(`f(${k})`, out));
      },
    }),
    spec({
      key: "which-is-divisible-by-a-quadratic",
      format: "객관식",
      difficulty: "기본",
      title: "이차식으로 나누어떨어지는 다항식",
      ability: "understanding",
      plan: "나누는 이차식의 두 일차식이 0이 되는 값을 차례로 대입한다.",
      why: "두 값을 대입한 결과가 모두 0인지만 보면 된다.",
      concepts: [2],
      pre: [FACTOR, VALUE],
      prompt: "다음 중 $@$로 나누어떨어지는 다항식은?",
      args: [
        [1, 2, -3],
        [-1, 3, 1],
        [2, -3, -1],
        [-2, -1, 4],
        [1, -4, 2],
      ],
      make(r, s, t) {
        const D = expand([r, s]);
        const F = D.times(X.minus(t));
        return {
          branch: sign(r * s, "두 근의 곱"),
          slots: [D.tex],
          answer: `$${F.tex}$`,
          steps: [
            `$${D.tex}=${chain([r, s])}$이므로 $x=${r}$와 $x=${s}$를 대입한 값이 모두 $0$인 다항식을 찾는다.`,
            `$${F.tex}$에 $x=${r}$를 대입하면 $${run(coefs(F), r)}$이고, $x=${s}$를 대입하면 $${run(coefs(F), s)}$이다. 다른 보기의 식은 두 값 가운데 적어도 하나가 $0$이 아니므로 $${D.tex}$로 나누어떨어지지 않는다.`,
          ],
          wrong: [
            [F.plus(X.minus(r)).tex, `$x=${r}$를 대입한 값만 확인했다.`],
            [F.plus(X.minus(s)).tex, `$x=${s}$를 대입한 값만 확인했다.`],
            [
              F.put("x", X.times(-1)).times(-1).tex,
              "대입하는 값의 부호를 반대로 보았다.",
            ],
            [F.plus(r * s).tex, "상수항을 확인하지 않았다."],
            [F.minus(X.minus(r)).tex, `$x=${r}$를 대입한 값만 확인했다.`],
          ],
        };
      },
      check([D], _, choices) {
        const hit = only(
          choices.filter((c) => isNil(divide(E(bare(c)), E(D))[1])),
        );
        const f = E(bare(hit));
        const [r, s] = range(-9, 9).filter((v) => at(E(D), "x", v) === 0);
        need(at(f, "x", r) === 0 && at(f, "x", s) === 0);
        return res(hit, zeros([r, s]), eq("x", r), eq("x", s));
      },
    }),
    spec({
      key: "one-unknown-in-the-remainder",
      format: "단답형",
      difficulty: "기본",
      title: "상수항을 모르는 나머지",
      ability: "calculation",
      plan: "한 나머지로 상수를 정한 뒤 다른 인수가 0이 되는 값을 대입한다.",
      why: "대입한 값으로 일차방정식 하나를 풀고 다시 대입하면 된다.",
      concepts: [1, 3],
      pre: [VALUE, EQUATION],
      prompt:
        "다항식 $f(x)$를 $@$로 나누었을 때의 나머지가 $@$이고, $f(x)$를 $@$로 나누었을 때의 나머지가 $@$이다. $f(x)$를 $@$로 나누었을 때의 나머지를 구하시오. (단, $k$는 상수이다.)",
      args: [
        [1, 3, 2, 5],
        [-2, 1, 3, 4],
        [2, -1, -1, 6],
        [-1, 4, -2, 3],
        [3, -2, 4, -7],
      ],
      make(r, s, m, b) {
        const K = X.times(m).plus(V("k"));
        const A = m * r + b;
        const out = m * s + b;
        return {
          branch: sign(m, "나머지의 일차항의 계수"),
          slots: [chain([r, s]), K.tex, L(r), A, L(s)],
          answer: `$${out}$`,
          steps: [
            `$f(${r})=${A}$이고, 이 값은 $${K.tex}$에 $x=${r}$를 대입한 값과 같다. 따라서 $${K.put("x", r).tex}=${A}$이므로 $k=${b}$이다.`,
            `$f(x)$를 $${chain([r, s])}$로 나누었을 때의 나머지는 $${C(m, b).tex}$이므로 구하는 나머지는 $f(${s})=${run([m, b], s)}$이다.`,
          ],
        };
      },
      check([D, R, d, A, e]) {
        const [r, s] = [root(d), root(e)];
        need(at(E(D), "x", r) === 0 && at(E(D), "x", s) === 0);
        const [k] = ints([minus(put(E(R), "x", r), E(A))], ["k"]);
        const out = at(put(E(R), "k", k), "x", s);
        return res(out, eq("k", k), eq(`f(${s})`, out));
      },
    }),
    spec({
      key: "rebuild-a-value-from-the-quotient",
      format: "단답형",
      difficulty: "기본",
      title: "몫의 나머지로 구하는 원래 식의 나머지",
      ability: "calculation",
      plan: "나눗셈의 식을 세우고 몫의 값을 함께 대입한다.",
      why: "나눗셈의 식에 값 하나를 대입하는 계산이다.",
      concepts: [1],
      pre: [VALUE],
      prompt:
        "다항식 $f(x)$를 $@$로 나누었을 때의 몫이 $Q(x)$, 나머지가 $@$이고, $Q(x)$를 $@$로 나누었을 때의 나머지가 $@$이다. $f(x)$를 $@$로 나누었을 때의 나머지를 구하시오.",
      args: [
        [[1, 1, 1], [2, 3], 1, 4],
        [[1, 0, 2], [-1, 5], 2, -3],
        [[1, -1, 3], [4, 1], -1, 2],
        [[1, 2, -1], [1, -6], 3, 2],
        [[1, -3, 1], [-2, 3], -2, 3],
      ],
      make(ds, rs, t, q) {
        const [D, R] = [C(...ds), C(...rs)];
        const [d, w] = [value(D, t), value(R, t)];
        const out = d * q + w;
        return {
          branch: sign(q, "몫의 값"),
          slots: [D.tex, R.tex, L(t), q, L(t)],
          answer: `$${out}$`,
          steps: [
            `나눗셈의 식은 $f(x)=(${D.tex})Q(x)${tail(R)}$이고, $Q(x)$를 $${L(t)}$로 나누었을 때의 나머지에서 $Q(${t})=${q}$이다.`,
            `$x=${t}$를 대입하면 $${D.tex}$의 값은 $${d}$, $${R.tex}$의 값은 $${w}$이므로 구하는 나머지는 $f(${t})=${d}\\times ${wrap(q)}${sgn(w)}=${out}$이다.`,
          ],
        };
      },
      check([D, R, a, q, b]) {
        const t = root(a);
        need(t === root(b));
        const [d, w] = [at(E(D), "x", t), at(E(R), "x", t)];
        const out = d * int(q) + w;
        return res(out, eq(`Q(${t})`, int(q)), d, w, eq(`f(${t})`, out));
      },
    }),
    spec({
      key: "two-zeros-make-a-quadratic-factor",
      format: "서술형",
      difficulty: "기본",
      title: "두 값에서 0이 되는 식의 이차식인 인수",
      ability: "reasoning",
      plan: "나머지를 일차식으로 놓고 두 값을 대입하여 나머지가 0임을 보인다.",
      why: "나머지의 꼴을 정하고 두 일차방정식을 푸는 설명이다.",
      concepts: [2, 3],
      pre: [SYSTEM, VALUE],
      prompt:
        "다항식 $f(x)$에 대하여 $f(@)=0$, $f(@)=0$이면 $f(x)$가 $@$로 나누어떨어짐을 나머지를 $ax+b$로 놓아 설명하고, 이를 이용하여 다항식 $@$를 $@$로 나누었을 때의 몫을 구하시오.",
      args: [
        [1, 2, -3],
        [-1, 3, 2],
        [2, -3, -1],
        [-2, -1, 4],
        [1, -4, 3],
      ],
      make(r, s, t) {
        const D = chain([r, s]);
        const F = expand([r, s, t]);
        const a = V("a");
        const b = V("b");
        const at0 = (v: number) => a.times(v).plus(b).tex;
        return {
          branch: sign(r * s, "두 근의 곱"),
          slots: [r, s, D, F.tex, D],
          answer: `$${L(t)}$`,
          steps: [
            [
              `$f(x)$를 $${D}$로 나누었을 때의 몫을 $Q(x)$라 하면 나누는 식이 이차식이므로 나머지는 $ax+b$로 놓을 수 있고, $f(x)=${D}Q(x)+ax+b$이다.`,
              `나머지를 일차 이하의 식으로 놓았다.`,
              `$f(x)$를 $${L(r)}$로 나눈 몫을 다시 $${L(s)}$로 나누어 설명해도 된다.`,
              `나머지를 상수로 놓았다.`,
            ],
            [
              `$x=${r}$와 $x=${s}$를 대입하면 $${at0(r)}=0$, $${at0(s)}=0$이고, 두 식을 변끼리 빼면 $${a.times(r - s).tex}=0$이므로 $a=0$, $b=0$이다.`,
              `두 값을 대입한 식을 바르게 세웠다.`,
              `일차 이하의 식이 서로 다른 두 값에서 $0$이 되면 항상 $0$임을 이용해도 된다.`,
              `두 식만 세우고 $a$, $b$의 값을 구하지 않았다.`,
            ],
            `따라서 나머지가 $0$이므로 $f(x)$는 $${D}$로 나누어떨어진다.`,
            [
              `이제 $f(x)=${F.tex}$라 하면 $f(${r})=${run(coefs(F), r)}$, $f(${s})=${run(coefs(F), s)}$이므로 이 식은 $${D}$로 나누어떨어진다.`,
              `한 값에서 $0$이 됨을 확인하였다.`,
              `직접 나누어 나머지가 $0$임을 보여도 된다.`,
              `음수를 대입한 거듭제곱의 부호를 잘못 계산하였다.`,
            ],
            [
              `$x^3$의 계수가 $1$이므로 몫을 $x+c$로 놓을 수 있다. 상수항을 비교하면 $${V("c").times(r * s).tex}=${value(F, 0)}$에서 $c=${-t}$이므로 구하는 몫은 $${L(t)}$이다.`,
              `몫을 일차식으로 놓고 계수를 비교하는 식을 세웠다.`,
              `조립제법을 두 번 써서 몫을 구해도 된다.`,
              `몫의 상수항의 부호를 반대로 구하였다.`,
            ],
          ],
        };
      },
      check([r, s, D, F, G]) {
        need(same(E(D), zeros([int(r), int(s)])) && same(E(D), E(G)));
        const f = E(F);
        const [q, left] = divide(f, E(D));
        need(isNil(left));
        return res(
          show(q),
          E(`(${D})Q(x)+ax+b`),
          [eq("a", 0), eq("b", 0)],
          [
            eq(`f(${int(r)})`, at(f, "x", int(r))),
            eq(`f(${int(s)})`, at(f, "x", int(s))),
          ],
          q,
        );
      },
    }),
    spec({
      key: "equal-remainders-give-the-quotient",
      format: "서술형",
      difficulty: "기본",
      title: "세 나머지가 같은 삼차식의 몫과 나머지",
      ability: "understanding",
      plan: "같은 나머지를 뺀 식을 세 일차식의 곱으로 쓰고 이차식을 묶어 읽는다.",
      why: "나머지를 뺀 식의 인수를 쓰면 나눗셈의 식이 바로 보인다.",
      concepts: [2, 5],
      pre: [EXPAND],
      prompt:
        "$x^3$의 계수가 $@$인 삼차식 $f(x)$를 $@$, $@$, $@$로 나누었을 때의 나머지가 모두 $@$이다. $f(x)$를 $@$로 나누었을 때의 몫과 나머지를 구하고, 그 과정을 서술하시오.",
      args: [
        [2, 1, -2, 3, 5],
        [1, -1, 2, 4, -3],
        [-1, 3, 1, -2, 6],
        [3, -1, -3, 1, 2],
        [-2, 2, -1, 5, -4],
      ],
      make(k, r, s, t, K) {
        const D = expand([r, s]);
        const Q = X.minus(t).times(k);
        return {
          branch: sign(k, "삼차항의 계수"),
          slots: [k, L(r), L(s), L(t), K, D.tex],
          answer: `몫 $${Q.tex}$, 나머지 $${K}$`,
          steps: [
            `세 나머지의 조건에서 $f(${r})=${K}$, $f(${s})=${K}$, $f(${t})=${K}$이다.`,
            [
              `삼차식 $f(x)${sgn(-K)}$는 $${L(r)}$, $${L(s)}$, $${L(t)}$를 모두 인수로 갖고 $x^3$의 계수가 $${k}$이므로 $f(x)${sgn(-K)}=${cf(k)}${chain([r, s, t])}$이다.`,
              `나머지를 뺀 식이 세 일차식을 인수로 가짐을 알았다.`,
              `$f(x)$의 계수를 문자로 놓고 세 식을 연립하여도 된다.`,
              `삼차항의 계수를 곱하지 않았다.`,
            ],
            [
              `나누는 식을 인수분해하면 $${D.tex}=${chain([r, s])}$이다.`,
              `나누는 식의 한 인수를 찾았다.`,
              `$f(x)$를 전개한 뒤 직접 나누어도 된다.`,
              `인수분해한 식의 부호를 잘못 썼다.`,
            ],
            [
              `따라서 $f(x)=(${D.tex})(${Q.tex})${sgn(K)}$이다.`,
              `$f(x)$를 나누는 식과 다른 식의 곱에 수를 더한 꼴로 썼다.`,
              `몫을 일차식으로 놓고 계수를 비교하여도 된다.`,
              `나머지 $${K}$를 더하지 않았다.`,
            ],
            `$${K}$는 나누는 식보다 차수가 낮으므로 구하는 몫은 $${Q.tex}$이고 나머지는 $${K}$이다.`,
          ],
        };
      },
      check([k, a, b, c, K, D]) {
        const rs = [a, b, c].map(root);
        const f = plus(scale(zeros(rs), int(k)), E(K));
        const [q, left] = divide(f, E(D));
        need(at(E(D), "x", rs[0]) === 0 && at(E(D), "x", rs[1]) === 0);
        return res(
          `몫 ${show(q)}, 나머지 ${show(left)}`,
          minus(f, E(K)),
          eq(D, zeros(rs.slice(0, 2))),
          eq("f(x)", f),
        );
      },
    }),
    /* ── 응용 ── */
    spec({
      key: "treat-the-square-as-one-letter",
      format: "객관식",
      difficulty: "응용",
      title: "제곱을 한 문자로 보는 나머지",
      ability: "calculation",
      plan: "짝수 차수와 홀수 차수로 묶고 제곱을 한 문자로 놓아 나머지정리를 쓴다.",
      why: "식을 두 묶음으로 바꾸어 쓴 뒤 일차식으로 나눈 나머지를 두 번 구한다.",
      concepts: [1, 3],
      pre: [PUT, "m3-02-03-c2"],
      prompt: "다항식 $@$를 $@$로 나누었을 때의 나머지는?",
      args: [
        [[1, 1, 0, -3, 2, 0, 4], 2],
        [[1, 0, 0, -2, 3, 1, 0, -5], -1],
        [[1, 2, -5, 1, 8], 3],
        [[2, 0, 1, 3, -1, 4], -2],
        [[1, 1, 2, 0, 0, 5, -1], -3],
      ],
      make(cs, c) {
        const F = C(...cs);
        const deg = cs.length - 1;
        const pick = (odd: number) =>
          cs.flatMap((k, i) => ((deg - i) % 2 === odd ? [k] : []));
        const inT = (odd: number) => P.coef(pick(odd), "t");
        const [A, B] = [inT(0), inT(1)];
        const [u, v] = [A.put("t", c).n, B.put("t", c).n];
        const X2 = X.pow(2);
        const D = X2.minus(c).tex;
        return {
          branch: sign(c, "제곱을 바꾸는 수"),
          slots: [F.tex, D],
          answer: `$${C(v, u).tex}$`,
          steps: [
            `짝수 차수의 항과 홀수 차수의 항을 묶으면 주어진 식은 $${A.put("t", X2).tex}$와 $x(${B.put("t", X2).tex})$의 합이다. $x^2=t$로 놓으면 두 묶음에 든 식은 $${A.tex}$, $${B.tex}$가 되고, 나누는 식은 $${V("t").minus(c).tex}$가 된다.`,
            `$${A.tex}$와 $${B.tex}$를 $${V("t").minus(c).tex}$로 나누었을 때의 나머지는 각각 $t=${c}$를 대입한 값 $${u}$, $${v}$이다. 홀수 차수의 묶음에는 $x$가 곱해져 있으므로 주어진 식에서 $${C(v, u).tex}$를 뺀 식이 $${D}$로 나누어떨어지고, 구하는 나머지는 $${C(v, u).tex}$이다.`,
          ],
          wrong: [
            [C(u, v).tex, "두 묶음의 나머지를 서로 바꾸었다."],
            [
              C(B.put("t", -c).n, A.put("t", -c).n).tex,
              "대입하는 값의 부호를 반대로 보았다.",
            ],
            [C(-v, u).tex, "홀수 차수의 묶음의 부호를 잘못 계산했다."],
            [C(v, -u).tex, "짝수 차수의 묶음의 부호를 잘못 계산했다."],
            [C(v + 1, u).tex, "일차항을 한 번 더 더했다."],
          ],
        };
      },
      check([F, D]) {
        const r = divide(E(F), E(D))[1];
        return res(
          r,
          eq("t", -int(put(E(D), "x", 0))),
          int(coef(r, "x", 0)),
          int(coef(r, "x", 1)),
        );
      },
    }),
    spec({
      key: "sum-and-product-of-two-values",
      format: "객관식",
      difficulty: "응용",
      title: "두 함숫값의 합과 곱으로 정하는 나머지",
      ability: "problem_solving",
      plan: "합과 곱에서 두 함숫값을 찾고 계수의 부호로 순서를 정한 뒤 나머지를 세운다.",
      why: "합과 곱을 두 수로 바꾸고 나머지의 계수를 정하는 두 단계가 이어진다.",
      concepts: [1, 3],
      pre: [QUADRATIC, SYSTEM],
      prompt:
        "다항식 $f(x)$를 $@$로 나누었을 때의 나머지를 $ax+b$라 하면 $a>0$이다. $f(@)+f(@)=@$, $f(@)f(@)=@$일 때, $ax+b$는?",
      args: [
        [1, 3, 2, 6],
        [-1, 2, -4, 5],
        [2, 5, -2, 7],
        [-3, 1, -5, 3],
        [-2, 0, 1, 9],
      ],
      make(r, s, u, v) {
        const m = (v - u) / (s - r);
        const R = C(m, u - m * r);
        const back = C(-m, v + m * r);
        const D = expand([r, s]);
        const S = u + v;
        return {
          branch: sign(u * v, "두 함숫값의 곱"),
          slots: [D.tex, r, s, S, r, s, u * v],
          answer: `$${R.tex}$`,
          steps: [
            `$f(${r})$와 $f(${s})$는 합이 $${S}$, 곱이 $${u * v}$인 두 수이므로 $t^2${tail(V("t").times(-S))}${sgn(u * v)}=0$, 즉 $${lin(u, "t")}${lin(v, "t")}=0$의 두 근 $${u}$, $${v}$이다.`,
            `$${D.tex}=${chain([r, s])}$이므로 $f(${r})=${V("a").times(r).plus(V("b")).tex}$, $f(${s})=${V("a").times(s).plus(V("b")).tex}$이고, 두 식을 변끼리 빼면 $f(${s})-f(${r})=${V("a").times(s - r).tex}$이다. $a>0$이므로 $f(${r})=${u}$, $f(${s})=${v}$이다.`,
            `따라서 $a=${m}$, $b=${u - m * r}$이고 $ax+b=${R.tex}$이다.`,
          ],
          wrong: [
            [back.tex, "일차항의 계수가 양수인 조건을 쓰지 않았다."],
            [C(m, u).tex, "상수항에 함숫값을 그대로 썼다."],
            [C(m, u + m * r).tex, "상수항을 구할 때 부호를 잘못 옮겼다."],
            [C(v - u, u - m * r).tex, "두 값의 차로 나누지 않았다."],
            [C(m, v).tex, "상수항에 다른 함숫값을 그대로 썼다."],
            [C(m, v + m * s).tex, "상수항을 구할 때 부호를 잘못 옮겼다."],
          ],
        };
      },
      check([D, a, b, S, c, d, M]) {
        const [r, s] = [int(a), int(b)];
        need(r === int(c) && s === int(d) && same(E(D), zeros([r, s])));
        const hit = range(-60, 60).filter(
          (v) => v * (int(S) - v) === int(M) && (int(S) - 2 * v) / (s - r) > 0,
        );
        const u = only(hit);
        const [m, k] = ints(
          [
            minus(put(E("ax+b"), "x", r), n(u)),
            minus(put(E("ax+b"), "x", s), n(int(S) - u)),
          ],
          ["a", "b"],
        );
        return res(
          poly([m, k]),
          eq(`f(${r})`, u),
          eq(`f(${s})`, int(S) - u),
          eq("a", m),
          eq("b", k),
        );
      },
    }),
    spec({
      key: "product-of-two-remainders",
      format: "단답형",
      difficulty: "응용",
      title: "두 식의 곱을 이차식으로 나눈 나머지",
      ability: "calculation",
      plan: "두 나머지의 곱만 남긴 뒤 그 이차식을 다시 나눈다.",
      why: "곱의 나머지를 나머지의 곱으로 바꾸고 한 번 더 나누어야 한다.",
      concepts: [3],
      pre: [EXPAND],
      prompt:
        "두 다항식 $f(x)$, $g(x)$를 $@$로 나누었을 때의 나머지가 각각 $@$, $@$일 때, $f(x)g(x)$를 $@$로 나누었을 때의 나머지를 구하시오.",
      args: [
        [
          [1, 0, 1],
          [2, 1],
          [1, -3],
        ],
        [
          [1, 1, 1],
          [1, 2],
          [3, -1],
        ],
        [
          [1, -1, 2],
          [1, -1],
          [2, 3],
        ],
        [
          [1, 2, 3],
          [-1, 4],
          [1, 1],
        ],
        [
          [1, -3, 1],
          [1, 2],
          [2, -5],
        ],
      ],
      make(ds, us, vs) {
        const [D, U, W] = [C(...ds), C(...us), C(...vs)];
        const M = U.times(W);
        const R = rest(M, D);
        const k = us[0] * vs[0];
        return {
          branch: sign(k, "두 나머지의 곱의 이차항의 계수"),
          slots: [D.tex, U.tex, W.tex, D.tex],
          answer: `$${R.tex}$`,
          steps: [
            `몫을 각각 $A(x)$, $B(x)$라 하면 $f(x)=(${D.tex})A(x)${tail(U)}$, $g(x)=(${D.tex})B(x)${tail(W)}$이다. 두 식을 곱하면 $(${U.tex})(${W.tex})$를 뺀 모든 항이 $${D.tex}$를 인수로 갖는다.`,
            `따라서 구하는 나머지는 $(${U.tex})(${W.tex})=${M.tex}$를 $${D.tex}$로 나누었을 때의 나머지와 같다. $${M.tex}=${cf(k)}(${D.tex})${tail(R)}$이므로 구하는 나머지는 $${R.tex}$이다.`,
          ],
        };
      },
      check([D, U, W, G]) {
        need(same(E(D), E(G)));
        const m = times(E(U), E(W));
        return res(divide(m, E(D))[1], m);
      },
    }),
    spec({
      key: "shared-factor-links-two-remainders",
      format: "단답형",
      difficulty: "응용",
      title: "공통인 인수가 이어 주는 두 나머지",
      ability: "reasoning",
      plan: "두 나누는 식의 공통인 인수에서 두 나머지의 값이 같음을 쓴다.",
      why: "두 이차식을 인수분해하여 공통인 인수를 찾고 연립방정식을 푼다.",
      concepts: [1, 3],
      pre: [FACTOR, SYSTEM],
      prompt:
        "다항식 $f(x)$를 $@$로 나누었을 때의 나머지는 $@$이고, $@$로 나누었을 때의 나머지는 $@$이다. $m+n=@$일 때, $mn$의 값을 구하시오. (단, $m$, $n$은 상수이다.)",
      args: [
        [2, -1, -2, 4, 1, 2, 8],
        [1, 3, -4, 2, 5, 4, 1],
        [-1, 2, -3, 3, -2, 6, 1],
        [3, 1, -2, -1, 2, 7, -2],
        [-2, 4, 1, 5, 3, 1, -3],
      ],
      make(r, s, t, a, b, u, w) {
        // u는 첫째 나머지의 상수항이고, 둘째 상수항은 공통인 근에서 정해진다.
        const v = a * r + u - b * r;
        const [D, G] = [expand([r, s]), expand([r, t])];
        const M = X.times(a).plus(V("m"));
        const N = X.times(b).plus(V("n"));
        const gap = (a - b) * r;
        return {
          branch:
            w > 0 ? "공통인 근의 값이 앞선 꼴" : "공통인 근의 값이 뒤진 꼴",
          slots: [D.tex, M.tex, G.tex, N.tex, u + v],
          answer: `$${u * v}$`,
          steps: [
            `$${D.tex}=${chain([r, s])}$, $${G.tex}=${chain([r, t])}$이므로 두 식은 $${L(r)}$를 공통인 인수로 갖는다. $f(${r})$의 값을 두 나머지로 나타내면 $${M.put("x", r).tex}=${N.put("x", r).tex}$이므로 $n-m=${gap}$이다.`,
            `이 식과 $m+n=${u + v}$를 연립하여 풀면 $m=${u}$, $n=${v}$이다. 따라서 $mn=${u * v}$이다.`,
          ],
        };
      },
      check([D, M, G, N, S]) {
        const r = only(
          range(-9, 9).filter(
            (v) => at(E(D), "x", v) === 0 && at(E(G), "x", v) === 0,
          ),
        );
        const [m, k] = ints(
          [minus(put(E(M), "x", r), put(E(N), "x", r)), minus(E("m+n"), E(S))],
          ["m", "n"],
        );
        return res(m * k, eq("m", m), eq("n", k), eq("mn", m * k));
      },
    }),
    spec({
      key: "factor-theorem-used-twice",
      format: "서술형",
      difficulty: "응용",
      title: "일차식의 제곱으로 나누어떨어지는 사차식",
      ability: "calculation",
      plan: "인수정리로 한 번 인수분해하고 몫에 인수정리를 다시 쓴다.",
      why: "문자가 든 식을 한 번 나눈 몫에 같은 조건을 다시 적용해야 한다.",
      concepts: [2, 4],
      pre: [FACTOR, EQUATION],
      prompt:
        "다항식 $@+ax+b$가 $@$으로 나누어떨어질 때, 상수 $a$, $b$의 값을 구하고, 그 과정을 서술하시오.",
      args: [
        [1, 2],
        [-1, 5],
        [2, 3],
        [1, -4],
        [-2, 1],
      ],
      make(r, q) {
        const m = q - 3 * r * r;
        const [a, b] = [2 * r ** 3 - 2 * r * q, r * r * q];
        const H = X.pow(4).plus(X.pow(2).times(m));
        const aL = V("a");
        const h = r ** 4 + m * r * r;
        const B = aL.times(-r).minus(h);
        const Q = C(1, r, r * r + m, r ** 3 + m * r).plus(aL);
        return {
          branch: sign(r, "대입하는 값"),
          slots: [H.tex, `${lin(r)}^2`],
          answer: `$a=${a}$, $b=${b}$`,
          steps: [
            [
              `주어진 식을 $f(x)$라 하면 $f(x)$는 $${L(r)}$를 인수로 가지므로 $f(${r})=${aL.times(r).plus(V("b")).plus(h).tex}=0$이고, $b=${B.tex}$이다.`,
              `$f(${r})=0$을 이용하였다.`,
              `몫을 이차식으로 놓고 계수를 비교하여도 된다.`,
              `대입하는 값의 부호를 반대로 보았다.`,
            ],
            [
              `이 식을 대입하면 $f(x)=${H.plus(aL.times(X)).plus(B).tex}=${lin(r)}(${Q.tex})$이다.`,
              `$${L(r)}$로 나누는 계산을 바르게 시작하였다.`,
              `조립제법으로 몫을 구하여도 된다.`,
              `빠진 삼차항의 계수 $0$을 쓰지 않아 몫을 잘못 구하였다.`,
            ],
            `$f(x)$는 $${lin(r)}^2$으로 나누어떨어지므로 $${Q.tex}$도 $${L(r)}$를 인수로 갖는다.`,
            [
              `이 식에 $x=${r}$를 대입하면 $${aL.plus(value(C(1, r, r * r + m, r ** 3 + m * r), r)).tex}=0$이므로 $a=${a}$이다.`,
              `몫에 다시 $x=${r}$를 대입하였다.`,
              `조립제법을 한 번 더 써서 나머지가 $0$임을 이용해도 된다.`,
              `처음 식에 다시 대입하여 같은 식을 얻었다.`,
            ],
            [
              `따라서 $b=${B.tex}$에서 $b=${b}$이고, 구하는 값은 $a=${a}$, $b=${b}$이다.`,
              `구한 $a$의 값을 $b$에 관한 식에 대입하였다.`,
              `두 값을 넣은 식을 인수분해하여 확인하여도 된다.`,
              `$b$의 값을 구하지 않았다.`,
            ],
          ],
        };
      },
      check([H, D]) {
        const g = E(D);
        const f = plus(E(H), E("ax+b"));
        const form = times(g, E("x^2+cx+d"));
        const [a, b, c, d] = ints(identity(minus(f, form)), [
          "a",
          "b",
          "c",
          "d",
        ]);
        const r = only(range(-9, 9).filter((v) => at(g, "x", v) === 0));
        const line = put(
          minus(E("b"), put(f, "x", r)),
          "b",
          0,
        ); /* f(r)=0을 b에 대하여 푼 식 */
        const once = times(
          poly([1, -r]),
          plus(times(poly([1, -r]), poly([1, c, d])), E("p")),
        );
        need(at(put(once, "p", 0), "x", r) === 0);
        return res(
          `$a=${a}$, $b=${b}$`,
          eq("b", line),
          put(f, "b", line),
          eq("a", a),
          eq("b", b),
        );
      },
    }),
    spec({
      key: "remainder-with-a-known-factor",
      format: "서술형",
      difficulty: "응용",
      title: "나머지의 인수가 주어진 나눗셈",
      ability: "reasoning",
      plan: "나머지를 인수가 드러나는 일차식으로 놓고 값을 정한 뒤 더한 식의 나머지를 합한다.",
      why: "나머지를 정하는 일과 다른 식의 나머지를 더하는 일이 이어진다.",
      concepts: [2, 3],
      pre: [FACTOR, VALUE],
      prompt:
        "다항식 $f(x)$를 $@$로 나누었을 때의 나머지를 $R(x)$라 할 때, $R(x)$는 $@$로 나누어떨어지고 $f(x)$를 $@$로 나누었을 때의 나머지는 $@$이다. $R(x)$를 구하고, 이를 이용하여 다항식 $f(x)@$를 $@$로 나누었을 때의 나머지를 구하시오.",
      args: [
        [2, 5, 2, [1, 0, 0]],
        [1, -2, -3, [2, 0, 0]],
        [-1, 3, 2, [1, 1, 0]],
        [4, 2, -1, [-1, 0, 0]],
        [-3, 1, 2, [1, -4, 0]],
      ],
      make(r, s, k, hs) {
        const D = expand([r, s]);
        const H = C(...hs);
        const R = X.minus(r).times(k);
        const T = rest(H, D);
        const A = value(R, s);
        const out = R.plus(T);
        return {
          branch: sign(k, "나머지의 일차항의 계수"),
          slots: [D.tex, L(r), L(s), A, tail(H), D.tex],
          answer: `$R(x)=${R.tex}$, 나머지 $${out.tex}$`,
          steps: [
            [
              `나누는 식이 이차식이므로 $R(x)$는 일차 이하의 식이고, $${L(r)}$로 나누어떨어지므로 $R(x)=k${lin(r)}$로 놓을 수 있다.`,
              `$R(x)$를 $${L(r)}$를 인수로 갖는 식으로 놓았다.`,
              `$R(x)=ax+b$로 놓고 $R(${r})=0$을 이용해도 된다.`,
              `나머지를 상수로 놓았다.`,
            ],
            [
              `$${D.tex}=${chain([r, s])}$이므로 $f(${s})=R(${s})$이다. $${V("k").times(s - r).tex}=${A}$에서 $k=${k}$이다.`,
              `$f(${s})$와 $R(${s})$가 같음을 이용하였다.`,
              `나눗셈의 식을 쓰고 $x=${s}$를 대입하여도 된다.`,
              `$f(${r})$의 값을 $${A}$로 보았다.`,
            ],
            `그러므로 $R(x)=${R.tex}$이다.`,
            [
              `한편 $${H.tex}=${cf(hs[0])}(${D.tex})${tail(T)}$이므로 $${H.tex}$를 $${D.tex}$로 나누었을 때의 나머지는 $${T.tex}$이다.`,
              `더한 식을 나누는 식으로 직접 나누려고 하였다.`,
              `더한 식에 $x=${r}$, $x=${s}$를 대입하여 나머지를 구해도 된다.`,
              `이차식을 나누지 않고 그대로 더하였다.`,
            ],
            [
              `구하는 나머지는 두 나머지의 합이므로 $(${R.tex})+(${T.tex})=${out.tex}$이다.`,
              `두 나머지를 더하면 됨을 알았다.`,
              `$f(x)${tail(H)}$에 두 값을 대입하여 나머지를 세워도 된다.`,
              `더한 뒤의 상수항을 잘못 계산하였다.`,
            ],
          ],
        };
      },
      check([D, a, b, A, H, G]) {
        const [r, s] = [root(a), root(b)];
        need(same(E(D), zeros([r, s])) && same(E(D), E(G)));
        const [k] = ints(
          [minus(put(times(E("k"), poly([1, -r])), "x", s), E(A))],
          ["k"],
        );
        const R = scale(poly([1, -r]), k);
        const T = divide(E(`0${H}`), E(D))[1];
        const out = plus(R, T);
        return res(
          `$R(x)=${bare(show(R))}$, 나머지 ${show(out)}`,
          times(E("k"), poly([1, -r])),
          eq("k", k),
          T,
          out,
        );
      },
    }),
    /* ── 심화하 ── */
    spec({
      key: "divisor-from-matching-values",
      format: "객관식",
      difficulty: "심화하",
      title: "나머지의 값이 맞는 곳으로 찾는 나누는 식",
      ability: "reasoning",
      plan: "나누는 식이 0이 되는 값에서 원래 식과 나머지의 값이 같음을 거꾸로 쓴다.",
      why: "나누는 식을 모르는 채로 함숫값과 나머지를 견주어 인수를 되찾아야 한다.",
      concepts: [2, 5],
      pre: [VALUE, FACTOR],
      prompt:
        "다항식 $f(x)$를 $@$, $@$, $@$, $@$로 나누었을 때의 나머지가 차례로 $@$, $@$, $@$, $@$이다. $f(x)$를 $x^2$의 계수가 $1$인 이차식 $g(x)$로 나누었을 때의 나머지가 $@$일 때, 다음 중 $g(x)$가 될 수 있는 것은?",
      args: [
        [
          [1, 2, 3, 4],
          [2, 1],
          [0, 1, -2, 0],
        ],
        [
          [-2, -1, 1, 3],
          [-1, 4],
          [-2, 0, 2, 0],
        ],
        [
          [0, 1, 2, 5],
          [3, -2],
          [0, 2, 0, -3],
        ],
        [
          [-3, -1, 2, 4],
          [1, 5],
          [0, -4, 0, -1],
        ],
        [
          [-1, 1, 2, 3],
          [-2, 3],
          [-3, 0, 0, 3],
        ],
      ],
      make(xs, ms, off) {
        const R = C(...ms);
        const vs = xs.map((v, i) => value(R, v) + off[i]);
        const [u, v] = xs.filter((_, i) => !off[i]);
        const pairs = xs.flatMap((a, i) => xs.slice(i + 1).map((b) => [a, b]));
        const good = (a: number) => a === u || a === v;
        const wrong = pairs
          .filter(([a, b]) => !(good(a) && good(b)))
          .sort(([a, b], [c, d]) => {
            const c1 = Number(good(a)) + Number(good(b));
            const c2 = Number(good(c)) + Number(good(d));
            return c2 - c1;
          })
          .map(([a, b]): Wrong => {
            const bad = good(a) ? b : a;
            return [
              expand([a, b]).tex,
              `$x=${bad}$에서 두 식의 값이 다른데 인수로 보았다.`,
            ];
          });
        return {
          branch: sign(ms[0], "나머지의 일차항의 계수"),
          slots: [...xs.map(L), ...vs, R.tex],
          answer: `$${expand([u, v]).tex}$`,
          steps: [
            `몫을 $Q(x)$라 하면 $f(x)=g(x)Q(x)${tail(R)}$이다. $g(k)=0$이면 $f(k)$는 $${R.tex}$에 $x=k$를 대입한 값과 같아야 한다.`,
            `$${R.tex}$에 ${xs.map((a) => `$x=${a}$`).join(", ")}를 대입한 값은 차례로 ${list(xs.map((a) => value(R, a)))}이다. 한편 주어진 나머지는 차례로 ${xs.map((a, i) => `$f(${a})=${vs[i]}$`).join(", ")}이므로, 두 값은 $x=${u}$와 $x=${v}$에서만 서로 같다.`,
            `$${expand([u, v]).tex}=${chain([u, v])}$이므로 $f(x)-(${R.tex})$는 이 식으로 나누어떨어지고, 이때의 나머지는 $${R.tex}$이다. 다른 보기의 식은 두 값이 서로 다른 $x$에서 $0$이 되므로 $g(x)$가 될 수 없다.`,
          ],
          wrong,
        };
      },
      check(slots, _, choices) {
        const xs = slots.slice(0, 4).map(root);
        const vs = slots.slice(4, 8).map((s) => int(s));
        const R = E(slots[8]);
        const want = xs.map((v) => at(R, "x", v));
        const hit = only(
          choices.filter((c) => {
            const on = xs.flatMap((v, i) =>
              at(E(bare(c)), "x", v) === 0 ? [i] : [],
            );
            need(on.length === 2);
            return on.every((i) => vs[i] === want[i]);
          }),
        );
        need(vs.filter((v, i) => v === want[i]).length === 2);
        return res(
          hit,
          ...want,
          ...xs.map((v, i) => eq(`f(${v})`, vs[i])),
          ...xs.filter((_, i) => vs[i] === want[i]).map((v) => eq("x", v)),
        );
      },
    }),
    spec({
      key: "when-the-remainder-is-constant",
      format: "객관식",
      difficulty: "심화하",
      title: "나머지가 상수가 되게 하는 이차식",
      ability: "reasoning",
      plan: "상수인 나머지를 함숫값으로 정하고 뺀 식의 남은 인수를 찾는다.",
      why: "나머지가 상수라는 말을 나누어떨어짐으로 바꾸고 같은 인수가 겹치는 경우까지 살펴야 한다.",
      concepts: [2, 3, 4],
      pre: [FACTOR, QUADRATIC],
      prompt:
        "다항식 $f(x)=@$를 $(x@)(x-k)$로 나누었을 때의 나머지가 상수가 되도록 하는 모든 실수 $k$의 값의 합은?",
      args: [
        [1, 2, -3, -4, 2],
        [1, 1, -2, 3, 3],
        [-1, 2, 4, 1, 1],
        [2, 2, 3, -5, 4],
        [-2, -1, 5, 4, 0],
      ],
      make(r, u, w, K, under) {
        const F = expand([r, u, w]).plus(K);
        const G = expand([u, w]);
        const out = u + w;
        const twice = u === r;
        return {
          branch: twice ? "같은 인수가 겹치는 경우가 있음" : "세 인수가 다름",
          slots: [F.tex, sgn(-r)],
          answer: `$${out}$`,
          steps: [
            `$f(${r})=${run(coefs(F), r)}$이므로 나머지가 상수이면 그 값은 $${K}$이다. 따라서 $f(x)${sgn(-K)}$가 $${lin(r)}(x-k)$로 나누어떨어지는 $k$의 값을 찾는다.`,
            `$f(x)${sgn(-K)}=${F.minus(K).tex}=${lin(r)}(${G.tex})$이므로 $${G.tex}=${chain([u, w])}$가 $x-k$를 인수로 가져야 한다. 그러므로 $k=${u}$ 또는 $k=${w}$이다.`,
            twice
              ? `$k=${r}$일 때에는 나누는 식이 $${lin(r)}^2$이 되고, 이때에도 나머지는 상수 $${K}$이다. 따라서 구하는 합은 $${u}${sgn(w)}=${out}$이다.`
              : `두 값에서 나머지는 모두 상수 $${K}$이므로 구하는 합은 $${u}${sgn(w)}=${out}$이다.`,
          ],
          wrong: split(
            out,
            [
              twice
                ? [w, "같은 인수가 겹치는 경우를 뺐다."]
                : [out + r, "나누는 식에 이미 있는 인수까지 세었다."],
              [-out, "인수에서 근의 부호를 반대로 읽었다."],
              [u * w, "두 값의 합이 아니라 곱을 구했다."],
              [K, "상수인 나머지를 답했다."],
              [out + 1, "인수분해한 뒤의 계산이 틀렸다."],
            ],
            under,
          ),
        };
      },
      check([F, s]) {
        const r = root(`x${s}`);
        const f = E(F);
        const K = at(f, "x", r);
        const [q, left] = divide(minus(f, n(K)), poly([1, -r]));
        need(isNil(left));
        const ks = range(-30, 30).filter((v) => at(q, "x", v) === 0);
        need(ks.length === 2);
        return res(
          ks[0] + ks[1],
          eq(`f(${r})`, K),
          minus(f, n(K)),
          ...ks.map((k) => eq("k", k)),
        );
      },
    }),
    spec({
      key: "powers-by-a-squared-linear",
      format: "단답형",
      difficulty: "심화하",
      title: "높은 차수의 식을 일차식의 제곱으로 나눈 나머지",
      ability: "problem_solving",
      plan: "상수를 뺀 식을 한 번 인수분해하고 남은 식의 값으로 나머지를 정한다.",
      why: "대입할 값이 하나뿐이어서 거듭제곱의 인수분해로 두 번째 조건을 만들어야 한다.",
      concepts: [1, 4],
      pre: ["m1-01-01-c5", FACTOR],
      prompt: "다항식 $@$를 $(x-1)^2$으로 나누었을 때의 나머지를 구하시오.",
      args: [
        [
          [1, 20],
          [3, 7],
        ],
        [
          [2, 15],
          [-1, 10],
          [4, 0],
        ],
        [
          [1, 12],
          [-5, 4],
        ],
        [
          [3, 11],
          [2, 6],
          [-7, 0],
        ],
        [
          [-1, 18],
          [4, 5],
          [1, 0],
        ],
      ],
      make(...terms: number[][]) {
        const pw = (e: number) => (e > 9 ? `x^{${e}}` : e > 1 ? `x^${e}` : "x");
        const F = terms
          .map(
            ([c, e], i) =>
              `${i && c > 0 ? "+" : ""}${e ? `${cf(c)}${pw(e)}` : c}`,
          )
          .join("");
        const up = terms.filter(([, e]) => e);
        const S = terms.reduce((s, [c]) => s + c, 0);
        const m = up.reduce((s, [c, e]) => s + c * e, 0);
        const parts = up
          .map(([c, e], i) => `${i && c > 0 ? "+" : ""}${cf(c)}(${pw(e)}-1)`)
          .join("");
        const sum = up
          .map(
            ([c, e], i) =>
              `${c < 0 ? "-" : i ? "+" : ""}${Math.abs(c) === 1 ? "" : `${Math.abs(c)}\\times `}${e}`,
          )
          .join("");
        return {
          branch: up.length < terms.length ? "상수항이 있음" : "상수항이 없음",
          slots: [F],
          answer: `$${C(m, S - m).tex}$`,
          steps: [
            `주어진 식을 $f(x)$라 하면 $f(1)=${adds(terms.map(([c]) => c))}$이고, $f(x)${sgn(-S)}=${parts}$이다.`,
            `자연수 $n$에 대하여 $x^n-1$을 $x-1$로 나눈 몫은 $x^{n-1}$부터 $1$까지 $n$개의 항의 합이므로, 이 몫에 $x=1$을 대입한 값은 $n$이다. 따라서 $f(x)${sgn(-S)}=(x-1)Q(x)$로 놓으면 $Q(1)=${sum}=${m}$이다.`,
            `$Q(x)$를 $x-1$로 나눈 몫을 $A(x)$라 하면 $Q(x)=(x-1)A(x)${sgn(m)}$이므로 $f(x)=(x-1)^2A(x)${sgn(m)}(x-1)${sgn(S)}$이다. 그러므로 구하는 나머지는 $${C(m, S - m).tex}$이다.`,
          ],
        };
      },
      check([F]) {
        const f = E(F);
        const r = divide(f, E("(x-1)^2"))[1];
        return res(
          r,
          eq("f(1)", at(f, "x", 1)),
          eq("Q(1)", int(coef(r, "x", 1))),
        );
      },
    }),
    spec({
      key: "three-divisions-in-a-row",
      format: "단답형",
      difficulty: "심화하",
      title: "이어지는 세 나눗셈을 하나로 합치기",
      ability: "understanding",
      plan: "마지막 나눗셈부터 거꾸로 대입하여 삼차식으로 나눈 식을 만든다.",
      why: "세 나눗셈의 식을 거꾸로 이어 붙이고 차수로 나머지를 가려야 한다.",
      concepts: [1, 3],
      pre: [PUT, EXPAND],
      prompt:
        "다항식 $f(x)$를 $@$로 나누었을 때의 몫은 $P(x)$, 나머지는 $@$이고, $P(x)$를 $@$로 나누었을 때의 몫은 $Q(x)$, 나머지는 $@$이다. $Q(x)$를 $@$로 나누었을 때의 나머지가 $@$일 때, $f(x)$를 $@$로 나누었을 때의 나머지를 구하시오.",
      args: [
        [1, 2, 3, 2, 5, 3],
        [2, -1, 1, 5, -1, 2],
        [-1, 1, 3, 4, 2, 3],
        [1, -2, 4, -3, 4, -1],
        [3, 1, -1, 1, -2, 2],
      ],
      make(a, b, c, u, v, w) {
        const out = expand([a, b]).times(w).plus(X.minus(a).times(v)).plus(u);
        const all = chain([a, b, c]);
        const signed = (k: number) => `${k > 0 ? "+" : ""}${cf(k)}`;
        const tailText = `${signed(w)}${chain([a, b])}${signed(v)}${lin(a)}${sgn(u)}`;
        return {
          branch: sign(w, "마지막 나머지"),
          slots: [L(a), u, L(b), v, L(c), w, all],
          answer: `$${out.tex}$`,
          steps: [
            `$Q(x)$를 $${L(c)}$로 나눈 몫을 $T(x)$라 하면 $f(x)=${lin(a)}P(x)${sgn(u)}$, $P(x)=${lin(b)}Q(x)${sgn(v)}$, $Q(x)=${lin(c)}T(x)${sgn(w)}$이다.`,
            `마지막 식부터 차례로 대입하면 $f(x)=${all}T(x)${tailText}$이다.`,
            `$T(x)$를 곱한 항을 뺀 식은 이차 이하이므로 이 식이 구하는 나머지이고, 정리하면 $${out.tex}$이다.`,
          ],
        };
      },
      check([a, u, b, v, c, w, D]) {
        const [r, s, t] = [a, b, c].map(root);
        need(same(E(D), zeros([r, s, t])));
        const Q = plus(times(poly([1, -t]), E("k")), E(w));
        const f = plus(
          times(poly([1, -r]), plus(times(poly([1, -s]), Q), E(v))),
          E(u),
        );
        const out = put(f, "k", 0);
        need(isNil(minus(coef(f, "k", 1), E(D))));
        return res(out, out);
      },
    }),
    spec({
      key: "remainder-positive-on-an-interval",
      format: "서술형",
      difficulty: "심화하",
      title: "주어진 범위에서 늘 양수인 나머지",
      ability: "problem_solving",
      plan: "나머지를 문자가 든 일차식으로 세우고 범위의 양 끝 값을 살핀다.",
      why: "나머지를 문자로 나타낸 뒤 모든 값에서 양수라는 조건을 양 끝의 두 부등식으로 바꾸어야 한다.",
      concepts: [1, 3],
      pre: [INEQUALITY, SYSTEM],
      prompt:
        "다항식 $f(x)$에 대하여 $f(@)=@$, $f(@)=k$이고, $f(x)$를 $@$로 나누었을 때의 나머지를 $R(x)$라 하자. $@\\leq x\\leq @$인 모든 실수 $x$에 대하여 $R(x)>0$이 되도록 하는 정수 $k$의 개수를 구하고, 그 과정을 서술하시오.",
      args: [
        [1, 4, 3, 0, 5],
        [0, 6, 2, -1, 3],
        [-1, 3, 1, -2, 3],
        [2, 5, 3, 0, 4],
        [-2, 2, 1, -3, 4],
      ],
      make(r, A, s, lo, hi) {
        const d = s - r;
        const k = V("k");
        const [a, b] = [V("a"), V("b")];
        const slope = k.minus(A).times(P.num(frac(1, d)));
        const end = (v: number) => slope.times(v - r).plus(A);
        // R(v)=pk+q이고, 근은 -q/p이다. 분모를 없앤 정수로 센다.
        const cut = (v: number) => [A * (v - r) - A * d, v - r] as const;
        const [un, ud] = cut(lo);
        const [ln, ld] = cut(hi);
        const top = Math.ceil(un / ud) - 1;
        const low = Math.floor(ln / ld) + 1;
        const out = top - low + 1;
        return {
          branch:
            ln % ld === 0 && un % ud === 0
              ? "두 경계가 모두 정수"
              : "정수가 아닌 경계가 있음",
          slots: [r, A, s, chain([r, s]), lo, hi],
          answer: `$${out}$`,
          steps: [
            [
              `$R(x)=ax+b$로 놓으면 $f(${r})=R(${r})$, $f(${s})=R(${s})$이므로 $${a.times(r).plus(b).tex}=${A}$, $${a.times(s).plus(b).tex}=k$이다.`,
              `나머지를 일차식으로 놓고 한 식을 세웠다.`,
              `$R(x)=a${lin(r)}+${A}$로 놓아도 된다.`,
              `나머지를 상수로 놓았다.`,
            ],
            [
              `두 식을 변끼리 빼어 정리하면 $a=${slope.tex}$이고, $R(x)=a${lin(r)}+${A}$이다.`,
              `$a$를 $k$에 대한 식으로 나타내었다.`,
              `두 점을 지나는 직선의 식으로 구하여도 된다.`,
              `두 값의 차로 나누지 않았다.`,
            ],
            `$R(x)$는 일차 이하의 식이므로 범위의 양 끝에서 모두 양수이면 그 사이에서도 항상 양수이다. 따라서 $R(${lo})>0$이고 $R(${hi})>0$이면 된다.`,
            [
              `$R(${lo})=${end(lo).tex}>0$에서 $k<${over(un, ud)}$이고, $R(${hi})=${end(hi).tex}>0$에서 $k>${over(ln, ld)}$이다.`,
              `양 끝 값 가운데 하나를 $k$로 나타내었다.`,
              `$a$의 부호에 따라 최솟값이 되는 끝을 나누어 살펴도 된다.`,
              `음수로 나눌 때 부등호의 방향을 바꾸지 않았다.`,
            ],
            [
              `두 부등식을 함께 만족시키는 정수 $k$는 $${low}$부터 $${top}$까지이므로 그 개수는 $${out}$이다.`,
              `두 부등식의 공통인 범위를 구하였다.`,
              `수직선에 두 범위를 나타내어 세어도 된다.`,
              `경계의 값까지 포함하여 세었다.`,
            ],
          ],
        };
      },
      check([r, A, s, D, lo, hi]) {
        const [a, b, p, q] = [r, s, lo, hi].map((t) => int(t));
        need(same(E(D), zeros([a, b])) && a < b && p < q);
        const [m, c] = [int(A), b - a];
        const slope = times(minus(E("k"), n(m)), n(1, c));
        const end = (v: number) => plus(scale(slope, v - a), n(m));
        const ok = range(-200, 200).filter((k) =>
          [p, q].every((v) => c * m + (k - m) * (v - a) > 0),
        );
        need(ok.length > 0 && ok[0] > -200 && ok[ok.length - 1] < 200);
        return res(
          ok.length,
          put(E("ax+b"), "x", a),
          eq("a", slope),
          [eq(`R(${p})`, end(p)), eq(`R(${q})`, end(q))],
          [ok[0], ok[ok.length - 1], ok.length],
        );
      },
    }),
    spec({
      key: "coefficients-trade-places",
      format: "서술형",
      difficulty: "심화하",
      title: "계수가 서로 바뀐 두 나머지",
      ability: "problem_solving",
      plan: "한 나눗셈의 식을 다른 나누는 식으로 고쳐 쓰고 두 나머지의 계수를 견준다.",
      why: "나눗셈의 식을 다른 나누는 식에 맞추어 고쳐 쓰고 여러 조건을 차례로 써야 한다.",
      concepts: [3, 5],
      pre: [PUT, SYSTEM],
      prompt:
        "$x^3$의 계수가 $@$인 삼차식 $f(x)$를 $@$로 나누었을 때의 나머지는 $ax+b$이고, $@$로 나누었을 때의 나머지는 $bx+a$이다. $f(@)=@$일 때, 상수 $a$, $b$의 값과 $f(x)$를 구하고, 그 과정을 서술하시오.",
      args: [
        [1, 4, 1, 0, 1],
        [2, 5, 1, 2, -1],
        [1, 3, 2, 2, 1],
        [-1, 2, 1, -2, 2],
        [-2, 1, -1, 2, 4],
      ],
      make(m, h, k, t, a) {
        const d = h - m;
        const b = a + d * k;
        const [D, G] = [C(1, 0, -m), C(1, 0, -h)];
        const [A, B, c] = [V("a"), V("b"), V("c")];
        const Q = X.times(k).minus(k);
        const F = D.times(Q).plus(C(a, b));
        const w = value(F, t);
        const lead = X.times(k).tex;
        const left = D.times(Q)
          .plus(A.times(X))
          .plus(A)
          .plus(d * k);
        return {
          branch: sign(k, "삼차항의 계수"),
          slots: [k, D.tex, G.tex, t, w],
          answer: `$a=${a}$, $b=${b}$, $f(x)=${F.tex}$`,
          steps: [
            [
              `몫은 일차항의 계수가 $${k}$인 일차식이므로 $f(x)=(${D.tex})(${lead}+c)+ax+b$로 놓을 수 있다.`,
              `몫을 일차식으로 놓고 나눗셈의 식을 세웠다.`,
              `둘째 나눗셈의 식을 먼저 세워도 된다.`,
              `삼차항의 계수를 몫에 나타내지 않았다.`,
            ],
            [
              `$${D.tex}=(${G.tex})${sgn(d)}$이므로 $f(x)=(${G.tex})(${lead}+c)${cf(d) === "" ? "+" : sgn(d)}(${lead}+c)+ax+b$이고, $${G.tex}$로 나누었을 때의 나머지는 $${A.plus(d * k).par}x${tail(B.plus(c.times(d)))}$이다.`,
              `한 나누는 식을 다른 나누는 식으로 고쳐 썼다.`,
              `두 나눗셈의 식을 같다고 놓고 계수를 비교하여도 된다.`,
              `몫에 곱해진 수를 나머지에 더하지 않았다.`,
            ],
            [
              `이 나머지가 $bx+a$와 같으므로 $b=${A.plus(d * k).tex}$, $a=${B.plus(c.times(d)).tex}$이다. 앞의 식을 뒤의 식에 대입하면 $${c.times(d).plus(d * k).tex}=0$이므로 $c=${-k}$이다.`,
              `두 나머지의 계수를 비교한 식을 세웠다.`,
              `두 식을 변끼리 더하여 $c$를 구하여도 된다.`,
              `두 나머지의 계수를 바꾸지 않고 견주었다.`,
            ],
            [
              `따라서 $f(x)=(${D.tex})(${Q.tex})+ax+${A.plus(d * k).tex}$이고, $x=${t}$를 대입하면 $f(${t})=${left.put("x", t).tex}=${w}$이다. 그러므로 $a=${a}$, $b=${b}$이다.`,
              `주어진 함숫값을 이용하여 $a$에 대한 식을 세웠다.`,
              `$b$에 대한 식으로 고쳐서 구하여도 된다.`,
              `대입한 뒤의 상수항을 잘못 계산하였다.`,
            ],
            [
              `이 값을 대입하여 정리하면 $f(x)=${F.tex}$이다.`,
              `구한 값을 나눗셈의 식에 대입하였다.`,
              `두 나눗셈을 직접 해서 확인하여도 된다.`,
              `전개할 때 부호를 잘못 썼다.`,
            ],
          ],
        };
      },
      check([k, D, G, t, w]) {
        const g = plus(
          times(E(D), plus(scale(E("x"), int(k)), E("c"))),
          E("ax+b"),
        );
        const other = plus(
          times(E(G), plus(scale(E("x"), int(k)), E("e"))),
          E("bx+a"),
        );
        const [a, b, c, e] = ints(
          [...identity(minus(g, other)), minus(put(g, "x", int(t)), E(w))],
          ["a", "b", "c", "e"],
        );
        need(c === e);
        const f = put(put(put(g, "a", a), "b", b), "c", c);
        const second = minus(
          g,
          times(E(G), plus(scale(E("x"), int(k)), E("c"))),
        );
        return res(
          `$a=${a}$, $b=${b}$, $f(x)=${bare(show(f))}$`,
          g,
          second,
          eq("c", c),
          [eq("a", a), eq("b", b), eq(`f(${int(t)})`, int(w))],
          eq("f(x)", f),
        );
      },
    }),
    /* ── 심화중 ── */
    spec({
      key: "multipliers-and-remainders",
      format: "객관식",
      difficulty: "심화중",
      title: "식을 고친 뒤의 나머지에 관한 옳은 말",
      ability: "reasoning",
      plan: "나머지만 남겨 곱하거나 대입하고 제곱을 수로 바꾸어 다시 나눈다.",
      why: "세 가지로 고친 식의 나머지를 저마다 다른 방법으로 다시 구해야 한다.",
      concepts: [3],
      pre: [EXPAND, PUT],
      prompt:
        "다항식 $f(x)$를 $@$로 나누었을 때의 나머지가 $ax+b$일 때, <보기>에서 옳은 것만을 있는 대로 고른 것은? (단, $a$, $b$는 상수이다.)\n\n<보기>\nㄱ. $@$를 $@$로 나누었을 때의 나머지는 $@$이다.\nㄴ. $@$를 $@$로 나누었을 때의 나머지는 $@$이다.\nㄷ. $@$를 $@$로 나누었을 때의 나머지는 $@$이다.",
      args: [
        [
          1,
          ["x", "bx+a", "bx+a"],
          ["x2", "bx+a", "ax+b"],
          ["neg", "-ax+b", "-ax+b"],
        ],
        [
          -1,
          ["x", "bx+a", "bx-a"],
          ["x2", "-ax-b", "-ax-b"],
          ["sq", "2abx-a^2+b^2", "2abx-a^2+b^2"],
        ],
        [
          1,
          ["x1", "(a+b)x+a+b", "(a+b)x+a+b"],
          ["sq", "a^2x+b^2", "2abx+a^2+b^2"],
          ["neg", "-ax-b", "-ax+b"],
        ],
        [
          2,
          ["x", "bx+2a", "bx+2a"],
          ["x2", "2ax+2b", "2ax+2b"],
          ["neg", "-ax+b", "-ax+b"],
        ],
        [
          -1,
          ["x2", "ax+b", "-ax-b"],
          ["x1", "(a+b)x-a+b", "(a+b)x-a+b"],
          ["sq", "2abx+a^2+b^2", "2abx-a^2+b^2"],
        ],
      ],
      make(c, ...rows: string[][]) {
        const D = C(1, 0, -c).tex;
        const kinds: Record<string, readonly [string, string]> = {
          x: ["xf(x)", "x(ax+b)=ax^2+bx"],
          x2: ["x^2f(x)", "x^2(ax+b)=ax^3+bx^2"],
          x1: ["(x+1)f(x)", "(x+1)(ax+b)=ax^2+(a+b)x+b"],
          neg: ["f(-x)", "a(-x)+b=-ax+b"],
          sq: ["\\{f(x)\\}^2", "(ax+b)^2=a^2x^2+2abx+b^2"],
        };
        const ok = rows.map(([, claim, truth]) => claim === truth);
        const why = rows.map(([kind, claim, truth], i) =>
          ok[i]
            ? `$${kinds[kind][0]}$의 나머지 $${truth}$를 잘못 구했다.`
            : `나머지를 $${claim}$로 잘못 보았다.`,
        );
        return {
          branch: sign(c, "제곱을 바꾸는 수"),
          slots: [
            D,
            ...rows.flatMap(([kind, claim]) => [kinds[kind][0], D, claim]),
          ],
          steps: [
            `몫을 $Q(x)$라 하면 $f(x)=(${D})Q(x)+ax+b$이다. $${D}$를 인수로 갖는 항은 나머지에 영향을 주지 않으므로 $ax+b$에서 얻은 식만 나누면 된다. 이때 $x^2=(${D})${sgn(c)}$이므로 $x^2$은 $${c}$로 바꾸어 계산할 수 있다.`,
            ...rows.map(
              ([kind, claim, truth], i) =>
                `ㄱㄴㄷ`[i] +
                (kind === "neg"
                  ? `에서 나누는 식은 $x$를 $-x$로 바꾸어도 그대로이고, $ax+b$는 $${kinds.neg[1]}$가 되므로 나머지는 $${truth}$이다. `
                  : `에서 $${kinds[kind][1]}$이므로 나머지는 $${truth}$이다. `) +
                (ok[i]
                  ? "따라서 옳다."
                  : `이 식은 $${claim}$와 항상 같지는 않으므로 옳지 않다.`),
            ),
          ],
          ...boxed(ok, [why[0], why[1], why[2]]),
        };
      },
      check([D, ...rows]) {
        const c = -int(put(E(D), "x", 0));
        need(same(E(D), poly([1, 0, -c])));
        const R = E("ax+b");
        const truth = [0, 1, 2].map((i) => {
          const [f, d] = [rows[3 * i], rows[3 * i + 1]];
          need(same(E(d), E(D)));
          if (f === "f(-x)") return put(R, "x", E("-x"));
          if (f === "\\{f(x)\\}^2") return reduce(times(R, R), c);
          need(f.endsWith("f(x)"));
          return reduce(times(E(f.slice(0, -4)), R), c);
        });
        const ok = [0, 1, 2].filter((i) => same(truth[i], E(rows[3 * i + 2])));
        return res(
          ok.map((i) => "ㄱㄴㄷ"[i]).join(", "),
          c,
          ...truth,
          ...[2, 5, 8].map((i) => E(rows[i])),
        );
      },
    }),
    spec({
      key: "largest-value-from-a-square",
      format: "객관식",
      difficulty: "심화중",
      title: "제곱의 나머지가 허락하는 가장 큰 값",
      ability: "problem_solving",
      plan: "제곱의 나머지에서 두 함숫값의 부호를 경우로 나누고 다른 함숫값을 그 값으로 나타낸다.",
      why: "네 가지 부호의 경우와 이차식을 정하는 계산을 묶어 가장 큰 값을 가려야 한다.",
      concepts: [1, 3, 5],
      pre: ["m3-01-01-c1", SYSTEM],
      prompt:
        "$x^2$의 계수가 $1$인 이차식 $f(x)$에 대하여 $\\{f(x)\\}^2$을 $@$로 나누었을 때의 나머지가 $@$일 때, $f(@)$의 최댓값은?",
      args: [
        [1, 2, 1, 2, 3, 3],
        [0, 1, 3, 1, 3, 2],
        [2, 3, 1, 4, 5, 4],
        [-1, 0, 2, 1, 2, 1],
        [1, 3, 2, 4, 5, 0],
      ],
      make(r, s, u, v, t, under) {
        const d = s - r;
        const [wr, ws] = [(t - s) / d, (t - r) / d];
        const m = (v * v - u * u) / d;
        const D = expand([r, s]);
        const base = (t - r) * (t - s);
        const out = base + ws * v + wr * u;
        const [a, b] = [V("a"), V("b")];
        const part = (k: number, name: string) => `${cf(k)}${name}`;
        const mix = `${part(ws, `f(${s})`)}-${part(wr, `f(${r})`)}`;
        return {
          branch: sign(m, "제곱의 나머지의 일차항의 계수"),
          slots: [D.tex, C(m, u * u - m * r).tex, t],
          answer: `$${out}$`,
          steps: [
            `$${D.tex}=${chain([r, s])}$이므로 $\\{f(${r})\\}^2=${u * u}$, $\\{f(${s})\\}^2=${v * v}$이다. 따라서 $f(${r})$의 값은 $${u}$ 또는 $${-u}$이고, $f(${s})$의 값은 $${v}$ 또는 $${-v}$이다.`,
            `$x^2$의 계수가 $1$이므로 $f(x)=${chain([r, s])}+ax+b$로 놓을 수 있다. $f(${r})=${a.times(r).plus(b).tex}$, $f(${s})=${a.times(s).plus(b).tex}$이므로 $${a.times(t).plus(b).tex}=${mix}$이고, $f(${t})=${base}+${mix}$이다.`,
            `이 값은 $f(${s})=${v}$, $f(${r})=${-u}$일 때 가장 크다. 두 값에 맞는 $a$, $b$가 하나씩 정해지므로 구하는 최댓값은 $${base}+${ws * v}+${wr * u}=${out}$이다.`,
          ],
          wrong: split(
            out,
            [
              [base + ws * v - wr * u, "두 함숫값을 모두 양수로만 보았다."],
              [ws * v + wr * u, "이차항이 있는 부분을 더하지 않았다."],
              [base - ws * v + wr * u, "두 함숫값의 부호를 반대로 골랐다."],
              [
                base + ws * v * v - wr * u * u,
                "제곱한 값을 함숫값으로 그대로 썼다.",
              ],
              [base + ws * v, "한 함숫값만 더했다."],
              [out + wr * u, "한 함숫값을 두 번 더했다."],
              [out + base, "이차항이 있는 부분을 두 번 더했다."],
            ],
            under,
          ),
        };
      },
      check([D, R, t]) {
        const rs = range(-9, 9).filter((v) => at(E(D), "x", v) === 0);
        need(same(E(D), zeros(rs)) && rs.length === 2);
        const [r, s] = rs;
        const [u, v] = rs.map((k) => {
          const w = Math.sqrt(at(E(R), "x", k));
          need(Number.isInteger(w) && w > 0);
          return w;
        });
        const g = E("x^2+ax+b");
        const all = [u, -u].flatMap((y) =>
          [v, -v].map((z) => {
            const [a, b] = solve(
              [minus(put(g, "x", r), n(y)), minus(put(g, "x", s), n(z))],
              ["a", "b"],
            );
            const f = put(put(g, "a", rat(a)), "b", rat(b));
            return { y, z, w: int(put(f, "x", int(t))) };
          }),
        );
        const best = Math.max(...all.map(({ w }) => w));
        const hit = only(all.filter(({ w }) => w === best));
        return res(best, eq(`f(${r})`, hit.y), eq(`f(${s})`, hit.z));
      },
    }),
    spec({
      key: "product-with-the-reflection",
      format: "단답형",
      difficulty: "심화중",
      title: "부호를 바꾼 식과의 곱으로 정하는 이차식",
      ability: "reasoning",
      plan: "이차식의 계수를 문자로 놓고 곱을 전개하여 상수항의 부호로 경우를 나눈다.",
      why: "곱의 항등식을 계수의 조건으로 바꾼 뒤 상수항의 두 경우를 모두 살펴야 한다.",
      concepts: [1, 5],
      pre: ["m3-01-01-c1", "m3-02-01-c5"],
      prompt:
        "$x^2$의 계수가 $1$인 이차식 $f(x)$가 모든 실수 $x$에 대하여 $f(x)f(-x)=@$을 만족시킨다. $f(x)$를 $@$로 나누었을 때의 나머지로 가능한 모든 값의 합을 구하시오.",
      args: [
        [-5, 2, 3],
        [-8, 4, 1],
        [1, 1, 2],
        [-10, 3, -1],
        [2, 3, 4],
      ],
      make(u, w, t) {
        const F = C(1, 0, u, 0, w * w);
        const cases = [w, -w].map((b) => {
          const sq = 2 * b - u;
          const a = Math.round(Math.sqrt(Math.abs(sq)));
          return { b, sq, as: sq > 0 ? [a, -a] : sq === 0 ? [0] : [] };
        });
        const vs = cases.flatMap(({ b, as }) =>
          as.map((a) => t * t + a * t + b),
        );
        const tell = ({ b, sq, as }: (typeof cases)[number]) =>
          `$b=${b}$이면 $a^2=${sq}$이므로 ` +
          (as.length > 1
            ? `$a=${as[0]}$ 또는 $a=${as[1]}$이`
            : as.length
              ? `$a=0$이`
              : `이를 만족시키는 실수 $a$는 없`);
        return {
          branch:
            vs.length === 4
              ? "두 경우에서 모두 둘씩"
              : vs.length === 3
                ? "한 경우에서 하나"
                : "한 경우는 없음",
          slots: [F.tex, L(t)],
          answer: `$${vs.reduce((a, b) => a + b, 0)}$`,
          steps: [
            `$f(x)=x^2+ax+b$로 놓으면 $f(x)f(-x)=(x^2+b)^2-a^2x^2=x^4+(-a^2+2b)x^2+b^2$이다. 계수를 비교하면 $b^2=${w * w}$, $-a^2+2b=${u}$이다.`,
            `${tell(cases[0])}고, ${tell(cases[1])}다.`,
            `구하는 나머지는 $f(${t})=${
              V("a")
                .times(t)
                .plus(V("b"))
                .plus(t * t).tex
            }$이고, 그 값은 차례로 ${list(vs)}이므로 모든 값의 합은 $${vs.reduce((a, b) => a + b, 0)}$이다.`,
          ],
        };
      },
      check([F, d]) {
        const f = E(F);
        const t = root(d);
        const [v, u] = [int(coef(f, "x", 0)), int(coef(f, "x", 2))];
        need(same(f, poly([1, 0, u, 0, v])));
        const found = range(-40, 40).flatMap((b) =>
          b * b === v
            ? range(-40, 40)
                .filter((a) => 2 * b - a * a === u)
                .map((a) => ({ a, b }))
            : [],
        );
        // 정수가 아닌 계수가 빠지지 않았는지 본다.
        const w = Math.sqrt(v);
        need(Number.isInteger(w) && w > 0);
        const count = [w, -w].reduce(
          (s, b) => s + (2 * b - u > 0 ? 2 : 2 * b === u ? 1 : 0),
          0,
        );
        need(count === found.length);
        const vs = found.map(({ a, b }) => at(poly([1, a, b]), "x", t));
        return res(
          vs.reduce((a, b) => a + b, 0),
          eq("b^2", v),
          eq(`f(${t})`, put(E("x^2+ax+b"), "x", t)),
          ...vs,
        );
      },
    }),
    spec({
      key: "divide-one-by-the-other",
      format: "단답형",
      difficulty: "심화중",
      title: "한 이차식을 다른 이차식으로 나눈 조건",
      ability: "problem_solving",
      plan: "두 식의 차를 나머지로 바꾸고 곱이 0이 되는 경우를 나누어 식을 정한다.",
      why: "나눗셈의 조건을 차의 식으로 바꾸고 합과 곱의 조건을 경우로 나누어 이어야 한다.",
      concepts: [2, 5],
      pre: [ZERO, SYSTEM],
      prompt:
        "$x^2$의 계수가 모두 $1$인 두 이차식 $f(x)$, $g(x)$에 대하여 $f(x)$를 $g(x)$로 나누었을 때의 나머지는 $@$이다. $f(x)+g(x)$는 $@$로 나누어떨어지고, $f(x)g(x)$는 $@$로 나누어떨어질 때, 가능한 모든 $f(@)$의 값의 합을 구하시오.",
      args: [
        [2, -6, 1, 2, 4],
        [4, -2, 1, 2, 4],
        [-2, 6, 0, 1, 2],
        [2, 6, -2, -1, 1],
        [6, -8, 2, 3, 1],
      ],
      make(m, k, r, s, t) {
        const R = C(m, k);
        const [dr, ds, dt] = [r, s, t].map((v) => value(R, v));
        const gr = -dr / 2;
        const gs = [0, -ds];
        const G = gs.map((w) => {
          const a = (w - gr) / (s - r);
          return expand([r, s]).plus(C(a, gr - a * r));
        });
        const fs = G.map((g) => value(g, t) + dt);
        return {
          branch: sign(m, "나머지의 일차항의 계수"),
          slots: [R.tex, L(r), L(s), t],
          answer: `$${fs[0] + fs[1]}$`,
          steps: [
            `두 식의 $x^2$의 계수가 같으므로 $f(x)$를 $g(x)$로 나눈 몫은 $1$이고 $f(x)-g(x)=${R.tex}$이다. $f(${r})+g(${r})=0$이고 $f(${r})-g(${r})=${dr}$이므로 $g(${r})=${gr}$이다.`,
            `$f(${s})g(${s})=0$이고 $f(${s})-g(${s})=${ds}$이므로 $g(${s})=0$ 또는 $g(${s})=${-ds}$이다. $g(x)=x^2+ax+b$로 놓고 $g(${r})=${gr}$와 연립하면 $g(x)$는 차례로 $${G[0].tex}$, $${G[1].tex}$이다.`,
            `$f(x)=g(x)${tail(R)}$이므로 $f(${t})$의 값은 차례로 $${fs[0]}$, $${fs[1]}$이고, 구하는 합은 $${fs[0] + fs[1]}$이다.`,
          ],
        };
      },
      check([R, a, b, t]) {
        const [r, s] = [root(a), root(b)];
        const d = E(R);
        const g = E("x^2+ax+b");
        const y = at(d, "x", r);
        const z = at(d, "x", s);
        need(z !== 0);
        const G = [0, -z].map((w) => {
          const [u, v] = ints(
            [scale(put(g, "x", r), 2), minus(put(g, "x", s), n(w))].map(
              (e, i) => (i ? e : plus(e, n(y))),
            ),
            ["a", "b"],
          );
          return poly([1, u, v]);
        });
        const fs = G.map((h) => at(plus(h, d), "x", int(t)));
        return res(fs[0] + fs[1], eq(`g(${r})`, int(n(-y, 2))), ...G, ...fs);
      },
    }),
    spec({
      key: "four-possible-remainders",
      format: "서술형",
      difficulty: "심화중",
      title: "곱이 나누어떨어질 때 가능한 나머지",
      ability: "reasoning",
      plan: "두 근에서 곱이 0인 경우를 나누고 경우마다 나머지를 세운 뒤 실제로 있음을 보인다.",
      why: "두 근에서 따로 경우를 나누어 묶고 모든 경우가 실제로 가능한지까지 밝혀야 한다.",
      concepts: [2, 3],
      pre: [ZERO, SYSTEM],
      prompt:
        "두 다항식 $f(x)$, $g(x)$에 대하여 $f(x)g(x)$는 $@$로 나누어떨어지고, $f(x)+g(x)$를 $@$로 나누었을 때의 나머지는 $@$이다. $f(x)$를 $@$로 나누었을 때의 나머지로 가능한 것을 모두 구하고, 그 과정을 서술하시오.",
      args: [
        [1, 2, 2, 1],
        [0, 1, 3, -2],
        [-1, 1, 2, 4],
        [2, 3, -1, 5],
        [-2, 1, 1, 5],
      ],
      make(r, s, m, k) {
        const S = C(m, k);
        const [u, v] = [value(S, r), value(S, s)];
        const D = expand([r, s]);
        const through = (y: number, z: number) => {
          const a = (z - y) / (s - r);
          return C(a, y - a * r);
        };
        const [B, A] = [through(0, v), through(u, 0)];
        const [a, b] = [V("a"), V("b")];
        return {
          branch: sign(u * v, "합의 두 값의 곱"),
          slots: [D.tex, D.tex, S.tex, D.tex],
          answer: `$0$, $${B.tex}$, $${A.tex}$, $${S.tex}$`,
          steps: [
            [
              `$${D.tex}=${chain([r, s])}$이므로 $f(${r})g(${r})=0$, $f(${s})g(${s})=0$이고, $f(${r})+g(${r})=${u}$, $f(${s})+g(${s})=${v}$이다.`,
              `한 근에서 두 조건을 식으로 나타내었다.`,
              `$g(x)$를 없애고 $f(x)$만의 식으로 나타내어도 된다.`,
              `곱이 나누어떨어지면 한 식이 이차식 전체로 나누어떨어진다고 보았다.`,
            ],
            [
              `따라서 $f(${r})$의 값은 $0$ 또는 $${u}$이고, $f(${s})$의 값은 $0$ 또는 $${v}$이다.`,
              `한 근에서 가능한 두 값을 구하였다.`,
              `어느 식이 $0$인지로 경우를 나누어도 된다.`,
              `두 근에서 늘 같은 식이 $0$이 된다고 보았다.`,
            ],
            [
              `나머지를 $ax+b$로 놓으면 $f(${r})=${a.times(r).plus(b).tex}$, $f(${s})=${a.times(s).plus(b).tex}$이다. 두 값이 모두 $0$이면 나머지는 $0$이고, $f(${r})=0$, $f(${s})=${v}$이면 $${B.tex}$, $f(${r})=${u}$, $f(${s})=0$이면 $${A.tex}$, $f(${r})=${u}$, $f(${s})=${v}$이면 $${S.tex}$이다.`,
              `네 경우 가운데 둘의 나머지를 구하였다.`,
              `두 점을 지나는 직선의 식으로 구하여도 된다.`,
              `일차항의 계수의 부호를 잘못 구하였다.`,
            ],
            [
              `거꾸로 이 네 식 가운데 하나를 $f(x)$로 놓고 $f(x)+g(x)=${S.tex}$가 되도록 $g(x)$를 정하면 $x=${r}$와 $x=${s}$에서 모두 $f(x)$와 $g(x)$ 가운데 하나의 값이 $0$이므로 주어진 조건을 모두 만족시킨다.`,
              `한 경우에 조건을 만족시키는 두 식을 찾았다.`,
              `네 경우의 $f(x)$, $g(x)$를 하나씩 적어 확인하여도 된다.`,
              `구한 식이 실제로 가능한지 확인하지 않았다.`,
            ],
            `그러므로 가능한 나머지는 $0$, $${B.tex}$, $${A.tex}$, $${S.tex}$이다.`,
          ],
        };
      },
      check([D, G, R, H]) {
        need(same(E(D), E(G)) && same(E(D), E(H)));
        const [r, s] = range(-9, 9).filter((v) => at(E(D), "x", v) === 0);
        need(same(E(D), zeros([r, s])));
        const [u, v] = [at(E(R), "x", r), at(E(R), "x", s)];
        need(u !== 0 && v !== 0);
        const all = [0, u].flatMap((y) =>
          [0, v].map((z) => {
            const [a, b] = ints(
              [
                minus(put(E("ax+b"), "x", r), n(y)),
                minus(put(E("ax+b"), "x", s), n(z)),
              ],
              ["a", "b"],
            );
            return poly([a, b]);
          }),
        );
        return res(
          all.map((f) => show(f)).join(", "),
          [eq(`f(${r})+g(${r})`, u), eq(`f(${s})+g(${s})`, v)],
          [u, v],
          all,
          E(R),
        );
      },
    }),
    spec({
      key: "least-slope-of-a-remainder",
      format: "서술형",
      difficulty: "심화중",
      title: "나머지의 일차항의 계수를 가장 작게 하는 값",
      ability: "problem_solving",
      plan: "두 함숫값의 차로 나머지의 계수를 나타내고 이차식의 최솟값을 구한다.",
      why: "나머지의 계수를 문자의 이차식으로 바꾸어 최솟값과 연결해야 한다.",
      concepts: [1, 3],
      pre: ["m3-04-03-c5", EXPAND],
      prompt:
        "다항식 $f(x)=@$를 $(x-k)(x-k@)$로 나누었을 때의 나머지의 일차항의 계수를 $m$이라 하자. $m$이 최소가 되는 실수 $k$의 값과 $m$의 최솟값을 구하고, 그 과정을 서술하시오.",
      args: [
        [0, -5, 3, 2],
        [-6, 12, -1, 2],
        [0, 1, -2, 4],
        [3, 4, 5, 2],
        [-3, -1, 4, -2],
      ],
      make(p2, p1, p0, d) {
        const F = C(1, p2, p1, p0);
        const k = V("k");
        const fk = F.put("x", k);
        const fd = F.put("x", k.plus(d));
        const M = fd.minus(fk).times(P.num(frac(1, d)));
        const k0 = -(3 * d + 2 * p2) / 6;
        const low = M.put("k", k0).n;
        const second = k.plus(d).tex;
        return {
          branch: sign(d, "두 근의 차"),
          slots: [F.tex, sgn(-d)],
          answer: `$k=${k0}$, 최솟값 $${low}$`,
          steps: [
            [
              `나머지를 $mx+n$으로 놓으면 $f(k)=mk+n$, $f(${second})=m(${second})+n$이다.`,
              `나머지를 일차식으로 놓고 한 값을 대입하였다.`,
              `$f(x)$를 직접 나누어 나머지를 구하여도 된다.`,
              `나머지를 상수로 놓았다.`,
            ],
            [
              `두 식을 변끼리 빼면 $${V("m").times(d).tex}=f(${second})-f(k)$이다.`,
              `두 함숫값의 차를 이용하려고 하였다.`,
              `두 점을 지나는 직선의 기울기로 보아도 된다.`,
              `두 근의 차 $${d}$를 곱하지 않았다.`,
            ],
            [
              `$f(k)=${fk.tex}$이고 $f(${second})=${fd.tex}$이므로 $m=${M.tex}$이다.`,
              `$f(${second})$를 전개하였다.`,
              `세제곱의 차를 인수분해하여 계산하여도 된다.`,
              `$(${second})^3$을 잘못 전개하였다.`,
            ],
            [
              `완전제곱식을 이용하여 고치면 $m=3${lin(k0, "k")}^2${sgn(low)}$이다.`,
              `이차항의 계수로 묶었다.`,
              `이차함수의 그래프의 꼭짓점을 이용해도 된다.`,
              `묶은 수를 곱하지 않고 상수항을 고쳤다.`,
            ],
            `따라서 $m$은 $k=${k0}$일 때 최소이고, 최솟값은 $${low}$이다.`,
          ],
        };
      },
      check([F, s]) {
        const f = E(F);
        const d = -int(s);
        const kd = plus(E("k"), n(d));
        const [a, b] = [put(f, "x", E("k")), put(f, "x", kd)];
        const m = times(minus(b, a), n(1, d));
        const [c2, c1, c0] = [2, 1, 0].map((e) => coef(m, "k", e));
        const k0 = int(times(c1, n(-1, 2 * int(c2))));
        const low = at(m, "k", k0);
        need(int(c2) > 0 && int(c0) === at(m, "k", 0));
        return res(
          `$k=${k0}$, 최솟값 $${low}$`,
          E("mk+n"),
          E(`${d}m`),
          [eq("f(k)", a), eq("m", m)],
          eq("m", plus(scale(power(E(`k-(${k0})`), 2), int(c2)), n(low))),
        );
      },
    }),
    /* ── 심화상 ── */
    spec({
      key: "rearranged-remainders",
      format: "객관식",
      difficulty: "심화상",
      title: "순서를 모르는 세 나머지",
      ability: "problem_solving",
      plan: "다른 함숫값을 세 나머지의 일차식으로 나타내고 계수에 맞추어 수를 배치한다.",
      why: "모르는 순서를 그대로 두고 세 값의 관계식을 스스로 만들어 가장 알맞은 배치를 찾아야 한다.",
      concepts: [1, 3, 5],
      pre: [SYSTEM, "m2-02-01-c7"],
      prompt: [
        "$x^3$의 계수가 $@$인 삼차식 $f(x)$를 $@$, $@$, $@$로 나누었을 때의 세 나머지는 $@$, $@$, $@$를 한 번씩 써서 어떤 순서로 늘어놓은 것이다. $f(x)$를 $@$로 나누었을 때의 나머지의 최댓값은?",
        "$x^3$의 계수가 $@$인 삼차식 $f(x)$를 $@$, $@$, $@$로 나누었을 때의 세 나머지는 $@$, $@$, $@$를 한 번씩 써서 어떤 순서로 늘어놓은 것이다. $f(x)$를 $@$로 나누었을 때의 나머지의 최솟값은?",
      ],
      args: [
        [[1, 2, 3], 4, [1, 2, 3], 1, 0, 2],
        [[0, 1, 2], -1, [2, 5, 6], 1, 1, 4],
        [[-1, 0, 1], 3, [1, 4, 6], 1, 0, 3],
        [[2, 3, 4], 5, [-2, 1, 3], 2, 1, 1],
        [[1, 2, 3], 5, [0, 2, 5], -1, 0, 0],
      ],
      make(xs, t, vs, k, form, under) {
        const w = xs.map((a, i) => {
          const o = xs.filter((_, j) => j !== i);
          return mult(o.map((b) => t - b)) / mult(o.map((b) => a - b));
        });
        const base = k * mult(xs.map((a) => t - a));
        const names = ["a", "b", "c"];
        const mix = w.reduce(
          (s, c, i) => s.plus(V(names[i]).times(c)),
          P.num(0),
        );
        const up = [...vs].sort((a, b) => a - b);
        const order = [0, 1, 2].sort((i, j) => w[i] - w[j]);
        const place = (rev: boolean) => {
          const out = [0, 0, 0];
          order.forEach((i, j) => (out[i] = up[rev ? 2 - j : j]));
          return out;
        };
        const sum = (as: number[]) => as.reduce((s, a, i) => s + a * w[i], 0);
        const best = place(form === 1);
        const out = base + sum(best);
        return {
          branch: form ? "가장 작은 값" : "가장 큰 값",
          form,
          slots: [k, ...xs.map(L), ...vs, L(t)],
          answer: `$${out}$`,
          steps: [
            `세 나머지를 차례로 $a$, $b$, $c$라 하면 $f(x)=${cf(k)}${chain(xs)}+px^2+qx+r$로 놓을 수 있고, $px^2+qx+r$에 ${xs.map((a) => `$x=${a}$`).join(", ")}를 대입한 값은 차례로 $a$, $b$, $c$이다.`,
            `세 식에서 $p$, $q$, $r$를 $a$, $b$, $c$로 나타내어 $x=${t}$를 대입하면 $px^2+qx+r$의 값은 $${mix.tex}$이다. 따라서 $f(${t})=${mix.plus(base).tex}$이다.`,
            `계수가 큰 문자에 ${form ? "작은" : "큰"} 수를 놓을수록 이 값은 ${form ? "작아진다" : "커진다"}. 따라서 $a=${best[0]}$, $b=${best[1]}$, $c=${best[2]}$일 때 ${form ? "최소" : "최대"}이고, 그 값은 $f(${t})=${adds([...best.map((v, i) => v * w[i]), base])}$이다.`,
          ],
          wrong: split(
            out,
            [
              [base + sum(vs), "주어진 차례 그대로 세 나머지를 놓았다."],
              [sum(best), "세 일차식의 곱의 값을 더하지 않았다."],
              [
                base + sum(place(form === 0)),
                "가장 큰 경우와 가장 작은 경우를 바꾸었다.",
              ],
              [base + sum([...vs].reverse()), "세 나머지를 거꾸로 놓았다."],
              [out + 2 * (form ? 1 : -1), "배치한 수 둘을 서로 바꾸었다."],
              [out + 1, "일차식의 값을 잘못 계산했다."],
            ],
            under,
          ),
        };
      },
      check([k, x1, x2, x3, v1, v2, v3, d], form) {
        const xs = [x1, x2, x3].map(root);
        const vs = [v1, v2, v3].map((v) => int(v));
        const t = root(d);
        const g = E("px^2+qx+r");
        const orders = [
          [0, 1, 2],
          [0, 2, 1],
          [1, 0, 2],
          [1, 2, 0],
          [2, 0, 1],
          [2, 1, 0],
        ];
        const all = orders.map((o) => {
          const as = o.map((i) => vs[i]);
          const cs = solve(
            xs.map((a, i) => minus(put(g, "x", a), n(as[i]))),
            ["p", "q", "r"],
          );
          const f = plus(
            scale(zeros(xs), int(k)),
            ["p", "q", "r"].reduce((s, l, i) => put(s, l, rat(cs[i])), g),
          );
          return { as, w: int(put(f, "x", t)) };
        });
        const ws = all.map(({ w }) => w);
        const best = form ? Math.min(...ws) : Math.max(...ws);
        const { as } = only(all.filter(({ w }) => w === best));
        return res(
          best,
          eq("a", as[0]),
          eq("b", as[1]),
          eq("c", as[2]),
          eq(`f(${t})`, best),
        );
      },
    }),
    spec({
      key: "integer-product-of-two-values",
      format: "객관식",
      difficulty: "심화상",
      title: "두 함숫값의 곱이 허락하는 나머지의 개수",
      ability: "reasoning",
      plan: "정수 계수에서 두 함숫값의 차가 배수임을 찾아 약수의 짝을 가려낸다.",
      why: "드러나지 않은 배수 조건을 찾아 짝을 줄이고 남은 짝이 모두 가능함을 보여야 한다.",
      concepts: [1, 3],
      pre: [DIVISORS, VALUE],
      prompt:
        "계수가 모두 정수인 다항식 $f(x)$에 대하여 $f(@)f(@)=@$일 때, $f(x)$를 $@$로 나누었을 때의 나머지로 가능한 식의 개수는?",
      args: [
        [3, -2, -6, 1],
        [1, -2, 10, 3],
        [2, -1, 4, 2],
        [5, -2, 25, 0],
        [4, 1, -8, 4],
      ],
      make(r, s, N, under) {
        const d = r - s;
        const abs = Math.abs(N);
        const all = Array.from({ length: 2 * abs + 1 }, (_, i) => i - abs)
          .filter((v) => v && N % v === 0)
          .map((v) => [v, N / v]);
        const good = all.filter(([u, v]) => (u - v) % d === 0);
        const out = good.length;
        const [a, b] = [V("a"), V("b")];
        return {
          branch: sign(N, "두 함숫값의 곱"),
          slots: [r, s, N, chain([r, s])],
          answer: `$${out}$`,
          steps: [
            `나누는 식의 $x^2$의 계수가 $1$이고 $f(x)$의 계수가 모두 정수이므로 나머지 $ax+b$의 계수도 정수이다. $f(${r})=${a.times(r).plus(b).tex}$, $f(${s})=${a.times(s).plus(b).tex}$이므로 $f(${r})-f(${s})=${a.times(d).tex}$는 $${d}$의 배수이다.`,
            `곱이 $${N}$인 두 정수의 순서쌍 $(f(${r}), f(${s}))$는 모두 $${all.length}$개이고, 이 가운데 두 수의 차가 $${d}$의 배수인 것은 ${good.map(([u, v]) => `$${pt(u, v)}$`).join(", ")}이다.`,
            `거꾸로 이 순서쌍마다 정수 $a$, $b$가 하나씩 정해지고, $f(x)=ax+b$로 놓으면 주어진 조건을 만족시킨다. 따라서 가능한 나머지의 개수는 $${out}$이다.`,
          ],
          wrong: split(
            out,
            [
              [all.length, "두 수의 차가 배수인 조건을 쓰지 않았다."],
              [out / 2, "부호를 모두 바꾼 짝을 빠뜨렸다."],
              [all.length / 2, "양의 약수의 짝만 모두 세었다."],
              [out + 2, "조건에 맞지 않는 짝을 더 세었다."],
              [out + 1, "조건에 맞지 않는 짝을 더 세었다."],
            ],
            under,
          ),
        };
      },
      check([a, b, N, D]) {
        const [r, s, m] = [a, b, N].map((v) => int(v));
        need(same(E(D), zeros([r, s])));
        const found = range(-Math.abs(m), Math.abs(m)).flatMap((u) => {
          if (!u || m % u) return [];
          const [p, q] = solve(
            [
              minus(put(E("ax+b"), "x", r), n(u)),
              minus(put(E("ax+b"), "x", s), n(m / u)),
            ],
            ["a", "b"],
          );
          return p.d === BigInt(1) && q.d === BigInt(1) ? [u] : [];
        });
        return res(found.length, m, Math.abs(r - s));
      },
    }),
    spec({
      key: "symmetry-doubles-the-factors",
      format: "단답형",
      difficulty: "심화상",
      title: "대칭 조건이 늘려 주는 인수",
      ability: "reasoning",
      plan: "대칭 조건으로 같은 함숫값을 두 곳에서 네 곳으로 늘리고 사차식을 정한다.",
      why: "조건이 모자라 보이는 사차식에서 대칭으로 숨은 인수를 찾아내야 한다.",
      concepts: [2, 5],
      pre: [PUT, VALUE],
      prompt:
        "$x^4$의 계수가 $@$인 사차식 $f(x)$가 모든 실수 $x$에 대하여 $f(@-x)=f(x)$를 만족시킨다. $f(x)$를 $@$로 나누었을 때의 나머지와 $@$로 나누었을 때의 나머지가 모두 $@$일 때, $f(x)$를 $@$로 나누었을 때의 나머지를 구하시오.",
      args: [
        [1, 4, 1, 5, 3, 2],
        [2, 2, 0, 3, -5, 1],
        [-1, 6, 1, 2, 7, 3],
        [1, -2, 0, 1, 4, 2],
        [3, 1, 0, 2, -1, -2],
      ],
      make(k, h, a, b, K, t) {
        const rs = [a, h - a, b, h - b];
        const vs = rs.map((r) => t - r);
        const out = k * mult(vs) + K;
        return {
          branch: sign(k, "사차항의 계수"),
          slots: [k, h, L(a), L(b), K, L(t)],
          answer: `$${out}$`,
          steps: [
            `$f(${a})=${K}$, $f(${b})=${K}$이다. 주어진 등식에 $x=${a}$와 $x=${b}$를 대입하면 $f(${h - a})=f(${a})=${K}$, $f(${h - b})=f(${b})=${K}$이다.`,
            `따라서 사차식 $f(x)${sgn(-K)}$는 서로 다른 네 값 ${list(rs)}에서 $0$이 된다. $x^4$의 계수가 $${k}$이므로 $f(x)=${cf(k)}${chain(rs)}${sgn(K)}$이다.`,
            `이 식은 $x$에 $${h}-x$를 대입해도 네 일차식이 둘씩 바뀔 뿐이므로 주어진 등식을 만족시킨다. 구하는 나머지는 $f(${t})=${k * mult(vs)}${sgn(K)}=${out}$이다.`,
          ],
        };
      },
      check([k, h, a, b, K, d]) {
        const g = plus(scale(E("x^4"), int(k)), E("px^3+qx^2+rx+s"));
        const flip = put(g, "x", minus(E(h), E("x")));
        const cs = ints(
          [
            ...identity(minus(flip, g)),
            ...[a, b].map((l) => minus(put(g, "x", root(l)), E(K))),
          ],
          ["p", "q", "r", "s"],
        );
        const f = poly([int(k), ...cs]);
        const t = root(d);
        return res(
          at(f, "x", t),
          ...[a, b].flatMap((l) => {
            const r = root(l);
            return [
              eq(`f(${r})`, at(f, "x", r)),
              eq(`f(${int(h) - r})`, at(f, "x", int(h) - r)),
            ];
          }),
          eq("f(x)", f),
          eq(`f(${t})`, at(f, "x", t)),
        );
      },
    }),
    spec({
      key: "recover-the-divisor",
      format: "단답형",
      difficulty: "심화상",
      title: "두 나머지에서 되찾는 나누는 식",
      ability: "problem_solving",
      plan: "한 나머지에 x를 곱한 식과 다음 나머지를 견주어 나누는 식을 되찾는다.",
      why: "나누는 식도 원래 식도 모르는 상태에서 두 나머지의 관계만으로 나누는 식을 만들어야 한다.",
      concepts: [3, 5],
      pre: [EXPAND, "m2-02-01-c3"],
      prompt:
        "$x^2$의 계수가 $1$인 이차식 $g(x)$에 대하여 $f(x)$를 $g(x)$로 나누었을 때의 나머지는 $@$이고, $xf(x)$를 $g(x)$로 나누었을 때의 나머지는 $@$이다. $x^2f(x)$를 $g(x)$로 나누었을 때의 나머지를 구하시오.",
      args: [
        [2, 1, -1, 3],
        [1, -2, 3, -1],
        [3, 4, 1, 2],
        [-1, 3, 2, -4],
        [2, -3, -2, 5],
      ],
      make(a, b, g1, g0) {
        const R = C(a, b);
        const G = C(1, g1, g0);
        const S = rest(R.times(X), G);
        const T = rest(S.times(X), G);
        const c = S.at("x", 1).n;
        return {
          branch: sign(a, "첫 나머지의 일차항의 계수"),
          slots: [R.tex, S.tex],
          answer: `$${T.tex}$`,
          steps: [
            `$xf(x)$를 $g(x)$로 나누었을 때의 나머지는 $x(${R.tex})=${R.times(X).tex}$를 $g(x)$로 나누었을 때의 나머지와 같다. $g(x)$의 $x^2$의 계수가 $1$이므로 이때의 몫은 $${a}$이고, $${R.times(X).tex}=${cf(a)}g(x)${tail(S)}$이다.`,
            `이 식을 정리하면 ${a === 1 ? "" : `$${cf(a)}g(x)=${R.times(X).minus(S).tex}$이므로 `}$g(x)=${G.tex}$이다.`,
            `같은 방법으로 $x^2f(x)$를 $g(x)$로 나누었을 때의 나머지는 $x(${S.tex})=${S.times(X).tex}$를 $g(x)$로 나누었을 때의 나머지와 같다. $${S.times(X).tex}=${cf(c)}(${G.tex})${tail(T)}$이므로 구하는 나머지는 $${T.tex}$이다.`,
          ],
        };
      },
      check([R, S]) {
        const a = coef(E(R), "x", 1);
        // a·(x²+px+q)=x·R-S에서 p, q를 정한다.
        const eqs = identity(
          minus(
            minus(times(E("x"), E(R)), E(S)),
            plus(times(a, E("x^2")), plus(times(a, E("px")), times(a, E("q")))),
          ),
        );
        const [p, q] = ints(eqs, ["p", "q"]);
        const g = poly([1, p, q]);
        return res(divide(times(E("x"), E(S)), g)[1], eq("g(x)", g));
      },
    }),
    spec({
      key: "every-quadratic-that-divides",
      format: "서술형",
      difficulty: "심화상",
      title: "사차식을 나누어떨어지게 하는 모든 이차식",
      ability: "reasoning",
      plan: "몫까지 문자로 놓고 계수를 비교하여 일차항이 없는 경우와 있는 경우로 나눈다.",
      why: "몫도 모르는 채로 계수의 조건을 세우고 모든 경우를 빠짐없이 나누어 증명해야 한다.",
      concepts: [3, 5],
      pre: [ZERO, "m3-01-01-c1", DIVISORS],
      prompt:
        "다항식 $@$이 $x^2+ax+b$로 나누어떨어지도록 하는 정수 $a$, $b$의 순서쌍 $(a, b)$를 모두 구하고, 그 과정을 서술하시오.",
      args: [
        [-5, 4],
        [1, 1],
        [5, 6],
        [-8, 16],
        [0, 4],
      ],
      make(u, v) {
        const F = C(1, 0, u, 0, v);
        const ds = Array.from({ length: 2 * v + 1 }, (_, i) => i - v).filter(
          (e) => e && v % e === 0,
        );
        const zero = ds.filter((b) => b + v / b === u);
        const w = Math.round(Math.sqrt(v));
        const square = w * w === v;
        const cases = square
          ? [w, -w].map((b) => {
              const sq = 2 * b - u;
              const a = Math.round(Math.sqrt(Math.abs(sq)));
              const as = sq > 0 && a * a === sq ? [a, -a] : [];
              return { b, sq, as };
            })
          : [];
        const pairs = [
          ...zero.map((b) => [0, b]),
          ...cases.flatMap(({ b, as }) => as.map((a) => [a, b])),
        ];
        const text = pairs.map(([a, b]) => `$${pt(a, b)}$`).join(", ");
        const sums = [...new Set(ds.map((b) => b + v / b))].sort(
          (a, b) => a - b,
        );
        const caseText = ({ b, sq, as }: (typeof cases)[number]) =>
          `$b=${b}$이면 $a^2=${sq}$이므로 ` +
          (as.length
            ? `$a=${as[0]}$ 또는 $a=${as[1]}$이`
            : sq === 0
              ? `$a=0$이 되어 이 경우에 맞지 않`
              : `이를 만족시키는 정수 $a$는 없`);
        const ends = (c: (typeof cases)[number], last: boolean) =>
          !c.as.length && c.sq === 0
            ? last
              ? "는다"
              : "고"
            : last
              ? "다"
              : "고";
        return {
          branch: zero.length
            ? cases.length
              ? "두 경우에 모두 있음"
              : "일차항이 없는 경우에만 있음"
            : "일차항이 있는 경우에만 있음",
          slots: [F.tex],
          answer: text,
          steps: [
            [
              `몫은 $x^2$의 계수가 $1$인 이차식이고, $x^3$의 계수가 $0$이므로 $${F.tex}=(x^2+ax+b)(x^2-ax+d)$로 놓을 수 있다.`,
              `몫을 이차식으로 놓고 삼차항의 계수를 비교하였다.`,
              `나눗셈을 직접 하여 나머지가 $0$일 조건을 세워도 된다.`,
              `몫의 일차항의 계수를 나누는 식과 같게 놓았다.`,
            ],
            [
              `다른 항의 계수를 비교하면 $-a^2+b+d=${u}$, $a(d-b)=0$, $bd=${v}$이다. 따라서 $a=0$ 또는 $b=d$이다.`,
              `세 계수 가운데 둘을 바르게 비교하였다.`,
              `상수항의 약수로 $b$의 값을 먼저 나누어도 된다.`,
              `$a(d-b)=0$에서 한 경우만 생각하였다.`,
            ],
            [
              `$a=0$이면 $b+d=${u}$, $bd=${v}$이다. 곱이 $${v}$인 두 정수의 합은 ${list(sums)}이므로 ` +
                (zero.length
                  ? `이를 만족시키는 $b$의 값은 ${list(zero)}이다.`
                  : `이를 만족시키는 정수 $b$, $d$는 없다.`),
              `일차항이 없는 경우의 두 조건을 세웠다.`,
              `합과 곱이 주어진 두 수를 이차방정식으로 구하여도 된다.`,
              `이 경우를 살피지 않았다.`,
            ],
            [
              `$a$가 $0$이 아니면 $b=d$이므로 $b^2=${v}$, $a^2=2b${sgn(-u)}$이다. ` +
                (square
                  ? `${caseText(cases[0])}${ends(cases[0], false)}, ${caseText(cases[1])}${ends(cases[1], true)}.`
                  : `제곱하여 $${v}$가 되는 정수 $b$는 없으므로 이 경우에는 해가 없다.`),
              `$b$의 값을 구하는 식을 세웠다.`,
              `$(x^2+b)^2-a^2x^2$과 견주어도 된다.`,
              `$b$가 음수인 경우를 빠뜨렸다.`,
            ],
            `따라서 구하는 순서쌍 $(a, b)$는 ${text}이다.`,
          ],
        };
      },
      check([F]) {
        const f = E(F);
        const [u, v] = [int(coef(f, "x", 2)), int(coef(f, "x", 0))];
        need(same(f, poly([1, 0, u, 0, v])) && v !== 0);
        const pairs = range(-Math.abs(v), Math.abs(v)).flatMap((b) =>
          b && v % b === 0
            ? range(-30, 30).flatMap((a) =>
                isNil(minus(f, times(poly([1, a, b]), poly([1, -a, v / b]))))
                  ? [[a, b]]
                  : [],
              )
            : [],
        );
        need(pairs.length > 0);
        return res(
          pairs.map(([a, b]) => `$(${a}, ${b})$`).join(", "),
          times(E("x^2+ax+b"), E("x^2-ax+d")),
          [eq("-a^2+b+d", u), eq("bd", v)],
          [eq("b+d", u), ...pairs.filter(([a]) => !a).map(([, b]) => b)],
          [eq("b^2", v), eq("a^2", plus(E("2b"), n(-u)))],
        );
      },
    }),
    spec({
      key: "a-prime-above-the-common-remainder",
      format: "서술형",
      difficulty: "심화상",
      title: "같은 나머지보다 소수만큼 큰 함숫값",
      ability: "reasoning",
      plan: "공통인 나머지를 뺀 식을 인수의 곱으로 쓰고 소수의 약수로 정수를 가려낸다.",
      why: "세 인수와 소수의 약수를 이어 필요한 조건을 찾고 실제로 되는 식까지 만들어야 한다.",
      concepts: [2, 5],
      pre: ["m1-01-01-c1", DIVISORS],
      prompt:
        "계수가 모두 정수인 다항식 $f(x)$를 $@$, $@$, $@$로 나누었을 때의 나머지가 모두 $@$이다. $f(n)=@$를 만족시키는 정수 $n$으로 가능한 값을 모두 구하고, 그 과정을 서술하시오.",
      args: [
        [1, 3, 7, 2, 5],
        [-2, 0, 2, 1, 3],
        [2, 4, 10, -3, 7],
        [0, 1, 3, 5, 2],
        [-2, 0, 10, 6, 11],
      ],
      make(a, b, c, K, q) {
        const rs = [a, b, c];
        const pairs = rs.flatMap((r) =>
          rs.includes(r + 2) ? [[r, r + 2]] : [],
        );
        const ns = pairs.map(([r]) => r + 1);
        /** 차가 1인 두 수를 뺀 나머지 하나 */
        const third = (v: number) =>
          rs.filter((r) => r !== v - 1 && r !== v + 1)[0];
        const N = V("n");
        const prod = rs.map((r) => (r ? `(${N.minus(r).tex})` : "n"));
        const line = [...prod].sort((x, y) => x.length - y.length).join("");
        return {
          branch: ns.length > 1 ? "가능한 값이 둘" : "가능한 값이 하나",
          slots: [...rs.map(L), K, K + q],
          answer: ns.map((v) => `$${v}$`).join(", "),
          steps: [
            [
              `$f(x)${sgn(-K)}$는 서로 다른 세 일차식 $${L(a)}$, $${L(b)}$, $${L(c)}$를 인수로 갖는다. 이 일차식의 $x$의 계수가 모두 $1$이므로 몫 $Q(x)$의 계수도 정수이고, $f(x)${sgn(-K)}=${chain(rs)}Q(x)$이다.`,
              `공통인 나머지를 뺀 식을 세 일차식의 곱으로 나타내었다.`,
              `일차식으로 차례로 나누어 몫의 계수가 정수임을 보여도 된다.`,
              `몫의 계수가 정수임을 밝히지 않았다.`,
            ],
            [
              `$f(n)=${K + q}$이면 $${line}Q(n)=${q}$이다. $${q}$는 소수이므로 서로 다른 세 정수 ${rs.map((r) => `$${N.minus(r).tex}$`).join(", ")}는 $1$, $-1$, $${q}$, $${-q}$ 가운데 셋이다.`,
              `세 정수가 모두 소수의 약수임을 알았다.`,
              `소인수분해가 하나뿐임을 이용하여 설명해도 된다.`,
              `음수인 약수를 생각하지 않았다.`,
            ],
            [
              `$${q}$와 $${-q}$가 함께 있으면 곱이 $${q * q}$의 배수가 되므로 $1$과 $-1$은 반드시 있다. 따라서 $n$은 ${list(rs)} 가운데 차가 $2$인 두 수의 가운데 수이다.`,
              `두 정수가 $1$과 $-1$이어야 함을 알았다.`,
              `약수를 하나씩 넣어 가능한 경우를 살펴도 된다.`,
              `$${q}$와 $${-q}$가 함께 있는 경우를 빼지 않았다.`,
            ],
            [
              `${pairs.map(([r, s]) => `차가 $2$인 두 수 $${r}$, $${s}$에서 $n=${r + 1}$이고, 이때 남은 한 정수 $${N.minus(third(r + 1)).tex}$의 값은 $${r + 1 - third(r + 1)}$로 $${q}$의 약수이다.`).join(" ")}`,
              `차가 $2$인 두 수에서 $n$의 값을 구하였다.`,
              `$n$의 값을 세 식에 대입하여 확인하여도 된다.`,
              `남은 정수가 약수인지 확인하지 않았다.`,
            ],
            `거꾸로 $Q(x)$를 $1$ 또는 $-1$로 놓으면 이 값에서 $f(n)=${K + q}$가 되는 다항식을 얻는다. 따라서 가능한 $n$의 값은 ${list(ns)}이다.`,
          ],
        };
      },
      check([a, b, c, K, W]) {
        const rs = [a, b, c].map(root);
        const q = int(W) - int(K);
        need(q > 1 && range(2, q - 1).every((v) => q % v !== 0), "소수가 아님");
        const ns = range(-60, 60).filter((v) => {
          const m = rs.reduce((s, r) => s * (v - r), 1);
          return m !== 0 && q % m === 0;
        });
        need(ns.length > 0);
        return res(
          ns.map((v) => `$${v}$`).join(", "),
          times(zeros(rs), E("Q(x)")),
          eq(
            `${[...rs]
              .map((r) => (r ? `(n${r > 0 ? "-" : "+"}${Math.abs(r)})` : "n"))
              .sort((x, y) => x.length - y.length)
              .join("")}Q(n)`,
            q,
          ),
          [1, -1],
          ns.map((v) => eq("n", v)),
        );
      },
    }),
  ],
};
