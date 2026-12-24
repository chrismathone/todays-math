/**
 * HC10232 이차방정식의 실근의 위치 — 응용.
 *
 * 수 둘 이상과 견주는 위치(두 근 사이에 두 수 · 두 수 사이에 두 근 · 근이 하나씩 · 한 근만 넘김)와
 * 이차함수의 그래프와 직선의 교점의 위치를 다룬다.
 */
import { n, need, rat, res, type Sum } from "../../check";
import { spec, type HighSpec } from "../../spec";
import { endsOf, integersIn, kPos, lohi, readEq, regionText, tri, zerosOf, type RootPos } from "./check";
import { P, coP, texts, type Co } from "./kit";
import { and, andAll, eqT, intsIn, or, sameSet, setT, solveK } from "./c31kit";
import { allBind, intList } from "./c31a";
import { DISC, DOUBLE, GRAPH_LINE, GRAPH_X, ROOT_X, SOLVE_QUAD, axisCond, discCond, fDef, polyK, prodAt, spreadWrong, valCond, type K2 } from "./c32kit";
import { axisZeros, minusD, numQ, valFact, valZeros } from "./c32a";

/** 두 근이 모두 열린 범위 (ps[i], ps[j]) 안에 있는가(중근은 두 근으로 본다). strict 이면 중근을 뺀다. */
export const bothIn = (i: number, j: number, strict = false) => (r: RootPos) => {
  const t = lohi(r);
  return !!t && t[0][i] > 0 && t[1][j] < 0 && !(strict && r.kind === "roots" && r.double);
};
/** 서로 다른 두 실근 사이에 ps 의 수가 모두 있는가 */
export const allBetween = (r: RootPos) => {
  const t = lohi(r);
  return !!t && r.kind === "roots" && !r.double && t[0].every((v) => v < 0) && t[1].every((v) => v > 0);
};
/** ps[0] < 작은 근 < ps[1] < 큰 근 */
export const eachIn = (r: RootPos) => {
  const t = lohi(r);
  return !!t && t[0][0] > 0 && t[0][1] < 0 && t[1][1] > 0;
};
/** 작은 근은 (ps[0], ps[1]), 큰 근은 (ps[1], ps[2]) 안 */
export const eachIn3 = (r: RootPos) => {
  const t = lohi(r);
  return !!t && t[0][0] > 0 && t[0][1] < 0 && t[1][1] > 0 && t[1][2] < 0;
};
/** 작은 근 < ps[0] < 큰 근 < ps[1] */
export const straddle = (r: RootPos) => {
  const t = lohi(r);
  return !!t && t[0][0] < 0 && t[1][0] > 0 && t[1][1] < 0;
};
const word = (s: number) => (s > 0 ? "크" : "작으");
/** 검산 쪽: k 의 식이 0 이 되는 값 */
const valZerosOf = (f: Sum) => zerosOf(f).exact.map(rat);

/** 두 수 사이에 두 근이 있을 네 조건(이차항의 계수 1) */
function four(B: P, C: P, p: number, q: number, strict: boolean) {
  const A = P.num(1);
  const D = discCond(A, B, C, strict ? ">" : ">=");
  const X1 = axisCond(1, B, p, ">");
  const X2 = axisCond(1, B, q, "<");
  const Fp = valCond(A, B, C, p, ">");
  const Fq = valCond(A, B, C, q, ">");
  const X = and(X1.set, X2.set);
  return { A, D, X, X1, X2, Fp, Fq, ans: andAll(D.set, X, Fp.set, Fq.set) };
}
/** 축이 두 수 사이에 있을 조건의 글 */
const axisBoth = (B: P, p: number, q: number) => {
  const axis = B.times(-1).over(2);
  const set = and(solveK(axis.minus(p), ">"), solveK(axis.minus(q), "<"));
  const line = `$${p}<${axis.tex}<${q}$`;
  return { set, text: `축의 방정식은 $x=${axis.tex}$이므로 ${line === setT(set) ? line : `${line}에서 ${setT(set)}`}` };
};

export const c32b: readonly HighSpec[] = [
  /* ── 응용 ── */
  spec({
    key: "interval-between-roots-range",
    format: "객관식",
    difficulty: "응용",
    title: "두 근 사이에 주어진 두 수가 모두 있도록 하는 k의 범위",
    ability: "calculation",
    plan: "두 근 사이에 두 수가 모두 있을 조건을 두 수에서의 함숫값이 모두 음수일 조건으로 세우고 공통부분을 구한다.",
    why: "두 수 각각에서 그래프가 x축보다 아래쪽에 있을 조건 둘을 세워 공통부분을 잡아야 한다.",
    concepts: [1],
    pre: [GRAPH_X, ROOT_X, SOLVE_QUAD],
    prompt: "$x$에 대한 이차방정식 $@=0$의 두 근 사이에 $@$와 $@$가 모두 있도록 하는 실수 $k$의 값의 범위는?",
    args: [
      [-1, 2, [-2, 1, 2], [1, 3, -5]],
      [1, 3, [-2, 1, 2], [1, 3, -3]],
      // 독립 검토(2026-12-24): 2 · 3 · 4번이 평행이동으로 같은 문항이었다 — 2 · 3번을 바꿨다.
      [-2, 0, [2, 1, 0], [1, 1, -3]],
      [-3, -1, [2, 1, 2], [1, 3, 0]],
      [-2, 1, [2, 1, 1], [1, -1, -5]],
    ] as [p: number, q: number, B: Co, C: Co][],
    make(p: number, q: number, B0: Co, C0: Co) {
      const [A, B, C] = [P.num(1), coP(B0), coP(C0)];
      const Fp = valCond(A, B, C, p, "<");
      const Fq = valCond(A, B, C, q, "<");
      const ans = and(Fp.set, Fq.set);
      allBind([Fp.set, Fq.set], ans);
      const right = setT(ans);
      return {
        branch: p * q < 0 ? "두 수의 부호가 다름" : "두 수의 부호가 같음",
        slots: [eqT(A, B, C), p, q],
        answer: right,
        steps: [
          `${fDef(A, B, C)}라 하면 $y=f(x)$의 그래프는 아래로 볼록하다. 두 근 사이에 $${p}$와 $${q}$가 모두 있으려면 그래프가 $x=${p}$와 $x=${q}$에서 모두 $x$축보다 아래쪽에 있어야 하므로 $f(${p})<0$이고 $f(${q})<0$이다.`,
          `${Fp.text}이다.`,
          `${Fq.text}이다.`,
          `두 범위의 공통부분을 구하면 ${right}이다. 이때 그래프가 $x$축보다 아래쪽으로 내려가므로 판별식의 조건은 따로 세우지 않아도 된다.`,
        ],
        wrong: texts(
          right,
          spreadWrong(ans, [
            [and(ans, axisBoth(B, p, q).set), `두 근이 두 수 사이에 있을 때처럼 축이 직선 $x=${p}$와 직선 $x=${q}$ 사이에 있어야 한다는 조건을 덧붙였다.`],
            [and(Fp.set, solveK(Fq.poly, ">")), `$${q}$는 큰 근보다 크다고 보아 $f(${q})>0$으로 놓았다.`],
            [solveK(Fp.poly.times(Fq.poly), "<"), `한 근만 $${p}$와 $${q}$ 사이에 있을 조건과 헷갈려 $f(${p})f(${q})<0$으로 놓았다.`],
            [and(solveK(Fp.poly, "<="), solveK(Fq.poly, "<=")), "함숫값이 $0$인 경우까지 넣어 근이 주어진 수와 같은 $k$도 범위에 넣었다."],
            [Fp.set, `$f(${p})<0$만 세우고 $x=${q}$에서의 조건을 빠뜨렸다.`],
            [Fq.set, `$f(${q})<0$만 세우고 $x=${p}$에서의 조건을 빠뜨렸다.`],
            [or(Fp.set, Fq.set), "두 조건 가운데 하나만 성립해도 된다고 보아 두 범위를 합쳤다."],
          ]),
        ),
      };
    },
    check([f, t, u]) {
      const g = readEq(`${f}=0`);
      const [p, q] = [numQ(t), numQ(u)];
      const ps = kPos(g, [p, q], allBetween, true);
      return res(regionText(ps), valZeros(g, p), valZeros(g, q));
    },
  }),
  spec({
    key: "one-root-between-other-beyond-range",
    format: "객관식",
    difficulty: "응용",
    title: "한 근은 두 수 사이에, 다른 한 근은 큰 수보다 크도록 하는 k의 범위",
    ability: "calculation",
    plan: "q가 두 근 사이에 있을 조건 f(q)<0과 p가 두 근의 바깥에 있을 조건 f(p)>0을 세워 공통부분을 구한다.",
    why: "f(p)>0만으로 p가 작은 근보다 작은 쪽이 되는 까닭을 q와의 크기로 따져야 한다.",
    concepts: [3, 1],
    pre: [GRAPH_X, ROOT_X, SOLVE_QUAD],
    prompt: "$x$에 대한 이차방정식 $@=0$의 두 근을 $\\alpha$, $\\beta$라 할 때, $@<\\alpha<@<\\beta$를 만족시키는 실수 $k$의 값의 범위는?",
    // 독립 검토(2026-12-24): 0번이 4번과 평행이동으로 같은 문항이었다 — 0번을 바꿨다.
    args: [
      [-3, -1, [1, 1, 0], [1, -1, 0]],
      [-1, 2, [2, 1, -1], [1, 3, 0]],
      [-3, -1, [2, 1, -1], [1, 1, -5]],
      [-3, -1, [2, 1, 0], [1, -2, -1]],
      [-2, 1, [-2, 1, 2], [1, 3, 2]],
    ] as [p: number, q: number, B: Co, C: Co][],
    make(p: number, q: number, B0: Co, C0: Co) {
      const [A, B, C] = [P.num(1), coP(B0), coP(C0)];
      const Fp = valCond(A, B, C, p, ">");
      const Fq = valCond(A, B, C, q, "<");
      const ans = and(Fp.set, Fq.set);
      allBind([Fp.set, Fq.set], ans);
      const right = setT(ans);
      return {
        branch: Fq.poly.at("k", 1).n > 0 ? "f(q)가 k와 같이 커짐" : "f(q)가 k와 같이 작아짐",
        slots: [eqT(A, B, C), p, q],
        answer: right,
        steps: [
          `${fDef(A, B, C)}라 하면 $y=f(x)$의 그래프는 아래로 볼록하다. $\\alpha<${q}<\\beta$이므로 $f(${q})<0$이다. 이때 $${p}<${q}$이므로 $${p}$가 두 근의 바깥에 있으면 $${p}<\\alpha$가 되고, 그 조건은 $f(${p})>0$이다.`,
          `${Fq.text}이다.`,
          `${Fp.text}이다.`,
          `두 범위의 공통부분을 구하면 ${right}이다. $f(${q})<0$이면 그래프가 $x$축보다 아래쪽으로 내려가 $x$축과 서로 다른 두 점에서 만나므로 판별식의 조건은 따로 세우지 않는다.`,
        ],
        wrong: texts(
          right,
          spreadWrong(ans, [
            [and(ans, axisCond(1, B, q, ">").set), `다른 한 근이 $${q}$보다 크므로 축도 직선 $x=${q}$보다 오른쪽에 있어야 한다고 보아 조건을 덧붙였다.`],
            [and(solveK(Fp.poly, ">"), solveK(Fq.poly, "<=")), `$f(${q})=0$인 경우까지 넣어 한 근이 $${q}$인 $k$도 범위에 넣었다.`],
            [and(solveK(Fp.poly, "<"), Fq.set), `$${p}$도 두 근 사이에 있다고 보아 $f(${p})<0$으로 놓았다.`],
            [Fq.set, `$f(${q})<0$만 세워 두 근 사이에 $${q}$가 있는 조건으로 끝냈다.`],
            [solveK(Fp.poly.times(Fq.poly), "<"), `한 근만 $${p}$과 $${q}$ 사이에 있을 조건만 보고 $f(${p})f(${q})<0$으로 놓았다.`],
            [and(solveK(Fp.poly, ">="), Fq.set), `$f(${p})=0$인 경우까지 넣어 한 근이 $${p}$인 $k$도 범위에 넣었다.`],
            [Fp.set, `$f(${p})>0$만 세우고 $x=${q}$에서의 조건을 빠뜨렸다.`],
          ]),
        ),
      };
    },
    check([f, t, u]) {
      const g = readEq(`${f}=0`);
      const [p, q] = [numQ(t), numQ(u)];
      const ps = kPos(g, [p, q], eachIn, true);
      return res(regionText(ps), valZeros(g, p), valZeros(g, q));
    },
  }),
  spec({
    key: "between-two-numbers-quadratic-integer-count",
    format: "단답형",
    difficulty: "응용",
    title: "두 수에서의 함숫값이 k의 이차식일 때 두 근 사이에 두 수가 모두 있도록 하는 정수 k의 개수",
    ability: "calculation",
    plan: "두 근 사이에 두 수가 모두 있을 조건을 두 수에서의 함숫값이 모두 음수일 조건으로 세우고, k에 대한 이차부등식 둘의 공통부분에서 정수를 센다.",
    why: "조건 둘이 모두 k의 이차부등식이라 두 해의 공통부분을 수직선에서 잡아야 한다.",
    concepts: [1],
    pre: [GRAPH_X, ROOT_X, SOLVE_QUAD],
    prompt: "$x$에 대한 이차방정식 $@=0$의 두 근 사이에 $@$과 $@$가 모두 있도록 하는 정수 $k$의 개수를 구하시오.",
    args: [
      [-3, 1, [-1, 1, 1], [1, 0, -30]],
      [1, 3, [-1, 1, 1], [1, -4, -6]],
      [-3, 2, [-2, 1, 0], [1, 4, -20]],
      // 독립 검토(2026-12-24): 3번은 «축이 두 수 사이»를 잘못 덧붙여도 답이 같았다 — 그 조건이 개수를 바꾸는 수로 바꿨다.
      [-2, 1, [1, 1, 0], [1, 1, -16]],
      [-2, 1, [-2, 1, 0], [1, -4, -8]],
    ] as [p: number, q: number, B: Co, C: K2][],
    make(p: number, q: number, B0: Co, C0: K2) {
      const [A, B, C] = [P.num(1), coP(B0), polyK(C0)];
      const Fp = valCond(A, B, C, p, "<");
      const Fq = valCond(A, B, C, q, "<");
      need(Fp.poly.deg("k") === 2 && Fq.poly.deg("k") === 2, "함숫값이 이차식이 아닙니다.");
      const ans = and(Fp.set, Fq.set);
      allBind([Fp.set, Fq.set], ans);
      const ks = intsIn(ans);
      need(ks.length >= 2, "정수가 너무 적습니다.");
      return {
        branch: ks[0] > 0 ? "양의 정수만" : "음의 정수가 섞임",
        slots: [eqT(A, B, C), p, q],
        answer: `$${ks.length}$`,
        steps: [
          `${fDef(A, B, C)}라 하면 $y=f(x)$의 그래프는 아래로 볼록하다. 두 근 사이에 $${p}$과 $${q}$가 모두 있으려면 그래프가 $x=${p}$와 $x=${q}$에서 모두 $x$축보다 아래쪽에 있어야 하므로 $f(${p})<0$이고 $f(${q})<0$이다. 이때 그래프가 $x$축보다 아래쪽으로 내려가 $x$축과 서로 다른 두 점에서 만나므로 판별식의 조건은 따로 세우지 않아도 된다.`,
          `${Fp.text}이다.`,
          `${Fq.text}이다.`,
          `두 범위의 공통부분은 ${setT(ans)}이므로 정수 $k$는 ${intList(ks)}이다.`,
        ],
      };
    },
    check([f, t, u]) {
      const g = readEq(`${f}=0`);
      const [p, q] = [numQ(t), numQ(u)];
      const ps = kPos(g, [p, q], allBetween, true);
      return res(n(integersIn(ps).length), valZeros(g, p), valZeros(g, q));
    },
  }),
  spec({
    key: "line-parabola-points-beyond-p-count",
    format: "단답형",
    difficulty: "응용",
    title: "이차함수의 그래프와 직선의 두 교점의 x좌표가 모두 주어진 수보다 크거나 작도록 하는 정수 k의 개수",
    ability: "problem_solving",
    plan: "두 식에서 y를 없앤 이차방정식의 서로 다른 두 실근이 모두 p보다 크거나 작을 세 조건을 세워 정수를 센다.",
    why: "교점의 x좌표를 이차방정식의 근으로 옮긴 뒤 판별식 · 축 · 함숫값의 세 조건을 세워야 한다.",
    concepts: [2],
    pre: [GRAPH_LINE, DISC, SOLVE_QUAD],
    prompt: [
      "이차함수 $y=@$의 그래프와 직선 $y=@$가 서로 다른 두 점에서 만나고, 두 교점의 $x$좌표가 모두 $@$보다 크도록 하는 정수 $k$의 개수를 구하시오.",
      "이차함수 $y=@$의 그래프와 직선 $y=@$가 서로 다른 두 점에서 만나고, 두 교점의 $x$좌표가 모두 $@$보다 작도록 하는 정수 $k$의 개수를 구하시오.",
    ],
    args: [
      [-1, -3, -4, 3, [1, -3, -9], -2],
      [1, 2, 2, 7, [1, 2, -6], -2],
      [1, 1, 0, 3, [1, -3, -4], 4],
      [1, -1, -4, 5, [1, -3, 1], -2],
      [-1, -1, -2, 3, [1, 3, -9], 4],
    ] as [s: 1 | -1, p: number, b: number, c: number, N: Co, m?: number, q?: number][],
    make(s: 1 | -1, p: number, b: number, c: number, N0: Co, m = 2, q = 0) {
      // 직선 y=mkx-qk^2+N 과 이차함수 y=x^2+bx+c 의 교점: x^2+(b-mk)x+c+qk^2-N=0
      const N = coP(N0).minus(P.v("k").times(P.v("k")).times(q));
      const A = P.num(1);
      const M = P.v("k").times(m);
      const B = P.num(b).minus(M);
      const C = P.num(c).minus(N);
      const D = discCond(A, B, C, ">");
      const X = axisCond(1, B, p, s > 0 ? ">" : "<");
      const F = valCond(A, B, C, p, ">");
      const ans = andAll(D.set, X.set, F.set);
      allBind([D.set, X.set, F.set], ans);
      const ks = intsIn(ans);
      need(ks.length >= 2 && ks.length <= 12, "정수의 개수가 알맞지 않습니다.");
      const line = `${M.tex}x${N.tex.startsWith("-") ? N.tex : `+${N.tex}`}`;
      const par = eqT(A, P.num(b), P.num(c));
      return {
        branch: s > 0 ? "교점이 모두 p보다 오른쪽" : "교점이 모두 p보다 왼쪽",
        form: s > 0 ? 0 : 1,
        slots: [par, line, p],
        answer: `$${ks.length}$`,
        steps: [
          `두 식에서 $y$를 없애면 $${par}=${line}$, 곧 $${eqT(A, B, C)}=0$이다. 두 교점의 $x$좌표는 이 이차방정식의 서로 다른 두 실근이다.`,
          `${fDef(A, B, C)}라 하면 두 실근이 모두 $${p}$보다 ${word(s)}려면 판별식 $D$가 $D>0$이고, 축이 직선 $x=${p}$보다 ${s > 0 ? "오른쪽" : "왼쪽"}에 있고, $f(${p})>0$이어야 한다.`,
          `${D.text}이다.`,
          `${X.text}이고, ${F.text}이다.`,
          `세 범위의 공통부분은 ${setT(ans)}이므로 정수 $k$는 ${intList(ks)}이다.`,
        ],
      };
    },
    check([par, line, t], form) {
      const g = readEq(`${par}=${line}`);
      const p = numQ(t);
      const s = form ? -1 : 1;
      const ps = kPos(
        g,
        [p],
        (r) => {
          const two = lohi(r);
          return !!two && r.kind === "roots" && !r.double && two[0][0] === s && two[1][0] === s;
        },
        true,
      );
      return res(n(integersIn(ps).length), endsOf(ps).map(rat));
    },
  }),
  spec({
    key: "both-in-interval-written",
    format: "서술형",
    difficulty: "응용",
    title: "두 근이 모두 두 수 사이에 있을 조건을 네 가지로 세워 k의 범위 구하기",
    ability: "reasoning",
    plan: "판별식, 축의 위치, 두 끝에서의 함숫값의 부호를 각각 범위로 구하고 공통부분을 잡는다.",
    why: "조건 넷이 각각 무엇을 막는지 그래프로 밝히고 빠짐없이 세워야 한다.",
    concepts: [3],
    pre: [DISC, GRAPH_X, SOLVE_QUAD],
    prompt: `$x$에 대한 이차방정식 $@=0$의 두 근이 모두 $@$과 $@$ 사이에 있도록 하는 실수 $k$의 값의 범위를 구하고, 그 과정을 서술하시오. ${DOUBLE}`,
    args: [
      [-6, 3, [-2, 1, 0], [1, 4, -8]],
      [-2, 10, [-2, 1, 0], [1, -4, -5]],
      // x^2-4kx+2k^2-3k-1 은 분수가 든 두 구간의 답이라 풀이 한 항목이 별책 한 쪽을 넘었다(지면 검사).
      [-4, 2, [-2, 1, 0], [1, -4, -13]],
      [-3, 1, [-2, 1, 0], [1, 3, -1]],
      [-5, 3, [-2, 1, 0], [1, 2, -5]],
    ] as [p: number, q: number, B: Co, C: K2][],
    make(p: number, q: number, B0: Co, C0: K2) {
      const [B, C] = [coP(B0), polyK(C0)];
      const { A, D, X, Fp, Fq, ans } = four(B, C, p, q, false);
      const XB = axisBoth(B, p, q);
      allBind([D.set, X, Fp.set, Fq.set], ans);
      const right = setT(ans);
      // 독립 검토(2026-12-24): «f(p)f(q)>0 하나로 놓아 두 함숫값이 모두 음수인 경우까지»는 두 함숫값이 함께 음수인 k 가 없어
      // 정답이 그대로 나왔다. 끝의 수가 근인 k 를 넣는 오류로 바꾸고, 그 범위가 정답과 다른지 본다.
      const loose = andAll(D.set, X, solveK(Fp.poly, ">="), solveK(Fq.poly, ">="));
      need(!sameSet(loose, ans), "함숫값의 등호가 답을 가르지 않습니다.");
      return {
        branch: right.includes("\\le k") ? "판별식이 왼쪽 끝을 정함" : "판별식이 오른쪽 끝을 정함",
        slots: [eqT(A, B, C), p, q],
        answer: right,
        steps: [
          `${fDef(A, B, C)}라 하면 $y=f(x)$의 그래프는 아래로 볼록하다. 두 근이 모두 $${p}$과 $${q}$ 사이에 있으려면 그래프가 $x$축과 만나는 점이 모두 직선 $x=${p}$와 직선 $x=${q}$ 사이에 있어야 한다.`,
          [
            `그래프가 $x$축과 서로 다른 두 점에서 만나거나 접해야 하고, 중근도 두 근으로 보므로 판별식 $D\\ge 0$이다. ${D.text}이다.`,
            "판별식의 조건은 세웠으나 범위를 구하지 못했다.",
            "근의 공식으로 두 근이 실수일 조건을 세워도 같은 범위를 얻는다.",
            `중근을 빼고 $D>0$으로 놓아 ${setT(solveK(D.d.poly, ">"))}로 구했다.`,
          ],
          [
            `두 근의 한가운데가 축이므로 축이 두 직선 사이에 있어야 한다. ${XB.text}이다.`,
            "축의 위치의 조건을 세웠으나 범위를 구하지 못했다.",
            `두 근을 $\\alpha$, $\\beta$라 할 때 $${p}<\\dfrac{\\alpha+\\beta}{2}<${q}$로 세우거나, 근의 공식으로 구한 작은 근과 큰 근으로 부등식을 직접 풀어 같은 범위를 얻어도 된다.`,
            "축의 조건을 빠뜨려 두 근이 모두 한 끝의 바깥쪽에 있는 경우까지 넣었다.",
          ],
          [
            // 대입한 식의 펼침까지 적으면 채점 기준과 함께 풀이 한 항목이 별책 한 쪽을 넘는다(지면 검사). 함숫값의 식부터 적는다.
            `두 근이 모두 두 수 사이에 있으므로 그래프는 $x=${p}$와 $x=${q}$에서 $x$축보다 위쪽에 있어야 한다. $f(${p})=${Fp.rest.slice(1)}이고, $f(${q})=${Fq.rest.slice(1)}이다.`,
            "두 끝 가운데 한쪽의 함숫값의 조건만 바르게 세웠다.",
            `두 근을 $\\alpha$, $\\beta$라 할 때 $${prodAt(p)}>0$과 $${prodAt(q)}>0$을 근과 계수의 관계로 세우거나, 근의 공식으로 구한 두 근이 끝의 수보다 크고 작다는 부등식을 직접 풀어 같은 범위를 얻어도 된다.`,
            `$f(${p})\\ge 0$, $f(${q})\\ge 0$으로 놓아 끝의 수가 근인 $k$까지 넣어 ${setT(loose)}로 구했다.`,
          ],
          // «공통부분은 (답)»은 정답 기준과 같아 따로 기준을 두지 않는다(HC10231 검토의 교훈).
          `따라서 네 범위의 공통부분을 구하면 구하는 $k$의 값의 범위는 ${right}이다.`,
        ],
      };
    },
    check([f, t, u]) {
      const g = readEq(`${f}=0`);
      const [p, q] = [numQ(t), numQ(u)];
      const ps = kPos(g, [p, q], bothIn(0, 1), true);
      const [A, B, C] = tri(g);
      return res(
        regionText(ps),
        valZerosOf(minusD(A, B, C)),
        [...axisZeros(A, B, p), ...axisZeros(A, B, q)],
        [...valZeros(g, p), ...valZeros(g, q)],
      );
    },
  }),
  spec({
    key: "straddle-root-written",
    format: "서술형",
    difficulty: "응용",
    title: "작은 근은 p보다 작고 큰 근은 p와 q 사이에 있을 조건",
    ability: "reasoning",
    plan: "α<p<β 를 f(p)<0 으로, β<q 를 f(q)>0 으로 옮기고, f(q)>0 만으로 β<q 가 되는 까닭을 밝힌 뒤 공통부분을 구한다.",
    why: "x=q 에서의 함숫값이 양수이면 q 가 두 근의 바깥에 있다는 것과, p 가 두 근 사이이므로 바깥 가운데 큰 근 쪽이라는 것을 함께 따져야 한다.",
    concepts: [3, 1],
    pre: [GRAPH_X, ROOT_X, SOLVE_QUAD],
    prompt: "$x$에 대한 이차방정식 $@=0$의 두 근을 $\\alpha$, $\\beta$라 할 때, $\\alpha<@<\\beta<@$를 만족시키는 실수 $k$의 값의 범위를 구하고, 그 과정을 서술하시오.",
    args: [
      [-1, 2, [-1, 1, -2], [1, 3, 1]],
      [1, 4, [-1, 1, -1], [1, -2, 4]],
      [-2, 1, [-1, 1, 0], [1, 2, 4]],
      // x^2-(k-2)x+k-3 는 HC10231 의 opposite-signs-abs-sum-value-written 과 같은 방정식이었다.
      [2, 5, [-1, 1, -4], [1, -1, -6]],
      [-3, -1, [2, 1, -2], [1, 1, 4]],
    ] as [p: number, q: number, B: Co, C: Co][],
    make(p: number, q: number, B0: Co, C0: Co) {
      const [A, B, C] = [P.num(1), coP(B0), coP(C0)];
      const Fp = valCond(A, B, C, p, "<");
      const Fq = valCond(A, B, C, q, ">");
      const ans = and(Fp.set, Fq.set);
      allBind([Fp.set, Fq.set], ans);
      const right = setT(ans);
      return {
        branch: Fp.poly.at("k", 1).n > 0 ? "f(p)가 k와 같이 커짐" : "f(p)가 k와 같이 작아짐",
        slots: [eqT(A, B, C), p, q],
        answer: right,
        steps: [
          `${fDef(A, B, C)}라 하면 $y=f(x)$의 그래프는 아래로 볼록하다.`,
          [
            `$\\alpha<${p}<\\beta$이려면 그래프가 $x=${p}$에서 $x$축보다 아래쪽에 있어야 하므로 $f(${p})<0$이다. ${Fp.text}이다.`,
            `$f(${p})<0$의 조건은 세웠으나 범위를 구하지 못했다.`,
            `$${prodAt(p)}<0$을 근과 계수의 관계로 세우거나, 근의 공식으로 구한 두 근으로 $\\alpha<${p}<\\beta$를 직접 풀어 같은 범위를 얻어도 된다.`,
            `$f(${p})>0$으로 놓아 ${setT(solveK(Fp.poly, ">"))}로 구했다.`,
          ],
          [
            `$f(${q})>0$이면 $${q}$는 두 근 사이에 있지 않다. 이때 $${p}<${q}$이고 $${p}$는 두 근 사이에 있으므로 $${q}$는 $\\beta$보다 오른쪽에 있어 $\\beta<${q}$이다. 거꾸로 $\\beta<${q}$이면 $f(${q})>0$이다. ${Fq.text}이다.`,
            `$f(${q})>0$을 세웠으나 그것으로 $\\beta<${q}$가 되는 까닭을 밝히지 못했다.`,
            `$f(${q})\\ge 0$으로 세우고 $f(${q})=0$이면 $\\beta=${q}$가 되어 뺀다고 밝히거나, 근의 공식으로 구한 큰 근으로 $\\beta<${q}$를 직접 풀어 같은 범위를 얻어도 된다.`,
            `$f(${q})<0$으로 놓아 $${q}$도 두 근 사이에 있는 경우를 구했다.`,
          ],
          // «공통부분은 (답)»은 정답 기준과 같아 따로 기준을 두지 않는다(HC10231 검토의 교훈).
          `$f(${p})<0$이면 서로 다른 두 실근을 가지므로 판별식의 조건은 따로 세우지 않아도 된다.`,
          `따라서 두 범위의 공통부분을 구하면 구하는 $k$의 값의 범위는 ${right}이다.`,
        ],
      };
    },
    check([f, t, u]) {
      const g = readEq(`${f}=0`);
      const [p, q] = [numQ(t), numQ(u)];
      const ps = kPos(g, [p, q], straddle, true);
      return res(regionText(ps), valZeros(g, p), [valFact(g, q, u), ...valZeros(g, q)]);
    },
  }),
];
