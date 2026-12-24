/**
 * HC10211 이차방정식과 이차함수의 관계 — 확장 판의 새 구조(공통수학1 3만 문항 계획 3절).
 *
 * 공개한 `q11.ts`의 유형과 판단이 다른 구조만 둔다. 늘린 객관식의 오답은 모두 실제 잘못이고, 설명대로 다시 계산한
 * 값과 보기를 견준다(`audit`). 이차부등식은 쓰지 않는다(뒤 차시) — 부등식은 k의 일차부등식만 나온다.
 */
import {
  E,
  eq,
  int,
  isNil,
  minus,
  n,
  need,
  plus,
  put,
  res,
  type Sum,
} from "../../check";
import { join, sgn, wrap } from "../../mp";
import { spec, type HighCase, type HighSpec } from "../../spec";
import { isReal, mul, quadRoots } from "../equations/check";
import { grid, nonzero, span, spread } from "../grid";
import { aimQ, distinctQ, isqrt, mismatch, q, slips } from "../roots/xhkit";
import { cf } from "../linear";
import { factorT, lead, lineT, quadT } from "./kit";

const DISCRIMINANT = "h1-02-08-c1";
const VIETA = "h1-02-09-c1";
const X_CUT = "m3-04-02-c4";
const INEQUALITY = "m2-02-02-c3";
const DOUBLE = "m3-03-01-c8";
const LINE_CROSS = "m2-04-09-c1";
/** 같은 문항으로 보는 여러 꼴 가운데 사전순으로 가장 앞의 것 */
const canon2 = (...forms: readonly (readonly unknown[])[]) =>
  forms.map((f) => JSON.stringify(f)).sort()[0];
/** N(from)부터 N(to)까지 모두 val */
const run = (from: number, to: number, val: number) =>
  from === to
    ? `$N(${from})=${val}$`
    : `$N(${from})$부터 $N(${to})$까지 $${to - from + 1}$개는 모두 $${val}$`;

const placed = (item: HighCase, args: readonly unknown[]) => aimQ(item, args);
const isSquare = (v: number) => !Number.isNaN(isqrt(v));
/** k 앞의 계수(1, -1은 부호만) */
const kTerm = (c: number) => `${lead(c)}k`;

/* ── 기본 · 객관식: x축에 접하는 점으로 정하는 계수 ─────────────────────── */

const TP = {
  sign: (p: number) =>
    `중근을 $x=${-p}$로 보아 완전제곱식의 괄호 안 부호를 반대로 썼다.`,
  constSign: "완전제곱식을 전개할 때 상수항의 부호를 반대로 썼다.",
  half: "완전제곱식을 전개할 때 일차항의 계수에서 $2$를 빠뜨렸다.",
  onlyA: "$a+b$ 대신 $a$만 답했다.",
  onlyB: "$a+b$ 대신 $b$만 답했다.",
};
function tpItem(p: number): HighCase {
  const ans = p * p - 2 * p;
  return {
    branch: p > 0 ? "접점이 양수" : "접점이 음수",
    slots: [p],
    answer: `$${ans}$`,
    steps: [
      `그래프가 $x$축과 점 $(${p}, 0)$에서 접하므로 이차방정식 $x^2+ax+b=0$은 중근 $${p}$를 가진다.`,
      `따라서 $x^2+ax+b=(x${sgn(-p)})^2=x^2${sgn(-2 * p)}x+${p * p}$이다.`,
      `$a=${-2 * p}$, $b=${p * p}$이므로 $a+b=${-2 * p}+${p * p}=${ans}$이다.`,
    ],
    wrong: distinctQ(`$${ans}$`, [
      [String(p * p + 2 * p), TP.sign(p)],
      [String(-p * p - 2 * p), TP.constSign],
      [String(p * p - p), TP.half],
      [String(-2 * p), TP.onlyA],
      [String(p * p), TP.onlyB],
    ]),
  };
}
const tangentPoint = spec({
  key: "coefficients-from-touching-point",
  format: "객관식",
  difficulty: "기본",
  title: "x축에 접하는 점으로 정하는 이차함수의 계수",
  ability: "understanding",
  plan: "x축에 접하는 점의 x좌표가 이차방정식의 중근임을 이용하여 이차식을 완전제곱식으로 쓴다.",
  why: "접점의 x좌표가 중근이라는 것을 한 번 쓰고 전개하면 된다.",
  concepts: [1, 3],
  pre: [DOUBLE, X_CUT],
  prompt:
    "이차함수 $y=x^2+ax+b$의 그래프가 $x$축과 점 $(@, 0)$에서 접할 때, 두 상수 $a$, $b$에 대하여 $a+b$의 값은?",
  args: [],
  more: {
    domain: "접점의 x좌표 p는 ±1~9",
    when: "답 p²-2p가 0이 아니다(p≠2). 실제 잘못으로 센 오답이 넷 이상이다. p의 부호만 바꾼 것은 x를 -x로 바꾼 것이다.",
    branch: "접점이 양수 / 음수",
    load: "답의 절댓값 100 이하",
    each: () =>
      spread(
        nonzero(9).map((p) => [p]),
        "coefficients-from-touching-point",
      ),
    test: (p) =>
      (p * p - 2 * p === 0 && "답이 0") ||
      (p * p - 2 * p === p && "발문의 수가 답") ||
      (!placed(tpItem(p), [p]) && "보기를 놓을 수 없음"),
    same: (p) => [`touch-point:${Math.abs(p)}`],
    audit: (p) => {
      // 완전제곱식을 잘못대로 전개해 a, b를 다시 구한다.
      const expand = (r: number, two: number, constSign: number) => [
        -two * r,
        constSign * r * r,
      ];
      const [a1, b1] = expand(-p, 2, 1);
      const [a2, b2] = expand(p, 2, -1);
      const [a3, b3] = expand(p, 1, 1);
      const [a0, b0] = expand(p, 2, 1);
      return mismatch(placed(tpItem(p), [p])!, {
        [TP.sign(p)]: a1 + b1,
        [TP.constSign]: a2 + b2,
        [TP.half]: a3 + b3,
        [TP.onlyA]: a0,
        [TP.onlyB]: b0,
      });
    },
    count: 4,
  },
  make: (p: number) => placed(tpItem(p), [p]) ?? tpItem(p),
  check([s]) {
    const p = int(E(String(s)));
    // x=p를 넣은 식과 판별식이 0인 식을 함께 푼다: b=-p²-ap, a²-4b=(a+2p)²=0
    const a = -2 * p;
    const b = -p * p - a * p;
    need(a * a - 4 * b === 0, "중근이 아님");
    return res(n(a + b), [eq("a", a), eq("b", b)]);
  },
});

/* ── 응용 · 객관식: 그래프와 직선의 두 교점의 x좌표의 제곱의 합 ─────────────── */

const IS = {
  noTwo:
    "$(\\alpha+\\beta)^2$에서 $2\\alpha\\beta$ 대신 $\\alpha\\beta$를 뺐다.",
  plus: "$(\\alpha+\\beta)^2$에 $2\\alpha\\beta$를 빼지 않고 더했다.",
  noLine: "직선의 식을 빼지 않고 이차함수의 식만으로 두 근을 생각했다.",
  constSign:
    "두 식을 같게 놓고 정리할 때 직선의 $y$절편의 부호를 바꾸지 않았다.",
  slopeSign:
    "두 식을 같게 놓고 정리할 때 직선의 기울기의 부호를 바꾸지 않았다.",
  onlySq: "$\\alpha^2+\\beta^2$ 대신 $(\\alpha+\\beta)^2$을 답했다.",
};
function isItem(b: number, c: number, m: number, k: number): HighCase {
  const [S, T] = [m - b, c - k];
  const ans = S * S - 2 * T;
  return {
    branch:
      T > 0 ? "두 교점의 x좌표의 부호가 같음" : "두 교점의 x좌표의 부호가 다름",
    slots: [quadT([1, b, c]), quadT([0, m, k])],
    answer: `$${ans}$`,
    steps: [
      `두 교점의 $x$좌표는 $${quadT([1, b, c])}=${quadT([0, m, k])}$, 곧 $${quadT([1, b - m, c - k])}=0$의 두 실근이다.`,
      `이 방정식의 판별식은 $${wrap(b - m)}^2-4\\times ${wrap(c - k)}=${S * S - 4 * T}>0$이므로 서로 다른 두 실근을 가지고, 근과 계수의 관계에서 $\\alpha+\\beta=${S}$, $\\alpha\\beta=${T}$이다.`,
      `따라서 $\\alpha^2+\\beta^2=(\\alpha+\\beta)^2-2\\alpha\\beta=${wrap(S)}^2-2\\times ${wrap(T)}=${ans}$이다.`,
    ],
    wrong: distinctQ(`$${ans}$`, [
      [String(S * S - T), IS.noTwo],
      [String(S * S + 2 * T), IS.plus],
      [String(b * b - 2 * c), IS.noLine],
      [String(S * S - 2 * (c + k)), IS.constSign],
      [String((b + m) ** 2 - 2 * T), IS.slopeSign],
      [String(S * S), IS.onlySq],
    ]),
  };
}
const interSquares = spec({
  key: "intersection-x-squares-sum",
  format: "객관식",
  difficulty: "응용",
  title: "그래프와 직선의 두 교점의 x좌표의 제곱의 합",
  ability: "calculation",
  plan: "두 식을 같게 놓은 이차방정식의 두 실근이 교점의 x좌표임을 쓰고, 근과 계수의 관계로 제곱의 합을 구한다.",
  why: "교점의 x좌표가 무리수여서 직접 구하지 않고 두 근의 합과 곱으로 바꾸어야 한다.",
  concepts: [2],
  pre: [VIETA, DISCRIMINANT],
  prompt:
    "이차함수 $y=@$의 그래프와 직선 $y=@$이 만나는 두 점의 $x$좌표를 $\\alpha$, $\\beta$라 할 때, $\\alpha^2+\\beta^2$의 값은?",
  args: [],
  more: {
    domain: "이차함수 x²+bx+c(b, c는 ±1~6), 직선 y=mx+k(m은 ±1~4, k는 -4~4)",
    when: "두 식을 같게 놓은 방정식의 판별식이 양수이고 제곱수가 아니다(교점의 x좌표가 무리수). 두 근의 곱이 0이 아니다. 답은 (m-b)², c-k로만 정해지므로 같은 두 값은 같은 문항이다.",
    branch: "두 교점의 x좌표의 부호가 같음 / 다름",
    load: "답의 절댓값 60 이하",
    each: () =>
      spread(
        grid(nonzero(6), nonzero(6), nonzero(4), span(-4, 4)),
        "intersection-x-squares-sum",
      ),
    test: (b, c, m, k) => {
      const [S, T] = [m - b, c - k];
      const D = S * S - 4 * T;
      const ans = S * S - 2 * T;
      return (
        (S === 0 && "두 근의 합이 0") ||
        (T === 0 && "두 근의 곱이 0") ||
        (D <= 0 && "교점이 둘이 아님") ||
        (isSquare(D) && "교점이 정수 또는 유리수") ||
        (Math.abs(ans) > 60 && "값이 큼") ||
        (!placed(isItem(b, c, m, k), [b, c, m, k]) && "보기를 놓을 수 없음")
      );
    },
    same: (b, c, m, k) => [`inter-sq:${(m - b) ** 2},${c - k}`],
    audit: (b, c, m, k) => {
      // 교점의 x좌표를 수치로 구해 각 잘못대로 다시 계산한다.
      const roots = (B: number, C: number) => {
        const d = Math.sqrt(B * B - 4 * C);
        return [(-B + d) / 2, (-B - d) / 2];
      };
      const [z, w] = roots(b - m, c - k);
      const [S, T] = [z + w, z * w];
      return mismatch(placed(isItem(b, c, m, k), [b, c, m, k])!, {
        [IS.noTwo]: S * S - T,
        [IS.plus]: S * S + 2 * T,
        // 이차함수의 식만의 두 근(허근일 수 있어 근과 계수의 관계로)
        [IS.noLine]: (-b) ** 2 - 2 * c,
        [IS.constSign]: (b - m) ** 2 - 2 * (c + k),
        [IS.slopeSign]: (b + m) ** 2 - 2 * (c - k),
        [IS.onlySq]: S * S,
      });
    },
    count: 4,
  },
  make: (b: number, c: number, m: number, k: number) =>
    placed(isItem(b, c, m, k), [b, c, m, k]) ?? isItem(b, c, m, k),
  check([f, l]) {
    const d = minus(E(f), E(l));
    const [z, w] = quadRoots(d);
    need(isReal(z) && !isNil(minus(z, w)), "교점이 둘이 아님");
    const S = plus(z, w);
    const T = mul(z, w);
    return res(plus(mul(z, z), mul(w, w)), [
      eq("\\alpha+\\beta", S),
      eq("\\alpha\\beta", T),
    ]);
  },
});

/* ── 심화중 · 객관식: k²이 없어지는 판별식과 정수 k의 끝값 ─────────────────── */

const CK = {
  incl: "접하는 경우까지 넣어 $\\dfrac{D}{4}\\le 0$으로 풀었다.",
  qSign: "$\\dfrac{D}{4}$를 구할 때 $k^2$ 뒤의 상수항의 부호를 반대로 썼다.",
  noP2: (p: number) => `$(k${sgn(p)})^2$을 전개할 때 상수항을 빠뜨렸다.`,
  noTwo: (p: number) =>
    `$(k${sgn(p)})^2$을 전개할 때 $k$의 계수에서 $2$를 빠뜨렸다.`,
  edge: "부등식의 경계 바로 바깥의 정수를 답했다.",
  move: "일차부등식에서 상수항을 우변으로 옮길 때 부호를 바꾸지 않았다.",
  half: (p: number) => `일차부등식의 양변을 $${2 * p}$ 대신 $${p}$로 나누었다.`,
};
/** 2pk+(p²-q)<0을 잘못 푼 경계: move는 2pk<p²-q, half는 pk<q-p² */
const ckMove = (p: number, qq: number) => (k: number) =>
  2 * p * k - (p * p - qq);
const ckHalf = (p: number, qq: number) => (k: number) => p * k + (p * p - qq);
/** p>0이면 d(k)<0인 정수 k의 최댓값, p<0이면 최솟값(d는 k의 일차식이어야 한다) */
function extreme(p: number, d: (k: number) => number, strict = true) {
  const ks = span(-300, 300).filter((k) => (strict ? d(k) < 0 : d(k) <= 0));
  if (!ks.length) return NaN;
  return p > 0 ? Math.max(...ks) : Math.min(...ks);
}
const ckD = (p: number, qq: number) => (k: number) =>
  (k + p) ** 2 - (k * k + qq);
function ckItem(p: number, qq: number): HighCase {
  const v = extreme(p, ckD(p, qq));
  const top = p > 0;
  const bound = q(qq - p * p, 2 * p);
  return {
    branch: top ? "정수 k의 최댓값" : "정수 k의 최솟값",
    form: top ? 0 : 1,
    slots: [sgn(p), sgn(qq)],
    answer: `$${v}$`,
    steps: [
      `이차방정식 $x^2-2(k${sgn(p)})x+k^2${sgn(qq)}=0$의 판별식을 $D$라 하면 $\\dfrac{D}{4}=(k${sgn(p)})^2-(k^2${sgn(qq)})=${2 * p}k${sgn(p * p - qq)}$이다. $k^2$이 없어지므로 $k$에 대한 일차식이다.`,
      `그래프가 $x$축과 만나지 않으려면 $\\dfrac{D}{4}<0$이어야 하므로 $${2 * p}k${sgn(p * p - qq)}<0$이다.`,
      top
        ? `양변을 양수 $${2 * p}$로 나누어 정리하면 $k<${bound}$이다.`
        : `양변을 음수 $${2 * p}$로 나누면 부등호의 방향이 바뀌어 $k>${bound}$이다.`,
      `따라서 정수 $k$의 ${top ? "최댓값" : "최솟값"}은 $${v}$이다.`,
    ],
    wrong: distinctQ(`$${v}$`, [
      [String(extreme(p, ckD(p, qq), false)), CK.incl],
      [String(extreme(p, ckD(p, -qq))), CK.qSign],
      [String(extreme(p, (k) => k * k + 2 * p * k - (k * k + qq))), CK.noP2(p)],
      [
        String(extreme(p, (k) => k * k + p * k + p * p - (k * k + qq))),
        CK.noTwo(p),
      ],
      [String(top ? v + 1 : v - 1), CK.edge],
      [String(extreme(p, ckMove(p, qq))), CK.move],
      [String(extreme(p, ckHalf(p, qq))), CK.half(p)],
    ]),
  };
}
/**
 * 검토(HC10211 후반 93~96, 총괄 6): D/4<0이 일차부등식이 되는 한 단계 문항이라 응용으로 옮긴다. 보기의 k를 D/4에 넣어
 * 조건에 맞는 것 가운데 끝값을 고르면 풀지 않고 답이 나와, 보기 없이 답을 쓰게 한다(단답형).
 */
const cancelSquare = spec({
  key: "integer-k-when-square-cancels",
  format: "단답형",
  difficulty: "응용",
  title: "k²이 없어지는 판별식으로 정하는 정수 k의 끝값",
  ability: "reasoning",
  plan: "판별식을 4로 나눈 값에서 k²이 없어짐을 확인해 k의 일차부등식을 세우고, 나누는 수의 부호에 따라 부등호의 방향을 정한다.",
  why: "판별식이 k의 이차식처럼 보이지만 실제로는 일차식이고, 나누는 수의 부호가 최댓값과 최솟값 가운데 무엇을 묻는지를 정한다.",
  concepts: [1],
  pre: [DISCRIMINANT, INEQUALITY],
  prompt: [
    "이차함수 $y=x^2-2(k@)x+k^2@$의 그래프가 $x$축과 만나지 않도록 하는 정수 $k$의 최댓값을 구하시오.",
    "이차함수 $y=x^2-2(k@)x+k^2@$의 그래프가 $x$축과 만나지 않도록 하는 정수 $k$의 최솟값을 구하시오.",
  ],
  args: [],
  more: {
    domain: "괄호 안의 수 p는 ±1~4, 상수항 q는 ±1~15",
    when: "p²≠q이다(그러면 판별식이 k에만 비례한다). 경곗값 (q-p²)/(2p)가 정수이다(등호를 넣은 실수가 다른 답에 이른다).",
    branch: "정수 k의 최댓값 / 최솟값",
    load: "답의 절댓값 20 이하",
    each: () =>
      spread(grid(nonzero(4), nonzero(15)), "integer-k-when-square-cancels"),
    test: (p, qq) => {
      const v = extreme(p, ckD(p, qq));
      return (
        (p * p === qq && "상수항이 0") ||
        (Math.abs(v) > 20 && "값이 큼") ||
        ([p, qq].includes(v) && "발문의 수가 답") ||
        // 검토(HC10211 마감 32 · 34 · 35, 총괄 2): 경곗값 (q-p²)/(2p)가 정수가 아니면 «만나지 않는다»에 등호를 넣어
        // D/4≤0으로 풀어도 같은 답이 나온다. 그 실수가 다른 답에 이르는 조건만 쓴다.
        (extreme(p, ckD(p, qq), false) === v && "등호를 넣어도 같은 답")
      );
    },
    // 정답 자리의 씨앗 s는 단답형에서 쓰지 않는다. x를 -x로, k를 -k로 바꾸면 (p, q)가 (-p, q)가 되고 최댓값과 최솟값이
    // 맞바뀐다(검토 마감 총괄 1의 좌우 뒤집기). |p|와 q로 견준다.
    same: (p, qq) => [`cancel:${Math.abs(p)},${qq}`],
    count: 4,
  },
  make: (p: number, qq: number) => ({ ...ckItem(p, qq), wrong: undefined }),
  check([ps, qs], form) {
    const [p, qq] = [int(E(ps)), int(E(qs))];
    need(p > 0 === !form, "최댓값과 최솟값이 바뀌었습니다.");
    // 정수 k를 하나씩 넣어 판별식(4로 나눈 값)이 음수인지 본다.
    const ks = span(-300, 300).filter((k) => (k + p) ** 2 - (k * k + qq) < 0);
    need(ks.length > 0 && ks.length < 601, "끝값이 없음");
    const D = minus(E(`(k${ps})^2`), E(`k^2${qs}`));
    return res(n(form ? Math.min(...ks) : Math.max(...ks)), [
      eq("\\dfrac{D}{4}", D),
    ]);
  },
});

/* ── 심화상 · 단답형: x축에 접하는 k가 둘일 때 접점의 x좌표의 제곱의 합 ─────── */

/**
 * 검토(HC10211 후반 142~145, 총괄 6): 접점의 x좌표가 k이므로 k의 이차방정식에서 두 근의 제곱의 합을 구하는 것이
 * 전부다. 응용으로 옮긴다.
 */
const touchFamily = spec({
  key: "touch-points-of-parametric-family",
  format: "단답형",
  difficulty: "응용",
  title: "x축에 접하게 하는 k가 둘일 때 접점의 x좌표",
  ability: "reasoning",
  plan: "접할 조건을 k의 이차방정식으로 바꾸고, 접점의 x좌표가 k임을 찾아 두 경우를 근과 계수의 관계로 한꺼번에 계산한다.",
  why: "접하게 하는 k가 둘이어서 경우가 둘로 갈리고, 접점의 x좌표가 그 k 자체임을 알아야 두 경우를 묶을 수 있다.",
  concepts: [1, 3],
  pre: [DISCRIMINANT, VIETA],
  prompt:
    "이차함수 $y=x^2-2kx@$의 그래프가 $x$축에 접하도록 하는 실수 $k$에 대하여, 접점의 $x$좌표가 될 수 있는 모든 값의 제곱의 합을 구하시오.",
  args: [],
  more: {
    domain: "상수항 pk+q(p는 ±1~6, q는 ±1~12)",
    when: "k의 방정식 k²-pk-q=0이 서로 다른 두 실근을 가진다(p²+4q>0). 답 p²+2q가 0이 아니고 발문의 수와 다르다. p의 부호만 바꾼 것은 x를 -x로 바꾼 것이다.",
    branch: "k가 유리수 / 무리수",
    load: "답의 절댓값 80 이하",
    each: () =>
      spread(
        grid(nonzero(6), nonzero(12)),
        "touch-points-of-parametric-family",
      ),
    test: (p, qq) => {
      const v = p * p + 2 * qq;
      return (
        (p * p + 4 * qq <= 0 && "k가 서로 다른 두 실수가 아님") ||
        (v === 0 && "답이 0") ||
        ([p, qq].includes(v) && "발문의 수가 답") ||
        (Math.abs(v) > 80 && "값이 큼")
      );
    },
    same: (p, qq) => [`touch-family:${Math.abs(p)},${qq}`],
    count: 4,
  },
  make(p: number, qq: number) {
    const v = p * p + 2 * qq;
    return {
      branch: isSquare(p * p + 4 * qq) ? "k가 유리수" : "k가 무리수",
      slots: [`${kTerm(p)}${sgn(qq)}`],
      answer: `$${v}$`,
      steps: [
        `그래프가 $x$축에 접하려면 이차방정식 $x^2-2kx${kTerm(p)}${sgn(qq)}=0$이 중근을 가져야 한다. 판별식을 $D$라 하면 $\\dfrac{D}{4}=k^2${kTerm(-p)}${sgn(-qq)}=0$이다.`,
        `이 $k$의 방정식의 판별식은 $${wrap(p)}^2+4\\times ${wrap(qq)}=${p * p + 4 * qq}>0$이므로 알맞은 실수 $k$는 둘이고, 그 둘을 $k_1$, $k_2$라 하면 $k_1+k_2=${p}$, $k_1k_2=${-qq}$이다.`,
        `중근은 $x=k$이므로 접점의 $x$좌표는 $k$이고, $k_1\\ne k_2$이므로 접점의 $x$좌표가 될 수 있는 값은 $k_1$, $k_2$의 둘이다.`,
        `따라서 구하는 값은 $k_1^2+k_2^2=(k_1+k_2)^2-2k_1k_2=${wrap(p)}^2-2\\times ${wrap(-qq)}=${v}$이다.`,
      ],
    };
  },
  check([tail]) {
    // 상수항 pk+q의 글에서 p, q를 읽는다(+k, -k는 계수 1, -1).
    const m = /^([+-]\d*)k([+-]\d+)$/.exec(tail);
    need(!!m, "상수항의 꼴이 아님");
    const [, ps, qs] = m!;
    const P = ps.length === 1 ? Number(`${ps}1`) : Number(ps);
    const Q = int(E(qs));
    need(P * P + 4 * Q > 0, "k가 서로 다른 두 실수가 아님");
    const [z, w] = quadRoots(E(`x^2-(${P})x-(${Q})`));
    // 각 k에서 실제로 x축에 접하는지(판별식이 0인지) 본다.
    for (const k of [z, w])
      need(
        int(minus(mul(k, k), plus(mul(n(P), k), n(Q)))) === 0,
        "접하지 않음",
      );
    return res(plus(mul(z, z), mul(w, w)), [n(P * P + 4 * Q)]);
  },
});

/* ── 심화하 · 서술형: x²의 계수가 0일 수 있는 함수와 x축 ─────────────────── */

/** y=(k-p)x²-2kx+(k+v)에서 이차함수일 때 접하게 하는 k: D/4=(p-v)k+pv=0 */
const flatK = (p: number, v: number) => (p * v) / (v - p);
const leadVanish: HighSpec = spec({
  key: "one-point-when-leading-may-vanish",
  format: "서술형",
  difficulty: "심화하",
  title: "x²의 계수가 0일 수 있는 함수가 x축과 한 점에서 만날 조건",
  ability: "reasoning",
  plan: "x²의 계수가 0인 경우(일차함수)와 0이 아닌 경우(이차함수)로 나누어, 일차함수는 기울기로, 이차함수는 판별식으로 x축과 한 점에서만 만나는지 가린다.",
  why: "발문이 «이차함수»가 아니라 «함수»여서 x²의 계수가 0인 경우가 남고, 그 경우는 판별식으로 판단할 수 없다.",
  concepts: [1],
  pre: [DISCRIMINANT, X_CUT],
  prompt:
    "함수 $y=(k@)x^2-2kx+k@$의 그래프가 $x$축과 오직 한 점에서 만나도록 하는 모든 실수 $k$의 값을 구하고, 그 과정을 서술하시오.",
  args: [],
  more: {
    domain: "x²의 계수 k-p(p는 ±1~5), 상수항 k+v(v는 ±1~12)",
    when: "p≠v(그러면 판별식이 상수가 된다)이고, 이차함수일 때의 k=pv/(v-p)가 정수이며 p와 다르다(두 경우의 k가 서로 다르다).",
    branch: "이차함수일 때의 k가 더 큼 / 더 작음",
    load: "k의 절댓값 20 이하",
    each: () =>
      spread(
        grid(nonzero(5), nonzero(12)),
        "one-point-when-leading-may-vanish",
      ),
    test: (p, v) => {
      const k0 = flatK(p, v);
      return (
        (p === v && "판별식이 상수") ||
        (!Number.isInteger(k0) && "k가 정수 아님") ||
        (k0 === p && "두 경우의 k가 같음") ||
        (Math.abs(k0) > 20 && "값이 큼")
      );
    },
    // 검토(HC10211 마감 81=82 · 80=83, 총괄 1): k에 ck를 넣으면 (ck-p)x²-2ckx+ck+v=c{(k-p/c)x²-2kx+k+v/c}로 함수의 c배가
    // 된다. 그래서 (p, v)와 (p/c, v/c)는 같은 문항이다(답도 c배). p:v의 비를 약분하고 p를 양수로 둔 것으로 견준다.
    same: (p, v) => {
      const gcd = (x: number, y: number): number =>
        y ? gcd(y, x % y) : Math.abs(x);
      const g = gcd(p, v) * Math.sign(p);
      return [`lead-vanish:${p / g},${v / g}`];
    },
    audit: (p, v) => {
      const item = (leadVanish.make as (p: number, v: number) => HighCase)(
        p,
        v,
      );
      const [e1, e2] = item.steps
        .filter((l) => typeof l !== "string")
        .map((l) => (l as readonly string[])[3]);
      const k0 = flatK(p, v);
      // (k-p)(k+v)의 k의 계수 v-p의 부호를 바꾸면 D/4=(v-p)k+pv이고 k=-k0
      return slips(item, [p, k0], {
        [e1]: [k0],
        [e2]: -k0 === p ? [p] : [p, -k0],
      });
    },
    // 갈래가 둘이라 한 갈래 두 문항까지 — 넷.
    count: 4,
  },
  make(p: number, v: number) {
    const k0 = flatK(p, v);
    const ks = [p, k0].sort((x, y) => x - y);
    const answer = `$k=${ks[0]}$ 또는 $k=${ks[1]}$`;
    const lin = lineT(p - v, p * v, "k");
    return {
      branch:
        k0 > p ? "이차함수일 때의 k가 더 큼" : "이차함수일 때의 k가 더 작음",
      slots: [sgn(-p), sgn(v)],
      answer,
      steps: [
        `$x^2$의 계수 $k${sgn(-p)}$가 $0$인 경우와 $0$이 아닌 경우로 나누어 생각한다.`,
        [
          `(ⅰ) $k=${p}$이면 주어진 함수는 $y=${lineT(-2 * p, p + v)}$인 일차함수이다. 기울기가 $0$이 아니므로 그래프는 $x$축과 $x$좌표가 $${q(p + v, 2 * p)}$인 한 점에서만 만나고, $k=${p}$는 조건을 만족한다.`,
          `$x^2$의 계수가 $0$이 되는 $k=${p}$는 찾았으나 그때 $x$축과 한 점에서만 만나는지 밝히지 않았다.`,
          `$k=${p}$일 때 방정식 $${lineT(-2 * p, p + v)}=0$의 해가 하나뿐임을 보여도 된다.`,
          "$x^2$의 계수가 $0$이 되는 경우를 빠뜨리고 판별식만 생각했다.",
        ],
        [
          `(ⅱ) $k\\ne ${p}$이면 이차함수이고, 이차방정식 $(k${sgn(-p)})x^2-2kx+k${sgn(v)}=0$의 판별식을 $D$라 하면 $\\dfrac{D}{4}=(-k)^2-(k${sgn(-p)})(k${sgn(v)})=${lin}$이다. 그래프가 $x$축과 한 점에서만 만나려면 $\\dfrac{D}{4}=0$이어야 하므로 $k=${k0}$이고, 이 값은 $${p}$가 아니므로 이 경우에 맞는다.`,
          "판별식이 $0$이어야 함은 썼으나 $k$의 값을 잘못 구했다.",
          `판별식 $D$를 $4$로 나누지 않고 $D=4k^2-4(k${sgn(-p)})(k${sgn(v)})$로 계산해도 된다.`,
          `$(k${sgn(-p)})(k${sgn(v)})$을 전개할 때 $k$의 계수의 부호를 잘못 썼다.`,
        ],
        `확인하면 $k=${k0}$일 때 $y=${quadT([k0 - p, -2 * k0, k0 + v])}$이고, 방정식 $${quadT([k0 - p, -2 * k0, k0 + v])}=0$은 중근 $x=${q(k0, k0 - p)}$를 가지므로 그래프는 $x$축에 접한다.`,
        `따라서 구하는 실수 $k$의 값은 ${answer}이다.`,
      ],
    };
  },
  check([ps, vs]) {
    const [p, v] = [-int(E(String(ps))), int(E(String(vs)))];
    const D = minus(E("k^2"), mul(E(`k${ps}`), E(`k${vs}`)));
    const [c0, c1] = [
      int(put(D, "k", 0)),
      int(minus(put(D, "k", 1), put(D, "k", 0))),
    ];
    need(c1 !== 0, "판별식이 상수");
    const k0 = -c0 / c1;
    need(
      Number.isInteger(k0) && k0 !== p,
      "이차함수일 때의 k가 정수가 아니거나 p와 같음",
    );
    // k=p일 때 일차함수의 기울기 -2p가 0이 아니어야 한다.
    need(p !== 0, "k=p일 때 상수함수");
    const ks = [p, k0].sort((x, y) => x - y);
    return res(
      `$k=${ks[0]}$ 또는 $k=${ks[1]}$`,
      [n(p + v, 2 * p)],
      [eq("\\dfrac{D}{4}", D), n(k0)],
    );
  },
});

/* ── 심화하 · 단답형: 직선과 만나는 점의 개수를 차례로 더한 값 ─────────────── */

/** k=1~L에서 x²+bx+c와 y=mx+k가 만나는 점의 개수의 합. T4=4c-(b-m)², 판별식 D=4k-T4 */
function meetCounts(b: number, c: number, m: number, L: number) {
  const T4 = 4 * c - (b - m) ** 2;
  const ks = span(1, L);
  const zero = ks.filter((k) => 4 * k < T4).length;
  const one = ks.filter((k) => 4 * k === T4).length;
  const two = ks.filter((k) => 4 * k > T4).length;
  return { T4, zero, one, two, sum: 2 * two + one };
}
const meetCount = spec({
  key: "sum-of-meeting-counts",
  format: "단답형",
  difficulty: "심화하",
  title: "직선과 만나는 점의 개수를 차례로 더한 값",
  ability: "reasoning",
  plan: "직선과의 교점의 x좌표가 이차방정식의 실근임을 이용하여 판별식을 k의 일차식으로 나타내고, 판별식의 부호에 따라 만나는 점의 개수를 0, 1, 2의 세 경우로 나누어 센다.",
  why: "k마다 판별식의 부호가 달라 세 경우로 나뉘고, 판별식이 0이 되는 k에서는 점이 하나뿐임을 따로 세어야 한다.",
  concepts: [1],
  pre: [DISCRIMINANT, INEQUALITY],
  prompt:
    "실수 $k$에 대하여 이차함수 $y=@$의 그래프와 직선 $y=@+k$가 만나는 서로 다른 점의 개수를 $N(k)$라 할 때, $N(1)+N(2)+N(3)+\\cdots+N(@)$의 값을 구하시오.",
  args: [],
  more: {
    domain:
      "이차함수 x²+bx+c(b는 -6~6, c는 -4~15), 직선의 기울기 m은 ±1~4, 더하는 끝 L은 6~10",
    when: "판별식이 0이 되는 k=(4c-(b-m)²)/4가 정수이면 2 이상 L-1 이하(세 경우가 모두 나온다), 정수가 아니면 그 정수 부분이 1 이상 L-2 이하(두 경우가 모두 나온다)이다.",
    branch: "접하는 k가 있음 / 없음",
    load: "답의 절댓값 20 이하",
    each: () =>
      spread(
        grid(span(-6, 6), span(-4, 15), nonzero(4), span(6, 10)),
        "sum-of-meeting-counts",
      ),
    test: (b, c, m, L) => {
      const { T4, zero, one, two } = meetCounts(b, c, m, L);
      return (
        (T4 % 4 === 0
          ? (T4 / 4 < 2 || T4 / 4 > L - 1) && "접하는 k가 범위 끝"
          : (Math.floor(T4 / 4) < 1 || Math.floor(T4 / 4) > L - 2) &&
            "한 경우만 나옴") ||
        ((zero === 0 || two === 0) && "한 경우만 나옴") ||
        (one > 1 && "접하는 k가 둘")
      );
    },
    // 답은 4c-(b-m)²과 L로만 정해진다(x를 -x로 바꾸면 b, m의 부호만 바뀐다).
    same: (b, c, m, L) => [`meet-count:${4 * c - (b - m) ** 2},${L}`],
    // 검토(HC10211 마감 77 · 79, 총괄 2): 접하는 k가 정수가 아니면 접할 때를 2개나 0개로 세어도 같은 답이 나온다. 그런
    // 문항(«N(k)=1인 정수가 없다»를 묻는 것)은 하나만 두고, 나머지는 접하는 k가 정수인 것으로 고른다(원장님 결정 — 넷 가운데
    // 있음 3 · 없음 1).
    caps: { "접하는 k가 있음": 3, "접하는 k가 없음": 1 },
    audit: (b, c, m, L) => {
      // 접하는 경우를 빠뜨린 셈(D>0만 2개)과 등호를 바꾼 셈(D≥0이면 2개)을 k마다 다시 세어 정답과 견준다.
      const { T4, one, sum } = meetCounts(b, c, m, L);
      const recount = (two: (D: number) => boolean) =>
        span(1, L).reduce((s, k) => s + (two(4 * k - T4) ? 2 : 0), 0);
      const slipped = [recount((D) => D > 0), recount((D) => D >= 0)];
      return one === 1 && slipped.includes(sum) && "실수한 셈이 정답과 같음";
    },
    count: 4,
  },
  make(b: number, c: number, m: number, L: number) {
    const { T4, zero, one, two, sum } = meetCounts(b, c, m, L);
    const d = b - m;
    const t = q(T4, 4);
    const xTerm = d === 0 ? "" : `${lead(d)}x`;
    const last = zero + one;
    return {
      branch: one ? "접하는 k가 있음" : "접하는 k가 없음",
      slots: [quadT([1, b, c]), lineT(m, 0), L],
      answer: `$${sum}$`,
      steps: [
        `그래프와 직선이 만나는 점의 $x$좌표는 $${quadT([1, b, c])}=${lineT(m, 0)}+k$, 곧 $x^2${xTerm}${sgn(c)}-k=0$의 실근이다. 이 방정식의 판별식을 $D$라 하면 $D=${d ? `${wrap(d)}^2` : ""}-4(${lineT(-1, c, "k")})=${lineT(4, -T4, "k")}$이다.`,
        `$D>0$, 곧 $k>${t}$이면 $N(k)=2$이고, $D=0$, 곧 $k=${t}$이면 $N(k)=1$이며, $D<0$, 곧 $k<${t}$이면 $N(k)=0$이다.`,
        one
          ? `따라서 ${run(1, zero, 0)}이고, $N(${zero + 1})=1$이며, ${run(last + 1, L, 2)}이다.`
          : `$${t}$는 정수가 아니므로 $N(k)=1$인 정수 $k$는 없다. 따라서 ${run(1, zero, 0)}이고, ${run(zero + 1, L, 2)}이다.`,
        `구하는 값은 $2\\times ${two}${one ? "+1" : ""}=${sum}$이다.`,
      ],
    };
  },
  check([f, l, L]) {
    const last = int(E(String(L)));
    const g = minus(E(f), E(l));
    // k를 하나씩 넣어 판별식의 부호로 만나는 점을 센다.
    const D = (k: number) => {
      const h = minus(g, n(k));
      const [c0, c1, c2] = [put(h, "x", 0), put(h, "x", 1), put(h, "x", -1)];
      const A = int(minus(plus(c1, c2), plus(c0, c0))) / 2;
      const B = int(minus(c1, c2)) / 2;
      const C = int(c0);
      need(A === 1, "이차항의 계수가 1이 아님");
      return B * B - 4 * A * C;
    };
    const counts = span(1, last).map((k) => Math.sign(D(k)) + 1);
    const D0 = D(0);
    return res(n(counts.reduce((s, v) => s + v, 0)), [
      eq("D", plus(E("4k"), n(D0))),
    ]);
  },
});

/* ── 심화하 · 객관식: 두 직선과의 교점에서 공통인 x좌표 ─────────────────── */

const SH = {
  sumAll:
    "$\\alpha+\\beta$와 $\\alpha+\\gamma$를 더한 값을 $\\beta+\\gamma$로 보았다.",
  sign: "근과 계수의 관계에서 두 근의 합의 부호를 반대로 썼다.",
  zero: "공통인 점을 $x$축 위의 점으로 보아 $\\alpha^2+a\\alpha+b=0$으로 놓았다.",
  onlyA: "$a+b$ 대신 $a$만 답했다.",
  onlyB: "$a+b$ 대신 $b$만 답했다.",
};
/** 공통인 x좌표 al, 그 점의 y좌표 y0, 두 기울기 m1<m2, 계수 a → β+γ=G */
function shGiven(al: number, m1: number, m2: number, y0: number, a: number) {
  const G = m1 + m2 - 2 * a - 2 * al;
  const b = y0 - al * al - a * al;
  return { G, b, n1: y0 - m1 * al, n2: y0 - m2 * al };
}
/** β+γ에서 a를 구한 식(잘못에 따라 다르게)과 f(α)의 값으로 정한 a+b */
const shAnswer = (al: number, y0: number, a: number, at = y0) =>
  a + (at - al * al - a * al);
function shItem(
  al: number,
  m1: number,
  m2: number,
  y0: number,
  a: number,
): HighCase {
  const { G, b, n1, n2 } = shGiven(al, m1, m2, y0, a);
  const ans = a + b;
  const cst = (nn: number) => (nn ? sgn(-nn) : "");
  return {
    branch: al > 0 ? "공통인 x좌표가 양수" : "공통인 x좌표가 음수",
    slots: [lineT(m1, n1), lineT(m2, n2), G],
    answer: `$${ans}$`,
    steps: [
      `그래프가 두 직선과 모두 $x=\\alpha$에서 만나므로 그 점은 두 직선이 만나는 점이다. $${lineT(m1, n1)}=${lineT(m2, n2)}$을 풀면 $x=${al}$이므로 $\\alpha=${al}$이고, 그 점의 $y$좌표는 $${y0}$이다.`,
      `$\\alpha$, $\\beta$는 $x^2+(a${sgn(-m1)})x+b${cst(n1)}=0$의 두 근이므로 $\\alpha+\\beta=${m1}-a$이고, $\\alpha$, $\\gamma$는 $x^2+(a${sgn(-m2)})x+b${cst(n2)}=0$의 두 근이므로 $\\alpha+\\gamma=${m2}-a$이다.`,
      `두 식을 더하면 $2\\alpha+(\\beta+\\gamma)=${m1 + m2}-2a$이고, $\\alpha=${al}$, $\\beta+\\gamma=${G}$이므로 $${2 * al}${sgn(G)}=${m1 + m2}-2a$, 곧 $a=${a}$이다.`,
      `점 $(${al}, ${y0})$이 그래프 위에 있으므로 $${al * al}${sgn(a * al)}+b=${y0}$에서 $b=${b}$이다.`,
      `따라서 $a+b=${a}${sgn(b)}=${ans}$이다.`,
    ],
    wrong: distinctQ(`$${ans}$`, [
      [String(shAnswer(al, y0, a + al)), SH.sumAll],
      [String(shAnswer(al, y0, m1 + m2 - a)), SH.sign],
      [String(shAnswer(al, y0, a, 0)), SH.zero],
      [String(a), SH.onlyA],
      [String(b), SH.onlyB],
    ]),
  };
}
const sharedX = spec({
  key: "shared-x-with-two-lines",
  format: "객관식",
  difficulty: "심화하",
  title: "두 직선과의 교점에서 공통인 x좌표",
  ability: "reasoning",
  plan: "두 직선과의 교점의 x좌표가 각각 이차방정식의 두 근임을 쓰고, 공통인 근에서는 두 직선의 식의 값이 같아 그 점이 두 직선의 교점임을 이용한다.",
  why: "공통인 x좌표가 두 직선의 교점이라는 해석과, 두 방정식에 근과 계수의 관계를 쓰는 것을 함께 해야 a가 정해진다.",
  concepts: [2],
  pre: [VIETA, LINE_CROSS],
  prompt:
    "이차함수 $y=x^2+ax+b$의 그래프와 직선 $y=@$이 만나는 두 점의 $x$좌표가 $\\alpha$, $\\beta$이고, 이 그래프와 직선 $y=@$이 만나는 두 점의 $x$좌표가 $\\alpha$, $\\gamma$이다. $\\beta+\\gamma=@$일 때, 두 상수 $a$, $b$에 대하여 $a+b$의 값은?",
  args: [],
  more: {
    domain:
      "공통인 x좌표 α는 ±1~3, 그 점의 y좌표 y0은 -4~4, 두 기울기 m1<m2는 ±1~3, 계수 a는 -6~6",
    when: "β=m1-a-α와 γ=m2-a-α가 α와 다르다(직선마다 서로 다른 두 점에서 만난다). 실제 잘못으로 센 오답이 넷 이상이다. x를 x+s로 옮긴 것, y를 옮긴 것, x를 -x로 바꾼 것은 같은 문항이다.",
    branch: "공통인 x좌표가 양수 / 음수",
    load: "답의 절댓값 40 이하",
    each: () =>
      spread(
        grid(
          nonzero(3),
          nonzero(3),
          nonzero(3),
          span(-4, 4),
          span(-6, 6),
        ).filter(([, m1, m2]) => m1 < m2),
        "shared-x-with-two-lines",
      ),
    test: (al, m1, m2, y0, a) => {
      const { G, b } = shGiven(al, m1, m2, y0, a);
      const ans = a + b;
      return (
        ((m1 - a - al === al || m2 - a - al === al) && "직선과 접함") ||
        ((G === 0 || b === 0) && "0을 더하는 식") ||
        (Math.abs(ans) > 40 && "값이 큼") ||
        ([G, al, y0].includes(ans) && "발문의 수가 답") ||
        (!placed(shItem(al, m1, m2, y0, a), [al, m1, m2, y0, a]) &&
          "보기를 놓을 수 없음")
      );
    },
    same: (al, m1, m2, _y0, a) => {
      const s = m1 + m2 - 2 * a - 4 * al;
      return [`shared:${canon2([m1, m2, s], [-m2, -m1, -s])}`];
    },
    audit: (al, m1, m2, y0, a) => {
      // 잘못마다 β+γ의 식을 다시 세워 a를 풀고, f(α)의 값으로 b를 정한다.
      const { G, b } = shGiven(al, m1, m2, y0, a);
      const aSum = (m1 + m2 - G) / 2; // (α+β)+(α+γ)=G
      const aSign = (G + m1 + m2 + 2 * al) / 2; // α+β=a-m1, α+γ=a-m2
      const bOf = (A: number, at: number) => at - al * al - A * al;
      return mismatch(placed(shItem(al, m1, m2, y0, a), [al, m1, m2, y0, a])!, {
        [SH.sumAll]: aSum + bOf(aSum, y0),
        [SH.sign]: aSign + bOf(aSign, y0),
        [SH.zero]: a + bOf(a, 0),
        [SH.onlyA]: a,
        [SH.onlyB]: b,
      });
    },
    count: 4,
  },
  make: (al: number, m1: number, m2: number, y0: number, a: number) =>
    placed(shItem(al, m1, m2, y0, a), [al, m1, m2, y0, a]) ??
    shItem(al, m1, m2, y0, a),
  check([l1, l2, gs]) {
    const [g, h] = [E(l1), E(l2)];
    const coef = (L: Sum) => [
      int(minus(put(L, "x", 1), put(L, "x", 0))),
      int(put(L, "x", 0)),
    ];
    const [[m1, n1], [m2, n2]] = [coef(g), coef(h)];
    need(m1 !== m2, "두 직선이 평행");
    const al = (n2 - n1) / (m1 - m2);
    const y0 = m1 * al + n1;
    const G = int(E(String(gs)));
    const a = (m1 + m2 - 2 * al - G) / 2;
    const b = y0 - al * al - a * al;
    // 실제로 두 방정식을 풀어 공통인 근과 다른 두 근의 합을 견준다.
    const f = E(`x^2+(${a})x+(${b})`);
    const r1 = quadRoots(minus(f, g));
    const r2 = quadRoots(minus(f, h));
    const other = (r: readonly Sum[]) => {
      const i = r.findIndex((z) => isNil(minus(z, n(al))));
      need(i >= 0, "공통인 근이 아님");
      return r[1 - i];
    };
    need(int(plus(other(r1), other(r2))) === G, "β+γ가 맞지 않음");
    return res(n(a + b), [n(al)], [eq("a", a)], [eq("b", b)]);
  },
});

/* ── 심화하 · 객관식: 직선과 x축 위의 점에서 접하는 그래프 ──────────────────── */

const XT = {
  touch: "접점의 $x$좌표를 그대로 답했다.",
  lead: "이차항의 계수를 빼고 두 식의 차를 $(x-t)^2$ 꼴로 놓았다.",
  inner: (t: number) =>
    `중근을 $${-t}$로 보아 완전제곱식의 괄호 안 부호를 반대로 썼다.`,
  sign: "근과 계수의 관계에서 두 근의 합의 부호를 반대로 썼다.",
  whole: "두 근의 합을 다른 근으로 답했다.",
};
/** 이차항의 계수 p, 직선의 기울기 m, 접점의 x좌표 t → 그래프 p x²+(m-2pt)x+(pt²-mt), 다른 근 t-m/p */
const xtTri = (
  p: number,
  m: number,
  t: number,
): readonly [number, number, number] => [p, m - 2 * p * t, p * t * t - m * t];
/** 두 식의 차를 lead·(x-at)²으로 놓고 근과 계수의 관계로 구한 다른 근 */
const xtOther = (
  p: number,
  m: number,
  t: number,
  lead = p,
  at = t,
  sumSign = 1,
) => {
  // lead(x-at)²+mx-mt = lead x² + (m-2·lead·at)x + …, 두 근의 합 -(m-2·lead·at)/lead
  const S = (-(m - 2 * lead * at) / lead) * sumSign;
  return S - t;
};
function xtItem(p: number, m: number, t: number): HighCase {
  const [, B, C] = xtTri(p, m, t);
  const ans = t - m / p;
  const S = 2 * t - m / p;
  return {
    branch: p > 0 ? "아래로 볼록" : "위로 볼록",
    slots: [cf(p), lineT(m, -m * t)],
    answer: `$${ans}$`,
    steps: [
      `직선 $y=${lineT(m, -m * t)}$이 $x$축과 만나는 점의 $x$좌표는 $${t}$이므로, 그래프와 직선이 접하는 점은 $(${t}, 0)$이다.`,
      `방정식 $${cf(p)}x^2+ax+b=${lineT(m, -m * t)}$은 중근 $${t}$를 가지므로 $${cf(p)}x^2+ax+b-(${lineT(m, -m * t)})=${factorT(p, t, t)}$이다.`,
      `따라서 $${cf(p)}x^2+ax+b=${join(factorT(p, t, t), lineT(m, -m * t))}=${quadT([p, B, C])}$이다.`,
      `점 $(${t}, 0)$이 그래프 위에 있으므로 방정식 $${quadT([p, B, C])}=0$의 한 근은 $${t}$이고, 두 근의 합은 $${S}$이다.`,
      `따라서 다른 근은 $${S}${sgn(-t)}=${ans}$이므로, 구하는 $x$좌표는 $${ans}$이다.`,
    ],
    wrong: distinctQ(`$${ans}$`, [
      [String(t), XT.touch],
      [String(xtOther(p, m, t, 1)), XT.lead],
      [String(xtOther(p, m, t, p, -t)), XT.inner(t)],
      [String(xtOther(p, m, t, p, t, -1)), XT.sign],
      [String(S), XT.whole],
    ]),
  };
}
const touchOnAxis = spec({
  key: "touching-line-on-x-axis",
  format: "객관식",
  difficulty: "심화하",
  title: "직선과 x축 위의 점에서 접하는 그래프",
  ability: "reasoning",
  plan: "접점이 x축 위에 있으므로 직선의 x절편이 접점이고, 두 식의 차가 그 점에서 중근을 갖는 완전제곱식임을 써서 이차함수를 정한 뒤 다른 x절편을 구한다.",
  why: "«x축 위의 점»이라는 조건으로 접점을 먼저 찾고, «접한다»는 조건으로 두 식의 차를 완전제곱식으로 놓는 두 해석을 함께 해야 한다.",
  concepts: [1, 2],
  pre: [DOUBLE, VIETA, X_CUT],
  prompt:
    "이차함수 $y=@x^2+ax+b$의 그래프가 직선 $y=@$과 $x$축 위의 한 점에서 접한다. 이 그래프가 $x$축과 만나는 점 가운데 접점이 아닌 점의 $x$좌표는? (단, $a$, $b$는 상수이다.)",
  args: [],
  more: {
    domain:
      "이차항의 계수 p는 ±1~3, 직선의 기울기 m은 ±1~6(p의 배수), 접점의 x좌표 t는 ±1~4",
    when: "답 t-m/p가 0이 아니다. 실제 잘못으로 센 오답이 넷 이상이다. x를 옮긴 것, x를 -x로 바꾼 것, 두 식에 같은 수를 곱한 것은 같은 문항이다(m/p의 크기가 같으면 같은 문항).",
    branch: "아래로 볼록 / 위로 볼록",
    load: "답의 절댓값 12 이하",
    each: () =>
      spread(
        grid([1, -1, 2, -2, 3, -3], nonzero(6), nonzero(4)).filter(
          ([p, m]) => m % p === 0,
        ),
        "touching-line-on-x-axis",
      ),
    test: (p, m, t) => {
      const ans = t - m / p;
      return (
        (ans === 0 && "답이 0") ||
        ([p, m, -m * t].includes(ans) && "발문의 수가 답") ||
        (!placed(xtItem(p, m, t), [p, m, t]) && "보기를 놓을 수 없음")
      );
    },
    same: (p, m) => [`xtouch:${Math.abs(m / p)}`],
    audit: (p, m, t) => {
      // 잘못마다 두 식의 차를 그 꼴로 놓아 이차식을 다시 전개하고, 두 근의 합에서 다른 근을 구한다.
      const other = (lead: number, at: number, sumSign = 1) => {
        const b = m - 2 * lead * at; // lead(x-at)²+mx-mt의 x 계수
        return (-b / lead) * sumSign - t;
      };
      return mismatch(placed(xtItem(p, m, t), [p, m, t])!, {
        [XT.touch]: t,
        [XT.lead]: other(1, t),
        [XT.inner(t)]: other(p, -t),
        [XT.sign]: other(p, t, -1),
        [XT.whole]: other(p, t) + t,
      });
    },
    count: 4,
  },
  make: (p: number, m: number, t: number) =>
    placed(xtItem(p, m, t), [p, m, t]) ?? xtItem(p, m, t),
  check([ps, ls]) {
    const p = ps === "" ? 1 : ps === "-" ? -1 : int(E(String(ps)));
    const L = E(ls);
    const m = int(minus(put(L, "x", 1), put(L, "x", 0)));
    const nn = int(put(L, "x", 0));
    need(m !== 0 && (-nn / m) % 1 === 0, "x절편이 정수가 아님");
    const t = -nn / m;
    // a를 정수에서 찾는다: f(t)=0과 (a-m)²-4p(b-n)=0을 함께 만족하는 것
    const as = span(-60, 60).filter((a) => {
      const b = -p * t * t - a * t;
      return (a - m) ** 2 - 4 * p * (b - nn) === 0;
    });
    need(as.length === 1, "a가 하나로 정해지지 않음");
    const a = as[0];
    const b = -p * t * t - a * t;
    const [z, w] = quadRoots(E(`${p}x^2+(${a})x+(${b})`));
    const other = isNil(minus(z, n(t))) ? w : z;
    return res(other, [n(t)]);
  },
});

export const x11Extra: readonly HighSpec[] = [
  tangentPoint,
  interSquares,
  cancelSquare,
  touchFamily,
  leadVanish,
  meetCount,
  sharedX,
  touchOnAxis,
];
