/**
 * HC10215 삼차방정식과 사차방정식(2) — 심화하.
 *
 * 허근이 주어진 삼차방정식의 계수와 나머지 근, 짝지은 네 일차식의 허근에서 본 공통부분의 값, 펼쳐 놓은
 * 공통부분, 계수가 대칭인 사차방정식의 한 근, 직각삼각형의 변을 다룬다. 삼차방정식의 근과 계수의 관계는
 * 쓰지 않는다.
 */
import { E, coef, eq, n, need, plus, put, rat, res, solve, times, val } from "../../check";
import { spec, type HighSpec } from "../../spec";
import { im, re } from "../equations/check";
import {
  approx,
  ascending,
  bothOmega,
  coefsOf,
  conj,
  distinct,
  imags,
  mul,
  numericRoots,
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

/** 수만 남은 식의 값 */
const num = (z: Parameters<typeof reduce>[0]) => {
  const v = val(reduce(z));
  return Number(v.n) / Number(v.d);
};
/** 부호를 분수 앞에 둔 p/q의 글 */
const frac = (p: number, q: number | string) => `${p < 0 ? "-" : ""}\\dfrac{${Math.abs(p)}}{${q}}`;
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
            [-v, "$a+b+c$의 부호를 바꾸어 썼다."],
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
    key: "real-root-product-from-imaginary-root-product-of-four-factors",
    format: "객관식",
    difficulty: "심화하",
    title: "두 허근의 곱이 주어진 네 일차식의 곱이 상수와 같은 방정식의 실근의 곱",
    ability: "reasoning",
    plan: "네 일차식을 상수항의 합이 같게 짝지어 공통부분을 만들고, 두 허근이 되돌린 두 이차방정식 가운데 한쪽에서 함께 나온다는 것을 밝혀 그 두 근의 곱으로 치환한 값을 구한 뒤, 치환한 이차방정식의 두 근의 합으로 다른 값을 구하여 실근의 곱을 구한다.",
    why: "공통부분을 만들도록 짝을 지어야 하고, 허근이 둘뿐이므로 치환한 값이 실수이고 두 허근이 켤레복소수로 한 이차방정식에서 나온다는 판단, 그 곱을 치환한 값으로 바꾸는 판단, 상수 $k$를 몰라도 두 근의 합으로 다른 값을 구하는 판단이 이어진다.",
    concepts: [1, 2],
    pre: [PRE.fourFactors, PRE.vieta, PRE.disc],
    prompt: `방정식 $@=k$의 두 허근의 곱이 $@$일 때, 이 방정식의 실근의 곱은? (단, $k$는 실수이다.)`,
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
        slots: [lhs, -T],
        answer: `$${v}$`,
        wrong: strictPlaced(
          v,
          [
            [tr, "실근이 나오는 이차방정식의 두 근의 곱의 부호를 바꾸었다."],
            [P * Q - k, "허근까지 네 근을 모두 곱했다."],
            [k, "$k$의 값을 실근의 곱으로 보았다."],
            [P + Q - T, `두 허근의 곱 $${-T}$를 그대로 $t$의 값으로 놓고 다른 값을 구했다.`],
            [-((P + Q) - T), `두 근의 합의 부호를 바꾸어 $${P + Q}$로 놓고 다른 값을 구했다.`],
            [-s, "곱 대신 두 실근의 합을 구했다."],
            [s, "곱 대신 두 실근의 합을 구하며 부호를 바꾸었다."],
          ],
          place,
        ),
        steps: [
          `$${lin(-u1)}${lin(-u4)}=${poly([1, s, P])}$, $${lin(-u2)}${lin(-u3)}=${poly([1, s, Q])}$이므로 $${inner}=t$로 놓으면 주어진 방정식은 $${pa(P)}${pa(Q)}=k$, 곧 $t^2${tm(P + Q, "t")}${sgn(P * Q)}-k=0$이다.`,
          `$t$의 값마다 $x$는 계수가 실수인 이차방정식 $x^2${tm(s, "x")}-t=0$의 근이다. 이 이차방정식의 두 근의 곱은 $-t$이다. 허근이 둘뿐이므로 실근도 있고, 실근을 주는 $t$는 실수이며 두 $t$의 합 $${-(P + Q)}$도 실수이므로 두 $t$는 모두 실수이다. 계수가 실수인 이차방정식에서 허근은 켤레복소수와 함께 나오므로 두 허근은 한 $t$에서 함께 나오고, 그 곱이 $${-T}$이므로 그 $t$는 $t=${T}$이다.`,
          `두 근의 합이 $${-(P + Q)}$이므로 다른 값은 $t=${-(P + Q)}-(${T})=${tr}$이다.`,
          `$t=${T}$일 때 $x^2${tm(s, "x")}${sgn(-T)}=0$의 판별식은 $${discT(1, s, -T)}$로 음수이므로 허근만 나오고, $t=${tr}$일 때 $x^2${tm(s, "x")}${sgn(-tr)}=0$의 판별식은 $${discT(1, s, -tr)}$로 양수이므로 두 실근이 나온다.`,
          `따라서 실근은 $x^2${tm(s, "x")}${sgn(-tr)}=0$의 두 근이고, 그 곱은 $${v}$이다.`,
        ],
      };
    },
    check([lhs, m]) {
      // k를 정수 범위에서 모두 넣어, 허근이 둘이고 그 곱이 주어진 수인 k를 찾는다.
      const base = coefsOf(E(String(lhs)));
      const hits: number[] = [];
      for (let k = -3000; k <= 3000; k++) {
        const zs = numericRoots([...base.slice(0, -1), base[base.length - 1] - k]);
        const im2 = zs.filter(([, y]) => Math.abs(y) > 1e-7);
        if (im2.length !== 2) continue;
        const [[a, b], [c, d]] = im2;
        if (Math.abs(a * c - b * d - Number(m)) < 1e-6 && Math.abs(a * d + b * c) < 1e-6) hits.push(k);
      }
      need(hits.length === 1, "두 허근의 곱이 주어진 수가 되는 k가 하나가 아닙니다.");
      const f = plus(E(String(lhs)), n(-hits[0]));
      const rs = distinct(reals(rootsOf(f)));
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
    key: "coefficients-of-two-cubics-with-swapped-coefficients-sharing-an-imaginary-root",
    format: "서술형",
    difficulty: "심화하",
    title: "계수를 맞바꾼 두 삼차방정식이 공통인 허근을 가질 때의 두 계수",
    ability: "reasoning",
    plan: "공통인 허근의 켤레복소수도 두 방정식의 공통인 근임을 밝히고, 두 삼차식을 빼서 얻은 이차식으로 공통인 이차식의 일차항을 정한 뒤, 두 삼차식을 그 이차식과 일차식의 곱으로 놓아 상수항의 합에서 이차식의 상수항을 구하고, 실근을 주는 값은 버린다.",
    why: "켤레복소수까지 공통인 근이라는 판단, 두 삼차식의 차가 공통인 두 근을 근으로 가진다는 판단, 상수항의 합으로 세운 이차방정식의 두 값 가운데 허근을 주지 않는 것을 버리는 판단이 이어진다.",
    concepts: [3, 2],
    pre: [PRE.disc, PRE.conjRule, PRE.identity],
    prompt: `두 삼차방정식 $@=0$, $@=0$이 공통인 허근을 가질 때, 실수 $a$, $b$의 값을 구하고, 그 과정을 서술하시오.`,
    args: [
      [2, -1, 4],
      [3, -3, 7],
      [4, 2, 3],
      [5, -3, 9],
      [6, 3, 4],
    ] as [t: number, r: number, r2: number][],
    make(t: number, r: number, r2: number) {
      need(r + r2 === t + 1 && r !== r2, "두 일차식이 맞지 않습니다.");
      const [c, d] = [t * r, t * r2];
      const [a, b] = [r - 1, r2 - 1];
      const other = -t - 1;
      // 버려야 할 값을 남기면 a, b가 하나 더 나온다. 그 값이 정답과 같으면 그 잘못은 쓰지 않는다.
      need(other !== t, "상수항의 두 값이 같습니다.");
      const pair = `x^2-x+${t}`;
      const answer = `$a=${a}$, $b=${b}$`;
      return {
        branch: r < 0 ? "한 삼차식의 실근이 양수" : "두 삼차식의 실근이 모두 음수",
        slots: [`x^3+ax^2+bx${sgn(c)}`, `x^3+bx^2+ax${sgn(d)}`],
        answer,
        steps: [
          [
            `$P(x)=x^3+ax^2+bx${sgn(c)}$, $Q(x)=x^3+bx^2+ax${sgn(d)}$라 하고 공통인 허근을 $\\alpha$라 할 때, 두 식의 계수가 모두 실수이므로 $\\overline{\\alpha}$도 두 방정식의 근이다. 따라서 두 방정식은 $\\alpha$, $\\overline{\\alpha}$를 공통으로 가지고, $x^2+sx+t=(x-\\alpha)(x-\\overline{\\alpha})$($s$, $t$는 실수)로 놓으면 $P(x)$, $Q(x)$는 모두 $x^2+sx+t$로 나누어떨어진다. 또 $P(x)-Q(x)=(a-b)x^2-(a-b)x${sgn(c - d)}$도 $\\alpha$, $\\overline{\\alpha}$를 근으로 가진다. $${c}\\ne ${d}$이므로 $a\\ne b$이고, 양변을 $a-b$로 나누면 $x^2-x${c - d < 0 ? "-" : "+"}\\dfrac{${Math.abs(c - d)}}{a-b}=0$의 두 근이 $\\alpha$, $\\overline{\\alpha}$이므로 $s=-1$이다.`,
            `$\\overline{\\alpha}$도 두 방정식의 공통인 근임을 밝혔으나 두 식의 차로 $s$를 정하지 못했다.`,
            `$\\alpha+\\overline{\\alpha}$를 $P(\\alpha)-Q(\\alpha)=0$에서 직접 구해도 된다.`,
            `$\\alpha$ 하나만 공통인 근으로 보아 두 식의 차에서 상수항의 차를 빠뜨리고 $x^2-x=0$의 근을 공통인 근으로 보았다.`,
          ],
          [
            `$P(x)=(x^2-x+t)(x+r)$, $Q(x)=(x^2-x+t)(x+u)$로 놓으면 이차항에서 $a=r-1$, $b=u-1$, 일차항에서 $b=t-r$, $a=t-u$, 상수항에서 $tr=${c}$, $tu=${d}$이다. $a=r-1=t-u$이므로 $r+u=t+1$이다.`,
            `두 삼차식을 곱으로 놓았으나 계수 비교의 식을 일부만 세웠다.`,
            `$P(x)$를 $x^2-x+t$로 직접 나누어 나머지가 $0$일 조건을 세워도 된다.`,
            `일차항의 계수를 $t+r$로 보아 $r+u=t-1$로 세웠다.`,
          ],
          [
            `상수항을 더하면 $t(r+u)=${c}${sgn(d)}$이므로 $t(t+1)=${c + d}$, 곧 $t^2+t-${c + d}=0$에서 $t=${t}$ 또는 $t=${other}$이다. $t=${other}$이면 $${`x^2-x${sgn(other)}`}=0$의 판별식이 $${1 - 4 * other}$로 양수라 두 근이 실근이 되므로 버린다. 따라서 $t=${t}$이고, 이때 $${pair}=0$의 판별식은 $${1 - 4 * t}$로 음수이다.`,
            `$t$의 두 값을 구했으나 허근을 주지 않는 값을 버리지 않았다.`,
            `$r=${frac(c, "t")}$, $u=${frac(d, "t")}$를 $r+u=t+1$에 넣어 $t$에 대한 방정식을 세워도 된다.`,
            `$t=${other}$도 남겨 $a$, $b$를 두 쌍 구했다.`,
          ],
          [
            `$r=${frac(c, t)}=${r}$, $u=${frac(d, t)}=${r2}$이므로 $a=${r}-1=${a}$, $b=${r2}-1=${b}$이다.`,
            `$r$, $u$는 구했으나 $a$, $b$ 가운데 하나만 바르게 구했다.`,
            `$a=t-u$, $b=t-r$로 구해도 된다.`,
            `$r$, $u$를 맞바꾸어 $a=${b}$, $b=${a}$로 썼다.`,
          ],
          `따라서 ${answer}이다.`,
        ],
      };
    },
    check([p, q]) {
      const [P, Q] = [E(String(p)), E(String(q))];
      // 발문의 꼴(이차항 · 일차항이 a, b를 맞바꾼 것)을 확인하고 상수항을 읽는다.
      need(
        same(coef(P, "x", 2), E("a")) && same(coef(P, "x", 1), E("b")) &&
          same(coef(Q, "x", 2), E("b")) && same(coef(Q, "x", 1), E("a")),
        "발문의 꼴이 다릅니다.",
      );
      const [c, d] = [num(coef(P, "x", 0)), num(coef(Q, "x", 0))];
      // a, b를 정수 범위에서 모두 넣어 두 방정식이 공통인 허근을 가지는 쌍을 찾는다.
      const found: [number, number, number][] = [];
      for (let a = -20; a <= 20; a++)
        for (let b = -20; b <= 20; b++) {
          const zs = numericRoots([1, a, b, c]).filter(([, y]) => Math.abs(y) > 1e-6);
          for (const [x, y] of zs) {
            // Q(z)=z³+bz²+az+d
            let [u, v] = [1, 0];
            for (const k of [b, a, d]) [u, v] = [u * x - v * y + k, u * y + v * x];
            if (Math.hypot(u, v) < 1e-6) {
              found.push([a, b, Math.round(x * x + y * y)]);
              break;
            }
          }
        }
      need(found.length === 1, "공통인 허근을 주는 a, b가 하나가 아닙니다.");
      const [a, b, t] = found[0];
      return res(`$a=${a}$, $b=${b}$`, [n(-1)], [n(c), n(d)], [eq("t", n(t))], [eq("a", n(a)), eq("b", n(b))]);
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
