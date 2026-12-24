/**
 * HC10231 이차방정식의 실근의 부호 — 기본.
 *
 * 두 근이 모두 양수 · 모두 음수일 조건(판별식 · 두 근의 합 · 두 근의 곱)과 두 근의 부호가 서로 다를 조건(두 근의 곱)을
 * 다룬다. 중근은 발문에 «두 근이 같은 것으로 본다»를 적고, «서로 다른 두 실근»이면 판별식에 등호를 넣지 않는다.
 */
import { coef, minus, n, need, rat, res, scale, times, type Sum } from "../../check";
import { spec, type HighSpec } from "../../spec";
import { integersIn, kSigns, readEq, regionText, twoSigns, zerosOf, type RootSigns } from "./check";
import { P, coP, texts, type Co } from "./kit";
import {
  AB,
  DISC,
  PROD,
  SOLVE_QUAD,
  SUM,
  VIETA,
  and,
  andAll,
  ft,
  intsIn,
  lineK,
  sameSet,
  setT,
  solveK,
  vieta,
  type KSet,
} from "./c31kit";

export const DOUBLE = "(단, 중근은 두 근이 같은 것으로 본다.)";
/** 두 근(중근이면 같은 두 근)이 모두 부호 s 인가 */
export const bothOf = (s: number, strict = false) => (r: RootSigns) => {
  const t = twoSigns(r);
  return !!t && t[0] === s && t[1] === s && !(strict && r.kind === "roots" && r.double);
};
/** 검산 쪽: 이차항 · 일차항 · 상수항의 계수와 판별식의 분자가 0 이 되는 k(해설에 적힌 범위의 끝) */
export function edges(text: string): ReturnType<typeof rat>[] {
  const f = readEq(text);
  const out: ReturnType<typeof rat>[] = [];
  const seen = new Set<string>();
  for (const e of edgeSums(f))
    for (const v of zerosOf(e).exact)
      if (!seen.has(v.toString())) {
        seen.add(v.toString());
        out.push(rat(v));
      }
  return out;
}
const edgeSums = (f: Sum): Sum[] => {
  const [A, B, C] = [coef(f, "x", 2), coef(f, "x", 1), coef(f, "x", 0)];
  return [B, C, minus(times(scale(A, 4), C), times(B, B))];
};
/** 저작 쪽: 판별식 · 합 · 곱의 세 범위 */
export function three(B: P, C: P, s: 1 | -1, strict = false) {
  const v = vieta(1, B, C);
  const D = lineK(v.d.poly, strict ? ">" : ">=", v.d.name);
  const S = lineK(v.S, s > 0 ? ">" : "<", SUM);
  const M = lineK(v.M, ">", PROD);
  return { v, D, S, M, ans: andAll(D.set, S.set, M.set) };
}
const word = (s: number) => (s > 0 ? "양수" : "음수");
/** 세 조건이 모두 범위를 좁히는가(하나를 빼면 답이 달라진다) */
export function allBind(sets: readonly KSet[], ans: KSet) {
  sets.forEach((_, i) => need(!sameSet(andAll(...sets.filter((__, j) => j !== i)), ans), `조건 ${i + 1}이 범위를 좁히지 않습니다.`));
}

export const c31a: readonly HighSpec[] = [
  /* ── 기본 ── */
  spec({
    key: "both-same-sign-range",
    format: "객관식",
    difficulty: "기본",
    title: "두 근이 모두 양수 또는 모두 음수인 이차방정식과 k의 범위",
    ability: "calculation",
    plan: "두 근이 실수일 조건을 판별식으로, 두 근의 부호를 두 근의 합과 곱의 부호로 옮겨 세 범위의 공통부분을 구한다.",
    why: "판별식 · 두 근의 합 · 두 근의 곱에서 범위 셋을 구해 공통부분을 잡으면 된다.",
    concepts: [1],
    pre: [DISC, VIETA, SOLVE_QUAD],
    prompt: [
      `$x$에 대한 이차방정식 $@=0$의 두 근이 모두 양수가 되도록 하는 실수 $k$의 값의 범위는? ${DOUBLE}`,
      `$x$에 대한 이차방정식 $@=0$의 두 근이 모두 음수가 되도록 하는 실수 $k$의 값의 범위는? ${DOUBLE}`,
    ],
    args: [
      [1, [-2, 1, -1], [-1, 1, -7]],
      // 검토(2026-12-24): 두 근의 합 2m · 곱 am+b 로 쓸 때 b/a^2 이 같은 문항은 같은 문항이다. 이 유형과 서술형 짝의 열 문항이 모두 다르다.
      [-1, [2, 1, -4], [-1, 1, -34]],
      // 공개 전 재검토(2026-12-24): 앞 판(상수 19)은 단답형(15번)의 k 를 옮긴 것과 같은 방정식이었다.
      [1, [-4, 1, 2], [-1, 1, -37]],
      [-1, [2, 1, 2], [-1, 1, -10]],
      [1, [-2, 1, 3], [-2, 1, -1]],
    ] as [s: 1 | -1, B: Co, C: Co][],
    make(s: 1 | -1, B0: Co, C0: Co) {
      const t = three(coP(B0), coP(C0), s);
      const { v, D, S, M, ans } = t;
      allBind([D.set, S.set, M.set], ans);
      const right = setT(ans);
      const wrongs: [KSet, string][] = [
        [and(S.set, M.set), "두 근의 합과 곱의 부호만 보고 두 근이 실수일 조건(판별식)을 빠뜨렸다."],
        [and(D.set, M.set), `두 근의 곱이 양수인 것만으로 두 근이 모두 ${word(s)}라고 보고 두 근의 합의 조건을 빠뜨렸다.`],
        [and(D.set, S.set), "판별식과 두 근의 합의 조건만 세우고 두 근의 곱의 조건을 빠뜨렸다."],
        [andAll(solveK(v.d.poly, ">"), S.set, M.set), "중근도 두 근이 같은 것으로 보는데 판별식을 $D>0$으로 놓아 중근이 되는 $k$를 뺐다."],
        [andAll(D.set, solveK(v.S, s > 0 ? "<" : ">"), M.set), `두 근의 합의 부호를 거꾸로 세워 두 근이 모두 ${word(-s)}일 범위를 구했다.`],
        [andAll(solveK(v.d.poly, "<"), S.set, M.set), "판별식의 부등식을 거꾸로 풀었다."],
      ];
      return {
        branch: s > 0 ? "두 근이 모두 양수" : "두 근이 모두 음수",
        form: s > 0 ? 0 : 1,
        slots: [v.text],
        answer: right,
        steps: [
          `두 근을 ${AB}라 하면 두 근이 모두 ${word(s)}이려면 두 근이 실수이고 $${SUM}${s > 0 ? ">" : "<"}0$, $${PROD}>0$이어야 한다. 중근일 때도 두 근이 같은 ${word(s)}이면 되므로 판별식 $D$는 $D\\ge 0$이다.`,
          `${D.text}이다.`,
          `근과 계수의 관계에 따라 ${S.text}이고, ${M.text}이다.`,
          `세 범위의 공통부분을 구하면 ${right}이다.`,
        ],
        wrong: texts(right, setChoices(wrongs)),
      };
    },
    check([f], form) {
      const text = `${f}=0`;
      const ps = kSigns(readEq(text), bothOf(form ? -1 : 1), true);
      return res(regionText(ps), edges(text));
    },
  }),
  spec({
    key: "opposite-signs-larger-abs-range",
    format: "객관식",
    difficulty: "기본",
    title: "부호가 서로 다른 두 근의 절댓값의 대소와 k의 범위",
    ability: "understanding",
    plan: "두 근의 곱이 음수일 조건에 절댓값의 대소를 두 근의 합의 부호로 옮긴 조건을 더한다.",
    why: "두 근의 곱과 합의 부호 조건 두 개의 공통부분을 구하면 된다.",
    concepts: [2],
    pre: [VIETA, SOLVE_QUAD],
    prompt: [
      "$x$에 대한 이차방정식 $@=0$의 두 근의 부호가 서로 다르고, 음수인 근의 절댓값이 양수인 근보다 크도록 하는 실수 $k$의 값의 범위는?",
      "$x$에 대한 이차방정식 $@=0$의 두 근의 부호가 서로 다르고, 양수인 근이 음수인 근의 절댓값보다 크도록 하는 실수 $k$의 값의 범위는?",
    ],
    args: [
      [-1, [1, 1, -3], [1, 1, -5]],
      [1, [-1, 1, 4], [2, 1, -1]],
      [-1, [-1, 1, -2], [-1, 1, 5]],
      [1, [1, 1, -5], [-2, 1, -2]],
      [-1, [-1, 1, -3], [-2, 1, -1]],
    ] as [s: 1 | -1, B: Co, C: Co][],
    make(s: 1 | -1, B0: Co, C0: Co) {
      const v = vieta(1, coP(B0), coP(C0));
      const M = lineK(v.M, "<", PROD);
      const S = lineK(v.S, s > 0 ? ">" : "<", SUM);
      const ans = and(M.set, S.set);
      allBind([M.set, S.set], ans);
      const right = setT(ans);
      const neg = s < 0;
      return {
        branch: neg ? "음수인 근의 절댓값이 더 큼" : "양수인 근의 절댓값이 더 큼",
        form: neg ? 0 : 1,
        slots: [v.text],
        answer: right,
        steps: [
          `작은 근을 $\\alpha$, 큰 근을 $\\beta$라 하면 두 근의 부호가 서로 다르므로 $\\alpha<0<\\beta$이고 $${PROD}<0$이다. 이때 판별식은 $D=(${SUM})^2-4${PROD}>0$이므로 두 근이 실수일 조건은 따로 따지지 않아도 된다.`,
          neg
            ? `음수인 근의 절댓값이 더 크면 $-\\alpha>\\beta$, 곧 $${SUM}<0$이다.`
            : `양수인 근이 음수인 근의 절댓값보다 크면 $\\beta>-\\alpha$, 곧 $${SUM}>0$이다.`,
          `근과 계수의 관계에 따라 ${M.text}이고, ${S.text}이다.`,
          `두 범위의 공통부분을 구하면 ${right}이다.`,
        ],
        wrong: texts(
          right,
          setChoices([
            [M.set, "두 근의 부호가 서로 다를 조건만 세우고 절댓값의 대소를 따지지 않았다."],
            [and(M.set, solveK(v.S, neg ? ">" : "<")), "절댓값이 더 큰 근을 거꾸로 보고 두 근의 합의 부호를 반대로 세웠다."],
            [and(solveK(v.M, "<="), S.set), "두 근의 곱이 $0$인 경우까지 넣어 한 근이 $0$이 되는 $k$를 범위에 넣었다."],
            [and(M.set, solveK(v.S, neg ? "<=" : ">=")), "두 근의 절댓값이 같아지는 경우까지 넣었다."],
            [S.set, "두 근의 합의 조건만 세우고 두 근의 곱이 음수일 조건을 빠뜨렸다."],
          ]),
        ),
      };
    },
    check([f], form) {
      const text = `${f}=0`;
      const g = readEq(text);
      const ps = kSigns(g, (r) => r.kind === "roots" && r.signs.join() === "-1,1" && r.abs === (form ? 1 : -1), true);
      const [, Bz, Cz] = zeroRows(g);
      return res(regionText(ps), [...Bz, ...Cz]);
    },
  }),
  spec({
    key: "distinct-same-sign-integer-count",
    format: "단답형",
    difficulty: "기본",
    title: "서로 다른 두 실근이 모두 양수 또는 음수가 되는 정수 k의 개수",
    ability: "calculation",
    plan: "서로 다른 두 실근이므로 판별식이 양수일 조건을 세우고, 두 근의 합과 곱의 부호 조건과의 공통부분에서 정수를 센다.",
    why: "판별식에 등호를 넣지 않는 것만 가리면 범위 세 개의 공통부분에서 정수를 세면 된다.",
    concepts: [1],
    pre: [DISC, VIETA, SOLVE_QUAD],
    prompt: [
      "$x$에 대한 이차방정식 $@=0$이 서로 다른 두 양의 실근을 갖도록 하는 정수 $k$의 개수를 구하시오.",
      "$x$에 대한 이차방정식 $@=0$이 서로 다른 두 음의 실근을 갖도록 하는 정수 $k$의 개수를 구하시오.",
    ],
    args: [
      [1, [-4, 1, -1], [-2, 1, -11]],
      [-1, [2, 1, 1], [-3, 1, -5]],
      [1, [-2, 1, 1], [-4, 1, -14]],
      [-1, [4, 1, -2], [-4, 1, -8]],
      [1, [-4, 1, -2], [-1, 1, -20]],
    ] as [s: 1 | -1, B: Co, C: Co][],
    make(s: 1 | -1, B0: Co, C0: Co) {
      const { v, D, S, M, ans } = three(coP(B0), coP(C0), s, true);
      allBind([D.set, S.set, M.set], ans);
      const ks = intsIn(ans);
      need(ks.length >= 2, "정수가 너무 적습니다.");
      const loose = intsIn(andAll(solveK(v.d.poly, ">="), S.set, M.set));
      need(loose.length !== ks.length, "판별식의 등호가 답을 가르지 않습니다.");
      return {
        branch: s > 0 ? "서로 다른 두 양의 실근" : "서로 다른 두 음의 실근",
        form: s > 0 ? 0 : 1,
        slots: [v.text],
        answer: `$${ks.length}$`,
        steps: [
          `두 근을 ${AB}라 하면 서로 다른 두 실근이므로 판별식 $D$는 $D>0$이고, 두 근이 모두 ${word(s)}이므로 $${SUM}${s > 0 ? ">" : "<"}0$, $${PROD}>0$이다.`,
          `${D.text}이다. 판별식이 $0$이면 중근이므로 등호는 넣지 않는다.`,
          `근과 계수의 관계에 따라 ${S.text}이고, ${M.text}이다.`,
          `세 범위의 공통부분은 ${setT(ans)}이므로 정수 $k$는 ${intList(ks)}이다.`,
        ],
      };
    },
    check([f], form) {
      const text = `${f}=0`;
      const ps = kSigns(readEq(text), bothOf(form ? -1 : 1, true), true);
      return res(n(integersIn(ps).length), edges(text));
    },
  }),
  spec({
    key: "same-sign-quadratic-product-integer-sum",
    format: "단답형",
    difficulty: "기본",
    title: "상수항이 k의 이차식일 때 두 근이 모두 양수 또는 음수인 정수 k의 합",
    ability: "calculation",
    plan: "판별식은 k의 일차식, 두 근의 곱은 k의 이차식이 되므로 각각 풀어 두 근의 합의 조건과 함께 공통부분을 잡는다.",
    why: "판별식이 일차식으로 줄어드는 것을 보고 세 범위의 공통부분에서 정수를 모으면 된다.",
    concepts: [1],
    pre: [DISC, VIETA, SOLVE_QUAD],
    prompt: [
      `$x$에 대한 이차방정식 $@=0$의 두 근이 모두 양수가 되도록 하는 모든 정수 $k$의 값의 합을 구하시오. ${DOUBLE}`,
      `$x$에 대한 이차방정식 $@=0$의 두 근이 모두 음수가 되도록 하는 모든 정수 $k$의 값의 합을 구하시오. ${DOUBLE}`,
    ],
    args: [
      // 검토(2026-12-24): 판별식의 끝 k 가 정수이고 0 이 아니어서 D>0 으로 풀면 합이 달라진다.
      [1, 0, -4, 2],
      [-1, 6, -10, -3],
      [1, 3, -6, -1],
      [-1, -7, -5, 11],
      [1, 1, -16, 5],
    ] as [s: 1 | -1, b: number, p: number, q: number][],
    make(s: 1 | -1, b: number, p: number, q: number) {
      const B = P.v("k").plus(b).times(-2 * s);
      const C = P.v("k").minus(p).times(P.v("k").minus(q));
      const { v, D, S, M, ans } = three(B, C, s);
      need(v.d.poly.deg("k") === 1, "판별식이 일차식이 아닙니다.");
      allBind([D.set, S.set, M.set], ans);
      const ks = intsIn(ans);
      need(ks.length >= 2, "정수가 너무 적습니다.");
      const total = ks.reduce((x, y) => x + y, 0);
      const sumOf = (set: KSet) => intsIn(set).reduce((x, y) => x + y, 0);
      need(sumOf(andAll(solveK(v.d.poly, ">"), S.set, M.set)) !== total, "판별식의 등호가 답을 가르지 않습니다.");
      need(sumOf(andAll(D.set, S.set, solveK(v.M, ">="))) !== total, "곱의 등호가 답을 가르지 않습니다.");
      return {
        branch: s > 0 ? "두 근이 모두 양수" : "두 근이 모두 음수",
        form: s > 0 ? 0 : 1,
        slots: [v.text],
        answer: `$${total}$`,
        steps: [
          `두 근을 ${AB}라 하면 두 근이 모두 ${word(s)}이려면 판별식 $D$가 $D\\ge 0$이고 $${SUM}${s > 0 ? ">" : "<"}0$, $${PROD}>0$이어야 한다. 중근이어도 두 근이 같은 ${word(s)}이면 되므로 판별식에 등호를 넣는다.`,
          `$${v.d.name}=${v.d.chain}\\ge 0$에서 ${setT(D.set)}이다.`,
          `근과 계수의 관계에 따라 ${S.text}이고, ${M.text}이다.`,
          `세 범위의 공통부분은 ${setT(ans)}이므로 정수 $k$는 ${intList(ks)}이고, 그 합은 $${total}$이다.`,
        ],
      };
    },
    check([f], form) {
      const text = `${f}=0`;
      const ks = integersIn(kSigns(readEq(text), bothOf(form ? -1 : 1), true));
      return res(n(ks.reduce((x, y) => x + y, 0)), edges(text));
    },
  }),
  spec({
    key: "both-same-sign-range-written",
    format: "서술형",
    difficulty: "기본",
    title: "두 근이 모두 양수 또는 모두 음수일 조건을 세 가지로 세워 k의 범위 구하기",
    ability: "reasoning",
    plan: "두 근이 실수일 조건, 두 근의 합의 부호, 두 근의 곱의 부호를 각각 범위로 구하고 공통부분을 잡는다.",
    why: "세 조건을 빠짐없이 세우고 판별식의 등호를 중근으로 설명하면 된다.",
    concepts: [1],
    pre: [DISC, VIETA, SOLVE_QUAD],
    prompt: [
      `$x$에 대한 이차방정식 $@=0$의 두 근이 모두 양수가 되도록 하는 실수 $k$의 값의 범위를 구하고, 그 과정을 서술하시오. ${DOUBLE}`,
      `$x$에 대한 이차방정식 $@=0$의 두 근이 모두 음수가 되도록 하는 실수 $k$의 값의 범위를 구하고, 그 과정을 서술하시오. ${DOUBLE}`,
    ],
    args: [
      // 재검토(2026-12-24): 상수 22 는 단답형(12번)의 k 를 옮기고 x 의 부호를 바꾼 것과 같은 방정식이었다.
      [-1, [4, 1, -4], [-1, 1, -18]],
      [1, [-4, 1, -1], [-1, 1, -6]],
      [-1, [4, 1, -3], [-2, 1, -24]],
      [1, [-2, 1, -5], [-4, 1, -40]],
      [-1, [2, 1, 2], [-4, 1, -1]],
    ] as [s: 1 | -1, B: Co, C: Co][],
    make(s: 1 | -1, B0: Co, C0: Co) {
      const { v, D, S, M, ans } = three(coP(B0), coP(C0), s);
      allBind([D.set, S.set, M.set], ans);
      const right = setT(ans);
      const r = ans[0][0];
      need(ans.length === 1 && ans[0][1] && Number.isFinite(r), "판별식의 끝이 범위의 닫힌 끝이 아닙니다.");
      const flipS = solveK(v.S, s > 0 ? "<" : ">");
      return {
        branch: s > 0 ? "두 근이 모두 양수" : "두 근이 모두 음수",
        form: s > 0 ? 0 : 1,
        slots: [v.text],
        answer: right,
        steps: [
          `두 근을 ${AB}라 하면 두 근이 모두 ${word(s)}이려면 두 근이 실수이고 $${SUM}${s > 0 ? ">" : "<"}0$, $${PROD}>0$이어야 한다.`,
          [
            `중근일 때도 두 근이 같은 ${word(s)}이면 되므로 판별식 $D$는 $D\\ge 0$이어야 한다. ${D.text}이다.`,
            "판별식의 조건 $D\\ge 0$은 세웠으나 $k$에 대한 이차부등식을 풀지 못했다.",
            `이차함수 $y=${v.text}$의 그래프가 $x$축과 만나거나 접할 조건으로 세워도 같은 범위를 얻는다.`,
            // 공개 전 확인(2026-12-24): 끝값이 정수가 아니면 소수가 아니라 분수로 적는다.
            `중근을 빼고 $D>0$으로 놓아 $k=${r < 0 ? `-${ft(-r)}` : ft(r)}$를 범위에서 뺐다.`,
          ],
          [
            `근과 계수의 관계에 따라 ${S.text}이다.`,
            "두 근의 합을 $k$의 식으로 나타냈으나 부호 조건을 세우지 못했다.",
            `근의 공식으로 구한 두 근을 더해 두 근의 합을 얻어도 된다. 판별식의 조건을 그래프로 세웠으면 이차함수 $y=${v.text}$의 그래프의 축이 $y$축의 ${s > 0 ? "오른쪽" : "왼쪽"}에 있을 조건, 곧 축의 $x$좌표가 $0$보다 ${s > 0 ? "클" : "작을"} 조건으로 세워도 같은 범위를 얻는다.`,
            `두 근의 합의 부호를 거꾸로 세워 ${setT(flipS)}로 구했다.`,
          ],
          [
            `${M.text}이다.`,
            "두 근의 곱을 $k$의 식으로 나타냈으나 부호 조건을 세우지 못했다.",
            "이차항의 계수가 $1$이므로 두 근의 곱은 상수항과 같다. 상수항이 양수일 조건으로 바로 세워도 된다.",
            `두 근의 곱이 $0$이어도 된다고 보아 ${setT(solveK(v.M, ">="))}로 구했다.`,
          ],
          // 공개 전 재검토(2026-12-24): «공통부분은 (최종 답)»은 정답 기준과 같아 따로 기준을 두지 않는다.
          `따라서 세 범위의 공통부분을 구하면 구하는 $k$의 값의 범위는 ${right}이다.`,
        ],
      };
    },
    check([f], form) {
      const text = `${f}=0`;
      const g = readEq(text);
      const ps = kSigns(g, bothOf(form ? -1 : 1), true);
      const [Dz, Bz, Cz] = zeroRows(g);
      return res(regionText(ps), Dz, Bz, Cz);
    },
  }),
  spec({
    key: "opposite-signs-larger-abs-written",
    format: "서술형",
    difficulty: "기본",
    title: "상수항이 k의 이차식일 때 부호가 서로 다른 두 근의 절댓값의 대소",
    ability: "reasoning",
    plan: "두 근의 곱이 음수이면 판별식이 저절로 양수임을 밝히고, 절댓값의 대소를 두 근의 합의 부호로 옮겨 공통부분을 잡는다.",
    why: "판별식을 따로 세우지 않아도 되는 까닭과 절댓값의 대소를 합의 부호로 옮기는 까닭을 밝히면 된다.",
    concepts: [2],
    pre: [VIETA, SOLVE_QUAD],
    prompt: [
      "$x$에 대한 이차방정식 $@=0$의 두 근의 부호가 서로 다르고, 음수인 근의 절댓값이 양수인 근보다 크도록 하는 실수 $k$의 값의 범위를 구하고, 그 과정을 서술하시오.",
      "$x$에 대한 이차방정식 $@=0$의 두 근의 부호가 서로 다르고, 양수인 근이 음수인 근의 절댓값보다 크도록 하는 실수 $k$의 값의 범위를 구하고, 그 과정을 서술하시오.",
    ],
    args: [
      [-1, [1, 1, -1], -3, 4],
      [1, [-1, 1, 2], -5, 1],
      [-1, [-1, 1, -1], -3, 3],
      [1, [1, 1, -5], -2, 6],
      [-1, [1, 1, -3], -2, 5],
    ] as [s: 1 | -1, B: Co, p: number, q: number][],
    make(s: 1 | -1, B0: Co, p: number, q: number) {
      const v = vieta(1, coP(B0), P.v("k").minus(p).times(P.v("k").minus(q)));
      const M = lineK(v.M, "<", PROD);
      const S = lineK(v.S, s > 0 ? ">" : "<", SUM);
      const ans = and(M.set, S.set);
      allBind([M.set, S.set], ans);
      const right = setT(ans);
      const neg = s < 0;
      return {
        branch: neg ? "음수인 근의 절댓값이 더 큼" : "양수인 근의 절댓값이 더 큼",
        form: neg ? 0 : 1,
        slots: [v.text],
        answer: right,
        steps: [
          "작은 근을 $\\alpha$, 큰 근을 $\\beta$라 하면 두 근의 부호가 서로 다르므로 $\\alpha<0<\\beta$이다.",
          [
            `두 근의 부호가 서로 다르면 $${PROD}<0$이고, 이때 판별식 $D=(${SUM})^2-4${PROD}$는 양수이므로 두 근이 실수일 조건은 저절로 성립한다. ${M.text}이다.`,
            "두 근의 곱이 음수일 조건은 세웠으나 $k$에 대한 이차부등식을 풀지 못했다.",
            "이차항의 계수가 $1$이므로 두 근의 곱은 상수항과 같다. 상수항이 음수일 조건으로 바로 세워도 된다.",
            `두 근의 곱이 $0$이어도 된다고 보아 ${setT(solveK(v.M, "<="))}로 구했다.`,
          ],
          [
            neg
              ? `음수인 근의 절댓값이 더 크면 $-\\alpha>\\beta$, 곧 $${SUM}<0$이다. ${S.text}이다.`
              : `양수인 근이 음수인 근의 절댓값보다 크면 $\\beta>-\\alpha$, 곧 $${SUM}>0$이다. ${S.text}이다.`,
            "절댓값의 대소를 두 근의 합의 부호로 옮겼으나 $k$의 범위를 구하지 못했다.",
            "근의 공식으로 두 근을 나타내어 두 근의 절댓값을 직접 견주어도 된다.",
            `절댓값이 더 큰 근을 거꾸로 보아 $${SUM}${neg ? ">" : "<"}0$으로 놓았다.`,
          ],
          // 공개 전 재검토(2026-12-24): «공통부분은 (최종 답)»은 정답 기준과 같아 따로 기준을 두지 않는다.
          `두 근의 곱의 범위 ${setT(M.set)}와 두 근의 합의 범위 ${setT(S.set)}를 수직선 위에 함께 나타내어 겹치는 부분을 찾는다.`,
          `따라서 두 범위의 공통부분을 구하면 구하는 $k$의 값의 범위는 ${right}이다.`,
        ],
      };
    },
    check([f], form) {
      const text = `${f}=0`;
      const g = readEq(text);
      const ps = kSigns(g, (r) => r.kind === "roots" && r.signs.join() === "-1,1" && r.abs === (form ? 1 : -1), true);
      const [, Bz, Cz] = zeroRows(g);
      return res(regionText(ps), Cz, Bz);
    },
  }),
];
/** 검산 쪽: 판별식의 분자 · 일차항의 계수 · 상수항이 0 이 되는 k(각각 한 줄) */
export function zeroRows(f: Sum) {
  const [B, C, D] = edgeSums(f).map((e) => zerosOf(e).exact.map(rat));
  return [D, B, C] as const;
}
/** 정수 목록의 글: 셋까지는 모두 쓰고, 그보다 많으면 처음과 끝만 쓴다. */
export function intList(ks: readonly number[]): string {
  if (ks.length <= 3) return `${ks.map((k) => `$${k}$`).join(", ")}의 $${ks.length}$개`;
  // 이어진 정수끼리 묶는다.
  const runs: number[][] = [];
  for (const k of ks) {
    const last = runs[runs.length - 1];
    if (last && last[last.length - 1] === k - 1) last.push(k);
    else runs.push([k]);
  }
  const one = (r: number[]) =>
    r.length === 1 ? `$${r[0]}$` : r.length === 2 ? `$${r[0]}$, $${r[1]}$` : `$${r[0]}$부터 $${r[r.length - 1]}$까지`;
  return runs.length === 1 ? `${one(runs[0])} $${ks.length}$개` : `${runs.map(one).join("와 ")}로 모두 $${ks.length}$개`;
}
/** 범위 보기: 빈 범위와 모든 실수는 뺀다. */
export const setChoices = (list: readonly (readonly [KSet, string])[]) =>
  list
    .filter(([w]) => w.length > 0 && !(w.length === 1 && w[0][0] === -Infinity && w[0][2] === Infinity))
    .map(([w, why]) => [setT(w), why] as const);
