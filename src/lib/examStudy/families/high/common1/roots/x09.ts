/**
 * HC10209 이차방정식의 근과 계수의 관계 — 확장 판 (공통수학1 3만 문항 계획 3절).
 *
 * 공개한 `c09a.ts` · `c09b.ts`는 고치지 않는다. 공개한 유형마다 새 조건을 고르는 법(`more`)만 적고, 새 구조는
 * `x09extra.ts`에 둔다. HC10104 이후의 기준을 처음부터 따른다.
 *
 * - 차시 전체 «같은 수» 열쇠(`xhkit.ts`의 `rootsKey`): 이 차시의 문항이 실제로 다루는 것은 이차방정식 하나의 두
 *   근이다. 같은 방정식(두 근을 같은 배로 늘인 것, x를 -x로 바꾼 것 포함)을 다른 유형에서 다시 쓰면 «묻는 값만 다른
 *   문항» 또는 «조건과 답을 맞바꾼 문항»이므로 차시 전체에서 한 번만 쓴다. 허근이어도 열쇠가 있다.
 * - 상수만 다른 묶음은 늘린 문항만 세어 다섯까지 둔다(총괄 기준). 늘린 객관식은 이웃한 수로 채운 보기를 쓰지 않고
 *   실제 잘못의 값을 다시 짓는다. 설명마다 두 근을 수치로 구해 그 잘못대로 계산한 값과 보기를 견준다(`audit`).
 * - 서술형의 채점 «오류»대로 하면 정답이 나오지 않는다(오류의 값이 정답과 같은 조건은 `audit`이 거절한다).
 *
 * 늘리지 않는 유형과 까닭:
 * - odd-one-out-by-sum: 보기 다섯의 합이 하나만 다른 것을 고르는 한 번의 판단이고, 조건이 «다섯 방정식»이라 수만
 *   바꾼 문항이 된다. 기본 객관식 칸은 새 구조로 채운다.
 * - claims-on-sum-and-product: 발문 틀(보기 묶음 다섯)이 공개한 판에 얼려 있어 새 묶음을 더할 수 없다.
 * - sum-of-absolute-values-of-roots: 늘리려면 «두 근의 부호가 같음» 갈래를 함께 늘려야 하는데(한 갈래가 절반을 넘지
 *   않는다), 그 갈래는 답 ±N이 발문의 N 그대로이다.
 * - one-root-is-square-of-other: 더한 상수 w는 k를 옮기기만 하고, 남는 조건 t는 1~5를 공개한 판이 모두 썼다.
 * - square-over-conjugate-root-is-real: 남는 조건은 두 값의 비 하나인데 «한 값만 알맞음» 갈래(R=0)는 비가 하나뿐이다.
 */
import { remark, widen } from "../../more";
import { basics } from "./c09a";
import { advanced } from "./c09b";
import { more, type HighCase, type HighExpansion } from "../../spec";
import { frac } from "../same";
import { gcd, over } from "./kit";
import {
  aimed,
  cadd,
  cdiv,
  cmul,
  cr,
  csub,
  distinctQ,
  isqrt,
  keyST,
  mismatch,
  nonzero,
  primitive,
  real,
  rootsKey,
  rootsOf,
  settle,
  slips,
  span,
  sumEqKey,
  wq,
  type C,
} from "./xhkit";
import { x09Extra } from "./x09extra";

const grid = <T extends readonly (readonly unknown[])[]>(...axes: T) => {
  let out: unknown[][] = [[]];
  for (const axis of axes) out = out.flatMap((h) => axis.map((v) => [...h, v]));
  return out as { -readonly [K in keyof T]: T[K][number] }[];
};
const S_ = (z: readonly [C, C]) => real(cadd(z[0], z[1]));
const T_ = (z: readonly [C, C]) => real(cmul(z[0], z[1]));

/* ── sum-of-reciprocals 의 실제 잘못 ── */
const REC = {
  sign: "두 근의 합의 부호를 바꾸지 않았다.",
  flip: "두 근의 합을 곱으로 나누지 않고 곱을 합으로 나누었다.",
  sumA: "두 근의 합을 구할 때 이차항의 계수로 나누지 않았다.",
  prodA: "두 근의 곱을 구할 때 이차항의 계수로 나누지 않았다.",
  inv: "두 근의 합의 역수를 구했다.",
  two: "통분한 분자에 $\\alpha+\\beta$ 대신 $1+1$을 썼다.",
};
/* ── sum-of-cubes ── */
const CUBE = {
  only: "$3\\alpha\\beta(\\alpha+\\beta)$를 빼지 않고 $(\\alpha+\\beta)^3$만 구했다.",
  plus: "$3\\alpha\\beta(\\alpha+\\beta)$를 빼지 않고 더했다.",
  three: "$3\\alpha\\beta(\\alpha+\\beta)$에서 $3$을 빠뜨렸다.",
  noSum:
    "$3\\alpha\\beta(\\alpha+\\beta)$에서 $\\alpha+\\beta$를 곱하지 않았다.",
  two: "제곱의 합의 변형과 섞어 $(\\alpha+\\beta)^3-2\\alpha\\beta(\\alpha+\\beta)$로 계산했다.",
};
const signOfSum = (b: number) =>
  `일차항의 계수 $${b}$를 그대로 두 근의 합으로 썼다.`;
/* ── ratio-of-two-roots ── */
const RATIO = {
  sum: "두 근의 곱 대신 두 근의 합을 답했다.",
  once: "두 근을 곱할 때 $t$를 한 번만 곱했다.",
  sumAsT: "두 근의 합을 그대로 $t$로 보았다.",
  neg: "상수항 $k$를 두 근의 곱의 부호를 바꾼 값으로 보았다.",
  t: "합에서 구한 $t$의 값을 그대로 답했다.",
};
const ratioAsRoots = (m: number, l: number) =>
  `비의 두 수 $${m}$, $${l}$을 그대로 두 근으로 보았다.`;
/* ── crossed-fractions-of-roots ── */
const CROSS = {
  top: "분자의 $\\alpha^2+\\beta^2$을 $(\\alpha+\\beta)^2$으로 썼다.",
  topSign: "분자를 전개할 때 $\\alpha+\\beta$의 항의 부호를 바꾸었다.",
  lowSign: "분모를 전개할 때 $\\alpha+\\beta$의 항의 부호를 바꾸었다.",
  parts: "통분하지 않고 분자끼리, 분모끼리 더했다.",
};
const dropSquare = (p: number) =>
  `분모를 전개할 때 상수항 $${p * p}$을 빠뜨렸다.`;
/* ── roots-after-linear-substitution ── */
const SUBST = {
  none: "두 근의 곱을 구할 때 분모로 나누지 않았다.",
  T: "처음 방정식의 두 근의 곱을 그대로 답했다.",
};
const once = (p: number) => `분모를 $${p}$로 한 번만 나누었다.`;
const forward = (p: number, q: number) =>
  `새 두 근을 $${p}\\alpha${q > 0 ? "+" : ""}${q}$, $${p}\\beta${q > 0 ? "+" : ""}${q}$로 보았다.`;
const noSquare = (q: number) =>
  `분자를 전개할 때 상수항 $${q * q}$을 빠뜨렸다.`;
const keepSign = (p: number, q: number) =>
  `$${p}x${q > 0 ? "+" : ""}${q}=\\alpha$를 풀 때 $${q}$를 이항하지 않고 두 근을 $\\dfrac{\\alpha${q > 0 ? "+" : ""}${q}}{${p}}$, $\\dfrac{\\beta${q > 0 ? "+" : ""}${q}}{${p}}$로 보았다.`;
/* ── product-of-four-differences ── */
const FOUR = {
  noA: "이차항의 계수의 제곱으로 나누지 않았다.",
  onceA: "이차항의 계수로 한 번만 나누었다.",
  add: "두 곱을 곱하지 않고 더했다.",
  flip: "이차식에 두 수 대신 부호를 바꾼 수를 넣었다.",
};
const only1 = (t: number) => `$(${t}-\\alpha)(${t}-\\beta)$만 구했다.`;
/* ── quotient-of-high-power-sums ── */
const HIGH = {
  sign: "처음 두 근의 합의 부호를 바꾸지 않았다.",
  top: "분모를 정리하지 않고 분자를 정리한 배수 $\\alpha^2+\\beta^2$의 값만 답했다.",
  square: "$\\alpha^2+\\beta^2$을 $(\\alpha+\\beta)^2$으로 보았다.",
  prod: "분모를 정리한 배수를 두 근의 합 대신 두 근의 곱으로 보았다.",
  prodSq:
    "분자를 정리한 배수를 $\\alpha^2+\\beta^2$ 대신 $\\alpha^2\\beta^2$으로 보았다.",
  front:
    "분자와 분모를 정리하지 않고 뒤에 더한 거듭제곱의 합의 계수끼리 나누었다.",
};
/* ── least-sum-of-squares-of-real-roots ── */
const LEAST = {
  free: "실근의 조건을 살피지 않고 완전제곱식의 최솟값을 답했다.",
  one: "두 근의 제곱의 합이 아니라 한 근의 제곱만 구했다.",
  sumSq: "두 근의 합의 제곱을 답했다.",
  plus: "제곱의 합을 구할 때 두 근의 곱의 두 배를 빼지 않고 더했다.",
  k: "최솟값 대신 최솟값을 주는 $k$의 값을 답했다.",
  once: "제곱의 합을 $(\\alpha+\\beta)^2-\\alpha\\beta$로 계산했다.",
};

export const x09: HighExpansion = {
  lesson: "HC10209",
  more: settle([...basics, ...advanced], {
    "sum-of-reciprocals": more<[number, number, number, number]>({
      domain: "a는 1~4, b는 ±1~12, c는 ±1~9(c가 b의 약수), 계수의 최대공약수 1",
      when: "두 근의 곱이 0이 아니다(c≠0). 역수의 합 -b/c가 정수이다.",
      branch: "값이 양수 / 음수",
      load: "답의 절댓값 12 이하",
      each: () =>
        grid(span(1, 4), nonzero(12), nonzero(9), [0])
          .filter(([a, b, c]) => b % c === 0 && primitive(a, b, c))
          .map((v) => [...v] as [number, number, number, number]),
      test: (a, b, c) => Math.abs(b / c) > 12 && "값이 큼",
      same: (a, b, c) => [rootsKey(a, b, c)],
      // 일차항이나 상수항의 부호만 다른 방정식은 답의 부호만 바뀌는 같은 문항이다(검토 — 2x²-12x-3과 2x²-12x+3).
      // 공개한 판까지 견준다. 막힌 자리는 채우지 않는다(총괄 12-24 — 겹치는 문항은 뺀다).
      twin: (a, b, c) => `rec:${a},${Math.abs(b)},${Math.abs(c)}`,
      patch: (item: HighCase, a: number, b: number, c: number, less: number) =>
        aimed(
          {
            ...item,
            wrong: distinctQ(item.answer, [
              wq(b, c, REC.sign),
              wq(-c, b, REC.flip),
              a !== 1 ? wq(-a * b, c, REC.sumA) : null,
              a !== 1 ? wq(-b, a * c, REC.prodA) : null,
              wq(-a, b, REC.inv),
              wq(2 * a, c, REC.two),
            ]),
          },
          [a, b, c, less],
        ),
      audit: (a, b, c, less) => {
        const z = rootsOf(a, b, c);
        const [S, T] = [cadd(z[0], z[1]), cmul(z[0], z[1])];
        const v = (w: C) => real(w);
        return mismatch(x09Base("sum-of-reciprocals", a, b, c, less), {
          [REC.sign]: v(cdiv(cmul(cr(-1), S), T)),
          [REC.flip]: v(cdiv(T, S)),
          [REC.sumA]: v(cdiv(cmul(cr(a), S), T)),
          [REC.prodA]: v(cdiv(S, cmul(cr(a), T))),
          [REC.inv]: v(cdiv(cr(1), S)),
          [REC.two]: v(cdiv(cr(2), T)),
        });
      },
      count: 3,
    }),
    "other-root-from-sum": more<[number, number]>({
      domain: "일차항의 계수 b는 ±1~9, 한 근 r은 ±1~7",
      when: "다른 근 -b-r이 r과 다르고 0이 아니다(상수항이 0이면 k=0).",
      branch: "상수가 양수 / 음수",
      load: "답의 절댓값 60 이하",
      each: () => grid(nonzero(9), nonzero(7)),
      test: (b, r) => {
        const t = -b - r;
        return (
          (t === r && "중근") ||
          (t === 0 && "근이 0") ||
          (Math.abs(r * t + t) > 60 && "값이 큼")
        );
      },
      same: (b, r) => [rootsKey(1, b, r * (-b - r))],
      // 두 근이 정수인 방정식은 차시의 새 구조가 먼저 고르고(«같은 수» 열쇠) 남는 조건이 없다(--probe 0/5).
      count: 0,
    }),
    "coefficients-from-sum-and-product": more<[number, number, number]>({
      domain: "이차항의 계수 m은 2~5, a와 b는 ±1~12, 세 수의 최대공약수 1",
      when: "두 근의 합과 곱이 주어지면 a, b는 하나로 정해진다(허근이어도 된다).",
      branch: "두 근의 합이 양수 / 음수",
      load: "a, b의 절댓값 12 이하",
      each: () =>
        grid(span(2, 5), nonzero(12), nonzero(12)).filter(([m, a, b]) =>
          primitive(m, a, b),
        ),
      same: (m, a, b) => [rootsKey(m, a, b)],
      count: 5,
    }),
    "sum-of-squares-and-square-of-difference": more<[number, number, number]>({
      domain: "a는 1, 2(a=2이면 b는 짝수), b와 c는 ±1~9",
      when: "두 값이 모두 정수이다. 판별식이 0이 아니다(차의 제곱이 0이면 묻는 뜻이 없다).",
      branch: "두 근이 실수 / 허수",
      load: "두 값의 절댓값 60 이하",
      each: () =>
        grid([1, 2], nonzero(9), nonzero(9)).filter(
          ([a, b, c]) => (a === 1 || b % 2 === 0) && primitive(a, b, c),
        ),
      test: (a, b, c) => {
        const u = (b * b) / (a * a) - (2 * c) / a;
        const v = (b * b) / (a * a) - (4 * c) / a;
        return (
          (v === 0 && "중근") ||
          ((Math.abs(u) > 60 || Math.abs(v) > 60) && "값이 큼")
        );
      },
      same: (a, b, c) => [rootsKey(a, b, c)],
      // 공개한 판의 기준 1 오류 «합의 부호를 바꾸지 않았다»대로 하면 제곱한 값이 같아 정답이 나온다. 곱의 부호로 바꾼다.
      // 기준 1의 대안(근의 공식으로 두 근을 구함)에 맞추어 기준 2의 대안에 «두 근을 직접 제곱하여 더함»을 둔다.
      // 검토(HC10209 전반 8): 부분 점수는 «하나만», 오류는 «곱의 부호를», 기준 1의 대안(두 근을 직접 구함)은 기준 3에도.
      patch: (item: HighCase, a: number, _b: number, c: number) =>
        remark(
          remark(
            remark(
              remark(
                item,
                0,
                3,
                `두 근의 곱의 부호를 바꾸어 $${over(-c, a)}$로 썼다.`,
              ),
              0,
              1,
              "두 근의 합과 곱 가운데 하나만 바르게 구했다.",
            ),
            2,
            2,
            "두 근이 방정식을 만족함을 이용하여 차수를 낮추거나, 근의 공식으로 구한 두 근을 직접 제곱하여 더해도 된다.",
          ),
          4,
          2,
          "$(\\alpha+\\beta)^2-4\\alpha\\beta$에 바로 넣거나, 근의 공식으로 구한 두 근의 차를 직접 제곱해도 된다.",
        ),
      audit: (a, b, c) => {
        // 오류대로 끝까지 한 두 값(제곱의 합, 차의 제곱)
        const [S, P] = [-b / a, c / a];
        const item = x09Base(
          "sum-of-squares-and-square-of-difference",
          a,
          b,
          c,
        );
        const u = S * S - 2 * P;
        const pair = (x: number, y: number) => [x, 1000 + y];
        const [e1, e2, e3] = item.steps
          .filter((l) => typeof l !== "string")
          .map((l) => (l as readonly string[])[3]);
        return slips(item, pair(u, u - 2 * P), {
          // 곱의 부호를 바꿈: 두 값 모두 -P로 계산한다.
          [e1]: pair(S * S + 2 * P, S * S + 4 * P),
          // 2αβ를 더함: 제곱의 합이 S²+2P, 그 값에서 차의 제곱을 구한다.
          [e2]: pair(S * S + 2 * P, S * S),
          // 곱의 항을 한 번만 뺌
          [e3]: pair(u, u - P),
        });
      },
      count: 5,
    }),
    "sum-is-multiple-of-product": more<[number, number, number, number]>({
      domain: "u는 ±1~6, v는 ±1, ±2, w는 ±1~6, 배수 k는 2~4",
      when: "m이 0이 아닌 정수이고 두 근의 합과 곱이 0이 아니다.",
      branch: "상수가 양수 / 음수",
      load: "m의 절댓값 12 이하",
      each: () => grid(nonzero(6), [1, -1, 2, -2], nonzero(6), [2, 3, 4]),
      test: (u, v, w, k) => {
        const m = (k * w - u) / (1 - k * v);
        return (
          (!Number.isInteger(m) && "m이 정수가 아님") ||
          (m === 0 && "m=0") ||
          (Math.abs(m) > 12 && "m이 큼") ||
          ((m + u === 0 || v * m + w === 0) && "합이나 곱이 0")
        );
      },
      same: (u, v, w, k) => {
        const m = (k * w - u) / (1 - k * v);
        return [keyST(m + u, v * m + w)];
      },
      // 채점의 세 «오류»대로 세운 일차방정식의 해가 정답과 같으면 그 오류는 정답을 가르지 못한다.
      audit: (u, v, w, k) => {
        const m = (k * w - u) / (1 - k * v);
        const errs = [
          // 기준 1: 두 근의 합을 -m-u로 씀
          (k * w + u) / (-1 - k * v),
          // 기준 2: 곱이 합의 k배라고 거꾸로 옮김
          (k * u - w) / (v - k),
          // 기준 3: 괄호를 풀 때 상수항에 k를 곱하지 않음
          (w - u) / (1 - k * v),
        ];
        return (
          (errs.some((e) => !Number.isFinite(e)) &&
            "오류대로 하면 답이 나오지 않음") ||
          (errs.some((e) => Math.abs(e - m) < 1e-9) && "오류대로 해도 정답")
        );
      },
      count: 5,
    }),
    "sum-of-cubes": more<[number, number, number]>({
      domain: "일차항의 계수 b는 ±1~6, 상수항 c는 ±1~9",
      when: "답이 0이 아니다.",
      branch: "두 근이 실수 / 허수",
      load: "답의 절댓값 300 이하",
      each: () => grid(nonzero(6), nonzero(9), [0]),
      test: (b, c) => {
        const S = -b;
        const w = S ** 3 - 3 * c * S;
        return (
          (w === 0 && "답이 0") ||
          (Math.abs(w) > 300 && "값이 큼") ||
          (b * b === 4 * c && "중근")
        );
      },
      same: (b, c) => [rootsKey(1, b, c)],
      patch: (item: HighCase, b: number, c: number, less: number) => {
        const S = -b;
        return aimed(
          {
            ...item,
            wrong: distinctQ(item.answer, [
              [S ** 3, CUBE.only],
              [S ** 3 + 3 * c * S, CUBE.plus],
              [b ** 3 - 3 * c * b, signOfSum(b)],
              [S ** 3 - c * S, CUBE.three],
              [S ** 3 - 3 * c, CUBE.noSum],
              [S ** 3 - 2 * c * S, CUBE.two],
            ]),
          },
          [b, c, less],
        );
      },
      audit: (b, c, less) => {
        const z = rootsOf(1, b, c);
        const [S, T] = [S_(z), T_(z)];
        return mismatch(x09Base("sum-of-cubes", b, c, less), {
          [CUBE.only]: S ** 3,
          [CUBE.plus]: S ** 3 + 3 * T * S,
          [signOfSum(b)]: (-S) ** 3 - 3 * T * -S,
          [CUBE.three]: S ** 3 - T * S,
          [CUBE.noSum]: S ** 3 - 3 * T,
          [CUBE.two]: S ** 3 - 2 * T * S,
        });
      },
      // 늘리지 않는다: 공개한 판 다섯 가운데 넷이 «실수» 갈래여서 허수 갈래를 셋 이상 더해야 절반을 넘지 않는데,
      // 새 구조가 같은 방정식을 먼저 고른 뒤 남는 허수 조건은 하나다(--probe 1/5). 열쇠는 공개한 문항을 막는 데 쓴다.
      count: 0,
    }),
    "ratio-of-two-roots": more<[number, number, number, number]>({
      domain: "비 m:l(서로소, 1≤m<l≤7), 두 근을 나타낸 문자 t는 ±1~4",
      when: "두 근은 mt, lt이다. 같은 비의 문항은 t만 다른 같은 문항이므로(두 근을 같은 배로 늘임) 비마다 한 문항이다.",
      branch: "두 근이 양수 / 음수",
      load: "k는 200 이하",
      each: () =>
        grid(span(1, 8), span(2, 9), [2, -2, 3, -3, 1, -1], [0]).filter(
          ([m, l]) => m < l && gcd(m, l) === 1,
        ),
      test: (m, l, t) => m * l * t * t > 200 && "값이 큼",
      same: (m, l, t) => [keyST((m + l) * t, m * l * t * t)],
      patch: (
        item: HighCase,
        m: number,
        l: number,
        t: number,
        less: number,
      ) => {
        const S = (m + l) * t;
        return aimed(
          {
            ...item,
            wrong: distinctQ(item.answer, [
              [S, RATIO.sum],
              [m * l * t, RATIO.once],
              [m * l * S * S, RATIO.sumAsT],
              [-m * l * t * t, RATIO.neg],
              [m * l, ratioAsRoots(m, l)],
              [t, RATIO.t],
            ]),
          },
          [m, l, t, less],
        );
      },
      audit: (m, l, t, less) => {
        const S = (m + l) * t;
        const z = rootsOf(1, -S, m * l * t * t);
        const [s, p] = [S_(z), T_(z)];
        const tt = s / (m + l);
        return mismatch(x09Base("ratio-of-two-roots", m, l, t, less), {
          [RATIO.sum]: s,
          [RATIO.once]: m * l * tt,
          [RATIO.sumAsT]: m * l * s * s,
          [RATIO.neg]: -p,
          [ratioAsRoots(m, l)]: m * l,
          [RATIO.t]: tt,
        });
      },
      // 새 구조가 같은 방정식을 먼저 고른 뒤 남는 조건(--probe 1/5).
      count: 1,
    }),
    "difference-of-roots-given": more<[number, number]>({
      domain: "상수항 c는 ±1~20, 두 근의 차 d는 1~10",
      when: "k²=d²+4c가 양의 제곱수이다.",
      branch: "두 근의 곱이 양수 / 음수",
      load: "k는 20 이하",
      each: () => grid(nonzero(30), span(1, 12)),
      test: (c, d) => {
        const k = isqrt(d * d + 4 * c);
        return (!(k > 0) && "k가 자연수가 아님") || (k > 24 && "값이 큼");
      },
      same: (c, d) => [rootsKey(1, -isqrt(d * d + 4 * c), c)],
      // 새 구조가 같은 방정식을 먼저 고른 뒤 남는 조건(--probe 1/3).
      count: 1,
    }),
    "reduce-before-multiplying": more<[number, number, number, number]>({
      domain:
        "방정식 x²+bx+c(b, c는 ±1~8), 남는 일차식 sx+u(s는 ±1~3, u는 ±1~4)",
      when: "식에 쓰는 일차항과 상수항(b+s, c+u)이 0이 아니고 답이 0이 아니다.",
      branch: "남은 일차항의 계수가 양수 / 음수",
      load: "답의 절댓값 80 이하",
      each: () => grid(nonzero(8), nonzero(8), nonzero(3), nonzero(4)),
      test: (b, c, s, u) => {
        const w = s * s * c - s * u * b + u * u;
        return (
          ((b + s === 0 || c + u === 0) && "빈 항") ||
          (w === 0 && "답이 0") ||
          (Math.abs(w) > 80 && "값이 큼")
        );
      },
      same: (b, c) => [rootsKey(1, b, c)],
      count: 5,
    }),
    "one-root-linear-in-other": more<[number, number, number]>({
      domain: "배수 m은 2~4, 다른 근 r은 ±1~7, 더하는 수 h는 ±1~7",
      when: "두 근 r, mr+h가 서로 다르고 0이 아니며 합이 0이 아니다. 조건에 맞는 두 근의 짝이 하나뿐이다(검산).",
      branch: "두 근의 부호가 같음 / 다름",
      load: "k의 절댓값 150 이하",
      each: () => grid([2, 3, 4, 5], nonzero(9), nonzero(14)),
      test: (m, r, h) => {
        const t = m * r + h;
        return (
          ((t === r || t === 0 || r + t === 0) && "근의 조건") ||
          (Math.abs(r * t) > 200 && "값이 큼")
        );
      },
      same: (m, r, h) => [keyST(r + m * r + h, r * (m * r + h))],
      // 공개한 판의 기준 5 오류 «두 근의 곱의 부호를 잘못 계산했다»는 어떤 값에 이르는지 말하지 않는다.
      patch: (item: HighCase) =>
        remark(item, 4, 3, "$k$를 두 근의 곱의 부호를 바꾼 값으로 보았다."),
      audit: (m, r, h) => {
        const t = m * r + h;
        const [S, k] = [r + t, r * t];
        // 기준 1 오류: 더하거나 뺄 수의 부호를 거꾸로 씀 → (m t' - h) + t' = S
        const t1 = (S + h) / (m + 1);
        // 기준 2 오류: 두 근의 합의 부호를 바꾸지 않음 → (m t' + h) + t' = -S
        const t2 = (-S - h) / (m + 1);
        const bad = [t1 * (m * t1 - h), t2 * (m * t2 + h), -k];
        return bad.some((v) => Math.abs(v - k) < 1e-9) && "오류대로 해도 정답";
      },
      // 공개한 판은 «부호가 같음» 넷, «다름» 하나여서 한 갈래가 절반을 넘지 않게 «다름»만 늘린다. 두 근이 정수인
      // 방정식은 앞 유형들이 먼저 써서 하나만 남았고, 새 구조를 더한 뒤에는 남는 조건이 없다(--probe 0/1).
      count: 0,
    }),
    "rectangle-with-sides-as-roots": more<[number, number]>({
      domain: "두 근의 합 S는 5~24, 곱 T는 1 이상",
      when: "두 근이 서로 다른 양수이고(S²>4T) 대각선의 길이의 제곱 S²-2T가 제곱수이다.",
      branch: "두 근의 합이 홀수 / 짝수",
      load: "대각선의 길이 20 이하",
      each: () => grid(span(5, 24), span(1, 144)),
      test: (S, T) => {
        const d = isqrt(S * S - 2 * T);
        return (
          (S * S <= 4 * T && "실근 아님") ||
          (!(d > 0) && "대각선이 자연수가 아님") ||
          (d > 20 && "값이 큼") ||
          // 오류 «제곱근을 구하지 않음»이 정답과 같아지는 조건
          (d === 1 && "오류대로 해도 정답")
        );
      },
      same: (S, T) => [keyST(S, T)],
      // 검토(HC10209 전반 1 · 3, 총괄 4): 기준 1의 오류는 끝까지 다른 답이 나오는 «곱의 부호», 부분 점수는 «하나만».
      // 넓이는 기준 1이 함께 본다(공개한 검산이 기준마다 중간값을 정해 두어 기준을 더할 수 없다). 기준 3의 대안에도
      // «길이는 양수이므로»를 넣는다.
      patch: (item: HighCase, S: number, T: number) => {
        const d = Math.sqrt(S * S - 2 * T);
        const [s0, s1, , s3, s4] = item.steps;
        const first = s0 as readonly [string, string, string, string];
        const last = s4 as readonly [string, string, string, string];
        return {
          ...item,
          steps: [
            [
              `${first[0]} 직사각형의 넓이는 두 근의 곱이므로 $\\alpha\\beta=${T}$이다.`,
              "두 근의 합과 곱 가운데 하나만 바르게 구했거나, 넓이를 두 근의 곱으로 나타내지 않았다.",
              "근의 공식으로 두 변의 길이를 직접 구하고, 두 길이를 곱하여 넓이를 구해도 된다.",
              `두 근의 곱의 부호를 바꾸어 $${-T}$로 썼다.`,
            ],
            s1,
            s3,
            [
              last[0],
              last[1],
              `길이는 양수이므로 $${d}^2=${d * d}$임을 확인하여 답해도 된다.`,
              last[3],
            ],
            `따라서 직사각형의 넓이는 $${T}$, 대각선의 길이는 $${d}$이다.`,
          ],
        };
      },
      audit: (S, T) => {
        const d = Math.sqrt(S * S - 2 * T);
        const item = x09Base("rectangle-with-sides-as-roots", S, T);
        const [e1, e2, e3] = item.steps
          .filter((l) => typeof l !== "string")
          .map((l) => (l as readonly string[])[3]);
        // 답은 (넓이, 대각선의 길이)
        const pair = (area: number, l: number) => [area, 1000 + l];
        return slips(item, pair(T, d), {
          [e1]: pair(-T, Math.sqrt(S * S + 2 * T)),
          [e2]: pair(T, S),
          [e3]: pair(T, d * d),
        });
      },
      count: 5,
    }),
    "crossed-fractions-of-roots": more<[number, number, number, number]>({
      domain: "방정식 x²+bx+c(b, c는 ±1~7), 분모에서 빼는 수 p는 ±1~3",
      when: "분모의 값 c-pS+p²이 0이 아니고 값이 정수이다(S=-b).",
      branch: "분모의 값이 양수 / 음수",
      load: "답의 절댓값 30 이하",
      each: () => grid(nonzero(7), nonzero(7), nonzero(3), [0]),
      test: (b, c, p) => {
        const S = -b;
        const top = S * S - 2 * c - p * S;
        const low = c - p * S + p * p;
        return (
          (low === 0 && "분모 0") ||
          (top % low !== 0 && "정수 아님") ||
          (Math.abs(top / low) > 30 && "값이 큼")
        );
      },
      same: (b, c) => [rootsKey(1, b, c)],
      patch: (
        item: HighCase,
        b: number,
        c: number,
        p: number,
        less: number,
      ) => {
        const S = -b;
        const top = S * S - 2 * c - p * S;
        const low = c - p * S + p * p;
        return aimed(
          {
            ...item,
            wrong: distinctQ(item.answer, [
              wq(S * S - p * S, low, CROSS.top),
              wq(top, c - p * S, dropSquare(p)),
              wq(top, c + p * S + p * p, CROSS.lowSign),
              wq(S * S - 2 * c + p * S, low, CROSS.topSign),
              wq(S, S - 2 * p, CROSS.parts),
            ]),
          },
          [b, c, p, less],
        );
      },
      audit: (b, c, p, less) => {
        const [z, w] = rootsOf(1, b, c);
        const P = cr(p);
        const S = cadd(z, w);
        const sq = cadd(cmul(z, z), cmul(w, w));
        const low = cmul(csub(z, P), csub(w, P));
        const v = (x: C) => real(x);
        return mismatch(x09Base("crossed-fractions-of-roots", b, c, p, less), {
          [CROSS.top]: v(cdiv(csub(cmul(S, S), cmul(P, S)), low)),
          [dropSquare(p)]: v(cdiv(csub(sq, cmul(P, S)), csub(low, cmul(P, P)))),
          [CROSS.lowSign]: v(
            cdiv(
              csub(sq, cmul(P, S)),
              cadd(cmul(z, w), cadd(cmul(P, S), cmul(P, P))),
            ),
          ),
          [CROSS.topSign]: v(cdiv(cadd(sq, cmul(P, S)), low)),
          [CROSS.parts]: v(cdiv(S, csub(S, cr(2 * p)))),
        });
      },
      count: 5,
    }),
    "sum-of-squares-with-real-condition": more<
      [number, number, number, number]
    >({
      domain:
        "알맞은 값의 두 근의 합 S, 버리는 값의 합 R(±1~9, 홀짝이 같음), 제곱의 합 N, 옮기는 수 u는 ±1~4",
      when: "S²<2N<R²(한 값만 실근), 두 근의 곱이 정수, 발문의 계수 v, w가 0이 아니다.",
      branch: "큰 값이 알맞음 / 작은 값이 알맞음",
      load: "N은 60 이하",
      each: () => grid(nonzero(9), nonzero(9), span(1, 60), nonzero(4)),
      test: (S, R, N, u) => {
        const v = (S + R) / 2;
        const w = v * u - (N + S * R) / 2;
        return (
          (S === R && "같은 값") ||
          (!Number.isInteger(v) && "홀짝") ||
          (!(S * S < 2 * N && 2 * N < R * R) && "실근 조건") ||
          ((S * S - N) % 2 !== 0 && "곱이 정수 아님") ||
          ((v === 0 || !Number.isInteger(w) || w === 0) && "계수")
        );
      },
      // 매개변수를 두 근의 합 s로 바꾸어 정리한 식은 (s-S)(s-R)=0이다. 이 식이 같으면(x를 -x로 바꾼 것 포함) 곱에서
      // 몇을 빼고 제곱의 합에 그 두 배를 더한 것뿐이라 같은 문항이다(재검토 HC10209q 1 — 104 · 105).
      same: (S, R, N) => [keyST(S, (S * S - N) / 2), sumEqKey("sq-real", S, R)],
      // 두 경우의 합 S, R과 옮기는 수 u가 같으면 m의 방정식 · 버리는 값 · 답이 같다(검토 HC10209 후반 1 — 곱에서
      // 3을 빼고 제곱의 합에 6을 더한 두 문항). 막힌 자리는 채우지 않는다.
      twin: (S, R, _N, u) => `msq:${S},${R},${u}`,
      count: 3,
    }),
    "fifth-powers-inside-crossed-fractions": more<[number, number]>({
      domain: "방정식 x²+bx+c(b는 ±1~6, c는 ±1~4)",
      when: "다섯제곱의 합이 c²으로 나누어떨어진다.",
      branch: "두 근이 실수 / 허수",
      load: "답의 절댓값 400 이하",
      each: () => grid(nonzero(10), nonzero(6)),
      test: (b, c) => {
        const S = -b;
        const five = (S * S - 2 * c) * (S ** 3 - 3 * c * S) - c * c * S;
        return (
          (five % (c * c) !== 0 && "정수 아님") ||
          (Math.abs(five / (c * c)) > 600 && "값이 큼") ||
          (five === 0 && "답이 0")
        );
      },
      same: (b, c) => [rootsKey(1, b, c)],
      // 늘리지 않는다: 다섯제곱의 합이 c²으로 나누어떨어지는 방정식은 c=±1 말고는 드물고, 남은 것은 앞 유형들이
      // 먼저 썼다(--probe 0).
      count: 0,
    }),
    "sum-and-product-as-roots-of-another": more<[number, number]>({
      domain: "두 근의 합 S는 1~14, 곱 T는 ±1~14",
      when: "S²>4T(처음 방정식이 두 실근), T²<4S(자리를 바꾼 경우는 실근이 아님), S≠T",
      branch: "두 근의 곱이 양수 / 음수",
      load: "뒤 방정식의 계수 200 이하",
      each: () => grid(span(1, 14), nonzero(14)),
      test: (S, T) =>
        ((S === T || S * S <= 4 * T || T * T >= 4 * S) && "조건") ||
        (Math.abs(S * T) > 200 && "값이 큼"),
      same: (S, T) => [keyST(S, T)],
      // 검토(HC10209 후반 8, 총괄 4): 기준 3과 4가 같은 결론을 채점했다. 기준 3은 남긴 경우의 판별식 확인과
      // α+β=-a, αβ=b에서 a, b를 구하는 것을 보고, 결론은 채점하지 않는 줄로 둔다.
      patch: (item: HighCase, S: number, T: number) => {
        const [s0, s1, s2, s3] = item.steps;
        return {
          ...item,
          steps: [
            s0,
            s1,
            s2,
            [
              `${s3 as string} 이때 $\\alpha+\\beta=-a$, $\\alpha\\beta=b$에서 $a=${-S}$, $b=${T}$이다.`,
              "남긴 경우의 판별식이 양수임을 확인하지 않고 $a$, $b$를 구했다.",
              "남긴 경우도 $(\\alpha+\\beta)^2\\ge 4\\alpha\\beta$를 만족함을 확인하거나, 구한 방정식을 $x^2+ax+b=0$과 견주어 답해도 된다.",
              "$a$를 두 근의 합과 같다고 했다.",
            ],
            `따라서 $a=${-S}$, $b=${T}$이다.`,
          ],
        };
      },
      audit: (S, T) => {
        const item = x09Base("sum-and-product-as-roots-of-another", S, T);
        const [e1, e2, e3] = item.steps
          .filter((l) => typeof l !== "string")
          .map((l) => (l as readonly string[])[3]);
        // 답 (a, b)를 a·1000+b로 적는다. 두 근의 합 s, 곱 p인 경우는 판별식이 0 이상일 때만 남는다.
        const code = (s: number, p: number) => -s * 1000 + p;
        const keep = (cases: readonly (readonly [number, number])[]) =>
          cases
            .filter(([s, p]) => s * s - 4 * p >= 0)
            .map(([s, p]) => code(s, p));
        const flipped = keep([
          [-T, -S],
          [-S, -T],
        ]);
        return slips(item, code(S, T), {
          [e1]: flipped.length ? flipped : null,
          [e2]: [code(S, T), code(T, S)],
          // a=S로 적음
          [e3]: code(-S, T),
        });
      },
      count: 5,
    }),
    "roots-after-linear-substitution": more<
      [number, number, number, number, number]
    >({
      domain:
        "합 S는 ±1~8, 곱 T(=wp²+qS-q²), 곱하는 수 p는 2, 3, 더하는 수 q는 ±1~4, 답 w는 ±1~6",
      when: "처음 두 근의 곱 T가 0이 아니다.",
      branch: "더한 수가 양수 / 음수",
      load: "T의 절댓값 40 이하",
      each: () => grid(nonzero(8), [2, 3], nonzero(4), nonzero(6), [0]),
      test: (S, p, q, w) => {
        const T = w * p * p + q * S - q * q;
        return (T === 0 && "곱 0") || (Math.abs(T) > 40 && "값이 큼");
      },
      same: (S, p, q, w) => [keyST(S, w * p * p + q * S - q * q)],
      patch: (
        item: HighCase,
        S: number,
        p: number,
        q: number,
        w: number,
        less: number,
      ) => {
        const T = w * p * p + q * S - q * q;
        return aimed(
          {
            ...item,
            wrong: distinctQ(item.answer, [
              [w * p * p, SUBST.none],
              [w * p, once(p)],
              [T, SUBST.T],
              [p * p * T + p * q * S + q * q, forward(p, q)],
              wq(T - q * S, p * p, noSquare(q)),
              wq(T + q * S + q * q, p * p, keepSign(p, q)),
            ]),
          },
          [S, p, q, w, less],
        );
      },
      audit: (S, p, q, w, less) => {
        const T = w * p * p + q * S - q * q;
        const [z, y] = rootsOf(1, -S, T);
        const P = cr(p);
        const Q = cr(q);
        const v = (x: C) => real(x);
        const prod = (u: C, t: C) => cmul(u, t);
        return mismatch(
          x09Base("roots-after-linear-substitution", S, p, q, w, less),
          {
            [SUBST.none]: v(prod(csub(z, Q), csub(y, Q))),
            [once(p)]: v(cdiv(prod(csub(z, Q), csub(y, Q)), P)),
            [SUBST.T]: v(prod(z, y)),
            [forward(p, q)]: v(prod(cadd(cmul(P, z), Q), cadd(cmul(P, y), Q))),
            [noSquare(q)]: v(
              cdiv(csub(prod(csub(z, Q), csub(y, Q)), cmul(Q, Q)), cmul(P, P)),
            ),
            [keepSign(p, q)]: v(cdiv(prod(cadd(z, Q), cadd(y, Q)), cmul(P, P))),
          },
        );
      },
      count: 5,
    }),
    "product-of-four-differences": more<
      [readonly [number, number, number], number, number, number]
    >({
      domain: "방정식 ax²+bx+c(a는 1~3, b와 c는 ±1~6), 넣는 두 수 p<q는 ±1~4",
      when: "두 값 f(p), f(q)가 0이 아니고 그 곱이 a²으로 나누어떨어진다.",
      branch: "이차항의 계수가 1 / 1이 아님",
      load: "답의 절댓값 200 이하",
      each: () =>
        grid(span(1, 3), nonzero(6), nonzero(6), nonzero(4), nonzero(4))
          .filter(([a, b, c, p, q]) => p < q && primitive(a, b, c))
          .map(
            ([a, b, c, p, q]) =>
              [[a, b, c] as const, p, q, 0] as [
                readonly [number, number, number],
                number,
                number,
                number,
              ],
          ),
      test: (f, p, q) => {
        const [a, b, c] = f;
        const [u, v] = [a * p * p + b * p + c, a * q * q + b * q + c];
        return (
          (u * v === 0 && "값 0") ||
          ((u * v) % (a * a) !== 0 && "정수 아님") ||
          (Math.abs((u * v) / (a * a)) > 200 && "값이 큼")
        );
      },
      same: (f) => [rootsKey(...f)],
      patch: (
        item: HighCase,
        f: readonly [number, number, number],
        p: number,
        q: number,
        less: number,
      ) => {
        const [a, b, c] = f;
        const at = (t: number) => a * t * t + b * t + c;
        const [u, v] = [at(p), at(q)];
        return aimed(
          {
            ...item,
            wrong: distinctQ(item.answer, [
              [u * v, FOUR.noA],
              wq(u * v, a, FOUR.onceA),
              wq(u + v, a, FOUR.add),
              wq(u, a, only1(p)),
              wq(v, a, only1(q)),
              wq(at(-p) * at(-q), a * a, FOUR.flip),
            ]),
          },
          [f, p, q, less],
        );
      },
      audit: (f, p, q, less) => {
        const [a, b, c] = f;
        const [z, w] = rootsOf(a, b, c);
        const P = (t: number) => cmul(csub(cr(t), z), csub(cr(t), w));
        const v = (x: C) => real(x);
        return mismatch(x09Base("product-of-four-differences", f, p, q, less), {
          [FOUR.noA]: v(cmul(cr(a * a), cmul(P(p), P(q)))),
          [FOUR.onceA]: v(cmul(cr(a), cmul(P(p), P(q)))),
          [FOUR.add]: v(cadd(P(p), P(q))),
          [only1(p)]: v(P(p)),
          [only1(q)]: v(P(q)),
          [FOUR.flip]: v(cmul(P(-p), P(-q))),
        });
      },
      // 새 구조가 같은 방정식을 먼저 고른 뒤 남고, 계수 하나를 바꾸어도 값이 같은 조건을 뺀 뒤 남는 조건.
      // 답의 쏠림 · 갈래의 반을 지키며 고를 수 있는 조건은 하나다.
      count: 1,
    }),
    "natural-roots-by-shifted-product": more<[number]>({
      domain: "상수항에 더한 수 c는 2~48",
      when: "(α-1)(β-1)=c+1의 약수의 짝이 둘 이상이다. c+1이 제곱수이면 중근이 생긴다.",
      branch: "중근을 갖는 경우가 있음 / 없음",
      load: "k의 합 200 이하",
      each: () => span(2, 48).map((c) => [c] as [number]),
      test: (c) => {
        const M = c + 1;
        const pairs = span(1, M).filter((d) => M % d === 0 && d * d <= M);
        const sum = pairs.reduce((s, d) => s + d + M / d + 2, 0);
        return (
          (pairs.length < 2 && "짝이 하나") ||
          (sum > 200 && "값이 큼") ||
          // 발문의 «중근은 서로 같은 두 근으로 본다»가 답에 쓰이려면 c+1이 제곱수여야 한다(검토 HC10209 총괄 6).
          (Math.round(Math.sqrt(M)) ** 2 !== M &&
            "중근 단서가 답에 쓰이지 않음")
        );
      },
      twin: (c) => `c:${c}`,
      same: (c) => [`nat:${c}`],
      // 제곱수인 c+1만 남기면 «중근이 있음» 갈래만 남아, 한 갈래가 절반을 넘지 않는 한도에서 하나만 더한다.
      count: 1,
    }),
    "differences-across-two-equations": more<[number, number, number, number]>({
      domain: "두 방정식 x²+bx+c, x²+dx+e(계수는 ±1~5)",
      when: "두 일차항의 차, 두 상수항의 차가 0이 아니고 답이 0이 아니다.",
      branch: "값이 양수 / 음수",
      load: "답의 절댓값 120 이하",
      each: () => grid(nonzero(5), nonzero(5), nonzero(5), nonzero(5)),
      test: (b, c, d, e) => {
        const [s, u] = [d - b, e - c];
        const w = s * s * c - s * u * b + u * u;
        const at = (B: number, C: number, D: number, F: number) => {
          const [S, U] = [D - B, F - C];
          return S * S * C - S * U * B + U * U;
        };
        // 발문의 계수 하나를 바꾸어도(크기 1 늘림 · 부호 바꿈) 값이 같으면 그 계수가 답에 닿지 않는다(변조 시험).
        const bump = (v: number) => [v + Math.sign(v), -v];
        const idle = [0, 1, 2, 3].some((i) =>
          bump([b, c, d, e][i]).some((v) => {
            const x = [b, c, d, e];
            x[i] = v;
            return at(x[0], x[1], x[2], x[3]) === w;
          }),
        );
        return (
          ((s === 0 || u === 0) && "차가 0") ||
          (w === 0 && "답이 0") ||
          (Math.abs(w) > 120 && "값이 큼") ||
          (idle && "계수 하나를 바꾸어도 값이 같음")
        );
      },
      // 두 방정식을 맞바꾸어도 값이 같다(차수가 짝수).
      same: (b, c, d, e) => [
        `2eq:${[rootsKey(1, b, c), rootsKey(1, d, e)].sort().join("|")}`,
      ],
      count: 5,
    }),
    "square-roots-of-negative-roots": more<[number, number]>({
      domain: "상수항 c는 제곱수 1~64, 일차항의 계수 b는 1~20",
      when: "두 근이 서로 다른 음수이다(b>0, b²>4c).",
      branch: "두 근의 합이 홀수 / 짝수",
      load: "b는 20 이하",
      each: () => grid(span(1, 20), [1, 4, 9, 16, 25, 36, 49, 64]),
      test: (b, c) => b * b <= 4 * c && "실근 조건",
      same: (b, c) => [rootsKey(1, b, c)],
      // 검토(HC10209 후반 4, 총괄 4): 허근이어도 곱은 양수이므로 기준 2가 두 근이 실수임을 보아야 한다. 기준 2의 오류는
      // 끝까지 다른 답이 나오는 것으로, 기준 1의 부분 점수는 «하나만».
      patch: (item: HighCase, b: number, c: number) => {
        const [s0, , s2, s3, s4] = item.steps;
        const first = s0 as readonly [string, string, string, string];
        const sign = s2 as readonly [string, string, string, string];
        return {
          ...item,
          steps: [
            [
              first[0],
              "두 근의 합과 곱 가운데 하나만 바르게 구했다.",
              first[2],
              first[3],
            ],
            "두 근의 제곱근을 계산하려면 두 근이 실수인지와 그 부호를 먼저 알아야 한다.",
            [
              `판별식의 값이 $${b * b - 4 * c}$로 양수이므로 두 근은 실수이다. ${sign[0]}`,
              "두 근이 실수임을 확인하지 않았거나, 부호가 같음은 말했으나 모두 음수인 까닭을 적지 않았다.",
              "근의 공식으로 두 근을 직접 구하여 두 근이 모두 음의 실수임을 확인해도 된다.",
              "두 근을 모두 양수로 보아 두 제곱근의 곱을 양수로 두었다.",
            ],
            s3,
            s4,
          ],
        };
      },
      audit: (b, c) => {
        const r = Math.sqrt(c);
        const item = x09Base("square-roots-of-negative-roots", b, c);
        const [e1, e2, e3] = item.steps
          .filter((l) => typeof l !== "string")
          .map((l) => (l as readonly string[])[3]);
        return slips(item, -b - 2 * r, {
          // 합을 b로 보면 두 근이 모두 양수가 되어 √α√β=√αβ
          [e1]: b + 2 * r,
          [e2]: -b + 2 * r,
          [e3]: -b + 2 * r,
        });
      },
      count: 5,
    }),
    "quotient-of-high-power-sums": more<[number, number, number, number]>({
      domain:
        "방정식 x²+bx+c(b는 ±1~8, c는 ±1~9), 분자의 가장 높은 차수 e는 6, 8",
      when: "두 근이 서로 다른 실수이고(곱이 0이 아니어서 가운데 거듭제곱의 합이 양수), 답 (b²-2c)/(-b)가 정수이다.",
      branch: "상수항이 양수 / 음수",
      load: "답의 절댓값 20 이하",
      each: () => grid(nonzero(8), nonzero(9), [6, 8], [0]),
      test: (b, c) => {
        const two = b * b - 2 * c;
        return (
          (b * b <= 4 * c && "실근 조건") ||
          (two % b !== 0 && "정수 아님") ||
          (two === 0 && "답이 0") ||
          (Math.abs(two / b) > 20 && "값이 큼")
        );
      },
      // 분자의 차수 e만 다른 문항은 같은 계산이다.
      same: (b, c) => [rootsKey(1, b, c)],
      patch: (
        item: HighCase,
        b: number,
        c: number,
        e: number,
        less: number,
      ) => {
        const two = b * b - 2 * c;
        return aimed(
          {
            ...item,
            wrong: distinctQ(item.answer, [
              wq(two, b, HIGH.sign),
              [two, HIGH.top],
              [-b, HIGH.square],
              wq(two, c, HIGH.prod),
              wq(c * c, -b, HIGH.prodSq),
              [c, HIGH.front],
            ]),
          },
          [b, c, e, less],
        );
      },
      audit: (b, c, e, less) => {
        const z = rootsOf(1, b, c);
        const [S, T] = [S_(z), T_(z)];
        const two = S * S - 2 * T;
        return mismatch(x09Base("quotient-of-high-power-sums", b, c, e, less), {
          [HIGH.sign]: two / -S,
          [HIGH.top]: two,
          [HIGH.square]: (S * S) / S,
          [HIGH.prod]: two / T,
          [HIGH.prodSq]: (T * T) / S,
          [HIGH.front]: (T * T) / T,
        });
      },
      // 늘리지 않는다: 상수항이 양수이면서 답이 정수인 방정식은 몇 안 되고 앞 유형들이 같은 방정식을 먼저 썼다.
      // 한 갈래가 절반을 넘지 않으려면 이 갈래를 늘려야 한다(--probe 0). 열쇠는 공개한 문항을 막는 데 쓴다.
      count: 0,
    }),
    "least-sum-of-squares-of-real-roots": more<[number, number, number]>({
      domain:
        "k의 일차항의 계수 m은 ±2~±10의 짝수, 상수 c는 ±1~40(-c/m이 정수)",
      when: "실근의 조건의 끝 k₀=-c/m이 완전제곱식의 꼭짓점 m/2의 바깥에 있어 최소가 범위의 끝에서 나온다.",
      branch: "문자의 값이 어떤 수 이상 / 이하",
      load: "답 2k₀²은 200 이하",
      each: () => grid([2, -2, 4, -4, 6, -6, 8, -8, 10, -10], nonzero(40), [0]),
      test: (m, c) => {
        const k0 = -c / m;
        const far = k0 - m / 2;
        return (
          (!Number.isInteger(k0) && "끝이 정수 아님") ||
          (k0 === 0 && "끝이 0") ||
          ((m < 0 ? far <= 0 : far >= 0) && "꼭짓점이 범위 안") ||
          (2 * k0 * k0 > 200 && "값이 큼")
        );
      },
      same: (m, c) => [`lsq:${frac(c, m * m)}`],
      patch: (item: HighCase, m: number, c: number, less: number) => {
        const k0 = -c / m;
        return aimed(
          {
            ...item,
            wrong: distinctQ(item.answer, [
              [-(m * m) / 2 - 2 * c, LEAST.free],
              [k0 * k0, LEAST.one],
              [4 * k0 * k0, LEAST.sumSq],
              [6 * k0 * k0 + 2 * (m * k0 + c), LEAST.plus],
              // 넷만으로는 값이 늘 같은 차례(정답 ③)여서 실제 잘못 둘을 더해 자리를 고른다.
              [k0, LEAST.k],
              [3 * k0 * k0, LEAST.once],
            ]),
          },
          [m, c, less],
        );
      },
      audit: (m, c, less) => {
        // 범위의 끝 k₀에서 방정식은 중근 k₀을 갖는다. 완전제곱식의 꼭짓점은 범위와 관계없이 k=m/2이다.
        const k0 = -c / m;
        const at = (k: number) => {
          const z = rootsOf(1, -2 * k, k * k + m * k + c);
          return { S: real(cadd(z[0], z[1])), T: real(cmul(z[0], z[1])), z };
        };
        const end = at(k0);
        const h = m / 2;
        const free = 2 * h * h - 2 * m * h - 2 * c;
        return mismatch(
          x09Base("least-sum-of-squares-of-real-roots", m, c, less),
          {
            [LEAST.free]: free,
            [LEAST.one]: real(cmul(end.z[0], end.z[0])),
            [LEAST.sumSq]: end.S * end.S,
            [LEAST.plus]: end.S * end.S + 2 * end.T,
            [LEAST.k]: k0,
            [LEAST.once]: end.S * end.S - end.T,
          },
        );
      },
      count: 5,
    }),
    "isosceles-triangle-from-roots": more<[number, number, number]>({
      domain: "중근이 되는 두 값의 절반 m(1~9)과 l(-6~9), 주어진 길이 p는 2~10",
      when: "세 값 2m, 2l, 한 근이 p인 k가 서로 다르고 정수이다. 맞는지는 세 변의 조건과 근의 부호로 가린다(검산).",
      branch: "세 값이 모두 알맞음 / 맞지 않는 값이 있음",
      load: "k의 합 60 이하",
      each: () => grid(span(1, 9), span(-6, 9), span(2, 10)),
      test: (m, l, p) => {
        const a = (m + l) / 2;
        const c = -m * l;
        const third = (p * p + c) / (p - a);
        return (
          (m === l && "같은 값") ||
          (!Number.isInteger(a) && "홀짝") ||
          (p === a && "한 근이 p인 경우가 없음") ||
          (!Number.isInteger(third) && "정수 아님") ||
          ((third === 2 * m || third === 2 * l) && "값이 겹침") ||
          (third - p <= 0 && "다른 근이 양수 아님") ||
          // 주어진 길이를 1 늘려도 알맞은 k의 합이 같으면 그 길이가 답에 닿지 않는다(변조 시험 — p=2 → 3).
          (isoSum(m, l, p + 1) === isoSum(m, l, p) &&
            "길이를 바꾸어도 답이 같음")
        );
      },
      same: (m, l, p) => {
        const g = gcd(gcd(m, l), p);
        return [`iso:${m / g},${l / g},${p / g}`];
      },
      count: 5,
    }),
    "quadratic-swapping-two-roots": more<[number, number, number, number]>({
      domain:
        "방정식 x²+bx+c(b, c는 ±1~7), 이차항의 계수 m은 1~3, 넣는 수 t는 ±1~4",
      when: "두 근이 서로 다르다. 넣는 수 t만 다른 문항은 같은 이차식의 다른 값을 묻는 것이다(같은 수 열쇠가 막는다).",
      branch: "이차항의 계수가 1 / 1이 아님",
      load: "답의 절댓값 80 이하",
      each: () => grid(nonzero(7), nonzero(7), [1, 2, 3], nonzero(4)),
      test: (b, c, m, t) => {
        const w = m * (t * t + b * t + c) - t - b;
        return (
          (b * b === 4 * c && "중근") ||
          (w === 0 && "답이 0") ||
          (Math.abs(w) > 80 && "값이 큼")
        );
      },
      same: (b, c) => [rootsKey(1, b, c)],
      // 새 구조가 같은 방정식을 먼저 고른 뒤 남는 조건(--probe 1/5).
      count: 1,
    }),
    "shared-positive-root-with-squares": more<[number, number, number]>({
      domain: "함께 갖는 근 t는 2~9, 나머지 두 근 p, q는 ±1~7",
      when: "p≠q, p와 q가 t와 다르고(중근이 아님), t+p, t+q가 0이 아니다(오류 «합을 그대로 답함»이 정답과 같아지지 않게). t=1이면 t²=t여서 제곱근을 취하지 않아도 맞으므로 t는 2 이상이다(검토 HC10209 후반 6).",
      branch: "나머지 두 근의 부호가 같음 / 다름",
      load: "p²+q²은 80 이하",
      each: () => grid(span(2, 9), nonzero(7), nonzero(7)),
      test: (t, p, q) =>
        ((p === q || p === t || q === t || t + p === 0 || t + q === 0) &&
          "근의 조건") ||
        (p * p + q * q > 80 && "값이 큼"),
      // 함께 갖는 근과 a가 문항마다 다르다(한 문항을 풀면 다른 문항의 a를 알게 되지 않게). 공개한 판까지 견준다.
      twin: (t, p) => [`t:${t}`, `a:${t + p}`],
      audit: (t, p, q) => {
        const item = x09Base("shared-positive-root-with-squares", t, p, q);
        const [e1, e2, e3] = item.steps
          .filter((l) => typeof l !== "string")
          .map((l) => (l as readonly string[])[3]);
        // 답 (a, b)를 a·1000+b로 적는다.
        const code = (a: number, b: number) => a * 1000 + b;
        return slips(item, code(-t - p, -t - q), {
          // 곱의 부호를 바꾸면 나머지 근이 -p, -q가 된다.
          [e1]: code(-t + p, -t + q),
          // t=-t도 답에 넣음
          [e2]: [code(-t - p, -t - q), code(t + p, t + q)],
          [e3]: code(t + p, t + q),
        });
      },
      // 두 방정식의 이름을 바꾼 것, 세 근을 같은 배로 늘인 것은 같은 문항이다.
      same: (t, p, q) => {
        const g = gcd(gcd(t, p), q);
        return [
          `sh:${t / g}|${[p / g, q / g].sort((x, y) => x - y).join(",")}`,
        ];
      },
      count: 5,
    }),
  }),
  same: {
    "odd-one-out-by-sum": ((
      rows: readonly (readonly [number, number, number])[],
    ) => [`odd:${frac(-rows[1][1], rows[1][0])}`]) as never,
    "sum-of-absolute-values-of-roots": ((c: number, N: number) => {
      const k = c > 0 ? N : isqrt(N * N + 4 * c);
      return [rootsKey(1, k, c)];
    }) as never,
    "one-root-is-square-of-other": ((t: number) => [`sq:${t}`]) as never,
    "square-over-conjugate-root-is-real": ((S: number, R: number) => [
      `cj:${R === 0 ? "0" : frac(R, S)}`,
    ]) as never,
  },
  extra: x09Extra,
};

/**
 * isosceles-triangle-from-roots: 방정식 x²-kx+(ak+c)(a=(m+l)/2, c=-ml)의 두 근과 길이 p가 이등변삼각형의 세 변이
 * 되는 k(중근이 되는 2m, 2l과 한 근이 p인 값)의 합. 변조 시험과 같은 물음을 고르는 단계에서 미리 묻는다.
 */
function isoSum(m: number, l: number, p: number): number {
  const [a, c] = [(m + l) / 2, -m * l];
  const ks = new Set([
    2 * m,
    2 * l,
    ...(p === a ? [] : [(p * p + c) / (p - a)]),
  ]);
  let sum = 0;
  for (const k of ks) {
    const d = k * k - 4 * (a * k + c);
    if (d < -1e-9) continue;
    const r = Math.sqrt(Math.max(d, 0));
    const [u, v] = [(k - r) / 2, (k + r) / 2];
    if (u <= 0) continue;
    const near = (x: number, y: number) => Math.abs(x - y) < 1e-9;
    const sides = [u, v, p].sort((x, y) => x - y);
    const iso = near(u, v) || near(u, p) || near(v, p);
    if (iso && sides[0] + sides[1] > sides[2] + 1e-9) sum += k;
  }
  return sum;
}

/** 공개한 유형의 풀이 함수에 늘린 판의 손질까지 한 문항(`audit`이 쓴다 — 보기로 나가는 오답을 그대로 견준다) */
function x09Base(key: string, ...args: unknown[]): HighCase {
  const s = [...basics, ...advanced].find((v) => v.key === key);
  if (!s) throw Error(key);
  return (widen(s, x09.more[key]).make as (...a: unknown[]) => HighCase)(
    ...args,
  );
}
