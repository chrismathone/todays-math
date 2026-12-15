import { intBetween, pick } from "@/lib/elementary/rng";
import { nativeNumericChoice, readNumbers } from "./shared";

const section = "유리수와 소수";
const tex = String.raw;

function stripTwoAndFive(value: number): number {
  while (value % 2 === 0) value /= 2;
  while (value % 5 === 0) value /= 5;
  return value;
}

// Generated denominators are below 32,768, so terminating fractions finish
// within 14 decimal places even when reduced to a power of 2.
function terminates(numerator: number, denominator: number): boolean {
  let remainder = numerator % denominator;
  for (let place = 0; place < 14 && remainder !== 0; place++) {
    remainder = (10 * remainder) % denominator;
  }
  return remainder === 0;
}

const denominatorFactors = [9, 21, 27, 33, 49, 63, 77] as const;
const denominatorScales = [16, 20, 25, 32, 40, 50, 64, 80, 100] as const;

const bagScales = [
  { value: 4, factors: "2^2", previous: 2 },
  { value: 5, factors: "5^1", previous: 4 },
  { value: 8, factors: "2^3", previous: 5 },
  { value: 10, factors: tex`2\times5`, previous: 8 },
  { value: 16, factors: "2^4", previous: 10 },
] as const;
const massFactors = [2, 4, 5, 8] as const;

export const M2_RATIONAL_DECIMAL_STRATEGIES_MCQ = [
  nativeNumericChoice({
    key: "termination-record-denominator",
    title: "유한소수가 되는 분자의 기록으로 분모 복원",
    grade: "중2",
    section,
    difficulty: "심화중",
    directSelectionOnly: true,
    basis:
      "유한소수가 되는 분자가 이루는 배수 간격을 역으로 읽고, 분모 범위에서 소인수가 2와 5뿐인 나머지 인수를 고른다.",
    make(rng) {
      const step = pick(rng, denominatorFactors);
      const scale = pick(rng, denominatorScales);
      const first = step * intBetween(rng, 2, 5);
      const second = first + step;
      const from = first - intBetween(rng, 1, step - 1);
      const to = second + intBetween(rng, 1, step - 1);
      const lower = step * (scale - 2);
      const upper = step * (scale + 2);
      const answer = step * scale;
      const quotients = Array.from({ length: 5 }, (_, i) => scale - 2 + i);
      const remaining = quotients.map(stripTwoAndFive);
      return {
        parameters: { first, second, from, to, lower, upper },
        stem: tex`분모가 자연수 $D$인 분수 $\dfrac{n}{D}$에서 분자 $n$을 $${from}$부터 $${to}$까지 한 개씩 바꾸어 조사하였다. 이 범위에서 분수가 유한소수로 나타나는 분자 $n$은 $${first}$, $${second}$ 두 개뿐이었다. $${lower}\leq D\leq ${upper}$일 때, $D$의 값은?`,
        answer,
        distractors: [lower, upper, answer - 1, answer + 1],
        solution: tex`$D$를 소인수분해했을 때 $2$와 $5$ 이외의 소인수로 이루어진 부분을 $m$이라 하자. 유한소수가 되려면 약분으로 그 소인수가 모두 없어져야 하므로 분자 $n$은 $m$의 배수여야 한다. 반대로 $n$이 $m$의 배수이면 약분 후 분모에는 $2$와 $5$ 이외의 소인수가 남지 않아 유한소수가 된다.

기록의 두 수 $${first}$, $${second}$ 사이에서 유한소수가 되는 분자가 더 없으므로 두 수는 이웃한 $m$의 배수이다. 따라서 $m=${second}-${first}=${step}$이다.

몫 $D\div${step}$에는 소인수 $2$와 $5$만 남는다. 주어진 범위를 이 몫에 적용하면 $${scale - 2}\leq D\div${step}\leq ${scale + 2}$이다. 정수인 몫의 후보는 $${quotients.join(",")}$이다. 각 후보에서 $2$와 $5$를 거듭 나누어 없애면 차례로 $${remaining.join(",")}$이 남는다. $1$이 남는 몫은 $${scale}$ 하나이므로 $D=${step}\times${scale}=${answer}$이다.`,
      };
    },
    solve(stem) {
      const [from, to, first, second, lower, upper] = readNumbers(
        stem,
        /\$(\d+)\$부터 \$(\d+)\$까지.*\$(\d+)\$, \$(\d+)\$ 두 개뿐이었다.*\$(\d+)\\leq D\\leq (\d+)\$/,
      );
      let answer = NaN;
      for (let d = lower; d <= upper; d++) {
        if (!terminates(first, d) || !terminates(second, d)) continue;
        let n = from;
        while (n <= to && (n === first || n === second || !terminates(n, d)))
          n++;
        if (n <= to) continue;
        if (Number.isFinite(answer)) return NaN;
        answer = d;
      }
      return answer;
    },
  }),
  nativeNumericChoice({
    key: "dividing-amounts-one-terminates",
    title: "한쪽만 유한소수가 되는 최대 봉지 수",
    grade: "중2",
    section,
    difficulty: "심화중",
    directSelectionOnly: true,
    basis:
      "같은 수로 나눈 두 분수에서 약분할 수 있는 소인수의 지수를 비교해 한쪽만 성립하는 봉지 수의 구조를 정한다.",
    make(rng) {
      const prime = pick(rng, [3, 7, 11] as const);
      const scale = pick(rng, bagScales);
      const square = prime ** 2;
      const first = square * pick(rng, massFactors);
      const second = prime * pick(rng, massFactors);
      const answer = square * scale.value;
      const limit = answer + square - 1;
      let both = limit;
      while (prime % stripTwoAndFive(both) !== 0) both--;
      let neither = limit;
      while (square % stripTwoAndFive(neither) === 0) neither--;
      return {
        parameters: { first, second, limit },
        stem: tex`가 통에는 $${(first / 10).toFixed(1)}\,\mathrm{kg}$, 나 통에는 $${(second / 10).toFixed(1)}\,\mathrm{kg}$의 곡식이 있다. 각 통의 곡식을 남김없이 $n$봉지에 담되, 같은 통에서 나온 봉지마다 담긴 곡식의 무게가 같도록 한다. 가 통의 한 봉지에 담긴 곡식의 무게는 유한소수로 나타나고 나 통의 한 봉지에 담긴 곡식의 무게는 유한소수로 나타나지 않는다. $n$이 $${limit}$ 이하의 자연수일 때, 가장 큰 $n$은?`,
        answer,
        distractors: [
          both,
          neither,
          square * scale.previous,
          prime * scale.value,
        ],
        solution: tex`한 봉지에 담긴 곡식의 무게는 가 통이 $\dfrac{${first}}{10n}\,\mathrm{kg}$, 나 통이 $\dfrac{${second}}{10n}\,\mathrm{kg}$이다. 두 분자는 각각 $${first}=${first / square}\times${prime}^2$, $${second}=${second / prime}\times${prime}$이다. 여기서 $${first / square}$와 $${second / prime}$의 소인수는 $2$ 또는 $5$뿐이다.

기약분수의 분모에 $2$나 $5$ 이외의 소인수가 남으면 유한소수가 되지 않는다. 가 통의 무게가 유한소수가 되려면 $n$에 $2$, $5$, $${prime}$ 이외의 소인수가 없어야 하고 $${prime}$은 최대 두 개여야 한다. 나 통의 무게가 유한소수가 되지 않으려면 $${prime}$이 적어도 두 개 있어야 한다. 따라서 $${prime}$의 개수는 두 개이고 $n=${square}k$로 놓으면 $k$의 소인수는 $2$ 또는 $5$뿐이어야 한다. 이 조건에서는 가 통의 분모에 $${prime}$이 남지 않고 나 통의 분모에는 $${prime}$이 한 번 남는다.

$${limit}=${square}\times${scale.value}+${square - 1}$이므로 $k$는 $${scale.value}$ 이하이다. $${scale.value}=${scale.factors}$이고 소인수가 $2$ 또는 $5$뿐이므로 그 값 자체가 조건을 만족한다. 따라서 가장 큰 $n$은 $${square}\times${scale.value}=${answer}$이다.`,
      };
    },
    solve(stem) {
      const match =
        /가 통에는 \$(\d+\.\d)\\,\\mathrm\{kg\}\$, 나 통에는 \$(\d+\.\d)\\,\\mathrm\{kg\}\$.*\$(\d+)\$ 이하/.exec(
          stem,
        );
      if (!match) return NaN;
      const first = Number(match[1].replace(".", ""));
      const second = Number(match[2].replace(".", ""));
      for (let n = Number(match[3]); n > 0; n--) {
        if (terminates(first, 10 * n) && !terminates(second, 10 * n)) return n;
      }
      return NaN;
    },
  }),
];
