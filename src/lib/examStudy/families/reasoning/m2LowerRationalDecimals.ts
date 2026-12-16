import { mark, read, requireCondition } from "./foundations/shared";
import { range, response } from "./lessons/shared";
import { gcd } from "./middle/shared";
import type { ReasoningFamily } from "./types";

const section = "유리수와 소수";
const tex = String.raw;
const primes = [3, 7, 11];
const power = (prime: number, exponent: number) =>
  exponent === 1 ? String(prime) : tex`${prime}^{${exponent}}`;

function exponentPrompt(
  smooth: number,
  prime: number,
  exponent: number,
  other: number,
  multiplier: number,
) {
  return tex`자연수 $d$는 $d=${smooth}\times${power(prime, exponent)}\times${other}$이다. $0<n<d$인 자연수 $n$에 대하여 $\frac{n}{d}$는 유한소수로 나타낼 수 있고, $\frac{n}{${multiplier}d}$는 유한소수로 나타낼 수 없다. $n$의 약수인 $${prime}$의 거듭제곱 중 가장 큰 것으로 가능한 값을 모두 구하시오. 각각의 값에 대해 조건에 맞는 $n$의 예를 하나씩 들고, 다른 값이 될 수 없는 이유를 설명하시오.`;
}

function exponentAnswer(powers: readonly number[]) {
  return tex`가능한 값은 $${powers.join(", ")}$이다.`;
}

function readExponent(content: string) {
  const [smooth, prime, powerText, other, multiplier, namedPrime] = read(
    content,
    /^자연수 \$d\$는 \$d=(\d+)\\times(\d+)(?:\^\{(\d+)\})?\\times(\d+)\$이다\. \$0<n<d\$인 자연수 \$n\$에 대하여 \$\\frac\{n\}\{d\}\$는 유한소수로 나타낼 수 있고, \$\\frac\{n\}\{(\d+)d\}\$는 유한소수로 나타낼 수 없다\. \$n\$의 약수인 \$(\d+)\$의 거듭제곱 중 가장 큰 것으로 가능한 값을 모두 구하시오\. 각각의 값에 대해 조건에 맞는 \$n\$의 예를 하나씩 들고, 다른 값이 될 수 없는 이유를 설명하시오\.$/,
  ).map(Number);
  const exponent = powerText || 1;
  requireCondition(
    [10, 20, 50, 100].includes(smooth) &&
      primes.includes(prime) &&
      primes.includes(other) &&
      prime !== other &&
      namedPrime === prime &&
      (exponent === 1 || exponent === 2) &&
      (multiplier === prime || multiplier === prime * prime) &&
      smooth > multiplier &&
      content === exponentPrompt(smooth, prime, exponent, other, multiplier),
  );
  return { smooth, prime, exponent, other, multiplier };
}

const recoverDivisibility: ReasoningFamily = {
  id: "reasoning-m2-lower-decimal-termination-exponent-bound",
  grade: "중2",
  section,
  difficulty: "심화하",
  directSelectionOnly: true,
  title: "유한소수 여부가 바뀌는 데서 분자의 인수 범위 찾기",
  insight:
    "같은 분자의 두 분수에서 유한소수인 쪽은 나누어떨어져야 할 조건을, 무한소수인 쪽은 나누어떨어지면 안 되는 조건을 준다.",
  cases: (
    [
      [3, 7],
      [3, 11],
      [7, 3],
      [7, 11],
    ] as const
  ).flatMap(([prime, other]) =>
    (prime === 3 ? [10, 20] : [50, 100]).flatMap((smooth) =>
      [1, 2].flatMap((exponent) =>
        [1, 2].map((gap) => {
          const lower = prime ** exponent;
          const upper = prime ** (exponent + gap);
          const powers = range(exponent, exponent + gap - 1).map(
            (index) => prime ** index,
          );
          const examples = powers.map(
            (value) => tex`$n=${other}\times${value}=${other * value}$`,
          );
          const den = smooth * lower * other;
          const multiplier = prime ** gap;
          const answer = exponentAnswer(powers);
          return {
            parameters: { smooth, prime, exponent, other, multiplier },
            branch:
              gap === 1
                ? "거듭제곱이 하나로 정해짐"
                : "거듭제곱 두 가지가 가능함",
            content: exponentPrompt(smooth, prime, exponent, other, multiplier),
            ...response(
              answer,
              "분수를 유한소수로 나타낼 수 있으려면 약분한 분모에 소인수 $2$와 $5$ 이외의 소인수가 남지 않아야 한다. 이 두 소인수만 남으면 분모를 $10$의 거듭제곱으로 만들 수 있다.",
              mark(
                tex`분수 $\frac{n}{d}$를 유한소수로 나타낼 수 있으므로 분모의 $${power(prime, exponent)}$와 $${other}$가 모두 약분되어야 한다. 따라서 $n$은 $${lower}$의 배수인 동시에 $${other}$의 배수이다.`,
                "처음 분수에서 반드시 약분되어야 하는 소인수의 거듭제곱을 하나 바르게 찾았다.",
                "처음 분수가 유한소수가 되는 분자들이 어느 수의 배수인지 먼저 구해도 된다.",
                "분모에서 소인수를 한 번만 약분하면 충분하다고 판단했다.",
              ),
              mark(
                tex`두 번째 분모에서 $${prime}$의 거듭제곱은 $${power(prime, exponent + gap)}=${upper}$로 커진다. $${other}$는 이미 $n$의 약수이므로 두 번째 분수에서 유한소수를 막을 수 있는 소인수는 $${prime}$뿐이다. 두 번째 분수는 유한소수가 아니므로 $n$은 $${upper}$의 배수가 될 수 없다.`,
                tex`두 번째 분모에서 $${prime}$의 거듭제곱을 바르게 구했거나, $${other}$는 두 번째 분수에서도 모두 약분된다는 점을 밝혔다.`,
                tex`$${upper}$가 $n$의 약수라고 가정하면 두 번째 분수도 유한소수가 된다는 모순을 보여도 된다.`,
                "두 번째 분수도 첫 번째 분수와 같은 거듭제곱만 약분하면 된다고 판단했다.",
              ),
              tex`따라서 가장 큰 거듭제곱은 $${lower}$ 이상이고 $${upper}$ 미만이다. 그 사이에 있는 $${prime}$의 거듭제곱은 $${powers.join(", ")}$이다.`,
              mark(
                tex`가능한 분자의 예는 ${examples.join(", ")}이다. 모두 $d=${den}$보다 작고, $${other}$를 곱해도 분자에 들어 있는 $${prime}$의 개수는 늘지 않는다. 각 예에서 첫 분모의 필요한 인수는 모두 약분되고 두 번째 분모에는 $${prime}$이 남는다.`,
                "적어도 한 값에 대해 조건에 맞는 분자를 하나 들었으나 나머지 예나 유한 여부의 확인을 생략했다.",
                "두 분수를 각각 직접 나누어 유한 여부를 확인하는 예도 인정한다.",
                "두 분수가 모두 유한소수가 되거나 주어진 분자 범위를 벗어나는 예를 들었다.",
              ),
              answer,
            ),
          };
        }),
      ),
    ),
  ),
  solve(content, figure) {
    requireCondition(figure === undefined);
    const { smooth, prime, exponent, other, multiplier } =
      readExponent(content);
    const first = smooth * prime ** exponent * other;
    const second = first * multiplier;
    const powers = new Set<number>();
    for (let n = 1; n < first; n++) {
      // Both denominators have at most two factors each of 2 and 5.
      if ((100 * n) % first !== 0 || (100 * n) % second === 0) continue;
      let divisor = prime;
      while (n % (divisor * prime) === 0) divisor *= prime;
      powers.add(divisor);
    }
    return exponentAnswer([...powers].sort((a, b) => a - b));
  },
  methodEvidence(content) {
    const { prime, exponent, other, multiplier } = readExponent(content);
    const lower = prime ** exponent;
    return [
      [tex`$${lower}$의 배수`, tex`$${other}$의 배수`],
      [tex`$${lower * multiplier}$의 배수가 될 수 없다`],
      [tex`$n=${other}\times${lower}=${other * lower}$`, "두 번째 분모에는"],
    ];
  },
};

function differencePrompt(numerator: number, denominator: number) {
  return tex`수첩의 기록에 따르면 $0<a<b<1$인 두 수 $a$, $b$는 모두 유한소수로 나타나며, 두 수의 차는 $b-a=\frac{${numerator}}{${denominator}}$이다. 이 기록이 성립할 수 있는지 판단하시오. 가능하면 두 수의 예를 들고, 불가능하면 어떤 두 유한소수를 골라도 기록이 성립하지 않는 이유를 설명하시오.`;
}

function readDifference(content: string) {
  const [numerator, denominator] = read(
    content,
    /^수첩의 기록에 따르면 \$0<a<b<1\$인 두 수 \$a\$, \$b\$는 모두 유한소수로 나타나며, 두 수의 차는 \$b-a=\\frac\{(\d+)\}\{(\d+)\}\$이다\. 이 기록이 성립할 수 있는지 판단하시오\. 가능하면 두 수의 예를 들고, 불가능하면 어떤 두 유한소수를 골라도 기록이 성립하지 않는 이유를 설명하시오\.$/,
  ).map(Number);
  requireCondition(numerator > 0 && denominator > numerator);
  return { numerator, denominator };
}

const differenceAnswer = (possible: boolean) =>
  possible ? "이 기록은 성립할 수 있다." : "이 기록은 성립할 수 없다.";

function remainingFactor(value: number) {
  for (const prime of [2, 5]) {
    while (value % prime === 0) value /= prime;
  }
  return value;
}

function decimal(thousandths: number) {
  return `0.${String(thousandths).padStart(3, "0").replace(/0+$/, "")}`;
}

const differenceOfTerminatingDecimals: ReasoningFamily = {
  id: "reasoning-m2-lower-decimal-possible-terminating-endpoints",
  grade: "중2",
  section,
  difficulty: "심화하",
  directSelectionOnly: true,
  title: "기록된 차를 두 유한소수로 만들 수 있는지 판단하기",
  insight:
    "두 유한소수를 같은 십의 거듭제곱을 분모로 하는 분수로 바꾸면 그 차도 유한소수이다. 주어진 차가 유한소수일 때에는 범위에 맞는 두 수를 실제로 구성할 수 있다.",
  cases: (
    [
      [15, 3, 6, 2, 4],
      [24, 3, 15, 5, 14],
      [30, 9, 21, 8, 19],
      [36, 9, 27, 8, 23],
      [60, 21, 39, 20, 38],
      [75, 12, 51, 11, 50],
      [84, 21, 63, 20, 62],
      [120, 33, 87, 34, 85],
    ] as const
  ).flatMap(([denominator, ...numerators]) =>
    numerators.map((numerator) => {
      const factor = gcd(numerator, denominator);
      const reduced = denominator / factor;
      const residual = remainingFactor(reduced);
      const possible = residual === 1;
      const answer = differenceAnswer(possible);
      const shortened = tex`\frac{${numerator}}{${denominator}}=\frac{${numerator / factor}}{${reduced}}`;
      const quotient = (1000 * numerator) / denominator;
      return {
        parameters: { numerator, denominator },
        branch: possible
          ? "범위 안에서 두 유한소수를 구성할 수 있음"
          : "두 유한소수의 차가 될 수 없음",
        content: differencePrompt(numerator, denominator),
        ...response(
          answer,
          "두 수가 모두 유한소수라면 소수점 아래 짧은 쪽에 필요한 만큼 $0$을 붙여 두 수의 자릿수를 맞출 수 있다.",
          mark(
            tex`공통 자릿수를 $k$라 하면 두 수를 모두 분모가 $10^k$인 분수로 쓸 수 있다. 두 분수의 차도 분모가 $10^k$인 분수로 나타낼 수 있으므로 유한소수로 나타난다.`,
            "두 수를 같은 십의 거듭제곱을 분모로 하는 분수로 쓸 수 있음을 밝혔다.",
            "소수점을 맞춰 뺄셈하면 마지막 자리 뒤에 새로운 자리가 생기지 않는다고 설명해도 된다.",
            "소수점 아래 자릿수가 다르면 차가 무한소수가 될 수 있다고 판단했다.",
          ),
          factor === 1
            ? tex`기록에 적힌 차 $\frac{${numerator}}{${denominator}}$에서 분자와 분모는 서로소이므로 이미 기약분수이다.`
            : tex`기록에 적힌 차를 기약분수로 나타내면 $${shortened}$이다.`,
          mark(
            possible
              ? tex`기약분모 $${reduced}$에는 $2$와 $5$ 이외의 소인수가 없으므로 기록에 적힌 차는 $${decimal(quotient)}$이다. $a=0.1$, $b=${decimal(100 + quotient)}$로 잡으면 $0<a<b<1$이고, 두 유한소수의 차는 $${decimal(100 + quotient)}-0.1=${decimal(quotient)}$이다.`
              : tex`기약분모 $${reduced}$에서 소인수 $2$와 $5$를 모두 없애도 $${residual}$이 남는다. 이 기약분모는 어떤 $10$의 거듭제곱의 약수도 될 수 없으므로 기록에 적힌 차는 유한소수가 아니다. 두 유한소수의 차는 반드시 유한소수이므로 어떤 유한소수를 골라도 이 차를 만들 수 없다.`,
            possible
              ? "기록된 차가 유한소수임을 확인했거나, 제시한 두 유한소수의 차를 정확히 구했다."
              : "기약분모에 남는 소인수를 바르게 찾아 기록된 차가 유한소수가 아님을 밝혔다.",
            possible
              ? "범위 안의 다른 유한소수 두 개를 골라 차가 정확히 같음을 보여도 된다."
              : "나눗셈에서 나머지가 사라지지 않고 반복되는 것을 보여도 된다.",
            possible
              ? "차만 맞추고 두 수가 지정된 범위에 드는지 확인하지 않았다."
              : "약분 전 분모만 보고 판단했다.",
          ),
          answer,
        ),
      };
    }),
  ),
  solve(content, figure) {
    requireCondition(figure === undefined);
    const { numerator, denominator } = readDifference(content);
    let remainder = numerator;
    const seen = new Set<number>();
    while (remainder !== 0 && !seen.has(remainder)) {
      seen.add(remainder);
      remainder = (10 * remainder) % denominator;
    }
    return differenceAnswer(remainder === 0);
  },
  methodEvidence(content) {
    const { numerator, denominator } = readDifference(content);
    const reduced = denominator / gcd(numerator, denominator);
    return [
      [tex`분모가 $10^k$인 분수`, "차도"],
      [
        tex`기약분모 $${reduced}$`,
        remainingFactor(reduced) === 1 ? "$0<a<b<1$" : "어떤 유한소수를 골라도",
      ],
    ];
  },
};

export const m2LowerRationalDecimals = [
  recoverDivisibility,
  differenceOfTerminatingDecimals,
];
