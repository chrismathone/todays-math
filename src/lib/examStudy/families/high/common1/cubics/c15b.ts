/**
 * HC10215 삼차방정식과 사차방정식(2) — 심화하.
 *
 * 허근이 주어진 삼차방정식의 계수와 나머지 근, 짝지은 네 일차식의 허근에서 본 공통부분의 값, 펼쳐 놓은
 * 공통부분, 계수가 대칭인 사차방정식의 한 근, 직각삼각형의 변을 다룬다. 삼차방정식의 근과 계수의 관계는
 * 쓰지 않는다.
 */
import { E, eq, n, need, plus, put, rat, res, solve, times } from "../../check";
import { spec, type HighSpec } from "../../spec";
import { im, re } from "../equations/check";
import {
  approx,
  ascending,
  bothOmega,
  conj,
  distinct,
  imags,
  mul,
  omegaValue,
  reals,
  reduce,
  rootsOf,
  same,
  sideOf,
  sumOf,
  write,
} from "./check";
import { conjText, desc, halfCubic, pairText, parts, square } from "./c15a";
import {
  PRE,
  cT,
  discT,
  lin,
  linear,
  mulc,
  orList,
  placed,
  poly,
  sgn,
  strictPlaced,
  sumT,
  tm,
  conjIdle,
} from "./kit";

/** a√q꼴의 글. a가 1이면 생략한다. */
const surd = (a: number, q: number) =>
  `${a === 1 ? "" : a === -1 ? "-" : a}\\sqrt{${q}}`;
/** p±a√q의 글 */
const surdSum = (p: number, a: number, q: number) =>
  `${p}${a > 0 ? "+" : "-"}${surd(Math.abs(a), q)}`;

export const lower: readonly HighSpec[] = [
  spec({
    key: "coefficient-total-when-real-root-equals-linear-coefficient",
    format: "객관식",
    difficulty: "심화하",
    title: "한 허근이 주어지고 실근이 일차항의 계수와 같은 실계수 삼차방정식의 세 계수의 합",
    ability: "reasoning",
    plan: "켤레복소수도 근임을 밝혀 두 허근의 이차식과 나머지 실근 $r$의 일차식의 곱으로 놓고, 전개한 일차항의 계수가 $r$와 같다는 식을 세워 $r$를 구한다.",
    why: "켤레복소수로 이차식을 만들어야 하고, «다른 한 근이 $b$»라는 조건을 근과 계수 사이의 식으로 옮겨 실근을 구해야 한다.",
    concepts: [3],
    pre: [PRE.conjRule, PRE.fromRoots, PRE.identity],
    idle: conjIdle(0),
    prompt: `삼차방정식 $x^3+ax^2+bx+c=0$의 한 근이 $@$이고 다른 한 근이 $b$일 때, $a+b+c$의 값은? (단, $a$, $b$, $c$는 실수이다.)`,
    args: [
      [1, 1, 3],
      [1, 2, 4],
      [-2, 1, 2],
      [3, 1, 3],
      [-2, 4, 0],
    ] as [m: number, n: number, place: number][],
    make(m: number, nn: number, place: number) {
      const qq = m * m + nn * nn;
      const r = qq / (1 - 2 * m);
      need(Number.isInteger(r), "실근이 정수가 아닙니다.");
      const cs = mulc([1, -2 * m, qq], [1, -r]);
      const [, a, b, c] = cs;
      need(b === r, "일차항의 계수가 실근과 다릅니다.");
      const v = a + b + c;
      // 잘못 세운 식에서 나오는 a+b+c. 이차식 x²+ux+w 와 일차식 x-s 의 곱의 세 계수의 합이다.
      const total = (u: number, w: number, s: number) => (1 + u + w) * (1 - s) - 1;
      return {
        branch: m > 0 ? "허근의 실수부분이 양수" : "허근의 실수부분이 음수",
        slots: [cT(m, nn)],
        answer: `$${v}$`,
        wrong: strictPlaced(
          v,
          [
            [total(-2 * m, qq, -m), "다른 한 근을 $x^2$의 계수 $a$와 같다고 보고 식을 세웠다."],
            [total(2 * m, qq, qq / (1 + 2 * m)), "두 허근의 합의 부호를 바꾸어 이차식을 만들었다."],
            [
              total(-2 * m, m * m - nn * nn, (m * m - nn * nn) / (1 - 2 * m)),
              `두 허근의 곱을 $${m * m}-${nn * nn}$으로 계산했다.`,
            ],
            [v + 1, "$x=1$을 넣은 값을 $a+b+c$로 보았다."],
            [a + b - c, "상수항의 부호를 바꾸어 썼다."],
            [a + c, "$b$를 빠뜨리고 $a+c$만 구했다."],
            [-v, "합의 부호를 바꾸어 썼다."],
            [v + 2 * r, `$a$를 구할 때 $${-2 * m}+r$로 $r$의 부호를 바꾸었다.`],
            [total(-2 * m, qq, qq / (1 + 2 * m)), `일차항의 계수를 전개할 때 $${2 * m}r$의 부호를 바꾸었다.`],
          ].filter(([w]) => Number.isInteger(w)) as [number, string][],
          place,
        ),
        steps: [
          `$P(x)=x^3+ax^2+bx+c$라 하면 ${conjText(cT(m, nn), cT(m, -nn))}`,
          pairText(m, nn),
          `나머지 실근을 $r$라 하면 $P(x)=(${poly([1, -2 * m, qq])})(x-r)=x^3+(${-2 * m}-r)x^2+(${qq}${tm(2 * m, "r")})x-${qq}r$이다.`,
          `일차항의 계수를 비교하면 $b=${qq}${tm(2 * m, "r")}$이고, 다른 한 근이 $b$이므로 $r=b$이다. 따라서 $r=${qq}${tm(2 * m, "r")}$에서 $r=${r}$이다.`,
          `$a=${-2 * m}-${r < 0 ? `(${r})` : r}=${a}$, $b=${b}$, $c=-${qq}\\times ${r < 0 ? `(${r})` : r}=${c}$이므로 $a+b+c=${sumT([a, b, c])}$이다.`,
        ],
      };
    },
    check([z]) {
      const f = E("x^3+ax^2+bx+c");
      // b를 정하면 a, c가 하나씩 정해지므로 a, c를 b의 일차식으로 읽는다.
      const at = (bv: number) => solve(parts(put(put(f, "b", n(bv)), "x", E(z))), ["a", "c"]);
      const [a0, c0] = at(0);
      const [a1, c1] = at(1);
      const X = E("x");
      const line = (u: Parameters<typeof rat>[0], w: Parameters<typeof rat>[0]) =>
        plus(rat(u), times(X, plus(rat(w), times(rat(u), n(-1)))));
      const A = line(a0, a1);
      const C = line(c0, c1);
      // x=b가 근이라는 식: b³+ab²+b²+c=0
      const g = reduce(plus(plus(times(times(X, X), X), times(A, times(X, X))), plus(times(X, X), C)));
      const bs = distinct(reals(rootsOf(g)));
      need(bs.length === 1, "다른 한 근이 b가 되는 경우가 하나가 아닙니다.");
      const b = bs[0];
      const [av, cv] = [reduce(put(A, "x", b)), reduce(put(C, "x", b))];
      return res(reduce(plus(plus(av, b), cv)), [b], [av, b, cv]);
    },
  }),
  spec({
    key: "real-root-product-from-common-part-value-at-imaginary-root-of-four-factors",
    format: "객관식",
    difficulty: "심화하",
    title: "한 허근에서 본 공통부분의 값이 주어진 네 일차식의 곱이 상수와 같은 방정식의 실근의 곱",
    ability: "reasoning",
    plan: "네 일차식을 상수항의 합이 같게 짝지어 공통부분을 만들고, 주어진 값이 치환한 이차방정식의 한 근임을 알아본 뒤 두 근의 합으로 다른 근을 구하여, 그 값에서 되돌린 이차방정식이 실근을 가지는지 판별식으로 확인한다.",
    why: "발문의 식이 짝지어 만든 공통부분과 같다는 것을 알아보아야 하고, 상수 $k$를 몰라도 두 근의 합으로 다른 근을 구한 뒤 실근이 나오는 쪽을 가려야 한다.",
    concepts: [1, 2],
    pre: [PRE.fourFactors, PRE.vieta, PRE.disc],
    prompt: `방정식 $@=k$의 한 허근 $\\alpha$에 대하여 $@=@$일 때, 이 방정식의 실근의 곱은? (단, $k$는 실수이다.)`,
    args: [
      [[-1, 1, 3, 5], -5, 1],
      [[0, 3, 5, 8], -17, 3],
      [[-2, 1, 2, 5], -3, 0],
      [[-5, -3, -1, 1], -6, 1],
      [[2, 3, 4, 5], -13, 4],
    ] as [u: number[], T: number, place: number][],
    make(u: number[], T: number, place: number) {
      const [u1, u2, u3, u4] = u;
      need(u1 + u4 === u2 + u3, "짝의 합이 다릅니다.");
      const s = u1 + u4;
      const [P, Q] = [u1 * u4, u2 * u3];
      const tr = -(P + Q) - T;
      need(s * s + 4 * T < 0 && s * s + 4 * tr > 0, "실근과 허근이 갈리지 않습니다.");
      const k = (T + P) * (T + Q);
      const v = -tr;
      const lhs = u.map((x) => lin(-x)).join("");
      const inner = `x^2${tm(s, "x")}`;
      const pa = (c: number) => (c ? `(t${sgn(c)})` : "t");
      return {
        branch: s > 0 ? "공통부분의 일차항이 양수" : "공통부분의 일차항이 음수",
        slots: [lhs, `\\alpha^2${tm(s, "\\alpha")}`, T],
        answer: `$${v}$`,
        wrong: strictPlaced(
          v,
          [
            [tr, "실근이 나오는 이차방정식의 두 근의 곱의 부호를 바꾸었다."],
            [-T, "허근이 나오는 쪽의 두 근의 곱을 골랐다."],
            [P * Q - k, "허근까지 네 근을 모두 곱했다."],
            [k, "$k$의 값을 실근의 곱으로 보았다."],
            [-((P + Q) - T), `두 근의 합의 부호를 바꾸어 $${P + Q}$로 놓고 다른 근을 구했다.`],
            [-s, "곱 대신 두 실근의 합을 구했다."],
            [s, "곱 대신 두 실근의 합을 구하며 부호를 바꾸었다."],
          ],
          place,
        ),
        steps: [
          `$${lin(-u1)}${lin(-u4)}=${poly([1, s, P])}$, $${lin(-u2)}${lin(-u3)}=${poly([1, s, Q])}$이므로 $${inner}=t$로 놓으면 주어진 방정식은 $${pa(P)}${pa(Q)}=k$, 곧 $t^2${tm(P + Q, "t")}${sgn(P * Q)}-k=0$이다.`,
          `허근 $\\alpha$에서 $t$의 값은 $\\alpha^2${tm(s, "\\alpha")}=${T}$이므로 $t=${T}$는 이 이차방정식의 한 근이다.`,
          `두 근의 합이 $${-(P + Q)}$이므로 다른 근은 $t=${-(P + Q)}-(${T})=${tr}$이다.`,
          `$t=${T}$일 때 $x^2${tm(s, "x")}${sgn(-T)}=0$의 판별식은 $${discT(1, s, -T)}$로 음수이므로 허근만 나오고, $t=${tr}$일 때 $x^2${tm(s, "x")}${sgn(-tr)}=0$의 판별식은 $${discT(1, s, -tr)}$로 양수이므로 두 실근이 나온다.`,
          `따라서 실근은 $x^2${tm(s, "x")}${sgn(-tr)}=0$의 두 근이고, 그 곱은 $${v}$이다.`,
        ],
      };
    },
    check([lhs, expr, T]) {
      // 주어진 식이 T가 되는 허수 α를 구해 방정식에 넣으면 k가 나온다.
      const g = plus(E(String(expr).replaceAll("\\alpha", "x")), times(E(String(T)), n(-1)));
      const zs = imags(rootsOf(g));
      need(zs.length === 2, "주어진 식의 값에서 허근이 나오지 않습니다.");
      const kv = reduce(put(E(lhs), "x", zs[0]));
      need(same(im(kv), n(0)), "k가 실수가 아닙니다.");
      const f = plus(E(lhs), times(re(kv), n(-1)));
      const all = rootsOf(f);
      need(all.some((z) => same(z, zs[0])), "주어진 허근이 방정식의 근이 아닙니다.");
      const rs = distinct(reals(all));
      need(rs.length === 2, "실근이 둘이 아닙니다.");
      const h = halfCubic(f);
      return res(mul(rs[0], rs[1]), [square(rs[0], h)]);
    },
  }),
  spec({
    key: "square-sum-of-real-roots-with-hidden-common-part",
    format: "단답형",
    difficulty: "심화하",
    title: "전개된 사차식에서 공통부분을 찾아 구한 두 실근의 제곱의 합",
    ability: "reasoning",
    plan: "$x^4$, $x^3$, $x^2$의 항에서 $(x^2+px)^2$을 찾아 나머지 항을 $x^2+px$로 묶고, 치환한 값마다 판별식으로 실근이 나오는 쪽을 골라 근과 계수의 관계로 제곱의 합을 구한다.",
    why: "전개된 식에서 공통부분을 스스로 찾아야 하고, 실근이 나오는 쪽을 골라 곱셈 공식의 변형으로 값을 구해야 한다.",
    concepts: [1, 2],
    pre: [PRE.commonPart, PRE.disc, PRE.vietaValue],
    prompt: `사차방정식 $@=0$의 두 실근을 $\\alpha$, $\\beta$라 할 때, $\\alpha^2+\\beta^2$의 값을 구하시오.`,
    args: [
      [1, 1, -2],
      [2, 2, -3],
      [-1, 3, -1],
      [3, 1, -4],
      [-2, 4, -2],
    ] as [p: number, tr: number, ti: number][],
    make(p: number, tr: number, ti: number) {
      need(p * p + 4 * tr > 0 && p * p + 4 * ti < 0, "실근과 허근이 갈리지 않습니다.");
      const c = -(tr + ti);
      const d = tr * ti;
      const cs = [1, 2 * p, p * p + c, c * p, d];
      const inner = `x^2${tm(p, "x")}`;
      const v = p * p + 2 * tr;
      return {
        branch: p > 0 ? "공통부분의 일차항이 양수" : "공통부분의 일차항이 음수",
        slots: [poly(cs)],
        answer: `$${v}$`,
        steps: [
          `$${poly([1, 2 * p, p * p, 0, 0])}=(${inner})^2$이고 남은 항은 $${poly([c, c * p, d])}=${c === 1 ? "" : c === -1 ? "-" : c}(${inner})${sgn(d)}$이므로 좌변은 $(${inner})^2${tm(c, `(${inner})`)}${sgn(d)}$이다.`,
          `$${inner}=t$로 놓으면 $t^2${tm(c, "t")}${sgn(d)}=0$, 곧 $${linear([tr, ti], "t")}=0$이므로 $t=${tr}$ 또는 $t=${ti}$이다.`,
          `$t=${ti}$일 때 $x^2${tm(p, "x")}${sgn(-ti)}=0$의 판별식은 $${discT(1, p, -ti)}$로 음수이므로 허근만 나온다.`,
          `$t=${tr}$일 때 $x^2${tm(p, "x")}${sgn(-tr)}=0$의 판별식은 $${discT(1, p, -tr)}$로 양수이므로 두 실근 $\\alpha$, $\\beta$는 이 이차방정식의 근이고, $\\alpha+\\beta=${-p}$, $\\alpha\\beta=${-tr}$이다.`,
          `따라서 $\\alpha^2+\\beta^2=(\\alpha+\\beta)^2-2\\alpha\\beta=${p * p}${sgn(2 * tr)}=${v}$이다.`,
        ],
      };
    },
    check([s]) {
      const f = sideOf(`${s}=0`);
      const all = rootsOf(f);
      const rs = distinct(reals(all));
      need(rs.length === 2, "실근이 둘이 아닙니다.");
      const h = halfCubic(f);
      return res(sumOf(rs.map((z) => mul(z, z))), desc(distinct(all.map((z) => square(z, h)))));
    },
  }),
  spec({
    key: "middle-coefficient-of-symmetric-quartic-from-irrational-root",
    format: "단답형",
    difficulty: "심화하",
    title: "무리수인 한 근이 주어진 계수가 대칭인 사차방정식의 가운데 계수",
    ability: "reasoning",
    plan: "주어진 근의 역수가 분모의 유리화로 그 켤레 무리수임을 보이고, 양변을 $x^2$으로 나누어 $x+\\dfrac{1}{x}$로 치환한 이차방정식에 그 근에서의 값을 넣는다.",
    why: "계수가 대칭인 꼴을 알아보아 $x+\\dfrac{1}{x}$로 치환해야 하고, 주어진 근에서 그 값을 구하려면 역수를 유리화해야 한다.",
    concepts: [4],
    pre: [PRE.symmetricQuartic, PRE.cubeOfSum, PRE.identity],
    prompt: `사차방정식 $x^4@+kx^2@+1=0$의 한 근이 $@$일 때, 실수 $k$의 값을 구하시오.`,
    args: [
      [-3, 2, 1, 3],
      [-5, 3, 2, 2],
      [2, 2, -1, 3],
      [-7, 4, 1, 15],
      [1, 3, -2, 2],
    ] as [A: number, p: number, a: number, q: number][],
    make(A: number, p: number, a: number, q: number) {
      need(p * p - a * a * q === 1, "주어진 근과 그 켤레의 곱이 1이 아닙니다.");
      const t0 = 2 * p;
      const k = 2 - t0 * t0 - A * t0;
      const root = surdSum(p, a, q);
      const other = surdSum(p, -a, q);
      return {
        branch: a > 0 ? "근의 무리수 부분이 양수" : "근의 무리수 부분이 음수",
        slots: [tm(A, "x^3"), tm(A, "x"), root],
        answer: `$${k}$`,
        steps: [
          `$\\dfrac{1}{${root}}=\\dfrac{${other}}{(${root})(${other})}=\\dfrac{${other}}{${p * p}-${a * a * q}}=${other}$이므로 주어진 근을 $\\alpha$라 하면 $\\alpha+\\dfrac{1}{\\alpha}=${t0}$이다.`,
          `$x=0$은 근이 아니므로 양변을 $x^2$으로 나누면 $x^2+\\dfrac{1}{x^2}${tm(A, "\\left(x+\\dfrac{1}{x}\\right)")}+k=0$이다.`,
          `$x+\\dfrac{1}{x}=t$로 놓으면 $x^2+\\dfrac{1}{x^2}=t^2-2$이므로 $t^2${tm(A, "t")}+k-2=0$이다.`,
          `$\\alpha$가 근이므로 $t=${t0}$이 이 방정식을 만족하고, $${t0 * t0}${sgn(A * t0)}+k-2=0$이다.`,
          `따라서 $k=${k}$이다.`,
        ],
      };
    },
    check([x3, x1, z]) {
      const alpha = E(z);
      const [re0] = approx(alpha);
      // 수치로 k를 어림한 뒤, 그 k로 세운 방정식의 근에 주어진 수가 정확히 드는지 본다.
      const base = E(`x^4${x3}${x1}+1`);
      const [b] = approx(put(base, "x", alpha));
      const guess = Math.round(-b / (re0 * re0));
      const f = E(`x^4${x3}${tm(guess, "x^2")}${x1}+1`);
      const roots = rootsOf(f);
      need(roots.some((w) => same(w, alpha)), "주어진 수가 근이 아닙니다.");
      const inv = roots.find((w) => same(reduce(mul(w, alpha)), n(1)));
      need(!!inv, "역수가 근이 아닙니다.");
      return res(n(guess), [inv!, reduce(plus(alpha, inv!))]);
    },
  }),
  spec({
    key: "coefficient-sum-of-cubic-sharing-a-root-with-imaginary-quadratic",
    format: "서술형",
    difficulty: "심화하",
    title: "허근만 가지는 이차방정식과 공통인 근을 가지는 실계수 삼차방정식의 두 계수의 합",
    ability: "reasoning",
    plan: "이차방정식이 허근만 가지므로 공통인 근이 허근임을 밝히고, 그 켤레복소수도 삼차방정식의 근이 되어 삼차식이 그 이차식으로 나누어떨어짐을 끌어낸 뒤, 이차항의 계수를 비교하여 나머지 일차식을 정한다.",
    why: "공통인 근이 허근이라는 것을 판별식으로 밝혀야 켤레복소수를 쓸 수 있고, 삼차식을 이차식과 일차식의 곱으로 놓아 주어진 이차항의 계수로 일차식을 정해야 한다.",
    concepts: [3, 2],
    pre: [PRE.disc, PRE.conjRule, PRE.identity],
    prompt: `삼차방정식 $x^3@+ax+b=0$과 이차방정식 $@=0$이 공통인 근을 가질 때, $a+b$의 값을 구하고, 그 과정을 서술하시오. (단, $a$, $b$는 실수이다.)`,
    args: [
      [1, 2, 1],
      [-1, 1, 3],
      [2, 1, -2],
      [1, 3, -2],
      [-1, 2, 2],
    ] as [m: number, n: number, k: number][],
    make(m: number, nn: number, k: number) {
      const qq = m * m + nn * nn;
      const quad = [1, -2 * m, qq];
      const E2 = k - 2 * m;
      need(E2 !== 0, "이차항이 없습니다.");
      const a = qq - 2 * m * k;
      const b = qq * k;
      const v = a + b;
      // 잘못 놓은 이차식 x²+ux+qq 와 일차식 x+j 로 계산한 a+b
      const total = (u: number, j: number) => qq + u * j + qq * j;
      const flipPair = total(2 * m, E2 - 2 * m);
      const flipK = total(-2 * m, E2 - 2 * m);
      const flipA = qq + 2 * m * k + b;
      for (const w of [flipPair, flipK, flipA]) need(w !== v, "오류의 결과가 정답과 같습니다.");
      const [z, w] = [cT(m, nn), cT(m, -nn)];
      return {
        branch: k > 0 ? "실근이 음수" : "실근이 양수",
        slots: [tm(E2, "x^2"), poly(quad)],
        answer: `$${v}$`,
        steps: [
          [
            `$${poly(quad)}=0$의 판별식은 $${discT(1, -2 * m, qq)}$로 음수이므로 이 이차방정식의 근은 두 허근 $${z}$, $${w}$뿐이다. 따라서 공통인 근은 허근이고, 그것을 $\\alpha$라 하면 $\\alpha$는 $${z}$, $${w}$ 가운데 하나이다.`,
            `공통인 근을 이차방정식의 근으로 잡았으나 그것이 허근임을 밝히지 않았다.`,
            `근의 공식으로 두 근 $${z}$, $${w}$를 구해 둘 다 허근임을 보여도 된다.`,
            `공통인 근을 실근으로 보고 두 방정식에서 이차항을 없애려 했다.`,
          ],
          [
            `$P(x)=x^3${tm(E2, "x^2")}+ax+b$라 하면 $P(x)$의 계수가 모두 실수이므로 $\\overline{P(\\alpha)}=P(\\overline{\\alpha})$이고, $P(\\alpha)=0$에서 $\\overline{\\alpha}$도 $P(x)=0$의 근이다. 곧 $${z}$, $${w}$가 모두 근이므로 $P(x)$는 $${poly(quad)}$로 나누어떨어지고, $P(x)=(${poly(quad)})(x+k)$로 놓을 수 있다.`,
            `켤레복소수도 근임을 썼으나 $P(x)$가 이차식으로 나누어떨어짐을 밝히지 않았다.`,
            `$P(x)$를 $${poly(quad)}$로 나눈 나머지가 $0$이 되도록 $a$, $b$를 정해도 된다.`,
            `두 허근의 합의 부호를 바꾸어 $P(x)=(${poly([1, 2 * m, qq])})(x+k)$로 놓아 $a+b=${flipPair}$을 얻었다.`,
          ],
          [
            `우변의 이차항의 계수는 $k${sgn(-2 * m)}$이므로 $k${sgn(-2 * m)}=${E2}$에서 $k=${k}$이다.`,
            `이차항의 계수를 비교하는 식을 세웠으나 $k$의 값을 바르게 구하지 못했다.`,
            `$x=0$을 넣은 상수항의 비교로 $b$를 $k$로 나타낸 뒤 이차항의 계수와 함께 풀어도 된다.`,
            `$${-2 * m}$을 옮길 때 부호를 바꾸지 않아 $k=${E2 - 2 * m}$으로 했고, $a+b=${flipK}$을 얻었다.`,
          ],
          [
            `$(${poly(quad)})${lin(-k)}=x^3${tm(E2, "x^2")}${tm(a, "x")}${sgn(b)}$이므로 일차항과 상수항을 비교하면 $a=${a}$, $b=${b}$이다.`,
            `전개하여 $a$, $b$ 가운데 하나만 바르게 구했다.`,
            `$P(x)$에 $x=${-k}$를 넣으면 $0$이므로 그 식과 이차항의 비교로 $a$, $b$를 구해도 된다.`,
            `일차항의 계수를 $${qq}${sgn(2 * m * k)}$로 부호를 바꾸어 $a+b=${flipA}$을 얻었다.`,
          ],
          `따라서 $a+b=${sumT([a, b])}$이다.`,
        ],
      };
    },
    check([x2, quad]) {
      const zs = imags(rootsOf(E(String(quad))));
      need(zs.length === 2, "이차방정식이 허근을 가지지 않습니다.");
      const f = E(`x^3${x2}+ax+b`);
      const [a, b] = solve(parts(put(f, "x", zs[0])), ["a", "b"]);
      const g = put(put(f, "a", rat(a)), "b", rat(b));
      const all = rootsOf(g);
      need(all.some((z) => same(z, zs[1])), "켤레복소수가 근이 아닙니다.");
      const left = reals(all);
      need(left.length === 1, "실근이 하나가 아닙니다.");
      const pair = reduce(times(plus(E("x"), times(zs[0], n(-1))), plus(E("x"), times(zs[1], n(-1)))));
      const sum = plus(zs[0], zs[1]);
      const disc = reduce(plus(mul(sum, sum), times(mul(zs[0], zs[1]), n(-4))));
      return res(rat(a.add(b)), [disc], [pair], [reduce(times(left[0], n(-1)))], [rat(a), rat(b)]);
    },
  }),
  spec({
    key: "shortest-side-of-right-triangle-from-hypotenuse-and-area",
    format: "서술형",
    difficulty: "심화하",
    title: "빗변의 길이와 넓이가 주어진 직각삼각형의 가장 짧은 변",
    ability: "problem_solving",
    plan: "빗변이 아닌 두 변을 문자로 놓아 피타고라스 정리와 넓이로 두 식을 세우고, 한 문자를 없애 $x^2$에 대한 이차방정식이 되는 사차방정식을 푼 뒤 길이가 양수라는 조건으로 근을 고른다.",
    why: "도형의 조건을 식으로 옮겨 사차방정식을 세워야 하고, $x^2$을 한 문자로 놓아 푼 뒤 음수인 근을 버려야 한다.",
    concepts: [1],
    pre: [PRE.pythagoras, PRE.evenQuartic, PRE.factor],
    prompt: `빗변의 길이가 $@$이고 넓이가 $@$인 직각삼각형에서 가장 짧은 변의 길이를 구하고, 그 과정을 서술하시오.`,
    args: [
      [3, 4],
      [5, 12],
      [6, 8],
      [8, 15],
      [2, 3],
    ] as [a: number, b: number][],
    make(a: number, b: number) {
      const c2 = a * a + b * b;
      const c = Number.isInteger(Math.sqrt(c2)) ? `${Math.sqrt(c2)}` : `\\sqrt{${c2}}`;
      const S = (a * b) / 2;
      const P = a * b;
      const [s, l] = [Math.min(a, b), Math.max(a, b)];
      return {
        branch: Number.isInteger(Math.sqrt(c2)) ? "빗변이 자연수" : "빗변이 무리수",
        slots: [c, S],
        answer: `$${s}$`,
        steps: [
          [
            `빗변이 아닌 두 변의 길이를 $x$, $y$라 하면 피타고라스 정리에서 $x^2+y^2=${c2}$이고, 넓이에서 $\\dfrac{1}{2}xy=${S}$이므로 $xy=${P}$이다.`,
            `두 변을 문자로 놓았으나 두 식 가운데 하나만 세웠다.`,
            `$(x+y)^2=x^2+y^2+2xy$, $(x-y)^2=x^2+y^2-2xy$로 두 변의 합과 차를 구해도 된다.`,
            `넓이의 식에서 $\\dfrac{1}{2}$을 빠뜨려 $xy=${S}$로 했다.`,
          ],
          [
            `$y=\\dfrac{${P}}{x}$를 $x^2+y^2=${c2}$에 넣고 양변에 $x^2$을 곱하면 $${poly([1, 0, -c2, 0, P * P])}=0$이다.`,
            `한 문자를 없앴으나 사차방정식을 바르게 정리하지 못했다.`,
            `$x^2$과 $y^2$이 두 근인 이차방정식 $t^2-${c2}t+${P * P}=0$을 바로 세워도 된다.`,
            `$y^2=\\dfrac{${P}}{x^2}$로 잘못 넣었다.`,
          ],
          [
            `$x^2=t$로 놓으면 $t^2-${c2}t+${P * P}=0$, 곧 $${linear([s * s, l * l], "t")}=0$이므로 $t=${s * s}$ 또는 $t=${l * l}$이다.`,
            `$x^2$을 한 문자로 놓았으나 그 이차방정식을 바르게 풀지 못했다.`,
            `근의 공식으로 풀어도 된다.`,
            `인수분해할 때 두 근의 부호를 바꾸어 $t=${-s * s}$ 또는 $t=${-l * l}$로 구했다.`,
          ],
          [
            `$x^2=${s * s}$ 또는 $x^2=${l * l}$에서 $x=\\pm ${s}$ 또는 $x=\\pm ${l}$이고, 변의 길이는 양수이므로 $x=${-s}$, $x=${-l}$은 버리고 $x=${s}$ 또는 $x=${l}$이다. $x=${s}$이면 $y=${l}$, $x=${l}$이면 $y=${s}$이므로 빗변이 아닌 두 변의 길이는 $${s}$, $${l}$이다.`,
            `$x$의 값을 구했으나 음수인 근을 버리는 까닭을 밝히지 않았거나 두 변의 길이를 하나만 정했다.`,
            `$y$에 대해서도 같은 사차방정식이 나오므로 두 변의 길이가 $${s}$, $${l}$임을 보여도 된다.`,
            `$t$의 값을 그대로 변의 길이로 썼다.`,
          ],
          `빗변은 가장 긴 변이므로 가장 짧은 변의 길이는 $${s}$이다.`,
        ],
      };
    },
    check([c, S]) {
      const cc = E(String(c));
      const c2 = reduce(mul(cc, cc));
      const P = times(E(String(S)), n(2));
      const f = plus(plus(E("x^4"), times(c2, times(E("x^2"), n(-1)))), mul(P, P));
      const pos = ascending(distinct(reals(rootsOf(f)))).filter((z) => approx(z)[0] > 0);
      need(pos.length === 2, "양수인 근이 둘이 아닙니다.");
      return res(pos[0], [c2, reduce(P)], [reduce(f)], pos.map((z) => reduce(mul(z, z))), pos);
    },
  }),
];
