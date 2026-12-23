/** HC10210 이차방정식의 식 구하기 — 심화중, 심화상 */
import {
  E,
  Q,
  coef,
  eq,
  int,
  minus,
  n,
  need,
  only,
  plus,
  put,
  range,
  rat,
  res,
  scale,
  squareRoot,
  times,
  total,
  val,
  type Sum,
} from "../../check";
import { P, sgn, wrap } from "../../mp";
import { spec, type HighSpec } from "../../spec";
import { split } from "../kit";
import {
  C,
  atRoot,
  conj,
  div,
  isReal,
  mul,
  quadRoots,
  write,
} from "../equations/check";
import { cnum, factored, pull, surd, type Z } from "../equations/kit";
import {
  X,
  equation,
  intRoots,
  kindOf,
  mapped,
  powerSum,
  size,
  sumProduct,
  text,
  through,
} from "./check";
import { PRE, PROD, SUM, add, bySP, disc, head, lead, tri, vieta } from "./kit";

type Tri = readonly [a: number, b: number, c: number];
const ROOTS = "두 근을 $\\alpha$, $\\beta$라 할 때";
const eqn = (f: Tri) => `$${tri(...f)}=0$`;
/** 유리수 부분과 나머지 */
const cut = (z: Sum): [Q, Sum] => {
  const r: Sum = new Map([...z].filter(([k]) => k === "1|"));
  return [val(r), minus(z, r)];
};
const flip = (z: Sum) => {
  const [r, rest] = cut(z);
  return minus(rat(r), rest);
};
const pairOf = (z: Sum) => (isReal(z) ? flip(z) : conj(z));
const fromSurd = (z: Sum) => through(z, flip(z));

export const advanced: readonly HighSpec[] = [
  /* ── 심화중 ── */
  spec({
    key: "cubic-expressions-as-new-roots",
    format: "객관식",
    difficulty: "심화중",
    title: "두 근의 삼차식을 근으로 하는 이차방정식",
    ability: "problem_solving",
    plan: "근을 대입한 식으로 삼차식을 일차식으로 낮추고 새 두 근의 합과 곱을 구한다.",
    why: "차수를 낮추는 과정을 먼저 떠올려야 새 근의 합과 곱을 간단히 계산할 수 있다.",
    concepts: [1, 2],
    pre: [PRE.byRoot, PRE.sumProduct, PRE.expand],
    prompt: `이차방정식 $@=0$의 ${ROOTS}, 두 수 $\\alpha^3@\\alpha$, $\\beta^3@\\beta$를 근으로 하고 $x^2$의 계수가 $1$인 이차방정식은?`,
    args: [
      [-2, 3, 1],
      [1, 3, 1],
      [-3, 1, -5],
      [2, -1, -3],
      [-1, -3, -2],
    ] as [b: number, c: number, m: number][],
    make(b: number, c: number, m: number) {
      const S = -b;
      const [u, v] = [b * b - c + m, b * c];
      const [U, V] = [u * S + 2 * v, u * u * c + u * v * S + v * v];
      const line = (l: string) => `${head(u)}${l}${sgn(v)}`;
      const down = `${lead(-b)}\\alpha^2${lead(-c)}\\alpha`.replace(/^\+/, "");
      const right: Tri = [1, -U, V];
      return {
        branch: u > 0 ? "낮춘 식의 계수가 양수" : "낮춘 식의 계수가 음수",
        slots: [tri(1, b, c), lead(m), lead(m)],
        answer: eqn(right),
        steps: [
          `$\\alpha$는 근이므로 $\\alpha^2=${tri(0, -b, -c, "\\alpha")}$이고, 양변에 $\\alpha$를 곱하면 $\\alpha^3=${down}=${head(b * b - c)}\\alpha${sgn(v)}$이다.`,
          `따라서 $\\alpha^3${lead(m)}\\alpha=${line("\\alpha")}$이고, 같은 방법으로 $\\beta^3${lead(m)}\\beta=${line("\\beta")}$이다.`,
          `${vieta(1, b, c)} 새 두 근의 합은 $${head(u)}(\\alpha+\\beta)${sgn(2 * v)}=${U}$이다.`,
          `새 두 근의 곱은 $${head(u * u)}\\alpha\\beta${lead(u * v)}(\\alpha+\\beta)+${v * v}=${V}$이므로 구하는 이차방정식은 ${eqn(right)}이다.`,
        ],
        wrong: [
          [eqn([1, U, V]), "새 두 근의 합의 부호를 바꾸지 않았다."],
          [eqn([1, -(u * S + v), V]), "낮춘 식의 상수항을 한 번만 더했다."],
          [
            eqn([1, -U, u * u * c + v * v]),
            "새 두 근의 곱을 전개할 때 가운데의 항을 빠뜨렸다.",
          ],
          [eqn([1, -u * S, u * u * c]), "낮춘 식의 상수항을 빠뜨렸다."],
        ],
      };
    },
    check([s, m, m2]) {
      const f = E(s);
      const [z, w] = quadRoots(f);
      const up = (v: Sum, t: string) =>
        plus(mul(mul(v, v), v), put(E(`${t}x`), "x", v));
      const g = through(up(z, m), up(w, m2));
      const [S, T] = sumProduct(f);
      return res(equation(g), [eq(SUM, S), eq(PROD, T), ...sumProduct(g)]);
    },
  }),
  spec({
    key: "root-from-fractional-part",
    format: "객관식",
    difficulty: "심화중",
    title: "소수 부분이 이차방정식의 근이 되는 자연수의 제곱근",
    ability: "reasoning",
    plan: "정수 부분을 문자로 두고 짝이 되는 근과의 합과 곱에서 두 자연수의 곱의 조건을 얻는다.",
    why: "근호 안의 수를 모르므로 정수 부분과 나머지를 스스로 문자로 두고, 소수 부분의 범위에 맞지 않는 짝을 버려야 한다.",
    concepts: [1, 3],
    pre: [PRE.divisor, PRE.irrational, PRE.sumProduct],
    prompt: `제곱수가 아닌 자연수 $n$에 대하여 $\\sqrt{n}$의 소수 부분을 $t$라 하자. 두 유리수 $a$, $b$에 대하여 이차방정식 $x^2+ax+b=0$의 한 근이 $t$이고 $ab=@$일 때, 모든 $n$의 값의 합은?`,
    args: [
      [6, 2],
      [4, 1],
      [10, 3],
      [2, 0],
      [8, 4],
    ] as [half: number, less: number][],
    make(half: number, less: number) {
      const all = range(1, half)
        .filter((k) => half % k === 0)
        .map((k) => [k, half / k] as const);
      const fit = all.filter(([k, r]) => r <= 2 * k);
      const ns = fit.map(([k, r]) => k * k + r);
      const w = add(ns);
      return {
        branch: ns.length > 2 ? "알맞은 수가 셋" : "알맞은 수가 둘",
        slots: [-2 * half],
        answer: `$${w}$`,
        steps: [
          `$\\sqrt{n}$의 정수 부분을 $k$라 하면 $t=-k+\\sqrt{n}$이다. $n-k^2=r$라 하면 $k^2<n<(k+1)^2$에서 $r$는 $2k$ 이하의 자연수이다.`,
          `$a$, $b$가 유리수이므로 다른 한 근은 $-k-\\sqrt{n}$이다. 두 근의 합이 $-2k$이므로 $a=2k$이고, 두 근의 곱이 $k^2-n=-r$이므로 $b=-r$이다.`,
          `$ab=-2kr=${-2 * half}$에서 $kr=${half}$이다. $r$가 $2k$ 이하이어야 하므로 $k$, $r$의 값은 차례로 ${fit.map(([k, r]) => `$${k}$, $${r}$`).join(" 또는 ")}이다.`,
          `$n=k^2+r$이므로 $n$의 값은 ${ns.map((v) => `$${v}$`).join(", ")}이고, 구하는 합은 $${ns.join("+")}=${w}$이다.`,
        ],
        wrong: split(
          w,
          [
            [
              add(all.map(([k, r]) => k * k + r)),
              "나머지가 정수 부분의 두 배 이하라는 조건을 쓰지 않았다.",
            ],
            [ns.at(-1)!, "가장 큰 수 하나만 답했다."],
            [w - ns[0], "알맞은 수 가운데 하나를 빠뜨렸다."],
            [add(fit.map(([k]) => k * k)), "정수 부분의 제곱만 더했다."],
            [w + half, "나머지를 한 번 더 더했다."],
            [w + 2 * half, "두 계수의 곱의 절댓값을 더했다."],
            [w + 1, "정수 부분의 제곱을 잘못 계산했다."],
            [w + 3, "나머지를 잘못 더했다."],
          ],
          less,
        ),
      };
    },
    check([s]) {
      const T = E(s);
      // 자연수를 하나씩 넣어 소수 부분을 근으로 갖는 식을 실제로 만든다.
      const ns = range(2, 500).filter((v) => {
        const root = E(`\\sqrt{${v}}`);
        if (isWhole(root)) return false;
        const f = fromSurd(minus(root, n(Math.floor(Math.sqrt(v)))));
        return !minus(times(coef(f, "x", 1), coef(f, "x", 0)), T).size;
      });
      return res(
        ns.reduce((a, b) => a + b, 0),
        [eq("ab", T), ...ns.map((v) => n(v))],
      );
    },
  }),
  spec({
    key: "shifted-roots-swap-coefficients",
    format: "단답형",
    difficulty: "심화중",
    title: "두 근에 같은 수를 더하면 두 계수가 바뀌는 이차방정식",
    ability: "problem_solving",
    plan: "새 두 근의 합과 곱을 두 가지로 나타내어 두 계수에 대한 연립방정식을 푼다.",
    why: "계수와 근의 관계를 두 방정식에 모두 써서 미지수 두 개를 정해야 한다.",
    concepts: [1, 2],
    pre: [PRE.sumProduct, PRE.expand, PRE.adding],
    prompt: `이차방정식 $x^2+ax+b=0$의 ${ROOTS}, 두 수 $\\alpha@$, $\\beta@$를 근으로 하고 $x^2$의 계수가 $1$인 이차방정식은 $x^2+bx+a=0$이다. 두 상수 $a$, $b$에 대하여 $2a+b$의 값을 구하시오.`,
    args: [[1], [3], [-1], [4], [-3]] as [h: number][],
    make(h: number) {
      const [a, b] = [h - 2, -h - 2];
      return {
        branch: h > 0 ? "더한 수가 양수" : "더한 수가 음수",
        slots: [sgn(h), sgn(h)],
        answer: `$${2 * a + b}$`,
        steps: [
          `처음 방정식에서 $${SUM}=-a$, $${PROD}=b$이다.`,
          `새 두 근의 합은 $(\\alpha+\\beta)${sgn(2 * h)}=-b$이므로 $-a${sgn(2 * h)}=-b$, 곧 $b=a${sgn(-2 * h)}$이다.`,
          `새 두 근의 곱은 $\\alpha\\beta${lead(h)}(\\alpha+\\beta)+${h * h}=a$이므로 $b${lead(-h)}a+${h * h}=a$이다.`,
          `$b=a${sgn(-2 * h)}$를 넣으면 $${head(-h)}a${sgn(h * h - 2 * h)}=0$이므로 $a=${a}$이고 $b=${b}$이다.`,
          `따라서 $2a+b=2\\times ${wrap(a)}+${wrap(b)}=${2 * a + b}$이다.`,
        ],
      };
    },
    check([s, t]) {
      const h = int(E(`0${s}`));
      need(h === int(E(`0${t}`)));
      // 새 방정식은 x 대신 x-h를 넣은 식이다.
      const all = range(-40, 40);
      const [a, b] = only(
        all.flatMap((a) =>
          all
            .filter((b) => a - 2 * h === b && h * h - a * h + b === a)
            .map((b) => [a, b] as const),
        ),
      );
      const f = total(E("x^2"), scale(X, a), n(b));
      const g = mapped(f, (z) => plus(z, n(h)));
      need(!minus(g, total(E("x^2"), scale(X, b), n(a))).size);
      return res(2 * a + b, [eq("a", a), eq("b", b)]);
    },
  }),
  spec({
    key: "quartic-value-by-dividing",
    format: "단답형",
    difficulty: "심화중",
    title: "무리수나 허수를 넣은 사차식의 값",
    ability: "problem_solving",
    plan: "주어진 수를 근으로 하는 이차식을 만들어 사차식을 나누고 나머지를 구한다.",
    why: "직접 거듭제곱하지 않고 0이 되는 이차식을 만들어 다항식의 나눗셈과 이어야 한다.",
    concepts: [1, 4],
    pre: [PRE.divide, PRE.squareRoot, PRE.byRoot],
    prompt: `$x=@$일 때, $@$의 값을 구하시오.`,
    args: [
      [2, 3, 1, -2, 5],
      [1, -2, -3, 2, -4],
      [3, 7, -5, 1, 6],
      [-1, 2, 3, -1, 8],
      [2, -1, -1, 3, -7],
    ] as [p: number, v: number, m: number, l: number, r: number][],
    make(p: number, v: number, m: number, l: number, r: number) {
      const T = p * p - v;
      const f = P.coef([1, -2 * p, T]);
      const g = P.coef([1, m, l]);
      const F = f.times(g).plus(r);
      const root = surd(pull(Math.abs(v)), v < 0);
      return {
        branch: v > 0 ? "넣는 수가 무리수" : "넣는 수가 허수",
        slots: [`${p}+${root}`, F.tex],
        answer: `$${r}$`,
        steps: [
          `$x${sgn(-p)}=${root}$의 양변을 제곱하면 $(x${sgn(-p)})^2=${v}$이고, 정리하면 $${f.tex}=0$이다.`,
          `주어진 사차식을 $${f.tex}$로 나누면 몫은 $${g.tex}$, 나머지는 $${r}$이다.`,
          `곧 $${F.tex}=(${f.tex})(${g.tex})${sgn(r)}$이다.`,
          `$x=${p}+${root}$이면 $${f.tex}$의 값이 $0$이므로 구하는 값은 $${r}$이다.`,
        ],
      };
    },
    check([s, t]) {
      const z = C(s);
      return res(atRoot(E(t), z), [cut(z)[1], through(z, pairOf(z))]);
    },
  }),
  spec({
    key: "coefficients-as-new-roots",
    format: "서술형",
    difficulty: "심화중",
    title:
      "문자가 든 허근과 계수의 합으로 정한 두 계수를 근으로 하는 이차방정식",
    ability: "problem_solving",
    plan: "켤레근과의 합과 곱을 문자로 나타내어 문자의 값을 구하고 허근이 되는 것만 골라 새 식을 세운다.",
    why: "근에 든 문자의 값을 계수의 합으로 정하고, 근이 허수라는 조건으로 한 값을 버린 뒤 두 계수를 새 방정식의 근으로 바꾸어 보아야 한다.",
    concepts: [1, 3],
    pre: ["h1-02-03-c4", PRE.pair, PRE.sumProduct, PRE.factor],
    prompt: `세 실수 $a$, $b$, $k$에 대하여 이차방정식 $x^2+ax+b=0$의 한 허근이 $\\dfrac{k@}{@}$이고 $a+b=@$이다. $a$, $b$를 두 근으로 하고 $x^2$의 계수가 $1$인 이차방정식을 구하고, 그 과정을 서술하시오.`,
    args: [
      [[1, 1], 3],
      [[1, -1], 2],
      [[2, -1], 4],
      [[2, 1], 6],
      [[1, 1], -3],
    ] as [d: Z, m: number][],
    make(d: Z, m: number) {
      // 근은 (k+mi)/(u+vi)이고, k=no이면 근이 실수가 된다.
      const [u, v] = d;
      const N = u * u + v * v;
      const no = (m * u) / v;
      const k = 2 * u - no;
      const z = [(k * u + m * v) / N, (m * u - k * v) / N] as const;
      const [a, b] = [-2 * z[0], z[0] ** 2 + z[1] ** 2];
      const s = a + b;
      const top = `k${m < 0 ? "-" : "+"}${Math.abs(m)}i`;
      const bar = cnum(u, -v);
      const [re, im] = [
        P.coef([u, m * v], "k").tex,
        P.coef([-v, m * u], "k").tex,
      ];
      const [low, high] = [Math.min(k, no), Math.max(k, no)];
      const real = (no * u + m * v) / N;
      return {
        branch: z[0] > 0 ? "두 근의 합이 양수" : "두 근의 합이 음수",
        slots: [top.slice(1), cnum(...d), s],
        answer: `$${bySP(a + b, a * b)}=0$`,
        steps: [
          [
            `분모와 분자에 $${bar}$를 곱하면 분모는 $${N}$이고, 분자는 $(${top})(${bar})=(${re})+(${im})i$이다.`,
            `분모의 켤레복소수를 분모와 분자에 곱했으나 분자를 잘못 전개했다.`,
            `근을 $p+qi$로 두고 분모를 곱하여 두 실수를 구해도 된다.`,
            `분모의 켤레복소수를 분모에만 곱했다.`,
          ],
          `$a$, $b$가 실수이므로 다른 한 근은 이 근의 켤레복소수이다. 두 근의 합은 $${N === 2 ? re : `\\dfrac{2(${re})}{${N}}`}$이고, 두 근의 곱은 $\\dfrac{(${top})(${top.replace(/[+-]/, (c) => (c === "+" ? "-" : "+"))})}{(${cnum(...d)})(${bar})}=\\dfrac{k^2+${m * m}}{${N}}$이다.`,
          [
            `두 근의 합은 $-a$, 곱은 $b$이므로 $a+b=${s}$에서 $k^2+${m * m}-2(${re})=${N}\\times ${s}$이고, 정리하면 $${tri(1, -2 * u, m * m - 2 * m * v - N * s, "k")}=0$이다.`,
            `두 계수를 $k$의 식으로 나타내어 조건에 넣었으나 정리한 식이 틀렸다.`,
            `근을 $p+qi$로 두고 $-2p+p^2+q^2$의 값으로 식을 세워도 된다.`,
            `두 근의 합의 부호를 바꾸지 않고 $a$에 넣었다.`,
          ],
          [
            `좌변을 인수분해하면 $${factored(low, high, "k")}=0$이므로 $k=${low}$ 또는 $k=${high}$이다. $k=${no}$이면 주어진 근이 실수 $${real}$이 되므로 $k=${k}$이다.`,
            `$k$의 두 값은 구했으나 하나를 버리는 까닭을 적지 않았다.`,
            `분자의 허수부분이 $0$이 되는 $k$의 값을 먼저 구하여 빼도 된다.`,
            `두 값을 모두 답으로 보았다.`,
          ],
          [
            `$k=${k}$이면 주어진 근은 $${cnum(z[0], z[1])}$이므로 두 근의 합과 곱에서 $a=${a}$, $b=${b}$이고, $ab=${a * b}$이다.`,
            `$a$, $b$의 값 가운데 하나만 바르게 구했다.`,
            `두 근의 합과 곱의 식에 $k$의 값을 바로 넣어도 된다.`,
            `두 근의 합의 부호를 바꾸지 않고 $a$로 답했다.`,
          ],
          [
            `따라서 구하는 이차방정식은 $${bySP(a + b, a * b)}=0$이다.`,
            `새 이차방정식의 일차항의 계수와 상수항 가운데 하나만 바르게 썼다.`,
            `$(x-a)(x-b)=0$에 값을 넣고 전개해도 된다.`,
            `두 계수의 합의 부호를 바꾸지 않고 식에 넣었다.`,
          ],
        ],
      };
    },
    check([s, t, sum]) {
      const [m, S] = [C(`0${s}`), E(sum)];
      const at = (k: number) => div(plus(n(k), m), C(t));
      const both = range(-60, 60).filter((k) => {
        const f = through(at(k), conj(at(k)));
        return !minus(plus(coef(f, "x", 1), coef(f, "x", 0)), S).size;
      });
      need(both.length === 2);
      const z = at(only(both.filter((k) => !isReal(at(k)))));
      const f = through(z, conj(z));
      const [a, b] = [coef(f, "x", 1), coef(f, "x", 0)];
      const top = mul(plus(E("k"), m), conj(C(t)));
      return res(
        equation(through(a, b)),
        top,
        times(minus(E("k"), n(both[0])), minus(E("k"), n(both[1]))),
        both.map((k) => eq("k", k)),
        [z, eq("a", a), eq("b", b)],
        through(a, b),
      );
    },
  }),
  spec({
    key: "two-squares-from-one-wire",
    format: "서술형",
    difficulty: "심화중",
    title: "둘레의 길이의 합과 넓이의 합이 주어진 두 정사각형",
    ability: "problem_solving",
    plan: "두 변의 길이의 합과 제곱의 합에서 곱을 구하고 두 길이를 근으로 하는 식을 푼다.",
    why: "상황을 합과 제곱의 합으로 옮긴 뒤 곱을 구하여 이차방정식을 스스로 세워야 한다.",
    concepts: [1],
    pre: [PRE.area, PRE.symmetric, PRE.formula],
    prompt: `길이가 $@$ cm인 철사를 남김없이 두 도막으로 잘라 각 도막으로 정사각형을 하나씩 만들었더니 두 정사각형의 넓이의 합이 $@$ cm$^2$였다. 두 정사각형의 한 변의 길이를 각각 구하고, 그 과정을 서술하시오.`,
    args: [
      [5, 3],
      [6, 2],
      [4, 5],
      [7, 6],
      [3, 2],
    ] as [p: number, v: number][],
    make(p: number, v: number) {
      const [S, A, T] = [2 * p, 2 * p * p + 2 * v, p * p - v];
      const [low, high] = [`${p}-\\sqrt{${v}}`, `${p}+\\sqrt{${v}}`];
      return {
        branch: v > 3 ? "두 길이의 차가 큼" : "두 길이의 차가 작음",
        slots: [4 * S, A],
        answer: `$${low}$ cm, $${high}$ cm`,
        steps: [
          [
            `두 정사각형의 한 변의 길이를 $\\alpha$ cm, $\\beta$ cm라 하면 $4\\alpha+4\\beta=${4 * S}$이므로 $\\alpha+\\beta=${S}$이다.`,
            `둘레의 길이의 합은 식으로 나타냈으나 두 길이의 합을 잘못 구했다.`,
            `한 변의 길이를 $x$ cm, 다른 한 변의 길이를 $(${S}-x)$ cm로 두어도 된다.`,
            `철사의 길이를 두 길이의 합으로 보았다.`,
          ],
          `넓이의 합에서 $\\alpha^2+\\beta^2=${A}$이다.`,
          [
            `$(\\alpha+\\beta)^2=\\alpha^2+\\beta^2+2\\alpha\\beta$이므로 $${S}^2=${A}+2\\alpha\\beta$이고 $\\alpha\\beta=${T}$이다.`,
            `곱셈 공식의 변형은 바르게 썼으나 두 길이의 곱을 잘못 계산했다.`,
            `한 문자를 없앤 이차방정식을 바로 세워도 된다.`,
            `제곱의 합을 두 길이의 합의 제곱과 같다고 보았다.`,
          ],
          [
            `두 길이는 이차방정식 $${bySP(S, T)}=0$의 두 근이다.`,
            `이차방정식의 일차항의 계수와 상수항 가운데 하나만 바르게 썼다.`,
            `$x^2+(${S}-x)^2=${A}$를 정리하여 같은 식을 얻어도 된다.`,
            `합의 부호를 바꾸지 않고 식을 세웠다.`,
          ],
          `근의 공식에서 $x=${p}\\pm\\sqrt{${v}}$이고 두 값이 모두 양수이므로, 두 정사각형의 한 변의 길이는 $${low}$ cm, $${high}$ cm이다.`,
        ],
      };
    },
    check([s, t]) {
      const S = times(E(s), n(1, 4));
      const A = val(E(t));
      // 한 변을 x라 하면 x^2+(S-x)^2=A이다.
      const rest = minus(S, X);
      const f = times(
        minus(plus(E("x^2"), times(rest, rest)), rat(A)),
        n(1, 2),
      );
      const [z, w] = quadRoots(f);
      need(isReal(z) && size(z)[0] > 0 && size(w)[0] > 0);
      need(minus(z, w).size > 0);
      return res(
        `$${write(w)}$ cm, $${write(z)}$ cm`,
        eq(SUM, S),
        eq(PROD, mul(z, w)),
        f,
      );
    },
  }),
  /* ── 심화상 ── */
  spec({
    key: "quadratic-taking-reciprocal-values",
    format: "객관식",
    difficulty: "심화상",
    title: "두 근에서 역수를 값으로 갖는 이차식",
    ability: "reasoning",
    plan: "역수의 조건을 삼차식이 두 근에서 0이 된다는 조건으로 바꾸어 인수분해한다.",
    why: "분수의 조건을 다항식의 조건으로 고치고 남은 일차식을 상수항으로 정하는 발상이 필요하다.",
    concepts: [1, 4],
    pre: ["h1-01-10-c2", PRE.fromRoots, PRE.equal],
    prompt: `이차방정식 $@=0$의 ${ROOTS}, 이차항의 계수가 $@$인 이차식 $P(x)$가 $P(\\alpha)=\\dfrac{1}{\\alpha}$, $P(\\beta)=\\dfrac{1}{\\beta}$을 만족한다. $P(@)$의 값은?`,
    args: [
      [-3, 1, 2, 2, 2],
      [2, -1, 3, -1, 1],
      [4, 1, 1, 2, 3],
      [-1, -1, 2, 3, 4],
      [5, 1, -1, -2, 0],
    ] as [b: number, c: number, k: number, t: number, less: number][],
    make(b: number, c: number, k: number, t: number, less: number) {
      const m = -c;
      const F = P.coef([1, b, c]);
      const G = P.coef([k, k * b + m, k * c + m * b]);
      const w = G.put("x", t).n;
      return {
        branch: c > 0 ? "두 근의 곱이 양수" : "두 근의 곱이 음수",
        slots: [F.tex, k, t],
        answer: `$${w}$`,
        steps: [
          `조건에서 $\\alpha P(\\alpha)-1=0$, $\\beta P(\\beta)-1=0$이므로 삼차식 $xP(x)-1$은 $x=\\alpha$, $x=\\beta$에서 값이 $0$이다.`,
          `주어진 방정식의 판별식의 값이 $${disc(1, b, c)}$로 $0$이 아니어서 두 근은 서로 다르므로 $xP(x)-1$은 $(x-\\alpha)(x-\\beta)=${F.tex}$로 나누어떨어진다. 최고차항의 계수가 $${k}$이므로 $xP(x)-1=(${F.tex})(${head(k)}x+m)$이다.`,
          `$x=0$을 넣으면 $-1=${head(c)}m$이므로 $m=${m}$이다.`,
          `우변을 전개하고 $1$을 더하면 $xP(x)=${G.times(P.v("x")).tex}$이므로 $P(x)=${G.tex}$이다. 따라서 $P(${t})=${w}$이다.`,
        ],
        wrong: split(
          w,
          [
            [-w, "남은 일차식의 상수항의 부호를 바꾸어 썼다."],
            [w + 2 * t, "일차항의 계수를 비교할 때 부호를 잘못 썼다."],
            [w - 2 * t, "일차식의 상수항을 이차식에 곱하지 않았다."],
            [w + 3, "전개한 식에 1을 더하지 않았다."],
            [w - 3, "상수항을 비교할 때 틀렸다."],
            [w + 7, "이차식의 값을 구할 때 이차항만 바르게 넣었다."],
            [w - 8, "일차항에 넣은 수의 부호를 잘못 썼다."],
            [w + 11, "이차항의 계수를 곱하지 않았다."],
          ],
          less,
        ),
      };
    },
    check([s, k, t]) {
      const [z, w] = quadRoots(E(s));
      need(minus(z, w).size > 0);
      const under = val(n(1)).div(val(mul(z, w)));
      const [iz, iw] = [times(w, rat(under)), times(z, rat(under))];
      // 두 조건을 빼면 k(z+w)+u=-1/(zw)이다.
      const top = E(k);
      const u = minus(rat(under.neg()), times(top, plus(z, w)));
      const at = (v: Sum) => plus(times(top, mul(v, v)), mul(u, v));
      const c = minus(iz, at(z));
      need(!minus(plus(at(w), c), iw).size);
      const f = total(times(top, E("x^2")), times(u, X), c);
      return res(put(f, "x", int(E(t))), [eq("P(x)", f)]);
    },
  }),
  spec({
    key: "count-surd-roots-with-product",
    format: "객관식",
    difficulty: "심화상",
    title: "두 근의 곱이 주어진 무리수 근의 순서쌍의 개수",
    ability: "reasoning",
    plan: "짝이 되는 근과의 곱에서 두 자연수의 관계식을 얻고 무리수가 아닌 경우를 뺀다.",
    why: "관계식을 만족하는 경우를 모두 센 뒤 근호가 없어지는 경우를 가려내야 한다.",
    concepts: [1, 3],
    pre: [PRE.irrational, PRE.squareNumber, PRE.sumProduct],
    prompt: `두 정수 $a$, $b$에 대하여 이차방정식 $x^2+ax+b=0$의 두 근의 곱이 $@$이고 한 근이 무리수 $m+\\sqrt{n}$이다. $m$은 한 자리의 자연수이고 $n$은 자연수일 때, 순서쌍 $(m, n)$의 개수는?`,
    args: [
      [9, 3],
      [15, 1],
      [-15, 2],
      [-7, 4],
      [24, 0],
    ] as [T: number, less: number][],
    make(T: number, less: number) {
      const all = range(1, 9).filter((m) => m * m > T);
      const bad = all.filter((m) => squareRoot(m * m - T) !== undefined);
      const w = all.length - bad.length;
      return {
        branch: T > 0 ? "두 근의 곱이 양수" : "두 근의 곱이 음수",
        slots: [T],
        answer: `$${w}$`,
        steps: [
          `계수가 정수이고 한 근이 무리수 $m+\\sqrt{n}$이므로 다른 한 근은 $m-\\sqrt{n}$이다.`,
          `두 근의 곱에서 $m^2-n=${T}$이므로 $n=m^2${sgn(-T)}$이고, 두 근의 합 $2m$도 정수이므로 계수의 조건에 맞는다.`,
          `$m$은 한 자리의 자연수이고 $n$은 자연수이므로 $m$의 값은 $${all[0]}$부터 $9$까지 $${all.length}$개이다.`,
          `이 가운데 ${bad.map((m) => `$m=${m}$이면 $n=${m * m - T}$`).join(", ")}로 $\\sqrt{n}$이 자연수가 되어 근이 무리수가 아니다. 나머지 경우의 $n$은 제곱수가 아니다.`,
          `따라서 구하는 순서쌍의 개수는 $${all.length}-${bad.length}=${w}$이다.`,
        ],
        wrong: split(
          w,
          [
            [all.length, "근이 무리수가 아닌 경우를 빼지 않았다."],
            [w - 1, "알맞은 경우를 하나 빠뜨렸다."],
            [w - 2, "알맞은 경우를 둘 빠뜨렸다."],
            [w - 3, "알맞은 경우를 셋 빠뜨렸다."],
            [w + 1, "근이 무리수가 아닌 경우를 하나 넣었다."],
            [w + 2, "자연수가 아닌 경우까지 세었다."],
            [w + 3, "한 자리가 아닌 수까지 세었다."],
            [w + 4, "음의 정수인 경우까지 세었다."],
          ],
          less,
        ),
      };
    },
    check([s]) {
      const T = E(s);
      const good = range(1, 9).flatMap((m) =>
        range(1, 200)
          .filter((v) => {
            const z = E(`${m}+\\sqrt{${v}}`);
            return !isWhole(z) && !minus(mul(z, flip(z)), T).size;
          })
          .map((v) => [m, v]),
      );
      return res(good.length, [eq("n", minus(E("m^2"), T))]);
    },
  }),
  spec({
    key: "sum-and-product-unknown-together",
    format: "단답형",
    difficulty: "심화상",
    title: "두 실수의 합과 곱을 한 쌍의 근으로 보는 연립식",
    ability: "problem_solving",
    plan: "합과 곱을 두 근으로 하는 이차방정식을 풀고 두 수가 실수인 경우만 고른다.",
    why: "합과 곱을 각각 하나의 수로 보고, 실수 조건으로 두 경우 가운데 하나를 버려야 한다.",
    concepts: [1],
    pre: [PRE.disc, PRE.factor, PRE.squareSum],
    prompt: `두 실수 $x$, $y$에 대하여 $x+y+xy=@$, $xy(x+y)=@$일 때, $x^2+y^2$의 값을 구하시오.`,
    args: [
      [5, 3],
      [6, 2],
      [4, 1],
      [7, 5],
      [5, -2],
    ] as [u: number, v: number][],
    make(u: number, v: number) {
      const [A, B] = [u + v, u * v];
      return {
        branch: v > 0 ? "두 실수의 곱이 양수" : "두 실수의 곱이 음수",
        slots: [A, B],
        answer: `$${u * u - 2 * v}$`,
        steps: [
          `$x+y$와 $xy$는 합이 $${A}$, 곱이 $${B}$이므로 이차방정식 $${bySP(A, B, "t")}=0$의 두 근이고, 이 방정식을 풀면 $t=${v}$ 또는 $t=${u}$이다.`,
          `$x$, $y$는 이차방정식 $s^2-(x+y)s+xy=0$의 두 실근이므로 $(x+y)^2-4xy\\ge 0$이어야 한다.`,
          `$x+y=${v}$, $xy=${u}$이면 $${wrap(v)}^2-4\\times ${u}=${v * v - 4 * u}$로 음수이므로 $x$, $y$가 실수가 아니다.`,
          `$x+y=${u}$, $xy=${v}$이면 $${u}^2-4\\times ${wrap(v)}=${u * u - 4 * v}$로 양수이므로 조건에 맞는다.`,
          `따라서 $x^2+y^2=(x+y)^2-2xy=${u}^2-2\\times ${wrap(v)}=${u * u - 2 * v}$이다.`,
        ],
      };
    },
    check([A, B]) {
      const f = total(E("t^2"), scale(times(E(A), E("t")), -1), E(B));
      const [p, q] = intRoots(f, "t");
      const g = only(
        [
          [p, q],
          [q, p],
        ]
          .map(([s, m]) => total(E("x^2"), scale(X, -s), n(m)))
          .filter((h) => kindOf(h) >= 0),
      );
      const [S, T] = sumProduct(g);
      return res(powerSum(g, 2), [f, eq("x+y", S), eq("xy", T)]);
    },
  }),
  spec({
    key: "rational-quadratic-from-one-surd-value",
    format: "단답형",
    difficulty: "심화상",
    title: "무리수를 넣은 값 하나로 정하는 유리수 계수의 이차식",
    ability: "reasoning",
    plan: "값을 넣은 수의 일차식으로 나타내어 빼고 두 무리수를 근으로 하는 식을 세운다.",
    why: "값이 무리수인 조건을 근에 대한 조건으로 바꾸려면 알맞은 일차식을 찾아 빼야 한다.",
    concepts: [3, 4],
    pre: [PRE.irrational, PRE.fromRoots, PRE.linear],
    prompt: `계수가 모두 유리수인 이차식 $f(x)$에 대하여 $f(@)=@$이고 $f(0)=@$일 때, $f(@)$의 값을 구하시오.`,
    args: [
      [1, 2, 1, 4, 2, 3],
      [2, 3, 2, 1, -1, 1],
      [-1, 5, -1, 2, 3, -2],
      [3, 2, 3, 5, 1, 4],
      [1, 3, -2, 1, 4, -1],
    ] as [p: number, q: number, w: number, u: number, k: number, t: number][],
    make(p: number, q: number, w: number, u: number, k: number, t: number) {
      const T = p * p - q;
      const F = P.coef([1, -2 * p, T]);
      const L = P.coef([w, u - w * p]);
      const f = F.times(k).plus(L);
      const N = k * T + u - w * p;
      const v = f.put("x", t).n;
      const [z, y] = [`${p}+\\sqrt{${q}}`, `${p}-\\sqrt{${q}}`];
      const g = `f(x)-(${L.tex})`;
      return {
        branch: k > 0 ? "이차항의 계수가 양수" : "이차항의 계수가 음수",
        slots: [z, `${u}${lead(w)}\\sqrt{${q}}`, N, t],
        answer: `$${v}$`,
        steps: [
          `$${u}${lead(w)}\\sqrt{${q}}=${head(w)}(${z})${sgn(u - w * p)}$이므로 $g(x)=${g}$로 두면 $g(${z})=0$이다.`,
          `$g(x)$의 계수는 모두 유리수이므로 $x=${y}$도 이차방정식 $g(x)=0$의 근이다.`,
          `두 근의 합은 $${2 * p}$, 곱은 $${T}$이므로 $f(x)$의 이차항의 계수를 $k$라 하면 $${g}=k(${F.tex})$이다.`,
          `$x=0$을 넣으면 $${N}-${wrap(u - w * p)}=${head(T)}k$이므로 $k=${k}$이고 $f(x)=${f.tex}$이다.`,
          `따라서 $f(${t})=${v}$이다.`,
        ],
      };
    },
    check([s, v, N, t]) {
      const [z, V] = [E(s), E(v)];
      const zz = mul(z, z);
      // f(x)=ax^2+bx+c의 값을 유리수 부분과 무리수 부분으로 나누어 a, b를 구한다.
      const part = (u: Sum) => {
        const [r, rest] = cut(u);
        const [[key, c]] = [...rest];
        return { r, key, c };
      };
      const [one, two, right] = [z, zz, V].map(part);
      need(one.key === two.key && one.key === right.key);
      const c = val(E(N));
      const R = right.r.add(c.neg());
      const D = two.c.mul(one.r).add(one.c.mul(two.r).neg());
      const a = right.c.mul(one.r).add(one.c.mul(R).neg()).div(D);
      const b = two.c.mul(R).add(right.c.mul(two.r).neg()).div(D);
      const f = total(times(rat(a), E("x^2")), times(rat(b), X), rat(c));
      need(!minus(mul(put(f, "x", z), n(1)), V).size);
      return res(put(f, "x", int(E(t))), [eq("k", a), eq("f(x)", f)]);
    },
  }),
  spec({
    key: "equation-unchanged-by-squaring-roots",
    format: "서술형",
    difficulty: "심화상",
    title: "두 근의 제곱에 같은 수를 더해도 바뀌지 않는 이차방정식",
    ability: "reasoning",
    plan: "새 두 근이 처음 두 근과 어떤 차례로 같은지 두 경우로 나누어 합과 곱을 구한다.",
    why: "두 근의 모임이 같다는 뜻을 두 경우로 나누고 서로 다르다는 조건을 써야 한다.",
    concepts: [1, 2],
    pre: [PRE.solution, PRE.difference, PRE.disc],
    prompt: `서로 다른 두 수 $\\alpha$, $\\beta$를 근으로 하고 $x^2$의 계수가 $1$인 이차방정식이 있다. 두 수 $\\alpha^2@$, $\\beta^2@$를 근으로 하고 $x^2$의 계수가 $1$인 이차방정식이 처음 방정식과 같을 때, 처음 방정식을 모두 구하고, 그 과정을 서술하시오.`,
    args: [[2], [-3], [5], [-2], [4]] as [q: number][],
    make(q: number) {
      const [f, g] = [tri(1, -1, q), tri(1, 1, q + 1)];
      return {
        branch: q > 0 ? "더한 수가 양수" : "더한 수가 음수",
        slots: [sgn(q), sgn(q)],
        answer: `$${f}=0$ 또는 $${g}=0$`,
        steps: [
          `두 방정식이 같으므로 두 수 $\\alpha^2${sgn(q)}$, $\\beta^2${sgn(q)}$는 차례로 $\\alpha$, $\\beta$이거나 $\\beta$, $\\alpha$이다.`,
          [
            `$\\alpha^2${sgn(q)}=\\alpha$, $\\beta^2${sgn(q)}=\\beta$이면 $\\alpha$, $\\beta$는 모두 $${f}=0$의 근이고 서로 다르므로 처음 방정식은 $${f}=0$이다.`,
            `두 수가 한 이차방정식의 근임은 말했으나 처음 방정식을 정하지 못했다.`,
            `두 등식을 변끼리 빼고 더하여 합과 곱을 구해도 된다.`,
            `이 경우만 살피고 다른 경우를 빠뜨렸다.`,
          ],
          [
            `$\\alpha^2${sgn(q)}=\\beta$, $\\beta^2${sgn(q)}=\\alpha$이면 변끼리 빼어 $(\\alpha-\\beta)(\\alpha+\\beta)=-(\\alpha-\\beta)$이고, $\\alpha\\ne \\beta$이므로 $\\alpha+\\beta=-1$이다.`,
            `두 등식을 빼어 인수분해했으나 두 근의 합을 바르게 구하지 못했다.`,
            `한 등식을 다른 등식에 대입하여 정리해도 된다.`,
            `서로 다르다는 조건을 밝히지 않고 양변을 나누었다.`,
          ],
          [
            `변끼리 더하면 $(\\alpha+\\beta)^2-2\\alpha\\beta${sgn(2 * q)}=\\alpha+\\beta$이므로 $\\alpha\\beta=${q + 1}$이고, 처음 방정식은 $${g}=0$이다.`,
            `두 근의 곱은 구했으나 처음 방정식을 쓰지 않았거나 잘못 썼다.`,
            `합이 $-1$인 식의 상수항을 문자로 두고 비교해도 된다.`,
            `제곱의 합을 합의 제곱으로 계산했다.`,
          ],
          `두 방정식의 판별식의 값은 각각 $${disc(1, -1, q)}$, $${disc(1, 1, q + 1)}$로 $0$이 아니므로 두 근이 서로 다르다는 조건에 맞는다.`,
        ],
      };
    },
    check([s, t]) {
      const q = int(E(`0${s}`));
      need(q === int(E(`0${t}`)));
      const all = range(-40, 40);
      const good = all.flatMap((S) =>
        all
          .filter((T) => {
            const two = S * S - 2 * T;
            return (
              S * S !== 4 * T &&
              two + 2 * q === S &&
              T * T + q * two + q * q === T
            );
          })
          .map((T) => total(E("x^2"), scale(X, -S), n(T))),
      );
      need(good.length === 2);
      for (const f of good)
        need(
          !minus(
            mapped(f, (z) => plus(mul(z, z), n(q))),
            f,
          ).size,
        );
      const last = good.find((f) => int(coef(f, "x", 1)) === 1)!;
      const [S, T] = sumProduct(last);
      return res(
        good.map(equation).join(" 또는 "),
        only(good.filter((f) => f !== last)),
        eq(SUM, S),
        [eq(PROD, T), last],
      );
    },
  }),
  spec({
    key: "range-of-third-real-number",
    format: "서술형",
    difficulty: "심화상",
    title: "세 실수의 합과 제곱의 합이 주어질 때 한 수의 최댓값과 최솟값",
    ability: "problem_solving",
    plan: "두 수의 합과 곱을 나머지 한 수로 나타내고 두 수를 실근으로 하는 방정식을 세운다.",
    why: "두 수가 실수라는 조건을 이차방정식의 판별식으로 바꾸어 나머지 한 수의 범위를 찾아야 한다.",
    concepts: [1],
    pre: [PRE.disc, PRE.squareSum, PRE.completing, PRE.inequality],
    prompt: `세 실수 $x$, $y$, $z$가 $x+y+z=@$, $x^2+y^2+z^2=@$를 만족할 때, $z$의 최댓값과 최솟값을 구하고, 그 과정을 서술하시오.`,
    args: [
      [1, 2],
      [2, 4],
      [-1, 4],
      [3, 2],
      [-2, 2],
    ] as [h: number, r: number][],
    make(h: number, r: number) {
      const S = 3 * h;
      const N = (3 * r * r) / 2 + 3 * h * h;
      const T = tri(1, -S, (S * S - N) / 2, "z");
      const [low, high] = [h - r, h + r];
      // 세 수의 합이 음수이면 -(z+3)처럼 음의 부호를 앞으로 낸다.
      const [rest, middle] =
        S > 0 ? [`${S}-z`, `-(${S}-z)`] : [`z+${-S}`, `+(z+${-S})`];
      return {
        branch: h > 0 ? "세 수의 합이 양수" : "세 수의 합이 음수",
        slots: [S, N],
        answer: `최댓값 $${high}$, 최솟값 $${low}$`,
        steps: [
          [
            `$x+y=${S}-z$, $x^2+y^2=${N}-z^2$이므로 $2xy=(${rest})^2-(${N}-z^2)$에서 $xy=${T}$이다.`,
            `두 수의 합은 $z$의 식으로 바르게 나타냈으나 곱을 잘못 나타냈다.`,
            `$y=${S}-x-z$를 제곱의 합에 넣어 $x$에 대한 이차방정식을 세워도 된다.`,
            `$x^2+y^2$을 $(x+y)^2$으로 바꾸어 계산했다.`,
          ],
          `$x$, $y$는 $t$에 대한 이차방정식 $t^2${middle}t+(${T})=0$의 두 실근이다.`,
          [
            `이 방정식의 판별식을 $D$라 하면 $D=(${rest})^2-4(${T})=${tri(-3, 2 * S, 2 * N - S * S, "z")}$이고 $D\\ge 0$이어야 한다.`,
            `판별식은 바르게 구했으나 $0$ 이상이어야 한다는 조건을 적지 않았다.`,
            `$(x-y)^2\\ge 0$을 합과 곱으로 나타내어도 같은 식을 얻는다.`,
            `판별식이 $0$보다 큰 경우만 생각했다.`,
          ],
          `$D=-3(z${sgn(-h)})^2+${3 * r * r}\\ge 0$이므로 $(z${sgn(-h)})^2\\le ${r * r}$이다. 제곱하여 $${r * r}$ 이하인 실수는 $-${r}$ 이상 $${r}$ 이하이므로 $-${r}\\le z${sgn(-h)}\\le ${r}$이다.`,
          [
            `따라서 $${low}\\le z\\le ${high}$이다. $z=${high}$이면 $x=y=${h - r / 2}$, $z=${low}$이면 $x=y=${h + r / 2}$이므로 최댓값은 $${high}$, 최솟값은 $${low}$이다.`,
            `최댓값과 최솟값은 구했으나 그 값을 갖는 경우를 확인하지 않았다.`,
            `양 끝의 값에서 세 수의 합과 제곱의 합을 직접 확인해도 된다.`,
            `$z${sgn(-h)}$의 최댓값과 최솟값을 $z$의 최댓값과 최솟값으로 답했다.`,
          ],
        ],
      };
    },
    check([s, t]) {
      const [S, N] = [E(s), E(t)];
      const Z = E("z");
      const sum = minus(S, Z);
      const T = times(minus(times(sum, sum), minus(N, times(Z, Z))), n(1, 2));
      const f = total(E("x^2"), scale(times(sum, X), -1), T);
      const good = range(-160, 160).filter(
        (k) => kindOf(put(f, "z", n(k, 8))) >= 0,
      );
      need(good.length > 1);
      const ends = [good[0], good.at(-1)!].map((k) => n(k, 8));
      // 양 끝에서 두 실수가 같아져야 그 밖에서는 실수가 없다.
      need(ends.every((k) => kindOf(put(f, "z", k)) === 0));
      const D = minus(times(sum, sum), scale(T, 4));
      return res(
        `최댓값 $${text(val(ends[1]))}$, 최솟값 $${text(val(ends[0]))}$`,
        eq("xy", T),
        eq("D", D),
        ends,
      );
    },
  }),
];

function isWhole(z: Sum): boolean {
  return !cut(z)[1].size;
}
