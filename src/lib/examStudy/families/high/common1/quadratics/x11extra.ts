/**
 * HC10211 이차방정식과 이차함수의 관계 — 확장 판의 새 구조(공통수학1 3만 문항 계획 3절).
 *
 * 공개한 `q11.ts`의 유형과 판단이 다른 구조만 둔다. 늘린 객관식의 오답은 모두 실제 잘못이고, 설명대로 다시 계산한
 * 값과 보기를 견준다(`audit`). 이차부등식은 쓰지 않는다(뒤 차시) — 부등식은 k의 일차부등식만 나온다.
 */
import { E, eq, int, isNil, minus, n, need, plus, res } from "../../check";
import { sgn, wrap } from "../../mp";
import { spec, type HighCase, type HighSpec } from "../../spec";
import { isReal, mul, quadRoots } from "../equations/check";
import { grid, nonzero, span, spread } from "../grid";
import { aimQ, distinctQ, isqrt, mismatch, q } from "../roots/xhkit";
import { lead, quadT } from "./kit";

const DISCRIMINANT = "h1-02-08-c1";
const VIETA = "h1-02-09-c1";
const X_CUT = "m3-04-02-c4";
const INEQUALITY = "m2-02-02-c3";
const DOUBLE = "m3-03-01-c8";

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
const cancelSquare = spec({
  key: "integer-k-when-square-cancels",
  format: "객관식",
  difficulty: "심화중",
  title: "k²이 없어지는 판별식으로 정하는 정수 k의 끝값",
  ability: "reasoning",
  plan: "판별식을 4로 나눈 값에서 k²이 없어짐을 확인해 k의 일차부등식을 세우고, 나누는 수의 부호에 따라 부등호의 방향을 정한다.",
  why: "판별식이 k의 이차식처럼 보이지만 실제로는 일차식이고, 나누는 수의 부호가 최댓값과 최솟값 가운데 무엇을 묻는지를 정한다.",
  concepts: [1],
  pre: [DISCRIMINANT, INEQUALITY],
  prompt: [
    "이차함수 $y=x^2-2(k@)x+k^2@$의 그래프가 $x$축과 만나지 않도록 하는 정수 $k$의 최댓값은?",
    "이차함수 $y=x^2-2(k@)x+k^2@$의 그래프가 $x$축과 만나지 않도록 하는 정수 $k$의 최솟값은?",
  ],
  args: [],
  more: {
    domain:
      "괄호 안의 수 p는 ±1~4, 상수항 q는 ±1~15, 정답 자리의 씨앗 s는 0~4(발문에 나오지 않는다 — 같은 p, q는 한 문항)",
    when: "p²≠q이다(그러면 판별식이 k에만 비례한다). 실제 잘못으로 센 오답이 넷 이상이다.",
    branch: "정수 k의 최댓값 / 최솟값",
    load: "답의 절댓값 20 이하",
    each: () =>
      spread(
        grid(nonzero(4), nonzero(15), span(0, 4)),
        "integer-k-when-square-cancels",
      ),
    test: (p, qq, s) => {
      const v = extreme(p, ckD(p, qq));
      return (
        (p * p === qq && "상수항이 0") ||
        (Math.abs(v) > 20 && "값이 큼") ||
        ([p, qq].includes(v) && "발문의 수가 답") ||
        (!placed(ckItem(p, qq), [p, qq, s]) && "보기를 놓을 수 없음")
      );
    },
    same: (p, qq) => [`cancel:${p},${qq}`],
    audit: (p, qq, s) => {
      // 잘못대로 세운 판별식에서 정수 k를 하나씩 넣어 끝값을 다시 찾는다.
      const v = extreme(p, ckD(p, qq));
      return mismatch(placed(ckItem(p, qq), [p, qq, s])!, {
        [CK.incl]: extreme(p, (k) => (k + p) ** 2 - (k * k + qq), false),
        [CK.qSign]: extreme(p, (k) => (k + p) ** 2 - (k * k - qq)),
        [CK.noP2(p)]: extreme(p, (k) => (k + p) ** 2 - p * p - (k * k + qq)),
        [CK.noTwo(p)]: extreme(p, (k) => (k + p) ** 2 - p * k - (k * k + qq)),
        [CK.edge]: p > 0 ? v + 1 : v - 1,
        // 상수항 p²-q를 옮기며 부호를 그대로 두면 2pk<p²-q, 2p 대신 p로 나누면 k의 계수가 p인 부등식이다.
        [CK.move]: extreme(
          p,
          (k) => 2 * p * k - ((k + p) ** 2 - (k * k + qq) - 2 * p * k),
        ),
        [CK.half(p)]: extreme(
          p,
          (k) => p * k + ((k + p) ** 2 - (k * k + qq) - 2 * p * k),
        ),
      });
    },
    count: 4,
  },
  make: (p: number, qq: number, s: number) =>
    placed(ckItem(p, qq), [p, qq, s]) ?? ckItem(p, qq),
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

const touchFamily = spec({
  key: "touch-points-of-parametric-family",
  format: "단답형",
  difficulty: "심화상",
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

export const x11Extra: readonly HighSpec[] = [
  tangentPoint,
  interSquares,
  cancelSquare,
  touchFamily,
];
