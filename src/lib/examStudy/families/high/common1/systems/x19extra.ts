/**
 * HC10219 미지수가 2개인 연립이차방정식(1) — 확장 판의 새 구조.
 *
 * 공개한 유형과 판단이 다른 것만 둔다(후보와 버린 까닭은 보고서 `high-common1-expand-o-20261224.md`).
 * - 비례식으로 주어진 일차 관계(x=pt, y=qt로 놓기)
 * - 계수가 1이 아닌 일차식을 대입할 때 분모를 정리하기
 * - 자리의 숫자라는 조건으로 근 버리기(음수 · 십의 자리 0)
 * - 둘레에 낸 길의 넓이로 식 세우기
 * - 두 해의 x의 차와 y의 차의 제곱의 합(일차식의 기울기로 y의 차를 x의 차로)
 * - 두 해의 x의 값의 비로 정하는 상수(두 근이 모두 0이 되는 값을 버림)
 * - 원점을 지나는 일차식과 해의 x와 y의 곱으로 정하는 기울기(α²이 음수가 되는 값을 버림)
 *
 * 원과 직선이라는 말, 거리라는 말, 이차부등식, 합과 곱의 대칭 꼴, 인수분해되는 이차식 하나로 푸는 것(HC10220),
 * 분수식(공통수학2의 유리식)은 쓰지 않는다.
 */
import { E, coef, eq, minus, n, need, plus, put, res, times } from "../../check";
import { seat } from "../../more";
import { spec, type HighSpec } from "../../spec";
import { grid, nonzero, span, spread } from "../grid";
import { isReal, quadRoots } from "../equations/check";
import { disc, pairsText, reduced, side, size, tex } from "./check";
import {
  SYSTEM,
  asFrac,
  cases,
  discV,
  either,
  factorT,
  ft,
  intoY,
  lineEq,
  linT,
  putX,
  putY,
  quadIn,
  rootsOf,
  rootsT,
  settle,
  slips,
  times1,
  wrapT,
  xy,
  yEq,
} from "./kit";
import { DISC, DISC_PARAMETER, FACTOR, SUBST, VIETA, VIETA_VALUES, realPairs, split, thenOther } from "./s19a";
import { sumProduct } from "./s19c";
import { steady, systemKey } from "./xkit";

type N = number;
const gcd = (a: N, b: N): N => (b ? gcd(b, a % b) : Math.abs(a));
const pick = <T>(list: readonly T[], salt: string, cap = 3000): T[] => spread(list, salt).slice(0, cap);
const roots2 = (cs: readonly N[]) => {
  try {
    return rootsOf(cs).map(([u, v]) => u / v);
  } catch {
    return [];
  }
};
const square = (v: N) => v >= 0 && Number.isInteger(Math.sqrt(v));
/** 분모가 5 이하인 유리수 */
const small = (v: N) => [1, 2, 3, 4, 5].some((d) => Math.abs(v * d - Math.round(v * d)) < 1e-9);
/** 같은 문자의 항을 이어 쓴 글(계수가 0인 것은 뺀다). `4t^2-6t^2+18t^2` */
const terms = (cs: readonly N[], body: string) =>
  cs
    .filter((c) => c !== 0)
    .map((c, i) => `${c < 0 ? "-" : i ? "+" : ""}${Math.abs(c) === 1 ? "" : Math.abs(c)}${body}`)
    .join("");
/** 열쇠를 구하다 던지면 «!»로 시작하는 열쇠(고르지 않는다) */
const keys =
  <A extends N[]>(f: (...a: A) => string[]) =>
  (...a: A) => {
    try {
      return f(...a);
    } catch (err) {
      return [`!${(err as Error).message}`];
    }
  };

/* ── 기본 단답형: 비례식과 이차방정식 ── */
const valuesFromRatio = spec({
  key: "values-from-ratio-and-quadratic",
  format: "단답형",
  difficulty: "기본",
  title: "비로 주어진 관계와 이차방정식에서 구하는 x+y의 값",
  ability: "calculation",
  plan: "x:y의 비를 x=pt, y=qt로 놓아 이차방정식에 넣고, t의 두 값마다 x+y를 구한다.",
  why: "비례식을 문자 하나로 나타내어 넣으면 t^2의 값이 정해지고, t의 두 값에서 x+y가 둘 나온다.",
  concepts: [1],
  pre: [SUBST],
  // 검토 12-24(21~24): «(단, x, y는 실수이다.)»는 t²이 양수라 버리는 해가 없어 쓰이지 않는 단서였다.
  prompt: "$x:y=@:@$이고 $@=@$일 때, $x+y$의 값을 모두 구하시오.",
  args: [],
  more: {
    domain: "x:y=p:q의 p, q는 1~5(서로소, 다름), 이차식 ax²+bxy+cy²의 a는 1, 2, -1, b는 -3~3, c는 -2~2, t는 1~4",
    when: "x²의 계수에 넣은 값 ap²+bpq+cq²이 0이 아니다. 우변의 절댓값 150 이하.",
    branch: "이차식에 xy의 항이 있음 / 없음",
    load: "우변의 절댓값 150 이하",
    each: () =>
      pick(
        grid(span(1, 5), span(1, 5), [1, 2, -1], span(-3, 3), span(-2, 2), span(1, 4)).filter(
          ([p, q]) => p !== q && gcd(p, q) === 1,
        ),
        "values-from-ratio",
      ),
    test: (p, q, a, b, c, t) => {
      const K = a * p * p + b * p * q + c * q * q;
      return (K === 0 && "t²의 계수가 0") || (Math.abs(K * t * t) > 150 && "우변이 큼") || (c === 0 && b === 0 && "x²뿐");
    },
    same: keys((p: N, q: N, a: N, b: N, c: N, t: N) => [
      systemKey([lineEq(q, -p, 0), `${xy([a, b, c, 0, 0, 0])}=${(a * p * p + b * p * q + c * q * q) * t * t}`]),
    ]),
    count: 4,
  },
  make(p: N, q: N, a: N, b: N, c: N, t: N) {
    const K = a * p * p + b * p * q + c * q * q;
    const r = K * t * t;
    const s = (p + q) * t;
    const parts = [a * p * p, b * p * q, c * q * q];
    const tT = (v: N) => times1(v, "t");
    return {
      branch: b ? "이차식에 xy의 항이 있음" : "이차식에 xy의 항이 없음",
      slots: [p, q, xy([a, b, c, 0, 0, 0]), r],
      answer: `$${s}$, $${-s}$`,
      steps: [
        `$x:y=${p}:${q}$이므로 $x=${tT(p)}$, $y=${tT(q)}$($t\\ne 0$)로 놓을 수 있다.`,
        `이것을 $${xy([a, b, c, 0, 0, 0])}=${r}$에 넣으면 $${terms(parts, "t^2")}=${r}$${parts.filter((v) => v).length > 1 ? `, 곧 $${times1(K, "t^2")}=${r}$` : ""}${K === 1 ? "" : `이므로 $t^2=${t * t}$`}이고, $t=${t}$ 또는 $t=${-t}$이다.`,
        `$t=${t}$이면 $x=${p * t}$, $y=${q * t}$이므로 $x+y=${s}$이고, $t=${-t}$이면 $x=${-p * t}$, $y=${-q * t}$이므로 $x+y=${-s}$이다.`,
        `따라서 $x+y$의 값은 $${s}$, $${-s}$이다.`,
      ],
    };
  },
  check([p, q, quad, r]) {
    const f = side(`${q}x-${p}y=0`);
    const g = side(`${quad}=${r}`);
    const pairs = realPairs(f, g);
    need(pairs.length === 2, "실수인 해가 두 쌍이 아닙니다.");
    const sums = pairs.map(([x, y]) => plus(x, y)).sort((u, v) => size(v) - size(u));
    return res(
      sums.map((v) => `$${tex(v)}$`).join(", "),
      pairs.flatMap(([x, y]) => [eq("x", x), eq("y", y)]),
    );
  },
});

/* ── 기본 서술형: 계수가 1이 아닌 일차식을 대입하기 ── */
const pairsByFraction = spec({
  key: "pairs-by-fraction-substitution",
  format: "서술형",
  difficulty: "기본",
  title: "계수가 1이 아닌 일차식을 대입하여 구하는 모든 해",
  ability: "calculation",
  plan: "일차방정식을 x에 대하여 풀면 분수가 나오므로, 이차방정식에 대입한 뒤 양변에 분모의 제곱을 곱하여 정수 계수의 이차방정식으로 만들어 푼다.",
  why: "일차식의 계수가 1이 아니어서 대입한 식에 분수가 생기고, 그것을 정리하는 과정을 스스로 정해야 한다.",
  concepts: [1],
  pre: [SUBST, FACTOR],
  prompt: `연립방정식 $${SYSTEM}$의 해를 모두 구하시오. 그 과정을 서술하시오.`,
  args: [],
  more: {
    domain: "일차식 ax+by=c의 a는 2~5, b는 ±2~±5(a와 서로소), 정수인 한 해 (x1, y1)의 x1, y1은 -3~3, 이차식 Ax²+Bxy+Cy²의 계수는 -2~2",
    when: "다른 해는 분모 9 이하의 유리수이고, y의 두 값의 합이 0이 아니다(근의 부호를 바꾼 실수가 답을 바꾸게). 우변은 0이 아니다.",
    branch: "다른 해에 분수가 있음 / 다른 해도 정수",
    load: "우변의 절댓값 40 이하, 정리한 식의 계수의 절댓값 300 이하",
    each: () =>
      pick(
        grid(span(2, 5), [2, -2, 3, -3, 4, -4, 5, -5], span(-3, 3), span(-3, 3), span(-2, 2), span(-2, 2), span(-2, 2)).filter(
          ([a, b]) => gcd(a, b) === 1,
        ),
        "pairs-by-fraction",
        6000,
      ),
    test: (a, b, x1, y1, A, B, C) => {
      const c = a * x1 + b * y1;
      const r = A * x1 * x1 + B * x1 * y1 + C * y1 * y1;
      const cs = [A * b * b - B * a * b + C * a * a, -2 * A * b * c + B * a * c, A * c * c - r * a * a];
      if (!c || !r || Math.abs(r) > 40) return "우변";
      if ([A, B, C].filter((v) => v).length < 2) return "항이 모자람";
      if (gcd(gcd(A, B), C) !== 1 || ([A, B, C].find((v) => v) ?? 0) < 0) return "공약수나 음수인 첫 계수";
      if (!cs[0] || cs.some((v) => Math.abs(v) > 300)) return "계수";
      const y2 = -cs[1] / cs[0] - y1;
      const x2 = (c - b * y2) / a;
      return (
        (Math.abs(y2 - y1) < 1e-9 && "중근") ||
        (Math.abs(y1 + y2) < 1e-9 && "y의 합이 0") ||
        (!small(y2) && "분모가 큼") ||
        (!small(x2) && "분모가 큼") ||
        ((Math.abs(x2) > 8 || Math.abs(y2) > 8) && "다른 해가 큼")
      );
    },
    same: keys((a: N, b: N, x1: N, y1: N, A: N, B: N, C: N) => [
      systemKey([lineEq(a, b, a * x1 + b * y1), `${xy([A, B, C, 0, 0, 0])}=${A * x1 * x1 + B * x1 * y1 + C * y1 * y1}`]),
    ]),
    count: 4,
  },
  make(a: N, b: N, x1: N, y1: N, A: N, B: N, C: N) {
    const c = a * x1 + b * y1;
    const r = A * x1 * x1 + B * x1 * y1 + C * y1 * y1;
    const Q = [A, B, C, 0, 0, 0];
    const raw = [A * b * b - B * a * b + C * a * a, -2 * A * b * c + B * a * c, A * c * c - r * a * a];
    const [text, cs] = settle(raw, "y");
    const ys = rootsOf(cs).map(([u, v]) => u / v);
    need(ys.some((v) => Math.abs(v - y1) < 1e-9), "정수인 해가 근이 아닙니다.");
    const y2 = ys.find((v) => Math.abs(v - y1) > 1e-9)!;
    need(y2 !== undefined && Math.abs(y1 + y2) > 1e-9, "y의 두 값의 합이 0입니다.");
    const x2 = (c - b * y2) / a;
    const lin = linT(-b, c, "y");
    const frac = `\\dfrac{${lin}}{${a}}`;
    // 우변에 a²을 곱하지 않은 실수의 식이 맞는 근을 내지 않아야 한다.
    need(Math.abs(raw[0] * y1 * y1 + raw[1] * y1 + A * c * c - r) > 1e-9, "실수한 식도 같은 근을 줍니다.");
    const list = (
      [
        [x1, y1],
        [x2, y2],
      ] as [N, N][]
    ).sort((u, v) => u[1] - v[1]);
    const one = ([u, v]: [N, N]) =>
      `${ft(u)}${ft(v)}`.includes("dfrac") ? `$\\left(${ft(u)}, ${ft(v)}\\right)$` : `$(${ft(u)}, ${ft(v)})$`;
    const answer = list.map(one).join(", ");
    return {
      branch: Number.isInteger(x2) && Number.isInteger(y2) ? "다른 해도 정수" : "다른 해에 분수가 있음",
      slots: [lineEq(a, b, c), `${xy(Q)}=${r}`],
      answer,
      steps: [
        `첫째 식이 일차방정식이므로 한 문자에 대하여 풀어 둘째 식에 대입한다. $x$의 계수가 $1$이 아니어서 분수가 생기므로, 대입한 뒤 양변에 $${a * a}$을 곱하여 정수 계수의 식으로 만든다.`,
        [
          `첫째 식에서 $x=${frac}$이다. 이것을 둘째 식에 대입하고 양변에 $${a * a}$을 곱하면 $${putX([A, B * a, C * a * a, 0, 0, 0], lin)}=${r * a * a}$이고, 전개하여 정리하면 ${text}이다.`,
          `$x=${frac}$를 대입했으나 분모를 정리하지 못해 $y$에 대한 이차방정식을 세우지 못했다.`,
          "첫째 식을 $y$에 대하여 풀어 대입하면 $x$에 대한 이차방정식을 얻고, 같은 해가 나온다.",
          `양변에 $${a * a}$을 곱할 때 우변의 $${r}$에는 곱하지 않아 다른 이차방정식을 얻었다.`,
        ],
        [
          `좌변을 인수분해하면 $${factorT(cs, "y")}=0$이므로 ${rootsT(cs, "y")}이다.`,
          "이차방정식을 인수분해했으나 두 근 가운데 하나만 바르게 구했다.",
          // 검토 12-24(30~38): 기준 1 이 허용한 x 의 이차방정식의 길이 기준 2 · 3 에 없었다.
          `근의 공식으로 $y$의 값을 구해도 된다. 첫째 식을 $y$에 대하여 풀어 $x$에 대한 이차방정식을 세웠으면 같은 방법으로 $x$의 두 값을 구한다(${either("x", list.map(([u]) => ft(u)))}).`,
          "인수분해한 뒤 근의 부호를 바꾸지 않아 $y$의 두 값을 반대 부호로 얻었다.",
        ],
        [
          thenOther(
            "y",
            "x",
            list.map(([u, v]) => [ft(v), ft(u)] as const),
          ),
          "$y$의 두 값은 구했으나 그에 맞는 $x$의 값을 하나만 구했다.",
          `$x=${frac}$에 넣는 대신 첫째 식 $${lineEq(a, b, c)}$에 $y$의 값을 넣어 $x$를 구해도 된다. $x$의 두 값을 먼저 구했으면 첫째 식에 넣어 그에 맞는 $y$의 값을 구한다.`,
          `$y$의 값을 $${lin}$에 넣은 뒤 $${a}$로 나누지 않아 $x$의 값을 잘못 구했다.`,
        ],
        `따라서 연립방정식의 해는 ${answer}이다.`,
      ],
    };
  },
  check([l, q]) {
    const [f, g] = split(l, q);
    const pairs = realPairs(f, g);
    need(pairs.length === 2, "해가 두 쌍이 아닙니다.");
    return res(
      pairsText(pairs),
      [reduced(f, g, "x")],
      pairs.map(([, y]) => eq("y", y)),
      pairs.map(([x]) => eq("x", x)),
    );
  },
});

/* ── 응용 단답형: 자리의 숫자 ── */
const twoDigitNumber = spec({
  key: "two-digit-number-from-digit-sum-and-product",
  format: "단답형",
  difficulty: "응용",
  title: "자리의 숫자의 합과 곱으로 정하는 두 자리 자연수",
  ability: "problem_solving",
  plan: "십의 자리와 일의 자리의 숫자를 x, y로 놓아 합과 곱의 조건을 식으로 세우고, 일차식을 대입하여 푼 뒤 자리의 숫자가 될 수 없는 근을 버린다.",
  why: "곱의 조건이 처음 수 10x+y를 포함하여 이차방정식이 되고, 두 근 가운데 자리의 숫자가 될 수 없는 것을 까닭과 함께 버려야 한다.",
  concepts: [1, 5],
  pre: [SUBST, FACTOR],
  prompt:
    "두 자리 자연수가 있다. 각 자리의 숫자의 합은 $@$이고, 각 자리의 숫자의 곱은 이 자연수보다 $@$만큼 작다. 이 자연수를 구하시오.",
  args: [],
  more: {
    domain: "십의 자리의 숫자 1~9, 일의 자리의 숫자 1~9",
    when: "일의 자리의 숫자가 0이면 곱이 0이어서 «이 자연수만큼 작다»가 되어 답이 발문에 나오므로 뺀다.",
    branch: "다른 근이 음수 / 다른 근이 0(십의 자리가 0)",
    load: "자연수 99 이하",
    each: () => spread(grid(span(1, 9), span(1, 9)), "two-digit"),
    // 검토 12-24(59): 곱의 조건만으로 자리의 숫자가 하나로 정해지면 합의 조건이 쓸모없다(29 는 (x-1)(10-y)=1 뿐)
    test: (x0, y0) => {
      const c = 10 * x0 + y0 - x0 * y0;
      const n = grid(span(1, 9), span(0, 9)).filter(([x, y]) => x * y === 10 * x + y - c).length;
      return n === 1 && "곱의 조건만으로 정해짐";
    },
    same: (x0, y0) => [`digit:${x0}${y0}`],
    count: 4,
  },
  make(x0: N, y0: N) {
    const s = x0 + y0;
    const c = 10 * x0 + y0 - x0 * y0;
    const other = y0 - 9;
    const [text, cs] = settle([1, 9 - s, s - c]);
    return {
      branch: other ? "다른 근이 음수" : "다른 근이 0(십의 자리가 0)",
      slots: [s, c],
      answer: `$${10 * x0 + y0}$`,
      steps: [
        `십의 자리의 숫자를 $x$, 일의 자리의 숫자를 $y$라 하면 이 자연수는 $10x+y$이고, $x+y=${s}$, $xy=10x+y-${c}$이다.`,
        `첫째 식에서 $y=${s}-x$를 둘째 식에 대입하면 $x(${s}-x)=10x+(${s}-x)-${c}$이고, 정리하면 ${text}이다.`,
        `좌변을 인수분해하면 $${factorT(cs)}=0$이므로 ${rootsT(cs)}이다.`,
        other
          ? `$x=${other}$는 음수이므로 자리의 숫자가 될 수 없다.`
          : "$x=0$이면 십의 자리의 숫자가 $0$이 되어 두 자리 자연수가 아니다.",
        `$x=${x0}$이면 $y=${y0}$이므로 구하는 자연수는 $${10 * x0 + y0}$이다.`,
      ],
    };
  },
  check([s, c]) {
    const pairs = realPairs(side(`x+y=${s}`), side(`xy=10x+y-${c}`));
    const ok = pairs.filter(([x, y]) => {
      const [u, v] = [size(x), size(y)];
      return Number.isInteger(u) && Number.isInteger(v) && u >= 1 && u <= 9 && v >= 0 && v <= 9;
    });
    need(ok.length === 1, "자리의 숫자가 되는 해가 하나가 아닙니다.");
    const [[x, y]] = ok;
    return res(plus(times(n(10), x), y), pairs.map(([u]) => eq("x", u)));
  },
});

/* ── 응용 서술형: 둘레에 낸 길 ── */
const fieldWithPath = spec({
  key: "field-with-surrounding-path",
  format: "서술형",
  difficulty: "응용",
  title: "둘레에 길을 낸 직사각형 꽃밭의 넓이",
  ability: "problem_solving",
  plan: "꽃밭의 가로와 세로를 x, y로 놓아 길이의 차와 길의 넓이의 조건을 세우고, 일차식을 대입하여 푼 뒤 음수인 근을 버린다.",
  why: "길의 넓이를 바깥 직사각형에서 꽃밭을 뺀 것으로 세워야 하고, 두 근 가운데 길이가 될 수 없는 것을 버려야 한다.",
  concepts: [1, 5],
  pre: [SUBST, FACTOR],
  prompt: [
    "가로의 길이가 세로의 길이보다 $@$만큼 긴 직사각형 모양의 꽃밭이 있다. 이 꽃밭의 바깥 둘레에 폭이 $@$로 일정하고 바깥쪽 테두리도 직사각형이 되도록 길을 만들었더니 길의 넓이가 꽃밭의 넓이와 같았다. 꽃밭의 넓이를 구하시오. 그 과정을 서술하시오.",
    "가로의 길이가 세로의 길이보다 $@$만큼 긴 직사각형 모양의 꽃밭이 있다. 이 꽃밭의 바깥 둘레에 폭이 $@$로 일정하고 바깥쪽 테두리도 직사각형이 되도록 길을 만들었더니 길의 넓이가 꽃밭의 넓이의 $2$배였다. 꽃밭의 넓이를 구하시오. 그 과정을 서술하시오.",
  ],
  args: [],
  more: {
    domain: "꽃밭의 세로 1~30, 길의 폭 1~4, 길의 넓이는 꽃밭의 넓이의 1배 / 2배",
    when: "가로와 세로의 차 d가 1 이상의 정수이다(세로와 폭에서 d를 거꾸로 구한다).",
    branch: "길의 넓이가 꽃밭과 같음 / 꽃밭의 2배",
    load: "꽃밭의 가로 40 이하",
    each: () =>
      spread(
        grid(span(1, 30), span(1, 4), [1, 2]).flatMap(([y0, w, l]) => {
          const top = 4 * w * y0 + 4 * w * w - l * y0 * y0;
          const bottom = l * y0 - 2 * w;
          if (!bottom || top % bottom) return [];
          const d = top / bottom;
          return d >= 1 && y0 >= 3 && y0 + d <= 40 ? [[d, w, l - 1] as [N, N, N]] : [];
        }),
        "field-path",
      ),
    same: (d, w, form) => [`path${form}:${d / w}`],
    count: 4,
  },
  make(d: N, w: N, form: N) {
    const l = form + 1;
    const [W2, W4] = [2 * w, 4 * w * w];
    const raw = [l, l * d - 4 * w, -(2 * w * d + W4)];
    const [text, cs] = settle(raw, "y");
    const [neg, y0] = rootsOf(cs).map(([u, v]) => u / v);
    need(neg < 0 && y0 > 0 && Number.isInteger(y0), "양수인 근이 하나가 아닙니다.");
    const x0 = y0 + d;
    const area = x0 * y0;
    const rel = `${times1(l, "xy")}=${W2}x+${W2}y+${W4}`;
    const sub = `${l === 1 ? "" : l}(y+${d})y=${W2}(y+${d})+${W2}y+${W4}`;
    // 네 모퉁이를 빠뜨린 식이 맞는 근을 내지 않아야 한다.
    need(Math.abs(l * y0 * y0 + (l * d - 4 * w) * y0 - 2 * w * d) > 1e-9, "모퉁이를 빠뜨려도 같은 근입니다.");
    // 재검토(60 ~ 63): y=x-d 를 넣어 x 의 이차방정식으로 푸는 길도 기준 1 ~ 3 에 이어 적는다(83 ~ 87 과 같이).
    const [xText, xcs] = settle([l, -(l * d + 4 * w), 2 * w * d - 4 * w * w], "x");
    return {
      branch: l === 1 ? "길의 넓이가 꽃밭과 같음" : "길의 넓이가 꽃밭의 2배",
      form,
      slots: [d, w],
      answer: `$${area}$`,
      steps: [
        "꽃밭의 가로와 세로의 길이를 문자로 놓아 길이의 차와 길의 넓이로 연립방정식을 세운다. 길을 포함한 바깥 직사각형의 넓이에서 꽃밭의 넓이를 빼면 길의 넓이이다.",
        [
          `꽃밭의 가로의 길이를 $x$, 세로의 길이를 $y$라 하면 $x-y=${d}$이다. 길을 포함한 직사각형의 가로와 세로의 길이는 $x+${W2}$, $y+${W2}$이므로 길의 넓이는 $(x+${W2})(y+${W2})-xy=${W2}x+${W2}y+${W4}$이다. 이것이 ${l === 1 ? "꽃밭의 넓이 $xy$와 같으므로" : "꽃밭의 넓이의 $2$배인 $2xy$와 같으므로"} $${rel}$이다.`,
          `$x-y=${d}$는 세웠으나 길의 넓이를 $x$, $y$의 식으로 나타내지 못했다.`,
          `세로의 길이를 $y$로 놓고 가로의 길이를 $y+${d}$로, 또는 가로의 길이를 $x$로 놓고 세로의 길이를 $x-${d}$로 놓아 처음부터 한 문자의 식으로 세워도 된다. 길을 포함한 바깥 직사각형의 넓이가 꽃밭의 넓이의 $${l + 1}$배이므로 $(x+${W2})(y+${W2})=${l + 1}xy$로 바로 세워도 된다.`,
          `길의 넓이를 $${W2}x+${W2}y$로 세워 네 모퉁이의 넓이 $${W4}$을 빠뜨렸다.`,
        ],
        [
          `첫째 식에서 $x=y+${d}$를 둘째 식에 대입하면 $${sub}$이고, 정리하면 ${text}이다. 좌변을 인수분해하면 $${factorT(cs, "y")}=0$이므로 ${rootsT(cs, "y")}이다.`,
          "대입하여 $y$에 대한 이차방정식을 세웠으나 풀지 못했다.",
          `근의 공식으로 $y$의 값을 구해도 된다. 처음부터 가로를 $y+${d}$로 놓았으면 그 식을 정리하여 같은 이차방정식을 얻는다. 또 첫째 식에서 $y=x-${d}$를 둘째 식에 대입하면 $x$에 대한 이차방정식 ${xText}을 얻고, 좌변을 인수분해하면 $${factorT(xcs, "x")}=0$이므로 ${rootsT(xcs, "x")}이다. 이 길로 풀어도 된다.`,
          `$(y+${d})y$를 전개할 때 $${d}y$를 빠뜨렸다.`,
        ],
        [
          `$y$는 길이이므로 양수이다. 따라서 $y=${ft(neg)}$는 버리고 $y=${y0}$이며, 이때 $x=${x0}$이므로 꽃밭의 넓이는 $${x0}\\times ${y0}=${area}$이다.`,
          `$y=${y0}$은 구했으나 꽃밭의 넓이를 구하지 못했다.`,
          `꽃밭의 넓이를 $y(y+${d})=${y0}\\times ${x0}$로 계산해도 된다. $x$의 값을 먼저 구했으면 세로의 길이 $y=x-${d}$가 양수가 되는 $x=${x0}$만 남기고, 이때 $y=${y0}$이다.`,
          `$y=${ft(neg)}$를 버리지 않고 그때의 값까지 답으로 적었다.`,
        ],
        `따라서 꽃밭의 넓이는 $${area}$이다.`,
      ],
    };
  },
  check([d, w], form) {
    const W2 = 2 * Number(w);
    const f = side(`x-y=${d}`);
    const path = minus(E(`(x+${W2})(y+${W2})`), E("xy"));
    const g = minus(path, times(n(Number(form) + 1), E("xy")));
    const pairs = realPairs(f, g);
    const ok = pairs.filter(([x, y]) => size(x) > 0 && size(y) > 0);
    need(ok.length === 1, "길이가 되는 해가 하나가 아닙니다.");
    const [[x, y]] = ok;
    return res(
      times(x, y),
      [path],
      [reduced(f, g, "x"), ...pairs.map(([, v]) => eq("y", v))],
      [eq("x", x), eq("y", y)],
    );
  },
});

/* ── 심화하 객관식: 두 해의 x의 차와 y의 차 ── */
const gapSquares = spec({
  key: "squared-gaps-of-two-pairs",
  format: "객관식",
  // 검토 12-24: 대입 · 근과 계수 · 차의 제곱으로 잇는 한 줄 계산이고 경우 나누기가 없다(같은 도구의 70~74 가 응용).
  difficulty: "응용",
  title: "두 해의 x의 차와 y의 차의 제곱의 합",
  ability: "reasoning",
  plan: "일차식을 대입한 x의 이차방정식에서 근과 계수의 관계로 x의 차의 제곱을 구하고, y의 차는 일차식의 기울기를 곱한 것임을 써서 합을 구한다.",
  why: "두 근이 무리수라 직접 구하기 어렵고, y의 차를 x의 차로 바꾸는 것과 (α1-α2)²을 합과 곱으로 나타내는 것을 스스로 이어야 한다.",
  concepts: [2, 3],
  pre: [SUBST, VIETA, VIETA_VALUES, DISC],
  prompt: `연립방정식 $${SYSTEM}$의 두 해를 $x=\\alpha_1$, $y=\\beta_1$과 $x=\\alpha_2$, $y=\\beta_2$라 할 때, $(\\alpha_1-\\alpha_2)^2+(\\beta_1-\\beta_2)^2$의 값은?`,
  args: [],
  more: {
    domain: "y=mx+n의 m은 ±1~3, n은 ±1~4, 이차식 x²+exy+fy²+dx의 e, f는 -2~2, d는 -3~3, 우변 r은 ±1~8",
    when: "대입한 이차방정식의 이차항의 계수가 양수이고, 판별식이 양수이며 제곱수가 아니다(두 근이 무리수). 답은 정수.",
    branch: "이차항의 계수가 1 / 1이 아님",
    load: "답의 절댓값 200 이하",
    each: () =>
      pick(
        grid(nonzero(3), nonzero(4), span(-2, 2), span(-2, 2), span(-3, 3), nonzero(8)).map(
          (a) => [...a, seat(a)] as [N, N, N, N, N, N, N],
        ),
        "squared-gaps",
        6000,
      ),
    test: (m, k, e, f, d, r) => {
      if (!e && !f) return "이차식에 y가 없음";
      const [A, B, C] = intoY([1, e, f, d, 0, 0], m, k);
      const C1 = C - r;
      const D = B * B - 4 * A * C1;
      if (A <= 0 || D <= 0 || square(D)) return "두 근이 무리수가 아님";
      const V = ((1 + m * m) * D) / (A * A);
      return (!Number.isInteger(V) && "답이 정수가 아님") || (Math.abs(V) > 200 && "답이 큼");
    },
    same: keys((m: N, k: N, e: N, f: N, d: N, r: N) => [systemKey([yEq(m, k), `${xy([1, e, f, d, 0, 0])}=${r}`])]),
    count: 4,
  },
  make(m: N, k: N, e: N, f: N, d: N, r: N, under: N) {
    const Q = [1, e, f, d, 0, 0];
    const [A, B, C] = intoY(Q, m, k);
    const C1 = C - r;
    const cs = [A, B, C1] as [N, N, N];
    const D = B * B - 4 * A * C1;
    need(A > 0 && D > 0 && !square(D), "두 근이 무리수가 아닙니다.");
    const [S, P] = [-B / A, C1 / A];
    const G = S * S - 4 * P;
    const M = 1 + m * m;
    const V = M * G;
    need(Number.isInteger(V), "답이 정수가 아닙니다.");
    const gapT = m === 1 ? "\\alpha_1-\\alpha_2" : `${m === -1 ? "-" : m}(\\alpha_1-\\alpha_2)`;
    // 제곱의 합이 음수나 0인 보기는 계산하지 않고도 지울 수 있어 쓰지 않는다.
    const slip = (
      [
        [G, "$(\\beta_1-\\beta_2)^2$을 더하지 않고 $(\\alpha_1-\\alpha_2)^2$만 구했다."],
        [(1 + m) * G, `$(\\beta_1-\\beta_2)^2$을 $${times1(m, "(\\alpha_1-\\alpha_2)^2")}$으로 써서 기울기를 제곱하지 않았다.`],
        [M * (S * S - 2 * P), "$(\\alpha_1-\\alpha_2)^2$을 $(\\alpha_1+\\alpha_2)^2-2\\alpha_1\\alpha_2$로 계산했다."],
        [M * (S * S + 4 * P), "$(\\alpha_1-\\alpha_2)^2$을 $(\\alpha_1+\\alpha_2)^2+4\\alpha_1\\alpha_2$로 계산했다."],
        [M * S * S, "$(\\alpha_1-\\alpha_2)^2$을 $(\\alpha_1+\\alpha_2)^2$으로 보았다."],
        ...(A === 1 ? [] : [[M * (B * B - 4 * C1), "근과 계수의 관계에서 이차항의 계수로 나누지 않았다."]]),
      ] as [N, string][]
    ).filter(([w]) => w > 0);
    return {
      branch: A === 1 ? "이차항의 계수가 1" : "이차항의 계수가 1이 아님",
      slots: [yEq(m, k), `${xy(Q)}=${r}`],
      answer: `$${V}$`,
      steps: [
        `첫째 식을 둘째 식에 대입하면 $${putY(Q, linT(m, k))}=${r}$이고, 정리하면 $${quadIn(cs)}=0$이다.`,
        `이 이차방정식의 판별식은 $${discV(cs)}$로 양수이므로 서로 다른 두 실근 $\\alpha_1$, $\\alpha_2$를 가진다. 근과 계수의 관계에서 $\\alpha_1+\\alpha_2=${ft(S)}$, $\\alpha_1\\alpha_2=${ft(P)}$이다.`,
        `$\\beta_1=${linT(m, k, "\\alpha_1")}$, $\\beta_2=${linT(m, k, "\\alpha_2")}$이므로 $\\beta_1-\\beta_2=${gapT}$이고, $(\\alpha_1-\\alpha_2)^2+(\\beta_1-\\beta_2)^2=${M}(\\alpha_1-\\alpha_2)^2$이다.`,
        `$(\\alpha_1-\\alpha_2)^2=(\\alpha_1+\\alpha_2)^2-4\\alpha_1\\alpha_2=${ft(G)}$이므로 구하는 값은 $${M}\\times ${wrapT(ft(G))}=${V}$이다.`,
      ],
      wrong: slips(V, slip, under),
    };
  },
  check([l, q]) {
    const [f, g] = split(l, q);
    const pairs = realPairs(f, g);
    need(pairs.length === 2, "실수인 해가 두 쌍이 아닙니다.");
    const [[x1, y1], [x2, y2]] = pairs;
    const [dx, dy] = [minus(x1, x2), minus(y1, y2)];
    return res(plus(times(dx, dx), times(dy, dy)), [
      eq("\\alpha_1+\\alpha_2", plus(x1, x2)),
      eq("\\alpha_1\\alpha_2", times(x1, x2)),
    ]);
  },
});

/* ── 심화중 객관식: 제곱의 합으로 정한 상수에서 나오는 두 근의 곱 ── */
/**
 * `y=mx+k`를 `x²+exy+fy²+dx+gy=r`에 넣은 x의 이차방정식(이차항의 계수 ±1을 1로 맞춘 것). 두 근의 합 `-(Lk+d1)`,
 * 곱 `c1k²+e1k+r1`. 공개한 `constants-from-square-sum-of-x`(s19c)의 계산과 같다.
 */
function squareSumParts(m: N, Q: readonly N[], r: N) {
  const [, b, c, d, e] = Q;
  const A = 1 + b * m + c * m * m;
  need(A === 1 || A === -1, "이차항의 계수가 1이나 -1이 아닙니다.");
  const [L, d1, c1, e1, r1] = [A * (b + 2 * c * m), A * (d + e * m), A * c, A * e, -A * r];
  const xPart = d1
    ? `${L > 0 ? "+" : "-"}(${linT(Math.abs(L), Math.sign(L) * d1, "k")})x`
    : `${L > 0 ? "+" : "-"}${times1(Math.abs(L), "k")}x`;
  const P = quadIn([c1, e1, r1], "k");
  return {
    A,
    L,
    d1,
    c1,
    e1,
    r1,
    poly: `x^2${xPart}${P.startsWith("-") ? "" : "+"}${P}`,
    S: linT(-L, -d1, "k"),
    P,
    sum: (k: N) => -(L * k + d1),
    product: (k: N) => c1 * k * k + e1 * k + r1,
    D: (k: N) => (L * k + d1) ** 2 - 4 * (c1 * k * k + e1 * k + r1),
    Dc: [L * L - 4 * c1, 2 * L * d1 - 4 * e1, d1 * d1 - 4 * r1] as const,
  };
}
/** 세 점의 값으로 얻은 k의 이차식의 실근 가운데 ok 를 만족시키는 것이 하나뿐이면 그 근, 아니면 NaN */
function onlyK(f: (k: N) => N, ok: (k: N) => boolean): N {
  const [f0, f1, f2] = [f(0), f(1), f(2)];
  const [qa, qb, qc] = [(f2 - 2 * f1 + f0) / 2, (4 * f1 - 3 * f0 - f2) / 2, f0];
  if (Math.abs(qa) < 1e-12) return NaN;
  const dd = qb * qb - 4 * qa * qc;
  if (dd < -1e-9) return NaN;
  const s = Math.sqrt(Math.max(0, dd));
  const ks = (dd < 1e-9 ? [-qb / (2 * qa)] : [(-qb - s) / (2 * qa), (-qb + s) / (2 * qa)]).filter(ok);
  return ks.length === 1 && Array.from({ length: 60 }, (_, i) => i + 1).some((v) => Math.abs(ks[0] * v - Math.round(ks[0] * v)) < 1e-9)
    ? ks[0]
    : NaN;
}
const productBySquareSum: HighSpec = spec({
  key: "product-of-x-from-square-sum-of-x",
  format: "객관식",
  difficulty: "심화중",
  title: "두 해의 x의 값의 제곱의 합으로 정한 상수에서 구하는 두 근의 곱",
  ability: "reasoning",
  plan: "일차식을 대입한 x의 이차방정식에서 근과 계수의 관계로 제곱의 합을 상수의 식으로 쓰고, 얻은 상수마다 판별식으로 서로 다른 두 실근인지 확인한 뒤 남은 상수로 두 근의 곱을 구한다.",
  why: "상수의 후보가 둘이고 두 근의 곱이 상수에 따라 달라서, 실수인 두 해를 만들지 못하는 후보를 버려야 답이 하나로 정해진다.",
  concepts: [3, 2],
  pre: [SUBST, VIETA_VALUES, DISC_PARAMETER],
  // 검토 12-24(114~118): 알맞은 k 가 하나뿐이라 «모든 k 의 값의 합»은 보기를 k 에 넣어 보기만 해도 풀렸다. k 로 정해지는
  // 두 근의 곱을 묻는다(공개한 유형을 늘린 판 대신).
  prompt: `연립방정식 $${cases("y=@", "@=@")}$의 해가 $x$, $y$가 모두 실수인 서로 다른 두 쌍이고, 두 쌍의 $x$의 값을 $x_1$, $x_2$라 하자. $x_1^2+x_2^2=@$일 때, $x_1x_2$의 값은? (단, $k$는 실수이다.)`,
  args: [],
  more: {
    domain: "y=mx+k의 m은 ±1~2, 이차식 x²+exy+fy²+dx+gy의 e는 -3~3, f는 -1~1, d, g는 -4~4, 우변 r은 -8~8, 제곱의 합 T는 1~30",
    when: "k의 두 후보 가운데 하나만 서로 다른 두 실근을 주고, 두 근의 곱이 두 후보에서 다르다(풀이 함수가 확인한다).",
    branch: "이차항의 계수가 1 / -1",
    load: "풀이 함수의 조건",
    each: () => [],
    count: 5,
  },
  make(m: N, Q: N[], r: N, T: N, under: N) {
    const N0 = squareSumParts(m, Q, r);
    const { L, d1, c1, e1, r1 } = N0;
    const raw = [L * L - 2 * c1, 2 * L * d1 - 2 * e1, d1 * d1 - 2 * r1 - T];
    const [text, cs] = settle(raw, "k");
    const ks = rootsOf(cs).map(([u, v]) => u / v);
    const good = ks.filter((k) => N0.D(k) > 0);
    const bad = ks.filter((k) => N0.D(k) < 0);
    need(good.length === 1 && bad.length === 1, "버릴 값이 하나가 아닙니다.");
    const [g] = good;
    const [h] = bad;
    need(Number.isInteger(g) && Number.isInteger(h), "상수가 정수가 아닙니다.");
    const ans = N0.product(g);
    need(ans !== N0.product(h), "두 후보에서 두 근의 곱이 같습니다.");
    const lin = `${times1(m, "x")}+k`;
    const ok = (k: N) => N0.D(k) > 1e-9;
    const squares = (k: N) => N0.sum(k) ** 2 - 2 * N0.product(k);
    const at = (k: N) => (Number.isFinite(k) ? N0.product(k) : NaN);
    return {
      branch: N0.A > 0 ? "이차항의 계수가 1" : "이차항의 계수가 -1",
      slots: [lin, xy(Q), r, T],
      answer: `$${ans}$`,
      steps: [
        `첫째 식을 둘째 식에 대입하면 $${putY(Q, lin)}=${r}$이고, 정리하면 $${N0.poly}=0$이다. 이 $x$에 대한 이차방정식의 두 근이 $x_1$, $x_2$이다.`,
        `근과 계수의 관계에서 $x_1+x_2=${N0.S}$, $x_1x_2=${N0.P}$이므로 $x_1^2+x_2^2=(x_1+x_2)^2-2x_1x_2=(${N0.S})^2-2(${N0.P})$이다.`,
        `이 값이 $${T}$이므로 정리하면 ${text}이다. 좌변을 인수분해하면 $${factorT(cs, "k")}=0$이므로 ${rootsT(cs, "k")}이다.`,
        `두 해가 $x$, $y$가 모두 실수인 서로 다른 두 쌍이려면 이 이차방정식이 서로 다른 두 실근을 가져야 한다. 판별식을 $D$라 하면 $D=(${linT(L, d1, "k")})^2-4(${N0.P})=${quadIn([...N0.Dc] as [N, N, N], "k")}$이다. $k=${h}$이면 $D=${N0.D(h)}$로 음수이므로 버리고, $k=${g}$이면 $D=${N0.D(g)}$로 양수이다.`,
        `따라서 $k=${g}$이고, 이것을 $x_1x_2=${N0.P}$에 넣으면 $x_1x_2=${ans}$이다.`,
      ],
      wrong: slips(
        ans,
        [
          [N0.product(h), `서로 다른 두 실근을 가질 조건을 $D<0$으로 써서 $k=${h}$로 구했다.`],
          [N0.product(g) + N0.product(h), "판별식으로 확인하지 않고 두 후보에서 얻은 두 근의 곱을 더했다."],
          [N0.sum(g), "$k$의 값은 바르게 구했으나 두 근의 곱 대신 두 근의 합을 구했다."],
          [
            m * m * N0.product(g) + m * g * N0.sum(g) + g * g,
            `$k$의 값은 바르게 구했으나 $x_1x_2$ 대신 $y$의 두 값의 곱 $(${lin.replace(/x/g, "x_1")})(${lin.replace(/x/g, "x_2")})$을 구했다.`,
          ],
          [
            -at(onlyK((k) => N0.sum(k) ** 2 + 2 * N0.product(k) - T, ok)),
            "근과 계수의 관계에서 두 근의 곱의 부호를 거꾸로 써서, 그 곱으로 $k$를 정하고 답도 그 곱으로 구했다.",
          ],
          [at(onlyK((k) => N0.sum(k) ** 2 - N0.product(k) - T, ok)), "$x_1^2+x_2^2$를 $(x_1+x_2)^2-x_1x_2$로 계산하여 $k$를 구했다."],
          [at(onlyK((k) => N0.sum(k) ** 2 + 2 * N0.product(k) - T, ok)), "$x_1^2+x_2^2$를 $(x_1+x_2)^2+2x_1x_2$로 계산하여 $k$를 구했다."],
          [at(onlyK((k) => N0.sum(k) ** 2 - T, ok)), "$x_1^2+x_2^2$를 $(x_1+x_2)^2$으로 계산하여 $k$를 구했다."],
          [
            at(onlyK((k) => m * m * squares(k) + 2 * m * k * N0.sum(k) + 2 * k * k - T, ok)),
            "$x$의 값 대신 $y$의 값의 제곱의 합으로 식을 세워 $k$를 구했다.",
          ],
        ],
        under,
        asFrac,
      ),
    };
  },
  check([lin, lhs, r, T]) {
    const { poly, S, P } = sumProduct(`y=${lin}`, `${lhs}=${r}`);
    const F = minus(minus(times(S, S), times(n(2), P)), E(T));
    const D = disc(poly, "x");
    const ks = quadRoots(F, "k").filter((k) => isReal(k) && size(put(D, "k", k)) > 1e-9);
    const once = ks.filter((k, i) => ks.findIndex((u) => Math.abs(size(u) - size(k)) < 1e-9) === i);
    need(once.length === 1, "조건을 만족시키는 상수가 하나가 아닙니다.");
    return res(put(P, "k", once[0]), [eq("D", D)]);
  },
});

/* ── 심화중 단답형: 두 해의 x의 값의 비 ── */
/** y=mx+k를 x²+exy+fy²+dx+gy=r에 넣은 식. 이차항의 계수 A, x의 계수 Lk+d1, 상수항 fk²+gk-r */
function ratioParts(m: N, e: N, f: N, d: N, g: N, r: N, t: N) {
  const A = 1 + e * m + f * m * m;
  const [L, d1] = [e + 2 * f * m, d + g * m];
  const u = (1 + t) * (1 + t);
  const kEq = [t * L * L - u * f, 2 * t * L * d1 - u * g, t * d1 * d1 + u * r];
  return { A, L, d1, u, kEq };
}
const rootRatio: HighSpec = spec({
  key: "constant-from-ratio-of-x-values",
  format: "단답형",
  difficulty: "심화중",
  title: "두 해의 x의 값의 비로 정하는 상수",
  ability: "reasoning",
  plan: "일차식을 대입한 x의 이차방정식의 두 근을 α, tα로 놓아 근과 계수의 관계에서 α를 지우고 상수의 방정식을 세운 뒤, 얻은 값마다 두 근이 실제로 그 비를 이루는지 확인한다.",
  why: "근의 비를 근과 계수의 관계로 옮기는 것과, 얻은 상수 가운데 두 근이 모두 0이 되어 비를 이루지 못하는 값이 있는지 따지는 것을 스스로 해야 한다.",
  concepts: [2, 3],
  pre: [SUBST, VIETA_VALUES],
  prompt: `연립방정식 $${cases("y=@", "@=@")}$의 해가 서로 다른 두 쌍이고, 두 쌍의 $x$의 값의 비가 $1:@$일 때, 조건을 만족시키는 모든 실수 $k$의 값의 합을 구하시오.`,
  args: [],
  more: {
    domain: "y=mx+k의 m은 ±1~2, 이차식 x²+exy+fy²+dx+gy의 e는 -3~3, f는 -1~1, d, g는 -4~4, 우변 r은 -9~9, 비 1:t의 t는 2, 3",
    when: "대입한 식의 이차항의 계수가 1이고, k의 방정식이 정수인 서로 다른 두 근을 가진다. 두 근이 모두 0이 되는 k(일차항과 상수항이 함께 0)가 있으면 버린다.",
    branch: "한 값을 버림 / 두 값 모두 맞음",
    load: "k의 절댓값 9 이하",
    each: () =>
      pick(
        grid([1, -1, 2, -2], span(-3, 3), span(-1, 1), span(-4, 4), span(-4, 4), span(-9, 9), [2, 3]).filter(
          ([m, e, f]) => 1 + e * m + f * m * m === 1,
        ),
        "root-ratio",
        200000,
      ),
    test: (m, e, f, d, g, r, t) => {
      const { kEq, L, d1 } = ratioParts(m, e, f, d, g, r, t);
      if (!kEq[0] || !L) return "k의 이차식이 아님";
      const ks = roots2(kEq);
      if (ks.length !== 2 || ks[0] === ks[1] || !ks.every(Number.isInteger) || ks.some((v) => Math.abs(v) > 9))
        return "k가 정수인 두 값이 아님";
      return !ks.some((v) => L * v + d1 !== 0) && "남는 값이 없음";
    },
    // k의 부호를 바꾼 발문도 같은 답이 되는 조건(k의 두 값이 부호만 다름)을 버린다(변조 시험).
    audit: (...a: N[]): string | false => steady(rootRatio)(...a),
    same: keys((m: N, e: N, f: N, d: N, g: N, r: N, t: N) => {
      const { kEq } = ratioParts(m, e, f, d, g, r, t);
      const ks = roots2(kEq);
      if (ks.length !== 2) throw Error("k");
      return [
        `ratio${t}:${ks
          .map((k) => systemKey([yEq(m, k), `${xy([1, e, f, d, g, 0])}=${r}`]))
          .sort()
          .join("|")}`,
      ];
    }),
    count: 4,
  },
  make(m: N, e: N, f: N, d: N, g: N, r: N, t: N) {
    const { A, L, d1, u, kEq } = ratioParts(m, e, f, d, g, r, t);
    need(A === 1 && L !== 0, "이차항의 계수가 1이 아니거나 x의 계수에 k가 없습니다.");
    const Q = [1, e, f, d, g, 0];
    const [text, kc] = settle(kEq, "k");
    const ks = rootsOf(kc).map(([p, q]) => p / q);
    need(ks.every(Number.isInteger) && ks[0] !== ks[1], "k가 정수인 두 값이 아닙니다.");
    const live = ks.filter((v) => L * v + d1 !== 0);
    const dead = ks.filter((v) => L * v + d1 === 0);
    need(live.length >= 1, "남는 값이 없습니다.");
    const answer = live.reduce((a, b) => a + b, 0);
    const lin = `${times1(m, "x")}+k`;
    // 제곱하는 일차식은 k의 계수가 양수가 되게 쓴다(부호를 바꾸어도 제곱은 같다).
    const B = L > 0 ? linT(L, d1, "k") : linT(-L, -d1, "k");
    const C = quadIn([f, g, -r], "k");
    const xPart = d1
      ? `${L > 0 ? "+" : "-"}(${linT(Math.abs(L), Math.sign(L) * d1, "k")})x`
      : `${L > 0 ? "+" : "-"}${times1(Math.abs(L), "k")}x`;
    const poly = `x^2${xPart}${C === "0" ? "" : C.startsWith("-") ? C : `+${C}`}`;
    const each = live.map((v) => {
      const cs = [1, L * v + d1, f * v * v + g * v - r] as [N, N, N];
      const a = -(L * v + d1) / (1 + t);
      return `$k=${v}$이면 $${quadIn(cs)}=0$이고 두 근은 $x=${ft(a)}$, $x=${ft(t * a)}$로 서로 다르며 비가 $1:${t}$이다.`;
    });
    const drop = dead.map(
      (v) => `$k=${v}$이면 정리한 식이 $x^2=0$이 되어 두 근이 모두 $0$이고 해가 한 쌍뿐이므로 조건에 맞지 않는다.`,
    );
    return {
      branch: dead.length ? "한 값을 버림" : "두 값 모두 맞음",
      slots: [lin, xy(Q), r, t],
      answer: `$${answer}$`,
      steps: [
        `첫째 식을 둘째 식에 대입하여 정리하면 $${poly}=0$이다. 두 쌍의 $x$의 값은 이 이차방정식의 두 근이다.`,
        `두 근을 $\\alpha$, $${t}\\alpha$로 놓으면 근과 계수의 관계에서 $${1 + t}\\alpha=${linT(-L, -d1, "k")}$, $${t}\\alpha^2=${C}$이다. 첫째 식에서 $\\alpha=\\dfrac{${linT(-L, -d1, "k")}}{${1 + t}}$를 둘째 식에 넣고 양변에 $${u}$을 곱하면 $${t}(${B})^2=${u}(${C})$이고, 정리하면 ${text}이므로 ${either("k", ks)}이다.`,
        [...each, ...drop].join(" "),
        live.length > 1
          ? `따라서 조건을 만족시키는 $k$의 값은 $${live[0]}$, $${live[1]}$이고, 그 합은 $${answer}$이다.`
          : `따라서 조건을 만족시키는 $k$의 값은 $${answer}$뿐이므로 구하는 합은 $${answer}$이다.`,
      ],
    };
  },
  check([lin, quad, r, t]) {
    const T = Number(t);
    const f = side(`y=${lin}`);
    const g = side(`${quad}=${r}`);
    const poly = put(g, "y", minus(E("y"), f));
    const [a2, a1, a0] = [2, 1, 0].map((e) => coef(poly, "x", e));
    const kEq = minus(times(n(T), times(a1, a1)), times(n((1 + T) * (1 + T)), times(a2, a0)));
    const ks = quadRoots(kEq, "k").filter(isReal);
    need(ks.length === 2, "k의 값이 둘이 아닙니다.");
    const live = ks.filter((k) => {
      const xs = quadRoots(put(poly, "k", k), "x").filter(isReal).map(size);
      if (xs.length !== 2 || Math.abs(xs[0] - xs[1]) < 1e-9 || xs.some((v) => Math.abs(v) < 1e-9)) return false;
      const ratio = xs[1] / xs[0];
      return Math.abs(ratio - T) < 1e-9 || Math.abs(ratio - 1 / T) < 1e-9;
    });
    need(live.length >= 1, "조건을 만족시키는 k가 없습니다.");
    return res(
      live.reduce((s, v) => plus(s, v)),
      ks.map((k) => eq("k", k)),
    );
  },
});

/* ── 심화중 서술형: 원점을 지나는 일차식과 해의 x와 y의 곱 ── */
const slopeByProduct = spec({
  key: "slope-from-product-of-pair",
  format: "서술형",
  difficulty: "심화중",
  title: "해의 x와 y의 곱으로 정하는 일차식의 기울기",
  ability: "reasoning",
  plan: "y=kx를 대입하여 x²의 식을 세우고, αβ=kα²에서 α²을 k로 나타내어 k의 방정식을 푼 뒤, α²이 양수가 되는지로 실수인 해를 갖는 k만 남긴다.",
  why: "해의 곱의 조건을 α²의 식으로 바꾸는 것과, 얻은 k 가운데 α²이 음수가 되어 실수인 해가 없는 값을 버리는 것을 스스로 정해야 한다.",
  concepts: [1, 4],
  pre: [SUBST, FACTOR],
  prompt: `연립방정식 $${cases("y=kx", "@=@")}$의 해 가운데 $x$, $y$가 모두 실수인 해를 $x=\\alpha$, $y=\\beta$라 하자. $\\alpha\\beta=@$일 때, 조건을 만족시키는 모든 실수 $k$의 값의 합을 구하시오. 그 과정을 서술하시오.`,
  args: [],
  more: {
    domain: "이차식 Ax²+Bxy+Cy²의 A는 ±1~6, C는 ±1~3, B는 -3~3, 우변 r은 ±1~20, αβ의 값 P는 ±1~20",
    when: "k의 방정식 PCk²+(PB-r)k+PA=0이 정수인 서로 다른 두 근을 가진다. 두 근의 부호가 다르면 α²=P/k가 음수인 쪽을 버린다.",
    branch: "한 값을 버림 / 두 값 모두 맞음",
    load: "k의 절댓값 9 이하",
    each: () => pick(grid(nonzero(6), span(-3, 3), nonzero(3), nonzero(20), nonzero(20)), "slope-by-product", 20000),
    test: (A, B, C, r, P) => {
      const ks = roots2([P * C, P * B - r, P * A]);
      return (
        ((ks.length !== 2 || ks[0] === ks[1] || !ks.every(Number.isInteger) || ks.some((v) => Math.abs(v) > 9)) &&
          "k가 정수인 두 값이 아님") ||
        (!ks.some((k) => P / k > 0) && "남는 값이 없음") ||
        (gcd(gcd(A, B), C) !== 1 && "공약수") ||
        (A < 0 && "첫 계수가 음수") ||
        // 검토 12-24(144 · 146): k 의 일차항이 0 이면 xy 의 값을 넣자마자 x²=y² 꼴이 되어 k=±1 로 바로 끝난다.
        (P * B - r === 0 && "k의 두 값이 부호만 다름")
      );
    },
    same: keys((A: N, B: N, C: N, r: N, P: N) => {
      const ks = roots2([P * C, P * B - r, P * A]).filter((k) => P / k > 0);
      return [
        `slope:${ks
          .map((k) => systemKey([yEq(k, 0), `${xy([A, B, C, 0, 0, 0])}=${r}`]))
          .sort()
          .join("|")}`,
      ];
    }),
    count: 4,
  },
  make(A: N, B: N, C: N, r: N, P: N) {
    const Q = [A, B, C, 0, 0, 0];
    const phi = quadIn([C, B, A], "k");
    const raw = [P * C, P * B - r, P * A];
    const [text, kc] = settle(raw, "k");
    const ks = rootsOf(kc).map(([p, q]) => p / q);
    need(ks.every(Number.isInteger) && ks[0] !== ks[1], "k가 정수인 두 값이 아닙니다.");
    const live = ks.filter((k) => P / k > 0);
    const dead = ks.filter((k) => P / k < 0);
    need(live.length >= 1, "남는 값이 없습니다.");
    const answer = live.reduce((a, b) => a + b, 0);
    // 흔한 오류대로 끝까지 푼 값이 맞는 답이 되지 않아야 한다: αβ를 α²으로 본 것(Pφ=r), 우변의 rk의 부호를 놓친 것.
    const sumOf = (cs: N[]) => {
      const w = roots2(cs).filter((k) => P / k > 0);
      return w.length ? w.reduce((a, b) => a + b, 0) : NaN;
    };
    need(sumOf([P * C, P * B, P * A - r]) !== answer, "αβ를 α²으로 보아도 같은 답입니다.");
    need(sumOf([P * C, P * B + r, P * A]) !== answer, "부호를 놓쳐도 같은 답입니다.");
    const sign = P > 0 ? "양수" : "음수";
    const overK = P > 0 ? `\\dfrac{${P}}{k}` : `-\\dfrac{${-P}}{k}`;
    // P가 1이면 괄호와 계수를 적지 않는다.
    const left = P === 1 ? phi : P === -1 ? `-(${phi})` : `${P}(${phi})`;
    // 검토 12-24(143~146): 흔한 오류마다 그대로 끝까지 풀어 나오는 합을 적는다(실수 α 가 없거나 버릴 값만 남는 오류는 쓰지 않는다).
    const real = (k: N) => P / k > 0;
    const cut = (cs: readonly N[], ok: (k: N) => boolean) => {
      const w = roots2(cs).filter(ok);
      return w.length ? w.reduce((a, b) => a + b, 0) : NaN;
    };
    const fine = (v: N) => Number.isFinite(v) && small(v) && Math.abs(v - answer) > 1e-9;
    const pickSlip = (list: readonly (readonly [N, string, string?])[], at: string, not = "") => {
      const got = list.find(([v, , path]) => fine(v) && (!path || path !== not));
      need(!!got, `기준 ${at}의 오류가 다른 답에 이르지 않습니다.`);
      return { text: `${got![1]} 합을 $${ft(got![0])}$로 구했다.`, path: got![2] ?? "" };
    };
    const lone = P * (B + C) - r ? (P * A) / (r - P * (B + C)) : NaN;
    // «α²=P 로 봄»과 «우변에 k 를 곱하지 않음»은 같은 식 Pφ=r 에 이른다. 둘이 한 문항의 두 기준에 함께 쓰이지 않게 한다.
    const slip1 = pickSlip(
      [
        [C && real(lone) ? lone : NaN, `$${times1(C, "y^2")}$에 $y=kx$를 넣을 때 $k^2x^2$ 대신 $kx^2$으로 써서 $k$의 일차방정식을 얻고,`],
        [P > 0 ? cut([P * C, P * B, P * A - r], () => true) : NaN, `$\\beta=k\\alpha$를 쓰지 않고 $\\alpha\\beta=${P}$를 $\\alpha^2=${P}$로 보아 $${left}=${r}$을 풀고, 얻은 $k$를 모두 더해`, "P-phi=r"],
        [B ? cut([P * C, -r, P * (A + B)], real) : NaN, `$${times1(B, "xy")}$에 $y=kx$를 넣을 때 $k$를 빠뜨려 $${times1(B, "x^2")}$으로 쓰고,`],
      ],
      "1",
    );
    const slip2 = pickSlip(
      [
        [cut([P * C, P * B + r, P * A], real), `$${left}=${times1(r, "k")}$를 정리할 때 우변의 $${times1(r, "k")}$를 옮기면서 부호를 바꾸지 않아`],
        [cut([P * C, P * B, P * A - r], real), `양변에 $k$를 곱할 때 우변의 $${r}$에는 곱하지 않아 $${left}=${r}$로 세워`, "P-phi=r"],
        [cut([P * C, P * B - r, -P * A], real), `$${left}=${times1(r, "k")}$를 전개하여 정리할 때 상수항 $${P * A}$의 부호를 거꾸로 써서`],
      ],
      "2",
      slip1.path,
    );
    const squareK = live.filter((k) => Number.isInteger(P / k) && square(P / k));
    const slip3 = pickSlip(
      [
        [dead.length ? ks[0] + ks[1] : NaN, `$\\alpha^2>0$인지 확인하지 않고 $k=${dead[0]}$까지 더해`],
        [
          squareK.length && squareK.length < live.length ? squareK.reduce((a, b) => a + b, 0) : NaN,
          "$\\alpha$가 정수이어야 한다고 보아 $\\alpha^2$이 제곱수가 아닌 $k$를 버리고",
        ],
      ],
      "3",
    );
    const direct = B
      ? ` 둘째 식에 $xy=${P}$를 바로 넣어 $${xy([A, 0, C, 0, 0, 0])}=${r - B * P}$로 고친 뒤 $y=kx$를 넣어도 된다.`
      : "";
    return {
      branch: dead.length ? "한 값을 버림" : "두 값 모두 맞음",
      slots: [xy(Q), r, P],
      answer: `$${answer}$`,
      steps: [
        "첫째 식을 둘째 식에 대입하면 $x^2$의 항만 남는다. 해 $(\\alpha, \\beta)$에서 $\\beta=k\\alpha$이므로 $\\alpha\\beta$의 조건을 $\\alpha^2$의 식으로 바꾸어 $k$의 방정식을 세운다.",
        [
          `첫째 식을 둘째 식에 대입하면 $${putY(Q, "kx")}=${r}$, 곧 $(${phi})x^2=${r}$이다. 해에서 $\\beta=k\\alpha$이므로 $\\alpha\\beta=k\\alpha^2=${P}$, 곧 $\\alpha^2=${overK}$이다.`,
          `$(${phi})x^2=${r}$은 세웠으나 $\\alpha\\beta$의 조건을 $\\alpha^2$의 식으로 나타내지 못했다.`,
          `$\\alpha^2=\\dfrac{${r}}{${phi}}$로 놓고 $\\alpha\\beta=k\\alpha^2$에 넣어 $\\dfrac{${times1(r, "k")}}{${phi}}=${P}$로 세워도 된다.${direct}`,
          slip1.text,
        ],
        [
          `$\\alpha^2=${overK}$를 $(${phi})\\alpha^2=${r}$에 넣고 양변에 $k$를 곱하면 $${left}=${times1(r, "k")}$이고, 정리하면 ${text}이므로 ${either("k", ks)}이다.`,
          "$k$에 대한 이차방정식을 세웠으나 풀지 못했다.",
          `$\\dfrac{${times1(r, "k")}}{${phi}}=${P}$의 양변에 $${phi}$를 곱해도 같은 이차방정식이 나온다.${direct ? " $xy$의 값을 둘째 식에 바로 넣은 길에서도 같은 이차방정식이 나온다." : ""}`,
          slip2.text,
        ],
        [
          [
            `$\\alpha$가 실수이려면 $\\alpha^2=${overK}$가 양수이어야 하므로 $k$는 ${sign}이어야 한다.`,
            ...dead.map((k) => `$k=${k}$이면 $\\alpha^2=${ft(P / k)}$로 음수가 되어 실수인 해가 없으므로 버린다.`),
            ...live.map((k) => `$k=${k}$이면 $\\alpha^2=${ft(P / k)}$로 양수이므로 실수인 해가 있다.`),
          ].join(" "),
          "$k$의 두 값은 구했으나 각 값에서 실수인 해가 있는지 확인하지 않았다.",
          `$k$의 값을 $(${phi})x^2=${r}$에 넣어 $x^2$의 값이 양수인지 확인해도 된다.`,
          slip3.text,
        ],
        live.length > 1
          ? `따라서 조건을 만족시키는 $k$의 값은 $${live[0]}$, $${live[1]}$이고, 그 합은 $${answer}$이다.`
          : `따라서 조건을 만족시키는 $k$의 값은 $${answer}$뿐이므로 구하는 합은 $${answer}$이다.`,
      ],
    };
  },
  check([quad, r, p]) {
    const P = Number(p);
    const g = side(`${quad}=${r}`);
    const poly = put(g, "y", E("kx"));
    const phi = coef(poly, "x", 2);
    const kEq = minus(times(n(P), phi), times(n(Number(r)), E("k")));
    const ks = quadRoots(kEq, "k").filter(isReal);
    need(ks.length === 2, "k의 값이 둘이 아닙니다.");
    const live = ks.filter((k) => P / size(k) > 0);
    need(live.length >= 1, "조건을 만족시키는 k가 없습니다.");
    return res(
      live.reduce((s, v) => plus(s, v)),
      [times(phi, E("x^2"))],
      ks.map((k) => eq("k", k)),
      live.map((k) => eq("k", k)),
    );
  },
});

export const x19Extra: readonly HighSpec[] = [
  valuesFromRatio,
  pairsByFraction,
  twoDigitNumber,
  fieldWithPath,
  gapSquares,
  productBySquareSum,
  rootRatio,
  slopeByProduct,
];
