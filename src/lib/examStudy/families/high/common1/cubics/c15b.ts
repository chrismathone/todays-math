/**
 * HC10215 삼차방정식과 사차방정식(2) — 심화하.
 *
 * 허근이 주어진 삼차방정식의 계수와 나머지 근, 짝지은 네 일차식의 허근에서 본 공통부분의 값, 펼쳐 놓은
 * 공통부분, 계수가 대칭인 사차방정식의 한 근, 직각삼각형의 변을 다룬다. 삼차방정식의 근과 계수의 관계는
 * 쓰지 않는다.
 */
import { E, eq, n, need, plus, put, rat, res, solve, times } from "../../check";
import { spec, type HighSpec } from "../../spec";
import {
  approx,
  ascending,
  bothOmega,
  conj,
  distinct,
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
    key: "coefficient-total-from-real-and-imaginary-root",
    format: "객관식",
    difficulty: "심화하",
    title: "실근 하나와 허근 하나가 주어진 실계수 삼차방정식의 세 계수의 합",
    ability: "calculation",
    plan: "켤레복소수도 근임을 밝혀 두 허근으로 이차식을 만들고, 주어진 실근의 일차식과 곱하여 전개한 뒤 계수를 읽는다.",
    why: "켤레복소수도 근임을 끌어내 세 근을 모두 갖추어야 하고, 세 일차식의 곱을 전개하여 세 계수를 모두 구해야 한다.",
    concepts: [3],
    pre: [PRE.conjRule, PRE.fromRoots, PRE.identity],
    idle: conjIdle(1),
    prompt: `삼차방정식 $x^3+ax^2+bx+c=0$의 두 근이 $@$, $@$일 때, $a+b+c$의 값은? (단, $a$, $b$, $c$는 실수이다.)`,
    args: [
      [2, 1, 1, 1],
      [-1, 2, 1, 2],
      [3, -1, 2, 0],
      [-2, 1, 3, 2],
      [4, 2, 2, 0],
    ] as [r: number, m: number, n: number, place: number][],
    make(r: number, m: number, nn: number, place: number) {
      const qq = m * m + nn * nn;
      const cs = mulc([1, -2 * m, qq], [1, -r]);
      const [, a, b, c] = cs;
      const v = a + b + c;
      const p1 = 1 + v;
      return {
        branch: r > 0 ? "실근이 양수" : "실근이 음수",
        slots: [r, cT(m, nn)],
        answer: `$${v}$`,
        wrong: placed(
          v,
          [
            [p1, "$x=1$을 넣은 값을 그대로 답으로 했다."],
            [a + b, "$c$를 빠뜨리고 $a+b$만 구했다."],
            [(1 + r) * ((1 - m) ** 2 + nn * nn) - 1, `실근 $${r}$의 일차식을 $${lin(-r)}$로 잘못 썼다.`],
            [(1 - r) * ((1 + m) ** 2 + nn * nn) - 1, "두 허근의 합의 부호를 바꾸어 이차식을 만들었다."],
            [-v, "합의 부호를 바꾸어 썼다."],
            [
              (1 - r) * ((1 - m) ** 2 - nn * nn) - 1,
              `두 허근 $${cT(m, nn)}$, $${cT(m, -nn)}$의 곱을 $${m * m}-${nn * nn}$으로 계산했다.`,
            ],
          ],
          place,
        ),
        steps: [
          `$P(x)=x^3+ax^2+bx+c$라 하면 ${conjText(cT(m, nn), cT(m, -nn))}`,
          pairText(m, nn),
          `세 근이 $${r}$, $${cT(m, nn)}$, $${cT(m, -nn)}$이므로 $P(x)=${lin(r)}(${poly([1, -2 * m, qq])})$이다.`,
          `전개하면 $P(x)=${poly(cs)}$이므로 $a=${a}$, $b=${b}$, $c=${c}$이다.`,
          `따라서 $a+b+c=${sumT([a, b, c])}$이다.`,
        ],
      };
    },
    check([r, z]) {
      const f = E("x^3+ax^2+bx+c");
      const [a, b, c] = solve(
        [...parts(put(f, "x", E(z))), put(f, "x", E(String(r)))],
        ["a", "b", "c"],
      );
      return res(rat(a.add(b).add(c)), [eq("a", rat(a)), eq("b", rat(b)), eq("c", rat(c))]);
    },
  }),
  spec({
    key: "common-part-value-at-imaginary-root-of-four-factors",
    format: "객관식",
    difficulty: "심화하",
    title: "네 일차식의 곱으로 된 방정식의 한 허근에서 본 공통부분의 값",
    ability: "understanding",
    plan: "네 일차식을 상수항의 합이 같게 짝지어 공통부분을 만들고, 치환한 이차방정식의 두 값 가운데 되돌린 이차방정식이 허근을 가지는 값을 고른다.",
    why: "짝을 바르게 지어 공통부분을 만들어야 하고, 허근이 어느 값에서 나오는지 판별식으로 가려야 한다. 허근을 직접 구하지 않아도 된다는 것을 알아보아야 한다.",
    concepts: [1, 2],
    pre: [PRE.fourFactors, PRE.disc, PRE.factor],
    prompt: `방정식 $@=@$의 한 허근을 $\\alpha$라 할 때, $@$의 값은?`,
    args: [
      [[-1, 1, 3, 5], 33, 0],
      [[0, 3, 5, 8], 100, 0],
      [[-2, 1, 2, 5], 13, 1],
      [[-5, -3, -1, 1], 48, 2],
      [[2, 3, 4, 5], 3, 1],
    ] as [u: number[], k: number, place: number][],
    make(u: number[], k: number, place: number) {
      const [u1, u2, u3, u4] = u;
      need(u1 + u4 === u2 + u3, "짝의 합이 다릅니다.");
      const s = u1 + u4;
      const [P, Q] = [u1 * u4, u2 * u3];
      const B = P * Q - k;
      const D = (P + Q) ** 2 - 4 * B;
      const root = Math.sqrt(D);
      need(Number.isInteger(root), "치환한 이차방정식이 정수근을 가지지 않습니다.");
      const ts = [(-(P + Q) + root) / 2, (-(P + Q) - root) / 2];
      const [tr, ti] = ts;
      need(s * s + 4 * tr > 0 && s * s + 4 * ti < 0, "실근과 허근이 갈리지 않습니다.");
      const lhs = u.map((v) => lin(-v)).join("");
      const inner = `x^2${tm(s, "x")}`;
      const pa = (c: number) => (c ? `(t${sgn(c)})` : "t");
      return {
        branch: s > 0 ? "공통부분의 일차항이 양수" : "공통부분의 일차항이 음수",
        slots: [lhs, k, `\\alpha^2${tm(s, "\\alpha")}`],
        answer: `$${ti}$`,
        wrong: placed(
          ti,
          [
            [tr, "실근이 나오는 쪽의 값을 골랐다."],
            [-ti, "치환한 값의 부호를 바꾸었다."],
            [k, "우변의 수를 답으로 골랐다."],
            [tr + ti, "치환한 이차방정식의 두 근을 더했다."],
            [P + Q, "짝지은 두 이차식의 상수항을 더했다."],
            [B, "치환한 이차방정식의 상수항을 골랐다."],
            [-tr, "실근이 나오는 쪽의 값의 부호를 바꾸었다."],
          ],
          place,
        ),
        steps: [
          `$${lin(-u1)}${lin(-u4)}=${poly([1, s, P])}$, $${lin(-u2)}${lin(-u3)}=${poly([1, s, Q])}$이므로 이렇게 짝지어 곱하면 $${inner}$가 되풀이된다.`,
          `$${inner}=t$로 놓으면 $${pa(P)}${pa(Q)}=${k}$, 곧 $t^2${tm(P + Q, "t")}${sgn(B)}=0$이므로 $${linear([tr, ti], "t")}=0$에서 $t=${tr}$ 또는 $t=${ti}$이다.`,
          `$t=${tr}$일 때 $x^2${tm(s, "x")}${sgn(-tr)}=0$의 판별식은 $${discT(1, s, -tr)}$로 양수이므로 이 이차방정식의 근은 실근이다.`,
          `$t=${ti}$일 때 $x^2${tm(s, "x")}${sgn(-ti)}=0$의 판별식은 $${discT(1, s, -ti)}$로 음수이므로 허근은 이 이차방정식의 근이다.`,
          `따라서 허근 $\\alpha$는 $\\alpha^2${tm(s, "\\alpha")}=${ti}$를 만족하므로 구하는 값은 $${ti}$이다.`,
        ],
      };
    },
    check([lhs, k, expr]) {
      const text = `${lhs}=${k}`;
      const f = sideOf(text);
      const s = halfCubic(f);
      const all = rootsOf(f);
      const v = bothOmega(text, (w) => omegaValue(expr, w, "\\alpha"));
      return res(v, desc(distinct(all.map((z) => square(z, s)))));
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
    key: "remaining-two-roots-from-imaginary-root-and-constant",
    format: "서술형",
    difficulty: "심화하",
    title: "한 허근과 상수항이 주어진 실계수 삼차방정식의 나머지 두 근",
    ability: "calculation",
    plan: "켤레복소수도 근임을 밝혀 두 허근으로 이차식을 만들고, 그 이차식과 일차식의 곱으로 놓아 상수항을 비교하여 실근을 구한다.",
    why: "계수가 실수라는 조건에서 켤레복소수도 근임을 끌어내야 하고, 미지수가 없는 상수항을 골라 비교해야 한다.",
    concepts: [3],
    pre: [PRE.conjRule, PRE.fromRoots, PRE.identity],
    prompt: `삼차방정식 $x^3+ax^2+bx@=0$의 한 근이 $@$일 때, 나머지 두 근을 구하고, 그 과정을 서술하시오. (단, $a$, $b$는 실수이다.)`,
    args: [
      [1, 3, 2],
      [2, 1, -3],
      [-1, 2, -4],
      [3, -1, -2],
      [-2, 3, 4],
    ] as [m: number, n: number, r: number][],
    make(m: number, nn: number, r: number) {
      const qq = m * m + nn * nn;
      const c = -r * qq;
      const [z, w] = [cT(m, nn), cT(m, -nn)];
      const answer = orList([w, r]);
      return {
        branch: r > 0 ? "실근이 양수" : "실근이 음수",
        slots: [sgn(c), z],
        answer,
        steps: [
          [
            `$P(x)=x^3+ax^2+bx${sgn(c)}$라 하면 ${conjText(z, w)}`,
            `$${w}$도 근이라고 썼으나 그 까닭을 밝히지 않았다.`,
            `$P(${z})=0$을 전개하여 실수부분과 허수부분을 각각 $0$으로 놓아 $a$, $b$를 먼저 구해도 된다.`,
            `실수부분의 부호까지 바꾼 $${cT(-m, -nn)}$를 다른 근으로 보았다.`,
          ],
          [
            pairText(m, nn),
            `두 허근으로 이차방정식을 세웠으나 두 근의 곱을 바르게 구하지 못했다.`,
            `$(x-${z === "i" ? "i" : `(${z})`})(x-${`(${w})`})$를 직접 전개해도 된다.`,
            `두 근의 곱을 $${m * m - nn * nn}$으로 계산했다.`,
          ],
          [
            `따라서 $P(x)=(${poly([1, -2 * m, qq])})(x+k)$로 놓을 수 있고, 상수항을 비교하면 $${qq}k=${c}$에서 $k=${-r}$이다.`,
            `$P(x)$를 이차식과 일차식의 곱으로 놓았으나 비교할 항을 고르지 못했다.`,
            `$P(x)$를 $${poly([1, -2 * m, qq])}$로 나눈 나머지가 $0$이 되도록 $a$, $b$를 정해도 된다.`,
            `상수항을 비교할 때 부호를 바꾸어 $k=${r}$로 했다.`,
          ],
          `나머지 실근은 $x+k=0$의 근이므로 $x=${r}$이다.`,
          `따라서 나머지 두 근은 ${answer}이다.`,
        ],
      };
    },
    check([c, z]) {
      const f = E(`x^3+ax^2+bx${c}`);
      const [a, b] = solve(parts(put(f, "x", E(z))), ["a", "b"]);
      const g = put(put(f, "a", rat(a)), "b", rat(b));
      const left = reals(rootsOf(g));
      need(left.length === 1, "실근이 하나가 아닙니다.");
      const w = conj(E(z));
      const pair = reduce(times(plus(E("x"), times(E(z), n(-1))), plus(E("x"), times(w, n(-1)))));
      return res(orList([write(w), write(left[0])]), [w], [pair], [reduce(times(left[0], n(-1)))]);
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
