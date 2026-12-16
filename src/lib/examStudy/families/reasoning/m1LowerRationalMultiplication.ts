import { mark, requireCondition } from "./foundations/shared";
import { response } from "./lessons/shared";
import type { ReasoningFamily } from "./types";

const section = "유리수의 곱셈";
const tex = String.raw;
type Fraction = readonly [numerator: number, denominator: number];
type SignPair = readonly [first: number, second: number];

function fraction(numerator: number, denominator: number) {
  return tex`${numerator < 0 ? "-" : ""}\frac{${Math.abs(numerator)}}{${denominator}}`;
}

function readFractions(content: string) {
  return [...content.matchAll(/\$(-?)\\frac\{(\d+)\}\{(\d+)\}\$/g)].map(
    ([, sign, n, d]): Fraction => [(sign ? -1 : 1) * Number(n), Number(d)],
  );
}

function compareValues(comparison: number, reference: string) {
  return comparison === 0
    ? tex`$${reference}$와 같다`
    : tex`$${reference}$보다 ${comparison > 0 ? "크다" : "작다"}`;
}

function betweenPrompt(a: Fraction, b: Fraction) {
  return tex`두 유리수 $a$, $b$의 절댓값은 이 순서대로 $${fraction(...a)}$, $${fraction(...b)}$이다. 곱 $ab$가 두 수 중 작은 수보다 크고 큰 수보다 작도록 부호를 정하려 한다. 가능한 $(a,b)$를 모두 구하시오. 가능한 경우가 없으면 그렇게 판단한 이유를 설명하시오.`;
}

function displayPair(a: Fraction, b: Fraction, [sa, sb]: SignPair) {
  return tex`$\left(${fraction(sa * a[0], a[1])},\,${fraction(sb * b[0], b[1])}\right)$`;
}

function betweenAnswer(a: Fraction, b: Fraction, signs: readonly SignPair[]) {
  return signs.length
    ? tex`가능한 $(a,b)$는 ${signs.map((pair) => displayPair(a, b, pair)).join(", ")}이다.`
    : "곱이 두 수 사이에 놓이는 부호 배치는 없다.";
}

function betweenFacts(content: string) {
  const records = readFractions(content);
  requireCondition(records.length === 2);
  const [a, b] = records;
  requireCondition(
    records.every(([n, d]) => n > 0 && n <= 12 && d >= 2 && d <= 10) &&
      a[0] * b[1] !== b[0] * a[1] &&
      content === betweenPrompt(a, b),
  );
  return { a, b };
}

function witness(a: Fraction, b: Fraction, [sa, sb]: SignPair) {
  const product = fraction(sa * sb * a[0] * b[0], a[1] * b[1]);
  const values = [fraction(sa * a[0], a[1]), fraction(sb * b[0], b[1])];
  if (sa * a[0] * b[1] > sb * b[0] * a[1]) values.reverse();
  return tex`${displayPair(a, b, [sa, sb])}에서는 $${values[0]}<${product}<${values[1]}$이다.`;
}

const productBetweenItsFactors: ReasoningFamily = {
  id: "reasoning-m1-lower-rational-multiplication-between-its-factors",
  grade: "중1",
  section,
  difficulty: "심화하",
  directSelectionOnly: true,
  title: "곱이 두 인수 사이에 놓이는 부호 찾기",
  insight:
    "곱의 부호가 정해지면 어느 인수와 크기를 비교해야 하는지 달라진다. 양의 배율을 $1$과 비교해 곱이 인수 사이에 들어갈 수 있는지 판정한다.",
  cases: [3, 4, 5, 6].flatMap((d) =>
    (
      [
        [-1, -2],
        [-1, 2],
        [1, -2],
        [1, 2],
        [0, -2],
        [-1, 0],
        [0, 2],
        [1, 0],
      ] as const
    ).map(([firstOffset, secondOffset]) => {
      const a: Fraction = [d + firstOffset, d];
      const b: Fraction = [d + 1 + secondOffset, d + 1];
      const signs: SignPair[] = [];
      if (secondOffset < 0) signs.push([-1, 1]);
      if (firstOffset < 0) signs.push([1, -1]);
      if (firstOffset * secondOffset < 0) signs.push([1, 1]);
      const found = betweenAnswer(a, b, signs);
      const alongsideA =
        firstOffset < 0
          ? "사이에 놓인다"
          : firstOffset > 0
            ? "두 수보다 작다"
            : "음수인 인수와 같다";
      const alongsideB =
        secondOffset < 0
          ? "사이에 놓인다"
          : secondOffset > 0
            ? "두 수보다 작다"
            : "음수인 인수와 같다";
      return {
        parameters: { a, b },
        branch:
          signs.length === 2
            ? "두 가지 부호 배치가 가능함"
            : signs.length === 1
              ? "한 가지 부호 배치만 가능함"
              : "조건을 만족하는 부호 배치가 없음",
        content: betweenPrompt(a, b),
        ...response(
          found,
          tex`두 절댓값이 모두 $0$보다 크므로 두 수는 각각 양수 또는 음수이다. $|a|$는 ${compareValues(firstOffset, "1")}. $|b|$는 ${compareValues(secondOffset, "1")}.`,
          mark(
            tex`두 수가 모두 음수이면 곱은 양수여서 두 수보다 크다. 두 수가 모두 양수일 때는 곱하는 수가 $1$보다 작으면 값이 작아지고, $1$보다 크면 값이 커지며, $1$이면 값이 그대로이다. $a$에 $b$를 곱한 값은 ${compareValues(secondOffset, "a")}. $b$에 $a$를 곱한 같은 값은 ${compareValues(firstOffset, "b")}.`,
            "두 수가 모두 음수인 경우를 배제했거나, 두 수가 모두 양수인 경우 곱과 한 인수의 대소를 바르게 비교했다.",
            "같은 부호인 두 경우의 곱을 직접 구해 두 인수와 비교해도 된다.",
            "음수 두 개의 곱도 음수라고 판단하거나 양의 분수를 곱하면 항상 커진다고 판단했다.",
          ),
          mark(
            tex`부호가 다르면 곱은 음수여서 양수인 인수보다 작다. 양수인 인수가 $1$보다 작으면 곱의 절댓값이 음수인 인수의 절댓값보다 작아져 곱이 그 음수보다 크다. 양수인 인수가 $1$이면 곱은 그 음수와 같고, $1$보다 크면 곱은 그 음수보다 작다. 따라서 $a$만 양수이면 곱은 ${alongsideA}. $b$만 양수이면 곱은 ${alongsideB}.`,
            "서로 다른 부호 배치 두 가지에서 곱이 음수임을 확인했거나, 그중 한 배치에서 두 인수와의 대소를 바르게 비교했다.",
            "부호가 다른 두 경우의 곱을 각각 구해 두 인수와 비교해도 된다.",
            "음수 두 개는 절댓값이 큰 쪽이 더 크다고 판단했다.",
          ),
          mark(
            signs.length
              ? tex`조건을 만족하는 경우를 확인하면 ${signs.map((pair) => witness(a, b, pair)).join(" ")} 앞에서 두 부호가 같은 경우와 다른 경우를 모두 살폈으므로 다른 배치는 없다.`
              : "두 부호가 같은 경우와 다른 경우를 모두 살폈다. 어느 경우에도 곱이 작은 인수보다 크고 큰 인수보다 작다는 두 조건을 함께 만족하지 않는다.",
            signs.length
              ? "가능한 부호 배치 하나에서 곱이 두 인수 사이에 있음을 확인했으나 다른 배치까지 빠짐없이 판단하지 않았다."
              : "불가능하다고 판단했지만 같은 부호와 다른 부호에서 각각 불가능한 근거를 모두 제시하지 않았다.",
            "가능한 네 가지 부호 배치를 표에 적고 각 곱의 위치를 표시해도 된다.",
            "곱이 두 인수 중 하나와 같은 경우도 사이에 놓인다고 셌다.",
          ),
          found,
        ),
      };
    }),
  ),
  solve(content, figure) {
    requireCondition(figure === undefined);
    const { a, b } = betweenFacts(content);
    const signs: SignPair[] = [];
    for (const sa of [-1, 1]) {
      for (const sb of [-1, 1]) {
        const left = sa * a[0] * b[1];
        const right = sb * b[0] * a[1];
        const product = sa * sb * a[0] * b[0];
        if (
          Math.min(left, right) < product &&
          product < Math.max(left, right)
        ) {
          signs.push([sa, sb]);
        }
      }
    }
    return betweenAnswer(a, b, signs);
  },
  methodEvidence(content) {
    betweenFacts(content);
    return [
      ["두 수가 모두 음수", "두 수가 모두 양수", "값이 그대로"],
      ["부호가 다르면", "$1$보다 작으면", "만 양수이면"],
      ["경우를 모두 살폈"],
    ];
  },
};

function scorePrompt(scale: Fraction, adjustment: Fraction) {
  return tex`두 계산기가 같은 처음 점수에 곱셈과 덧셈을 각각 한 번씩 한다. 곱하는 수는 $${fraction(...scale)}$이고 더하는 수는 $${fraction(...adjustment)}$이다. 가는 곱셈을 먼저 하고, 나는 덧셈을 먼저 한다. 어느 계산기의 결과가 더 큰지와 두 결과의 차를 구하고, 처음 점수가 달라져도 그 판단이 유지되는 이유를 설명하시오.`;
}

function scoreAnswer(larger: string, numerator: number, denominator: number) {
  return tex`${larger}의 결과가 더 크고, 두 결과의 차는 $${fraction(numerator, denominator)}$이다.`;
}

function scoreFacts(content: string) {
  const records = readFractions(content);
  requireCondition(records.length === 2);
  const [scale, adjustment] = records;
  requireCondition(
    records.every(
      ([n, d]) => n !== 0 && Math.abs(n) <= 12 && d >= 2 && d <= 10,
    ) &&
      scale[0] !== scale[1] &&
      content === scorePrompt(scale, adjustment),
  );
  return { scale, adjustment };
}

const compareScoringOrders: ReasoningFamily = {
  id: "reasoning-m1-lower-rational-multiplication-scale-and-offset-order",
  grade: "중1",
  section,
  difficulty: "심화하",
  directSelectionOnly: true,
  title: "곱셈과 덧셈의 순서가 바뀐 두 점수 비교하기",
  insight:
    "분배법칙으로 처음 점수에 배율을 곱한 값이 두 결과에 공통으로 들어 있음을 확인한다. 더하는 수와 그 수에 배율을 곱한 값의 부호와 크기를 비교한다.",
  cases: [3, 4, 5].flatMap((d) =>
    (
      [
        [-3, 2],
        [-1, 2],
        [1, 2],
        [3, 2],
      ] as const
    ).flatMap(([k, m]) =>
      [1, -1].map((sign) => {
        const h = sign * (d - 1);
        const adjustment: Fraction = [h, d];
        const scale: Fraction = [k, m];
        const scaled = k * h;
        const original = m * h;
        const denominator = m * d;
        const larger = scaled > original ? "나" : "가";
        const delta = Math.abs(scaled - original);
        const found = scoreAnswer(larger, delta, denominator);
        const scaleText = fraction(...scale);
        const adjustmentText = fraction(...adjustment);
        const originalText = fraction(original, denominator);
        const scaledText = fraction(scaled, denominator);
        const aFirst = scaled < original;
        const high = aFirst ? original : scaled;
        const low = aFirst ? scaled : original;
        const compare =
          k < 0
            ? tex`$${scaleText}$가 음수이므로 더하는 수에 이 수를 곱하면 부호가 바뀐다.`
            : tex`$${scaleText}$가 양수이므로 더하는 수에 곱해도 부호는 그대로이다. 배율이 $1$보다 ${k < m ? "작아 절댓값이 줄어든다" : "커서 절댓값이 늘어난다"}.`;
        return {
          parameters: { scale, adjustment },
          branch:
            k < 0
              ? "더하는 수의 부호가 바뀜"
              : k < m
                ? "더하는 수의 절댓값이 줄어듦"
                : "더하는 수의 절댓값이 늘어남",
          content: scorePrompt(scale, adjustment),
          ...response(
            found,
            "두 계산기가 똑같은 처음 점수를 쓰므로, 각 결과에서 처음 점수가 어떻게 반영되는지 살핀다.",
            mark(
              tex`처음 점수를 $x$라 하면 가의 결과는 $x\times(${scaleText})+(${adjustmentText})$이다. 나의 결과는 $(x+(${adjustmentText}))\times(${scaleText})$이고, 분배법칙을 쓰면 $x\times(${scaleText})+(${adjustmentText})\times(${scaleText})$이다. 두 결과에는 처음 점수에 같은 수를 곱한 값이 똑같이 들어 있다.`,
              "두 계산 순서를 바르게 나타냈으나 분배법칙으로 공통인 부분을 모두 설명하지 않았다.",
              "기호를 쓰지 않고 처음 점수와 더한 점수에 배율이 각각 어떻게 적용되는지 설명해도 된다.",
              "나에서 처음 점수에만 배율을 곱하고 더한 점수는 그대로 남겼다.",
            ),
            mark(
              tex`${compare} 가에서 더하는 값은 $${adjustmentText}=${originalText}$이고, 나에서 이에 해당하는 값은 $(${adjustmentText})\times(${scaleText})=${scaledText}$이다. $${scaledText}${aFirst ? "<" : ">"}${originalText}$이므로 ${larger}의 결과가 더 크다.`,
              "나에서 더해지는 곱의 부호를 바르게 판단했거나 그 값을 정확히 구했다.",
              "두 값을 같은 분모의 분수로 나타내고 분자에서 부호와 크기를 비교해도 된다.",
              "곱의 절댓값이 더 커지면 부호에 관계없이 수 자체도 더 크다고 판단했다.",
            ),
            mark(
              tex`처음 점수에 같은 수를 곱한 부분은 두 결과의 차를 구할 때 없어지므로, 차는 $${fraction(high, denominator)}-(${fraction(low, denominator)})=${fraction(delta, denominator)}$이다. 이 차는 더해지는 두 값으로만 정해지므로 처음 점수가 달라져도 결과의 순서와 차는 같다.`,
              "공통인 부분이 없어지는 것을 확인했으나 두 결과의 차를 정확히 구하지 않았다.",
              "처음 점수가 달라질 때 두 결과가 같은 만큼 변한다는 점을 밝히고 차를 구해도 된다.",
              "한 가지 처음 점수만 대입하고 다른 모든 처음 점수에서도 결론이 같다고 했다.",
            ),
            found,
          ),
        };
      }),
    ),
  ),
  solve(content, figure) {
    requireCondition(figure === undefined);
    const {
      scale: [k, m],
      adjustment: [h, d],
    } = scoreFacts(content);
    const evaluate = (startingScore: number) => {
      // The calculated values are expressed over the common denominator m*d.
      const a = startingScore * k * d + h * m;
      const b = (startingScore * d + h) * k;
      return b - a;
    };
    const difference = evaluate(2);
    requireCondition(difference !== 0 && difference === evaluate(-3));
    return scoreAnswer(
      difference > 0 ? "나" : "가",
      Math.abs(difference),
      m * d,
    );
  },
  methodEvidence(content) {
    scoreFacts(content);
    return [
      ["분배법칙", "똑같이 들어 있다"],
      ["가에서 더하는 값", "나에서 이에 해당하는 값"],
      ["차를 구할 때 없어지므로", "결과의 순서와 차는 같다"],
    ];
  },
};

export const m1LowerRationalMultiplication = [
  productBetweenItsFactors,
  compareScoringOrders,
];
