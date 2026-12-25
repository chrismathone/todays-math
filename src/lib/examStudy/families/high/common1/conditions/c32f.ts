/**
 * HC10232 이차방정식의 실근의 위치 — 판단 둘을 잇는 심화 유형 (첫 독립 검토 2026-12-24 의 반영).
 *
 * 검토는 «이름보다 쉬운» 심화 유형 여덟을 판단 둘 이상이 이어지는 유형으로 바꾸라고 했다. 새 유형끼리,
 * 이 차시의 다른 유형 · HC10229 ~ HC10231 과 판단이 겹치지 않는 짜임만 넣었다(넷). 짜임을 찾지 못한 넷은 넣지 않았다.
 *  - 치환한 문자의 범위가 위치의 기준을 정한다(x^2+bx=t, t 의 최솟값) — HC10231 의 t=x^2 는 기준이 0 이다.
 *  - 근과 계수의 관계로 고른 k 의 후보를 근을 직접 구해 위치로 가린다.
 *  - «모든 실수 k 에 대하여» 두 근 사이에 a 가 있다 — f(a) 를 k 의 이차식으로 보아 그 판별식이 음수.
 *  - 위치의 조건으로 구한 k 의 범위를 두 근의 합이나 곱의 범위로 옮긴다(k 의 계수의 부호에 따라 방향이 바뀐다).
 * 심화상 둘(단답형 · 서술형)과 심화하 · 심화중의 나머지 둘은 겹치지 않는 짜임을 찾지 못해 넣지 않았다.
 */
import {
  E,
  minus,
  n,
  need,
  put,
  rat,
  res,
  scale,
  times,
  type Q,
  type Sum,
} from "../../check";
import { spec, type HighSpec } from "../../spec";
import {
  Qn,
  endsOf,
  integersIn,
  kPos,
  qNum,
  qTex,
  readEq,
  region,
  regionText,
  shapeOf,
  atK,
  tri,
  zerosOf,
  type Coefs,
  type Piece,
} from "./check";
import { P, coP, factorK, ft, kroots, texts, type Co } from "./kit";
import { andAll, eqT, intsIn, setT, solveK, type KSet } from "./c31kit";
import { allBind, intList } from "./c31a";
import {
  DISC,
  DOUBLE,
  GRAPH_X,
  QUARTIC,
  ROOT_X,
  SOLVE_QUAD,
  axisCond,
  discCond,
  fDef,
  polyK,
  spreadWrong,
  valCond,
  type K2,
} from "./c32kit";
import { axisZeros, bothSide, minusD, numQ, three, valZeros } from "./c32a";

const VIETA = "h1-02-09-c1";
const word = (s: number) => (s > 0 ? "크" : "작으");
const side = (s: number) => (s > 0 ? "오른쪽" : "왼쪽");
/** x-r 의 글 */
const lin = (r: number) =>
  r === 0 ? "x" : r > 0 ? `x-${ft(r)}` : `x+${ft(-r)}`;
/** 이차방정식 x^2+bx+c=0 의 근(정수) — 저작 쪽 */
function intRoots(b: number, c: number): number[] {
  const d = b * b - 4 * c;
  const s = Math.round(Math.sqrt(Math.max(d, 0)));
  need(
    d > 0 && s * s === d && (s + b) % 2 === 0,
    "두 근이 서로 다른 정수가 아닙니다.",
  );
  return [(-b - s) / 2, (-b + s) / 2];
}
/** 오답 범위: 끝이 무리수이면 빼 둔다 */
const tryK = (f: () => KSet): KSet => {
  try {
    return f();
  } catch {
    return [];
  }
};
/** x^2+bx 의 글과 그 최솟값 */
const innerOf = (b: number) => ({
  text: `x^2${b > 0 ? "+" : "-"}${Math.abs(b) === 1 ? "" : ft(Math.abs(b))}x`,
  m: -(b * b) / 4,
  h: -b / 2,
});

/* 검산 쪽 */
/** 인쇄된 사차방정식에서 (x^2+bx) 를 찾아 b 와 t 의 이차식을 돌려준다 */
export function readShift(f: string): { b: Q; g: Sum } {
  const m = f.match(/\(x\^2([+-]\d*)x\)/);
  need(!!m, "치환할 식을 찾지 못했습니다.");
  const b = m![1] === "+" ? Qn(1) : m![1] === "-" ? Qn(-1) : Qn(Number(m![1]));
  return { b, g: readEq(`${f.split(m![0]).join("(x)")}=0`) };
}
/** 범위를 k 의 일차식 c(k) 로 옮긴 범위 */
function image(ps: readonly Piece[], c: Sum): Piece[] {
  const c0 = atK(c, Qn(0));
  const c1 = atK(c, Qn(1)).sub(c0);
  need(!c1.eq(Qn(0)), "곱이 k 에 따라 변하지 않습니다.");
  const at = (v: Q | null) => (v ? c1.mul(v).add(c0) : null);
  return ps.map((p) =>
    c1.cmp(Qn(0)) > 0
      ? { lo: at(p.lo), hi: at(p.hi), loIn: p.loIn, hiIn: p.hiIn }
      : { lo: at(p.hi), hi: at(p.lo), loIn: p.hiIn, hiIn: p.loIn },
  );
}
const AB = "\\alpha\\beta";
/**
 * 두 근이 모두 p 보다 크게(s>0) · 작게(s<0) 할 조건 가운데 x^2+bx+c 에서 어긋나는 것 — 함숫값 f(p)>0 과 축의 위치.
 * 판별식은 따지지 않는다(이 유형의 후보는 모두 서로 다른 두 실근을 가진다). 시험이 글과 수를 다시 계산해 견준다.
 */
export function missOf(s: 1 | -1, p: number, b: number, c: number) {
  const v = p * p + b * p + c;
  const ax = -b / 2;
  const value = v <= 0;
  const axis = s > 0 ? ax <= p : ax >= p;
  need(value || axis, "어긋나는 조건이 없습니다.");
  const V = `$f(${ft(p)})=${ft(v)}$이 양수가 아니`;
  const X = `축 $x=${ft(ax)}$이 직선 $x=${ft(p)}$보다 ${side(s)}에 있지 않`;
  return {
    value,
    axis,
    v,
    ax,
    text:
      value && axis ? `${V}고 ${X}으므로` : value ? `${V}므로` : `${X}으므로`,
  };
}

export const c32f: readonly HighSpec[] = [
  spec({
    key: "quartic-shift-four-roots-integer-count",
    format: "단답형",
    difficulty: "심화하",
    title:
      "x^2+bx를 한 문자로 놓은 사차방정식이 서로 다른 네 실근을 갖도록 하는 정수 k의 개수",
    ability: "calculation",
    plan: "x^2+bx=t로 놓아 t의 범위를 먼저 밝히고, t에 대한 이차방정식의 두 근이 모두 t의 최솟값보다 클 조건(판별식 · 축 · 함숫값)을 세워 정수 k를 센다.",
    why: "치환한 문자의 범위에서 위치의 기준이 되는 수를 찾아야 하고, 그 수가 근이면 실근이 넷이 되지 않음을 가려야 한다.",
    concepts: [2],
    pre: [QUARTIC, DISC, GRAPH_X, SOLVE_QUAD],
    prompt:
      "$x$에 대한 사차방정식 $@=0$이 서로 다른 네 실근을 갖도록 하는 정수 $k$의 개수를 구하시오.",
    // 겹침 열쇠는 t 의 평행이동 · 배율과 k 의 일차 치환으로 같아지는 것을 같은 문항으로 본다 — x^2-4x 와 x^2-2x 도 배율로 맞댄다.
    // 두 번째 독립 검토(2026-12-25): 0 · 2 · 3 · 4번이 HC10231 의 t=x^2 사차방정식과 같은 문항이었다(t 를 옮기면 기준이 0).
    // 이 짜임의 불변량은 «판별식의 두 근을, 축이 기준과 같아지는 k 에서 잰 비»다 — 네 문항을 HC10231 의 다섯 · 1번 · 서로와
    // 다른 비(7/3 · 7/6 · 4 · 7/5)로 바꿨다. 1번(비 5/3)은 그대로다.
    args: [
      [-4, [1, -1, -4], [1, -8, 4]],
      [-4, [1, -1, -4], [1, -5, -29]],
      [-2, [1, -6, -10], [1, -9, 25]],
      [-2, [1, -1, -10], [1, -10, 25]],
      [-2, [1, -5, -3], [1, -10, 26]],
    ] as [b: number, B: Co, C: Co][],
    make(b: number, B0: Co, C0: Co) {
      const [A, B, C] = [P.num(1), coP(B0), coP(C0)];
      const { text: inner, m, h } = innerOf(b);
      need(Number.isInteger(h), "꼭짓점이 정수가 아닙니다.");
      const D = discCond(A, B, C, ">");
      const X = axisCond(1, B, m, ">");
      const F = valCond(A, B, C, m, ">", "g");
      const ans = andAll(D.set, X.set, F.set);
      allBind([D.set, X.set, F.set], ans);
      const ks = intsIn(ans);
      need(ks.length >= 2, "정수가 너무 적습니다.");
      const tEq = eqT(A, B, C).replace(/x/g, "t");
      const sq = `(${lin(h)})^2-${ft(-m)}`;
      return {
        branch: m === -1 ? "t의 최솟값이 -1" : "t의 최솟값이 -1이 아님",
        slots: [eqT(A, B, C).replace(/x/g, `(${inner})`)],
        answer: `$${ks.length}$`,
        steps: [
          `$${inner}=t$로 놓으면 $t=${sq}$이므로 $t\\ge ${ft(m)}$이다. $t>${ft(m)}$인 $t$ 하나에는 서로 다른 실수 $x$가 두 개, $t=${ft(m)}$에는 $x=${ft(h)}$ 하나만 대응한다.`,
          `따라서 주어진 방정식이 서로 다른 네 실근을 가지려면 $t$에 대한 이차방정식 $${tEq}=0$이 $${ft(m)}$보다 큰 서로 다른 두 실근을 가져야 한다. $g(t)=${tEq}$라 하면 $y=g(t)$의 그래프는 아래로 볼록하므로 판별식 $D>0$이고, 축이 직선 $t=${ft(m)}$보다 오른쪽에 있고, $g(${ft(m)})>0$이어야 한다.`,
          `${D.text}이다. 판별식이 $0$이면 $t$의 값이 하나뿐이라 실근이 둘 이하이므로 등호는 넣지 않는다.`,
          `${X.text.replace("$x=", "$t=")}이고, ${F.text}이다. $g(${ft(m)})=0$이면 $t=${ft(m)}$이 근이 되어 실근이 셋 이하이므로 등호는 넣지 않는다.`,
          `세 범위의 공통부분은 ${setT(ans)}이므로 정수 $k$는 ${intList(ks)}이다.`,
        ],
      };
    },
    check([f]) {
      const { b, g } = readShift(f);
      const m = b.mul(b).div(Qn(-4));
      const ps = kPos(g, [m], bothSide(0, 1, true), true);
      return res(n(integersIn(ps).length), endsOf(ps).map(rat));
    },
  }),
  spec({
    key: "vieta-value-then-position-written",
    format: "서술형",
    difficulty: "심화하",
    title:
      "근과 계수의 관계로 구한 k의 값 가운데 두 근의 위치에 맞는 것 고르기",
    ability: "reasoning",
    plan: "두 근의 제곱의 합을 근과 계수의 관계로 k의 식으로 나타내어 k의 후보를 구하고, 후보마다 두 근을 직접 구해 주어진 수와 견준다.",
    why: "제곱의 합의 조건만으로는 k가 둘이고, 두 값 모두 실근을 가지므로 판별식이 아니라 근의 위치로 하나를 가려야 한다.",
    concepts: [2],
    pre: [VIETA, SOLVE_QUAD],
    prompt: [
      "$x$에 대한 이차방정식 $@=0$의 두 근 $\\alpha$, $\\beta$가 모두 $@$보다 크고 $\\alpha^2+\\beta^2=@$일 때, 실수 $k$의 값을 구하고, 그 과정을 서술하시오.",
      "$x$에 대한 이차방정식 $@=0$의 두 근 $\\alpha$, $\\beta$가 모두 $@$보다 작고 $\\alpha^2+\\beta^2=@$일 때, 실수 $k$의 값을 구하고, 그 과정을 서술하시오.",
    ],
    // 두 번째 독립 검토(2026-12-25): 1번은 3번과 x→-x, k→-k-3 으로 같은 문항이었다 — 1번을 바꿨다(두 근이 모두 p 보다 큰 쪽은 그대로).
    args: [
      [1, -3, [1, -2, -3], [1, 4, 2], 13],
      [1, 2, [1, -1, -4], [1, 3, 3], 25],
      [-1, -3, [1, -1, 2], [1, -4, -8], 41],
      [-1, -2, [1, -3, -2], [1, -3, 3], 25],
      [-1, -3, [1, 2, -5], [1, 2, 12], 65],
    ] as [s: 1 | -1, p: number, B: Co, C: Co, c: number][],
    make(s: 1 | -1, p: number, B0: Co, C0: Co, c: number) {
      const [A, B, C] = [P.num(1), coP(B0), coP(C0)];
      need(
        B.deg("k") === 1 &&
          C.deg("k") === 1 &&
          !B.at("k", 0).zero &&
          !C.at("k", 0).zero,
        "계수가 일차식의 두 항이 아닙니다.",
      );
      const sq = B.times(B).minus(C.times(2));
      const V = sq.minus(c);
      const ks = kroots(V).sort((x, y) => x - y);
      need(
        ks.length === 2 && ks.every(Number.isInteger) && ks[0] !== ks[1],
        "k의 후보가 서로 다른 정수 둘이 아닙니다.",
      );
      const at = ks.map((k) => {
        const [b, cc] = [B.put("k", k).n, C.put("k", k).n];
        const rs = intRoots(b, cc);
        return {
          k,
          b,
          c: cc,
          rs,
          ok: rs.every((r) => (s > 0 ? r > p : r < p)),
        };
      });
      const good = at.filter((x) => x.ok);
      need(good.length === 1, "위치에 맞는 k가 하나가 아닙니다.");
      const [g, w] = [good[0], at.find((x) => !x.ok)!];
      // 근 하나가 0 이면 x(x-r) 로 적는다
      const fac = ([r, t]: number[]) =>
        r === 0
          ? `x(${lin(t)})`
          : t === 0
            ? `x(${lin(r)})`
            : `(${lin(r)})(${lin(t)})`;
      const eqOf = (x: (typeof at)[number]) =>
        `$${eqT(A, P.num(x.b), P.num(x.c))}=0$, 곧 $${fac(x.rs)}=0$`;
      const S = B.times(-1);
      const roots = (x: (typeof at)[number]) =>
        `두 근은 $x=${ft(x.rs[0])}$, $x=${ft(x.rs[1])}$`;
      // 버린 k 에서 실제로 어긋나는 조건만 적는다(두 번째 독립 검토: 71 ~ 75 의 허용 풀이가 어긋나지 않는 조건까지 들었다).
      const off = missOf(s, p, w.b, w.c);
      // 바른 k 쪽의 흔한 잘못: 인수분해한 식의 두 근을 부호를 바꾸어 읽으면 바른 k 를 뺀다 — 그렇게 되는 수만 쓴다.
      const flip = g.rs.map((r) => -r).sort((x, y) => x - y);
      need(
        !flip.every((r) => (s > 0 ? r > p : r < p)),
        "부호를 바꾸어 읽어도 바른 k 가 남습니다.",
      );
      return {
        branch: s > 0 ? "두 근이 모두 p보다 큼" : "두 근이 모두 p보다 작음",
        form: s > 0 ? 0 : 1,
        slots: [eqT(A, B, C), p, c],
        answer: `$k=${ft(g.k)}$`,
        steps: [
          `근과 계수의 관계에서 $\\alpha+\\beta=${S.tex}$, $\\alpha\\beta=${C.tex}$이다.`,
          [
            `$\\alpha^2+\\beta^2=(\\alpha+\\beta)^2-2\\alpha\\beta=(${S.tex})^2-2(${C.tex})=${sq.tex}$이므로 $${sq.tex}=${ft(c)}$, 곧 $${factorK(V)}=0$에서 $k=${ft(ks[0])}$ 또는 $k=${ft(ks[1])}$이다.`,
            "근과 계수의 관계로 제곱의 합을 $k$의 식으로 나타냈으나 $k$의 값을 구하지 못했다.",
            "두 근을 근의 공식으로 나타내어 제곱의 합을 계산해도 같은 $k$의 방정식을 얻는다.",
            "$\\alpha^2+\\beta^2=(\\alpha+\\beta)^2+2\\alpha\\beta$로 잘못 바꾸어 $k$의 값을 구했다.",
          ],
          [
            `$k=${ft(g.k)}$이면 방정식은 ${eqOf(g)}이므로 ${roots(g)}이고, 모두 $${ft(p)}$보다 ${s > 0 ? "크다" : "작다"}.`,
            `$k=${ft(g.k)}$을 넣은 방정식을 세웠으나 두 근을 $${ft(p)}$와 견주지 않았다.`,
            `두 근이 모두 $${ft(p)}$보다 ${word(s)}려면 판별식 · 축 · $x=${ft(p)}$에서의 함숫값의 조건을 세워 $k$의 범위를 먼저 구하고, 그 안에 드는 후보를 골라도 된다.`,
            `$${fac(g.rs)}=0$의 두 근을 부호를 바꾸어 $x=${ft(flip[0])}$, $x=${ft(flip[1])}$로 읽고 $k=${ft(g.k)}$도 뺐다.`,
          ],
          [
            `$k=${ft(w.k)}$이면 방정식은 ${eqOf(w)}이므로 ${roots(w)}이고, ${s > 0 ? `작은 근이 $${ft(p)}$보다 크지 않다` : `큰 근이 $${ft(p)}$보다 작지 않다`}. 이 값도 서로 다른 두 실근을 가지므로 판별식으로는 가려지지 않고, 근의 위치로 뺀다.`,
            `$k=${ft(w.k)}$을 넣은 방정식을 세웠으나 근의 위치로 빼는 까닭을 밝히지 못했다.`,
            `$k=${ft(w.k)}$일 때 $f(x)=${eqT(A, P.num(w.b), P.num(w.c))}$라 하면 ${off.text} $k=${ft(w.k)}$이 조건에 맞지 않음을 보여도 된다.`,
            `실근을 가지는지만 보아 $k=${ft(w.k)}$도 답에 넣었다. 두 값을 모두 답한 실수는 이 기준에서만 깎는다.`,
          ],
          `따라서 구하는 $k$의 값은 $${ft(g.k)}$이다.`,
        ],
      };
    },
    check([f, t, u], form) {
      const g = readEq(`${f}=0`);
      const [p, c] = [numQ(t), numQ(u)];
      const [A, B, C] = tri(g);
      need(
        atK(A, Qn(0)).eq(Qn(1)) && atK(A, Qn(1)).eq(Qn(1)),
        "이차항의 계수가 1이 아닙니다.",
      );
      const V = minus(minus(times(B, B), scale(C, 2)), rat(c));
      const cand = zerosOf(V).exact;
      const rows = cand.map((v) => {
        const [b, cc] = [qNum(atK(B, v)), qNum(atK(C, v))];
        const d = Math.sqrt(b * b - 4 * cc);
        const rs = [(-b - d) / 2, (-b + d) / 2];
        need(
          rs.every((r) => Number.isInteger(r)),
          "근이 정수가 아닙니다.",
        );
        const pn = qNum(p);
        return {
          v,
          rs,
          ok: d > 0 && rs.every((r) => (form ? r < pn : r > pn)),
        };
      });
      const good = rows.filter((r) => r.ok);
      need(good.length === 1, "조건에 맞는 k가 하나가 아닙니다.");
      const bad = rows.filter((r) => !r.ok).flatMap((r) => r.rs);
      return res(
        `$k=${qTex(good[0].v)}$`,
        cand.map(rat),
        good[0].rs.map((r) => n(r)),
        bad.map((r) => n(r)),
      );
    },
  }),
  spec({
    key: "all-k-between-a-range",
    format: "객관식",
    difficulty: "심화중",
    title: "모든 실수 k에 대하여 두 근 사이에 a가 있도록 하는 a의 범위",
    ability: "reasoning",
    plan: "두 근 사이에 a가 있을 조건 f(a)<0을 세우고, f(a)를 k에 대한 이차식으로 보아 모든 k에서 음수일 조건(판별식이 음수)으로 a의 범위를 구한다.",
    why: "위치의 조건을 세운 뒤 문자를 바꾸어 «모든 실수 k»의 조건으로 옮겨야 하고, 그 판별식은 a의 이차부등식이 된다.",
    concepts: [1],
    pre: [GRAPH_X, ROOT_X, DISC, SOLVE_QUAD],
    prompt:
      "모든 실수 $k$에 대하여 $x$에 대한 이차방정식 $@=0$의 두 근 사이에 실수 $a$가 있도록 하는 $a$의 값의 범위는?",
    // 두 번째 독립 검토(2026-12-25): 2번은 0번과 x→(4x+9)/3, k→4k/3 에 양변 16/9 배로 같은 문항이었다 — 2번을 바꿨다.
    args: [
      [
        [1, -4, -10],
        [-2, -4, -11],
      ],
      [
        [1, -4, -6],
        [-1, -8, -16],
      ],
      [
        [1, -2, -2],
        [-2, 8, -8],
      ],
      [
        [1, -2, -8],
        [-1, -4, -20],
      ],
      [
        [1, -1, -7],
        [-2, 8, -8],
      ],
    ] as [B: Co, C: K2][],
    make(B0: Co, C2: K2) {
      // f(a) 의 k^2 의 계수 -e (e 는 1 또는 2)
      const e = -C2[0];
      need(e === 1 || e === 2, "상수항의 k^2 의 계수가 -1, -2가 아닙니다.");
      const [A, B, C] = [P.num(1), coP(B0), polyK(C2)];
      const a = P.v("a");
      const Fa = a.times(a).plus(B.times(a)).plus(C);
      const [c1, c0] = [Fa.at("k", 1), Fa.at("k", 0)];
      /** f(a) 의 k 에 대한 판별식 (k^2 의 계수 -e) */
      const dk = (F: P, four = 4 * e) =>
        F.at("k", 1).times(F.at("k", 1)).plus(F.at("k", 0).times(four));
      const Dk = dk(Fa);
      const fourText = e === 1 ? "4" : `4\\times ${e}`;
      const set = solveK(Dk, "<", "a");
      need(
        set.length === 1 &&
          Number.isFinite(set[0][0]) &&
          Number.isFinite(set[0][2]),
        "a의 범위가 유계인 구간 하나가 아닙니다.",
      );
      const right = setT(set, "a");
      const at0 = Fa.put("k", 0);
      return {
        branch: e === 1 ? "f(a)의 k^2의 계수가 -1" : "f(a)의 k^2의 계수가 -2",
        slots: [eqT(A, B, C)],
        answer: right,
        steps: [
          `${fDef(A, B, C)}라 하면 $y=f(x)$의 그래프는 아래로 볼록하므로, 두 근 사이에 $a$가 있으려면 $f(a)<0$이어야 한다. 이때 그래프가 $x$축보다 아래쪽으로 내려가므로 서로 다른 두 실근을 가지고, 판별식의 조건은 따로 세우지 않아도 된다.`,
          `$f(a)=${Fa.print(["k"])}$를 $k$에 대한 이차식으로 보면 $k^2$의 계수가 음수이므로, 모든 실수 $k$에 대하여 $f(a)<0$이려면 $k$에 대한 이차방정식 $f(a)=0$의 판별식이 음수이어야 한다.`,
          `그 판별식은 $(${c1.tex})^2+${fourText}(${c0.tex})=${Dk.tex}$이므로 $${Dk.tex}<0$, 곧 $${factorK(Dk, "a")}<0$에서 ${right}이다.`,
        ],
        wrong: texts(
          right,
          spreadWrong(
            set,
            [
              [
                tryK(() => solveK(Dk, "<=", "a")),
                "판별식이 $0$인 경우까지 넣어 어떤 $k$에서 한 근이 $a$인 경우도 넣었다.",
              ],
              [
                tryK(() => solveK(at0, "<", "a")),
                "$k=0$일 때만 따져 $f(a)<0$을 풀었다.",
              ],
              [
                tryK(() => solveK(dk(Fa, e), "<", "a")),
                "$k$에 대한 판별식에서 $4$를 빠뜨렸다.",
              ],
              [
                tryK(() => solveK(dk(Fa, -4 * e), "<", "a")),
                `$k$에 대한 판별식을 $(${c1.tex})^2-${fourText}(${c0.tex})$로 계산했다.`,
              ],
              [
                tryK(() => solveK(Dk, ">", "a")),
                "$k$에 대한 판별식이 양수일 조건을 세웠다.",
              ],
              [
                tryK(() => solveK(c0, "<", "a")),
                "$f(a)$에서 $k$가 든 항을 빼고 상수항만 음수일 조건을 세웠다.",
              ],
              [
                tryK(() => solveK(dk(a.times(a).plus(C)), "<", "a")),
                "$f(a)$를 구할 때 일차항 $(" + B.tex + ")a$를 빠뜨렸다.",
              ],
              [
                tryK(() =>
                  solveK(dk(a.times(a).minus(B.times(a)).plus(C)), "<", "a"),
                ),
                "$f(a)$를 구할 때 일차항의 부호를 바꾸어 넣었다.",
              ],
              [
                tryK(() =>
                  solveK(
                    dk(a.times(a).plus(B.times(a)).plus(C).minus(a.times(a))),
                    "<",
                    "a",
                  ),
                ),
                "$f(a)$를 구할 때 $a^2$을 빠뜨렸다.",
              ],
            ],
            "a",
          ),
        ),
      };
    },
    check([f]) {
      const g = readEq(`${f}=0`);
      const [c2, c1, c0] = tri(put(g, "x", E("a")), "k");
      const disc = minus(times(c1, c1), times(scale(c2, 4), c0));
      const ps = region(
        (v) =>
          shapeOf(
            [atK(c2, v, "a"), atK(c1, v, "a"), atK(c0, v, "a")] as Coefs,
            "<",
          ) === "all",
        [disc, c2],
        "a",
      );
      return res(regionText(ps, "a"), zerosOf(disc, "a").exact.map(rat));
    },
  }),
  spec({
    key: "both-side-sum-product-range-written",
    format: "서술형",
    difficulty: "심화중",
    title: "두 근이 모두 주어진 수보다 클 때 두 근의 합 또는 곱의 범위",
    ability: "reasoning",
    plan: "판별식 · 축 · 함숫값의 조건으로 k의 범위를 구한 뒤, 근과 계수의 관계로 두 근의 합이나 곱을 k의 일차식으로 나타내어 그 범위로 옮긴다.",
    why: "위치의 조건으로 구한 범위를 다른 값의 범위로 옮길 때 k의 계수의 부호에 따라 부등호의 방향과 끝의 등호가 바뀐다.",
    concepts: [2],
    pre: [DISC, GRAPH_X, VIETA, SOLVE_QUAD],
    prompt: [
      `$x$에 대한 이차방정식 $@=0$의 두 근 $\\alpha$, $\\beta$가 모두 $@$보다 크도록 실수 $k$의 값이 변할 때, $\\alpha\\beta$의 값의 범위를 구하고, 그 과정을 서술하시오. ${DOUBLE}`,
      `$x$에 대한 이차방정식 $@=0$의 두 근 $\\alpha$, $\\beta$가 모두 $@$보다 크도록 실수 $k$의 값이 변할 때, $\\alpha+\\beta$의 값의 범위를 구하고, 그 과정을 서술하시오. ${DOUBLE}`,
    ],
    // 독립 검토(2026-12-24): 일차식 계수의 «모두 p 보다 크다»는 비 하나로 문항이 정해져, 판별식 · 축 · 함숫값이 모두 범위를
    // 좁히고 판별식의 등호가 끝에 닿는 수 가운데 HC10229 · HC10231 과 겹치지 않는 것은 다섯 갈래뿐이었다(모두 «크다»).
    // 겹침 열쇠는 묻는 값(합 · 곱)을 보지 않으므로 갈래마다 한 문항이다.
    args: [
      [-1, [1, -1, -8], [1, -4, 16], 1],
      [1, [1, -1, -8], [1, -4, 16], 0],
      [1, [1, -1, -6], [1, -4, -4], 1],
      [2, [1, -2, -6], [1, -3, 9], 0],
      [2, [1, -1, -8], [1, -4, 1], 1],
    ] as [p: number, B: Co, C: Co, w: 0 | 1][],
    make(p: number, B0: Co, C0: Co, w: 0 | 1) {
      const s = 1;
      const [B, C] = [coP(B0), coP(C0)];
      const { A, D, X, F, ans } = three(B, C, p, s);
      allBind([D.set, X.set, F.set], ans);
      need(
        ans.length === 1 &&
          Number.isFinite(ans[0][0]) &&
          Number.isFinite(ans[0][2]),
        "k의 범위가 유계인 구간 하나가 아닙니다.",
      );
      // 묻는 값: 곱(w=0) αβ=C, 합(w=1) α+β=-B
      const V = w ? B.times(-1) : C;
      const name = w ? "\\alpha+\\beta" : AB;
      const what = w ? "합" : "곱";
      const [c1, c0] = [V.at("k", 1).n, V.at("k", 0).n];
      need(c1 !== 0, `두 근의 ${what}이 k에 따라 변하지 않습니다.`);
      const [lo, loIn, hi, hiIn] = ans[0];
      const img: KSet =
        c1 > 0
          ? [[c1 * lo + c0, loIn, c1 * hi + c0, hiIn]]
          : [[c1 * hi + c0, hiIn, c1 * lo + c0, loIn]];
      const right = setT(img, name);
      return {
        branch:
          c1 > 0
            ? "묻는 값이 k와 같은 방향으로 변함"
            : "묻는 값이 k와 반대 방향으로 변함",
        form: w,
        slots: [eqT(A, B, C), p],
        answer: right,
        steps: [
          // 지면: 기준의 글은 풀이와 채점 기준에 두 번 실리므로, 조건을 세우는 까닭은 이 첫 줄에 한 번 적는다.
          `${fDef(A, B, C)}라 하면 $y=f(x)$의 그래프는 아래로 볼록하고, 두 근이 모두 $${ft(p)}$보다 ${word(s)}려면 $x$축과 만나는 점이 모두 직선 $x=${ft(p)}$보다 ${side(s)}에 있어야 한다.`,
          `곧 중근도 두 근으로 보아 판별식 $D\\ge 0$, 축이 직선 $x=${ft(p)}$보다 ${side(s)}, $f(${ft(p)})>0$이어야 한다.`,
          [
            `${D.text}이다.`,
            "판별식의 조건은 세웠으나 범위를 구하지 못했다.",
            "근의 공식으로 세워도 된다.",
            `중근을 빼고 $D>0$으로 놓아 ${setT(solveK(D.d.poly, ">"))}로 구했다.`,
          ],
          // 지면: 채점 기준 한 줄마다 정해진 글이 붙어 기준이 다섯이면 별책 풀이 한 항목이 한 쪽을 넘는다 — 축과 함숫값을 한 기준으로.
          [
            `${X.text}이고, ${F.text}이다.`,
            "축의 위치와 함숫값의 조건 가운데 하나만 바르게 세웠다.",
            // 두 번째 독립 검토(2026-12-25): 근의 공식으로 세운 풀이(기준 1 의 허용 풀이)가 이 기준에서도 점수를 받게 한다 —
            // 작은 근 (-B-√D)/2 > p 는 -B-2p>√D, 곧 축 > p 와 (B+2p)^2>D(f(p)>0) 이므로 같은 범위가 나온다(시험이 잰다).
            `$\\dfrac{\\alpha+\\beta}{2}${s > 0 ? ">" : "<"}${ft(p)}$, $(\\alpha${p < 0 ? "+" : "-"}${ft(Math.abs(p))})(\\beta${p < 0 ? "+" : "-"}${ft(Math.abs(p))})>0$으로 세우거나, 작은 근을 직접 구해 부등식을 풀어 같은 범위를 얻어도 된다.`,
            `$f(${ft(p)})\\ge 0$으로 놓아 한 근이 $${ft(p)}$인 경우까지 넣었다.`,
          ],
          // 지면: «공통부분은 …»과 «따라서 …»를 이 기준 하나에 담았다.
          [
            `세 범위의 공통부분은 ${setT(ans)}이다. 근과 계수의 관계에서 $${name}=${V.tex}$이고 ${c1 > 0 ? `$k$가 커지면 $${name}$도 커지므로` : `$k$가 커지면 $${name}$는 작아지므로`} 구하는 범위는 ${right}이다.`,
            `$${name}$를 $k$의 식으로 나타냈으나 범위로 옮기지 못했다.`,
            `양 끝의 $k$를 넣은 값을 견주어도 된다.`,
            c1 > 0
              ? `$k$의 범위를 그대로 $${name}$의 범위로 적었다.`
              : "$k$의 계수가 음수인데 부등호의 방향을 바꾸지 않았다.",
          ],
        ],
      };
    },
    check([f, t], form) {
      const g = readEq(`${f}=0`);
      const p = numQ(t);
      const ps = kPos(g, [p], bothSide(0, 1), true);
      const [A, B, C] = tri(g);
      const sum = form === 1;
      const img = image(ps, sum ? scale(B, -1) : C);
      return res(
        regionText(img, sum ? "\\alpha+\\beta" : AB),
        zerosOf(minusD(A, B, C)).exact.map(rat),
        [...axisZeros(A, B, p), ...valZeros(g, p)],
        endsOf(img).map(rat),
      );
    },
  }),
];
