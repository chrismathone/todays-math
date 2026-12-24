/**
 * HC10229 제한된 범위에서 항상 성립하는 이차부등식 — 심화하.
 *
 * 항상 성립할 조건과 해를 가질 조건을 한 식에서 견주기, 이차항의 계수가 문자인 부등식, 최대 · 최소에서 범위의 끝을 거꾸로
 * 찾기, 정수 x 에서만 성립할 조건, 축이 움직이는 끝없는 범위, 두 직선 사이에 놓인 그래프를 다룬다. 문항마다 판단이 둘 이상이다.
 */
import { E, eq, need, put, rat, res, val } from "../../check";
import { spec, type HighSpec, type Wrong } from "../../spec";
import {
  atK,
  chosenOf,
  endsOf,
  highEnd,
  intAbove,
  intBelow,
  kOnSpan,
  lowEnd,
  regionText,
  spanN,
  tri,
  valueAt,
  vertex,
  within,
  zerosOf,
  type Piece,
} from "./check";
import { SOLVE_QUAD } from "./c28a";
import { axisOf, endFacts, valAt } from "./c29a";
import { ALL_REAL, H_AXIS, H_MINMAX, at, kc, quadK, quadN, vtxK, vtxN } from "./c29kit";
import { after, ft, judged, linK, pick, polyT, rangeT, sgn, sqT, type Claim } from "./kit";

/** 범위 조각의 끝을 사실로 */
const endsAsFacts = (ps: readonly Piece[]) => endsOf(ps).map(rat);
/** k 앞의 계수를 붙인 항 `-4k`, `-k` */
const kTerm = (c: number) => (c === 1 ? "+k" : c === -1 ? "-k" : `${c > 0 ? "+" : ""}${c}k`);

/* ── 심화하 객관식 1: <보기> ── */

/** f(x)=x^2+bx+k, 범위 [lo, hi], ㄱ이 옳은가, ㄴ의 값을 만든 풀이(0 옳음, 1 가까운 끝, 2 부호), ㄷ의 k, 정답 자리 */
type Judge29 = readonly [b: number, lo: number, hi: number, aTrue: boolean, bMode: number, K: number, place: number];
const JUDGE29: readonly Judge29[] = [
  [-3, 1, 7, true, 1, -28, 1],
  [2, -2, 6, false, 0, 1, 2],
  [-6, 1, 10, true, 2, 8, 3],
  [4, -5, 5, false, 0, 2, 4],
  [-1, -2, 5, true, 0, 0, 5],
];

export const c29c: readonly HighSpec[] = [
  spec({
    key: "judge-always-some-both-on-range",
    format: "객관식",
    difficulty: "심화하",
    title: "닫힌 범위에서 항상 성립할 조건, 해를 가질 조건, 두 부호가 모두 나올 조건에 대한 설명의 참과 거짓",
    ability: "reasoning",
    plan: "범위에서의 최솟값과 최댓값을 k로 나타내 두고, 보기마다 «모든 x»와 «어떤 x»가 최솟값과 최댓값 가운데 무엇을 요구하는지 정한다.",
    why: "항상 성립할 조건은 최솟값으로, 해를 가질 조건은 최댓값으로 바꾸어야 하고, 두 부호가 모두 나올 조건은 두 값을 함께 보아야 한다.",
    concepts: [1, 2],
    pre: [H_MINMAX],
    prompt:
      "이차함수 $f(x)=@$에 대하여 $x$의 값의 범위가 $@\\le x\\le @$일 때, <보기>에서 옳은 것만을 있는 대로 고른 것은? (단, $k$는 실수이다.)\n\n<보기>\nㄱ. 이 범위의 모든 $x$에 대하여 $f(x)\\ge 0$이 성립하도록 하는 $k$의 최솟값은 $@$이다.\nㄴ. 이 범위에 $f(x)\\ge 0$을 만족시키는 $x$가 적어도 하나 있도록 하는 $k$의 최솟값은 $@$이다.\nㄷ. $k=@$이면 이 범위에 $f(x)<0$을 만족시키는 $x$와 $f(x)>0$을 만족시키는 $x$가 모두 있다.",
    args: [[0], [1], [2], [3], [4]] as [i: number][],
    make(i: number) {
      const [b, lo, hi, aTrue, bMode, K, place] = JUDGE29[i];
      const h = -b / 2;
      const f0 = (x: number) => x * x + b * x;
      need(h > lo && h < hi, "축이 범위 안에 있지 않습니다.");
      const [dl, dh] = [h - lo, hi - h];
      need(dl !== dh, "두 끝이 축에서 같은 거리입니다.");
      const [far, near] = dl > dh ? [lo, hi] : [hi, lo];
      const [aT, bT] = [h * h, -f0(far)];
      const A = aTrue ? aT : -f0(near);
      const B = bMode === 0 ? bT : bMode === 1 ? -f0(near) : f0(far);
      const [mn, mx] = [K - h * h, K + f0(far)];
      const cTrue = mn < 0 && mx > 0;
      need(cTrue || K === aT || K === bT, "ㄷ의 k는 두 부호가 모두 나오거나 경계여야 합니다.");
      need(!cTrue || (K + f0(lo) > 0 && K + f0(hi) > 0), "ㄷ이 옳은 문항은 양 끝의 값이 모두 양수여야 합니다.");
      const claimA: Claim = aTrue
        ? ["", true, "", `축이 범위 안에 있는데도 축에 가까운 끝 $x=${near}$에서의 값으로 최솟값을 잡아 $k\\ge ${ft(-f0(near))}$로 보았다.`]
        : ["", false, "", `축이 범위 안에 있는데도 축에 가까운 끝 $x=${near}$에서의 값 $f(${near})=${kc(f0(near))}$을 최솟값으로 보았다.`];
      const claimB: Claim =
        bMode === 0
          ? ["", true, "", `범위에 해가 있을 조건을 범위의 모든 $x$에서 $f(x)\\ge 0$일 조건으로 보아 $k\\ge ${ft(aT)}$로 보았다.`]
          : bMode === 1
            ? ["", false, "", `축에 가까운 끝 $x=${near}$에서의 값 $f(${near})=${kc(f0(near))}$을 최댓값으로 보았다.`]
            : ["", false, "", `$${kc(f0(far))}\\ge 0$을 $k$에 대하여 풀 때 상수항을 옮기면서 부호를 바꾸지 않았다.`];
      const claimC: Claim = cTrue
        ? ["", true, "", `양 끝에서의 값 $f(${lo})=${K + f0(lo)}$, $f(${hi})=${K + f0(hi)}$이 모두 양수인 것만 보고 $f(x)<0$인 $x$가 없다고 보았다.`]
        : K === aT
          ? ["", false, "", "최솟값이 $0$일 때도 $f(x)<0$인 $x$가 있다고 보았다."]
          : ["", false, "", "최댓값이 $0$일 때도 $f(x)>0$인 $x$가 있다고 보았다."];
      const made = judged([claimA, claimB, claimC], place);
      const { answer } = made;
      // ㄷ을 바르게 판단한 고른 것에는 그것을 밝혀, 틀린 까닭이 ㄱ · ㄴ에만 있음을 보인다.
      const wrong = made.wrong.map(([t, why]): Wrong => (String(t).includes("ㄷ") === cTrue ? [t, `${why} ㄷ은 바르게 판단했다.`] : [t, why]));
      return {
        branch: cTrue ? "ㄷ의 k에서 두 부호가 모두 나옴" : K === aT ? "ㄷ의 k에서 최솟값이 0" : "ㄷ의 k에서 최댓값이 0",
        slots: [quadK(1, b), lo, hi, ft(A), ft(B), K],
        answer,
        steps: [
          `$f(x)=${vtxK(1, h, -h * h)}$이므로 그래프는 아래로 볼록하고 축은 직선 $x=${ft(h)}$이며, 축은 범위 안에 있다. 그러므로 범위에서 최솟값은 $f(${ft(h)})=${kc(-h * h)}$이다. 양 끝에서의 값은 $f(${lo})=${kc(f0(lo))}$, $f(${hi})=${kc(f0(hi))}$이고, 축에서 $x=${lo}$까지의 거리는 $${ft(dl)}$, $x=${hi}$까지의 거리는 $${ft(dh)}$이므로 최댓값은 축에서 더 먼 끝에서의 값 $f(${far})=${kc(f0(far))}$이다.`,
          `ㄱ. 범위의 모든 $x$에 대하여 $f(x)\\ge 0$이려면 최솟값이 $0$ 이상이어야 하므로 $${kc(-h * h)}\\ge 0$, 곧 $k\\ge ${ft(aT)}$이다. $k$의 최솟값은 $${ft(aT)}$이므로 ${aTrue ? "ㄱ은 옳다" : `$${ft(A)}$이 아니고, ㄱ은 옳지 않다`}.`,
          `ㄴ. 최댓값이 음수이면 범위의 모든 $x$에서 $f(x)<0$이고, 최댓값이 $0$ 이상이면 그 값을 갖는 $x$에서 $f(x)\\ge 0$이다. 그러므로 최댓값이 $0$ 이상이면 되고, $${kc(f0(far))}\\ge 0$에서 $k\\ge ${ft(bT)}$이다. $k$의 최솟값은 $${ft(bT)}$이므로 ${B === bT ? "ㄴ은 옳다" : `$${ft(B)}$이 아니고, ㄴ은 옳지 않다`}.`,
          `ㄷ. 범위에 $f(x)<0$인 $x$가 있으려면 최솟값이 음수이고, $f(x)>0$인 $x$가 있으려면 최댓값이 양수여야 한다. $k=${K}$이면 최솟값은 $${ft(mn)}$, 최댓값은 $${mx}$이다. ${
            cTrue
              ? "최솟값은 음수이고 최댓값은 양수이므로 ㄷ은 옳다."
              : K === aT
                ? "최솟값이 $0$이어서 범위의 모든 $x$에서 $f(x)\\ge 0$이고, $f(x)<0$인 $x$가 없으므로 ㄷ은 옳지 않다."
                : "최댓값이 $0$이어서 범위의 모든 $x$에서 $f(x)\\le 0$이고, $f(x)>0$인 $x$가 없으므로 ㄷ은 옳지 않다."
          }`,
          `따라서 옳은 것은 ${answer}이다.`,
        ],
        wrong,
      };
    },
    check([f, lo, hi, A, B, K]) {
      const g = E(f);
      const span = spanN(lo, true, hi, true);
      const all = lowEnd(kOnSpan(g, "\\ge", span, "all", true));
      const some = lowEnd(kOnSpan(g, "\\ge", span, "some", true));
      const neg = kOnSpan(g, "<", span, "some", true);
      const pos = kOnSpan(g, ">", span, "some", true);
      const [a, b, k] = [A, B, K].map((t) => val(E(String(t))));
      const c = tri(g).map((s) => atK(s, k)) as [ReturnType<typeof val>, ReturnType<typeof val>, ReturnType<typeof val>];
      const [hx, mn] = vertex(c);
      const mx = [val(E(String(lo))), val(E(String(hi)))].map((x) => valueAt(c, x)).reduce((p, q) => (p.cmp(q) > 0 ? p : q));
      const truths = [all.v.eq(a), some.v.eq(b), within(neg, k) && within(pos, k)];
      return res(chosenOf(truths), [eq("x", hx), ...endFacts(g, [lo, hi]), rat(all.v), rat(some.v), rat(a), rat(b), rat(mn), rat(mx)]);
    },
  }),
  spec({
    key: "letter-leading-fixed-axis-range-ends",
    format: "객관식",
    difficulty: "심화하",
    title: "이차항의 계수가 문자인 부등식이 닫힌 범위에서 항상 성립하도록 하는 k의 범위의 양 끝의 합",
    ability: "problem_solving",
    plan: "k=0이면 상수만 남고, k>0이면 꼭짓점에서, k<0이면 축에서 더 먼 끝에서 최솟값이 생기므로 세 경우로 나누어 k의 범위를 모은다.",
    why: "k=0을 따로 보는 일, 볼록한 방향에 따라 최솟값의 자리를 바꾸는 일, 세 경우를 모으는 일을 판단한다.",
    concepts: [1],
    pre: [H_MINMAX, ALL_REAL],
    prompt: [
      "$@\\le x\\le @$인 모든 실수 $x$에 대하여 부등식 $@>0$이 성립하도록 하는 실수 $k$의 값의 범위가 $\\alpha<k<\\beta$일 때, $\\alpha+\\beta$의 값은?",
      "$@\\le x\\le @$인 모든 실수 $x$에 대하여 부등식 $@\\ge 0$이 성립하도록 하는 실수 $k$의 값의 범위가 $\\alpha\\le k\\le \\beta$일 때, $\\alpha+\\beta$의 값은?",
      "$@\\le x\\le @$인 모든 실수 $x$에 대하여 부등식 $@>0$이 성립하도록 하는 실수 $k$의 값의 범위가 $\\alpha<k<\\beta$일 때, $\\beta-\\alpha$의 값은?",
      "$@\\le x\\le @$인 모든 실수 $x$에 대하여 부등식 $@\\ge 0$이 성립하도록 하는 실수 $k$의 값의 범위가 $\\alpha\\le k\\le \\beta$일 때, $\\beta-\\alpha$의 값은?",
    ],
    args: [
      [0, 2, 0, 5, 20, 0],
      [1, -2, -6, 1, 24, 1],
      [2, 3, 1, 8, 36, 3],
      [3, 1, -3, 2, 6, 2],
      [2, -3, -7, 0, 45, 4],
    ] as [form: number, h: number, lo: number, hi: number, c: number, under: number][],
    make(form: number, h: number, lo: number, hi: number, c: number, under: number) {
      const strict = form % 2 === 0;
      const sum = form < 2;
      const inc = !strict;
      const of = (a: number, b: number) => (sum ? a + b : b - a);
      const opT = (a: number, b: number) => (sum ? `$${ft(a)}+${ft(b)}$` : `$${ft(b)}-${a < 0 ? `(${ft(a)})` : ft(a)}$`);
      const nice = (v: number) => {
        try {
          ft(v);
          return Number.isFinite(v);
        } catch {
          return false;
        }
      };
      const g = (x: number) => x * x - 2 * h * x;
      need(h > lo && h < hi && h !== 0, "축이 범위 안에 있지 않습니다.");
      const [dl, dh] = [h - lo, hi - h];
      need(dl !== dh, "두 끝이 축에서 같은 거리입니다.");
      const [far, near] = dl > dh ? [lo, hi] : [hi, lo];
      const gF = g(far);
      need(gF > 0, "k<0일 때 아래쪽 끝이 생기지 않습니다.");
      const sq = h * h;
      const up = c / sq;
      const low = -c / gF;
      const ans = of(low, up);
      const [r, lt, gt] = strict ? [">", "<", ">"] : ["\\ge ", "\\le ", "\\ge "];
      const fT = `kx^2${h > 0 ? "-" : "+"}${Math.abs(2 * h)}kx+${c}`;
      const vT = `${c}${kTerm(-sq)}`;
      const rng = (a: number, ai: boolean, b: number, bi: boolean) => `$${rangeT([a, ai], [b, bi])}$`;
      const gN = g(near);
      const gS = far * far + 2 * h * far;
      const miss = (far - h) ** 2;
      return {
        branch: strict ? "등호 없음" : "등호 포함",
        form,
        slots: [lo, hi, fT],
        answer: `$${ft(ans)}$`,
        steps: [
          `$f(x)=${fT}$이라 하면, $k=0$일 때 $f(x)=${c}$이므로 모든 $x$에 대하여 $f(x)${r}0$이 성립한다.`,
          `$k\\ne 0$이면 $f(x)=k${sqT(h)}${sgn(c)}${kTerm(-sq)}$이므로 그래프의 축은 직선 $x=${h}$이고, 축은 범위 안에 있다. 양 끝에서의 값은 $f(${lo})=${linK(g(lo), c)}$, $f(${hi})=${linK(g(hi), c)}$이고, 축에서 $x=${lo}$까지의 거리는 $${dl}$, $x=${hi}$까지의 거리는 $${dh}$이므로 축에서 더 먼 끝은 $x=${far}$이다.`,
          `$k>0$이면 그래프가 아래로 볼록하므로 범위에서 최솟값은 꼭짓점에서의 값 $${vT}$이다. $${vT}${r}0$에서 $k${lt}${ft(up)}$이므로 $0<k${lt}${ft(up)}$이다.`,
          `$k<0$이면 그래프가 위로 볼록하므로 범위에서 최솟값은 축에서 더 먼 끝에서의 값 $f(${far})=${linK(gF, c)}$이다. $${linK(gF, c)}${r}0$에서 $k${gt}${ft(low)}$이므로 $${ft(low)}${lt}k<0$이다.`,
          `세 경우를 모으면 ${rng(low, inc, up, inc)}이므로 $\\alpha=${ft(low)}$, $\\beta=${ft(up)}$이고 ${sum ? "$\\alpha+\\beta" : "$\\beta-\\alpha"}=${ft(ans)}$이다.`,
        ],
        wrong: (() => {
          // 잘못 구한 α, β 와 그 풀이. 결과는 묻는 식(합 또는 차)으로 끝까지 계산해 적는다.
          const tries: [number, number, string][] = [
            [0, up, "$k<0$인 경우를 빠뜨리고"],
            ...(Math.abs(h) !== 1 ? [[low, c / Math.abs(h), `꼭짓점에서의 값을 $${c}${kTerm(-Math.abs(h))}$로 잘못 계산하여`] as [number, number, string]] : []),
            [low, c / (2 * sq), `꼭짓점에서의 값을 구할 때 $kx^2$의 항을 빠뜨려 $${c}${kTerm(-2 * sq)}$로 계산하여`],
            [low, c / (4 * sq), `완전제곱식으로 바꿀 때 빼는 항을 $${4 * sq}k$로 놓아 꼭짓점에서의 값을 $${c}${kTerm(-4 * sq)}$로 계산하여`],
            [-c / miss, up, `$f(${far})$${after(far, "을를")} $${linK(miss, c)}$로 계산하여 꼭짓점 꼴의 $${kTerm(-sq).replace(/^\+/, "")}$를 빠뜨리고`],
            ...(gN > 0 ? [[-c / gN, up, `$k<0$일 때 축에 가까운 끝 $x=${near}$에서 최솟값이 생긴다고 보아`] as [number, number, string]] : []),
            ...(gS > 0 ? [[-c / gS, up, `$f(${far})$${after(far, "을를")} 계산할 때 일차항의 부호를 바꾸어 $${linK(gS, c)}$로 놓아`] as [number, number, string]] : []),
            ...(far * far > 0 ? [[-c / (far * far), up, `$f(${far})$${after(far, "을를")} 계산할 때 일차항을 빠뜨려 $${linK(far * far, c)}$로 놓아`] as [number, number, string]] : []),
          ];
          const list = tries
            .filter(([a, b]) => a < b && nice(a) && nice(b) && nice(of(a, b)))
            .map(([a, b, why]): [number, string] => [of(a, b), `${why} ${rng(a, a === 0 || inc, b, inc)}로 보았고, ${opT(a, b)}$=${ft(of(a, b))}$를 구하였다.`.replace("$$=", "=")]);
          return pick(ans, list, under);
        })(),
      };
    },
    check([lo, hi, f], form) {
      const g = E(f);
      const ps = kOnSpan(g, form % 2 === 0 ? ">" : "\\ge", spanN(lo, true, hi, true), "all", false);
      const [a, b] = endsOf(ps);
      need(ps.length === 1 && endsOf(ps).length === 2, "범위가 한 조각의 유계 구간이 아닙니다.");
      return res(rat(form < 2 ? a.add(b) : b.sub(a)), [...endFacts(g, [lo, hi]), ...endsAsFacts(ps)]);
    },
  }),
  spec({
    key: "range-end-from-extreme-constant",
    format: "단답형",
    difficulty: "심화하",
    title: "항상 성립하도록 하는 k의 최댓값 또는 최솟값이 주어질 때 범위의 끝 a의 값",
    ability: "problem_solving",
    plan: "k의 최솟값(최댓값)은 범위에서 이차식의 최댓값(최솟값)이므로, 주어진 값이 어느 자리에서 생기는지 정하고 범위의 끝 a에 대한 이차방정식을 푼다.",
    why: "주어진 값이 고정된 끝이나 꼭짓점의 값이 아님을 보고 a에서 생김을 정하는 일과, 두 근 가운데 조건에 맞지 않는 것을 버리는 일을 판단한다.",
    concepts: [1],
    pre: [H_MINMAX, SOLVE_QUAD],
    prompt: [
      "$@\\le x\\le a$인 모든 실수 $x$에 대하여 이차부등식 $@\\le k$가 성립하도록 하는 실수 $k$의 최솟값이 $@$일 때, 상수 $a$의 값을 구하시오.",
      "$a\\le x\\le @$인 모든 실수 $x$에 대하여 이차부등식 $@\\ge k$가 성립하도록 하는 실수 $k$의 최댓값이 $@$일 때, 상수 $a$의 값을 구하시오.",
      "$@\\le x\\le a$인 모든 실수 $x$에 대하여 이차부등식 $@\\ge k$가 성립하도록 하는 실수 $k$의 최댓값이 $@$일 때, 상수 $a$의 값을 구하시오.",
      "$a\\le x\\le @$인 모든 실수 $x$에 대하여 이차부등식 $@\\le k$가 성립하도록 하는 실수 $k$의 최솟값이 $@$일 때, 상수 $a$의 값을 구하시오.",
    ],
    args: [
      [0, -1, [1, -2, 0], 8],
      [1, 3, [-1, 4, 1], -4],
      [2, -1, [1, -4, 5], 2],
      [3, 4, [-1, -2, 3], -5],
      [3, 2, [1, 2, -1], 14],
    ] as [form: number, end: number, f: [number, number, number], V: number][],
    make(form: number, end: number, [A, B, C]: [number, number, number], V: number) {
      const right = form === 0 || form === 2;
      const le = form === 0 || form === 3;
      const h = -B / (2 * A);
      const top = C - (B * B) / (4 * A);
      const fv = (x: number) => at(A, B, C, x);
      // 끝값만으로 정해지는 쪽(아래로 볼록의 최댓값, 위로 볼록의 최솟값)인가
      const endOnly = (A > 0) === le;
      const what = le ? "최댓값" : "최솟값";
      const extreme = (a: number) => {
        const [p, q] = right ? [end, a] : [a, end];
        const vs = [fv(p), fv(q), ...(h > p && h < q ? [top] : [])];
        return le ? Math.max(...vs) : Math.min(...vs);
      };
      const d = B * B - 4 * A * (C - V);
      const s = Math.sqrt(d);
      need(Number.isInteger(s) && s > 0, "a가 정수인 두 근이 아닙니다.");
      const roots = [(-B - s) / (2 * A), (-B + s) / (2 * A)].sort((p, q) => p - q);
      const ordered = (a: number) => (right ? a > end : a < end);
      const ok = roots.filter((a) => ordered(a) && extreme(a) === V);
      need(ok.length === 1, "알맞은 a가 하나가 아닙니다.");
      const [a] = ok;
      const [bad] = roots.filter((x) => x !== a);
      const fE = fv(end);
      need(fE !== V && top !== V, "주어진 값이 고정된 끝이나 꼭짓점의 값입니다.");
      const span = (x: string) => (right ? `${end}\\le x\\le ${x}` : `${x}\\le x\\le ${end}`);
      const eqT = polyT([1, B / A, (C - V) / A], "a");
      const factor = roots.map((r) => (r === 0 ? "a" : `(a${sgn(-r)})`)).join("");
      return {
        branch: endOnly ? "끝값만으로 정해짐" : "꼭짓점의 값과 견줌",
        form,
        slots: [end, quadN([A, B, C]), V],
        answer: `$${a}$`,
        steps: [
          `$f(x)=${quadN([A, B, C])}$라 하면, 범위의 모든 $x$에서 $f(x)${le ? "\\le " : "\\ge "}k$이려면 $k$가 범위에서 $f(x)$의 ${what} ${le ? "이상" : "이하"}이어야 하므로 $k$의 ${le ? "최솟값" : "최댓값"}은 범위에서 $f(x)$의 ${what}이다. 곧 범위에서 $f(x)$의 ${what}이 $${V}$이다.`,
          `$f(x)=${vtxN(A, h, top)}$이므로 그래프는 ${A > 0 ? "아래로" : "위로"} 볼록하고 축은 직선 $x=${ft(h)}$이다. ${
            endOnly
              ? `이 그래프의 닫힌 범위에서의 ${what}은 양 끝 가운데 한 곳의 값인데, $f(${end})=${fE}$은 $${V}$가 아니므로 $f(a)=${V}$이다.`
              : `범위에서 ${what}은 축이 범위 안에 있으면 꼭짓점에서의 값 $${ft(top)}$이고, 그렇지 않으면 양 끝 가운데 한 곳의 값이다. $${V}$는 $${ft(top)}$도 $f(${end})=${fE}$도 아니므로 축은 범위 밖에 있고 $f(a)=${V}$이다.`
          }`,
          `$f(a)=${V}$에서 $${eqT}=0$, 곧 $${factor}=0$이므로 $a=${roots[0]}$ 또는 $a=${roots[1]}$이다.`,
          ordered(bad)
            ? `$a=${bad}$이면 범위 $${span(String(bad))}$에 축 $x=${ft(h)}$${after(h)} 들어 ${what}이 꼭짓점에서의 값 $${ft(top)}$이 되므로 맞지 않는다.`
            : `범위 $${span("a")}$에서 $a$는 $${end}$보다 ${right ? "커야" : "작아야"} 하므로 $a=${bad}$는 맞지 않는다.`,
          `$a=${a}$이면 범위 $${span(String(a))}$에서 $f(x)$의 ${what}은 $f(${a})=${V}$이므로 조건에 맞는다. 따라서 $a=${a}$이다.`,
        ],
      };
    },
    check([end, f, V], form) {
      const right = form === 0 || form === 2;
      const le = form === 0 || form === 3;
      const e = val(E(String(end)));
      const v = val(E(String(V)));
      const roots = zerosOf(E(`${f}-(${V})`), "x").exact;
      const ok = roots.filter((r) => {
        if (right ? r.cmp(e) <= 0 : r.cmp(e) >= 0) return false;
        const span = right ? { lo: e, loIn: true, hi: r, hiIn: true } : { lo: r, loIn: true, hi: e, hiIn: true };
        const ps = kOnSpan(E(`${f}-k`), le ? "\\le" : "\\ge", span, "all", false);
        return (le ? lowEnd(ps) : highEnd(ps)).v.eq(v);
      });
      need(ok.length === 1, "알맞은 a가 하나가 아닙니다.");
      const g = E(f);
      return res(rat(ok[0]), [eq("x", axisOf(g)), ...roots.map((r) => eq("a", r)), ...endFacts(g, [end])]);
    },
  }),
  spec({
    key: "integer-x-only-constant-extreme",
    format: "단답형",
    difficulty: "심화하",
    title: "한쪽으로 끝없는 범위의 모든 정수 x에서 성립하도록 하는 상수항 k의 최솟값 또는 최댓값",
    ability: "problem_solving",
    plan: "축이 범위 안에 있지만 정수가 아니므로, 정수 x에서는 축의 양옆에서 축에 가장 가까운 두 정수를 견주고, 그 가운데 범위에 들지 않는 것은 뺀다.",
    why: "축의 양옆의 두 정수 가운데 축에 더 가까운 것을 고르는 판단과, 그 정수가 범위에 드는지 끝을 보고 가르는 판단을 한다.",
    concepts: [1],
    pre: [H_MINMAX],
    prompt: [
      "$x>@$인 모든 정수 $x$에 대하여 이차부등식 $@\\ge 0$이 성립하도록 하는 실수 $k$의 최솟값을 구하시오.",
      "$x<@$인 모든 정수 $x$에 대하여 이차부등식 $@\\ge 0$이 성립하도록 하는 실수 $k$의 최솟값을 구하시오.",
      "$x\\ge @$인 모든 정수 $x$에 대하여 이차부등식 $@\\le 0$이 성립하도록 하는 실수 $k$의 최댓값을 구하시오.",
      "$x>@$인 모든 정수 $x$에 대하여 이차부등식 $@\\le 0$이 성립하도록 하는 실수 $k$의 최댓값을 구하시오.",
      "$x\\le @$인 모든 정수 $x$에 대하여 이차부등식 $@\\ge 0$이 성립하도록 하는 실수 $k$의 최솟값을 구하시오.",
    ],
    args: [
      [0, 1, [3, -8]],
      [1, -1, [3, 7]],
      [2, 5 / 4, [-4, 11]],
      [3, -2, [-4, -15]],
      [4, -9 / 4, [5, 24]],
    ] as [form: number, end: number, f: [number, number]][],
    make(form: number, end: number, [A, B]: [number, number]) {
      const up = A > 0;
      need(up === (form !== 2 && form !== 3), "볼록한 방향이 물음과 다릅니다.");
      const right = form === 0 || form === 2 || form === 3;
      const closed = form === 2 || form === 4;
      const f0 = (x: number) => A * x * x + B * x;
      const h = -B / (2 * A);
      need(!Number.isInteger(h) && !Number.isInteger(2 * h), "축이 정수이거나 두 정수의 한가운데에 있습니다.");
      need(right ? h > end : h < end, "축이 범위 안에 있지 않습니다.");
      const [lo, hi] = [Math.floor(h), Math.ceil(h)];
      const inR = (x: number) => (right ? x > end || (closed && x === end) : x < end || (closed && x === end));
      const close = h - lo < hi - h ? lo : hi;
      const other = close === lo ? hi : lo;
      const n = inR(close) ? close : other;
      need(inR(n), "축에 가까운 정수가 범위에 없습니다.");
      const best = f0(n);
      const ans = -best;
      const fT = quadK(A, B);
      const rel = up ? "\\ge " : "\\le ";
      const span = right ? `x${closed ? "\\ge " : ">"}${ft(end)}` : `x${closed ? "\\le " : "<"}${ft(end)}`;
      const pick2 = inR(close)
        ? `범위의 끝이 $x=${ft(end)}$이므로 두 정수가 모두 범위 $${span}$에 들고, 범위의 정수 가운데 축에 가장 가까운 것은 $x=${close}$이다.`
        : `그런데 범위의 끝이 $x=${ft(end)}$이므로 $x=${close}$${after(close, "은는")} 범위 $${span}$에 들지 않는다. 따라서 범위의 정수 가운데 축에 가장 가까운 것은 $x=${other}$이다.`;
      return {
        // 재검토(2026-12-24): 축에 가까운 정수가 범위에 들면 범위를 지워도 답이 같아 판단이 하나다. 다섯 문항 모두 범위의 끝이
        // 그 정수를 막게 두고, 막힌 정수가 축의 어느 쪽인지로 갈래를 가른다.
        branch: inR(close)
          ? "축에 가까운 정수가 범위에 듦"
          : close < other
            ? "축의 왼쪽 정수가 범위 밖"
            : "축의 오른쪽 정수가 범위 밖",
        form,
        slots: [ft(end), fT],
        answer: `$${ans}$`,
        steps: [
          `$f(x)=${fT}$라 하면 $f(x)=${vtxK(A, h, -A * h * h)}$이므로 그래프는 ${up ? "아래로" : "위로"} 볼록하고 축은 직선 $x=${ft(h)}$이며, 축은 범위 안에 있다. $x$가 축에서 멀어질수록 $f(x)$의 값이 ${up ? "커지므로" : "작아지므로"}, 범위의 정수 $x$ 가운데 축에 가장 가까운 것에서 $f(x)$의 값이 가장 ${up ? "작다" : "크다"}.`,
          `$x=${ft(h)}$${after(h, "은는")} 정수가 아니므로 축의 양옆에서 가장 가까운 정수는 $x=${lo}$, $x=${hi}$이고, 축까지의 거리는 각각 $${ft(h - lo)}$, $${ft(hi - h)}$이므로 $x=${close}$${after(close)} 축에 더 가깝다.`,
          pick2,
          `$f(${n})=${kc(best)}$이므로 $${kc(best)}${rel}0$에서 $k${rel}${ans}$이고, $k$의 ${up ? "최솟값" : "최댓값"}은 $${ans}$이다.`,
        ],
      };
    },
    check([end, f], form) {
      const up = form !== 2 && form !== 3;
      const right = form === 0 || form === 2 || form === 3;
      const closed = form === 2 || form === 4;
      const g = E(f);
      const v = val(E(String(end)));
      const s = right ? { v, inc: closed } : { v, inc: closed };
      const n = right ? intAbove(s) : intBelow(s);
      // 끝에서 가까운 정수부터 마흔 개를 넣어 보아 가장 작은(큰) 값을 고른다.
      const xs = Array.from({ length: 40 }, (_, i) => (right ? n + i : n - i));
      const vs = xs.map((x) => valAt(g, x));
      const best = vs.reduce((p, q) => ((up ? p.cmp(q) < 0 : p.cmp(q) > 0) ? p : q));
      const at0 = xs[vs.findIndex((x) => x.eq(best))];
      return res(rat(best.neg()), [eq("x", axisOf(g)), ...endFacts(g, [String(at0)]), eq("x", v)]);
    },
  }),
  spec({
    key: "half-line-moving-axis-written",
    format: "서술형",
    difficulty: "심화하",
    title: "축이 움직이는 이차식이 한쪽으로 끝없는 범위에서 항상 성립하도록 하는 k의 범위",
    ability: "reasoning",
    plan: "축 x=k가 범위의 끝보다 왼쪽에 있는지 범위 안에 있는지로 나누어, 끝에서의 값과 꼭짓점에서의 값으로 각각 조건을 세우고 모은다.",
    why: "축의 위치로 경우를 나누는 일, 경우마다 최솟값의 자리를 정하는 일, 경우의 조건과 함께 범위를 모으는 일을 판단한다.",
    concepts: [1],
    pre: [H_MINMAX, H_AXIS],
    prompt: [
      "$x\\ge @$인 모든 실수 $x$에 대하여 이차부등식 $@\\ge 0$이 성립하도록 하는 실수 $k$의 값의 범위를 구하고, 그 과정을 서술하시오.",
      "$x\\ge @$인 모든 실수 $x$에 대하여 이차부등식 $@>0$이 성립하도록 하는 실수 $k$의 값의 범위를 구하고, 그 과정을 서술하시오.",
    ],
    args: [
      [0, -1, 4],
      [0, -2, 9],
      [1, 3, 4],
      [1, -1, 9],
      [0, 2, 1],
    ] as [form: number, p: number, c: number][],
    make(form: number, p: number, c: number) {
      const strict = form === 1;
      const s = Math.sqrt(c);
      need(Number.isInteger(s) && p !== 0, "상수항이 제곱수가 아니거나 끝이 0입니다.");
      const [r, lt, gt] = strict ? [">", "<", ">"] : ["\\ge ", "\\le ", "\\ge "];
      const b1 = (p * p + c) / (2 * p);
      const fT = `x^2-2kx+${c}`;
      const fp = linK(-2 * p, p * p + c);
      // k<=p 일 때: p>0 이면 k (<,<=) b1, p<0 이면 k (>,>=) b1
      const case1 = p > 0 ? rangeT(null, [b1, !strict]) : rangeT([b1, !strict], null);
      need(b1 < p, "끝에서의 조건이 경우의 범위와 맞지 않습니다.");
      const both = p < 0;
      if (both) need(-s < p, "축이 범위 안일 때의 조건이 비어 있습니다.");
      else need(s <= p, "축이 범위 안일 때의 조건이 비어 있지 않습니다.");
      const c1T = p > 0 ? rangeT(null, [b1, !strict]) : rangeT([b1, !strict], [p, true]);
      const ans = both ? `$${rangeT([b1, !strict], [s, !strict])}$` : `$${rangeT(null, [b1, !strict])}$`;
      return {
        branch: both ? "두 경우 모두 답에 들어감" : "축이 범위 안인 경우는 답이 없음",
        form,
        slots: [p, fT],
        answer: ans,
        steps: [
          [
            `$f(x)=${fT}$라 하면 $f(x)=(x-k)^2+${c}-k^2$이므로 그래프는 아래로 볼록하고 축은 직선 $x=k$이다. $x\\ge ${p}$인 모든 $x$에서 $f(x)${r}0$이려면 이 범위에서 $f(x)$의 최솟값이 ${strict ? "양수여야" : "$0$ 이상이어야"} 하고, 최솟값이 생기는 곳은 축이 범위 안에 있는지에 따라 다르다.`,
            "최솟값을 보아야 함은 밝혔으나 축의 위치에 따라 경우를 나누어야 함을 밝히지 못했다.",
            "축이 범위의 끝보다 왼쪽에 있는 그래프와 범위 안에 있는 그래프를 그려 최솟값의 자리를 정해도 된다.",
            "범위를 보지 않고 모든 실수 $x$에서 성립할 조건만 세웠다.",
          ],
          [
            `$k\\le ${p}$일 때 축이 범위의 끝 $x=${p}$이거나 그보다 왼쪽에 있으므로, 범위에서 $x$가 커질수록 $f(x)$의 값이 커지고 최솟값은 $f(${p})=${fp}$이다. $${fp}${r}0$에서 $${case1}$이다.`,
            "최솟값이 범위의 끝에서의 값임은 밝혔으나 $k$에 대하여 풀지 못했다.",
            `$f(${p})${r}0$을 $k$에 대한 일차부등식으로 정리하여 수직선에 나타내도 된다.`,
            p > 0 ? `음수인 $${-2 * p}$로 나누면서 부등호의 방향을 바꾸지 않았다.` : `$f(${p})$${after(p, "을를")} 계산할 때 일차항의 부호를 바꾸어 넣었다.`,
          ],
          `$k\\le ${p}$와 함께 보면 이 경우는 $${c1T}$이다.`,
          [
            `$k>${p}$일 때 축이 범위 안에 있으므로 최솟값은 꼭짓점에서의 값 $f(k)=${c}-k^2$이다. $${c}-k^2${r}0$에서 $${rangeT([-s, !strict], [s, !strict])}$이고, $k>${p}$와 함께 보면 ${both ? `$${p}<k${lt}${s}$이다` : "이를 만족시키는 $k$는 없다"}.`,
            `꼭짓점에서의 값으로 부등식을 세웠으나 $k>${p}$와 함께 보지 않았다.`,
            both
              ? `$${c}-k^2${r}0$을 $(${s}-k)(${s}+k)${r}0$으로 인수분해하여 풀어도 된다.`
              : `$x=${p}$에서 반드시 성립해야 하는 $f(${p})${r}0$으로 얻은 $${case1}$에서 $k>${p}$인 경우가 생기지 않음을 밝혔으면 이 경우를 따지지 않아도 만점이다.`,
            both
              ? "축이 범위 안에 있을 때도 최솟값을 범위의 끝에서의 값으로 보았다."
              : `$${c}-k^2${r}0$을 풀면서 부등호의 방향을 거꾸로 읽어 $k${lt}${-s}$ 또는 $k${gt}${s}$로 놓았다.`,
          ],
          `두 경우를 모으면 구하는 $k$의 값의 범위는 ${ans}이다.`,
        ],
      };
    },
    check([p, f], form) {
      const rel = form === 1 ? ">" : "\\ge";
      const g = E(f);
      const ps = kOnSpan(g, rel, spanN(p, true, null, false), "all", true);
      const lin = put(g, "x", E(String(p)));
      const [b1] = zerosOf(lin, "k").exact;
      const whole = kOnSpan(g, rel, spanN(null, false, null, false), "all", true);
      return res(regionText(ps), [g], [eq(`f(${p})`, lin), rat(b1)], endsAsFacts(whole));
    },
  }),
  spec({
    key: "graph-between-two-lines-written",
    format: "서술형",
    difficulty: "심화하",
    title: "닫힌 범위에서 이차함수의 그래프가 두 직선 사이에 있도록 하는 상수항 k의 범위",
    ability: "reasoning",
    plan: "두 직선 사이에 있다는 것을 범위에서의 최솟값과 최댓값에 대한 두 조건으로 바꾸고, 꼭짓점과 축에서 더 먼 끝에서 각각의 값을 구한다.",
    why: "조건을 최솟값과 최댓값 둘로 나누는 일, 그 두 값이 생기는 자리를 정하는 일, 두 조건의 공통부분을 구하는 일을 판단한다.",
    concepts: [1],
    pre: [H_MINMAX],
    prompt: [
      "$@\\le x\\le @$에서 이차함수 $y=@$의 그래프가 직선 $y=@$보다 항상 위쪽에 있고 직선 $y=@$보다 항상 아래쪽에 있도록 하는 실수 $k$의 값의 범위를 구하고, 그 과정을 서술하시오.",
      "$@\\le x\\le @$에서 이차함수 $y=@$의 그래프가 직선 $y=@$보다 아래쪽에 있는 부분이 없고, 직선 $y=@$보다 위쪽에 있는 부분도 없도록 하는 실수 $k$의 값의 범위를 구하고, 그 과정을 서술하시오.",
    ],
    args: [
      [0, 0, 8, [1, -3], -2, 50],
      [1, -3, 6, [1, 4], 1, 70],
      [0, -7, 2, [-1, 1], -50, 10],
      [1, -10, 0, [-1, -4], -50, 22],
      [1, -5, 2, [2, -2], -3, 64],
    ] as [form: number, lo: number, hi: number, f: [number, number], m: number, M: number][],
    make(form: number, lo: number, hi: number, [A, B]: [number, number], m: number, M: number) {
      const strict = form === 0;
      const up = A > 0;
      const h = -B / (2 * A);
      need(h > lo && h < hi, "축이 범위 안에 있지 않습니다.");
      const f0 = (x: number) => A * x * x + B * x;
      const [dl, dh] = [h - lo, hi - h];
      need(dl !== dh, "두 끝이 축에서 같은 거리입니다.");
      const [far, near] = dl > dh ? [lo, hi] : [hi, lo];
      const vert = f0(h);
      const [mn, mx] = up ? [vert, f0(far)] : [f0(far), vert];
      const L = m - mn;
      const U = M - mx;
      need(L < U, "k가 없습니다.");
      const [gt, lt] = strict ? [">", "<"] : ["\\ge ", "\\le "];
      const ans = `$${rangeT([L, !strict], [U, !strict])}$`;
      const fT = quadK(A, B);
      return {
        branch: up ? "아래로 볼록" : "위로 볼록",
        form,
        slots: [lo, hi, fT, m, M],
        answer: ans,
        steps: [
          [
            `$f(x)=${fT}$라 하면 범위의 모든 $x$에서 $f(x)${gt}${m}$이고 $f(x)${lt}${M}$이어야 하므로, 범위에서 $f(x)$의 최솟값은 $${m}$${strict ? "보다 크고" : " 이상이고"} 최댓값은 $${M}$${strict ? "보다 작으면" : " 이하이면"} 된다.`,
            "두 직선과의 위치를 부등식으로 나타냈으나 최솟값과 최댓값의 조건으로 바꾸지 못했다.",
            "두 직선에 대한 조건을 따로 구한 뒤 공통부분을 잡아도 된다.",
            "꼭짓점이 두 직선 사이에 있으면 된다고 보았다.",
          ],
          [
            `$f(x)=${vtxK(A, h, -A * h * h)}$의 그래프는 ${up ? "아래로" : "위로"} 볼록하고 축 $x=${ft(h)}$${after(h)} 범위 안에 있으므로 ${up ? "최솟값" : "최댓값"}은 꼭짓점에서의 값 $${kc(vert)}$이다. 양 끝에서의 값 $f(${lo})=${kc(f0(lo))}$, $f(${hi})=${kc(f0(hi))}$ 가운데 축에서 더 먼 끝 $x=${far}$에서의 값 $${kc(f0(far))}$이 ${up ? "최댓값" : "최솟값"}이다.`,
            "꼭짓점에서의 값은 구했으나 다른 쪽 값이 생기는 끝을 고르지 못했다.",
            "양 끝과 꼭짓점에서의 값을 모두 구해 견주어도 된다.",
            `${up ? "최댓값" : "최솟값"}을 축에 가까운 끝 $x=${near}$에서의 값으로 잡았다.`,
          ],
          [
            `$${kc(mn)}${gt}${m}$에서 $k${gt}${ft(L)}$이고, $${kc(mx)}${lt}${M}$에서 $k${lt}${ft(U)}$이다.`,
            "두 부등식을 세웠으나 $k$에 대하여 풀지 못했다.",
            "두 부등식을 $k$에 대한 일차부등식으로 정리하여 수직선에 나타내도 된다.",
            "상수항을 옮기면서 부호를 바꾸지 않았다.",
          ],
          `$${ft(L)}<${ft(U)}$이므로 두 조건을 함께 만족시키는 $k$가 있다.`,
          `따라서 구하는 $k$의 값의 범위는 ${ans}이다.`,
        ],
      };
    },
    check([lo, hi, f, m, M], form) {
      const strict = form === 0;
      const g = E(f);
      const span = spanN(lo, true, hi, true);
      const L = lowEnd(kOnSpan(E(`${f}-(${m})`), strict ? ">" : "\\ge", span, "all", false));
      const U = highEnd(kOnSpan(E(`${f}-(${M})`), strict ? "<" : "\\le", span, "all", false));
      need(L.v.cmp(U.v) < 0, "k가 없습니다.");
      return res(regionText([{ lo: L.v, loIn: L.inc, hi: U.v, hiIn: U.inc }]), [g], endFacts(g, [lo, hi]), [rat(L.v), rat(U.v)]);
    },
  }),
];
