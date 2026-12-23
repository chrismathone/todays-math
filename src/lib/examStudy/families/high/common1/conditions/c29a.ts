/**
 * HC10229 제한된 범위에서 항상 성립하는 이차부등식 — 기본.
 *
 * 범위에서 항상 성립하려면 그 범위에서의 최솟값(또는 최댓값)이 조건을 만족시켜야 한다. 이차함수의 최대 · 최소는
 * 축이 범위 안에 있는지, 범위의 어느 끝이 축에서 더 먼지로 정한다. 범위의 끝이 답을 바꾸지 않는 문항은 두지 않는다.
 */
import { E, eq, put, rat, res, type Sum } from "../../check";
import { spec, type HighSpec } from "../../spec";
import {
  Qn,
  atK,
  highEnd,
  intAbove,
  intBelow,
  integersIn,
  kOnSpan,
  lowEnd,
  regionText,
  spanN,
  tri,
  vertex,
} from "./check";
import { MEET_LINE, SOLVE_QUAD } from "./c28a";
import { ALL_REAL, H_MINMAX, at, countBetween, kc, lead, quadK, quadN, side, spanT, vtxK, vtxN } from "./c29kit";
import { P, after, ft, pick, sqT } from "./kit";

/** 검산: 문자 k 를 0 으로 둔 x 의 이차식의 축 */
export const axisOf = (f: Sum) => {
  const [A, B, C] = tri(f);
  return vertex([atK(A, Qn(0)), atK(B, Qn(0)), atK(C, Qn(0))])[0];
};
/** 검산: 이차식에 x 의 값을 넣은 값(k 는 0) */
export const valAt = (f: Sum, x: number) => {
  const [A, B, C] = tri(f);
  const z = Qn(0);
  return atK(A, z).mul(Qn(x * x)).add(atK(B, z).mul(Qn(x))).add(atK(C, z));
};
/** 검산: 범위의 끝에서의 값(문자가 있으면 문자를 남긴 식)을 `f(끝)=값`으로 */
export const endFacts = (f: Sum, ends: readonly string[], name = "f") =>
  ends.map((e) => eq(`${name}(${e})`, put(f, "x", E(e))));
/** 저작: 양 끝의 거리와 값을 견주는 문장 */
function compare(name: string, lo: number, hi: number, h: number, vLo: string, vHi: string, far: number, what: string) {
  return `양 끝에서의 값은 $${name}(${lo})=${vLo}$, $${name}(${hi})=${vHi}$이다. 축에서 $x=${lo}$까지의 거리는 $${ft(h - lo)}$, $x=${hi}$까지의 거리는 $${ft(hi - h)}$이므로 ${what}은 축에서 더 먼 $x=${far}$에서의 값 $${name}(${far})=${far === lo ? vLo : vHi}$이다.`;
}

export const c29a: readonly HighSpec[] = [
  spec({
    key: "half-line-constant-minimum",
    format: "객관식",
    difficulty: "기본",
    title: "한쪽으로 끝없는 범위에서 항상 성립하는 이차부등식의 상수항 k의 최솟값",
    ability: "calculation",
    plan: "축이 범위 밖에 있으면 범위의 끝에서 최솟값이 생기므로 끝에서의 값이 0 이상일 조건을 세운다.",
    why: "축과 범위의 끝을 견주어 최솟값이 생기는 자리 하나를 정하면 된다.",
    concepts: [1],
    pre: [H_MINMAX, ALL_REAL],
    prompt: [
      "$x\\ge @$인 모든 실수 $x$에 대하여 이차부등식 $@\\ge 0$이 성립하도록 하는 실수 $k$의 최솟값은?",
      "$x>@$인 모든 실수 $x$에 대하여 이차부등식 $@>0$이 성립하도록 하는 실수 $k$의 최솟값은?",
      "$x\\le @$인 모든 실수 $x$에 대하여 이차부등식 $@\\ge 0$이 성립하도록 하는 실수 $k$의 최솟값은?",
      "$x<@$인 모든 실수 $x$에 대하여 이차부등식 $@>0$이 성립하도록 하는 실수 $k$의 최솟값은?",
    ],
    args: [
      [2, -1, 2, -12, 0],
      [0, 1, 1, 4, 1],
      [3, 1, 1, -12, 2],
      [0, -1, 1, 6, 3],
      [1, -2, 1, 6, 4],
    ] as [form: number, p: number, a: number, b: number, under: number][],
    make(form: number, p: number, a: number, b: number, under: number) {
      const right = form < 2;
      const open = form % 2 === 1;
      const h = -b / (2 * a);
      if (right ? h >= p : h <= p) throw Error("축이 범위 안에 있습니다.");
      const fp = at(a, b, 0, p);
      const v = -fp;
      const span = spanT(right ? p : null, !open, right ? null : p, !open);
      const next = right ? p + 1 : p - 1;
      return {
        branch: open ? "열린 끝, 등호 없음" : "닫힌 끝, 등호 포함",
        form,
        slots: [p, quadK(a, b)],
        answer: `$${v}$`,
        steps: [
          `$f(x)=${quadK(a, b)}$라 하면 $f(x)=${vtxK(a, h, -a * h * h)}$이므로 그래프의 축은 직선 $x=${ft(h)}$이다. 범위 $${span}$는 축의 ${side(right)}에 있으므로, 이 범위에서 $x$가 $${p}$에서 멀어질수록 $f(x)$의 값이 커진다.`,
          open
            ? `따라서 $${span}$인 모든 $x$에서 $f(x)>f(${p})$이므로 $f(${p})\\ge 0$이면 부등식이 성립한다. $f(${p})<0$이면 $x=${p}$에 가까운 범위의 $x$에서 $f(x)<0$이 되어 성립하지 않는다. 끝 $x=${p}$${after(p, "은는")} 범위에 들지 않으므로 $f(${p})=0$이어도 된다.`
            : `따라서 이 범위에서 $f(x)$의 최솟값은 $f(${p})$이고, 부등식이 성립하려면 $f(${p})\\ge 0$이어야 한다.`,
          `$f(${p})=${kc(fp)}\\ge 0$에서 $k\\ge ${v}$이므로 $k$의 최솟값은 $${v}$이다.`,
        ],
        wrong: pick(
          v,
          [
            [a * h * h, `축이 범위 밖에 있는데도 꼭짓점에서의 값을 최솟값으로 보아 $k\\ge ${ft(a * h * h)}$로 구했다.`],
            [-(a * p * p - b * p), `$f(${p})$${after(p, "을를")} 계산할 때 일차항의 부호를 바꾸어 넣었다.`],
            [fp, `$f(${p})\\ge 0$을 $k$에 대하여 풀 때 상수항을 옮기면서 부호를 바꾸지 않았다.`],
            [-a * (p - h) * (p - h), `완전제곱식으로 고칠 때 빼야 할 상수를 빠뜨려 $f(x)=${lead(a)}${sqT(h)}+k$로 보고 $f(${p})$${after(p, "을를")} 구했다.`],
            [a === 1 ? NaN : -(p * p + b * p), `$f(${p})$${after(p, "을를")} 계산할 때 $x^2$의 계수 $${a}$를 곱하지 않았다.`],
            [open ? -at(a, b, 0, next) : NaN, `끝 $x=${p}$${after(p)} 범위에 들지 않으므로 그다음 정수 $x=${next}$에서의 값이 $0$ 이상이 되도록 했다.`],
            [open ? v + 1 : NaN, `부등호에 등호가 없으므로 $f(${p})>0$이어야 한다고 보고, $k>${v}$에서 가장 작은 정수를 골랐다.`],
          ],
          under,
        ),
      };
    },
    check([p, f], form) {
      const right = form < 2;
      const open = form % 2 === 1;
      const g = E(f);
      const span = spanN(right ? p : null, !open, right ? null : p, !open);
      const end = lowEnd(kOnSpan(g, open ? ">" : "\\ge", span, "all", true));
      return res(rat(end.v), [eq("x", axisOf(g)), ...endFacts(g, [p])]);
    },
  }),
  spec({
    key: "closed-range-bound-by-constant",
    format: "객관식",
    difficulty: "기본",
    title: "닫힌 범위에서 이차식의 값이 항상 k보다 작거나 큰 k의 최솟값 또는 최댓값",
    ability: "calculation",
    plan: "축이 범위 안에 있을 때 최댓값(또는 최솟값)은 축에서 더 먼 끝에서 생기므로 양 끝의 값을 견준다.",
    why: "양 끝 가운데 축에서 먼 쪽을 골라 그 값과 k를 견주면 된다.",
    concepts: [1],
    pre: [H_MINMAX],
    prompt: [
      "$@\\le x\\le @$인 모든 실수 $x$에 대하여 부등식 $@\\le k$가 성립하도록 하는 실수 $k$의 최솟값은?",
      "$@\\le x\\le @$인 모든 실수 $x$에 대하여 부등식 $@<k$가 성립하도록 하는 정수 $k$의 최솟값은?",
      "$@\\le x\\le @$인 모든 실수 $x$에 대하여 부등식 $@\\ge k$가 성립하도록 하는 실수 $k$의 최댓값은?",
      "$@\\le x\\le @$인 모든 실수 $x$에 대하여 부등식 $@>k$가 성립하도록 하는 정수 $k$의 최댓값은?",
    ],
    args: [
      [0, -1, 4, 1, -2, -3, 2],
      [1, -2, 3, 1, 2, 1, 4],
      [2, 1, 5, -1, 4, 2, 1],
      [3, -3, 4, -1, -2, -3, 0],
      [0, -2, 3, 1, 1, -3, 3],
    ] as [form: number, lo: number, hi: number, a: number, b: number, c: number, under: number][],
    make(form: number, lo: number, hi: number, a: number, b: number, c: number, under: number) {
      const up = form < 2;
      const strict = form % 2 === 1;
      if (up !== a > 0) throw Error("볼록한 방향이 발문과 맞지 않습니다.");
      const h = -b / (2 * a);
      if (!(h > lo && h < hi)) throw Error("축이 범위 밖입니다.");
      const [dl, dh] = [h - lo, hi - h];
      if (dl === dh) throw Error("두 끝이 축에서 같은 거리입니다.");
      const [far, near] = dl > dh ? [lo, hi] : [hi, lo];
      const [fFar, fNear, top] = [at(a, b, c, far), at(a, b, c, near), at(a, b, c, h)];
      // 등호가 없으면 정수를 묻는다: 아래로 볼록이면 최댓값보다 큰 정수, 위로 볼록이면 최솟값보다 작은 정수.
      // 등호가 있으면 실수의 끝값 그대로.
      const adj = (w: number) => (!strict ? w : up ? Math.floor(w) + 1 : Math.ceil(w) - 1);
      const ans = adj(fFar);
      const fT = quadN([a, b, c]);
      const what = up ? "최댓값" : "최솟값";
      const r = up ? (strict ? "<" : "\\le ") : strict ? ">" : "\\ge ";
      return {
        branch: up ? "아래로 볼록, 최댓값과 비교" : "위로 볼록, 최솟값과 비교",
        form,
        slots: [lo, hi, fT],
        answer: `$${ans}$`,
        steps: [
          `$f(x)=${fT}$라 하면 $f(x)=${vtxN(a, h, top)}$이므로 그래프는 ${up ? "아래로" : "위로"} 볼록하고 축은 직선 $x=${ft(h)}$이다. 축이 범위 안에 있고, $x$가 축에서 멀어질수록 $f(x)$의 값이 ${up ? "커지므로" : "작아지므로"} 이 범위에서 $f(x)$의 ${what}은 양 끝 가운데 축에서 더 먼 쪽에서 생긴다.`,
          compare("f", lo, hi, h, `${at(a, b, c, lo)}`, `${at(a, b, c, hi)}`, far, what),
          `범위의 모든 $x$에 대하여 $f(x)${r}k$이려면 $${fFar}${r}k$이어야 한다. 따라서 ${strict ? "정수 " : ""}$k$의 ${up ? "최솟값" : "최댓값"}은 $${ans}$이다.`,
        ],
        wrong: pick(
          ans,
          [
            [adj(fNear), `축에 더 가까운 끝 $x=${near}$에서의 값 $${fNear}$을 ${what}으로 보았다.`],
            [adj(top), `꼭짓점에서의 값 $${ft(top)}$을 ${what}으로 보았다.`],
            [strict ? fFar : NaN, `등호가 없는데도 $k=${fFar}$일 때 부등식이 성립한다고 보았다.`],
            [adj(at(a, -b, c, far)), `$f(${far})$${after(far, "을를")} 계산할 때 일차항의 부호를 바꾸어 넣었다.`],
            [adj(at(a, b, -c, far)), `$f(${far})$${after(far, "을를")} 계산할 때 상수항의 부호를 바꾸어 넣었다.`],
            [adj(at(-a, b, c, far)), `$f(${far})$${after(far, "을를")} 계산할 때 이차항의 부호를 바꾸어 넣었다.`],
          ],
          under,
        ),
      };
    },
    check([lo, hi, f], form) {
      const up = form < 2;
      const strict = form % 2 === 1;
      // f(x) rel k 를 f(x)-k rel 0 으로 읽는다.
      const g = E(`${f}-k`);
      const ps = kOnSpan(g, up ? (strict ? "<" : "\\le") : strict ? ">" : "\\ge", spanN(lo, true, hi, true), "all", false);
      const end = up ? lowEnd(ps) : highEnd(ps);
      const v = !strict ? rat(end.v) : up ? intAbove(end) : intBelow(end);
      return res(v, [eq("x", axisOf(E(f))), ...endFacts(E(f), [lo, hi])]);
    },
  }),
  spec({
    key: "linear-coefficient-endpoints-integer-count",
    format: "단답형",
    difficulty: "기본",
    title: "닫힌 범위에서 항상 0 이하인 이차식의 일차항의 계수 k가 되는 정수의 개수",
    ability: "calculation",
    plan: "아래로 볼록한 그래프는 닫힌 범위의 양 끝 가운데 한 곳에서 최댓값을 가지므로 두 끝의 값이 모두 조건을 만족시키면 된다.",
    why: "양 끝에서의 일차부등식 둘을 함께 풀면 된다.",
    concepts: [1],
    pre: [H_MINMAX, SOLVE_QUAD],
    prompt: [
      "$@\\le x\\le @$인 모든 실수 $x$에 대하여 이차부등식 $@\\le 0$이 성립하도록 하는 정수 $k$의 개수를 구하시오.",
      "$@\\le x\\le @$인 모든 실수 $x$에 대하여 이차부등식 $@<0$이 성립하도록 하는 정수 $k$의 개수를 구하시오.",
    ],
    args: [
      [0, -1, 2, 1, -6],
      [1, -2, 1, 1, -8],
      [0, -3, 2, 1, -12],
      [1, -1, 3, 2, -14],
      [0, -3, 1, 1, -4],
    ] as [form: number, lo: number, hi: number, a: number, c: number][],
    make(form: number, lo: number, hi: number, a: number, c: number) {
      const strict = form === 1;
      if (!(lo < 0 && hi > 0)) throw Error("범위가 0을 품지 않습니다.");
      const f = P.coef([a, 0, c]).plus(P.v("k").times(P.v("x")));
      const fLo = P.v("k").times(lo).plus(a * lo * lo + c);
      const fHi = P.v("k").times(hi).plus(a * hi * hi + c);
      const L = -(a * lo * lo + c) / lo;
      const U = -(a * hi * hi + c) / hi;
      const count = countBetween(L, !strict, U, !strict);
      if (count <= 0) throw Error("정수 k가 없습니다.");
      const r = strict ? "<" : "\\le ";
      const first = Number.isInteger(L) ? (strict ? L + 1 : L) : Math.ceil(L);
      return {
        branch: strict ? "등호 없음" : "등호 포함",
        form,
        slots: [lo, hi, f.tex],
        answer: `$${count}$`,
        steps: [
          `$f(x)=${f.tex}$라 하면 이차항의 계수가 양수이므로 그래프는 아래로 볼록하다. 아래로 볼록한 그래프에서는 $x$가 축에서 멀어질수록 $f(x)$의 값이 커지므로, 닫힌 범위에서 $f(x)$의 최댓값은 양 끝 가운데 한 곳의 값이다. 따라서 $f(${lo})${r}0$, $f(${hi})${r}0$이면 범위의 모든 $x$에서 $f(x)${r}0$이고, 한 끝에서라도 성립하지 않으면 그 끝에서 부등식이 깨진다.`,
          `$f(${lo})=${fLo.tex}${r}0$에서 $k${strict ? ">" : "\\ge "}${ft(L)}$이고, $f(${hi})=${fHi.tex}${r}0$에서 $k${strict ? "<" : "\\le "}${ft(U)}$이다.`,
          L === U
            ? `두 조건을 함께 만족시키는 $k$는 $k=${ft(L)}$뿐이므로 정수 $k$는 $1$개이다.`
            : `따라서 $${ft(L)}${r}k${r}${ft(U)}$이고, 이를 만족시키는 정수 $k$는 ${count === 1 ? `$${first}$ 하나뿐이므로 $1$개` : `$${first}$부터 $${first + count - 1}$까지 $${count}$개`}이다.`,
        ],
      };
    },
    check([lo, hi, f], form) {
      const strict = form === 1;
      const ps = kOnSpan(E(f), strict ? "<" : "\\le", spanN(lo, true, hi, true), "all", true);
      return res(integersIn(ps).length, [rat(ps[0].lo!), rat(ps[0].hi!)]);
    },
  }),
  spec({
    key: "has-solution-closed-range-integer-minimum",
    format: "단답형",
    difficulty: "기본",
    title: "닫힌 범위에 해가 적어도 하나 있는 이차부등식의 상수항 k의 최솟값",
    ability: "understanding",
    plan: "범위 안에 해가 있으려면 그 범위에서의 최댓값이 조건을 만족시키면 되고, 아래로 볼록하면 최댓값은 축에서 더 먼 끝에서 생긴다.",
    why: "«해가 있다»를 최댓값의 조건으로 바꾸고 축에서 먼 끝을 고르면 된다.",
    concepts: [2],
    pre: [H_MINMAX],
    prompt: [
      "이차부등식 $@>0$을 만족시키는 $x$가 $@\\le x\\le @$인 범위에 적어도 하나 있도록 하는 정수 $k$의 최솟값을 구하시오.",
      "이차부등식 $@\\ge 0$을 만족시키는 $x$가 $@\\le x\\le @$인 범위에 적어도 하나 있도록 하는 실수 $k$의 최솟값을 구하시오.",
    ],
    args: [
      [0, -2, 3, 1, -2],
      [1, 1, 5, 1, -4],
      [0, -2, 4, 2, 4],
      [1, -1, 6, 1, -4],
      [0, -3, 2, 1, 3],
    ] as [form: number, lo: number, hi: number, a: number, b: number][],
    make(form: number, lo: number, hi: number, a: number, b: number) {
      const strict = form === 0;
      const h = -b / (2 * a);
      if (!(h > lo && h < hi) || a <= 0) throw Error("축이 범위 안에 있는 아래로 볼록한 식이 아닙니다.");
      const [dl, dh] = [h - lo, hi - h];
      if (dl === dh) throw Error("두 끝이 축에서 같은 거리입니다.");
      const far = dl > dh ? lo : hi;
      const fFar = at(a, b, 0, far);
      const v = -fFar;
      const ans = strict ? v + 1 : v;
      const r = strict ? ">" : "\\ge ";
      return {
        branch: strict ? "등호 없음" : "등호 포함",
        form,
        slots: [quadK(a, b), lo, hi],
        answer: `$${ans}$`,
        steps: [
          `$f(x)=${quadK(a, b)}$라 하면 $f(x)=${vtxK(a, h, -a * h * h)}$이므로 그래프는 아래로 볼록하고 축은 직선 $x=${ft(h)}$이다. 범위 안에 $f(x)${r}0$인 $x$가 있으려면 범위에서의 최댓값이 이 부등식을 만족시키면 된다. 최댓값이 만족시키지 않으면 범위의 모든 $x$에서 $f(x)$는 그보다 작거나 같으므로 해가 없다.`,
          `$x$가 축에서 멀어질수록 $f(x)$의 값이 커지므로 최댓값은 양 끝 가운데 축에서 더 먼 쪽에서 생긴다. ${compare("f", lo, hi, h, kc(at(a, b, 0, lo)), kc(at(a, b, 0, hi)), far, "최댓값")}`,
          `$${kc(fFar)}${r}0$에서 $k${r}${v}$이므로 ${strict ? "정수 " : ""}$k$의 최솟값은 $${ans}$이다.`,
        ],
      };
    },
    check([f, lo, hi], form) {
      const g = E(f);
      const ps = kOnSpan(g, form === 0 ? ">" : "\\ge", spanN(lo, true, hi, true), "some", true);
      return res(form === 0 ? intAbove(lowEnd(ps)) : rat(lowEnd(ps).v), [eq("x", axisOf(g)), ...endFacts(g, [lo, hi])]);
    },
  }),
  spec({
    key: "downward-closed-range-written",
    format: "서술형",
    difficulty: "기본",
    title: "위로 볼록한 이차식이 닫힌 범위에서 항상 0 이상일 상수항 k의 범위",
    ability: "reasoning",
    plan: "위로 볼록한 그래프는 닫힌 범위에서 축에서 더 먼 끝에서 최솟값을 가지므로 그 값이 조건을 만족시키게 한다.",
    why: "최솟값이 생기는 끝을 고르는 까닭과 등호를 밝히면 된다.",
    concepts: [1],
    pre: [H_MINMAX],
    prompt: [
      "$@\\le x\\le @$인 모든 실수 $x$에 대하여 이차부등식 $@\\ge 0$이 성립하도록 하는 실수 $k$의 값의 범위를 구하고, 그 과정을 서술하시오.",
      "$@\\le x\\le @$인 모든 실수 $x$에 대하여 이차부등식 $@>0$이 성립하도록 하는 실수 $k$의 값의 범위를 구하고, 그 과정을 서술하시오.",
    ],
    args: [
      [0, -1, 5, -1, 2],
      [1, -3, 1, -1, -4],
      [0, 0, 5, -2, 4],
      [1, -2, 3, -1, 3],
      [0, -5, -2, -1, -6],
    ] as [form: number, lo: number, hi: number, a: number, b: number][],
    make(form: number, lo: number, hi: number, a: number, b: number) {
      const strict = form === 1;
      const h = -b / (2 * a);
      if (!(h > lo && h < hi) || a >= 0) throw Error("축이 범위 안에 있는 위로 볼록한 식이 아닙니다.");
      const [dl, dh] = [h - lo, hi - h];
      if (dl === dh) throw Error("두 끝이 축에서 같은 거리입니다.");
      const [far, near] = dl > dh ? [lo, hi] : [hi, lo];
      const [fFar, fNear] = [at(a, b, 0, far), at(a, b, 0, near)];
      const v = -fFar;
      const r = strict ? ">" : "\\ge ";
      const ans = `$k${r}${v}$`;
      const fT = quadK(a, b);
      return {
        branch: strict ? "최솟값이 양수" : "최솟값이 0 이상",
        form,
        slots: [lo, hi, fT],
        answer: ans,
        steps: [
          `$f(x)=${fT}$라 하면, 범위의 모든 $x$에서 부등식이 성립하려면 이 범위에서 $f(x)$의 최솟값이 ${strict ? "양수" : "$0$ 이상"}이면 된다.`,
          [
            `$f(x)=${vtxK(a, h, -a * h * h)}$이므로 그래프는 위로 볼록하고 축은 직선 $x=${ft(h)}$이다. 위로 볼록한 그래프에서는 $x$가 축에서 멀어질수록 $f(x)$의 값이 작아지므로, 닫힌 범위에서 $f(x)$의 최솟값은 양 끝 가운데 축에서 더 먼 쪽의 값이다.`,
            "그래프가 위로 볼록함은 밝혔으나 범위에서 최솟값이 생기는 자리를 정하지 못했다.",
            `범위의 양 끝에서의 값이 모두 ${strict ? "양수" : "$0$ 이상"}일 조건을 함께 세워 두 범위의 공통부분을 구해도 된다.`,
            "꼭짓점에서의 값을 이 범위의 최솟값으로 보았다.",
          ],
          [
            compare("f", lo, hi, h, kc(at(a, b, 0, lo)), kc(at(a, b, 0, hi)), far, "최솟값"),
            "양 끝에서의 값은 구했으나 어느 쪽이 더 작은지 견주지 못했다.",
            `$f(${lo})$와 $f(${hi})$의 차의 부호로 크기를 견주어도 된다. 앞에서 두 끝의 조건을 함께 세웠으면 크기를 견주지 않아도 만점이다.`,
            `축에 더 가까운 끝 $x=${near}$에서의 값 $${kc(fNear)}$을 최솟값으로 보았다.`,
          ],
          [
            `최솟값이 ${strict ? "양수" : "$0$ 이상"}이어야 하므로 $${kc(fFar)}${r}0$에서 ${ans}이다.`,
            "최솟값에 대한 부등식은 세웠으나 $k$의 범위를 구하지 못했다.",
            `$k=${v}$이면 $f(${far})=0$이 되므로 이 값을 ${strict ? "빼야" : "넣어야"} 함을 확인하며 정해도 된다.`,
            strict ? `최솟값이 $0$일 때도 성립한다고 보고 $k\\ge ${v}$로 구했다.` : `최솟값이 $0$일 때는 성립하지 않는다고 보고 $k>${v}$로 구했다.`,
          ],
          `따라서 구하는 $k$의 값의 범위는 ${ans}이다.`,
        ],
      };
    },
    check([lo, hi, f], form) {
      const g = E(f);
      const ps = kOnSpan(g, form === 1 ? ">" : "\\ge", spanN(lo, true, hi, true), "all", true);
      return res(regionText(ps), [eq("x", axisOf(g))], endFacts(g, [lo, hi]), [rat(lowEnd(ps).v)]);
    },
  }),
  spec({
    key: "parabola-below-line-on-range-written",
    format: "서술형",
    difficulty: "기본",
    title: "닫힌 범위에서 포물선이 직선보다 아래쪽에 있도록 하는 k의 범위",
    ability: "understanding",
    plan: "두 식의 차를 하나의 이차식으로 놓고, 아래로 볼록하므로 축에서 더 먼 끝에서의 값으로 조건을 세운다.",
    why: "차의 식을 세우고 최댓값이 생기는 끝 하나를 고르면 된다.",
    concepts: [1],
    pre: [H_MINMAX, MEET_LINE],
    prompt: [
      "$@\\le x\\le @$에서 이차함수 $y=@$의 그래프가 직선 $y=@$보다 항상 아래쪽에 있도록 하는 실수 $k$의 값의 범위를 구하고, 그 과정을 서술하시오.",
      "$@\\le x\\le @$에서 이차함수 $y=@$의 그래프가 직선 $y=@$보다 위쪽에 있는 부분이 없도록 하는 실수 $k$의 값의 범위를 구하고, 그 과정을 서술하시오.",
    ],
    args: [
      [0, -1, 4, 1, 0, 2, 1],
      [1, -2, 5, 1, 1, 3, -2],
      [0, -2, 4, 1, 1, -1, 3],
      [1, 0, 4, 1, -5, -2, 1],
      [0, -4, 2, 1, 5, 2, -1],
    ] as [form: number, lo: number, hi: number, a: number, p: number, m: number, n: number][],
    make(form: number, lo: number, hi: number, a: number, p: number, m: number, n: number) {
      const strict = form === 0;
      const b = p - m;
      const h = -b / (2 * a);
      if (!(h > lo && h < hi)) throw Error("축이 범위 밖에 있습니다.");
      const [dl, dh] = [h - lo, hi - h];
      if (dl === dh) throw Error("두 끝이 축에서 같은 거리입니다.");
      const [far, near] = dl > dh ? [lo, hi] : [hi, lo];
      const gv = (x: number) => at(a, b, -n, x);
      const v = -gv(far);
      const r = strict ? "<" : "\\le ";
      const ans = `$k${r}${ft(v)}$`;
      const par = quadK(a, p);
      const line = quadN([m, n]);
      const diff = P.coef([a, b, -n]).plus(P.v("k")).tex;
      return {
        branch: strict ? "항상 아래쪽" : "위쪽에 있는 부분이 없음",
        form,
        slots: [lo, hi, par, line],
        answer: ans,
        steps: [
          [
            `두 그래프의 $y$좌표의 차를 $g(x)=(${par})-(${line})=${diff}$라 하면, $${lo}\\le x\\le ${hi}$인 모든 $x$에 대하여 $g(x)${r}0$이어야 한다.`,
            "두 식의 차는 세웠으나 범위에서 어떤 부등식이 성립해야 하는지 밝히지 못했다.",
            `부등식 $${par}${r}${line}$을 이항하여 바로 세워도 된다.`,
            "직선의 식에서 이차함수의 식을 빼고 부등호의 방향은 그대로 두었다.",
          ],
          `$g(x)=${vtxK(a, h, -a * h * h - n)}$이므로 그래프는 아래로 볼록하고 축은 직선 $x=${ft(h)}$이다. 범위의 모든 $x$에서 $g(x)${r}0$이려면 이 범위에서 $g(x)$의 최댓값이 ${strict ? "음수" : "$0$ 이하"}이면 된다.`,
          [
            `$x$가 축에서 멀어질수록 $g(x)$의 값이 커지므로 최댓값은 양 끝 가운데 축에서 더 먼 쪽에서 생긴다. ${compare("g", lo, hi, h, kc(gv(lo)), kc(gv(hi)), far, "최댓값")}`,
            "양 끝에서의 값은 구했으나 어느 쪽이 더 큰지 견주지 못했다.",
            `양 끝에서의 값이 모두 ${strict ? "음수" : "$0$ 이하"}일 조건을 함께 세워 공통부분을 구해도 된다.`,
            `축에 더 가까운 끝 $x=${near}$에서의 값 $${kc(gv(near))}$을 최댓값으로 보았다.`,
          ],
          [
            `최댓값이 ${strict ? "음수" : "$0$ 이하"}이어야 하므로 $${kc(gv(far))}${r}0$에서 ${ans}이다.`,
            "최댓값에 대한 부등식은 세웠으나 $k$의 범위를 구하지 못했다.",
            `$k=${ft(v)}$이면 $x=${far}$에서 두 그래프가 만나므로 이 값을 ${strict ? "빼야" : "넣어야"} 함을 확인하며 정해도 된다.`,
            strict ? `두 그래프가 만날 때도 아래쪽에 있다고 보고 $k\\le ${ft(v)}$로 구했다.` : `두 그래프가 만날 때는 조건에 맞지 않는다고 보고 $k<${ft(v)}$로 구했다.`,
          ],
          `따라서 구하는 $k$의 값의 범위는 ${ans}이다.`,
        ],
      };
    },
    check([lo, hi, par, line], form) {
      const g = E(`${par}-(${line})`);
      const ps = kOnSpan(g, form === 0 ? "<" : "\\le", spanN(lo, true, hi, true), "all", true);
      return res(regionText(ps), [eq("g(x)", g)], endFacts(g, [lo, hi], "g"), [rat(highEnd(ps).v)]);
    },
  }),
];
