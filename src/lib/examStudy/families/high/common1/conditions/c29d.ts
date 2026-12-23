/**
 * HC10229 제한된 범위에서 항상 성립하는 이차부등식 — 심화중.
 *
 * 축과 꼭짓점의 값이 함께 움직이는 식, 두 범위를 견주는 조건, 이차항의 계수가 문자인 끝없는 범위, 두 함수의 최댓값과
 * 최솟값을 견주는 조건, 움직이는 범위, 이차항의 계수가 문자인 해를 가질 조건을 다룬다. 문항마다 판단이 둘 이상이다.
 */
import { E, eq, need, put, rat, res, val } from "../../check";
import { spec, type HighSpec } from "../../spec";
import {
  atK,
  endsOf,
  highEnd,
  intAbove,
  integersIn,
  kOnSpan,
  lowEnd,
  Qn,
  qNum,
  regionText,
  spanN,
  spanOn,
  tri,
  zerosOf,
  type Piece,
} from "./check";
import { SOLVE_QUAD } from "./c28a";
import { and as kAnd, not as kNot, setT, type KSet } from "./c31kit";
import { axisOf, endFacts } from "./c29a";
import {
  H_AXIS,
  H_MINMAX,
  at,
  countBetween,
  intAboveN,
  kc,
  quadK,
  quadN,
  side,
  vtxK,
} from "./c29kit";
import {
  after,
  ft,
  linK,
  outsideT,
  pairT,
  pick,
  polyT,
  rangeT,
  sgn,
} from "./kit";

/** 범위 조각의 끝을 사실로 */
const endsAsFacts = (ps: readonly Piece[]) => endsOf(ps).map(rat);

/* ── 수의 구간(저작 전용) ── */
/** [아래 끝, 포함, 위 끝, 포함]. 끝없는 쪽은 ±Infinity */
type Iv = readonly [number, boolean, number, boolean];
const ALL: Iv = [-Infinity, false, Infinity, false];
function cap(x: Iv | null, y: Iv | null): Iv | null {
  if (!x || !y) return null;
  const lo = Math.max(x[0], y[0]);
  const loIn =
    lo === x[0] && lo === y[0] ? x[1] && y[1] : lo === x[0] ? x[1] : y[1];
  const hi = Math.min(x[2], y[2]);
  const hiIn =
    hi === x[2] && hi === y[2] ? x[3] && y[3] : hi === x[2] ? x[3] : y[3];
  if (lo > hi || (lo === hi && !(loIn && hiIn))) return null;
  return [lo, loIn, hi, hiIn];
}
/** 이어지는 조각들을 하나로. 끊기면 null */
function join(list: readonly (Iv | null)[]): Iv | null {
  const xs = list.filter((x): x is Iv => !!x).sort((p, q) => p[0] - q[0]);
  if (!xs.length) return null;
  const lo = xs[0][0];
  let [, loIn, hi, hiIn] = xs[0];
  for (const x of xs.slice(1)) {
    if (x[0] > hi || (x[0] === hi && !x[1] && !hiIn)) return null;
    if (x[0] === lo) loIn = loIn || x[1];
    if (x[2] > hi) [hi, hiIn] = [x[2], x[3]];
    else if (x[2] === hi) hiIn = hiIn || x[3];
  }
  return [lo, loIn, hi, hiIn];
}
/** s k + t rel 0 을 만족시키는 k */
function linIv(s: number, t: number, strict: boolean): Iv | null {
  if (s === 0) return (strict ? t > 0 : t >= 0) ? ALL : null;
  const r = -t / s;
  return s > 0 ? [r, !strict, Infinity, false] : [-Infinity, false, r, !strict];
}
const nice = (v: number) =>
  [1, 2, 3, 4, 5, 6, 7, 8, 9].some(
    (d) => Math.abs(v * d - Math.round(v * d)) < 1e-9,
  );
const bounded = (x: Iv | null): x is Iv =>
  !!x && Number.isFinite(x[0]) && Number.isFinite(x[2]);
const ivT = (x: Iv, k = "k") =>
  rangeT(
    Number.isFinite(x[0]) ? [x[0], x[1]] : null,
    Number.isFinite(x[2]) ? [x[2], x[3]] : null,
    k,
  );

export const c29d: readonly HighSpec[] = [
  spec({
    key: "moving-axis-vertex-quadratic-range-ends",
    format: "객관식",
    difficulty: "심화중",
    title:
      "축과 꼭짓점의 값이 함께 움직이는 이차식이 닫힌 범위에서 항상 성립하도록 하는 k의 범위의 양 끝",
    ability: "problem_solving",
    plan: "축 x=k가 범위의 왼쪽, 안, 오른쪽에 있는 세 경우로 나누어 최솟값을 정하고, 축이 범위 안일 때는 꼭짓점에서의 값이 k의 이차식이므로 이차부등식을 푼 뒤 세 경우를 모은다.",
    why: "축의 위치로 경우를 나누는 일, 꼭짓점에서의 값에 대한 k의 이차부등식을 경우의 범위와 함께 푸는 일, 세 경우를 모으는 일을 판단한다.",
    concepts: [1],
    pre: [H_MINMAX, H_AXIS, SOLVE_QUAD],
    prompt: [
      "$@\\le x\\le @$인 모든 실수 $x$에 대하여 이차부등식 $@\\ge 0$이 성립하도록 하는 실수 $k$의 값의 범위가 $\\alpha\\le k\\le \\beta$일 때, $\\alpha+\\beta$의 값은?",
      "$@\\le x\\le @$인 모든 실수 $x$에 대하여 이차부등식 $@>0$이 성립하도록 하는 실수 $k$의 값의 범위가 $\\alpha<k<\\beta$일 때, $\\alpha+\\beta$의 값은?",
      "$@\\le x\\le @$인 모든 실수 $x$에 대하여 이차부등식 $@\\ge 0$이 성립하도록 하는 실수 $k$의 값의 범위가 $\\alpha\\le k\\le \\beta$일 때, $\\beta-\\alpha$의 값은?",
      "$@\\le x\\le @$인 모든 실수 $x$에 대하여 이차부등식 $@>0$이 성립하도록 하는 실수 $k$의 값의 범위가 $\\alpha<k<\\beta$일 때, $\\beta-\\alpha$의 값은?",
    ],
    args: [
      [0, -1, 4, -1, 6, 0],
      [1, -2, 2, 3, 4, 4],
      [2, -3, 3, -2, 8, 2],
      [0, 0, 5, 2, 3, 1],
      [3, -3, 4, -3, 4, 3],
    ] as [
      form: number,
      a: number,
      b: number,
      p: number,
      q: number,
      under: number,
    ][],
    make(
      form: number,
      a: number,
      b: number,
      p: number,
      q: number,
      under: number,
    ) {
      const strict = form % 2 === 1;
      const sum = form < 2;
      const of = (x: Iv) => (sum ? x[0] + x[2] : x[2] - x[0]);
      const opT = (x: Iv) =>
        sum
          ? `${ft(x[0])}+${x[2] < 0 ? `(${ft(x[2])})` : ft(x[2])}`
          : `${ft(x[2])}-${x[0] < 0 ? `(${ft(x[0])})` : ft(x[0])}`;
      const sD = Math.sqrt(p * p + 4 * q);
      need(
        Number.isInteger(sD) && sD > 0,
        "꼭짓점의 조건의 경계가 정수가 아닙니다.",
      );
      const [r1, r2] = [(p - sD) / 2, (p + sD) / 2];
      const vb: Iv = [r1, !strict, r2, !strict];
      const [sa, ta] = [p - 2 * a, a * a + q];
      const [sb, tb] = [p - 2 * b, b * b + q];
      const A = cap([-Infinity, false, a, false], linIv(sa, ta, strict));
      const B = cap([a, true, b, true], vb);
      const C = cap([b, false, Infinity, false], linIv(sb, tb, strict));
      const joined = join([A, B, C]);
      need(bounded(joined), "k의 범위가 한 조각의 유계 구간이 아닙니다.");
      const ans = joined as Iv;
      const ends = cap(linIv(sa, ta, strict), linIv(sb, tb, strict));
      need(
        of(vb) !== of(ans) && (!bounded(ends) || of(ends) !== of(ans)),
        "꼭짓점만 보거나 끝만 보아도 같은 답이 나옵니다.",
      );
      const fT = `x^2-2kx${linK(p, q).replace(/^(?!-)/, "+")}`;
      const [r, opp] = strict ? [">", "<"] : ["\\ge ", "\\le "];
      const caseT = (
        s: number,
        t: number,
        dom: Iv,
        got: Iv | null,
        at: number,
        side: string,
      ) => {
        const sol = linIv(s, t, strict);
        const solT =
          sol === ALL
            ? "모든 $k$에서 성립하고"
            : sol
              ? `$${ivT(sol)}$이고`
              : "성립하는 $k$가 없고";
        return `$${ivT(dom)}$이면 축이 범위의 ${side}에 있으므로 최솟값은 $f(${at})=${linK(s, t)}$이다. $${linK(s, t)}${r}0$에서 ${solT}, $${ivT(dom)}$와 함께 보면 ${got ? `$${ivT(got)}$이다` : "이를 만족시키는 $k$는 없다"}.`;
      };
      const wrongs: [Iv | null, string][] = [
        [vb, `범위를 보지 않고 꼭짓점에서의 값만으로 $${ivT(vb)}$로 보았다`],
        [
          bounded(ends) ? ends : null,
          `양 끝에서의 값만 보고 축이 범위 안에 있는 경우를 빠뜨려 $${bounded(ends) ? ivT(ends) : ""}$로 보았다`,
        ],
        [join([B, C]), `$k<${a}$인 경우를 빠뜨렸다`],
        [join([A, B]), `$k>${b}$인 경우를 빠뜨렸다`],
        [
          join([A, vb, C]),
          `축이 범위 안에 있을 때 얻은 $${ivT(vb)}$를 $${a}\\le k\\le ${b}$와 함께 보지 않았다`,
        ],
        [join([A, C]), `축이 범위 안에 있는 경우를 빠뜨렸다`],
        [
          join([
            cap([-Infinity, false, a, false], linIv(sb, tb, strict)),
            B,
            cap([b, false, Infinity, false], linIv(sa, ta, strict)),
          ]),
          `축이 범위의 왼쪽에 있을 때 최솟값을 $f(${b})$로, 오른쪽에 있을 때 $f(${a})$로 바꾸어 잡았다`,
        ],
        [
          join([
            A,
            cap([a, true, b, true], [-Infinity, false, r1, strict]),
            cap([a, true, b, true], [r2, strict, Infinity, false]),
            C,
          ]),
          `$${polyT([1, -p, -q], "k")}${opp}0$을 풀 때 부등호의 방향을 거꾸로 읽었다`,
        ],
        [
          join([
            cap([-Infinity, false, a, false], linIv(p + 2 * a, ta, strict)),
            B,
            cap([b, false, Infinity, false], linIv(p + 2 * b, tb, strict)),
          ]),
          `양 끝에서의 값을 계산할 때 $-2kx$의 부호를 바꾸어 넣었다`,
        ],
        [
          join([A, B, cap([b, false, Infinity, false], linIv(sa, ta, strict))]),
          `축이 범위의 오른쪽에 있을 때도 최솟값을 $f(${a})$로 잡았다`,
        ],
        [
          join([
            cap([-Infinity, false, a, false], linIv(sb, tb, strict)),
            B,
            C,
          ]),
          `축이 범위의 왼쪽에 있을 때도 최솟값을 $f(${b})$로 잡았다`,
        ],
        [B, `축이 범위 밖에 있는 두 경우를 빠뜨렸다`],
        [
          join([vb, C]),
          `$k<${a}$인 경우를 빠뜨렸고, 축이 범위 안에 있을 때 얻은 $${ivT(vb)}$를 $${a}\\le k\\le ${b}$와 함께 보지 않았다`,
        ],
        [
          join([A, vb]),
          `$k>${b}$인 경우를 빠뜨렸고, 축이 범위 안에 있을 때 얻은 $${ivT(vb)}$를 $${a}\\le k\\le ${b}$와 함께 보지 않았다`,
        ],
        [
          join([
            cap([-Infinity, false, a, false], linIv(sa, q, strict)),
            B,
            cap([b, false, Infinity, false], linIv(sb, q, strict)),
          ]),
          `양 끝에서의 값을 계산할 때 $x^2$의 값을 빠뜨렸다`,
        ],
        [
          join([
            A,
            ...(() => {
              const d = p * p - 4 * q;
              if (d < 0) return [cap([a, true, b, true], ALL)];
              const [u, w] = [(-p - Math.sqrt(d)) / 2, (-p + Math.sqrt(d)) / 2];
              return [
                cap([a, true, b, true], [-Infinity, false, u, !strict]),
                cap([a, true, b, true], [w, !strict, Infinity, false]),
              ];
            })(),
            C,
          ]),
          `완전제곱식으로 고칠 때 $k^2$을 빼지 않고 더하여 꼭짓점에서의 값을 $${polyT([1, p, q], "k")}$로 보았다`,
        ],
        [
          cap(cap(linIv(sa, ta, strict), vb), linIv(sb, tb, strict)),
          `세 경우에서 얻은 범위를 모으지 않고 세 조건을 모두 만족시키는 $k$를 찾았다`,
        ],
      ];
      const list = wrongs
        .filter(
          (w): w is [Iv, string] =>
            bounded(w[0]) && nice(w[0][0]) && nice(w[0][2]),
        )
        .map(([x, why]): [number, string] => [
          of(x),
          why.endsWith(`$${ivT(x)}$로 보았다`)
            ? `${why}. 그러면 $${opT(x)}=${ft(of(x))}$이다.`
            : `${why}. 그러면 $${ivT(x)}$에서 $${opT(x)}=${ft(of(x))}$이다.`,
        ]);
      return {
        branch: A
          ? "왼쪽 끝의 경우가 답에 들어감"
          : "오른쪽 끝의 경우가 답에 들어감",
        form,
        slots: [a, b, fT],
        answer: `$${ft(of(ans))}$`,
        steps: [
          `$f(x)=${fT}$라 하면 $f(x)=(x-k)^2-k^2${linK(p, q).replace(/^(?!-)/, "+")}$이므로 그래프는 아래로 볼록하고 축은 직선 $x=k$이다. 범위에서의 최솟값이 ${strict ? "양수" : "$0$ 이상"}이면 되므로, 축이 범위의 어디에 있는지로 나누어 최솟값을 구한다.`,
          caseT(sa, ta, [-Infinity, false, a, false], A, a, "왼쪽"),
          `$${a}\\le k\\le ${b}$이면 축이 범위 안에 있으므로 최솟값은 $f(k)=${polyT([-1, p, q], "k")}$이다. $${polyT([-1, p, q], "k")}${r}0$, 곧 $${polyT([1, -p, -q], "k")}${opp}0$에서 $${ivT(vb)}$이고, $${a}\\le k\\le ${b}$와 함께 보면 ${B ? `$${ivT(B)}$이다` : "이를 만족시키는 $k$는 없다"}.`,
          caseT(sb, tb, [b, false, Infinity, false], C, b, "오른쪽"),
          `세 경우를 모으면 $${ivT(ans)}$이므로 $\\alpha=${ft(ans[0])}$, $\\beta=${ft(ans[2])}$이고 $${sum ? "\\alpha+\\beta" : "\\beta-\\alpha"}=${ft(of(ans))}$이다.`,
        ],
        wrong: pick(of(ans), list, under),
      };
    },
    check([a, b, f], form) {
      const g = E(f);
      const ps = kOnSpan(
        g,
        form % 2 === 1 ? ">" : "\\ge",
        spanN(a, true, b, true),
        "all",
        true,
      );
      need(ps.length === 1, "범위가 한 조각이 아닙니다.");
      const [lo, hi] = endsOf(ps);
      const vert = put(g, "x", E("k"));
      return res(rat(form < 2 ? lo.add(hi) : hi.sub(lo)), [
        ...endFacts(g, [a, b]),
        eq("f(k)", vert),
        ...endsAsFacts(ps),
      ]);
    },
  }),
  spec({
    key: "holds-on-one-range-not-other-integer-count",
    format: "객관식",
    difficulty: "심화중",
    title:
      "한 범위에서는 항상 성립하지만 다른 범위에서는 항상 성립하지는 않는 상수항 k가 되는 정수의 개수",
    ability: "problem_solving",
    plan: "두 범위마다 축이 범위 안에 있는지를 보아 최솟값이나 최댓값이 생기는 곳을 정하고, «항상 성립하지는 않는다»를 «성립하지 않는 x가 있다»로 바꾸어 두 조건을 합친다.",
    why: "두 범위에서 극값이 생기는 자리를 각각 정하는 일과, 항상 성립하지는 않는다는 조건을 부등식으로 바꾸는 일과, 등호를 가리는 일을 판단한다.",
    concepts: [1],
    pre: [H_MINMAX, H_AXIS],
    prompt: [
      "이차부등식 $@\\ge 0$이 $@\\le x\\le @$인 모든 실수 $x$에 대하여 성립하지만 $@\\le x\\le @$인 모든 실수 $x$에 대하여 성립하지는 않도록 하는 정수 $k$의 개수는?",
      "이차부등식 $@>0$이 $@\\le x\\le @$인 모든 실수 $x$에 대하여 성립하지만 $@\\le x\\le @$인 모든 실수 $x$에 대하여 성립하지는 않도록 하는 정수 $k$의 개수는?",
      "이차부등식 $@\\le 0$이 $@\\le x\\le @$인 모든 실수 $x$에 대하여 성립하지만 $@\\le x\\le @$인 모든 실수 $x$에 대하여 성립하지는 않도록 하는 정수 $k$의 개수는?",
      "이차부등식 $@<0$이 $@\\le x\\le @$인 모든 실수 $x$에 대하여 성립하지만 $@\\le x\\le @$인 모든 실수 $x$에 대하여 성립하지는 않도록 하는 정수 $k$의 개수는?",
    ],
    args: [
      [0, 1, -8, [-3, 0], [-1, 1], 0],
      [2, -1, -4, [2, 4], [-5, 0], 4],
      [0, 1, -2, [-5, -2], [0, 3], 3],
      [3, -1, -6, [-1, 1], [-4, -1], 2],
      [1, 1, 4, [1, 3], [0, 5], 1],
    ] as [
      form: number,
      a: number,
      b: number,
      r1: [number, number],
      r2: [number, number],
      under: number,
    ][],
    make(
      form: number,
      a: number,
      b: number,
      [l1, h1]: [number, number],
      [l2, h2]: [number, number],
      under: number,
    ) {
      const strict = form % 2 === 1;
      need((a === 1) === form < 2, "볼록한 방향과 부등호가 맞지 않습니다.");
      const h = -b / (2 * a);
      const v = (x: number) => at(a, b, 0, x);
      need(
        h !== l1 && h !== h1 && h !== l2 && h !== h2,
        "축이 범위의 끝에 있습니다.",
      );
      need(
        h < l1 || h > h1 || h < l2 || h > h2,
        "축이 두 범위 안에 모두 있으면 극값이 같습니다.",
      );
      /** 범위에서 극값이 생기는 곳과 축에서 먼 끝 */
      const where = (lo: number, hi: number) => {
        const inside = h > lo && h < hi;
        const [near, far] =
          Math.abs(h - lo) < Math.abs(hi - h) ? [lo, hi] : [hi, lo];
        need(
          inside || Math.abs(h - lo) !== Math.abs(hi - h),
          "두 끝이 축에서 같은 거리입니다.",
        );
        return {
          lo,
          hi,
          inside,
          near,
          far,
          e: v(inside ? h : near),
          wrong: v(inside ? near : far),
        };
      };
      const R1 = where(l1, h1);
      const R2 = where(l2, h2);
      const [e1, e2] = [R1.e, R2.e];
      const up = a === 1;
      const loIn = up === !strict;
      const range = (x1: number, x2: number, li = loIn, hi = !loIn) => {
        const [L, U] = up ? [-x1, -x2] : [-x2, -x1];
        return {
          L,
          U,
          li,
          hi,
          n: L < U || (L === U && li && hi) ? countBetween(L, li, U, hi) : 0,
        };
      };
      const ans = range(e1, e2);
      need(ans.n > 0, "정수 k가 없습니다.");
      const fT = quadK(a, b);
      const [r, nr] = up
        ? strict
          ? [">", "\\le "]
          : ["\\ge ", "<"]
        : strict
          ? ["<", "\\ge "]
          : ["\\le ", ">"];
      const ext = up ? "최솟값" : "최댓값";
      const rT = (o: { L: number; U: number; li: boolean; hi: boolean }) =>
        `${ft(o.L)}${o.li ? "\\le " : "<"}k${o.hi ? "\\le " : "<"}${ft(o.U)}`;
      const wrongs: [ReturnType<typeof range>, string][] = [
        [range(e1, e2, true, true), "두 경계를 모두 넣었다"],
        [range(e1, e2, false, false), "두 경계를 모두 뺐다"],
        ...[R1, R2].map((R, i): [ReturnType<typeof range>, string] => {
          const [x1, x2] = i === 0 ? [R.wrong, e2] : [e1, R.wrong];
          const at = `$${R.lo}\\le x\\le ${R.hi}$에서`;
          return [
            range(x1, x2),
            R.inside
              ? `${at} 축이 범위 안에 있는 것을 보지 않고 ${ext}을 양 끝에서의 값 가운데에서 골랐다`
              : `${at} ${ext}을 축에서 먼 끝 $x=${R.far}$에서의 값으로 보았다`,
          ];
        }),
        ...[R1, R2]
          .filter((R) => !R.inside)
          .map((R): [ReturnType<typeof range>, string] => [
            range(R === R1 ? v(h) : e1, R === R1 ? e2 : v(h)),
            `$${R.lo}\\le x\\le ${R.hi}$에서 축이 범위 밖에 있는 것을 보지 않고 ${ext}을 꼭짓점에서의 값으로 보았다`,
          ]),
        [
          range(R1.inside ? e1 : v(R1.far), R2.inside ? e2 : v(R2.far)),
          `축이 범위 밖에 있는 범위에서 ${ext}을 축에서 먼 끝에서의 값으로 보았다`,
        ],
        [
          range(e1, v(R2.far)),
          `«항상 성립하지는 않는다»를 «모든 $x$에서 성립하지 않는다»로 읽었다`,
        ],
      ];
      const list = wrongs.map(([o, why]): [number, string] => [
        o.n,
        `${why}. 그러면 ${o.n ? `$${rT(o)}$에서 정수 $k$는 $${o.n}$개이다` : "조건을 만족시키는 정수 $k$가 없다"}.`,
      ]);
      if (Number.isInteger(ans.L) && Number.isInteger(ans.U))
        list.push([
          ans.U - ans.L,
          `$${rT(ans)}$에서 정수의 개수를 두 끝의 차로 세어 $${ans.U - ans.L}$개로 보았다.`,
        ]);
      const first = intAboveN(ans.L, ans.li);
      const extT = (R: typeof R1) => {
        const ends = `$f(${R.lo})=${kc(v(R.lo))}$, $f(${R.hi})=${kc(v(R.hi))}$`;
        return R.inside
          ? `$${R.lo}\\le x\\le ${R.hi}$에서는 축이 범위 안에 있으므로 양 끝에서의 값 ${ends}보다 꼭짓점에서의 값 $${kc(R.e)}$이 더 ${up ? "작고" : "크고"}, ${ext}은 $${kc(R.e)}$이다.`
          : `$${R.lo}\\le x\\le ${R.hi}$에서는 축이 범위의 ${side(h > R.hi)}에 있다. 양 끝에서의 값이 ${ends}이므로 ${ext}은 축에 가까운 끝 $x=${R.near}$에서의 값 $${kc(R.e)}$이다.`;
      };
      return {
        branch: R1.inside
          ? "축이 첫째 범위 안"
          : R2.inside
            ? "축이 둘째 범위 안"
            : "축이 두 범위 밖",
        form,
        slots: [fT, l1, h1, l2, h2],
        answer: `$${ans.n}$`,
        steps: [
          `$f(x)=${fT}$라 하면 $f(x)=${vtxK(a, h, -a * h * h)}$이므로 그래프는 ${up ? "아래로" : "위로"} 볼록하고 축은 직선 $x=${ft(h)}$이다.`,
          `${extT(R1)} 이 범위에서 항상 성립하려면 $${kc(e1)}${r}0$이다.`,
          `${extT(R2)} 이 범위에서 항상 성립하지는 않는다는 것은 성립하지 않는 $x$가 있다는 것이므로 $${kc(e2)}${nr}0$이다.`,
          `두 조건을 합치면 $${rT(ans)}$이므로 정수 $k$는 $${first}$부터 $${first + ans.n - 1}$까지 $${ans.n}$개이다.`,
        ],
        wrong: pick(ans.n, list, under),
      };
    },
    check([f, l1, h1, l2, h2], form) {
      const g = E(f);
      const rel = (["\\ge", ">", "\\le", "<"] as const)[form];
      const one = kOnSpan(g, rel, spanN(l1, true, h1, true), "all", true);
      const two = kOnSpan(g, rel, spanN(l2, true, h2, true), "all", true);
      const up = form < 2;
      const [p1, p2] = up
        ? [lowEnd(one), lowEnd(two)]
        : [highEnd(one), highEnd(two)];
      const piece: Piece = up
        ? { lo: p1.v, loIn: p1.inc, hi: p2.v, hiIn: !p2.inc }
        : { lo: p2.v, loIn: !p2.inc, hi: p1.v, hiIn: p1.inc };
      return res(integersIn([piece]).length, [
        rat(p1.v),
        rat(p2.v),
        ...endFacts(g, [l1, h1]),
        ...endFacts(g, [l2, h2]),
      ]);
    },
  }),
  spec({
    key: "two-variables-max-below-min-extreme",
    format: "단답형",
    difficulty: "심화중",
    title:
      "두 범위에서 따로 고른 두 수에 대하여 한 이차함수의 값이 다른 이차함수의 값보다 항상 크지 않도록 하는 k의 최댓값 또는 최솟값",
    ability: "problem_solving",
    plan: "두 수를 따로 고를 수 있으므로 한 함수의 범위에서의 최댓값이 다른 함수의 범위에서의 최솟값보다 크지 않으면 되고, 두 함수마다 축이 범위 안에 있는지를 보아 그 값을 구한다.",
    why: "조건을 «최댓값이 최솟값보다 크지 않다»로 바꾸는 일과, 두 함수의 최댓값과 최솟값이 생기는 곳을 각각 정하는 일을 판단한다.",
    concepts: [1],
    pre: [H_MINMAX, H_AXIS],
    prompt: [
      "두 이차함수 $f(x)=@$, $g(x)=@$에 대하여 $@\\le x_1\\le @$, $@\\le x_2\\le @$인 모든 실수 $x_1$, $x_2$에 대하여 부등식 $f(x_1)\\le g(x_2)$가 성립하도록 하는 실수 $k$의 최댓값을 구하시오.",
      "두 이차함수 $f(x)=@$, $g(x)=@$에 대하여 $@\\le x_1\\le @$, $@\\le x_2\\le @$인 모든 실수 $x_1$, $x_2$에 대하여 부등식 $f(x_1)\\le g(x_2)$가 성립하도록 하는 실수 $k$의 최솟값을 구하시오.",
    ],
    args: [
      [0, 2, [-2, 3], -4, [-1, 1], 3],
      [1, -6, [-4, -1], 2, [-2, 2], 1],
      [0, -4, [1, 4], 6, [-5, 0], -2],
      [1, 3, [2, 4], -2, [2, 5], 4],
      [0, -1, [-3, 1], -5, [1, 5], 6],
    ] as [
      form: number,
      p: number,
      r1: [number, number],
      q: number,
      r2: [number, number],
      c: number,
    ][],
    make(
      form: number,
      p: number,
      [a, b]: [number, number],
      q: number,
      [c, d]: [number, number],
      cst: number,
    ) {
      // f(x) = -x^2 + p x (+ k 또는 상수), g(x) = x^2 + q x (+ 상수 또는 k)
      const kInF = form === 0;
      const fv = (x: number) => -x * x + p * x;
      const gv = (x: number) => x * x + q * x;
      const [hf, hg] = [p / 2, -q / 2];
      need(
        hf !== a && hf !== b && hg !== c && hg !== d,
        "축이 범위의 끝에 있습니다.",
      );
      const near = (h: number, lo: number, hi: number) => {
        return h > lo && h < hi
          ? h
          : Math.abs(h - lo) < Math.abs(hi - h)
            ? lo
            : hi;
      };
      const [xf, xg] = [near(hf, a, b), near(hg, c, d)];
      const [cf, cg] = kInF ? [0, cst] : [cst, 0];
      const M = fv(xf) + cf;
      const m = gv(xg) + cg;
      const ansV = kInF ? m - M : M - m;
      const fT = kInF ? quadK(-1, p) : quadN([-1, p, cst]);
      const gT = kInF ? quadN([1, q, cst]) : quadK(1, q);
      const show = (v: number, hasK: boolean) => (hasK ? kc(v) : ft(v));
      const part = (
        name: string,
        lead: number,
        h: number,
        lo: number,
        hi: number,
        x: number,
        v: (x: number) => number,
        off: number,
        hasK: boolean,
      ) => {
        const what = lead < 0 ? "최댓값" : "최솟값";
        const ends = `$${name}(${lo})=${show(v(lo) + off, hasK)}$, $${name}(${hi})=${show(v(hi) + off, hasK)}$`;
        return h > lo && h < hi
          ? `$${lo}\\le x\\le ${hi}$에서 $${name}(x)$의 그래프는 ${lead < 0 ? "위로" : "아래로"} 볼록하고 축 $x=${ft(h)}$${after(h)} 범위 안에 있으므로, 양 끝에서의 값 ${ends}보다 꼭짓점에서의 값 $${name}(${ft(h)})=${show(v(h) + off, hasK)}$이 더 ${lead < 0 ? "크다" : "작다"}. 그러므로 ${what}은 $${show(v(h) + off, hasK)}$이다.`
          : `$${lo}\\le x\\le ${hi}$에서 $${name}(x)$의 그래프는 ${lead < 0 ? "위로" : "아래로"} 볼록하고 축 $x=${ft(h)}$${after(h)} 범위의 ${side(h > hi)}에 있다. 양 끝에서의 값이 ${ends}이므로 ${what}은 축에 가까운 끝에서의 값 $${show(v(x) + off, hasK)}$이다.`;
      };
      const [Mt, mt] = [show(M, kInF), show(m, !kInF)];
      return {
        branch: hf > a && hf < b ? "f의 축이 범위 안" : "f의 축이 범위 밖",
        form,
        slots: [fT, gT, a, b, c, d],
        answer: `$${ft(ansV)}$`,
        steps: [
          `$x_1$과 $x_2$는 따로 고를 수 있으므로, $f(x_1)$이 가장 클 때도 $g(x_2)$가 가장 작을 때보다 크지 않아야 한다. 곧 $${a}\\le x\\le ${b}$에서 $f(x)$의 최댓값이 $${c}\\le x\\le ${d}$에서 $g(x)$의 최솟값보다 작거나 같으면 된다.`,
          part("f", -1, hf, a, b, xf, fv, cf, kInF),
          part("g", 1, hg, c, d, xg, gv, cg, !kInF),
          `$${Mt}\\le ${mt}$에서 $k${kInF ? "\\le " : "\\ge "}${ft(ansV)}$이다.`,
          `따라서 $k$의 ${kInF ? "최댓값" : "최솟값"}은 $${ft(ansV)}$이다.`,
        ],
      };
    },
    check([f, g, a, b, c, d], form) {
      const z = (s: string) => {
        const [A, B, C] = tri(E(s));
        return [atK(A, Qn(0)), atK(B, Qn(0)), atK(C, Qn(0))] as const;
      };
      const [, M] = spanOn(z(f), Qn(Number(a)), Qn(Number(b)));
      const [m] = spanOn(z(g), Qn(Number(c)), Qn(Number(d)));
      return res(rat(form === 0 ? m.sub(M) : M.sub(m)), [
        ...endFacts(E(f), [a, b], "f"),
        ...endFacts(E(g), [c, d], "g"),
      ]);
    },
  }),
  spec({
    key: "letter-leading-half-line-moving-axis-minimum",
    format: "단답형",
    difficulty: "심화중",
    title:
      "이차항의 계수가 문자인 부등식이 한쪽으로 끝없는 범위에서 항상 성립하도록 하는 k의 최솟값",
    ability: "problem_solving",
    plan: "k=0과 k<0은 범위의 끝없는 쪽에서 성립하지 않음을 보이고, k>0이면 축 x가 k에 따라 움직이므로 축이 범위 밖인 경우와 안인 경우로 나누어 최솟값의 조건을 세운다.",
    why: "이차항의 계수의 부호를 가리는 일, 축이 범위 안에 있는지로 경우를 나누는 일, 두 경우를 모으는 일을 판단한다.",
    concepts: [1],
    pre: [H_MINMAX, H_AXIS],
    prompt: [
      "$x\\ge @$인 모든 실수 $x$에 대하여 부등식 $@\\ge 0$이 성립하도록 하는 실수 $k$의 최솟값을 구하시오.",
      "$x\\ge @$인 모든 실수 $x$에 대하여 부등식 $@>0$이 성립하도록 하는 정수 $k$의 최솟값을 구하시오.",
      "$x\\le @$인 모든 실수 $x$에 대하여 부등식 $@\\ge 0$이 성립하도록 하는 실수 $k$의 최솟값을 구하시오.",
      "$x\\le @$인 모든 실수 $x$에 대하여 부등식 $@>0$이 성립하도록 하는 정수 $k$의 최솟값을 구하시오.",
    ],
    args: [
      [0, 2, -4, 3],
      [1, 1, -6, 9],
      [2, -1, 8, 6],
      [3, -2, 4, -1],
      [0, 3, -6, 3],
    ] as [form: number, p: number, b: number, c: number][],
    make(form: number, p: number, b: number, c: number) {
      const strict = form % 2 === 1;
      const right = form < 2;
      need(
        right ? p > 0 && b < 0 : p < 0 && b > 0,
        "축이 범위의 끝없는 쪽에 있도록 부호를 맞춥니다.",
      );
      need(b % 2 === 0, "일차항의 계수는 짝수로 둡니다.");
      const h0 = -b / 2;
      const kStar = h0 / p;
      const kE = (-b * p - c) / (p * p);
      const kV = c > 0 ? (h0 * h0) / c : Infinity;
      need(kV !== kStar, "두 경우의 경계가 겹칩니다.");
      const fromV = kV < kStar;
      const v = fromV ? kV : kE;
      const ansV = strict ? intAboveN(v, false) : v;
      const r = strict ? ">" : "\\ge ";
      const ge = r;
      const fT = `kx^2${b < 0 ? "-" : "+"}${Math.abs(b)}x${c < 0 ? "-" : "+"}${Math.abs(c)}`;
      const lin = `${b < 0 ? "-" : ""}${Math.abs(b)}x${c < 0 ? "-" : "+"}${Math.abs(c)}`;
      const far = right ? "$x$의 값이 커지면" : "$x$의 값이 작아지면";
      const side = right ? "\\le " : "\\ge ";
      const axisT = `${h0 < 0 ? "-" : ""}\\dfrac{${Math.abs(h0)}}{k}`;
      const sqIn = `x${h0 < 0 ? "+" : "-"}\\dfrac{${Math.abs(h0)}}{k}`;
      const fp = linK(p * p, b * p + c);
      const endCase = `$k\\ge ${ft(kStar)}$이면 $${axisT}${side}${p}$이므로 축이 범위 밖이나 범위의 끝에 있어, 최솟값은 $f(${p})=${fp}$이다. $${fp}${r}0$에서 $k${ge}${ft(kE)}$이므로, $k\\ge ${ft(kStar)}$와 함께 보면 ${
        kE <= kStar ? `$k\\ge ${ft(kStar)}$이다` : `$k${ge}${ft(kE)}$이다`
      }.`;
      const vtxCase =
        c > 0
          ? `$0<k<${ft(kStar)}$이면 축 $x=${axisT}$${after(h0)} 범위 안에 있으므로 최솟값은 꼭짓점에서의 값 $${c}-\\dfrac{${h0 * h0}}{k}$이다. $${c}-\\dfrac{${h0 * h0}}{k}${r}0$의 양변에 양수 $k$를 곱하면 $${linK(c, -h0 * h0)}${r}0$, 곧 $k${ge}${ft(kV)}$이므로, $0<k<${ft(kStar)}$와 함께 보면 ${
              fromV
                ? `$${ft(kV)}${strict ? "<" : "\\le "}k<${ft(kStar)}$이다`
                : "이를 만족시키는 $k$는 없다"
            }.`
          : `$0<k<${ft(kStar)}$이면 축 $x=${axisT}$${after(h0)} 범위 안에 있으므로 최솟값은 꼭짓점에서의 값 $${c}-\\dfrac{${h0 * h0}}{k}$인데, 이 값은 음수이므로 성립하지 않는다.`;
      const set = `k${strict ? ">" : "\\ge "}${ft(v)}`;
      return {
        branch: fromV
          ? "꼭짓점의 경우가 답을 정함"
          : "범위의 끝의 경우가 답을 정함",
        form,
        slots: [p, fT],
        answer: `$${ft(ansV)}$`,
        steps: [
          `$f(x)=${fT}$라 하면, $k=0$일 때 $f(x)=${lin}$이고 ${far} 이 값은 음수가 되므로 성립하지 않는다. $k<0$이면 그래프가 위로 볼록하여 ${far} $f(x)$의 값이 음수가 되므로 성립하지 않는다.`,
          `$k>0$이면 $f(x)=k\\left(${sqIn}\\right)^2${c < 0 ? "" : "+"}${c}-\\dfrac{${h0 * h0}}{k}$이므로 그래프는 아래로 볼록하고 축은 직선 $x=${axisT}$이다. $k>0$이므로 $${axisT}${side}${p}$인 것은 $k\\ge ${ft(kStar)}$일 때이다.`,
          endCase,
          vtxCase,
          `두 경우를 모으면 $${set}$이므로 ${strict ? `정수 $k$의 최솟값은 $${ft(ansV)}$이다` : `$k$의 최솟값은 $${ft(ansV)}$이다`}.`,
        ],
      };
    },
    check([p, f], form) {
      const span =
        form < 2 ? spanN(p, true, null, false) : spanN(null, false, p, true);
      const ps = kOnSpan(
        E(f),
        form % 2 === 1 ? ">" : "\\ge",
        span,
        "all",
        false,
      );
      need(
        ps.length === 1 && ps[0].hi === null,
        "k의 범위가 위로 끝없는 한 조각이 아닙니다.",
      );
      const lo = lowEnd(ps);
      return res(form % 2 === 1 ? intAbove(lo) : rat(lo.v), [
        rat(lo.v),
        ...endFacts(E(f), [String(p)]),
      ]);
    },
  }),
  spec({
    key: "moving-window-outside-roots-written",
    format: "서술형",
    difficulty: "심화중",
    title:
      "k에 따라 움직이는 두 범위 가운데 한 범위에서는 항상 성립하고 다른 범위에서는 성립하지 않는 x가 있는 이차부등식의 k의 범위",
    ability: "reasoning",
    plan: "이차부등식의 해를 먼저 구하고, 앞의 범위는 해의 두 조각 가운데 한쪽에 통째로 들어가야 함을, 뒤의 범위는 그렇게 되지 않아야 함을 써서 두 조건을 세운 뒤 공통부분을 구한다.",
    why: "부등식의 해를 구하는 일, 범위가 해의 어느 조각에 들어가는지로 경우를 나누는 일, «성립하지 않는 x가 있다»를 «항상 성립한다»의 부정으로 읽고 등호를 뒤집는 일, 두 조건의 공통부분을 구하는 일을 판단한다.",
    concepts: [1],
    pre: [SOLVE_QUAD],
    prompt: [
      "$k$에 따라 움직이는 두 범위 $@\\le x\\le @$, $@\\le x\\le @$에 대하여, 앞의 범위에 속하는 모든 실수 $x$에서 이차부등식 $@>0$이 성립하고, 뒤의 범위에는 이 부등식이 성립하지 않는 $x$가 있도록 하는 실수 $k$의 값의 범위를 구하고, 그 과정을 서술하시오.",
      "$k$에 따라 움직이는 두 범위 $@\\le x\\le @$, $@\\le x\\le @$에 대하여, 앞의 범위에 속하는 모든 실수 $x$에서 이차부등식 $@\\ge 0$이 성립하고, 뒤의 범위에는 이 부등식이 성립하지 않는 $x$가 있도록 하는 실수 $k$의 값의 범위를 구하고, 그 과정을 서술하시오.",
      "$k$에 따라 움직이는 두 범위 $@\\le x\\le @$, $@\\le x\\le @$에 대하여, 앞의 범위에 속하는 모든 실수 $x$에서 이차부등식 $@<0$이 성립하고, 뒤의 범위에는 이 부등식이 성립하지 않는 $x$가 있도록 하는 실수 $k$의 값의 범위를 구하고, 그 과정을 서술하시오.",
      "$k$에 따라 움직이는 두 범위 $@\\le x\\le @$, $@\\le x\\le @$에 대하여, 앞의 범위에 속하는 모든 실수 $x$에서 이차부등식 $@\\le 0$이 성립하고, 뒤의 범위에는 이 부등식이 성립하지 않는 $x$가 있도록 하는 실수 $k$의 값의 범위를 구하고, 그 과정을 서술하시오.",
    ],
    args: [
      [0, 1, [-1, 3], -1, 3, 1, 4],
      [1, 1, [2, 5], 1, 1, 2, 3],
      [2, -1, [-3, 2], 2, 1, 4, 1],
      [3, -2, [1, 4], -1, 4, 0, 6],
      [0, 2, [-4, 1], 3, -1, 5, 1],
    ] as [
      form: number,
      a: number,
      roots: [number, number],
      u: number,
      w: number,
      u2: number,
      w2: number,
    ][],
    make(
      form: number,
      a: number,
      [r1, r2]: [number, number],
      u: number,
      w: number,
      u2: number,
      w2: number,
    ) {
      const strict = form % 2 === 0;
      need(a > 0 === form < 2, "볼록한 방향과 부등호가 맞지 않습니다.");
      need(
        r1 < r2 && -u < w && u !== 0 && w !== 0,
        "근의 차례나 범위가 맞지 않습니다.",
      );
      const cs = [a, -a * (r1 + r2), a * r1 * r2];
      need(cs.every(Number.isInteger), "계수가 정수가 아닙니다.");
      const fT = polyT(cs, "x");
      const end = (d: number) =>
        d === 0 ? "k" : `k${d > 0 ? "+" : "-"}${Math.abs(d)}`;
      const [loT, hiT] = [end(-u), end(w)];
      const rel = ([">", "\\ge ", "<", "\\le "] as const)[form];
      const [lt, gt] = strict ? ["<", ">"] : ["\\le ", "\\ge "];
      // 앞의 범위가 해의 한쪽에 통째로 들어갈 조건과, 뒤의 범위가 그렇지 않을 조건
      const [L, U] = [r1 - w, r2 + u];
      const [L2, U2] = [r1 - w2, r2 + u2];
      need(L < U && L2 < U2, "두 경우가 겹칩니다.");
      need(-u2 < w2, "뒤의 범위가 한 점입니다.");
      const fit = (l: number, h: number): KSet => [
        [-Infinity, false, l, !strict],
        [h, !strict, Infinity, false],
      ];
      const A = fit(L, U);
      const B = kNot(fit(L2, U2));
      const S = kAnd(A, B);
      need(S.length > 0, "k가 없습니다.");
      need(
        kAnd(A, kNot(B)).length > 0 && kAnd(B, kNot(A)).length > 0,
        "한 조건만으로 답이 정해집니다.",
      );
      const ans = setT(S);
      const [lo2T, hi2T] = [end(-u2), end(w2)];
      const sol = outsideT(r1, r2, !strict);
      if (!Number.isInteger(r1) || !Number.isInteger(r2))
        need(
          a === 2 && Number.isInteger(r1) && Number.isInteger(2 * r2),
          "분수 근은 이차항의 계수가 2일 때 큰 근 하나만 둡니다.",
        );
      const twoX = Number.isInteger(r2)
        ? `${a}${pairT(r1, r2)}`
        : `(x${sgn(-r1)})(2x${sgn(-2 * r2)})`;
      const solveT =
        a === 1
          ? `$${fT}${rel}0$의 좌변을 인수분해하면 $${pairT(r1, r2)}${rel}0$이므로 해는 ${sol}이다.`
          : a > 0
            ? `$${fT}${rel}0$의 좌변을 인수분해하면 $${twoX}${rel}0$이므로 해는 ${sol}이다.`
            : `$${fT}${rel}0$의 양변을 $${a}$로 나누면 부등호의 방향이 바뀌어 $${polyT([1, -(r1 + r2), r1 * r2], "x")}${gt}0$이고, 좌변을 인수분해하면 $${pairT(r1, r2)}${gt}0$이므로 해는 ${sol}이다.`;
      const [oLe, oGe] = strict ? ["\\le ", "\\ge "] : ["<", ">"];
      const ext = a > 0 ? "최솟값" : "최댓값";
      /** 수(분수는 분자)로 끝나는 식 뒤의 «로/으로» — 받침이 ㄹ 이 아닌 영 · 삼 · 육 뒤에만 «으로» */
      const ro = (v: number) => {
        const abs = Math.abs(v);
        let num = abs;
        if (!Number.isInteger(abs))
          for (let d = 2; d <= 1000; d++)
            if (Math.abs(abs * d - Math.round(abs * d)) < 1e-9) {
              num = Math.round(abs * d);
              break;
            }
        return "036".includes(String(num).at(-1)!) ? "으로" : "로";
      };
      const flipB = strict
        ? `$${rangeT([L2, true], [U2, true])}$`
        : `$${rangeT([L2, false], [U2, false])}$`;
      const wrongB = strict
        ? `$${rangeT([L2, false], [U2, false])}$`
        : `$${rangeT([L2, true], [U2, true])}$`;
      return {
        branch: S.length === 2 ? "두 조각이 남음" : "한 조각만 남음",
        form,
        slots: [loT, hiT, lo2T, hi2T, fT],
        answer: ans,
        steps: [
          [
            solveT,
            "좌변을 인수분해하였으나 해를 바르게 쓰지 못했다.",
            `해를 구하지 않고 움직이는 범위에서 좌변의 ${a > 0 ? "최솟값" : "최댓값"}을 축의 위치로 나누어 구해 조건을 세워도, 뒤의 기준에서 같은 $k$의 범위를 얻으면 만점이다.`,
            a > 0
              ? `해를 두 근 사이로 잡아 $${rangeT([r1, !strict], [r2, !strict], "x")}$로 보았다.`
              : `음수로 나누면서 부등호의 방향을 바꾸지 않아 해를 $${rangeT([r1, !strict], [r2, !strict], "x")}$로 보았다.`,
          ],
          `두 범위는 모두 끊어지지 않은 한 구간이므로, 한 범위의 모든 $x$가 해가 되는 것은 그 범위 전체가 $x${lt}${ft(r1)}$ 쪽에 있거나 $x${gt}${ft(r2)}$ 쪽에 있을 때뿐이다.`,
          [
            `앞의 범위 $${loT}\\le x\\le ${hiT}$ 전체가 $x${lt}${ft(r1)}$ 쪽에 있으려면 $${hiT}${lt}${ft(r1)}$, 곧 $k${lt}${ft(L)}$이고, $x${gt}${ft(r2)}$ 쪽에 있으려면 $${loT}${gt}${ft(r2)}$, 곧 $k${gt}${ft(U)}$이다. 따라서 앞의 조건은 ${setT(A)}이다.`,
            "앞의 범위가 해의 한쪽에 있어야 함은 밝혔으나 두 경우 가운데 한 경우만 바르게 세웠다.",
            `수직선에 해와 앞의 범위를 함께 그려 읽거나, 좌변의 ${ext}으로 같은 범위를 얻어도 만점이다.`,
            `$x${lt}${ft(r1)}$ 쪽의 조건을 범위의 왼쪽 끝으로 세워 $${loT}${lt}${ft(r1)}$${after(r1, "을를")} 조건으로 놓았다.`,
          ],
          [
            `뒤의 범위 $${lo2T}\\le x\\le ${hi2T}$에 성립하지 않는 $x$가 있다는 것은, 이 범위의 모든 $x$에서 성립하지는 않는다는 것이다. 모든 $x$에서 성립하는 $k$는 같은 방법으로 $k${lt}${ft(L2)}$ 또는 $k${gt}${ft(U2)}$이므로, 뒤의 조건은 그 나머지 ${flipB}이다.`,
            "«성립하지 않는 $x$가 있다»를 «모든 $x$에서 성립하지는 않는다»로 바꾸었으나 그 $k$의 범위를 바르게 구하지 못했다.",
            `뒤의 범위가 두 근 사이 $${rangeT([r1, strict], [r2, strict], "x")}$와 겹칠 조건 $${lo2T}${oLe}${ft(r2)}$, $${hi2T}${oGe}${ft(r1)}$${after(r1, "을를")} 바로 세우거나, 좌변의 ${ext}으로 같은 범위를 얻어도 만점이다.`,
            `나머지를 잡으면서 등호를 거꾸로 다루어 뒤의 조건을 ${wrongB}${ro(U2)} 놓았다.`,
          ],
          [
            `두 조건 ${setT(A)}${after(U) === "가" ? "와" : "과"} ${flipB}의 공통부분을 구하면, 구하는 $k$의 값의 범위는 ${ans}이다.`,
            "두 조건을 세웠으나 공통부분을 바르게 구하지 못했다.",
            "두 조건을 수직선에 함께 나타내어 겹치는 부분을 읽어도 된다.",
            "두 조건의 공통부분이 아니라 합을 답으로 썼다.",
          ],
        ],
      };
    },
    check([loT, hiT, lo2T, hi2T, f], form) {
      const rel = ([">", "\\ge", "<", "\\le"] as const)[form];
      const g = E(f);
      const off = (t: string) => qNum(val(put(E(t), "k", rat(Qn(0)))));
      const moved = put(g, "x", E("x+k"));
      const all = (lo: string, hi: string) =>
        kOnSpan(moved, rel, spanN(off(lo), true, off(hi), true), "all", true);
      const toSet = (ps: readonly Piece[]): KSet =>
        ps.map((p) => [
          p.lo === null ? -Infinity : qNum(p.lo),
          p.loIn,
          p.hi === null ? Infinity : qNum(p.hi),
          p.hiIn,
        ]);
      const A = toSet(all(loT, hiT));
      const S = kAnd(A, kNot(toSet(all(lo2T, hi2T))));
      need(S.length > 0, "k가 없습니다.");
      const xs = [...zerosOf(g, "x").exact].sort((p, q) => p.cmp(q));
      const ends = (s: KSet) => s.flatMap(([l, , h]) => [l, h]).filter(Number.isFinite).map((v) => rat(Qn(v)));
      return res(setT(S), xs.map(rat), ends(A), ends(kNot(toSet(all(lo2T, hi2T)))), ends(S));
    },
  }),
  spec({
    key: "letter-leading-has-solution-closed-range-written",
    format: "서술형",
    difficulty: "심화중",
    title:
      "이차항의 계수가 문자인 부등식을 만족시키는 x가 닫힌 범위에 적어도 하나 있도록 하는 k의 범위",
    ability: "reasoning",
    plan: "해가 범위에 있으려면 범위에서의 최댓값이 조건을 만족시키면 되므로, k의 부호로 나누고 k<0이면 축이 범위 안에 있는지로 다시 나누어 최댓값을 구한다.",
    why: "이차항의 계수의 부호로 경우를 나누는 일, k<0일 때 축의 위치를 k의 범위로 바꾸는 일, 음수를 곱하거나 나눌 때 부등호의 방향을 바꾸는 일을 판단한다.",
    concepts: [2],
    pre: [H_MINMAX, H_AXIS],
    prompt: [
      "부등식 $@>0$을 만족시키는 $x$가 $@\\le x\\le @$인 범위에 적어도 하나 있도록 하는 실수 $k$의 값의 범위를 구하고, 그 과정을 서술하시오.",
      "부등식 $@\\ge 0$을 만족시키는 $x$가 $@\\le x\\le @$인 범위에 적어도 하나 있도록 하는 실수 $k$의 값의 범위를 구하고, 그 과정을 서술하시오.",
    ],
    args: [
      [0, 2, 8, -12],
      [1, -1, -6, -9],
      [0, -2, -16, -20],
      [1, -1, -8, -2],
      [0, -2, -8, -24],
    ] as [form: number, m: number, b: number, c: number][],
    make(form: number, m: number, b: number, c: number) {
      const strict = form === 0;
      need(
        c < 0 && m !== 0 && Math.sign(b) === Math.sign(m) && b % 2 === 0,
        "f(0)이 음수이고 축이 범위 쪽에 있도록 부호를 맞춥니다.",
      );
      const [lo, hi] = m > 0 ? [0, m] : [m, 0];
      const r = strict ? ">" : "\\ge ";
      const flip = strict ? "<" : "\\le ";
      const h0 = -b / 2;
      const kE = (-b * m - c) / (m * m);
      const kS = -b / (2 * m);
      const kV = (h0 * h0) / c;
      need(kE !== 0 && kE !== kS && kV !== kS, "경계가 겹칩니다.");
      const zeroOk = strict ? kE < 0 : kE <= 0;
      const fromV = kV < kS;
      const v = fromV ? kV : kE;
      const ans = `$${rangeT([v, !strict], null)}$`;
      const fT = `kx^2${b < 0 ? "-" : "+"}${Math.abs(b)}x-${-c}`;
      const fm = linK(m * m, b * m + c);
      const axisT = `${h0 < 0 ? "-" : ""}\\dfrac{${Math.abs(h0)}}{k}`;
      const vT = `${c}-\\dfrac{${h0 * h0}}{k}`;
      const pos =
        kE < 0
          ? `$k${r}${ft(kE)}$이므로 $k>0$인 모든 $k$가 조건을 만족시킨다`
          : `$k${r}${ft(kE)}$이다`;
      const endPart = cap([kS, true, 0, false], [kE, !strict, Infinity, false]);
      const endT = endPart
        ? `$k${r}${ft(kE)}$이므로 이 경우는 $${ivT(endPart)}$이다`
        : `$k${r}${ft(kE)}$인데 $${ft(kS)}\\le k<0$과 겹치지 않으므로 이 경우는 $k$가 없다`;
      const vtxT = fromV
        ? `$k${r}${ft(kV)}$이므로 이 경우는 $${rangeT([kV, !strict], [kS, false])}$이다`
        : `$k${r}${ft(kV)}$인데 $k<${ft(kS)}$${after(kS) === "가" ? "와" : "과"} 겹치지 않으므로 이 경우는 $k$가 없다`;
      const endFirst = `$f(${m})${r}0$인 $k${r}${ft(kE)}$를 먼저 넣고 나머지 $k$에서만 꼭짓점의 값을 따져도 만점이다.`;
      const tAlt = `$x=0$은 해가 아니므로 양변을 $x^2$으로 나누고 $\\dfrac{1}{x}=t$로 놓아 $${polyT([c, b, 0], "t")}+k${r}0$인 $t$가 $t${m > 0 ? "\\ge " : "\\le "}${ft(1 / m)}$에 있을 조건으로 풀어도 만점이다.`;
      return {
        branch: fromV
          ? "꼭짓점의 경우가 답을 정함"
          : kE < 0
            ? "끝의 경우가 답을 정함"
            : "k가 양수일 때만 성립",
        form,
        slots: [fT, lo, hi],
        answer: ans,
        steps: [
          `$f(x)=${fT}$라 하면, 범위에 $f(x)${r}0$인 $x$가 있으려면 범위에서 $f(x)$의 최댓값이 ${strict ? "양수" : "$0$ 이상"}이면 된다.`,
          [
            `$k=0$이면 $f(x)=${b}x${c}$의 최댓값이 $f(${m})=${b * m + c}$이므로 ${zeroOk ? "조건을 만족시킨다" : "조건을 만족시키지 않는다"}. $k>0$이면 아래로 볼록하여 최댓값은 양 끝 가운데 한 곳의 값이고, $f(0)=${c}$${after(c, "은는")} 음수이므로 $f(${m})=${fm}${r}0$이어야 하며 ${pos}.`,
            "$k=0$과 $k>0$을 나누었으나 최댓값이 생기는 끝을 밝히지 못했다.",
            `${
              zeroOk
                ? `$f(${m})${r}0$에서 $k${r}${ft(kE)}$를 먼저 얻고 여기에 $k\\ge 0$이 들어감을 밝혔으면 나누지 않아도 만점이다.`
                : `$f(${m})${r}0$에서 $k${r}${ft(kE)}$를 먼저 얻고 남은 $k$에서 $k=0$과 $k>0$을 다루었으면 만점이다.`
            } ${tAlt}`,
            "$k>0$일 때 아래로 볼록한 그래프의 최댓값을 꼭짓점에서의 값으로 보았다.",
          ],
          `$k<0$이면 그래프가 위로 볼록하고 축은 직선 $x=${axisT}$이다. 이 축은 $k<0$일 때 언제나 $x=0$보다 ${m > 0 ? "오른쪽" : "왼쪽"}에 있고, $${axisT}${m > 0 ? "<" : ">"}${m}$의 양변에 음수 $k$를 곱하면 $k<${ft(kS)}$이다.`,
          [
            `$k<${ft(kS)}$이면 축이 범위 안에 있어 최댓값은 $${vT}$이고, $${vT}${r}0$의 양변에 음수 $k$를 곱하면 $${linK(c, -h0 * h0)}${flip}0$, 곧 ${vtxT}. $${ft(kS)}\\le k<0$이면 최댓값은 $f(${m})=${fm}$이고 $${fm}${r}0$에서 ${endT}.`,
            "축이 범위 안에 있는 경우와 밖에 있는 경우 가운데 한 경우만 바르게 다루었다.",
            `${endFirst} $\\dfrac{1}{x}=t$로 놓는 풀이도 만점이다.`,
            fromV
              ? `음수 $k$를 곱하면서 부등호의 방향을 바꾸지 않아 $k${strict ? "<" : "\\le "}${ft(kV)}$로 놓았다.`
              : "축이 범위 밖에 있을 때도 최댓값을 꼭짓점에서의 값으로 보았다.",
          ],
          `세 경우를 모으면 구하는 $k$의 값의 범위는 ${ans}이다.`,
        ],
      };
    },
    check([f, lo, hi], form) {
      const g = E(f);
      const ps = kOnSpan(
        g,
        form === 0 ? ">" : "\\ge",
        spanN(lo, true, hi, true),
        "some",
        false,
      );
      const m =
        Math.abs(Number(hi)) >= Math.abs(Number(lo)) ? Number(hi) : Number(lo);
      const [, B, C] = tri(g).map((s) => atK(s, Qn(0)));
      const kV = B.mul(B).div(C.mul(Qn(4)));
      const kS = B.neg().div(Qn(2 * m));
      return res(regionText(ps), endFacts(g, [lo, hi]), [rat(kV), rat(kS)]);
    },
  }),
];
void [highEnd, lowEnd, regionText, zerosOf, axisOf, kc, quadK, vtxK, val];
