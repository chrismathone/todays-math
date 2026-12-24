/**
 * HC10232 이차방정식의 실근의 위치 — 심화상.
 *
 * 함숫값이 k 의 이차식일 때 세 수로 두 근을 가르기 · 두 근이 모두 한 수보다 크고 그 사이에 k 자신 ·
 * 움직이는 두 수가 모두 두 근 사이 · 함숫값이 k 의 이차식일 때 두 근이 모두 두 수 사이 · 한 근은 두 수 사이, 다른 근은 한 수 너머.
 */
import { E, n, need, put, rat, res, type Sum } from "../../check";
import { spec, type HighSpec } from "../../spec";
import { endsOf, integersIn, kPlus, kPos, kPosAt, lohi, readEq, regionText, zerosOf, type RootPos } from "./check";
import { P, coP, texts, type Co } from "./kit";
import { and, andAll, bounded, eqT, intsIn, lineK, setT, solveK, type KSet } from "./c31kit";
import { allBind, intList, setChoices } from "./c31a";
import { DISC, GRAPH_X, ROOT_X, SOLVE_QUAD, axisOf, discCond, fDef, polyK, valCond, type K2 } from "./c32kit";
import { numQ, valZeros } from "./c32a";
import { allBetween, bothIn, eachIn3 } from "./c32b";
import { thru } from "./c32d";

const K = P.v("k");
/** f(x)=x^2+Bx+C 에 x=k 를 넣은 식 */
const atSelf = (B: P, C: P) => K.times(K).plus(B.times(K)).plus(C);
/** f(x)=x^2+Bx+C 에 x=k+c 를 넣은 식 */
const atShift = (B: P, C: P, c: number) => K.plus(c).times(K.plus(c)).plus(B.times(K.plus(c))).plus(C);
/** 검산 쪽: 식이 0 이 되는 k */
const kZeros = (s: Sum) => zerosOf(s).exact.map(rat);
/** 서로 다른 두 실근이 모두 ps[0] 보다 크고, 그 사이에 ps[1] */
const aboveAround = (r: RootPos) => {
  const t = lohi(r);
  return !!t && r.kind === "roots" && !r.double && t[0][0] > 0 && t[0][1] < 0 && t[1][1] > 0;
};
/** 작은 근은 (ps[0], ps[1]) 안, 큰 근은 ps[2] 보다 크다 */
const inThenBeyond = (r: RootPos) => {
  const t = lohi(r);
  return !!t && r.kind === "roots" && !r.double && t[0][0] > 0 && t[0][1] < 0 && t[1][2] > 0;
};
/** 두 근이 모두 p 보다 크고 그 사이에 k 가 있을 세 조건(이차항의 계수 1) */
function aroundSelf(B: P, C: P, p: number) {
  const A = P.num(1);
  const Fk = atSelf(B, C);
  const F1 = lineK(Fk, "<", "f(k)");
  const Fp = valCond(A, B, C, p, ">");
  const Kp: KSet = [[p, false, Infinity, false]];
  return { A, Fk, F1, Fp, Kp, ans: andAll(F1.set, Fp.set, Kp) };
}
/** 범위의 유한한 끝이 모두 정수인가 */
const intEnds = (s: KSet) => s.every(([lo, , hi]) => [lo, hi].every((v) => !Number.isFinite(v) || Number.isInteger(v)));
/** 두 근이 모두 p 보다 클 조건을 가르는 글 */
const aroundWhy = (p: number) =>
  `두 근이 모두 $${p}$보다 크려면 $${p}$가 작은 근보다 왼쪽에 있어야 한다. $f(${p})>0$이면 $${p}$는 두 근 밖에 있고, 두 근 사이에 $k$가 있으므로 $${p}<k$이면 $${p}$는 작은 근보다 왼쪽에 있다. 거꾸로 두 근이 모두 $${p}$보다 크면 $f(${p})>0$이고 $${p}<k$이다.`;

export const c32e: readonly HighSpec[] = [
  /* ── 심화상 ── */
  spec({
    key: "separated-roots-quadratic-value-range",
    format: "객관식",
    difficulty: "심화상",
    title: "함숫값이 k의 이차식일 때 두 근을 세 수로 가르는 k의 범위",
    ability: "reasoning",
    plan: "가운데 수에서의 함숫값은 음수, 양 끝 수에서의 함숫값은 양수로 놓고, 세 함숫값이 모두 k의 이차식이므로 이차부등식 셋을 풀어 공통부분을 잡는다.",
    why: "가운데 수가 두 근 사이에 있으면 양 끝 수의 함숫값의 부호만으로 두 근의 바깥 끝이 정해짐을 밝혀야 하고, 이차부등식 셋의 공통부분을 잡아야 한다.",
    concepts: [1, 3],
    pre: [GRAPH_X, ROOT_X, SOLVE_QUAD],
    prompt:
      "$x$에 대한 이차방정식 $@=0$의 두 근을 $\\alpha$, $\\beta$ $(\\alpha<\\beta)$라 할 때, $@<\\alpha<@<\\beta<@$를 만족시키는 실수 $k$의 값의 범위는?",
    args: [
      // 변조(수 하나 +1 · 부호 하나)가 답이나 중간값을 바꾸는 것만 고른다 — 앞 넷은 상수 하나를 바꿔도 답이 그대로였다.
      [-5, 1, 3, [-1, 1, -3], [1, -2, -14]],
      [-2, -1, 5, [-1, 1, 2], [1, -2, -9]],
      [-5, -3, 3, [1, 1, 3], [1, 6, -10]],
      // 독립 검토(2026-12-24): 3번이 2번과 평행이동으로 같은 문항이었다 — 3번을 바꿨다.
      [-5, 0, 3, [1, 1, 0], [1, -3, -10]],
      [-2, 2, 5, [-1, 1, 0], [1, -3, -10]],
    ] as [p: number, q: number, r: number, B: Co, C: K2][],
    make(p: number, q: number, r: number, B0: Co, C0: K2) {
      const A = P.num(1);
      const [B, C] = [coP(B0), polyK(C0)];
      const Fp = valCond(A, B, C, p, ">");
      const Fq = valCond(A, B, C, q, "<");
      const Fr = valCond(A, B, C, r, ">");
      need([Fp, Fq, Fr].every((F) => F.poly.deg("k") === 2), "함숫값이 이차식이 아닙니다.");
      const ans = andAll(Fp.set, Fq.set, Fr.set);
      allBind([Fp.set, Fq.set, Fr.set], ans);
      const right = setT(ans);
      return {
        branch: ans[ans.length - 1][2] > 0 ? "범위의 위끝이 양수" : "범위의 위끝이 0 이하",
        slots: [eqT(A, B, C), p, q, r],
        answer: right,
        steps: [
          `${fDef(A, B, C)}라 하면 $y=f(x)$의 그래프는 아래로 볼록하다. $${q}$가 두 근 사이에 있으려면 $f(${q})<0$이어야 하고, 이때 서로 다른 두 실근을 가진다.`,
          `$${p}<${q}$이고 $${q}$가 두 근 사이에 있으므로 $f(${p})>0$이면 $${p}$는 $\\alpha$보다 왼쪽에 있고, $${q}<${r}$이므로 $f(${r})>0$이면 $${r}$는 $\\beta$보다 오른쪽에 있다. 거꾸로 $${p}<\\alpha$, $\\beta<${r}$이면 두 함숫값이 양수이므로 조건은 $f(${p})>0$, $f(${q})<0$, $f(${r})>0$이다.`,
          `${Fq.text}이다.`,
          `${Fp.text}이다.`,
          `${Fr.text}이다.`,
          `세 범위의 공통부분을 구하면 ${right}이다.`,
        ],
        wrong: texts(
          right,
          setChoices([
            thru(and(Fq.set, Fr.set), `$f(${p})>0$의 조건을 빠뜨리고 나머지 두 조건만으로`),
            thru(and(Fp.set, Fq.set), `$f(${r})>0$의 조건을 빠뜨리고 나머지 두 조건만으로`),
            thru(and(Fp.set, Fr.set), `$f(${q})<0$의 조건을 빠뜨리고 나머지 두 조건만으로`),
            thru(
              andAll(solveK(Fp.poly, "<"), Fq.set, solveK(Fr.poly, "<")),
              `$${p}$와 $${r}$에서의 함숫값도 음수여야 한다고 보고`,
            ),
            thru(
              andAll(solveK(Fp.poly, ">="), solveK(Fq.poly, "<="), solveK(Fr.poly, ">=")),
              "끝의 수가 근이 되는 경우까지 넣어",
            ),
          ]),
        ),
      };
    },
    check([f, t, u, v]) {
      const g = readEq(`${f}=0`);
      const ps = kPos(g, [numQ(t), numQ(u), numQ(v)], eachIn3, true);
      return res(regionText(ps), endsOf(ps).map(rat));
    },
  }),
  spec({
    key: "above-p-around-k-range",
    format: "객관식",
    difficulty: "심화상",
    title: "두 근이 모두 한 수보다 크고 두 근 사이에 k 자신이 있을 k의 범위",
    ability: "reasoning",
    plan: "k가 두 근 사이에 있으면 f(k)<0이고, 그 수가 두 근 밖에 있으면서 k보다 작으면 두 근이 모두 그 수보다 크므로, f(k)<0, f(p)>0, k>p의 공통부분을 잡는다.",
    why: "두 근 사이에 있는 k가 견줄 기준이 되어 판별식과 축의 조건 대신 k>p 하나로 방향이 정해짐을 알아야 하고, x에 k를 넣은 이차부등식을 풀어야 한다.",
    concepts: [1, 2],
    pre: [GRAPH_X, ROOT_X, SOLVE_QUAD],
    prompt:
      "$x$에 대한 이차방정식 $@=0$의 두 근이 모두 $@$보다 크고, 두 근 사이에 $k$가 있도록 하는 실수 $k$의 값의 범위는?",
    args: [
      // 독립 검토(2026-12-24): 0 ~ 2번은 «두 근 사이에 k» 대신 «서로 다른 두 실근»을 세워도 답이 같았다(0번은 축이 x=k) —
      // f(k)<0 이 판별식보다 좁히는 수로 바꿨다.
      [1, [-3, 2, -4], [3, 1, 0]],
      [1, [-2, 2, -1], [3, 1, 4]],
      [2, [-3, 1, 1], [3, 1, 6]],
      [1, [-2, 2, 2], [2, 1, 4]],
      [-1, [-2, 1, 3], [-4, 1, 0]],
    ] as [p: number, B: Co, C: Co][],
    make(p: number, B0: Co, C0: Co) {
      const [B, C] = [coP(B0), coP(C0)];
      const t = aroundSelf(B, C, p);
      need(t.Fk.deg("k") === 2, "f(k) 가 이차식이 아닙니다.");
      allBind([t.F1.set, t.Fp.set, t.Kp], t.ans);
      const right = setT(t.ans);
      const D = discCond(t.A, B, C, ">");
      const ax = solveK(B.times(-1).minus(2 * p), ">");
      return {
        branch: intEnds(t.ans) ? "범위의 두 끝이 정수" : "범위의 끝에 분수가 있음",
        slots: [eqT(t.A, B, C), p],
        answer: right,
        steps: [
          `${fDef(t.A, B, C)}라 하면 $y=f(x)$의 그래프는 아래로 볼록하다. $k$가 두 근 사이에 있으려면 $f(k)<0$이어야 하고, 이때 서로 다른 두 실근을 가진다.`,
          `${aroundWhy(p)} 따라서 조건은 $f(k)<0$, $f(${p})>0$, $k>${p}$이다.`,
          `$x$에 $k$를 넣으면 ${t.F1.text}이다.`,
          `${t.Fp.text}이다.`,
          `여기에 $k>${p}$를 더해 세 범위의 공통부분을 구하면 ${right}이다.`,
        ],
        wrong: texts(
          right,
          setChoices([
            thru(and(t.F1.set, t.Fp.set), `$k>${p}$의 조건을 빠뜨리고 $f(k)<0$, $f(${p})>0$만으로`),
            thru(and(t.F1.set, t.Kp), `$f(${p})>0$의 조건을 빠뜨리고 $f(k)<0$, $k>${p}$만으로`),
            thru(andAll(D.set, ax, t.Fp.set), `두 근 사이에 $k$가 있다는 조건을 빼고 두 근이 모두 $${p}$보다 클 세 조건 $D>0$, 축이 직선 $x=${p}$보다 오른쪽, $f(${p})>0$만으로`),
            thru(andAll(t.F1.set, t.Fp.set, [[-Infinity, false, p, false]]), `$${p}$가 큰 근보다 오른쪽에 있다고 보아 $k<${p}$로 세우고`),
            thru(andAll(solveK(t.Fk, ">"), t.Fp.set, t.Kp), "$f(k)>0$으로 부호를 거꾸로 세워"),
          ]),
        ),
      };
    },
    check([f, t]) {
      const g = readEq(`${f}=0`);
      const ps = kPosAt(g, [rat(numQ(t)), E("k")], aboveAround, true);
      return res(regionText(ps), endsOf(ps).map(rat));
    },
  }),
  spec({
    key: "two-moving-numbers-between-integer-count",
    format: "단답형",
    difficulty: "심화상",
    title: "k와 k에 수를 더한 값이 모두 두 근 사이에 있을 정수 k의 개수",
    ability: "reasoning",
    plan: "두 수 k와 k+c에서의 함숫값을 모두 음수로 놓으면 x에 k의 식을 넣은 두 함숫값이 k의 이차식이 되므로, 이차부등식 둘을 풀어 공통부분의 정수를 센다.",
    why: "견줄 두 수가 모두 k와 함께 움직여 x에 k의 식을 넣어 정리해야 하고, 두 이차부등식의 공통부분을 잡아야 한다.",
    concepts: [1],
    pre: [GRAPH_X, ROOT_X, SOLVE_QUAD],
    prompt: "$x$에 대한 이차방정식 $@=0$의 두 근 사이에 $k$와 $k+@$가 모두 있도록 하는 정수 $k$의 개수를 구하시오.",
    args: [
      [1, [1, 1, -2], [4, 1, -6]],
      [1, [2, 1, 3], [-4, 1, 4]],
      [2, [2, 1, -3], [3, 1, -20]],
      [2, [1, 2, -1], [4, 1, -9]],
      [3, [1, 1, -3], [3, 1, -6]],
    ] as [c: number, B: Co, C: Co][],
    make(c: number, B0: Co, C0: Co) {
      const A = P.num(1);
      const [B, C] = [coP(B0), coP(C0)];
      need(atSelf(B, C).deg("k") === 2 && atSelf(B, C).at("k", 2).n > 0, "f(k) 가 아래로 볼록한 이차식이 아닙니다.");
      const F1 = lineK(atSelf(B, C), "<", "f(k)");
      const F2 = lineK(atShift(B, C, c), "<", `f(k+${c})`);
      const ans = and(F1.set, F2.set);
      allBind([F1.set, F2.set], ans);
      const ks = intsIn(ans);
      need(ks.length >= 2 && ks.length <= 12, `정수의 개수가 알맞지 않습니다: ${ks.length}`);
      return {
        branch: Number.isInteger(ans[0][0]) && Number.isInteger(ans[0][2]) ? "두 끝이 모두 정수" : "끝에 정수가 아닌 수가 있음",
        slots: [eqT(A, B, C), c],
        answer: `$${ks.length}$`,
        steps: [
          `${fDef(A, B, C)}라 하면 $y=f(x)$의 그래프는 아래로 볼록하므로 두 수가 모두 두 근 사이에 있으려면 $f(k)<0$, $f(k+${c})<0$이어야 하고, 이때 서로 다른 두 실근을 가진다.`,
          `$x$에 $k$를 넣으면 ${F1.text}이다.`,
          `$x$에 $k+${c}$를 넣으면 ${F2.text}이다.`,
          `두 범위의 공통부분은 ${setT(ans)}이므로 정수 $k$는 ${intList(ks)}이다.`,
        ],
      };
    },
    check([f, c]) {
      const g = readEq(`${f}=0`);
      const ps = kPosAt(g, [E("k"), kPlus(numQ(c))], allBetween, true);
      return res(n(integersIn(ps).length), endsOf(ps).map(rat));
    },
  }),
  spec({
    key: "both-in-interval-quadratic-value-integer-count",
    format: "단답형",
    difficulty: "심화상",
    title: "함숫값이 k의 이차식일 때 서로 다른 두 실근이 모두 두 수 사이에 있을 정수 k의 값의 합",
    ability: "reasoning",
    plan: "판별식, 축의 위치, 양 끝 함숫값의 네 조건을 세우되 두 함숫값이 k의 이차식이므로 이차부등식 둘과 판별식 · 축의 부등식을 풀어 공통부분의 정수를 모두 더한다.",
    why: "네 조건이 모두 범위를 좁히므로 하나라도 빠뜨리면 답이 달라지고, 이차부등식의 해가 두 구간으로 갈려 공통부분이 떨어진 두 구간이 된다.",
    concepts: [3],
    pre: [DISC, GRAPH_X, SOLVE_QUAD],
    prompt: "$x$에 대한 이차방정식 $@=0$의 서로 다른 두 실근이 모두 $@$와 $@$ 사이에 있도록 하는 모든 정수 $k$의 값의 합을 구하시오.",
    // 판별식이 일차식인 둘(이차항의 계수가 축의 계수의 제곱)과 이차식인 셋
    // 독립 검토(2026-12-24): 앞의 다섯은 두 함숫값의 조건이나 판별식을 빼도 답이 같았고, 0 · 1번은 both-in-interval-written 과
    // 같은 문항이었다. 네 조건을 하나씩 빼거나 등호를 바꾸면 합이 바뀌고 실수 범위로도 넷 다 좁히는 수를 찾으면
    // 평행이동 · 배율로 같아지는 한 문항뿐이었다(p ∈ [-8,0], 축의 계수 ±1~±12, 이차항의 계수 1~24 를 다 보았다).
    args: [[-7, 4, [-3, 1, -1], [3, -2, -12]]] as [p: number, q: number, B: Co, C: K2][],
    make(p: number, q: number, B0: Co, C0: K2) {
      const A = P.num(1);
      const [B, C] = [coP(B0), polyK(C0)];
      const D = discCond(A, B, C, ">");
      const axis = axisOf(1, B);
      // 축의 식이 분수 계수여도 풀리도록 2 를 곱해 푼다(범위는 같다)
      const xs = and(solveK(axis.minus(p).times(2), ">"), solveK(axis.minus(q).times(2), "<"));
      const Fp = valCond(A, B, C, p, ">");
      const Fq = valCond(A, B, C, q, ">");
      need([Fp.poly, Fq.poly].every((x) => x.deg("k") === 2) && D.d.poly.deg("k") >= 1, "두 함숫값이 k의 이차식이 아닙니다.");
      const ans = andAll(D.set, xs, Fp.set, Fq.set);
      allBind([D.set, xs, Fp.set, Fq.set], ans);
      need(bounded(ans), "범위가 막혀 있지 않습니다.");
      const ks = intsIn(ans);
      need(ks.length >= 2 && ks.length <= 12, `정수의 개수가 알맞지 않습니다: ${ks.length}`);
      // 네 조건이 모두 범위를 좁히면 정수가 두세 개뿐이라 개수 대신 값의 합을 묻는다. 0 을 더하는 항은 적지 않는다.
      const total = ks.reduce((s, k) => s + k, 0);
      const filled = ans.filter((piece) => intsIn([piece]).length > 0).length;
      return {
        branch: filled === 1 ? "정수가 한 구간에만 있음" : "두 구간에 모두 정수가 있음",
        slots: [eqT(A, B, C), p, q],
        answer: `$${total}$`,
        steps: [
          `${fDef(A, B, C)}라 하면 $y=f(x)$의 그래프는 아래로 볼록하다. 서로 다른 두 실근이 모두 $${p}$와 $${q}$ 사이에 있으려면 판별식 $D$가 $D>0$이고, 축이 두 직선 $x=${p}$, $x=${q}$ 사이에 있고, $f(${p})>0$, $f(${q})>0$이어야 한다.`,
          `${D.text}이다.`,
          // 독립 검토(2026-12-24): 축이 x=k 이면 «-2<k<6에서 -2<k<6»처럼 같은 식을 되풀이했다.
          `$${p}<${axis.tex}<${q}$` === setT(xs)
            ? `축의 방정식은 $x=${axis.tex}$이므로 $${p}<${axis.tex}<${q}$이다.`
            : `축의 방정식은 $x=${axis.tex}$이므로 $${p}<${axis.tex}<${q}$에서 ${setT(xs)}이다.`,
          `${Fp.text}이다.`,
          `${Fq.text}이다.`,
          `네 범위의 공통부분은 ${setT(ans)}이므로 정수 $k$는 ${intList(ks)}이고, 그 합은 $${total}$이다.`,
        ],
      };
    },
    check([f, t, u]) {
      const g = readEq(`${f}=0`);
      const ps = kPos(g, [numQ(t), numQ(u)], bothIn(0, 1, true), true);
      return res(n(integersIn(ps).reduce((s: number, k: number) => s + k, 0)), endsOf(ps).map(rat));
    },
  }),
  spec({
    key: "in-then-beyond-quadratic-value-written",
    format: "서술형",
    difficulty: "심화상",
    title: "함숫값이 k의 이차식일 때 작은 근은 두 수 사이, 큰 근은 한 수 너머에 있을 조건 세우기",
    ability: "reasoning",
    plan: "두 근 사이에 들어야 할 두 수의 함숫값은 음수, 작은 근보다 왼쪽에 있어야 할 수의 함숫값은 양수로 놓고, 세 함숫값이 k의 이차식이므로 이차부등식 셋의 공통부분을 잡는다.",
    why: "큰 근이 한쪽으로 열린 조건이어서 그 수가 두 근 사이에 있다는 것으로 바꾸어 읽어야 하고, 이차부등식 셋의 공통부분을 잡아야 한다.",
    concepts: [1, 3],
    pre: [GRAPH_X, ROOT_X, SOLVE_QUAD],
    prompt:
      "$x$에 대한 이차방정식 $@=0$의 두 근을 $\\alpha$, $\\beta$ $(\\alpha<\\beta)$라 할 때, $@<\\alpha<@$이고 $\\beta>@$를 만족시키는 실수 $k$의 값의 범위를 구하고, 그 과정을 서술하시오.",
    args: [
      [-2, 1, 2, [-2, 1, 0], [-3, 12, -9]],
      [-5, -3, -2, [-2, 1, -3], [-2, -3, 9]],
      [-5, 1, 3, [-2, 1, 2], [-4, 4, 15]],
      [-6, -5, -2, [-2, 1, -2], [6, -3, -18]],
      [-2, 2, 5, [-2, 1, 3], [3, -12, -11]],
    ] as [p: number, q: number, r: number, B: Co, C: K2][],
    make(p: number, q: number, r: number, B0: Co, C0: K2) {
      const A = P.num(1);
      const [B, C] = [coP(B0), polyK(C0)];
      need(p < q && q < r, "세 수의 차례가 맞지 않습니다.");
      const Fp = valCond(A, B, C, p, ">");
      const Fq = valCond(A, B, C, q, "<");
      const Fr = valCond(A, B, C, r, "<");
      need([Fp, Fq, Fr].every((F) => F.poly.deg("k") === 2), "함숫값이 이차식이 아닙니다.");
      const ans = andAll(Fp.set, Fq.set, Fr.set);
      allBind([Fp.set, Fq.set, Fr.set], ans);
      const right = setT(ans);
      // 이차식이 x 의 일차식 둘로 인수분해되는가(근이 k 의 일차식) — 판별식이 k 의 완전제곱
      const Dq = B.times(B).minus(C.times(4));
      const factored = Dq.deg("k") === 2 && Dq.at("k", 1).n ** 2 === 4 * Dq.at("k", 2).n * Dq.at("k", 0).n && Dq.at("k", 2).n > 0;
      const crit = (F: typeof Fp, t: number, up: boolean): [string, string, string, string] => [
        // 대입한 식의 펼침까지 적으면 채점 기준과 함께 풀이 한 항목이 별책 한 쪽을 넘는다(지면 검사).
        `$f(${t})=${F.rest.slice(1)}이다.`,
        `$f(${t})$를 $k$의 식으로 나타냈으나 부등식을 풀지 못했다.`,
        `$k$에 대한 이차함수 $y=${F.poly.tex}$의 그래프가 $k$축보다 ${up ? "위쪽" : "아래쪽"}에 있는 범위를 읽어도 된다.`,
        `부등식을 거꾸로 풀어 ${setT(solveK(F.poly, up ? "<" : ">"))}로 구했다.`,
      ];
      return {
        branch: ans.length === 1 ? "범위가 한 구간" : "범위가 두 구간",
        slots: [eqT(A, B, C), p, q, r],
        answer: right,
        steps: [
          `${fDef(A, B, C)}라 하면 $y=f(x)$의 그래프는 아래로 볼록하다. $f(${q})<0$이면 그래프가 $x$축보다 아래쪽으로 내려가므로 이때 서로 다른 두 실근을 가진다.`,
          // 독립 검토(2026-12-24): 조건을 세우는 판단이 심화상의 근거인데 기준이 계산뿐이었다.
          [
            `$f(${q})<0$, $f(${r})<0$이면 $${q}$와 $${r}$가 모두 두 근 사이에 있으므로 $\\alpha<${q}$, $\\beta>${r}$이다. 여기에 $f(${p})>0$이면 $${p}$는 두 근 밖에 있고 $${p}<${q}$이므로 $${p}<\\alpha$이다. 거꾸로 $${p}<\\alpha<${q}<${r}<\\beta$이면 세 함숫값의 부호가 이와 같으므로 조건은 $f(${p})>0$, $f(${q})<0$, $f(${r})<0$이다.`,
            "세 함숫값의 부호 조건은 세웠으나 그것으로 두 근의 위치가 정해지는 까닭을 밝히지 못했다.",
            factored
              ? `방정식을 인수분해해 두 근을 $k$의 식으로 구했으면, 두 근의 크기를 견주어 경우를 나누고 근을 직접 세 수와 견주어도 된다.`
              : `판별식, 축, 함숫값의 조건으로 작은 근과 큰 근의 위치를 따로 세워 같은 조건을 얻어도 된다.`,
            `$\\beta>${r}$을 $f(${r})>0$으로 놓아 $${r}$가 두 근의 바깥에 있다고 보았다.`,
          ],
          crit(Fp, p, true),
          crit(Fq, q, false),
          crit(Fr, r, false),
          // HC10231 검토의 교훈: «공통부분은 (최종 답)»은 정답 기준과 같아 따로 기준을 두지 않는다.
          `따라서 세 범위의 공통부분을 구하면 구하는 $k$의 값의 범위는 ${right}이다.`,
        ],
      };
    },
    check([f, t1, t2, t3]) {
      const g = readEq(`${f}=0`);
      const ps = [t1, t2, t3].map(numQ);
      const pos = kPos(g, ps, inThenBeyond, true);
      return res(regionText(pos), [], ...ps.map((p) => valZeros(g, p)));
    },
  }),
  spec({
    key: "above-p-around-k-written",
    format: "서술형",
    difficulty: "심화상",
    title: "함숫값이 k의 이차식일 때 두 근이 모두 한 수보다 크고 두 근 사이에 k 자신이 있을 조건 세우기",
    ability: "reasoning",
    plan: "k가 두 근 사이에 있을 조건 f(k)<0과, 그 수가 두 근 밖에 있고 k보다 작을 조건을 세우고, 두 함숫값이 k의 이차식이므로 이차부등식 둘과 k>p의 공통부분을 잡는다.",
    why: "판별식과 축의 조건 대신 두 근 사이에 있는 k를 기준으로 방향을 가려야 하고, x에 k를 넣은 식과 함숫값이 모두 k의 이차식이다.",
    concepts: [1, 2],
    pre: [GRAPH_X, ROOT_X, SOLVE_QUAD],
    prompt:
      "$x$에 대한 이차방정식 $@=0$의 두 근이 모두 $@$보다 크고, 두 근 사이에 $k$가 있도록 하는 실수 $k$의 값의 범위를 구하고, 그 과정을 서술하시오.",
    args: [
      [-3, [-3, 1, -1], [1, -2, 6]],
      [-3, [-3, 1, 1], [1, 2, 0]],
      // x^2-2(2k-1)x+k^2-k 는 일차항의 계수 2 를 3 으로 바꾸어도 f(k) 의 두 근이 0, 1/2 그대로였다.
      [-2, [-2, 2, 2], [2, 3, 0]],
      [-1, [-1, 2, -1], [2, 3, -12]],
      [1, [-1, 2, 1], [2, -3, -12]],
    ] as [p: number, B: Co, C: K2][],
    make(p: number, B0: Co, C0: K2) {
      const [B, C] = [coP(B0), polyK(C0)];
      const t = aroundSelf(B, C, p);
      need(t.Fk.deg("k") === 2 && t.Fp.poly.deg("k") === 2, "이차식이 아닌 조건이 있습니다.");
      allBind([t.F1.set, t.Fp.set, t.Kp], t.ans);
      const right = setT(t.ans);
      const noSq = B.times(K).plus(C);
      const badK = solveK(noSq, "<");
      need(setT(andAll(badK, t.Fp.set, t.Kp)) !== right, "k^2 을 빠뜨린 실수가 답을 바꾸지 않습니다.");
      return {
        branch: intEnds(t.ans) ? "범위의 두 끝이 정수" : "범위의 끝에 분수가 있음",
        slots: [eqT(t.A, B, C), p],
        answer: right,
        steps: [
          `${fDef(t.A, B, C)}라 하면 $y=f(x)$의 그래프는 아래로 볼록하다. $k$가 두 근 사이에 있으려면 $f(k)<0$이어야 하고, 이때 서로 다른 두 실근을 가진다.`,
          [
            `$x$에 $k$를 넣으면 ${t.F1.text}이다.`,
            "$f(k)<0$의 조건을 세웠으나 $f(k)$를 $k$의 식으로 정리하지 못했다.",
            "두 근을 $\\alpha$, $\\beta$라 할 때 $(\\alpha-k)(\\beta-k)<0$을 근과 계수의 관계로 세워도 같은 부등식을 얻는다.",
            `$x^2$에 $k$를 넣은 $k^2$을 빠뜨려 $${noSq.tex}<0$에서 ${setT(badK)}로 구했다.`,
          ],
          [
            `${t.Fp.text}이다.`,
            `$f(${p})$를 $k$의 식으로 나타냈으나 부등식을 풀지 못했다.`,
            `두 근을 $\\alpha$, $\\beta$라 할 때 $(\\alpha-${p < 0 ? `(${p})` : p})(\\beta-${p < 0 ? `(${p})` : p})>0$을 근과 계수의 관계로 세워도 같은 부등식을 얻는다.`,
            `부등식을 거꾸로 풀어 ${setT(solveK(t.Fp.poly, "<"))}로 구했다.`,
          ],
          [
            `${aroundWhy(p)} 따라서 $k>${p}$이어야 한다.`,
            `$${p}$가 두 근 밖에 있음은 밝혔으나 두 근의 어느 쪽에 있는지 가리지 못했다.`,
            `$${p}$가 두 근 밖에 있을 때 축이 직선 $x=${p}$보다 오른쪽에 있다는 조건으로 가려도 같은 답을 얻는다.`,
            `$${p}$가 큰 근보다 오른쪽에 있다고 보아 $k<${p}$로 세웠다.`,
          ],
          // «공통부분은 (답)»은 정답 기준과 같아 따로 기준을 두지 않는다(HC10231 검토의 교훈).
          `따라서 세 범위의 공통부분을 구하면 구하는 $k$의 값의 범위는 ${right}이다.`,
        ],
      };
    },
    check([f, t]) {
      const g = readEq(`${f}=0`);
      const p = numQ(t);
      const ps = kPosAt(g, [rat(p), E("k")], aboveAround, true);
      return res(regionText(ps), kZeros(put(g, "x", E("k"))), valZeros(g, p), [rat(p)]);
    },
  }),
];
