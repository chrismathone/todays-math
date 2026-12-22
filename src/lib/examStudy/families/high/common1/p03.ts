/** HC10103 곱셈공식 */
import {
  E,
  coef,
  degree,
  eq,
  int,
  minus,
  n,
  need,
  only,
  plus,
  power,
  product,
  put,
  range,
  rat,
  res,
  same,
  scale,
  solve,
  total,
  val,
  x,
} from "../check";
import { P, p, sgn, wrap } from "../mp";
import { spec, type HighLessonSpecs, type Wrong } from "../spec";
import { list, near, pt } from "./kit";

const EXPAND = "m2-01-08-c1";
const VALUE = "m2-01-08-c3";
const MINUS = "m2-01-07-c3";
const SUMS = "m2-01-07-c2";
const SQUARE = "m3-02-01-c3";
const SQUARE_GAP = "m3-02-01-c5";
const DIVISORS = "m1-01-02-c5";
const PRIME = "m1-01-01-c1";
const FACTOR = "m3-02-02-c2";
const BY_FACTOR = "m3-03-01-c5";
const X = P.v("x");
const isCube = (v: number) => {
  const r = Math.round(Math.cbrt(v));
  return r ** 3 === v;
};
const divisors = (v: number) =>
  Array.from({ length: Math.abs(v) }, (_, i) => i + 1).filter(
    (d) => v % d === 0,
  );
/** 곱이 m인 세 정수 u≤v≤w */
const triplesOf = (m: number): number[][] => {
  const all = divisors(m).flatMap((d) => [d, -d]);
  return all
    .flatMap((u) =>
      all.flatMap((v) => {
        const w = m / (u * v);
        return Number.isInteger(w) && u <= v && v <= w ? [[u, v, w]] : [];
      }),
    )
    .sort((a, b) => a[0] - b[0] || a[1] - b[1]);
};
const primes = (limit: number) =>
  range(2, limit).filter((v) => range(2, v - 1).every((d) => v % d));
/** 세 항 각각 */
const partsOf = (t: string): [P, P, P] => {
  const f = p(t);
  const a = X.times(f.at("x", 1));
  const b = P.v("y").times(f.at("y", 1));
  return [a, b, f.at("x", 0).at("y", 0)];
};

export const p03: HighLessonSpecs = {
  lesson: "HC10103",
  specs: [
    /* ── 기본 ── */
    spec({
      key: "square-of-three-terms",
      format: "객관식",
      difficulty: "기본",
      title: "세 항의 합의 제곱",
      ability: "calculation",
      plan: "세 항의 제곱과 두 항씩 곱한 것의 두 배를 차례로 쓴다.",
      why: "부호를 포함한 세 항을 공식에 그대로 넣으면 된다.",
      concepts: [1],
      pre: [SQUARE],
      prompt: "$(@)^2$을 전개한 식은?",
      args: [["2x-y+3"], ["x+3y-2"], ["x-2y-1"], ["3x+y+2"], ["x-4y+5"]],
      make(t) {
        const [a, b, c] = partsOf(t);
        const squares = a.times(a).plus(b.times(b)).plus(c.times(c));
        const [ab, bc, ca] = [a.times(b), b.times(c), c.times(a)];
        const cross = ab.plus(bc).plus(ca).times(2);
        const f = squares.plus(cross);
        const minusCount = [b, c].filter((s) => s.tex.startsWith("-")).length;
        return {
          branch: `빼는 항이 ${["없음", "하나", "둘"][minusCount]}`,
          slots: [t],
          answer: `$${f.tex}$`,
          steps: [
            `세 항 $${a.tex}$, $${b.tex}$, $${c.tex}$의 합의 제곱으로 본다. 세 항의 제곱의 합은 $${squares.tex}$이고, 두 항씩 곱한 것의 합의 두 배는 $${cross.tex}$이다.`,
            `두 식을 더하면 $(${t})^2=${f.tex}$이다.`,
          ],
          wrong: [
            [squares.tex, "두 항씩 곱한 것의 두 배를 빠뜨렸다."],
            [squares.plus(ab.plus(bc).plus(ca)).tex, "두 배를 하지 않았다."],
            [
              f.minus(bc.times(4)).tex,
              "둘째 항과 셋째 항을 곱할 때 부호를 바꾸었다.",
            ],
            [
              f.minus(ab.times(4)).tex,
              "첫째 항과 둘째 항을 곱할 때 부호를 바꾸었다.",
            ],
          ],
        };
      },
      check([t]) {
        const f = power(E(t), 2);
        return res(f, f);
      },
    }),
    spec({
      key: "gap-of-conjugate-cubes",
      format: "객관식",
      difficulty: "기본",
      title: "합의 세제곱에서 차의 세제곱을 빼기",
      ability: "calculation",
      plan: "두 세제곱을 공식으로 전개하고 같은 항을 지운다.",
      why: "두 공식을 차례로 적용하고 부호에 주의하여 빼면 된다.",
      concepts: [2],
      pre: [EXPAND, MINUS],
      prompt: "$(@)^3-(@)^3$을 전개하여 정리한 식은?",
      args: [
        ["x+2", "x-2"],
        ["2x+1", "2x-1"],
        ["x+3", "x-3"],
        ["3x+1", "3x-1"],
        ["2x+3", "2x-3"],
      ],
      make(s, t) {
        const [u, v] = [p(s).pow(3), p(t).pow(3)];
        const f = u.minus(v);
        const a = X.times(p(s).at("x", 1));
        const b = p(s).at("x", 0);
        return {
          branch: a.eq(X) ? "일차항의 계수가 1" : "일차항의 계수가 1이 아님",
          slots: [s, t],
          answer: `$${f.tex}$`,
          steps: [
            `곱셈공식으로 전개하면 $(${s})^3=${u.tex}$이고, $(${t})^3=${v.tex}$이다.`,
            `앞의 식에서 뒤의 식을 빼면 $${f.tex}$이다.`,
          ],
          wrong: [
            [
              b.pow(3).times(2).tex,
              "세제곱을 항마다 하고 가운데 항을 쓰지 않았다.",
            ],
            [u.plus(v).tex, "두 식을 빼지 않고 더했다."],
            [
              a.times(a).times(b).times(2).plus(b.pow(3).times(2)).tex,
              "가운데 항에 곱하는 $3$을 빠뜨렸다.",
            ],
            [a.times(a).times(b).times(6).tex, "상수항도 없어진다고 보았다."],
            [f.times(-1).tex, "빼는 차례를 바꾸었다."],
          ],
        };
      },
      check([s, t]) {
        const [u, v] = [power(E(s), 3), power(E(t), 3)];
        return res(minus(u, v), u, v);
      },
    }),
    spec({
      key: "two-cube-products",
      format: "단답형",
      difficulty: "기본",
      title: "세제곱의 합과 차가 되는 두 곱",
      ability: "understanding",
      plan: "두 곱이 각각 세제곱의 합 또는 차가 됨을 알아보고 뺀다.",
      why: "전개하지 않고 식의 꼴에서 공식을 알아보면 두 항만 남는다.",
      concepts: [3],
      pre: [EXPAND, MINUS],
      prompt: "$(@)(@)-(@)(@)$를 곱셈공식을 이용하여 정리하시오.",
      args: [
        ["x+3", "x^2-3x+9", "x-2", "x^2+2x+4"],
        ["2x+1", "4x^2-2x+1", "x+3", "x^2-3x+9"],
        ["3x-1", "9x^2+3x+1", "2x-1", "4x^2+2x+1"],
        ["x-4", "x^2+4x+16", "2x+1", "4x^2-2x+1"],
        ["2x-3", "4x^2+6x+9", "x+2", "x^2-2x+4"],
      ],
      make(a, b, c, d) {
        const [u, v] = [p(a).times(p(b)), p(c).times(p(d))];
        const f = u.minus(v);
        const say = (s: string) => {
          const [l, r] = [X.times(p(s).at("x", 1)), p(s).at("x", 0).n];
          const cube = l.eq(X) ? "x^3" : `(${l.tex})^3`;
          return `${cube}${r > 0 ? "+" : "-"}${Math.abs(r)}^3`;
        };
        return {
          branch: f.deg() ? "문자가 남음" : "문자가 없어짐",
          slots: [a, b, c, d],
          answer: `$${f.tex}$`,
          steps: [
            `공식을 적용하면 $(${a})(${b})=${say(a)}=${u.tex}$이고, $(${c})(${d})=${say(c)}=${v.tex}$이다.`,
            `앞의 식에서 뒤의 식을 빼면 $${f.tex}$이다.`,
          ],
        };
      },
      check([a, b, c, d]) {
        const [u, v] = [product(E(a), E(b)), product(E(c), E(d))];
        return res(minus(u, v), u, v);
      },
    }),
    spec({
      key: "three-linear-product",
      format: "단답형",
      difficulty: "기본",
      title: "세 일차식의 곱의 공식",
      ability: "calculation",
      plan: "세 상수의 합, 두 개씩의 곱의 합, 세 수의 곱을 구한다.",
      why: "공식의 세 계수를 차례로 계산하면 되는 직접 적용이다.",
      concepts: [6],
      pre: [EXPAND, "m3-02-01-c6"],
      prompt: "$(@)(@)(@)$를 전개하시오.",
      args: [
        [1, -2, 5],
        [-1, -3, 4],
        [2, 3, -4],
        [-2, -5, 1],
        [3, 4, -1],
      ],
      make(a, b, c) {
        const f = X.plus(a).times(X.plus(b)).times(X.plus(c));
        const [s, e, m] = [a + b + c, a * b + b * c + c * a, a * b * c];
        return {
          branch:
            [a, b, c].filter((v) => v < 0).length > 1
              ? "음수가 둘"
              : "음수가 하나",
          slots: [a, b, c].map((v) => X.plus(v).tex),
          answer: `$${f.tex}$`,
          steps: [
            `세 상수항의 합은 $${a}+${wrap(b)}+${wrap(c)}=${s}$, 두 개씩 곱한 것의 합은 $${a}\\times ${wrap(b)}+${wrap(b)}\\times ${wrap(c)}+${wrap(c)}\\times ${wrap(a)}=${e}$, 세 수의 곱은 $${a}\\times ${wrap(b)}\\times ${wrap(c)}=${m}$이다.`,
            `이 값이 차례로 $x^2$의 계수, $x$의 계수, 상수항이 되므로 전개한 식은 $${f.tex}$이다.`,
          ],
        };
      },
      check([a, b, c]) {
        const f = product(E(a), E(b), E(c));
        return res(f, coef(f, "x", 2), coef(f, "x", 1), coef(f, "x", 0));
      },
    }),
    spec({
      key: "volume-of-cut-cube",
      format: "서술형",
      difficulty: "기본",
      title: "정육면체에서 정육면체를 잘라 낸 부피",
      ability: "problem_solving",
      plan: "두 정육면체의 부피를 세제곱 공식으로 전개하여 뺀다.",
      why: "부피를 세제곱으로 나타내고 공식을 두 번 적용하면 된다.",
      concepts: [2],
      pre: [EXPAND, MINUS],
      prompt:
        "한 모서리의 길이가 $@$인 정육면체에서 한 모서리의 길이가 $@$인 정육면체를 잘라 내었다. 남은 입체의 부피를 곱셈공식을 이용하여 $x$에 대한 다항식으로 나타내고, 그 과정을 서술하시오. (단, 두 모서리의 길이는 모두 양수이다.)",
      args: [
        ["x+2", "x-1"],
        ["x+3", "x-2"],
        ["x+1", "x-1"],
        ["2x+1", "x"],
        ["x+4", "x+1"],
      ],
      make(s, t) {
        const [u, v] = [p(s).pow(3), p(t).pow(3)];
        const f = u.minus(v);
        return {
          branch: f.deg() === 3 ? "삼차식이 남음" : "이차식이 남음",
          slots: [s, t],
          answer: `$${f.tex}$`,
          steps: [
            `남은 입체의 부피는 큰 정육면체의 부피에서 작은 정육면체의 부피를 뺀 것이다.`,
            [
              `큰 정육면체의 부피는 $(${s})^3=${u.tex}$이다.`,
              `큰 정육면체의 부피를 세제곱으로 나타내었다.`,
              `$(${s})^2$을 먼저 전개한 뒤 한 번 더 곱해도 된다.`,
              `가운데 두 항에 $3$을 곱하지 않았다.`,
            ],
            [
              `작은 정육면체의 부피는 $${t === "x" ? "x^3" : `(${t})^3=${v.tex}`}$이다.`,
              `작은 정육면체의 부피를 세제곱으로 나타내었다.`,
              `$(${t})^2$을 먼저 구한 뒤 한 번 더 곱해도 된다.`,
              `상수항의 부호를 잘못 정하였다.`,
            ],
            [
              `두 부피의 차는 $${u.tex}-${v.par}=${f.tex}$이다.`,
              `두 부피의 차를 세웠다.`,
              `두 세제곱의 차를 $a^3-b^3=(a-b)(a^2+ab+b^2)$으로 고쳐 계산해도 된다.`,
              `뒤의 식의 첫째 항의 부호만 바꾸었다.`,
            ],
            `따라서 남은 입체의 부피는 $${f.tex}$이다.`,
          ],
        };
      },
      check([s, t]) {
        const [u, v] = [power(E(s), 3), power(E(t), 3)];
        const f = minus(u, v);
        return res(f, u, v, f);
      },
    }),
    spec({
      key: "square-by-one-letter",
      format: "서술형",
      difficulty: "기본",
      title: "두 항을 한 문자로 놓은 제곱의 전개",
      ability: "understanding",
      plan: "앞의 두 항을 한 문자로 놓아 두 항의 제곱으로 만들고 되돌린다.",
      why: "이미 아는 두 항의 제곱을 두 번 쓰고 되돌려 놓는 기본 과정이다.",
      concepts: [1, 5],
      pre: [SQUARE, "m3-02-03-c2"],
      prompt:
        "$(@)^2$을 앞의 두 항의 합 $@$를 한 문자 $t$로 놓고 전개하시오. 또 그 과정을 서술하시오.",
      args: [
        ["x+y-4", "x+y"],
        ["2x+y+1", "2x+y"],
        ["x-3y+2", "x-3y"],
        ["x+2y-5", "x+2y"],
        ["3x-y-1", "3x-y"],
      ],
      make(s, u) {
        const c = p(s).minus(p(u)).n;
        const t = P.v("t");
        const inT = t.plus(c).pow(2);
        const sq = p(u).pow(2);
        const f = p(s).pow(2);
        return {
          branch: c > 0 ? "셋째 항이 양수" : "셋째 항이 음수",
          slots: [s, u],
          answer: `$${f.tex}$`,
          steps: [
            `$t=${u}$로 놓으면 주어진 식은 $(t${sgn(c)})^2$이다.`,
            [
              `이를 전개하면 $(t${sgn(c)})^2=${inT.tex}$이다.`,
              `한 문자로 놓은 식을 바르게 세웠다.`,
              `뒤의 두 항을 한 문자로 놓고 시작해도 된다.`,
              `$t$의 계수에 $2$를 곱하지 않았다.`,
            ],
            [
              `$t^2=(${u})^2=${sq.tex}$이다.`,
              `$t^2$을 두 항의 제곱으로 되돌렸다.`,
              `$(${u})(${u})$를 분배법칙으로 전개해도 된다.`,
              `두 항을 곱한 것의 두 배를 빠뜨렸다.`,
            ],
            [
              `$${inT.at("t", 1).times(t).tex}=${inT.at("t", 1).times(p(u)).tex}$이므로 전개한 식은 $${f.tex}$이다.`,
              `$t$의 항을 $x$, $y$의 식으로 되돌렸다.`,
              `세 항의 합의 제곱의 공식으로 얻은 결과와 견주어 확인해도 된다.`,
              `$t$를 되돌릴 때 앞의 항에만 계수를 곱하였다.`,
            ],
            `따라서 $(${s})^2=${f.tex}$이다.`,
          ],
        };
      },
      check([s, u]) {
        const c = minus(E(s), E(u));
        const f = power(E(s), 2);
        return res(f, power(plus(E("t"), c), 2), power(E(u), 2), [
          scale(product(c, E(u)), 2),
          f,
        ]);
      },
    }),
    /* ── 응용 ── */
    spec({
      key: "common-part-coefficients",
      format: "객관식",
      difficulty: "응용",
      title: "공통부분을 치환한 전개의 계수",
      ability: "understanding",
      plan: "두 이차식의 공통부분을 한 문자로 놓아 이차식으로 전개한 뒤 되돌린다.",
      why: "공통부분을 찾아 치환하고, 되돌린 식에서 필요한 계수를 다시 읽어야 한다.",
      concepts: [5],
      pre: ["m3-02-03-c2", SQUARE],
      prompt:
        "$(@)(@)$를 전개한 식이 $x^4+ax^3+bx^2+cx+d$일 때, $a+b+c$의 값은? (단, $a$, $b$, $c$, $d$는 상수이다.)",
      args: [
        [3, 2, -5],
        [-2, 4, -1],
        [1, -6, 3],
        [-4, 1, 7],
        [5, -2, -4],
      ],
      make(k, u, v) {
        const T = P.coef([1, k, 0]);
        const f = T.plus(u).times(T.plus(v));
        const t = P.v("t");
        const [a, b, c, d] = [3, 2, 1, 0].map((e) => f.at("x", e).n);
        const r = a + b + c;
        const sum = t.times(u + v);
        return {
          branch: u + v > 0 ? "두 상수의 합이 양수" : "두 상수의 합이 음수",
          slots: [T.plus(u).tex, T.plus(v).tex],
          answer: `$${r}$`,
          steps: [
            `두 식에 함께 있는 $${T.tex}$를 $t$로 놓으면 $(t${sgn(u)})(t${sgn(v)})=t^2${sum.tex.startsWith("-") ? "" : "+"}${sum.tex}${sgn(d)}$이다.`,
            `$t$를 되돌리면 $t^2=${T.pow(2).tex}$이므로 전개한 식은 $${f.tex}$이다.`,
            `$a=${a}$, $b=${b}$, $c=${c}$이므로 $a+b+c=${r}$이다.`,
          ],
          wrong: [
            [r + d, "상수항까지 더했다."],
            [r - k * (u + v), "$t$의 항을 되돌릴 때 $x$의 항을 빠뜨렸다."],
            [r - k * k, "$t^2$을 되돌릴 때 $x^2$의 항을 빠뜨렸다."],
            [r - 2 * k, "$t^2$을 되돌릴 때 $x^3$의 항을 빠뜨렸다."],
            ...near(r, "계수를 더할 때 부호를 잘못 읽었다."),
          ],
        };
      },
      check([u, v]) {
        const f = product(E(u), E(v));
        const [a, b, c] = [3, 2, 1].map((e) => int(coef(f, "x", e)));
        return res(a + b + c, f, eq("a", a), eq("b", b), eq("c", c));
      },
    }),
    spec({
      key: "cube-fraction-of-numbers",
      format: "객관식",
      difficulty: "응용",
      title: "곱셈공식으로 간단히 하는 수의 계산",
      ability: "problem_solving",
      plan: "큰 수를 문자로 놓아 분자가 세제곱의 합이나 차임을 찾는다.",
      why: "수의 계산을 문자의 식으로 바꾸고, 분모가 공식의 한 인수임을 알아보아야 한다.",
      concepts: [3],
      pre: ["m3-02-03-c3", FACTOR],
      prompt: "$\\dfrac{@^3@}{@\\times @+@}$의 값은?",
      args: [
        [57, 3],
        [121, -1],
        [85, 5],
        [204, -4],
        [68, 2],
      ],
      make(N, a) {
        const r = N + a;
        const A = Math.abs(a);
        const [s, t] = a > 0 ? ["+", "-"] : ["-", "+"];
        return {
          branch: a > 0 ? "세제곱의 합" : "세제곱의 차",
          slots: [N, sgn(a ** 3), N, N - a, a * a],
          answer: `$${r}$`,
          steps: [
            `$${N}=x$로 놓으면 $${N - a}=x${sgn(-a)}$이므로 분모는 $x(x${sgn(-a)})+${a * a}=x^2${t}${A === 1 ? "" : A}x+${a * a}$이다.`,
            `분자는 $x^3${s}${A}^3=(x${s}${A})(x^2${t}${A === 1 ? "" : A}x+${a * a})$이다. 분모는 $0$이 아니므로 약분하면 주어진 식의 값은 $x${s}${A}=${r}$이다.`,
          ],
          wrong: [
            [N - a, "약분하고 남은 인수의 부호를 반대로 썼다."],
            [N, "작은 세제곱을 무시했다."],
            [N + a * a, "남은 인수의 상수항을 제곱으로 보았다."],
            [N * (N + a), "분모의 앞부분만 약분했다."],
            [A, "큰 수가 모두 약분된다고 보았다."],
            ...near(r, "수를 되돌릴 때 잘못 계산했다."),
          ],
        };
      },
      check([N, c, M, k, s]) {
        const [a, b] = [int(N) ** 3 + int(c), int(M) * int(k) + int(s)];
        // 약분을 쓰지 않고 정수의 나눗셈으로 확인한다.
        need(a % b === 0);
        return res(a / b, E(`x^2+(${int(k) - int(N)})x+${s}`), a / b);
      },
    }),
    spec({
      key: "cube-times-linear",
      format: "단답형",
      difficulty: "응용",
      title: "세제곱과 일차식의 곱에서 상수 정하기",
      ability: "reasoning",
      plan: "세제곱을 공식으로 쓰고 삼차항의 계수에서 상수를 정한다.",
      why: "공식을 쓴 뒤 한 계수에서 미지수를 구하여 다른 항에 이어 써야 한다.",
      concepts: [2],
      pre: [EXPAND, "m2-02-01-c3"],
      prompt:
        "상수 $a$에 대하여 $(x+a)^3(@)$를 전개한 식에서 $x^3$의 계수가 $@$일 때, 이 식의 상수항을 구하시오.",
      args: [
        [2, -1],
        [-3, 4],
        [4, 2],
        [1, -5],
        [-2, 3],
      ],
      make(a, k) {
        const c = 3 * a + k;
        const r = a ** 3 * k;
        return {
          branch: r > 0 ? "상수항이 양수" : "상수항이 음수",
          slots: [X.plus(k).tex, c],
          answer: `$${r}$`,
          steps: [
            `$(x+a)^3=x^3+3ax^2+3a^2x+a^3$이므로 $${X.plus(k).tex}$를 곱한 식에서 $x^3$의 계수는 $3a${sgn(k)}$이다.`,
            `$3a${sgn(k)}=${c}$에서 $a=${a}$이다. 상수항은 두 식의 상수항의 곱이므로 $a^3\\times ${wrap(k)}=${wrap(a)}^3\\times ${wrap(k)}=${r}$이다.`,
          ],
        };
      },
      check([u, c]) {
        const f = product(power(E("x+a"), 3), E(u));
        const [a] = solve([minus(coef(f, "x", 3), E(c))], ["a"]);
        return res(put(coef(f, "x", 0), "a", rat(a)), eq("a", a));
      },
    }),
    spec({
      key: "gap-of-three-term-squares",
      format: "단답형",
      difficulty: "응용",
      title: "세 항의 제곱의 차를 두 식의 곱으로 바꾸기",
      ability: "problem_solving",
      plan: "두 제곱의 차를 합과 차의 곱으로 고쳐 한 번만 전개한다.",
      why: "세 항의 제곱을 두 번 전개하는 대신 합과 차를 먼저 구하는 길을 골라야 한다.",
      concepts: [1, 5],
      pre: [SQUARE_GAP, SUMS],
      prompt: "$(@)^2-(@)^2$을 정리하시오.",
      args: [
        ["x+2y+3", "x-2y-3"],
        ["2x+y-1", "2x-y+1"],
        ["x+y+4", "x-y+4"],
        ["3x+y+2", "x+3y+2"],
        ["x-y+5", "x+y-5"],
      ],
      make(s, t) {
        const [u, v] = [p(s).plus(p(t)), p(s).minus(p(t))];
        const f = u.times(v);
        return {
          branch: u.par.startsWith("(") ? "합에 항이 여럿" : "합이 단항식",
          slots: [s, t],
          answer: `$${f.tex}$`,
          steps: [
            `$A^2-B^2=(A+B)(A-B)$를 이용한다. 두 식의 합은 $${u.tex}$이고, 앞의 식에서 뒤의 식을 뺀 것은 $${v.tex}$이다.`,
            `따라서 주어진 식은 $${u.par}${v.par.startsWith("(") ? v.par : `\\times ${v.tex}`}=${f.tex}$이다.`,
          ],
        };
      },
      check([s, t]) {
        return res(
          minus(power(E(s), 2), power(E(t), 2)),
          plus(E(s), E(t)),
          minus(E(s), E(t)),
        );
      },
    }),
    spec({
      key: "grown-cube-in-pieces",
      format: "서술형",
      difficulty: "응용",
      title: "늘어난 부피를 조각으로 설명하기",
      ability: "understanding",
      plan: "늘어난 부피를 전개하여 구하고 각 항을 면, 모서리, 꼭짓점의 조각에 대응시킨다.",
      why: "전개한 식의 계수를 도형의 조각과 연결하여 뜻을 설명해야 한다.",
      concepts: [6],
      pre: [EXPAND, "m3-02-01-c6"],
      prompt:
        "한 모서리의 길이가 $x$인 정육면체의 가로, 세로, 높이를 각각 $@$, $@$, $@$만큼 늘여 직육면체를 만들었다. 늘어난 부피를 $x$에 대한 다항식으로 나타내고, 이 식의 각 항이 어떤 조각들의 부피의 합인지 설명하시오. (단, $x>0$)",
      args: [
        [1, 2, 3],
        [2, 2, 5],
        [1, 4, 4],
        [3, 1, 6],
        [2, 3, 4],
      ],
      make(a, b, c) {
        const f = X.plus(a).times(X.plus(b)).times(X.plus(c));
        const g = f.minus(X.pow(3));
        const [s, e, m] = [a + b + c, a * b + b * c + c * a, a * b * c];
        const same2 = new Set([a, b, c]).size < 3;
        return {
          branch: same2
            ? "늘인 길이가 같은 것이 있음"
            : "늘인 길이가 모두 다름",
          slots: [a, b, c],
          answer: `$${g.tex}$`,
          steps: [
            `직육면체의 부피는 $(x+${a})(x+${b})(x+${c})=${f.tex}$이고, 처음 정육면체의 부피 $x^3$을 빼면 늘어난 부피는 $${g.tex}$이다.`,
            [
              `$x^2$의 항은 처음 정육면체의 면에 붙은 세 조각의 부피의 합이다. 밑넓이가 $x^2$이고 두께가 각각 $${a}$, $${b}$, $${c}$이므로 $(${a}+${b}+${c})x^2=${s}x^2$이다.`,
              `면에 붙은 조각 하나의 부피를 바르게 나타내었다.`,
              `전개한 식에서 $x$를 두 번 고른 곱이 세 가지임을 써서 설명해도 된다.`,
              `면에 붙은 조각이 여섯 개라고 보았다.`,
            ],
            [
              `$x$의 항은 모서리에 붙은 세 조각의 부피의 합이다. 길이가 $x$이고 늘인 두 길이로 이루어진 직사각형이 밑면이므로 $(${a}\\times ${b}+${b}\\times ${c}+${c}\\times ${a})x=${e}x$이다.`,
              `모서리에 붙은 조각 하나의 부피를 바르게 나타내었다.`,
              `전개한 식에서 $x$를 한 번 고른 곱이 세 가지임을 써서 설명해도 된다.`,
              `두 길이의 곱 대신 두 길이의 합을 썼다.`,
            ],
            [
              `상수항은 꼭짓점에 붙은 조각의 부피이고, 세 모서리의 길이가 $${a}$, $${b}$, $${c}$인 직육면체이므로 $${a}\\times ${b}\\times ${c}=${m}$이다.`,
              `꼭짓점에 붙은 조각의 세 모서리의 길이를 밝혔다.`,
              `전체 부피에서 다른 조각의 부피를 모두 빼어 구해도 된다.`,
              `꼭짓점에 붙은 조각을 빠뜨렸다.`,
            ],
            `이 일곱 조각과 처음 정육면체를 합하면 직육면체가 되므로 늘어난 부피는 $${g.tex}$이다.`,
          ],
        };
      },
      check([a, b, c]) {
        const f = product(...[a, b, c].map((v) => plus(x, E(v))), n(1));
        const g = minus(f, power(x, 3));
        const at = (e: number) => product(coef(g, "x", e), power(x, e));
        return res(g, at(2), at(1), at(0));
      },
    }),
    spec({
      key: "two-orders-of-formulas",
      format: "서술형",
      difficulty: "응용",
      title: "묶는 방법이 다른 두 전개",
      ability: "reasoning",
      plan: "세제곱의 합과 차로 묶는 방법과 제곱의 차로 묶는 방법을 견준다.",
      why: "네 인수를 묶는 방법에 따라 다른 공식을 골라 쓰고 결과가 같음을 확인해야 한다.",
      concepts: [3, 5],
      pre: [SQUARE_GAP, "m1-02-04-c3"],
      prompt:
        "$(@)(@)(@)(@)$를 서로 다른 두 가지 방법으로 묶어 전개하고, 두 결과가 같음을 확인하시오.",
      args: [
        [1, 2],
        [1, 3],
        [2, 1],
        [3, 1],
        [1, 1],
      ],
      make(m, k) {
        const a = X.times(m);
        const [u, v] = [a.minus(k), a.plus(k)];
        const [U, V] = [
          a
            .times(a)
            .plus(a.times(k))
            .plus(k * k),
          a
            .times(a)
            .minus(a.times(k))
            .plus(k * k),
        ];
        const f = u.times(v).times(U).times(V);
        const [cu, cv] = [u.times(U), v.times(V)];
        const [q, w] = [u.times(v), U.times(V)];
        return {
          branch: m > 1 ? "일차항의 계수가 1이 아님" : "일차항의 계수가 1",
          slots: [u.tex, v.tex, U.tex, V.tex],
          answer: `$${f.tex}$`,
          steps: [
            `곱하는 차례를 바꾸어도 결과가 같으므로 공식을 쓸 수 있도록 두 인수씩 묶는다.`,
            [
              `첫째 방법으로 일차식과 이차식을 묶으면 $(${u.tex})(${U.tex})=${cu.tex}$, $(${v.tex})(${V.tex})=${cv.tex}$이다.`,
              `두 묶음 가운데 하나에 세제곱의 공식을 바르게 적용하였다.`,
              `일차식의 각 항을 이차식에 분배하여 확인해도 된다.`,
              `일차식과 이차식의 부호가 맞지 않는 것끼리 묶었다.`,
            ],
            [
              `두 식을 곱하면 $(${cu.tex})(${cv.tex})=${f.tex}$이다.`,
              `합과 차의 곱의 꼴임을 밝혔다.`,
              `한 식을 문자로 놓고 전개해도 된다.`,
              `$x^3$의 제곱을 $x^9$으로 썼다.`,
            ],
            [
              `둘째 방법으로 일차식끼리, 이차식끼리 묶으면 $(${u.tex})(${v.tex})=${q.tex}$, $(${U.tex})(${V.tex})=${w.tex}$이고, 이 두 식의 곱도 $${f.tex}$이다.`,
              `두 묶음 가운데 하나를 바르게 전개하였다.`,
              `이차식의 곱에서 $${a.times(a).plus(k * k).tex}$를 한 문자로 놓아도 된다.`,
              `이차식끼리의 곱에서 $x^2$의 항을 빠뜨렸다.`,
            ],
            `따라서 두 방법으로 얻은 결과는 모두 $${f.tex}$으로 같다.`,
          ],
        };
      },
      check([u, v, U, V]) {
        const f = product(E(u), E(v), E(U), E(V));
        return res(f, [product(E(u), E(U)), product(E(v), E(V))], f, [
          product(E(u), E(v)),
          product(E(U), E(V)),
          f,
        ]);
      },
    }),
    /* ── 심화하 ── */
    spec({
      key: "natural-coefficients-of-square",
      format: "객관식",
      difficulty: "심화하",
      title: "두 항씩 곱한 계수로 되찾는 세 자연수",
      ability: "reasoning",
      plan: "세 계수를 모두 곱해 세 수의 곱을 구하고 하나씩 나누어 찾는다.",
      why: "세 계수가 세 미지수의 곱으로 얽혀 있어 모두 곱하는 방법으로 역추적해야 한다.",
      concepts: [1],
      pre: [SQUARE, DIVISORS, VALUE],
      prompt:
        "세 자연수 $a$, $b$, $c$에 대하여 $(ax+by+c)^2$을 전개한 식에서 $xy$의 계수가 $@$, $y$의 계수가 $@$, $x$의 계수가 $@$이다. 전개한 식의 상수항을 포함한 모든 계수의 합은?",
      args: [
        [2, 3, 5],
        [3, 1, 4],
        [1, 6, 2],
        [5, 2, 4],
        [3, 4, 7],
      ],
      make(a, b, c) {
        const [u, v, w] = [a * b, b * c, c * a];
        const s = a + b + c;
        return {
          branch: Math.min(a, b, c) === 1 ? "1이 있음" : "모두 1보다 큼",
          slots: [2 * u, 2 * v, 2 * w],
          answer: `$${s * s}$`,
          steps: [
            `세 항의 합의 제곱의 공식에서 $xy$, $y$, $x$의 계수는 차례로 $2ab$, $2bc$, $2ca$이므로 $ab=${u}$, $bc=${v}$, $ca=${w}$이다.`,
            `세 식을 변끼리 곱하면 $(abc)^2=${(a * b * c) ** 2}$이고, $abc$는 자연수이므로 $abc=${a * b * c}$이다. 이를 세 식으로 각각 나누면 $c=${c}$, $a=${a}$, $b=${b}$이다.`,
            `모든 계수의 합은 $x=1$, $y=1$을 대입한 값이므로 $(a+b+c)^2=${s}^2=${s * s}$이다.`,
          ],
          wrong: [
            [2 * (u + v + w), "세 항의 제곱의 계수를 더하지 않았다."],
            [a * a + b * b + c * c, "두 항씩 곱한 항의 계수를 더하지 않았다."],
            [s, "대입한 값을 제곱하지 않았다."],
            [
              a * a + b * b + c * c + u + v + w,
              "두 항씩 곱한 것을 두 배 하지 않았다.",
            ],
            ...near(s * s, "세 자연수를 잘못 구했다."),
          ],
        };
      },
      check([u, v, w]) {
        const [U, V, W] = [u, v, w].map(int);
        const good = range(1, 40).flatMap((a) =>
          range(1, 40).flatMap((b) => {
            const c = V / (2 * b);
            return 2 * a * b === U && Number.isInteger(c) && 2 * c * a === W
              ? [[a, b, c]]
              : [];
          }),
        );
        const [a, b, c] = only(good);
        const f = power(E(`${a}x+${b}y+${c}`), 2);
        return res(
          put(put(f, "x", 1), "y", 1),
          eq("a", a),
          eq("b", b),
          eq("c", c),
        );
      },
    }),
    spec({
      key: "numbers-from-gap-of-cubes",
      format: "객관식",
      difficulty: "심화하",
      title: "세제곱의 차로 두 자연수 되찾기",
      ability: "problem_solving",
      plan: "작은 수를 문자로 놓고 세제곱의 차를 이차방정식으로 바꾼다.",
      why: "말로 된 두 조건을 공식으로 옮겨 이차방정식을 세우고 자연수인 해만 골라야 한다.",
      concepts: [2],
      pre: [BY_FACTOR, MINUS],
      prompt:
        "두 자연수 가운데 큰 수는 작은 수보다 $@$만큼 크고, 큰 수의 세제곱은 작은 수의 세제곱보다 $@$만큼 크다. 두 자연수의 합은?",
      args: [
        [2, 5],
        [1, 8],
        [3, 4],
        [2, 9],
        [4, 3],
      ],
      make(k, a) {
        const b = a + k;
        const D = b ** 3 - a ** 3;
        const N = P.v("n");
        const quad = N.times(N)
          .plus(N.times(k))
          .minus(a * b);
        const gap = N.plus(k).pow(3).minus(N.pow(3));
        return {
          branch: k === 1 ? "이어지는 두 수" : "떨어진 두 수",
          slots: [k, D],
          answer: `$${a + b}$`,
          steps: [
            `작은 수를 $n$이라 하면 큰 수는 $n+${k}$이다. 곱셈공식으로 전개하면 $(n+${k})^3-n^3=${gap.tex}$이고, 이 값이 $${D}$이다.`,
            `정리하면 $${quad.tex}=0$, 곧 $(n-${a})(n+${b})=0$이다. $n$은 자연수이므로 $n=${a}$이다.`,
            `두 자연수는 $${a}$와 $${b}$이고, 그 합은 $${a + b}$이다.`,
          ],
          wrong: [
            [a, "작은 수만 답했다."],
            [b, "큰 수만 답했다."],
            [a * b, "두 수의 곱을 답했다."],
            [2 * a, "두 수가 같다고 보고 더했다."],
            [2 * b, "큰 수를 두 번 더했다."],
            ...near(a + b, "이차방정식의 해를 잘못 구했다."),
          ],
        };
      },
      check([k, D]) {
        const a = only(
          range(1, 200).filter((v) => (v + int(k)) ** 3 - v ** 3 === int(D)),
        );
        const gap = minus(power(plus(E("n"), E(k)), 3), power(E("n"), 3));
        return res(2 * a + int(k), gap, eq("n", a));
      },
    }),
    spec({
      key: "cube-from-inner-coefficients",
      format: "단답형",
      difficulty: "심화하",
      title: "가운데 두 계수로 되찾는 일차식의 세제곱",
      ability: "reasoning",
      plan: "가운데 두 계수를 곱해 두 상수의 곱을 먼저 정한다.",
      why: "두 조건을 각각 풀 수 없으므로 서로 곱해 두 상수의 곱의 세제곱을 만드는 방법을 찾아야 한다.",
      concepts: [2],
      pre: ["m2-01-05-c1", EXPAND],
      prompt:
        "두 정수 $a$, $b$에 대하여 $(ax+b)^3$을 전개한 식에서 $x^2$의 계수가 $@$, $x$의 계수가 $@$일 때, $x^3$의 계수와 상수항의 합을 구하시오.",
      args: [
        [2, 3],
        [3, -2],
        [-2, 5],
        [4, 1],
        [-3, -1],
      ],
      make(a, b) {
        const [u, v] = [a * a * b, a * b * b];
        const r = a ** 3 + b ** 3;
        return {
          branch: a * b > 0 ? "두 정수의 부호가 같음" : "두 정수의 부호가 다름",
          slots: [3 * u, 3 * v],
          answer: `$${r}$`,
          steps: [
            `$(ax+b)^3=a^3x^3+3a^2bx^2+3ab^2x+b^3$이므로 $3a^2b=${3 * u}$, $3ab^2=${3 * v}$이다. 따라서 $a^2b=${u}$, $ab^2=${v}$이다.`,
            `두 식을 변끼리 곱하면 $a^3b^3=(ab)^3=${u * v}$이고, 세제곱하여 $${u * v}$가 되는 정수는 $${a * b}$뿐이므로 $ab=${a * b}$이다.`,
            `$a^2b=a\\times ab$에서 $a=${a}$이고, $ab^2=ab\\times b$에서 $b=${b}$이다. 구하는 합은 $a^3+b^3=${a ** 3}+${wrap(b ** 3)}=${r}$이다.`,
          ],
        };
      },
      check([u, v]) {
        const good = range(-12, 12).flatMap((a) =>
          range(-12, 12).flatMap((b) => {
            if (!a) return [];
            const f = power(E(`(${a})x+(${b})`), 3);
            return int(coef(f, "x", 2)) === int(u) &&
              int(coef(f, "x", 1)) === int(v)
              ? [[a, b, int(coef(f, "x", 3)) + int(coef(f, "x", 0))]]
              : [];
          }),
        );
        const [a, b, r] = only(good);
        return res(r, eq("ab", a * b), eq("a", a), eq("b", b));
      },
    }),
    spec({
      key: "cubes-with-additive-relation",
      format: "단답형",
      difficulty: "심화하",
      title: "한 식이 다른 두 식의 합인 세 세제곱",
      ability: "problem_solving",
      plan: "빼는 식이 앞의 두 식의 합임을 찾아 세 식의 곱으로 바꾼다.",
      why: "세 식 사이의 숨은 관계를 찾아야 세 번의 세제곱 전개를 한 번의 곱으로 줄일 수 있다.",
      concepts: [2, 4],
      pre: [SUMS, EXPAND],
      prompt: "$(@)^3+(@)^3-(@)^3$을 정리하시오.",
      args: [
        ["x+1", "x-3"],
        ["x+2", "2x-1"],
        ["2x-5", "x+1"],
        ["x+4", "x-2"],
        ["3x-1", "x+2"],
      ],
      make(a, b) {
        const c = p(a).plus(p(b));
        const f = p(a).times(p(b)).times(c).times(-3);
        const ab = p(a).times(p(b));
        return {
          branch:
            c.at("x", 1).n === 2
              ? "두 식의 일차항이 같음"
              : "두 식의 일차항이 다름",
          slots: [a, b, c.tex],
          answer: `$${f.tex}$`,
          steps: [
            `$A=${a}$, $B=${b}$로 놓으면 $A+B=${c.tex}$이므로 주어진 식은 $A^3+B^3-(A+B)^3$이다.`,
            `$(A+B)^3=A^3+3A^2B+3AB^2+B^3$이므로 주어진 식은 $-3A^2B-3AB^2=-3AB(A+B)$이다.`,
            `$AB=${ab.tex}$이므로 $-3(${ab.tex})(${c.tex})=${f.tex}$이다.`,
          ],
        };
      },
      check([a, b, c]) {
        const f = minus(plus(power(E(a), 3), power(E(b), 3)), power(E(c), 3));
        return res(f, eq("A+B", E(c)), eq("AB", product(E(a), E(b))), f);
      },
    }),
    spec({
      key: "spread-of-two-cubes",
      format: "서술형",
      difficulty: "심화하",
      title: "모서리의 길이를 다르게 한 두 정육면체의 부피",
      ability: "problem_solving",
      plan: "부피의 차를 전개하여 일차식을 얻고 길이의 조건과 함께 자연수를 고른다.",
      why: "차를 간단히 한 뒤 모서리의 길이가 양수라는 경계와 부등식을 함께 적용해야 한다.",
      concepts: [2],
      pre: [EXPAND, "m2-02-03-c1"],
      prompt:
        "한 모서리의 길이가 각각 $@$, $@$인 두 정육면체의 부피의 합은 한 모서리의 길이가 $x$인 정육면체 두 개의 부피의 합보다 얼마나 큰지 $x$에 대한 식으로 나타내시오. 또 그 차가 $@$ 이하가 되는 자연수 $x$의 값을 모두 구하고, 그 과정을 서술하시오.",
      args: [
        [1, 30],
        [2, 110],
        [2, 144],
        [3, 324],
        [1, 20],
      ],
      make(a, D) {
        const g = X.times(6 * a * a);
        const top = Math.floor(D / (6 * a * a));
        const good = range(a + 1, top);
        const u = X.plus(a).pow(3);
        const v = X.minus(a).pow(3);
        const s = u.plus(v);
        const exact = D % (6 * a * a) === 0;
        return {
          branch: exact ? "끝의 값이 자연수" : "끝의 값이 자연수가 아님",
          slots: [X.plus(a).tex, X.minus(a).tex, D],
          answer: `$${g.tex}$, ${list(good)}`,
          steps: [
            `$(x+${a})^3=${u.tex}$이고, $(x-${a})^3=${v.tex}$이다.`,
            [
              `두 부피의 합은 $${s.tex}$이므로 부피의 차는 $${s.tex}-2x^3=${g.tex}$이다.`,
              `두 세제곱의 합을 바르게 전개하였다.`,
              `합과 차의 세제곱에서 홀수 번째 항만 두 배로 남음을 이용해도 된다.`,
              `상수항이 남는다고 보았다.`,
            ],
            [
              `$${g.tex}\\le ${D}$에서 $x\\le ${num(D, 6 * a * a)}$이다.`,
              `차에 대한 부등식을 세웠다.`,
              `자연수를 작은 것부터 대입하여 차가 $${D}$를 넘는 곳을 찾아도 된다.`,
              `이하라는 조건에서 끝의 값을 빼놓았다.`,
            ],
            [
              `모서리의 길이 $x-${a}$는 양수이어야 하므로 $x>${a}$이다. 두 조건을 모두 만족하는 자연수 $x$는 ${list(good)}이다.`,
              `모서리의 길이가 양수라는 조건을 밝혔다.`,
              `조건에 맞는 자연수를 수직선에 나타내어 골라도 된다.`,
              `모서리의 길이가 $0$이 되는 $x=${a}$를 넣었다.`,
            ],
            `따라서 차는 $${g.tex}$이고, 구하는 자연수는 ${list(good)}이다.`,
          ],
        };
      },
      check([u, v, D]) {
        const g = minus(
          plus(power(E(u), 3), power(E(v), 3)),
          scale(power(x, 3), 2),
        );
        const good = range(1, 60).filter(
          (k) => int(put(E(v), "x", k)) > 0 && int(put(g, "x", k)) <= int(D),
        );
        const c = val(coef(g, "x", 1));
        need(degree(g) === 1);
        return res(
          `$${c}x$, ${good.map((k) => `$${k}$`).join(", ")}`,
          g,
          [E(D), rat(val(E(D)).div(c))],
          good,
        );
      },
    }),
    spec({
      key: "remainder-of-cubes",
      format: "서술형",
      difficulty: "심화하",
      title: "나머지가 정해진 자연수의 세제곱",
      ability: "reasoning",
      plan: "자연수를 몫과 나머지로 나타내어 세제곱하고 공통으로 나누어떨어지는 부분을 묶는다.",
      why: "모든 자연수에 대한 성질을 문자로 나타내고 세제곱의 네 항을 나누어떨어지는 것과 아닌 것으로 갈라야 한다.",
      concepts: [2],
      pre: ["m2-01-05-c1", "m3-02-02-c3"],
      prompt:
        "자연수 $n$을 $@$으로 나눈 나머지가 $@$일 때, $n^3$을 $@$으로 나눈 나머지를 구하고, $n$의 값에 관계없이 나머지가 일정한 이유를 곱셈공식을 이용하여 서술하시오.",
      args: [
        [3, 1, 9],
        [3, 2, 9],
        [6, 1, 18],
        [9, 2, 27],
        [6, 5, 18],
      ],
      make(m, r, M) {
        const K = P.v("k");
        const f = K.times(m).plus(r).pow(3);
        const body = f.minus(r ** 3);
        const R = r ** 3 % M;
        const q = Math.floor(r ** 3 / M);
        return {
          branch: q
            ? "나머지의 세제곱을 한 번 더 나눔"
            : "나머지의 세제곱이 나누는 수보다 작음",
          slots: [m, r, M],
          answer: `$${R}$`,
          steps: [
            `몫을 $k$라 하면 $n=${m}k+${r}$이고, $k$는 음이 아닌 정수이다.`,
            [
              `세제곱하면 $n^3=(${m}k+${r})^3=${f.tex}$이다.`,
              `$n$을 $k$의 식으로 나타내고 세제곱하였다.`,
              `$n^2$을 먼저 전개한 뒤 $n$을 곱해도 된다.`,
              `가운데 두 항의 계수에서 $3$을 빠뜨렸다.`,
            ],
            [
              `$k$가 있는 세 항의 계수는 모두 $${M}$의 배수이므로 $n^3=${M}(${body.over(M).tex})+${r ** 3}$으로 쓸 수 있다.`,
              `세 항 가운데 $${M}$의 배수인 항을 가려내었다.`,
              `각 항을 $${M}$으로 나눈 나머지가 $0$임을 하나씩 보여도 된다.`,
              `$k$가 있는 항이 모두 $${m ** 3}$의 배수라고 하였다.`,
            ],
            [
              q
                ? `$${r ** 3}=${M}\\times ${q}+${R}$이므로 $n^3$을 $${M}$으로 나눈 나머지는 $${R}$이다.`
                : `$${r ** 3}$은 $${M}$보다 작은 자연수이므로 $n^3$을 $${M}$으로 나눈 나머지는 $${R}$이다.`,
              `나머지를 정하는 것이 상수항임을 밝혔다.`,
              `$n=${r}$일 때의 값으로 확인해도 된다.`,
              `상수항을 나누지 않고 그대로 나머지라고 하였다.`,
            ],
            `$k$가 있는 부분은 $k$의 값에 관계없이 $${M}$으로 나누어떨어지므로 나머지는 $n$의 값에 관계없이 $${R}$로 일정하다.`,
          ],
        };
      },
      check([m, r, M]) {
        const [a, b, c] = [m, r, M].map(int);
        need(b < a);
        const rest = only([
          ...new Set(range(0, 40).map((k) => (a * k + b) ** 3 % c)),
        ]);
        const f = power(E(`${a}k+${b}`), 3);
        return res(rest, f, f, rest);
      },
    }),
    /* ── 심화중 ── */
    spec({
      key: "prime-gap-of-cubes",
      format: "객관식",
      difficulty: "심화중",
      title: "세제곱의 차가 소수인 자연수의 쌍",
      ability: "reasoning",
      plan: "세제곱의 차를 두 인수의 곱으로 고쳐 두 수의 차가 1임을 밝힌다.",
      why: "소수의 뜻과 곱셈공식을 결합하여 한 인수를 정한 뒤, 남은 식의 값이 소수인지 하나씩 가려야 한다.",
      concepts: [3],
      pre: [PRIME, DIVISORS, FACTOR],
      prompt:
        "두 자연수 $a$, $b$에 대하여 $a^3-b^3$이 $@$보다 작은 소수가 되는 순서쌍 $(a, b)$의 개수는?",
      args: [[50], [100], [130], [300], [400]],
      make(limit) {
        const all = range(1, 40)
          .map((b) => [b, 3 * b * b + 3 * b + 1])
          .filter(([, v]) => v < limit);
        const good = all.filter(([, v]) => primes(v).at(-1) === v);
        const bad = all.filter(([, v]) => primes(v).at(-1) !== v);
        const r = good.length;
        const why = bad.map(([, v]) => {
          const d = divisors(v)[1];
          return `$${v}=${d}\\times ${v / d}$`;
        });
        return {
          branch: bad.length ? "소수가 아닌 값이 섞임" : "모두 소수",
          slots: [limit],
          answer: `$${r}$`,
          steps: [
            `$a^3-b^3=(a-b)(a^2+ab+b^2)$이고, 이 값이 양수이므로 $a-b$는 자연수이다. $a^2+ab+b^2$은 $1$보다 크므로 곱이 소수가 되려면 $a-b=1$이어야 한다.`,
            `$a=b+1$을 대입하면 $a^3-b^3=3b^2+3b+1<${limit}$이다. $b=1$부터 차례로 대입하면 $${limit}$보다 작은 값은 ${list(all.map(([, v]) => v))}이다.`,
            bad.length
              ? `이 가운데 ${why.join(", ")}${bad.length > 1 ? "은" : "은"} 소수가 아니고 나머지는 모두 소수이다. 따라서 순서쌍의 개수는 $${r}$이다.`
              : `이 수들은 모두 소수이므로 순서쌍의 개수는 $${r}$이다.`,
          ],
          wrong: [
            [all.length, "소수인지 확인하지 않았다."],
            [r + 1, "$b=0$인 경우를 넣었다."],
            [r - 1, "가장 작은 경우를 빠뜨렸다."],
            [2 * r, "두 수의 순서를 바꾼 것도 셌다."],
            ...near(r, "소수가 아닌 수를 잘못 가려냈다."),
          ].filter(([v]) => Number(v) > 0) as Wrong[],
        };
      },
      check([limit]) {
        const P0 = new Set(primes(int(limit) - 1));
        const good = range(1, 40).flatMap((a) =>
          range(1, a)
            .filter((b) => P0.has(a ** 3 - b ** 3))
            .map((b) => [a, b]),
        );
        need(good.every(([a, b]) => a - b === 1));
        return res(
          good.length,
          int(limit),
          E("3b^2+3b+1"),
          ...good.map(([a, b]) => a ** 3 - b ** 3),
          good.length,
        );
      },
    }),
    spec({
      key: "cube-with-square-root",
      format: "객관식",
      difficulty: "심화중",
      title: "근호가 있는 수의 세제곱에서 두 정수 찾기",
      ability: "reasoning",
      plan: "세제곱을 전개해 근호가 없는 부분을 견주고 약수와 크기로 후보를 줄인다.",
      why: "근호가 있는 부분과 없는 부분을 나누어 견주고, 약수와 제곱수의 조건을 함께 써서 경우를 모두 지워야 한다.",
      concepts: [2],
      pre: ["m3-01-01-c8", DIVISORS],
      prompt:
        "두 정수 $a$, $b$에 대하여 $(a+b\\sqrt{@})^3=@@\\sqrt{@}$일 때, $a+b$의 값은?",
      args: [
        [1, 2, 2],
        [2, -1, 3],
        [3, 1, 2],
        [-1, 2, 3],
        [2, 3, 2],
      ],
      make(a, b, d) {
        const A = a * (a * a + 3 * b * b * d);
        const B = b * (3 * a * a + b * b * d);
        const s = Math.sign(a);
        const cand = divisors(A).filter((v) => v ** 3 <= Math.abs(A));
        const rows = cand.map((v) => {
          const [u, w] = [Math.abs(A) / v - v * v, 3 * d];
          const ok = v === Math.abs(a);
          return `$a=${s * v}$이면 $b^2=${num(u, w)}$${ok ? "" : "가 되어 맞는 정수가 없"}`;
        });
        const lines = cand.map((v, i) =>
          v === Math.abs(a) ? `${rows[i]}이` : rows[i],
        );
        return {
          branch: cand.length > 1 ? "후보를 지워야 함" : "후보가 하나",
          slots: [d, A, sgn(B), d],
          answer: `$${a + b}$`,
          steps: [
            `좌변을 전개하면 $a^3+3a^2b\\sqrt{${d}}+${3 * d}ab^2+${d}b^3\\sqrt{${d}}$이다. $a$, $b$는 정수이고 $\\sqrt{${d}}$는 무리수이므로 $a(a^2+${3 * d}b^2)=${A}$, $b(3a^2+${d}b^2)=${B}$이다.`,
            `$a^2+${3 * d}b^2$은 양수이므로 $a$는 ${s > 0 ? "양수" : "음수"}이고 $${A}$의 약수이다. 또 $a^2+${3 * d}b^2$은 $a^2$ 이상이므로 $a$의 절댓값의 세제곱은 $${Math.abs(A)}$ 이하이다. 이를 만족하는 $a$는 ${list(cand.map((v) => s * v))}이다.`,
            `${lines.join("고, ")}다. 둘째 식의 우변이 ${B > 0 ? "양수" : "음수"}이므로 $b$도 ${B > 0 ? "양수" : "음수"}이고 $b=${b}$이다. 따라서 $a=${a}$, $b=${b}$이고 $a+b=${a + b}$이다.`,
          ],
          wrong: [
            [a - b, "$b$의 부호를 반대로 정했다."],
            [a * b, "두 수의 합이 아니라 곱을 구했다."],
            [b, "$b$의 값만 답했다."],
            [a, "$a$의 값만 답했다."],
            [-a - b, "두 수의 부호를 모두 반대로 정했다."],
            ...near(a + b, "약수의 후보를 잘못 골랐다."),
          ],
        };
      },
      check([d, A, B, e]) {
        need(d === e);
        const right = E(`${A}${B}\\sqrt{${d}}`);
        const good = range(-8, 8).flatMap((a) =>
          range(-8, 8)
            .filter((b) =>
              same(power(E(`(${a})+(${b})\\sqrt{${d}}`), 3), right),
            )
            .map((b) => [a, b]),
        );
        const [a, b] = only(good);
        return res(a + b, eq("a", a), eq("b", b), b * b);
      },
    }),
    spec({
      key: "least-value-of-four-factors",
      format: "단답형",
      difficulty: "심화중",
      title: "네 일차식의 곱의 최솟값",
      ability: "problem_solving",
      plan: "상수항의 합이 같은 것끼리 묶어 공통부분을 만들고 완전제곱식으로 고친다.",
      why: "묶는 짝을 찾아 치환한 뒤 최솟값을 구하고, 그 값을 갖는 실수가 실제로 있는지까지 확인해야 한다.",
      concepts: [5, 6],
      pre: ["m3-02-03-c2", "m3-02-02-c5", "m3-03-01-c9"],
      prompt: "$x$가 실수일 때, $(@)(@)(@)(@)$의 최솟값을 구하시오.",
      args: [
        [1, 3, 5, 7],
        [-1, 1, 3, 5],
        [-3, -1, 3, 5],
        [-4, -1, 2, 5],
        [2, 3, 6, 7],
      ],
      make(a, b, c, d) {
        const s = a + d;
        if (s !== b + c) throw Error("짝의 합이 다릅니다.");
        const [u, v] = [a * d, b * c];
        const m = (u + v) / 2;
        const h = Math.abs(u - v) / 2;
        const T = P.coef([1, s, 0]);
        const center = P.coef([1, s, m]);
        const rest = P.num(s * s)
          .over(4)
          .minus(m).tex;
        const show = (k: number) => X.plus(k).tex;
        const t = P.v("t");
        const q = t.plus(u).times(t.plus(v));
        return {
          branch:
            m > 0
              ? "두 짝의 상수항의 평균이 양수"
              : "두 짝의 상수항의 평균이 음수",
          slots: [a, c, b, d].map(show),
          answer: `$${-h * h}$`,
          steps: [
            `상수항의 합이 같은 것끼리 묶으면 $(${show(a)})(${show(d)})=${T.plus(u).tex}$, $(${show(b)})(${show(c)})=${T.plus(v).tex}$이다. $${T.tex}=t$로 놓으면 주어진 식은 $(t${sgn(u)})(t${sgn(v)})=${q.tex}=(t${sgn(m)})^2-${h * h}$이다.`,
            `$(t${sgn(m)})^2\\ge 0$이므로 이 식은 $${-h * h}$ 이상이고, 등호는 $t=${-m}$, 곧 $${center.tex}=0$일 때 성립한다.`,
            `이 이차방정식은 $(x${s > 0 ? "+" : "-"}${num(Math.abs(s), 2)})^2=${rest}$으로 고칠 수 있고 우변이 양수이므로 실수인 해를 가진다. 따라서 최솟값은 $${-h * h}$이다.`,
          ],
        };
      },
      check(slots) {
        const f = product(...slots.map((s) => E(s)));
        // f = (x^2+px+q)^2 + m 을 계수로 맞추고, 괄호 안이 0이 되는 실수가 있는지 본다.
        const [c3, c2, c1, c0] = [3, 2, 1, 0].map((e) => val(coef(f, "x", e)));
        const half = rat(c3.div(val(n(2))));
        const q = scale(minus(rat(c2), product(half, half)), 1);
        const Q0 = product(q, n(1, 2));
        need(same(scale(product(half, Q0), 2), rat(c1)));
        const disc = val(minus(product(half, half), scale(Q0, 4)));
        need(Number(disc.n) >= 0);
        const r = minus(rat(c0), product(Q0, Q0));
        return res(
          r,
          eq("t", scale(Q0, -1)),
          plus(product(x, plus(x, half)), Q0),
          rat(disc.div(val(n(4)))),
        );
      },
    }),
    spec({
      key: "naturals-from-sum-and-pairs",
      format: "단답형",
      difficulty: "심화중",
      title: "두 계수로 정해지는 세 자연수의 곱",
      ability: "reasoning",
      plan: "합과 두 개씩의 곱의 합에서 제곱의 합을 얻고 가장 큰 수로 경우를 나눈다.",
      why: "세 일차식의 곱과 세 항의 합의 제곱을 결합하고, 가장 큰 수의 범위를 정해 빠짐없이 조사해야 한다.",
      concepts: [1, 6],
      pre: [SQUARE, "m2-02-03-c1"],
      prompt:
        "세 자연수 $a$, $b$, $c$에 대하여 $(x+a)(x+b)(x+c)$를 전개한 식에서 $x^2$의 계수가 $@$, $x$의 계수가 $@$이다. 이 식의 상수항으로 가능한 값을 모두 구하시오.",
      args: [
        [12, 41],
        [15, 62],
        [9, 24],
        [12, 44],
        [15, 68],
      ],
      make(s, e) {
        const S = s * s - 2 * e;
        const cs = range(1, s - 2).filter((c) => 3 * c * c >= S && c * c < S);
        const hits: number[] = [];
        const rows = cs.map((c) => {
          const [u, v] = [s - c, S - c * c];
          const w = (u * u - v) / 2;
          const pair = range(1, Math.floor(u / 2)).filter(
            (a) => a * (u - a) === w && u - a <= c,
          );
          for (const a of pair) hits.push(a * (u - a) * c);
          const tail = pair.length
            ? `나머지 두 수는 $${pair[0]}$, $${u - pair[0]}$이다.`
            : "맞는 자연수가 없다.";
          return `$c=${c}$이면 $a+b=${u}$, $ab=${num(u * u - v, 2)}$이므로 ${tail}`;
        });
        return {
          branch: hits.length > 1 ? "가능한 값이 여럿" : "가능한 값이 하나",
          slots: [s, e],
          answer: list(hits),
          steps: [
            `전개한 식의 계수에서 $a+b+c=${s}$, $ab+bc+ca=${e}$이다. 세 항의 합의 제곱의 공식에서 $a^2+b^2+c^2=${s}^2-2\\times ${e}=${S}$이다.`,
            `$c$가 가장 큰 수라 하면 $c^2<${S}$이고 $3c^2\\ge ${S}$이므로 $c$로 가능한 수는 ${list(cs)}이다. $a^2+b^2=${S}-c^2$과 $a+b=${s}-c$에서 $ab$의 값을 구하여 조사한다.`,
            `${rows.join(" ")} 따라서 상수항 $abc$로 가능한 값은 ${list(hits)}이다.`,
          ],
        };
      },
      check([s, e]) {
        const good: number[] = [];
        for (const a of range(1, 40))
          for (const b of range(a, 40)) {
            const c = int(s) - a - b;
            if (c < b) continue;
            const f = product(plus(x, n(a)), plus(x, n(b)), plus(x, n(c)));
            if (int(coef(f, "x", 1)) === int(e)) good.push(a * b * c);
          }
        need(good.length > 0);
        return res(
          good.map((v) => `$${v}$`).join(", "),
          eq("a^2+b^2+c^2", int(s) ** 2 - 2 * int(e)),
          ...good,
        );
      },
    }),
    spec({
      key: "spaced-cubes-by-nine",
      format: "서술형",
      difficulty: "심화중",
      title: "간격이 같은 세 자연수의 세제곱의 합",
      ability: "reasoning",
      plan: "합을 한 문자로 정리하고 3으로 나눈 나머지에 따라 경우를 나눈다.",
      why: "전개한 식에서 배수의 성질을 찾고, 모든 자연수를 나머지로 나누어 증명한 뒤 값의 조건까지 풀어야 한다.",
      concepts: [2],
      pre: ["m3-02-02-c3", "m1-01-02-c5", EXPAND],
      prompt:
        "$n>@$인 자연수 $n$에 대하여 $(n-@)^3+n^3+(n+@)^3$의 값이 항상 $9$의 배수임을 설명하고, 이 값이 $@$일 때 $n$의 값을 구하시오.",
      args: [
        [1, 6],
        [2, 5],
        [4, 7],
        [5, 8],
        [2, 9],
      ],
      make(d, n0) {
        const N = P.v("n");
        const f = N.minus(d).pow(3).plus(N.pow(3)).plus(N.plus(d).pow(3));
        const D = 2 * d * d;
        const S = f.put("n", n0).n;
        const r = D + 1;
        return {
          branch: n0 % 3 ? "3의 배수가 아닌 수" : "3의 배수인 수",
          slots: [d, d, d, S],
          answer: `$${n0}$`,
          steps: [
            `$(n-${d})^3+(n+${d})^3=${f.minus(N.pow(3)).tex}$이다.`,
            [
              `주어진 식은 $${f.tex}=3n(n^2+${D})$이다.`,
              `두 세제곱의 합에서 없어지는 항을 바르게 지웠다.`,
              `세 세제곱을 각각 전개하여 더해도 된다.`,
              `$n$의 계수를 $${3 * d * d}$로 구하였다.`,
            ],
            [
              `$n$이 $3$의 배수이면 $3n$이 $9$의 배수이다. $n$이 $3$의 배수가 아니면 $n=3k+1$ 또는 $n=3k+2$이고, $n^2$을 $3$으로 나눈 나머지는 $1$이다. 이때 $n^2+${D}$를 $3$으로 나눈 나머지는 $${r}$을 $3$으로 나눈 나머지와 같은 $0$이므로 $3(n^2+${D})$가 $9$의 배수이다.`,
              `$n$이 $3$의 배수인 경우를 바르게 설명하였다.`,
              `$n=3k-1$로 놓고 전개하여 보여도 된다.`,
              `몇 개의 수만 대입하고 항상 성립한다고 하였다.`,
            ],
            [
              `$3n(n^2+${D})=${S}$에서 $n(n^2+${D})=${S / 3}$이다. $n$이 커지면 좌변도 커지므로 이를 만족하는 자연수는 하나뿐이고, $${n0}\\times ${n0 * n0 + D}=${S / 3}$이므로 $n=${n0}$이다.`,
              `값의 조건을 $n$에 대한 식으로 나타내었다.`,
              `$n$이 $${S / 3}$의 약수임을 이용하여 후보를 줄여도 된다.`,
              `한 값을 찾고 다른 값이 없는 이유를 쓰지 않았다.`,
            ],
            `$n=${n0}$은 $n>${d}$를 만족하므로 구하는 값이다.`,
          ],
        };
      },
      check([a, b, c, S]) {
        need(a === b && b === c);
        const d = int(a);
        const f = total(
          power(E(`n-${d}`), 3),
          power(E("n"), 3),
          power(E(`n+${d}`), 3),
        );
        const at = (k: number) => int(put(f, "n", k));
        need(range(d + 1, d + 40).every((k) => at(k) % 9 === 0));
        const n0 = only(range(d + 1, 200).filter((k) => at(k) === int(S)));
        return res(n0, f, E(`n^2+${2 * d * d}`), [int(S), eq("n", n0)]);
      },
    }),
    spec({
      key: "prime-from-three-cubes",
      format: "서술형",
      difficulty: "심화중",
      title: "세 문자의 세제곱에 관한 식의 값이 소수일 때",
      ability: "reasoning",
      plan: "식을 세 수의 합과 차의 제곱의 합으로 고치고 소수의 성질로 두 인수를 정한다.",
      why: "세 문자의 곱셈공식을 차의 제곱의 합으로 바꾸고, 소수라는 조건과 크기 조건으로 경우를 정해야 한다.",
      concepts: [4],
      pre: [PRIME, DIVISORS, "m3-02-01-c4"],
      prompt:
        "$a\\le b\\le c$인 세 자연수 $a$, $b$, $c$에 대하여 $a^3+b^3+c^3-3abc=@$이다. $a$, $b$, $c$의 값을 구하고, 다른 값이 없는 이유를 서술하시오.",
      args: [[31], [17], [43], [29], [61]],
      make(q) {
        const k = Math.floor(q / 3);
        const one = q % 3 === 1;
        const t = one ? [k, k, k + 1] : [k, k + 1, k + 1];
        const [a, b, c] = t;
        return {
          branch: one ? "작은 두 수가 같음" : "큰 두 수가 같음",
          slots: [q],
          answer: `$a=${a}$, $b=${b}$, $c=${c}$`,
          steps: [
            `곱셈공식에서 $a^3+b^3+c^3-3abc=(a+b+c)(a^2+b^2+c^2-ab-bc-ca)$이다.`,
            [
              `$a+b+c$는 $3$ 이상이고 $${q}$은 소수이므로 $a+b+c=${q}$, $a^2+b^2+c^2-ab-bc-ca=1$이다.`,
              `두 인수의 곱이 소수임을 이용하였다.`,
              `둘째 인수가 $${q}$인 경우에는 첫째 인수가 $1$이 되어 자연수의 조건에 어긋남을 보여도 된다.`,
              `두 인수 가운데 어느 것이 $1$인지 정하지 않았다.`,
            ],
            [
              `둘째 식의 양변에 $2$를 곱하면 $(a-b)^2+(b-c)^2+(c-a)^2=2$이다. 세 제곱수의 합이 $2$이므로 하나는 $0$이고 둘은 $1$이다. $a\\le b\\le c$이므로 $c-a=1$이고, $a=b$ 또는 $b=c$이다.`,
              `둘째 인수를 차의 제곱의 합으로 고쳤다.`,
              `$b=a+m$, $c=b+n$으로 놓고 $m^2+mn+n^2=1$을 풀어도 된다.`,
              `세 수가 모두 같다고 하였다.`,
            ],
            [
              `$a=b$이면 $a+b+c=3a+1$이고, $b=c$이면 $a+b+c=3a+2$이다. $${q}=3\\times ${k}+${q % 3}$이므로 ${one ? "$a=b$" : "$b=c$"}인 경우이고 $a=${a}$, $b=${b}$, $c=${c}$이다.`,
              `두 경우의 합을 각각 한 문자로 나타내었다.`,
              `합이 $${q}$이고 서로의 차가 $1$ 이하인 세 자연수를 바로 찾아도 된다.`,
              `두 경우 가운데 하나만 조사하였다.`,
            ],
            `나머지 경우에는 $a$가 자연수가 되지 않으므로 다른 값은 없다.`,
          ],
        };
      },
      check([q]) {
        const good: number[][] = [];
        for (const a of range(1, 40))
          for (const b of range(a, 40))
            for (const c of range(b, 40))
              if (a ** 3 + b ** 3 + c ** 3 - 3 * a * b * c === int(q))
                good.push([a, b, c]);
        const [a, b, c] = only(good);
        return res(
          `$a=${a}$, $b=${b}$, $c=${c}$`,
          eq("a+b+c", int(q)),
          eq(
            "(a-b)^2+(b-c)^2+(c-a)^2",
            (a - b) ** 2 + (b - c) ** 2 + (c - a) ** 2,
          ),
          [eq("a", a), eq("b", b), eq("c", c)],
        );
      },
    }),
    /* ── 심화상 ── */
    spec({
      key: "cubes-minus-product-of-shifts",
      format: "객관식",
      difficulty: "심화상",
      title: "일차식으로 줄어드는 세 세제곱의 식",
      ability: "reasoning",
      plan: "세 식의 차가 문자와 관계없음을 이용해 합과 차의 제곱의 합을 읽는다.",
      why: "전개하면 복잡한 식을 세 문자의 공식으로 보고, 둘째 인수에서 문자가 없어지는 구조를 발견해야 한다.",
      concepts: [1, 4],
      pre: [SQUARE, "m3-02-03-c2"],
      prompt:
        "세 상수 $a$, $b$, $c$에 대하여 $(x+a)^3+(x+b)^3+(x+c)^3-3(x+a)(x+b)(x+c)$를 정리한 식이 $@$일 때, $a^2+b^2+c^2$의 값은?",
      args: [
        [1, 2, 4],
        [1, 3, 4],
        [2, 3, 7],
        [-1, 2, 3],
        [-2, 1, 5],
      ],
      make(a, b, c) {
        const [s, e, S] = [
          a + b + c,
          a * b + b * c + c * a,
          a * a + b * b + c * c,
        ];
        const T = S - e;
        const f = X.times(3).plus(s).times(T);
        return {
          branch: a < 0 ? "음수가 섞인 경우" : "모두 양수인 경우",
          slots: [f.tex],
          answer: `$${S}$`,
          steps: [
            `$A=x+a$, $B=x+b$, $C=x+c$로 놓으면 주어진 식은 $A^3+B^3+C^3-3ABC=(A+B+C)(A^2+B^2+C^2-AB-BC-CA)$이다.`,
            `둘째 인수는 $\\dfrac{1}{2}\\{(A-B)^2+(B-C)^2+(C-A)^2\\}$이고, $A-B=a-b$, $B-C=b-c$, $C-A=c-a$이므로 $x$가 없어져 $a^2+b^2+c^2-ab-bc-ca$와 같다. 따라서 주어진 식은 $(3x+a+b+c)(a^2+b^2+c^2-ab-bc-ca)$이다.`,
            `계수를 견주면 $a^2+b^2+c^2-ab-bc-ca=${T}$이고, $a+b+c=${s}$이다. $a^2+b^2+c^2=p$, $ab+bc+ca=q$라 하면 $p-q=${T}$, $p+2q=${s}^2=${s * s}$이므로 $3p=${2 * T + s * s}$에서 $p=${S}$이다.`,
          ],
          wrong: [
            [T, "둘째 인수의 값을 그대로 답했다."],
            [e, "두 수씩 곱한 것의 합을 답했다."],
            [s * s, "합의 제곱을 답했다."],
            [s * s - T, "두 식을 그대로 빼었다."],
            [T + s, "두 값을 더했다."],
            ...near(S, "연립한 식을 잘못 풀었다."),
          ],
        };
      },
      check([t]) {
        const [u, v] = [int(coef(E(t), "x", 1)), int(coef(E(t), "x", 0))];
        // 세 수를 직접 넣어 전개한 계수와 견준다.
        const good = new Set<number>();
        for (const a of range(-9, 9))
          for (const b of range(a, 9))
            for (const c of range(b, 9)) {
              const S = a * a + b * b + c * c;
              const e = a * b + b * c + c * a;
              const cubes = a ** 3 + b ** 3 + c ** 3;
              if (3 * S - 3 * e === u && cubes - 3 * a * b * c === v)
                good.add(S);
            }
        const S = only([...good]);
        return res(
          S,
          eq("a^2+b^2+c^2-ab-bc-ca", n(u, 3)),
          eq("a+b+c", rat(val(n(3 * v)).div(val(n(u))))),
          eq("p", S),
        );
      },
    }),
    spec({
      key: "squeezed-between-cubes",
      format: "객관식",
      difficulty: "심화상",
      title: "두 세제곱 사이에 있는 세제곱",
      ability: "reasoning",
      plan: "주어진 수가 이웃한 두 세제곱 사이에 있음을 보여 가능한 세제곱을 하나로 정한다.",
      why: "세제곱이 될 조건을 직접 풀 수 없으므로 부등식으로 가두는 전략을 스스로 찾아야 한다.",
      concepts: [2],
      pre: ["m2-02-01-c7", BY_FACTOR, MINUS],
      prompt:
        "자연수 $n$에 대하여 $@$가 어떤 자연수의 세제곱이 되도록 하는 모든 $n$의 값의 합은?",
      args: [
        [2, 6, 5],
        [2, 10, -9],
        [4, -3, 9],
        [5, -4, 4],
        [2, 12, -7],
      ],
      make(a, b, c) {
        const f = P.coef([1, a, b, c], "n");
        const N = P.v("n");
        const low = f.minus(N.pow(3));
        const high = N.plus(2).pow(3).minus(f);
        const quad = f.minus(N.plus(1).pow(3));
        const lead = quad.at("n", 2).n;
        const Qd = lead < 0 ? quad.times(-1) : quad;
        const roots = range(1, 60).filter((k) => Qd.put("n", k).zero);
        const r = roots.reduce((s, v) => s + v, 0);
        const inner = P.coef([a, b], "n");
        const plain = b > 0 && c > 0;
        return {
          branch: roots.length > 1 ? "맞는 수가 둘" : "맞는 수가 하나",
          slots: [f.tex],
          answer: `$${r}$`,
          steps: [
            `$n\\ge 1$에서 $(${f.tex})-n^3=${low.tex}${plain ? "" : `=n(${inner.tex})${sgn(c)}`}$${plain ? "는" : `의 값은 $${a + b + c}$ 이상이므로`} 양수이다. 또 $(n+2)^3-(${f.tex})=${high.tex}$도 양수이다.`,
            `따라서 주어진 수는 $n^3$보다 크고 $(n+2)^3$보다 작다. 그 사이에 있는 자연수의 세제곱은 $(n+1)^3$뿐이므로 $${f.tex}=(n+1)^3$이어야 한다.`,
            `우변을 전개하여 정리하면 $${Qd.tex}=0$이고, 이를 만족하는 자연수 $n$은 ${list(roots)}이다. 따라서 구하는 합은 $${r}$이다.`,
          ],
          wrong: [
            ...(roots.length > 1
              ? ([
                  [roots[0], "맞는 수 하나를 빠뜨렸다."],
                  [roots[1], "작은 수를 빠뜨렸다."],
                ] as Wrong[])
              : []),
            [r + 1, "$n+1$의 값을 답했다."],
            [r + 2, "$(n+2)^3$과 같다고 놓았다."],
            [roots.reduce((s, v) => s * v, 1), "두 수를 곱했다."],
            ...near(r, "이차방정식의 해를 잘못 구했다."),
          ],
        };
      },
      check([t]) {
        const f = E(t);
        const good = range(1, 300).filter((k) => {
          const v = int(put(f, "n", k));
          return v > 0 && isCube(v);
        });
        need(good.length > 0);
        const gap = minus(f, power(E("n+1"), 3));
        return res(
          good.reduce((s, v) => s + v, 0),
          minus(power(E("n+2"), 3), f),
          val(coef(gap, "n", 2)).n < 0 ? scale(gap, -1) : gap,
          ...good,
        );
      },
    }),
    spec({
      key: "least-pair-sum-of-signed-numbers",
      format: "단답형",
      difficulty: "심화상",
      title: "부호만 다른 여러 수에서 두 개씩 곱한 것의 합",
      ability: "reasoning",
      plan: "합의 제곱을 이용해 두 개씩 곱한 것의 합을 전체의 합 하나로 나타낸다.",
      why: "세 항의 합의 제곱을 여러 항으로 넓히고, 전체의 합이 취할 수 있는 값을 개수의 홀짝으로 정해야 한다.",
      concepts: [1],
      pre: [SQUARE, "m1-02-04-c1"],
      prompt:
        "$@$개의 수가 있고, 각 수는 $@$ 또는 $@$이다. 이 가운데 서로 다른 두 개를 골라 곱한 값을 모든 경우에 대하여 더할 때, 그 합의 최솟값을 구하시오.",
      args: [
        [9, 1],
        [10, 1],
        [7, 2],
        [8, 3],
        [15, 1],
      ],
      make(k, v) {
        const odd = k % 2;
        const least = odd * v * v;
        const r = (least - k * v * v) / 2;
        const sq = v * v;
        return {
          branch: odd ? "수의 개수가 홀수" : "수의 개수가 짝수",
          slots: [k, v, -v],
          answer: `$${r}$`,
          steps: [
            `모든 수의 합을 $S$, 구하는 합을 $T$라 한다. 여러 항의 합의 제곱도 각 항의 제곱의 합에 두 항씩 곱한 것의 합의 두 배를 더한 것과 같다. 각 수의 제곱은 $${sq}$이므로 $S^2=${k}\\times ${sq}+2T$, 곧 $T=\\dfrac{S^2-${k * sq}}{2}$이다.`,
            odd
              ? `$${v}$의 개수와 $${-v}$의 개수의 합이 홀수이므로 두 개수는 같을 수 없다. 두 개수의 차가 $1$일 때 $S^2$은 가장 작은 값 $${least}$을 가진다.`
              : `$${v}$와 $${-v}$가 $${k / 2}$개씩이면 $S=0$이므로 $S^2$은 가장 작은 값 $0$을 가진다.`,
            `따라서 구하는 최솟값은 $\\dfrac{${least}-${k * sq}}{2}=${r}$이다.`,
          ],
        };
      },
      check([k, v, w]) {
        const [K, V] = [int(k), int(v)];
        need(int(w) === -V && V > 0);
        const sums = range(0, K).map((m) => {
          const all = range(1, K).map((i) => (i <= m ? V : -V));
          let t = 0;
          all.forEach((a, i) => all.slice(i + 1).forEach((b) => (t += a * b)));
          return t;
        });
        const r = Math.min(...sums);
        return res(r, 2 * r + K * V * V, eq("S^2", E(`${K * V * V}+2T`)));
      },
    }),
    spec({
      key: "sum-from-gaps-of-cubes",
      format: "단답형",
      difficulty: "심화상",
      title: "세제곱의 차를 이어 더해 구하는 합",
      ability: "problem_solving",
      plan: "세제곱의 차를 이웃한 두 수의 곱으로 나타내고 차례로 더해 가운데를 지운다.",
      why: "전개한 식을 구하는 합의 꼴로 고치고, 이어 더하면 양 끝만 남는다는 구조를 발견해야 한다.",
      concepts: [2],
      pre: [EXPAND, "m3-02-02-c3"],
      prompt:
        "곱셈공식을 이용하여 $1\\times 2+2\\times 3+3\\times 4+\\cdots+@\\times @$의 값을 구하시오.",
      args: [[20], [14], [29], [11], [17]],
      make(m) {
        const S = (m * (m + 1) * (m + 2)) / 3;
        const all = (m + 1) ** 3 - 1;
        return {
          branch: m % 2 ? "마지막 앞 수가 홀수" : "마지막 앞 수가 짝수",
          slots: [m, m + 1],
          answer: `$${S}$`,
          steps: [
            `이웃한 두 자연수의 곱 $k(k+1)$이 나타나도록 세제곱의 차를 전개하면 $(k+1)^3-k^3=3k^2+3k+1=3k(k+1)+1$이다.`,
            `$k$에 $1$부터 $${m}$까지의 자연수를 차례로 대입하여 변끼리 더하면 좌변에서는 이웃한 세제곱이 지워져 $${m + 1}^3-1^3=${all}$이 남는다.`,
            `구하는 합을 $S$라 하면 우변은 $3S+${m}$이므로 $3S=${all}-${m}=${3 * S}$이고, $S=${S}$이다.`,
          ],
        };
      },
      check([a, b]) {
        const m = int(a);
        need(int(b) === m + 1);
        const S = range(1, m).reduce((s, k) => s + k * (k + 1), 0);
        return res(S, (m + 1) ** 3 - 1, eq("S", S));
      },
    }),
    spec({
      key: "integers-from-sum-and-cubes",
      format: "서술형",
      difficulty: "심화상",
      title: "합과 세제곱의 합이 정해진 세 정수",
      ability: "reasoning",
      plan: "합의 세제곱에서 세제곱의 합을 뺀 식을 두 수씩의 합의 곱으로 나타내고 약수를 조사한다.",
      why: "항등식을 스스로 증명하여 도구로 삼고, 세 정수의 곱과 합의 조건을 음의 약수까지 모두 조사해야 한다.",
      concepts: [2, 4],
      pre: [DIVISORS, EXPAND, "m3-02-02-c3"],
      prompt:
        "$(a+b+c)^3-(a^3+b^3+c^3)=3(a+b)(b+c)(c+a)$가 성립함을 설명하시오. 또 이를 이용하여 $a+b+c=@$, $a^3+b^3+c^3=@$을 만족하는 정수 $a$, $b$, $c$를 모두 구하시오. (단, $a\\le b\\le c$)",
      args: [
        [-1, 2, 2],
        [-3, 1, 1],
        [-2, 1, 4],
        [-2, 0, 3],
        [0, 1, 1],
      ],
      make(a, b, c) {
        const s = a + b + c;
        const K = a ** 3 + b ** 3 + c ** 3;
        const m = (s ** 3 - K) / 3;
        const all = triplesOf(m);
        const hit = all.filter(([u, v, w]) => u + v + w === 2 * s);
        // 두 수씩의 합 u≤v≤w 에서 세 수는 s-w ≤ s-v ≤ s-u 이다.
        const good = hit.map(([u, v, w]) => [s - w, s - v, s - u]);
        return {
          branch: a * b * c ? "세 수가 모두 0이 아님" : "0이 들어 있음",
          slots: [s, K],
          answer: list(good.map((t) => pt(...t))),
          steps: [
            `$a+b=t$로 놓으면 $(t+c)^3=t^3+3t^2c+3tc^2+c^3$이고, $t^3=(a+b)^3=a^3+b^3+3abt$이다.`,
            [
              `두 식에서 $(a+b+c)^3-(a^3+b^3+c^3)=3abt+3t^2c+3tc^2=3t(ab+tc+c^2)$이고, $ab+(a+b)c+c^2=(b+c)(c+a)$이므로 $3(a+b)(b+c)(c+a)$와 같다.`,
              `두 항을 한 문자로 놓고 세제곱을 전개하였다.`,
              `양변을 각각 모두 전개하여 같은 식이 됨을 보여도 된다.`,
              `$a$, $b$, $c$에 수를 대입하여 확인하는 데 그쳤다.`,
            ],
            [
              `주어진 값을 대입하면 $3(a+b)(b+c)(c+a)=${wrap(s)}^3-${wrap(K)}=${3 * m}$이므로 $(a+b)(b+c)(c+a)=${m}$이고, 세 인수의 합은 $2(a+b+c)=${2 * s}$이다.`,
              `세 인수의 곱을 바르게 구하였다.`,
              `$a+b=${s}-c$와 같이 고쳐 $(${s}-a)(${s}-b)(${s}-c)=${m}$으로 써도 된다.`,
              `세 인수의 합을 $${s}$로 보았다.`,
            ],
            [
              `곱이 $${m}$인 세 정수의 조합은 ${list(all.map((t) => pt(...t)))}이다. 이 가운데 합이 $${2 * s}$인 것은 ${list(hit.map((t) => pt(...t)))}이고, $a=${s}-(b+c)$와 같이 구하면 $(a, b, c)$는 ${list(good.map((t) => pt(...t)))}이다.`,
              `곱의 조건에 맞는 조합을 하나 이상 찾았다.`,
              `가장 큰 인수의 값마다 나머지 두 인수의 합과 곱을 조사해도 된다.`,
              `음의 약수가 있는 조합을 빠뜨렸다.`,
            ],
            `곱이 $${m}$인 세 정수를 음의 약수까지 모두 조사하였으므로 다른 값은 없다.`,
          ],
        };
      },
      check([s, K]) {
        const [S, C] = [int(s), int(K)];
        const good: number[][] = [];
        for (const a of range(-60, 60))
          for (const b of range(a, 60)) {
            const c = S - a - b;
            if (c >= b && a ** 3 + b ** 3 + c ** 3 === C) good.push([a, b, c]);
          }
        need(good.length > 0);
        const left = minus(
          power(E("a+b+c"), 3),
          total(power(E("a"), 3), power(E("b"), 3), power(E("c"), 3)),
        );
        need(same(left, scale(product(E("a+b"), E("b+c"), E("c+a")), 3)));
        return res(
          good.map((t) => `$${pt(...t)}$`).join(", "),
          left,
          [eq("(a+b)(b+c)(c+a)", (S ** 3 - C) / 3), eq("2(a+b+c)", 2 * S)],
          2 * S,
        );
      },
    }),
    spec({
      key: "cyclic-gaps-divisible-by-six",
      format: "서술형",
      difficulty: "심화상",
      title: "차의 세제곱의 합과 배수의 성질",
      ability: "reasoning",
      plan: "세 차의 합이 0임을 이용해 곱으로 고치고 홀짝을 나누어 배수임을 증명한다.",
      why: "세 차를 새 문자로 보아 곱의 꼴을 발견하고, 홀짝의 경우를 모두 증명한 뒤 가능한 차를 남김없이 찾아야 한다.",
      concepts: [2, 4],
      pre: [DIVISORS, EXPAND, "m2-02-03-c1"],
      prompt:
        "$x>y>z$인 세 정수 $x$, $y$, $z$에 대하여 $(x-y)^3+(y-z)^3+(z-x)^3$의 값이 항상 $6$의 배수임을 설명하시오. 또 이 값이 $@$일 때 순서쌍 $(x-y, y-z)$를 모두 구하시오.",
      args: [[30], [6], [16], [84], [70]],
      make(M) {
        const low = range(1, M).filter((u) => 2 * u ** 3 <= M);
        const found: number[][] = [];
        const rows = low.map((u) => {
          const v = range(u, M).find((k) => u * k * (u + k) === M);
          if (v) found.push([u, v]);
          const eqn =
            M % u
              ? `$q(q+${u})$가 정수가 될 수 없으므로 맞는 $q$가 없다`
              : `$q(q+${u})=${M / u}$에서 ${v ? `$q=${v}$이다` : "맞는 자연수 $q$가 없다"}`;
          return `$p=${u}$이면 ${eqn}.`;
        });
        const good = found.flatMap(([u, v]) =>
          u === v
            ? [[u, v]]
            : [
                [u, v],
                [v, u],
              ],
        );
        good.sort((s, t) => s[0] - t[0]);
        return {
          branch: found.some(([u, v]) => u === v)
            ? "두 차가 같음"
            : "두 차가 다름",
          slots: [-3 * M],
          answer: list(good.map((t) => pt(...t))),
          steps: [
            `$x-y=p$, $y-z=q$로 놓으면 $p$, $q$는 자연수이고 $z-x=-(p+q)$이다.`,
            [
              `주어진 식은 $p^3+q^3-(p+q)^3=-3p^2q-3pq^2=-3pq(p+q)$이다.`,
              `세 차를 두 문자로 나타내었다.`,
              `세 차의 합이 $0$이므로 세 문자의 세제곱의 공식에서 $3(x-y)(y-z)(z-x)$임을 얻어도 된다.`,
              `$z-x$를 $p+q$로 써서 부호를 틀렸다.`,
            ],
            [
              `$p$, $q$ 가운데 짝수가 있으면 $pq$가 짝수이고, 둘 다 홀수이면 $p+q$가 짝수이다. 어느 경우에나 $pq(p+q)$는 짝수이므로 $-3pq(p+q)$는 $6$의 배수이다.`,
              `두 경우 가운데 하나를 바르게 설명하였다.`,
              `$x$, $y$, $z$ 가운데 홀짝이 같은 두 수가 반드시 있어 그 차가 짝수임을 이용해도 된다.`,
              `$3$의 배수임만 보이고 짝수임을 설명하지 않았다.`,
            ],
            [
              `$-3pq(p+q)=${-3 * M}$에서 $pq(p+q)=${M}$이다. $p\\le q$라 하면 $2p^3\\le ${M}$이므로 $p$는 ${list(low)}${low.length > 1 ? "만 조사하면 된다" : "뿐이다"}. ${rows.join(" ")}`,
              `$pq(p+q)$의 값을 바르게 구하였다.`,
              `$p+q$가 $${M}$의 약수임을 이용하여 후보를 정해도 된다.`,
              `$p\\le q$인 경우만 답하고 순서를 바꾼 경우를 빠뜨렸다.`,
            ],
            `두 수의 순서를 바꾼 경우까지 생각하면 구하는 순서쌍은 ${list(good.map((t) => pt(...t)))}이다.`,
          ],
        };
      },
      check([v]) {
        const good: number[][] = [];
        for (const a of range(1, 90))
          for (const b of range(1, 90))
            if (a ** 3 + b ** 3 + (-a - b) ** 3 === int(v)) good.push([a, b]);
        need(good.length > 0);
        return res(
          good.map((t) => `$${pt(...t)}$`).join(", "),
          E("-3pq(p+q)"),
          E("-3pq(p+q)"),
          [int(v), eq("pq(p+q)", int(v) / -3)],
        );
      },
    }),
  ],
};
/** 분수를 약분해 쓴다. */
function num(a: number, b: number): string {
  return P.num(a).over(b).tex;
}
