/**
 * HC10215 삼차방정식과 사차방정식(2) — 심화상. 판단이 둘 이상 드는 유형이다.
 *
 * 네 일차식의 곱이 상수와 같은 방정식의 실근의 개수와 중근, 허근이 주어진 공통부분 꼴의 사차방정식,
 * 계수가 대칭인 사차방정식의 실근, x²을 한 문자로 놓은 사차방정식이 서로 다른 네 실근을 가지는 조건,
 * 한 실근과 한 허근이 주어진 계수가 대칭인 사차방정식을 다룬다.
 */
import { E, coef, eq, n, need, plus, put, q, rat, res, solve, times, val, type Sum } from "../../check";
import { spec, type HighSpec } from "../../spec";
import { im, re } from "../equations/check";
import {
  ascending,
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
  sqrtT,
  strictPlaced,
  sumT,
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
            [
              count(lb, ub, true, true),
              Number.isInteger(lb) && Number.isInteger(ub)
                ? `$t$에 대한 이차방정식이 중근을 가지는 $k=${fx(lb)}$와 $t=${fx(h)}$가 근이 되는 $k=${fx(ub)}$를 모두 넣었다.`
                : Number.isInteger(ub)
                  ? `범위의 양 끝을 모두 넣어 $t=${fx(h)}$가 근이 되는 정수 $k=${fx(ub)}$까지 셌다.`
                  : `범위의 양 끝을 모두 넣어 $t$에 대한 이차방정식이 중근을 가지는 정수 $k=${fx(lb)}$까지 셌다.`,
            ],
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
    key: "coefficient-sum-for-odd-count-of-real-roots-of-common-part-quartic-with-imaginary-root",
    format: "객관식",
    difficulty: "심화상",
    title: "한 허근이 주어지고 서로 다른 실근의 개수가 홀수인 공통부분 꼴의 사차방정식의 두 계수의 합",
    ability: "problem_solving",
    plan: "주어진 허근에서 공통부분의 값을 구하고, 다른 값이 실수임을 밝힌 뒤 그 값에서 되돌린 이차방정식의 실근의 개수가 판별식에 따라 $2$, $1$, $0$이라는 것으로 «개수가 홀수»를 판별식이 $0$인 조건으로 옮겨 그 값을 정하고, 치환한 이차방정식의 두 근으로 계수를 구한다.",
    why: "허근을 공통부분의 값으로 바꾸어야 하고, 다른 값이 실수라는 판단, 허근을 주는 쪽은 실근이 없으므로 실근의 개수가 다른 값 하나로 정해진다는 판단, 개수가 홀수인 경우가 판별식이 $0$인 경우뿐이라는 판단이 이어지며, 두 값에서 근과 계수의 관계로 두 계수를 정해야 한다.",
    concepts: [1, 2],
    pre: [PRE.commonPart, PRE.complexMultiply, PRE.disc, PRE.vieta],
    idle: conjIdle(1),
    prompt: `사차방정식 $@=0$의 한 근이 $@$이고 서로 다른 실근의 개수가 홀수일 때, $a+b$의 값은? (단, $a$, $b$는 실수이다.)`,
    args: [
      [2, 1, 4],
      [2, 2, 3],
      [-4, 1, 2],
      [-2, 3, 4],
      [4, 2, 3],
    ] as [p: number, n: number, place: number][],
    make(p: number, nn: number, place: number) {
      const m = -p / 2;
      const ti = -(nn * nn) - (p * p) / 4;
      const tr = -(p * p) / 4;
      const a = -(ti + tr);
      const b = ti * tr;
      const v = a + b;
      const inner = `x^2${tm(p, "x")}`;
      const z = cT(m, nn);
      const sq = cT(m * m - nn * nn, 2 * m * nn);
      const pz = cT(p * m, p * nn);
      // 다른 값을 잘못 정했을 때의 a+b
      const total = (t: number) => -(ti + t) + ti * t;
      // (m+ni)² 의 실수부분을 m²+n² 으로 잘못 본 t 의 값
      const wrongTi = m * m + nn * nn + p * m;
      return {
        branch: p > 0 ? "공통부분의 일차항이 양수" : "공통부분의 일차항이 음수",
        slots: [`(${inner})^2+a(${inner})+b`, z],
        answer: `$${v}$`,
        wrong: strictPlaced(
          v,
          [
            [total(-tr), `판별식 $${p * p}+4s$를 $${p * p}-4s$로 잘못 써서 다른 값을 $${-tr}$로 정했다.`],
            [total(0), "서로 다른 실근의 개수가 홀수이려면 $x=0$이 근이어야 한다고 보아 다른 값을 $0$으로 했다."],
            [ti + tr + b, "$a$를 두 값의 합으로 보아 부호를 바꾸었다."],
            [a - b, "$b$를 구할 때 두 값의 곱의 부호를 바꾸었다."],
            [a, "$b$를 빠뜨리고 $a$만 구했다."],
            [b, "$a$를 빠뜨리고 $b$만 구했다."],
            [
              -(wrongTi + tr) + wrongTi * tr,
              `허근에서 $t$의 값을 구할 때 $(${z})^2$의 실수부분을 $${m * m}+${nn * nn}$으로 계산했다.`,
            ],
            [-2 * ti + ti * ti, `서로 다른 실근의 개수가 홀수이려면 $t$에 대한 이차방정식이 중근 $${ti}$를 가져야 한다고 보았다.`],
            [v + 1, "$a+b$를 $t=1$을 넣은 값 $1+a+b$로 구하고 $1$을 빼지 않았다."],
          ],
          place,
        ),
        steps: [
          `$${inner}=t$로 놓으면 $t^2+at+b=0$이다. 주어진 근 $${z}$에서 $t$의 값은 $(${z})^2${tm(p, `(${z})`)}=${sq}${pz.startsWith("-") ? pz : `+${pz}`}=${ti}$이므로 $t=${ti}$는 이 이차방정식의 한 근이다.`,
          `$t=${ti}$일 때 $${inner}${sgn(-ti)}=0$의 판별식은 $${discT(1, p, -ti)}$로 음수이므로 허근만 나온다. 따라서 실근은 이차방정식의 다른 근에서만 나온다.`,
          `다른 근을 $t=s$라 하면 두 근의 합 $-a$가 실수이고 $${ti}$도 실수이므로 $s$도 실수이다. $${inner}-s=0$의 판별식은 $${p * p}+4s$이고, 이것이 양수이면 서로 다른 두 실근, $0$이면 중근 하나, 음수이면 허근만 나온다. $s=${ti}$이면 실근이 없으므로, 서로 다른 실근의 개수는 $2$, $1$, $0$ 가운데 하나이고 홀수인 것은 $1$뿐이다. 따라서 $${p * p}+4s=0$, 곧 $s=${tr}$이어야 하고, 이때 실근은 $x=${-p / 2}$ 하나이다.`,
          `$t^2+at+b=0$의 두 근이 $${ti}$, $${tr}$이므로 $a=-(${ti}${sgn(tr)})=${a}$, $b=(${ti})\\times (${tr})=${b}$이다.`,
          `따라서 $a+b=${sumT([a, b])}$이다.`,
        ],
      };
    },
    check([s, z]) {
      const f = E(s);
      const alpha = E(z);
      // 주어진 근을 넣으면 a, b 사이의 식이 하나 나온다. b를 a로 나타낸 뒤 a를 하나씩 넣어 본다.
      const e = put(f, "x", alpha);
      const [b0] = solve([re(put(e, "a", n(0)))], ["b"]);
      const [b1] = solve([re(put(e, "a", n(1)))], ["b"]);
      const bOf = (a: number) =>
        reduce(plus(rat(b0), times(plus(rat(b1), times(rat(b0), n(-1))), n(a))));
      let found: number | undefined;
      for (let a = -300; a <= 300; a++) {
        const g = put(put(f, "a", n(a)), "b", bOf(a));
        if (distinctReals(coefsOf(g)).length % 2 !== 1) continue;
        need(found === undefined, "조건을 만족하는 a가 둘 이상입니다.");
        found = a;
      }
      need(found !== undefined, "조건을 만족하는 a가 없습니다.");
      const bv = bOf(found!);
      const g = put(put(f, "a", n(found!)), "b", bv);
      need(rootsOf(g).some((w) => same(w, alpha)), "주어진 수가 근이 아닙니다.");
      return res(reduce(plus(n(found!), bv)), [n(found!), bv]);
    },
  }),
  spec({
    key: "middle-coefficient-for-single-real-root-of-symmetric-quartic",
    format: "단답형",
    difficulty: "심화상",
    title: "서로 다른 실근이 하나뿐인 계수가 대칭인 사차방정식의 가운데 계수",
    ability: "reasoning",
    plan: "$x+\\dfrac{1}{x}=t$로 치환하고, $t$의 값마다 되돌린 이차방정식의 판별식으로 실근의 개수를 정리한 뒤, 서로 다른 실근이 하나뿐인 경우를 $t=2$가 근인 경우와 $t=-2$가 근인 경우로 나누어 다른 근의 자리를 따진다.",
    why: "실근의 개수를 $t$의 범위로 옮겨야 하고, 실근이 하나뿐이려면 $t=\\pm 2$가 근이어야 한다는 것을 찾은 뒤 두 경우를 나누어 다른 근에서 실근이 더 생기는 경우를 버려야 한다.",
    concepts: [4, 2],
    pre: [PRE.symmetricQuartic, PRE.disc, PRE.factor],
    prompt: `사차방정식 $@=0$의 서로 다른 실근이 하나뿐일 때, 실수 $k$의 값을 구하시오.`,
    args: [
      [3, 5],
      [2, 5],
      [3, -7],
      [2, 7],
      [3, -4],
    ] as [c: number, A: number][],
    make(c: number, A: number) {
      // c t² + A t + (k-2c) = 0 에서 t=2 또는 t=-2 가 근이다.
      const kPlus = -2 * A - 2 * c; // t=2 가 근일 때
      const kMinus = 2 * A - 2 * c; // t=-2 가 근일 때
      const otherPlus = -A / c - 2;
      const otherMinus = 2 - A / c;
      const okPlus = Math.abs(otherPlus) < 2 || otherPlus === 2;
      const okMinus = Math.abs(otherMinus) < 2 || otherMinus === -2;
      need(okPlus !== okMinus, "알맞은 경우가 하나가 아닙니다.");
      const v = okPlus ? kPlus : kMinus;
      const look = (other: number, ok: boolean, at: number) =>
        ok
          ? `다른 근은 $t=${fx(other)}$이고 $-2<${fx(other)}<2$이므로 이 값에서는 허근만 나온다. 따라서 서로 다른 실근은 $x=${at / 2}$ 하나뿐이다.`
          : `다른 근은 $t=${fx(other)}$이고 그 절댓값이 $2$보다 크므로 이 값에서 서로 다른 두 실근이 더 나온다. 따라서 이 경우는 버린다.`;
      return {
        branch: okPlus ? "t=2가 근인 경우" : "t=-2가 근인 경우",
        slots: [`${c}x^4${tm(A, "x^3")}+kx^2${tm(A, "x")}+${c}`],
        answer: `$${v}$`,
        steps: [
          `$x=0$은 근이 아니므로 양변을 $x^2$으로 나누면 $${c}\\left(x^2+\\dfrac{1}{x^2}\\right)${tm(A, "\\left(x+\\dfrac{1}{x}\\right)")}+k=0$이고, $x+\\dfrac{1}{x}=t$로 놓으면 $${c}t^2${tm(A, "t")}+k-${2 * c}=0$이다.`,
          `$x+\\dfrac{1}{x}=t$는 $x^2-tx+1=0$이고 그 판별식은 $t^2-4$이다. 실수 $t$에 대하여 $t^2-4>0$인 것은 $t^2>4$, 곧 $t$의 절댓값이 $2$보다 클 때이므로 $t<-2$ 또는 $t>2$이면 서로 다른 두 실근, $t=2$이면 $x=1$(중근), $t=-2$이면 $x=-1$(중근), $-2<t<2$이면 허근이 나오고, $t$가 허수이면 $x$도 허수이다. 또 $t$의 값이 다르면 되돌린 근도 다르다.`,
          `따라서 서로 다른 실근이 하나뿐이려면 $t$에 대한 이차방정식이 $t=2$ 또는 $t=-2$를 근으로 가지고, 다른 근에서는 실근이 더 나오지 않아야 한다.`,
          `$t=2$가 근이면 $${4 * c}${sgn(2 * A)}+k-${2 * c}=0$에서 $k=${kPlus}$이다. 두 근의 합이 $${fx(-A / c)}$이므로 ${look(otherPlus, okPlus, 2)}`,
          `$t=-2$가 근이면 $${4 * c}${sgn(-2 * A)}+k-${2 * c}=0$에서 $k=${kMinus}$이다. 두 근의 합이 $${fx(-A / c)}$이므로 ${look(otherMinus, okMinus, -2)}`,
          `따라서 $k=${v}$이다.`,
        ],
      };
    },
    check([s]) {
      const f = E(String(s));
      let found: number | undefined;
      for (let k = -300; k <= 300; k++) {
        if (distinctReals(coefsOf(put(f, "k", n(k)))).length !== 1) continue;
        need(found === undefined, "조건을 만족하는 k가 둘 이상입니다.");
        found = k;
      }
      need(found !== undefined, "조건을 만족하는 k가 없습니다.");
      const rs = distinct(reals(rootsOf(put(f, "k", n(found!)))));
      return res(n(found!), rs);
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
    key: "integer-count-for-exactly-two-distinct-real-roots-of-biquadratic",
    format: "서술형",
    difficulty: "심화상",
    title: "x²을 한 문자로 놓은 사차방정식의 서로 다른 실근이 두 개가 되는 정수의 개수",
    ability: "problem_solving",
    plan: "$x^2=t$로 놓아 서로 다른 실근이 두 개인 경우를 $t$에 대한 이차방정식이 양수인 근과 음수인 근을 하나씩 가지는 경우와 양수인 중근을 가지는 경우로 나누고, 두 근의 곱이 $0$인 경계와 중근의 부호를 따로 따진다.",
    why: "실근의 개수를 $t$의 근의 부호로 옮겨 경우를 빠짐없이 나누어야 하고, 두 근의 곱의 조건으로 범위를 구한 뒤, 경계에서 $x=0$이 근이 되는 경우와 판별식이 $0$일 때 중근의 부호를 가려 넣고 빼야 한다.",
    concepts: [1, 2],
    pre: [PRE.evenQuartic, PRE.disc, PRE.vieta],
    prompt: `사차방정식 $@=0$의 서로 다른 실근이 두 개가 되도록 하는 정수 $k$의 개수를 구하고, 그 과정을 서술하시오.`,
    args: [
      [9, 1],
      [9, -1],
      [16, 2],
      [25, 1],
      [25, -1],
    ] as [M: number, h: number][],
    make(M: number, h: number) {
      const s = Math.sqrt(M);
      need(Number.isInteger(s) && Math.abs(h) !== s, "경계가 정수가 아니거나 겹칩니다.");
      const k0 = -(h * h + M) / (2 * h);
      need(Number.isInteger(k0), "판별식이 0인 k가 정수가 아닙니다.");
      const t0 = k0 + h;
      const inc = t0 > 0;
      const inside = 2 * s - 1;
      const v = inside + (inc ? 1 : 0);
      for (const w of [v + 2, inc ? v - 1 : v + 1]) need(w !== v, "오류의 결과가 정답과 같습니다.");
      const kh = `(k${sgn(h)})`;
      const term = `-2${kh}x^2`;
      const last = `k^2-${M}`;
      const [up, down] = [2 * (s + h), 2 * (h - s)];
      const edge = (k: number, other: number) =>
        `$k=${k}$이면 $t^2${tm(-other, "t")}=0$에서 $t=0$ 또는 $t=${other}$이므로 ${
          other > 0 ? `$x=0$과 $x=\\pm ${sqrtT(other)}$의 세 실근이 나온다` : `실근은 $x=0$ 하나뿐이다`
        }`;
      return {
        branch: inc ? "판별식이 0인 k를 넣는다" : "판별식이 0인 k를 뺀다",
        slots: [`x^4${term}+${last}`],
        answer: `$${v}$`,
        steps: [
          [
            `$x^2=t$로 놓으면 $t^2-2${kh}t+k^2-${M}=0$이다. $x^2=t$는 $t>0$일 때 서로 다른 두 실근, $t=0$일 때 $x=0$ 하나, $t<0$일 때 실근이 없고, $t$의 값이 다르면 $x$도 다르다. 따라서 서로 다른 실근이 두 개인 것은 이 이차방정식이 양수인 근과 음수인 근을 하나씩 가질 때와 양수인 중근을 가질 때뿐이다.`,
            `실근이 두 개인 경우를 나누었으나 두 경우 가운데 하나만 찾았다.`,
            `$t$에 대한 이차방정식의 두 근을 $\\alpha\\le\\beta$로 놓고 $\\alpha$, $\\beta$의 부호를 모두 나열하여 서로 다른 실근의 개수를 세어도 된다.`,
            `두 근이 모두 양수인 경우도 서로 다른 실근이 두 개라고 보았다.`,
          ],
          [
            `양수인 근과 음수인 근을 하나씩 가지려면 두 근의 곱이 음수이어야 하므로 $k^2-${M}<0$, 곧 $(k+${s})(k-${s})<0$이다. $k$에 대한 이차함수 $y=(k+${s})(k-${s})$의 그래프는 아래로 볼록하고 $k$축과 $k=-${s}$, $k=${s}$에서 만나므로, $y<0$인 범위는 $-${s}<k<${s}$이다. 이때 두 근의 곱이 음수이므로 판별식은 저절로 양수이고, 정수 $k$는 $${inside}$개이다.`,
            `두 근의 곱이 음수인 조건을 세웠으나 $k$의 범위를 바르게 구하지 못했다.`,
            `$k+${s}$와 $k-${s}$의 부호가 서로 다른 경우로 나누어 범위를 구해도 된다.`,
            `$(k+${s})(k-${s})<0$의 해를 $k<-${s}$ 또는 $k>${s}$로 거꾸로 읽었다.`,
          ],
          [
            `두 근의 곱이 $0$인 경계를 따로 본다. ${edge(s, up)}. ${edge(-s, down)}. 따라서 두 경계는 모두 빠진다.`,
            `$k=${s}$, $k=-${s}$ 가운데 한쪽만 따졌다.`,
            `$k=\\pm ${s}$를 처음 방정식에 넣고 좌변을 $x^2$으로 묶어 실근을 직접 세어도 된다.`,
            `$k=\\pm ${s}$일 때도 서로 다른 실근이 두 개라고 보아 넣어 $${v + 2}$개로 했다.`,
          ],
          [
            `중근을 가지려면 판별식을 $D$라 할 때 $\\dfrac{D}{4}=${kh}^2-(k^2-${M})=${poly([2 * h, h * h + M], "k")}=0$이므로 $k=${k0}$이고, 이때 중근은 $t=${k0}${sgn(h)}=${t0}$이다. ${
              inc
                ? `이 중근은 양수이므로 $x=\\pm ${sqrtT(t0)}$의 서로 다른 두 실근이 나와 $k=${k0}$을 넣는다.`
                : `이 중근은 음수이므로 실근이 없어 $k=${k0}$은 뺀다.`
            }`,
            `판별식이 $0$인 $k$를 구했으나 중근의 부호를 따지지 않았다.`,
            `$k=${k0}$을 넣어 $t$에 대한 이차방정식을 $(t${sgn(-t0)})^2=0$ 꼴로 고쳐 중근을 확인해도 된다.`,
            inc
              ? `중근이 양수인데도 $k=${k0}$을 빼서 $${v - 1}$개로 했다.`
              : `중근이 음수인데도 $k=${k0}$을 넣어 $${v + 1}$개로 했다.`,
          ],
          inc
            ? `따라서 구하는 정수 $k$의 개수는 $${inside}+1=${v}$이다.`
            : `따라서 구하는 정수 $k$의 개수는 $${v}$이다.`,
        ],
      };
    },
    check([eqn]) {
      const f = E(String(eqn));
      let count = 0;
      for (let k = -1000; k <= 1000; k++)
        if (distinctReals(coefsOf(put(f, "k", n(k)))).length === 2) count++;
      const mid = coef(f, "x", 2);
      const last = coef(f, "x", 0);
      const quadIn = (v: string) => {
        const T = E(v);
        return reduce(plus(plus(times(T, T), times(mid, T)), last));
      };
      const quad = quadIn("t");
      // 상수항이 0이 되는 k (두 근의 곱이 0인 경계)
      const edges = ascending(reals(rootsOf(put(last, "k", E("x")))));
      need(edges.length === 2, "경계가 둘이 아닙니다.");
      const quadX = quadIn("x");
      const others = edges.map((k) => {
        const ts = reals(rootsOf(put(quadX, "k", k))).filter((t) => !same(t, n(0)));
        need(ts.length === 1, "경계에서 다른 근이 하나가 아닙니다.");
        return ts[0];
      });
      // x²의 계수의 -1/2배 b(k)에 대해 b²-(상수항)=0
      const half = reduce(times(mid, rat(q(-1, 2))));
      const disc = reduce(plus(mul(half, half), times(last, n(-1))));
      const [k0] = solve([disc], ["k"]);
      const t0 = reduce(put(half, "k", rat(k0)));
      return res(n(count), [quad], edges, others, [rat(k0), t0]);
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
