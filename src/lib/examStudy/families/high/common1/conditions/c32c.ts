/**
 * HC10232 이차방정식의 실근의 위치 — 심화하.
 *
 * 한 근만 두 수 사이(끝의 수가 근이 되는 k 를 따로 살핀다) · 이차항의 계수가 문자일 때 두 근 사이의 수 ·
 * 움직이는 수 k 가 두 근 사이 · 함숫값이 k 의 이차식일 때 두 근이 모두 한쪽.
 */
import { E, eq, n, need, put, rat, res, times, type Q, type Sum } from "../../check";
import { spec, type HighSpec } from "../../spec";
import { endsOf, integersIn, kPos, kPosAt, lohi, readEq, regionText, tri, zerosOf, type RootPos } from "./check";
import { P, coP, ft, prodT, texts, type Co } from "./kit";
import { and, eqT, intsIn, lineK, or, point, setT, solveK } from "./c31kit";
import { allBind, intList, setChoices } from "./c31a";
import { DISC, GRAPH_X, ROOT_X, SOLVE_QUAD, fDef, polyK, spreadWrong, valAt, type K2 } from "./c32kit";
import { between, bothSide, minusD, numQ, three, valFact, valZeros } from "./c32a";

/** 서로 다른 두 실근 가운데 하나만 열린 범위 (ps[0], ps[1]) 안 */
export const onlyOne = (r: RootPos) => {
  const t = lohi(r);
  if (!t || r.kind !== "roots" || r.double) return false;
  const inside = (a: number[]) => a[0] > 0 && a[1] < 0;
  return inside(t[0]) !== inside(t[1]);
};
/** k 의 일차식이 0 이 되는 k */
export const linRoot = (f: P) => {
  need(f.deg("k") === 1, "일차식이 아닙니다.");
  return -f.at("k", 0).n / f.at("k", 1).n;
};
/** k 에 수를 넣은 x 의 이차식 */
const atKey = (A: P, B: P, C: P, v: number) => eqT(A.put("k", v), B.put("k", v), C.put("k", v));
const isInt = (v: number) => Number.isInteger(v);

/** 한 근만 두 수 사이에 있을 범위와 끝의 처리(이차항의 계수 1) */
export function onlyOneParts(B: P, C: P, p: number, q: number) {
  const A = P.num(1);
  const Fp = valAt(A, B, C, p);
  const Fq = valAt(A, B, C, q);
  const prod = Fp.poly.times(Fq.poly);
  const open = solveK(prod, "<");
  const kp = linRoot(Fp.poly);
  const kq = linRoot(Fq.poly);
  need(isInt(kp) && isInt(kq) && kp !== kq, "끝의 k 가 정수가 아닙니다.");
  // 끝의 수가 근일 때 남은 근(두 근의 합은 -B)
  const sp = -B.put("k", kp).n - p;
  const sq = -B.put("k", kq).n - q;
  const inP = p < sp && sp < q;
  const inQ = p < sq && sq < q;
  need(inP !== inQ, "끝의 k 가운데 하나만 넣어야 합니다.");
  const keep = inP ? kp : kq;
  const drop = inP ? kq : kp;
  const ans = or(open, point(keep));
  const caseText = (kv: number, at: number, other: number, ok: boolean) =>
    `$k=${ft(kv)}$일 때 $f(${at})=0$이고 방정식은 $${atKey(A, B, C, kv)}=0$이므로 두 근은 $${at}$, $${other}$이다. ${
      ok
        ? `$${at}$는 두 수 사이에 들지 않고 $${other}$만 $${p}$와 $${q}$ 사이에 있으므로 이 값도 조건을 만족시킨다.`
        : `$${at}$와 $${other}$ 모두 $${p}$와 $${q}$ 사이에 있지 않으므로 이 값은 뺀다.`
    }`;
  /** 끝의 수가 근일 때 남은 근을 두 근의 합으로 구하는 다른 풀이 */
  const altText = (kv: number, at: number, other: number) =>
    `$k=${ft(kv)}$일 때 두 근의 합이 $${at + other}$이고 한 근이 $${at}$이므로 남은 근을 $${other}$로 구해도 된다.`;
  return {
    A,
    Fp,
    Fq,
    prod,
    open,
    kp,
    kq,
    keep,
    drop,
    ans,
    prodMath: `$${prodT(1, [Fp.poly, Fq.poly])}<0$`,
    caseP: caseText(kp, p, sp, inP),
    caseQ: caseText(kq, q, sq, inQ),
    altP: altText(kp, p, sp),
    altQ: altText(kq, q, sq),
    sp,
    sq,
  };
}

export const c32c: readonly HighSpec[] = [
  /* ── 심화하 ── */
  spec({
    key: "exactly-one-root-in-interval-range",
    format: "객관식",
    difficulty: "심화하",
    title: "서로 다른 두 실근 가운데 하나만 두 수 사이에 있도록 하는 k의 범위",
    ability: "reasoning",
    plan: "두 수에서의 함숫값의 부호가 다를 조건을 세운 뒤, 끝의 수가 근이 되는 k에서 남은 근의 위치를 따로 살핀다.",
    why: "부호가 다를 조건만으로는 끝의 수가 근인 경우를 놓치므로, 그 k마다 남은 근이 범위 안인지 판단해야 한다.",
    concepts: [3, 1],
    pre: [GRAPH_X, ROOT_X, SOLVE_QUAD],
    prompt: "$x$에 대한 이차방정식 $@=0$의 서로 다른 두 실근 가운데 하나만 $@$와 $@$ 사이에 있도록 하는 실수 $k$의 값의 범위는?",
    // 독립 검토(2026-12-24): 1번은 straddle-root-written 과, 2번은 0번과, 3번은 one-root-between-other-beyond-range 와
    // 평행이동으로 같은 문항이었다 — 1 · 2 · 3번을 바꿨다.
    args: [
      [-1, 2, [-1, 1, -1], [1, 1, 0]],
      [-3, 0, [-2, 1, 0], [1, -1, 1]],
      [0, 4, [-1, 1, 1], [1, -2, 0]],
      [-3, 0, [-1, 1, -1], [1, 3, 0]],
      [-1, 3, [-1, 1, -2], [1, 2, -5]],
    ] as [p: number, q: number, B: Co, C: Co][],
    make(p: number, q: number, B0: Co, C0: Co) {
      const [B, C] = [coP(B0), coP(C0)];
      const o = onlyOneParts(B, C, p, q);
      const right = setT(o.ans);
      return {
        branch: o.keep === o.kp ? "작은 수가 근일 때를 넣음" : "큰 수가 근일 때를 넣음",
        slots: [eqT(o.A, B, C), p, q],
        answer: right,
        steps: [
          `${fDef(o.A, B, C)}라 하면 $y=f(x)$의 그래프는 아래로 볼록하다. $${p}$와 $${q}$가 근이 아닐 때 한 근만 두 수 사이에 있으려면 $f(${p})$와 $f(${q})$의 부호가 달라야 하므로 $f(${p})f(${q})<0$이다. 이때 두 함숫값 가운데 하나는 음수이므로 그래프는 $x$축과 서로 다른 두 점에서 만나고, 판별식의 조건은 따로 세우지 않아도 된다.`,
          `$${o.Fp.chain}$, $${o.Fq.chain}$이므로 ${o.prodMath}에서 ${setT(o.open)}이다.`,
          o.caseP,
          o.caseQ,
          `따라서 구하는 범위는 ${right}이다.`,
        ],
        wrong: texts(
          right,
          spreadWrong(o.ans, [
            [o.open, "끝의 수가 근이 되는 경우를 따로 살피지 않았다."],
            [
              and(o.ans, and(solveK(B.times(-1).minus(2 * p), ">"), solveK(B.times(-1).minus(2 * q), "<"))),
              `한 근이 두 수 사이에 있으므로 축도 직선 $x=${p}$와 직선 $x=${q}$ 사이에 있어야 한다고 보아 조건을 덧붙였다.`,
            ],
            [
              and(o.ans, solveK(B.times(-1).minus(2 * p), ">")),
              `축이 직선 $x=${p}$보다 오른쪽에 있어야 한다고 보아 조건을 덧붙였다.`,
            ],
            [
              and(o.ans, solveK(B.times(-1).minus(2 * q), "<")),
              `축이 직선 $x=${q}$보다 왼쪽에 있어야 한다고 보아 조건을 덧붙였다.`,
            ],
            [solveK(o.prod, "<="), `$f(${p})f(${q})=0$인 두 끝을 모두 넣었다.`],
            [or(o.open, point(o.drop)), "끝의 수가 근일 때 남은 근의 위치를 거꾸로 판단해 다른 끝을 넣었다."],
            [solveK(o.prod, ">"), "두 수에서의 함숫값의 부호가 같아야 한다고 보았다."],
            [or(solveK(o.prod, ">"), point(o.keep)), "부호가 같아야 한다고 보고 끝의 값 하나를 더했다."],
          ]),
        ),
      };
    },
    check([f, t, u]) {
      const g = readEq(`${f}=0`);
      const [p, q] = [numQ(t), numQ(u)];
      const ps = kPos(g, [p, q], onlyOne, true);
      return res(regionText(ps), valZeros(g, p), valZeros(g, q));
    },
  }),
  spec({
    key: "letter-leading-between-p-range",
    format: "객관식",
    difficulty: "심화하",
    title: "이차항의 계수가 문자일 때 두 근 사이에 주어진 수가 있도록 하는 k의 범위",
    ability: "reasoning",
    plan: "그래프가 아래로 볼록인 경우와 위로 볼록인 경우를 함께 묶어, 이차항의 계수와 x=p에서의 함숫값의 부호가 다를 조건을 세운다.",
    why: "이차항의 계수의 부호에 따라 함숫값의 조건이 바뀌므로 두 경우를 함께 따져야 한다.",
    concepts: [1],
    pre: [GRAPH_X, ROOT_X, SOLVE_QUAD],
    prompt: "$x$에 대한 이차방정식 $@=0$의 두 근을 $\\alpha$, $\\beta$라 할 때, $\\alpha<@<\\beta$를 만족시키는 실수 $k$의 값의 범위는?",
    args: [
      [-3, -2, [2, 1, -2], [1, -1, -4]],
      [1, -2, [2, 1, -2], [1, -1, -4]],
      [2, -2, [2, 1, -2], [1, -1, -3]],
      [-3, 1, [-1, 1, -2], [1, 1, -4]],
      [-2, -1, [-1, 1, -2], [1, 3, -1]],
    ] as [a: number, p: number, B: Co, C: Co][],
    make(a: number, p: number, B0: Co, C0: Co) {
      const A = coP([1, 1, a]);
      const [B, C] = [coP(B0), coP(C0)];
      const F = valAt(A, B, C, p);
      need(F.poly.deg("k") === 1, "f(p)가 일차식이 아닙니다.");
      const prod = A.times(F.poly);
      const ans = solveK(prod, "<");
      const right = setT(ans);
      const up = solveK(A, ">");
      const down = solveK(A, "<");
      return {
        branch: ans.length === 1 ? "범위가 한 구간" : "범위가 두 구간",
        slots: [eqT(A, B, C), p],
        answer: right,
        steps: [
          `이차방정식이므로 $k\\ne ${-a}$이다. ${fDef(A, B, C)}라 하면 이차항의 계수가 양수일 때는 그래프가 아래로 볼록하므로 $f(${p})<0$, 음수일 때는 위로 볼록하므로 $f(${p})>0$이어야 한다. 두 경우를 합치면 $(${A.tex})f(${p})<0$이다.`,
          `$${F.chain}$이므로 $${prodT(1, [A, F.poly])}<0$에서 ${right}이다.`,
          `이때 그래프가 $x=${p}$에서 $x$축의 반대쪽으로 넘어가므로 서로 다른 두 실근을 가지고, 판별식의 조건은 따로 세우지 않아도 된다. 따라서 구하는 범위는 ${right}이다.`,
        ],
        wrong: texts(
          right,
          setChoices([
            [solveK(F.poly, "<"), `이차항의 계수의 부호를 따지지 않고 $f(${p})<0$만 풀었다.`],
            [and(up, solveK(F.poly, "<")), "이차항의 계수가 음수인 경우를 빠뜨렸다."],
            [and(down, solveK(F.poly, ">")), "이차항의 계수가 양수인 경우를 빠뜨렸다."],
            [solveK(prod, ">"), `이차항의 계수와 $f(${p})$의 부호가 같아야 한다고 보았다.`],
            [solveK(prod, "<="), `$(${A.tex})f(${p})\\le 0$으로 놓아 $f(${p})=0$인 $k$와 이차방정식이 되지 않는 $k=${-a}$까지 넣었다.`],
            [solveK(F.poly, ">"), `이차항의 계수의 부호를 따지지 않고 $f(${p})>0$만 풀었다.`],
            [and(up, solveK(F.poly, ">")), `이차항의 계수가 양수일 때 $f(${p})>0$이어야 한다고 거꾸로 세웠다.`],
          ]),
        ),
      };
    },
    check([f, t]) {
      const g = readEq(`${f}=0`);
      const p = numQ(t);
      const ps = kPos(g, [p], between(0), true);
      return res(regionText(ps), valZeros(g, p));
    },
  }),
  spec({
    key: "moving-point-between-roots-integer-count",
    format: "단답형",
    difficulty: "심화하",
    title: "두 근 사이에 k 자신이 있도록 하는 정수 k의 개수",
    ability: "calculation",
    plan: "견줄 수가 k이므로 x 대신 k를 넣은 f(k)<0을 세워 k에 대한 이차부등식을 푼다.",
    why: "계수에 든 k와 견줄 수 k를 함께 넣어 정리한 이차부등식을 세워야 한다.",
    concepts: [1],
    pre: [GRAPH_X, ROOT_X, SOLVE_QUAD],
    prompt: "$x$에 대한 이차방정식 $@=0$의 두 근 사이에 $k$가 있도록 하는 정수 $k$의 개수를 구하시오.",
    args: [
      [[1, 1, -3], [1, -1, -30]],
      [[2, 1, -3], [1, -1, -6]],
      [[1, 1, -1], [1, -5, -8]],
      [[2, 1, -2], [1, 3, -24]],
      [[2, 1, -1], [1, 3, -30]],
    ] as [B: Co, C: Co][],
    make(B0: Co, C0: Co) {
      const [A, B, C] = [P.num(1), coP(B0), coP(C0)];
      const K = P.v("k");
      const Fk = K.times(K).plus(B.times(K)).plus(C);
      need(Fk.deg("k") === 2 && Fk.at("k", 2).n > 0, "f(k)가 아래로 볼록한 이차식이 아닙니다.");
      const L = lineK(Fk, "<", "f(k)");
      const ks = intsIn(L.set);
      need(ks.length >= 2, "정수가 너무 적습니다.");
      return {
        branch: ks[0] < 0 ? "음의 정수가 섞임" : "음이 아닌 정수만",
        slots: [eqT(A, B, C)],
        answer: `$${ks.length}$`,
        steps: [
          `${fDef(A, B, C)}라 하면 $y=f(x)$의 그래프는 아래로 볼록하다. 두 근 사이에 $k$가 있으려면 그래프가 $x=k$에서 $x$축보다 아래쪽에 있어야 하므로 $f(k)<0$이다. 이때 그래프는 $x$축과 서로 다른 두 점에서 만나므로 판별식의 조건은 따로 세우지 않아도 된다.`,
          `$x$에 $k$를 넣으면 ${L.text}이다.`,
          `따라서 정수 $k$는 ${intList(ks)}이다.`,
        ],
      };
    },
    check([f]) {
      const g = readEq(`${f}=0`);
      const ps = kPosAt(g, [E("k")], between(0), true);
      return res(n(integersIn(ps).length), zerosOf(put(g, "x", E("k"))).exact.map(rat));
    },
  }),
  spec({
    key: "both-greater-quadratic-value-integer-count",
    format: "단답형",
    difficulty: "심화하",
    title: "함숫값이 k의 이차식일 때 서로 다른 두 실근이 모두 주어진 수보다 크거나 작도록 하는 정수 k의 개수",
    ability: "calculation",
    plan: "판별식이 양수일 조건, 축의 위치, x=p에서의 함숫값의 조건을 세우되, 함숫값이 k의 이차식이라 이차부등식을 풀어 공통부분의 정수를 센다.",
    why: "세 조건의 해가 일차부등식 둘과 이차부등식 하나로 갈려 공통부분이 두 구간으로 나뉠 수 있다.",
    concepts: [2],
    pre: [DISC, GRAPH_X, SOLVE_QUAD],
    prompt: [
      "$x$에 대한 이차방정식 $@=0$이 서로 다른 두 실근을 갖고, 두 근이 모두 $@$보다 크도록 하는 정수 $k$의 개수를 구하시오.",
      "$x$에 대한 이차방정식 $@=0$이 서로 다른 두 실근을 갖고, 두 근이 모두 $@$보다 작도록 하는 정수 $k$의 개수를 구하시오.",
    ],
    args: [
      [1, -3, [-2, 1, 1], [1, 6, -4]],
      [-1, -2, [-2, 1, -3], [1, -8, -4]],
      [-1, 2, [-2, 1, -2], [1, -7, -12]],
      [1, -2, [-2, 1, -2], [1, -2, -20]],
      [-1, -3, [-2, 1, 1], [1, 1, -15]],
    ] as [s: 1 | -1, p: number, B: Co, C: K2][],
    make(s: 1 | -1, p: number, B0: Co, C0: K2) {
      const [B, C] = [coP(B0), polyK(C0)];
      const { A, D, X, F, ans } = three(B, C, p, s, true);
      need(F.poly.deg("k") === 2, "f(p)가 이차식이 아닙니다.");
      allBind([D.set, X.set, F.set], ans);
      const ks = intsIn(ans);
      need(ks.length >= 2 && ks.length <= 15, "정수의 개수가 알맞지 않습니다.");
      return {
        branch: s > 0 ? "두 근이 모두 p보다 큼" : "두 근이 모두 p보다 작음",
        form: s > 0 ? 0 : 1,
        slots: [eqT(A, B, C), p],
        answer: `$${ks.length}$`,
        steps: [
          `${fDef(A, B, C)}라 하면 $y=f(x)$의 그래프는 아래로 볼록하다. 서로 다른 두 실근이 모두 $${p}$보다 ${s > 0 ? "크" : "작으"}려면 판별식 $D$가 $D>0$이고, 축이 직선 $x=${p}$보다 ${s > 0 ? "오른쪽" : "왼쪽"}에 있고, $f(${p})>0$이어야 한다.`,
          `${D.text}이다.`,
          `${X.text}이다.`,
          `${F.text}이다.`,
          `세 범위의 공통부분은 ${setT(ans)}이므로 정수 $k$는 ${intList(ks)}이다.`,
        ],
      };
    },
    check([f, t], form) {
      const g = readEq(`${f}=0`);
      const p = numQ(t);
      const ps = kPos(g, [p], bothSide(0, form ? -1 : 1, true), true);
      return res(n(integersIn(ps).length), endsOf(ps).map(rat));
    },
  }),
  spec({
    key: "exactly-one-in-interval-written",
    format: "서술형",
    difficulty: "심화하",
    title: "한 근만 두 수 사이에 있을 조건과 끝의 수가 근인 경우",
    ability: "reasoning",
    plan: "부호가 다를 조건으로 열린 범위를 구하고, 끝의 수가 근이 되는 k 두 개에서 남은 근의 위치를 판단해 넣을지 정한다.",
    why: "f(p)f(q)<0 은 끝의 수가 근이 아닐 때만의 조건이므로, 끝의 경우를 빠뜨리면 답이 달라진다.",
    concepts: [3, 1],
    pre: [GRAPH_X, ROOT_X, SOLVE_QUAD],
    prompt: "$x$에 대한 이차방정식 $@=0$의 서로 다른 두 실근 가운데 하나만 $@$와 $@$ 사이에 있도록 하는 실수 $k$의 값의 범위를 구하고, 그 과정을 서술하시오.",
    args: [
      [-2, 1, [1, 1, -1], [1, 3, 0]],
      [-3, 1, [-1, 1, -1], [1, -2, 1]],
      [1, 4, [-2, 1, 1], [1, 3, 2]],
      [-1, 3, [2, 1, -1], [1, 1, 4]],
      [-1, 2, [-1, 1, 2], [1, -2, 4]],
    ] as [p: number, q: number, B: Co, C: Co][],
    make(p: number, q: number, B0: Co, C0: Co) {
      const [B, C] = [coP(B0), coP(C0)];
      const o = onlyOneParts(B, C, p, q);
      const right = setT(o.ans);
      return {
        branch: o.ans.length === 1 ? "범위가 한 구간" : "범위가 두 구간",
        slots: [eqT(o.A, B, C), p, q],
        answer: right,
        steps: [
          `${fDef(o.A, B, C)}라 하면 $y=f(x)$의 그래프는 아래로 볼록하다.`,
          [
            `$${p}$와 $${q}$가 근이 아닐 때 한 근만 두 수 사이에 있으려면 $f(${p})$와 $f(${q})$의 부호가 달라야 하므로 $f(${p})f(${q})<0$이다. 이때 두 함숫값 가운데 하나는 음수이므로 판별식의 조건은 따로 세우지 않아도 된다. $${o.Fp.chain}$, $${o.Fq.chain}$이다.`,
            "부호가 달라야 함은 밝혔으나 두 함숫값을 구하지 못했다.",
            "그래프를 그려 두 수에서의 높이가 $x$축의 반대쪽에 있어야 함을 보여도 된다.",
            `부호가 같아야 한다고 보아 $f(${p})f(${q})>0$으로 놓았다.`,
          ],
          [
            `${o.prodMath}에서 ${setT(o.open)}이다.`,
            "부등식을 세웠으나 범위를 구하지 못했다.",
            "두 일차식의 부호가 다른 경우를 나누어 풀어도 된다.",
            `부등식을 거꾸로 풀어 ${setT(solveK(o.prod, ">"))}로 구했다.`,
          ],
          [
            o.caseP,
            `$k=${ft(o.kp)}$일 때를 살폈으나 남은 근을 구하지 못했다.`,
            o.altP,
            o.keep === o.kp ? `$k=${ft(o.kp)}$일 때 $f(${p})=0$이라는 것만 보고 이 값을 뺐다.` : `남은 근의 위치를 따지지 않고 $k=${ft(o.kp)}$을 넣었다.`,
          ],
          [
            o.caseQ,
            `$k=${ft(o.kq)}$일 때를 살폈으나 남은 근을 구하지 못했다.`,
            o.altQ,
            o.keep === o.kq ? `$k=${ft(o.kq)}$일 때 $f(${q})=0$이라는 것만 보고 이 값을 뺐다.` : `남은 근의 위치를 따지지 않고 $k=${ft(o.kq)}$을 넣었다.`,
          ],
          `따라서 구하는 $k$의 값의 범위는 ${right}이다.`,
        ],
      };
    },
    check([f, t, u]) {
      const g = readEq(`${f}=0`);
      const [p, q] = [numQ(t), numQ(u)];
      const ps = kPos(g, [p, q], onlyOne, true);
      const [zp] = valZeros(g, p);
      const [zq] = valZeros(g, q);
      // 끝의 수가 근일 때 남은 근: 그 k 를 넣은 x 의 방정식을 다시 풀어 얻는다
      const other = (z: Sum, at: Q) => zerosOf(put(g, "k", z), "x").exact.filter((r) => !r.eq(at)).map(rat);
      return res(regionText(ps), [valFact(g, p, t), valFact(g, q, u)], [zp, zq], [zp, ...other(zp, p)], [zq, ...other(zq, q)]);
    },
  }),
  spec({
    key: "moving-point-between-roots-written",
    format: "서술형",
    difficulty: "심화하",
    title: "두 근 사이에 k 자신이 있을 조건을 세워 k의 범위 구하기",
    ability: "reasoning",
    plan: "견줄 수가 k이므로 f(k)<0 을 세우고, 그 조건 아래에서 판별식이 저절로 양수임을 밝힌 뒤 k에 대한 이차부등식을 푼다.",
    why: "계수에 든 k 와 견줄 수 k 를 함께 넣어 정리해야 하고, 판별식의 조건이 따로 필요 없는 까닭을 밝혀야 한다.",
    concepts: [1],
    pre: [GRAPH_X, ROOT_X, SOLVE_QUAD],
    prompt: "$x$에 대한 이차방정식 $@=0$의 두 근 사이에 $k$가 있도록 하는 실수 $k$의 값의 범위를 구하고, 그 과정을 서술하시오.",
    args: [
      [[2, 1, -2], [1, 4, -12]],
      [[2, 1, 1], [1, -4, -8]],
      [[-2, 1, -2], [1, 3, -6]],
      [[-2, 1, 0], [1, 3, 4]],
      [[2, 1, 2], [1, -2, -5]],
    ] as [B: Co, C: Co][],
    make(B0: Co, C0: Co) {
      const [A, B, C] = [P.num(1), coP(B0), coP(C0)];
      const K = P.v("k");
      const Fk = K.times(K).plus(B.times(K)).plus(C);
      need(Fk.deg("k") === 2, "f(k)가 이차식이 아닙니다.");
      const L = lineK(Fk, "<");
      const right = setT(L.set);
      const half = B.over(2);
      const quarter = half.times(half).minus(C);
      const h = half.tex.startsWith("-") ? half.times(-1).tex : half.tex;
      // 문자 하나는 괄호 없이 k^2 로 적는다.
      const qText = `\\dfrac{D}{4}=${/^[a-z]$/.test(h) ? `${h}^2` : `(${h})^2`}-(${C.tex})=${quarter.tex}`;
      return {
        branch: L.set.length === 1 ? "범위가 한 구간" : "범위가 두 구간",
        slots: [eqT(A, B, C)],
        answer: right,
        steps: [
          `${fDef(A, B, C)}라 하면 $y=f(x)$의 그래프는 아래로 볼록하다.`,
          [
            `두 근 사이에 $k$가 있으려면 그래프가 $x=k$에서 $x$축보다 아래쪽에 있어야 하므로 $f(k)<0$이다. $x$에 $k$를 넣으면 $f(k)=${Fk.tex}$이다.`,
            "$f(k)<0$의 조건을 세웠으나 $f(k)$를 $k$의 식으로 정리하지 못했다.",
            "두 근을 $\\alpha$, $\\beta$라 할 때 $(\\alpha-k)(\\beta-k)<0$을 근과 계수의 관계로 세워도 같은 식을 얻는다.",
            `$x^2$에 $k$를 넣은 $k^2$을 빠뜨려 $f(k)=${B.times(K).plus(C).tex}$로 놓았다.`,
          ],
          [
            `아래로 볼록한 그래프가 $x$축보다 아래쪽으로 내려가면 $x$축과 서로 다른 두 점에서 만나므로, 판별식 $${qText}$은 $f(k)<0$인 $k$에서 저절로 양수이다. 따라서 판별식의 조건은 따로 풀지 않아도 된다.`,
            "판별식을 구했으나 그것이 저절로 양수임을 밝히지 못했다.",
            `판별식이 양수인 범위 ${setT(solveK(quarter, ">"))}를 구해 답의 범위가 그 안에 들어감을 보여도 된다.`,
            `판별식이 양수인 범위 ${setT(solveK(quarter, ">"))}만 답으로 썼다.`,
          ],
          [
            `${L.text}이다.`,
            "이차부등식을 세웠으나 풀지 못했다.",
            `$k$에 대한 이차함수 $y=${Fk.tex}$의 그래프가 $k$축보다 아래쪽에 있는 범위를 읽어도 된다.`,
            `이차부등식을 거꾸로 풀어 ${setT(solveK(Fk, ">"))}로 구했다.`,
          ],
          `따라서 구하는 $k$의 값의 범위는 ${right}이다.`,
        ],
      };
    },
    check([f]) {
      const g = readEq(`${f}=0`);
      const ps = kPosAt(g, [E("k")], between(0), true);
      const [A, B, C] = tri(g);
      const fk = put(g, "x", E("k"));
      return res(
        regionText(ps),
        [eq("f(k)", fk)],
        [eq("\\dfrac{D}{4}", times(minusD(A, B, C), n(-1, 4)))],
        endsOf(ps).map(rat),
      );
    },
  }),
];
