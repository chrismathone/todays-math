import { mark, requireCondition } from "./foundations/shared";
import { range, response } from "./lessons/shared";
import type { ReasoningFamily } from "./types";

const section = "수의 대소관계";
const tex = String.raw;

function fraction(numerator: number, denominator: number) {
  const sign = numerator < 0 ? "-" : "";
  return tex`${sign}\frac{${Math.abs(numerator)}}{${denominator}}`;
}

function orderPrompt(
  d: number,
  upperA: number,
  lowerB: number,
  openA: boolean,
) {
  return tex`두 음의 유리수 $a$, $b$의 절댓값 범위가 다음과 같다.
$${fraction(upperA - 2, d)}<|a|${openA ? "<" : "\\le"}${fraction(upperA, d)}$, $${fraction(2 * lowerB, 2 * d)}\le |b|\le ${fraction(upperA + 3, d)}$
각 범위에서 값을 어떻게 정해도 $a>b$라는 주장이 옳은지 판단하시오. $a>b$, $a=b$, $a<b$ 중 가능한 관계를 모두 쓰시오. $a=b$ 또는 $a<b$가 가능하면 해당하는 관계마다 예를 하나씩 쓰시오.`;
}

function orderAnswer(canGreater: boolean, canEqual: boolean, canLess: boolean) {
  const relations = [
    ...(canGreater ? ["$a>b$"] : []),
    ...(canEqual ? ["$a=b$"] : []),
    ...(canLess ? ["$a<b$"] : []),
  ].join(", ");
  return tex`주장은 ${canGreater && !canEqual && !canLess ? "옳다" : "옳지 않다"}. 가능한 관계는 ${relations}이다.`;
}

function readOrder(content: string) {
  const match =
    /\|a\|(<|\\le)\\frac\{(\d+)\}\{(\d+)\}\$, \$\\frac\{(\d+)\}\{(\d+)\}\\le \|b\|/.exec(
      content,
    );
  requireCondition(match !== null);
  const [, delimiter, upperA, base, lowerB, secondBase] = match;
  const d = Number(base);
  const hi = Number(upperA);
  const lo = Number(lowerB) / 2;
  const open = delimiter === "<";
  requireCondition(
    Number.isInteger(lo) &&
      lo > hi - 2 &&
      lo < hi + 3 &&
      hi > 2 &&
      d >= 2 &&
      d <= 12 &&
      Number(secondBase) === 2 * d &&
      content === orderPrompt(d, hi, lo, open),
  );
  return { d, hi, lo, open };
}

const compareNegativeRanges: ReasoningFamily = {
  id: "reasoning-m1-lower-rational-order-negative-bounds",
  grade: "중1",
  section,
  difficulty: "심화하",
  directSelectionOnly: true,
  title: "두 음수의 절댓값 범위로 가능한 대소관계 판단하기",
  insight:
    "음수의 대소는 절댓값의 대소와 반대이다. 두 절댓값 범위가 떨어져 있는지, 닿거나 겹치는지 확인하고 닿는 끝값을 실제로 고를 수 있는지 판단한다.",
  cases: (
    [
      [4, 3],
      [5, 4],
      [6, 5],
      [7, 5],
      [8, 7],
      [9, 7],
    ] as const
  ).flatMap(([d, hi]) =>
    (
      [
        [1, false],
        [0, true],
        [0, false],
        [-1, false],
      ] as const
    ).map(([offset, open]) => {
      const lo = hi + offset;
      const canEqual = offset < 0 || (offset === 0 && !open);
      const canLess = offset < 0;
      const aUpper = fraction(hi, d);
      const bLower = fraction(lo, d);
      const bUpper = fraction(hi + 3, d);
      const found = orderAnswer(true, canEqual, canLess);
      const compare = offset > 0 ? "<" : offset === 0 ? "=" : ">";
      const endpointReason =
        offset > 0
          ? tex`$|a|\le ${aUpper}<${bLower}\le |b|$이므로 어떤 값을 골라도 $|a|<|b|$이다.`
          : open
            ? tex`두 범위가 $${aUpper}$에서 닿지만 $|a|$는 이 값을 가질 수 없다. $|a|<${aUpper}= ${bLower}\le |b|$이므로 $|a|<|b|$이다.`
            : offset === 0
              ? tex`$|a|\le ${aUpper}= ${bLower}\le |b|$이므로 $|a|>|b|$인 경우는 없다. 두 절댓값 모두 공통 끝값 $${bLower}$를 가질 수 있다.`
              : tex`$${bLower}$는 $|a|$의 범위 안에도 있으므로 두 절댓값이 $${bLower}$로 같을 수 있다. 또한 $|a|=${aUpper}$, $|b|=${bLower}$로 정할 수 있고 이때 $|a|>|b|$이다.`;
      const witnesses = [
        ...(canEqual
          ? [tex`$a=b=${fraction(-lo, d)}$로 정하면 두 범위를 모두 만족한다.`]
          : []),
        ...(canLess
          ? [
              tex`$a=${fraction(-hi, d)}$, $b=${fraction(-lo, d)}$로 정하면 두 범위를 모두 만족하고 $a<b$이다.`,
            ]
          : []),
      ];
      return {
        parameters: { d, hi, lo, open },
        branch:
          offset > 0
            ? "범위가 떨어져 있음"
            : open
              ? "맞닿은 끝값을 한쪽에서 제외함"
              : offset === 0
                ? "맞닿은 끝값을 양쪽에서 포함함"
                : "범위 내부가 겹침",
        content: orderPrompt(d, hi, lo, open),
        ...response(
          found,
          "두 범위는 각각 $a$와 $b$를 나타내는 점에서 원점까지 잰 거리의 범위이다.",
          mark(
            "두 수가 모두 음수이므로 원점에서 더 멀리 있는 수가 수직선에서 더 왼쪽에 놓인다. 따라서 절댓값이 큰 수가 작고, 두 절댓값이 같으면 두 수는 같다.",
            "두 수가 원점 왼쪽에 놓인다는 점을 밝혔으나 거리와 수의 대소관계를 연결하지 않았다.",
            "두 음수가 놓일 수 있는 수직선의 방향으로 비교해도 된다.",
            "음수의 대소와 절댓값의 대소가 같은 순서라고 했다.",
          ),
          mark(
            tex`$|b|$의 아래끝은 $${fraction(2 * lo, 2 * d)}=${bLower}$이고 $|a|$의 위끝은 $${aUpper}$이다. 두 끝값은 $${aUpper}${compare}${bLower}$의 관계이다. ${endpointReason}`,
            "두 범위의 맞닿는 쪽 끝값을 골라 바르게 비교했으나 포함 여부나 가능한 관계를 다 판단하지 않았다.",
            "주어진 분수의 분모를 같게 고쳐 끝값을 비교해도 된다.",
            "부등호에 등호가 없는 끝값도 그 범위에서 고를 수 있다고 했다.",
          ),
          mark(
            tex`한편 $|b|=${bUpper}$로 두면 이 값이 $|a|$의 위끝보다 크므로 $a>b$인 경우는 있다. ${witnesses.length ? witnesses.join(" ") : "두 절댓값이 같아지거나 $|a|$가 더 커질 수 없으므로 다른 관계는 불가능하다."}`,
            canEqual
              ? "가능한 반례의 대소관계를 찾았으나 두 범위를 만족하는 예를 완성하지 않았다."
              : "어느 한 관계가 불가능하다는 이유를 바르게 밝혔다.",
            canEqual
              ? "같은 관계를 나타내고 두 범위를 각각 만족하는 다른 예도 인정한다."
              : "음수 $a$, $b$가 놓이는 범위를 수직선에 정확히 표시해 다른 관계를 배제해도 된다.",
            "한쪽 범위를 벗어나는 값을 예로 들거나 한 예를 보고 항상 성립한다고 결론 내렸다.",
          ),
          found,
        ),
      };
    }),
  ),
  solve(content, figure) {
    requireCondition(figure === undefined);
    const { hi, lo, open } = readOrder(content);
    // Both ranges have endpoints on the same 1/d grid. Further subdividing
    // each step leaves distinct interior samples even in the narrowest overlap.
    const aTicks = range(-3 * hi + Number(open), -3 * (hi - 2) - 1);
    const bTicks = range(-3 * (hi + 3), -3 * lo);
    return orderAnswer(
      aTicks.some((a) => bTicks.some((b) => a > b)),
      aTicks.some((a) => bTicks.includes(a)),
      aTicks.some((a) => bTicks.some((b) => a < b)),
    );
  },
  methodEvidence(content) {
    readOrder(content);
    return [
      ["원점", "절댓값이 큰 수가 작고"],
      ["아래끝", "위끝", "두 끝값"],
      ["$a>b$인 경우"],
    ];
  },
};

function denominatorPrompt(k: number, other: number, negative: boolean) {
  const left = negative ? fraction(-1, k) : fraction(1, other);
  const right = negative ? fraction(-1, other) : fraction(1, k);
  return tex`자연수 $m$, $n$에 대하여 분수 $${negative ? "-" : ""}\frac{m}{n}$의 값이 $${left}$보다 크고 $${right}$보다 작다. $n$의 최솟값과 그때의 $m$을 구하시오. 더 작은 분모가 될 수 없는 이유와 최소 분모에서 다른 분자가 될 수 없는 이유를 설명하시오.`;
}

function denominatorAnswer(n: number, m: number) {
  return tex`$n$의 최솟값은 $${n}$이고 그때 $m=${m}$이다.`;
}

function readDenominator(content: string) {
  const match =
    /분수 \$(-?)\\frac\{m\}\{n\}\$의 값이 \$-?\\frac\{1\}\{(\d+)\}\$보다 크고 \$-?\\frac\{1\}\{(\d+)\}\$보다 작다/.exec(
      content,
    );
  requireCondition(match !== null);
  const negative = match[1] === "-";
  const [first, second] = match.slice(2).map(Number);
  const [k, other] = negative ? [first, second] : [second, first];
  requireCondition(
    k >= 2 &&
      k <= 12 &&
      [k + 1, k + 2].includes(other) &&
      content === denominatorPrompt(k, other, negative),
  );
  return { k, other };
}

const leastDenominatorBetweenUnitFractions: ReasoningFamily = {
  id: "reasoning-m1-lower-rational-order-first-denominator-between-unit-fractions",
  grade: "중1",
  section,
  difficulty: "심화하",
  directSelectionOnly: true,
  title: "두 단위분수 사이에 들어가는 분수의 최소 분모",
  insight:
    "부호를 확인해 양의 분수의 대소관계로 바꾼 뒤, 분자가 하나일 때 가능한 분모와 분자가 더 클 때 지켜야 하는 상한을 구분한다.",
  cases: range(2, 9).flatMap((k) =>
    [true, false].flatMap((negative) =>
      [k + 1, k + 2].map((other) => {
        const consecutive = other === k + 1;
        const n = consecutive ? 2 * k + 1 : k + 1;
        const m = consecutive ? 2 : 1;
        const low = fraction(1, other);
        const high = fraction(1, k);
        const found = denominatorAnswer(n, m);
        const positiveRange = negative
          ? tex`두 끝값과 구하는 값이 모두 음수이다. 음수에서는 절댓값이 큰 수가 작으므로 절댓값을 취할 때 대소관계가 반대가 된다. 따라서 $${low}<\frac{m}{n}<${high}$를 만족해야 한다.`
          : tex`$m$, $n$이 모두 자연수이므로 $\frac{m}{n}$은 양수이다. 주어진 범위는 $${low}<\frac{m}{n}<${high}$이다.`;
        return {
          parameters: { k, other, negative },
          branch: consecutive
            ? "분자가 하나이면 후보가 없음"
            : "분자가 하나인 분수로 가능함",
          content: denominatorPrompt(k, other, negative),
          ...response(
            found,
            mark(
              tex`${positiveRange} $m=1$이면 분자가 같을 때 분모가 큰 분수가 작으므로 $${k}<n<${other}$여야 한다. ${consecutive ? "두 끝은 연속한 자연수라 그 사이에 자연수 분모가 없다. 따라서 분자는 $2$ 이상이어야 한다." : tex`가능한 자연수 분모는 $${k + 1}$ 하나이다.`}`,
              "양의 분수로 바꾸어 범위를 바르게 나타냈으나 분자가 하나인 경우를 다 판단하지 않았다.",
              "분자가 하나인 분수들을 분모가 작은 것부터 살펴도 된다.",
              "양의 분수로 바꿀 때 음수의 대소를 그대로 두거나 분모가 큰 쪽을 더 크게 보았다.",
            ),
            "같은 분모에서 가장 작은 분수가 위끝 이상이면, 그 분모를 가진 다른 분수도 모두 위끝 이상이다.",
            mark(
              consecutive
                ? tex`분모 $n$이 $${2 * k}$ 이하이면, $m\ge 2$이므로 $\frac{m}{n}\ge \frac{2}{${2 * k}}=${high}$이다. 이는 위끝보다 작아야 한다는 조건에 어긋난다. 따라서 조건을 만족하는 분모는 $${n}$ 이상이다.`
                : tex`분모 $n$이 $${k}$ 이하이면 $m$이 가장 작은 자연수 $1$이어도 $\frac{m}{n}\ge ${high}$이다. 따라서 분자에 관계없이 위끝보다 작지 않으므로 분모는 $${n}$ 이상이다.`,
              "더 작은 분모에서 분자의 최솟값을 사용해 비교했으나 위끝과 같아지는 경우까지 배제하지 않았다.",
              "분모가 작은 경우에 가능한 가장 작은 분수를 각각 조사하고 위끝과 비교해도 된다.",
              "조건이 엄격한 부등식인데 위끝과 같은 분수를 허용했다.",
            ),
            mark(
              consecutive
                ? tex`$n=${n}$일 때 분자를 $2$로 두면 $${low}=\frac{2}{${2 * other}}<\frac{2}{${n}}<\frac{2}{${2 * k}}=${high}$이다. 분자가 $3$ 이상이면 $\frac{m}{${n}}\ge \frac{3}{${n}}>${high}$이다. 마지막 비교는 통분했을 때 $3\times ${k}=${3 * k}$가 $${n}$보다 크기 때문이다. 따라서 이 분모에서는 $m=2$만 가능하다.`
                : tex`분모 $${n}$에서 분자 $1$은 앞에서 살핀 대로 조건을 만족한다. 분자가 $2$ 이상이면 $\frac{m}{${n}}\ge \frac{2}{${n}}>${high}$이다. 마지막 비교는 통분했을 때 $2\times ${k}=${2 * k}$가 $${n}$보다 크기 때문이다. 따라서 이 분모에서는 $m=1$만 가능하다.`,
              "최소 분모에서 조건을 만족하는 분자를 확인했으나 다른 분자가 불가능한 이유를 쓰지 않았다.",
              "최소 분모에서 분자가 하나 늘어날 때부터 위끝을 넘음을 보여도 된다.",
              "최소 분모 후보가 실제로 두 끝값 사이에 들어가는지 확인하지 않았다.",
            ),
            found,
          ),
        };
      }),
    ),
  ),
  solve(content, figure) {
    requireCondition(figure === undefined);
    const { k, other } = readDenominator(content);
    for (let n = 1; n <= 2 * k + 1; n++) {
      const numerators = range(1, n).filter((m) => m * other > n && m * k < n);
      if (numerators.length === 0) continue;
      requireCondition(numerators.length === 1);
      return denominatorAnswer(n, numerators[0]);
    }
    throw Error("두 끝값 사이의 분수를 확인할 수 없습니다.");
  },
  methodEvidence(content) {
    readDenominator(content);
    return [
      ["분자가 같을 때", "$m=1$"],
      ["위끝보다", "분모"],
      ["통분", "만 가능하다"],
    ];
  },
};

export const m1LowerRationalOrder = [
  compareNegativeRanges,
  leastDenominatorBetweenUnitFractions,
];
