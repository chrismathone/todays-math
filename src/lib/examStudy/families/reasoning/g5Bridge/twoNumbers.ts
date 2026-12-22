import type { ReasoningCase } from "../types";
import {
  fifth,
  mark,
  read,
  list,
  pairs,
  tuple,
  requireList,
} from "../g5Depth/common";
import { firstCommon, multiples } from "./common";

type Clues = [
  limit: number,
  sumA: number,
  sumB: number,
  gapA: number,
  gapB: number,
];

const clues: Clues[] = [
  [36, 2, 7, 3, 5],
  [36, 6, 9, 3, 5],
  [37, 2, 11, 3, 5],
  [39, 8, 12, 3, 5],
  [44, 2, 11, 3, 7],
  [46, 10, 15, 3, 5],
  [37, 3, 5, 6, 9],
  [37, 3, 5, 4, 6],
  [43, 3, 5, 2, 7],
  [45, 3, 5, 2, 11],
  [45, 3, 7, 2, 11],
  [49, 3, 7, 8, 12],
];

function candidates(label: string, a: number, b: number, bound: number) {
  const { first, proof } = firstCommon(a, b);
  const choices = multiples(first, bound);
  const even = choices.filter((n) => n % 2 === 0);
  const odd = choices.filter((n) => n % 2 === 1);
  const next = (choices.length + 1) * first;
  return {
    even,
    odd,
    choices,
    step: `${label} $${a}$과 $${b}$의 공배수여야 한다. ${proof} 공배수는 모두 $${first}$의 배수이므로 $${bound}$ 이하인 수는 ${list(choices)}뿐이다. 그다음 수는 $${first}\\times${choices.length + 1}=${next}>${bound}$이다.`,
  };
}

function make([limit, sumA, sumB, gapA, gapB]: Clues): ReasoningCase {
  const sums = candidates("두 수의 합은", sumA, sumB, 2 * limit - 1);
  const gaps = candidates("두 수의 차는", gapA, gapB, limit - 1);
  const oddSum = sums.odd.length > 0;
  const excluded = oddSum ? sums.odd : gaps.odd;
  const fits: number[][] = [];
  const trials = gaps.even.flatMap((gap) =>
    sums.even.map((sum) => {
      const intro = `합이 $${sum}$이고 차가 $${gap}$이면`;
      if (sum <= gap)
        return `${intro} 합이 차${sum === gap ? "와 같아" : "보다 작아"} 작은 수가 자연수일 수 없다.`;
      const small = (sum - gap) / 2;
      const large = small + gap;
      const work = `${intro} 작은 수는 $(${sum}-${gap})\\div2=${sum - gap}\\div2=${small}$이고 큰 수는 $${small}+${gap}=${large}$이다.`;
      if (large > limit) return `${work} $${large}>${limit}$이므로 제외한다.`;
      fits.push([small, large]);
      return `${work} $${small}<${large}$이고 두 수가 모두 $${limit}$ 이하이므로 범위에 맞는다.`;
    }),
  );
  fits.sort(([a], [b]) => a - b);
  const answer = pairs(fits);
  const [x, y] = fits[0];
  return {
    parameters: { limit, sumA, sumB, gapA, gapB },
    branch: oddSum ? "remove-odd-sums" : "remove-odd-gaps",
    content: `서로 다른 두 자연수가 모두 $${limit}$ 이하이다. 두 수의 합은 $${sumA}$의 배수이면서 $${sumB}$의 배수이다. 큰 수에서 작은 수를 뺀 값은 $${gapA}$의 배수이면서 $${gapB}$의 배수이다.\n\n가능한 두 수를 작은 수부터 짝지어 모두 구하고, 다른 짝이 없는 이유를 설명하시오.`,
    answer,
    steps: [
      `합과 차가 각각 어디까지 커질 수 있는지 정하면 두 목록을 빠짐없이 만들 수 있다. 서로 다른 수이므로 합은 가장 큰 두 수를 더한 $${limit}+${limit - 1}=${limit * 2 - 1}$ 이하이다. 차는 가장 큰 수에서 가장 작은 수를 뺀 $${limit}-1=${limit - 1}$ 이하이고 $0$보다 크다.`,
      sums.step,
      gaps.step,
      "큰 수에서 두 수의 차를 빼면 작은 수가 된다. 따라서 합에서 차를 빼면 작은 수를 두 번 더한 값이 남는다. 이 값은 짝수이고 작은 수가 자연수이므로 합은 반드시 차보다 크다.",
      `${oddSum ? "차가 모두 짝수이므로 합도" : "합이 모두 짝수이므로 차도"} 짝수여야 한다. 홀수와 짝수의 차는 홀수이기 때문이다. 따라서 ${oddSum ? "합" : "차"}에서 ${list(excluded)}를 제외하면 남는 합은 ${list(sums.even)}이고 차는 ${list(gaps.even)}이다.`,
      `합에서 차를 뺀 값을 $2$로 나누면 작은 수가 되고 여기에 차를 더하면 큰 수가 된다. 남은 합과 차를 하나씩 짝지으면 $${sums.even.length}\\times${gaps.even.length}=${trials.length}$가지이다.`,
      ...trials,
      ...fits.map(
        ([a, b]) =>
          `${tuple([a, b])}의 합은 $${a}+${b}=${a + b}$로 $${sumA}\\times${(a + b) / sumA}=${sumB}\\times${(a + b) / sumB}=${a + b}$이다. 차는 $${b}-${a}=${b - a}$로 $${gapA}\\times${(b - a) / gapA}=${gapB}\\times${(b - a) / gapB}=${b - a}$이다.`,
      ),
      `합과 차를 정할 때마다 두 수는 한 가지로 정해지고 가능한 경우를 모두 확인하였다. 따라서 구하는 짝은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `합과 차의 범위를 구분하여 공배수를 각각 ${list(sums.choices)}와 ${list(gaps.choices)}로 빠짐없이 정한다.`,
        `합이 $${limit * 2 - 1}$ 이하이거나 차가 $${limit - 1}$ 이하인 근거 중 하나를 보이고 그 목록을 만든다.`,
        `$${sumB}$의 배수 중 $${sumA}$로 나누어떨어지는 수와 $${gapB}$의 배수 중 $${gapA}$로 나누어떨어지는 수를 범위 안에서 찾는다.`,
        `두 수의 합도 $${limit}$ 이하로 제한하거나 차가 $0$인 경우를 넣는다.`,
      ),
      mark(
        `합에서 차를 빼면 작은 수의 두 배가 되므로 ${list(excluded)}를 제외하고 합이 차보다 큰 경우만 조사한다.`,
        `${tuple([x, y])}처럼 합과 차에서 한 짝을 구하지만 홀수인 ${oddSum ? "합을" : "차를"} 제외하는 근거가 없다.`,
        `합에 차를 더하면 큰 수의 두 배가 되므로 더한 값이 짝수이고 $${2 * limit}$ 이하인지 살핀다. 여기서 큰 수를 구해 합에서 뺀다.`,
        `합에서 차를 빼고 $2$로 나누지 않아 $${x + y}-${y - x}=${2 * x}$을 작은 수로 정한다.`,
      ),
      mark(
        `남은 $${trials.length}$가지를 모두 검토하여 두 수가 각각 $1$ 이상 $${limit}$ 이하인 경우만 남기고 합과 차의 조건을 검산한다.`,
        `${tuple([x, y])}의 합 $${x + y}$과 차 $${y - x}$는 확인했지만 빠진 짝이 없다는 설명이 부족하다.`,
        `각 차에 대하여 작은 수를 $1$부터 늘려 큰 수가 $${limit}$을 넘기 전까지의 합을 앞서 구한 목록과 대조한다.`,
        `합과 차가 모두 짝수라는 이유만으로 합 $${sums.even[0]}$, 차 $${gaps.even.at(-1)!}$도 허용해 작은 수가 자연수여야 한다는 조건을 놓친다.`,
      ),
    ],
  };
}

export const twoNumbers = fifth({
  id: "reasoning-g5-bridge-two-numbers",
  section: "1-2-5 공배수와 최소공배수",
  title: "두 자연수의 조건",
  insight:
    "합과 차의 공배수 목록을 각각 구하고 두 수의 조건을 함께 반영해야 한다. 합에서 차를 뺀 값이 영보다 큰 짝수여야 하고 복원한 큰 수도 범위 안에 있어야 한다.",
  cases: clues.map(make),
  solve(content, figure) {
    const [limit, a, b, c, d] = read(
      content,
      /^서로 다른 두 자연수가 모두 \$([1-9]\d?)\$ 이하이다\. 두 수의 합은 \$([1-9]\d?)\$의 배수이면서 \$([1-9]\d?)\$의 배수이다\. 큰 수에서 작은 수를 뺀 값은 \$([1-9]\d?)\$의 배수이면서 \$([1-9]\d?)\$의 배수이다\.\n\n가능한 두 수를 작은 수부터 짝지어 모두 구하고, 다른 짝이 없는 이유를 설명하시오\.$/,
      figure,
    ).map(Number);
    const hits: number[][] = [];
    for (let x = 1; x < limit; x++) {
      for (let y = x + 1; y <= limit; y++) {
        if ((x + y) % a || (x + y) % b || (y - x) % c || (y - x) % d) continue;
        hits.push([x, y]);
      }
    }
    return pairs(requireList(hits));
  },
});
