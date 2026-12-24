/**
 * HC10232 이차방정식의 실근의 위치 — 심화중.
 *
 * 두 근이 모두 k 자신보다 큼(견줄 수가 움직인다) · 위치에 대한 <보기> 셋 · 두 방정식의 위치 조건을 함께 ·
 * 이차항의 계수가 문자일 때 두 수가 모두 두 근 사이.
 */
import { E, minus, n, need, put, rat, res, scale, times, type Sum } from "../../check";
import { spec, type HighSpec } from "../../spec";
import {
  atK,
  endsOf,
  highEnd,
  intBelow,
  integersIn,
  kPos,
  kPosAt,
  kPosMany,
  readEq,
  regionText,
  rootPos,
  tri,
  zerosOf,
} from "./check";
import { P, coP, judged, prodT, relT, texts, type Claim, type Co, type Sign } from "./kit";
import { and, andAll, bounded, eqT, intsIn, lineK, setT, solveK, type KSet } from "./c31kit";
import { allBind, intList, setChoices } from "./c31a";
import { DISC, DOUBLE, GRAPH_X, ROOT_X, SOLVE_QUAD, axisOf, discCond, fDef, polyK, valCond, type K2 } from "./c32kit";
import { between, bothSide, numQ, valZeros } from "./c32a";
import { allBetween, straddle } from "./c32b";
import { linRoot, onlyOne, onlyOneParts } from "./c32c";

const K = P.v("k");
/** x 에 k 를 넣은 f(k) */
const atSelf = (B: P, C: P) => K.times(K).plus(B.times(K)).plus(C);
/** 두 근이 모두 k 보다 클 세 조건(이차항의 계수 1) */
function selfThree(B: P, C: P, strict: boolean) {
  const A = P.num(1);
  const D = discCond(A, B, C, strict ? ">" : ">=");
  const axis = axisOf(1, B);
  const xs = solveK(axis.minus(K), ">");
  const xLine = `$${axis.tex}>k$`;
  const X = { set: xs, text: `축의 방정식은 $x=${axis.tex}$이므로 ${xLine}에서 ${setT(xs)}` };
  const Fk = atSelf(B, C);
  const F = lineK(Fk, ">", "f(k)");
  return { A, D, X, Fk, F, ans: andAll(D.set, X.set, F.set) };
}
/** 이차항의 계수와 f(t) 의 곱 rel 0 */
export function leadVal(A: P, B: P, C: P, t: number, r: Sign) {
  const v = A.times(t * t).plus(B.times(t)).plus(C);
  const prod = A.times(v);
  const set = solveK(prod, r);
  return { v, prod, set, math: `$${prodT(1, [A, v])}${relT(r)}0$` };
}

export const c32d: readonly HighSpec[] = [
  /* ── 심화중 ── */
  spec({
    key: "both-greater-than-k-range",
    format: "객관식",
    difficulty: "심화중",
    title: "서로 다른 두 실근이 모두 k 자신보다 크도록 하는 k의 범위",
    ability: "reasoning",
    plan: "견줄 수가 k이므로 판별식, 축과 직선 x=k의 위치, f(k)의 부호의 세 조건을 모두 k의 부등식으로 세워 공통부분을 잡는다.",
    why: "견줄 수가 움직이므로 축의 조건과 함숫값의 조건이 모두 k에 대한 식이 되고, f(k)는 k의 이차식이 된다.",
    concepts: [2],
    pre: [DISC, GRAPH_X, SOLVE_QUAD],
    prompt: "$x$에 대한 이차방정식 $@=0$의 서로 다른 두 실근이 모두 $k$보다 크도록 하는 실수 $k$의 값의 범위는?",
    args: [
      [[1, 0, -8], [1, -1, 8]],
      [[1, 0, -6], [1, -2, -9]],
      [[1, 0, -4], [1, -3, -8]],
      [[1, 0, -6], [1, -4, -11]],
      [[1, 0, -6], [1, -5, -26]],
    ] as [B: Co, C: Co][],
    make(B0: Co, C0: Co) {
      const [B, C] = [coP(B0), coP(C0)];
      const t = selfThree(B, C, true);
      allBind([t.D.set, t.X.set, t.F.set], t.ans);
      const right = setT(t.ans);
      return {
        branch: t.ans[t.ans.length - 1][2] > 0 ? "범위에 양수가 듦" : "범위가 모두 음수",
        slots: [eqT(t.A, B, C)],
        answer: right,
        steps: [
          `${fDef(t.A, B, C)}라 하면 $y=f(x)$의 그래프는 아래로 볼록하다. 서로 다른 두 실근이 모두 $k$보다 크려면 판별식 $D$가 $D>0$이고, 축이 직선 $x=k$보다 오른쪽에 있고, $f(k)>0$이어야 한다.`,
          `${t.D.text}이다.`,
          `${t.X.text}이다.`,
          `$x$에 $k$를 넣으면 ${t.F.text}이다.`,
          `세 범위의 공통부분을 구하면 ${right}이다.`,
        ],
        wrong: texts(
          right,
          setChoices([
            thru(and(t.X.set, t.F.set), "판별식의 조건을 빠뜨리고 축의 위치와 $f(k)>0$의 조건만으로"),
            thru(and(t.D.set, t.F.set), "축의 위치의 조건을 빠뜨리고 판별식과 $f(k)>0$의 조건만으로"),
            thru(and(t.D.set, t.X.set), "$f(k)>0$의 조건을 빠뜨리고 판별식과 축의 위치의 조건만으로"),
            thru(andAll(t.D.set, t.X.set, solveK(t.Fk, "<")), "$f(k)<0$으로 부호를 거꾸로 세워"),
            thru(andAll(t.D.set, solveK(axisOf(1, B).minus(K), "<"), t.F.set), "축이 직선 $x=k$보다 왼쪽에 있어야 한다고 보고"),
          ]),
        ),
      };
    },
    check([f]) {
      const g = readEq(`${f}=0`);
      const ps = kPosAt(g, [E("k")], bothSide(0, 1, true), true);
      return res(regionText(ps), endsOf(ps).map(rat));
    },
  }),
  spec({
    key: "judge-position-claims",
    format: "객관식",
    difficulty: "심화중",
    title: "실근의 위치에 대한 설명의 참과 거짓",
    ability: "understanding",
    plan: "보기마다 필요한 조건만 골라, 한 값에서의 함숫값의 부호, 세 조건의 공통부분, 끝의 수가 근인 경우를 따로 따진다.",
    why: "보기 셋이 서로 다른 위치 조건을 묻고 있어 조건을 섞지 않고 따로 세워야 하고, 끝의 수가 근인 경우를 놓치면 개수가 달라진다.",
    concepts: [1, 2, 3],
    pre: [DISC, GRAPH_X, SOLVE_QUAD],
    idle: {
      slots: [4, 7],
      why: "ㄴ · ㄷ에 적힌 값은 옳은지 그른지만 정하므로, 옳지 않은 값을 다른 옳지 않은 값으로 바꾸면 답이 같다.",
    },
    prompt:
      "$x$에 대한 이차방정식 $@=0$에 대하여 <보기>에서 옳은 것만을 있는 대로 고른 것은? (단, $k$는 실수이다.)\n\n<보기>\nㄱ. $k=@$이면 두 근 사이에 $@$가 있다.\nㄴ. 두 근 사이에 $@$가 있도록 하는 정수 $k$의 최댓값은 $@$이다.\nㄷ. 서로 다른 두 실근 가운데 하나만 $@$와 $@$ 사이에 있도록 하는 정수 $k$의 개수는 $@$이다.",
    args: [
      [[-2, 1, 0], [1, -5, 5], 2, 2, -3, -2, 2, false, false, 1],
      [[-2, 1, 0], [1, -4, 11], 2, 5, -3, -1, 3, true, false, 2],
      [[-2, 1, 0], [1, -3, 9], 3, -1, -2, -1, 3, false, true, 3],
      [[-2, 1, 0], [1, -1, 5], -3, 1, -2, -4, -1, true, true, 4],
      [[-2, 1, 0], [1, 6, 6], -2, -1, 2, -2, 2, true, true, 5],
    ] as [B: Co, C: Co, K1: number, p1: number, p2: number, p3: number, q3: number, t2: boolean, t3: boolean, place: number][],
    make(B0: Co, C0: Co, K1: number, p1: number, p2: number, p3: number, q3: number, t2: boolean, t3: boolean, place: number) {
      const A = P.num(1);
      const [B, C] = [coP(B0), coP(C0)];
      // ㄱ: k=K1 에서 x=p1 의 함숫값
      const [b1, c1] = [B.put("k", K1).n, C.put("k", K1).n];
      const v1 = p1 * p1 + b1 * p1 + c1;
      need(v1 !== 0, "ㄱ의 수가 근입니다.");
      const t1 = v1 < 0;
      const eq1 = eqT(A, P.num(b1), P.num(c1));
      // ㄴ: x=p2 에서의 함숫값이 음수(k 의 일차식, k 의 계수가 양수여서 위로 막힌다)
      const F = valCond(A, B, C, p2, "<");
      need(F.poly.deg("k") === 1 && F.poly.at("k", 1).n > 0, "ㄴ의 범위가 위로 막혀 있지 않습니다.");
      const e2 = linRoot(F.poly);
      need(Number.isInteger(e2), "ㄴ의 끝이 정수가 아닙니다.");
      const m2 = e2 - 1;
      const m2s = e2;
      // ㄷ: 한 근만 두 수 사이
      const o = onlyOneParts(B, C, p3, q3);
      need(bounded(o.open), "ㄷ의 범위가 막혀 있지 않습니다.");
      const N = intsIn(o.ans).length;
      const Ns = intsIn(o.open).length;
      need(Ns >= 1 && Ns !== N, "끝의 경우가 개수를 바꾸지 않습니다.");
      need(t1 || b1 * b1 - 4 * c1 > 0, "ㄱ이 옳지 않을 때도 서로 다른 두 실근이 있어야 합니다.");
      const claims: Claim[] = [
        [
          "",
          t1,
          "",
          t1
            ? `$f(${p1})$가 음수이면 $${p1}$이 두 근 밖에 있다고 거꾸로 보아 옳지 않다고 했다.`
            : `서로 다른 두 실근을 가지는 것만 보고 두 근 사이에 $${p1}$이 있다고 보아 옳다고 했다.`,
        ],
        [
          "",
          t2,
          "",
          `$f(${p2})=0$인 경우까지 넣어 최댓값을 $${m2s}$로 보아 ${t2 ? "옳지 않다고" : "옳다고"} 했다.`,
        ],
        [
          "",
          t3,
          "",
          `끝의 수가 근이 되는 $k$를 빼고 세어 개수를 $${Ns}$로 보아 ${t3 ? "옳지 않다고" : "옳다고"} 했다.`,
        ],
      ];
      const { answer, wrong } = judged(claims, place);
      const K2 = t2 ? m2 : m2s;
      const N3 = t3 ? N : Ns;
      const ks = intsIn(o.ans);
      return {
        branch: t1 ? "ㄱ의 k에서 두 근 사이" : "ㄱ의 k에서 두 근 밖",
        slots: [eqT(A, B, C), K1, p1, p2, K2, p3, q3, N3],
        answer,
        steps: [
          `${fDef(A, B, C)}라 하면 $y=f(x)$의 그래프는 아래로 볼록하다.`,
          `ㄱ. $k=${K1}$이면 방정식은 $${eq1}=0$이고 $f(${p1})=${v1}$이다. ${
            t1
              ? `$f(${p1})<0$이므로 그래프가 $x=${p1}$에서 $x$축보다 아래쪽에 있어 두 근 사이에 $${p1}$이 있다. ㄱ은 옳다.`
              : `$f(${p1})>0$이므로 그래프가 $x=${p1}$에서 $x$축보다 아래쪽에 있지 않아 두 근 사이에 $${p1}$이 있지 않다. ㄱ은 옳지 않다.`
          }`,
          `ㄴ. 두 근 사이에 $${p2}$가 있으려면 $f(${p2})<0$이어야 하고, 이때 서로 다른 두 실근을 가진다. ${F.text}이므로 정수 $k$의 최댓값은 $${m2}$이다. ${
            t2 ? "ㄴ은 옳다." : `최댓값은 $${K2}$가 아니므로 ㄴ은 옳지 않다.`
          }`,
          `ㄷ. $${p3}$와 $${q3}$가 근이 아닐 때는 $f(${p3})f(${q3})<0$이어야 하고, ${o.prodMath}에서 ${setT(o.open)}이다. ${o.caseP} ${o.caseQ} 따라서 범위는 ${setT(o.ans)}이고 정수 $k$는 ${intList(ks)}이다. ${
            t3 ? "ㄷ은 옳다." : `개수는 $${N3}$이 아니므로 ㄷ은 옳지 않다.`
          }`,
          `따라서 옳은 것은 ${answer}이다.`,
        ],
        wrong,
      };
    },
    check([f, K1, P1, P2, K2, P3, Q3, N3]) {
      const g = readEq(`${f}=0`);
      const [A, B, C] = tri(g);
      const k1 = numQ(K1);
      const one = between(0)(rootPos([atK(A, k1), atK(B, k1), atK(C, k1)], [numQ(P1)]));
      const two = intBelow(highEnd(kPos(g, [numQ(P2)], between(0), true))) === Number(K2);
      const three = integersIn(kPos(g, [numQ(P3), numQ(Q3)], onlyOne, true)).length === Number(N3);
      const chosen = [one, two, three];
      const sets = [[0], [1], [2], [0, 1], [0, 2], [1, 2], [0, 1, 2]];
      const pick = sets.find((s) => [0, 1, 2].every((i) => s.includes(i) === chosen[i]));
      need(!!pick, "옳은 것이 없습니다.");
      return res(pick!.map((i) => "ㄱㄴㄷ"[i]).join(", "), [
        put(put(g, "k", rat(k1)), "x", rat(numQ(P1))),
        ...valZeros(g, numQ(P2)),
        ...valZeros(g, numQ(P3)),
        ...valZeros(g, numQ(Q3)),
      ]);
    },
  }),
  spec({
    key: "two-equations-position-integer-count",
    format: "단답형",
    difficulty: "심화중",
    title: "두 이차방정식의 실근의 위치 조건을 함께 만족시키는 정수 k의 개수",
    ability: "problem_solving",
    plan: "앞의 방정식은 x=p에서의 함숫값의 부호로, 뒤의 방정식은 이차항의 계수의 부호에 따른 두 경우를 묶은 부등식으로 범위를 구해 공통부분의 정수를 센다.",
    why: "앞의 방정식은 그래프가 아래로 볼록하지만 뒤의 방정식은 볼록한 방향이 k에 따라 바뀌므로, 두 방정식의 조건을 다른 방식으로 세워 겹쳐야 한다.",
    concepts: [1],
    pre: [GRAPH_X, ROOT_X, SOLVE_QUAD],
    prompt:
      "$x$에 대한 두 이차방정식 $@=0$, $@=0$이 있다. 앞의 방정식의 두 근 사이에 $@$가 있고, 뒤의 방정식의 두 근 사이에 $@$가 있도록 하는 정수 $k$의 개수를 구하시오.",
    args: [
      // 독립 검토(2026-12-24): 0 ~ 3번은 뒤의 이차항의 계수를 양수로만 보아도 답이 같았다 — 음수인 경우가 개수를 바꾸는 수로 바꿨다.
      [2, [1, 1, 0], [1, -1, -1], 1, 1, [1, 1, 0], [1, -1, 5]],
      [1, [1, 1, 0], [1, 1, -1], 1, -2, [1, 1, 1], [1, -1, 5]],
      [-1, [1, 1, 0], [1, 2, 2], 1, 1, [1, 1, 1], [1, -1, 5]],
      [-2, [1, 1, 0], [1, 3, -8], 1, -6, [1, 1, 0], [1, -1, 5]],
      [-2, [1, 1, 0], [1, 3, -1], -1, 1, [-1, 1, 1], [1, -1, 5]],
    ] as [p: number, B1: Co, C1: Co, q: number, a: number, B2: Co, C2: Co][],
    make(p: number, B10: Co, C10: Co, q: number, a: number, B20: Co, C20: Co) {
      const A = P.num(1);
      const A2 = coP([1, 1, a]);
      const [B1, C1, B2, C2] = [coP(B10), coP(C10), coP(B20), coP(C20)];
      const E1 = valCond(A, B1, C1, p, "<", "f");
      need(E1.poly.deg("k") === 1, "앞의 함숫값이 일차식이 아닙니다.");
      const L = leadVal(A2, B2, C2, q, "<");
      need(L.v.deg("k") === 1, "뒤의 함숫값이 일차식이 아닙니다.");
      const ans = and(E1.set, L.set);
      allBind([E1.set, L.set], ans);
      const ks = intsIn(ans);
      need(ks.length >= 2 && ks.length <= 12, "정수의 개수가 알맞지 않습니다.");
      return {
        branch: ks[0] < 0 ? "음의 정수가 섞임" : "음이 아닌 정수만",
        slots: [eqT(A, B1, C1), eqT(A2, B2, C2), p, q],
        answer: `$${ks.length}$`,
        steps: [
          `${fDef(A, B1, C1)}라 하면 그래프가 아래로 볼록하므로 두 근 사이에 $${p}$가 있으려면 $f(${p})<0$이다. ${E1.text}이다.`,
          `${fDef(A2, B2, C2, "g")}라 하면 이차방정식이므로 $k\\ne ${-a}$이다. 이차항의 계수가 양수일 때는 $g(${q})<0$, 음수일 때는 $g(${q})>0$이어야 하므로 두 경우를 합치면 $(${A2.tex})g(${q})<0$이다.`,
          `$g(${q})=${L.v.tex}$이므로 ${L.math}에서 ${setT(L.set)}이다.`,
          `두 범위의 공통부분은 ${setT(ans)}이므로 정수 $k$는 ${intList(ks)}이다.`,
        ],
      };
    },
    check([f, g, t, u]) {
      const [p, q] = [numQ(t), numQ(u)];
      const [f1, f2] = [readEq(`${f}=0`), readEq(`${g}=0`)];
      const ps = kPosMany([
        { f: f1, ps: [p], want: between(0) },
        { f: f2, ps: [q], want: between(0) },
      ]);
      return res(n(integersIn(ps).length), [
        ...valZeros(f1, p),
        ...zerosOf(tri(f2)[0]).exact.map(rat),
        ...valZeros(f2, q),
        ...endsOf(ps).map(rat),
      ]);
    },
  }),
  spec({
    key: "straddle-quadratic-value-integer-count",
    format: "단답형",
    difficulty: "심화중",
    title: "함숫값이 k의 이차식일 때 한 수는 두 근 사이에, 다른 수는 큰 근보다 오른쪽에 있도록 하는 정수 k의 개수",
    ability: "reasoning",
    plan: "작은 수에서의 함숫값은 음수, 큰 수에서의 함숫값은 양수로 놓고, 두 부등식이 모두 k의 이차부등식이므로 각각 풀어 공통부분의 정수를 센다.",
    why: "큰 수에서의 함숫값이 양수라는 것만으로 그 수가 큰 근보다 오른쪽에 있음을 밝혀야 하고, 두 이차부등식의 공통부분을 잡아야 한다.",
    concepts: [1, 3],
    pre: [GRAPH_X, ROOT_X, SOLVE_QUAD],
    prompt: "$x$에 대한 이차방정식 $@=0$의 두 근을 $\\alpha$, $\\beta$라 할 때, $\\alpha<@<\\beta<@$를 만족시키는 정수 $k$의 개수를 구하시오.",
    args: [
      [2, 5, [-1, 1, 1], [1, -4, -2]],
      [-3, -1, [2, 1, 0], [1, -4, 7]],
      [-2, 3, [-1, 1, -1], [1, 3, -16]],
      [-3, 1, [-2, 1, -1], [1, 2, -12]],
      [1, 3, [-2, 1, -2], [1, 4, -20]],
    ] as [p: number, q: number, B: Co, C: K2][],
    make(p: number, q: number, B0: Co, C0: K2) {
      const A = P.num(1);
      const [B, C] = [coP(B0), polyK(C0)];
      const Fp = valCond(A, B, C, p, "<");
      const Fq = valCond(A, B, C, q, ">");
      need([Fp, Fq].every((F) => F.poly.deg("k") === 2), "함숫값이 이차식이 아닙니다.");
      const ans = and(Fp.set, Fq.set);
      allBind([Fp.set, Fq.set], ans);
      const ks = intsIn(ans);
      need(ks.length >= 2 && ks.length <= 12, `정수의 개수가 알맞지 않습니다: ${ks.length}`);
      return {
        branch: ans.length === 1 ? "범위가 한 구간" : "범위가 두 구간",
        slots: [eqT(A, B, C), p, q],
        answer: `$${ks.length}$`,
        steps: [
          `${fDef(A, B, C)}라 하면 $y=f(x)$의 그래프는 아래로 볼록하다. $${p}$가 두 근 사이에 있으려면 $f(${p})<0$이어야 하고, 이때 서로 다른 두 실근을 가진다.`,
          `$${p}<${q}$이고 $${p}$가 두 근 사이에 있으므로 $f(${q})>0$이면 $${q}$는 $\\beta$보다 오른쪽에 있다. 거꾸로 $\\beta<${q}$이면 $f(${q})>0$이므로 조건은 $f(${p})<0$, $f(${q})>0$이다.`,
          `${Fp.text}이다.`,
          `${Fq.text}이다.`,
          `두 범위의 공통부분은 ${setT(ans)}이므로 정수 $k$는 ${intList(ks)}이다.`,
        ],
      };
    },
    check([f, t, u]) {
      const g = readEq(`${f}=0`);
      const [p, q] = [numQ(t), numQ(u)];
      const ps = kPos(g, [p, q], straddle, true);
      return res(n(integersIn(ps).length), endsOf(ps).map(rat));
    },
  }),
  spec({
    key: "both-at-least-k-written",
    format: "서술형",
    difficulty: "심화중",
    title: "두 근이 모두 k 자신보다 클 세 조건을 세워 k의 범위 구하기",
    ability: "reasoning",
    plan: "중근도 두 근으로 보므로 판별식은 0 이상, 축은 직선 x=k의 오른쪽, f(k)는 양수로 세우고 공통부분을 잡는다.",
    why: "견줄 수가 k 자신이어서 세 조건이 모두 k의 부등식이 되고, 등호를 넣을 자리와 뺄 자리를 가려야 한다.",
    concepts: [2],
    pre: [DISC, GRAPH_X, SOLVE_QUAD],
    prompt: `$x$에 대한 이차방정식 $@=0$의 두 근이 모두 $k$보다 크도록 하는 실수 $k$의 값의 범위를 구하고, 그 과정을 서술하시오. ${DOUBLE}`,
    args: [
      [[1, 0, -6], [1, -1, 6]],
      [[1, 0, 2], [1, -1, -20]],
      [[1, 0, -6], [1, -2, 7]],
      [[1, 0, -6], [1, -8, -15]],
      [[1, 0, -2], [1, -4, -7]],
    ] as [B: Co, C: Co][],
    make(B0: Co, C0: Co) {
      const [B, C] = [coP(B0), coP(C0)];
      const t = selfThree(B, C, false);
      allBind([t.D.set, t.X.set, t.F.set], t.ans);
      const right = setT(t.ans);
      const strict = selfThree(B, C, true).ans;
      need(setT(strict) !== right, "중근인 경우가 답을 바꾸지 않습니다.");
      return {
        branch: t.ans[t.ans.length - 1][2] > 0 ? "범위에 양수가 듦" : "범위가 모두 음수",
        slots: [eqT(t.A, B, C)],
        answer: right,
        steps: [
          `${fDef(t.A, B, C)}라 하면 $y=f(x)$의 그래프는 아래로 볼록하다. 중근도 두 근으로 보므로 두 근이 모두 $k$보다 크려면 판별식 $D$가 $D\\ge 0$이고, 축이 직선 $x=k$보다 오른쪽에 있고, $f(k)>0$이어야 한다.`,
          [
            `${t.D.text}이다.`,
            "판별식을 구했으나 부등식을 풀지 못했다.",
            "중근일 때와 서로 다른 두 실근일 때를 나누어 범위를 구한 뒤 합쳐도 된다.",
            `판별식을 $D>0$으로 세워 ${setT(solveK(t.D.d.poly, ">"))}로 구했다.`,
          ],
          [
            `${t.X.text}이다.`,
            "축의 방정식을 구했으나 직선 $x=k$와 견주지 못했다.",
            "두 근의 합이 $2k$보다 커야 한다는 조건을 근과 계수의 관계로 세워도 같은 부등식을 얻는다.",
            `축이 직선 $x=k$보다 왼쪽에 있어야 한다고 보아 ${setT(solveK(axisOf(1, B).minus(K), "<"))}로 구했다.`,
          ],
          [
            `$x$에 $k$를 넣으면 ${t.F.text}이다.`,
            "$f(k)>0$의 조건을 세웠으나 $f(k)$를 $k$의 식으로 정리하지 못했다.",
            "두 근을 $\\alpha$, $\\beta$라 할 때 $(\\alpha-k)(\\beta-k)>0$을 근과 계수의 관계로 세워도 같은 부등식을 얻는다.",
            `$f(k)\\ge 0$으로 세워 ${setT(solveK(t.Fk, ">="))}로 구했다.`,
          ],
          // «공통부분은 (답)»은 정답 기준과 같아 따로 기준을 두지 않는다(HC10231 검토의 교훈).
          `따라서 세 범위의 공통부분을 구하면 구하는 $k$의 값의 범위는 ${right}이다.`,
        ],
      };
    },
    check([f]) {
      const g = readEq(`${f}=0`);
      const ps = kPosAt(g, [E("k")], bothSide(0, 1, false), true);
      const [, B, C] = tri(g);
      return res(regionText(ps), discEnds(B, C), axisEnd(B), selfEnds(g));
    },
  }),
  spec({
    key: "letter-leading-both-numbers-between-written",
    format: "서술형",
    difficulty: "심화중",
    title: "이차항의 계수가 문자일 때 두 수가 모두 두 근 사이에 있을 조건 세우기",
    ability: "reasoning",
    plan: "볼록한 방향에 따른 두 경우를 이차항의 계수와 함숫값의 곱 하나로 묶어, 두 수마다 k의 이차부등식을 세우고 공통부분을 잡는다.",
    why: "이차항의 계수의 부호를 한쪽만 따지면 범위의 한 부분을 잃고, 두 수마다 세운 범위를 겹쳐야 답이 된다.",
    concepts: [1],
    pre: [GRAPH_X, ROOT_X, SOLVE_QUAD],
    prompt: "$x$에 대한 이차방정식 $@=0$의 두 근 사이에 $@$와 $@$가 모두 있도록 하는 실수 $k$의 값의 범위를 구하고, 그 과정을 서술하시오.",
    args: [
      [-3, 1, 2, [-3, 1, -2], [1, 1, 1]],
      [-2, -2, 1, [1, 1, 0], [1, -3, 5]],
      [-1, -2, 1, [1, 1, 2], [1, -3, 5]],
      // 독립 검토(2026-12-24): 3번은 2번과, 4번은 1번과 평행이동으로 같은 문항이었다 — 3 · 4번을 바꿨다.
      [-1, 0, 1, [-2, 1, -2], [1, -1, 0]],
      [1, 0, 2, [-2, 1, 0], [1, -1, -2]],
    ] as [a: number, p: number, q: number, B: Co, C: Co][],
    make(a: number, p: number, q: number, B0: Co, C0: Co) {
      const A = coP([1, 1, a]);
      const [B, C] = [coP(B0), coP(C0)];
      const Lp = leadVal(A, B, C, p, "<");
      const Lq = leadVal(A, B, C, q, "<");
      need(Lp.v.deg("k") === 1 && Lq.v.deg("k") === 1, "함숫값이 일차식이 아닙니다.");
      const ans = and(Lp.set, Lq.set);
      allBind([Lp.set, Lq.set], ans);
      const right = setT(ans);
      const up = andAll(solveK(A, ">"), solveK(Lp.v, "<"), solveK(Lq.v, "<"));
      need(setT(up) !== right, "아래로 볼록한 경우만으로 답이 됩니다.");
      return {
        branch: a > 0 ? "이차항의 계수가 0이 되는 k가 음수" : "이차항의 계수가 0이 되는 k가 양수",
        slots: [eqT(A, B, C), p, q],
        answer: right,
        steps: [
          [
            `이차방정식이므로 $k\\ne ${-a}$이다. ${fDef(A, B, C)}라 하면 이차항의 계수가 양수일 때는 그래프가 아래로 볼록하므로 $f(${p})<0$, $f(${q})<0$이고, 음수일 때는 위로 볼록하므로 $f(${p})>0$, $f(${q})>0$이어야 한다. 두 경우를 합치면 $(${A.tex})f(${p})<0$, $(${A.tex})f(${q})<0$이다.`,
            "볼록한 방향에 따라 함숫값의 부호가 정해짐은 밝혔으나 두 경우 가운데 한 경우만 세웠다.",
            "이차항의 계수가 양수인 경우와 음수인 경우를 나누어 각각 범위를 구한 뒤 합쳐도 된다.",
            `이차항의 계수가 양수인 경우만 세워 ${setT(up)}로 구했다.`,
          ],
          [
            `$f(${p})=${Lp.v.tex}$이므로 ${Lp.math}에서 ${setT(Lp.set)}이다.`,
            `$f(${p})$를 구했으나 부등식을 풀지 못했다.`,
            caseSplit(A, Lp.v),
            `부등식을 거꾸로 풀어 ${setT(solveK(Lp.prod, ">"))}로 구했다.`,
          ],
          [
            `$f(${q})=${Lq.v.tex}$이므로 ${Lq.math}에서 ${setT(Lq.set)}이다.`,
            `$f(${q})$를 구했으나 부등식을 풀지 못했다.`,
            caseSplit(A, Lq.v),
            `부등식을 거꾸로 풀어 ${setT(solveK(Lq.prod, ">"))}로 구했다.`,
          ],
          // «공통부분은 (답)»은 정답 기준과 같아 따로 기준을 두지 않는다(HC10231 검토의 교훈).
          // 독립 검토(2026-12-24): «x축의 반대쪽»은 사실과 반대였다 — 두 함숫값의 부호는 같다.
          `이때 아래로 볼록한 그래프는 $x$축보다 아래쪽으로 내려가고 위로 볼록한 그래프는 $x$축보다 위쪽으로 올라가므로, 어느 경우든 $x$축과 서로 다른 두 점에서 만나 서로 다른 두 실근을 가진다. 따라서 판별식의 조건은 따로 세우지 않아도 된다.`,
          `따라서 두 범위의 공통부분을 구하면 구하는 $k$의 값의 범위는 ${right}이다.`,
        ],
      };
    },
    check([f, t, u]) {
      const g = readEq(`${f}=0`);
      const [p, q] = [numQ(t), numQ(u)];
      const ps = kPos(g, [p, q], allBetween, true);
      const [A] = tri(g);
      return res(regionText(ps), zerosOf(A).exact.map(rat), valZeros(g, p), valZeros(g, q));
    },
  }),
];

/** 이차항의 계수의 부호로 경우를 나눈 풀이의 범위(허용 풀이의 글) */
function caseSplit(A: P, v: P) {
  const part = (s: KSet) => (s.length ? setT(s) : "만족시키는 $k$가 없음");
  return `경우를 나누어 풀었으면 $${A.tex}>0$일 때 ${part(and(solveK(A, ">"), solveK(v, "<")))}, $${A.tex}<0$일 때 ${part(and(solveK(A, "<"), solveK(v, ">")))}을 구해 합쳐도 된다.`;
}
/** 오답 보기: 잘못 세운 조건으로 끝까지 구한 범위를 적는다 */
export function thru(w: KSet, how: string) {
  return [w, w.length ? `${how} 공통부분을 구해 ${setT(w)}로 보았다.` : how] as const;
}

/* 검산 쪽(풀이의 식을 쓰지 않고 다시 구한다) */
/** 이차항의 계수 1 일 때 판별식이 0 이 되는 k */
function discEnds(B: Sum, C: Sum) {
  return zerosOf(minus(times(B, B), scale(C, 4))).exact.map(rat);
}
/** 축이 직선 x=k 가 되는 k */
function axisEnd(B: Sum) {
  return zerosOf(minus(scale(E("k"), -2), B)).exact.map(rat);
}
/** f(k)=0 인 k */
function selfEnds(g: Sum) {
  return zerosOf(put(g, "x", E("k"))).exact.map(rat);
}
