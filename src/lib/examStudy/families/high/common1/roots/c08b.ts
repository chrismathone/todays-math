/** HC10208 이차방정식의 판별식 — 심화중, 심화상. 앞 차시의 개념을 판별식과 함께 쓴다. */
import {
  E,
  coef,
  degree,
  eq,
  int,
  isNil,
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
  times,
  total,
  val,
  type Sum,
} from "../../check";
import { P, sgn, wrap } from "../../mp";
import { spec, type HighSpec } from "../../spec";
import { list, split } from "../kit";
import { factored } from "../equations/kit";
import {
  X,
  discOf,
  intRoots,
  kindName,
  kindOf,
  quarter,
  signOf,
  zeroOf,
} from "./check";
import {
  PRE,
  QUARTER,
  add,
  disc,
  discOfText,
  head,
  kindText,
  lead,
  nameD,
  sumText,
  tri,
} from "./kit";

const K = P.v("k");
/** 완전제곱의 꼴. 0만큼 옮긴 것은 괄호를 쓰지 않는다. */
const moved = (letter: string, r: number) =>
  r ? `(${letter}${sgn(-r)})^2` : `${letter}^2`;

export const advanced: readonly HighSpec[] = [
  /* ── 심화중 ── */
  spec({
    key: "extreme-of-one-real-variable",
    format: "객관식",
    difficulty: "심화중",
    title: "두 실수가 만족하는 등식에서 한 문자의 최대와 최소",
    ability: "problem_solving",
    plan: "등식을 한 문자에 대한 이차방정식으로 보고 실근을 가질 조건으로 다른 문자의 범위를 정한다.",
    why: "문자가 둘인 등식을 한 문자에 대하여 정리하는 발상과 실근의 조건을 이어야 한다.",
    concepts: [2, 3],
    pre: ["h1-01-13-c2", PRE.inequality, PRE.double],
    prompt: [
      `두 실수 $x$, $y$가 $x^2+2xy+y^2@x@y@=0$을 만족한다. $y$의 최댓값을 $M$, 그때의 $x$의 값을 $a$라 할 때, $M-a$의 값은?`,
      `두 실수 $x$, $y$가 $x^2+2xy+y^2@x@y@=0$을 만족한다. $y$의 최솟값을 $m$, 그때의 $x$의 값을 $a$라 할 때, $m-a$의 값은?`,
    ],
    args: [
      [1, 5, 4, 0],
      [-2, -7, 3, 1],
      [2, 7, -1, 2],
      [3, 4, -5, 3],
      [-1, -4, 2, 2],
    ] as [p: number, m: number, v: number, less: number][],
    make(p: number, m: number, v: number, less: number) {
      const u = 2 * p - m;
      const c = p * p + u * v;
      const a = -(v + p);
      const w = v - a;
      const max = u < 0;
      const name = max ? "M" : "m";
      return {
        branch: max ? "최댓값을 구함" : "최솟값을 구함",
        form: max ? 0 : 1,
        slots: [lead(2 * p), lead(m), sgn(c)],
        answer: `$${w}$`,
        steps: [
          `주어진 등식을 $x$에 대하여 정리하면 $x^2+2(y${sgn(p)})x+y^2${lead(m)}y${sgn(c)}=0$이다.`,
          `이 이차방정식의 ${nameD} $${QUARTER}=(y${sgn(p)})^2-(y^2${lead(m)}y${sgn(c)})=${P.coef([u, p * p - c], "y").tex}$이다.`,
          `$x$가 실수이므로 이 값이 $0$ 이상이어야 하고, $y\\${max ? "le" : "ge"} ${v}$에서 $${name}=${v}$이다.`,
          `$y=${v}$일 때 $D=0$이므로 중근 $x=-(${v}${sgn(p)})$을 갖는다. 곧 $a=${a}$이므로 $${name}-a=${v}-${wrap(a)}=${w}$이다.`,
        ],
        wrong: split(
          w,
          [
            [v + a, "두 값의 차가 아니라 합을 구했다."],
            [a - v, "빼는 차례를 바꾸었다."],
            [v, "x의 값을 빼지 않았다."],
            [a, "x의 값을 답으로 골랐다."],
            [w + 2, "중근을 구할 때 계산이 틀렸다."],
            [w - 3, "y의 범위의 끝값을 잘못 구했다."],
          ],
          less,
        ),
      };
    },
    check([p, m, c], form) {
      const f = E(`x^2+2xy+y^2${p}x${m}y${c}`);
      const d = quarter(discOf(f));
      const y = zeroOf(d, "y");
      const up = kindOf(put(f, "y", rat(y.add(val(n(1))))));
      need(up === (form ? 1 : -1));
      const [a, b] = intRoots(put(f, "y", rat(y)));
      need(a !== undefined && (b === undefined || a === b));
      return res(minus(rat(y), n(a)), [eq(QUARTER, d), rat(y), eq("a", a)]);
    },
  }),
  spec({
    key: "combination-becomes-perfect-square",
    format: "객관식",
    difficulty: "심화중",
    title: "두 이차식을 합쳐 실수인 계수의 일차식의 제곱 만들기",
    ability: "calculation",
    plan: "판별식이 0이 되는 상수를 모두 구한 뒤 이차항의 계수가 양수인 것만 고른다.",
    why: "판별식의 조건만으로는 부족하므로 계수가 실수라는 말을 이차항의 계수의 부호로 바꾸고 일차식까지 찾아야 한다.",
    concepts: [1, 4],
    pre: [PRE.perfectWhen, PRE.factor, PRE.squareSum],
    prompt: `이차식 $@+k(@)$이 계수가 실수인 일차식의 제곱이 되도록 하는 실수 $k$의 값에 대하여, 그 일차식의 값이 $0$이 되는 $x$의 값을 $p$라 할 때, $k+p$의 값은?`,
    args: [
      [-3, 1, 2, -1, 3],
      [2, 0, 3, -2, 2],
      [1, -2, 4, -5, 4],
      [3, 1, -2, 3, 1],
      [-2, 3, 5, -4, 0],
    ] as [r: number, s: number, u: number, v: number, less: number][],
    make(r: number, s: number, u: number, v: number, less: number) {
      const f = [u + v, -2 * (u * r + v * s), u * r * r + v * s * s] as const;
      const g = [2, -2 * (r + s), r * r + s * s] as const;
      const [A, B, C] = [0, 1, 2].map((i) => K.times(g[i]).plus(f[i]));
      const D = B.pow(2).minus(A.times(C).times(4));
      const c = (r - s) * (r - s);
      // k=-u이면 (v-u)(x-s)^2, k=-v이면 (u-v)(x-r)^2이다.
      const [k, p, no, other] = u < v ? [-u, s, -v, r] : [-v, r, -u, s];
      const top = Math.abs(u - v);
      const w = k + p;
      return {
        branch:
          f[2] > 0 ? "앞의 식의 상수항이 양수" : "앞의 식의 상수항이 음수",
        slots: [tri(...f), tri(...g)],
        answer: `$${w}$`,
        steps: [
          `주어진 식을 $x$에 대하여 정리하면 $(${A.tex})x^2+(${B.tex})x+${C.tex}$이다.`,
          `$x^2$의 계수가 $0$이면 이 식은 일차식이 되어 일차식의 제곱이 될 수 없으므로 알맞지 않다. $x^2$의 계수가 $0$이 아닐 때 일차식의 제곱이 되려면 이 식을 $0$으로 둔 이차방정식이 중근을 가져야 하므로 판별식 $D$가 $0$이어야 한다. $D=(${B.tex})^2-4(${A.tex})(${C.tex})=${D.tex}$이다.`,
          `$-${4 * c}$으로 묶으면 $D=-${4 * c}${factored(-u, -v, "k")}$이므로 $k=${-u}$ 또는 $k=${-v}$이다.`,
          `계수가 실수인 일차식을 제곱하면 $x^2$의 계수는 양수이다. $x^2$의 계수 $${A.tex}$의 값은 $k=${no}$일 때 $${-top}$, $k=${k}$일 때 $${top}$이므로 $k=${k}$이다.`,
          `이때 주어진 식은 $${top}${moved("x", p)}$이므로 $p=${p}$이고, $k+p=${k}+${wrap(p)}=${w}$이다.`,
        ],
        wrong: split(
          w,
          [
            [no + other, "이차항의 계수가 음수인 값을 골랐다."],
            [k - p, "일차식의 값이 0이 되는 수의 부호를 바꾸었다."],
            [k + other, "두 값에 짝이 되는 일차식을 서로 바꾸었다."],
            [k, "p의 값을 더하지 않았다."],
            [w + 4, "판별식을 정리할 때 상수항을 잘못 계산했다."],
            [w - 4, "판별식에서 상수항의 부호를 잘못 보았다."],
          ],
          less,
        ),
      };
    },
    check([a, b]) {
      const [f, g] = [E(a), E(b)];
      const h = plus(f, times(E("k"), g));
      const d = discOf(h);
      const [r, s] = intRoots(d, "k");
      need(s !== undefined && [r, s].every((k) => !kindOf(put(h, "k", k))));
      // 큰 수를 넣은 값까지 양수인 것만 실수인 일차식의 제곱이다.
      const good = [r, s].filter(
        (k) => signOf(val(put(put(h, "k", k), "x", 97))) > 0,
      );
      const k = only(good);
      const [z] = intRoots(put(h, "k", k));
      return res(k + z, [eq("D", d), eq("k", r), eq("k", s), eq("p", z)]);
    },
  }),
  spec({
    key: "at-least-one-has-real-roots",
    format: "단답형",
    difficulty: "심화중",
    title: "두 방정식 가운데 적어도 하나가 실근을 갖는 자연수",
    ability: "reasoning",
    plan: "두 방정식이 모두 허근을 갖는 경우를 세어 전체에서 뺀다.",
    why: "적어도 하나라는 조건을 반대의 경우로 바꾸고 방향이 다른 두 범위를 겹쳐야 한다.",
    concepts: [2, 3],
    pre: [PRE.inequality, PRE.kinds, PRE.naturals],
    prompt: `두 이차방정식 $@=0$, $@=0$ 가운데 적어도 하나가 실근을 갖도록 하는 $@$ 이하의 자연수 $k$의 개수를 구하시오.`,
    args: [
      [2, 1, 1, 9, 12],
      [-3, 2, 2, 15, 20],
      [1, -4, -2, 13, 15],
      [-2, -2, 3, 20, 18],
      [3, 5, -1, 11, 16],
    ] as [b: number, e: number, c: number, g: number, N: number][],
    make(b: number, e: number, c: number, g: number, N: number) {
      const [lo, hi] = [b * b - e, g - c * c];
      const out = range(lo + 1, hi - 1);
      const v = N - out.length;
      return {
        branch: out.length > 3 ? "빼는 수가 넷 이상" : "빼는 수가 셋 이하",
        slots: [
          `${tri(1, 2 * b, 0)}+k${sgn(e)}`,
          `${tri(1, 2 * c, 0)}-k${sgn(g)}`,
          N,
        ],
        answer: `$${v}$`,
        steps: [
          `두 방정식이 모두 허근을 갖는 경우를 전체에서 뺀다.`,
          `앞의 방정식 ${discOfText(`${tri(1, 2 * b, 0)}+k${sgn(e)}`)} $${QUARTER}=${wrap(b)}^2-(k${sgn(e)})=${lo}-k$이므로, 허근을 가지려면 $k>${lo}$이어야 한다.`,
          `같은 방법으로 뒤의 방정식 $${tri(1, 2 * c, 0)}-k${sgn(g)}=0$에서 $${QUARTER}=${wrap(c)}^2-(-k${sgn(g)})=k${sgn(-hi)}$이므로, 허근을 가지려면 $k<${hi}$이어야 한다.`,
          `모두 허근을 갖는 자연수 $k$는 ${list(out)}의 $${out.length}$개이므로 구하는 개수는 $${N}-${out.length}=${v}$이다.`,
        ],
      };
    },
    check([s, t, N]) {
      const fs = [s, t].map(E);
      const hit = range(1, int(N)).filter((k) =>
        fs.some((f) => kindOf(put(f, "k", k)) >= 0),
      );
      return res(
        hit.length,
        fs.flatMap((f) => [eq(QUARTER, quarter(discOf(f))), f]),
      );
    },
  }),
  spec({
    key: "two-variable-quadratic-into-linear-factors",
    format: "단답형",
    difficulty: "심화중",
    title: "문자가 둘인 이차식이 두 일차식의 곱이 되는 조건",
    ability: "reasoning",
    plan: "한 문자에 대한 판별식이 다른 문자의 완전제곱식이 되도록 다시 판별식을 쓴다.",
    why: "판별식을 두 번 쓰는 까닭을 이해하고 문자의 구실을 구별해야 한다.",
    concepts: [1, 4],
    pre: ["h1-01-13-c2", PRE.perfectWhen, PRE.formula],
    prompt: `$x$, $y$에 대한 이차식 $@+k$가 계수가 실수인 두 일차식의 곱으로 인수분해될 때, 상수 $k$의 값을 구하시오.`,
    args: [
      [2, -1, 3, 1],
      [1, -2, -1, 4],
      [3, 1, 2, -3],
      [-3, 1, 1, 5],
      [2, -3, -2, 1],
    ] as [p: number, q: number, u: number, v: number][],
    make(p: number, q: number, u: number, v: number) {
      const [Y] = [P.v("y")];
      const B = Y.times(p + q).plus(u + v);
      const C = Y.pow(2)
        .times(p * q)
        .plus(Y.times(p * v + q * u));
      const f = P.v("x").pow(2).plus(P.v("x").times(B)).plus(C);
      const [a, b] = [(p - q) ** 2, (p - q) * (u - v)];
      const t = (u + v) ** 2;
      const k = u * v;
      const D = `${tri(a, 2 * b, 0, "y")}+${t ? `${t}-4k` : "(-4k)"}`;
      const one = (m: number, c: number) =>
        P.v("x").plus(Y.times(m)).plus(c).tex;
      return {
        branch: k > 0 ? "상수가 양수" : "상수가 음수",
        slots: [f.tex],
        answer: `$${k}$`,
        steps: [
          `주어진 식을 $x$에 대하여 정리하면 $x^2+(${B.tex})x+(${C.tex}+k)$이다.`,
          `이 식을 $0$으로 둔 $x$에 대한 이차방정식의 ${nameD} $D=(${B.tex})^2-4(${C.tex}+k)=${D}$이다.`,
          `두 일차식의 곱이 되려면 근의 공식에서 $\\sqrt{D}$가 $y$에 대한 일차식이어야 하므로 $D$는 $y$에 대한 완전제곱식이다.`,
          `$D$를 $0$으로 둔 $y$에 대한 이차방정식이 중근을 가지므로 $${wrap(b)}^2-${a}(${t}-4k)=0$에서 $k=${k}$이다.`,
          `이때 주어진 식은 $(${one(p, u)})(${one(q, v)})$로 인수분해되어 조건에 맞는다.`,
        ],
      };
    },
    check([s]) {
      const f = plus(E(s), E("k"));
      const d = discOf(f);
      need(degree(d, "y") === 2);
      const k = zeroOf(discOf(d, "y"));
      return res(rat(k), eq("D", d));
    },
  }),
  spec({
    key: "product-equals-positive-constant",
    format: "서술형",
    difficulty: "심화중",
    title: "두 실수의 값에 관계없이 실근을 갖는 방정식과 판별식의 최솟값",
    ability: "reasoning",
    plan: "판별식을 두 실수의 차의 제곱과 양수의 합으로 고쳐 부호와 최솟값을 정한다.",
    why: "문자가 둘인 판별식에서 차의 제곱을 찾아내고 최소가 되는 경우의 방정식을 다시 풀어야 한다.",
    concepts: [2, 3],
    pre: ["m3-02-01-c9", PRE.squareRoot, PRE.kinds],
    prompt: `두 실수 $a$, $b$에 대하여 $x$에 대한 이차방정식 $(x-a)(x-b@)-@=0$이 항상 서로 다른 두 실근을 가짐을 보이고, 이 방정식의 판별식의 최솟값과 그때의 두 실근을 $a$의 식으로 나타내시오. 또 그 과정을 서술하시오.`,
    args: [
      [1, 2],
      [-2, 1],
      [3, 3],
      [-1, 5],
      [-4, 4],
    ] as [m: number, s: number][],
    make(m: number, s: number) {
      const t = s * s;
      const far = `(a-b${sgn(m)})^2`;
      return {
        branch: m > 0 ? "더한 수가 양수" : "더한 수가 음수",
        slots: [sgn(m), t],
        answer: `판별식의 최솟값 $${4 * t}$, 두 실근 $x=a-${s}$ 또는 $x=a+${s}$`,
        steps: [
          `주어진 식을 정리하면 $x^2-(a+b${sgn(-m)})x+a(b${sgn(-m)})-${t}=0$이다.`,
          [
            `${nameD} $D=(a+b${sgn(-m)})^2-4\\{a(b${sgn(-m)})-${t}\\}=${far}+${4 * t}$이다.`,
            `판별식에 계수는 바르게 넣었으나 차의 제곱이 든 식으로 고치지 못했다.`,
            `두 수의 합의 제곱에서 곱의 $4$배를 빼면 차의 제곱이 됨을 먼저 보인 뒤 대입해도 된다.`,
            `$(a+b${sgn(-m)})^2$만 보고 $ab$가 든 항을 함께 정리하지 않았다.`,
          ],
          [
            `실수의 제곱은 $0$ 이상이므로 $D\\ge ${4 * t}$이고, $D$는 항상 양수이다. 따라서 주어진 방정식은 항상 서로 다른 두 실근을 갖는다.`,
            `판별식이 항상 양수라고 했으나 차의 제곱이 $0$ 이상이라는 까닭을 적지 않았다.`,
            `$a-b${sgn(m)}$의 값이 $0$인 경우와 아닌 경우로 나누어 설명해도 된다.`,
            `$a$, $b$에 몇 개의 수만 넣어 보고 결론을 냈다.`,
          ],
          `$D$가 최소인 때는 $${far}=0$, 곧 $b=a${sgn(m)}$일 때이고, 이때 방정식은 $(x-a)^2-${t}=0$이다.`,
          [
            `$(x-a)^2=${t}$에서 $x-a=-${s}$ 또는 $x-a=${s}$이므로 두 실근은 $x=a-${s}$ 또는 $x=a+${s}$이다.`,
            `최소가 되는 조건은 넣었으나 두 실근 가운데 하나만 바르게 구했다.`,
            `근의 공식에 $b=a${sgn(m)}$를 넣어 같은 근을 구해도 된다.`,
            `제곱근 가운데 양수인 것만 써서 근을 하나만 구했다.`,
          ],
        ],
      };
    },
    check([m, t]) {
      const f = minus(E(`(x-a)(x-b${m})`), E(t));
      const d = discOf(f);
      // 판별식을 b의 이차식으로 보고 한가운데의 값에서 최솟값을 찾는다.
      const top = val(coef(d, "b", 2));
      need(top.eq(val(n(1))));
      const low = scale(coef(d, "b", 1), -1);
      const b = times(low, n(1, 2));
      const least = put(d, "b", b);
      const gap = minus(E("b"), b);
      need(isNil(minus(minus(d, least), times(gap, gap))));
      const v = val(least);
      need(v.cmp(val(n(0))) > 0);
      const [r, s] = intRoots(put(put(f, "b", b), "a", 0));
      need(s !== undefined && r === -s);
      return res(
        `판별식의 최솟값 $${v.n}$, 두 실근 $x=a-${s}$ 또는 $x=a+${s}$`,
        eq("D", d),
        rat(v),
        [n(r), n(s)],
      );
    },
  }),
  spec({
    key: "double-roots-from-two-misreadings",
    format: "서술형",
    difficulty: "심화중",
    title: "계수를 잘못 보아 중근을 얻은 두 사람의 풀이에서 처음 방정식 찾기",
    ability: "problem_solving",
    plan: "잘못 본 두 방정식의 판별식을 각각 0으로 두고 두 식을 빼어 계수를 구한다.",
    why: "상황을 두 개의 식으로 옮기고 제곱이 있는 연립된 식에서 한 문자를 없애야 한다.",
    concepts: [1, 2],
    pre: ["m2-03-04-c5", PRE.adding, PRE.kinds],
    prompt: ["크게|크게", "작게|크게", "크게|작게"].map((w) => {
      const [u, v] = w.split("|");
      return `이차방정식 $x^2+ax+b=0$을 푸는데, 은수는 상수항을 바른 값보다 $@$만큼 ${u} 보고 풀어 중근을 얻었고, 지호는 $x$의 계수를 바른 값보다 $@$만큼 ${v} 보고 풀어 중근을 얻었다. 처음 이차방정식을 구하여 그 근을 판별하고, 그 과정을 서술하시오. (단, $a$, $b$는 상수이다.)`;
    }),
    args: [
      [0, 3, 2],
      [1, -5, 2],
      [0, 8, 4],
      [2, 5, -2],
      [1, -12, 4],
    ] as [form: number, m: number, s: number][],
    make(form: number, m: number, s: number) {
      const a = -(4 * m + s * s) / (2 * s);
      const b = (a * a) / 4 - m;
      const d = disc(1, a, b);
      const e = `${tri(1, a, b)}=0`;
      return {
        branch: d > 0 ? "실근을 가짐" : "허근을 가짐",
        form,
        slots: [Math.abs(m), Math.abs(s)],
        answer: `$${e}$, ${kindText(d)}을 갖는다.`,
        steps: [
          [
            `은수가 푼 방정식은 $x^2+ax+b${sgn(m)}=0$이고 중근을 가지므로 $a^2-4(b${sgn(m)})=0$이다.`,
            `은수가 푼 방정식은 바르게 세웠으나 중근을 가질 조건을 식으로 나타내지 못했다.`,
            `중근의 조건을 완전제곱식의 상수항의 조건으로 써도 된다.`,
            `처음 방정식의 판별식을 $0$으로 두었다.`,
          ],
          [
            `지호가 푼 방정식은 $x^2+(a${sgn(s)})x+b=0$이고 중근을 가지므로 $(a${sgn(s)})^2-4b=0$이다.`,
            `지호가 푼 방정식은 바르게 세웠으나 중근을 가질 조건을 식으로 나타내지 못했다.`,
            `$b$를 $a$의 식으로 바로 나타내어도 된다.`,
            `$x$의 계수만 바뀐 것을 상수항도 바뀐 것으로 보았다.`,
          ],
          `뒤의 식에서 앞의 식을 변끼리 빼면 $${
            P.v("a")
              .times(2 * s)
              .plus(s * s + 4 * m).tex
          }=0$이므로 $a=${a}$이다.`,
          `이 값을 $(a${sgn(s)})^2-4b=0$에 넣으면 $${wrap(a + s)}^2=4b$이므로 $b=${b}$이다.`,
          [
            `처음 이차방정식은 $${e}$이고, ${nameD} $D=${wrap(a)}^2-4\\times ${wrap(b)}=${d}$이므로 ${kindText(d)}을 갖는다.`,
            `처음 방정식은 바르게 세웠으나 근의 종류를 판별하지 않았거나 잘못 판별했다.`,
            `완전제곱식으로 고쳐 우변의 부호로 판별해도 된다.`,
            `잘못 본 방정식의 근을 보고 중근을 갖는다고 답했다.`,
          ],
        ],
      };
    },
    check([m, s], form) {
      const M = int(m) * (form === 1 ? -1 : 1);
      const S = int(s) * (form === 2 ? -1 : 1);
      const one = discOf(plus(E("x^2+ax+b"), n(M)));
      const two = discOf(plus(E("x^2+ax+b"), scale(X, S)));
      const gap = minus(two, one);
      const a = zeroOf(gap, "a");
      const b = zeroOf(put(two, "a", rat(a)), "b");
      need(isNil(put(put(one, "a", rat(a)), "b", rat(b))));
      const f = total(E("x^2"), times(rat(a), X), rat(b));
      need(a.d === BigInt(1) && b.d === BigInt(1));
      return res(
        `$${tri(1, Number(a.n), Number(b.n))}=0$, ${kindName(kindOf(f))}을 갖는다.`,
        one,
        two,
        eq("D", discOf(f)),
      );
    },
  }),
  /* ── 심화상 ── */
  spec({
    key: "both-roots-integers-by-square-discriminant",
    format: "객관식",
    difficulty: "심화상",
    title: "판별식이 어떤 수의 제곱이어야 하는 정수근의 조건",
    ability: "problem_solving",
    plan: "판별식을 자연수의 제곱으로 두고 합과 차의 곱으로 고쳐 약수의 짝을 찾는다.",
    why: "정수근의 조건을 판별식의 조건으로 바꾸고 약수의 짝에서 홀짝까지 따져야 한다.",
    concepts: [1, 3],
    pre: [PRE.difference, PRE.divisor, PRE.formula],
    prompt: `$x$에 대한 이차방정식 $x^2+2ax+@=0$의 두 근이 모두 정수가 되도록 하는 모든 자연수 $a$의 값의 합은? (단, 중근은 두 근이 같은 것으로 본다.)`,
    args: [
      [24, 1],
      [45, 2],
      [40, 3],
      [36, 0],
      [48, 0],
    ] as [M: number, less: number][],
    make(M: number, less: number) {
      const pairs = range(1, M)
        .filter((d) => M % d === 0 && d * d <= M && (d + M / d) % 2 === 0)
        .map((d) => [M / d, d] as const);
      const as = pairs.map(([u, v]) => (u + v) / 2);
      const w = add(as);
      const odd = M % 2 === 1;
      return {
        branch: odd ? "상수항이 홀수" : "상수항이 짝수",
        slots: [M],
        answer: `$${w}$`,
        steps: [
          `${nameD} $${QUARTER}=a^2-${M}$이고, 근의 공식에서 $x=-a\\pm\\sqrt{a^2-${M}}$이다.`,
          `두 근이 모두 정수이려면 $a^2-${M}=t^2$인 $0$ 이상의 정수 $t$가 있어야 하고, 이를 고치면 $(a+t)(a-t)=${M}$이다.`,
          `$a+t$는 양수이고 두 수의 곱도 양수이므로 $a-t$도 양수이다. 따라서 두 수는 모두 자연수이고, 합이 $2a$로 짝수이므로 모두 짝수이거나 모두 홀수이다. 곱이 $${M}$인 두 자연수 가운데 이를 만족하는 짝은 ${pairs.map(([u, v]) => `$${u}$와 $${v}$`).join(", ")}이다.`,
          `이때 $a$의 값은 각각 두 수의 합의 절반인 ${list(as)}이므로 구하는 합은 $${sumText(as)}=${w}$이다.`,
        ],
        wrong: split(
          w,
          [
            [w * 2, "두 수의 합을 2로 나누지 않았다."],
            [as[0], "가장 큰 값만 구했다."],
            [w - as[0], "가장 큰 값을 빠뜨렸다."],
            [w + (M + 1), "두 수의 합이 홀수인 짝까지 더했다."],
            [w + 5, "약수의 짝을 하나 더 만들어 더했다."],
            [w - 1, "두 수의 합의 절반을 잘못 구했다."],
          ],
          less,
        ),
      };
    },
    check([m]) {
      const f = E(`x^2+2ax+${m}`);
      const M = int(m);
      const hit = range(1, M + 1).filter((a) => {
        const g = put(f, "a", a);
        return (
          range(-2 * M - 2, 2 * M + 2).filter((x) => isNil(put(g, "x", x)))
            .length === (kindOf(g) ? 2 : 1)
        );
      });
      return res(
        hit.reduce((a, b) => a + b, 0),
        [eq(QUARTER, quarter(discOf(f))), ...hit.map((a) => n(a))],
      );
    },
  }),
  spec({
    key: "real-roots-for-every-real-parameter",
    format: "객관식",
    difficulty: "심화상",
    title: "모든 실수에 대하여 한쪽은 실근, 다른 쪽은 허근을 갖게 하는 정수",
    ability: "reasoning",
    plan: "두 판별식을 완전제곱식으로 고쳐 하나는 최솟값, 다른 하나는 최댓값의 부호를 정한다.",
    why: "모든 실수라는 조건을 한쪽에서는 판별식의 최솟값, 다른 쪽에서는 최댓값의 조건으로 저마다 바꾸고 두 범위를 겹쳐야 한다.",
    concepts: [2, 3],
    pre: [PRE.completing, PRE.kinds, PRE.inequality],
    prompt: `모든 실수 $a$에 대하여 $x$에 대한 이차방정식 $x^2+2(a@)x@a+k=0$은 실근을 갖고, $x$에 대한 이차방정식 $x^2+2ax+2a^2@a+k=0$은 허근을 갖는다. 이를 만족하는 모든 정수 $k$의 값의 합은?`,
    args: [
      [3, 4, 1, 3],
      [3, 2, -1, 1],
      [-4, -4, 2, 0],
      [4, 6, 3, 2],
      [-3, -4, -2, 4],
    ] as [p: number, m: number, r: number, less: number][],
    make(p: number, m: number, r: number, less: number) {
      const h = p - m / 2;
      const [top, low] = [p * p - h * h, r * r];
      const ks = range(low + 1, top);
      const w = add(ks);
      const shown =
        ks.length > 5
          ? `${ks[0]}+${ks[1]}+\\cdots+${ks[ks.length - 1]}`
          : ks.join("+");
      return {
        branch:
          h > 0
            ? "앞의 판별식이 최소가 되는 값이 음수"
            : "앞의 판별식이 최소가 되는 값이 양수",
        slots: [sgn(p), lead(m), lead(2 * r)],
        answer: `$${w}$`,
        steps: [
          `두 방정식의 판별식을 $4$로 나눈 값을 차례로 $P$, $Q$라 하면 $P=(a${sgn(p)})^2-(${head(m)}a+k)=${moved("a", -h)}+${top}-k$이고, $Q=a^2-(2a^2${lead(2 * r)}a+k)=-${moved("a", -r)}+${low}-k$이다.`,
          `$${moved("a", -h)}$은 $0$ 이상이고 $a=${-h}$일 때 $0$이므로 $P$의 최솟값은 $${top}-k$이다. 모든 실수 $a$에 대하여 $P$가 $0$ 이상이려면 $${top}-k\\ge 0$, 즉 $k\\le ${top}$이어야 한다.`,
          `$-${moved("a", -r)}$은 $0$ 이하이고 $a=${-r}$일 때 $0$이므로 $Q$의 최댓값은 $${low}-k$이다. 모든 실수 $a$에 대하여 $Q$가 음수이려면 $${low}-k<0$, 즉 $k>${low}$이어야 한다.`,
          `따라서 $${low}<k\\le ${top}$인 정수 $k$의 값의 합은 $${shown}=${w}$이다.`,
        ],
        wrong: split(
          w,
          [
            [w - top, "앞의 방정식이 중근을 갖는 경우를 뺐다."],
            [w + low, "뒤의 방정식이 중근을 갖는 경우를 넣었다."],
            [ks.length, "정수의 합이 아니라 개수를 구했다."],
            [
              add(range(low + 1, p * p)),
              "완전제곱식으로 고칠 때 뺀 수를 빠뜨렸다.",
            ],
            [w - low - 1, "범위의 가장 작은 정수를 빠뜨렸다."],
            [top, "앞의 방정식의 조건만 써서 가장 큰 정수를 답했다."],
            [w + top + 1, "범위의 끝값을 하나 크게 잡았다."],
            [w + top + low, "범위의 양 끝을 모두 잘못 잡았다."],
          ],
          less,
        ),
      };
    },
    check([p, m, r]) {
      const one = E(`x^2+2(a${p})x${m}a+k`);
      const two = E(`x^2+2ax+2a^2${r}a+k`);
      const [d, e] = [one, two].map((f) => quarter(discOf(f)));
      const lead2 = (f: Sum) => signOf(val(coef(f, "a", 2)));
      need(lead2(d) > 0 && lead2(e) < 0);
      // 판별식의 부호가 a에 따라 바뀌지 않는 정수 k를 하나씩 넣어 찾는다.
      const hit = range(-60, 60).filter(
        (k) =>
          kindOf(put(d, "k", k), "a") <= 0 && kindOf(put(e, "k", k), "a") < 0,
      );
      need(hit.length > 2 && hit.length < 60);
      const mid = [d, e].map((f) =>
        zeroOf(
          plus(scale(times(coef(f, "a", 2), E("a")), 2), coef(f, "a", 1)),
          "a",
        ),
      );
      return res(
        hit.reduce((a, b) => a + b, 0),
        [eq("P", d), eq("Q", e), ...mid.map((a) => eq("a", a))],
      );
    },
  }),
  spec({
    key: "integer-pairs-on-two-variable-equation",
    format: "단답형",
    difficulty: "심화상",
    title: "문자가 둘인 이차의 등식을 만족하는 정수의 순서쌍",
    ability: "problem_solving",
    plan: "한 문자에 대한 판별식이 0 이상의 제곱수가 되는 다른 문자의 값을 모두 찾는다.",
    why: "실근의 조건으로 정수의 후보를 줄이고 제곱수인지까지 확인하며 빠짐없이 세어야 한다.",
    concepts: [1, 3],
    pre: ["h1-01-13-c2", PRE.squareNumber, PRE.formula],
    prompt: `$x^2-2xy+2y^2@y@=0$을 만족하는 두 정수 $x$, $y$의 순서쌍 $(x, y)$의 개수를 구하시오.`,
    args: [
      [2, 5],
      [-1, 25],
      [3, 2],
      [1, 10],
      [-2, 9],
    ] as [p: number, R: number][],
    make(p: number, R: number) {
      const rows = range(-6, 6)
        .map((d) => [p + d, R - d * d] as const)
        .filter(([, t]) => t >= 0 && Number.isInteger(Math.sqrt(t)));
      const flat = rows.filter(([, t]) => t === 0).map(([y]) => y);
      const two = rows.filter(([, t]) => t > 0).map(([y]) => y);
      const squares = range(0, 6)
        .map((d) => d * d)
        .filter((d) => d <= R);
      const fit = squares.filter((d) => squares.includes(R - d));
      const v = flat.length + 2 * two.length;
      const c = p * p - R;
      const tail = `2y^2${lead(-2 * p)}y${sgn(c)}`;
      return {
        branch: flat.length
          ? "중근을 갖는 경우가 있음"
          : "중근을 갖는 경우가 없음",
        slots: [lead(-2 * p), sgn(c)],
        answer: `$${v}$`,
        steps: [
          `주어진 등식을 $x$에 대한 이차방정식으로 보면 $x^2-2yx+(${tail})=0$이다.`,
          `${nameD} $${QUARTER}=y^2-(${tail})=${R}-${moved("y", p)}$이고, $x=y\\pm\\sqrt{${R}-${moved("y", p)}}$이다.`,
          `$x$가 정수이려면 $${R}-${moved("y", p)}$의 값이 $0$이거나 자연수의 제곱이어야 한다. $${moved("y", p)}$은 $${R}$ 이하인 정수의 제곱이므로 그 값은 ${list(squares)} 가운데 하나이고, $${R}$에서 뺀 값도 이 가운데 하나인 것은 ${list(fit)}${fit.length > 1 ? "이다" : "뿐이다"}. 따라서 정수 $y$는 ${list(rows.map(([y]) => y))}이다.`,
          flat.length
            ? `판별식의 값이 $0$인 $y=${flat.join("$, $y=")}$에서는 $x$가 하나씩, 나머지 $y=${two.join("$, $y=")}$에서는 $x$가 ${two.length > 1 ? "둘씩" : "두 개"} 정해지므로 순서쌍의 개수는 $${flat.length}+2\\times ${two.length}=${v}$이다.`
            : `$y$의 값마다 판별식의 값이 양수여서 $x$가 둘씩 정해지므로 순서쌍의 개수는 $2\\times ${two.length}=${v}$이다.`,
        ],
      };
    },
    check([b, c]) {
      const f = E(`x^2-2xy+2y^2${b}y${c}`);
      const all = range(-15, 15);
      const hit = all.flatMap((y) => {
        const g = put(f, "y", y);
        return all.filter((x) => isNil(put(g, "x", x))).map((x) => [x, y]);
      });
      need(hit.every(([x, y]) => Math.abs(x) < 15 && Math.abs(y) < 15));
      return res(hit.length, [
        eq(QUARTER, quarter(discOf(f))),
        ...[...new Set(hit.map((h) => h[1]))].map((y) => n(y)),
      ]);
    },
  }),
  spec({
    key: "product-of-quadratics-with-three-real-roots",
    format: "단답형",
    difficulty: "심화상",
    title: "두 이차식의 곱으로 된 방정식의 서로 다른 실근이 셋일 조건",
    ability: "problem_solving",
    plan: "한쪽이 중근을 갖는 경우와 두 방정식이 한 근을 함께 갖는 경우로 나누어 상수를 구한다.",
    why: "실근이 셋이 되는 까닭을 두 경우로 나누고 겹치는 근이 없는지 확인해야 한다.",
    concepts: [2, 3],
    pre: [PRE.zero, PRE.byRoot, PRE.double],
    prompt: `$x$에 대한 방정식 $(@)(@)=0$의 서로 다른 실근의 개수가 $3$이 되도록 하는 모든 실수 $k$의 값의 합을 구하시오.`,
    args: [
      [1, -2, 6],
      [3, 2, -2],
      [1, 3, -4],
      [-2, 1, -6],
      [2, 4, -8],
    ] as [p: number, q: number, c: number][],
    make(p: number, q: number, c: number) {
      const F = `${tri(1, -2 * p, 0)}+k`;
      const G = `${tri(1, -2 * q, 0)}+k${sgn(c)}`;
      const second = p * p - q * q + c > 0;
      const k1 = second ? q * q - c : p * p;
      const other = second ? p * p - k1 : q * q - k1 - c;
      const x = c / (2 * (q - p));
      const k2 = 2 * p * x - x * x;
      const [f, g] = [`${p * p}-k`, `${q * q - c}-k`];
      const [u, w] = [2 * p - x, 2 * q - x];
      return {
        branch: second ? "뒤의 식이 중근을 가짐" : "앞의 식이 중근을 가짐",
        slots: [F, G],
        answer: `$${k1 + k2}$`,
        steps: [
          `$${F}=0$과 $${G}=0$의 판별식을 $4$로 나눈 값은 각각 $${f}$, $${g}$이다.`,
          `실근이 셋이려면 한 방정식만 중근을 갖거나, 두 방정식이 저마다 두 실근을 가지면서 한 근만 같아야 한다.`,
          `한쪽이 중근을 갖는 경우에 $k=${second ? p * p : q * q - c}$이면 ${second ? "뒤" : "앞"}의 방정식이 허근을 가지므로 알맞지 않다. $k=${k1}$이면 ${second ? "뒤" : "앞"}의 방정식은 중근 $x=${second ? q : p}$를 갖고, 다른 방정식은 판별식을 $4$로 나눈 값이 $${other}$이므로 서로 다른 두 실근을 갖는다. 이 두 실근은 무리수이어서 이 중근과 다르므로 실근이 셋이다.`,
          `한 근이 같은 경우에 두 식을 변끼리 빼면 $${P.coef([2 * (q - p), -c]).tex}=0$이므로 같은 근은 $x=${x}$이고 $k=${k2}$이다. 이때 두 방정식의 근은 각각 ${list([x, u])}과 ${list([x, w])}이므로 실근이 셋이다.`,
          `따라서 구하는 합은 $${k1}+${wrap(k2)}=${k1 + k2}$이다.`,
        ],
      };
    },
    check([s, t]) {
      const fs = [s, t].map(E);
      const same = minus(fs[0], fs[1]);
      const x0 = zeroOf(same, "x");
      const list = [
        ...fs.map((f) => zeroOf(discOf(f))),
        zeroOf(put(fs[0], "x", rat(x0))),
      ];
      const count = (k: Sum) => {
        const [f, g] = fs.map((h) => put(h, "k", k));
        const each = [f, g].map((h) => kindOf(h) + 1);
        const common = isNil(put(f, "x", rat(x0))) ? 1 : 0;
        return each[0] + each[1] - common;
      };
      const good = list.filter(
        (k, i) => count(rat(k)) === 3 && list.findIndex((v) => v.eq(k)) === i,
      );
      return res(total(...good.map((k) => rat(k))), [
        ...fs.map((f) => quarter(discOf(f))),
        eq("x", x0),
        ...good.map((k) => eq("k", k)),
      ]);
    },
  }),
  spec({
    key: "sum-of-two-discriminants",
    format: "서술형",
    difficulty: "심화상",
    title: "두 판별식의 합으로 적어도 한 방정식의 근을 판별하는 증명",
    ability: "reasoning",
    plan: "두 판별식을 더한 식에 주어진 관계를 넣어 차의 제곱과 양수의 합으로 고친다.",
    why: "각각의 부호를 정할 수 없으므로 합의 부호에서 적어도 하나의 부호를 끌어내야 한다.",
    concepts: [1, 2],
    pre: ["m3-02-01-c9", PRE.perfect, PRE.kinds],
    prompt: `네 실수 $a$, $b$, $c$, $d$가 $ac=2(b+d)@$을 만족한다. 두 이차방정식 $x^2+ax+b@=0$, $x^2+cx+d@=0$ 가운데 적어도 하나는 서로 다른 두 실근을 가짐을 보이고, 두 방정식의 판별식의 합의 최솟값을 구하시오. 또 그 과정을 서술하시오.`,
    args: [
      [1, 2, 8],
      [-1, 3, 5],
      [2, -3, 4],
      [-3, -1, -4],
      [3, -2, 7],
    ] as [e: number, f: number, N: number][],
    make(e: number, f: number, N: number) {
      const least = 2 * N - 4 * (e + f);
      const first = -4 * (e + f);
      return {
        branch: N > 0 ? "관계식의 상수가 양수" : "관계식의 상수가 음수",
        slots: [sgn(N), sgn(e), sgn(f)],
        answer: `$${least}$`,
        steps: [
          [
            `두 방정식의 판별식을 차례로 $P$, $Q$라 하면 $P=a^2-4(b${sgn(e)})$, $Q=c^2-4(d${sgn(f)})$이다.`,
            `두 판별식 가운데 하나만 바르게 썼다.`,
            `두 식을 완전제곱식으로 고친 뒤 우변의 식을 비교해도 된다.`,
            `상수항에 더해진 수를 빠뜨리고 판별식을 썼다.`,
          ],
          `두 식을 더하면 $P+Q=a^2+c^2-4(b+d)${sgn(first)}$이다.`,
          [
            `$2(b+d)=ac${sgn(-N)}$이므로 $P+Q=a^2+c^2-2(ac${sgn(-N)})${sgn(first)}=(a-c)^2+${least}$이다.`,
            `주어진 관계를 합에 넣었으나 차의 제곱이 든 식으로 고치지 못했다.`,
            `$b$를 $a$, $c$, $d$의 식으로 나타내어 대입해도 된다.`,
            `$ac$에 $2$를 곱하지 않아 차의 제곱을 만들지 못했다.`,
          ],
          [
            `실수의 제곱은 $0$ 이상이므로 $P+Q\\ge ${least}$이고 $P+Q$는 항상 양수이다. $P$와 $Q$가 모두 $0$ 이하이면 합이 양수일 수 없으므로 적어도 하나는 양수이고, 그 방정식은 서로 다른 두 실근을 갖는다.`,
            `합이 양수임은 보였으나 적어도 하나가 양수인 까닭을 적지 않았다.`,
            `$P$가 $0$ 이하인 경우에 $Q$가 양수임을 보여도 된다.`,
            `합이 양수이므로 두 판별식이 모두 양수라고 했다.`,
          ],
          `또 $P+Q$는 $a=c$일 때 최소이므로 구하는 최솟값은 $${least}$이다.`,
        ],
      };
    },
    check([N, e, f]) {
      const one = E(`x^2+ax+b${e}`);
      const two = E(`x^2+cx+d${f}`);
      // 2b = ac-N-2d
      const b = minus(E("ac-2d"), E(N));
      const p = discOf(one);
      const q2 = discOf(two);
      const sum = put(plus(p, q2), "b", times(b, n(1, 2)));
      const least = minus(sum, E("(a-c)^2"));
      const v = val(least);
      need(v.cmp(val(n(0))) > 0);
      return res(rat(v), [eq("P", p), eq("Q", q2)], eq("P+Q", sum), rat(v));
    },
  }),
  spec({
    key: "greatest-of-three-reals-with-fixed-sums",
    format: "서술형",
    difficulty: "심화상",
    title: "합과 두 수씩의 곱의 합이 정해진 세 실수 가운데 하나의 최댓값",
    ability: "problem_solving",
    plan: "두 수를 근으로 하는 이차방정식을 만들고 실근의 조건에서 나머지 한 수의 범위를 구한다.",
    why: "두 실수가 있을 조건을 이차방정식의 실근의 조건으로 바꾸는 발상과 제곱의 범위가 함께 필요하다.",
    concepts: [2, 3],
    pre: [PRE.fromRoots, PRE.completing, "h1-01-04-c1"],
    prompt: `세 실수 $a$, $b$, $c$가 $a+b+c=@$, $ab+bc+ca=@$를 만족할 때, $c$의 최댓값과 그때의 $a$, $b$의 값을 구하고, 그 과정을 서술하시오.`,
    args: [
      [2, 1],
      [1, 2],
      [3, 2],
      [-1, 2],
      [2, 3],
    ] as [u: number, v: number][],
    make(u: number, v: number) {
      const [S, T] = [3 * u, 3 * u * u - 3 * v * v];
      const [c, a] = [u + 2 * v, u - v];
      const last = tri(1, -S, T, "c");
      // 합이 음수이면 -(-3-c)t 대신 +(c+3)t로 적는다.
      const middle = S < 0 ? `+(c+${-S})t` : `-(${S}-c)t`;
      const square = S < 0 ? `(c+${-S})^2` : `(${S}-c)^2`;
      return {
        branch: T > 0 ? "곱의 합이 양수" : "곱의 합이 음수",
        slots: [S, T],
        answer: `$c=${c}$, $a=${a}$, $b=${a}$`,
        steps: [
          [
            `주어진 조건에서 $a+b=${S}-c$이고, $ab=${T}-c(a+b)=${T}-c(${S}-c)=${last}$이다.`,
            `두 수의 합은 $c$의 식으로 바르게 나타냈으나 곱을 잘못 나타냈다.`,
            `$b$를 없애고 $a$에 대한 이차방정식을 바로 만들어도 된다.`,
            `곱의 합에서 $c(a+b)$를 빼지 않았다.`,
          ],
          `두 실수 $a$, $b$를 근으로 하고 $t^2$의 계수가 $1$인 이차방정식은 $(t-a)(t-b)=0$이고, 전개하면 $t^2-(a+b)t+ab=0$, 즉 $t^2${middle}+${last}=0$이다.`,
          [
            `$a$, $b$가 실수이므로 이 방정식의 판별식 $D$는 $0$ 이상이다. $D=${square}-4(${last})=-3${moved("c", u)}+${12 * v * v}$이다.`,
            `판별식이 $0$ 이상임은 말했으나 $c$의 식으로 잘못 정리했다.`,
            `$(a-b)^2=(a+b)^2-4ab$가 $0$ 이상임을 이용해도 된다.`,
            `판별식이 $0$ 이하라고 두었다.`,
          ],
          [
            `$D\\ge 0$에서 $${moved("c", u)}\\le ${4 * v * v}$이다. $c${sgn(-u)}$의 값이 $${2 * v}$보다 크면 $${moved("c", u)}$은 $${4 * v * v}$보다 크므로 $c${sgn(-u)}\\le ${2 * v}$이어야 한다. 따라서 $c\\le ${c}$이고, $c$의 최댓값은 $${c}$이다.`,
            `$D\\ge 0$을 제곱의 범위로 고쳤으나 $c$의 최댓값을 잘못 구했다.`,
            `$c${sgn(-u)}=s$로 두고 $s^2\\le ${4 * v * v}$을 만족하는 $s$의 최댓값을 먼저 구해도 된다.`,
            `$c${sgn(-u)}$의 최댓값을 $${4 * v * v}$로 보았다.`,
          ],
          [
            `이때 $D=0$이므로 $a=b$이고, $a+b=${S}-${wrap(c)}=${2 * a}$에서 $a=${a}$, $b=${a}$이다. 실제로 두 수의 곱은 $${a * a}$이고 $ab+bc+ca=${a * a}+${wrap(c * 2 * a)}=${T}$이므로 조건에 맞는다.`,
            `최대일 때 두 수가 같음은 말했으나 두 수의 값을 잘못 구했다.`,
            `$c$의 값을 처음 두 식에 넣어 연립하여 풀어도 된다.`,
            `$c$의 최댓값만 구하고 두 수의 값을 확인하지 않았다.`,
          ],
        ],
      };
    },
    check([s, t]) {
      const [S, T] = [E(s), E(t)];
      const c = E("c");
      const sum = minus(S, c);
      const prod = minus(T, times(c, sum));
      const f = total(E("t^2"), scale(times(sum, E("t")), -1), prod);
      const d = discOf(f, "t");
      const [lo, hi] = intRoots(d, "c");
      need(hi !== undefined && lo < hi);
      need(val(coef(d, "c", 2)).cmp(val(n(0))) < 0);
      const g = put(f, "c", hi);
      const [a, b] = intRoots(g, "t");
      need(b === undefined || a === b);
      return res(`$c=${hi}$, $a=${a}$, $b=${a}$`, prod, eq("D", d), n(hi), [
        eq("a", a),
        eq("b", a),
      ]);
    },
  }),
];
