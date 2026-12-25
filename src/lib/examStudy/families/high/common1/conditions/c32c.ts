/**
 * HC10232 이차방정식의 실근의 위치 — 심화하.
 *
 * 한 근만 두 수 사이(끝의 수가 근이 되는 k 를 따로 살핀다) · 이차항의 계수가 문자일 때 두 근 사이의 수.
 * (판단 둘을 잇는 심화하 유형은 `c32f.ts` 에 있다.)
 */
import { need, res } from "../../check";
import { spec, type HighSpec } from "../../spec";
import { kPos, lohi, readEq, regionText, type RootPos } from "./check";
import { P, coP, ft, prodT, texts, type Co } from "./kit";
import { and, eqT, or, point, setT, solveK } from "./c31kit";
import {
  GRAPH_X,
  ROOT_X,
  SOLVE_QUAD,
  fDef,
  spreadWrong,
  valAt,
} from "./c32kit";
import { between, numQ, valZeros } from "./c32a";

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
const atKey = (A: P, B: P, C: P, v: number) =>
  eqT(A.put("k", v), B.put("k", v), C.put("k", v));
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
    prompt:
      "$x$에 대한 이차방정식 $@=0$의 서로 다른 두 실근 가운데 하나만 $@$와 $@$ 사이에 있도록 하는 실수 $k$의 값의 범위는?",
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
        branch:
          o.keep === o.kp
            ? "작은 수가 근일 때를 넣음"
            : "큰 수가 근일 때를 넣음",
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
              and(
                o.ans,
                and(
                  solveK(B.times(-1).minus(2 * p), ">"),
                  solveK(B.times(-1).minus(2 * q), "<"),
                ),
              ),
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
            [
              or(o.open, point(o.drop)),
              "끝의 수가 근일 때 남은 근의 위치를 거꾸로 판단해 다른 끝을 넣었다.",
            ],
            [
              solveK(o.prod, ">"),
              "두 수에서의 함숫값의 부호가 같아야 한다고 보았다.",
            ],
            [
              or(solveK(o.prod, ">"), point(o.keep)),
              "부호가 같아야 한다고 보고 끝의 값 하나를 더했다.",
            ],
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
    title:
      "이차항의 계수가 문자일 때 두 근 사이에 주어진 수가 있도록 하는 k의 범위",
    ability: "reasoning",
    plan: "그래프가 아래로 볼록인 경우와 위로 볼록인 경우를 함께 묶어, 이차항의 계수와 x=p에서의 함숫값의 부호가 다를 조건을 세운다.",
    why: "이차항의 계수의 부호에 따라 함숫값의 조건이 바뀌므로 두 경우를 함께 따져야 한다.",
    concepts: [1],
    pre: [GRAPH_X, ROOT_X, SOLVE_QUAD],
    prompt:
      "$x$에 대한 이차방정식 $@=0$의 두 근을 $\\alpha$, $\\beta$라 할 때, $\\alpha<@<\\beta$를 만족시키는 실수 $k$의 값의 범위는?",
    // 두 번째 독립 검토(2026-12-25): 3번은 이차항의 계수가 음수인 경우에 답이 없어, 그 경우를 빠뜨려도 정답이 나왔다 —
    // 두 경우 모두에서 답이 나오는 수로 바꿨다. 이차항의 계수가 양수인 경우만 보면 답이 달라야 한다(시험이 지킨다).
    args: [
      [-3, -2, [2, 1, -2], [1, -1, -4]],
      [1, -2, [2, 1, -2], [1, -1, -4]],
      [2, -2, [2, 1, -2], [1, -1, -3]],
      [-3, 1, [-1, 1, -2], [1, -1, 6]],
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
        // 독립 검토(2026-12-24): 끝값 두 개만 넣어 보아 정답이 정해지지 않도록, 한 끝만 넣은 범위도 오답으로 둔다.
        wrong: texts(
          right,
          spreadWrong(ans, [
            [
              or(ans, point(-F.poly.at("k", 0).n / F.poly.at("k", 1).n)),
              `$f(${p})=0$인 $k$에서도 $${p}$가 두 근 사이에 있다고 보아 그 값을 넣었다.`,
            ],
            [
              or(ans, point(-a)),
              `이차항의 계수가 $0$이 되는 $k=${-a}$도 넣었다.`,
            ],
            [
              solveK(F.poly, "<"),
              `이차항의 계수의 부호를 따지지 않고 $f(${p})<0$만 풀었다.`,
            ],
            [
              and(up, solveK(F.poly, "<")),
              "이차항의 계수가 음수인 경우를 빠뜨렸다.",
            ],
            [
              and(down, solveK(F.poly, ">")),
              "이차항의 계수가 양수인 경우를 빠뜨렸다.",
            ],
            [
              solveK(prod, ">"),
              `이차항의 계수와 $f(${p})$의 부호가 같아야 한다고 보았다.`,
            ],
            [
              solveK(prod, "<="),
              `$(${A.tex})f(${p})\\le 0$으로 놓아 $f(${p})=0$인 $k$와 이차방정식이 되지 않는 $k=${-a}$까지 넣었다.`,
            ],
            [
              solveK(F.poly, ">"),
              `이차항의 계수의 부호를 따지지 않고 $f(${p})>0$만 풀었다.`,
            ],
            [
              and(up, solveK(F.poly, ">")),
              `이차항의 계수가 양수일 때 $f(${p})>0$이어야 한다고 거꾸로 세웠다.`,
            ],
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
  // 독립 검토(2026-12-24): 심화하의 넷(moving-point-between-roots-integer-count · both-greater-quadratic-value-integer-count ·
  // exactly-one-in-interval-written · moving-point-between-roots-written)은 이름보다 쉬워 뺐다. 판단 둘을 잇는 새 유형은 `c32f.ts` 에.
];
