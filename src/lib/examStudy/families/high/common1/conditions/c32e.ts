/**
 * HC10232 이차방정식의 실근의 위치 — 심화상.
 *
 * 함숫값이 k 의 이차식일 때 세 수로 두 근을 가르기 · 두 근이 모두 한 수보다 크고 그 사이에 k 자신 ·
 * 한 근은 두 수 사이, 다른 근은 한 수 너머.
 * (함숫값이 k 의 이차식일 때 두 근이 모두 두 수 사이 · 움직이는 두 수가 모두 두 근 사이 · 그 서술형은
 * 독립 검토(2026-12-24) 뒤 뺐다.)
 */
import { E, need, rat, res } from "../../check";
import { spec, type HighSpec } from "../../spec";
import {
  endsOf,
  kPos,
  kPosAt,
  lohi,
  readEq,
  regionText,
  type RootPos,
} from "./check";
import { P, coP, texts, type Co } from "./kit";
import {
  and,
  andAll,
  eqT,
  lineK,
  or,
  sameSet,
  setT,
  solveK,
  type KSet,
} from "./c31kit";
import { allBind, setChoices } from "./c31a";
import {
  GRAPH_X,
  ROOT_X,
  SOLVE_QUAD,
  discCond,
  fDef,
  openSet,
  polyK,
  valCond,
  type K2,
} from "./c32kit";
import { numQ, valZeros } from "./c32a";
import { eachIn3 } from "./c32b";
import { thru } from "./c32d";

const K = P.v("k");
/** x^2+Bx+C 의 판별식 D 가 k 의 일차식의 제곱일 때 두 근 (-B∓√D)/2 (k 의 일차식) */
function rootsOf(B: P, D: P): [P, P] {
  const [a2, a1] = [D.at("k", 2).n, D.at("k", 1).n];
  const s = Math.sqrt(a2);
  need(Number.isInteger(s), "판별식의 제곱근이 정수 계수가 아닙니다.");
  const lin = K.times(s).plus(P.num(a1).over(2 * s));
  return [B.times(-1).minus(lin).over(2), B.times(-1).plus(lin).over(2)];
}
/** f(x)=x^2+Bx+C 에 x=k 를 넣은 식 */
const atSelf = (B: P, C: P) => K.times(K).plus(B.times(K)).plus(C);
/** 서로 다른 두 실근이 모두 ps[0] 보다 크고, 그 사이에 ps[1] */
const aboveAround = (r: RootPos) => {
  const t = lohi(r);
  return (
    !!t &&
    r.kind === "roots" &&
    !r.double &&
    t[0][0] > 0 &&
    t[0][1] < 0 &&
    t[1][1] > 0
  );
};
/** 작은 근은 (ps[0], ps[1]) 안, 큰 근은 ps[2] 보다 크다 */
const inThenBeyond = (r: RootPos) => {
  const t = lohi(r);
  return (
    !!t &&
    r.kind === "roots" &&
    !r.double &&
    t[0][0] > 0 &&
    t[0][1] < 0 &&
    t[1][2] > 0
  );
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
const intEnds = (s: KSet) =>
  s.every(([lo, , hi]) =>
    [lo, hi].every((v) => !Number.isFinite(v) || Number.isInteger(v)),
  );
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
      // 두 번째 독립 검토(2026-12-25): 바꾼 3번이 x→-x 로 4번의 식 그대로였고 끝의 5까지 같았다 — 3번을 다시 바꿨다.
      // 가운데 수를 하나 옮겨도 답이 같은 후보(-4, -2, 2)는 변조 시험이 걸러 냈다 — 세 조건이 모두 답을 깎는 것으로 골랐다.
      [-5, -1, 1, [1, 1, 3], [1, 0, -4]],
      [-2, 2, 5, [-1, 1, 0], [1, -3, -10]],
    ] as [p: number, q: number, r: number, B: Co, C: K2][],
    make(p: number, q: number, r: number, B0: Co, C0: K2) {
      const A = P.num(1);
      const [B, C] = [coP(B0), polyK(C0)];
      const Fp = valCond(A, B, C, p, ">");
      const Fq = valCond(A, B, C, q, "<");
      const Fr = valCond(A, B, C, r, ">");
      need(
        [Fp, Fq, Fr].every((F) => F.poly.deg("k") === 2),
        "함숫값이 이차식이 아닙니다.",
      );
      const ans = andAll(Fp.set, Fq.set, Fr.set);
      allBind([Fp.set, Fq.set, Fr.set], ans);
      const right = setT(ans);
      return {
        branch:
          ans[ans.length - 1][2] > 0
            ? "범위의 위끝이 양수"
            : "범위의 위끝이 0 이하",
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
            thru(
              and(Fq.set, Fr.set),
              `$f(${p})>0$의 조건을 빠뜨리고 나머지 두 조건만으로`,
            ),
            thru(
              and(Fp.set, Fq.set),
              `$f(${r})>0$의 조건을 빠뜨리고 나머지 두 조건만으로`,
            ),
            thru(
              and(Fp.set, Fr.set),
              `$f(${q})<0$의 조건을 빠뜨리고 나머지 두 조건만으로`,
            ),
            thru(
              andAll(solveK(Fp.poly, "<"), Fq.set, solveK(Fr.poly, "<")),
              `$${p}$와 $${r}$에서의 함숫값도 음수여야 한다고 보고`,
            ),
            thru(
              andAll(
                solveK(Fp.poly, ">="),
                solveK(Fq.poly, "<="),
                solveK(Fr.poly, ">="),
              ),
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
      // D>0 의 범위는 열린 범위다 — solveK 의 부동소수 끝(7/3)을 닫힌 끝으로 읽지 않게 openSet 으로 구한다(두 번째 독립 검토 107 ④).
      const D = openSet(discCond(t.A, B, C, ">").d.poly, ">");
      const ax = solveK(B.times(-1).minus(2 * p), ">");
      return {
        branch: intEnds(t.ans)
          ? "범위의 두 끝이 정수"
          : "범위의 끝에 분수가 있음",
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
            thru(
              and(t.F1.set, t.Fp.set),
              `$k>${p}$의 조건을 빠뜨리고 $f(k)<0$, $f(${p})>0$만으로`,
            ),
            thru(
              and(t.F1.set, t.Kp),
              `$f(${p})>0$의 조건을 빠뜨리고 $f(k)<0$, $k>${p}$만으로`,
            ),
            thru(
              andAll(D, ax, t.Fp.set),
              `두 근 사이에 $k$가 있다는 조건을 빼고 두 근이 모두 $${p}$보다 클 세 조건 $D>0$, 축이 직선 $x=${p}$보다 오른쪽, $f(${p})>0$만으로`,
            ),
            thru(
              andAll(t.F1.set, t.Fp.set, [[-Infinity, false, p, false]]),
              `$${p}$가 큰 근보다 오른쪽에 있다고 보아 $k<${p}$로 세우고`,
            ),
            thru(
              andAll(solveK(t.Fk, ">"), t.Fp.set, t.Kp),
              "$f(k)>0$으로 부호를 거꾸로 세워",
            ),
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
  // 독립 검토(2026-12-24): two-moving-numbers-between-integer-count(136~140) · above-p-around-k-written(141~145)는
  // 이름보다 쉬워 뺐다. 심화상에서 이 차시 · HC10229 ~ HC10231 과 판단이 겹치지 않는 새 짜임은 찾지 못해 채우지 않았다.
  // 독립 검토(2026-12-24): both-in-interval-quadratic-value-integer-count(131~135)는 뺐다 — 네 조건을 하나씩 빼거나
  // 등호를 바꾸면 합이 바뀌고 실수 범위로도 넷 다 좁히는 수가 평행이동 · 배율로 같아지는 한 문항뿐이었고(p ∈ [-8,0],
  // 축의 계수 ±1~±12, 이차항의 계수 1~24), 한 문항으로는 풀이 갈래 둘을 세울 수 없다(조정자 결정).
  spec({
    key: "in-then-beyond-quadratic-value-written",
    format: "서술형",
    difficulty: "심화상",
    title:
      "함숫값이 k의 이차식일 때 작은 근은 두 수 사이, 큰 근은 한 수 너머에 있을 조건 세우기",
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
      need(
        [Fp, Fq, Fr].every((F) => F.poly.deg("k") === 2),
        "함숫값이 이차식이 아닙니다.",
      );
      const ans = andAll(Fp.set, Fq.set, Fr.set);
      allBind([Fp.set, Fq.set, Fr.set], ans);
      const right = setT(ans);
      // 이차식이 x 의 일차식 둘로 인수분해되는가(근이 k 의 일차식) — 판별식이 k 의 완전제곱
      const Dq = B.times(B).minus(C.times(4));
      const factored =
        Dq.deg("k") === 2 &&
        Dq.at("k", 1).n ** 2 === 4 * Dq.at("k", 2).n * Dq.at("k", 0).n &&
        Dq.at("k", 2).n > 0;
      // 두 번째 독립 검토(2026-12-25): 근이 k 의 일차식이면 기준 1 의 허용 풀이(두 근을 직접 견줌)가 기준 2 · 3 에서도 점수를
      // 받게 한다. 그 길로 끝까지 풀어 같은 범위가 나오는지 여기서 따진다.
      const roots = factored ? rootsOf(B, Dq) : null;
      const kp = (x: P, r: "<" | ">") => solveK(x, r);
      if (roots) {
        const [r1, r2] = roots;
        need(
          sameSet(and(kp(r1.minus(p), ">"), kp(r2.minus(p), ">")), Fp.set),
          "두 근을 견준 범위가 f(p)>0 과 다릅니다.",
        );
        const qr = or(
          and(kp(r1.minus(q), "<"), kp(r2.minus(r), ">")),
          and(kp(r2.minus(q), "<"), kp(r1.minus(r), ">")),
        );
        need(
          sameSet(qr, and(Fq.set, Fr.set)),
          "두 근을 견준 범위가 f(q)<0, f(r)<0 과 다릅니다.",
        );
      }
      const both = roots
        ? `두 근 $x=${roots[0].tex}$, $x=${roots[1].tex}$`
        : "";
      const crit = (
        F: typeof Fp,
        t: number,
        up: boolean,
      ): [string, string, string, string] => [
        // 대입한 식의 펼침까지 적으면 채점 기준과 함께 풀이 한 항목이 별책 한 쪽을 넘는다(지면 검사).
        `$f(${t})=${F.rest.slice(1)}이다.`,
        `$f(${t})$를 $k$의 식으로 나타냈으나 부등식을 풀지 못했다.`,
        // 근의 길은 별책 한 쪽(약 228.5mm)에 들도록 짧게 적는다 — 120 이 233mm 로 넘었다.
        roots
          ? `$k$에 대한 이차함수의 그래프로 읽거나, ${both}이 모두 $${t}$보다 크다고 놓아 풀어도 된다.`
          : `$k$에 대한 이차함수의 그래프가 $k$축보다 ${up ? "위쪽" : "아래쪽"}에 있는 범위를 읽어도 된다.`,
        `부등식을 거꾸로 풀어 ${setT(solveK(F.poly, up ? "<" : ">"))}로 구했다.`,
      ];
      return {
        branch: ans.length === 1 ? "범위가 한 구간" : "범위가 두 구간",
        slots: [eqT(A, B, C), p, q, r],
        answer: right,
        steps: [
          `${fDef(A, B, C)}라 하면 $y=f(x)$의 그래프는 아래로 볼록하므로 $f(${q})<0$이면 서로 다른 두 실근을 가져 판별식은 따로 세우지 않는다.`,
          // 독립 검토(2026-12-24): 조건을 세우는 판단이 심화상의 근거인데 기준이 계산뿐이었다.
          // 지면(2026-12-24): 기준의 글은 풀이 · 기준 · 만점에 세 번 실려, 조건의 까닭을 줄이고 f(q) · f(r) 를 한 기준으로 묶었다
          // (별책 풀이 한 항목이 한 쪽을 넘었다).
          [
            `$f(${q})<0$, $f(${r})<0$이면 $${q}$, $${r}$가 두 근 사이에 있어 $\\alpha<${q}$, $\\beta>${r}$이고, $f(${p})>0$이면 $${p}$는 두 근 밖에 있고 $${q}$보다 작아 $${p}<\\alpha$이다. 거꾸로도 성립하므로 조건은 $f(${p})>0$, $f(${q})<0$, $f(${r})<0$이다.`,
            "세 함숫값의 부호 조건은 세웠으나 그 까닭을 밝히지 못했다.",
            factored
              ? "두 근을 $k$의 식으로 구해 세 수와 직접 견주어도 된다."
              : "판별식, 축, 함숫값의 조건으로 두 근의 위치를 따로 세워도 된다.",
            `$\\beta>${r}$을 $f(${r})>0$으로 놓았다.`,
          ],
          crit(Fp, p, true),
          [
            `$f(${q})=${Fq.rest.slice(1)}이고, $f(${r})=${Fr.rest.slice(1)}이다.`,
            "두 부등식 가운데 하나만 바르게 풀었다.",
            roots
              ? `$k$에 대한 이차함수의 그래프로 읽거나, 두 근 가운데 작은 것이 $${q}$보다 작고 큰 것이 $${r}$보다 크도록 근의 크기로 나누어 풀어도 된다.`
              : "$k$에 대한 이차함수의 그래프로 읽어도 된다.",
            `$f(${q})<0$을 거꾸로 풀어 $f(${q})>0$의 범위를 구했다.`,
          ],
          // HC10231 검토의 교훈: «공통부분은 (최종 답)»은 정답 기준과 같아 따로 기준을 두지 않는다.
          `따라서 세 범위의 공통부분은 ${right}이다.`,
        ],
      };
    },
    check([f, t1, t2, t3]) {
      const g = readEq(`${f}=0`);
      const ps = [t1, t2, t3].map(numQ);
      const pos = kPos(g, ps, inThenBeyond, true);
      // 조건을 세우는 기준은 세 수를 두 근과 견준 글이다 — 그 글에 세 수가 모두 든다.
      return res(regionText(pos), ps.map(rat), valZeros(g, ps[0]!), [
        ...valZeros(g, ps[1]!),
        ...valZeros(g, ps[2]!),
      ]);
    },
  }),
];
