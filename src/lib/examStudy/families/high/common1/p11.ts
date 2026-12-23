/** HC10111 인수분해: 곱셈공식을 거꾸로 쓰는 인수분해와 수의 성질 */
import {
  E,
  at,
  cells,
  coef,
  coefOf,
  cubeRoot,
  divide,
  divisors,
  eq,
  int,
  ints,
  isNil,
  isPrime,
  minus,
  n,
  need,
  only,
  plus,
  power,
  primes,
  product,
  put,
  range,
  rat,
  res,
  same,
  scale,
  squareRoot,
  times,
  val,
} from "../check";
import { P, frac, num, sgn, wrap } from "../mp";
import { spec, type HighLessonSpecs, type Wrong } from "../spec";
import { mulAll, prime, primeFactors, prod, rootOf, span } from "./factor";
import { list, pt, sign, split } from "./kit";
import { C, V, X } from "./linear";

const EXPAND = "m2-01-08-c1";
const PUT = "m2-01-08-c6";
const POWER = "m1-01-01-c5";
const PRIME = "m1-01-01-c1";
const PRIMES = "m1-01-02-c3";
const DIVISORS = "m1-01-02-c5";
const EQUATION = "m2-02-01-c3";
const COMMON = "m3-02-02-c3";
const SQUARE = "m3-02-02-c4";
const GAP = "m3-02-02-c6";
const ROOT = "m3-01-01-c1";
const ZERO = "m3-03-01-c4";
const COMPLETE = "m3-02-02-c5";

const Y = V("y");
const Z = V("z");
const cube = (f: P) => f.pow(3);
/** f³+g³에서 일차식을 뺀 이차식인 인수 */
const mate = (f: P, g: P) => f.pow(2).minus(f.times(g)).plus(g.pow(2));
/** 세 문자의 세제곱 공식에서 이차식인 인수 */
const triple = (a: P, b: P, c: P) =>
  mulAll(a, a)
    .plus(mulAll(b, b))
    .plus(mulAll(c, c))
    .minus(mulAll(a, b))
    .minus(mulAll(b, c))
    .minus(mulAll(c, a));
/** 문자 하나는 괄호 없이 거듭제곱한다. */
const pw = (f: P, e: number) =>
  f.tex.length === 1 ? `${f.tex}^${e}` : `(${f.tex})^${e}`;
const bare = (choice: string) => choice.replace(/\$/g, "");
/** 검산: 여섯제곱이나 네제곱의 계수에서 밑을 찾는다. */
const base = (v: number, k: number) =>
  only(range(1, 40).filter((b) => b ** k === v));
const count = (v: number) => (v > 0 ? `+${v}` : `${v}`);

export const p11: HighLessonSpecs = {
  lesson: "HC10111",
  specs: [
    /* ── 기본 ── */
    spec({
      key: "factor-of-two-cubes",
      format: "객관식",
      difficulty: "기본",
      title: "세제곱의 합과 차의 인수",
      ability: "understanding",
      plan: "두 항을 각각 세제곱으로 고치고 세제곱의 합이나 차의 공식을 쓴다.",
      why: "두 세제곱의 밑을 찾아 공식 하나를 바르게 쓰면 된다.",
      concepts: [2],
      pre: [EXPAND, "m3-02-02-c1"],
      prompt: "다음 중 다항식 $@$의 인수인 것은?",
      args: [
        [2, 3],
        [1, -3],
        [3, 1],
        [4, -1],
        [2, -5],
      ],
      make(p, k) {
        const [A, B] = [X.times(p), Y.times(k)];
        const F = cube(A).plus(cube(B));
        const M = mate(A, B);
        return {
          branch: k > 0 ? "세제곱의 합" : "세제곱의 차",
          slots: [F.tex],
          answer: `$${M.tex}$`,
          steps: [
            `$${F.tex}=${pw(A, 3)}${k > 0 ? "+" : "-"}${pw(B.times(Math.sign(k)), 3)}$이므로 세제곱의 ${k > 0 ? "합을" : "차를"} 인수분해하는 공식을 쓸 수 있다.`,
            `공식에서 일차식인 인수는 $${A.plus(B).tex}$이고, 이차식인 인수의 가운데 항의 부호는 일차식의 부호와 반대이다. 따라서 $${F.tex}=${prod(A.plus(B), M)}$이다.`,
            `이 식은 더 이상 유리수의 범위에서 인수분해되지 않으므로, 보기 가운데 인수인 것은 $${M.tex}$이다.`,
          ],
          wrong: [
            [
              mate(A, B.times(-1)).tex,
              "이차식인 인수의 가운데 항의 부호를 일차식과 같게 놓았다.",
            ],
            [A.minus(B).tex, "일차식인 인수의 부호를 반대로 놓았다."],
            [
              A.plus(B).pow(2).tex,
              "세제곱의 합이나 차를 일차식의 세제곱과 혼동했다.",
            ],
            [A.pow(2).plus(B.pow(2)).tex, "이차식의 가운데 항을 빠뜨렸다."],
          ],
        };
      },
      check([F], _, choices) {
        const f = put(E(F), "y", 1);
        const p = cubeRoot(int(coef(f, "x", 3)));
        const k = cubeRoot(int(coef(f, "x", 0)));
        const hit = only(
          choices.filter((c) => isNil(divide(f, put(E(bare(c)), "y", 1))[1])),
        );
        const line = E(`${p}x+(${k})y`);
        need(same(times(line, E(bare(hit))), E(F)));
        return res(hit, line, E(bare(hit)));
      },
    }),
    spec({
      key: "four-terms-into-one-cube",
      format: "객관식",
      difficulty: "기본",
      title: "네 항의 식을 일차식의 세제곱으로 고치기",
      ability: "calculation",
      plan: "양 끝의 두 항에서 일차식을 정하고 가운데 두 항으로 확인한다.",
      why: "세제곱인 두 항을 찾고 가운데 항의 계수를 확인하는 계산이다.",
      concepts: [3],
      pre: [POWER, EXPAND],
      prompt:
        "다항식 $@$를 인수분해하면 $(ax+by)^3$일 때, 두 정수 $a$, $b$에 대하여 $a+b$의 값은?",
      args: [
        [2, -3, 2],
        [1, 4, 1],
        [3, -1, 3],
        [-1, 5, 0],
        [4, 3, 4],
      ],
      make(a, b, under) {
        const F = cube(X.times(a).plus(Y.times(b)));
        return {
          branch: a * b > 0 ? "네 항의 부호가 같음" : "부호가 번갈아 바뀜",
          slots: [F.tex],
          answer: `$${a + b}$`,
          steps: [
            `$x^3$의 계수가 $${a ** 3}=${wrap(a)}^3$이고 $y^3$의 계수가 $${b ** 3}=${wrap(b)}^3$이므로, $a$와 $b$가 정수이면 $a=${a}$, $b=${b}$이다.`,
            `이때 $3a^2b=3\\times ${wrap(a)}^2\\times ${wrap(b)}=${3 * a * a * b}$, $3ab^2=3\\times ${wrap(a)}\\times ${wrap(b)}^2=${3 * a * b * b}$로 가운데 두 항의 계수와도 일치한다.`,
            `따라서 주어진 식은 $(${X.times(a).plus(Y.times(b)).tex})^3$이고 $a+b=${a + b}$이다.`,
          ],
          wrong: split(
            a + b,
            [
              [a - b, "둘째 항의 부호를 반대로 보았다."],
              [a * b, "두 수의 합이 아니라 곱을 구했다."],
              [-a - b, "두 수의 부호를 모두 반대로 보았다."],
              [a ** 3 + b ** 3, "세제곱의 계수를 그대로 더했다."],
              [a + b + 1, "두 수의 덧셈을 잘못했다."],
            ],
            under,
          ),
        };
      },
      check([F]) {
        const f = E(F);
        const hit = only(
          range(-9, 9).flatMap((a) =>
            range(-9, 9)
              .filter((b) => same(power(E(`(${a})x+(${b})y`), 3), f))
              .map((b) => [a, b]),
          ),
        );
        const [a, b] = hit;
        return res(
          a + b,
          eq("a", a),
          eq("b", b),
          eq("3a^2b", int(rat(coefOf(f, "x^2y")))),
          eq("3ab^2", int(rat(coefOf(f, "xy^2")))),
        );
      },
    }),
    spec({
      key: "six-terms-into-one-square",
      format: "단답형",
      difficulty: "기본",
      title: "여섯 항의 식을 세 항의 합의 제곱으로 고치기",
      ability: "understanding",
      plan: "한 문자가 든 항의 계수에서 다른 두 문자의 계수를 부호까지 정한다.",
      why: "두 항씩 곱한 항에서 계수의 부호를 읽는 한 가지 판단으로 풀린다.",
      concepts: [1],
      pre: [SQUARE, EXPAND],
      prompt:
        "다항식 $@$를 인수분해하면 $(x+ay+bz)^2$일 때, 상수 $a$, $b$에 대하여 $a-b$의 값을 구하시오.",
      args: [
        [2, -3],
        [-1, 4],
        [3, 5],
        [-2, -5],
        [4, -1],
      ],
      make(a, b) {
        const L3 = X.plus(Y.times(a)).plus(Z.times(b));
        const F = L3.pow(2);
        return {
          branch: a * b > 0 ? "두 계수의 부호가 같음" : "두 계수의 부호가 다름",
          slots: [F.tex],
          answer: `$${a - b}$`,
          steps: [
            `$(x+ay+bz)^2$을 전개하면 $xy$의 계수는 $2a$, $xz$의 계수는 $2b$, $yz$의 계수는 $2ab$이다.`,
            `$xy$의 계수를 비교하면 $2a=${2 * a}$에서 $a=${a}$이고, $xz$의 계수를 비교하면 $2b=${2 * b}$에서 $b=${b}$이다.`,
            `$2ab=2\\times ${wrap(a)}\\times ${wrap(b)}=${2 * a * b}$는 $yz$의 계수와 같고, $a^2=${a * a}$, $b^2=${b * b}$는 각각 $y^2$, $z^2$의 계수와 같다. 따라서 주어진 식은 $(${L3.tex})^2$이고 $a-b=${a - b}$이다.`,
          ],
        };
      },
      check([F]) {
        const f = E(F);
        const [a, b] = ["xy", "xz"].map((m) => int(rat(coefOf(f, m))) / 2);
        need(same(power(E(`x+(${a})y+(${b})z`), 2), f));
        return res(
          a - b,
          eq("a", a),
          eq("b", b),
          eq("2ab", int(rat(coefOf(f, "yz")))),
        );
      },
    }),
    spec({
      key: "common-factor-before-cubes",
      format: "단답형",
      difficulty: "기본",
      title: "공통인수를 묶은 뒤의 세제곱",
      ability: "calculation",
      plan: "공통인 단항식을 먼저 묶고 남은 식에 세제곱의 합이나 차의 공식을 쓴다.",
      why: "공통인수로 묶는 계산과 공식 하나를 차례로 쓰면 된다.",
      concepts: [2],
      pre: [COMMON, "m2-01-08-c5"],
      prompt:
        "다항식 $@$를 인수분해하면 $ax(x+b)(x^2+cx+d)$일 때, 정수 $a$, $b$, $c$, $d$에 대하여 $a+b+c+d$의 값을 구하시오.",
      args: [
        [2, 2],
        [3, -3],
        [-2, 4],
        [5, -1],
        [-1, -5],
      ],
      make(a, b) {
        const F = C(a, 0, 0, a * b ** 3, 0);
        const out = a + b * b;
        return {
          branch: b > 0 ? "묶은 식이 세제곱의 합" : "묶은 식이 세제곱의 차",
          slots: [F.tex],
          answer: `$${out}$`,
          steps: [
            `두 항에 공통으로 들어 있는 $${X.times(a).tex}$를 묶으면 $${F.tex}=${X.times(a).tex}(x^3${sgn(b ** 3)})$이다.`,
            `$${Math.abs(b) ** 3}=${Math.abs(b)}^3$이므로 $x^3${sgn(b ** 3)}=(x${sgn(b)})(${C(1, -b, b * b).tex})$이다.`,
            `따라서 $a=${a}$, $b=${b}$, $c=${-b}$, $d=${b * b}$이고, 네 수의 합은 $${out}$이다.`,
          ],
        };
      },
      check([F]) {
        const f = E(F);
        const a = int(coef(f, "x", 4));
        const b = cubeRoot(int(coef(f, "x", 1)) / a);
        const [c, d] = ints(
          cells(minus(f, product(E(`(${a})x`), E(`x+(${b})`), E("x^2+cx+d"))), [
            "x",
          ]),
          ["c", "d"],
        );
        return res(
          a + b + c + d,
          eq("a", a),
          eq("b", b),
          eq("c", c),
          eq("d", d),
        );
      },
    }),
    spec({
      key: "explain-the-fourth-power-formula",
      format: "서술형",
      difficulty: "기본",
      title: "네제곱식의 인수분해 공식 설명하기",
      ability: "reasoning",
      plan: "같은 항을 더하고 빼서 제곱의 차를 만들고, 얻은 식에 알맞은 식을 대입한다.",
      why: "완전제곱식을 만들기 위해 더한 항을 다시 빼는 까닭만 설명하면 된다.",
      concepts: [5],
      pre: [GAP, SQUARE],
      prompt:
        "$a^4+a^2b^2+b^4$을 $(a^2+b^2)^2$과 견주어 두 이차식의 곱으로 인수분해하고, 이를 이용하여 다항식 $@$를 인수분해하시오. 그 과정도 서술하시오.",
      args: [
        [1, 2],
        [2, 1],
        [1, 3],
        [3, 1],
        [2, 3],
      ],
      make(p, k) {
        const F = C(p ** 4, 0, (p * k) ** 2, 0, k ** 4);
        const [U, W] = [C(p * p, p * k, k * k), C(p * p, -p * k, k * k)];
        const A = X.times(p).tex;
        return {
          branch: p === 1 ? "문자를 그대로 대입함" : "문자의 배수를 대입함",
          slots: [F.tex],
          answer: `$${prod(U, W)}$`,
          steps: [
            [
              `$(a^2+b^2)^2=a^4+2a^2b^2+b^4$이므로 주어진 식은 여기에서 $a^2b^2$을 뺀 것이다. 즉 $a^4+a^2b^2+b^4=(a^2+b^2)^2-(ab)^2$이다.`,
              `$a^2b^2$을 더하고 빼는 생각을 하였다.`,
              `두 이차식의 곱을 전개하여 처음 식이 됨을 보여도 된다.`,
              `$a^4+a^2b^2+b^4$을 $(a^2+b^2)^2$과 같다고 보았다.`,
            ],
            [
              `제곱의 차를 합과 차의 곱으로 고치면 $a^4+a^2b^2+b^4=(a^2+ab+b^2)(a^2-ab+b^2)$이다.`,
              `두 인수 가운데 하나를 바르게 썼다.`,
              `$a^2+b^2$을 한 문자로 놓고 인수분해하여도 된다.`,
              `두 인수의 가운데 항의 부호를 같게 썼다.`,
            ],
            [
              `$${F.tex}=${pw(X.times(p), 4)}+${pw(X.times(p), 2)}\\times ${k}^2+${k}^4$이므로 $a=${A}$, $b=${k}$를 대입할 수 있다.`,
              `네제곱인 두 항에서 대입할 식을 찾았다.`,
              `$${F.tex}$에 직접 같은 항을 더하고 빼어도 된다.`,
              `가운데 항이 맞는지 확인하지 않았다.`,
            ],
            [
              `이때 $a^2+ab+b^2=${U.tex}$, $a^2-ab+b^2=${W.tex}$이다.`,
              `한 인수에 바르게 대입하였다.`,
              `전개하여 계수를 비교하여도 된다.`,
              `$a^2$에 대입할 때 $x$의 계수를 제곱하지 않았다.`,
            ],
            `따라서 $${F.tex}=${prod(U, W)}$이다.`,
          ],
        };
      },
      check([F]) {
        const f = E(F);
        const p = base(int(coef(f, "x", 4)), 4);
        const k = base(int(coef(f, "x", 0)), 4);
        const mid = only(
          range(1, 99).filter((m) =>
            same(
              times(
                E(`${p * p}x^2+${m}x+${k * k}`),
                E(`${p * p}x^2-${m}x+${k * k}`),
              ),
              f,
            ),
          ),
        );
        const [u, w] = ["+", "-"].map((s) =>
          E(`${p * p}x^2${s}${mid}x+${k * k}`),
        );
        return res(
          times(u, w),
          E("a^4+a^2b^2+b^4-0"),
          times(E("a^2+ab+b^2"), E("a^2-ab+b^2")),
          [eq("a", E(`${p}x`)), eq("b", k)],
          [eq("a^2+ab+b^2", u), eq("a^2-ab+b^2", w)],
        );
      },
    }),
    spec({
      key: "match-the-three-letter-formula",
      format: "서술형",
      difficulty: "기본",
      title: "세 문자의 공식에 맞추어 인수분해하기",
      ability: "understanding",
      plan: "세제곱인 세 항을 찾아 공식의 세 문자에 맞추고 남은 항으로 확인한다.",
      why: "세 세제곱을 찾아 공식의 문자에 대입하는 과정만 설명하면 된다.",
      concepts: [4],
      pre: [PUT, POWER],
      prompt:
        "공식 $a^3+b^3+c^3-3abc=(a+b+c)(a^2+b^2+c^2-ab-bc-ca)$를 이용하여 다항식 $@$를 인수분해하려고 한다. $a=x$일 때 $b$에 $y$가 든 식, $c$에 수를 맞추어 인수분해하고, 그 과정을 서술하시오.",
      args: [
        [2, 3],
        [-1, 2],
        [3, -1],
        [1, 4],
        [-2, -3],
      ],
      make(p, k) {
        const [b, c] = [Y.times(p), P.num(k)];
        const S = X.plus(b).plus(c);
        const T3 = triple(X, b, c);
        const F = S.times(T3);
        const pair = X.times(Y).times(-3 * p * k);
        return {
          branch:
            p * k > 0
              ? "두 문자의 곱의 계수가 음수"
              : "두 문자의 곱의 계수가 양수",
          slots: [F.tex],
          answer: `$${prod(S, T3)}$`,
          steps: [
            [
              `$${cube(b).tex}=(${b.tex})^3$, $${k ** 3}=${wrap(k)}^3$이므로 $a=x$, $b=${b.tex}$, $c=${k}$로 놓을 수 있다.`,
              `두 세제곱 가운데 하나의 밑을 바르게 찾았다.`,
              `한 문자에 대하여 정리한 뒤 일차식인 인수를 찾아도 된다.`,
              `세제곱의 밑을 정할 때 부호를 빠뜨렸다.`,
            ],
            [
              `이때 $-3abc=-3\\times x\\times ${b.par.startsWith("-") ? `(${b.tex})` : b.tex}\\times ${wrap(k)}=${pair.tex}$로 남은 항과 일치하므로 공식을 쓸 수 있다.`,
              `남은 항과 견주어야 함을 알았다.`,
              `공식의 우변에 대입하고 전개하여 확인해도 된다.`,
              `남은 항을 확인하지 않고 공식을 썼다.`,
            ],
            [
              `첫째 인수는 $a+b+c=${S.tex}$이다.`,
              `세 식을 더하려고 하였다.`,
              `$x=${b.plus(c).times(-1).tex}$를 대입한 값이 $0$임을 이용해도 된다.`,
              `셋째 문자의 부호를 반대로 썼다.`,
            ],
            [
              `둘째 인수는 $a^2+b^2+c^2-ab-bc-ca=${T3.tex}$이다.`,
              `제곱인 세 항을 바르게 썼다.`,
              `주어진 식을 첫째 인수로 나누어 구해도 된다.`,
              `두 문자씩 곱한 항의 부호를 잘못 썼다.`,
            ],
            `따라서 $${F.tex}=${prod(S, T3)}$이다.`,
          ],
        };
      },
      check([F]) {
        const f = E(F);
        const p = cubeRoot(int(rat(coefOf(f, "y^3"))));
        const k = cubeRoot(int(put(put(f, "x", 0), "y", 0)));
        const s = E(`x+(${p})y+(${k})`);
        const form = E("x^2+dxy+ey^2+gx+hy+i");
        const vs = ints(cells(minus(f, times(s, form)), ["x", "y"]), [
          "d",
          "e",
          "g",
          "h",
          "i",
        ]);
        const t = ["d", "e", "g", "h", "i"].reduce(
          (e, l, i) => put(e, l, vs[i]),
          form,
        );
        return res(
          times(s, t),
          [eq("b", E(`(${p})y`)), eq("c", k)],
          eq("-3abc", scale(E("xy"), int(rat(coefOf(f, "xy"))))),
          eq("a+b+c", s),
          eq("a^2+b^2+c^2-ab-bc-ca", t),
        );
      },
    }),
    /* ── 응용 ── */
    spec({
      key: "not-a-factor-of-sixth-powers",
      format: "객관식",
      difficulty: "응용",
      title: "여섯제곱의 차에서 인수가 아닌 것",
      ability: "understanding",
      plan: "여섯제곱의 차를 세제곱의 차로 보기 전에 제곱의 차로 보고 두 번 나누어 인수분해한다.",
      why: "제곱의 차와 세제곱의 합, 차를 이어서 써야 모든 인수가 드러난다.",
      concepts: [2],
      pre: [GAP, POWER],
      prompt: "다음 중 다항식 $@$의 인수가 아닌 것은?",
      args: [
        [1, 2, 0, 0],
        [1, 1, 1, 1],
        [2, 1, 0, 2],
        [1, 3, 1, 0],
        [1, 2, 1, 1],
      ],
      make(p, k, two, kind) {
        const A = X.times(p);
        const B = two ? Y.times(k) : P.num(k);
        const F = A.pow(6).minus(B.pow(6));
        const [m, s] = [A.minus(B), A.plus(B)];
        const [M, S] = [mate(A, B.times(-1)), mate(A, B)];
        const out = [
          A.pow(2).plus(B.pow(2)),
          A.pow(2).plus(A.times(B).times(2)).plus(B.pow(2)),
          A.pow(2).minus(A.times(B).times(2)).plus(B.pow(2)),
        ][kind];
        const wrong: Wrong[] = [
          [M.tex, "세제곱의 차에서 나오는 이차식을 인수로 보지 않았다."],
          [S.tex, "세제곱의 합에서 나오는 이차식을 인수로 보지 않았다."],
          [m.times(s).tex, "두 일차식의 곱도 인수임을 놓쳤다."],
          [
            cube(A).plus(cube(B)).tex,
            "제곱의 차로 처음 나눈 식을 인수로 보지 않았다.",
          ],
        ];
        return {
          branch: two ? "문자가 둘인 식" : "문자가 하나인 식",
          slots: [F.tex],
          answer: `$${out.tex}$`,
          steps: [
            `$${F.tex}=(${cube(A).tex})^2-(${cube(B).tex})^2$이므로 제곱의 차로 보면 $${prod(cube(A).plus(cube(B)), cube(A).minus(cube(B)))}$이다.`,
            `세제곱의 합과 차를 다시 인수분해하면 $${cube(A).plus(cube(B)).tex}=${prod(s, S)}$, $${cube(A).minus(cube(B)).tex}=${prod(m, M)}$이다. 따라서 주어진 식은 $${prod(s, m, S, M)}$이다.`,
            `인수는 이 네 식 가운데 몇 개를 곱한 식이다. $${prod(s, m)}=${m.times(s).tex}$는 인수이지만, $${out.tex}$는 ${kind ? `$${prod(kind === 1 ? s : m, kind === 1 ? s : m)}$으로 같은 일차식이 두 번 곱해진 식이므로` : `네 식의 어떤 곱으로도 나타낼 수 없으므로`} 인수가 아니다.`,
          ],
          wrong,
        };
      },
      check([F], _, choices) {
        const two = F.includes("y");
        const f = put(E(F), "y", 1);
        const p = base(int(coef(f, "x", 6)), 6);
        const k = base(-int(coef(f, "x", 0)), 6);
        const hit = only(
          choices.filter((c) => !isNil(divide(f, put(E(bare(c)), "y", 1))[1])),
        );
        const w = two ? "y" : "";
        const w2 = two ? "y^2" : "";
        const quad = (s: number) =>
          E(`${p * p}x^2+(${s * p * k})x${w}+${k * k}${w2}`);
        return res(
          hit,
          times(E(`${p}x+${k}${w}`), quad(-1)),
          times(E(`${p}x-${k}${w}`), quad(1)),
          E(bare(hit)),
        );
      },
    }),
    spec({
      key: "gap-of-two-linear-cubes",
      format: "객관식",
      difficulty: "응용",
      title: "두 일차식의 세제곱의 차",
      ability: "calculation",
      plan: "두 일차식을 각각 한 문자로 보고 세제곱의 차의 공식을 쓴 뒤 정리한다.",
      why: "일차식을 한 문자로 보는 판단과 세 이차식을 더하는 계산이 이어진다.",
      concepts: [2],
      pre: ["m3-02-03-c2", EXPAND],
      prompt:
        "다항식 $(@)^3-(@)^3$을 인수분해하면 $(x+a)(bx^2+cx+d)$일 때, 상수 $a$, $b$, $c$, $d$에 대하여 $b+c+d$의 값은?",
      args: [
        [3, 1, 2],
        [1, -2, 1],
        [-1, 2, 3],
        [5, 2, 0],
        [-3, -1, 4],
      ],
      make(a, b, under) {
        const [A, B] = [C(2, a), C(1, b)];
        const M = mate(A, B.times(-1));
        const out = M.put("x", 1).n;
        const one = (f: P) => f.put("x", 1).n;
        return {
          branch: sign(a - b, "일차식인 인수의 상수항"),
          slots: [A.tex, B.tex],
          answer: `$${out}$`,
          steps: [
            `$A=${A.tex}$, $B=${B.tex}$라 하면 주어진 식은 $A^3-B^3=(A-B)(A^2+AB+B^2)$이다.`,
            `$A-B=(${A.tex})-(${B.tex})=${A.minus(B).tex}$이고, $A^2=${A.pow(2).tex}$, $AB=${A.times(B).tex}$, $B^2=${B.pow(2).tex}$이므로 $A^2+AB+B^2=${M.tex}$이다.`,
            `따라서 주어진 식은 $${prod(A.minus(B), M)}$이고, $b=${M.at("x", 2).n}$, $c=${M.at("x", 1).n}$, $d=${M.at("x", 0).n}$이므로 $b+c+d=${out}$이다.`,
          ],
          wrong: split(
            out,
            [
              [one(mate(A, B)), "가운데 항 AB의 부호를 반대로 썼다."],
              [one(A.pow(2).plus(B.pow(2))), "가운데 항 AB를 빠뜨렸다."],
              [
                one(A.pow(2).plus(A.times(B).times(2)).plus(B.pow(2))),
                "가운데 항을 완전제곱식처럼 두 배로 썼다.",
              ],
              [out + a - b, "일차식인 인수의 상수항까지 더했다."],
              [out + 1, "동류항을 정리하는 계산이 틀렸다."],
            ],
            under,
          ),
        };
      },
      check([a, b]) {
        const f = minus(power(E(a), 3), power(E(b), 3));
        const line = minus(E(a), E(b));
        need(int(coef(line, "x", 1)) === 1);
        const [m, left] = divide(f, line);
        need(isNil(left));
        return res(
          at(m, "x", 1),
          line,
          m,
          ...["b", "c", "d"].map((l, i) => eq(l, int(coef(m, "x", 2 - i)))),
        );
      },
    }),
    spec({
      key: "group-cubes-with-linear-terms",
      format: "단답형",
      difficulty: "응용",
      title: "세제곱의 묶음과 일차식의 묶음",
      ability: "problem_solving",
      plan: "세제곱인 두 항과 일차인 두 항을 따로 묶어 공통인 일차식을 찾는다.",
      why: "항을 두 묶음으로 나누는 방법을 정하고 공통인수로 다시 묶어야 한다.",
      concepts: [2],
      pre: ["m3-02-03-c4", COMMON],
      prompt:
        "다항식 $@$를 인수분해하면 $(@)(x^2+axy+by^2+c)$일 때, 상수 $a$, $b$, $c$에 대하여 $a+b+c$의 값을 구하시오.",
      args: [
        [2, 3],
        [-3, 5],
        [1, -4],
        [-2, -7],
        [4, 2],
      ],
      make(p, m) {
        const L2 = X.plus(Y.times(p));
        const M = mate(X, Y.times(p));
        const F = cube(X)
          .plus(cube(Y.times(p)))
          .plus(L2.times(m));
        const out = -p + p * p + m;
        return {
          branch: p > 0 ? "세제곱의 합을 묶음" : "세제곱의 차를 묶음",
          slots: [F.tex, L2.tex],
          answer: `$${out}$`,
          steps: [
            `세제곱인 두 항을 묶으면 $${cube(X).plus(cube(Y.times(p))).tex}=${prod(L2, M)}$이고, 일차인 두 항을 묶으면 $${L2.times(m).tex}=${m}(${L2.tex})$이다.`,
            `두 묶음에 공통인 인수 $${L2.tex}$로 다시 묶으면 주어진 식은 $${prod(L2, M.plus(m))}$이다.`,
            `$x^2+axy+by^2+c$와 비교하면 $a=${-p}$, $b=${p * p}$, $c=${m}$이므로 $a+b+c=${out}$이다.`,
          ],
        };
      },
      check([F, L2]) {
        const [a, b, c] = ints(
          cells(minus(E(F), times(E(L2), E("x^2+axy+by^2+c"))), ["x", "y"]),
          ["a", "b", "c"],
        );
        return res(a + b + c, eq("a", a), eq("b", b), eq("c", c));
      },
    }),
    spec({
      key: "three-cubes-with-zero-sum",
      format: "단답형",
      difficulty: "응용",
      title: "합이 0인 세 일차식의 세제곱",
      ability: "reasoning",
      plan: "세 식의 합이 0임을 찾아 세 세제곱의 합을 세 식의 곱으로 바꾼다.",
      why: "세 일차식의 합이 0이라는 숨은 관계를 확인하고 공식을 써야 한다.",
      concepts: [4],
      pre: ["m2-01-07-c2", PUT],
      prompt:
        "다항식 $(@)^3+(@)^3-(@)^3$을 인수분해하면 $p(x+q)(2x+r)(3x+s)$일 때, 정수 $p$, $q$, $r$, $s$에 대하여 $p+q+r+s$의 값을 구하시오.",
      args: [
        [-1, 3],
        [2, -3],
        [4, 1],
        [-3, -1],
        [1, 7],
      ],
      make(a, b) {
        const [A, B] = [C(1, a), C(2, b)];
        const D = A.plus(B);
        const out = -3 + 2 * (a + b);
        return {
          branch: sign(a * b, "두 상수항의 곱"),
          slots: [A.tex, B.tex, D.tex],
          answer: `$${out}$`,
          steps: [
            `$A=${A.tex}$, $B=${B.tex}$, $K=-(${D.tex})$라 하면 주어진 식은 $A^3+B^3+K^3$이고, $(${A.tex})+(${B.tex})=${D.tex}$이므로 $A+B+K=0$이다.`,
            `$A^3+B^3+K^3-3ABK=(A+B+K)(A^2+B^2+K^2-AB-BK-KA)$의 우변이 $0$이므로 $A^3+B^3+K^3=3ABK$이다.`,
            `따라서 주어진 식은 $-3(${A.tex})(${B.tex})(${D.tex})$이다. $p=-3$, $q=${a}$, $r=${b}$, $s=${a + b}$이므로 구하는 값은 $${out}$이다.`,
          ],
        };
      },
      check([A, B, D]) {
        const f = minus(plus(power(E(A), 3), power(E(B), 3)), power(E(D), 3));
        const hits = range(-9, 9).filter((v) =>
          isNil(divide(f, E(`x+(${v})`))[1]),
        );
        const q0 = only(hits);
        const r = only(
          range(-19, 19).filter(
            (v) => v % 2 !== 0 && isNil(divide(f, E(`2x+(${v})`))[1]),
          ),
        );
        const s = only(
          range(-19, 19).filter(
            (v) => v % 3 !== 0 && isNil(divide(f, E(`3x+(${v})`))[1]),
          ),
        );
        const p = int(
          divide(f, product(E(`x+(${q0})`), E(`2x+(${r})`), E(`3x+(${s})`)))[0],
        );
        return res(
          p + q0 + r + s,
          eq("p", p),
          eq("q", q0),
          eq("r", r),
          eq("s", s),
        );
      },
    }),
    spec({
      key: "split-a-number-by-the-fourth-power",
      format: "서술형",
      difficulty: "응용",
      title: "네제곱식의 인수분해로 자연수 나누기",
      ability: "problem_solving",
      plan: "식을 인수분해하고 주어진 수를 그 식의 값으로 읽어 두 인수의 값을 구한다.",
      why: "수를 식의 값으로 바꾸어 보는 해석과 인수분해를 이어야 한다.",
      concepts: [5, 6],
      pre: [GAP, "m3-02-03-c3"],
      prompt:
        "자연수 $n$에 대하여 $n^4+n^2+1$을 두 이차식의 곱으로 인수분해하고, $@$을 이 두 이차식의 값의 곱으로 나타내시오. 그 과정도 서술하시오.",
      args: [[10], [9], [12], [20], [7]],
      make(v) {
        const N = v ** 4 + v * v + 1;
        const [a, b] = [v * v + v + 1, v * v - v + 1];
        return {
          branch:
            v % 10 === 0
              ? "자릿값에서 수가 바로 보임"
              : "네제곱수를 견주어 수를 찾음",
          slots: [N],
          answer: `$${a}\\times ${b}$`,
          steps: [
            [
              `$n^4+n^2+1=(n^4+2n^2+1)-n^2=(n^2+1)^2-n^2$이다.`,
              `$n^2$을 더하고 빼어 완전제곱식을 만들었다.`,
              `$a^4+a^2b^2+b^4$의 인수분해 공식을 바로 써도 된다.`,
              `$n^4+n^2+1$을 완전제곱식으로 보았다.`,
            ],
            [
              `제곱의 차를 인수분해하면 $n^4+n^2+1=(n^2+n+1)(n^2-n+1)$이다.`,
              `한 인수를 바르게 썼다.`,
              `우변을 전개하여 확인하여도 된다.`,
              `두 인수의 상수항의 부호를 잘못 썼다.`,
            ],
            [
              v % 10 === 0
                ? `$${N}=${v ** 4}+${v * v}+1$이고 $${v ** 4}=${v}^4$, $${v * v}=${v}^2$이므로 $n=${v}$일 때의 값이다.`
                : `$${v}^4=${v ** 4}$이 $${N}$보다 작은 가장 큰 네제곱수이고 $${N}-${v ** 4}=${v * v + 1}=${v}^2+1$이므로 $n=${v}$일 때의 값이다.`,
              `주어진 수에 가까운 네제곱수를 찾았다.`,
              `$n^2(n^2+1)=${N - 1}$로 고쳐 $n$의 값을 찾아도 된다.`,
              `$n$의 값을 어림하고 확인하지 않았다.`,
            ],
            [
              `이때 $n^2+n+1=${a}$, $n^2-n+1=${b}$이다.`,
              `한 인수의 값을 구하였다.`,
              `주어진 수를 한 인수로 나누어 다른 인수를 구해도 된다.`,
              `$n^2-n+1$의 값을 구할 때 뺄셈을 잘못하였다.`,
            ],
            `따라서 두 이차식의 값의 곱으로 나타내면 $${N}=${a}\\times ${b}$이다.`,
          ],
        };
      },
      check([N]) {
        const v = int(N);
        const k = only(range(2, 60).filter((m) => m ** 4 + m * m + 1 === v));
        return res(
          v,
          minus(power(E("n^2+1"), 2), E("n^2")),
          times(E("n^2+n+1"), E("n^2-n+1")),
          eq("n", k),
          [eq("n^2+n+1", k * k + k + 1), eq("n^2-n+1", v / (k * k + k + 1))],
        );
      },
    }),
    spec({
      key: "box-with-the-volume-of-two-cubes",
      format: "서술형",
      difficulty: "응용",
      title: "두 정육면체와 부피가 같은 직육면체",
      ability: "problem_solving",
      plan: "두 부피를 더하거나 뺀 식을 인수분해하여 높이를 찾고 길이에서 값을 되찾는다.",
      why: "부피를 식으로 바꾸고 인수분해한 식에서 높이를 읽은 뒤 방정식을 풀어야 한다.",
      concepts: [2],
      pre: ["m1-07-04-c2", EQUATION],
      prompt: [
        "한 모서리의 길이가 각각 $@$, $@$인 두 정육면체의 부피의 합과 부피가 같은 직육면체가 있다. 이 직육면체의 밑넓이가 $@$일 때 높이를 $x$에 대한 식으로 나타내고, 높이가 $@$일 때 $x$의 값과 이 직육면체의 부피를 구하시오. 그 과정도 서술하시오.",
        "한 모서리의 길이가 $@$인 정육면체에서 한 모서리의 길이가 $@$인 정육면체를 잘라 내고 남은 입체와 부피가 같은 직육면체가 있다. 이 직육면체의 밑넓이가 $@$일 때 높이를 $x$에 대한 식으로 나타내고, 높이가 $@$일 때 $x$의 값과 이 직육면체의 부피를 구하시오. 그 과정도 서술하시오.",
      ],
      args: [
        [2, 3, 2],
        [1, -2, 5],
        [3, 1, 2],
        [2, -1, 3],
        [1, 4, 3],
      ],
      make(p, k, v) {
        const [A, B] = [X.times(p), P.num(Math.abs(k))];
        const H = A.plus(k);
        const M = mate(A, P.num(k));
        const F = H.times(M);
        const h = H.put("x", v).n;
        const vol = F.put("x", v).n;
        const verb = k > 0 ? "더하면" : "빼면";
        return {
          form: k > 0 ? 0 : 1,
          branch: k > 0 ? "부피를 더하는 경우" : "부피를 빼는 경우",
          slots: [A.tex, B.tex, M.tex, h],
          answer: `높이 $${H.tex}$, $x=${v}$, 부피 $${vol}$`,
          steps: [
            [
              `두 정육면체의 부피는 각각 $${p === 1 ? "x^3" : `${pw(A, 3)}=${cube(A).tex}`}$, $${B.tex}^3=${B.n ** 3}$이므로 두 부피를 ${verb} $${F.tex}$이다.`,
              `한 정육면체의 부피를 식으로 나타내었다.`,
              `문자에 수를 넣어 부피의 관계를 먼저 살펴도 된다.`,
              `모서리의 길이에서 $x$의 계수를 세제곱하지 않았다.`,
            ],
            [
              `세제곱의 ${k > 0 ? "합을" : "차를"} 인수분해하면 $${F.tex}=${prod(H, M)}$이다.`,
              `일차식인 인수를 바르게 썼다.`,
              `부피를 밑넓이로 직접 나누어도 된다.`,
              `이차식의 가운데 항의 부호를 잘못 썼다.`,
            ],
            [
              `직육면체의 부피는 밑넓이와 높이의 곱이고 밑넓이가 $${M.tex}$이므로 높이는 $${H.tex}$이다.`,
              `부피를 밑넓이로 나누어야 함을 알았다.`,
              `밑넓이에 높이를 곱한 식을 전개하여 확인하여도 된다.`,
              `밑넓이와 높이를 바꾸어 답하였다.`,
            ],
            [
              `높이가 $${h}$이면 $${H.tex}=${h}$이므로 $x=${v}$이다. 이때 밑넓이는 $${M.put("x", v).n}$이므로 부피는 $${M.put("x", v).n}\\times ${h}=${vol}$이다.`,
              `$x$의 값을 구하였다.`,
              `$x$의 값을 두 정육면체의 부피에 대입하여도 된다.`,
              `밑넓이에 $x$의 값을 잘못 대입하였다.`,
            ],
            `구한 $x$의 값에서 두 정육면체의 모서리의 길이는 $${p * v}$, $${B.n}$으로 모두 양수${k < 0 ? "이고 앞의 길이가 더 길" : "이"}므로 문제의 뜻에 맞는다.`,
          ],
        };
      },
      check([A, B, M, h], form) {
        const cubes = [A, B].map((t) => power(E(t), 3));
        const f = form ? minus(cubes[0], cubes[1]) : plus(cubes[0], cubes[1]);
        const [H, left] = divide(f, E(M));
        need(isNil(left));
        const [v] = ints([minus(H, E(h))], ["x"]);
        need(v > 0 && at(E(A), "x", v) > (form ? int(B) : 0));
        const vol = at(f, "x", v);
        const text = [1, 0].map((e) => int(coef(H, "x", e)));
        return res(
          `높이 $(${text[0]})x+(${text[1]})$, $x=${v}$, 부피 $${vol}$`,
          f,
          times(H, E(M)),
          H,
          [eq("x", v), at(E(M), "x", v), vol],
        );
      },
    }),
    /* ── 심화하 ── */
    spec({
      key: "signs-inside-a-three-term-square",
      format: "객관식",
      difficulty: "심화하",
      title: "부호를 모르는 세 항의 합의 제곱",
      ability: "reasoning",
      plan: "제곱인 항에서 계수의 부호를 네 경우로 나누고 곱의 항의 계수를 모두 비교한다.",
      why: "두 계수의 부호가 셋째 계수까지 정하므로 네 경우를 빠짐없이 살펴야 한다.",
      concepts: [1],
      pre: [ROOT, SQUARE],
      prompt: [
        "다항식 $x^2+@y^2+@z^2+axy+byz+czx$가 $x$의 계수가 $1$인 일차식의 제곱으로 인수분해될 때, 상수 $a$, $b$, $c$에 대하여 $a+b+c$의 최솟값은?",
        "다항식 $x^2+@y^2+@z^2+axy+byz+czx$가 $x$의 계수가 $1$인 일차식의 제곱으로 인수분해될 때, 상수 $a$, $b$, $c$에 대하여 $a+b+c$의 최댓값과 최솟값의 합은?",
      ],
      args: [
        [2, 3, 0, 1],
        [3, 4, 1, 2],
        [2, 5, 1, 3],
        [3, 5, 0, 2],
        [4, 5, 0, 3],
      ],
      make(p, k, form, under) {
        const signs = [
          [1, 1],
          [1, -1],
          [-1, 1],
          [-1, -1],
        ];
        const vs = signs.map(
          ([s, t]) => 2 * s * p + 2 * s * t * p * k + 2 * t * k,
        );
        const [lo, hi] = [Math.min(...vs), Math.max(...vs)];
        const out = form ? lo + hi : lo;
        return {
          form,
          branch: form ? "최댓값과 최솟값을 모두 구함" : "최솟값만 구함",
          slots: [p * p, k * k],
          answer: `$${out}$`,
          steps: [
            `$x$의 계수가 $1$인 일차식을 $x+my+nz$라 하면 $y^2$과 $z^2$의 계수에서 $m^2=${p * p}$, $n^2=${k * k}$이므로 $m$은 $${p}$ 또는 $${-p}$이고, $n$은 $${k}$ 또는 $${-k}$이다.`,
            `$(x+my+nz)^2$에서 $a=2m$, $b=2mn$, $c=2n$이므로 $a+b+c=2m+2mn+2n$이다. $b$의 부호는 $m$과 $n$의 부호로 정해지므로 세 계수의 부호를 따로 고를 수는 없다.`,
            `$(m, n)$이 차례로 ${signs.map(([s, t]) => `$${pt(s * p, t * k)}$`).join(", ")}일 때 $a+b+c$의 값은 차례로 ${list(vs)}이다.`,
            form
              ? `따라서 최댓값은 $${hi}$, 최솟값은 $${lo}$이고 두 값의 합은 $${out}$이다.`
              : `따라서 구하는 최솟값은 $${lo}$이다.`,
          ],
          wrong: split(
            out,
            [
              [
                form ? 0 : -2 * p - 2 * p * k - 2 * k,
                "세 계수의 부호를 서로 관계없이 고를 수 있다고 보았다.",
              ],
              [vs[3], "두 계수가 모두 음수인 경우만 살폈다."],
              [vs[2], "네 경우 가운데 한 경우만 계산했다."],
              [form ? hi : vs[1], "네 경우의 값을 모두 견주지 않았다."],
              [out / 2, "두 항의 곱의 계수에 2를 곱하지 않았다."],
              [out + 2, "네 경우의 값을 잘못 계산했다."],
            ],
            under,
          ),
        };
      },
      check([u, w], form) {
        const f = (m: number, k: number) => power(E(`x+(${m})y+(${k})z`), 2);
        const [p, k] = [u, w].map((v) => base(int(v), 2));
        const vs = [p, -p].flatMap((m) =>
          [k, -k].map((l) =>
            ["xy", "yz", "xz"].reduce(
              (s, t) => s + int(rat(coefOf(f(m, l), t))),
              0,
            ),
          ),
        );
        const [lo, hi] = [Math.min(...vs), Math.max(...vs)];
        return res(
          form ? lo + hi : lo,
          eq("m^2", p * p),
          eq("n^2", k * k),
          ...vs,
        );
      },
    }),
    spec({
      key: "positive-numbers-forced-equal",
      format: "객관식",
      difficulty: "심화하",
      title: "세 세제곱의 관계식이 정하는 세 양수",
      ability: "reasoning",
      plan: "한쪽으로 옮긴 식을 인수분해하고 양수 조건으로 0이 되는 인수를 가린다.",
      why: "두 인수 가운데 하나를 양수 조건으로 없애고 제곱의 합이 0임을 써야 한다.",
      concepts: [4],
      pre: [ZERO, "m2-03-02-c2"],
      prompt:
        "세 양수 $a$, $b$, $c$가 $a^3+@b^3+@c^3=@abc$, $a+b+c=@$을 만족시킬 때, $abc$의 값은?",
      args: [
        [2, 3, 6, 2],
        [1, 2, 4, 1],
        [2, 2, 6, 3],
        [1, 3, 3, 0],
        [2, 4, 8, 4],
      ],
      make(p, k, t, under) {
        const [a, b, c] = [t, t / p, t / k];
        const out = a * b * c;
        const S = a + b + c;
        const [B, D] = [V("b").times(p).tex, V("c").times(k).tex];
        return {
          branch:
            p === 1 || p === k
              ? "두 문자의 값이 같음"
              : "세 문자의 값이 모두 다름",
          slots: [p ** 3, k ** 3, 3 * p * k, S],
          answer: `$${out}$`,
          steps: [
            `${p === 1 ? "" : `$${p ** 3}b^3=(${B})^3$, `}$${
              V("c")
                .pow(3)
                .times(k ** 3).tex
            }=(${D})^3$, $${3 * p * k}abc=3\\times a\\times ${B}\\times ${D}$이다. 모든 항을 좌변으로 옮겨 인수분해하면 $(a+${B}+${D})\\times \\dfrac{1}{2}\\{(a-${B})^2+(${B}-${D})^2+(${D}-a)^2\\}=0$이다.`,
            `$a$, $b$, $c$가 양수이므로 $a+${B}+${D}$는 $0$이 아니다. 따라서 제곱의 합이 $0$이고, 세 제곱은 모두 $0$ 이상이므로 $a=${B}=${D}$이다.`,
            `이 값을 $t$라 하면 $a=t$, $b=${V("t").over(p).tex}$, $c=${V("t").over(k).tex}$이고, $a+b+c=${S}$에서 $t=${t}$이다. 따라서 $a=${a}$, $b=${b}$, $c=${c}$이고 $abc=${out}$이다.`,
          ],
          wrong: split(
            out,
            [
              [t ** 3, "세 문자의 값이 모두 같다고 보았다."],
              [a * b + b * c + c * a, "두 문자씩 곱한 값을 더했다."],
              [S * 3, "세 문자의 합에 3을 곱했다."],
              [out * 2, "한 문자의 값을 두 배로 보았다."],
              [out / 2, "한 문자의 값을 반으로 보았다."],
              [out + S, "세 문자의 합을 더했다."],
            ].filter(([v]) => Number.isInteger(v)) as [number, string][],
            under,
          ),
        };
      },
      check([u, w, m, S]) {
        const [p, k] = [u, w].map((v) => cubeRoot(int(v)));
        need(3 * p * k === int(m));
        const [a, b, c] = ints(
          [E(`a-${p}b`), E(`a-${k}c`), minus(E("a+b+c"), E(S))],
          ["a", "b", "c"],
        );
        need(
          a > 0 &&
            a ** 3 + int(u) * b ** 3 + int(w) * c ** 3 === int(m) * a * b * c,
        );
        return res(a * b * c, eq("a", a), eq("b", b), eq("c", c), eq("t", a));
      },
    }),
    spec({
      key: "prime-factors-of-sixth-power-gap",
      format: "단답형",
      difficulty: "심화하",
      title: "여섯제곱에서 1을 뺀 수의 소인수",
      ability: "problem_solving",
      plan: "수를 여섯제곱의 차로 보고 네 인수로 나눈 뒤 저마다 소인수분해한다.",
      why: "큰 수를 직접 나누지 않고 식의 인수분해로 바꾸어 여러 인수의 소인수를 모아야 한다.",
      concepts: [2, 6],
      pre: [PRIMES, "m3-02-03-c3"],
      prompt: "자연수 $@$의 서로 다른 소인수의 합을 구하시오.",
      args: [[5], [4], [6], [8], [10]],
      make(k) {
        const parts = [k - 1, k + 1, k * k + k + 1, k * k - k + 1];
        const ps = primeFactors(k ** 6 - 1);
        const out = ps.reduce((a, b) => a + b, 0);
        const show = (v: number) => {
          let r = v;
          return primeFactors(v)
            .map((q) => {
              let e = 0;
              while (r % q === 0) {
                r /= q;
                e++;
              }
              return e > 1 ? `${q}^${e}` : `${q}`;
            })
            .join("\\times ");
        };
        return {
          branch: k % 2 ? "밑이 홀수" : "밑이 짝수",
          slots: [`${k}^6-1`],
          answer: `$${out}$`,
          steps: [
            `$a^6-1=(a^3+1)(a^3-1)=(a+1)(a-1)(a^2-a+1)(a^2+a+1)$이다. $a=${k}$를 대입하면 $${k}^6-1=${parts[1]}\\times ${parts[0]}\\times ${parts[3]}\\times ${parts[2]}$이다.`,
            `네 수 가운데 소수가 아닌 것을 소인수분해하면 ${[1, 0, 3, 2]
              .filter((i) => !prime(parts[i]))
              .map((i) => `$${parts[i]}=${show(parts[i])}$`)
              .join(", ")}이다.`,
            `겹치는 소인수를 한 번만 세면 서로 다른 소인수는 ${list(ps)}이므로 그 합은 $${out}$이다.`,
          ],
        };
      },
      check([t]) {
        const v = int(t);
        const k = only(range(2, 20).filter((m) => m ** 6 - 1 === v));
        const ps = primes(v);
        return res(
          ps.reduce((a, b) => a + b, 0),
          eq("a", k),
          product(n(k + 1), n(k - 1), n(k * k - k + 1), n(k * k + k + 1)),
          ...ps,
        );
      },
    }),
    spec({
      key: "sum-from-gaps-and-cubes",
      format: "단답형",
      difficulty: "심화하",
      title: "두 차와 세제곱의 관계식으로 구하는 합",
      ability: "calculation",
      plan: "세 수의 차로 이차식인 인수의 값을 구하고 주어진 값에서 합을 되찾는다.",
      why: "이차식인 인수를 차의 제곱으로 바꾸어 모르는 합을 거꾸로 구해야 한다.",
      concepts: [4],
      pre: ["m3-02-01-c9", EQUATION],
      prompt:
        "세 수 $a$, $b$, $c$가 $a-b=@$, $b-c=@$, $a^3+b^3+c^3-3abc=@$을 만족시킬 때, $a+b+c$의 값을 구하시오.",
      args: [
        [2, 1, 9],
        [3, -1, 4],
        [1, 4, -2],
        [-5, 2, 3],
        [-2, -2, 5],
      ],
      make(p, k, S) {
        const T = p * p + p * k + k * k;
        return {
          branch:
            p * k > 0
              ? "세 수가 차례로 놓임"
              : "가운데 문자가 가장 크거나 작음",
          slots: [p, k, S * T],
          answer: `$${S}$`,
          steps: [
            `$a-b=${p}$와 $b-c=${k}$를 변끼리 더하면 $a-c=${p + k}$이므로 $c-a=${-p - k}$이다.`,
            `$a^2+b^2+c^2-ab-bc-ca=\\dfrac{1}{2}\\{(a-b)^2+(b-c)^2+(c-a)^2\\}$이므로 이 값은 $\\dfrac{1}{2}(${p * p}+${k * k}+${(p + k) ** 2})=${T}$이다.`,
            `$a^3+b^3+c^3-3abc=(a+b+c)(a^2+b^2+c^2-ab-bc-ca)$이므로 $${S * T}=(a+b+c)\\times ${T}$이고, $a+b+c=${S}$이다.`,
          ],
        };
      },
      check([p, k, K]) {
        const [u, w, v] = [p, k, K].map((s) => int(s));
        // a=c+u+w, b=c+w를 처음 식에 바로 넣는다. c의 일차식이 된다.
        const a = E(`c+(${u + w})`);
        const b = E(`c+(${w})`);
        const f = minus(
          plus(plus(power(a, 3), power(b, 3)), E("c^3")),
          product(n(3), a, b, E("c")),
        );
        const c = val(
          times(minus(n(v), put(f, "c", 0)), n(1, int(coef(f, "c", 1)))),
        );
        const s = plus(plus(put(a, "c", rat(c)), put(b, "c", rat(c))), rat(c));
        return res(
          int(s),
          eq("c-a", -u - w),
          int(coef(f, "c", 1)) / 3,
          eq("a+b+c", int(s)),
        );
      },
    }),
    spec({
      key: "never-prime-sum-of-cubes",
      format: "서술형",
      difficulty: "심화하",
      title: "소수가 될 수 없는 세제곱의 합",
      ability: "reasoning",
      plan: "인수분해한 두 인수가 모두 1보다 큼을 보이고 두 인수가 소수인 처음 경우를 찾는다.",
      why: "인수분해뿐 아니라 두 인수가 1보다 큼을 모든 자연수에서 보여야 한다.",
      concepts: [2, 6],
      pre: [PRIME, COMPLETE],
      prompt:
        "모든 자연수 $n$에 대하여 $n^3+@$의 값이 소수가 아님을 설명하고, 이 값이 서로 다른 두 소수의 곱이 되는 가장 작은 자연수 $n$과 그때의 두 소수를 구하시오.",
      args: [[2], [3], [5], [7], [8]],
      make(k) {
        const pair = (v: number) => [v + k, v * v - k * v + k * k];
        const ok = (v: number) => {
          const [a, b] = pair(v);
          return prime(a) && prime(b) && a !== b;
        };
        const at0 = span(1, 40).find(ok)!;
        const [a, b] = pair(at0);
        const N = V("n");
        const M = N.pow(2)
          .minus(N.times(k))
          .plus(k * k);
        const why = span(1, at0 - 1).map((v) => {
          const [s, t] = pair(v);
          return !prime(s)
            ? `$n=${v}$이면 $n+${k}=${s}$가 소수가 아니고`
            : !prime(t)
              ? `$n=${v}$이면 $${M.tex}=${t}$가 소수가 아니고`
              : `$n=${v}$이면 두 인수가 모두 $${s}$로 같고`;
        });
        return {
          branch: k % 2 ? "더하는 수가 홀수" : "더하는 수가 짝수",
          slots: [k ** 3],
          answer: `$n=${at0}$, $${Math.min(a, b)}$, $${Math.max(a, b)}$`,
          steps: [
            [
              `$${k ** 3}=${k}^3$이므로 $n^3+${k ** 3}=(n+${k})(${M.tex})$이다.`,
              `$${k ** 3}$을 세제곱으로 고쳐 인수분해하려고 하였다.`,
              `$n=${-k}$를 대입한 값이 $0$임을 이용하여 인수를 찾아도 된다.`,
              `이차식의 가운데 항의 부호를 잘못 썼다.`,
            ],
            [
              `$n$이 자연수이면 $n+${k}$는 $1$보다 크고, $${M.tex}=(n-${k})^2+${k}n$은 $${k}n$보다 크거나 같으므로 역시 $1$보다 크다.`,
              `두 인수 가운데 하나가 $1$보다 큼을 보였다.`,
              `$${M.tex}$를 완전제곱식과 양수의 합으로 고쳐도 된다.`,
              `이차식인 인수가 $1$이 되는 경우를 살피지 않았다.`,
            ],
            `따라서 $n^3+${k ** 3}$은 $1$보다 큰 두 자연수의 곱이므로 소수가 아니다.`,
            [
              `이 값이 서로 다른 두 소수의 곱이면 $1$보다 큰 두 인수 $n+${k}$와 $${M.tex}$가 각각 소수이고 서로 달라야 한다.`,
              `두 인수가 모두 소수여야 함을 알았다.`,
              `소인수분해가 하나뿐임을 이용하여 설명하여도 된다.`,
              `두 인수 가운데 하나만 소수이면 된다고 보았다.`,
            ],
            [
              `${why.length ? `${why.join(", ")}, ` : ""}$n=${at0}$이면 $n+${k}=${a}$, $${M.tex}=${b}$가 서로 다른 소수이다. 따라서 가장 작은 $n$은 $${at0}$이고 두 소수는 $${Math.min(a, b)}$, $${Math.max(a, b)}$이다.`,
              `$n$에 작은 수부터 넣어 두 인수의 값을 구하였다.`,
              `$n+${k}$가 소수가 되는 $n$만 골라 살펴도 된다.`,
              `두 인수가 같은 경우나 소수가 아닌 경우를 가려내지 않았다.`,
            ],
          ],
        };
      },
      check([c]) {
        const k = cubeRoot(int(c));
        const hit = range(1, 60).find((v) => {
          const ps = primes(v ** 3 + k ** 3);
          return ps.length === 2 && ps[0] * ps[1] === v ** 3 + k ** 3;
        })!;
        need(range(1, 300).every((v) => !isPrime(v ** 3 + k ** 3)));
        const ps = primes(hit ** 3 + k ** 3);
        const quad = E(`n^2-${k}n+${k * k}`);
        return res(
          `$n=${hit}$, ${ps.map((p) => `$${p}$`).join(", ")}`,
          times(E(`n+${k}`), quad),
          eq(`n^2-${k}n+${k * k}`, E(`(n-${k})^2+${k}n`)),
          quad,
          [
            eq("n", hit),
            eq(`n+${k}`, hit + k),
            eq(`n^2-${k}n+${k * k}`, at(quad, "n", hit)),
          ],
        );
      },
    }),
    spec({
      key: "shifted-cube-has-one-zero",
      format: "서술형",
      difficulty: "심화하",
      title: "세제곱을 완성하여 하는 인수분해",
      ability: "problem_solving",
      plan: "일차식의 세제곱에 수를 더한 꼴로 고쳐 인수분해하고 이차식이 양수임을 보인다.",
      why: "공식이 바로 보이지 않는 식을 고쳐 쓰고 이차식의 부호까지 밝혀야 한다.",
      concepts: [2, 3],
      pre: [COMPLETE, ZERO],
      prompt:
        "다항식 $@$를 일차식의 세제곱과 수의 합으로 고쳐 인수분해하고, 이 식의 값이 $0$이 되는 실수 $x$가 하나뿐임을 설명하시오.",
      args: [
        [2, 3],
        [-1, 2],
        [1, -3],
        [-2, 5],
        [3, -4],
      ],
      make(a, b) {
        const A = X.plus(a);
        const F = cube(A).plus(b ** 3);
        const M = mate(A, P.num(b));
        const L1 = A.plus(b);
        const h = frac(2 * a - b, 2);
        const rest = frac(3 * b * b, 4);
        const sq = `\\left(x${h.n < 0 ? "-" : "+"}${num(frac(Math.abs(h.n), h.d))}\\right)^2`;
        const square = h.n === 0 ? "x^2" : sq;
        return {
          branch: b > 0 ? "세제곱의 합으로 고침" : "세제곱의 차로 고침",
          slots: [F.tex],
          answer: `$${prod(L1, M)}$, $x=${-a - b}$`,
          steps: [
            [
              `$(${A.tex})^3=${cube(A).tex}$이므로 $${F.tex}=(${A.tex})^3${sgn(b ** 3)}$이다.`,
              `$x^2$의 계수에 맞추어 일차식의 세제곱을 만들었다.`,
              `상수항의 약수를 대입하여 일차식인 인수를 찾아도 된다.`,
              `세제곱을 만든 뒤 상수항을 고치지 않았다.`,
            ],
            [
              `$${b ** 3}=${wrap(b)}^3$이므로 이 식을 인수분해하면 $(${A.tex}${sgn(b)})\\{(${A.tex})^2${sgn(-b)}(${A.tex})+${b * b}\\}$이고, 정리하면 $${prod(L1, M)}$이다.`,
              `일차식인 인수를 바르게 구하였다.`,
              `일차식으로 나누어 몫을 구하여도 된다.`,
              `가운데 항의 부호를 일차식과 같게 놓았다.`,
            ],
            [
              `$${M.tex}=${square}+${num(rest)}$이므로 모든 실수 $x$에 대하여 이 값은 $0$보다 크다.`,
              `이차식을 완전제곱식이 있는 꼴로 고쳤다.`,
              `$A^2-AB+B^2$ 꼴이 $0$이면 $A=B=0$이어야 함을 이용해도 된다.`,
              `이차식이 $0$이 되는 실수가 없다는 까닭을 쓰지 않았다.`,
            ],
            `두 인수의 곱이 $0$이려면 적어도 하나가 $0$이어야 하는데 이차식인 인수는 $0$이 될 수 없다.`,
            [
              `따라서 $${L1.tex}=0$이고, 식의 값이 $0$이 되는 실수는 $x=${-a - b}$ 하나뿐이다.`,
              `일차식이 $0$이 되는 값을 구하였다.`,
              `$(${A.tex})^3=${-(b ** 3)}$에서 바로 구하여도 된다.`,
              `일차식이 $0$이 되는 값의 부호를 반대로 썼다.`,
            ],
          ],
        };
      },
      check([F]) {
        const f = E(F);
        const a = int(coef(f, "x", 2)) / 3;
        const b = cubeRoot(int(coef(f, "x", 0)) - a ** 3);
        need(same(plus(power(E(`x+(${a})`), 3), n(b ** 3)), f));
        const r = only(range(-30, 30).filter((v) => at(f, "x", v) === 0));
        const line = E(`x-(${r})`);
        const [m, left] = divide(f, line);
        need(isNil(left));
        const [p, k] = [int(coef(m, "x", 1)), int(coef(m, "x", 0))];
        const least = n(4 * k - p * p, 4);
        need(4 * k - p * p > 0);
        const form = plus(power(plus(E("x"), n(p, 2)), 2), least);
        return res(
          `$(x-(${r}))((${1})x^2+(${p})x+(${k}))$, $x=${r}$`,
          plus(power(E(`x+(${a})`), 3), n(b ** 3)),
          times(line, m),
          eq(
            `x^2${p ? `${count(p)}x`.replace(/([+-])1x/, "$1x") : ""}${count(k)}`,
            form,
          ),
          eq("x", r),
        );
      },
    }),
    /* ── 심화중 ── */
    spec({
      key: "hidden-difference-in-cubes",
      format: "객관식",
      difficulty: "심화중",
      title: "세제곱의 관계식에 숨은 두 수의 차",
      ability: "reasoning",
      plan: "수까지 세제곱으로 보아 세 문자의 공식에 맞추고 두 수의 차를 찾는다.",
      why: "수를 셋째 문자로 보는 발상과 양수 조건, 합의 제곱을 함께 써야 한다.",
      concepts: [4],
      pre: ["m3-02-01-c9", ZERO, ROOT],
      prompt:
        "두 양수 $x$, $y$가 $x^3-y^3-@xy=@$, $xy=@$을 만족시킬 때, $x+y$의 값은?",
      args: [
        [1, 2, 2],
        [2, 3, 1],
        [3, 1, 3],
        [4, 2, 0],
        [5, 3, 4],
      ],
      make(k, y, under) {
        const x = y + k;
        const out = x + y;
        const m = x * y;
        return {
          branch: k % 2 ? "두 수의 차가 홀수" : "두 수의 차가 짝수",
          slots: [3 * k, k ** 3, m],
          answer: `$${out}$`,
          steps: [
            `$${k ** 3}=${k}^3$을 좌변으로 옮기면 $x^3+(-y)^3+(-${k})^3-3\\times x\\times (-y)\\times (-${k})=0$이다. $a=x$, $b=-y$, $c=-${k}$로 놓고 $a^3+b^3+c^3-3abc$의 공식을 쓰면 $(x-y-${k})\\times \\dfrac{1}{2}\\{(x+y)^2+(-y+${k})^2+(-${k}-x)^2\\}=0$이다.`,
            `$x$와 $y$가 양수이므로 $(x+y)^2$은 $0$보다 크고, 둘째 인수는 $0$이 될 수 없다. 따라서 $x-y=${k}$이다.`,
            `$(x+y)^2=(x-y)^2+4xy=${k * k}+4\\times ${m}=${out * out}$이고 $x+y$는 양수이므로 $x+y=${out}$이다.`,
          ],
          wrong: split(
            out,
            [
              [out * out, "합의 제곱을 구한 뒤 제곱근을 구하지 않았다."],
              [k, "두 수의 합이 아니라 차를 답했다."],
              [m, "두 수의 곱을 그대로 답했다."],
              [k + m, "차와 곱을 더했다."],
              [k * k + 4 * m - 1, "합의 제곱을 잘못 계산했다."],
              [out + k, "합에 차를 한 번 더 더했다."],
              [out - k, "합에서 차를 뺐다."],
            ],
            under,
          ),
        };
      },
      check([u, w, m]) {
        const [a, c, p] = [u, w, m].map((v) => int(v));
        const k = cubeRoot(c);
        need(a === 3 * k);
        const s = squareRoot(k * k + 4 * p);
        need(s !== undefined);
        const [x, y] = [(s! + k) / 2, (s! - k) / 2];
        need(y > 0 && x ** 3 - y ** 3 - a * x * y === c && x * y === p);
        return res(x + y, eq("x-y", k), eq("(x+y)^2", (x + y) ** 2));
      },
    }),
    spec({
      key: "integer-valued-cubic-fraction",
      format: "객관식",
      difficulty: "심화중",
      title: "세제곱을 만들어 정수가 되는 분수 찾기",
      ability: "problem_solving",
      plan: "분자에 세제곱의 합을 만들어 나누어떨어지는 부분을 떼고 남은 수의 약수를 센다.",
      why: "나누어떨어지는 식을 스스로 만들고 자연수 조건으로 약수를 가려야 한다.",
      concepts: [2, 6],
      pre: [DIVISORS, "m2-02-03-c1"],
      prompt:
        "$\\dfrac{n^3@}{n+@}$의 값이 정수가 되도록 하는 자연수 $n$의 개수는?",
      args: [
        [2, 20, 2],
        [1, 25, 3],
        [3, 3, 1],
        [4, 100, 0],
        [2, -28, 4],
      ],
      make(b, a, under) {
        const D = a - b ** 3;
        const ds = span(1, Math.abs(D)).filter((v) => D % v === 0);
        const good = ds.filter((v) => v > b);
        const out = good.length;
        return {
          branch: sign(D, "남는 수"),
          slots: [sgn(a), b],
          answer: `$${out}$`,
          steps: [
            `$n^3+${b ** 3}=(n+${b})(${
              V("n")
                .pow(2)
                .minus(V("n").times(b))
                .plus(b * b).tex
            })$은 $n+${b}$로 나누어떨어진다. $n^3${sgn(a)}=(n^3+${b ** 3})${sgn(D)}$이므로 주어진 분수의 값은 정수와 $\\dfrac{${D}}{n+${b}}$의 합이다.`,
            `따라서 주어진 분수의 값이 정수이려면 $n+${b}$가 $${Math.abs(D)}$의 약수여야 하고, 거꾸로 약수이면 값은 정수이다.`,
            `$n$이 자연수이므로 $n+${b}$는 $${b + 1}$ 이상이다. $${Math.abs(D)}$의 양의 약수 가운데 $${b + 1}$ 이상인 것은 ${list(good)}이고, 이때 $n$의 값은 차례로 ${list(good.map((v) => v - b))}이다. 따라서 구하는 개수는 $${out}$이다.`,
          ],
          wrong: split(
            out,
            [
              [ds.length, "자연수가 되지 않는 값까지 모두 세었다."],
              [2 * ds.length, "음의 약수까지 모두 세었다."],
              [out - 1, "가장 큰 약수나 가장 작은 약수를 빠뜨렸다."],
              [out + 1, "경계에 있는 약수를 잘못 세었다."],
              [out + 3, "약수가 아닌 수를 함께 세었다."],
            ],
            under,
          ),
        };
      },
      check([s, b]) {
        const [a, k] = [int(E(`0${s}`)), int(b)];
        const D = at(E(`n^3${s}`), "n", -k);
        const ns = range(1, 3000).filter((v) => (v ** 3 + a) % (v + k) === 0);
        need(D !== 0 && ns.at(-1)! < 2000);
        return res(ns.length, E(`n^3+${k ** 3}`), Math.abs(D), ...ns);
      },
    }),
    spec({
      key: "cubes-from-the-mean",
      format: "단답형",
      difficulty: "심화중",
      title: "평균만큼 옮긴 세 수의 세제곱",
      ability: "problem_solving",
      plan: "세 수에서 같은 수를 빼어 합을 0으로 만들고 옮긴 세 수의 세제곱을 이용한다.",
      why: "합이 0이 되도록 옮기는 발상으로 공식을 쓰고 다시 처음 수로 되돌려야 한다.",
      concepts: [4],
      pre: ["m2-02-04-c3", "m3-02-01-c3", PUT],
      prompt:
        "세 실수 $a$, $b$, $c$가 $a+b+c=@$, $a^2+b^2+c^2=@$, $(a@)(b@)(c@)=@$를 만족시킬 때, $a^3+b^3+c^3$의 값을 구하시오.",
      args: [
        [2, 1, 2],
        [1, 3, -1],
        [-1, 2, 2],
        [3, -4, 1],
        [-2, 1, 3],
      ],
      make(m, u, w) {
        const us = [u, w, -u - w];
        const as = us.map((v) => v + m);
        const S = 3 * m;
        const T = as.reduce((s, v) => s + v * v, 0);
        const U2 = us.reduce((s, v) => s + v * v, 0);
        const pr = us[0] * us[1] * us[2];
        const out = as.reduce((s, v) => s + v ** 3, 0);
        const t = V("p");
        const c = t.plus(m).pow(3);
        return {
          branch: sign(m, "세 수의 평균"),
          slots: [S, T, sgn(-m), sgn(-m), sgn(-m), pr],
          answer: `$${out}$`,
          steps: [
            `$p=a${sgn(-m)}$, $q=b${sgn(-m)}$, $r=c${sgn(-m)}$로 놓으면 $p+q+r=${S}-3\\times ${wrap(m)}=0$이다. 따라서 $p^3+q^3+r^3=3pqr=3\\times ${wrap(pr)}=${3 * pr}$이다.`,
            `또 $p^2+q^2+r^2=(a^2+b^2+c^2)-2\\times ${wrap(m)}\\times (a+b+c)+3\\times ${wrap(m)}^2=${T}${sgn(-2 * m * S)}+${3 * m * m}=${U2}$이다.`,
            `$a=p${sgn(m)}$이므로 $a^3=${c.tex}$이고 $b^3$, $c^3$도 같은 꼴이다. 세 식을 더하면 $a^3+b^3+c^3=(p^3+q^3+r^3)${sgn(3 * m)}(p^2+q^2+r^2)${sgn(3 * m * m)}(p+q+r)${sgn(3 * m ** 3)}$이다.`,
            `따라서 $a^3+b^3+c^3=${3 * pr}${sgn(3 * m)}\\times ${U2}${sgn(3 * m ** 3)}=${out}$이다.`,
          ],
        };
      },
      check([s, t, d1, d2, d3, w]) {
        const [S, T, pr] = [s, t, w].map((v) => int(v));
        const m = -int(E(`0${d1}`));
        need(d1 === d2 && d2 === d3 && 3 * m === S);
        // 두 수씩 곱한 것의 합과 세 수의 곱을 거쳐 구한다.
        const pairs = (S * S - T) / 2;
        const all = pr + m * pairs - m * m * S + m ** 3;
        const out = S * (T - pairs) + 3 * all;
        return res(
          out,
          eq("p^3+q^3+r^3", 3 * pr),
          eq("p^2+q^2+r^2", T - 2 * m * S + 3 * m * m),
          eq("a^3+b^3+c^3", out),
        );
      },
    }),
    spec({
      key: "chain-of-fourth-power-fractions",
      format: "단답형",
      difficulty: "심화중",
      title: "이어서 지워지는 네제곱식의 곱",
      ability: "reasoning",
      plan: "네제곱식의 두 인수가 이웃한 자연수에서 같은 값이 됨을 찾아 약분한다.",
      why: "인수분해한 두 식이 이웃한 수에서 이어진다는 규칙을 스스로 찾아야 한다.",
      concepts: [5, 6],
      pre: ["m3-02-03-c3", PUT],
      prompt: "$\\dfrac{@}{@}$의 값을 구하시오.",
      args: [
        [1, 3],
        [2, 3],
        [3, 2],
        // 괄호가 넷이면 교재의 한 단에 들어가지 않는다.
        [1, 2],
        [4, 3],
      ],
      make(s, t) {
        const f = (v: number) => v * v + v + 1;
        const term = (v: number) => `(${v}^4+${v}^2+1)`;
        const tops = span(0, t - 1).map((i) => s + 1 + 2 * i);
        const lows = span(0, t - 1).map((i) => s + 2 * i);
        const last = s + 2 * t - 1;
        const value = frac(f(last), f(s - 1));
        const show = (vs: number[]) =>
          vs.map((v) => `(${f(v)}\\times ${f(v - 1)})`).join("");
        return {
          branch: s === 1 ? "앞에 남는 인수가 1" : "앞에 남는 인수가 1이 아님",
          slots: [tops.map(term).join(""), lows.map(term).join("")],
          answer: `$${num(value)}$`,
          steps: [
            `$n^4+n^2+1=(n^2+1)^2-n^2=(n^2+n+1)(n^2-n+1)$이다. $f(n)=n^2+n+1$이라 하면 $f(n-1)=(n-1)^2+(n-1)+1=n^2-n+1$이므로 $n^4+n^2+1=f(n)f(n-1)$이다.`,
            `이 식에 $n=${s}$부터 $n=${last}$까지 넣으면 분자는 $${show(tops)}$, 분모는 $${show(lows)}$이다.`,
            `분자와 분모에 함께 있는 수를 약분하면 분자에는 $f(${last})=${f(last)}$만, 분모에는 $f(${s - 1})=${f(s - 1)}$만 남는다. 따라서 구하는 값은 $${value.d === 1 && s > 1 ? `\\dfrac{${f(last)}}{${f(s - 1)}}=` : ""}${num(value)}$이다.`,
          ],
        };
      },
      check([a, b]) {
        const v = val(E(a)).div(val(E(b)));
        const nums = (t: string) =>
          [...t.matchAll(/\((\d+)\^4/g)].map((m) => Number(m[1]));
        const [last, first] = [Math.max(...nums(a)), Math.min(...nums(b))];
        const f = (m: number) => at(E("n^2+n+1"), "n", m);
        return res(
          rat(v),
          eq(`f(${last})`, f(last)),
          eq(`f(${first - 1})`, f(first - 1)),
        );
      },
    }),
    spec({
      key: "three-reals-with-one-cubic-relation",
      format: "서술형",
      difficulty: "심화중",
      title: "같은 관계식을 만족하는 서로 다른 세 실수",
      ability: "reasoning",
      plan: "두 식씩 빼서 세제곱의 차로 인수분해하고 서로 다르다는 조건으로 나눈다.",
      why: "세 관계식을 두 번 견주어 합을 찾고 그 합으로 곱까지 이어서 밝혀야 한다.",
      concepts: [2, 4],
      pre: [GAP, "m2-03-02-c1"],
      prompt:
        "서로 다른 세 실수 $a$, $b$, $c$가 $a^3=@$, $b^3=@$, $c^3=@$을 만족시킬 때, $a+b+c$, $abc$, $a^3+b^3+c^3$의 값을 차례로 구하고, 그 과정을 서술하시오.",
      args: [
        [1, 2],
        [-1, 4],
        [2, 3],
        [-2, -3],
        [1, 5],
      ],
      make(r, s) {
        const p = r * r + r * s + s * s;
        const k = -r * s * (r + s);
        const row = (l: string) => V(l).times(p).plus(k).tex;
        return {
          branch: sign(k, "세 수의 곱"),
          slots: ["a", "b", "c"].map(row),
          answer: `$a+b+c=0$, $abc=${k}$, $a^3+b^3+c^3=${3 * k}$`,
          steps: [
            [
              `앞의 두 식을 변끼리 빼면 $a^3-b^3=${p}(a-b)$, 즉 $(a-b)(a^2+ab+b^2)=${p}(a-b)$이다. $a$와 $b$가 서로 다르므로 양변을 $a-b$로 나누면 $a^2+ab+b^2=${p}$이다.`,
              `두 식을 빼고 세제곱의 차를 인수분해하였다.`,
              `$a=b+t$로 놓고 $t$로 나누어도 된다.`,
              `$a-b$가 $0$이 아님을 밝히지 않고 나누었다.`,
            ],
            [
              `같은 방법으로 $b^2+bc+c^2=${p}$이다. 두 식을 변끼리 빼면 $a^2-c^2+b(a-c)=0$, 즉 $(a-c)(a+b+c)=0$이고, $a$와 $c$가 서로 다르므로 $a+b+c=0$이다.`,
              `두 이차식을 빼고 $a-c$로 묶었다.`,
              `$a^2+ab+b^2=c^2+bc+b^2$으로 놓고 정리하여도 된다.`,
              `$a^2-c^2$을 인수분해하지 않고 $a=c$로 보았다.`,
            ],
            [
              `$${p}=a^2+ab+b^2$을 $a^3=${row("a")}$에 대입하면 $a^3=a(a^2+ab+b^2)${sgn(k)}$이므로 $-ab(a+b)=${k}$이다. $a+b=-c$이므로 $abc=${k}$이다.`,
              `$${p}$를 $a$, $b$의 식으로 바꾸어 대입하였다.`,
              `세 식을 변끼리 곱하거나 더하여 확인해도 된다.`,
              `$a+b=-c$를 대입할 때 부호를 잘못 썼다.`,
            ],
            [
              `$a+b+c=0$이면 $a^3+b^3+c^3-3abc=0$이므로 $a^3+b^3+c^3=3abc=${3 * k}$이다.`,
              `합이 $0$일 때 쓸 수 있는 관계식을 썼다.`,
              `주어진 세 식을 변끼리 더하여 $${p}(a+b+c)${sgn(3 * k)}$로 구하여도 된다.`,
              `세제곱의 합을 $0$으로 보았다.`,
            ],
            `따라서 구하는 값은 차례로 $0$, $${k}$, $${3 * k}$이다.`,
          ],
        };
      },
      check(rows) {
        const fs = rows.map((t, i) => put(E(t), "abc"[i], E("x")));
        need(fs.every((f) => same(f, fs[0])));
        const f = minus(E("x^3"), fs[0]);
        const rs = range(-40, 40).filter((v) => at(f, "x", v) === 0);
        need(rs.length === 3);
        const [a, b, c] = rs;
        const [s, m] = [a + b + c, a * b * c];
        const cubes = rs.reduce((t, v) => t + v ** 3, 0);
        return res(
          `$a+b+c=${s}$, $abc=${m}$, $a^3+b^3+c^3=${cubes}$`,
          eq("a^2+ab+b^2", a * a + a * b + b * b),
          [eq("b^2+bc+c^2", b * b + b * c + c * c), eq("a+b+c", s)],
          eq("abc", m),
          cubes,
        );
      },
    }),
    spec({
      key: "triangles-from-cubes-of-gaps",
      format: "서술형",
      difficulty: "심화중",
      title: "세 변의 차의 세제곱의 합이 0인 삼각형",
      ability: "problem_solving",
      plan: "합이 0인 세 식의 세제곱을 곱으로 바꾸어 두 변이 같음을 찾고 개수를 센다.",
      why: "관계식을 도형의 모양으로 바꾸고 삼각형이 될 조건까지 써서 세어야 한다.",
      concepts: [4],
      pre: ["m2-02-06-c3", ZERO, "m2-02-03-c1"],
      prompt:
        "세 변의 길이 $a$, $b$, $c$가 모두 자연수이고 둘레의 길이가 $@$인 삼각형이 $(a-b)^3+(b-c)^3+(c-a)^3=0$을 만족시킨다. 이러한 삼각형의 개수를 구하고, 그 과정을 서술하시오. (단, 서로 합동인 삼각형은 한 번만 센다.)",
      args: [[12], [16], [21], [25], [30]],
      make(L0) {
        const lo = Math.floor(L0 / 4) + 1;
        const hi = Math.ceil(L0 / 2) - 1;
        const out = hi - lo + 1;
        const eqi = L0 % 3 === 0;
        return {
          branch: eqi ? "정삼각형이 들어 있음" : "정삼각형이 없음",
          slots: [L0],
          answer: `$${out}$`,
          steps: [
            [
              `$(a-b)+(b-c)+(c-a)=0$이므로 세 식의 세제곱의 합은 세 식의 곱의 $3$배와 같다. 즉 $(a-b)^3+(b-c)^3+(c-a)^3=3(a-b)(b-c)(c-a)$이다.`,
              `세 식의 합이 $0$임을 알았다.`,
              `세제곱을 모두 전개한 뒤 묶어도 된다.`,
              `세제곱의 합이 $0$이면 세 식이 모두 $0$이라고 보았다.`,
            ],
            [
              `이 값이 $0$이면 $a=b$ 또는 $b=c$ 또는 $c=a$이므로 두 변의 길이가 같은 삼각형이다. 같은 두 변의 길이를 $x$, 남은 한 변의 길이를 $y$라 하면 $2x+y=${L0}$이다.`,
              `두 변의 길이가 같아야 함을 알았다.`,
              `$a\\ge b\\ge c$로 놓고 경우를 나누어도 된다.`,
              `정삼각형만 가능하다고 보았다.`,
            ],
            [
              `$y$는 자연수이므로 $x<${num(frac(L0, 2))}$이고, 삼각형이 되려면 $y<2x$, 즉 $${L0}-2x<2x$이므로 $x>${num(frac(L0, 4))}$이다.`,
              `두 조건 가운데 하나를 부등식으로 나타내었다.`,
              `가장 긴 변이 어느 것인지로 나누어 살펴도 된다.`,
              `삼각형이 될 조건을 쓰지 않았다.`,
            ],
            [
              `이를 만족시키는 자연수 $x$는 $${lo}$부터 $${hi}$까지이므로 모두 $${out}$개이고, $x$의 값마다 삼각형이 하나씩 정해진다.`,
              `$x$의 범위에서 자연수를 하나 이상 바르게 찾았다.`,
              `$(x, y)$를 모두 적어 세어도 된다.`,
              `경계의 값을 포함하여 세었다.`,
            ],
            eqi
              ? `이 가운데 $x=${L0 / 3}$이면 $y=${L0 / 3}$인 정삼각형이고, 이 삼각형도 주어진 등식을 만족시키므로 함께 센다. 따라서 구하는 개수는 $${out}$이다.`
              : `$${L0}$은 $3$의 배수가 아니므로 정삼각형은 없고, 구한 삼각형은 모두 두 변의 길이만 같다. 따라서 구하는 개수는 $${out}$이다.`,
          ],
        };
      },
      check([l]) {
        const L0 = int(l);
        const all = range(1, L0).flatMap((a) =>
          range(a, L0).flatMap((b) => {
            const c = L0 - a - b;
            return c >= b &&
              a + b > c &&
              (a - b) ** 3 + (b - c) ** 3 + (c - a) ** 3 === 0
              ? [a === b ? a : c]
              : [];
          }),
        );
        const xs = [...all].sort((a, b) => a - b);
        return res(
          all.length,
          product(n(3), E("a-b"), E("b-c"), E("c-a")),
          eq("2x+y", L0),
          [n(L0, 2), n(L0, 4)],
          [xs[0], xs.at(-1)!, all.length],
        );
      },
    }),
    /* ── 심화상 ── */
    spec({
      key: "lattice-line-and-a-lone-point",
      format: "객관식",
      difficulty: "심화상",
      title: "세제곱의 관계식을 만족하는 정수의 순서쌍",
      ability: "reasoning",
      plan: "수를 셋째 문자로 보아 인수분해하고 두 인수가 0인 경우를 따로 센다.",
      why: "공식에 맞추는 발상에 더해 제곱의 합이 0인 외딴 경우까지 찾아야 한다.",
      concepts: [4],
      pre: [ZERO, "m2-03-01-c2", PUT],
      prompt:
        "$x^3+y^3@xy=@$을 만족시키는 두 정수 $x$, $y$의 순서쌍 $(x, y)$ 가운데 $-@\\leq x\\leq @$, $-@\\leq y\\leq @$인 것의 개수는?",
      args: [
        [2, 5, 2],
        [3, 4, 3],
        [-2, 4, 1],
        [5, 4, 3],
        [-1, 6, 4],
      ],
      make(k, M, under) {
        const line = 2 * M + 1 - Math.abs(k);
        const lone = Math.abs(k) <= M;
        const out = line + (lone ? 1 : 0);
        const [lo, hi] = k > 0 ? [k - M, M] : [-M, M + k];
        return {
          branch: lone ? "외딴 순서쌍이 있음" : "외딴 순서쌍이 범위 밖에 있음",
          slots: [sgn(3 * k), k ** 3, M, M, M, M],
          answer: `$${out}$`,
          steps: [
            `$${k ** 3}=${wrap(k)}^3$을 좌변으로 옮기고 $a=x$, $b=y$, $c=${-k}$로 놓으면 $-3abc=${
              V("x")
                .times(V("y"))
                .times(3 * k).tex
            }$이므로 $a^3+b^3+c^3-3abc=0$의 꼴이다. 따라서 $(x+y${sgn(-k)})\\times \\dfrac{1}{2}\\{(x-y)^2+(y${sgn(k)})^2+(x${sgn(k)})^2\\}=0$이다.`,
            `첫째 인수가 $0$이면 $x+y=${k}$이다. $y=${k}-x$도 $${-M}$ 이상 $${M}$ 이하여야 하므로 $x$는 $${lo}$부터 $${hi}$까지의 정수이고, 순서쌍은 $${line}$개이다.`,
            `둘째 인수가 $0$이면 세 제곱이 모두 $0$이므로 $x=y=${-k}$이다. 이 순서쌍 $${pt(-k, -k)}$는 두 수의 합이 $${-2 * k}$이므로 앞에서 센 것과 겹치지 않는다. ${lone ? "또 주어진 범위 안에 있으므로 하나를 더 센다." : "그러나 주어진 범위 밖에 있으므로 세지 않는다."} 따라서 구하는 개수는 $${out}$이다.`,
          ],
          wrong: split(
            out,
            [
              [
                lone ? line : line + 1,
                lone
                  ? "이차식인 인수가 0이 되는 순서쌍을 빠뜨렸다."
                  : "범위 밖에 있는 순서쌍까지 세었다.",
              ],
              [2 * M + 1, "한 문자의 범위만 생각했다."],
              [2 * M + 2, "한 문자의 범위만 생각하고 하나를 더 세었다."],
              [out + 1, "순서쌍의 개수를 하나 더 세었다."],
              [out - 2, "양 끝의 순서쌍을 빠뜨렸다."],
            ],
            under,
          ),
        };
      },
      check([s, c, ...ms]) {
        const M = int(ms[0]);
        need(ms.length === 4 && ms.every((m) => int(m) === M));
        const [a, w] = [int(E(`0${s}`)), int(c)];
        const all = range(-M, M).flatMap((x) =>
          range(-M, M)
            .filter((y) => x ** 3 + y ** 3 + a * x * y === w)
            .map((y) => [x, y]),
        );
        const k = cubeRoot(w);
        const on = all.filter(([x, y]) => x + y === k);
        need(on.length > 0 && a === 3 * k);
        return res(
          all.length,
          eq("x+y", k),
          on[0][0],
          on.at(-1)![0],
          on.length,
        );
      },
    }),
    spec({
      key: "naturals-with-cubes-over-the-sum",
      format: "객관식",
      difficulty: "심화상",
      title: "합의 배수가 되는 세제곱의 합",
      ability: "problem_solving",
      plan: "합으로 나누어 이차식을 얻고 한 문자의 범위를 좁혀 제곱수가 되는 경우를 모두 찾는다.",
      why: "인수분해한 뒤에도 두 문자가 남으므로 유한한 경우로 좁히는 근거를 만들어야 한다.",
      concepts: [2, 6],
      pre: [ROOT, "m2-02-02-c1", "m3-02-01-c4"],
      prompt:
        "$x^3+y^3=@(x+y)$를 만족시키는 두 자연수 $x$, $y$의 순서쌍 $(x, y)$의 개수는?",
      args: [
        [7, 3],
        [49, 2],
        [12, 1],
        [91, 4],
        [25, 0],
      ],
      make(k, under) {
        const top = Math.floor(Math.sqrt(k));
        const ys = span(1, top);
        const vs = ys.map((y) => 4 * k - 3 * y * y);
        const hits = ys.flatMap((y, i) => {
          const r = rootOf(vs[i]);
          return r === undefined ? [] : [[(r + y) / 2, y]];
        });
        const equal = hits.filter(([a, b]) => a === b).length;
        const out = 2 * hits.length - equal;
        return {
          branch: equal ? "두 수가 같은 경우가 있음" : "두 수가 늘 다름",
          slots: [k],
          answer: `$${out}$`,
          steps: [
            `$x^3+y^3=(x+y)(x^2-xy+y^2)$이고 $x+y$는 $0$이 아니므로 $x^2-xy+y^2=${k}$이다. $x$와 $y$를 바꾸어도 식이 같으므로 먼저 $x\\geq y$인 경우를 구한다.`,
            `$x\\geq y$이면 $x^2-xy=x(x-y)$는 $0$ 이상이므로 $y^2\\leq ${k}$이고, $y$는 $${top}$ 이하의 자연수이다. 또 양변에 $4$를 곱하여 정리하면 $(2x-y)^2=${4 * k}-3y^2$이다.`,
            `$y$에 $1$부터 $${top}$까지 차례로 넣으면 $${4 * k}-3y^2$의 값은 ${list(vs)}이다. 이 가운데 제곱수가 되는 경우에서 $(x, y)$를 구하면 ${hits.map(([a, b]) => `$${pt(a, b)}$`).join(", ")}이다.`,
            `$x$와 $y$를 바꾼 순서쌍을 함께 세되${equal ? " 두 수가 같은 것은 한 번만 세면" : ""} 모두 $${out}$개이다.`,
          ],
          wrong: split(
            out,
            [
              [hits.length, "두 수를 바꾼 순서쌍을 세지 않았다."],
              [
                equal ? 2 * hits.length : out - 1,
                equal
                  ? "두 수가 같은 순서쌍을 두 번 세었다."
                  : "순서쌍 하나를 빠뜨렸다.",
              ],
              [top, "한 문자의 범위에 있는 수를 모두 세었다."],
              [out + 2, "제곱수가 아닌 경우를 함께 세었다."],
              [out + 1, "순서쌍 하나를 더 세었다."],
            ],
            under,
          ),
        };
      },
      check([c]) {
        const k = int(c);
        const all = range(1, 2 * k).flatMap((x) =>
          range(1, 2 * k)
            .filter((y) => x ** 3 + y ** 3 === k * (x + y))
            .map((y) => [x, y]),
        );
        const low = all.filter(([x, y]) => x >= y);
        return res(
          all.length,
          eq("x^2-xy+y^2", k),
          eq("(2x-y)^2", E(`${4 * k}-3y^2`)),
          ...low.map(([, y]) => 4 * k - 3 * y * y),
        );
      },
    }),
    spec({
      key: "three-integers-from-gaps",
      format: "단답형",
      difficulty: "심화상",
      title: "이웃한 차로 되찾는 세 정수",
      ability: "problem_solving",
      plan: "이차식인 인수를 두 이웃한 차로 나타내어 자연수의 짝을 찾고 합으로 가려낸다.",
      why: "인수의 값을 두 차의 식으로 바꾸고 정수가 되지 않는 경우까지 제외해야 한다.",
      concepts: [4, 6],
      pre: ["m2-03-01-c2", "m3-02-01-c9", DIVISORS],
      prompt:
        "세 정수 $a$, $b$, $c$가 $a<b<c$, $a+b+c=@$, $a^3+b^3+c^3-3abc=@$을 만족시킬 때, $abc$의 값을 구하시오.",
      args: [
        [2, 3, 5],
        [1, 4, 5],
        [-2, 1, 3],
        [-3, -1, 2],
        [3, 4, 7],
      ],
      make(a, b, c) {
        const S = a + b + c;
        const [p, k] = [b - a, c - b];
        const T = p * p + p * k + k * k;
        const pairs = span(1, 20).flatMap((u) =>
          span(1, 20)
            .filter((w) => u * u + u * w + w * w === T)
            .map((w) => [u, w]),
        );
        const D = V("a").times(3);
        return {
          branch: sign(S, "세 정수의 합"),
          slots: [S, S * T],
          answer: `$${a * b * c}$`,
          steps: [
            `$a^3+b^3+c^3-3abc=(a+b+c)(a^2+b^2+c^2-ab-bc-ca)$이므로 둘째 인수의 값은 $a^2+b^2+c^2-ab-bc-ca=${T}$이다.`,
            `$b-a=p$, $c-b=q$라 하면 $p$, $q$는 자연수이고 $c-a=p+q$이다. 둘째 인수는 $\\dfrac{1}{2}\\{p^2+q^2+(p+q)^2\\}=p^2+pq+q^2$이므로 $p^2+pq+q^2=${T}$이다. $p$와 $q$는 모두 $${Math.floor(Math.sqrt(T))}$ 이하이고, 이를 만족시키는 순서쌍 $(p, q)$는 ${pairs.map(([u, w]) => `$${pt(u, w)}$`).join(", ")}이다.`,
            `$b=a+p$, $c=a+p+q$이므로 $a+b+c=3a+2p+q=${S}$이다. ${pairs
              .map(([u, w]) => {
                const left = S - 2 * u - w;
                return `$(p, q)=${pt(u, w)}$이면 $${D.tex}=${left}$이${left % 3 ? "어서 $a$가 정수가 아니" : `므로 $a=${left / 3}$이`}`;
              })
              .join("고, ")}다.`,
            `따라서 $a=${a}$, $b=${b}$, $c=${c}$이고 $abc=${a * b * c}$이다.`,
          ],
        };
      },
      check([s, w]) {
        const [S, K] = [int(s), int(w)];
        const hits = range(-30, 30).flatMap((a) =>
          range(a + 1, 40).flatMap((b) => {
            const c = S - a - b;
            return c > b && a ** 3 + b ** 3 + c ** 3 - 3 * a * b * c === K
              ? [[a, b, c]]
              : [];
          }),
        );
        const [a, b, c] = only(hits);
        return res(
          a * b * c,
          eq("p^2+pq+q^2", K / S),
          eq("a", a),
          eq("b", b),
          eq("c", c),
        );
      },
    }),
    spec({
      key: "sixth-power-gap-of-naturals",
      format: "단답형",
      difficulty: "심화상",
      title: "여섯제곱의 차로 되찾는 두 자연수",
      ability: "problem_solving",
      plan: "제곱의 차를 한 문자로 놓아 남은 인수를 곱의 제곱으로 나타내고 약수를 가려낸다.",
      why: "두 제곱의 차가 약수라는 점과 남은 값이 제곱수라는 조건을 함께 찾아야 한다.",
      concepts: [2, 5, 6],
      pre: [DIVISORS, ROOT, GAP],
      prompt:
        "두 자연수 $x$, $y$가 $x^6-y^6=@$를 만족시킬 때, $x^2+y^2$의 값을 구하시오.",
      args: [
        [3, 2],
        [3, 1],
        [2, 1],
        [4, 1],
        [4, 3],
      ],
      make(x, y) {
        const N = x ** 6 - y ** 6;
        const us = span(1, N).filter((u) => N % u === 0 && u ** 3 < N);
        const vs = us.map((u) => N / u - u * u);
        const u0 = x * x - y * y;
        const m = x * y;
        const out = x * x + y * y;
        return {
          branch: N % 2 ? "두 수의 홀짝이 다름" : "두 수의 홀짝이 같음",
          slots: [N],
          answer: `$${out}$`,
          steps: [
            `$x^6-y^6=(x^2-y^2)(x^4+x^2y^2+y^4)$이다. $u=x^2-y^2$이라 하면 $x^4+x^2y^2+y^4=(x^2-y^2)^2+3x^2y^2=u^2+3x^2y^2$이므로 $u(u^2+3x^2y^2)=${N}$이다.`,
            `$u$는 $${N}$의 양의 약수이고, $u^3$은 $${N}$보다 작다. 이러한 $u$는 ${list(us)}이고, $3x^2y^2$은 $${N}$을 $u$로 나눈 몫에서 $u^2$을 뺀 값이므로 차례로 ${list(vs)}이다.`,
            `이 가운데 $3$으로 나눈 몫이 제곱수인 것은 $u=${u0}$일 때의 $${3 * m * m}$뿐이다. 따라서 $x^2-y^2=${u0}$, $x^2y^2=${m * m}$이다.`,
            `$(x^2+y^2)^2=(x^2-y^2)^2+4x^2y^2=${u0 * u0}+${4 * m * m}=${out * out}$이고 $x^2+y^2$은 양수이므로 $x^2+y^2=${out}$이다. 실제로 $x=${x}$, $y=${y}$가 주어진 등식을 만족시킨다.`,
          ],
        };
      },
      check([w]) {
        const N = int(w);
        const hits = range(1, 60).flatMap((x) =>
          range(1, x - 1)
            .filter((y) => x ** 6 - y ** 6 === N)
            .map((y) => [x, y]),
        );
        const [x, y] = only(hits);
        const us = divisors(N).filter((u) => u ** 3 < N);
        need(
          us.filter((u) => {
            const v = N / u - u * u;
            return v % 3 === 0 && squareRoot(v / 3) !== undefined;
          }).length === 1,
        );
        return res(
          x * x + y * y,
          ...us,
          eq("x^2-y^2", x * x - y * y),
          eq("x^2y^2", (x * y) ** 2),
          eq("x", x),
          eq("y", y),
        );
      },
    }),
    spec({
      key: "zero-sum-integers-with-cube-sum",
      format: "서술형",
      difficulty: "심화상",
      title: "합이 0인 세 정수의 세제곱의 합",
      ability: "reasoning",
      plan: "세제곱의 합을 곱으로 바꾸고 홀짝과 부호로 경우를 줄여 모든 정수를 찾는다.",
      why: "배수의 성질을 증명하고 부호와 크기로 경우를 줄여 모든 해를 빠짐없이 찾아야 한다.",
      concepts: [4, 6],
      pre: [DIVISORS, "m1-02-04-c4", "m3-03-01-c5"],
      prompt:
        "합이 $0$인 세 정수의 세제곱의 합은 항상 $6$의 배수임을 설명하고, $a\\leq b\\leq c$, $a+b+c=0$, $a^3+b^3+c^3=@$을 만족시키는 정수의 순서쌍 $(a, b, c)$를 모두 구하시오.",
      args: [[6], [-70], [30], [-20], [-42]],
      make(m) {
        const abs = Math.abs(m);
        const rows = span(1, 40)
          .filter((p) => 2 * p ** 3 <= abs)
          .map((p) => {
            const w = abs / p;
            const k = Number.isInteger(w)
              ? span(p, 200).find((v) => v * (v + p) === w)
              : undefined;
            return { p, w, k };
          });
        const triples = rows.flatMap(({ p, k }) =>
          k === undefined ? [] : [m > 0 ? [-k, -p, p + k] : [-p - k, p, k]],
        );
        const text = triples.map((t) => `$${pt(...t)}$`).join(", ");
        const say = ({ p, w, k }: (typeof rows)[number]) =>
          `$p=${p}$이면 $q(q+${p})=${num(frac(abs, p))}$` +
          (k !== undefined
            ? `이므로 $q=${k}$이`
            : Number.isInteger(w)
              ? `인 자연수 $q$는 없`
              : `으로 자연수가 아니`);
        return {
          branch: sign(m, "세 정수의 곱"),
          slots: [3 * m],
          answer: text,
          steps: [
            [
              `$a+b+c=0$이면 $a^3+b^3+c^3-3abc=0$이므로 $a^3+b^3+c^3=3abc$이다.`,
              `세제곱의 합과 곱의 관계식을 썼다.`,
              `$c=-a-b$를 대입하고 전개하여 $-3ab(a+b)$로 나타내어도 된다.`,
              `합이 $0$이면 세제곱의 합도 $0$이라고 보았다.`,
            ],
            [
              `세 정수가 모두 홀수이면 합이 홀수가 되어 $0$일 수 없다. 따라서 적어도 하나는 짝수이고 $abc$는 짝수이므로 $3abc$는 $6$의 배수이다.`,
              `적어도 하나가 짝수임을 알았다.`,
              `$ab(a+b)$가 항상 짝수임을 보여도 된다.`,
              `몇 가지 예를 확인하고 항상 성립한다고 보았다.`,
            ],
            [
              `$3abc=${3 * m}$에서 $abc=${m}$이다. 합이 $0$이고 곱이 ${m > 0 ? "양수" : "음수"}이므로 세 정수 가운데 ${m > 0 ? "둘은 음수이고 하나는 양수" : "하나는 음수이고 둘은 양수"}이다. 부호가 같은 두 수의 절댓값을 $p\\leq q$라 하면 남은 수의 절댓값은 $p+q$이고 $pq(p+q)=${abs}$이다.`,
              `세 정수의 부호를 바르게 정하였다.`,
              `$abc=${m}$인 약수의 짝을 모두 적고 합이 $0$인 것을 골라도 된다.`,
              `부호가 다른 경우를 함께 세었다.`,
            ],
            [
              `$p\\leq q$이므로 $2p^3\\leq ${abs}$이고, $p$는 $${rows.length}$ 이하의 자연수이다. ${rows.map(say).join("고, ")}다. 따라서 구하는 순서쌍은 ${text}이다.`,
              `$p$의 범위를 정하고 한 경우를 풀었다.`,
              `$${abs}$의 약수로 $p+q$의 값을 나누어 살펴도 된다.`,
              `$p$의 값을 하나만 살피고 멈추었다.`,
            ],
            `구한 정수를 $a+b+c=0$과 $abc=${m}$에 대입하면 모두 성립하므로 빠지거나 더해진 것이 없다.`,
          ],
        };
      },
      check([w]) {
        const N = int(w);
        need(N % 6 === 0);
        const hits = range(-120, 0).flatMap((a) =>
          range(a, 120).flatMap((b) => {
            const c = -a - b;
            return c >= b && a ** 3 + b ** 3 + c ** 3 === N ? [[a, b, c]] : [];
          }),
        );
        need(hits.length > 0);
        return res(
          hits.map((t) => `$(${t.join(", ")})$`).join(", "),
          eq("a^3+b^3+c^3", E("3abc")),
          E("3abc"),
          [eq("abc", N / 3), eq("pq(p+q)", Math.abs(N / 3))],
          hits.map(([a, b, c]) => eq("q", N > 0 ? -a : Math.max(b, c))),
        );
      },
    }),
    spec({
      key: "least-sum-of-weighted-cubes",
      format: "서술형",
      difficulty: "심화상",
      title: "곱이 정해진 세 양수의 세제곱의 최솟값",
      ability: "reasoning",
      plan: "두 식의 차를 인수분해하여 부호를 밝히고 등호가 성립하는 값을 찾아 최솟값을 확인한다.",
      why: "차의 부호를 증명하는 데 그치지 않고 등호가 실제로 성립함까지 보여야 최솟값이 된다.",
      concepts: [4],
      pre: ["m2-02-01-c7", COMPLETE, "m2-03-02-c2"],
      prompt:
        "세 양수 $x$, $y$, $z$에 대하여 $@$의 값이 $@$의 값보다 크거나 같음을 두 식의 차를 인수분해하여 설명하고, $xyz=@$일 때 $@$의 최솟값과 그때의 $x$, $y$, $z$의 값을 구하시오.",
      args: [
        [2, 3, 6],
        [1, 2, 2],
        [2, 2, 4],
        [1, 3, 3],
        [2, 4, 4],
      ],
      make(p, k, t) {
        const [B, D] = [Y.times(p), Z.times(k)];
        const F = cube(X).plus(cube(B)).plus(cube(D));
        const G = X.times(B).times(D).times(3);
        const S = X.plus(B).plus(D);
        const [y, z] = [t / p, t / k];
        const m = t * y * z;
        const low = 3 * p * k * m;
        return {
          branch:
            p === 1 || p === k
              ? "두 문자의 값이 같음"
              : "세 문자의 값이 모두 다름",
          slots: [F.tex, G.tex, m, F.tex],
          answer: `최솟값 $${low}$, $x=${t}$, $y=${y}$, $z=${z}$`,
          steps: [
            [
              `$a=x$, $b=${B.tex}$, $c=${D.tex}$로 놓으면 $${F.tex}=a^3+b^3+c^3$, $${G.tex}=3abc$이다. 따라서 두 식의 차는 $(a+b+c)(a^2+b^2+c^2-ab-bc-ca)$로 인수분해된다.`,
              `세제곱인 세 항을 한 문자씩으로 놓았다.`,
              `공식을 쓰지 않고 한 문자에 대하여 정리하여 인수분해하여도 된다.`,
              `두 식의 차가 아니라 비를 인수분해하려고 하였다.`,
            ],
            [
              `둘째 인수는 $\\dfrac{1}{2}\\{(x-${B.tex})^2+(${B.tex}-${D.tex})^2+(${D.tex}-x)^2\\}$이므로 $0$ 이상이고, $x$, $y$, $z$가 양수이므로 첫째 인수 $${S.tex}$는 $0$보다 크다.`,
              `둘째 인수를 제곱의 합으로 고쳤다.`,
              `둘째 인수를 한 문자의 완전제곱식으로 고쳐 부호를 밝혀도 된다.`,
              `첫째 인수가 양수인 까닭을 쓰지 않았다.`,
            ],
            `따라서 두 식의 차는 $0$ 이상이고, 차가 $0$인 것은 $x=${B.tex}=${D.tex}$일 때뿐이다.`,
            [
              `$xyz=${m}$이면 $${G.tex}=${3 * p * k}\\times ${m}=${low}$이므로 $${F.tex}$의 값은 항상 $${low}$ 이상이다.`,
              `곱의 값을 작은 쪽의 식에 대입하였다.`,
              `한 문자를 없애고 두 문자의 식으로 견주어도 된다.`,
              `곱에 붙은 계수를 빠뜨리고 대입하였다.`,
            ],
            [
              `등호가 성립하는 값이 있는지 확인하기 위해 $x=${B.tex}=${D.tex}$를 $xyz=${m}$에 대입하면 $x^3=${m * p * k}$이므로 $x=${t}$, $y=${y}$, $z=${z}$이다. 이때 세 수는 모두 양수이고 값은 $${low}$가 되므로 구하는 최솟값은 $${low}$이다.`,
              `등호가 성립하는 조건을 식으로 썼다.`,
              `구한 세 수를 처음 식에 대입하여 값을 확인하여도 된다.`,
              `등호가 성립하는 값이 실제로 있는지 확인하지 않았다.`,
            ],
          ],
        };
      },
      check([F, G, w, H]) {
        need(same(E(F), E(H)));
        const f = E(F);
        const [p, k] = ["y^3", "z^3"].map((m) =>
          cubeRoot(int(rat(coefOf(f, m)))),
        );
        const g = int(rat(coefOf(E(G), "xyz")));
        const m = int(w);
        need(g === 3 * p * k && same(f, E(`x^3+${p ** 3}y^3+${k ** 3}z^3`)));
        const t = cubeRoot(m * p * k);
        const [y, z] = [t / p, t / k];
        const low = t ** 3 + (p * y) ** 3 + (k * z) ** 3;
        need(t * y * z === m && low === g * m);
        // 가까운 다른 값에서는 더 크다.
        for (const d of [0.9, 1.1])
          for (const e of [0.9, 1.1]) {
            const [a, b] = [t * d, y * e];
            need(a ** 3 + (p * b) ** 3 + ((k * m) / (a * b)) ** 3 > low);
          }
        const half = scale(
          [
            minus(E("x"), E(`${p}y`)),
            minus(E(`${p}y`), E(`${k}z`)),
            minus(E(`${k}z`), E("x")),
          ].reduce((s, v) => plus(s, power(v, 2)), n(0)),
          1,
        );
        return res(
          `최솟값 $${low}$, $x=${t}$, $y=${y}$, $z=${z}$`,
          [eq("b", E(`${p}y`)), eq("c", E(`${k}z`))],
          [times(half, n(1, 2)), E(`x+${p}y+${k}z`)],
          low,
          [eq("x", t), eq("y", y), eq("z", z)],
        );
      },
    }),
  ],
};
