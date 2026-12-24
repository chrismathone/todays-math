/**
 * HC10209 이차방정식의 근과 계수의 관계 — 확장 판의 새 구조 (공통수학1 3만 문항 계획 3절).
 *
 * 공개한 유형과 «주어진 것 → 묻는 것»이 다른 구조를 칸마다 둔다. `args`는 비우고 `more`로 조건을 고른다. 처음부터 지키는
 * 기준(HC10104 · HC10110 검토):
 * - 오답의 설명은 그 보기의 값을 실제로 계산한 잘못이다. `audit`이 두 근을 수치로 구해 설명대로 다시 계산해 견준다.
 * - 서술형의 «오류»대로 하면 정답이 나오지 않고, «다른 풀이»대로 하면 정답이 나온다. 기준 1의 다른 풀이는 기준 2, 3에
 *   짝이 있다. 부분 점수는 그 기준의 만점보다 덜 된 상태이고 앞 기준의 만점을 다시 주지 않는다.
 * - 차시 전체 «같은 수» 열쇠(`xhkit.ts`의 `rootsKey`)로 공개 · 늘린 문항과 같은 방정식(같은 배, x를 -x로 바꾼 것)을
 *   다시 쓰지 않는다.
 * - 조건을 하나 빼도 답이 정해지는 문항, 보기의 값을 넣어 보기만 하면 정답만 남는 객관식은 만들지 않는다. 그래서
 *   «k의 값»을 묻는 갈래(두 근의 합이 0, 연속하는 자연수)는 단답형이다.
 * - 부등식은 일차부등식(중학교)만 쓴다. 판별식이 k의 이차식이 되는 범위 문제는 이차부등식(뒤 차시)이라 만들지 않는다.
 *   판별식은 정해진 수를 넣어 부호만 본다.
 *
 * 검산(check)은 풀이와 다른 길로 값을 다시 구한다: 방정식의 두 근을 실제로 구해 식에 넣고, 미지수는 정수를 모두 넣어
 * 본다(근과 계수의 관계를 쓰지 않는다).
 */
import {
  E,
  coef,
  eq,
  int,
  n,
  need,
  only,
  plus,
  put,
  range,
  res,
  same as sameValue,
  times,
  type Sum,
} from "../../check";
import { P } from "../../mp";
import { spec, type HighCase, type HighSpec, type Slot } from "../../spec";
import { approx, div, isReal, mul, quadRoots } from "../equations/check";
import { grid, nonzero, span, spread } from "../grid";
import {
  PRE,
  PROD,
  SUM,
  head,
  lead,
  over,
  paren,
  powerBase,
  tri,
  vieta,
} from "./kit";
import {
  aimQ,
  cadd,
  cdiv,
  cmul,
  cr,
  distinctQ,
  keyST,
  mismatch,
  primitive,
  q,
  real,
  rootsKey,
  rootsOf,
  slips,
  wq,
} from "./xhkit";

const ROOTS = "두 근을 $\\alpha$, $\\beta$라 할 때";
/** 더하는 자리의 수 `+3`, `-3` */
const sg = (v: number) => (v < 0 ? `${v}` : `+${v}`);
/** 더하는 자리의 일차항 `+x`, `-3x` */
const term = (v: number, l: string) =>
  v === 1 ? `+${l}` : v === -1 ? `-${l}` : `${sg(v)}${l}`;
const kPoly = (cs: readonly number[]) => P.coef(cs, "k").tex;
const roots = (f: Slot) => quadRoots(E(String(f)));
/** 두 근을 실제로 구해 더하고 곱한 값 */
const both = (f: Slot) => {
  const [z, w] = roots(f);
  return [eq(SUM, plus(z, w)), eq(PROD, mul(z, w))];
};
/** 수치로 구한 두 근과 그 합 · 곱 */
const numeric = (a: number, b: number, c: number) => {
  const [z, w] = rootsOf(a, b, c);
  return { z, w, S: real(cadd(z, w)), T: real(cmul(z, w)) };
};
/** 객관식: 정답 자리에 놓을 수 있으면 놓은 문항, 아니면 null */
const placed = (item: HighCase, args: readonly unknown[]) => aimQ(item, args);
const sorted = (list: readonly number[]) => [...list].sort((x, y) => x - y);
/** 실수 두 근의 근삿값(허근이면 null) */
const realPair = (f: Sum): [number, number] | null => {
  const [z, w] = quadRoots(f);
  if (!isReal(z) || !isReal(w)) return null;
  return [approx(z)[0], approx(w)[0]];
};
const ints = (list: readonly number[]) => `$${list.join("$, $")}$`;
/** 더하는 자리의 «p×x»: `+3\times x`, `-x`(1은 쓰지 않는다) */
const by = (p: number, x: string) =>
  `${p > 0 ? "+" : "-"}${Math.abs(p) === 1 ? "" : `${Math.abs(p)}\\times `}${x}`;
const minus1 = (a: Sum, b: Sum) => plus(a, times(b, n(-1)));
function gcdOf(x: number, y: number): number {
  return y ? gcdOf(y, x % y) : Math.abs(x);
}

/* ── 기본 · 객관식 ─────────────────────────────────────────────────────── */

const SHIFT = {
  sign: "두 근의 합의 부호를 바꾸지 않았다.",
  noSq: "전개할 때 상수항을 빠뜨렸다.",
  noMid: "전개할 때 두 근의 합이 들어간 항을 빠뜨렸다.",
  twice: "전개한 식의 상수항을 곱 대신 두 수의 합으로 계산했다.",
  noA: "두 근의 합과 곱을 구할 때 이차항의 계수로 나누지 않았다.",
};
function shiftedItem(a: number, b: number, c: number, p: number): HighCase {
  const top = c - b * p + a * p * p;
  const ans = q(top, a);
  return {
    branch: p > 0 ? "더하는 수가 양수" : "더하는 수가 음수",
    slots: [tri(a, b, c), sg(p), sg(p)],
    answer: `$${ans}$`,
    steps: [
      vieta(a, b, c),
      `$(\\alpha${sg(p)})(\\beta${sg(p)})=\\alpha\\beta${lead(p)}(\\alpha+\\beta)+${p * p}$이다.`,
      `따라서 구하는 값은 $${over(c, a)}${by(p, paren(over(-b, a)))}+${p * p}=${ans}$이다.`,
    ],
    wrong: distinctQ(`$${ans}$`, [
      wq(c + b * p + a * p * p, a, SHIFT.sign),
      wq(c - b * p, a, SHIFT.noSq),
      wq(c + a * p * p, a, SHIFT.noMid),
      wq(c - b * p + 2 * a * p, a, SHIFT.twice),
      a !== 1 ? wq(c - b * p + p * p, 1, SHIFT.noA) : null,
    ]),
  };
}
const shiftedProduct = spec({
  key: "product-of-shifted-roots",
  format: "객관식",
  difficulty: "기본",
  title: "두 근에 같은 수를 더한 두 수의 곱",
  ability: "calculation",
  plan: "곱을 전개하여 두 근의 합과 곱으로 나타낸 뒤 근과 계수의 관계의 값을 넣는다.",
  why: "두 근을 구하지 않고 전개한 식에 합과 곱을 넣으면 된다.",
  concepts: [1, 2],
  pre: [PRE.expand, PRE.symmetric],
  prompt: `이차방정식 $@=0$의 ${ROOTS}, $(\\alpha@)(\\beta@)$의 값은?`,
  args: [],
  more: {
    domain:
      "ax²+bx+c(a는 1~3, b와 c는 ±1~9, 계수의 최대공약수 1), 더하는 수 p는 ±1~4",
    when: "값이 정수이다(a가 c-bp+ap²의 약수). 실제 잘못으로 센 오답이 넷 이상이다.",
    branch: "더하는 수가 양수 / 음수",
    load: "답의 절댓값 40 이하",
    each: () =>
      spread(
        grid(span(1, 3), nonzero(9), nonzero(9), nonzero(4)).filter(
          ([a, b, c]) => primitive(a, b, c),
        ),
        "product-of-shifted-roots",
      ),
    test: (a, b, c, p) => {
      const top = c - b * p + a * p * p;
      return (
        (top % a !== 0 && "정수 아님") ||
        (top === 0 && "답이 0") ||
        (Math.abs(top / a) > 40 && "값이 큼") ||
        (!placed(shiftedItem(a, b, c, p), [a, b, c, p]) &&
          "보기를 놓을 수 없음")
      );
    },
    same: (a, b, c) => [rootsKey(a, b, c)],
    audit: (a, b, c, p) => {
      const { S, T } = numeric(a, b, c);
      return mismatch(placed(shiftedItem(a, b, c, p), [a, b, c, p])!, {
        [SHIFT.sign]: T - p * S + p * p,
        [SHIFT.noSq]: T + p * S,
        [SHIFT.noMid]: T + p * p,
        [SHIFT.twice]: T + p * S + 2 * p,
        [SHIFT.noA]: a * T + p * a * S + p * p,
      });
    },
    count: 4,
  },
  make: (a: number, b: number, c: number, p: number) =>
    placed(shiftedItem(a, b, c, p), [a, b, c, p]) ?? shiftedItem(a, b, c, p),
  // 두 자리의 수를 따로 읽는다(한쪽만 바꾸면 값이 유리수가 아니게 되어 검산이 거절한다 — 변조 시험).
  check([f, p0, p1]) {
    const [z, w] = roots(f);
    return res(mul(plus(z, n(Number(p0))), plus(w, n(Number(p1)))), both(f));
  },
});

const RATIO2 = {
  noTwo: "$\\alpha^2+\\beta^2$을 $(\\alpha+\\beta)^2$으로 보았다.",
  plus: "$\\alpha^2+\\beta^2$을 구할 때 $2\\alpha\\beta$를 빼지 않고 더했다.",
  noDen: "$\\alpha^2+\\beta^2$의 값만 구하고 $\\alpha\\beta$로 나누지 않았다.",
  sumTop: "통분한 분자를 $\\alpha+\\beta$로 썼다.",
  flip: "분자와 분모를 바꾸어 $\\dfrac{\\alpha\\beta}{\\alpha^2+\\beta^2}$의 값을 구했다.",
};
function ratioItem(a: number, b: number, c: number): HighCase {
  const top = b * b - 2 * a * c;
  const ans = q(top, a * c);
  return {
    branch: c * a > 0 ? "두 근의 곱이 양수" : "두 근의 곱이 음수",
    slots: [tri(a, b, c)],
    answer: `$${ans}$`,
    steps: [
      vieta(a, b, c),
      `$\\dfrac{\\beta}{\\alpha}+\\dfrac{\\alpha}{\\beta}=\\dfrac{\\alpha^2+\\beta^2}{\\alpha\\beta}$이고, $\\alpha^2+\\beta^2=(\\alpha+\\beta)^2-2\\alpha\\beta=${powerBase(over(-b, a))}^2-2\\times ${paren(over(c, a))}=${q(top, a * a)}$이다.`,
      `따라서 구하는 값은 $${q(top, a * a)}\\div ${paren(over(c, a))}=${ans}$이다.`,
    ],
    wrong: distinctQ(`$${ans}$`, [
      wq(b * b, a * c, RATIO2.noTwo),
      wq(b * b + 2 * a * c, a * c, RATIO2.plus),
      wq(top, a * a, RATIO2.noDen),
      wq(-b, c, RATIO2.sumTop),
      wq(a * c, top, RATIO2.flip),
    ]),
  };
}
const ratioSum = spec({
  key: "sum-of-ratios-of-roots",
  format: "객관식",
  difficulty: "기본",
  title: "두 근의 비의 합",
  ability: "calculation",
  plan: "통분하여 분자를 제곱의 합으로 만들고 곱셈 공식의 변형으로 합과 곱의 식으로 바꾼다.",
  why: "통분과 제곱의 합의 변형을 한 번씩 쓰면 된다.",
  concepts: [1, 2],
  pre: [PRE.symmetric, PRE.squareSum],
  prompt: `이차방정식 $@=0$의 ${ROOTS}, $\\dfrac{\\beta}{\\alpha}+\\dfrac{\\alpha}{\\beta}$의 값은?`,
  args: [],
  more: {
    domain: "ax²+bx+c(a는 1~3, b는 ±1~9, c는 ±1~6, 계수의 최대공약수 1)",
    when: "두 근의 곱이 0이 아니다. 값이 0이 아니고 실제 잘못으로 센 오답이 넷 이상이다.",
    branch: "두 근의 곱이 양수 / 음수",
    load: "답의 분모 12 이하, 절댓값 30 이하",
    each: () =>
      spread(
        grid(span(1, 3), nonzero(9), nonzero(6)).filter(([a, b, c]) =>
          primitive(a, b, c),
        ),
        "sum-of-ratios-of-roots",
      ),
    test: (a, b, c) => {
      const top = b * b - 2 * a * c;
      return (
        (top === 0 && "답이 0") ||
        (Math.abs(a * c) / gcdOf(top, a * c) > 12 && "분모가 큼") ||
        (Math.abs(top / (a * c)) > 30 && "값이 큼") ||
        (!placed(ratioItem(a, b, c), [a, b, c]) && "보기를 놓을 수 없음")
      );
    },
    same: (a, b, c) => [rootsKey(a, b, c)],
    audit: (a, b, c) => {
      const { S, T } = numeric(a, b, c);
      const sq = S * S - 2 * T;
      return mismatch(placed(ratioItem(a, b, c), [a, b, c])!, {
        [RATIO2.noTwo]: (S * S) / T,
        [RATIO2.plus]: (S * S + 2 * T) / T,
        [RATIO2.noDen]: sq,
        [RATIO2.sumTop]: S / T,
        [RATIO2.flip]: T / sq,
      });
    },
    count: 4,
  },
  make: (a: number, b: number, c: number) =>
    placed(ratioItem(a, b, c), [a, b, c]) ?? ratioItem(a, b, c),
  check([f]) {
    const [z, w] = roots(f);
    return res(plus(div(w, z), div(z, w)), both(f));
  },
});

/* ── 기본 · 단답형 ─────────────────────────────────────────────────────── */

/** 한 근이 r, 다른 근이 t/a. 일차항의 계수 k가 비어 있어 두 근의 곱으로 다른 근을 구한다. */
const otherByProduct = spec({
  key: "other-root-from-product",
  format: "단답형",
  difficulty: "기본",
  title: "두 근의 곱으로 구하는 다른 한 근",
  ability: "understanding",
  plan: "모르는 계수가 일차항에 있으므로 두 근의 곱을 써서 다른 근을 바로 구한다.",
  why: "상수항과 이차항의 계수만으로 두 근의 곱이 정해진다는 것을 한 번 쓴다.",
  concepts: [1, 3],
  pre: [PRE.solution, PRE.linear],
  prompt:
    "이차방정식 $@x^2+kx@=0$의 한 근이 $@$일 때, 다른 한 근을 구하시오. (단, $k$는 상수이다.)",
  args: [],
  more: {
    domain: "이차항의 계수 a는 1~3, 한 근 r은 ±1~6, 다른 근 t/a(t는 ±1~12)",
    when: "두 근이 다르고 0이 아니다. 상수항 rt의 절댓값이 30 이하이고 세 계수의 최대공약수가 1이다.",
    branch: "두 근의 부호가 같음 / 다름",
    load: "k의 절댓값 30 이하",
    each: () =>
      spread(
        grid(span(1, 3), nonzero(6), nonzero(12)),
        "other-root-from-product",
      ),
    test: (a, r, t) => {
      const k = -(a * r + t);
      return (
        (t === a * r && "중근") ||
        (Math.abs(r * t) > 30 && "상수항이 큼") ||
        (Math.abs(k) > 30 && "k가 큼") ||
        (!primitive(a, k, r * t) && "계수의 공약수")
      );
    },
    same: (a, r, t) => [rootsKey(a, -(a * r + t), r * t)],
    count: 4,
  },
  make(a: number, r: number, t: number) {
    const c = r * t;
    return {
      branch: r * t > 0 ? "두 근의 부호가 같음" : "두 근의 부호가 다름",
      slots: [head(a), sg(c), r],
      answer: `$${q(t, a)}$`,
      steps: [
        `다른 한 근을 $\\beta$라 하면 근과 계수의 관계에서 두 근의 곱은 $${over(c, a)}$이므로 $${head(r)}\\beta=${over(c, a)}$이다.`,
        `따라서 $\\beta=${q(t, a)}$이다.`,
      ],
    };
  },
  check([lead0, c0, r0]) {
    const a = lead0 === "" ? 1 : lead0 === "-" ? -1 : Number(lead0);
    const [c, r] = [Number(c0), Number(r0)];
    // 한 근을 넣어 k를 정한 뒤 두 근을 실제로 구한다.
    const k = n(-(a * r * r + c), r);
    const f = plus(plus(times(n(a), E("x^2")), times(k, E("x"))), n(c));
    const [z, w] = quadRoots(f);
    const other = only([z, w].filter((v) => !sameValue(v, n(r))));
    return res(other, eq("\\beta", other));
  },
});

const reciprocalPlus = spec({
  key: "product-of-root-plus-reciprocal",
  format: "단답형",
  // 네 항 전개 · 통분 · 제곱의 합의 변형이 모두 들어 기본보다 어렵다(검토 HC10209 전반 5).
  difficulty: "응용",
  title: "근과 그 역수의 합끼리의 곱",
  ability: "calculation",
  plan: "곱을 전개해 두 근의 곱과 제곱의 합으로 정리한 뒤 합과 곱을 넣는다.",
  why: "전개한 네 항을 두 근의 곱과 제곱의 합으로 묶으면 된다.",
  concepts: [1, 2],
  pre: [PRE.expand, PRE.symmetric],
  prompt: `이차방정식 $@=0$의 ${ROOTS}, $\\left(\\alpha+\\dfrac{1}{\\alpha}\\right)\\left(\\beta+\\dfrac{1}{\\beta}\\right)$의 값을 구하시오.`,
  args: [],
  more: {
    domain: "x²+bx+c(b는 ±1~9, c는 ±2~9)",
    when: "두 근의 곱이 0도 1도 아니다(1이면 식의 값이 b²뿐이다).",
    branch: "두 근의 곱이 양수 / 음수",
    load: "답의 절댓값 40 이하",
    each: () =>
      spread(
        grid(nonzero(9), nonzero(9)).filter(([, c]) => Math.abs(c) >= 2),
        "product-of-root-plus-reciprocal",
      ),
    test: (b, c) => {
      const top = (c - 1) * (c - 1) + b * b;
      return Math.abs(top / c) > 40 && "값이 큼";
    },
    same: (b, c) => [rootsKey(1, b, c)],
    count: 4,
  },
  make(b: number, c: number) {
    const u = b * b - 2 * c;
    const ans = q((c - 1) * (c - 1) + b * b, c);
    return {
      branch: c > 0 ? "두 근의 곱이 양수" : "두 근의 곱이 음수",
      slots: [tri(1, b, c)],
      answer: `$${ans}$`,
      steps: [
        vieta(1, b, c),
        "전개하면 $\\left(\\alpha+\\dfrac{1}{\\alpha}\\right)\\left(\\beta+\\dfrac{1}{\\beta}\\right)=\\alpha\\beta+\\dfrac{\\alpha}{\\beta}+\\dfrac{\\beta}{\\alpha}+\\dfrac{1}{\\alpha\\beta}=\\alpha\\beta+\\dfrac{\\alpha^2+\\beta^2+1}{\\alpha\\beta}$이다.",
        `$\\alpha^2+\\beta^2=(\\alpha+\\beta)^2-2\\alpha\\beta=${u}$이므로 구하는 값은 $${c}+${paren(q(u + 1, c))}=${ans}$이다.`,
      ],
    };
  },
  check([f]) {
    const [z, w] = roots(f);
    const one = n(1);
    return res(
      mul(plus(z, div(one, z)), plus(w, div(one, w))),
      both(f),
      eq("\\alpha^2+\\beta^2", plus(mul(z, z), mul(w, w))),
    );
  },
});

/* ── 기본 · 서술형 ─────────────────────────────────────────────────────── */

const productFromSquares = spec({
  key: "constant-from-sum-of-squares",
  format: "서술형",
  difficulty: "기본",
  title: "두 근의 제곱의 합으로 구하는 상수항",
  ability: "understanding",
  plan: "합과 곱을 나타내고 제곱의 합을 합과 곱의 식으로 바꾸어 k에 대한 일차방정식을 푼다.",
  why: "모르는 수가 두 근의 곱에만 있어 일차방정식 하나로 정해진다.",
  concepts: [1, 3],
  pre: [PRE.symmetric, PRE.linear],
  prompt:
    "이차방정식 $x^2@+k=0$의 두 근 $\\alpha$, $\\beta$에 대하여 $\\alpha^2+\\beta^2=@$일 때, 상수 $k$의 값을 구하고, 그 과정을 서술하시오.",
  args: [],
  more: {
    domain: "두 근의 합 s는 ±1~8, 제곱의 합 N은 1~60",
    when: "k=(s²-N)/2가 0이 아닌 정수이다(허근이어도 된다).",
    branch: "상수가 양수 / 음수",
    load: "k의 절댓값 30 이하",
    each: () =>
      spread(grid(nonzero(8), span(1, 60)), "constant-from-sum-of-squares"),
    test: (s, N) => {
      const k = (s * s - N) / 2;
      return (
        (!Number.isInteger(k) && "정수 아님") ||
        (k === 0 && "k=0") ||
        (Math.abs(k) > 30 && "k가 큼")
      );
    },
    same: (s, N) => [keyST(s, (s * s - N) / 2)],
    // 세 오류(곱의 부호 · 2αβ를 더함 · 이항의 부호)는 모두 N=s²+2k가 되어 -k에 이른다(k≠0이면 정답과 다르다).
    audit: (s, N) => {
      const k = (s * s - N) / 2;
      const item = constItem(s, N);
      const errs = (
        item.steps.filter(
          (l) => typeof l !== "string",
        ) as readonly (readonly string[])[]
      ).map((l) => l[3]);
      return slips(item, k, Object.fromEntries(errs.map((e) => [e, -k])));
    },
    count: 4,
  },
  make: (s: number, N: number) => constItem(s, N),
  check([t, N0]) {
    return constCheck(String(t), Number(N0));
  },
});
function constItem(s: number, N: number): HighCase {
  const k = (s * s - N) / 2;
  return {
    branch: k > 0 ? "상수가 양수" : "상수가 음수",
    slots: [term(-s, "x"), N],
    answer: `$k=${k}$`,
    steps: [
      [
        `근과 계수의 관계에서 $\\alpha+\\beta=${s}$, $\\alpha\\beta=k$이다.`,
        "두 근의 합과 곱 가운데 하나만 바르게 나타냈다.",
        "$(x-\\alpha)(x-\\beta)$를 전개한 식과 계수를 견주어 두 근의 합과 곱을 구해도 된다.",
        "두 근의 곱을 $-k$로 부호를 바꾸어 썼다.",
      ],
      "$(\\alpha+\\beta)^2=\\alpha^2+2\\alpha\\beta+\\beta^2$이므로 $\\alpha^2+\\beta^2=(\\alpha+\\beta)^2-2\\alpha\\beta$이다.",
      [
        `$(\\alpha+\\beta)^2=${s * s}$이므로 주어진 값과 두 근의 곱을 넣으면 $${N}=${s * s}-2k$이다.`,
        "곱셈 공식의 변형은 썼으나 주어진 값과 같다고 놓은 식을 세우지 못했다.",
        `두 근이 방정식을 만족함을 이용하여 $\\alpha^2+\\beta^2=${head(s)}(\\alpha+\\beta)-2k$로 나타내어 식을 세워도 된다.`,
        "$2\\alpha\\beta$를 빼지 않고 더했다.",
      ],
      [
        `정리하면 $2k=${s * s - N}$이므로 $k=${k}$이다.`,
        "$2k$의 값까지 구했으나 $k$를 구하지 못했다.",
        `양변에서 $${s * s}$를 빼고 $-2$로 나누어 구해도 된다.`,
        "$-2k$를 이항할 때 부호를 바꾸지 않았다.",
      ],
      `확인하면 $k=${k}$일 때 $\\alpha^2+\\beta^2=${powerBase(String(s))}^2-2\\times ${paren(String(k))}=${N}$이다.`,
    ],
  };
}
function constCheck(t: string, N: number) {
  const s = -int(coef(E(`x^2${t}`), "x", 1));
  const k = only(
    range(-80, 80).filter((v) => {
      const [z, w] = quadRoots(E(`x^2-(${s})x+(${v})`));
      return sameValue(plus(mul(z, z), mul(w, w)), n(N));
    }),
  );
  const [z, w] = quadRoots(E(`x^2-(${s})x+(${k})`));
  const S = plus(z, w);
  return res(
    `$k=${k}$`,
    [eq(SUM, S)],
    [eq("(\\alpha+\\beta)^2", mul(S, S))],
    [eq("k", k)],
  );
}

const cubeTimes = spec({
  key: "cube-times-root-sum",
  format: "서술형",
  difficulty: "기본",
  title: "두 근의 곱으로 묶어 구하는 식의 값",
  ability: "calculation",
  plan: "공통인수 αβ로 묶은 뒤 제곱의 합을 합과 곱의 식으로 바꾸어 계산한다.",
  why: "공통인수로 묶으면 이미 아는 제곱의 합의 변형이 된다.",
  concepts: [1, 2],
  pre: [PRE.symmetric, PRE.factor],
  prompt: `이차방정식 $@=0$의 ${ROOTS}, $\\alpha^3\\beta+\\alpha\\beta^3$의 값을 구하고, 그 과정을 서술하시오.`,
  args: [],
  more: {
    domain: "x²+bx+c(b는 ±1~7, c는 ±2~6)",
    when: "답이 0이 아니다. 채점의 오류대로 한 값(곱의 부호, 제곱의 합, 곱하지 않음)이 정답과 다르다.",
    branch: "두 근의 곱이 양수 / 음수",
    load: "답의 절댓값 300 이하",
    each: () =>
      spread(
        grid(nonzero(7), nonzero(6)).filter(([, c]) => Math.abs(c) >= 2),
        "cube-times-root-sum",
      ),
    test: (b, c) => {
      const ans = c * (b * b - 2 * c);
      return (ans === 0 && "답이 0") || (Math.abs(ans) > 300 && "값이 큼");
    },
    audit: (b, c) => {
      const u = b * b - 2 * c;
      const ans = c * u;
      const bad = [-c * (b * b + 2 * c), c * b * b, u];
      return bad.some((v) => v === ans) && "오류대로 해도 정답";
    },
    same: (b, c) => [rootsKey(1, b, c)],
    count: 4,
  },
  make(b: number, c: number) {
    const u = b * b - 2 * c;
    const ans = c * u;
    return {
      branch: c > 0 ? "두 근의 곱이 양수" : "두 근의 곱이 음수",
      slots: [tri(1, b, c)],
      answer: `$${ans}$`,
      steps: [
        [
          vieta(1, b, c),
          "두 근의 합과 곱 가운데 하나만 바르게 구했다.",
          "근의 공식으로 두 근을 구하여 더하고 곱해도 된다.",
          `두 근의 곱을 $${-c}$로 부호를 바꾸어 썼다.`,
        ],
        "두 항에 공통인 $\\alpha\\beta$로 묶으면 $\\alpha^3\\beta+\\alpha\\beta^3=\\alpha\\beta(\\alpha^2+\\beta^2)$이다.",
        [
          `$\\alpha^2+\\beta^2=(\\alpha+\\beta)^2-2\\alpha\\beta=${u}$이다.`,
          "$\\alpha\\beta$로 묶었으나 $\\alpha^2+\\beta^2$의 값을 구하지 못했다.",
          // 검토(HC10209 전반 8): 차수를 낮추는 맞는 풀이도 허용한다.
          "두 근이 방정식을 만족함을 이용하여 $\\alpha^2$, $\\beta^2$의 차수를 낮추어 구하거나, 근의 공식으로 구한 두 근을 각각 제곱하여 더해도 된다.",
          "$\\alpha^2+\\beta^2$을 $(\\alpha+\\beta)^2$으로 보았다.",
        ],
        "구한 두 값을 묶은 식에 넣는다.",
        [
          `따라서 $\\alpha^3\\beta+\\alpha\\beta^3=${c}\\times ${paren(String(u))}=${ans}$이다.`,
          "두 값을 곱하는 식은 세웠으나 곱을 잘못 계산했다.",
          "근의 공식으로 구한 두 근을 식에 바로 넣어 계산해도 된다.",
          "$\\alpha\\beta$를 곱하지 않고 $\\alpha^2+\\beta^2$의 값을 답했다.",
        ],
      ],
    };
  },
  check([f]) {
    const [z, w] = roots(f);
    const sq = plus(mul(z, z), mul(w, w));
    const v = mul(mul(z, w), sq);
    return res(
      v,
      both(f),
      [eq("\\alpha^2+\\beta^2", sq)],
      [eq("\\alpha^3\\beta+\\alpha\\beta^3", v)],
    );
  },
});

/* ── 응용 · 객관식 ─────────────────────────────────────────────────────── */

const FOURTH = {
  noTail: "$(\\alpha^2+\\beta^2)^2$에서 $2\\alpha^2\\beta^2$을 빼지 않았다.",
  once: "$2\\alpha^2\\beta^2$ 대신 $2\\alpha\\beta$를 뺐다.",
  plusTail: "$2\\alpha^2\\beta^2$을 빼지 않고 더했다.",
  oneSq: "$2\\alpha^2\\beta^2$에서 $2$를 빠뜨렸다.",
  sq4: "$\\alpha^2+\\beta^2$을 $(\\alpha+\\beta)^2$으로 보았다.",
  dbl: "$2\\alpha^2\\beta^2$ 대신 $(2\\alpha\\beta)^2$을 뺐다.",
};
function fourthItem(b: number, c: number): HighCase {
  const u = b * b - 2 * c;
  const ans = u * u - 2 * c * c;
  return {
    branch: b * b > 4 * c ? "두 근이 실수" : "두 근이 허수",
    slots: [tri(1, b, c)],
    answer: `$${ans}$`,
    steps: [
      vieta(1, b, c),
      `$\\alpha^2+\\beta^2=(\\alpha+\\beta)^2-2\\alpha\\beta=${u}$이다.`,
      `$\\alpha^4+\\beta^4=(\\alpha^2+\\beta^2)^2-2\\alpha^2\\beta^2=${powerBase(String(u))}^2-2\\times ${powerBase(String(c))}^2=${ans}$이다.`,
    ],
    wrong: distinctQ(`$${ans}$`, [
      [u * u, FOURTH.noTail],
      [u * u - 2 * c, FOURTH.once],
      [u * u + 2 * c * c, FOURTH.plusTail],
      [u * u - c * c, FOURTH.oneSq],
      [b ** 4 - 2 * c * c, FOURTH.sq4],
      // 정답보다 늘 작은 잘못 — 이것이 없으면 정답이 ①, ②에만 놓인다(공용 시험의 «세 곳»).
      [u * u - 4 * c * c, FOURTH.dbl],
    ]),
  };
}
const fourthPower = spec({
  key: "fourth-power-sum",
  format: "객관식",
  difficulty: "응용",
  title: "두 근의 네제곱의 합",
  ability: "calculation",
  plan: "제곱의 합을 먼저 구하고, 그것을 다시 제곱의 합의 변형에 넣는다.",
  why: "제곱의 합의 변형을 두 번 거듭 써야 한다.",
  concepts: [1, 2],
  pre: [PRE.symmetric, PRE.squareSum],
  prompt: `이차방정식 $@=0$의 ${ROOTS}, $\\alpha^4+\\beta^4$의 값은?`,
  args: [],
  more: {
    domain: "x²+bx+c(b는 ±1~6, c는 ±1~6)",
    when: "답이 0이 아니고 실제 잘못으로 센 오답이 넷 이상이다.",
    branch: "두 근이 실수 / 허수",
    load: "답의 절댓값 400 이하",
    each: () => spread(grid(nonzero(6), nonzero(6)), "fourth-power-sum"),
    test: (b, c) => {
      const u = b * b - 2 * c;
      const ans = u * u - 2 * c * c;
      return (
        (ans === 0 && "답이 0") ||
        (Math.abs(ans) > 400 && "값이 큼") ||
        (b * b === 4 * c && "중근") ||
        (!placed(fourthItem(b, c), [b, c]) && "보기를 놓을 수 없음")
      );
    },
    same: (b, c) => [rootsKey(1, b, c)],
    audit: (b, c) => {
      const { S, T } = numeric(1, b, c);
      const u = S * S - 2 * T;
      return mismatch(placed(fourthItem(b, c), [b, c])!, {
        [FOURTH.noTail]: u * u,
        [FOURTH.once]: u * u - 2 * T,
        [FOURTH.plusTail]: u * u + 2 * T * T,
        [FOURTH.oneSq]: u * u - T * T,
        [FOURTH.sq4]: S ** 4 - 2 * T * T,
        [FOURTH.dbl]: u * u - (2 * T) ** 2,
      });
    },
    count: 4,
  },
  make: (b: number, c: number) =>
    placed(fourthItem(b, c), [b, c]) ?? fourthItem(b, c),
  check([f]) {
    const [z, w] = roots(f);
    const z2 = mul(z, z);
    const w2 = mul(w, w);
    return res(plus(mul(z2, z2), mul(w2, w2)), both(f));
  },
});

const RECIP = {
  sign: "두 근의 합의 부호를 바꾸지 않았다.",
  noSq: "분모를 전개할 때 상수항을 빠뜨렸다.",
  flip: "통분한 분자와 분모를 바꾸어 썼다.",
};
// 식이 α-1처럼 빼는 꼴이면 «빼는 수»라 적는다(검토 HC10209 전반 6).
const recipTopOnce = (p: number) =>
  p > 0
    ? "통분한 분자에서 더하는 수를 한 번만 더했다."
    : "통분한 분자에서 빼는 수를 한 번만 뺐다.";
const recipPlain = (p: number) =>
  `${p > 0 ? "더하는" : "빼는"} 수를 생각하지 않고 $\\dfrac{1}{\\alpha}+\\dfrac{1}{\\beta}$를 구했다.`;
function recipItem(b: number, c: number, p: number): HighCase {
  const top = -b + 2 * p;
  const low = c - b * p + p * p;
  const ans = q(top, low);
  return {
    branch: p > 0 ? "더하는 수가 양수" : "더하는 수가 음수",
    slots: [tri(1, b, c), sg(p), sg(p)],
    answer: `$${ans}$`,
    steps: [
      vieta(1, b, c),
      `통분하면 $\\dfrac{1}{\\alpha${sg(p)}}+\\dfrac{1}{\\beta${sg(p)}}=\\dfrac{(\\alpha+\\beta)${sg(2 * p)}}{\\alpha\\beta${lead(p)}(\\alpha+\\beta)+${p * p}}$이다.`,
      `분자는 $${-b}${sg(2 * p)}=${top}$, 분모는 $${c}${by(p, paren(String(-b)))}+${p * p}=${low}$이므로 구하는 값은 $${ans}$이다.`,
    ],
    wrong: distinctQ(`$${ans}$`, [
      wq(b + 2 * p, c + b * p + p * p, RECIP.sign),
      wq(-b + p, low, recipTopOnce(p)),
      wq(top, c - b * p, RECIP.noSq),
      wq(-b, c, recipPlain(p)),
      wq(low, top, RECIP.flip),
    ]),
  };
}
const reciprocalShift = spec({
  key: "reciprocals-of-shifted-roots",
  format: "객관식",
  difficulty: "응용",
  title: "두 근에 같은 수를 더한 수의 역수의 합",
  ability: "calculation",
  plan: "통분하여 분자와 분모를 각각 두 근의 합과 곱으로 나타낸다.",
  why: "분자와 분모를 따로 합과 곱의 식으로 바꾸어야 한다.",
  concepts: [1, 2],
  pre: [PRE.expand, PRE.symmetric],
  prompt: `이차방정식 $@=0$의 ${ROOTS}, $\\dfrac{1}{\\alpha@}+\\dfrac{1}{\\beta@}$의 값은?`,
  args: [],
  more: {
    domain: "x²+bx+c(b, c는 ±1~8), 더하는 수 p는 ±1~4",
    when: "분모의 값 c-bp+p²(-p가 근이 아님)과 분자의 값이 0이 아니다. 실제 잘못으로 센 오답이 넷 이상이다.",
    branch: "더하는 수가 양수 / 음수",
    load: "답의 분모 15 이하, 절댓값 20 이하",
    each: () =>
      spread(
        grid(nonzero(8), nonzero(8), nonzero(4)),
        "reciprocals-of-shifted-roots",
      ),
    test: (b, c, p) => {
      const top = -b + 2 * p;
      const low = c - b * p + p * p;
      return (
        ((top === 0 || low === 0) && "값이 0이거나 없음") ||
        (Math.abs(low) / gcdOf(top, low) > 15 && "분모가 큼") ||
        (Math.abs(top / low) > 20 && "값이 큼") ||
        (!placed(recipItem(b, c, p), [b, c, p]) && "보기를 놓을 수 없음")
      );
    },
    same: (b, c) => [rootsKey(1, b, c)],
    audit: (b, c, p) => {
      const { z, w, S, T } = numeric(1, b, c);
      const P0 = cr(p);
      const exact = real(
        cadd(cdiv(cr(1), cadd(z, P0)), cdiv(cr(1), cadd(w, P0))),
      );
      if (Math.abs(exact - (S + 2 * p) / (T + p * S + p * p)) > 1e-9)
        return "정답의 식이 두 근으로 구한 값과 다름";
      return mismatch(placed(recipItem(b, c, p), [b, c, p])!, {
        [RECIP.sign]: (-S + 2 * p) / (T - p * S + p * p),
        [recipTopOnce(p)]: (S + p) / (T + p * S + p * p),
        [RECIP.noSq]: (S + 2 * p) / (T + p * S),
        [recipPlain(p)]: S / T,
        [RECIP.flip]: (T + p * S + p * p) / (S + 2 * p),
      });
    },
    count: 4,
  },
  make: (b: number, c: number, p: number) =>
    placed(recipItem(b, c, p), [b, c, p]) ?? recipItem(b, c, p),
  check([f, p0, p1]) {
    const [z, w] = roots(f);
    const one = n(1);
    return res(
      plus(div(one, plus(z, n(Number(p0)))), div(one, plus(w, n(Number(p1))))),
      both(f),
    );
  },
});

/* ── 응용 · 단답형 ─────────────────────────────────────────────────────── */

const squaresPlus = spec({
  key: "product-of-squares-plus-constant",
  format: "단답형",
  difficulty: "응용",
  title: "두 근의 제곱에 같은 수를 더한 두 수의 곱",
  ability: "calculation",
  plan: "곱을 전개하여 곱의 제곱과 제곱의 합으로 정리한 뒤 합과 곱을 넣는다.",
  why: "전개한 식에서 제곱의 합을 다시 합과 곱으로 바꾸어야 한다.",
  concepts: [1, 2],
  pre: [PRE.expand, PRE.symmetric],
  prompt: `이차방정식 $@=0$의 ${ROOTS}, $(\\alpha^2@)(\\beta^2@)$의 값을 구하시오.`,
  args: [],
  more: {
    domain: "x²+bx+c(b, c는 ±1~7), 더하는 수 p는 ±1~5",
    when: "답이 0이 아니다.",
    branch: "더하는 수가 양수 / 음수",
    load: "답의 절댓값 150 이하",
    each: () =>
      spread(
        grid(nonzero(7), nonzero(7), nonzero(5)),
        "product-of-squares-plus-constant",
      ),
    test: (b, c, p) => {
      const ans = c * c + p * (b * b - 2 * c) + p * p;
      return (ans === 0 && "답이 0") || (Math.abs(ans) > 150 && "값이 큼");
    },
    same: (b, c) => [rootsKey(1, b, c)],
    count: 4,
  },
  make(b: number, c: number, p: number) {
    const u = b * b - 2 * c;
    const ans = c * c + p * u + p * p;
    return {
      branch: p > 0 ? "더하는 수가 양수" : "더하는 수가 음수",
      slots: [tri(1, b, c), sg(p), sg(p)],
      answer: `$${ans}$`,
      steps: [
        vieta(1, b, c),
        `전개하면 $(\\alpha^2${sg(p)})(\\beta^2${sg(p)})=(\\alpha\\beta)^2${lead(p)}(\\alpha^2+\\beta^2)+${p * p}$이다.`,
        `$\\alpha^2+\\beta^2=(\\alpha+\\beta)^2-2\\alpha\\beta=${u}$이므로 구하는 값은 $${powerBase(String(c))}^2${by(p, paren(String(u)))}+${p * p}=${ans}$이다.`,
      ],
    };
  },
  check([f, p0, p1]) {
    const [z, w] = roots(f);
    return res(
      mul(plus(mul(z, z), n(Number(p0))), plus(mul(w, w), n(Number(p1)))),
      both(f),
      eq("\\alpha^2+\\beta^2", plus(mul(z, z), mul(w, w))),
    );
  },
});

const bySubstitution = spec({
  key: "asymmetric-value-by-substitution",
  format: "단답형",
  difficulty: "응용",
  title: "근을 방정식에 넣어 대칭식으로 바꾸는 식의 값",
  ability: "reasoning",
  plan: "α가 근이므로 α²을 일차식으로 바꾸면 두 근의 합만 남는다.",
  why: "대칭식이 아닌 식은 근의 성질로 차수를 낮춰야 근과 계수의 관계를 쓸 수 있다.",
  concepts: [1, 4],
  pre: [PRE.byRoot, PRE.symmetric],
  prompt: `이차방정식 $@=0$의 ${ROOTS}, $\\alpha^2@$의 값을 구하시오.`,
  args: [],
  more: {
    domain: "x²-sx+t(s는 ±1~9, t는 ±1~9)",
    when: "답 s²-t가 0이 아니다.",
    branch: "두 근이 실수 / 허수",
    load: "답의 절댓값 90 이하",
    each: () =>
      spread(grid(nonzero(9), nonzero(9)), "asymmetric-value-by-substitution"),
    test: (s, t) => (s * s === t && "답이 0") || (s * s === 4 * t && "중근"),
    same: (s, t) => [keyST(s, t)],
    count: 4,
  },
  make(s: number, t: number) {
    const ans = s * s - t;
    const tb = term(s, "\\beta");
    return {
      branch: s * s > 4 * t ? "두 근이 실수" : "두 근이 허수",
      slots: [tri(1, -s, t), tb],
      answer: `$${ans}$`,
      steps: [
        `$\\alpha$는 방정식의 근이므로 $\\alpha^2${term(-s, "\\alpha")}${sg(t)}=0$, 곧 $\\alpha^2=${head(s)}\\alpha${sg(-t)}$이다.`,
        `따라서 $\\alpha^2${tb}=${head(s)}\\alpha${tb}${sg(-t)}=${head(s)}(\\alpha+\\beta)${sg(-t)}$이다.`,
        `근과 계수의 관계에서 $\\alpha+\\beta=${s}$이므로 구하는 값은 $${powerBase(String(s))}^2${sg(-t)}=${ans}$이다.`,
      ],
    };
  },
  check([f, tb]) {
    const s = int(coef(E(`0${String(tb).replace("\\beta", "y")}`), "y", 1));
    const [z, w] = roots(f);
    return res(plus(mul(z, z), times(n(s), w)), [eq(SUM, plus(z, w))]);
  },
});

/* ── 응용 · 서술형 ─────────────────────────────────────────────────────── */

const linked = spec({
  key: "coefficients-from-linked-equations",
  format: "서술형",
  difficulty: "응용",
  title: "근이 이어진 두 이차방정식의 계수",
  ability: "reasoning",
  plan: "두 방정식에서 각각 근과 계수의 관계를 쓰고, 새 두 근의 합과 곱을 처음 두 근의 합과 곱으로 바꾸어 연립한다.",
  why: "두 방정식의 근과 계수의 관계를 이어 일차연립방정식을 세우는 문제이다.",
  concepts: [1, 3],
  pre: [PRE.expand, PRE.linear],
  prompt:
    "이차방정식 $x^2+ax+b=0$의 두 근이 $\\alpha$, $\\beta$이고, 이차방정식 $x^2+bx+a@=0$의 두 근이 $\\alpha@$, $\\beta@$일 때, 두 상수 $a$, $b$의 값을 구하고, 그 과정을 서술하시오.",
  args: [],
  more: {
    domain: "옮긴 수 h는 ±1~4, 더한 상수 v는 ±1~12",
    when: "a=(h²-2h-v)/h가 0이 아닌 정수, b=a-2h가 0이 아니다. 기준 1의 오류(합의 부호)대로 한 해가 정답과 다르다.",
    branch: "옮긴 수가 양수 / 음수",
    load: "a, b의 절댓값 20 이하",
    each: () =>
      spread(
        grid(nonzero(4), nonzero(12)),
        "coefficients-from-linked-equations",
      ),
    test: (h, v) => {
      const a = (h * h - 2 * h - v) / h;
      const b = a - 2 * h;
      return (
        (!Number.isInteger(a) && "정수 아님") ||
        ((a === 0 || b === 0) && "계수가 0") ||
        ((Math.abs(a) > 20 || Math.abs(b) > 20) && "값이 큼")
      );
    },
    audit: (h, v) => {
      const a = (h * h - 2 * h - v) / h;
      const code = (x: number, y: number) => x * 1000 + y;
      const item = linkedItem(h, v);
      const [e1, e2, e3] = (
        item.steps.filter(
          (l) => typeof l !== "string",
        ) as readonly (readonly string[])[]
      ).map((l) => l[3]);
      // 기준 1의 오류: 처음 두 근의 합을 a로 씀 → b=-a-2h, b+ha+h²=a+v. h=2이면 모순이라 둘째 방정식의 합을 b로
      // 쓴 오류를 둔다 → b=-a+2h, b-ha+h²=a+v.
      const a1 =
        h === 2 ? (2 * h + h * h - v) / (h + 2) : (v + 2 * h - h * h) / (h - 2);
      const b1 = h === 2 ? -a1 + 2 * h : -a1 - 2 * h;
      // 기준 2의 오류: 곱의 상수항 h²을 빠뜨림 → b-ha=a+v, b=a-2h
      const a2 = -(v + 2 * h) / h;
      // 기준 3의 오류: b=a+2h로 넣음 → a+2h-ha+h²=a+v
      const a3 = (h * h + 2 * h - v) / h;
      return slips(item, code(a, a - 2 * h), {
        [e1]: code(a1, b1),
        [e2]: code(a2, a2 - 2 * h),
        [e3]: code(a3, a3 + 2 * h),
      });
    },
    same: (h, v) => {
      const a = (h * h - 2 * h - v) / h;
      return [rootsKey(1, a, a - 2 * h)];
    },
    count: 4,
  },
  make: (h: number, v: number) => linkedItem(h, v),
  check([v0, h0, h1]) {
    return linkedCheck(Number(v0), Number(h0), Number(h1));
  },
});
function linkedItem(h: number, v: number): HighCase {
  const a = (h * h - 2 * h - v) / h;
  const b = a - 2 * h;
  const H = sg(h);
  return {
    branch: h > 0 ? "옮긴 수가 양수" : "옮긴 수가 음수",
    slots: [sg(v), H, H],
    answer: `$a=${a}$, $b=${b}$`,
    steps: [
      [
        `첫째 방정식에서 $\\alpha+\\beta=-a$, $\\alpha\\beta=b$이고, 둘째 방정식에서 $(\\alpha${H})+(\\beta${H})=-b$, $(\\alpha${H})(\\beta${H})=a${sg(v)}$이다.`,
        "두 방정식 가운데 한 방정식에서만 근과 계수의 관계를 바르게 썼다.",
        // 검토(HC10209 전반 7): «-1을 뺀 수» 대신 «1을 더한 수».
        `둘째 방정식의 두 근에서 각각 ${h > 0 ? `$${h}$만큼 뺀` : `$${-h}$만큼 더한`} 수가 첫째 방정식의 두 근이므로, 첫째 방정식의 $x$ 대신 $x${sg(-h)}$를 넣은 식이 둘째 방정식과 같다고 놓아도 된다.`,
        // h=2이면 «첫째 합을 a로»가 모순이 되어 답이 나오지 않는다(검토 HC10209 전반 2).
        h === 2
          ? "둘째 방정식의 두 근의 합을 $b$로 부호를 바꾸지 않고 썼다."
          : "첫째 방정식의 두 근의 합을 $a$로 부호를 바꾸지 않고 썼다.",
      ],
      `둘째 방정식의 두 근의 합은 $(\\alpha+\\beta)${sg(2 * h)}$이고, 두 근의 곱은 $(\\alpha${H})(\\beta${H})=\\alpha\\beta${lead(h)}(\\alpha+\\beta)+${h * h}$이다.`,
      [
        `두 근의 합에서 $-a${sg(2 * h)}=-b$이므로 $b=a${sg(-2 * h)}$이다. 두 근의 곱에서 $b${term(-h, "a")}+${h * h}=a${sg(v)}$이다.`,
        "두 근의 합과 곱 가운데 하나에서만 $a$, $b$의 관계식을 세웠다.",
        "앞에서 놓은 항등식의 일차항의 계수와 상수항을 견주어 두 관계식을 얻어도 된다.",
        `$(\\alpha${H})(\\beta${H})$를 전개할 때 상수항을 빠뜨렸다.`,
      ],
      [
        h === -1
          ? `$b=a${sg(-2 * h)}$를 둘째 식에 넣어 정리하면 $a=${a}$이고, $b=${b}$이다.`
          : `$b=a${sg(-2 * h)}$를 둘째 식에 넣어 정리하면 $${head(-h)}a=${v + 2 * h - h * h}$이므로 $a=${a}$이고, $b=${b}$이다.`,
        "$a$, $b$ 가운데 하나만 구했다.",
        `$a=b${sg(2 * h)}$를 둘째 식에 넣어 $b$를 먼저 구해도 된다.`,
        `$b=a${sg(-2 * h)}$를 넣을 때 $b=a${sg(2 * h)}$로 부호를 바꾸어 넣었다.`,
      ],
      `확인하면 $x^2${term(a, "x")}${sg(b)}=0$의 두 근의 합은 $${-a}$, 곱은 $${b}$이고, 둘째 방정식 $x^2${term(b, "x")}${sg(a + v)}=0$의 두 근의 합은 $${-a}${sg(2 * h)}=${-b}$, 곱은 $${b}${sg(-h * a)}+${h * h}=${a + v}$으로 맞다.`,
    ],
  };
}
function linkedCheck(v: number, h: number, h1: number) {
  // 두 근을 같은 수만큼 옮긴다는 조건 — 한쪽만 바꾼 발문은 거절한다(변조 시험).
  need(h1 === h);
  const found: [number, number][] = [];
  for (const a of range(-25, 25))
    for (const b of range(-25, 25)) {
      // 첫째 방정식의 두 근을 h만큼 옮긴 방정식은 x 대신 x-h를 넣은 식이다.
      const moved = put(E(`x^2+(${a})x+(${b})`), "x", E(`x-(${h})`));
      if (sameValue(moved, E(`x^2+(${b})x+(${a})+(${v})`))) found.push([a, b]);
    }
  const [a, b] = only(found);
  return res(
    `$a=${a}$, $b=${b}$`,
    [E(`a+(${v})`)],
    [eq("b", plus(E("a"), n(b - a)))],
    [eq("a", a), eq("b", b)],
  );
}

const squaresDifference = spec({
  key: "constant-from-difference-of-squares",
  format: "서술형",
  difficulty: "응용",
  title: "두 근의 제곱의 차로 구하는 상수항",
  ability: "reasoning",
  plan: "합차 공식으로 두 근의 차를 구하고, 차의 제곱을 합과 곱의 식으로 바꾸어 k를 구한다.",
  why: "제곱의 차를 합과 차의 곱으로 나누어 보고, 차의 제곱의 변형을 이어 써야 한다.",
  concepts: [1, 3],
  pre: [PRE.difference, PRE.symmetric],
  prompt:
    "이차방정식 $x^2@+k=0$의 두 근 $\\alpha$, $\\beta$에 대하여 $\\alpha^2-\\beta^2=@$일 때, 상수 $k$의 값을 구하고, 그 과정을 서술하시오.",
  args: [],
  more: {
    domain:
      "두 근의 합 s는 ±2~12, 두 근의 차 d(=α-β)는 1~11(s와 홀짝이 같음), 제곱의 차 N=sd",
    when: "k=(s²-d²)/4가 0이 아니다. 채점의 오류대로 한 값이 정답과 다르다.",
    branch: "두 근의 합이 양수 / 음수",
    load: "k의 절댓값 30 이하",
    each: () =>
      spread(
        grid(
          [...nonzero(12)].filter((s) => Math.abs(s) >= 2),
          span(1, 11),
        ).filter(([s, d]) => (s - d) % 2 === 0),
        "constant-from-difference-of-squares",
      ),
    test: (s, d) => {
      const k = (s * s - d * d) / 4;
      return (k === 0 && "k=0") || (Math.abs(k) > 30 && "k가 큼");
    },
    audit: (s, d) => {
      const k = (s * s - d * d) / 4;
      const bad = [-k, (s * s - s * d) / 4, 2 * k];
      return bad.some((v) => v === k) && "오류대로 해도 정답";
    },
    same: (s, d) => [keyST(s, (s * s - d * d) / 4)],
    count: 4,
  },
  make(s: number, d: number) {
    const k = (s * s - d * d) / 4;
    const N = s * d;
    return {
      branch: s > 0 ? "두 근의 합이 양수" : "두 근의 합이 음수",
      slots: [term(-s, "x"), N],
      answer: `$k=${k}$`,
      steps: [
        [
          `근과 계수의 관계에서 $\\alpha+\\beta=${s}$, $\\alpha\\beta=k$이다.`,
          "두 근의 합과 곱 가운데 하나만 바르게 나타냈다.",
          "$(x-\\alpha)(x-\\beta)$를 전개한 식과 계수를 견주어 두 근의 합과 곱을 구해도 된다.",
          "두 근의 곱을 $-k$로 부호를 바꾸어 썼다.",
        ],
        "$\\alpha^2-\\beta^2=(\\alpha+\\beta)(\\alpha-\\beta)$이다.",
        [
          `여기에 두 근의 합을 넣으면 $${head(s)}(\\alpha-\\beta)=${N}$, 곧 $\\alpha-\\beta=${d}$이다.`,
          "합차 공식으로 인수분해했으나 $\\alpha-\\beta$의 값을 구하지 못했다.",
          `$\\alpha-\\beta=${d}$와 $\\alpha+\\beta=${s}$를 연립하여 $\\alpha=${(s + d) / 2}$, $\\beta=${(s - d) / 2}$를 먼저 구해도 된다.`,
          "$\\alpha^2-\\beta^2$을 $(\\alpha-\\beta)^2$으로 보았다.",
        ],
        "$(\\alpha-\\beta)^2=(\\alpha+\\beta)^2-4\\alpha\\beta$이다.",
        [
          `구한 값을 넣으면 $${d}^2=${powerBase(String(s))}^2-4k$, 곧 $k=${k}$이다.`,
          "$(\\alpha-\\beta)^2=(\\alpha+\\beta)^2-4\\alpha\\beta$를 썼으나 $k$를 구하지 못했다.",
          "앞에서 구한 두 근을 곱하여 $k=\\alpha\\beta$를 구해도 된다.",
          "$4\\alpha\\beta$ 대신 $2\\alpha\\beta$를 뺐다.",
        ],
      ],
    };
  },
  check([t, N0]) {
    const s = -int(coef(E(`x^2${t}`), "x", 1));
    const N = Number(N0);
    // 두 근의 이름은 정해져 있지 않으므로 어느 쪽을 α로 하여도 맞으면 된다.
    const gapOf = (v: number): Sum | null => {
      const [z, w] = quadRoots(E(`x^2-(${s})x+(${v})`));
      if (sameValue(minus1(mul(z, z), mul(w, w)), n(N))) return minus1(z, w);
      if (sameValue(minus1(mul(w, w), mul(z, z)), n(N))) return minus1(w, z);
      return null;
    };
    const k = only(range(-80, 80).filter((v) => gapOf(v) !== null));
    return res(
      `$k=${k}$`,
      [eq(SUM, s)],
      [eq("\\alpha-\\beta", gapOf(k)!)],
      [eq("k", k)],
    );
  },
});

/* ── 심화하 · 객관식 ───────────────────────────────────────────────────── */

const RECIPROCAL = {
  bad: "판별식을 확인하지 않고 두 근이 허근이 되는 $k$의 값으로 두 근의 합을 구했다.",
  sign: "두 근의 합의 부호를 바꾸지 않았다.",
  k: "두 근의 합 대신 $k$의 값을 답했다.",
  all: "두 근의 곱이 $1$이 되는 두 $k$의 값으로 각각 구한 두 근의 합을 모두 더했다.",
  onlyK: "일차항의 계수를 $k$로만 보고 두 근의 합을 $-k$로 구했다.",
};
function reciprocalItem(p: number, q0: number, u: number): HighCase | null {
  const good = [p, q0].filter((k) => Math.abs(k + u) > 2);
  const bad = [p, q0].filter((k) => Math.abs(k + u) < 2);
  if (good.length !== 1 || bad.length !== 1) return null;
  const [v, x] = [good[0], bad[0]];
  const ans = -(v + u);
  const kp = kPoly([1, -(p + q0), p * q0 + 1]);
  return {
    branch: ans > 0 ? "두 근의 합이 양수" : "두 근의 합이 음수",
    slots: [sg(u), kp],
    answer: `$${ans}$`,
    steps: [
      `두 근이 서로의 역수이면 두 근의 곱이 $1$이므로 근과 계수의 관계에서 $${kp}=1$, 곧 $(k${sg(-p)})(k${sg(-q0)})=0$이다. 따라서 $k=${p}$ 또는 $k=${q0}$이다.`,
      `두 근의 곱이 $1$일 때 판별식은 $D=(k${sg(u)})^2-4$이다. $k=${x}$이면 $D=${(x + u) ** 2 - 4}$로 음수여서 두 근이 실근이 아니므로 버린다. $k=${v}$이면 $D=${(v + u) ** 2 - 4}$로 양수이다.`,
      `따라서 $k=${v}$이고 두 근의 합은 $-(${v}${sg(u)})=${ans}$이다.`,
    ],
    wrong: distinctQ(`$${ans}$`, [
      [-(x + u), RECIPROCAL.bad],
      [v + u, RECIPROCAL.sign],
      [v, RECIPROCAL.k],
      [-(v + u) - (x + u), RECIPROCAL.all],
      [-v, RECIPROCAL.onlyK],
    ]),
  };
}
const reciprocalRoots = spec({
  key: "sum-when-real-roots-are-reciprocal",
  format: "객관식",
  difficulty: "심화하",
  title: "두 실근이 서로의 역수일 때의 두 근의 합",
  ability: "reasoning",
  plan: "곱이 1이라는 조건으로 k의 후보를 구하고, 판별식의 부호로 실근이 아닌 값을 버린 뒤 합을 구한다.",
  why: "근과 계수의 관계로 얻은 두 값 가운데 실근 조건에 맞는 것만 남겨야 한다.",
  concepts: [1, 3],
  pre: [PRE.disc, PRE.factor],
  prompt:
    "이차방정식 $x^2+(k@)x+@=0$의 두 실근이 서로의 역수일 때, 두 근의 합은? (단, $k$는 실수이다.)",
  args: [],
  more: {
    domain: "곱이 1이 되는 k의 두 값 p<q(±1~8), 일차항의 계수 k+u(u는 ±1~8)",
    when: "한 값은 |k+u|>2(서로 다른 두 실근), 다른 값은 |k+u|<2(허근)이다. 실제 잘못으로 센 오답이 넷 이상이다.",
    branch: "두 근의 합이 양수 / 음수",
    load: "답의 절댓값 15 이하",
    each: () =>
      spread(
        grid(nonzero(8), nonzero(8), nonzero(8)).filter(([p, q0]) => p < q0),
        "sum-when-real-roots-are-reciprocal",
      ),
    test: (p, q0, u) => {
      const item = reciprocalItem(p, q0, u);
      return (
        (!item && "버리는 값이 하나가 아님") ||
        (!placed(item!, [p, q0, u]) && "보기를 놓을 수 없음")
      );
    },
    same: (p, q0, u) => {
      const v = Math.abs(p + u) > 2 ? p : q0;
      return [rootsKey(1, v + u, 1)];
    },
    audit: (p, q0, u) => {
      const item = placed(reciprocalItem(p, q0, u)!, [p, q0, u])!;
      const v = Math.abs(p + u) > 2 ? p : q0;
      const x = v === p ? q0 : p;
      const sumAt = (k: number) =>
        numeric(1, k + u, k * k - (p + q0) * k + p * q0 + 1).S;
      return mismatch(item, {
        [RECIPROCAL.bad]: sumAt(x),
        [RECIPROCAL.sign]: -sumAt(v),
        [RECIPROCAL.k]: v,
        [RECIPROCAL.all]: sumAt(v) + sumAt(x),
        [RECIPROCAL.onlyK]: -v,
      });
    },
    count: 4,
  },
  make: (p: number, q0: number, u: number) => {
    const item = reciprocalItem(p, q0, u)!;
    return placed(item, [p, q0, u]) ?? item;
  },
  check([u0, kp]) {
    const u = Number(u0);
    const T = E(String(kp));
    const at = (v: number) =>
      plus(plus(E("x^2"), times(n(v + u), E("x"))), put(T, "k", v));
    const k = only(
      range(-30, 30).filter(
        (v) => sameValue(put(T, "k", v), n(1)) && realPair(at(v)) !== null,
      ),
    );
    const [z, w] = quadRoots(at(k));
    return res(plus(z, w), [eq("k", k)]);
  },
});

/* ── 심화하 · 단답형 ───────────────────────────────────────────────────── */

const oppositeRoots = spec({
  key: "opposite-real-roots",
  format: "단답형",
  difficulty: "심화하",
  title: "절댓값이 같고 부호가 다른 두 실근",
  ability: "reasoning",
  plan: "두 근의 합이 0이라는 조건으로 k의 후보를 구하고, 두 근의 곱이 음수인지로 실근이 아닌 값을 버린다.",
  why: "합이 0인 조건만으로는 두 값이 나오고, 곱의 부호로 실근인지 가려야 한다.",
  concepts: [1, 3],
  pre: [PRE.factor, PRE.disc],
  prompt:
    "이차방정식 $x^2+(@)x@=0$의 두 실근의 절댓값이 같고 부호가 서로 다를 때, 실수 $k$의 값을 구하시오.",
  args: [],
  more: {
    domain:
      "합이 0이 되는 k의 두 값 p<q(±1~7), 상수항 σ(k-r)(σ는 ±1, r은 ±1~7, p<r<q)",
    when: "두 값 가운데 정확히 하나에서만 상수항이 음수이다(다른 값에서는 양수여서 두 근이 허근).",
    branch: "작은 값이 남음 / 큰 값이 남음",
    load: "상수항의 절댓값 12 이하",
    each: () =>
      spread(
        grid(nonzero(7), nonzero(7), nonzero(7), [1, -1]).filter(
          ([p, q0, r]) => p < r && r < q0,
        ),
        "opposite-real-roots",
      ),
    test: (p, q0, r, s) => {
      const v = s > 0 ? p : q0;
      return (
        (p + q0 === 0 && "일차항 계수의 k항이 없음") ||
        (Math.abs(v - r) > 12 && "값이 큼")
      );
    },
    // 남는 방정식은 언제나 x²-m=0 꼴이라 «같은 수» 열쇠(두 근의 비)가 모두 같다. 이 유형의 판단은 k의 두 값과
    // 버리는 기준에 있으므로 그것을 열쇠로 삼는다: k를 옮기거나(k → k+c) 부호를 바꾼(k → -k) 조건은 같은 것이다.
    same: (p, q0, r, s) => {
      const a = `${q0 - p},${r - p},${s}`;
      const b = `${q0 - p},${q0 - r},${-s}`;
      return [`opposite-roots:${a < b ? a : b}`];
    },
    count: 4,
  },
  make(p: number, q0: number, r: number, s: number) {
    const v = s > 0 ? p : q0;
    const x = s > 0 ? q0 : p;
    const T = (k: number) => s * (k - r);
    const kp = kPoly([1, -(p + q0), p * q0]);
    const tail = s > 0 ? `+k${sg(-r)}` : `-k${sg(r)}`;
    return {
      branch: s > 0 ? "작은 값이 남음" : "큰 값이 남음",
      slots: [kp, tail],
      answer: `$${v}$`,
      steps: [
        "두 실근의 절댓값이 같고 부호가 서로 다르면 두 근의 합은 $0$이고, 두 근의 곱은 음수이다.",
        `근과 계수의 관계에서 두 근의 합은 $-(${kp})=0$이므로 $(k${sg(-p)})(k${sg(-q0)})=0$, 곧 $k=${p}$ 또는 $k=${q0}$이다.`,
        `두 근의 곱은 $${s > 0 ? tail.slice(1) : tail}$이다. $k=${x}$이면 두 근의 곱이 $${T(x)}$로 양수여서 $x^2${sg(T(x))}=0$의 두 근이 허근이므로 버린다. $k=${v}$이면 두 근의 곱이 $${T(v)}$로 음수이다.`,
        `따라서 $k=${v}$이다.`,
      ],
    };
  },
  check([kp, tail]) {
    const S = E(String(kp));
    const T = E(`0${tail}`);
    const k = only(
      range(-30, 30).filter((v) => {
        if (!sameValue(put(S, "k", v), n(0))) return false;
        const pair = realPair(plus(E("x^2"), put(T, "k", v)));
        return (
          pair !== null &&
          pair[0] * pair[1] < 0 &&
          Math.abs(pair[0] + pair[1]) < 1e-9
        );
      }),
    );
    // 합이 0인 두 k와 그때의 두 근의 곱 — 상수항을 바꾸면 곱이 풀이와 달라진다(변조 시험).
    const ks = range(-30, 30).filter((v) => sameValue(put(S, "k", v), n(0)));
    return res(
      k,
      ks.map((v) => n(v)),
      ks.map((v) => put(T, "k", v)),
    );
  },
});

const bothPositive = spec({
  key: "count-for-same-sign-roots",
  format: "단답형",
  difficulty: "심화하",
  title: "두 근이 모두 양수(음수)가 되는 정수의 개수",
  ability: "reasoning",
  plan: "판별식, 두 근의 합, 두 근의 곱의 세 조건을 각각 k의 일차부등식으로 옮겨 공통 범위의 정수를 센다.",
  why: "두 근의 부호를 정하려면 실근 조건과 합 · 곱의 부호를 함께 써야 한다.",
  concepts: [1, 3],
  pre: [PRE.disc, PRE.inequality],
  prompt:
    "이차방정식 $x^2@+@k@=0$의 두 근이 모두 @가 되도록 하는 정수 $k$의 개수를 구하시오. (단, 중근은 서로 같은 두 근으로 본다.)",
  args: [],
  more: {
    domain:
      "두 근의 합 s(±2~9, 양수이면 «양수», 음수이면 «음수»를 묻는다), 두 근의 곱 mk+w(m은 1~3, w는 ±1~12)",
    when: "알맞은 정수 k가 2개 이상 12개 이하이다. 판별식의 경계에서 중근이 되는 정수가 있다.",
    branch: "모두 양수 / 모두 음수",
    load: "k의 범위의 양 끝 절댓값 30 이하",
    each: () =>
      spread(
        grid(
          [...nonzero(9)].filter((s) => Math.abs(s) >= 2),
          span(1, 3),
          nonzero(12),
        ),
        "count-for-same-sign-roots",
      ),
    test: (s, m, w) => {
      const ks = range(-60, 60).filter(
        (k) => m * k + w > 0 && 4 * (m * k + w) <= s * s,
      );
      const edge = (s * s - 4 * w) % (4 * m) === 0;
      return (
        (ks.length < 2 && "개수가 적음") ||
        (ks.length > 12 && "개수가 많음") ||
        (!edge && "경계가 정수 아님")
      );
    },
    // 정수 k를 옮긴 조건(k → k+c, w → w+mc)은 개수와 판단이 같다(재검토 HC10209q 1 — 매개변수를 옮겨 같아지는 문항).
    same: (s, m, w) => [`same-sign:${Math.abs(s)},${m},${((w % m) + m) % m}`],
    twin: (s, m, w) => `${Math.abs(s)},${m},${w}`,
    count: 4,
  },
  make(s: number, m: number, w: number) {
    const ks = range(-60, 60).filter(
      (k) => m * k + w > 0 && 4 * (m * k + w) <= s * s,
    );
    const sign = s > 0 ? "양수" : "음수";
    const T = `${head(m)}k${sg(w)}`;
    return {
      branch: s > 0 ? "모두 양수" : "모두 음수",
      slots: [term(-s, "x"), head(m), sg(w), sign],
      answer: `$${ks.length}$`,
      steps: [
        `두 근이 모두 ${sign}이려면 두 근이 실수이고, 두 근의 합이 ${sign}이며, 두 근의 곱이 양수이어야 한다.`,
        `판별식에서 $D=${powerBase(String(-s))}^2-4(${T})\\ge 0$이므로 $k\\le ${q(s * s - 4 * w, 4 * m)}$이다.`,
        `근과 계수의 관계에서 두 근의 합은 $${s}$로 ${sign}이고, 두 근의 곱 $${T}$가 양수이어야 하므로 $k>${q(-w, m)}$이다.`,
        `따라서 $${q(-w, m)}<k\\le ${q(s * s - 4 * w, 4 * m)}$이고, 이를 만족하는 정수 $k$는 ${ints(ks)}로 $${ks.length}$개이다.`,
      ],
    };
  },
  check([t, m0, w0, sign]) {
    const s = -int(coef(E(`x^2${t}`), "x", 1));
    const m = m0 === "" ? 1 : Number(m0);
    const w = Number(w0);
    const want = sign === "양수" ? 1 : -1;
    const ks = range(-80, 80).filter((k) => {
      const pair = realPair(E(`x^2-(${s})x+(${m * k + w})`));
      return pair !== null && pair.every((v) => v * want > 1e-12);
    });
    // 판별식과 두 근의 곱 — 경계만 옮겨 개수가 같은 변조를 거절한다(변조 시험).
    return res(
      ks.length,
      [eq("D", E(`${s * s}-4(${m}k+(${w}))`))],
      [E(`${m}k+(${w})`)],
    );
  },
});

/* ── 심화하 · 서술형 ───────────────────────────────────────────────────── */

const oppositeSigns = spec({
  key: "count-for-opposite-signs-negative-larger",
  format: "서술형",
  difficulty: "심화하",
  title: "부호가 다르고 음수인 근의 절댓값이 더 큰 두 근",
  ability: "reasoning",
  plan: "부호가 다른 조건을 곱의 부호로, 음수인 근의 절댓값이 더 큰 조건을 합의 부호로 옮겨 공통 범위의 정수를 센다.",
  why: "두 조건을 각각 근과 계수의 관계의 부호로 바꾸어야 한다.",
  concepts: [1, 3],
  pre: [PRE.inequality, PRE.negative],
  prompt:
    "이차방정식 $x^2+(k@)x@=0$의 두 근의 부호가 서로 다르고, 음수인 근의 절댓값이 양수인 근보다 크도록 하는 정수 $k$의 개수를 구하고, 그 과정을 서술하시오.",
  args: [],
  more: {
    domain: "일차항의 계수 k+u(u는 ±1~8), 상수항 mk+w(m은 1~3, w는 ±1~20)",
    when: "-u<k<-w/m인 정수가 2개 이상 10개 이하이다.",
    branch: "위 끝이 정수 / 정수가 아님",
    load: "범위의 양 끝 절댓값 20 이하",
    each: () =>
      spread(
        grid(nonzero(8), span(1, 3), nonzero(20)),
        "count-for-opposite-signs-negative-larger",
      ),
    test: (u, m, w) => {
      const ks = range(-60, 60).filter((k) => k > -u && m * k + w < 0);
      return (
        (ks.length < 2 && "개수가 적음") ||
        (ks.length > 10 && "개수가 많음") ||
        (Math.abs(w / m) > 20 && "값이 큼")
      );
    },
    // 두 근의 합 s=-(k+u)로 쓰면 곱은 -ms+(w-mu)이다. 정수 k를 옮긴 조건은 이 식이 같다(재검토 HC10209q 1).
    same: (u, m, w) => [`opposite-signs:${m},${w - m * u}`],
    // 오류대로 끝까지 세면 정답과 다른 유한한 개수가 나와야 한다(검토 HC10209 후반 3 — 합의 부호를 거꾸로 보면 정수가
    // 끝없이 많아 개수를 답할 수 없었다).
    audit: (u, m, w) => {
      const item = oppositeItem(u, m, w);
      const [e1, e2, e3] = (
        item.steps.filter(
          (l) => typeof l !== "string",
        ) as readonly (readonly string[])[]
      ).map((l) => l[3]);
      const count = (f: (k: number) => boolean) =>
        range(-200, 200).filter(f).length;
      const ans = count((k) => k > -u && m * k + w < 0);
      return slips(item, ans, {
        // 합이 0 이하: k≥-u
        [e1]: count((k) => k >= -u && m * k + w < 0),
        // -k-u<0을 -k<-u로 옮겨 k>u
        [e2]: count((k) => k > u && m * k + w < 0),
        // 양 끝을 포함
        [e3]: count((k) => k >= -u && m * k + w <= 0),
      });
    },
    count: 4,
  },
  make: (u: number, m: number, w: number) => oppositeItem(u, m, w),
  check([u0, t]) {
    return oppositeCheck(Number(u0), String(t));
  },
});
function oppositeItem(u: number, m: number, w: number): HighCase {
  const ks = range(-60, 60).filter((k) => k > -u && m * k + w < 0);
  const T = `${head(m)}k${sg(w)}`;
  return {
    branch: w % m === 0 ? "위 끝이 정수" : "위 끝이 정수가 아님",
    slots: [sg(u), term(m, "k") + sg(w)],
    answer: `$${ks.length}$`,
    steps: [
      [
        `두 근을 $\\alpha$, $\\beta$라 하면 근과 계수의 관계에서 $\\alpha+\\beta=-k${sg(-u)}$, $\\alpha\\beta=${T}$이다. 두 근의 부호가 서로 다르므로 두 근의 곱은 음수이고, 음수인 근의 절댓값이 양수인 근보다 크므로 두 근의 합은 음수이다.`,
        "두 근의 곱이 음수라는 조건과 두 근의 합이 음수라는 조건 가운데 하나만 세웠다.",
        "두 근을 $\\alpha<0<\\beta$로 놓고 $-\\alpha>\\beta$에서 $\\alpha+\\beta<0$을 끌어내어도 된다.",
        "두 근의 절댓값이 같은 경우까지 넣어 두 근의 합이 $0$ 이하라고 보았다.",
      ],
      "두 근의 곱이 음수이면 판별식 $(\\alpha+\\beta)^2-4\\alpha\\beta$가 양수이므로 두 근은 서로 다른 실근이다.",
      [
        `두 근의 곱은 $${T}<0$이므로 $k<${q(-w, m)}$이고, 두 근의 합은 $-k${sg(-u)}<0$이므로 $k>${-u}$이다.`,
        "두 부등식 가운데 하나만 바르게 풀었다.",
        `두 근의 합이 음수인 조건을 $k${sg(u)}>0$으로 바로 써도 된다.`,
        "두 근의 합의 부등식에서 상수항을 옮길 때 부호를 바꾸지 않았다.",
      ],
      [
        `따라서 $${-u}<k<${q(-w, m)}$이고, 이를 만족하는 정수 $k$는 ${ints(ks)}로 $${ks.length}$개이다.`,
        "두 범위를 하나로 나타냈으나 그 안의 정수를 잘못 셌다.",
        "$k$에 정수를 하나씩 넣어 두 근의 곱과 합의 부호를 확인하며 세어도 된다.",
        "범위의 양 끝을 포함하여 셌다.",
      ],
      `예를 들어 $k=${ks[0]}$이면 두 근의 곱은 $${m * ks[0] + w}$, 두 근의 합은 $${-(ks[0] + u)}$로 조건에 맞는다.`,
    ],
  };
}
function oppositeCheck(u: number, t: string) {
  const T = E(`0${t}`);
  const ks = range(-80, 80).filter((k) => {
    const pair = realPair(
      plus(plus(E("x^2"), times(n(k + u), E("x"))), put(T, "k", k)),
    );
    if (!pair) return false;
    const [x, y] = sorted(pair);
    return x < -1e-12 && y > 1e-12 && -x > y + 1e-12;
  });
  // 근과 계수의 관계와 범위의 양 끝은 발문의 계수에서 다시 읽는다(개수는 위에서 두 근을 구해 센 것).
  const f = plus(plus(E("x^2"), times(plus(E("k"), n(u)), E("x"))), T);
  const sum = times(coef(f, "x", 1), n(-1));
  const prod = coef(f, "x", 0);
  const tp = put(T, "k", 0);
  const m = int(put(T, "k", 1)) - int(tp);
  return res(
    ks.length,
    [eq(SUM, sum), eq(PROD, prod)],
    [n(-int(tp), m), n(-u)],
    [n(ks.length)],
  );
}

/* ── 심화중 · 단답형 ───────────────────────────────────────────────────── */

const consecutive = spec({
  key: "consecutive-natural-roots",
  format: "단답형",
  // k를 없앤 방정식 하나를 풀고 음수를 버리는 판단 하나다(검토 HC10209 후반 난도).
  difficulty: "심화하",
  title: "두 근이 연속하는 두 자연수일 때의 상수",
  ability: "reasoning",
  plan: "두 근을 α, α+1로 놓고 합과 곱의 두 식에서 k를 없앤 α의 이차방정식을 풀어 자연수가 아닌 값을 버린다.",
  why: "두 관계식을 이어 근을 먼저 정하고, 자연수 조건으로 한 값을 버려야 한다.",
  concepts: [1, 3],
  pre: [PRE.naturals, PRE.factor],
  prompt:
    "이차방정식 $x^2-(k@)x+k@=0$의 두 근이 연속하는 두 자연수일 때, 상수 $k$의 값을 구하시오.",
  args: [],
  more: {
    domain:
      "작은 근 n은 2~12, 일차항의 계수 k+u(u는 ±1~8), 상수항 k+w(w=n²-n-1+u)",
    when: "w가 0이 아니다. 다른 해 α=1-n은 자연수가 아니어서 버린다.",
    branch: "더한 수가 양수 / 음수",
    load: "k의 절댓값 25 이하",
    each: () =>
      spread(grid(span(2, 12), nonzero(8)), "consecutive-natural-roots"),
    test: (nn, u) => {
      const w = nn * nn - nn - 1 + u;
      const k = 2 * nn + 1 - u;
      return (
        (w === 0 && "상수항의 수가 0") ||
        (k === 0 && "k=0") ||
        (Math.abs(k) > 25 && "값이 큼") ||
        (Math.abs(w) > 100 && "상수항이 큼")
      );
    },
    same: (nn) => [rootsKey(1, -(2 * nn + 1), nn * (nn + 1))],
    count: 4,
  },
  make(nn: number, u: number) {
    const w = nn * nn - nn - 1 + u;
    const k = 2 * nn + 1 - u;
    return {
      branch: u > 0 ? "더한 수가 양수" : "더한 수가 음수",
      slots: [sg(u), sg(w)],
      answer: `$${k}$`,
      steps: [
        `두 근을 $\\alpha$, $\\alpha+1$이라 하면 근과 계수의 관계에서 $2\\alpha+1=k${sg(u)}$, $\\alpha(\\alpha+1)=k${sg(w)}$이다.`,
        `둘째 식에서 첫째 식을 빼면 $\\alpha^2-\\alpha-1=${w - u}$, 곧 $(\\alpha${sg(-nn)})(\\alpha${sg(nn - 1)})=0$이므로 $\\alpha=${nn}$ 또는 $\\alpha=${1 - nn}$이다.`,
        `두 근이 자연수이어야 하므로 $\\alpha=${1 - nn}$은 버리고 $\\alpha=${nn}$이다. 두 근은 $${nn}$, $${nn + 1}$이므로 $k=${2 * nn + 1}${sg(-u)}=${k}$이다.`,
      ],
    };
  },
  check([u0, w0]) {
    const [u, w] = [Number(u0), Number(w0)];
    const k = only(
      range(-40, 40).filter((v) => {
        const pair = realPair(E(`x^2-(${v + u})x+(${v + w})`));
        if (!pair) return false;
        const [x, y] = sorted(pair);
        const r = Math.round(x);
        return Math.abs(x - r) < 1e-9 && r >= 1 && Math.abs(y - (r + 1)) < 1e-9;
      }),
    );
    return res(k);
  },
});

/* ── 심화중 · 서술형 ───────────────────────────────────────────────────── */

const sumIsProduct = spec({
  key: "real-roots-with-equal-sum-and-product",
  format: "서술형",
  // k의 두 값을 구해 판별식으로 하나를 버리는, 같은 얼개의 86~89(심화하)와 같은 수준이다(검토 HC10209 후반 난도).
  difficulty: "심화하",
  title: "두 실근의 합과 곱이 같을 때의 상수",
  ability: "reasoning",
  plan: "합과 곱이 같다는 식을 k의 이차방정식으로 풀고, 같은 값을 t로 놓아 판별식 t(t-4)의 부호로 한 값을 버린다.",
  why: "근과 계수의 관계로 얻은 두 값을 판별식으로 다시 가려야 한다.",
  concepts: [1, 3],
  pre: [PRE.disc, PRE.factor],
  prompt:
    "이차방정식 $x^2-(k@)x+@=0$의 두 실근의 합과 곱이 같을 때, 실수 $k$의 값을 구하고, 그 과정을 서술하시오.",
  args: [],
  more: {
    domain:
      "합과 곱이 같아지는 k의 두 값 p<q(±1~9), 일차항의 계수 k+u(u는 ±1~9)",
    when: "한 값에서는 t=k+u가 0<t<4(허근)이고 다른 값에서는 t<0 또는 t>4(서로 다른 두 실근)이다. 채점의 두 오류대로 세운 식의 해가 정답이 아니다.",
    branch: "작은 값을 버림 / 큰 값을 버림",
    load: "상수항의 계수 절댓값 30 이하",
    each: () =>
      spread(
        grid(nonzero(9), nonzero(9), nonzero(9)).filter(([p, q0]) => p < q0),
        "real-roots-with-equal-sum-and-product",
      ),
    test: (p, q0, u) => {
      const good = [p, q0].filter((k) => k + u < 0 || k + u > 4);
      const bad = [p, q0].filter((k) => k + u > 0 && k + u < 4);
      return (
        ((good.length !== 1 || bad.length !== 1) &&
          "버리는 값이 하나가 아님") ||
        (Math.abs(u + p * q0) > 30 && "값이 큼")
      );
    },
    audit: (p, q0, u) => {
      const v = 1 - p - q0;
      const w = u + p * q0;
      const good = [p, q0].find((k) => k + u < 0 || k + u > 4)!;
      const bad = good === p ? q0 : p;
      // 오류대로 세운 k의 방정식 k²+Bk+C=0을 풀고, 그 오류의 합 t로 판별식 t(t-4)>0인 값만 남긴다(끝까지 한 답).
      const ends = (B: number, C: number, t: (k: number) => number) => {
        const D = B * B - 4 * C;
        if (D < 0) return null;
        const ks = [
          ...new Set([(-B - Math.sqrt(D)) / 2, (-B + Math.sqrt(D)) / 2]),
        ];
        const left = ks.filter((k) => t(k) * (t(k) - 4) > 0);
        return left.length ? left : null;
      };
      const [e1, e2, e3] = (
        sumItem(p, q0, u).steps.filter(
          (l) => typeof l !== "string",
        ) as readonly (readonly string[])[]
      ).map((l) => l[3]);
      return slips(sumItem(p, q0, u), good, {
        // 합을 -(k+u)로 씀
        [e1]: ends(v + 1, w + u, (k) => -(k + u)),
        // k의 항을 이항할 때 부호를 바꾸지 않음
        [e2]: ends(v + 1, w - u, (k) => k + u),
        [e3]: bad,
      });
    },
    same: (p, q0, u) => {
      const good = [p, q0].find((k) => k + u < 0 || k + u > 4)!;
      return [keyST(good + u, good + u)];
    },
    count: 4,
  },
  make: (p: number, q0: number, u: number) => sumItem(p, q0, u),
  check([u0, kp]) {
    const u = Number(u0);
    const T = E(String(kp));
    const f = plus(
      plus(E("x^2"), times(plus(E("k"), n(u)), times(E("x"), n(-1)))),
      T,
    );
    return sumCheck(f);
  },
});
function sumItem(p: number, q0: number, u: number): HighCase {
  const v = 1 - p - q0;
  const w = u + p * q0;
  const kp = kPoly([1, v, w]);
  const good = [p, q0].find((k) => k + u < 0 || k + u > 4)!;
  const bad = good === p ? q0 : p;
  const D = (k: number) => (k + u) * (k + u - 4);
  return {
    branch: bad === p ? "작은 값을 버림" : "큰 값을 버림",
    slots: [sg(u), kp],
    answer: `$k=${good}$`,
    steps: [
      [
        `두 근을 $\\alpha$, $\\beta$라 하면 근과 계수의 관계에서 $\\alpha+\\beta=k${sg(u)}$, $\\alpha\\beta=${kp}$이다.`,
        "두 근의 합과 곱 가운데 하나만 바르게 나타냈다.",
        "$(x-\\alpha)(x-\\beta)$를 전개한 식과 계수를 견주어 두 근의 합과 곱을 구해도 된다.",
        `두 근의 합을 $-k${sg(-u)}$로 부호를 바꾸어 썼다.`,
      ],
      [
        `합과 곱이 같으므로 $k${sg(u)}=${kp}$, 곧 $(k${sg(-p)})(k${sg(-q0)})=0$이다. 따라서 $k=${p}$ 또는 $k=${q0}$이다.`,
        "합과 곱이 같다는 식은 세웠으나 $k$의 값을 구하지 못했다.",
        "$k$에 대한 이차방정식을 근의 공식으로 풀어도 된다.",
        "이항할 때 $k$의 항의 부호를 바꾸지 않았다.",
      ],
      "두 근이 실수인지는 판별식으로 확인한다.",
      [
        // 검토(HC10209 후반 5): 기준에도 t의 뜻을 적는다. 재검토(HC10209q 5): 앞 줄과 겹치지 않게 한 문장으로.
        `같은 합과 곱을 $t$라 하면 방정식은 $x^2-tx+t=0$이고 판별식은 $t(t-4)$이다. $k=${bad}$이면 $t=${bad + u}$이고 판별식이 $${D(bad)}$로 음수여서 두 근이 실근이 아니므로 버린다. $k=${good}$이면 $t=${good + u}$이고 판별식이 $${D(good)}$로 양수이다.`,
        "판별식으로 실근 조건을 세웠으나 두 값 가운데 하나에서만 확인했다.",
        "두 값을 각각 넣은 방정식을 근의 공식으로 풀어 실근인지 확인해도 된다.",
        "판별식이 음수인 값을 남기고 다른 값을 버렸다.",
      ],
      `따라서 $k=${good}$이다.`,
    ],
  };
}
function sumCheck(f: Sum) {
  const at = (v: number) => put(f, "k", v);
  // 합과 곱이 같아지는 k는 두 근을 구해 더하고 곱한 값을 견주어 찾는다(근과 계수의 관계를 쓰지 않는다).
  const equal = range(-30, 30).filter((v) => {
    const [z, w] = quadRoots(at(v));
    return sameValue(plus(z, w), mul(z, w));
  });
  const k = only(equal.filter((v) => realPair(at(v)) !== null));
  return res(
    `$k=${k}$`,
    [eq(SUM, times(coef(f, "x", 1), n(-1))), eq(PROD, coef(f, "x", 0))],
    equal.map((v) => eq("k", v)),
    [eq("k", k)],
  );
}

/* ── 심화중 · 객관식 ───────────────────────────────────────────────────── */

/**
 * 두 근의 차가 d가 되는 k: (k+u)²-4(k+w)=d²은 k의 이차방정식이고, 모든 실수 k의 곱은 그 방정식의 근과 계수의
 * 관계로 구한다. k를 옮긴 조건(u, w에 같은 수를 더함)은 같은 방정식이다. 아래 심화상 단답형
 * (positive-roots-with-difference)과 열쇠를 함께 써서 같은 식을 두 유형이 나누어 쓰지 않는다.
 */
const diffKey = (u: number, w: number, d: number, tag: string) => [
  `root-difference-k:${w - u},${d}`,
  // 두 근의 합 s=k+u로 쓰면 s²-4s-(4(w-u)+d²)=0이다. 같은 유형 안에서 이 상수가 같으면 같은 문항이다(재검토
  // HC10209q 2 — 44 · 46). 두 유형(곱 · 양의 근)은 묻는 판단이 달라 이 열쇠는 유형마다 따로 둔다.
  `root-difference-${tag}:${4 * (w - u) + d * d}`,
];
/** g(k)=A k²+B k+C 의 계수를 세 점의 값으로 읽는다 */
const quadCoef = (g: (k: number) => number) => {
  const [m, z, p] = [g(-1), g(0), g(1)];
  return { A: (p + m) / 2 - z, B: (p - m) / 2, C: z };
};
const KDIFF = {
  two: "$(\\alpha-\\beta)^2$을 $(\\alpha+\\beta)^2-2\\alpha\\beta$로 보았다.",
  noSq: "두 근의 차를 제곱하지 않고 그대로 넣었다.",
  sum: "$k$에 대한 이차방정식에서 두 근의 곱 대신 합을 구했다.",
  onlyK: "두 근의 곱을 상수항 전체가 아니라 $k$로만 보았다.",
  // 검토(HC10209 후반 5): 발문과 해설에 없는 글자 d를 쓰지 않는다.
  move: "두 근의 차의 제곱을 이항할 때 부호를 바꾸지 않았다.",
  prodSign:
    "$k$에 대한 이차방정식에서 두 근의 곱을 상수항의 부호를 바꾼 값으로 보았다.",
};
/** 잘못 세운 k의 방정식 k²+Bk+C=0이 서로 다른 두 실근을 가지는가(발문은 «모든 실수 k»의 곱이다 — 검토 후반 9) */
const realK = (B: number, C: number) => B * B - 4 * C > 0;
function kDiffItem(u: number, w: number, d: number): HighCase {
  const P = u * u - 4 * w - d * d;
  const disc = 16 - 16 * u + 16 * w + 4 * d * d;
  const kp = kPoly([1, 2 * u - 4, P]);
  const B = 2 * u - 4;
  const wrongs: [number, string][] = [
    ...(realK(2 * u - 2, u * u - 2 * w - d * d)
      ? [[u * u - 2 * w - d * d, KDIFF.two] as [number, string]]
      : []),
    ...(realK(B, u * u - 4 * w - d)
      ? [[u * u - 4 * w - d, KDIFF.noSq] as [number, string]]
      : []),
    [4 - 2 * u, KDIFF.sum],
    ...(realK(B, u * u - d * d)
      ? [[u * u - d * d, KDIFF.onlyK] as [number, string]]
      : []),
    ...(realK(B, u * u - 4 * w + d * d)
      ? [[u * u - 4 * w + d * d, KDIFF.move] as [number, string]]
      : []),
    [-P, KDIFF.prodSign],
  ];
  return {
    branch: P > 0 ? "k의 두 값의 부호가 같음" : "k의 두 값의 부호가 다름",
    slots: [sg(u), sg(w), d],
    answer: `$${P}$`,
    steps: [
      `두 근을 $\\alpha$, $\\beta$라 하면 근과 계수의 관계에서 $\\alpha+\\beta=k${sg(u)}$, $\\alpha\\beta=k${sg(w)}$이다.`,
      `$(\\alpha-\\beta)^2=(\\alpha+\\beta)^2-4\\alpha\\beta$이므로 $${d * d}=(k${sg(u)})^2-4(k${sg(w)})$, 곧 $${kp}=0$이다.`,
      `이 방정식의 판별식은 $${powerBase(String(2 * u - 4))}^2-4\\times ${paren(String(P))}=${disc}$로 양수이므로 실수 $k$는 두 개이다. 이때 처음 방정식의 판별식은 $(\\alpha-\\beta)^2=${d * d}$로 양수이므로 두 근은 서로 다른 실근이다.`,
      `따라서 $k$에 대한 이차방정식의 근과 계수의 관계에서 모든 실수 $k$의 값의 곱은 $${P}$이다.`,
    ],
    wrong: distinctQ(`$${P}$`, wrongs),
  };
}
const kDiff = spec({
  key: "product-of-k-for-root-difference",
  format: "객관식",
  // 차의 제곱의 식 하나를 세우고 곱을 읽는다. 버릴 값도 경우 나누기도 없다(검토 HC10209 후반 난도 · 총괄 2).
  difficulty: "응용",
  title: "두 근의 차가 주어질 때 모든 실수 k의 값의 곱",
  ability: "reasoning",
  plan: "차의 제곱을 합과 곱으로 나타내어 k의 이차방정식을 세우고, 그 방정식의 실근 조건을 확인한 뒤 근과 계수의 관계로 곱을 구한다.",
  why: "근과 계수의 관계를 두 번(처음 방정식과 k의 방정식에) 써야 하고, k가 실수인지 판별식으로 확인해야 한다.",
  concepts: [1, 3],
  pre: [PRE.disc, PRE.symmetric],
  prompt:
    "이차방정식 $x^2-(k@)x+k@=0$의 두 근의 차가 $@$가 되도록 하는 모든 실수 $k$의 값의 곱은?",
  args: [],
  more: {
    domain:
      "일차항의 계수 k+u(u는 ±1~8), 상수항 k+w(w는 ±1~12), 두 근의 차 d는 1~7",
    when: "k의 이차방정식의 판별식이 양수인 제곱수이다(서로 다른 두 유리수 k — 검산이 무리수를 다루지 않는다). 일차항의 계수 2u-4가 0이 아니다. 곱이 0이 아니고 실제 잘못으로 센 오답이 넷 이상이다.",
    branch: "k의 두 값의 부호가 같음 / 다름",
    load: "답의 절댓값 80 이하",
    each: () =>
      spread(
        grid(nonzero(8), nonzero(12), span(1, 7)),
        "product-of-k-for-root-difference",
      ),
    test: (u, w, d) => {
      const P = u * u - 4 * w - d * d;
      const disc = 16 - 16 * u + 16 * w + 4 * d * d;
      return (
        (disc <= 0 && "실수 k가 둘이 아님") ||
        (Math.round(Math.sqrt(disc)) ** 2 !== disc && "k가 무리수") ||
        (u === 2 && "k의 일차항이 없음") ||
        // 1-(k+u)+(k+w)=0이면 k와 관계없이 한 근이 1이어서 근과 계수의 관계 없이 풀린다(검토 HC10209 후반 7).
        (1 - u + w === 0 && "한 근이 늘 1") ||
        (P === 0 && "곱이 0") ||
        (Math.abs(P) > 80 && "값이 큼") ||
        (!placed(kDiffItem(u, w, d), [u, w, d]) && "보기를 놓을 수 없음")
      );
    },
    same: (u, w, d) => diffKey(u, w, d, "product"),
    audit: (u, w, d) => {
      // 설명대로 세운 k의 식 g(k)=0을 세 점에서 읽어 곱(또는 합)을 다시 구한다.
      const prod = (g: (k: number) => number) => {
        const { A, C } = quadCoef(g);
        return C / A;
      };
      const right = quadCoef((k) => (k + u) ** 2 - 4 * (k + w) - d * d);
      return mismatch(placed(kDiffItem(u, w, d), [u, w, d])!, {
        [KDIFF.two]: prod((k) => (k + u) ** 2 - 2 * (k + w) - d * d),
        [KDIFF.noSq]: prod((k) => (k + u) ** 2 - 4 * (k + w) - d),
        [KDIFF.sum]: -right.B / right.A,
        [KDIFF.onlyK]: prod((k) => (k + u) ** 2 - 4 * k - d * d),
        [KDIFF.move]: prod((k) => (k + u) ** 2 - 4 * (k + w) + d * d),
        [KDIFF.prodSign]: -right.C / right.A,
      });
    },
    count: 4,
  },
  make: (u: number, w: number, d: number) =>
    placed(kDiffItem(u, w, d), [u, w, d]) ?? kDiffItem(u, w, d),
  check([u0, w0, d0]) {
    const [u, w, d] = [Number(u0), Number(w0), Number(d0)];
    const f = E(`x^2-(k+(${u}))x+k+(${w})`);
    const S = times(coef(f, "x", 1), n(-1));
    const T = coef(f, "x", 0);
    // 두 근의 차의 제곱은 판별식과 같다(근의 공식). 그것이 d²인 k를 구해, 그 k마다 두 근을 실제로 구해 차를 견준다.
    const g = plus(plus(mul(S, S), times(T, n(-4))), n(-d * d));
    const ks = quadRoots(g, "k");
    for (const k of ks) {
      need(isReal(k));
      const [z, w2] = quadRoots(put(f, "k", k));
      const gap = minus1(z, w2);
      need(
        Math.abs(Math.abs(approx(gap)[0]) - d) < 1e-9 &&
          Math.abs(approx(gap)[1]) < 1e-9,
      );
    }
    need(!sameValue(ks[0], ks[1]));
    return res(mul(ks[0], ks[1]));
  },
});

/* ── 심화상 · 단답형 ───────────────────────────────────────────────────── */

function posDiff(k1: number, k2: number, d: number) {
  const u = (4 - k1 - k2) / 2;
  const w = (u * u - d * d - k1 * k2) / 4;
  return { u, w };
}
const positiveDiff = spec({
  key: "positive-roots-with-difference",
  format: "단답형",
  // 차의 식에 합과 곱의 부호 확인이 하나 붙었다. 심화중을 넘지 않는다(검토 HC10209 후반 난도 · 총괄 2).
  difficulty: "심화중",
  title: "두 근이 모두 양수이고 차가 주어질 때의 실수 k",
  ability: "reasoning",
  plan: "차의 조건으로 k의 이차방정식을 세워 두 값을 구하고, 두 근의 합과 곱의 부호로 두 근이 모두 양수인 값만 남긴다.",
  why: "차의 조건만으로는 k가 둘이고, 양수 조건을 합과 곱의 부호로 바꾸어 한 값을 버려야 한다.",
  concepts: [1, 3],
  pre: [PRE.disc, PRE.factor],
  prompt:
    "이차방정식 $x^2-(k@)x+k@=0$의 두 근이 모두 양수이고 두 근의 차가 $@$일 때, 실수 $k$의 값을 구하시오.",
  args: [],
  more: {
    domain:
      "차의 조건을 만족하는 k의 두 값 k₁(남김), k₂(버림)는 ±1~16(합이 짝수), 두 근의 차 d는 1~10",
    when: "u=(4-k₁-k₂)/2, w=(u²-d²-k₁k₂)/4가 0이 아닌 정수이다. k₁에서 두 근의 합과 곱이 양수이고, k₂에서는 합이나 곱이 음수이다(0은 없다).",
    branch:
      "남는 k가 양수 / 음수(남는 k가 언제나 버리는 k보다 크다 — 작은 k가 알맞으면 큰 k도 합과 곱이 더 커서 알맞다. 버리는 까닭은 문항마다 계산한다)",
    load: "u, w의 절댓값 40 이하",
    each: () =>
      spread(
        grid(nonzero(16), nonzero(16), span(1, 10)).filter(
          ([a, b]) => a !== b && (a + b) % 2 === 0,
        ),
        "positive-roots-with-difference",
      ),
    test: (k1, k2, d) => {
      const { u, w } = posDiff(k1, k2, d);
      const ok = (k: number) => k + u > 0 && k + w > 0;
      return (
        (!Number.isInteger(w) && "정수 아님") ||
        ((u === 0 || w === 0) && "더한 수가 0") ||
        ((Math.abs(u) > 40 || Math.abs(w) > 40) && "값이 큼") ||
        ((k2 + u === 0 || k2 + w === 0) && "버리는 값에서 근이 0") ||
        // k와 관계없이 한 근이 1이면 근의 차를 바로 쓴다(검토 HC10209 후반 7).
        (1 - u + w === 0 && "한 근이 늘 1") ||
        ((!ok(k1) || ok(k2)) && "남는 값이 k₁ 하나가 아님")
      );
    },
    same: (k1, k2, d) => {
      const { u, w } = posDiff(k1, k2, d);
      // 판단은 k의 이차방정식과 버리는 기준에 있다. 남는 방정식(두 근이 양수)은 풀이의 끝에서만 나오므로 열쇠에
      // 넣지 않는다 — 넣으면 정수 근의 방정식을 앞 유형들이 모두 써서 조건이 둘만 남는다(--probe).
      return diffKey(u, w, d, "positive");
    },
    // 같은 열쇠를 쓰는 product-of-k-for-root-difference보다 먼저 고른다(아래 목록의 차례). 그 뒤에 고르면 «부호가
    // 다름» 갈래가 하나만 남는다(--probe).
    count: 4,
  },
  make(k1: number, k2: number, d: number) {
    const { u, w } = posDiff(k1, k2, d);
    const kp = kPoly([1, 2 * u - 4, u * u - 4 * w - d * d]);
    const [S2, T2] = [k2 + u, k2 + w];
    const why =
      T2 < 0
        ? `두 근의 곱이 $${T2}$로 음수여서 두 근의 부호가 다르므로`
        : `두 근의 곱은 $${T2}$로 양수이지만 두 근의 합이 $${S2}$로 음수여서 두 근이 모두 음수이므로`;
    return {
      branch: k1 > 0 ? "남는 k가 양수" : "남는 k가 음수",
      slots: [sg(u), sg(w), d],
      answer: `$${k1}$`,
      steps: [
        `두 근을 $\\alpha$, $\\beta$라 하면 근과 계수의 관계에서 $\\alpha+\\beta=k${sg(u)}$, $\\alpha\\beta=k${sg(w)}$이다.`,
        `$(\\alpha-\\beta)^2=(\\alpha+\\beta)^2-4\\alpha\\beta$이므로 $${d * d}=(k${sg(u)})^2-4(k${sg(w)})$, 곧 $${kp}=0$이다. 따라서 $(k${sg(-k1)})(k${sg(-k2)})=0$에서 $k=${k1}$ 또는 $k=${k2}$이다.`,
        `$k=${k2}$이면 $\\alpha+\\beta=${S2}$, $\\alpha\\beta=${T2}$이다. ${why} 버린다.`,
        `$k=${k1}$이면 $\\alpha+\\beta=${k1 + u}$, $\\alpha\\beta=${k1 + w}$로 모두 양수이고, 판별식은 $(\\alpha-\\beta)^2=${d * d}$로 양수이므로 두 근은 모두 양수이다.`,
        `따라서 $k=${k1}$이다.`,
      ],
    };
  },
  check([u0, w0, d0]) {
    const [u, w, d] = [Number(u0), Number(w0), Number(d0)];
    const ks = range(-60, 60).filter((k) => {
      const pair = realPair(E(`x^2-(${k + u})x+(${k + w})`));
      return (
        pair !== null &&
        pair.every((v) => v > 1e-12) &&
        Math.abs(Math.abs(pair[0] - pair[1]) - d) < 1e-9
      );
    });
    return res(only(ks));
  },
});

/* ── 심화상 · 서술형 ───────────────────────────────────────────────────── */

/** 서로소인 피타고라스 세 수 (빗변, 두 다리) */
const TRIPLES: readonly (readonly [number, number, number])[] = [
  [5, 3, 4],
  [13, 5, 12],
  [17, 8, 15],
  [25, 7, 24],
  [29, 20, 21],
  [37, 12, 35],
  [41, 9, 40],
  [53, 28, 45],
  [61, 11, 60],
  [65, 16, 63],
  [65, 33, 56],
];
const rightTriangle = spec({
  key: "right-triangle-from-roots",
  format: "서술형",
  difficulty: "심화상",
  title: "두 근과 한 수가 직각삼각형의 세 변일 때의 상수항",
  ability: "reasoning",
  plan: "빗변이 주어진 수인 경우와 큰 근인 경우로 나누어 c를 구하고, 각 경우의 두 근이 서로 다른 양의 실수인지 확인한다.",
  why: "빗변이 어느 변인지 정해져 있지 않아 경우를 나누고, 근의 조건으로 경우를 가려야 한다.",
  concepts: [1, 3],
  pre: [PRE.difference, PRE.disc],
  prompt:
    "이차방정식 $x^2-@x+c=0$의 두 근과 $@$가 직각삼각형의 세 변의 길이일 때, 가능한 모든 상수 $c$의 값의 합을 구하고, 그 과정을 서술하시오.",
  args: [],
  more: {
    domain:
      "서로소인 피타고라스 세 수에서 빗변 r과 한 다리 l이 두 근, 남은 다리 h가 주어진 수(두 근의 합 k=r+l은 90 이하)",
    when: "빗변이 큰 근인 경우는 언제나 알맞다. 빗변이 h인 경우는 r>3l일 때만 두 근이 실수이다(아니면 버린다).",
    branch: "두 경우 모두 알맞음 / 한 경우를 버림",
    load: "두 근의 합 90 이하",
    each: () =>
      TRIPLES.flatMap(([r, a, b]) => [
        [r, a, b] as [number, number, number],
        [r, b, a] as [number, number, number],
      ]).filter(([r, l]) => r + l <= 90),
    same: (r, l, h) => [rootsKey(1, -(r + l), r * l), `right:${r},${l},${h}`],
    audit: (r, l, h) => {
      const k = r + l;
      const cB = r * l;
      const cA = l * k;
      const okA = k * k - 4 * cA > 0;
      const ans = cB + (okA ? cA : 0);
      const item = triangleItem(r, l, h);
      const [e1, e2, e3] = (
        item.steps.filter(
          (x) => typeof x !== "string",
        ) as readonly (readonly string[])[]
      ).map((x) => x[3]);
      return slips(item, ans, {
        // 빗변을 h로만 봄(버리는 경우이면 판별식도 확인하지 않음)
        [e1]: cA,
        // 버리는 경우가 있으면: 판별식을 확인하지 않고 cA도 넣음. 없으면: 제곱의 합을 (합)²+2(곱)으로 보아 c=(h²-k²)/2<0
        // 이 되어(곱이 음수 — 두 근의 부호가 다름) 그 경우를 버린다.
        [e2]: okA ? cB : cA + cB,
        // 제곱의 차를 차의 제곱으로 봄: α-β=h에서 c=(k²-h²)/4
        [e3]: (okA ? cA : 0) + (k * k - h * h) / 4,
      });
    },
    count: 4,
  },
  make: (r: number, l: number, h: number) => triangleItem(r, l, h),
  check([k0, h0]) {
    return triangleCheck(Number(k0), Number(h0));
  },
});
function triangleItem(r: number, l: number, h: number): HighCase {
  const k = r + l;
  const cA = l * k;
  const cB = r * l;
  const DA = k * k - 4 * cA;
  const okA = DA > 0;
  const ans = cB + (okA ? cA : 0);
  return {
    branch: okA ? "두 경우 모두 알맞음" : "한 경우를 버림",
    slots: [k, h],
    answer: `$${ans}$`,
    steps: [
      [
        `두 근을 $\\alpha$, $\\beta$라 하면 근과 계수의 관계에서 $\\alpha+\\beta=${k}$, $\\alpha\\beta=c$이다. 두 근은 변의 길이이므로 양수이고, $\\alpha>\\beta$라 하면 빗변은 가장 긴 변이므로 $${h}$이거나 $\\alpha$이다.`,
        "근과 계수의 관계를 썼으나 빗변이 될 수 있는 변으로 경우를 나누지 않았다.",
        "빗변이 $\\beta$인 경우도 놓고 $\\beta<\\alpha$에 어긋남을 보여 버려도 된다.",
        // 검토(HC10209 후반 2): 버리는 경우가 있으면 그 판별식을 확인하지 않아야 끝까지 답이 나온다.
        okA
          ? `빗변을 $${h}$로만 보았다.`
          : `빗변을 $${h}$로만 보고 판별식을 확인하지 않았다.`,
      ],
      `$\\alpha^2+\\beta^2=(\\alpha+\\beta)^2-2\\alpha\\beta=${k}^2-2c$이다.`,
      [
        `빗변이 $${h}$이면 $\\alpha^2+\\beta^2=${h * h}$이므로 $${k}^2-2c=${h * h}$, 곧 $c=${cA}$이다. 이때 $x^2-${k}x+${cA}=0$의 판별식은 $${k}^2-4\\times ${cA}=${DA}$` +
          (okA
            ? `로 양수이고 두 근의 합과 곱이 양수이므로 두 근은 서로 다른 양수이다. 또 $\\alpha^2+\\beta^2=${h * h}$에서 두 근은 $${h}$보다 작으므로 이 경우는 알맞다.`
            : "로 음수이므로 두 근이 실수가 아니어서 이 경우는 없다."),
        "제곱의 합으로 $c$를 구했으나 두 근이 양의 실수인지 확인하지 않았다.",
        `$\\beta=${k}-\\alpha$를 $\\alpha^2+\\beta^2=${h * h}$에 넣은 $\\alpha$에 대한 이차방정식의 판별식으로 두 근이 실수인지 확인해도 된다.`,
        // 버리는 경우에 «(합)²+2(곱)»을 쓰면 c가 음수가 되어 그 경우를 버리므로 답이 그대로다(검토 HC10209 후반 2).
        okA
          ? "$\\alpha^2+\\beta^2$을 $(\\alpha+\\beta)^2+2\\alpha\\beta$로 보았다."
          : `빗변이 $${h}$일 때 판별식을 확인하지 않고 $c=${cA}$도 답에 넣었다.`,
      ],
      [
        `빗변이 $\\alpha$이면 $\\alpha^2-\\beta^2=${h * h}$이고, $\\alpha^2-\\beta^2=(\\alpha+\\beta)(\\alpha-\\beta)$이므로 $\\alpha-\\beta=${r - l}$이다. $\\alpha+\\beta=${k}$와 연립하면 $\\alpha=${r}$, $\\beta=${l}$이므로 $c=${cB}$이고, 두 근은 모두 양수이다.`,
        "합차 공식으로 $\\alpha-\\beta$의 값을 구했으나 $c$를 구하지 못했다.",
        "$(\\alpha-\\beta)^2=(\\alpha+\\beta)^2-4\\alpha\\beta$에 넣어 $c$를 구해도 된다.",
        "$\\alpha^2-\\beta^2$을 $(\\alpha-\\beta)^2$으로 보았다.",
      ],
      okA
        ? `따라서 가능한 $c$의 값은 $${cA}$, $${cB}$이고 그 합은 $${ans}$이다.`
        : `따라서 가능한 $c$의 값은 $${cB}$뿐이므로 구하는 합은 $${ans}$이다.`,
    ],
  };
}
function triangleCheck(k: number, h: number) {
  const found: Sum[] = [];
  // 빗변이 h: α²+(k-α)²=h²의 두 해가 서로 다른 양의 실수이면 c=α(k-α)
  const [z, w] = quadRoots(E(`2x^2-(${2 * k})x+(${k * k - h * h})`));
  if (isReal(z) && !sameValue(z, w) && approx(z)[0] > 0 && approx(w)[0] > 0)
    found.push(mul(z, w));
  // 빗변이 큰 근 α: α²-(k-α)²=h²에서 α=(k²+h²)/(2k)
  const a = n(k * k + h * h, 2 * k);
  const b = minus1(n(k), a);
  if (approx(b)[0] > 0) found.push(mul(a, b));
  need(found.length >= 1);
  const sum = found.reduce((x, y) => plus(x, y));
  return res(
    sum,
    [eq(SUM, n(k)), eq(PROD, E("c"))],
    [eq("c", mul(z, w))],
    [eq("\\alpha-\\beta", minus1(a, b))],
  );
}

/* ── 심화상 · 객관식: 두 근에서 같은 값을 갖는 식 ──────────────────────────── */

/**
 * x²-(k+u)x+(wk+z)=0의 두 근이 α²-cα=β²-cβ를 만족: (α-β)(α+β-c)=0이므로 α+β=c(k=c-u)이거나 중근
 * ((k+u)²-4(wk+z)=0 — 그 두 k의 합은 4w-2u). form 1(«두 실근»)은 k=c-u일 때 허근이라 빠지는 것만 둔다.
 */
const EQ = {
  noDouble: "두 근이 같은 경우(중근)를 빠뜨렸다.",
  noA: "두 근의 합이 주어진 수인 경우를 빠뜨렸다.",
  noReal: "두 근의 합이 주어진 수일 때 두 근이 실근인지 확인하지 않았다.",
  signB: "중근이 되는 $k$에 대한 방정식에서 두 근의 합의 부호를 반대로 썼다.",
  sumSign: "근과 계수의 관계에서 두 근의 합의 부호를 반대로 썼다.",
  four: "판별식에서 $4$를 곱하지 않았다.",
  product: "중근이 되는 두 $k$의 합 대신 곱을 구했다.",
};
const eqD = (u: number, w: number, z: number, k: number, four = 4) =>
  (k + u) ** 2 - four * (w * k + z);
/** 잘못에 따른 모든 k의 합(설명대로 끝까지 푼 값). real은 실근일 때만 넣는지 */
function eqSum(
  u: number,
  w: number,
  z: number,
  c: number,
  real: boolean,
  e: {
    a?: boolean;
    b?: boolean;
    sumSign?: boolean;
    four?: boolean;
    signB?: boolean;
    product?: boolean;
  } = {},
) {
  const four = e.four ? 1 : 4;
  const kA = e.sumSign ? -c - u : c - u;
  const useA = e.a !== false && (!real || eqD(u, w, z, kA, four) >= 0);
  // 중근이 되는 k: k²+(2u-four·w)k+(u²-four·z)=0의 두 근의 합(또는 곱)
  const B = e.product
    ? u * u - four * z
    : (e.signB ? 1 : -1) * (2 * u - four * w);
  return (useA ? kA : 0) + (e.b !== false ? B : 0);
}
/**
 * 잘못대로 얻은 «두 근의 합이 c인 k»가 중근이 되는 k(그 잘못의 판별식)와 같으면, 학생이 얻는 k의 모임은 두 값뿐이라
 * 합이 달라지지 않는다. 그 보기는 «겹치는 것을 살피지 않고 두 번 더했다»까지 적어야 나온다(재검토 HC10209q 3 — 147 ⑤).
 */
const eqWhy = (
  u: number,
  w: number,
  z: number,
  c: number,
  why: string,
  kA: number,
  four = 4,
) =>
  eqD(u, w, z, kA, four) === 0
    ? `${why.replace(/다\.$/, "고,")} 두 근의 합이 $${c}$인 $k$가 중근이 되는 $k$와 겹치는 것을 살피지 않고 두 번 더했다.`
    : why;
const coS = (v: number) => (v === 1 ? "+" : v === -1 ? "-" : sg(v));
function eqItem(
  u: number,
  w: number,
  z: number,
  c: number,
  form: number,
): HighCase {
  const real = form === 1;
  const kA = c - u;
  const DA = eqD(u, w, z, kA);
  const sumB = 4 * w - 2 * u;
  const ans = eqSum(u, w, z, c, real);
  const disc = 16 * (w * w - u * w + z);
  const kEq = kPoly([1, 2 * u - 4 * w, u * u - 4 * z]);
  // 4를 빠뜨린 중근 방정식 k²+(2u-w)k+(u²-z)=0이 서로 다른 두 실근을 가질 때만 그 잘못을 끝까지 할 수 있다.
  const fourOk = (2 * u - w) ** 2 - 4 * (u * u - z) > 0;
  const wrongs: [string, string][] = (
    real
      ? [
          [String(eqSum(u, w, z, c, false)), EQ.noReal],
          [String(eqSum(u, w, z, c, real, { signB: true })), EQ.signB],
          [
            String(eqSum(u, w, z, c, real, { sumSign: true })),
            eqWhy(u, w, z, c, EQ.sumSign, -c - u),
          ],
          [
            String(eqSum(u, w, z, c, real, { four: true })),
            eqWhy(u, w, z, c, EQ.four, c - u, 1),
          ],
          [String(eqSum(u, w, z, c, real, { product: true })), EQ.product],
        ]
      : [
          [String(eqSum(u, w, z, c, real, { b: false })), EQ.noDouble],
          [String(eqSum(u, w, z, c, real, { a: false })), EQ.noA],
          [String(eqSum(u, w, z, c, real, { signB: true })), EQ.signB],
          [
            String(eqSum(u, w, z, c, real, { sumSign: true })),
            eqWhy(u, w, z, c, EQ.sumSign, -c - u),
          ],
          [
            String(eqSum(u, w, z, c, real, { four: true })),
            eqWhy(u, w, z, c, EQ.four, c - u, 1),
          ],
        ]
  ).filter(
    ([, why]) => fourOk || !why.startsWith(EQ.four.replace(/다\.$/, "")),
  ) as [string, string][];
  return {
    branch: real ? "두 실근 — 한 경우가 빠짐" : "두 근 — 두 경우를 모두 더함",
    form,
    slots: [sg(u), `${coS(w)}k${sg(z)}`, coS(-c), coS(-c)],
    answer: `$${ans}$`,
    steps: [
      `$\\alpha^2${coS(-c)}\\alpha=\\beta^2${coS(-c)}\\beta$에서 $(\\alpha^2-\\beta^2)${coS(-c)}(\\alpha-\\beta)=0$, 곧 $(\\alpha-\\beta)(\\alpha+\\beta${sg(-c)})=0$이므로 $\\alpha=\\beta$이거나 $\\alpha+\\beta=${c}$이다.`,
      real
        ? `(ⅰ) $\\alpha+\\beta=${c}$일 때 근과 계수의 관계에서 $k${sg(u)}=${c}$이므로 $k=${kA}$이다. 이때 판별식은 $${powerBase(String(c))}^2-4\\times ${paren(String(w * kA + z))}=${DA}<0$이므로 두 근이 실근이 아니어서 조건에 맞지 않는다.`
        : `(ⅰ) $\\alpha+\\beta=${c}$일 때 근과 계수의 관계에서 $k${sg(u)}=${c}$이므로 $k=${kA}$이다.${DA < 0 ? " 이때 두 근은 허근이지만 등식은 그대로 성립한다." : ""}`,
      `(ⅱ) $\\alpha=\\beta$, 곧 중근일 때 판별식이 $0$이므로 $(k${sg(u)})^2-4(${head(w)}k${sg(z)})=0$, 곧 $${kEq}=0$이다. 이 방정식의 판별식은 $${disc}>0$이므로 알맞은 실수 $k$는 둘이고, 그 합은 근과 계수의 관계에서 $${sumB}$이다.`,
      real
        ? `따라서 모든 실수 $k$의 값의 합은 $${ans}$이다.`
        : `$k=${kA}$일 때 판별식은 $${DA}$로 $0$이 아니므로 (ⅰ)의 값은 (ⅱ)의 두 값과 다르다. 따라서 모든 실수 $k$의 값의 합은 $${kA}${sg(sumB)}=${ans}$이다.`,
    ],
    wrong: distinctQ(`$${ans}$`, wrongs),
  };
}
const equalAtRoots = spec({
  key: "sum-of-k-for-equal-values-at-roots",
  format: "객관식",
  difficulty: "심화상",
  title: "두 근에서 같은 값을 갖는 식과 모든 실수 k",
  ability: "reasoning",
  plan: "주어진 등식을 인수분해하여 «두 근이 같다»와 «두 근의 합이 정해진 수이다»의 두 경우로 나누고, 앞의 경우는 판별식으로 k의 방정식을, 뒤의 경우는 근과 계수의 관계로 k를 구한다. 실근의 조건이 있으면 판별식으로 거른다.",
  why: "등식이 «α=β 또는 α+β=c»의 두 경우를 뜻함을 읽어야 하고, 중근이 되는 k는 두 개라 그 합을 근과 계수의 관계로 한 번 더 구하며, «실근»인지에 따라 한 경우가 빠진다.",
  concepts: [1, 3],
  pre: [PRE.sumProduct, PRE.disc],
  prompt: [
    "이차방정식 $x^2-(k@)x@=0$의 두 근 $\\alpha$, $\\beta$가 $\\alpha^2@\\alpha=\\beta^2@\\beta$를 만족시키도록 하는 모든 실수 $k$의 값의 합은?",
    "이차방정식 $x^2-(k@)x@=0$의 두 실근 $\\alpha$, $\\beta$가 $\\alpha^2@\\alpha=\\beta^2@\\beta$를 만족시키도록 하는 모든 실수 $k$의 값의 합은?",
  ],
  args: [],
  more: {
    domain:
      "일차항의 계수 k+u(u는 ±1~4), 상수항 wk+z(w는 ±1~3, z는 ±1~9), 등식의 c는 ±1~6, 발문의 꼴(두 근 / 두 실근)",
    when: "중근이 되는 k가 서로 다른 두 실수(w²-uw+z>0)이고, k=c-u일 때의 판별식이 0이 아니다(두 경우의 k가 겹치지 않는다). «두 실근»의 꼴은 k=c-u일 때 판별식이 음수인 것만 둔다(그래야 실근의 조건이 답을 바꾼다). k를 k+s로 옮긴 것은 같은 문항이다.",
    branch: "두 근 — 두 경우를 모두 더함 / 두 실근 — 한 경우가 빠짐",
    load: "답의 절댓값 30 이하",
    each: () =>
      spread(
        grid(nonzero(4), nonzero(3), nonzero(9), nonzero(6), [0, 1]),
        "sum-of-k-for-equal-values-at-roots",
      ),
    test: (u, w, z, c, form) => {
      const DA = eqD(u, w, z, c - u);
      const ans = eqSum(u, w, z, c, form === 1);
      return (
        (w * w - u * w + z <= 0 && "중근이 되는 k가 둘이 아님") ||
        (DA === 0 && "두 경우의 k가 겹침") ||
        (form === 1 && DA > 0 && "실근의 조건이 답을 바꾸지 않음") ||
        (2 * u - 4 * w === 0 && "중근이 되는 k의 합이 0") ||
        (ans === 0 && "답이 0") ||
        (Math.abs(ans) > 30 && "값이 큼") ||
        ([u, w, z, c].includes(ans) && "발문의 수가 답") ||
        (!placed(eqItem(u, w, z, c, form), [u, w, z, c, form]) &&
          "보기를 놓을 수 없음")
      );
    },
    // k를 옮겨도 바뀌지 않는 값: w, 중근 방정식의 판별식(w²-uw+z), k=c-u에서의 판별식, c, 발문의 꼴
    same: (u, w, z, c, form) => [
      `equal-at-roots:${w},${w * w - u * w + z},${eqD(u, w, z, c - u)},${c},${form}`,
    ],
    audit: (u, w, z, c, form) => {
      // 설명대로 경우마다 k를 수치로 구해(중근 방정식은 근의 공식으로) 더한다.
      const real = form === 1;
      const redo = (o: {
        a?: boolean;
        b?: boolean;
        sumSign?: boolean;
        four?: number;
        signB?: boolean;
        product?: boolean;
        noReal?: boolean;
      }) => {
        const four = o.four ?? 4;
        const D = (k: number) => (k + u) ** 2 - four * (w * k + z);
        const kA = o.sumSign ? -c - u : c - u;
        // D(k)=Ak²+Bk+C
        const [A, B, C] = [1, 2 * u - four * w, u * u - four * z];
        const r = Math.sqrt(B * B - 4 * A * C);
        const [k1, k2] = [(-B + r) / 2, (-B - r) / 2];
        const partB = o.product ? k1 * k2 : o.signB ? -(k1 + k2) : k1 + k2;
        const keepA = o.a !== false && (!(real && !o.noReal) || D(kA) >= 0);
        return (keepA ? kA : 0) + (o.b !== false ? partB : 0);
      };
      const item = placed(eqItem(u, w, z, c, form), [u, w, z, c, form])!;
      return mismatch(
        item,
        real
          ? {
              [EQ.noReal]: redo({ noReal: true }),
              [EQ.signB]: redo({ signB: true }),
              [eqWhy(u, w, z, c, EQ.sumSign, -c - u)]: redo({ sumSign: true }),
              [eqWhy(u, w, z, c, EQ.four, c - u, 1)]: redo({ four: 1 }),
              [EQ.product]: redo({ product: true }),
            }
          : {
              [EQ.noDouble]: redo({ b: false }),
              [EQ.noA]: redo({ a: false }),
              [EQ.signB]: redo({ signB: true }),
              [eqWhy(u, w, z, c, EQ.sumSign, -c - u)]: redo({ sumSign: true }),
              [eqWhy(u, w, z, c, EQ.four, c - u, 1)]: redo({ four: 1 }),
            },
      );
    },
    count: 4,
  },
  make: (u: number, w: number, z: number, c: number, form: number) =>
    placed(eqItem(u, w, z, c, form), [u, w, z, c, form]) ??
    eqItem(u, w, z, c, form),
  check([us, cs, c1, c2], form) {
    // 등식의 두 쪽은 같은 식이다(한쪽만 바뀌면 «두 근에서 같은 값»이 아니다).
    need(c1 === c2, "등식의 두 쪽이 같은 식이 아님");
    const f = E(`x^2-(k${us})x${cs}`);
    const c = -(c1 === "+" ? 1 : c1 === "-" ? -1 : int(E(String(c1))));
    const S = times(coef(f, "x", 1), n(-1));
    const T = coef(f, "x", 0);
    // 후보: 중근이 되는 k(판별식=0)와 두 근의 합이 c인 k. 후보마다 두 근을 실제로 구해 등식을 견준다.
    const disc = plus(mul(S, S), times(T, n(-4)));
    const fromB = quadRoots(disc, "k");
    const kA = int(plus(n(c), times(put(S, "k", 0), n(-1))));
    // 중근이 되는 k는 실수이고 그때 α=β이므로 등식이 성립한다. 두 근의 합이 c인 k는 두 근을 실제로 구해 견준다.
    need(
      fromB.every((k) => isReal(k)) && !sameValue(fromB[0], fromB[1]),
      "중근이 되는 k가 서로 다른 두 실수가 아님",
    );
    need(
      fromB.every((k) => !sameValue(k, n(kA))),
      "두 경우의 k가 겹침",
    );
    const [a, b] = quadRoots(put(f, "k", kA));
    const val = (x: Sum) => plus(mul(x, x), times(x, n(-c)));
    need(sameValue(val(a), val(b)), "등식이 성립하지 않음");
    const keepA = !form || (isReal(a) && isReal(b));
    need(!form || !keepA, "실근의 조건이 답을 바꾸지 않음");
    const all = keepA ? [...fromB, n(kA)] : fromB;
    // 중근 방정식(k의 이차식)의 판별식 — 상수항 z가 «k가 둘»을 정하므로 해설에 그 값이 있어야 한다.
    const [A2, B2, C2] = [2, 1, 0].map((i) => int(coef(disc, "k", i)));
    return res(
      all.reduce((s, k) => plus(s, k), n(0)),
      [eq("k", kA)],
      [n(B2 * B2 - 4 * A2 * C2)],
    );
  },
});

export const x09Extra: readonly HighSpec[] = [
  shiftedProduct,
  ratioSum,
  otherByProduct,
  reciprocalPlus,
  productFromSquares,
  cubeTimes,
  fourthPower,
  reciprocalShift,
  squaresPlus,
  bySubstitution,
  linked,
  squaresDifference,
  reciprocalRoots,
  oppositeRoots,
  bothPositive,
  oppositeSigns,
  consecutive,
  sumIsProduct,
  positiveDiff,
  kDiff,
  rightTriangle,
  equalAtRoots,
];
