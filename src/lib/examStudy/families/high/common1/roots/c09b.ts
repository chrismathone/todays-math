/** HC10209 이차방정식의 근과 계수의 관계 — 심화중, 심화상 */
import {
  E,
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
  times,
  total,
  val,
  type Sum,
} from "../../check";
import { P, sgn, wrap } from "../../mp";
import { spec, type HighSpec } from "../../spec";
import { list, split } from "../kit";
import { isReal, mul, quadRoots } from "../equations/check";
import { factored } from "../equations/kit";
import {
  X,
  discOf,
  intRoots,
  kindOf,
  powerSum,
  signOf,
  size,
  sumProduct,
  through,
  zeroOf,
} from "./check";
import {
  PRE,
  PROD,
  SUM,
  add,
  bySP,
  disc,
  head,
  lead,
  over,
  sumText,
  tri,
  vieta,
} from "./kit";

type Tri = readonly [a: number, b: number, c: number];
const ROOTS = "두 근을 $\\alpha$, $\\beta$라 할 때";
const both = (f: Sum) => {
  const [s, p] = sumProduct(f);
  return [eq(SUM, s), eq(PROD, p)];
};
const f3 = ([a, b, c]: Tri, x: number) => a * x * x + b * x + c;

export const advanced: readonly HighSpec[] = [
  /* ── 심화중 ── */
  spec({
    key: "roots-after-linear-substitution",
    format: "객관식",
    difficulty: "심화중",
    title: "식을 모르는 이차방정식에서 미지수를 바꾸었을 때의 두 근의 곱",
    ability: "understanding",
    plan: "바꾼 방정식의 두 근을 처음 두 근의 식으로 나타내고 합과 곱을 넣는다.",
    why: "이차식을 모르는 채로 근의 뜻만으로 새 근을 나타내야 한다.",
    concepts: [1, 4],
    pre: [PRE.solution, PRE.expand],
    prompt: `이차식 $f(x)$에 대하여 이차방정식 $f(x)=0$의 두 근의 합이 $@$이고 곱이 $@$일 때, 이차방정식 $f(@x@)=0$의 두 근의 곱은?`,
    args: [
      [5, 2, 1, 3, 3],
      [4, 3, -1, 1, 2],
      [-3, 2, -3, 2, 1],
      [6, 2, 5, -1, 0],
      [1, 3, 2, -2, 4],
    ] as [S: number, p: number, q: number, w: number, less: number][],
    make(S: number, p: number, q: number, w: number, less: number) {
      const T = w * p * p + q * S - q * q;
      const top = w * p * p;
      return {
        branch: q > 0 ? "더한 수가 양수" : "더한 수가 음수",
        slots: [S, T, p, sgn(q)],
        answer: `$${w}$`,
        steps: [
          `$f(x)=0$의 두 근을 $\\alpha$, $\\beta$라 하면 $${SUM}=${S}$, $${PROD}=${T}$이다.`,
          `$f(${p}x${sgn(q)})=0$이려면 $${p}x${sgn(q)}=\\alpha$ 또는 $${p}x${sgn(q)}=\\beta$이어야 하므로 두 근은 $\\dfrac{\\alpha${sgn(-q)}}{${p}}$, $\\dfrac{\\beta${sgn(-q)}}{${p}}$이다.`,
          `이 두 근을 곱하면 분모는 $${p}\\times ${p}=${p * p}$이고, 분자는 $(\\alpha${sgn(-q)})(\\beta${sgn(-q)})=\\alpha\\beta${lead(-q)}(\\alpha+\\beta)+${q * q}=${T}${sgn(-q * S)}+${q * q}=${top}$이다.`,
          `따라서 구하는 곱은 $\\dfrac{${top}}{${p * p}}=${w}$이다.`,
        ],
        wrong: split(
          w,
          [
            [w * p, "분모를 한 번만 나누었다."],
            [top, "두 근의 분모를 나누지 않았다."],
            [T, "처음 방정식의 두 근의 곱을 그대로 답했다."],
            [-w, "분자의 부호를 잘못 계산했다."],
            [w - 1, "더한 수의 제곱을 빠뜨리고 계산했다."],
            [w + 1, "두 근의 합에 곱한 수를 잘못 썼다."],
            [w - 5, "더한 수를 이항할 때 부호를 바꾸지 않았다."],
            [w - 7, "전개할 때 합이 든 항을 빠뜨렸다."],
          ],
          less,
        ),
      };
    },
    check([S, T, p, q]) {
      const f = E(`x^2-(${S})x+(${T})`);
      const g = put(f, "x", E(`${p}x${q}`));
      const top = times(sumProduct(g)[1], E(`${p}^2`));
      return res(sumProduct(g)[1], [...both(f), top]);
    },
  }),
  spec({
    key: "product-of-four-differences",
    format: "객관식",
    difficulty: "심화중",
    title: "두 근을 뺀 인수의 곱을 이차식의 값으로 바꾸기",
    ability: "reasoning",
    plan: "두 근으로 인수분해한 식에 수를 넣어 네 인수의 곱을 이차식의 두 값의 곱으로 본다.",
    why: "전개하지 않고 인수분해된 꼴을 거꾸로 읽는 발상과 이차항의 계수의 처리가 필요하다.",
    concepts: [1, 4],
    pre: ["h1-01-07-c1", PRE.fromRoots],
    prompt: `이차방정식 $@=0$의 ${ROOTS}, $(@-\\alpha)(@-\\beta)(@-\\alpha)(@-\\beta)$의 값은?`,
    args: [
      [[1, -3, -5], 2, 4, 2],
      [[2, 3, -3], -1, 1, 3],
      [[1, 4, 1], -2, 1, 1],
      [[2, -5, 1], -1, 3, 4],
      [[1, -1, 3], 2, -1, 0],
    ] as [f: Tri, p: number, q: number, less: number][],
    make(f: Tri, p: number, q: number, less: number) {
      const [u, v] = [f3(f, p), f3(f, q)];
      const a = f[0];
      const w = (u * v) / (a * a);
      const F = tri(...f);
      const part = (t: number, r: number) =>
        `(${t}-\\alpha)(${t}-\\beta)=${over(r, a)}`;
      const value = (t: number, r: number) =>
        `${a === 1 ? "" : `${a}\\times `}${wrap(t)}^2${Math.abs(f[1]) === 1 ? sgn(f[1] * t) : `${sgn(f[1])}\\times ${wrap(t)}`}${sgn(f[2])}=${r}`;
      const [g, h] = [u, v].map((r) => over(r, a));
      const around = (s: string) => (s.startsWith("-") ? `(${s})` : s);
      return {
        branch: a === 1 ? "이차항의 계수가 1" : "이차항의 계수가 1이 아님",
        slots: [F, p, p, q, q],
        answer: `$${w}$`,
        steps: [
          `두 근이 $\\alpha$, $\\beta$이므로 $${F}=${head(a)}(x-\\alpha)(x-\\beta)$이다.`,
          `$x=${p}$를 넣으면 좌변은 $${value(p, u)}$이므로 $${part(p, u)}$이다.`,
          `$x=${q}$를 넣으면 좌변은 $${value(q, v)}$이므로 $${part(q, v)}$이다.`,
          `따라서 구하는 값은 두 곱을 서로 곱한 $${around(g)}\\times ${around(h)}=${w}$이다.`,
        ],
        wrong: split(
          w,
          [
            [
              u * v * (a === 1 ? -1 : 1),
              "이차항의 계수나 부호를 처리하지 않았다.",
            ],
            [u + v, "두 값을 곱하지 않고 더했다."],
            [u, "앞의 두 인수의 곱만 구했다."],
            [v, "뒤의 두 인수의 곱만 구했다."],
            [w + 2, "이차식에 수를 넣을 때 계산이 틀렸다."],
            [w - 2, "이차식의 값의 부호를 잘못 보았다."],
            [w + 5, "일차항의 부호를 바꾸어 수를 넣었다."],
            [w - 6, "상수항을 빠뜨리고 이차식의 값을 구했다."],
          ],
          less,
        ),
      };
    },
    check([s, ...ts]) {
      const f = E(s);
      const [z, w] = quadRoots(f);
      const part = ts.map((t, i) => minus(E(t), i % 2 ? w : z));
      const [u, v] = [mul(part[0], part[1]), mul(part[2], part[3])];
      const name = (t: string) => `(${t}-\\alpha)(${t}-\\beta)`;
      return res(mul(u, v), [eq(name(ts[0]), u), eq(name(ts[2]), v)]);
    },
  }),
  spec({
    key: "natural-roots-by-shifted-product",
    format: "단답형",
    difficulty: "심화중",
    title: "두 근이 모두 자연수인 이차방정식의 계수의 합",
    ability: "problem_solving",
    plan: "합과 곱에서 문자를 없애고 두 일차식의 곱으로 고쳐 약수의 짝을 찾는다.",
    why: "문자를 없앤 뒤 양변에 같은 수를 더해 곱의 꼴로 바꾸는 발상이 필요하다.",
    concepts: [1, 3],
    pre: [PRE.divisor, "m3-02-02-c3", PRE.expand],
    prompt: `이차방정식 $x^2-kx+k@=0$의 두 근이 모두 자연수가 되도록 하는 모든 상수 $k$의 값의 합을 구하시오. (단, 중근은 서로 같은 두 근으로 본다.)`,
    args: [[5], [11], [8], [15], [9]] as [c: number][],
    make(c: number) {
      const M = c + 1;
      const pairs = range(1, M)
        .filter((d) => M % d === 0 && d * d <= M)
        .map((d) => [d, M / d] as const);
      const ks = pairs.map(([u, v]) => u + v + 2);
      const square = pairs.some(([u, v]) => u === v);
      return {
        branch: square ? "중근을 갖는 경우가 있음" : "중근을 갖는 경우가 없음",
        slots: [sgn(c)],
        answer: `$${add(ks)}$`,
        steps: [
          `두 근을 $\\alpha$, $\\beta$라 하면 $${SUM}=k$, $${PROD}=k+${c}$이다.`,
          `$k$를 없애면 $\\alpha\\beta-(\\alpha+\\beta)=${c}$이고, 양변에 $1$을 더하면 $(\\alpha-1)(\\beta-1)=${M}$이다.`,
          `$\\alpha-1$과 $\\beta-1$은 $0$ 이상의 정수이므로 곱이 $${M}$인 두 수의 짝은 ${pairs.map(([u, v]) => `$${u}$과 $${v}$`).join(", ")}이다.`,
          `두 근은 각각 ${pairs.map(([u, v]) => `$${u + 1}$과 $${v + 1}$`).join(", ")}이고, $k$의 값은 ${list(ks)}이다.`,
          `따라서 구하는 합은 $${sumText(ks)}=${add(ks)}$이다.`,
        ],
      };
    },
    check([c]) {
      const f = E(`x^2-kx+k${c}`);
      const all = range(1, 60);
      const ks = range(1, 80).filter((k) => {
        const g = put(f, "k", k);
        const hit = all.filter((x) => !put(g, "x", x).size);
        return hit.length === (kindOf(g) ? 2 : 1) && kindOf(g) >= 0;
      });
      return res(
        ks.reduce((a, b) => a + b, 0),
        [eq(PROD, E(`k${c}`)), ...ks.map((k) => n(k))],
      );
    },
  }),
  spec({
    key: "differences-across-two-equations",
    format: "단답형",
    difficulty: "심화중",
    title: "두 이차방정식의 근을 엇갈려 뺀 네 수의 곱",
    ability: "reasoning",
    plan: "뒤의 두 근을 인수분해된 식으로 없애고 앞의 근을 대입하여 차수를 낮춘다.",
    why: "네 근을 구하지 않고 한 방정식의 근을 다른 방정식의 식에 넣는 과정을 생각해야 한다.",
    concepts: [1, 4],
    pre: [PRE.byRoot, PRE.fromRoots, PRE.expand],
    prompt: `이차방정식 $@=0$의 두 근을 $\\alpha$, $\\beta$라 하고, 이차방정식 $@=0$의 두 근을 $\\gamma$, $\\delta$라 할 때, $(\\alpha-\\gamma)(\\alpha-\\delta)(\\beta-\\gamma)(\\beta-\\delta)$의 값을 구하시오.`,
    args: [
      [-3, 1, -1, 2],
      [2, -1, 4, 2],
      [-1, 3, -4, 1],
      [-5, 2, -2, -1],
      [1, 4, 2, 1],
    ] as [b: number, c: number, d: number, e: number][],
    make(b: number, c: number, d: number, e: number) {
      const [s, u] = [d - b, e - c];
      const w = s * s * c - s * u * b + u * u;
      const line = (l: string) => `${head(s)}${l}${sgn(u)}`;
      return {
        branch: w > 0 ? "값이 양수" : "값이 음수",
        slots: [tri(1, b, c), tri(1, d, e)],
        answer: `$${w}$`,
        steps: [
          `$${tri(1, d, e)}=(x-\\gamma)(x-\\delta)$이므로 구하는 값은 $(\\alpha^2${lead(d)}\\alpha${sgn(e)})(\\beta^2${lead(d)}\\beta${sgn(e)})$이다.`,
          `$\\alpha$는 앞의 방정식의 근이므로 $\\alpha^2${lead(b)}\\alpha${sgn(c)}=0$이고, $\\alpha^2${lead(d)}\\alpha${sgn(e)}=${line("\\alpha")}$이다. $\\beta$에 대해서도 마찬가지이다.`,
          `앞의 방정식에서 $${SUM}=${-b}$, $${PROD}=${c}$이다.`,
          `따라서 구하는 값은 $(${line("\\alpha")})(${line("\\beta")})=${head(s * s)}\\alpha\\beta${lead(s * u)}(\\alpha+\\beta)+${u * u}=${s * s * c}${sgn(-s * u * b)}+${u * u}=${w}$이다.`,
        ],
      };
    },
    check([s, t]) {
      const [f, g] = [E(s), E(t)];
      const [a, b] = quadRoots(f);
      const h = put(g, "x", a);
      return res(mul(h, put(g, "x", b)), both(f));
    },
  }),
  spec({
    key: "square-roots-of-negative-roots",
    format: "서술형",
    difficulty: "심화중",
    title: "두 근이 모두 음수일 때 두 근의 제곱근의 합의 제곱",
    ability: "reasoning",
    plan: "두 근의 부호를 먼저 정하고 음수의 제곱근의 곱의 성질에 맞게 식을 전개한다.",
    why: "합과 곱에서 두 근이 음수임을 알아내야 제곱근의 곱의 부호를 바르게 정할 수 있다.",
    concepts: [1, 2],
    pre: [PRE.negativeProduct, PRE.disc, PRE.squareSum],
    prompt: `이차방정식 $@=0$의 ${ROOTS}, $(\\sqrt{\\alpha}+\\sqrt{\\beta})^2$의 값을 구하고, 그 과정을 서술하시오.`,
    args: [
      [7, 9],
      [6, 4],
      [9, 16],
      [5, 1],
      [12, 25],
    ] as [b: number, c: number][],
    make(b: number, c: number) {
      const r = Math.sqrt(c);
      const w = -b - 2 * r;
      return {
        branch: b % 2 ? "두 근의 합이 홀수" : "두 근의 합이 짝수",
        slots: [tri(1, b, c)],
        answer: `$${w}$`,
        steps: [
          [
            vieta(1, b, c),
            `두 근의 합과 곱 가운데 하나를 바르게 구했다.`,
            `근의 공식으로 두 근을 구한 뒤 부호를 살펴도 된다.`,
            `두 근의 합의 부호를 바꾸지 않았다.`,
          ],
          `판별식의 값이 $${disc(1, b, c)}$로 양수이므로 두 근은 실수이다.`,
          [
            `두 근의 곱이 양수이므로 부호가 같고, 합이 $${-b}$로 음수이므로 $\\alpha<0$, $\\beta<0$이다.`,
            `두 근의 부호가 같음은 말했으나 모두 음수인 까닭을 적지 않았다.`,
            `두 근을 직접 구하여 모두 음수임을 확인해도 된다.`,
            `두 근의 부호를 확인하지 않았다.`,
          ],
          [
            `두 근이 모두 음수이므로 $\\sqrt{\\alpha}\\sqrt{\\beta}=-\\sqrt{\\alpha\\beta}=-\\sqrt{${c}}=${-r}$이다.`,
            `음수의 제곱근의 곱의 성질은 바르게 썼으나 값을 잘못 계산했다.`,
            `$\\sqrt{\\alpha}=\\sqrt{-\\alpha}i$로 바꾸어 곱해도 된다.`,
            `$\\sqrt{\\alpha}\\sqrt{\\beta}=\\sqrt{\\alpha\\beta}$라고 계산했다.`,
          ],
          `따라서 $(\\sqrt{\\alpha}+\\sqrt{\\beta})^2=\\alpha+\\beta+2\\sqrt{\\alpha}\\sqrt{\\beta}=${-b}+2\\times (${-r})=${w}$이다.`,
        ],
      };
    },
    check([s]) {
      const f = E(s);
      const [z, w] = quadRoots(f);
      need(isReal(z) && size(z)[0] < 0 && size(w)[0] < 0);
      // 음수 v의 제곱근은 sqrt(-v)i이므로 두 제곱근의 곱은 -sqrt(zw)이다.
      const product = -Math.sqrt(size(z)[0] * size(w)[0]);
      const r = Math.round(product);
      need(Math.abs(product - r) < 1e-9);
      const [S, T] = sumProduct(f);
      return res(
        plus(S, n(2 * r)),
        [eq(SUM, S), eq(PROD, T)],
        S,
        eq("\\sqrt{\\alpha}\\sqrt{\\beta}", r),
      );
    },
  }),
  spec({
    key: "one-root-is-square-of-other",
    format: "서술형",
    difficulty: "심화중",
    title: "한 실근이 다른 실근의 제곱과 같을 때의 모든 상수",
    ability: "problem_solving",
    plan: "한 근을 문자로 두고 합에서 이차방정식을 세워 근을 구한 뒤 곱에서 상수를 정한다.",
    why: "두 근의 관계와 합에서 새 이차방정식이 나오고 두 해를 모두 살펴야 한다.",
    concepts: [1, 3],
    pre: [PRE.factor, PRE.solution],
    prompt: `이차방정식 $@+k@=0$이 두 실근을 갖고, 한 근이 다른 한 근의 제곱과 같다. 모든 실수 $k$의 값을 구하고, 그 과정을 서술하시오. (단, 중근은 서로 같은 두 근으로 본다.)`,
    args: [
      [2, 1],
      [3, -2],
      [4, 3],
      [1, -1],
      [5, -4],
    ] as [t: number, w: number][],
    make(t: number, w: number) {
      const S = t * t + t;
      const s = -t - 1;
      const [k, l] = [t ** 3 - w, s ** 3 - w];
      const one = (r: number) =>
        r === 1
          ? `$t=1$일 때 두 근은 $1$, $1$로 중근이고, $1$은 $1$의 제곱과 같으므로 조건에 맞는다. 이때 두 근의 곱은 $1$이다.`
          : `$t=${r}$일 때 두 근은 $${r}$, $${r * r}$이고 두 근의 곱은 $${r ** 3}$이다.`;
      return {
        branch: w > 0 ? "더한 상수가 양수" : "더한 상수가 음수",
        slots: [tri(1, -S, 0), sgn(w)],
        answer: `$k=${l}$ 또는 $k=${k}$`,
        steps: [
          `한 근을 $t$라 하면 다른 한 근은 $t^2$이다.`,
          [
            `두 근의 합은 $${S}$이므로 $t^2+t=${S}$이다.`,
            `두 근의 합을 $t$의 식으로 나타냈으나 합의 값을 잘못 읽었다.`,
            `두 근을 $\\alpha$, $\\alpha^2$으로 두고 같은 식을 세워도 된다.`,
            `두 근의 합과 곱을 바꾸어 식을 세웠다.`,
          ],
          [
            `$t^2+t-${S}=0$에서 $${factored(t, s, "t")}=0$이므로 $t=${t}$ 또는 $t=${s}$이다.`,
            `$t$의 두 값 가운데 하나만 바르게 구했다.`,
            `근의 공식으로 $t$의 값을 구해도 된다.`,
            `제곱하면 양수라는 까닭으로 음수인 값을 버렸다.`,
          ],
          `두 근의 곱은 $k${sgn(w)}$이다. ${one(t)} ${one(s)}`,
          [
            `따라서 $k${sgn(w)}=${s ** 3}$ 또는 $k${sgn(w)}=${t ** 3}$에서 $k=${l}$ 또는 $k=${k}$이다.`,
            `두 근의 곱을 이용했으나 $k$의 두 값 가운데 하나만 바르게 구했다.`,
            `구한 근을 처음 방정식에 대입하여 $k$를 구해도 된다.`,
            `상수항 전체가 아니라 $k$를 두 근의 곱으로 보았다.`,
          ],
        ],
      };
    },
    check([s, w]) {
      const f = total(E(s), E(`k${w}`));
      const good = range(-260, 260).filter((k) => {
        const g = put(f, "k", k);
        if (kindOf(g) < 0) return false;
        const [z, v] = quadRoots(g);
        return !minus(z, mul(v, v)).size || !minus(v, mul(z, z)).size;
      });
      need(good.length === 2);
      const S = sumProduct(put(f, "k", 0))[0];
      const ts = intRoots(minus(E("x^2+x"), S));
      return res(
        `$k=${good[0]}$ 또는 $k=${good[1]}$`,
        S,
        ts.map((t) => eq("t", t)),
        good.map((k) => eq("k", k)),
      );
    },
  }),
  /* ── 심화상 ── */
  spec({
    key: "quotient-of-high-power-sums",
    format: "객관식",
    difficulty: "심화상",
    title: "분자와 분모의 차수 간격이 다른 거듭제곱의 합의 비",
    ability: "reasoning",
    plan: "분자에는 두 근의 제곱이 만족하는 식을, 분모에는 처음 방정식을 써서 둘을 같은 거듭제곱의 합의 배수로 고친다.",
    why: "차수가 둘씩 건너뛰는 분자와 하나씩 건너뛰는 분모에 쓸 관계식을 저마다 정하고, 둘을 같은 거듭제곱의 합으로 묶은 뒤 그 값이 0이 아닌 까닭까지 밝혀야 한다.",
    concepts: [2, 4],
    pre: [PRE.byRoot, "h1-01-04-c1", PRE.fromRoots, PRE.disc],
    prompt: `이차방정식 $@=0$의 ${ROOTS}, $\\dfrac{@(@)}{@(@)}$의 값은?`,
    args: [
      [-6, 3, 8, 2],
      [4, -2, 6, 1],
      [-5, 5, 8, 3],
      [8, -4, 6, 0],
      [-4, -6, 8, 4],
    ] as [b: number, c: number, e: number, less: number][],
    make(b: number, c: number, e: number, less: number) {
      const two = b * b - 2 * c;
      const w = two / -b;
      const sum = (k: number) => `\\alpha^${k}+\\beta^${k}`;
      const wide = (l: string) =>
        `${l}^${e}-${two}${l}^${e - 2}+${c * c}${l}^${e - 4}=0`;
      const next = (l: string) =>
        `${l}^${e - 1}${sgn(b)}${l}^${e - 2}${sgn(c)}${l}^${e - 3}=0`;
      return {
        branch: c > 0 ? "상수항이 양수" : "상수항이 음수",
        slots: [
          tri(1, b, c),
          `${sum(e)}${lead(c * c)}`,
          sum(e - 4),
          `${sum(e - 1)}${lead(c)}`,
          sum(e - 3),
        ],
        answer: `$${w}$`,
        steps: [
          `${vieta(1, b, c)} 두 수 $\\alpha^2$, $\\beta^2$의 합은 $${wrap(-b)}^2-2\\times ${wrap(c)}=${two}$이고 곱은 $${wrap(c)}^2=${c * c}$이다.`,
          `$\\alpha^2$, $\\beta^2$은 $(t-\\alpha^2)(t-\\beta^2)=0$의 두 근이고, 전개하면 $${tri(1, -two, c * c, "t")}=0$이다. $t=\\alpha^2$을 넣고 양변에 $\\alpha^${e - 4}$을 곱하면 $${wide("\\alpha")}$이고, 같은 방법으로 $${wide("\\beta")}$이다. 두 식을 변끼리 더하면 주어진 분수의 분자는 $${two}(${sum(e - 2)})$과 같다.`,
          `또 $\\alpha$, $\\beta$는 처음 방정식의 근이므로 $x=\\alpha$를 넣고 양변에 $\\alpha^${e - 3}$을 곱하면 $${next("\\alpha")}$이고, 같은 방법으로 $${next("\\beta")}$이다. 두 식을 변끼리 더하면 분모는 $${-b}(${sum(e - 2)})$과 같다.`,
          `처음 방정식의 판별식의 값이 $${disc(1, b, c)}$로 양수이므로 두 근은 실수이고, 두 근의 곱이 $0$이 아니므로 $${sum(e - 2)}$은 양수이다. 따라서 이 값으로 분자와 분모를 나누면 구하는 값은 $${b > 0 ? "-" : ""}\\dfrac{${two}}{${Math.abs(b)}}=${w}$이다.`,
        ],
        wrong: split(
          w,
          [
            [-w, "처음 두 근의 합의 부호를 바꾸지 않았다."],
            [c, "분자와 분모에서 괄호 앞의 계수만 나누었다."],
            [two, "분모를 정리하지 않고 분자의 계수만 답했다."],
            [w + 1, "분자의 계수를 분모의 계수로 나눌 때 틀렸다."],
            [w - 1, "두 근의 제곱의 합을 작게 계산했다."],
            [w - 2, "두 근의 곱의 두 배를 잘못 뺐다."],
            [w - 3, "분자의 두 항을 정리할 때 계수를 잘못 더했다."],
            [w + 2, "분모의 두 항을 정리할 때 계수를 잘못 더했다."],
          ],
          less,
        ),
      };
    },
    check([s, p, r, m, q]) {
      const f = E(s);
      need(kindOf(f) > 0 && sumProduct(f)[1].size > 0);
      // 거듭제곱의 합을 관계식 없이 실제로 곱하여 구한다.
      const read = (t: string) => {
        const m = /^\\alpha\^(\d)\+\\beta\^\1([+-]\d+)?$/.exec(t);
        if (!m) throw Error("거듭제곱의 합이 아닙니다.");
        const e = Number(m[1]);
        return { e, sum: powerSum(f, e), times: Number(m[2] ?? 1) };
      };
      const [a, b, c, d] = [p, r, m, q].map(read);
      need(b.times === 1 && d.times === 1);
      const top = val(plus(a.sum, scale(b.sum, a.times)));
      const under = val(plus(c.sum, scale(d.sum, c.times)));
      // 분자와 분모가 저마다 가운데 차수의 합의 몇 배인지도 확인한다.
      const middle = val(powerSum(f, a.e - 2));
      need(signOf(middle) > 0 && signOf(under) !== 0);
      return res(rat(top.div(under)), [
        ...both(f),
        rat(top.div(middle)),
        rat(under.div(middle)),
      ]);
    },
  }),
  spec({
    key: "least-sum-of-squares-of-real-roots",
    format: "객관식",
    difficulty: "심화상",
    title: "두 실근의 제곱의 합의 최솟값과 실근의 조건",
    ability: "problem_solving",
    plan: "제곱의 합을 완전제곱식으로 고치고 실근의 조건으로 정한 범위 안에서 최소를 찾는다.",
    why: "완전제곱식의 최솟값이 실근의 조건에 맞지 않아 범위의 끝에서 최소가 되는 까닭을 밝혀야 한다.",
    concepts: [2, 3],
    pre: ["h1-02-08-c3", PRE.completing, PRE.inequality],
    prompt: `이차방정식 $x^2-2kx+k^2@k@=0$의 두 실근을 $\\alpha$, $\\beta$라 할 때, $\\alpha^2+\\beta^2$의 최솟값은? (단, $k$는 실수이고, 중근은 $\\alpha=\\beta$로 본다.)`,
    args: [
      [-2, 6, 2],
      [2, 4, 3],
      [-4, 16, 4],
      [4, 4, 1],
      [-6, 30, 1],
    ] as [m: number, c: number, less: number][],
    make(m: number, c: number, less: number) {
      const k0 = -c / m;
      const w = 2 * k0 * k0;
      const h = m / 2;
      const low = -2 * h * h - 2 * c;
      const up = m < 0;
      const far = k0 - h;
      return {
        branch: up ? "문자의 값이 어떤 수 이상" : "문자의 값이 어떤 수 이하",
        slots: [lead(m), sgn(c)],
        answer: `$${w}$`,
        steps: [
          `판별식을 $D$라 하면 $\\dfrac{D}{4}=k^2-(k^2${lead(m)}k${sgn(c)})=${P.coef([-m, -c], "k").tex}$이고, 두 근이 실수이므로 이 값이 $0$ 이상이어야 한다. 따라서 $k\\${up ? "ge" : "le"} ${k0}$이다.`,
          `$${SUM}=2k$, $${PROD}=k^2${lead(m)}k${sgn(c)}$이므로 $\\alpha^2+\\beta^2=(2k)^2-2(k^2${lead(m)}k${sgn(c)})=${tri(2, -2 * m, -2 * c, "k")}$이다.`,
          `이 식을 고치면 $\\alpha^2+\\beta^2=2(k${sgn(-h)})^2${sgn(low)}$이다. $k\\${up ? "ge" : "le"} ${k0}$에서 $k${sgn(-h)}\\${up ? "ge" : "le"} ${far}$이므로 $(k${sgn(-h)})^2$의 최솟값은 $${far * far}$이다.`,
          `따라서 $k=${k0}$일 때 최솟값은 $2\\times ${far * far}${sgn(low)}=${w}$이다.`,
        ],
        wrong: split(
          w,
          [
            [low, "실근의 조건을 살피지 않고 완전제곱식의 최솟값을 답했다."],
            [k0 * k0, "두 근의 제곱의 합이 아니라 한 근의 제곱만 구했다."],
            [4 * k0 * k0, "두 근의 합의 제곱을 답했다."],
            [w + 2, "완전제곱식으로 고칠 때 상수항을 잘못 계산했다."],
            [w - 1, "범위의 끝값을 넣어 계산할 때 틀렸다."],
            [w + 6, "두 근의 곱을 한 번만 뺐다."],
            [w + 10, "두 근의 곱의 부호를 잘못 넣었다."],
            [w + 14, "두 근의 곱을 빼지 않고 더했다."],
          ],
          less,
        ),
      };
    },
    check([m, c]) {
      const f = E(`x^2-2kx+k^2${m}k${c}`);
      // 실근을 갖는 정수와 그 사이의 분수에서 제곱의 합을 실제로 견준다.
      const rows = range(-160, 160).flatMap((t) => {
        const g = put(f, "k", n(t, 8));
        return kindOf(g) >= 0 ? [[t, powerSum(g, 2)] as const] : [];
      });
      const least = rows.reduce((a, b) =>
        val(b[1]).cmp(val(a[1])) < 0 ? b : a,
      );
      need(kindOf(put(f, "k", n(least[0], 8))) === 0);
      return res(least[1], [
        eq("k", n(least[0], 8)),
        eq(PROD, E(`k^2${m}k${c}`)),
      ]);
    },
  }),
  spec({
    key: "isosceles-triangle-from-roots",
    format: "단답형",
    difficulty: "심화상",
    title: "두 근과 주어진 길이가 이등변삼각형의 세 변일 때",
    ability: "problem_solving",
    plan: "두 근이 같은 경우와 한 근이 주어진 길이인 경우로 나누고 삼각형이 되는지 확인한다.",
    why: "같은 두 변이 어느 것인지 경우를 나누어 저마다 다른 방정식을 세우고, 나온 값마다 근의 부호와 세 변의 조건을 확인하여 맞지 않는 것을 버려야 한다.",
    concepts: [1, 3],
    pre: [PRE.triangleSides, PRE.disc, PRE.factor, "m2-04-01-c1"],
    prompt: `세 변의 길이가 $@$과 이차방정식 $x^2-kx@k@=0$의 두 근인 이등변삼각형이 있도록 하는 모든 실수 $k$의 값의 합을 구하시오. (단, 중근은 서로 같은 두 근으로 본다.)`,
    args: [
      [3, -1, 5],
      [4, -2, 2],
      [7, 3, 4],
      [9, 5, 3],
      [6, -2, 10],
    ] as [m: number, l: number, p: number][],
    make(m: number, l: number, p: number) {
      // 중근은 m(k=2m) 또는 l(k=2l)이고, 한 근이 p이면 k=third이다.
      const [a, c] = [(m + l) / 2, -m * l];
      const third = (p * p + c) / (p - a);
      const other = third - p;
      const fits = other < 2 * p;
      const ks = [2 * m, ...(l > 0 ? [2 * l] : []), ...(fits ? [third] : [])];
      const w = add(ks);
      const same = (r: number) =>
        r > 0
          ? `$k=${2 * r}$이면 세 변의 길이가 $${r}$, $${r}$, $${p}$이고 $${r}+${r}>${p}$이므로 삼각형이 된다.`
          : `$k=${2 * r}$이면 중근이 $${r}$이어서 변의 길이가 될 수 없다.`;
      return {
        branch: ks.length > 2 ? "세 값이 모두 알맞음" : "맞지 않는 값이 있음",
        slots: [p, lead(a), sgn(c)],
        answer: `$${w}$`,
        steps: [
          `두 근이 서로 같은 경우에는 판별식의 값이 $0$이므로 $k^2-4(${head(a)}k${sgn(c)})=${tri(1, -4 * a, -4 * c, "k")}=0$이다. $${factored(2 * l, 2 * m, "k")}=0$에서 $k=${2 * l}$ 또는 $k=${2 * m}$이고, 두 근의 합이 $k$이므로 중근은 $k$의 절반이다.`,
          `${same(l)} ${same(m)}`,
          `두 근이 서로 다른 경우에는 한 근이 $${p}$이어야 한다. $x=${p}$를 넣으면 $${p * p}-${p}k${lead(a)}k${sgn(c)}=0$이므로 $k=${third}$이고, 다른 한 근은 $${third}-${p}=${other}$이다.`,
          `세 변의 길이가 $${p}$, $${p}$, $${other}$일 때 ${
            fits
              ? `$${p}+${p}>${other}$이므로 삼각형이 된다.`
              : `$${p}+${p}${2 * p === other ? "=" : "<"}${other}$이므로 삼각형이 될 수 없다.`
          }`,
          ks.length > 1
            ? `따라서 구하는 합은 $${ks.join("+")}=${w}$이다.`
            : `따라서 알맞은 $k$의 값은 $${w}$ 하나이므로 구하는 합은 $${w}$이다.`,
        ],
      };
    },
    check([t, a, c]) {
      const f = E(`x^2-kx${a}k${c}`);
      const p = int(E(t));
      const good = range(1, 200).filter((k) => {
        const g = put(f, "k", k);
        if (kindOf(g) < 0) return false;
        const [z, w] = quadRoots(g).map((v) => size(v)[0]);
        const same = (a: number, b: number) => Math.abs(a - b) < 1e-9;
        const [a, b, c] = [z, w, p].sort((x, y) => x - y);
        return (
          a > 0 && a + b > c + 1e-9 && (same(z, w) || same(z, p) || same(w, p))
        );
      });
      // 정수가 아닌 k가 빠지지 않도록 두 경우의 방정식을 따로 풀어 견준다.
      const d = discOf(f);
      const third = zeroOf(put(f, "x", p), "k");
      const all = [...intRoots(d, "k"), int(rat(third))];
      need(all.length === 3 && good.every((k) => all.includes(k)));
      return res(
        good.reduce((a, b) => a + b, 0),
        [d, ...all.map((k) => eq("k", k)), rat(third.add(val(n(-p))))],
      );
    },
  }),
  spec({
    key: "quadratic-swapping-two-roots",
    format: "단답형",
    difficulty: "심화상",
    title: "두 근을 서로 바꾸는 이차식의 값",
    ability: "reasoning",
    plan: "두 근을 바꾸는 조건을 합으로 고쳐 두 근에서 값이 0이 되는 이차식을 찾는다.",
    why: "두 조건을 하나의 식이 두 근에서 0이 된다는 말로 바꾸는 발상이 필요하다.",
    concepts: [1, 4],
    pre: ["h1-01-10-c2", PRE.fromRoots, PRE.byRoot],
    prompt: `이차방정식 $@=0$의 ${ROOTS}, 이차항의 계수가 $@$인 이차식 $f(x)$가 $f(\\alpha)=\\beta$, $f(\\beta)=\\alpha$를 만족한다. $f(@)$의 값을 구하시오.`,
    args: [
      [-3, 1, 1, 4],
      [2, -5, 2, 3],
      [-5, 3, 1, 1],
      [4, 1, 3, -2],
      [-1, -4, 2, 5],
    ] as [b: number, c: number, m: number, t: number][],
    make(b: number, c: number, m: number, t: number) {
      const F = P.coef([1, b, c]);
      const f = F.times(m).minus(P.v("x")).minus(b);
      const w = f.put("x", t).n;
      const S = -b;
      return {
        branch: m === 1 ? "이차항의 계수가 1" : "이차항의 계수가 1이 아님",
        slots: [F.tex, m, t],
        answer: `$${w}$`,
        steps: [
          `두 근의 합은 $${SUM}=${S}$이므로 $f(\\alpha)=\\beta=${S}-\\alpha$, $f(\\beta)=\\alpha=${S}-\\beta$이다.`,
          `따라서 이차식 $f(x)+x${sgn(-S)}$는 $x=\\alpha$, $x=\\beta$에서 값이 $0$이다. 주어진 방정식의 판별식의 값이 $${disc(1, b, c)}$로 $0$이 아니어서 두 근이 서로 다르므로, 이 이차식은 $(x-\\alpha)(x-\\beta)$로 나누어떨어진다.`,
          `$f(x)$의 이차항의 계수가 $${m}$이므로 $f(x)+x${sgn(-S)}=${m === 1 ? F.tex : `${m}(${F.tex})`}$이고, $f(x)=${f.tex}$이다.`,
          `따라서 $f(${t})=${w}$이다.`,
        ],
      };
    },
    check([s, m, t]) {
      const [z, w] = quadRoots(E(s));
      need(minus(z, w).size > 0);
      // f(x)=mx^2+px+q에서 두 조건을 빼면 m(z+w)+p=-1이다.
      const top = E(m);
      const p = minus(n(-1), times(top, plus(z, w)));
      const q = minus(w, plus(times(top, mul(z, z)), mul(p, z)));
      const f = total(times(top, E("x^2")), times(p, X), q);
      need(!minus(mul(put(f, "x", n(1)), n(1)), put(f, "x", 1)).size);
      const back = total(times(top, mul(w, w)), mul(p, w), q);
      need(!minus(back, z).size);
      return res(put(f, "x", int(E(t))), [eq(SUM, plus(z, w)), eq("f(x)", f)]);
    },
  }),
  spec({
    key: "square-over-conjugate-root-is-real",
    format: "서술형",
    difficulty: "심화상",
    title: "한 허근의 제곱을 다른 허근으로 나눈 값이 실수일 조건",
    ability: "reasoning",
    plan: "두 허근이 켤레임을 이용해 실수 조건을 두 근의 대칭식으로 고치고 상수를 구한다.",
    why: "켤레복소수의 성질과 인수분해, 근과 계수의 관계, 허근의 조건을 차례로 이어야 한다.",
    concepts: [1, 3],
    pre: ["h1-02-03-c3", PRE.pair, "h1-01-12-c1", PRE.disc],
    prompt: `실수 $k$에 대하여 이차방정식 $x^2-(k@)x@k@=0$의 두 허근을 $\\alpha$, $\\beta$라 하자. $\\dfrac{\\alpha^2}{\\beta}$이 실수일 때, 모든 $k$의 값을 구하고, 그 과정을 서술하시오.`,
    args: [
      [3, 0, 3, 1],
      [2, -1, 1, 3],
      [-5, 0, -5, -1],
      [4, -2, 2, 1],
      [1, -3, -2, -2],
    ] as [S: number, R: number, v: number, u: number][],
    make(S: number, R: number, v: number, u: number) {
      // 합 S에 대하여 곱은 vS+t이고 S^2=vS+t의 두 해가 S, R이다.
      const t = -S * R;
      const w = v * u + t;
      const last = P.coef([v, w], "k").tex;
      const ks = [S - u, R - u];
      const [low, high] = [Math.min(...ks), Math.max(...ks)];
      const one = (s: number) =>
        `$k=${s - u}$이면 $${bySP(s, s * s)}=0$이고 판별식이 $${-3 * s * s}$`;
      return {
        branch: R ? "두 값이 모두 알맞음" : "한 값만 알맞음",
        slots: [sgn(u), lead(v), sgn(w)],
        answer: R ? `$k=${low}$ 또는 $k=${high}$` : `$k=${S - u}$`,
        steps: [
          `계수가 실수이므로 두 허근 $\\alpha$, $\\beta$는 서로 켤레복소수이다.`,
          [
            `$\\dfrac{\\alpha^2}{\\beta}$의 켤레복소수는 $\\dfrac{\\beta^2}{\\alpha}$이고, 복소수가 실수라는 것은 켤레복소수가 자신과 같다는 것과 같은 조건이다. 따라서 주어진 조건은 $\\alpha^3=\\beta^3$, 곧 $\\alpha^3-\\beta^3=0$과 같다.`,
            `실수는 켤레복소수가 자신과 같음은 썼으나 두 근의 세제곱이 같다는 식을 끌어내지 못했다.`,
            `분모와 분자에 $\\alpha$를 곱하여 $\\alpha^3$이 실수임을 보여도 된다.`,
            `두 허근이 켤레임을 쓰지 않고 $\\alpha^2=\\beta$라고 했다.`,
          ],
          `좌변을 인수분해하면 $(\\alpha-\\beta)(\\alpha^2+\\alpha\\beta+\\beta^2)=0$이고 $\\alpha$와 $\\beta$는 서로 다르므로, 이 조건은 다시 $\\alpha^2+\\alpha\\beta+\\beta^2=(\\alpha+\\beta)^2-\\alpha\\beta=0$과 같다.`,
          [
            `$${SUM}=k${sgn(u)}$, $${PROD}=${last}$를 넣어 정리하면 $(k${sgn(u)})^2-(${last})=${tri(1, 2 * u - v, u * u - w, "k")}=0$이고, $${factored(low, high, "k")}=0$에서 $k=${low}$ 또는 $k=${high}$이다.`,
            `합과 곱을 $k$의 식으로 넣었으나 $k$의 값을 바르게 구하지 못했다.`,
            `$\\alpha^2+\\alpha\\beta+\\beta^2$에 두 근을 직접 넣어 정리해도 된다.`,
            `$(\\alpha+\\beta)^2$에서 $\\alpha\\beta$를 두 번 뺐다.`,
          ],
          [
            R
              ? `${one(low + u)}, ${one(high + u)}이다. 두 경우 모두 음수이므로 허근을 갖고, 구하는 값은 $k=${low}$ 또는 $k=${high}$이다.`
              : `${one(S)}로 음수이므로 허근을 갖는다. $k=${-u}$이면 $x^2=0$이 되어 허근을 갖지 않는다. 따라서 구하는 값은 $k=${S - u}$이다.`,
            `구한 값 가운데 하나만 허근을 갖는지 확인했다.`,
            `판별식을 $k$의 식으로 나타내어 부호를 확인해도 된다.`,
            `허근을 갖는지 확인하지 않고 답했다.`,
          ],
        ],
      };
    },
    check([u, v, w]) {
      const f = total(
        E("x^2"),
        times(scale(E(`k${u}`), -1), X),
        E(`${v}k${w}`),
      );
      const good = range(-40, 40).filter((k) => {
        const g = put(f, "k", k);
        if (kindOf(g) >= 0) return false;
        const [z, y] = quadRoots(g);
        return isReal(mul(mul(z, z), z)) && isReal(mul(z, y));
      });
      const [S, T] = [E(`k${u}`), E(`${v}k${w}`)];
      const zero = intRoots(minus(times(S, S), T), "k");
      need(good.every((k) => zero.includes(k)));
      return res(
        good.map((k) => `$k=${k}$`).join(" 또는 "),
        n(0),
        [eq(SUM, S), eq(PROD, T), ...zero.map((k) => eq("k", k))],
        good.map((k) => eq("k", k)),
      );
    },
  }),
  spec({
    key: "shared-positive-root-with-squares",
    format: "서술형",
    difficulty: "심화상",
    title: "양수인 근 하나를 함께 갖는 두 방정식의 나머지 두 근",
    ability: "problem_solving",
    plan: "함께 갖는 근과 나머지 근의 곱을 각각 세우고 제곱하여 더해 그 근을 구한다.",
    why: "세 미지수를 곱의 관계로 묶고 제곱의 합을 이용해 하나씩 없애야 한다.",
    concepts: [1, 3],
    pre: [PRE.squareRoot, PRE.byRoot, "m3-02-01-c2"],
    prompt: `두 이차방정식 $x^2+ax@=0$, $x^2+bx@=0$이 양수인 근 하나를 함께 갖는다. 두 방정식의 나머지 근을 차례로 $p$, $q$라 할 때, $p^2+q^2=@$이다. 두 상수 $a$, $b$의 값을 구하고, 그 과정을 서술하시오.`,
    args: [
      [2, 3, 4],
      [3, 1, -2],
      [1, -2, 5],
      [2, -3, -1],
      [4, 1, 3],
    ] as [t: number, p: number, q: number][],
    make(t: number, p: number, q: number) {
      const [M, N, T] = [t * p, t * q, p * p + q * q];
      const all = M * M + N * N;
      return {
        branch:
          p * q > 0
            ? "나머지 두 근의 부호가 같음"
            : "나머지 두 근의 부호가 다름",
        slots: [sgn(M), sgn(N), T],
        answer: `$a=${-t - p}$, $b=${-t - q}$`,
        steps: [
          [
            `함께 갖는 양수인 근을 $t$라 하면 두 근의 곱에서 $tp=${M}$, $tq=${N}$이다.`,
            `두 방정식 가운데 하나에서만 두 근의 곱을 바르게 썼다.`,
            `$p$와 $q$를 $t$의 식으로 바로 나타내어도 된다.`,
            `두 근의 곱의 부호를 바꾸어 썼다.`,
          ],
          `두 식을 각각 제곱하여 더하면 $t^2(p^2+q^2)=${wrap(M)}^2+${wrap(N)}^2=${all}$이다.`,
          [
            `$p^2+q^2=${T}$이므로 $t^2=${t * t}$이고, $t$는 양수이므로 $t=${t}$이다.`,
            `$t^2$의 값은 구했으나 $t$를 정할 때 양수라는 까닭을 적지 않았다.`,
            `$p$와 $q$를 $t$의 식으로 바꾸어 대입해도 된다.`,
            `$t$가 양수라는 조건을 쓰지 않고 두 값을 모두 답했다.`,
          ],
          `이때 $p=${over(M, t)}$, $q=${over(N, t)}$이다.`,
          [
            `두 근의 합에서 $a=-(t+p)=${-t - p}$, $b=-(t+q)=${-t - q}$이다.`,
            `$a$, $b$의 값 가운데 하나만 바르게 구했다.`,
            `$x=${t}$를 두 방정식에 대입하여 $a$, $b$를 구해도 된다.`,
            `두 근의 합을 그대로 $a$, $b$로 답했다.`,
          ],
        ],
      };
    },
    check([M, N, T]) {
      const [m, k, s] = [int(E(`0${M}`)), int(E(`0${N}`)), int(E(T))];
      const good = range(1, 60).filter(
        (t) =>
          signOf(
            val(
              minus(
                plus(times(n(m, t), n(m, t)), times(n(k, t), n(k, t))),
                n(s),
              ),
            ),
          ) === 0,
      );
      const t = only(good);
      const [p, q] = [m / t, k / t];
      const pair = [p, q].map((v) => through(n(t), n(v)));
      const [a, b] = pair.map((f, i) => {
        need(!minus(put(f, "x", 0), n([m, k][i])).size);
        return minus(put(f, "x", 1), plus(n(1), put(f, "x", 0)));
      });
      return res(
        `$a=${int(a)}$, $b=${int(b)}$`,
        [eq("tp", m), eq("tq", k)],
        [eq("t^2", t * t), eq("t", t)],
        [eq("a", a), eq("b", b)],
      );
    },
  }),
];
