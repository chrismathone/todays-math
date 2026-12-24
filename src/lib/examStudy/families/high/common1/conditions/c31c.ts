/**
 * HC10231 이차방정식의 실근의 부호 — 심화하.
 *
 * 판단이 둘 이상인 문항: <보기>의 참 거짓, x^2=t 로 놓아 t 의 두 근의 부호로 옮기는 사차방정식(HC10215 의 치환),
 * 두 방정식의 조건을 함께 거는 정수의 개수, 이차항의 계수가 0 인 경우까지 보는 «방정식», 부호를 알고 |α|+|β| 를 바꾸는 값.
 */
import { eq, minus, n, need, rat, res, scale, times, type Sum } from "../../check";
import { spec, type HighSpec } from "../../spec";
import {
  Qn,
  atK,
  highEnd,
  intBelow,
  integersIn,
  kSigns,
  qTex,
  readEq,
  region,
  regionText,
  rootSigns,
  signsOf,
  tri,
  zerosOf,
  type RootSigns,
} from "./check";
import { DOUBLE, allBind, bothOf, intList, setChoices, zeroRows } from "./c31a";
import { fracLine, fracT } from "./c31b";
import {
  AB,
  DISC,
  DISC_K,
  PROD,
  SOLVE_QUAD,
  SUM,
  VIETA,
  VIETA_K,
  and,
  andAll,
  bounded,
  discP,
  eqT,
  intsIn,
  lineK,
  minusSet,
  or,
  point,
  sameSet,
  setT,
  solveK,
  vieta,
  type KSet,
} from "./c31kit";
import { P, coP, factorK, judged, kroots, texts, type Claim, type Co } from "./kit";

const QUARTIC = "h1-02-15-c1";
const QUARTIC_COUNT = "h1-02-15-c2";
const word = (s: number) => (s > 0 ? "양수" : "음수");

/** x^4+Bx^2+C 의 글: t^2+Bt+C 의 글에서 t 를 x^2 으로 바꾼다. */
const quartT = (B: P, C: P) => {
  const t = eqT(P.num(1), B, C);
  return `x^4${t.slice(3).replace("x", "x^2")}`;
};
/** 검산 쪽: 인쇄된 사차방정식 x^4+…x^2+… 을 t(=x^2)의 이차식으로 읽는다(변수 이름은 x 로 둔다). */
const asT = (text: string) => readEq(text.replace(/x\^2/g, "x").replace(/x\^4/g, "x^2"));
/** t 의 근의 부호에서 x 의 서로 다른 실근의 개수 */
const xCount = (r: RootSigns) => signsOf(r).reduce((s, v) => s + (v > 0 ? 2 : v === 0 ? 1 : 0), 0);
const T_SUB = (t: string) =>
  `$x^2=t$로 놓으면 $t$에 대한 이차방정식 $${t}=0$을 얻는다. $t$의 양수인 근 하나에서 $x=\\pm\\sqrt{t}$의 두 실근이, $t=0$에서 $x=0$ 하나가 나오고, $t$의 음수인 근에서는 실근이 나오지 않는다.`;

export const c31c: readonly HighSpec[] = [
  /* ── 심화하 ── */
  spec({
    key: "judge-sign-claims",
    format: "객관식",
    difficulty: "심화하",
    title: "실근의 부호에 대한 설명의 참과 거짓",
    ability: "reasoning",
    plan: "판별식 · 두 근의 합 · 두 근의 곱을 k로 나타내 두고, 보기마다 필요한 조건만 골라 따진다.",
    why: "한 값에서의 판단은 세 값의 부호를 함께 보아야 하고, 부호가 서로 다를 조건은 곱 하나로, 모두 음수일 조건은 세 범위의 공통부분으로 따져야 한다.",
    concepts: [1, 2],
    pre: [DISC, VIETA, SOLVE_QUAD],
    idle: {
      slots: [2, 3],
      why: "ㄴ · ㄷ에 적힌 값은 옳은지 그른지만 정하므로, 옳지 않은 값을 다른 옳지 않은 값으로 바꾸면 답이 같다.",
    },
    prompt:
      "$x$에 대한 이차방정식 $@=0$에 대하여 <보기>에서 옳은 것만을 있는 대로 고른 것은? (단, $k$는 실수이고, 중근은 두 근이 같은 것으로 본다.)\n\n<보기>\nㄱ. $k=@$이면 두 근이 모두 양수이다.\nㄴ. 두 근의 부호가 서로 다르도록 하는 정수 $k$의 최댓값은 $@$이다.\nㄷ. 두 근이 모두 음수가 되도록 하는 정수 $k$의 개수는 $@$이다.",
    args: [
      // 검토(2026-12-24)의 같은 문항 열쇠: 곱 m(k-b) 를 합 2(k-a) 로 읽은 (a-b)/m 이 다섯 문항 모두 다르다.
      [4, -8, 1, 5, true, false, 1],
      [-1, -16, 4, 1, false, true, 2],
      [4, -2, 1, 7, true, false, 3],
      [1, -5, 8, 13, false, true, 4],
      [3, -3, 3, 9, true, true, 5],
    ] as [a: number, b: number, m: number, K1: number, t2: boolean, t3: boolean, place: number][],
    make(a: number, b: number, m: number, K1: number, t2: boolean, t3: boolean, place: number) {
      // x^2-2(k-a)x+m(k-b)=0: 두 근의 합 2(k-a), 곱 m(k-b)
      need(m > 0 && b < a, "모양이 맞지 않습니다.");
      const B = P.v("k").minus(a).times(-2);
      const C = P.v("k").minus(b).times(m);
      const v = vieta(1, B, C);
      const at = (f: P, k: number) => f.put("k", k).n;
      const [dv, sv, mv] = [at(v.d.poly, K1), at(v.S, K1), at(v.M, K1)];
      need(sv > 0 && mv > 0 && dv <= 0, "ㄱ의 k에서 합과 곱이 양수이고 판별식이 0 이하여야 합니다.");
      const t1 = dv === 0;
      const Dge = lineK(v.d.poly, ">=", v.d.name);
      const neg = andAll(Dge.set, solveK(v.S, "<"), solveK(v.M, ">"));
      const loose = and(solveK(v.S, "<"), solveK(v.M, ">"));
      need(bounded(neg) && intsIn(neg).length >= 1, "ㄷ의 정수가 없습니다.");
      const N = intsIn(neg).length;
      const N2 = intsIn(loose).length;
      need(N2 !== N, "판별식이 ㄷ의 개수를 바꾸지 않습니다.");
      const K2 = t2 ? b - 1 : b;
      const claims: Claim[] = [
        [
          "",
          t1,
          "",
          t1
            ? "판별식이 $0$이어서 중근이 되면 두 근이 모두 양수라고 할 수 없다고 보았다."
            : "판별식을 따지지 않고 두 근의 합과 곱이 모두 양수인 것만 보았다.",
        ],
        [
          "",
          t2,
          "",
          t2
            ? `두 근의 곱이 $0$ 이하이면 된다고 보아 정수 $k$의 최댓값을 $${b}$로 보았다.`
            : "두 근의 곱이 $0$인 경우까지 넣어 한 근이 $0$인 $k$를 셌다.",
        ],
        [
          "",
          t3,
          "",
          t3
            ? `판별식의 조건을 빼고 세어 개수를 $${N2}$로 보았다.`
            : "판별식을 따지지 않고 두 근의 합과 곱의 부호만으로 세었다.",
        ],
      ];
      const { answer, wrong } = judged(claims, place);
      const ks = intsIn(neg);
      return {
        branch: t1 ? "ㄱ의 k에서 중근" : "ㄱ의 k에서 허근",
        slots: [v.text, K1, K2, t3 ? N : N2],
        answer,
        steps: [
          `두 근을 ${AB}라 하면 근과 계수의 관계에 따라 $${SUM}=${v.S.tex}$, $${PROD}=${v.M.tex}$이고, 판별식은 $${v.d.name}=${v.d.chain}$이다.`,
          `ㄱ. $k=${K1}$이면 $${v.d.name}=${dv}$, $${SUM}=${sv}$, $${PROD}=${mv}$이다. ${
            t1
              ? "판별식이 $0$이므로 중근을 갖고, 두 근의 합과 곱이 모두 양수이므로 중근은 양수이다. 중근은 두 근이 같은 것으로 보므로 ㄱ은 옳다."
              : "두 근의 합과 곱은 양수이지만 판별식이 음수이므로 실근이 없다. ㄱ은 옳지 않다."
          }`,
          `ㄴ. 두 근의 부호가 서로 다르려면 $${PROD}<0$이면 되고, 이때 판별식 $D=(${SUM})^2-4${PROD}$는 저절로 양수이다. $${v.M.tex}<0$에서 $k<${b}$이므로 정수 $k$의 최댓값은 $${b - 1}$이다. ${
            t2 ? "ㄴ은 옳다." : `최댓값은 $${K2}$가 아니므로 ㄴ은 옳지 않다.`
          }`,
          `ㄷ. 두 근이 모두 음수이려면 $${v.d.name}\\ge 0$, $${SUM}<0$, $${PROD}>0$이어야 한다. ${Dge.text}이고, $${SUM}<0$에서 $k<${a}$, $${PROD}>0$에서 $k>${b}$이다. 세 범위의 공통부분은 ${setT(neg)}이므로 정수 $k$는 ${intList(ks)}이다. ${
            t3 ? "ㄷ은 옳다." : `개수는 $${N2}$가 아니므로 ㄷ은 옳지 않다.`
          }`,
          `따라서 옳은 것은 ${answer}이다.`,
        ],
        wrong,
      };
    },
    check([f, K1, K2, N]) {
      const g = readEq(`${f}=0`);
      const [A, B, C] = tri(g);
      const k1 = Qn(Number(K1));
      const one = bothOf(1)(rootSigns([atK(A, k1), atK(B, k1), atK(C, k1)]));
      const opp = kSigns(g, (r) => r.kind === "roots" && r.signs.join() === "-1,1", true);
      const two = intBelow(highEnd(opp)) === Number(K2);
      const three = integersIn(kSigns(g, bothOf(-1), true)).length === Number(N);
      const chosen = [one, two, three];
      const sets = [[0], [1], [2], [0, 1], [0, 2], [1, 2], [0, 1, 2]];
      const pick = sets.find((s) => [0, 1, 2].every((i) => s.includes(i) === chosen[i]));
      need(!!pick, "옳은 것이 없습니다.");
      const [Dz, , Cz] = zeroRows(g);
      const dAt = minus(times(B, B), scale(times(A, C), 4));
      return res(pick!.map((i) => "ㄱㄴㄷ"[i]).join(", "), [
        ...Dz,
        ...Cz,
        ...zerosOf(B).exact.map(rat),
        eq(SUM, scale(B, -1)),
        // 판별식은 D/4 로 쓴다(일차항의 계수가 짝수).
        eq("\\dfrac{D}{4}", atK(dAt, k1).div(Qn(4))),
      ]);
    },
  }),
  spec({
    key: "quartic-four-distinct-real-range",
    format: "객관식",
    difficulty: "심화하",
    title: "치환한 이차방정식의 두 근이 모두 양수일 조건과 사차방정식의 서로 다른 네 실근",
    ability: "reasoning",
    plan: "x^2=t로 놓고, 서로 다른 네 실근을 t에 대한 이차방정식이 서로 다른 두 양수인 근을 가질 조건으로 바꾼다.",
    why: "실근의 개수를 t의 근의 부호로 옮긴 뒤, 중근과 t=0인 근이 실근의 개수를 줄인다는 것까지 따져 세 조건을 모두 등호 없이 세워야 한다.",
    concepts: [1],
    pre: [QUARTIC, QUARTIC_COUNT, DISC, VIETA, SOLVE_QUAD],
    prompt: "$x$에 대한 사차방정식 $@=0$이 서로 다른 네 실근을 갖도록 하는 실수 $k$의 값의 범위는?",
    args: [
      [[2, 1, -4], [1, 1, 2]],
      [[-4, 1, 0], [-1, 1, -5]],
      [[-2, 1, 0], [-4, 1, -3]],
      [[-2, 1, -4], [-2, 1, -8]],
      [[2, 1, -4], [1, 1, 8]],
    ] as [B: Co, C: Co][],
    make(B0: Co, C0: Co) {
      const B = coP(B0);
      const C = coP(C0);
      const v = vieta(1, B, C);
      const D = lineK(v.d.poly, ">", v.d.name);
      const S = lineK(v.S, ">", SUM);
      const M = lineK(v.M, ">", PROD);
      const ans = andAll(D.set, S.set, M.set);
      allBind([D.set, S.set, M.set], ans);
      const right = setT(ans);
      const wrongs: [KSet, string][] = [
        [andAll(solveK(v.d.poly, ">="), S.set, M.set), "판별식에 등호를 넣어 $t$가 중근을 갖는 경우까지 넣었다. 이때 실근은 두 개뿐이다."],
        [andAll(D.set, S.set, solveK(v.M, ">=")), "$t=0$이 근인 경우까지 넣었다. 이때 $x=0$과 다른 두 실근으로 실근은 세 개뿐이다."],
        [and(D.set, M.set), "$t$의 두 근의 곱이 양수인 것만으로 두 근이 모두 양수라고 보아 두 근의 합의 조건을 빠뜨렸다."],
        [and(D.set, S.set), "$t$의 두 근의 합과 판별식의 조건만 세우고 두 근의 곱의 조건을 빠뜨렸다."],
        [D.set, "$t$에 대한 이차방정식이 서로 다른 두 실근을 가질 조건만 세웠다."],
        [andAll(D.set, solveK(v.S, "<"), M.set), "$t$의 두 근이 모두 음수일 조건을 세웠다."],
      ];
      return {
        branch: S.set[0]?.[0] === -Infinity ? "합의 조건이 위를 막음" : "합의 조건이 아래를 막음",
        slots: [quartT(B, C)],
        answer: right,
        steps: [
          T_SUB(v.text.replace(/x/g, "t")),
          `그러므로 서로 다른 네 실근을 가지려면 $t$에 대한 이차방정식이 서로 다른 두 양수인 근을 가져야 한다. $t$의 두 근을 ${AB}라 하면 판별식 $D$가 $D>0$이고 $${SUM}>0$, $${PROD}>0$이어야 한다. 양수인 중근이면 실근이 두 개, 한 근이 $0$이고 다른 근이 양수이면 실근이 세 개이므로 등호를 넣지 않는다.`,
          `${D.text}이다.`,
          `근과 계수의 관계에 따라 ${S.text}이고, ${M.text}이다.`,
          `세 범위의 공통부분을 구하면 ${right}이다.`,
        ],
        wrong: texts(right, setChoices(wrongs)),
      };
    },
    check([f]) {
      const g = asT(`${f}=0`);
      const ps = kSigns(g, (r) => xCount(r) === 4, true);
      const [Dz, Bz, Cz] = zeroRows(g);
      return res(regionText(ps), [...Dz, ...Bz, ...Cz]);
    },
  }),
  spec({
    key: "quartic-no-real-root-integer-count",
    format: "단답형",
    difficulty: "심화하",
    title: "치환한 이차방정식의 근이 모두 음수이거나 허근일 조건과 실근이 없는 사차방정식",
    ability: "reasoning",
    plan: "x^2=t로 놓으면 실근이 없을 조건은 t의 근이 없거나 t의 근이 모두 음수일 조건이므로 두 경우의 범위를 합친다.",
    why: "«실근이 없다»를 t의 근이 허근인 경우와 모두 음수인 경우로 나누어 합쳐야 하고, t=0이면 x=0이 실근이므로 곱의 조건에 등호를 넣지 않는다.",
    concepts: [1],
    pre: [QUARTIC, QUARTIC_COUNT, DISC, VIETA, SOLVE_QUAD],
    prompt: "$x$에 대한 사차방정식 $@=0$이 실근을 갖지 않도록 하는 정수 $k$의 개수를 구하시오.",
    args: [
      [[2, 1, -4], [-1, 1, -6]],
      [[-2, 1, 0], [1, 1, 6]],
      [[4, 1, -4], [-1, 1, -9]],
      [[-6, 1, -4], [3, 1, 0]],
      // 재검토(2026-12-24): 상수 10 이면 판별식의 음수 쪽 끝이 -5/3 이라 둘째 경우를 «D>0»으로 세워도 개수가 같았다.
      [[-6, 1, 0], [3, 1, 14]],
    ] as [B: Co, C: Co][],
    make(B0: Co, C0: Co) {
      const B = coP(B0);
      const C = coP(C0);
      const v = vieta(1, B, C);
      const none = lineK(v.d.poly, "<", v.d.name);
      const Dge = solveK(v.d.poly, ">=");
      const S = lineK(v.S, "<", SUM);
      const M = lineK(v.M, ">", PROD);
      const neg = andAll(Dge, S.set, M.set);
      need(neg.length > 0 && none.set.length > 0, "두 경우가 모두 있어야 합니다.");
      allBind([Dge, S.set, M.set], neg);
      const ans = or(none.set, neg);
      need(bounded(ans), "범위가 끝없습니다.");
      const ks = intsIn(ans);
      need(intsIn(and(ans, solveK(v.M, "<="))).length === 0, "곱이 0 인 끝이 범위에 닿지 않아야 합니다.");
      need(!sameSet(or(none.set, andAll(Dge, S.set, solveK(v.M, ">="))), ans), "곱의 등호가 답을 바꾸지 않습니다.");
      need(intsIn(none.set).length >= 1 && intsIn(neg).length >= 1, "두 경우에 모두 정수가 있어야 합니다.");
      // 재검토(2026-12-24): 판별식의 등호를 틀린 풀이 — 둘째 경우를 «D>0»으로 세워 두 경우의 이음매(D=0)를 빠뜨리거나,
      // 첫째 경우를 «D≤0»으로 세워 양수인 중근을 갖는 k 를 넣은 풀이 — 가운데 하나는 개수가 달라야 한다.
      const seam = intsIn(or(none.set, andAll(solveK(v.d.poly, ">"), S.set, M.set))).length !== ks.length;
      const outer = intsIn(or(solveK(v.d.poly, "<="), neg)).length !== ks.length;
      need(seam || outer, "판별식의 등호가 개수를 가르지 않습니다.");
      return {
        branch: neg[0][0] < none.set[0][0] ? "모두 음수인 범위가 왼쪽" : "모두 음수인 범위가 오른쪽",
        slots: [quartT(B, C)],
        answer: `$${ks.length}$`,
        steps: [
          T_SUB(v.text.replace(/x/g, "t")),
          `그러므로 실근이 없으려면 $t$에 대한 이차방정식이 실근을 갖지 않거나, 실근이 모두 음수여야 한다. $t=0$이 근이면 $x=0$이 실근이므로 두 근의 곱이 $0$인 경우는 넣지 않는다.`,
          `실근을 갖지 않으려면 판별식 $D$가 $D<0$이어야 하므로 ${none.text}이다.`,
          `$t$의 두 근을 ${AB}라 할 때 두 근이 모두 음수이려면 $D\\ge 0$이고 $${SUM}<0$, $${PROD}>0$이어야 한다. $${v.d.name}\\ge 0$에서 ${setT(Dge)}이고, ${S.text}, ${M.text}이므로 공통부분은 ${setT(neg)}이다.`,
          `두 범위를 합치면 ${setT(ans)}이므로 정수 $k$는 ${intList(ks)}이다.`,
        ],
      };
    },
    check([f]) {
      const g = asT(`${f}=0`);
      const ps = kSigns(g, (r) => xCount(r) === 0, true);
      const [Dz, Bz, Cz] = zeroRows(g);
      return res(n(integersIn(ps).length), [...Dz, ...Bz, ...Cz]);
    },
  }),
  spec({
    key: "two-equations-sign-integer-count",
    format: "단답형",
    difficulty: "심화하",
    title: "두 이차방정식의 근의 부호 조건을 함께 만족시키는 정수 k의 개수",
    ability: "reasoning",
    plan: "앞의 방정식은 판별식 · 합 · 곱의 세 조건으로, 뒤의 방정식은 곱과 합의 두 조건으로 범위를 구해 모두의 공통부분에서 정수를 센다.",
    why: "두 방정식에 필요한 조건이 다르다는 것을 가려 앞에는 판별식을 넣고 뒤에는 넣지 않아야 하며, 두 근의 곱이 k의 이차식이라 범위가 두 쪽으로 갈리는 것까지 다섯 범위의 공통부분을 잡아야 한다.",
    concepts: [1, 2],
    pre: [DISC, VIETA, SOLVE_QUAD],
    prompt: `$x$에 대한 이차방정식 $@=0$의 두 근이 모두 양수이고, $x$에 대한 이차방정식 $@=0$의 두 근의 부호가 서로 다르며 음수인 근의 절댓값이 양수인 근보다 크도록 하는 정수 $k$의 개수를 구하시오. ${DOUBLE}`,
    // 검토(2026-12-24): 앞 방정식의 곱이 k 의 일차식이면 그 조건과 뒤 방정식의 합의 조건이 둘 다 k 의 아래쪽 끝을 정해,
    // 한쪽은 늘 논다. 앞 방정식의 곱을 m(k-a)(k-b) 로 두어 곱의 조건이 가운데 구간을 빼게 했다.
    args: [
      [[4, 1, -6], 2, 0, 2, 3, -1, 0],
      [[4, 1, -7], 3, 0, 1, 4, -2, 0],
      [[6, 1, -6], 3, 0, 1, 4, -1, 0],
      [[6, 1, -5], 6, 0, 1, 6, -1, 0],
      [[4, 1, -7], 1, -5, 0, 10, 0, 1],
    ] as [B1: Co, m: number, a: number, b: number, s: number, p: number, q: number][],
    make(B1: Co, m: number, a: number, b: number, s: number, p: number, q: number) {
      // 뒤의 방정식 x^2+(k+s)x-(k-p)(k-q)=0: 곱이 음수인 k 는 p, q 의 바깥이고, 합이 음수인 k 는 -s 보다 크다.
      need(a < b && m > 0, "a<b, m>0 으로 둡니다.");
      const v1 = vieta(1, coP(B1), P.v("k").minus(a).times(P.v("k").minus(b)).times(m));
      const v2 = vieta(1, P.v("k").plus(s), P.v("k").minus(p).times(P.v("k").minus(q)).times(-1));
      const D1 = lineK(v1.d.poly, ">=", v1.d.name);
      const S1 = lineK(v1.S, ">", SUM);
      const M1 = lineK(v1.M, ">", PROD);
      const M2 = lineK(v2.M, "<", PROD2);
      const S2 = lineK(v2.S, "<", SUM2);
      const one = andAll(D1.set, S1.set, M1.set);
      const two = and(M2.set, S2.set);
      const ans = and(one, two);
      // 뒤의 방정식의 두 조건과 앞의 방정식 전체가 범위를 좁혀야 한다(앞의 판별식은 아래에서 정수의 개수로 본다).
      allBind([one, M2.set, S2.set], ans);
      need(p < q, "p<q 로 둡니다.");
      need(bounded(ans), "범위가 끝없습니다.");
      const ks = intsIn(ans);
      need(ks.length >= 2, "정수가 너무 적습니다.");
      // 뒤의 방정식에 판별식을 넣어도 답은 같다(곱이 음수이면 판별식은 양수). 앞의 방정식에서 판별식을 빼면 답이 달라져야 한다.
      need(intsIn(and(and(S1.set, M1.set), two)).length !== ks.length, "판별식이 정수의 개수를 바꾸지 않습니다.");
      // 검토(2026-12-24): 조건 하나를 빼거나 거꾸로 세운 풀이가 같은 개수를 내면 그 조건은 놀고 있다.
      const cnt = (set: typeof ans) => (bounded(set) ? intsIn(set).length : Infinity);
      need(cnt(and(and(D1.set, S1.set), two)) !== ks.length, "앞 방정식의 곱의 조건이 정수의 개수를 바꾸지 않습니다.");
      need(cnt(and(one, M2.set)) !== ks.length, "절댓값의 조건이 정수의 개수를 바꾸지 않습니다.");
      need(cnt(andAll(one, M2.set, solveK(v2.S, ">"))) !== ks.length, "절댓값의 조건을 거꾸로 세워도 개수가 같습니다.");
      need(cnt(and(one, S2.set)) !== ks.length, "뒤 방정식의 곱의 조건이 정수의 개수를 바꾸지 않습니다.");
      need(cnt(and(and(D1.set, M1.set), two)) !== ks.length, "앞 방정식의 합의 조건이 정수의 개수를 바꾸지 않습니다.");
      need(cnt(and(andAll(solveK(v1.d.poly, ">"), S1.set, M1.set), two)) !== ks.length, "판별식의 등호가 정수의 개수를 바꾸지 않습니다.");
      return {
        branch: intsIn(minusSet(and(one, S2.set), ans)).length === 1 ? "곱의 조건이 정수 하나를 뺌" : "곱의 조건이 정수 여럿을 뺌",
        slots: [v1.text, v2.text],
        answer: `$${ks.length}$`,
        steps: [
          `이차방정식 $${v1.text}=0$의 두 근을 ${AB}라 하면 두 근이 모두 양수이려면 판별식 $D$가 $D\\ge 0$이고 $${SUM}>0$, $${PROD}>0$이어야 한다. ${D1.text}이고, ${S1.text}, ${M1.text}이므로 공통부분은 ${setT(one)}이다.`,
          `이차방정식 $${v2.text}=0$의 두 근을 $\\gamma$, $\\delta$라 하면 두 근의 부호가 서로 다르려면 $${PROD2}<0$이어야 하고, 이때 판별식은 저절로 양수이다. 음수인 근의 절댓값이 더 크므로 $${SUM2}<0$이다.`,
          `${M2.text}이고, ${S2.text}이므로 공통부분은 ${setT(two)}이다.`,
          `두 범위의 공통부분은 ${setT(ans)}이므로 정수 $k$는 ${intList(ks)}이다.`,
        ],
      };
    },
    check([f1, f2]) {
      const [g1, g2] = [readEq(`${f1}=0`), readEq(`${f2}=0`)];
      const [t1, t2] = [tri(g1), tri(g2)];
      const opp = (r: RootSigns) => r.kind === "roots" && r.signs.join() === "-1,1" && r.abs < 0;
      const at = (t: [Sum, Sum, Sum], v: ReturnType<typeof Qn>) => rootSigns([atK(t[0], v), atK(t[1], v), atK(t[2], v)]);
      const events = [t1, t2].flatMap(([A, B, C]) => [A, B, C, minus(times(scale(A, 4), C), times(B, B))]);
      const ps = region((v) => bothOf(1)(at(t1, v)) && opp(at(t2, v)), events);
      return res(n(integersIn(ps).length), [
        ...zeroRows(g1).flat(),
        ...zerosOf(t2[1]).exact.map(rat),
        ...zerosOf(t2[2]).exact.map(rat),
        eq(SUM2, scale(t2[1], -1)),
      ]);
    },
  }),
  spec({
    key: "letter-leading-equation-all-roots-sign-written",
    format: "서술형",
    difficulty: "심화하",
    title: "이차항의 계수가 0인 경우까지 보는 방정식의 실근이 모두 양수 또는 음수일 조건",
    ability: "reasoning",
    plan: "이차항의 계수가 0인 k에서는 일차방정식의 근을 직접 보고, 그 밖의 k에서는 판별식 · 합 · 곱의 세 범위를 구해 두 경우를 합친다.",
    why: "«방정식»이므로 일차방정식이 되는 k를 따로 따져야 하고, 이차방정식인 경우에는 분수 꼴의 합과 곱을 분모의 부호까지 보아 풀어야 한다.",
    concepts: [1],
    pre: [DISC_K, VIETA_K, SOLVE_QUAD],
    prompt: [
      `$x$에 대한 방정식 $@=0$이 실근을 갖고, 그 실근이 모두 양수가 되도록 하는 실수 $k$의 값의 범위를 구하고, 그 과정을 서술하시오. ${DOUBLE}`,
      `$x$에 대한 방정식 $@=0$이 실근을 갖고, 그 실근이 모두 음수가 되도록 하는 실수 $k$의 값의 범위를 구하고, 그 과정을 서술하시오. ${DOUBLE}`,
    ],
    args: [
      // 검토(2026-12-24): 일차방정식이 되는 k 가 답에 드는 문항만 둔다(빼먹은 풀이 · 판별식의 등호를 뺀 풀이가 답을 못 낸다).
      // 재검토(2026-12-24): 곱의 조건이 놀던 두 문항(음수 꼴)을 바꾸었다. 음수 꼴은 이 식의 꼴에서 곱이 범위를 좁히는 것이 없다.
      [1, -3, -1, 2],
      [1, -5, -3, 1],
      [1, 1, -5, -7],
      [1, 0, 3, 5],
      [1, -5, -1, 1],
    ] as [s: 1 | -1, a: number, b: number, c: number][],
    make(s: 1 | -1, a: number, b: number, c: number) {
      // (k-a)x^2-2(k-b)x+k-c=0. k=a 이면 -2(a-b)x+a-c=0
      need(a !== b && a !== c, "일차방정식이 서지 않습니다.");
      const A = P.v("k").minus(a);
      const B = P.v("k").minus(b).times(-2);
      const C = P.v("k").minus(c);
      const d = discP(A, B, C);
      need(d.poly.deg("k") === 1, "판별식이 일차식이 아닙니다.");
      const x0 = (a - c) / (2 * (a - b));
      const take = Math.sign(x0) === s;
      const D = solveK(d.poly, ">=");
      const S = fracLine(SUM, B.times(-1), A, s > 0 ? ">" : "<");
      const M = fracLine(PROD, C, A, ">");
      const quad = andAll(D, S.set, M.set);
      need(quad.length > 0 && !sameSet(and(S.set, M.set), quad), "판별식이 범위를 좁히지 않습니다.");
      // 검토(2026-12-24): 곱의 조건도 범위를 좁혀야 한다(빼도 답이 그대로이면 노는 조건이다).
      // 합의 조건은 이 꼴에서 빼면 답이 그대로인 문항뿐이라(판별식이 일차식) 부호를 거꾸로 하면 답이 바뀌는 것으로 지킨다.
      need(!sameSet(and(D, S.set), quad), "곱의 조건이 범위를 좁히지 않습니다.");
      need(sameSet(and(D, M.set), quad), "합의 조건이 이미 성립한다고 적을 수 없습니다.");
      // 분모를 따지지 않은 풀이는 다른 범위를 낸다.
      need(!sameSet(andAll(D, solveK(B.times(-s), ">"), solveK(C, ">")), quad), "분모의 부호가 답을 가르지 않습니다.");
      const ans = take ? or(quad, point(a)) : quad;
      need(ans.every(([lo, , hi]) => lo < hi), "한 점만 떨어진 범위입니다.");
      need(!sameSet(ans, quad) === take, "k=a 가 답을 바꾸어야 합니다.");
      // 검토(2026-12-24): 기준 1 · 2 의 흔한 오류(k=a 를 안 봄 · 판별식의 등호를 뺌)가 답을 내면 안 된다.
      need(take, "일차방정식인 k 가 답에 들어야 합니다(빼먹으면 답이 달라지도록).");
      const strict = andAll(solveK(d.poly, ">"), S.set, M.set);
      need(!sameSet(take ? or(strict, point(a)) : strict, ans), "판별식의 등호가 답을 가르지 않습니다.");
      const right = setT(ans);
      const lin = eqT(P.num(0), P.num(-2 * (a - b)), P.num(a - c)).replace(/^\+/, "");
      const x0T = Number.isInteger(x0) ? `${x0}` : x0 < 0 ? `-\\dfrac{${Math.abs(a - c) / g2(a - c, 2 * (a - b))}}{${Math.abs(2 * (a - b)) / g2(a - c, 2 * (a - b))}}` : `\\dfrac{${Math.abs(a - c) / g2(a - c, 2 * (a - b))}}{${Math.abs(2 * (a - b)) / g2(a - c, 2 * (a - b))}}`;
      return {
        // 검토(2026-12-24) 뒤 다섯 문항이 모두 두 구간이라, 일차방정식인 k 가 이은 구간의 어느 끝에 붙는지로 가른다.
        branch: ans.some(([, , hi]) => hi === a) ? "일차방정식인 k가 구간의 오른쪽 끝" : "일차방정식인 k가 구간의 왼쪽 끝",
        form: s > 0 ? 0 : 1,
        slots: [eqT(A, B, C)],
        answer: right,
        steps: [
          `$k=${a}$이면 일차방정식이고, $k\\ne ${a}$이면 이차방정식이므로 두 경우로 나눈다. 이차방정식의 두 근 ${AB}가 모두 ${word(s)}이려면 $D\\ge 0$, $${SUM}${s > 0 ? ">" : "<"}0$, $${PROD}>0$이어야 한다.`,
          [
            `$k=${a}$이면 $${lin}=0$에서 $x=${x0T}$이다. 실근이 ${take ? `${word(s)}이므로 $k=${a}$는 조건에 맞는다` : `${word(-s)}이므로 $k=${a}$는 조건에 맞지 않는다`}.`,
            `$k=${a}$인 경우를 나누었으나 실근의 부호를 판단하지 못했다.`,
            "일차항의 계수와 상수항의 부호로 근의 부호를 판단해도 된다.",
            `이차방정식으로만 보아 $k=${a}$인 경우를 따지지 않았다.`,
          ],
          [
            `$k\\ne ${a}$일 때 $${d.name}=${d.chain}\\ge 0$에서 ${setT(D)}이다.`,
            "판별식을 세웠으나 범위를 구하지 못했다.",
            "그래프가 $x$축과 만나거나 접할 조건으로 세워도 된다.",
            `중근을 빼고 $${d.name}>0$으로 놓았다.`,
          ],
          [
            `근과 계수의 관계에서 $${SUM}=${fracT(B.times(-1), A)}${s > 0 ? ">" : "<"}0$, $${PROD}=${fracT(C, A)}>0$이다. 분수의 부호는 분모와 분자의 곱의 부호와 같으므로 $${factorK(B.times(-1).times(A))}${s > 0 ? ">" : "<"}0$에서 ${setT(S.set)}이고, $${factorK(C.times(A))}>0$에서 ${setT(M.set)}이다.`,
            "합과 곱 가운데 하나만 분모의 부호까지 따졌다.",
            // 공개 전 재검토(2026-12-24): 기준 2 가 그래프를 허용하므로 기준 3 에도 그래프로 푸는 자리를 둔다.
            "분모의 부호로 경우를 나누어 풀어도 되고, 그래프의 축의 위치를 $0$과 견주고 $x=0$에서의 함숫값과 이차항의 계수의 부호를 견주어 풀어도 된다.",
            "분모의 부호를 따지지 않고 분자의 부호만으로 범위를 세웠다.",
          ],
          // 공개 전 재검토(2026-12-24): 이 꼴(판별식이 일차식)에서는 판별식 · 곱 · 합이 함께 범위를 좁히는 계수가 없어
          // (a, b 는 -8~8, c 는 -9~9 에서 모두 찾았다) 합의 조건이 이미 성립함을 해설에 적는다.
          `판별식과 곱의 두 범위의 공통부분 ${setT(and(D, M.set))}에서는 합의 조건도 이미 성립하므로, 합의 조건은 범위를 더 좁히지 않는다.`,
          take
            ? `따라서 세 범위의 공통부분 ${setT(quad)}에 $k=${a}$를 더하면 ${right}이다.`
            : `따라서 $k=${a}$는 넣지 않으므로 구하는 범위는 세 범위의 공통부분 ${right}이다.`,
        ],
      };
    },
    check([f], form) {
      const g = readEq(`${f}=0`);
      const s = form ? -1 : 1;
      const ps = kSigns(g, (r) => r.kind === "roots" && r.signs.every((x) => x === s), false);
      const [A, B, C] = tri(g);
      const az = zerosOf(A).exact;
      const lin = az.map((k) => eq("x", atK(C, k).neg().div(atK(B, k))));
      const Dz = zerosOf(minus(times(B, B), scale(times(A, C), 4))).exact.map(rat);
      return res(regionText(ps), lin, Dz, [...zerosOf(B).exact.map(rat), ...zerosOf(C).exact.map(rat), ...az.map(rat)]);
    },
  }),
  spec({
    key: "opposite-signs-abs-sum-value-written",
    format: "서술형",
    difficulty: "심화하",
    title: "부호가 서로 다른 두 근의 절댓값의 합이 주어진 이차방정식의 k",
    ability: "reasoning",
    plan: "두 근의 부호가 서로 다르면 절댓값의 합은 큰 근에서 작은 근을 뺀 값이므로, 두 근의 차의 제곱을 합과 곱으로 나타내 k의 후보를 구하고 곱의 부호로 거른다.",
    why: "절댓값의 합을 부호를 써서 두 근의 차로 바꾸어야 하고, 구한 후보 가운데 두 근의 부호가 같은 것을 까닭과 함께 버려야 한다.",
    concepts: [2],
    pre: [VIETA, SOLVE_QUAD],
    prompt: "$x$에 대한 이차방정식 $@=0$의 두 근의 부호가 서로 다르고 두 근의 절댓값의 합이 $@$일 때, 실수 $k$의 값을 구하고, 그 과정을 서술하시오.",
    args: [
      [-2, 2, -4, 1],
      [-2, -2, -5, 2],
      [-2, 3, -5, -3],
      [1, -3, 6, 4],
      [-2, 1, -3, -6],
    ] as [b: number, c: number, e: number, r: number][],
    make(b: number, c: number, e: number, r: number) {
      // α+β = k+b, αβ = ck+e. (β-α)^2 = (α+β)^2-4αβ = m^2
      const S = P.v("k").plus(b);
      const M = P.v("k").times(c).plus(e);
      const K = S.times(S).minus(M.times(4));
      const at = (k: number) => M.put("k", k).n;
      need(at(r) < 0, "후보에서 두 근의 부호가 다르지 않습니다.");
      const m2 = K.put("k", r).n;
      const m = Math.sqrt(m2);
      need(Number.isInteger(m) && m > 0, "절댓값의 합이 정수가 아닙니다.");
      const poly = K.minus(m2);
      const rs = kroots(poly);
      need(rs.length === 2 && rs[0] !== rs[1], "후보가 둘이 아닙니다.");
      const other = rs[0] === r ? rs[1] : rs[0];
      need(at(other) > 0, "다른 후보에서 두 근의 부호가 같아야 합니다.");
      const Mset = solveK(M, "<");
      return {
        branch: r < other ? "작은 후보가 남음" : "큰 후보가 남음",
        slots: [eqT(P.num(1), S.times(-1), M), m],
        answer: `$k=${r}$`,
        steps: [
          `두 근을 $\\alpha$, $\\beta$ $(\\alpha<\\beta)$라 하면 두 근의 부호가 서로 다르므로 $\\alpha<0<\\beta$이고 $${PROD}<0$이다. 그러므로 $|\\alpha|+|\\beta|=-\\alpha+\\beta=\\beta-\\alpha$이다.`,
          [
            `근과 계수의 관계에 따라 $${SUM}=${S.tex}$, $${PROD}=${M.tex}$이므로 $(\\beta-\\alpha)^2=(${SUM})^2-4${PROD}=(${S.tex})^2-4(${M.tex})=${K.tex}$이다. $\\beta-\\alpha=${m}$이므로 $${K.tex}=${m2}$, 곧 $${factorK(poly)}=0$에서 $k=${Math.min(...rs)}$ 또는 $k=${Math.max(...rs)}$이다.`,
            "절댓값의 합을 두 근의 차로 바꾸었으나 $k$의 값을 구하지 못했다.",
            `근의 공식으로 두 근을 나타내면 두 근의 차는 판별식의 양의 제곱근이므로 $D=${m2}$로 놓아도 같은 식을 얻는다.`,
            `$|\\alpha|+|\\beta|$를 $${SUM}$로 보아 $${S.tex}=${m}$으로 풀었다.`,
          ],
          [
            `두 근의 부호가 서로 다를 조건은 $${PROD}<0$, 곧 ${`$${M.tex}<0$` === setT(Mset) ? setT(Mset) : `$${M.tex}<0$에서 ${setT(Mset)}`}이다. 이때 판별식은 $(${SUM})^2-4${PROD}>0$이므로 두 근은 실수이다.`,
            "두 근의 부호 조건을 세웠으나 $k$의 범위를 구하지 못했다.",
            "구한 두 값을 방정식에 넣어 두 근을 직접 구한 뒤 부호를 확인해도 된다.",
            `두 근의 부호가 서로 다를 조건을 $${PROD}>0$으로 놓았다.`,
          ],
          [
            `$k=${r}$이면 $${PROD}=${at(r)}<0$이므로 조건에 맞는다. $k=${other}$이면 $${PROD}=${at(other)}>0$이어서 두 근의 부호가 같으므로 버린다.`,
            "두 후보 가운데 하나를 버렸으나 그 까닭을 밝히지 않았다.",
            `$k=${other}$일 때의 방정식을 풀어 두 근의 부호가 같음을 보여도 된다. 앞에서 구한 범위 ${setT(Mset)}에 $k=${other}$가 들지 않으므로 버린다고 해도 된다.`,
            "구한 두 값을 모두 답으로 적었다.",
          ],
          `따라서 $k=${r}$이다.`,
        ],
      };
    },
    check([f, m]) {
      const g = readEq(`${f}=0`);
      const [A, B, C] = tri(g);
      // 두 근의 차는 √D/|A| 이므로 부호가 다른 두 근의 절댓값의 합이 m 이면 D = m^2 A^2(A=1).
      const D = minus(times(B, B), scale(times(A, C), 4));
      const ks = zerosOf(minus(D, n(Number(m) ** 2))).exact;
      need(ks.length === 2, "후보가 둘이 아닙니다.");
      const good = ks.filter((k) => {
        const r = rootSigns([atK(A, k), atK(B, k), atK(C, k)]);
        return r.kind === "roots" && r.signs.join() === "-1,1";
      });
      need(good.length === 1, "하나로 정해지지 않습니다.");
      return res(`$k=${qTex(good[0])}$`, [...ks.map(rat), eq(SUM, scale(B, -1))], zerosOf(C).exact.map(rat), [rat(good[0])]);
    },
  }),
];

const SUM2 = "\\gamma+\\delta";
const PROD2 = "\\gamma\\delta";
function g2(a: number, b: number): number {
  return b === 0 ? Math.abs(a) : g2(b, a % b);
}
