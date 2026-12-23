/**
 * HC10228 이차부등식의 해의 조건 — 기본 · 응용.
 *
 * 모든 실수에서 성립하는 조건, 해가 없거나 하나뿐인 조건, 해에서 정하는 계수를 다룬다. 이차항의 계수가 문자이면
 * 0인 경우를 따로 본다. 발문이 «이차부등식»이면 이차항의 계수가 0이 아니고, «부등식»이면 0인 경우도 센다.
 */
import { E, eq, minus, n, need, put, rat, res, scale, solve, times, val, type Sum } from "../../check";
import { spec, type HighSpec } from "../../spec";
import { endsOf, integersIn, kRegion, readIneq, regionText, touchAtEnd, tri as triOf, xSet, type Piece } from "./check";
import {
  P,
  coV,
  discOf,
  factorK,
  insideT,
  kroots,
  outsideT,
  pairT,
  pick,
  pquad,
  rangeT,
  texts,
  touch,
  type Co,
} from "./kit";

export const DISCRIMINANT = "h1-02-08-c1";
export const MEET_X = "h1-02-11-c1";
export const MEET_LINE = "h1-02-11-c2";
export const SOLVE_QUAD = "h1-02-26-c1";
export const INEQUALITY = "m2-02-02-c3";
export const VERTEX = "m3-04-01-c15";
export const MINIMUM = "m3-04-03-c5";

/** 범위 조각 하나의 두 끝(닫힌 범위) */
export const closedEnds = (ps: readonly Piece[]) => {
  need(ps.length === 1 && !!ps[0].lo && !!ps[0].hi && ps[0].loIn && ps[0].hiIn, "닫힌 범위가 아닙니다.");
  return [ps[0].lo!, ps[0].hi!] as const;
};
/** 근의 합(근과 계수의 관계를 쓰지 않는 저작 쪽 오답 계산: 두 근을 직접 더한다. 허근이면 null) */
const rootSum = (f: P) => {
  const rs = (() => {
    try {
      return kroots(f);
    } catch {
      return null;
    }
  })();
  if (rs && rs.length === 2) return rs[0] + rs[1];
  // 유리수가 아닌 두 실근의 합
  const [a, b, c] = [f.at("k", 2).n, f.at("k", 1).n, f.at("k", 0).n];
  return b * b - 4 * a * c >= 0 ? -b / a : NaN;
};
/** 부등식의 글 */
export const ineq = (body: string, rel: string) => `${body}${rel}0`;
/** 범위의 끝 하나에서 좌변이 완전제곱식이 되는 것을 밝히는 문장 */
export function touchLine(A: Co, B: Co, C: Co, ends: readonly number[], tail = "등호가 성립한다.") {
  const t = touch(A, B, C, ends);
  return `$k=${t.k}$이면 좌변은 $${t.poly}=${t.sq}$이 되어 $x=${t.h}$에서 ${tail}`;
}

export const c28a: readonly HighSpec[] = [
  /* ── 기본 ── */
  spec({
    key: "all-real-range-end-sum",
    format: "객관식",
    difficulty: "기본",
    title: "모든 실수에서 성립하는 이차부등식과 k의 최댓값과 최솟값의 합",
    ability: "calculation",
    plan: "이차함수의 그래프가 x축보다 아래로 내려가지 않을 조건을 판별식으로 옮겨 k에 대한 이차부등식을 푼다.",
    why: "판별식을 세우고 k에 대한 이차부등식 하나를 풀면 된다.",
    concepts: [1],
    pre: [DISCRIMINANT, SOLVE_QUAD],
    prompt: [
      "모든 실수 $x$에 대하여 이차부등식 $@\\ge 0$이 성립하도록 하는 실수 $k$의 최댓값과 최솟값의 합은?",
      "모든 실수 $x$에 대하여 이차부등식 $@\\le 0$이 성립하도록 하는 실수 $k$의 최댓값과 최솟값의 합은?",
    ],
    args: [
      [1, [-2, 1, -1], [1, 2, 6], 4],
      [-1, [2, 1, 2], [1, -2, -7], 2],
      [1, [-2, 1, 3], [1, 3, 7], 1],
      [-1, [2, 1, -2], [1, -3, -4], 3],
      [1, [-2, 1, 1], [1, 1, 21], 0],
    ] as [s: number, B: Co, C: Co, under: number][],
    make(s: number, B: Co, C: Co, under: number) {
      const A: Co = [1, 0, s];
      const d = discOf(A, B, C);
      const [r1, r2] = kroots(d.poly);
      const v = r1 + r2;
      const up = s > 0;
      const h = P.v("k").times(B[1]).plus(B[2]);
      // 잘못 세운 판별식들
      const noQuarter = h.times(h).minus(P.v("k").times(C[1]).plus(C[2]).times(4 * s));
      const noHalf = h.times(h).times(4).minus(P.v("k").times(C[1]).plus(C[2]).times(s));
      const unsigned = h.times(h).minus(P.v("k").times(C[1]).plus(C[2]));
      return {
        branch: up ? "아래로 볼록, 등호 포함" : "위로 볼록, 등호 포함",
        form: up ? 0 : 1,
        slots: [pquad(A, B, C)],
        answer: `$${v}$`,
        steps: [
          up
            ? "이차항의 계수가 양수이므로 모든 실수 $x$에 대하여 성립하려면 이차함수의 그래프가 $x$축보다 아래로 내려가지 않아야 한다. 곧 이차방정식의 판별식 $D$가 $D\\le 0$이어야 한다. 그래프가 $x$축에 접할 때도 부등식은 성립하므로 등호를 넣는다."
            : "이차항의 계수가 음수이므로 모든 실수 $x$에 대하여 성립하려면 이차함수의 그래프가 $x$축보다 위로 올라가지 않아야 한다. 곧 이차방정식의 판별식 $D$가 $D\\le 0$이어야 한다. 그래프가 $x$축에 접할 때도 부등식은 성립하므로 등호를 넣는다.",
          `$${d.name}=${d.raw}=${d.tex}$이므로 $${d.tex}\\le 0$, 곧 $${factorK(d.poly)}\\le 0$이다.`,
          `${touchLine(A, B, C, [r1, r2])} 따라서 $${rangeT([r1, true], [r2, true])}$이고, $k$의 최댓값은 $${r2}$, 최솟값은 $${r1}$이므로 그 합은 $${v}$이다.`,
        ],
        wrong: pick(
          v,
          [
            [rootSum(noQuarter), "판별식을 $\\dfrac{D}{4}$로 줄이면서 $4$를 곱한 항을 그대로 두었다."],
            [rootSum(noHalf), "일차항의 계수를 $2$로 나누지 않고 $\\dfrac{D}{4}$를 세웠다."],
            [up ? NaN : rootSum(unsigned), "이차항의 계수 $-1$을 곱하지 않고 판별식을 세웠다."],
            [-v, `$${factorK(d.poly)}=0$의 두 근을 부호를 바꾸어 읽었다.`],
            [r1 * r2, "$k$의 최댓값과 최솟값의 합이 아니라 곱을 구했다."],
            [r2 - r1, "$k$의 최댓값과 최솟값의 합이 아니라 차를 구했다."],
            [2 * r2, "$k$의 최댓값만 구하고 두 배 하였다."],
            [2 * r1, "$k$의 최솟값만 구하고 두 배 하였다."],
          ],
          under,
        ),
      };
    },
    check([f], form) {
      const text = ineq(f, form ? "\\le " : "\\ge ");
      const ps = kRegion(text, (s) => s === "all", true);
      const [lo, hi] = closedEnds(ps);
      return res(rat(lo.add(hi)), [rat(lo), rat(hi), eq("x", touchAtEnd(text, [lo, hi]))]);
    },
  }),
  spec({
    key: "reciprocal-solution-set",
    format: "객관식",
    difficulty: "기본",
    title: "해가 주어진 이차부등식에서 계수를 바꾸어 놓은 이차부등식의 해",
    ability: "understanding",
    plan: "해의 양 끝이 이차방정식의 두 근이고 이차항의 계수가 양수임을 써서 계수를 정한 뒤 새 부등식을 푼다.",
    why: "계수 두 개를 정하고 이차부등식 하나를 풀면 된다.",
    concepts: [3],
    pre: [SOLVE_QUAD, INEQUALITY],
    prompt:
      "$x$에 대한 이차부등식 $x^2+ax+b<0$의 해가 $@<x<@$일 때, $x$에 대한 이차부등식 $bx^2+ax+1>0$의 해는? (단, $a$, $b$는 상수이다.)",
    args: [
      [1, 4],
      [-2, 3],
      [-3, -1],
      [-1, 4],
      [2, 3],
    ] as [p: number, q: number][],
    make(p: number, q: number) {
      const [a, b] = [-(p + q), p * q];
      const [u, w] = [1 / p, 1 / q].sort((s, t) => s - t);
      const pos = b > 0;
      const right = pos ? outsideT(u, w, false) : insideT(u, w, false);
      const flip = pos ? insideT(u, w, false) : outsideT(u, w, false);
      const [m1, m2] = [-1 / q, -1 / p].sort((s, t) => s - t);
      const bq = P.of("x^2").times(b).plus(P.v("x").times(a)).plus(1);
      return {
        branch: pos ? "새 이차항의 계수가 양수" : "새 이차항의 계수가 음수",
        slots: [p, q],
        answer: right,
        steps: [
          `이차항의 계수가 양수인 이차부등식 $x^2+ax+b<0$의 해가 $${p}<x<${q}$이므로 $x=${p}$, $x=${q}$는 이차방정식 $x^2+ax+b=0$의 두 근이다. 곧 $x^2+ax+b=${pairT(p, q)}=${P.of("x^2").plus(P.v("x").times(a)).plus(b).tex}$이므로 $a=${a}$, $b=${b}$이다.`,
          `새 부등식은 $${bq.tex}>0$이다. ${pos ? "" : `양변에 $-1$을 곱하면 $${bq.times(-1).tex}<0$이고, `}좌변을 인수분해하면 $${factorX(bq.times(pos ? 1 : -1))}${pos ? ">" : "<"}0$이다.`,
          `따라서 구하는 해는 ${right}이다.`,
        ],
        wrong: texts(right, [
          [flip, pos ? "부등호의 방향을 거꾸로 읽어 두 근 사이를 해로 골랐다." : "양변에 음수를 곱하고도 부등호의 방향을 바꾸지 않았다."],
          [pos ? outsideT(p, q, false) : insideT(p, q, false), "새 부등식의 근이 처음 부등식의 근과 같다고 보았다."],
          [pos ? outsideT(m1, m2, false) : insideT(m1, m2, false), "두 근의 역수를 구하면서 부호를 바꾸었다."],
          [pos ? outsideT(u, w, true) : insideT(u, w, true), "등호가 없는 부등식인데 두 근을 해에 넣었다."],
          [pos ? insideT(p, q, false) : outsideT(p, q, false), "처음 부등식의 해를 새 부등식의 해로 옮겨 적었다."],
        ]),
      };
    },
    check([p, q]) {
      // 해의 양 끝에서 이차식의 값은 0 이다.
      const f = E("x^2+ax+b");
      const [a, b] = solve([put(f, "x", E(p)), put(f, "x", E(q))], ["a", "b"]);
      // 처음 부등식의 해가 정말 주어진 것인지 본다.
      const first = xSet(`x^2+${sum(a)}x+${sum(b)}<0`);
      need(regionText(first, "x") === `$${p}<x<${q}$`, "처음 부등식의 해가 다릅니다.");
      const second = xSet(`${sum(b)}x^2+${sum(a)}x+1>0`);
      return res(regionText(second, "x"), [eq("a", a), eq("b", b)]);
    },
  }),
  spec({
    key: "single-solution-with-sign-of-k",
    format: "단답형",
    difficulty: "기본",
    title: "해가 오직 하나인 이차부등식과 부호가 정해진 k에서의 해",
    ability: "calculation",
    plan: "해가 하나뿐이려면 그래프가 x축에 접해야 하므로 판별식이 0이 되는 k를 구하고 부호 조건으로 하나를 고른다.",
    why: "판별식이 0인 k를 구하고 부호로 하나를 고르면 된다.",
    concepts: [2],
    pre: [DISCRIMINANT, MEET_X],
    prompt: [
      "$x$에 대한 이차부등식 $@\\le 0$의 해가 오직 하나일 때, 그 해를 구하시오. (단, $k$는 양수이다.)",
      "$x$에 대한 이차부등식 $@\\le 0$의 해가 오직 하나일 때, 그 해를 구하시오. (단, $k$는 음수이다.)",
    ],
    args: [
      // x · k 의 평행이동에도 남는 판별식의 폭이 차시 안의 다른 문항과 모두 다르게 고른다.
      [[-2, 1, -1], [1, -1, 7], 1],
      [[-2, 1, 0], [1, 0, 1], 1],
      [[-2, 1, -3], [1, 7, 23], -1],
      [[-2, 1, -2], [1, 0, 25], -1],
      [[-2, 1, 3], [1, 1, 33], 1],
    ] as [B: Co, C: Co, sign: number][],
    make(B: Co, C: Co, sign: number) {
      const A: Co = [1, 0, 1];
      const d = discOf(A, B, C);
      const [r1, r2] = kroots(d.poly);
      need(r1 < 0 && r2 > 0, "두 k의 부호가 같습니다.");
      const k = sign > 0 ? r2 : r1;
      const other = sign > 0 ? r1 : r2;
      const x0 = -coV(B, k) / 2;
      const f = P.coef([1, coV(B, k), coV(C, k)]);
      need(x0 !== -coV(B, other) / 2, "다른 k의 해와 같습니다.");
      return {
        branch: sign > 0 ? "양수인 k" : "음수인 k",
        form: sign > 0 ? 0 : 1,
        slots: [pquad(A, B, C)],
        answer: `$x=${x0}$`,
        steps: [
          "이차항의 계수가 양수이므로 이차함수의 그래프가 $x$축과 두 점에서 만나면 해가 무수히 많고, 만나지 않으면 해가 없다. 해가 오직 하나이려면 그래프가 $x$축에 접해야 하므로 판별식 $D$가 $D=0$이어야 한다.",
          `$${d.name}=${d.raw}=${d.tex}=0$, 곧 $${factorK(d.poly)}=0$이므로 $k=${r1}$ 또는 $k=${r2}$이다. $k$는 ${sign > 0 ? "양수" : "음수"}이므로 $k=${k}$이다.`,
          `$k=${k}$이면 부등식은 $${f.tex}\\le 0$, 곧 $${pairT(x0, x0)}\\le 0$이므로 해는 $x=${x0}$이다.`,
        ],
      };
    },
    check([f], form) {
      const ps = kRegion(ineq(f, "\\le "), (s) => s === "one", true);
      const ks = ps.map((p) => p.lo!).filter((v) => (form ? v.n < BigInt(0) : v.n > BigInt(0)));
      need(ps.every((p) => p.lo && p.hi && p.lo.eq(p.hi)) && ks.length === 1, "k가 하나로 정해지지 않습니다.");
      const at = put(readIneq(ineq(f, "\\le ")).f, "k", rat(ks[0]));
      const sol = xSet(`${polyText(at)}\\le 0`);
      return res(regionText(sol, "x"), [eq("k", ks[0])]);
    },
  }),
  spec({
    key: "no-solution-integer-count",
    format: "단답형",
    difficulty: "기본",
    title: "해가 없는 이차부등식이 되는 정수 k의 개수",
    ability: "calculation",
    plan: "위로 볼록한 그래프가 x축보다 위로 올라가지 않을 조건을 등호까지 넣어 판별식으로 세운다.",
    why: "판별식에 등호를 넣을지만 정하면 이차부등식 하나로 끝난다.",
    concepts: [2],
    pre: [DISCRIMINANT, SOLVE_QUAD],
    prompt: [
      "$x$에 대한 이차부등식 $@>0$의 해가 없도록 하는 정수 $k$의 개수를 구하시오.",
      "$x$에 대한 이차부등식 $@<0$의 해가 없도록 하는 정수 $k$의 개수를 구하시오.",
    ],
    args: [
      [-1, [2, 1, 7], [1, 4, -4]],
      [1, [2, 1, -2], [1, 1, -4]],
      [-1, [2, 1, 8], [1, 5, 4]],
      [1, [2, 1, 6], [1, 6, -4]],
      [-1, [2, 1, 2], [1, -4, -20]],
    ] as [s: number, B: Co, C: Co][],
    make(s: number, B0: Co, C0: Co) {
      // s=1 이면 위로 볼록한 식의 부호를 모두 바꾸어 아래로 볼록하게 쓴다.
      const [A, B, C]: Co[] = [[1, 0, s], s > 0 ? neg(B0) : B0, s > 0 ? neg(C0) : C0];
      const d = discOf(A, B, C);
      const [r1, r2] = kroots(d.poly);
      const v = r2 - r1 + 1;
      const up = s > 0;
      return {
        branch: up ? "아래로 볼록, 음수인 값이 없음" : "위로 볼록, 양수인 값이 없음",
        form: up ? 1 : 0,
        slots: [pquad(A, B, C)],
        answer: `$${v}$`,
        steps: [
          up
            ? "이차항의 계수가 양수이므로 해가 없으려면 이차함수의 그래프가 $x$축보다 아래로 내려가지 않아야 한다. 그래프가 $x$축에 접할 때 함숫값은 $0$ 이상이므로 부등식을 만족시키는 $x$가 없다. 곧 판별식 $D$가 $D\\le 0$이어야 한다."
            : "이차항의 계수가 음수이므로 해가 없으려면 이차함수의 그래프가 $x$축보다 위로 올라가지 않아야 한다. 그래프가 $x$축에 접할 때 함숫값은 $0$ 이하이므로 부등식을 만족시키는 $x$가 없다. 곧 판별식 $D$가 $D\\le 0$이어야 한다.",
          `$${d.name}=${d.raw}=${d.tex}\\le 0$, 곧 $${factorK(d.poly)}\\le 0$이므로 $${rangeT([r1, true], [r2, true])}$이다.`,
          `${touchLine(A, B, C, [r1, r2], `좌변이 $0$이 되고 다른 $x$에서는 ${up ? "양수" : "음수"}이므로 해가 없다.`)} 따라서 정수 $k$는 $${r1}$부터 $${r2}$까지 $${v}$개이다.`,
        ],
      };
    },
    check([f], form) {
      const text = ineq(f, form ? "<" : ">");
      const ps = kRegion(text, (s) => s === "none", true);
      const [lo, hi] = closedEnds(ps);
      return res(n(integersIn(ps).length), [rat(lo), rat(hi), eq("x", touchAtEnd(text, [lo, hi]))]);
    },
  }),
  spec({
    key: "all-real-strict-range-written",
    format: "서술형",
    difficulty: "기본",
    title: "등호가 없는 이차부등식이 모든 실수에서 성립하는 k의 범위",
    ability: "reasoning",
    plan: "그래프가 x축과 만나지 않을 조건이 판별식이 음수인 것임을 밝히고 k에 대한 이차부등식을 푼다.",
    why: "판별식의 부호 조건을 세우고 등호를 빼는 까닭을 밝히면 된다.",
    concepts: [1],
    pre: [DISCRIMINANT, MEET_X],
    prompt: [
      "모든 실수 $x$에 대하여 이차부등식 $@>0$이 성립하도록 하는 실수 $k$의 값의 범위를 구하고, 그 과정을 서술하시오.",
      "모든 실수 $x$에 대하여 이차부등식 $@<0$이 성립하도록 하는 실수 $k$의 값의 범위를 구하고, 그 과정을 서술하시오.",
    ],
    args: [
      [1, [-2, 1, 1], [1, 1, 1]],
      [-1, [-2, 1, -2], [1, 2, -4]],
      [1, [-2, 1, 3], [1, 1, 9]],
      [-1, [-2, 1, 1], [1, 0, 12]],
      [1, [-2, 1, -2], [1, 1, 16]],
    ] as [s: number, B: Co, C: Co][],
    make(s: number, B0: Co, C0: Co) {
      const [A, B, C]: Co[] = [[1, 0, 3 * s], s < 0 ? neg(B0) : B0, s < 0 ? neg(C0) : C0];
      const d = discOf(A, B, C);
      const [r1, r2] = kroots(d.poly);
      const ans = `$${rangeT([r1, false], [r2, false])}$`;
      const up = s > 0;
      return {
        branch: up ? "아래로 볼록, 항상 양수" : "위로 볼록, 항상 음수",
        form: up ? 0 : 1,
        slots: [pquad(A, B, C)],
        answer: ans,
        steps: [
          `이차항의 계수 $${3 * s}$이 ${up ? "양수" : "음수"}이므로 모든 실수 $x$에 대하여 성립하려면 이차함수의 그래프가 $x$축보다 ${up ? "위쪽" : "아래쪽"}에 있어 $x$축과 만나지 않아야 한다.`,
          [
            `그래프가 $x$축에 접하면 그 점에서 함숫값이 $0$이 되어 부등식이 성립하지 않으므로, 판별식 $D$가 $D<0$이어야 한다. 이때 $${d.name}=${d.raw}$이다.`,
            "판별식의 조건으로 옮겼으나 등호를 넣을지 정하지 않았다.",
            `완전제곱식으로 고쳐 꼭짓점의 $y$좌표가 ${up ? "양수" : "음수"}일 조건을 세워도 된다.`,
            "그래프가 $x$축에 접할 때도 성립한다고 보고 $D\\le 0$으로 놓았다.",
          ],
          [
            `$${d.name}=${d.tex}<0$, 곧 $${factorK(d.poly)}<0$이므로 ${ans}이다.`,
            "판별식에 대한 부등식은 세웠으나 $k$에 대한 이차부등식을 풀지 못했다.",
            "$k$에 대한 이차함수의 그래프가 $k$축보다 아래에 있는 범위를 찾아도 된다.",
            `$k$에 대한 이차부등식의 해를 $k<${r1}$ 또는 $k>${r2}$로 거꾸로 구했다.`,
          ],
          [
            `${touchLine(A, B, C, [r1, r2], "좌변이 $0$이 되어 부등식이 성립하지 않는다.")} $k=${touch(A, B, C, [r1, r2]).k === r2 ? r1 : r2}$일 때도 판별식이 $0$이어서 그래프가 $x$축에 접하므로 두 끝은 넣지 않는다.`,
            "한쪽 끝에서 부등식이 성립하지 않음은 밝혔으나 다른 끝을 살피지 않았다.",
            "두 끝에서 판별식이 $0$이 되어 그래프가 $x$축에 접한다는 것만 밝혀도 된다. 첫째 기준에서 접할 때 부등식이 성립하지 않음을 밝혔으면 이 기준도 채운 것으로 본다.",
            "판별식이 $0$인 끝에서도 부등식이 성립한다고 보고 두 끝을 범위에 넣었다.",
          ],
          `따라서 구하는 $k$의 값의 범위는 ${ans}이다.`,
        ],
      };
    },
    check([f], form) {
      const text = ineq(f, form ? "<" : ">");
      const [A, B, C] = triOf(readIneq(text).f);
      // 해설이 적은 판별식의 4분의 1
      const quarter = times(minus(times(B, B), times(scale(A, 4), C)), n(1, 4));
      const ps = kRegion(text, (s) => s === "all", true);
      return res(
        regionText(ps),
        [eq("\\dfrac{D}{4}", quarter)],
        [eq("\\dfrac{D}{4}", quarter), ...endsOf(ps).map(rat)],
        [eq("x", touchAtEnd(text, endsOf(ps)))],
      );
    },
  }),
  spec({
    key: "coefficients-from-outside-solution-written",
    format: "서술형",
    difficulty: "기본",
    title: "두 근의 바깥이 해인 이차부등식의 계수",
    ability: "understanding",
    plan: "해의 모양에서 이차항의 계수의 부호와 두 근을 읽고 이차식을 두 일차식의 곱으로 놓아 계수를 비교한다.",
    why: "해의 모양을 이차식의 꼴로 옮긴 뒤 계수 두 개를 비교하면 된다.",
    concepts: [3],
    pre: [SOLVE_QUAD, MEET_X],
    prompt: [
      "$x$에 대한 이차부등식 $ax^2+bx@\\ge 0$의 해가 $x\\le @$ 또는 $x\\ge @$일 때, 상수 $a$, $b$의 값을 각각 구하고, 그 과정을 서술하시오.",
      "$x$에 대한 이차부등식 $ax^2+bx@\\ge 0$의 해가 $@\\le x\\le @$일 때, 상수 $a$, $b$의 값을 각각 구하고, 그 과정을 서술하시오.",
    ],
    args: [
      [-6, -3, 1],
      [-12, 2, 3],
      [-4, -1, 2],
      [-9, 1, 3],
      [-15, -5, 1],
    ] as [c: number, p: number, q: number][],
    make(c: number, p: number, q: number) {
      const a = c / (p * q);
      const b = -a * (p + q);
      need(Number.isInteger(a) && p + q !== 0, "계수가 맞지 않습니다.");
      const up = a > 0;
      const ex = P.of("x^2").minus(P.v("x").times(p + q)).plus(p * q);
      const set = up ? `$x\\le ${p}$ 또는 $x\\ge ${q}$` : `$${p}\\le x\\le ${q}$`;
      const lhs = `ax^2+bx${sgnT(c)}`;
      const pa = P.v("a").times(p * q).tex;
      return {
        branch: up ? "두 근의 바깥이 해, 아래로 볼록" : "두 근 사이가 해, 위로 볼록",
        form: up ? 0 : 1,
        slots: [sgnT(c), p, q],
        answer: `$a=${a}$, $b=${b}$`,
        steps: [
          [
            `해가 ${set}이므로 이차함수 $y=${lhs}$의 그래프는 ${up ? "아래로" : "위로"} 볼록하고 $x$축과 $x=${p}$, $x=${q}$인 점에서 만난다. 곧 $a${up ? ">" : "<"}0$이고 $${lhs}=a${pairT(p, q)}$이다.`,
            `두 근이 $x=${p}$, $x=${q}$임은 밝혔으나 $a$의 부호를 정하지 않았다.`,
            `$x=${p}$, $x=${q}$를 이차방정식 $${lhs}=0$에 대입한 두 식을 연립해도 된다. 이때는 구한 $a$가 ${up ? "양수" : "음수"}여서 그래프가 ${up ? "아래로" : "위로"} 볼록함을 확인해야 해의 모양과 맞는다.`,
            `해의 양 끝을 근으로 놓을 때 부호를 바꾸어 $a${pairT(-q, -p)}$로 놓았다.`,
          ],
          `우변을 전개하면 $a${pairT(p, q)}=a(${ex.tex})$이다.`,
          [
            `상수항을 비교하면 $${pa}=${c}$이므로 $a=${a}$이다.`,
            "상수항을 비교하는 식은 세웠으나 $a$의 값을 구하지 못했다.",
            `양변에 $x=0$을 넣어 $${pa}=${c}$를 얻어도 된다.`,
            `두 근의 곱의 부호를 잘못 써서 $a=${-a}$로 구했다.`,
          ],
          [
            `일차항을 비교하면 $b=${P.v("a").times(-(p + q)).tex}=${b}$이다. 이때 $a=${a}$는 ${up ? "양수" : "음수"}이므로 해의 모양과 맞는다.`,
            "일차항을 비교하는 식은 세웠으나 $b$의 값을 구하지 못했다.",
            `$x=${q}$를 대입한 식 $${P.v("a").times(q * q).plus(P.v("b").times(q)).plus(c).tex}=0$에 $a=${a}$를 넣어 $b$를 구해도 된다.`,
            `두 근의 합의 부호를 바꾸어 $b=${-b}$로 구했다.`,
          ],
          `따라서 $a=${a}$, $b=${b}$이다.`,
        ],
      };
    },
    check([c, p, q], form) {
      const f = E(`ax^2+bx${c}`);
      const [a, b] = solve([put(f, "x", E(p)), put(f, "x", E(q))], ["a", "b"]);
      const g = put(put(f, "a", rat(a)), "b", rat(b));
      const set = form ? `$${p}\\le x\\le ${q}$` : `$x\\le ${p}$ 또는 $x\\ge ${q}$`;
      need(regionText(xSet(`${polyText(g)}\\ge 0`), "x") === set, "해의 모양이 다릅니다.");
      return res(`$a=${qT(a)}$, $b=${qT(b)}$`, [E(p), E(q)], [eq("a", a)], [eq("b", b)]);
    },
  }),
];

/** 계수의 부호를 바꾼 것 */
export const neg = ([t, u, v]: Co): Co => [-t, u, v];
/** 부호를 붙인 수(상수항 자리) */
export const sgnT = (c: number) => (c < 0 ? `${c}` : `+${c}`);
/** 검산 쪽: x의 다항식(수 계수)을 다시 읽을 수 있는 글로 */
export function polyText(s: Sum): string {
  const [A, B, C] = triOf(s);
  return [A, B, C]
    .map((c, i) => `${["", "+", "+"][i]}(${qT(val(c))})${["x^2", "x", ""][i]}`)
    .join("");
}
export const qT = (v: { n: bigint; d: bigint }) => (v.d === BigInt(1) ? `${v.n}` : `${v.n < 0 ? "-" : ""}\\dfrac{${v.n < 0 ? -v.n : v.n}}{${v.d}}`);

/** 검산 쪽에서 유리수를 식의 글로 (괄호로 감싼 수) */
function sum(v: { n: bigint; d: bigint }): string {
  const t = v.d === BigInt(1) ? `${v.n}` : `\\dfrac{${v.n}}{${v.d}}`;
  return `(${t})`;
}
/** 저작 쪽: 유리수 근을 가진 x의 이차식을 인수분해한 글 */
export function factorX(f: P): string {
  return factorK(f.put("x", P.v("k"))).replace(/k/g, "x");
}
