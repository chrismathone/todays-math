/**
 * HC10229 제한된 범위에서 항상 성립하는 이차부등식 — 심화상.
 *
 * 치환한 식의 범위, 절댓값으로 나뉜 식, 두 수를 따로 고르는 조건(«어떤»과 «모든»), 원점을 지나는 직선이 두
 * 포물선 사이에 있는 조건, 이차항과 상수항에 함께 문자가 있는 식을 다룬다. 문항마다 판단이 셋 이상이다.
 */
import { E, eq, need, put, rat, res, val } from "../../check";
import { spec, type HighSpec } from "../../spec";
import {
  atK,
  highEnd,
  intAbove,
  kOnSpan,
  lowEnd,
  Qn,
  qNum,
  qTex,
  regionText,
  spanN,
  spanOn,
  tri,
  valueAt,
  type Piece,
} from "./check";
import {
  H_AXIS,
  H_MINMAX,
  intAboveN,
  kc,
  quadK,
  quadN,
  side,
  vtxN,
} from "./c29kit";
import { P, after, ft, linK, listT, polyT, pick, rangeT, sgn } from "./kit";

/** 수 계수 이차식의 값 */
const at3 = ([a, b, c]: readonly number[], x: number) => a * x * x + b * x + c;
/** 닫힌 범위에서 수 계수 이차식의 최솟값과 그곳, 최댓값과 그곳 */
function extremes(cs: readonly number[], lo: number, hi: number) {
  const xs = [lo, hi];
  const h = -cs[1] / (2 * cs[0]);
  if (h > lo && h < hi) xs.push(h);
  const vs = xs.map((x) => ({ x, v: at3(cs, x) }));
  const min = vs.reduce((p, q) => (q.v < p.v ? q : p));
  const max = vs.reduce((p, q) => (q.v > p.v ? q : p));
  return { h, inside: h > lo && h < hi, min, max };
}
/** 검산: 문자 k 를 0 으로 둔 수 계수 */
const numCoefs = (s: string) => {
  const [A, B, C] = tri(E(s));
  return [atK(A, Qn(0)), atK(B, Qn(0)), atK(C, Qn(0))] as const;
};

/** k 의 범위 한 조각. 끝이 null 이면 그쪽으로 끝없다. */
type Kv = {
  lo: number | null;
  loIn: boolean;
  hi: number | null;
  hiIn: boolean;
};
const kv = (
  lo: number | null,
  loIn: boolean,
  hi: number | null,
  hiIn: boolean,
): Kv => ({ lo, loIn, hi, hiIn });
function cut(p: Kv, q: Kv): Kv | null {
  const lo =
    p.lo === null
      ? q
      : q.lo === null
        ? p
        : p.lo > q.lo
          ? p
          : q.lo > p.lo
            ? q
            : { ...p, loIn: p.loIn && q.loIn };
  const hi =
    p.hi === null
      ? q
      : q.hi === null
        ? p
        : p.hi < q.hi
          ? p
          : q.hi < p.hi
            ? q
            : { ...p, hiIn: p.hiIn && q.hiIn };
  const out = kv(lo.lo, lo.loIn, hi.hi, hi.hiIn);
  if (
    out.lo !== null &&
    out.hi !== null &&
    (out.lo > out.hi || (out.lo === out.hi && !(out.loIn && out.hiIn)))
  )
    return null;
  return out;
}
const kvT = (p: Kv) =>
  rangeT(
    p.lo === null ? null : [p.lo, p.loIn],
    p.hi === null ? null : [p.hi, p.hiIn],
  );

export const c29e: readonly HighSpec[] = [
  spec({
    key: "constant-quadratic-in-k-integer-count",
    format: "객관식",
    difficulty: "심화상",
    title:
      "상수항이 k에 대한 이차식이고 범위의 끝도 k인 이차부등식이 항상 성립하도록 하는 자연수 k의 개수",
    ability: "problem_solving",
    plan: "범위 0≤x≤k의 오른쪽 끝 k가 축의 왼쪽에 있는 경우와 오른쪽에 있는 경우로 나누어 최솟값을 구하고, 경우마다 k에 대한 부등식을 풀어 자연수를 센다.",
    why: "범위가 k와 함께 움직이므로 축과 k의 위치로 경우를 나누어 최솟값이 생기는 곳을 정하는 일, 각 경우의 조건을 k에 대한 일차부등식과 이차부등식으로 바꾸는 일, 경우의 범위와 겹치는 자연수만 고르는 일을 판단한다.",
    concepts: [1],
    pre: [H_MINMAX, H_AXIS],
    prompt: [
      "이차부등식 $@\\ge 0$이 $0\\le x\\le k$인 모든 실수 $x$에 대하여 성립하도록 하는 자연수 $k$의 개수는?",
      "이차부등식 $@>0$이 $0\\le x\\le k$인 모든 실수 $x$에 대하여 성립하도록 하는 자연수 $k$의 개수는?",
    ],
    args: [
      [1, -12, -4, 13, 0],
      [0, -8, -2, 9, 1],
      [1, -12, 0, 13, 2],
      [1, -12, 12, 14, 3],
      [0, -10, -8, 14, 4],
    ] as [form: number, B: number, C: number, p: number, under: number][],
    make(form: number, B: number, C: number, p: number, under: number) {
      const strict = form === 1;
      const r = strict ? ">" : "\\ge ";
      const g = [1, B, C];
      const h = -B / 2;
      need(h > 1, "축이 x=1보다 오른쪽에 있어야 합니다.");
      const m = C - h * h;
      const holds = (v: number) => (strict ? v > 0 : v >= 0);
      const ks = Array.from({ length: 80 }, (_, i) => i + 1);
      // 0<k≤h 이면 최솟값 g(k): g(k)-(k^2-pk) = (B+p)k+C, k>h 이면 최솟값 m
      const one = ks.filter((k) => k <= h && holds((B + p) * k + C));
      const two = ks.filter((k) => k > h && holds(m - k * k + p * k));
      need(one.length > 0 && two.length > 0, "두 경우 모두 자연수가 있어야 합니다.");
      need(two[two.length - 1] < 79 && B + p !== 0, "자연수가 끝없이 있습니다.");
      const n = one.length + two.length;
      const free = ks.filter((k) => holds(m - k * k + p * k)).length;
      need(free !== n, "범위를 지워도 답이 같습니다.");
      const D = p * p + 4 * m;
      const sD = Math.sqrt(D);
      need(Number.isInteger(sD) && (p + sD) % 2 === 0, "k에 대한 이차식의 근이 정수가 아닙니다.");
      const [r1, r2] = [(p - sD) / 2, (p + sD) / 2];
      const fT = P.coef(g).minus(P.v("k").pow(2)).plus(P.v("k").times(p)).tex;
      const kq = P.v("k").pow(2).minus(P.v("k").times(p)).minus(m).tex;
      const rhs = `k^2${p < 0 ? "+" : "-"}${Math.abs(p) === 1 ? "" : Math.abs(p)}k`;
      const lin = P.v("k").times(B + p).plus(C);
      const cut = -C / (B + p);
      const linSol = `$k${B + p > 0 ? (strict ? ">" : "\\ge ") : strict ? "<" : "\\le "}${ft(cut)}$`;
      const countIf = (f: (k: number) => boolean) => ks.filter(f).length;
      // k>h 를 따지지 않고 이차부등식의 해를 다 세면 k≤h 쪽의 해가 끼어든다: 앞 경우와 겹치는 것과 앞 경우에 없는 것
      const lowQ = ks.filter((k) => k <= h && holds(m - k * k + p * k));
      const dupK = lowQ.filter((k) => one.includes(k));
      const extraK = lowQ.filter((k) => !one.includes(k));
      const list: [number, string][] = [
        [free, "범위의 오른쪽 끝이 $k$로 움직이는 것을 보지 않고 최솟값을 늘 꼭짓점에서의 값으로 보았다."],
        [one.length, `$k>${ft(h)}$인 경우를 빠뜨리고 $0<k\\le ${ft(h)}$인 경우만 세었다.`],
        [two.length, `$0<k\\le ${ft(h)}$인 경우를 빠뜨리고 축이 범위 안에 있는 경우만 세었다.`],
        [countIf((k) => holds(C - k * k + p * k)), "최솟값을 범위의 왼쪽 끝 $x=0$에서의 값으로 보았다."],
        [
          countIf((k) => (k <= h ? !strict ? (B + p) * k + C > 0 : (B + p) * k + C >= 0 : !strict ? m - k * k + p * k > 0 : m - k * k + p * k >= 0)),
          strict ? "두 경우의 부등식에 모두 등호를 넣었다." : "두 경우의 부등식에서 모두 등호를 뺐다.",
        ],
        [
          one.length + countIf((k) => holds(m - k * k + p * k)),
          `$k>${ft(h)}$인 경우에서 이 조건을 따지지 않고 이차부등식의 해인 자연수를 모두 세어 앞 경우의 개수에 더했다.${
            dupK.length ? ` 그래서 두 경우에 함께 드는 ${listT(dupK)}${after(dupK[dupK.length - 1], "을를")} 두 번 세었다.` : ""
          }${extraK.length ? ` 그리고 앞 경우에 들지 않는 ${listT(extraK)}까지 넣었다.` : ""}`,
        ],
        [
          holds(Math.max(C, 80 * 80 + B * 80 + C) - 80 * 80 + p * 80)
            ? NaN
            : countIf((k) => holds(Math.max(C, k * k + B * k + C) - k * k + p * k)),
          "«모든 $x$에 대하여 성립»을 최댓값으로 세워 범위의 양 끝에서의 값 가운데 큰 값으로 조건을 놓았다.",
        ],
        [Math.floor(h) + two.length, `$0<k\\le ${ft(h)}$인 경우의 일차부등식을 풀지 않고 이 경우의 자연수를 모두 넣었다.`],
      ];
      return {
        branch: one.length < Math.floor(h) ? "축 왼쪽 경우를 일차부등식이 자름" : "축 왼쪽 경우가 다 듦",
        form,
        slots: [fT],
        answer: `$${n}$`,
        steps: [
          `$g(x)=${quadN(g)}$라 하면 주어진 부등식은 $g(x)${r}${rhs}$이고, $0\\le x\\le k$인 모든 $x$에 대하여 성립하려면 이 범위에서 $g(x)$의 최솟값이 $${rhs}$${strict ? "보다 커야" : " 이상이어야"} 한다.`,
          `$g(x)=${vtxN(1, h, m)}$의 그래프는 아래로 볼록하고 축은 직선 $x=${ft(h)}$이다. 범위의 오른쪽 끝 $k$가 축의 왼쪽에 있는지 오른쪽에 있는지에 따라 최솟값이 생기는 곳이 달라지므로 두 경우로 나눈다.`,
          `$0<k\\le ${ft(h)}$이면 범위에서 $g(x)$는 줄어들므로 최솟값은 $g(k)=${P.coef(g).tex.replace(/x/g, "k")}$이다. $g(k)${r}${rhs}$에서 ${`$${lin.tex}${r}0$` === linSol ? linSol : `$${lin.tex}${r}0$, 곧 ${linSol}`}이므로 이 경우의 자연수 $k$는 ${listT(one)}이다.`,
          `$k>${ft(h)}$이면 축이 범위 안에 있으므로 최솟값은 $${ft(m)}$이다. $${ft(m)}${r}${rhs}$에서 $${kq}${strict ? "<" : "\\le "}0$, 곧 $(k${r1 < 0 ? "+" : "-"}${Math.abs(r1)})(k${r2 < 0 ? "+" : "-"}${Math.abs(r2)})${strict ? "<" : "\\le "}0$이므로 $${r1}${strict ? "<" : "\\le "}k${strict ? "<" : "\\le "}${r2}$이다. 이 범위와 $k>${ft(h)}$의 공통부분에 드는 자연수 $k$는 ${listT(two)}이다.`,
          `따라서 자연수 $k$는 모두 $${n}$개이다.`,
        ],
        wrong: pick(n, list, under),
      };
    },
    check([f], form) {
      const strict = form === 1;
      const g = numCoefs(String(f));
      const at0 = put(E(String(f)), "x", rat(Qn(0)));
      const C = qNum(g[2]);
      const ks: number[] = [];
      for (let k = 1; k <= 80; k++) {
        const [mn] = spanOn(g, Qn(0), Qn(k));
        const v = qNum(mn) + qNum(val(put(at0, "k", rat(Qn(k))))) - C;
        if (strict ? v > 0 : v >= 0) ks.push(k);
      }
      need(ks.length > 0 && ks[ks.length - 1] < 80, "자연수 k가 끝없이 있습니다.");
      return res(ks.length, [eq("x", g[1].neg().div(Qn(2))), rat(Qn(ks[0])), rat(Qn(ks[ks.length - 1]))]);
    },
  }),
  spec({
    key: "moving-window-least-constant-equation-product",
    format: "객관식",
    difficulty: "심화상",
    title:
      "길이가 일정한 범위가 움직일 때 항상 성립하도록 하는 상수항의 최솟값 또는 최댓값이 주어진 값이 되는 범위의 왼쪽 끝의 곱",
    ability: "reasoning",
    plan: "범위가 축의 왼쪽에 있을 때, 축을 품을 때, 축의 오른쪽에 있을 때로 나누어 g(a)를 a의 식으로 나타내고, 경우마다 방정식을 풀어 그 경우의 조건에 맞는 근만 남긴다.",
    why: "범위와 축의 위치 관계로 경우를 나누는 일, 경우마다 극값이 생기는 끝을 정하는 일, 경우의 조건에 맞지 않는 근을 버리는 일을 판단한다.",
    concepts: [1],
    pre: [H_MINMAX, H_AXIS],
    prompt: [
      "실수 $a$에 대하여 $a\\le x\\le a+@$인 모든 실수 $x$에 대하여 이차부등식 $@\\ge 0$이 성립하도록 하는 실수 $k$의 최솟값을 $g(a)$라 할 때, $g(a)=@$를 만족시키는 모든 실수 $a$의 값의 곱은?",
      "실수 $a$에 대하여 $a\\le x\\le a+@$인 모든 실수 $x$에 대하여 이차부등식 $@\\le 0$이 성립하도록 하는 실수 $k$의 최댓값을 $g(a)$라 할 때, $g(a)=@$를 만족시키는 모든 실수 $a$의 값의 곱은?",
    ],
    args: [
      [0, -10, 4, 9, 0],
      [1, -8, 1, -15, 1],
      [1, 10, 1, -21, 2],
      [1, -10, 2, -9, 3],
      [0, 8, 3, 7, 4],
    ] as [form: number, B: number, w: number, c: number, under: number][],
    make(form: number, B: number, w: number, c: number, under: number) {
      const up = form === 0;
      // q(x): 범위에서 최솟값을 구할 식. 꼴 0 은 x^2+Bx, 꼴 1 은 x^2-Bx
      const beta = up ? B : -B;
      const h = -beta / 2;
      need(Number.isInteger(h), "축이 정수가 아닙니다.");
      const s2 = up ? h * h - c : c + h * h;
      const s = Math.sqrt(s2);
      need(s2 > 0 && Number.isInteger(s), "방정식의 근이 정수가 아닙니다.");
      const [aR, aL] = [h + s, h - w - s];
      need(aR !== 0 && aL !== 0, "근이 0입니다.");
      need(w !== 2 * s, "버린 두 근이 같습니다.");
      need(aL !== 1 && aR !== 1, "한 경우만 본 풀이가 곱과 같은 값을 냅니다.");
      const ans = aR * aL;
      const fT = up ? quadK(1, B) : quadK(-1, B);
      const qT = quadN([1, beta, 0]);
      const qV = vtxN(1, h, -h * h);
      const mid = up ? h * h : -h * h;
      const gL = up
        ? `${ft(h * h)}-(a${sgn(w - h)})^2`
        : `(a${sgn(w - h)})^2-${ft(h * h)}`;
      const gR = up
        ? `${ft(h * h)}-(a${sgn(-h)})^2`
        : `(a${sgn(-h)})^2-${ft(h * h)}`;
      const list: [number, string][] = [
        [
          aR * (h - w + s) * (h - s) * aL,
          `두 경우에서 얻은 근을 경우의 조건과 견주지 않고 네 근 $${aL}$, $${h - w + s}$, $${h - s}$, $${aR}$을 모두 곱했다.`,
        ],
        [
          (h - s) * (h - w + s),
          `경우마다 두 근 가운데 경우의 조건에 맞지 않는 $a=${h - w + s}$와 $a=${h - s}$를 남겼다.`,
        ],
        [
          aR * (h - w + s),
          `제곱이 $${s2}$인 수를 양수 $${s}$ 하나로만 놓아, 범위가 축의 왼쪽에 있을 때 $a${sgn(w - h)}=${s}$에서 $a=${h - w + s}$를 얻었고, 이 값을 그 경우의 조건 $a\\le ${ft(h - w)}$${after(h - w) === "가" ? "와" : "과"}도 견주지 않고 $${aR}$과 곱했다.`,
        ],
        [aR, `범위가 축의 오른쪽에 있는 경우만 보아 $a=${aR}$ 하나만 구했다.`],
        [aL, `범위가 축의 왼쪽에 있는 경우만 보아 $a=${aL}$ 하나만 구했다.`],
        [
          aR * (h - s),
          `범위가 축의 왼쪽에 있을 때도 극값을 왼쪽 끝 $x=a$에서의 값으로 보아 $a=${h - s}$를 얻고, $${aR}$과 곱했다.`,
        ],
        [
          (h - w + s) * aL,
          `범위가 축의 오른쪽에 있을 때도 극값을 오른쪽 끝 $x=a+${w}$에서의 값으로 보아 $a=${h - w + s}$를 얻고, $${aL}$과 곱했다.`,
        ],
      ];
      const flip = up
        ? `$${fT}\\ge 0$은 $k\\ge -(${qT})$이므로, $k$의 최솟값 $g(a)$는 범위에서 $${qT}$의 최솟값에 $-1$을 곱한 값이다.`
        : `$${fT}\\le 0$은 $k\\le ${qT}$이므로, $k$의 최댓값 $g(a)$는 범위에서 $${qT}$의 최솟값이다.`;
      return {
        branch: up ? "최솟값으로 정한 g" : "최댓값으로 정한 g",
        form,
        slots: [w, fT, c],
        answer: `$${ans}$`,
        steps: [
          `${flip} $${qT}=${qV}$의 그래프는 아래로 볼록하고 축은 직선 $x=${ft(h)}$이다.`,
          `$a+${w}\\le ${ft(h)}$, 곧 $a\\le ${ft(h - w)}$이면 범위 전체가 축의 왼쪽에 있어 $${qT}$는 오른쪽 끝 $x=a+${w}$에서 가장 작으므로 $g(a)=${gL}$이다. $g(a)=${c}$에서 $(a${sgn(w - h)})^2=${s2}$, $a=${aL}$ 또는 $a=${h - w + s}$이고, $a\\le ${ft(h - w)}$에 맞는 것은 $a=${aL}$이다.`,
          `$${ft(h - w)}<a<${ft(h)}$이면 축이 범위 안에 있어 $${qT}$의 최솟값은 꼭짓점에서의 값 $${ft(-h * h)}$이므로 $g(a)=${ft(mid)}$이고, $g(a)=${c}$인 $a$는 없다.`,
          `$a\\ge ${ft(h)}$이면 범위 전체가 축의 오른쪽에 있어 $${qT}$는 왼쪽 끝 $x=a$에서 가장 작으므로 $g(a)=${gR}$이다. $g(a)=${c}$에서 $(a${sgn(-h)})^2=${s2}$, $a=${h - s}$ 또는 $a=${aR}$이고, $a\\ge ${ft(h)}$에 맞는 것은 $a=${aR}$이다.`,
          `따라서 모든 $a$의 값의 곱은 $${aL}\\times ${aR < 0 ? `(${aR})` : aR}=${ans}$이다.`,
        ],
        wrong: pick(ans, list, under),
      };
    },
    check([w, f, c], form) {
      const [A, B] = numCoefs(String(f));
      const at0 = put(E(String(f)), "x", rat(Qn(0)));
      const kCoef =
        qNum(val(put(at0, "k", rat(Qn(1))))) -
        qNum(val(put(at0, "k", rat(Qn(0)))));
      need(
        kCoef === 1,
        "상수항 k의 계수가 1이 아니면 최솟값이나 최댓값이 없습니다.",
      );
      // q(x)=x^2+βx 가 수준 -c(꼴 0) 또는 c(꼴 1)에 닿는 두 점을 구한다
      const beta = qNum(B) * (qNum(A) > 0 ? 1 : -1);
      const lv = form === 0 ? -Number(c) : Number(c);
      const D = beta * beta + 4 * lv;
      need(D > 0, "수준에 닿지 않습니다.");
      const [x1, x2] = [(-beta - Math.sqrt(D)) / 2, (-beta + Math.sqrt(D)) / 2];
      const W = Number(w);
      // 범위가 x2 에서 시작하거나 x1 에서 끝날 때 범위의 최솟값이 수준과 같은지 다시 잰다
      const qs = [Qn(1), Qn(beta), Qn(0)] as const;
      const as = [x1 - W, x2].filter(
        (a) => qNum(spanOn(qs, Qn(a), Qn(a + W))[0]) === lv,
      );
      need(as.length === 2, "왼쪽 끝이 둘이 아닙니다.");
      return res(as[0] * as[1], [rat(Qn(as[0])), rat(Qn(as[1]))]);
    },
  }),
  spec({
    key: "linear-factor-sign-change-forces-root-sum",
    format: "단답형",
    difficulty: "심화상",
    title:
      "범위 안에서 부호가 바뀌는 일차식과 이차식의 곱이 범위에서 부호가 일정하도록 하는 모든 k의 값의 합",
    ability: "reasoning",
    plan: "일차식이 범위 안에서 부호를 바꾸므로 그 점의 양쪽에서 이차식이 반대 부호여야 하고, 따라서 그 점에서 이차식이 0이어야 한다. 이것으로 k의 후보를 구한 뒤 이차식의 다른 근의 위치로 후보를 가린다.",
    why: "일차식의 부호가 바뀌는 점의 양쪽으로 경우를 나누는 일, 이차식이 그 점에서 0이어야 한다는 조건을 읽어 내는 일, 남은 인수의 부호가 범위의 끝까지 맞는지로 후보를 버리는 일, 다른 근이 범위의 끝에 오는 등호를 가리는 일을 판단한다.",
    concepts: [1],
    pre: [H_MINMAX, H_AXIS],
    prompt: [
      "$@\\le x\\le @$인 모든 실수 $x$에 대하여 부등식 $(@)(@)\\ge 0$이 성립하도록 하는 모든 실수 $k$의 값의 합을 구하시오.",
      "$@\\le x\\le @$인 모든 실수 $x$에 대하여 부등식 $(@)(@)\\le 0$이 성립하도록 하는 모든 실수 $k$의 값의 합을 구하시오.",
    ],
    args: [
      [0, 2, 1, 3, -1, -7],
      [0, 1, -3, 2, 2, -4],
      [1, -1, -3, 1, 2, -9],
      [1, -2, -5, 0, -2, -1],
      [0, -1, -3, 1, -2, -4],
    ] as [form: number, r: number, a: number, b: number, p: number, c: number][],
    make(form: number, r: number, a: number, b: number, p: number, c: number) {
      const ge = form === 0;
      need(a < r && r < b, "일차식이 범위 안에서 0이 되어야 합니다.");
      // q(x)=x^2+pkx+k^2+c, q(r)=0 은 k^2+prk+r^2+c=0
      const D = p * p * r * r - 4 * (r * r + c);
      const d = Math.sqrt(D);
      need(D > 0 && Number.isInteger(d) && (p * r + d) % 2 === 0, "k의 후보가 정수가 아닙니다.");
      const [k1, k2] = [(-p * r - d) / 2, (-p * r + d) / 2];
      need(k1 !== 0 && k2 !== 0, "후보가 0입니다.");
      const other = (k: number) => -p * k - r;
      need(other(k1) !== r && other(k2) !== r, "다른 근이 일차식의 근과 같습니다.");
      const ok = (k: number) => (ge ? other(k) <= a : other(k) >= b);
      const keep = [k1, k2].filter(ok);
      need(keep.length > 0, "남는 k가 없습니다.");
      const ans = keep.reduce((s, k) => s + k, 0);
      const pk = p === 1 ? "+k" : p === -1 ? "-k" : `${p > 0 ? "+" : ""}${p}k`;
      const qT = `x^2${pk}x+k^2${sgn(c)}`;
      const lin = `x${sgn(-r)}`;
      const qAt = (k: number) => quadN([1, p * k, k * k + c]);
      const lr = `(x${sgn(-r)})`;
      const bare = (s: number) => (s === 0 ? "x" : `x${sgn(-s)}`);
      const fac = (s: number) => (s === 0 ? `x${lr}` : `${lr}(x${sgn(-s)})`);
      const cube = (s: number) => (s === 0 ? `x${lr}^2` : `${lr}^2(x${sgn(-s)})`);
      const edge = keep.some((k) => other(k) === (ge ? a : b));
      const sideT = [`$${a}\\le x<${r}$`, `$${r}<x\\le ${b}$`];
      const end = ge ? a : b;
      const judge = (k: number) => {
        const s = other(k);
        const need1 = ge
          ? `이 $x$에서 모두 $${bare(s)}\\ge 0$이어야 한다. 곧 다른 근 $${s}$${after(s)} 범위의 왼쪽 끝 $${a}$보다 크지 않아야 한다`
          : `이 $x$에서 모두 $${bare(s)}\\le 0$이어야 한다. 곧 다른 근 $${s}$${after(s)} 범위의 오른쪽 끝 $${b}$보다 작지 않아야 한다`;
        const verdict = !ok(k)
          ? `$${s}${ge ? ">" : "<"}${end}$이어서 ${ge ? `$${a}\\le x<${Math.min(s, r)}$` : `$${Math.max(s, r)}<x\\le ${b}$`}에서 성립하지 않으므로 $k=${k}$${after(k, "은는")} 버린다.`
          : s === end
            ? `다른 근이 범위의 ${ge ? "왼쪽" : "오른쪽"} 끝과 같고, $x=${s}$에서는 식의 값이 $0$이 되어 성립하므로 $k=${k}$${after(k, "은는")} 조건을 만족시킨다.`
            : `$${s}${ge ? "<" : ">"}${end}$이므로 $k=${k}$${after(k, "은는")} 조건을 만족시킨다.`;
        return `$k=${k}$이면 $q(x)=${qAt(k)}=${fac(s)}$이므로 주어진 식은 $${cube(s)}$이다. $x=${r}$에서는 식의 값이 $0$이어서 성립하고, $x=${r}$${after(r)} 아닌 범위의 모든 $x$에서는 $${lr}^2>0$이므로 ${need1}. ${verdict}`;
      };
      return {
        branch: keep.length === 2 ? "두 후보가 모두 남음" : edge ? "다른 근이 범위의 끝에 와서 남음" : "한 후보를 버림",
        form,
        slots: [a, b, lin, qT],
        answer: `$${ans}$`,
        steps: [
          `$q(x)=${qT}$${after(c) === "이" ? "이라" : "라"} 하면 ${sideT[0]}에서는 $${lin}<0$, ${sideT[1]}에서는 $${lin}>0$이므로 ${ge ? `${sideT[0]}에서 $q(x)\\le 0$, ${sideT[1]}에서 $q(x)\\ge 0$` : `${sideT[0]}에서 $q(x)\\ge 0$, ${sideT[1]}에서 $q(x)\\le 0$`}이어야 한다.`,
          `$q(${r})\\ne 0$이면 $x=${r}$의 가까이에서 $q(x)$의 부호는 $q(${r})$의 부호와 같으므로 두 범위 가운데 한쪽에서 조건이 깨진다. 따라서 $q(${r})=0$이어야 한다.`,
          `$q(${r})=${polyT([1, p * r, r * r + c], "k")}=0$에서 $(k${sgn(-k1)})(k${sgn(-k2)})=0$, $k=${k1}$ 또는 $k=${k2}$이다.`,
          judge(k1),
          judge(k2),
          keep.length === 2
            ? `따라서 두 값이 모두 조건을 만족시키고, 그 합은 $${ans}$이다.`
            : `따라서 조건을 만족시키는 $k$는 $${ans}$ 하나이고, 구하는 합은 $${ans}$이다.`,
        ],
      };
    },
    check([a, b, lin, q], form) {
      const r = -qNum(val(put(E(String(lin)), "x", rat(Qn(0)))));
      const [lo, hi] = [Number(a), Number(b)];
      need(lo < r && r < hi, "일차식이 범위 안에서 0이 되지 않습니다.");
      const ge = form === 0;
      const Q = E(String(q));
      // 정수 k 를 하나씩 넣어 곱의 부호를 범위의 촘촘한 점에서 재어 본다(풀이의 식을 쓰지 않는다)
      // x 는 1/64 간격의 분수로 넣는다: 분자 i 에 대하여 x = i/64
      const at = (k: number, i: number) =>
        qNum(val(put(put(Q, "k", rat(Qn(k))), "x", rat(Qn(i).div(Qn(64)))))) * (i / 64 - r);
      const xs = Array.from({ length: (hi - lo) * 64 + 1 }, (_, i) => lo * 64 + i);
      const roots: number[] = [];
      const good: number[] = [];
      for (let k = -40; k <= 40; k++) {
        if (qNum(val(put(put(Q, "k", rat(Qn(k))), "x", rat(Qn(r))))) === 0) roots.push(k);
        if (xs.every((i) => (ge ? at(k, i) >= 0 : at(k, i) <= 0))) good.push(k);
      }
      need(good.length > 0, "조건을 만족시키는 k가 없습니다.");
      return res(
        good.reduce((s, k) => s + k, 0),
        [...roots.map((k) => eq("k", k)), rat(Qn(lo)), rat(Qn(hi))],
      );
    },
  }),
  spec({
    key: "line-through-origin-between-parabolas-written",
    format: "서술형",
    difficulty: "심화상",
    title:
      "닫힌 범위에서 원점을 지나는 직선이 두 포물선 사이에 있도록 하는 기울기 k의 범위",
    ability: "reasoning",
    plan: "아래쪽 포물선과의 조건은 아래로 볼록한 식이 범위에서 0 이하인 조건이라 양 끝으로 세우고, 위쪽 포물선과의 조건은 축이 k에 따라 움직이므로 경우를 나누어 세운 뒤 두 결과를 합친다.",
    why: "아래로 볼록한 식이 0 이하일 조건을 양 끝으로 세우는 일, 양수로 나누어 k를 떼어 내는 일, 움직이는 축의 위치로 경우를 나누고 경우의 조건과 겹치는 일을 판단한다.",
    concepts: [1],
    pre: [H_MINMAX, H_AXIS],
    prompt:
      "$@\\le x\\le @$인 모든 실수 $x$에 대하여 부등식 $@\\le kx\\le @$가 성립하도록 하는 실수 $k$의 값의 범위를 구하고, 그 과정을 서술하시오.",
    args: [
      [1, 3, 0, -3, 0, 4],
      [1, 4, -3, -12, 2, 4],
      [4, 6, 1, -24, 1, 4],
      [1, 3, 3, -6, 1, 36],
      [2, 3, -8, 12, -3, 36],
    ] as [
      a: number,
      b: number,
      d: number,
      e: number,
      beta: number,
      gam: number,
    ][],
    make(
      a: number,
      b: number,
      d: number,
      e: number,
      beta: number,
      gam: number,
    ) {
      need(0 < a && a < b, "범위가 양수 쪽에 있어야 합니다.");
      const c = Math.sqrt(gam);
      need(Number.isInteger(c) && c > 0, "상수항이 제곱수가 아닙니다.");
      need(
        c !== a && c !== b,
        "축이 범위의 끝에 닿을 때 위쪽 끝이 정해집니다.",
      );
      const f = [1, d, e];
      const g = [1, beta, gam];
      const [La, Lb] = [at3(f, a) / a, at3(f, b) / b];
      need(La !== Lb, "두 끝의 조건이 같습니다.");
      const L = Math.max(La, Lb);
      const [Ga, Gb] = [at3(g, a) / a, at3(g, b) / b];
      const [kA, kB] = [beta + 2 * a, beta + 2 * b];
      const left = cut(kv(null, false, kA, true), kv(null, false, Ga, true));
      const mid = cut(
        kv(kA, false, kB, false),
        kv(beta - 2 * c, true, beta + 2 * c, true),
      );
      const right = cut(kv(kB, true, null, false), kv(null, false, Gb, true));
      // 세 조각을 모으면 (-∞, U] 이어야 한다
      need(!!left && left.lo === null, "왼쪽 경우가 아래로 끝없지 않습니다.");
      const parts = [left!, mid, right].filter((p): p is Kv => !!p);
      const U = Math.max(...parts.map((p) => p.hi ?? Infinity));
      need(Number.isFinite(U), "위쪽 끝이 없습니다.");
      for (let i = 1; i < parts.length; i++)
        need(parts[i].lo === parts[i - 1].hi, "조각이 이어지지 않습니다.");
      const byMid = !!mid && mid.hi === U;
      const byRight = !!right && right.hi === U;
      need(L < U, "k의 범위가 없습니다.");
      const ans = `$${kvT(kv(L, true, U, true))}$`;
      const fT = quadN(f);
      const gT = quadN(g);
      const pT = `x^2${d === 0 ? "-kx" : `-(${linK(1, -d)})x`}${sgn(e)}`;
      const sq = beta === 0 ? "k^2" : `(${linK(1, -beta)})^2`;
      const qT = `x^2${beta === 0 ? "-kx" : `-(${linK(1, -beta)})x`}${sgn(gam)}`;
      const axisT =
        beta === 0 ? `\\dfrac{k}{2}` : `\\dfrac{${linK(1, -beta)}}{2}`;
      const qa = linK(-a, at3(g, a));
      const qb = linK(-b, at3(g, b));
      const res3 = (p: Kv | null) => (p ? `$${kvT(p)}$이다` : "$k$가 없다");
      const other = Lb > La ? a : b;
      const wrongL = Math.min(La, Lb);
      return {
        branch: byMid
          ? "축이 범위 안에서 위쪽 끝이 정해짐"
          : byRight
            ? "축이 범위 오른쪽에서 위쪽 끝이 정해짐"
            : "축이 범위 왼쪽에서 위쪽 끝이 정해짐",
        slots: [a, b, fT, gT],
        answer: ans,
        steps: [
          `주어진 부등식은 $p(x)=${pT}\\le 0$, $q(x)=${qT}\\ge 0$과 같고, 두 그래프는 아래로 볼록하며 $q(x)$의 축은 직선 $x=${axisT}$이다.`,
          [
            `$p(x)$의 최댓값은 양 끝 가운데 한 곳에서 생기므로 $p(${a})=${linK(-a, at3(f, a))}\\le 0$, $p(${b})=${linK(-b, at3(f, b))}\\le 0$이면 되고, $k\\ge ${ft(La)}$, $k\\ge ${ft(Lb)}$에서 $k\\ge ${ft(L)}$이다.`,
            "양 끝에서 조건을 세웠으나 $k$의 범위를 바르게 모으지 못했다.",
            `원점과 점 $(${a},\\,${ft(at3(f, a))})$, $(${b},\\,${ft(at3(f, b))})$을 잇는 직선의 기울기를 견주어도 된다.`,
            `$x=${other}$에서만 조건을 세워 $k\\ge ${ft(wrongL)}$로 놓았다.`,
          ],
          [
            `$k\\le ${kA}$이면 축이 $x=${a}$ 이하이므로 최솟값 $q(${a})=${qa}\\ge 0$에서 $k\\le ${ft(Ga)}$이고, 이 경우는 ${res3(left)}. $k\\ge ${kB}$이면 축이 $x=${b}$ 이상이므로 최솟값 $q(${b})=${qb}\\ge 0$에서 $k\\le ${ft(Gb)}$이고, 이 경우는 ${res3(right)}.`,
            "축이 범위 밖에 있는 두 경우 가운데 한 경우만 바르게 세웠다.",
            `그래프를 그려 축이 범위 밖에 있을 때 축에 가까운 끝에서 가장 낮음을 읽어도 된다. 앞에서 얻은 $k\\ge ${ft(L)}$이나 한 끝에서 얻은 조건으로 어느 경우가 생기지 않음을 밝혔으면 그 경우를 따지지 않아도 만점이다.`,
            byRight
              ? `$${qb}\\ge 0$을 풀면서 부등호의 방향을 거꾸로 읽어 $k\\ge ${ft(Gb)}$로 놓았다.`
              : `$${qa}\\ge 0$을 풀면서 부등호의 방향을 거꾸로 읽어 $k\\ge ${ft(Ga)}$로 놓았다.`,
          ],
          [
            `$${kA}<k<${kB}$이면 축이 범위 안에 있으므로 꼭짓점에서의 값 $${gam}-\\dfrac{${sq}}{4}\\ge 0$에서 $${ft(beta - 2 * c)}\\le k\\le ${ft(beta + 2 * c)}$이고, 이 경우는 ${res3(mid)}.`,
            "꼭짓점에서의 값으로 조건을 세웠으나 그 경우의 $k$의 범위와 공통부분을 구하지 못했다.",
            `$q(x)=0$의 판별식이 $0$ 이하일 조건으로 $${ft(beta - 2 * c)}\\le k\\le ${ft(beta + 2 * c)}$${after(beta + 2 * c, "을를")} 얻어도 된다. 앞에서 얻은 조건으로 이 경우가 생기지 않음을 밝혔으면 이 경우를 따지지 않아도 만점이다.`,
            `$${sq}\\le ${4 * gam}$을 풀면서 $k\\le ${ft(beta - 2 * c)}$ 또는 $k\\ge ${ft(beta + 2 * c)}$로 놓았다.`,
          ],
          `세 경우를 모은 $k\\le ${ft(U)}$와 앞의 $k\\ge ${ft(L)}$에서 구하는 $k$의 값의 범위는 ${ans}이다.`,
        ],
      };
    },
    check([a, b, f, g]) {
      const span = spanN(a, true, b, true);
      const p = E(`${f}-kx`);
      const q = E(`${g}-kx`);
      const lo = lowEnd(kOnSpan(p, "\\le", span, "all", true));
      const hi = highEnd(kOnSpan(q, "\\ge", span, "all", true));
      const whole = kOnSpan(
        q,
        "\\ge",
        spanN(null, false, null, false),
        "all",
        true,
      );
      need(
        whole.length === 1 && whole[0].lo !== null && whole[0].hi !== null,
        "모든 실수에서의 조건이 한 조각이 아닙니다.",
      );
      const piece: Piece = { lo: lo.v, loIn: lo.inc, hi: hi.v, hiIn: hi.inc };
      return res(
        regionText([piece]),
        [
          eq(`p(${a})`, put(p, "x", rat(Qn(Number(a))))),
          eq(`p(${b})`, put(p, "x", rat(Qn(Number(b))))),
          rat(lo.v),
        ],
        [
          eq(`q(${a})`, put(q, "x", rat(Qn(Number(a))))),
          eq(`q(${b})`, put(q, "x", rat(Qn(Number(b))))),
        ],
        [rat(whole[0].lo!), rat(whole[0].hi!)],
      );
    },
  }),
  spec({
    key: "substitution-quadratic-in-quadratic-written",
    format: "서술형",
    difficulty: "심화상",
    title:
      "이차식을 한 문자로 치환한 부등식이 닫힌 범위에서 항상 성립하도록 하는 k의 범위",
    ability: "reasoning",
    plan: "안쪽의 이차식을 t로 치환하고 x의 범위에서 t가 움직이는 범위를 구한 뒤, t에 대한 이차식이 그 범위에서 항상 성립할 조건을 최솟값으로 세운다.",
    why: "치환한 t의 범위를 축의 위치로 구하는 일, t에 대한 이차식의 최솟값이 생기는 곳을 정하는 일, 등호를 가리는 일을 판단한다.",
    concepts: [1],
    pre: [H_MINMAX, H_AXIS],
    prompt: [
      "$@\\le x\\le @$인 모든 실수 $x$에 대하여 부등식 $@\\ge 0$이 성립하도록 하는 실수 $k$의 값의 범위를 구하고, 그 과정을 서술하시오.",
      "$@\\le x\\le @$인 모든 실수 $x$에 대하여 부등식 $@>0$이 성립하도록 하는 실수 $k$의 값의 범위를 구하고, 그 과정을 서술하시오.",
    ],
    args: [
      [0, -1, 2, -2, 4],
      [1, 1, 3, -4, -4],
      [0, -3, 1, 2, -8],
      [1, -2, 3, 2, 6],
      [0, 1, 4, -6, 2],
    ] as [form: number, a: number, b: number, p: number, q: number][],
    make(form: number, a: number, b: number, p: number, q: number) {
      const strict = form === 1;
      const r = strict ? ">" : "\\ge ";
      const inner = [1, p, 0];
      const T = extremes(inner, a, b);
      const [tLo, tHi] = [T.min.v, T.max.v];
      need(tLo < tHi, "t의 범위가 한 점입니다.");
      const outer = [1, q, 0];
      const G = extremes(outer, tLo, tHi);
      const m0 = G.min.v;
      const ans = `$${rangeT([-m0, !strict], null)}$`;
      const inT = quadN(inner);
      const fT = `(${inT})^2${q < 0 ? "-" : "+"}${Math.abs(q)}(${inT})+k`;
      const gT = quadK(1, q).replace(/x/g, "t");
      const hx = -p / 2;
      const ends = `$x=${a}$일 때 $t=${ft(at3(inner, a))}$, $x=${b}$일 때 $t=${ft(at3(inner, b))}$`;
      const sameEnds = at3(inner, a) === at3(inner, b);
      const tRange = T.inside
        ? `$t=${inT}=${vtxN(1, hx, -hx * hx)}$이고 축 $x=${ft(hx)}$${after(hx)} 범위 안에 있으므로 $t$의 최솟값은 $${ft(tLo)}$이다. ${ends}이므로 ${sameEnds ? `양 끝에서 모두 $${ft(tHi)}$이고 최댓값은 $${ft(tHi)}$이다` : `둘 가운데 큰 값 $${ft(tHi)}$이 최댓값이다`}. 따라서 $${ft(tLo)}\\le t\\le ${ft(tHi)}$이다.`
        : `$t=${inT}$의 그래프의 축 $x=${ft(hx)}$${after(hx)} 범위의 ${side(hx > b)}에 있으므로 $t$는 범위의 양 끝에서 최솟값과 최댓값을 가지고, ${ends}이므로 $${ft(tLo)}\\le t\\le ${ft(tHi)}$이다.`;
      // t 의 범위를 잘못 잡은 경우: 끝의 값만, 아래 끝만, 모든 실수
      const [eLo, eHi] = [
        Math.min(at3(inner, a), at3(inner, b)),
        Math.max(at3(inner, a), at3(inner, b)),
      ];
      const tries: [lo: number, hi: number, why: string][] = [
        [
          eLo,
          eHi,
          `$t$의 범위를 양 끝에서의 값만으로 잡아 $${ft(eLo)}\\le t\\le ${ft(eHi)}$로 보았다.`,
        ],
        [
          tLo,
          Infinity,
          `$t$의 범위를 $t\\ge ${ft(tLo)}$로 잡아 위쪽 끝을 빠뜨렸다.`,
        ],
        [
          -Infinity,
          Infinity,
          `$t$의 범위를 보지 않고 모든 실수 $t$에서 성립할 조건을 세웠다.`,
        ],
      ];
      const minOn = (lo: number, hi: number) => {
        const h = -q / 2;
        const xs = [lo, hi, ...(h > lo && h < hi ? [h] : [])].filter(
          Number.isFinite,
        );
        return Math.min(...xs.map((t) => at3(outer, t)));
      };
      const slip = tries.find(([lo, hi]) => minOn(lo, hi) !== m0);
      need(!!slip, "t의 범위를 잘못 잡아도 답이 같습니다.");
      const hg = -q / 2;
      const gEnds = `$g(${ft(tLo)})=${kc(at3(outer, tLo))}$, $g(${ft(tHi)})=${kc(at3(outer, tHi))}$`;
      const gMin = G.inside
        ? `$g(t)=${gT}$의 그래프는 아래로 볼록하고 축 $t=${ft(hg)}$${after(hg)} $t$의 범위 안에 있으므로, 최솟값은 꼭짓점에서의 값 $g(${ft(hg)})=${kc(m0)}$이다.`
        : `$g(t)=${gT}$의 그래프는 아래로 볼록하고 축 $t=${ft(hg)}$${after(hg)} $t$의 범위의 ${side(hg > tHi)}에 있다. ${gEnds}이므로 최솟값은 축에 가까운 끝에서의 값 $g(${ft(G.min.x)})=${kc(m0)}$이다.`;
      const wrongMin = G.inside
        ? Math.min(at3(outer, tLo), at3(outer, tHi))
        : at3(outer, hg);
      return {
        branch: G.inside
          ? "t의 이차식의 축이 범위 안"
          : hg > tHi
            ? "t의 이차식의 축이 범위의 위쪽 밖"
            : "t의 이차식의 축이 범위의 아래쪽 밖",
        form,
        slots: [a, b, fT],
        answer: ans,
        steps: [
          [
            `$t=${inT}$로 놓으면 주어진 부등식은 $${gT}${r}0$이다. ${tRange}`,
            "$t$로 치환하였으나 $t$가 움직이는 범위를 바르게 구하지 못했다.",
            `$y=${inT}$의 그래프를 $${a}\\le x\\le ${b}$에서 그려 $t$가 움직이는 범위를 읽어도 된다.`,
            slip![2],
          ],
          `$x$가 $${a}\\le x\\le ${b}$의 모든 값을 움직이면 $t$는 $${ft(tLo)}\\le t\\le ${ft(tHi)}$의 모든 값을 움직이므로, 주어진 조건은 이 범위의 모든 $t$에 대하여 $g(t)=${gT}${r}0$인 것과 같다. 이것은 이 범위에서 $g(t)$의 최솟값이 ${strict ? "양수인" : "$0$ 이상인"} 것과 같다.`,
          [
            gMin,
            "$g(t)$의 꼭짓점을 구했으나 $t$의 범위에서의 최솟값을 고르지 못했다.",
            G.inside
              ? `축이 $t$의 범위 안에 있음을 밝히고, 양 끝과 꼭짓점에서의 $g(t)$의 값을 모두 구해 가장 작은 값을 골라도 된다.`
              : `꼭짓점이 $t$의 범위 밖에 있음을 밝히고, 양 끝에서의 $g(t)$의 값만 견주어 작은 값을 골라도 된다.`,
            G.inside
              ? `축이 $t$의 범위 안에 있는데 최솟값을 범위의 끝에서의 값 $${kc(wrongMin)}$로 보았다.`
              : `축이 $t$의 범위 밖에 있는데 최솟값을 꼭짓점에서의 값 $${kc(wrongMin)}$로 보았다.`,
          ],
          [
            `$${kc(m0)}${r}0$에서 $${rangeT([-m0, !strict], null)}$이다.`,
            "최솟값으로 부등식을 세웠으나 등호를 바르게 다루지 못했다.",
            `$k$의 값을 바꾸어 가며 $g(t)$의 그래프를 위아래로 옮겨, 그래프가 $t$의 범위에서 $t$축${strict ? "보다 위쪽에만 있는" : "보다 아래로 내려가지 않는"} 때를 찾아도 된다.`,
            strict
              ? `등호를 넣어 $k\\ge ${ft(-m0)}$로 놓았다.`
              : `등호를 빼고 $k>${ft(-m0)}$로 놓았다.`,
          ],
          `따라서 구하는 $k$의 값의 범위는 ${ans}이다.`,
        ],
      };
    },
    check([a, b, f], form) {
      // 안쪽 식과 바깥 식을 글에서 다시 읽는다: (안)^2 ± q(안) + k
      const m = /^\((.*)\)\^2([+-]\d+)\(\1\)\+k$/.exec(String(f));
      need(!!m, "치환한 식의 꼴이 아닙니다.");
      const inner = numCoefs(m![1]);
      const [tLo, tHi] = spanOn(inner, Qn(Number(a)), Qn(Number(b)));
      const g = E(`x^2${m![2]}x+k`);
      const ps = kOnSpan(
        g,
        form === 1 ? ">" : "\\ge",
        { lo: tLo, hi: tHi, loIn: true, hiIn: true },
        "all",
        true,
      );
      const g0 = numCoefs(`x^2${m![2]}x`);
      const cands = [tLo, tHi];
      const hv = g0[1].neg().div(Qn(2));
      if (hv.cmp(tLo) > 0 && hv.cmp(tHi) < 0) cands.push(hv);
      const at = cands.reduce((p, x) =>
        valueAt(g0, x).cmp(valueAt(g0, p)) < 0 ? x : p,
      );
      const tAt = (x: string) => eq("t", valueAt(inner, Qn(Number(x))));
      return res(
        regionText(ps),
        [eq("x", Number(a)), eq("x", Number(b)), tAt(String(a)), tAt(String(b)), rat(tLo), rat(tHi)],
        [eq(`g(${qTex(at)})`, put(g, "x", rat(at)))],
        [rat(lowEnd(ps).v)],
      );
    },
  }),
  spec({
    key: "absolute-split-range-minimum",
    format: "단답형",
    difficulty: "심화상",
    title:
      "절댓값이 있는 식을 두 이차식으로 나누어 닫힌 범위에서 항상 성립하도록 하는 k의 최솟값",
    ability: "problem_solving",
    plan: "절댓값 안이 0이 되는 곳에서 범위를 둘로 나누고, 조각마다 이차식의 축이 그 조각 안에 있는지를 보아 최솟값을 구한 뒤 둘 가운데 작은 값으로 조건을 세운다.",
    why: "절댓값을 풀어 범위를 나누는 일, 두 조각에서 최솟값이 생기는 곳을 각각 정하는 일, 두 최솟값을 견주는 일을 판단한다.",
    concepts: [1],
    pre: [H_MINMAX, H_AXIS],
    prompt: [
      "$@\\le x\\le @$인 모든 실수 $x$에 대하여 부등식 $x^2-@|@|+k\\ge 0$이 성립하도록 하는 실수 $k$의 최솟값을 구하시오.",
      "$@\\le x\\le @$인 모든 실수 $x$에 대하여 부등식 $x^2-@|@|+k>0$이 성립하도록 하는 정수 $k$의 최솟값을 구하시오.",
    ],
    args: [
      [0, -3, 4, 4, 1],
      [1, -4, 4, 6, -1],
      [0, -1, 5, 4, 3],
      [1, -5, 0, 2, -2],
      [0, -2, 6, 6, 1],
    ] as [form: number, a: number, b: number, m2: number, c: number][],
    make(form: number, a: number, b: number, m2: number, c: number) {
      const strict = form === 1;
      need(
        a < c && c < b && m2 % 2 === 0 && m2 > 0 && c !== 0,
        "절댓값 안이 범위 안에서 0이 되어야 합니다.",
      );
      const m = m2 / 2;
      const R = [1, -m2, m2 * c];
      const L = [1, m2, -m2 * c];
      const cT = `x${c < 0 ? "+" : "-"}${Math.abs(c)}`;
      const piece = (cs: number[], lo: number, hi: number) =>
        extremes(cs, lo, hi);
      const [pR, pL] = [piece(R, c, b), piece(L, a, c)];
      need(pR.min.v !== pL.min.v, "두 조각의 최솟값이 같습니다.");
      need(
        ![a, c, b].includes(m) && ![a, c, b].includes(-m),
        "축이 조각의 끝에 있습니다.",
      );
      const low = pR.min.v < pL.min.v ? pR : pL;
      const v = low.min.v;
      const ansV = strict ? intAboveN(-v, false) : -v;
      const fv = (x: number) => x * x - m2 * Math.abs(x - c);
      const say = (
        name: string,
        cs: number[],
        lo: number,
        hi: number,
        P: ReturnType<typeof extremes>,
      ) => {
        const ends = `$f(${lo})=${kc(fv(lo))}$, $f(${hi})=${kc(fv(hi))}$`;
        return P.inside
          ? `$${lo}\\le x\\le ${hi}$에서는 $f(x)=${quadK(1, cs[1], cs[2])}$이고 축 $x=${ft(P.h)}$${after(P.h)} 이 조각 안에 있으므로, 양 끝에서의 값 ${ends}보다 작은 꼭짓점에서의 값 $f(${ft(P.h)})=${kc(P.min.v)}$이 ${name}이다.`
          : `$${lo}\\le x\\le ${hi}$에서는 $f(x)=${quadK(1, cs[1], cs[2])}$이고 축 $x=${ft(P.h)}$${after(P.h)} 이 조각의 ${side(P.h > hi)}에 있다. 양 끝에서의 값이 ${ends}이므로 ${name}은 축에 가까운 끝에서의 값 $${kc(P.min.v)}$이다.`;
      };
      return {
        branch:
          pR.inside && pL.inside ? "두 조각 모두 축이 안" : "한 조각은 축이 밖",
        form,
        slots: [a, b, m2, cT],
        answer: `$${ft(ansV)}$`,
        steps: [
          `$f(x)=x^2-${m2}|${cT}|+k$라 하면 $x=${c}$에서 절댓값 안이 $0$이 되므로 범위를 $${a}\\le x\\le ${c}$와 $${c}\\le x\\le ${b}$로 나눈다.`,
          say("이 조각의 최솟값", L, a, c, pL),
          say("이 조각의 최솟값", R, c, b, pR),
          `두 조각의 최솟값 $${kc(pL.min.v)}$, $${kc(pR.min.v)}$ 가운데 작은 것은 $${kc(v)}$이므로, 범위 전체에서의 최솟값은 $${kc(v)}$이다. 항상 성립하려면 $${kc(v)}${strict ? ">" : "\\ge "}0$, 곧 $k${strict ? ">" : "\\ge "}${ft(-v)}$이어야 한다.`,
          strict
            ? `따라서 정수 $k$의 최솟값은 $${ft(ansV)}$이다.`
            : `따라서 $k$의 최솟값은 $${ft(ansV)}$이다.`,
        ],
      };
    },
    check([a, b, m2, cT], form) {
      const c = -qNum(val(put(E(String(cT)), "x", rat(Qn(0)))));
      const [lo, hi, s] = [Number(a), Number(b), Number(m2)];
      need(lo < c && c < hi, "절댓값 안이 범위 안에서 0이 되지 않습니다.");
      const right = [Qn(1), Qn(-s), Qn(s * c)] as const;
      const left = [Qn(1), Qn(s), Qn(-s * c)] as const;
      const [mR] = spanOn(right, Qn(c), Qn(hi));
      const [mL] = spanOn(left, Qn(lo), Qn(c));
      const v = mR.cmp(mL) < 0 ? mR : mL;
      const kAt = (q: ReturnType<typeof Qn>) => put(E("k+z"), "z", rat(q));
      const fAt = (x: number) => kAt(Qn(x * x - s * Math.abs(x - c)));
      const vtx = [s / 2, -s / 2].filter(
        (h) =>
          (h > c && h < hi && h === s / 2) || (h > lo && h < c && h === -s / 2),
      );
      return res(
        form === 1 ? intAbove({ v: v.neg(), inc: false }) : rat(v.neg()),
        [
          eq(`f(${lo})`, fAt(lo)),
          eq(`f(${c})`, fAt(c)),
          eq(`f(${hi})`, fAt(hi)),
          ...vtx.map((h) => eq(`f(${h})`, fAt(h))),
        ],
      );
    },
  }),
];
