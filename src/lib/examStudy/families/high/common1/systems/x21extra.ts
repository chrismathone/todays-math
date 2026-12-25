/**
 * HC10221 인수분해가 되지 않는 연립이차방정식 — 확장 판의 새 구조.
 *
 * 공개한 유형과 판단이 다른 것만 둔다(후보와 버린 까닭은 보고서 `high-common1-expand-o-20261224.md`).
 * - x²-y²과 xy가 주어질 때 (x²+y²)²=(x²-y²)²+4x²y²으로 x²+y²을 먼저 구하기(음수인 값을 버린다)
 * - xy항의 계수만 다른 두 대칭식을 빼서 xy와 x²+y²을 얻고, x+y와 x-y의 부호를 짝지어 네 해를 모두 구하기
 * - 상수항을 없앤 식으로 x:y를 정한 뒤 한 경우를 버리고 x²+y²의 값을 구하기
 *
 * 원과 직선이라는 말, 이차부등식, 연립부등식은 쓰지 않는다.
 */
import { eq, n, need, plus, res, times } from "../../check";
import { seat } from "../../more";
import { spec, type HighSpec } from "../../spec";
import { grid, nonzero, span, spread } from "../grid";
import { pairsText, side, size } from "./check";
import { SYSTEM, ft, pts, sgn, slips, times1, xy } from "./kit";
import { FACTOR, SUBST, realPairs } from "./s19a";
import { kOf, lf, lineT } from "./s20a";
import { SUM_PRODUCT, atQ, homoInto, noConstant, unfactored } from "./s21a";
import { lonePair, steady, systemKey } from "./xkit";

type N = number;
const pick = <T>(list: readonly T[], salt: string, cap = 3000): T[] =>
  spread(list, salt).slice(0, cap);
/** 열쇠를 구하다 던지면 «!»로 시작하는 열쇠(고르지 않는다) */
const keys =
  <A extends unknown[]>(f: (...a: A) => string[]) =>
  (...a: A) => {
    try {
      return f(...a);
    } catch (err) {
      return [`!${(err as Error).message}`];
    }
  };
/** 괄호가 필요한 음수 */
const par = (v: N) => (v < 0 ? `(${v})` : `${v}`);

/* ── 응용 단답형: x²-y²과 xy ── */
const squaresDiff = spec({
  key: "positive-x-pair-from-difference-of-squares-and-product",
  format: "단답형",
  // 검토 12-24: 새 유형은 응용으로 옮긴다.
  difficulty: "응용",
  title: "x²-y²과 xy의 값으로 x²+y²을 먼저 구하여 푸는 연립방정식",
  ability: "reasoning",
  plan: "(x²+y²)²=(x²-y²)²+4x²y²으로 x²+y²의 값을 구하고(음수인 값은 버린다), 첫째 식과 더하고 빼서 x², y²을 얻은 뒤 xy의 부호로 x, y의 부호를 짝짓는다.",
  why: "두 식 모두 인수분해되지 않고 대입하면 사차방정식이 되므로, 제곱의 합과 차, 곱 사이의 관계로 x²+y²을 먼저 얻어야 한다. x²+y²≥0과 xy의 부호, 두 조건으로 경우를 줄인다.",
  concepts: [3],
  pre: [SUM_PRODUCT, SUBST],
  prompt: `연립방정식 $${SYSTEM}$의 해 가운데 $x$, $y$가 모두 실수이고 $x>0$인 해에서 $x+y$의 값을 구하시오.`,
  args: [],
  more: {
    domain:
      "x>0인 해 (p, q)의 p는 1~9, q는 ±1~9(|p|≠|q|), x²+y²=p²+q²은 100 이하",
    when: "x+y가 0이 아니고, x²-y²과 xy의 값이 답과 다르다.",
    branch: "x²이 y²보다 큼 / 작음",
    load: "x²+y² 100 이하",
    each: () =>
      pick(
        grid(span(1, 9), nonzero(9)).filter(
          ([p, q]) =>
            p !== Math.abs(q) &&
            p * p + q * q <= 100 &&
            p + q !== 0 &&
            ![p * p - q * q, p * q].includes(p + q),
        ),
        "squares-difference",
      ),
    same: keys((p: N, q: N) => [
      systemKey([`x^2-y^2=${p * p - q * q}`, `xy=${p * q}`]),
    ]),
    count: 4,
  },
  make(p: N, q: N) {
    const [A, B, C] = [p * p - q * q, p * q, p * p + q * q];
    need(p > 0 && p !== Math.abs(q) && p + q !== 0, "조건이 맞지 않습니다.");
    return {
      branch: A > 0 ? "x²이 y²보다 큼" : "x²이 y²보다 작음",
      slots: [`x^2-y^2=${A}`, `xy=${B}`],
      answer: `$${p + q}$`,
      steps: [
        `$(x^2+y^2)^2=(x^2-y^2)^2+4x^2y^2=${par(A)}^2+4\\times ${par(B)}^2=${C * C}$이므로 $x^2+y^2=${C}$ 또는 $x^2+y^2=${-C}$이다. $x$, $y$가 실수이면 $x^2+y^2\\ge 0$이므로 $x^2+y^2=${C}$이다.`,
        `이 식과 첫째 식을 더하면 $2x^2=${C + A}$이므로 $x^2=${p * p}$이고, 빼면 $2y^2=${C - A}$이므로 $y^2=${q * q}$이다.`,
        `$xy=${B}$${B > 0 ? "가 양수이므로 $x$와 $y$의 부호가 같다" : "가 음수이므로 $x$와 $y$의 부호가 다르다"}. 따라서 실수인 해는 ${pts(
          [
            [p, q],
            [-p, -q],
          ],
        )}이다.`,
        `$x>0$인 해는 $(${p}, ${q})$이므로 $x+y=${p + q}$이다.`,
      ],
    };
  },
  check([a, b]) {
    const pairs = realPairs(side(String(a)), side(String(b)));
    const pos = pairs.filter(([x]) => size(x) > 0);
    need(pos.length === 1, "x>0인 실수인 해가 하나가 아닙니다.");
    const [[x, y]] = pos;
    return res(plus(x, y), [
      eq("x^2+y^2", plus(times(x, x), times(y, y))),
      eq("x^2", times(x, x)),
      eq("y^2", times(y, y)),
    ]);
  },
});

/* ── 응용 서술형: xy항의 계수만 다른 두 대칭식 ── */
const twoSymmetric = spec({
  key: "all-pairs-from-two-symmetric-forms-differing-in-xy",
  format: "서술형",
  difficulty: "응용",
  title: "xy항의 계수만 다른 두 대칭식을 빼서 푸는 연립방정식의 모든 해",
  ability: "calculation",
  plan: "두 식을 빼서 xy의 값을 얻고 한 식에 넣어 x²+y²의 값을 구한다. (x+y)²과 (x-y)²의 값으로 x+y, x-y를 정하고 부호를 짝지어 네 해를 구한다.",
  why: "두 식 모두 인수분해되지 않지만 x², y²의 계수가 같으므로 빼면 xy항만 남는다. 그 뒤에는 합과 차의 제곱으로 푼다.",
  concepts: [3],
  pre: [SUM_PRODUCT, SUBST],
  prompt: `연립방정식 $${SYSTEM}$의 해를 모두 구하시오. 이때 해는 순서쌍 $(x, y)$로 쓰시오. 그 과정을 서술하시오.`,
  args: [],
  more: {
    domain:
      "xy항의 계수 a>b는 -3~3(±2 제외), 한 해 (p, q)의 p는 2~7, q는 ±1~(p-1)",
    when: "두 식이 모두 인수분해되지 않는다(풀이 함수가 확인한다).",
    branch: "xy가 양수 / 음수",
    load: "x²+y² 50 이하",
    each: () =>
      pick(
        grid(
          [-3, -1, 0, 1, 3],
          [-3, -1, 0, 1, 3],
          span(2, 7),
          nonzero(6),
        ).filter(
          ([a, b, p, q]) => a > b && Math.abs(q) < p && p * p + q * q <= 50,
        ),
        "two-symmetric",
      ),
    same: keys((a: N, b: N, p: N, q: N) => [
      systemKey([
        `${xy([1, a, 1, 0, 0, 0])}=${p * p + q * q + a * p * q}`,
        `${xy([1, b, 1, 0, 0, 0])}=${p * p + q * q + b * p * q}`,
      ]),
    ]),
    count: 4,
  },
  make(a: N, b: N, p: N, q: N) {
    const [S, P] = [p * p + q * q, p * q];
    const [E1, E2] = [S + a * P, S + b * P];
    const slots = [
      `${xy([1, a, 1, 0, 0, 0])}=${E1}`,
      `${xy([1, b, 1, 0, 0, 0])}=${E2}`,
    ];
    unfactored(...slots);
    need(E1 !== 0 && E2 !== 0, "우변이 0입니다.");
    const [u, d] = [p + q, p - q];
    const list: [N, N][] = [
      [p, q],
      [q, p],
      [-q, -p],
      [-p, -q],
    ];
    const cases = [
      [u, d],
      [u, -d],
      [-u, d],
      [-u, -d],
    ].map(
      ([s, t]) =>
        `$x+y=${s}$, $x-y=${t}$이면 $x=${(s + t) / 2}$, $y=${(s - t) / 2}$`,
    );
    return {
      branch: P > 0 ? "xy가 양수" : "xy가 음수",
      slots,
      answer: pts(list),
      steps: [
        "두 식의 $x^2$, $y^2$의 계수가 같으므로 빼서 $xy$항만 남긴다.",
        [
          `첫째 식에서 둘째 식을 빼면 $${times1(a - b, "xy")}=${E1 - E2}$이므로 $xy=${P}$이다. 이것을 첫째 식에 대입하면 $x^2+y^2=${S}$이다.`,
          "두 식을 빼서 $xy$의 값을 구했으나 $x^2+y^2$의 값을 구하지 못했다.",
          "두 식에 적당한 수를 곱하여 빼서 $xy$항을 없애고 $x^2+y^2$의 값을 먼저 구해도 된다.",
          `두 식을 뺄 때 우변을 $${E1}+${par(E2)}$로 써서 $xy=${ft((E1 + E2) / (a - b))}$로 보았다.`,
        ],
        [
          `$(x+y)^2=x^2+y^2+2xy=${S}${sgn(2 * P)}=${u * u}$이므로 $x+y=${u}$ 또는 $x+y=${-u}$이고, $(x-y)^2=x^2+y^2-2xy=${S}${sgn(-2 * P)}=${d * d}$이므로 $x-y=${d}$ 또는 $x-y=${-d}$이다.`,
          "$(x+y)^2$의 값을 구했으나 $x+y$와 $x-y$의 값을 모두 구하지 못했다.",
          `$x+y=u$, $xy=${P}$로 놓고 $x$, $y$를 $t$에 대한 이차방정식 $t^2-ut${sgn(P)}=0$의 두 근으로 보아 구해도 된다.`,
          `$(x-y)^2$을 $x^2+y^2+2xy$로 계산하여 $x-y=${u}$ 또는 $x-y=${-u}$로 보았다.`,
        ],
        [
          `${cases.join(", ")}이다.`,
          "$x+y$와 $x-y$의 값을 구했으나 부호를 짝지은 네 경우를 모두 풀지 못했다.",
          "$x+y$의 값마다 $x$, $y$를 두 근으로 하는 이차방정식을 풀어도 된다.",
          `$x+y$와 $x-y$가 모두 양수인 경우만 풀어 해를 $(${p}, ${q})$ 하나로 보았다.`,
        ],
        `따라서 연립방정식의 해는 ${pts(list)}이다.`,
      ],
    };
  },
  check([f, g]) {
    const pairs = realPairs(side(String(f)), side(String(g)));
    need(pairs.length === 4, "해가 네 쌍이 아닙니다.");
    const [[x0, y0]] = pairs;
    const sums = [
      ...new Map(
        pairs.map(([x, y]) => [String(size(plus(x, y))), plus(x, y)]),
      ).values(),
    ];
    const gaps = [
      ...new Map(
        pairs.map(([x, y]) => [
          String(size(plus(x, times(y, n(-1))))),
          plus(x, times(y, n(-1))),
        ]),
      ).values(),
    ];
    return res(
      pairsText(pairs),
      [
        eq("xy", times(x0, y0)),
        eq("x^2+y^2", plus(times(x0, x0), times(y0, y0))),
      ],
      [...sums.map((v) => eq("x+y", v)), ...gaps.map((v) => eq("x-y", v))],
      pairs.map(([x]) => eq("x", x)),
    );
  },
});

/**
 * 상수항의 부호가 달라 첫째 식에 곱하는 수가 음수일 때(«양변에 $-2$를 곱하여 빼면»)는 더하는 글로 쓴다(검토 126 ~ 130).
 * |mf|·Q1 + mg·Q2 = |mf|c1 + mg·c2 = 0 이다.
 */
function addCut(
  Q1: readonly N[],
  Q2: readonly N[],
  mf: N,
  mg: N,
  H: readonly N[],
): string {
  const f = -mf;
  const sum = [0, 1, 2].map((i) => f * Q1[i] + mg * Q2[i]);
  const how =
    f === 1 && mg === 1
      ? "두 식을 더하면"
      : f === 1
        ? `둘째 식의 양변에 $${mg}$를 곱하여 첫째 식에 더하면`
        : mg === 1
          ? `첫째 식의 양변에 $${f}$를 곱하여 둘째 식에 더하면`
          : `첫째 식의 양변에 $${f}$를, 둘째 식의 양변에 $${mg}$를 곱하여 더하면`;
  const same = sum.every((v, i) => v === H[i]);
  return `${how} $${xy([...sum, 0, 0, 0])}=0$${same ? "" : `, 곧 $${xy([...H, 0, 0, 0])}=0$`}`;
}

/* ── 기본 객관식: 상수항을 없애 x:y를 정하고 한 경우를 버리기 ── */
const ratioSquares: HighSpec = spec({
  key: "square-sum-of-real-pairs-after-cancelling-constants",
  format: "객관식",
  // 검토 12-24: 한 번 빼고 한 경우를 버리는 것뿐이라 응용보다 쉽다 — 기본으로 옮긴다.
  difficulty: "기본",
  title:
    "상수항을 없앤 식으로 x를 y의 식으로 나타내고, 실수인 해가 없는 경우를 버려 구한 x²+y²",
  ability: "reasoning",
  plan: "두 식의 상수항을 없애 인수분해하여 x=ay의 두 경우를 얻고, 각 경우를 한 식에 대입하여 y²의 값이 음수인 경우를 버린 뒤 x²+y²=(a²+1)y²을 계산한다.",
  why: "두 경우 가운데 하나는 y²이 음수가 되어 실수인 해가 없으므로, 그 경우를 버려야 x²+y²의 값이 하나로 정해진다.",
  concepts: [2],
  pre: [FACTOR, SUBST],
  prompt: `연립방정식 $${SYSTEM}$에서 $x$, $y$가 실수일 때, $x^2+y^2$의 값은?`,
  args: [],
  more: {
    domain:
      "첫째 식 x²+bxy+cy²의 b는 -3~3, c는 ±1~3, 둘째 식 px²+qxy+ry²의 p는 1~2, q는 -3~3, r는 ±1~3, 실수인 해 (at, t)의 a는 ±1~3, t는 1~3",
    when: "상수항을 없앤 식이 정수 계수의 두 일차식으로 나누어지고, 다른 경우는 y²이 음수다(풀이 함수가 확인한다).",
    branch: "버리는 경우의 x:y가 양수 / 음수",
    load: "계수의 절댓값 3 이하",
    each: () =>
      pick(
        [-3, -2, -1, 0, 1, 2, 3].flatMap((b1) =>
          [-3, -2, -1, 1, 2, 3].flatMap((c1) =>
            grid([1, 2], span(-3, 3), nonzero(3), nonzero(3), span(1, 3)).map(
              ([p, q, r, a, t]) =>
                [[1, b1, c1], [p, q, r], a, t] as [N[], N[], N, N],
            ),
          ),
        ),
        "ratio-squares",
        60000,
      )
        .filter((args) => {
          try {
            ratioSquares.make(...args, 0);
            return true;
          } catch {
            return false;
          }
        })
        .map((args) => [...args, seat(args)] as [N[], N[], N, N, N]),
    // 한 식에 xy항이 없으면 다른 식의 xy의 계수의 부호를 바꾸어도(y를 -y로) x²+y²이 그대로다 — 그런 조건을 버린다.
    // 보기에서 부호만 다른 짝이 정답과 그 부호를 바꾼 값뿐인 조건도 버린다.
    audit: (...a: unknown[]): string | false =>
      (steady(ratioSquares) as (...v: unknown[]) => string | false)(...a) ||
      (lonePair(ratioSquares) as (...v: unknown[]) => string | false)(...a),
    same: keys((Q1: N[], Q2: N[], a: N, t: N) => [
      systemKey([
        `${xy([...Q1, 0, 0, 0])}=${atQ(Q1, a * t, t)}`,
        `${xy([...Q2, 0, 0, 0])}=${atQ(Q2, a * t, t)}`,
      ]),
    ]),
    count: 4,
  },
  make(Q1: N[], Q2: N[], a: N, t: N, under: N) {
    const [c1, c2] = [atQ(Q1, a * t, t), atQ(Q2, a * t, t)];
    need(c1 !== 0 && c2 !== 0, "상수항이 0입니다.");
    const slots = [
      `${xy([...Q1, 0, 0, 0])}=${c1}`,
      `${xy([...Q2, 0, 0, 0])}=${c2}`,
    ];
    unfactored(...slots);
    const cut = noConstant(Q1, c1, Q2, c2);
    need(
      cut.lines.includes(a) && cut.lines[0] !== cut.lines[1],
      "주어진 해의 일차식이 아닙니다.",
    );
    const b = cut.lines.find((r) => r !== a)!;
    const Kb = kOf(Q1, b);
    need(Number.isInteger(c1 / kOf(Q1, a)), "y²이 정수가 아닙니다.");
    need(c1 / Kb < 0, "다른 경우에도 실수인 해가 있습니다.");
    const ans = (a * a + 1) * t * t;
    const bad = c1 / Kb;
    // 검토 126 ~ 130: x²+y² 은 음수일 수 없어 음수인 보기는 풀지 않고 지워진다 — 양수인 값만 보기로 쓴다.
    const slip = [
      [t * t, "$y^2$의 값을 $x^2+y^2$의 값으로 썼다."],
      [a * a * t * t, "$x^2$의 값을 $x^2+y^2$의 값으로 썼다."],
      [
        (b * b + 1) * bad,
        `$y^2$이 음수인 경우 $${lineT(b)}$를 버리지 않고 그 경우의 값을 구했다.`,
      ],
      [
        ans + (b * b + 1) * bad,
        "실수인 해가 없는 경우까지 두 경우의 값을 더했다.",
      ],
      [(a * a - 1) * t * t, "$x^2+y^2$ 대신 $x^2-y^2$의 값을 구했다."],
      [2 * a * t * t, "$x^2+y^2$ 대신 $2xy$의 값을 구했다."],
      [(a + 1) * (a + 1) * t * t, "$x^2+y^2$ 대신 $(x+y)^2$의 값을 구했다."],
      [(a - 1) * (a - 1) * t * t, "$x^2+y^2$ 대신 $(x-y)^2$의 값을 구했다."],
      [2 * ans, "실수인 해 두 쌍의 $x^2+y^2$의 값을 더했다."],
      [c1, "첫째 식의 우변을 $x^2+y^2$의 값으로 보았다."],
      [c2, "둘째 식의 우변을 $x^2+y^2$의 값으로 보았다."],
      [
        -(b * b + 1) * bad,
        `$${lineT(b)}$인 경우의 $y^2=${ft(bad)}$을 $y^2=${ft(-bad)}$로 잘못 보아 그 경우의 값을 구했다.`,
      ],
    ].filter(([w]) => Number.isInteger(w as N) && (w as N) > 0) as [
      N,
      string,
    ][];
    return {
      branch: b > 0 ? "버리는 경우의 x:y가 양수" : "버리는 경우의 x:y가 음수",
      slots,
      answer: `$${ans}$`,
      steps: [
        `${cut.mf < 0 ? addCut(Q1, Q2, cut.mf, cut.mg, cut.H) : cut.text}이다.`,
        `좌변을 인수분해하면 $(${lf(cut.lines[0])})(${lf(cut.lines[1])})=0$이므로 $${lineT(cut.lines[0])}$ 또는 $${lineT(cut.lines[1])}$이다.`,
        `$${lineT(b)}$를 첫째 식에 대입하면 ${homoInto(Q1, b, c1)}이고, $y^2$이 음수이므로 실수인 해가 없다.`,
        `$${lineT(a)}$를 첫째 식에 대입하면 ${homoInto(Q1, a, c1)}이므로 $x^2=${times1(a * a, "y^2")}=${a * a * t * t}$이다.`,
        `따라서 $x^2+y^2=${a * a * t * t}+${t * t}=${ans}$이다.`,
      ],
      wrong: slips(ans, slip, under),
    };
  },
  check([f, g]) {
    const pairs = realPairs(side(String(f)), side(String(g)));
    need(pairs.length > 0, "실수인 해가 없습니다.");
    const vs = [
      ...new Set(pairs.map(([x, y]) => size(plus(times(x, x), times(y, y))))),
    ];
    need(vs.length === 1, "x²+y²의 값이 하나로 정해지지 않습니다.");
    const [[x, y]] = pairs;
    return res(plus(times(x, x), times(y, y)), [eq("x^2", times(x, x))]);
  },
});

export const x21Extra: readonly HighSpec[] = [
  squaresDiff,
  twoSymmetric,
  ratioSquares,
];
