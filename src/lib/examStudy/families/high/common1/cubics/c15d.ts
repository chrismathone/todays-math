/**
 * HC10215 삼차방정식과 사차방정식(2) — 심화상. 판단이 둘 이상 드는 유형이다.
 *
 * 네 일차식의 곱이 상수와 같은 방정식의 실근의 개수와 중근, 허근이 주어진 공통부분 꼴의 사차방정식,
 * 계수가 대칭인 사차방정식의 실근, x²을 한 문자로 놓은 사차방정식이 서로 다른 네 실근을 가지는 조건,
 * 한 실근과 한 허근이 주어진 계수가 대칭인 사차방정식을 다룬다.
 */
import { E, eq, n, need, plus, put, q, rat, res, solve, times, val, type Sum } from "../../check";
import { spec, type HighSpec } from "../../spec";
import { im, re } from "../equations/check";
import {
  coefsOf,
  distinct,
  distinctReals,
  mul,
  numericRoots,
  reals,
  reduce,
  rootsOf,
  same,
  sideOf,
  sumOf,
  write,
} from "./check";
import {
  PRE,
  cT,
  discT,
  fracAnswer,
  fx,
  lin,
  linear,
  placed,
  poly,
  quadRoots,
  sgn,
  tm,
  conjIdle,
} from "./kit";

/** 계수(높은 차수부터)에 v를 넣은 값 */
const at = (cs: readonly number[], v: number) => cs.reduce((s, c) => s * v + c, 0);
/** 분모가 작은 유리수로 어림한다. */
function ratio(v: number): Sum {
  for (let d = 1; d <= 256; d++) {
    const m = Math.round(v * d);
    if (Math.abs(m / d - v) < 1e-7) return rat(q(m, d));
  }
  throw Error(`유리수로 어림할 수 없는 값 ${v}`);
}
/** 네 일차식 (x+u)의 곱을 상수항의 합이 같은 둘씩 짝지은 꼴 */
function pairing(u: readonly number[]) {
  const [u1, u2, u3, u4] = u;
  need(u1 + u4 === u2 + u3, "짝의 합이 다릅니다.");
  const s = u1 + u4;
  const [P, Q] = [u1 * u4, u2 * u3];
  const inner = `x^2${tm(s, "x")}`;
  const h = -(s * s) / 4;
  const lhs = u.map((v) => lin(-v)).join("");
  const pairText = `$${lin(-u1)}${lin(-u4)}=${poly([1, s, P])}$, $${lin(-u2)}${lin(-u3)}=${poly([1, s, Q])}$이므로 $${inner}=t$로 놓으면`;
  const pa = (c: number) => (c ? `(t${sgn(c)})` : "t");
  return { s, P, Q, inner, h, lhs, pairText, prod: `${pa(P)}${pa(Q)}` };
}

export const upper: readonly HighSpec[] = [
  spec({
    key: "integer-count-for-four-distinct-real-roots-of-four-factor-product",
    format: "객관식",
    difficulty: "심화상",
    title: "네 일차식의 곱이 상수와 같은 방정식이 서로 다른 네 실근을 가지는 정수의 개수",
    ability: "reasoning",
    plan: "짝을 지어 공통부분을 치환하고, 되돌린 이차방정식이 서로 다른 두 실근을 가지는 치환한 값의 범위를 구한 뒤, 치환한 이차방정식의 두 근이 모두 그 범위에 놓이는 조건을 판별식과 경곗값에서의 부호로 세운다.",
    why: "공통부분을 만들어 치환해야 하고, 서로 다른 네 실근이 되는 조건을 치환한 값의 범위로 옮긴 뒤 두 근의 자리를 판별식 · 대칭축 · 경곗값의 부호로 따져야 한다.",
    concepts: [1, 2],
    pre: [PRE.fourFactors, PRE.disc, PRE.vieta],
    prompt: `방정식 $@=k$가 서로 다른 네 실근을 가지도록 하는 정수 $k$의 개수는?`,
    args: [
      [[-1, -3, -5, -7], 0],
      [[-3, -1, 2, 4], 1],
      [[-1, -2, -4, -5], 1],
      [[1, 3, 4, 6], 2],
      [[-2, -1, 3, 4], 2],
    ] as [u: number[], place: number][],
    make(u: number[], place: number) {
      // 바깥 둘과 안쪽 둘을 짝짓는다.
      const order = [u[0], u[1], u[2], u[3]].sort((a, b) => a - b);
      const [a1, a2, a3, a4] = order;
      const w = pairing([a1, a2, a3, a4]);
      const { s, P, Q, inner, h } = w;
      const lb = -((P - Q) ** 2) / 4;
      const ub = (h + P) * (h + Q);
      const count = (lo: number, hi: number, closedLo = false, closedHi = false) => {
        let c = 0;
        for (let k = Math.floor(lo) - 1; k <= Math.ceil(hi) + 1; k++)
          if ((closedLo ? k >= lo : k > lo) && (closedHi ? k <= hi : k < hi)) c++;
        return c;
      };
      const v = count(lb, ub);
      need(-(P + Q) / 2 > h, "대칭축이 경곗값보다 크지 않습니다.");
      const atZero = PQzero(P, Q);
      return {
        branch: Number.isInteger(h) ? "경곗값이 정수" : "경곗값이 분수",
        slots: [u.map((x) => lin(-x)).join("")],
        answer: `$${v}$`,
        wrong: placed(
          v,
          [
            [count(lb, ub, true, true), `$t$에 대한 이차방정식이 중근을 가지는 $k=${fx(lb)}$와 $t=${fx(h)}$가 근이 되는 $k=${fx(ub)}$를 모두 넣었다.`],
            [count(lb, ub, false, true), `$t=${fx(h)}$가 근이 되어 $x$에 대한 중근이 생기는 $k=${fx(ub)}$까지 넣었다.`],
            [count(lb, ub, true, false), `$t$에 대한 이차방정식이 중근을 가지는 $k=${fx(lb)}$까지 넣었다.`],
            [atZero, "$t$도 $x^2$처럼 $0$보다 커야 한다고 보았다."],
            [Math.ceil(ub) - Math.floor(lb), "두 끝 사이의 정수를 셀 때 끝의 차를 개수로 썼다."],
            [count(lb, ub) - 1, "범위의 한쪽 끝에서만 정수를 하나 더 뺐다."],
            [count(0, ub), "$k$가 양수일 때만 따졌다."],
            [count(-((P - Q) ** 2), ub), "판별식에서 $4k$의 $4$로 나누지 않아 아래 끝을 잘못 구했다."],
            [count(lb, (-s / 2 + P) * (-s / 2 + Q)), `경곗값으로 $t=${fx(h)}$ 대신 $x=${fx(-s / 2)}$를 넣었다.`],
          ],
          place,
        ),
        steps: [
          `${w.pairText} 주어진 방정식은 $${w.prod}=k$, 곧 $t^2${tm(P + Q, "t")}${sgn(P * Q)}-k=0$이다. 이 식의 좌변을 $f(t)$로 나타낸다.`,
          `$${inner}-t=0$의 판별식은 $${s * s}+4t$이므로 서로 다른 두 실근을 가지는 것은 $t>${fx(h)}$일 때뿐이고, $t$의 값이 다르면 되돌린 근도 다르다. 따라서 $f(t)=0$이 $${fx(h)}$보다 큰 서로 다른 두 실근을 가져야 한다.`,
          `$f(t)=0$의 판별식은 $${discK(P, Q)}>0$이므로 $k>${fx(lb)}$이다.`,
          `대칭축 $t=${fx(-(P + Q) / 2)}$는 $${fx(h)}$보다 크고, $f\\left(${fx(h)}\\right)=${fx(ub)}-k>0$이므로 $k<${fx(ub)}$이다.`,
          `따라서 $${fx(lb)}<k<${fx(ub)}$이고, 이를 만족하는 정수 $k$는 $${v}$개이다.`,
        ],
      };
    },
    check([lhs]) {
      const f0 = sideOf(`${lhs}=0`);
      const cs = coefsOf(f0);
      let c = 0;
      for (let k = -3000; k <= 3000; k++) {
        const f = [...cs.slice(0, -1), cs[cs.length - 1] - k];
        if (distinctReals(f).length === 4) c++;
      }
      return res(n(c), bounds(f0));
    },
  }),
  spec({
    key: "real-root-product-from-imaginary-root-of-common-part-quartic",
    format: "객관식",
    difficulty: "심화상",
    title: "한 허근이 주어진 공통부분 꼴의 사차방정식의 실근의 곱",
    ability: "problem_solving",
    plan: "주어진 허근에서 공통부분의 값을 구해 치환한 이차방정식의 한 근으로 넣어 계수를 정하고, 다른 근에서 되돌린 이차방정식이 실근을 가지는지 판별식으로 확인한다.",
    why: "허근을 사차식에 바로 넣지 않고 공통부분의 값으로 바꾸어야 하며, 계수를 정한 뒤 치환한 다른 값에서 실근이 나오는지 가려야 한다.",
    concepts: [1, 2],
    pre: [PRE.commonPart, PRE.complexMultiply, PRE.disc],
    idle: conjIdle(1),
    prompt: `사차방정식 $@=0$의 한 근이 $@$일 때, 이 방정식의 실근의 곱은? (단, $a$는 실수이다.)`,
    args: [
      [-2, 2, 3, 2],
      [2, 1, 4, 1],
      [4, 3, 5, 0],
      [-4, 1, 1, 1],
      [6, 2, -4, 2],
    ] as [p: number, n: number, tr: number, place: number][],
    make(p: number, nn: number, tr: number, place: number) {
      const m = -p / 2;
      const ti = -(nn * nn) - (p * p) / 4;
      need(p * p + 4 * tr > 0, "되돌린 이차방정식이 실근을 가지지 않습니다.");
      const B = ti * tr;
      const a = -(ti + tr);
      const inner = `x^2${tm(p, "x")}`;
      const v = -tr;
      const z = cT(m, nn);
      const sq = cT(m * m - nn * nn, 2 * m * nn);
      const pz = cT(p * m, p * nn);
      return {
        branch: tr > 0 ? "실근이 나오는 값이 양수" : "실근이 나오는 값이 음수",
        slots: [`(${inner})^2+a(${inner})${sgn(B)}`, z],
        answer: `$${v}$`,
        wrong: placed(
          v,
          [
            [B, "허근까지 네 근을 모두 곱했다."],
            [tr, "두 근의 곱의 부호를 바꾸었다."],
            [-ti, "허근이 나오는 쪽의 두 근의 곱을 골랐다."],
            [a, "실근의 곱 대신 $a$의 값을 구했다."],
            [ti, "치환한 값을 그대로 답으로 했다."],
            [-p, "곱 대신 두 실근의 합을 구했다."],
          ],
          place,
        ),
        steps: [
          `$${inner}=t$로 놓으면 $t^2+at${sgn(B)}=0$이다. 주어진 근 $${z}$에서 $t$의 값은 $(${z})^2${tm(p, `(${z})`)}=${sq}${pz.startsWith("-") ? pz : `+${pz}`}=${ti}$이다.`,
          `$t=${ti}$가 $t^2+at${sgn(B)}=0$의 근이므로 $${ti * ti}${sgn(-ti)}a${sgn(B)}=0$에서 $a=${a}$이다.`,
          `$t^2${tm(a, "t")}${sgn(B)}=0$은 $${linear([ti, tr], "t")}=0$이므로 다른 값은 $t=${tr}$이다.`,
          `$t=${ti}$일 때 $${inner}${sgn(-ti)}=0$의 판별식은 $${discT(1, p, -ti)}$로 음수이므로 허근만 나오고, $t=${tr}$일 때 $${inner}${sgn(-tr)}=0$의 판별식은 $${discT(1, p, -tr)}$로 양수이므로 두 실근이 나온다.`,
          `따라서 실근은 $${inner}${sgn(-tr)}=0$의 두 근이고, 그 곱은 $${v}$이다.`,
        ],
      };
    },
    check([s, z]) {
      const f = E(s);
      const alpha = E(z);
      const e = put(f, "x", alpha);
      const [a] = solve([re(e), im(e)], ["a"]);
      const g = put(f, "a", rat(a));
      const roots = rootsOf(g);
      need(roots.some((w) => same(w, alpha)), "주어진 수가 근이 아닙니다.");
      const rs = reals(roots);
      return res(rs.reduce((x, y) => mul(x, y), n(1)), [eq("a", rat(a))]);
    },
  }),
  spec({
    key: "cube-sum-of-real-roots-of-symmetric-quartic",
    format: "단답형",
    difficulty: "심화상",
    title: "계수가 대칭인 사차방정식의 두 실근의 세제곱의 합",
    ability: "calculation",
    plan: "$x+\\dfrac{1}{x}$로 치환한 이차방정식을 풀고 되돌린 이차방정식의 판별식으로 실근이 나오는 쪽을 고른 뒤, 그 두 근의 합과 곱으로 세제곱의 합을 나타낸다.",
    why: "치환한 두 값 가운데 실근이 나오는 쪽을 가려야 하고, 세제곱의 합을 두 근의 합과 곱으로 바꾸는 곱셈 공식의 변형을 써야 한다.",
    concepts: [4],
    pre: [PRE.symmetricQuartic, PRE.disc, PRE.cubeOfSum],
    prompt: `사차방정식 $@=0$의 실근을 각각 세제곱하여 모두 더한 값을 구하시오.`,
    args: [
      [3, 0],
      [-3, 1],
      [4, 1],
      [-4, 0],
      [5, -1],
    ] as [tr: number, ti: number][],
    make(tr: number, ti: number) {
      const a = -(tr + ti);
      const b = tr * ti + 2;
      const v = tr ** 3 - 3 * tr;
      return {
        branch: tr > 0 ? "두 실근의 합이 양수" : "두 실근의 합이 음수",
        slots: [poly([1, a, b, a, 1])],
        answer: `$${v}$`,
        steps: [
          `$x=0$은 근이 아니므로 양변을 $x^2$으로 나누면 $x^2+\\dfrac{1}{x^2}${tm(a, "\\left(x+\\dfrac{1}{x}\\right)")}${sgn(b)}=0$이다.`,
          `$x+\\dfrac{1}{x}=t$로 놓으면 $t^2-2${tm(a, "t")}${sgn(b)}=0$, 곧 $${linear([tr, ti], "t")}=0$이므로 $t=${tr}$ 또는 $t=${ti}$이다.`,
          `$t=${ti}$일 때 $${poly([1, -ti, 1])}=0$의 판별식은 $${discT(1, -ti, 1)}$로 음수이므로 허근만 나온다.`,
          `$t=${tr}$일 때 $${poly([1, -tr, 1])}=0$의 판별식은 $${discT(1, -tr, 1)}$로 양수이므로 실근은 이 이차방정식의 서로 다른 두 근뿐이다. 두 실근을 $\\alpha$, $\\beta$라 하면 $\\alpha+\\beta=${tr}$, $\\alpha\\beta=1$이다.`,
          `따라서 $\\alpha^3+\\beta^3=(\\alpha+\\beta)^3-3\\alpha\\beta(\\alpha+\\beta)=${tr ** 3}${sgn(-3 * tr)}=${v}$이다.`,
        ],
      };
    },
    check([s]) {
      const all = rootsOf(sideOf(`${s}=0`));
      const rs = distinct(reals(all));
      need(rs.length === 2, "실근이 둘이 아닙니다.");
      return res(reduce(sumOf(rs.map((z) => mul(mul(z, z), z)))), [reduce(sumOf(rs))]);
    },
  }),
  spec({
    key: "sum-of-constants-giving-real-double-root-of-four-factor-product",
    format: "단답형",
    difficulty: "심화상",
    title: "네 일차식의 곱이 상수와 같은 방정식이 실수인 중근을 가지는 상수의 합",
    ability: "reasoning",
    plan: "짝을 지어 공통부분을 치환하고, 실수인 중근이 생기는 두 경우 — 치환한 값이 되돌린 이차방정식의 판별식을 $0$으로 만드는 경우와 치환한 이차방정식이 중근을 가지는 경우 — 를 나누어 상수를 구한다.",
    why: "중근이 생기는 길이 둘이라는 것을 찾아 빠짐없이 나누어야 하고, 치환한 이차방정식이 중근을 가질 때 그 값에서 실근이 나오는지도 확인해야 한다.",
    concepts: [1, 2],
    pre: [PRE.fourFactors, PRE.disc, PRE.factor],
    prompt: `방정식 $@=k$가 실수인 중근을 가지도록 하는 모든 실수 $k$의 값의 합을 구하시오.`,
    args: [
      [[-1, -2, -3, -4]],
      [[0, 2, 4, 6]],
      [[1, 2, 5, 6]],
      [[0, 1, 3, 4]],
      [[0, -2, 1, 3]],
    ] as [u: number[]][],
    make(u: number[]) {
      const order = [...u].sort((a, b) => a - b);
      const w = pairing(order);
      const { s, P, Q, inner, h } = w;
      const k1 = (h + P) * (h + Q);
      const k2 = -((P - Q) ** 2) / 4;
      const t0 = -(P + Q) / 2;
      need(t0 > h, "치환한 이차방정식의 중근에서 실근이 나오지 않습니다.");
      const v = k1 + k2;
      return {
        branch: Number.isInteger(h) ? "경곗값이 정수" : "경곗값이 분수",
        slots: [u.map((x) => lin(-x)).join("")],
        answer: fracAnswer(v),
        steps: [
          `${w.pairText} 주어진 방정식은 $${w.prod}=k$, 곧 $t^2${tm(P + Q, "t")}${sgn(P * Q)}-k=0$이다.`,
          `$${inner}-t=0$의 판별식은 $${s * s}+4t$이므로 $t=${fx(h)}$이면 실수인 중근 $x=${fx(-s / 2)}$이 나온다. 또 $t$에 대한 이차방정식이 $${fx(h)}$보다 큰 중근을 가지면, 그 값에서 되돌린 서로 다른 두 실근이 각각 중근이 된다.`,
          `$t=${fx(h)}$가 근일 때 $k=\\left(${fx(h)}${sgnF(P)}\\right)\\left(${fx(h)}${sgnF(Q)}\\right)=${fx(k1)}$이다.`,
          `$t$에 대한 이차방정식이 중근을 가질 때 판별식 $${discK(P, Q)}=0$에서 $k=${fx(k2)}$이고, 그 중근 $t=${fx(t0)}$은 $${fx(h)}$보다 크다.`,
          `$t$의 값이 다르면 되돌린 근도 다르므로, 실수인 중근이 생기는 것은 이 두 경우뿐이다. 따라서 구하는 합은 $${fx(k1)}${k2 < 0 ? "" : "+"}${fx(k2)}=${fx(v)}$이다.`,
        ],
      };
    },
    check([lhs]) {
      const cs = coefsOf(sideOf(`${lhs}=0`));
      // 실수인 중근 x0에서는 식의 값이 k이고 기울기가 0이다.
      const d = cs.slice(0, -1).map((c, i) => c * (cs.length - 1 - i));
      const ks: number[] = [];
      for (const [x0, y0] of numericRoots(d)) {
        if (Math.abs(y0) > 1e-6) continue;
        const k = at(cs, x0);
        if (!ks.some((u) => Math.abs(u - k) < 1e-6)) ks.push(k);
      }
      const exact = ks.map(ratio);
      return res(reduce(sumOf(exact)), exact);
    },
  }),
  spec({
    key: "least-integer-for-four-distinct-real-roots-of-biquadratic",
    format: "서술형",
    difficulty: "심화상",
    title: "x²을 한 문자로 놓은 사차방정식이 서로 다른 네 실근을 가지는 정수의 최솟값",
    ability: "problem_solving",
    plan: "$x^2=t$로 놓아 $t$에 대한 이차방정식이 서로 다른 두 양수인 근을 가질 조건으로 바꾸고, 판별식 · 두 근의 합 · 두 근의 곱의 조건을 함께 만족하는 범위를 구한다.",
    why: "서로 다른 네 실근을 $t$의 조건으로 옮겨야 하고, 세 조건을 모두 세워 공통 범위를 구해야 한다. $t=0$이 근이면 $x=0$ 하나만 나온다는 것도 가려야 한다.",
    concepts: [1, 2],
    pre: [PRE.evenQuartic, PRE.disc, PRE.vieta],
    prompt: `사차방정식 $x^4@+k@=0$이 서로 다른 네 실근을 가지도록 하는 정수 $k$의 최솟값을 구하고, 그 과정을 서술하시오.`,
    args: [
      [-1, 5],
      [2, 4],
      [-3, -1],
      [5, 7],
      [-5, 1],
    ] as [h: number, c: number][],
    make(h: number, c: number) {
      // (k+h)²-(k+c) = k²+(2h-1)k+h²-c 의 두 근
      const B = 2 * h - 1;
      const C = h * h - c;
      const D = B * B - 4 * C;
      const r = Math.sqrt(D);
      need(Number.isInteger(r), "판별식 조건이 인수분해되지 않습니다.");
      const [lo, hi] = [(-B - r) / 2, (-B + r) / 2];
      const low = Math.max(-h, -c);
      need(hi >= low && lo <= low, "범위가 예상과 다릅니다.");
      const v = hi + 1;
      const kh = h ? `(k${sgn(h)})` : "k";
      const term = h ? `-2(k${sgn(h)})x^2` : `-2kx^2`;
      return {
        branch: h > 0 ? "x²의 계수의 상수가 양수" : "x²의 계수의 상수가 음수",
        slots: [term, sgn(c)],
        answer: `$${v}$`,
        steps: [
          [
            `$x^2=t$로 놓으면 $t^2-2${kh}t+k${sgn(c)}=0$이다. $x^2=t$는 $t>0$일 때 서로 다른 두 실근, $t=0$일 때 $x=0$ 하나, $t<0$일 때 실근이 없으므로, 이 이차방정식이 서로 다른 두 양수인 근을 가져야 한다.`,
            `$x^2=t$로 놓았으나 $t$가 양수이어야 한다는 조건을 밝히지 못했다.`,
            `두 양수인 근을 $p$, $q$로 놓고 네 실근이 $\\pm\\sqrt{p}$, $\\pm\\sqrt{q}$임을 써도 된다.`,
            `$t$가 서로 다른 두 실근을 가지기만 하면 된다고 보았다.`,
          ],
          [
            `판별식을 $D$라 하면 $\\dfrac{D}{4}=${kh}^2-(k${sgn(c)})=${poly([1, B, C], "k")}=${linear([lo, hi], "k")}$이다. $k$에 대한 이차함수 $y=${linear([lo, hi], "k")}$의 그래프는 아래로 볼록하고 $k$축과 $k=${lo}$, $k=${hi}$에서 만나므로, $\\dfrac{D}{4}>0$인 것은 $k<${lo}$ 또는 $k>${hi}$일 때이다.`,
            `판별식의 조건을 세웠으나 $k$의 범위를 바르게 구하지 못했다.`,
            `$k$의 값 몇 개를 넣어 $\\dfrac{D}{4}$의 부호를 확인하며 그래프의 모양으로 범위를 정해도 된다.`,
            `$\\dfrac{D}{4}\\ge 0$으로 세워 경곗값까지 넣었다.`,
          ],
          [
            `두 근의 합 $2${kh}>0$에서 $k>${-h}$이고, 두 근의 곱 $k${sgn(c)}>0$에서 $k>${-c}$이다.`,
            `두 근의 합과 곱의 조건 가운데 하나만 세웠다.`,
            `두 근이 모두 양수이려면 대칭축이 양수이고 $t=0$에서의 값이 양수이어야 한다는 것으로 세워도 된다.`,
            `두 근의 곱의 조건을 $k${sgn(c)}\\ge 0$으로 세웠다.`,
          ],
          `세 조건을 함께 만족하는 범위는 $k>${hi}$이다.`,
          `따라서 정수 $k$의 최솟값은 $${v}$이다.`,
        ],
      };
    },
    check([term, c]) {
      const f = E(`x^4${term}+k${c}`);
      let best: number | undefined;
      for (let k = 1000; k >= -1000; k--)
        if (distinctReals(coefsOf(put(f, "k", n(k)))).length === 4) best = k;
      need(best !== undefined, "서로 다른 네 실근을 가지는 k가 없습니다.");
      const quad = E(`t^2${term.replace("x^2", "t")}+k${c}`);
      // x²의 계수의 -1/2배와 상수항
      const half = reduce(times(E(term.replace("x^2", "")), rat(q(-1, 2))));
      const last = E(`k${c}`);
      const disc = reduce(plus(mul(half, half), times(last, n(-1))));
      const k = E("k");
      return res(
        n(best!),
        [quad],
        [disc],
        [reduce(plus(k, times(half, n(-1)))), reduce(plus(k, times(last, n(-1))))],
      );
    },
  }),
  spec({
    key: "coefficients-of-symmetric-quartic-from-real-and-imaginary-roots",
    format: "서술형",
    difficulty: "심화상",
    title: "한 실근과 한 허근이 주어진 계수가 대칭인 사차방정식의 계수",
    ability: "understanding",
    plan: "양변을 $x^2$으로 나누어 $x+\\dfrac{1}{x}$로 치환한 이차방정식을 세우고, 두 근에서 $x+\\dfrac{1}{x}$의 값을 구해 그 이차방정식의 두 근으로 삼아 계수를 비교한다.",
    why: "계수가 대칭인 꼴에서 치환한 이차방정식을 세워야 하고, 허근의 역수가 그 켤레복소수임을 밝혀 $x+\\dfrac{1}{x}$의 값을 실수로 구해야 한다.",
    concepts: [4],
    pre: [PRE.symmetricQuartic, PRE.conjPair, PRE.vieta],
    idle: conjIdle(3),
    prompt: `사차방정식 $@x^4+ax^3+bx^2+ax+@=0$의 두 근이 $@$, $@$일 때, 실수 $a$, $b$의 값을 구하고, 그 과정을 서술하시오.`,
    args: [
      [2, 1],
      [-2, 0],
      [3, -1],
      [-3, 1],
      [4, 0],
    ] as [r: number, ti: number][],
    make(r: number, ti: number) {
      const L = Math.abs(r);
      const Ltr = Math.sign(r) * (r * r + 1);
      const a = -(Ltr + L * ti);
      const b = 2 * L + Ltr * ti;
      const z = quadRoots(1, -ti, 1);
      const alpha = z.list[0];
      const bar = z.list[1];
      const tr = Ltr / L;
      const inv = `\\dfrac{1}{${r}}`;
      return {
        branch: r > 0 ? "실근이 양수" : "실근이 음수",
        slots: [L, L, r, alpha],
        answer: `$a=${a}$, $b=${b}$`,
        steps: [
          [
            `$x=0$은 근이 아니므로 양변을 $x^2$으로 나누면 $${L}\\left(x^2+\\dfrac{1}{x^2}\\right)+a\\left(x+\\dfrac{1}{x}\\right)+b=0$이다. $x+\\dfrac{1}{x}=t$로 놓으면 $${L}t^2+at+b-${2 * L}=0$이다.`,
            `$x^2$으로 나누었으나 $x+\\dfrac{1}{x}$로 나타내지 못했다.`,
            `두 근을 직접 대입하여 $a$, $b$에 대한 식을 세워도 된다.`,
            `$x^2+\\dfrac{1}{x^2}$을 $t^2$으로 바꾸어 $${2 * L}$을 빼지 않았다.`,
          ],
          [
            `$x=${r}$에서 $t=${r}${r > 0 ? `+${inv}` : `-\\dfrac{1}{${-r}}`}=${fx(tr)}$이다.`,
            `실근에서 $t$의 값을 구했으나 계산이 틀렸다.`,
            `$x=${r}$을 직접 대입한 식을 함께 써도 된다.`,
            `$\\dfrac{1}{x}$을 빠뜨려 $t=${r}$로 했다.`,
          ],
          [
            `$${alpha}$와 그 켤레복소수 $${bar}$의 곱이 $1$이므로 이 근의 역수는 $${bar}$이고, 이 근에서 $t=${alpha}${bar.startsWith("-") ? "" : "+"}${bar}=${ti}$이다.`,
            `허근에서 $t$의 값을 구했으나 역수를 바르게 구하지 못했다.`,
            `$${poly([1, -ti, 1])}=0$의 한 근임을 보이고 양변을 $x$로 나누어도 된다.`,
            `역수를 구하지 않고 $t$를 허수로 두었다.`,
          ],
          [
            `$t$에 대한 이차방정식의 두 근이 $${fx(tr)}$, $${ti}$이므로 $${L}t^2+at+b-${2 * L}=${L}\\left(t${sgnF(-tr)}\\right)${ti ? `(t${sgn(-ti)})` : "t"}$이고, 계수를 비교하면 $a=${a}$, $b-${2 * L}=${Ltr * ti}$이다.`,
            `두 근으로 $t$에 대한 이차식을 세웠으나 $a$, $b$ 가운데 하나만 바르게 구했다.`,
            `이차방정식의 근과 계수의 관계에서 두 근의 합과 곱으로 $a$, $b$를 구해도 된다.`,
            `$t$에 대한 이차식의 최고차항의 계수 $${L}$을 빠뜨리고 계수를 비교했다.`,
          ],
          `따라서 $a=${a}$, $b=${b}$이다.`,
        ],
      };
    },
    check([L, L2, r, z]) {
      need(String(L) === String(L2), "양 끝 계수가 다릅니다.");
      const f = E(`${L}x^4+ax^3+bx^2+ax+${L}`);
      const alpha = E(z);
      const e = put(f, "x", alpha);
      // 허수부분에는 무리수가 섞일 수 있어 실수부분과 실근의 식으로 풀고, 허근은 뒤에서 근인지 확인한다.
      const [a, b] = solve([put(f, "x", E(String(r))), re(e)], ["a", "b"]);
      const g = put(put(f, "a", rat(a)), "b", rat(b));
      const roots = rootsOf(g);
      need(roots.some((w) => same(w, alpha)), "주어진 허근이 근이 아닙니다.");
      const rr = E(String(r));
      const inv = roots.find((w) => same(reduce(mul(w, rr)), n(1)));
      need(!!inv, "실근의 역수가 근이 아닙니다.");
      const bar = roots.find((w) => same(reduce(mul(w, alpha)), n(1)));
      need(!!bar, "허근의 역수가 근이 아닙니다.");
      return res(
        `$a=${write(rat(a))}$, $b=${write(rat(b))}$`,
        [E(`${L}t^2+at+b-${2 * Number(L)}`)],
        [reduce(sumOf([rr, inv!]))],
        [bar!],
        [eq("a", rat(a))],
      );
    },
  }),
];

/**
 * 네 일차식의 곱의 근을 합이 같은 두 짝으로 나누어, 서로 다른 네 실근이 되는 k의 아래 끝과 위 끝을 낸다.
 * 짝을 지을 수 없으면 던진다.
 */
function bounds(f: Sum): Sum[] {
  const rs = rootsOf(f).map((z) => {
    const v = val(reduce(z));
    return Number(v.n) / Number(v.d);
  });
  need(rs.length === 4, "네 근이 아닙니다.");
  const splits = [
    [0, 1, 2, 3],
    [0, 2, 1, 3],
    [0, 3, 1, 2],
  ].filter(([a, b, c, d]) => rs[a] + rs[b] === rs[c] + rs[d]);
  need(splits.length > 0, "합이 같은 두 짝으로 나눌 수 없습니다.");
  const [a, b, c, d] = splits[0];
  const s = -(rs[a] + rs[b]);
  const [P, Q] = [rs[a] * rs[b], rs[c] * rs[d]];
  const h = -(s * s) / 4;
  return [ratio(-((P - Q) ** 2) / 4), ratio((h + P) * (h + Q))];
}
/** 음수면 괄호를 씌운 수 */
const wrapNum = (v: number) => (v < 0 ? `(${v})` : `${v}`);
/** 분수까지 부호를 붙여 이어 쓰는 수 */
const sgnF = (v: number) => (v < 0 ? `-${fx(-v)}` : v ? `+${fx(v)}` : "");
/** t에 대한 이차방정식 t²+(P+Q)t+PQ-k=0의 판별식 */
const discK = (P: number, Q: number) =>
  `${wrapNum(P + Q)}^2${P * Q ? `-4(${P * Q}-k)` : "+4k"}=${(P - Q) ** 2}+4k`;
/** 네 짝의 상수가 0 이상이어야 한다고 본 잘못된 셈: t>0인 서로 다른 두 근 */
function PQzero(P: number, Q: number) {
  let c = 0;
  for (let k = -3000; k <= 3000; k++) {
    const B = P + Q;
    const C = P * Q - k;
    if (B * B - 4 * C > 0 && -B > 0 && C > 0) c++;
  }
  return c;
}
