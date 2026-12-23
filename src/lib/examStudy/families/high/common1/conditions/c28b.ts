/** HC10228 이차부등식의 해의 조건 — 응용. 이차항의 계수가 문자인 부등식, 해에서 정하는 식, 두 그래프의 위치. */
import { E, Q, eq, minus, n, need, put, rat, res, scale, times, val, type Sum } from "../../check";
import { spec, type HighSpec } from "../../spec";
import {
  Qn,
  atK,
  endsOf,
  integersIn,
  kRegion,
  kRegionOf,
  readIneq,
  regionText,
  tri,
  vertex,
  xSet,
  zerosOf,
} from "./check";
import { DISCRIMINANT, INEQUALITY, MEET_LINE, MEET_X, SOLVE_QUAD, VERTEX, ineq, polyText } from "./c28a";
import { P, coV, discOf, factorK, ft, kroots, pick, polyT, pquad, rangeT, sqT, touch, xQuad, type Co } from "./kit";

/**
 * 실수 계수 이차식(k)이 음수(strict) 또는 0 이하이고 above 보다 큰 정수 k의 개수. 이차항의 계수는 양수라고 본다.
 * 잘못 세운 판별식으로 풀어도 이차항의 계수가 양수일 조건(k>above)은 함께 세운다고 본다.
 */
function countBelow(f: P, strict: boolean, above = -Infinity): number {
  const [a, b, c] = [f.at("k", 2).n, f.at("k", 1).n, f.at("k", 0).n];
  const D = b * b - 4 * a * c;
  if (D < 0) return 0;
  const [lo, hi] = [(-b - Math.sqrt(D)) / (2 * a), (-b + Math.sqrt(D)) / (2 * a)];
  let count = 0;
  for (let v = Math.ceil(lo - 1); v <= Math.floor(hi + 1); v++)
    if (v > above && (strict ? v > lo + 1e-9 && v < hi - 1e-9 : v >= lo - 1e-9 && v <= hi + 1e-9)) count++;
  return count;
}
const wrapN = (v: number) => (v < 0 ? `(${v})` : `${v}`);
/** 범위 안의 정수의 합 */
const sumRange = (lo: number, hi: number, inLo = true, inHi = true) => {
  let s = 0;
  for (let v = Math.ceil(lo - 1); v <= Math.floor(hi + 1); v++)
    if ((inLo ? v >= lo - 1e-9 : v > lo + 1e-9) && (inHi ? v <= hi + 1e-9 : v < hi - 1e-9)) s += v;
  return lo > hi ? NaN : s;
};
const sorted = (a: number, b: number): [number, number] => (a < b ? [a, b] : [b, a]);
/** 판별식의 4분의 1 (검산 쪽, 해설에 적힌 중간값) */
const quarterOf = (f: Sum) => {
  const [A, B, C] = tri(f);
  return times(minus(times(B, B), times(scale(A, 4), C)), n(1, 4));
};

/**
 * (k-p)x^2-2(k-p)x+c 가 모든 실수 x 에서 성립하는 정수 k 의 개수. k=p 이면 좌변이 양수 c 로 늘 성립하고, k>p 이면
 * 판별식의 조건이 (k-p)(k-p-c) 가 음수(또는 0 이하)이다.
 */
function zeroHolds(form: number, p: number, c: number, under: number) {
  const [A, B, C]: Co[] = [[1, 1, -p], [-2, 1, -p], [1, 0, c]];
  const strict = form === 0;
  const rel = strict ? "<" : "\\le ";
  const d = discOf(A, B, C);
  const top = p + c;
  const v = strict ? c : c + 1;
  const K = P.v("k");
  const kp = K.minus(p);
  // 잘못 세운 판별식(k 의 이차식)마다, k>p 에서 그 조건을 만족시키는 정수에 k=p 를 더한 개수. 끝없이 많으면 NaN
  const counted = (f: P, withP = true) => {
    const [a2, a1, a0] = [f.at("k", 2).n, f.at("k", 1).n, f.at("k", 0).n];
    let s = 0;
    for (let k = p + 1; k <= p + 400; k++) {
      const w = a2 * k * k + a1 * k + a0;
      if (strict ? w < 0 : w <= 0) s++;
    }
    return s >= 399 ? NaN : s + (withP ? 1 : 0);
  };
  const wrongs: [number, string][] = [
    [v - 1, `$k=${p}$이면 이차부등식이 아니라고 보아 $k=${p}$를 뺐다.`],
    strict
      ? [v + 1, `그래프가 $x$축에 접할 때도 부등식이 성립한다고 보아 판별식이 $0$인 끝 $k=${top}$를 넣었다.`]
      : [v - 2, `$k=${p}$를 빼고, 그래프가 $x$축에 접하면 부등식이 성립하지 않는다고 보아 $k=${top}$도 뺐다.`],
    [counted(kp.times(kp).minus(kp.times(4 * c))), `$\\dfrac{D}{4}$를 세우면서 $${c}${kp.par}$에 $4$를 곱한 채로 두었다.`],
    [counted(K.times(K).minus(p * p).minus(kp.times(c))), `$${kp.par}^2$을 $k^2-${p * p}$로 잘못 전개하였다.`],
    [counted(kp.times(kp).minus(K.times(c)).plus(p)),`$${c}${kp.par}$를 $${K.times(c).tex}${p > 0 ? "-" : "+"}${Math.abs(p)}$로 잘못 전개하였다.`],
  ];
  return {
    branch: strict ? "계수가 0일 때 성립, 접하는 끝을 뺌" : "계수가 0일 때 성립, 접하는 끝을 넣음",
    form,
    slots: [pquad(A, B, C)],
    answer: `$${v}$`,
    steps: [
      `$k=${p}$이면 좌변은 $x$에 관계없이 $${c}$이므로 부등식은 모든 실수 $x$에 대하여 성립한다. 곧 $k=${p}$는 조건에 맞는다.`,
      `$k\\ne ${p}$이면 이차부등식이므로 모든 실수 $x$에 대하여 성립하려면 이차함수의 그래프가 아래로 볼록하고 ${strict ? "$x$축과 만나지 않아야" : "$x$축과 만나지 않거나 접해야"} 한다. 곧 $${kp.tex}>0$이고 판별식 $D$가 $D${rel}0$이어야 한다.`,
      `$${d.name}=${d.chain}${rel}0$, 곧 $${factorK(d.poly)}${rel}0$이므로 $${rangeT([p, !strict], [top, !strict])}$이고, ${strict ? `이 범위의 $k$는 모두 $${p}$보다 크므로 이차항의 계수도 양수이다` : `이 가운데 $k\\ne ${p}$인 것은 $${rangeT([p, false], [top, true])}$이고 이차항의 계수도 양수이다`}. 좌변을 $${kp.par}(x-1)^2${K.times(-1).plus(top).tex}$로 고쳐 축 $x=1$에서의 값 $${K.times(-1).plus(top).tex}$이 ${strict ? "양수" : "$0$ 이상"}일 조건으로 보아도 같다.`,
      `여기에 $k=${p}$를 더하면 $${rangeT([p, true], [top, !strict])}$이므로 정수 $k$는 $${p}$부터 $${strict ? top - 1 : top}$까지 $${v}$개이다.`,
    ],
    wrong: pick(v, wrongs.map(([w, why]) => [w > 0 ? w : NaN, why]), under),
  };
}

export const c28b: readonly HighSpec[] = [
  /* ── 응용 ── */
  spec({
    key: "letter-leading-excluded-integer-count",
    format: "객관식",
    difficulty: "응용",
    title: "이차항의 계수가 문자인 부등식이 모든 실수에서 성립하는 정수 k의 개수",
    ability: "understanding",
    plan: "이차항의 계수가 0인 경우를 따로 보고, 0이 아니면 그래프가 아래로 볼록하고 x축과 만나지 않을 조건을 함께 세운다.",
    why: "이차항의 계수가 0인 경우와 아닌 경우를 나누어야 한다.",
    concepts: [1],
    pre: [DISCRIMINANT, SOLVE_QUAD],
    prompt: [
      "모든 실수 $x$에 대하여 부등식 $@>0$이 성립하도록 하는 정수 $k$의 개수는?",
      "모든 실수 $x$에 대하여 부등식 $@\\ge 0$이 성립하도록 하는 정수 $k$의 개수는?",
    ],
    // p=q 이면 k=p 일 때 좌변이 양수인 상수가 되어 k=p 가 답에 든다. k 를 평행이동해도 남는 q-p 와 c 가 문항마다 다르다.
    args: [
      [0, -2, 0, 1, 0],
      [0, -3, -3, 4, 1],
      [1, -3, 3, 1, 2],
      [1, -2, -2, 7, 3],
      [1, -1, 2, 4, 4],
    ] as [form: number, p: number, q: number, c: number, under: number][],
    make(form: number, p: number, q: number, c: number, under: number) {
      if (p === q) return zeroHolds(form, p, c, under);
      const [A, B, C]: Co[] = [[1, 1, -p], [-2, 1, -q], [1, 0, c]];
      const strict = form === 0;
      const d = discOf(A, B, C);
      const [r1, r2] = kroots(d.poly);
      need(p < r1, "판별식의 범위가 이차항의 계수가 양수인 쪽에 있지 않습니다.");
      const v = r2 - r1 + (strict ? -1 : 1);
      const [lo, hi] = strict ? [r1 + 1, r2 - 1] : [r1, r2];
      const slope = coV(B, p);
      const root = -c / slope;
      const K = P.v("k");
      const h = K.minus(q);
      const rel = strict ? ">" : "\\ge ";
      const lin = `${polyT([slope, c])}${rel}0`;
      const wrongs: [number, string][] = [
        [v + 1, `$k=${p}$이면 부등식이 $${lin}$이 되어 성립한다고 보고 $k=${p}$를 넣었다.`],
        strict
          ? [v + 2, "그래프가 $x$축에 접할 때도 부등식이 성립한다고 보고 판별식이 $0$인 두 끝을 넣었다."]
          : [v - 2, "그래프가 $x$축에 접하면 부등식이 성립하지 않는다고 보고 판별식이 $0$인 두 끝을 뺐다."],
        strict ? [v + 3, `판별식이 $0$인 두 끝과 $k=${p}$를 모두 넣었다.`] : [v - 1, `판별식이 $0$인 두 끝을 빼고 $k=${p}$를 넣었다.`],
        [countBelow(h.times(h).minus(K.minus(p).times(4 * c)), strict, p),"$\\dfrac{D}{4}$를 세우면서 $4$를 곱한 항을 그대로 두었다."],
        // 부호를 바꾼 일차항의 계수가 k=p 에서 0 이 되면, 그 풀이로는 k=p 에서 좌변이 상수 c 가 되어 c 의 부호로 k=p 를 정한다.
        p + q === 0 && (strict ? c > 0 : c >= 0)
          ? [
              countBelow(K.plus(q).times(K.plus(q)).minus(K.minus(p).times(c)), strict, p) + 1,
              `일차항의 계수에서 $k$의 값에 더하는 수의 부호를 바꾸어 일차항의 계수를 $-2${K.plus(q).par}$로 보았고, 그러면 $k=${p}$일 때 좌변이 $${c}$이 되어 성립하므로 $k=${p}$도 넣었다.`,
            ]
          : [countBelow(K.plus(q).times(K.plus(q)).minus(K.minus(p).times(c)), strict, p), "일차항의 계수에서 $k$의 값에 더하는 수의 부호를 바꾸었다."],
        [countBelow(K.times(K).minus(q * q).minus(K.minus(p).times(c)), strict, p),`$${h.par}^2$을 $k^2-${q * q}$로 잘못 전개하였다.`],
        [hi - lo, `정수의 개수를 $${hi}-${wrapN(lo)}$로 세어 하나를 빠뜨렸다.`],
        [countBelow(h.times(h).plus(K.minus(p).times(c)), strict, p),`$${c === 1 ? "" : c}${K.minus(p).par}$를 빼야 하는데 더하였다.`],
        [countBelow(h.times(h).minus(K.times(c)).plus(p), strict, p),`$${c === 1 ? "" : c}${K.minus(p).par}$를 $${K.times(c).tex}${p > 0 ? "-" : "+"}${Math.abs(p)}$로 잘못 전개하였다.`],
        [countBelow(K.times(K).plus(q * q).minus(K.minus(p).times(c)), strict, p),`$${h.par}^2$을 $k^2+${q * q}$으로 잘못 전개하였다.`],
      ];
      return {
        branch: strict ? "0보다 크다, 접하는 끝을 뺌" : "0 이상, 접하는 끝을 넣음",
        form,
        slots: [pquad(A, B, C)],
        answer: `$${v}$`,
        steps: [
          `$k=${p}$이면 부등식은 $${lin}$이 되어 $x${strict ? "\\le " : "<"}${ft(root)}$인 $x$에서는 성립하지 않으므로 조건에 맞지 않는다.`,
          `$k\\ne ${p}$이면 이차부등식이므로 모든 실수 $x$에 대하여 성립하려면 이차함수의 그래프가 아래로 볼록하고 ${strict ? "$x$축과 만나지 않아야" : "$x$축과 만나지 않거나 접해야"} 한다. 곧 $${K.minus(p).tex}>0$이고 판별식 $D$가 $D${strict ? "<" : "\\le "}0$이어야 한다.`,
          `$${d.name}=${d.chain}${strict ? "<" : "\\le "}0$, 곧 $${factorK(d.poly)}${strict ? "<" : "\\le "}0$이므로 $${rangeT([r1, !strict], [r2, !strict])}$이다. 이 범위의 $k$는 모두 $${p}$보다 크므로 이차항의 계수도 양수이다.`,
          `따라서 정수 $k$는 $${lo}$부터 $${hi}$까지 $${v}$개이다.`,
        ],
        // 정수가 하나도 없다는 오답은 풀지 않고도 지워지므로 쓰지 않는다.
        wrong: pick(v, wrongs.map(([w, why]) => [w > 0 ? w : NaN, why]), under),
      };
    },
    check([f], form) {
      const text = ineq(f, form ? "\\ge " : ">");
      const ps = kRegion(text, (s) => s === "all", false);
      const { f: g } = readIneq(text);
      const [A, B, C] = tri(g);
      // 이차항의 계수가 0인 k 에서 부등식이 성립하는 x 의 경계(일차항도 0이면 그때의 상수항)
      const [p] = zerosOf(A).exact;
      const at = (s: Sum) => put(s, "k", rat(p));
      const slope = val(at(B));
      if (slope.eq(Qn(0))) {
        const q4 = times(minus(times(B, B), times(scale(A, 4), C)), n(1, 4));
        // 축은 k 에 관계없다(이차항과 일차항이 같은 인수를 가진다).
        const k1 = rat(p.add(Qn(1)));
        const axis = val(put(B, "k", k1)).neg().div(val(put(A, "k", k1)).add(val(put(A, "k", k1))));
        return res(n(integersIn(ps).length), [rat(val(at(C))), ...zerosOf(q4).exact.map(rat), eq("x", axis)]);
      }
      const root = val(at(C)).neg().div(slope);
      return res(n(integersIn(ps).length), [...endsOf(ps).map(rat), rat(root)]);
    },
  }),
  spec({
    key: "solution-set-then-linear-substitution-sum",
    format: "객관식",
    difficulty: "응용",
    title: "해가 주어진 이차부등식에 일차식을 넣은 부등식의 정수인 해의 합",
    ability: "problem_solving",
    plan: "f(x)의 부호가 정해지는 x의 범위를 읽고, 그 x 자리에 일차식을 넣어 일차부등식으로 푼다.",
    why: "주어진 해에서 부호가 정해지는 범위를 읽고 일차부등식 두 개를 풀면 된다.",
    concepts: [3],
    pre: [SOLVE_QUAD, INEQUALITY],
    prompt: [
      "이차함수 $f(x)$에 대하여 이차부등식 $f(x)\\ge 0$의 해가 $@\\le x\\le @$일 때, 부등식 $f(@)\\ge 0$을 만족시키는 모든 정수 $x$의 값의 합은?",
      "이차함수 $f(x)$에 대하여 이차부등식 $f(x)<0$의 해가 $x<@$ 또는 $x>@$일 때, 부등식 $f(@)\\ge 0$을 만족시키는 모든 정수 $x$의 값의 합은?",
    ],
    args: [
      [1, -4, 7, -3, -2, 0],
      [0, -5, 6, 2, -1, 1],
      [1, -5, 7, 2, -1, 2],
      [0, -4, 3, 2, 1, 3],
      [0, -4, 2, -3, 1, 4],
    ] as [form: number, p: number, q: number, m: number, c: number, under: number][],
    make(form: number, p: number, q: number, m: number, c: number, under: number) {
      const t = polyT([m, c]);
      const [lo, hi] = [(p - c) / m, (q - c) / m].sort((a, b) => a - b);
      const S = sumRange;
      const v = S(lo, hi);
      const [first, last] = [Math.ceil(lo - 1e-9), Math.floor(hi + 1e-9)];
      need(last - first >= 1, "정수가 둘 이상이어야 합니다.");
      const flip = m < 0;
      const set = form ? `$x<${p}$ 또는 $x>${q}$` : `$${p}\\le x\\le ${q}$`;
      return {
        branch: `${form ? "해의 바깥에서 0 이상" : "해 그대로"}, ${flip ? "음수로 나눔" : "양수로 나눔"}`,
        form,
        slots: [p, q, t],
        answer: `$${v}$`,
        steps: [
          form
            ? `이차부등식 $f(x)<0$의 해가 ${set}이므로 $f(x)\\ge 0$을 만족시키는 $x$의 값의 범위는 $${p}\\le x\\le ${q}$이다. 두 끝에서는 $f(x)=0$이므로 넣는다.`
            : `이차부등식 $f(x)\\ge 0$의 해가 ${set}이므로 $f(x)\\ge 0$은 $${p}\\le x\\le ${q}$일 때만 성립한다.`,
          `따라서 $f(${t})\\ge 0$이려면 $${p}\\le ${t}\\le ${q}$이어야 한다.`,
          `${c < 0 ? `각 변에 $${-c}$를 더하면` : `각 변에서 $${c}$를 빼면`} $${p - c}\\le ${polyT([m, 0])}\\le ${q - c}$이고, ${flip ? `각 변을 음수 $${m}$로 나누면 부등호의 방향이 바뀌어` : `각 변을 $${m}$로 나누면`} $${rangeT([lo, true], [hi, true], "x")}$이다.`,
          `따라서 정수 $x$는 $${first}$부터 $${last}$까지이고 그 합은 $${v}$이다.`,
        ],
        wrong: pick(
          v,
          [
            [S(p, q), `$${t}$ 자리에 넣지 않고 $${p}\\le x\\le ${q}$의 정수를 더하였다.`],
            [S(lo, hi, false, false), "등호가 있는 부등식인데 범위의 끝을 넣지 않았다."],
            [S(...sorted((p + c) / m, (q + c) / m)), `각 변에서 $${c}$를 빼야 하는데 더하였다.`],
            [S(p - c, q - c), `각 변을 $${m}$로 나누지 않았다.`],
            [flip ? 0 : NaN, "음수로 나누고도 부등호의 방향을 바꾸지 않아 범위가 비었다고 보았다."],
            [S(...sorted(p / m - c, q / m - c)), `각 변을 $${m}$로 먼저 나눈 뒤 $${c}$를 그대로 빼었다.`],
            [S(lo, hi) - first, `범위의 왼쪽 끝 $x=${first}$를 빠뜨리고 더하였다.`],
          ],
          under,
        ),
      };
    },
    check([p, q, t], form) {
      // 해가 그렇게 되는 이차함수 하나: f(x)=-(x-p)(x-q)
      const f = E(`-(x-(${p}))(x-(${q}))`);
      const want = form ? `$x<${p}$ 또는 $x>${q}$` : `$${p}\\le x\\le ${q}$`;
      need(regionText(xSet(`${polyText(f)}${form ? "<" : "\\ge "}0`), "x") === want, "주어진 해와 다릅니다.");
      const g = put(f, "x", E(t));
      const ps = xSet(`${polyText(g)}\\ge 0`);
      return res(n(integersIn(ps).reduce((a, b) => a + b, 0)), endsOf(ps).map(rat));
    },
  }),
  spec({
    key: "letter-leading-single-solution-value",
    format: "단답형",
    difficulty: "응용",
    title: "이차항의 계수가 k인 이차부등식의 해가 오직 하나일 때의 해",
    ability: "calculation",
    plan: "판별식이 0이 되는 k 두 개 가운데 그래프의 볼록한 방향이 맞는 것을 고른다.",
    why: "판별식이 0인 k 둘 가운데 하나를 이차항의 계수의 부호로 골라야 한다.",
    concepts: [2],
    pre: [DISCRIMINANT, MEET_X],
    prompt: [
      "$x$에 대한 이차부등식 $@\\le 0$의 해가 오직 하나일 때, 그 해를 구하시오.",
      "$x$에 대한 이차부등식 $@\\ge 0$의 해가 오직 하나일 때, 그 해를 구하시오.",
    ],
    // 넷째 값은 상수항의 k의 계수(없으면 2). 이차항의 계수를 t 로 놓은 판별식 (1-g)t^2+et+a^2 의 꼴이 문항마다,
    // 그리고 single-solution-three-cases-written 의 다섯 문항과도 다르다(평행이동 · 배수로 같아지지 않는다).
    args: [
      [1, 2, -7],
      [-1, 3, 2],
      // no-solution-letter-leading-range-written 의 kx^2-2(k+2)x+3k+6<0 과 판별식이 같았으므로 바꿨다.
      [-1, 5, 10, 6],
      [1, -3, 0, 4],
      [1, 4, 6, 3],
    ] as [s: number, a: number, d: number, g?: number][],
    make(s: number, a: number, d: number, g = 2) {
      const base: Co[] = [[1, 1, 0], [2, 1, -a], [1, g, d]];
      const [A, B, C] = s > 0 ? base : (base.map(([t, u, v]) => [-t, u, v]) as Co[]);
      const dd = discOf(A, B, C);
      const [r1, r2] = kroots(dd.poly);
      need(r1 < 0 && r2 > 0, "두 k의 부호가 같습니다.");
      const k = r2;
      const t = touch(A, B, C, [k], true);
      const [a2, b2] = [coV(A, r1), coV(B, r1)];
      const bad = P.coef([a2, b2, coV(C, r1)]);
      const hb = -b2 / (2 * a2);
      need(hb !== 0, "버리는 k에서 좌변이 완전제곱식으로 바뀌지 않습니다.");
      const lead = a2 === -1 ? "-" : `${a2}`;
      const up = s > 0;
      return {
        branch: up ? "작거나 같다, 이차항의 계수 k" : "크거나 같다, 이차항의 계수 -k",
        form: up ? 0 : 1,
        slots: [pquad(A, B, C)],
        answer: `$x=${ft(t.h)}$`,
        steps: [
          `해가 오직 하나이려면 이차함수의 그래프가 $x$축에 접하고, 접하는 점 밖에서는 부등식이 성립하지 않아야 한다. 곧 판별식 $D$가 $D=0$이고 그래프가 ${up ? "아래로" : "위로"} 볼록해야 한다.`,
          `$${dd.name}=${dd.chain}=0$, 곧 $${factorK(dd.poly)}=0$이므로 $k=${r1}$ 또는 $k=${r2}$이다.`,
          `$k=${r1}$이면 좌변은 $${bad.tex}=${lead}${sqT(hb)}$이 되어 모든 실수 $x$에 대하여 부등식이 성립하므로 해가 무수히 많다.`,
          `$k=${k}$이면 좌변은 $${t.poly}=${t.sq}$이 되어 부등식은 $x=${ft(t.h)}$일 때만 성립한다.`,
          `따라서 구하는 해는 $x=${ft(t.h)}$이다.`,
        ],
      };
    },
    check([f], form) {
      const text = ineq(f, form ? "\\ge " : "\\le ");
      const ps = kRegion(text, (s) => s === "one", true);
      need(ps.length === 1 && !!ps[0].lo && !!ps[0].hi && ps[0].lo.eq(ps[0].hi), "k가 하나로 정해지지 않습니다.");
      const g = put(readIneq(text).f, "k", rat(ps[0].lo!));
      return res(regionText(xSet(`${polyText(g)}${form ? "\\ge " : "\\le "}0`), "x"), [eq("k", ps[0].lo!)]);
    },
  }),
  spec({
    key: "graph-above-another-parabola-count",
    format: "단답형",
    difficulty: "응용",
    title: "한 포물선이 다른 포물선보다 항상 위쪽에 있도록 하는 정수 k의 개수",
    ability: "understanding",
    plan: "두 함수의 차를 하나의 이차함수로 놓고 그 값이 항상 양수일 조건을 판별식으로 세운다.",
    why: "그래프의 위치 관계를 차의 부호로 바꾸어야 한다.",
    concepts: [1],
    pre: [DISCRIMINANT, MEET_LINE],
    prompt: [
      "이차함수 $y=@$의 그래프가 이차함수 $y=@$의 그래프보다 항상 위쪽에 있도록 하는 정수 $k$의 개수를 구하시오.",
      "이차함수 $y=@$의 그래프가 이차함수 $y=@$의 그래프보다 항상 아래쪽에 있도록 하는 정수 $k$의 개수를 구하시오.",
    ],
    args: [
      [0, "2x^2+kx+3", "x^2-x-1"],
      [0, "x^2+2kx+5", "-x^2+2x+3"],
      [1, "-x^2+2kx-10", "x^2-4x+8"],
      [0, "3x^2+kx+5", "x^2+3x-3"],
      [1, "-2x^2+kx-7", "x^2+x+5"],
    ] as [form: number, f: string, g: string][],
    make(form: number, f: string, g: string) {
      const diff = form ? P.of(g).minus(P.of(f)) : P.of(f).minus(P.of(g));
      const [A, B, C] = [diff.at("x", 2), diff.at("x", 1), diff.at("x", 0)];
      const half = B.at("k", 1).n % 2 === 0 && B.at("k", 0).n % 2 === 0;
      const hB = half ? B.over(2) : B;
      const disc = hB.times(hB).minus(A.times(C).times(half ? 1 : 4));
      const [r1, r2] = kroots(disc);
      const v = Math.ceil(r2) - Math.floor(r1) - 1;
      const name = half ? "\\dfrac{D}{4}" : "D";
      const sq = hB.tex.startsWith("-") ? `(${hB.times(-1).tex})^2` : `(${hB.tex})^2`;
      const [top, bottom] = form ? ["g", "f"] : ["f", "g"];
      return {
        branch: form ? "아래쪽, 아래 함수를 뺌" : "위쪽, 위 함수에서 뺌",
        form,
        slots: [f, g],
        answer: `$${v}$`,
        steps: [
          `$f(x)=${f}$, $g(x)=${g}$라 하면 모든 실수 $x$에 대하여 $${top}(x)-${bottom}(x)>0$이어야 한다.`,
          `$${top}(x)-${bottom}(x)=${xQuad(diff)}$이고 이차항의 계수가 양수이므로, 이 이차함수의 그래프가 $x$축과 만나지 않아야 한다. 곧 판별식 $D$가 $D<0$이어야 한다.`,
          `$${name}=${sq}-${A.times(C).times(half ? 1 : 4).tex}=${disc.tex}<0$, 곧 $${factorK(disc)}<0$이므로 $${rangeT([r1, false], [r2, false])}$이다.`,
          `따라서 정수 $k$는 $${Math.floor(r1) + 1}$부터 $${Math.ceil(r2) - 1}$까지 $${v}$개이다.`,
        ],
      };
    },
    check([f, g], form) {
      const diff = form ? minus(E(g), E(f)) : minus(E(f), E(g));
      const ps = kRegionOf(diff, ">", (s) => s === "all", false);
      return res(n(integersIn(ps).length), endsOf(ps).map(rat));
    },
  }),
  spec({
    key: "letter-leading-all-real-range-written",
    format: "서술형",
    difficulty: "응용",
    title: "이차항의 계수가 문자인 부등식이 모든 실수에서 성립하는 k의 범위",
    ability: "reasoning",
    plan: "이차항의 계수가 0인 경우를 따로 판단하고, 0이 아니면 완전제곱식의 꼭짓점의 y좌표로 조건을 세운다.",
    why: "이차항의 계수가 0인 경우를 나누고 부호 조건과 함께 범위를 정해야 한다.",
    concepts: [1],
    pre: [DISCRIMINANT, VERTEX],
    prompt: [
      "모든 실수 $x$에 대하여 부등식 $@\\ge 0$이 성립하도록 하는 실수 $k$의 값의 범위를 구하고, 그 과정을 서술하시오.",
      "모든 실수 $x$에 대하여 부등식 $@>0$이 성립하도록 하는 실수 $k$의 값의 범위를 구하고, 그 과정을 서술하시오.",
    ],
    args: [
      // k 를 평행이동해도 남는 것은 k=p 일 때의 상수항 2p+v 하나이므로, 문항마다 이 값을 다르게 둔다.
      [0, 1, -4],
      [1, -1, 5],
      [0, 2, -3],
      [1, -3, 2],
      [0, 3, -11],
    ] as [form: number, p: number, v: number][],
    make(form: number, p: number, v: number) {
      const [A, B, C]: Co[] = [[1, 1, -p], [2, 1, -p], [1, 2, v]];
      const strict = form === 1;
      const Cp = 2 * p + v;
      const holdsAtP = strict ? Cp > 0 : Cp >= 0;
      const t = -p - v;
      // k>p 에서의 조건: k+p+v (꼭짓점의 y좌표) 가 0 이상(또는 양수)
      const lowerOk = strict ? t < p : t <= p;
      need(holdsAtP === lowerOk, "k=p 의 판단과 k>p 의 범위가 이어지지 않습니다.");
      const ans = holdsAtP ? `$k\\ge ${p}$` : `$${rangeT([t, !strict], null)}$`;
      const rel = strict ? ">" : "\\ge ";
      const kp = P.v("k").minus(p);
      const vy = P.v("k").plus(p + v);
      const d = discOf(A, B, C);
      return {
        branch: holdsAtP ? "계수가 0인 k를 넣음" : "계수가 0인 k를 뺌",
        form,
        slots: [pquad(A, B, C)],
        answer: ans,
        steps: [
          [
            `$k=${p}$이면 좌변은 $x$에 관계없이 $${Cp}$이므로 ${holdsAtP ? "부등식은 모든 실수 $x$에 대하여 성립한다. 곧 $k=" + p + "$는 조건에 맞는다." : "부등식은 성립하지 않는다. 곧 $k=" + p + "$는 조건에 맞지 않는다."}`,
            "이차항의 계수가 $0$인 경우를 따로 살폈으나 그때 부등식이 성립하는지 판단하지 못했다.",
            "없음",
            holdsAtP
              ? `$k=${p}$이면 이차부등식이 아니라고 보고 이 경우를 빼었다.`
              : `$k=${p}$일 때 좌변이 $${Cp}$인데도 부등식이 성립한다고 잘못 판단하여 $k=${p}$를 넣었다.`,
          ],
          `$k\\ne ${p}$이면 모든 실수 $x$에 대하여 성립하려면 이차함수의 그래프가 아래로 볼록해야 하므로 $${kp.tex}>0$이어야 한다.`,
          [
            `좌변을 완전제곱식으로 고치면 $${pquad(A, B, C)}=${kp.par}(x+1)^2${vy.tex.startsWith("-") ? "" : "+"}${vy.tex}$이므로, 그래프의 축은 직선 $x=-1$이고 꼭짓점의 $y$좌표 $${vy.tex}$가 $0$${strict ? "보다 커야" : " 이상이어야"} 한다.`,
            "그래프가 아래로 볼록해야 함은 밝혔으나 꼭짓점의 $y$좌표에 대한 조건을 세우지 못했다.",
            `판별식을 써서 $${d.name}=${d.raw}=${factorK(d.poly)}${strict ? "<" : "\\le "}0$으로 세워도 된다.`,
            // 끝 t 가 k>p 밖이면 등호의 판단은 답을 바꾸지 않으므로, 그때는 조건을 거꾸로 세운 오류를 적는다.
            lowerOk
              ? `꼭짓점의 $y$좌표에 대한 조건을 거꾸로 세워 $${vy.tex}${strict ? "\\le " : "<"}0$으로 놓았다.`
              : `꼭짓점의 $y$좌표가 $0$${strict ? " 이상이면" : "보다 크면"} 된다고 보아 등호를 ${strict ? "넣었다" : "뺐다"}.`,
          ],
          [
            `$${vy.tex}${rel}0$에서 $${rangeT([t, !strict], null)}$이고, $k>${p}$와 함께 생각하면 ${lowerOk ? `$k>${p}$인 모든 $k$가 조건에 맞는다` : `$${rangeT([t, !strict], null)}$이다`}.`,
            "$k$에 대한 부등식은 풀었으나 $k$가 이차항의 계수를 양수로 만드는 범위와 함께 정하지 못했다.",
            `$k>${p}$인 $k$의 값을 몇 개 넣어 꼭짓점의 $y$좌표의 부호를 살핀 뒤 일차부등식으로 정리해도 된다.`,
            lowerOk
              ? `이차항의 계수가 음수인 경우까지 넣어 $${rangeT([t, !strict], null)}$ 전체를 답으로 하였다.`
              : `$${vy.tex}${rel}0$을 풀면서 부등호의 방향을 거꾸로 하여 $${p}<k${strict ? "<" : "\\le "}${t}$를 답으로 하였다.`,
          ],
          holdsAtP
            ? `이 범위에 조건에 맞는 $k=${p}$를 합하면 구하는 $k$의 값의 범위는 ${ans}이다.`
            : `따라서 구하는 $k$의 값의 범위는 ${ans}이다.`,
        ],
      };
    },
    check([f], form) {
      const text = ineq(f, form ? ">" : "\\ge ");
      const { f: g } = readIneq(text);
      const [A, , C] = tri(g);
      const [p] = zerosOf(A).exact;
      const ps = kRegion(text, (s) => s === "all", false);
      // 이차항의 계수가 0이 아닌 k 하나에서 그래프의 축(어느 k 에서나 같다)
      const [axis] = vertexAt(g, p.add(Qn(1)));
      // 꼭짓점의 y좌표가 0 이 되는 k
      const t = zerosOf(minus(C, A)).exact[0];
      return res(regionText(ps), [put(C, "k", rat(p))], [g, eq("x", axis), minus(C, A)], [rat(t)]);
    },
  }),
  spec({
    key: "no-solution-letter-leading-range-written",
    format: "서술형",
    difficulty: "응용",
    title: "이차항의 계수가 k인 부등식의 해가 없을 k의 범위",
    ability: "problem_solving",
    plan: "해가 없다는 조건을 반대쪽 부등식이 모든 실수에서 성립하는 조건으로 바꾸고, 이차항의 계수가 0인 경우를 따로 판단한다.",
    why: "해가 없다는 조건을 바꾸어 읽고, 이차항의 계수가 0인 경우와 볼록한 방향을 함께 따져야 한다.",
    concepts: [2],
    pre: [DISCRIMINANT, SOLVE_QUAD],
    prompt: [
      "$x$에 대한 부등식 $@<0$의 해가 없도록 하는 실수 $k$의 값의 범위를 구하고, 그 과정을 서술하시오.",
      "$x$에 대한 부등식 $@>0$의 해가 없도록 하는 실수 $k$의 값의 범위를 구하고, 그 과정을 서술하시오.",
    ],
    // 넷째 값은 상수항의 k의 계수(없으면 2). 판별식 (1-g)k^2+(2a-d)k+a^2 의 꼴이 문항마다 다르다.
    args: [
      [0, 2, 1],
      [1, -3, 2],
      [0, -2, -4],
      [1, 6, 7],
      [0, 2, 6, 3],
    ] as [form: number, a: number, d: number, g?: number][],
    make(form: number, a: number, d: number, g = 2) {
      const [A, B, C]: Co[] = [[1, 1, 0], [-2, 1, a], [1, g, d]];
      const up = form === 0;
      const rel = up ? "<" : ">";
      const d4 = discOf(A, B, C);
      const [r1, r2] = kroots(d4.poly);
      need(r1 < 0 && r2 > 0, "판별식이 0이 되는 두 k의 부호가 같습니다.");
      const ans = up ? `$k\\ge ${r2}$` : `$k\\le ${r1}$`;
      const [b0, c0] = [coV(B, 0), coV(C, 0)];
      const root = -c0 / b0;
      // 일차부등식 b0 x + c0 rel 0 이 성립하는 쪽
      const right = up ? b0 < 0 : b0 > 0;
      const lin = `${polyT([b0, c0])}${rel}0`;
      const opp = up ? "\\ge " : "\\le ";
      const neg = d4.poly.times(-1);
      const keep = up ? `$k>0$` : `$k<0$`;
      const outside = `$k\\le ${r1}$ 또는 $k\\ge ${r2}$`;
      return {
        branch: up ? "0보다 작은 해가 없음, 아래로 볼록" : "0보다 큰 해가 없음, 위로 볼록",
        form,
        slots: [pquad(A, B, C)],
        answer: ans,
        steps: [
          `부등식 $${pquad(A, B, C)}${rel}0$의 해가 없으려면 모든 실수 $x$에 대하여 $${pquad(A, B, C)}${opp}0$이 성립해야 한다.`,
          [
            `$k=0$이면 부등식은 $${lin}$이 되어 $x${right ? ">" : "<"}${ft(root)}$인 $x$에서 성립하므로 해가 있다. 곧 $k=0$은 조건에 맞지 않는다.`,
            "이차항의 계수가 $0$인 경우를 따로 살폈으나 그때 부등식의 해가 있는지 판단하지 못했다.",
            `$k=0$일 때의 일차부등식에 $x=${ft(root + (right ? 1 : -1))}$를 넣어 성립함을 보여도 된다.`,
            "$k=0$이면 해가 없다고 잘못 판단하여 $k=0$을 넣었다.",
          ],
          [
            `$k\\ne 0$이면 이차부등식 $${pquad(A, B, C)}${opp}0$이 모든 실수 $x$에 대하여 성립해야 하므로 그래프가 ${up ? "아래로" : "위로"} 볼록하고 판별식 $D$가 $D\\le 0$이어야 한다. 곧 ${keep}이고 $${d4.name}=${d4.raw}=${d4.tex}\\le 0$이다.`,
            "그래프가 볼록한 방향은 밝혔으나 판별식에 대한 조건을 세우지 못했다.",
            `좌변을 완전제곱식으로 고쳐 꼭짓점의 $y$좌표가 ${up ? "$0$ 이상" : "$0$ 이하"}일 조건으로 세워도 된다.`,
            "해가 없을 조건을 $D<0$으로 세워 그래프가 $x$축에 접하는 경우를 뺐다.",
          ],
          [
            `$${d4.tex}\\le 0$에서 $${factorK(neg)}\\ge 0$이므로 ${outside}이다. 이 가운데 ${keep}인 것은 ${ans}이다.`,
            `$k$에 대한 이차부등식은 풀었으나 ${keep}과 함께 정하지 못했다.`,
            `${outside}의 두 부분에서 $k$의 부호를 따로 따져 골라도 된다.`,
            `${keep}을 빠뜨려 ${outside}를 답으로 하였다.`,
          ],
          `따라서 구하는 $k$의 값의 범위는 ${ans}이다.`,
        ],
      };
    },
    check([f], form) {
      const text = ineq(f, form ? ">" : "<");
      const ps = kRegion(text, (s) => s === "none", false);
      const { f: g } = readIneq(text);
      const [, B, C] = tri(g);
      const at = (s: Sum) => val(put(s, "k", 0));
      const root = at(C).neg().div(at(B));
      const q4 = quarterOf(g);
      return res(regionText(ps), [rat(root)], [q4], zerosOf(q4).exact.map(rat));
    },
  }),
];

/** k 에 수를 넣은 이차식의 꼭짓점 */
const vertexAt = (g: Sum, v: Q) => {
  const [A, B, C] = tri(g);
  return vertex([atK(A, v), atK(B, v), atK(C, v)]);
};
