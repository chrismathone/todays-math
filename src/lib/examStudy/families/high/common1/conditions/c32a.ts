/**
 * HC10232 이차방정식의 실근의 위치 — 기본.
 *
 * 두 근 사이에 수 p 가 있을 조건(f(p) 의 부호 하나)과 두 근이 모두 p 보다 크거나 작을 조건(판별식 · 축 · f(p))을 다룬다.
 * 그래프 y=f(x) 로 조건을 세우고, p 는 0 이 아니다(0 과 견주는 것은 HC10231 의 길로도 풀린다).
 */
import {
  E,
  eq,
  minus,
  n,
  need,
  put,
  rat,
  res,
  scale,
  times,
  val,
  type Q,
  type Sum,
} from "../../check";
import { spec, type HighSpec } from "../../spec";
import {
  endsOf,
  integersIn,
  kPos,
  lohi,
  readEq,
  regionText,
  tri,
  twoPos,
  zerosOf,
  type RootPos,
} from "./check";
import { P, coP, texts, type Co } from "./kit";
import { and, andAll, eqT, intsIn, sameSet, setT, solveK } from "./c31kit";
import { allBind, intList, setChoices } from "./c31a";
import {
  DISC,
  DOUBLE,
  GRAPH_X,
  ROOT_X,
  SOLVE_QUAD,
  axisCond,
  discCond,
  fDef,
  paren,
  prodAt,
  spreadWrong,
  valAt,
  valCond,
} from "./c32kit";

/** 서로 다른 두 실근 사이에 ps[i] 가 있는가 */
export const between = (i: number) => (r: RootPos) => {
  const t = lohi(r);
  return !!t && r.kind === "roots" && !r.double && t[0][i] < 0 && t[1][i] > 0;
};
/** 두 근(중근이면 같은 근 둘)이 모두 ps[i] 보다 s 쪽(1 크다, -1 작다)인가. strict 이면 중근을 뺀다. */
export const bothSide =
  (i: number, s: number, strict = false) =>
  (r: RootPos) => {
    const t = twoPos(r);
    return (
      !!t &&
      t[0][i] === s &&
      t[1][i] === s &&
      !(strict && r.kind === "roots" && r.double)
    );
  };
/** «크려면» · «작으려면» 의 앞 */
const word = (s: number) => (s > 0 ? "크" : "작으");
/** «큰» · «작은» */
const adj = (s: number) => (s > 0 ? "큰" : "작은");
const side = (s: number) => (s > 0 ? "오른쪽" : "왼쪽");
/** 검산 쪽: 인쇄된 수 p 와 f(p) 가 0 이 되는 k */
export const numQ = (t: string): Q => val(E(t)) as unknown as Q;
export const valZeros = (g: Sum, p: Q) =>
  zerosOf(put(g, "x", rat(p))).exact.map(rat);
export const valFact = (g: Sum, p: Q, t: string) =>
  eq(`f(${t})`, put(g, "x", rat(p)));

/** 저작 쪽: 이차항의 계수가 1 인 방정식의 두 근이 모두 p 보다 s 쪽일 세 조건 */
export function three(B: P, C: P, p: number, s: 1 | -1, strict = false) {
  const A = P.num(1);
  const D = discCond(A, B, C, strict ? ">" : ">=");
  const X = axisCond(1, B, p, s > 0 ? ">" : "<");
  const F = valCond(A, B, C, p, ">");
  return { A, D, X, F, ans: andAll(D.set, X.set, F.set) };
}

export const c32a: readonly HighSpec[] = [
  /* ── 기본 ── */
  spec({
    key: "between-p-range",
    format: "객관식",
    difficulty: "기본",
    title: "두 근 사이에 주어진 수가 있도록 하는 k의 범위",
    ability: "understanding",
    plan: "y=f(x)의 그래프가 아래로 볼록하므로 두 근 사이에 p가 있을 조건을 f(p)<0 하나로 세운다.",
    why: "그래프가 x=p에서 x축보다 아래쪽에 있을 조건 하나를 세워 일차부등식을 풀면 된다.",
    concepts: [1],
    pre: [GRAPH_X, ROOT_X, SOLVE_QUAD],
    prompt:
      "$x$에 대한 이차방정식 $@=0$의 두 근 사이에 $@$가 있도록 하는 실수 $k$의 값의 범위는?",
    // 독립 검토(2026-12-24): 겹침 열쇠(평행이동 · 경계)로 같은 문항이던 둘과 HC10231 과 같던 것을 바꾸고,
    // 끝값 두 개만 넣어 보아 정답이 정해지지 않는 수로 다시 골랐다.
    args: [
      [-2, [1, 1, 3], [1, 3, -5]],
      [1, [-3, 1, 3], [1, 4, 3]],
      [-2, [1, 1, 1], [1, -3, 4]],
      [1, [2, 1, -3], [1, -3, 1]],
      [-3, [2, 1, -3], [1, -1, 5]],
    ] as [p: number, B: Co, C: Co][],
    make(p: number, B0: Co, C0: Co) {
      const [A, B, C] = [P.num(1), coP(B0), coP(C0)];
      const F = valCond(A, B, C, p, "<");
      need(F.poly.deg("k") === 1, "f(p)가 일차식이 아닙니다.");
      const right = setT(F.set);
      const D = discCond(A, B, C, ">");
      const back = valAt(A, B, C, -p).poly;
      return {
        branch: F.poly.at("k", 1).n > 0 ? "k의 계수가 양수" : "k의 계수가 음수",
        slots: [eqT(A, B, C), p],
        answer: right,
        steps: [
          `${fDef(A, B, C)}라 하면 $y=f(x)$의 그래프는 아래로 볼록하다. 두 근 사이에 $${p}$가 있으려면 그래프가 $x=${p}$에서 $x$축보다 아래쪽에 있어야 하므로 $f(${p})<0$이다.`,
          `${F.text}이다.`,
          `이때 그래프가 $x$축보다 아래쪽으로 내려가므로 $x$축과 서로 다른 두 점에서 만나고, 판별식의 조건은 따로 세우지 않아도 된다. 따라서 구하는 범위는 ${right}이다.`,
        ],
        wrong: texts(
          right,
          spreadWrong(F.set, [
            [
              solveK(F.poly, "<="),
              `$f(${p})=0$인 경우까지 넣어 한 근이 $${p}$인 $k$도 범위에 넣었다.`,
            ],
            [
              solveK(back, "<"),
              `$f(${p})$를 계산할 때 일차항에 $${p}$ 대신 $${-p}$을 넣어 $f(${-p})<0$을 풀었다.`,
            ],
            [
              solveK(F.poly.minus(2 * p * p), "<"),
              `$f(${p})$를 계산할 때 $${paren(p)}^2$을 $${-p * p}$로 잘못 계산했다.`,
            ],
            [
              solveK(F.poly.minus(p * p), "<"),
              `$f(${p})$를 계산할 때 이차항 $${paren(p)}^2$을 빠뜨렸다.`,
            ],
            [
              D.set,
              "두 근 사이의 수를 따지지 않고 서로 다른 두 실근을 가질 조건 $D>0$만 세웠다.",
            ],
            [
              solveK(C, "<"),
              "두 근의 부호가 서로 다를 조건과 헷갈려 상수항이 음수일 조건을 세웠다.",
            ],
            [
              and(F.set, solveK(B.times(-1).minus(2 * p), ">")),
              `두 근 사이에 $${p}$가 있으려면 축도 직선 $x=${p}$보다 오른쪽에 있어야 한다고 보아 조건을 덧붙였다.`,
            ],
            [
              and(F.set, solveK(B.times(-1).minus(2 * p), "<")),
              `두 근 사이에 $${p}$가 있으려면 축도 직선 $x=${p}$보다 왼쪽에 있어야 한다고 보아 조건을 덧붙였다.`,
            ],
            [
              solveK(F.poly, ">"),
              `그래프가 $x=${p}$에서 $x$축보다 위쪽에 있어야 한다고 보아 $f(${p})>0$으로 놓았다.`,
            ],
            [
              solveK(F.poly, ">="),
              `$f(${p})\\ge 0$으로 놓아 그래프가 $x=${p}$에서 $x$축보다 위쪽에 있거나 닿는 범위를 구했다.`,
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
  spec({
    key: "both-greater-than-p-range",
    format: "객관식",
    difficulty: "기본",
    title: "두 근이 모두 주어진 수보다 크거나 작도록 하는 k의 범위",
    ability: "understanding",
    plan: "판별식, 축의 위치, x=p에서의 함숫값의 세 조건을 세워 공통부분을 구한다.",
    why: "그래프로 세 조건을 세우고 일차부등식 둘과 이차부등식 하나의 공통부분을 잡으면 된다.",
    concepts: [2],
    pre: [DISC, GRAPH_X, SOLVE_QUAD],
    prompt: [
      `$x$에 대한 이차방정식 $@=0$의 두 근이 모두 $@$보다 크도록 하는 실수 $k$의 값의 범위는? ${DOUBLE}`,
      `$x$에 대한 이차방정식 $@=0$의 두 근이 모두 $@$보다 작도록 하는 실수 $k$의 값의 범위는? ${DOUBLE}`,
    ],
    // 독립 검토(2026-12-24): 다섯 모두 평행이동 · 배율로 다른 유형이나 HC10231 과 같은 문항이었다. 판별식의 등호가
    // 답의 끝을 정하는 수로 다시 골랐다(중근도 두 근으로 보는지가 답에 닿는다).
    args: [
      [1, -1, [-2, 1, -1], [1, -5, 5]],
      [-1, 3, [-2, -1, -2], [1, -10, 4]],
      [-1, 1, [2, 1, 2], [1, -6, 4]],
      [1, 1, [-2, 1, 2], [1, -3, 4]],
      [1, -1, [-2, 1, 1], [1, -5, 1]],
    ] as [s: 1 | -1, p: number, B: Co, C: Co][],
    make(s: 1 | -1, p: number, B0: Co, C0: Co) {
      const [B, C] = [coP(B0), coP(C0)];
      const { A, D, X, F, ans } = three(B, C, p, s);
      allBind([D.set, X.set, F.set], ans);
      const right = setT(ans);
      return {
        branch: s > 0 ? "두 근이 모두 p보다 큼" : "두 근이 모두 p보다 작음",
        form: s > 0 ? 0 : 1,
        slots: [eqT(A, B, C), p],
        answer: right,
        steps: [
          `${fDef(A, B, C)}라 하면 $y=f(x)$의 그래프는 아래로 볼록하다. 두 근이 모두 $${p}$보다 ${word(s)}려면 그래프가 $x$축과 서로 다른 두 점에서 만나거나 접하고, 축이 직선 $x=${p}$보다 ${side(s)}에 있고, $f(${p})>0$이어야 한다. 중근도 두 근으로 보므로 판별식 $D$는 $D\\ge 0$이다.`,
          `${D.text}이다.`,
          `${X.text}이다.`,
          `${F.text}이다.`,
          `세 범위의 공통부분을 구하면 ${right}이다.`,
        ],
        wrong: texts(
          right,
          setChoices([
            [
              and(X.set, F.set),
              "축의 위치와 함숫값의 조건만 세우고 판별식의 조건을 빠뜨렸다.",
            ],
            [
              and(D.set, F.set),
              `$f(${p})>0$이면 두 근이 모두 $${p}$의 한쪽에 있다는 것만 보고 축의 위치를 따지지 않았다.`,
            ],
            [
              and(D.set, X.set),
              `판별식과 축의 위치만 보고 $f(${p})>0$의 조건을 빠뜨렸다.`,
            ],
            [
              andAll(solveK(D.d.poly, ">"), X.set, F.set),
              "중근도 두 근으로 보는데 판별식을 $D>0$으로 놓아 중근이 되는 $k$를 뺐다.",
            ],
            [
              andAll(D.set, solveK(X.axis.minus(p), s > 0 ? "<" : ">"), F.set),
              `축이 직선 $x=${p}$보다 ${side(-s)}에 있어야 한다고 거꾸로 세웠다.`,
            ],
          ]),
        ),
      };
    },
    check([f, t], form) {
      const g = readEq(`${f}=0`);
      const p = numQ(t);
      const ps = kPos(g, [p], bothSide(0, form ? -1 : 1), true);
      return res(regionText(ps), endsOf(ps).map(rat));
    },
  }),
  spec({
    key: "between-p-quadratic-integer-count",
    format: "단답형",
    difficulty: "기본",
    title:
      "x=p에서의 함숫값이 k의 이차식일 때 두 근 사이에 p가 있도록 하는 정수 k의 개수",
    ability: "calculation",
    plan: "두 근 사이에 p가 있을 조건 f(p)<0을 세우면 k에 대한 이차부등식이 되므로 풀어 정수를 센다.",
    why: "조건 하나를 세운 뒤 k에 대한 이차부등식을 풀어 정수를 세면 된다.",
    concepts: [1],
    pre: [GRAPH_X, ROOT_X, SOLVE_QUAD],
    prompt:
      "$x$에 대한 이차방정식 $@=0$의 두 근 사이에 $@$가 있도록 하는 정수 $k$의 개수를 구하시오.",
    // 두 번째 독립 검토(2026-12-25): f(p)<0 하나로 끝나는 판단이 이 유형 · between-p-range · between-p-auto-real-written 에
    // 열다섯 문항이라 «같은 판단은 열까지»를 넘었다 — 뒤의 둘을 뺐다(대신 채우지 않는다). 남은 셋은 글자까지 그대로다.
    args: [
      [1, [-1, 1, -2], 0, 5],
      [2, [-1, 1, -1], -2, 4],
      [3, [-1, 1, 0], -5, 2],
    ] as [p: number, B: Co, r1: number, r2: number][],
    make(p: number, B0: Co, r1: number, r2: number) {
      const A = P.num(1);
      const B = coP(B0);
      // f(p) = (k-r1)(k-r2) 가 되도록 상수항을 정한다.
      const C = P.v("k")
        .minus(r1)
        .times(P.v("k").minus(r2))
        .minus(p * p)
        .minus(B.times(p));
      const F = valCond(A, B, C, p, "<");
      need(F.poly.deg("k") === 2, "f(p)가 이차식이 아닙니다.");
      const ks = intsIn(F.set);
      need(ks.length >= 3, "정수가 너무 적습니다.");
      return {
        branch: ks[0] < 0 ? "음의 정수가 섞인 범위" : "양의 정수만 있는 범위",
        slots: [eqT(A, B, C), p],
        answer: `$${ks.length}$`,
        steps: [
          `${fDef(A, B, C)}라 하면 $y=f(x)$의 그래프는 아래로 볼록하다. 두 근 사이에 $${p}$가 있으려면 그래프가 $x=${p}$에서 $x$축보다 아래쪽에 있어야 하므로 $f(${p})<0$이다. 이때 그래프는 $x$축과 서로 다른 두 점에서 만나므로 판별식의 조건은 따로 세우지 않아도 된다.`,
          `${F.text}이다.`,
          `따라서 정수 $k$는 ${intList(ks)}이다.`,
        ],
      };
    },
    check([f, t]) {
      const g = readEq(`${f}=0`);
      const p = numQ(t);
      const ps = kPos(g, [p], between(0), true);
      return res(n(integersIn(ps).length), [valFact(g, p, t)]);
    },
  }),
  spec({
    key: "both-less-than-p-distinct-integer-count",
    format: "단답형",
    difficulty: "기본",
    title:
      "서로 다른 두 실근이 모두 주어진 수보다 작거나 크도록 하는 정수 k의 개수",
    ability: "calculation",
    plan: "서로 다른 두 실근이므로 판별식이 양수일 조건, 축의 위치, x=p에서의 함숫값의 조건을 세워 공통부분의 정수를 센다.",
    why: "판별식에 등호를 넣지 않는 것만 가리면 세 범위의 공통부분에서 정수를 세면 된다.",
    concepts: [2],
    pre: [DISC, GRAPH_X, SOLVE_QUAD],
    prompt: [
      "$x$에 대한 이차방정식 $@=0$의 서로 다른 두 실근이 모두 $@$보다 작도록 하는 정수 $k$의 개수를 구하시오.",
      "$x$에 대한 이차방정식 $@=0$의 서로 다른 두 실근이 모두 $@$보다 크도록 하는 정수 $k$의 개수를 구하시오.",
    ],
    args: [
      // 독립 검토(2026-12-24): 이 꼴은 «축이 p 인 k 에서 f(p)=0 인 k 까지와 판별식이 0 인 k 까지의 비» 하나로 문항이
      // 정해진다(k 의 일차 치환 · x 의 평행이동 · 배율로 나머지는 같아진다). 앞의 다섯은 그 비가 다른 유형 · HC10231 과
      // 같았다. 비가 겹치지 않고 판별식 · f(p) 의 등호가 모두 개수를 바꾸는 수로 다시 골랐다.
      // 두 번째 독립 검토(2026-12-25): 판별식 · 축 · 함숫값의 세 조건을 쓰는 판단이 이 유형 · both-greater-than-p-range ·
      // both-greater-than-p-written 에 열다섯 문항이었다 — 뒤의 셋을 뺐다(대신 채우지 않는다). 남은 둘은 글자까지 그대로다.
      [1, -1, [-2, 2, 9], [1, -13, -1]],
      [-1, 2, [2, 2, 12], [1, -33, -2]],
    ] as [s: 1 | -1, p: number, B: Co, C: Co][],
    make(s: 1 | -1, p: number, B0: Co, C0: Co) {
      const [B, C] = [coP(B0), coP(C0)];
      const { A, D, X, F, ans } = three(B, C, p, s, true);
      allBind([D.set, X.set, F.set], ans);
      const ks = intsIn(ans);
      need(ks.length >= 2, "정수가 너무 적습니다.");
      const loose = intsIn(andAll(solveK(D.d.poly, ">="), X.set, F.set));
      need(loose.length !== ks.length, "판별식의 등호가 답을 가르지 않습니다.");
      return {
        branch: s > 0 ? "두 근이 모두 p보다 큼" : "두 근이 모두 p보다 작음",
        form: s > 0 ? 1 : 0,
        slots: [eqT(A, B, C), p],
        answer: `$${ks.length}$`,
        steps: [
          `${fDef(A, B, C)}라 하면 $y=f(x)$의 그래프는 아래로 볼록하다. 서로 다른 두 실근이 모두 $${p}$보다 ${word(s)}려면 판별식 $D$가 $D>0$이고, 축이 직선 $x=${p}$보다 ${side(s)}에 있고, $f(${p})>0$이어야 한다.`,
          `${D.text}이다. 판별식이 $0$이면 중근이므로 등호는 넣지 않는다.`,
          `${X.text}이고, ${F.text}이다.`,
          `세 범위의 공통부분은 ${setT(ans)}이므로 정수 $k$는 ${intList(ks)}이다.`,
        ],
      };
    },
    check([f, t], form) {
      const g = readEq(`${f}=0`);
      const p = numQ(t);
      const ps = kPos(g, [p], bothSide(0, form ? 1 : -1, true), true);
      return res(n(integersIn(ps).length), endsOf(ps).map(rat));
    },
  }),
  spec({
    key: "both-greater-than-p-written",
    format: "서술형",
    difficulty: "기본",
    title:
      "두 근이 모두 주어진 수보다 크거나 작을 조건을 세 가지로 세워 k의 범위 구하기",
    ability: "reasoning",
    plan: "그래프가 x축과 서로 다른 두 점에서 만나거나 접할 조건, 축의 위치, x=p에서의 함숫값의 부호를 각각 범위로 구하고 공통부분을 잡는다.",
    why: "세 조건을 빠짐없이 세우고 각 조건이 왜 필요한지를 그래프로 밝히면 된다.",
    concepts: [2],
    pre: [DISC, GRAPH_X, SOLVE_QUAD],
    prompt: [
      `$x$에 대한 이차방정식 $@=0$의 두 근이 모두 $@$보다 크도록 하는 실수 $k$의 값의 범위를 구하고, 그 과정을 서술하시오. ${DOUBLE}`,
      `$x$에 대한 이차방정식 $@=0$의 두 근이 모두 $@$보다 작도록 하는 실수 $k$의 값의 범위를 구하고, 그 과정을 서술하시오. ${DOUBLE}`,
    ],
    // 독립 검토(2026-12-24): 다섯 모두 평행이동 · 배율로 서로나 HC10231 과 같은 문항이었다 — 다시 골랐다.
    // 두 번째 독립 검토(2026-12-25): 세 조건의 판단을 열 문항으로 줄이느라 뒤의 둘을 뺐다(both-less-than-p-distinct-integer-count 참고).
    args: [
      [1, -3, [-2, 1, 2], [1, -9, 4]],
      [-1, -1, [-2, -1, -3], [1, -4, 0]],
      [-1, 3, [-2, -1, -2], [1, -11, 20]],
    ] as [s: 1 | -1, p: number, B: Co, C: Co][],
    make(s: 1 | -1, p: number, B0: Co, C0: Co) {
      const [B, C] = [coP(B0), coP(C0)];
      const { A, D, X, F, ans } = three(B, C, p, s);
      allBind([D.set, X.set, F.set], ans);
      const right = setT(ans);
      return {
        branch: s > 0 ? "두 근이 모두 p보다 큼" : "두 근이 모두 p보다 작음",
        form: s > 0 ? 0 : 1,
        slots: [eqT(A, B, C), p],
        answer: right,
        steps: [
          `${fDef(A, B, C)}라 하면 $y=f(x)$의 그래프는 아래로 볼록하다. 두 근이 모두 $${p}$보다 ${word(s)}려면 그래프가 $x$축과 만나는 점이 모두 직선 $x=${p}$보다 ${side(s)}에 있어야 한다.`,
          [
            `그래프가 $x$축과 서로 다른 두 점에서 만나거나 접해야 하고, 중근도 두 근으로 보므로 판별식 $D\\ge 0$이다. ${D.text}이다.`,
            "판별식의 조건은 세웠으나 범위를 구하지 못했다.",
            // 지면(2026-12-24): 다른 풀이의 글을 줄였다 — 길면 별책 풀이 한 항목이 한 쪽을 넘는다.
            "근의 공식으로 세워도 된다.",
            `중근을 빼고 $D>0$으로 놓아 ${setT(solveK(D.d.poly, ">"))}로 구했다.`,
          ],
          [
            `두 근의 한가운데가 축이므로 축이 직선 $x=${p}$보다 ${side(s)}에 있어야 한다. ${X.text}이다.`,
            "축의 위치의 조건을 세웠으나 범위를 구하지 못했다.",
            // 두 번째 독립 검토(2026-12-25)의 기호 점검: 발문이 두 근을 α, β 로 부르지 않으므로 처음 쓰는 이 자리에서 밝힌다.
            `두 근을 $\\alpha$, $\\beta$라 할 때 $\\dfrac{\\alpha+\\beta}{2}${s > 0 ? ">" : "<"}${p}$로 세우거나 근의 공식으로 구한 ${s > 0 ? "작은" : "큰"} 근으로 풀어도 된다.`,
            `축의 위치를 따지지 않아 두 근이 모두 $${p}$보다 ${adj(-s)} 경우까지 넣었다.`,
          ],
          [
            `두 근이 모두 $${p}$의 한쪽에 있으므로 그래프는 $x=${p}$에서 $x$축보다 위쪽에 있어야 한다. ${F.text}이다.`,
            `$f(${p})$를 $k$의 식으로 나타냈으나 부호의 조건을 세우지 못했다.`,
            `$${prodAt(p)}>0$으로 세우거나 근의 공식으로 구한 근으로 풀어도 된다.`,
            `$f(${p})\\ge 0$으로 놓아 한 근이 $${p}$인 경우까지 넣었다.`,
          ],
          // «공통부분은 (답)»은 정답 기준과 같아 따로 기준을 두지 않는다(HC10231 검토의 교훈).
          `따라서 세 범위의 공통부분을 구하면 구하는 $k$의 값의 범위는 ${right}이다.`,
        ],
      };
    },
    check([f, t], form) {
      const g = readEq(`${f}=0`);
      const p = numQ(t);
      const ps = kPos(g, [p], bothSide(0, form ? -1 : 1), true);
      const [A, B, C] = tri(g);
      const Dz = zerosOf(minusD(A, B, C)).exact.map(rat);
      return res(regionText(ps), Dz, axisZeros(A, B, p), valZeros(g, p));
    },
  }),
  spec({
    key: "between-p-auto-real-written",
    format: "서술형",
    difficulty: "기본",
    title:
      "이차항의 계수가 양수일 때 두 근 사이에 주어진 수가 있을 조건과 판별식",
    ability: "reasoning",
    plan: "두 근 사이에 p가 있을 조건을 f(p)<0으로 세우고, 그 조건 아래에서 판별식이 저절로 양수임을 밝힌 뒤 k에 대한 이차부등식을 푼다.",
    why: "조건 하나로 충분한 까닭을 그래프로 설명하고 k에 대한 이차부등식을 풀면 된다.",
    concepts: [1],
    pre: [GRAPH_X, ROOT_X, SOLVE_QUAD],
    prompt:
      "$x$에 대한 이차방정식 $@=0$의 두 근 사이에 $@$가 있도록 하는 실수 $k$의 값의 범위를 구하고, 그 과정을 서술하시오.",
    // 독립 검토(2026-12-24): 0 · 2 · 4번이 서로, 1 · 3번이 서로 k 의 일차 치환으로 같은 문항이었다 — 0 · 1 · 4번을 바꿨다.
    // 두 번째 독립 검토(2026-12-25): f(p)<0 하나의 판단을 열 문항으로 줄이느라 1 · 2 · 4번을 뺐다(between-p-quadratic-integer-count 참고).
    args: [
      [3, -2, [2, 1, 0], 0, 2],
      [3, 1, [-2, 1, 0], -2, 3],
    ] as [a: number, p: number, B: Co, r1: number, r2: number][],
    make(a: number, p: number, B0: Co, r1: number, r2: number) {
      const A = P.num(a);
      const B = coP(B0);
      const C = P.v("k")
        .minus(r1)
        .times(P.v("k").minus(r2))
        .minus(a * p * p)
        .minus(B.times(p));
      const F = valCond(A, B, C, p, "<");
      need(F.poly.deg("k") === 2, "f(p)가 이차식이 아닙니다.");
      const right = setT(F.set);
      const D = discCond(A, B, C, ">");
      need(
        !sameSet(D.set, F.set) && D.set.length > 0,
        "판별식의 범위가 비었거나 답과 같습니다.",
      );
      // 기준 2 의 흔한 오류: 이차항에 x=p 를 넣을 때 계수 a 를 빠뜨린 부등식(a 가 1 이면 같은 식이라 쓰지 않는다)
      need(a !== 1, "이차항의 계수가 1이면 계수를 빠뜨리는 오류가 없습니다.");
      const slip = F.poly.minus((a - 1) * p * p);
      return {
        branch: p > 0 ? "주어진 수가 양수" : "주어진 수가 음수",
        slots: [eqT(A, B, C), p],
        answer: right,
        // 두 번째 독립 검토(2026-12-25): 발문은 범위와 과정만 묻는데 «판별식이 저절로 양수»라는 말에 7점 가운데 2점을 주었고,
        // (α-p)(β-p)<0 으로 세운 풀이는 그 기준에서 받을 길이 없었다. 그 기준을 걷고 점수를 조건을 세운 까닭(기준 1)과
        // f(p) 를 k 의 이차부등식으로 세우기(기준 2) · 해 고르기(기준 3)로 옮겼다(총점 7 그대로). 까닭의 글은 해설에 줄여 둔다.
        // 한 번의 실수를 두 기준에서 깎지 않도록 기준마다 흔한 오류를 다른 실수로 적는다.
        steps: [
          `${fDef(A, B, C)}라 하면 이차항의 계수가 양수이므로 $y=f(x)$의 그래프는 아래로 볼록하다.`,
          [
            `두 근 사이에 $${p}$가 있으려면 그래프가 $x=${p}$에서 $x$축보다 아래쪽에 있어야 하므로 $f(${p})<0$이다.`,
            `두 근 사이에 $${p}$가 있을 조건을 그래프로 나타냈으나 $f(${p})$의 부호로 옮기지 못했다.`,
            `두 근을 $\\alpha$, $\\beta$라 할 때 $${prodAt(p)}<0$으로 세워도 된다. 두 근이 허근이면 이 곱이 $0$ 이상이므로, 곱이 음수이면 두 근은 서로 다른 실수이다.`,
            `$f(${p})>0$으로 놓아 두 근이 모두 $${p}$의 한쪽에 있거나 실근이 없는 경우를 구했다.`,
          ],
          [
            `이때 $${F.chain}$이므로 조건은 $k$에 대한 이차부등식 $${F.poly.tex}<0$이다.`,
            `$f(${p})$를 $k$의 식으로 나타냈으나 이차부등식으로 세우지 못했다.`,
            `근과 계수의 관계로 나타낸 $${prodAt(p)}$는 $\\dfrac{f(${p})}{${a}}$와 같으므로 같은 부등식을 얻는다.`,
            `$${a}x^2$에 $x=${p}$를 넣을 때 계수 $${a}$를 빠뜨려 $${slip.tex}<0$으로 세웠다.`,
          ],
          `아래로 볼록한 그래프가 $x$축보다 아래쪽으로 내려가면 $x$축과 서로 다른 두 점에서 만난다. 따라서 $f(${p})<0$인 $k$에서 판별식은 저절로 양수이므로 판별식의 조건은 따로 세우지 않아도 된다.`,
          [
            `${F.rest}이다.`,
            `$f(${p})$의 식을 인수분해했으나 이차부등식의 해를 바르게 고르지 못했다.`,
            `$k$에 대한 이차함수 $y=f(${p})$의 그래프가 $k$축보다 아래쪽에 있는 범위를 읽어도 된다.`,
            `이차부등식을 거꾸로 풀어 ${setT(solveK(F.poly, ">"))}로 구했다.`,
          ],
          `따라서 구하는 $k$의 값의 범위는 ${right}이다.`,
        ],
      };
    },
    check([f, t]) {
      const g = readEq(`${f}=0`);
      const p = numQ(t);
      const ps = kPos(g, [p], between(0), true);
      // 두 번째 독립 검토(2026-12-25): 기준 1 은 조건을 세운 까닭(x=p 에서 그래프가 x축보다 아래), 기준 2 는 f(p) 의 k 의 식,
      // 기준 3 은 이차부등식의 해다.
      return res(
        regionText(ps),
        [eq("x", p)],
        [valFact(g, p, t)],
        endsOf(ps).map(rat),
      );
    },
  }),
];

/** 검산 쪽: 판별식의 분자 4AC-B^2 */
export const minusD = (A: Sum, B: Sum, C: Sum) =>
  minus(times(scale(A, 4), C), times(B, B));
/** 검산 쪽: 축이 p 인 k(B+2Ap=0) */
export const axisZeros = (A: Sum, B: Sum, p: Q) =>
  zerosOf(minus(B, times(scale(A, -2), rat(p)))).exact.map(rat);
