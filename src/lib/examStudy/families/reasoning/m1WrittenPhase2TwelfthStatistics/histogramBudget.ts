import { list, mark, read } from "../m1Medium/shared";
import { chart, readChart } from "../m1Statistics/charts";
import type { ReasoningCase, ReasoningFamily } from "../types";

const prompt =
  /학생마다 양궁 과녁에 맞힌 횟수를 한 번 기록했다\. 그림은 이 기록의 히스토그램이고, 기록은 모두 정수이다\. 모든 학생이 과녁에 맞힌 횟수의 합은 \$(\d+)\$번이다\.\n\n자신이 속한 계급에서 가능한 가장 큰 횟수를 기록한 학생은 최대 몇 명인지 구하시오\. 그보다 많을 수 없는 이유를 설명하고, 그 최댓값이 가능한 기록을 계급별로 예를 들어 보이시오\./u;

const answer = (maximum: number) => `최대 $${maximum}$명이다.`;
const leastEnd =
  "자신이 속한 계급에서 가능한 가장 큰 횟수를 기록한 학생은 최소 몇 명인지 구하시오. 그보다 적을 수 없는 이유를 설명하고, 그 최솟값이 가능한 기록을 계급별로 예를 들어 보이시오.";
const least = (minimum: number) => `최소 $${minimum}$명이다.`;
const baseline = (terms: string[], sum: number) =>
  `$${terms.join("+")}=${sum}$`;
const difference = (sum: number, base: number) =>
  `$${sum}-${base}=${sum - base}$`;
const division = (
  budget: number,
  cost: number,
  maximum: number,
  remainder: number,
) => `$${budget}=${cost}\\times${maximum}+${remainder}$`;

function make(width: number, values: number[], budget: number): ReasoningCase {
  const terms = values.map((v, i) => `${v}\\times${i * width}`);
  const base = values.reduce((sum, n, i) => sum + n * i * width, 0);
  const sum = base + budget;
  const cost = width - 1;
  const maximum = Math.floor(budget / cost);
  const remainder = budget % cost;
  let remaining = maximum;
  let rest = remainder;
  const examples = values.map((n, i) => {
    const high = Math.min(n, remaining);
    remaining -= high;
    const low = n - high - Number(rest > 0 && n > high);
    const middle = n - high - low;
    const atMost = i * width;
    const groups = [
      ...(low ? [`$${atMost}$번이 $${low}$명`] : []),
      ...(middle ? [`$${atMost + rest}$번이 $1$명`] : []),
      ...(high ? [`$${atMost + cost}$번이 $${high}$명`] : []),
    ];
    if (middle) rest = 0;
    return `$${atMost}$번 이상 $${atMost + width}$번 미만인 계급에서는 ${groups.join(", ")}이다.`;
  });
  const baseStep = `세로축에서 읽은 도수는 왼쪽부터 ${list(values)}이다. 각 계급의 모든 기록을 그 계급의 아래 끝값으로 놓으면 횟수의 합은 ${baseline(terms, base)}번이다.`;
  const limitStep = `실제 횟수의 합은 이보다 ${difference(sum, base)}번 더 크다. 한 학생이 자기 계급의 가장 큰 정수에 도달하려면 아래 끝값보다 $${cost}$번을 더 맞혀야 한다. ${division(budget, cost, maximum, remainder)}이므로 그런 학생이 $${maximum + 1}$명이면 더 필요한 횟수가 $${cost * (maximum + 1)}$번이 되어 주어진 $${budget}$번을 넘는다.`;
  const witness = remainder
    ? `아래 끝값에 있던 학생 중 $${maximum}$명은 각 계급의 가장 큰 정수로 올리고, 다른 한 명만 $${remainder}$번 더 맞힌 것으로 정한다.`
    : `아래 끝값에 있던 학생 중 $${maximum}$명만 각 계급의 가장 큰 정수로 올린다.`;
  const check = `이 기록은 막대마다 주어진 학생 수를 지키고 횟수의 합도 $${base}+${cost}\\times${maximum}+${remainder}=${sum}$번이다.`;
  return {
    parameters: { width, values, sum },
    branch: remainder
      ? "최댓값에 도달하지 못하는 나머지"
      : "더해진 횟수를 모두 사용",
    figureSpec: { ...chart("histogram", width, values), xLabel: "(회)" },
    content: `학생마다 양궁 과녁에 맞힌 횟수를 한 번 기록했다. 그림은 이 기록의 히스토그램이고, 기록은 모두 정수이다. 모든 학생이 과녁에 맞힌 횟수의 합은 $${sum}$번이다.\n\n자신이 속한 계급에서 가능한 가장 큰 횟수를 기록한 학생은 최대 몇 명인지 구하시오. 그보다 많을 수 없는 이유를 설명하고, 그 최댓값이 가능한 기록을 계급별로 예를 들어 보이시오.`,
    answer: answer(maximum),
    steps: [baseStep, limitStep, witness, ...examples, check, answer(maximum)],
    methods: [
      mark(
        baseStep,
        "한 계급에서 도수와 아래 끝값을 곱해 가능한 최소 합을 구했다.",
        "각 계급 아래 끝값을 도수만큼 반복해 적고 전체 합을 구했다.",
        "계급값을 모든 학생의 기록으로 놓았다.",
      ),
      mark(
        limitStep,
        "실제 합에서 가능한 최소 합을 빼 늘릴 수 있는 횟수를 구했다.",
        "목표 인원을 한 명씩 늘려 필요한 횟수가 처음 주어진 합을 넘는 지점을 찾았다.",
        "계급의 위 끝값을 가능한 가장 큰 횟수로 삼았다.",
      ),
      mark(
        witness + " " + check,
        "계급 하나에서 도수를 지키며 조건에 맞는 기록을 배정했다.",
        "각 계급의 가장 큰 횟수를 직접 나열하여 정답만큼 고르고, 나머지 기록을 채워 합을 확인했다.",
        "모든 남은 횟수를 이미 최댓값에 도달한 학생에게 더했다.",
      ),
    ],
  };
}

function makeLeast(
  width: number,
  values: number[],
  minimum: number,
): ReasoningCase {
  const cost = width - 1;
  const students = values.reduce((sum, n) => sum + n, 0);
  const base = values.reduce((sum, count, i) => sum + count * i * width, 0);
  const lessThanTop = base + students * (cost - 1);
  const sum = lessThanTop + minimum;
  let left = minimum;
  const example = values.map((n, i) => {
    const top = Math.min(left, n);
    left -= top;
    const limit = i * width + cost;
    return `$${i * width}$번 이상 $${(i + 1) * width}$번 미만인 계급에서 ${top ? `$${limit}$번이 $${top}$명` : ""}${top && top < n ? ", " : ""}${top < n ? `$${limit - 1}$번이 $${n - top}$명` : ""}이다.`;
  });
  const bounds = `히스토그램의 도수는 ${list(values)}이고 학생은 모두 $${students}$명이다. 각 학생의 기록을 계급에서 가능한 가장 큰 정수보다 한 번 적게 놓으면 총합은 $${base}+${students}\\times${cost - 1}=${lessThanTop}$번이다.`;
  const gap = `실제 총합은 $${sum}$번으로 이보다 $${sum}-${lessThanTop}=${minimum}$번 많다. 한 학생이 이 기준 배정보다 횟수를 더 올리려면 각 계급의 가장 큰 정수에 도달하고, 한 학생마다 한 번만 더 올릴 수 있다. 따라서 적어도 $${minimum}$명이 필요하다.`;
  const witness = `실제로 계급별로 ${example.join(" ")} 이렇게 하면 정확히 $${minimum}$명이 가장 큰 정수를 기록하고 합은 $${lessThanTop}+${minimum}=${sum}$번이다.`;
  return {
    parameters: { width, values, sum, minimum: true },
    branch: "상한 바로 아래의 전체 배정에서 최댓값에 닿아야 할 인원 최소화",
    figureSpec: { ...chart("histogram", width, values), xLabel: "(회)" },
    content: `학생마다 양궁 과녁에 맞힌 횟수를 한 번 기록했다. 그림은 이 기록의 히스토그램이고, 기록은 모두 정수이다. 모든 학생이 과녁에 맞힌 횟수의 합은 $${sum}$번이다.\n\n${leastEnd}`,
    answer: least(minimum),
    steps: [
      bounds,
      gap,
      witness,
      "가능한 하한인 인원으로 실제 기록을 만들었으므로 그 인원이 최솟값이다.",
      least(minimum),
    ],
    methods: [
      mark(
        bounds,
        "한 계급에서 최댓값 미만일 때의 최대 총횟수에 사용되는 한 학생의 횟수를 바르게 읽었다.",
        "계급마다 최댓값의 바로 아래 수에 도수를 곱해 더했다.",
        "최댓값 미만의 최대 횟수를 위 끝값 그대로 사용했다.",
      ),
      mark(
        gap,
        "실제 합에서 기준 배정의 합을 빼야 하는 이유를 밝혔다.",
        "최댓값을 기록한 인원이 더 적다고 가정해 만들 수 있는 합의 상한을 구했다.",
        "최댓값을 기록한 한 사람이 여러 횟수를 추가할 수 있다고 보았다.",
      ),
      mark(
        witness,
        "주어진 도수와 횟수 합을 지키는 기록을 한 계급 이상 제시했다.",
        "기준 배정에서 고른 학생만 한 번씩 올려 나머지 학생이 모두 범위를 지키게 했다.",
        "맞힌 횟수를 올리면서 계급을 옮겨 막대의 도수를 바꾸었다.",
      ),
    ],
  };
}

function solvePrinted(content: string, figure?: Record<string, unknown>) {
  const minimal = content.endsWith(leastEnd);
  const original = minimal
    ? content.slice(0, -leastEnd.length) +
      "자신이 속한 계급에서 가능한 가장 큰 횟수를 기록한 학생은 최대 몇 명인지 구하시오. 그보다 많을 수 없는 이유를 설명하고, 그 최댓값이 가능한 기록을 계급별로 예를 들어 보이시오."
    : content;
  const sum = Number(read(original, undefined, prompt)[0]);
  if (figure?.xLabel !== "(회)")
    throw Error("가로축의 단위를 확인해야 합니다.");
  const { width, values } = readChart(
    { ...figure, xLabel: "(분)" },
    "histogram",
    4,
  );
  if (width < 3 || width > 6 || sum > 1000)
    throw Error("계급의 크기와 기록의 합을 확인해야 합니다.");
  const records = values.flatMap((n, i) => Array<number>(n).fill(i * width));
  const base = records.reduce((a, b) => a + b, 0);
  const cost = width - 1;
  const budget = sum - base;
  if (budget < 0 || budget > cost * records.length)
    throw Error("기록의 합이 히스토그램과 맞지 않습니다.");
  // For each printed frequency, try every integer record in that class.
  // Keep the greatest number of upper-end records at each reachable sum.
  let possible = new Map([[0, 0]]);
  for (const low of records) {
    const next = new Map<number, number>();
    for (const [before, count] of possible) {
      for (
        let score = low;
        score < low + width && before + score <= sum;
        score++
      ) {
        const hits = count + Number(score === low + width - 1);
        const previous = next.get(before + score);
        next.set(
          before + score,
          minimal
            ? Math.min(hits, previous ?? Infinity)
            : Math.max(hits, previous ?? 0),
        );
      }
    }
    possible = next;
  }
  const maximum = possible.get(sum);
  if (maximum === undefined) throw Error("가능한 기록이 없습니다.");
  return {
    width,
    values,
    sum,
    base,
    budget,
    cost,
    maximum,
    remainder: budget - maximum * cost,
  };
}

export const histogramBudget: ReasoningFamily = {
  id: "reasoning-m1-phase2-histogram-budget",
  grade: "중1",
  section: "히스토그램",
  difficulty: "심화하",
  directSelectionOnly: true,
  prerequisites: ["m1-08-03-c3", "m1-08-03-c6"],
  title: "히스토그램과 총합으로 계급 안의 최댓값 배정하기",
  insight:
    "모든 기록을 계급의 아래 끝에 놓은 합과 실제 합의 차를 구한다. 같은 폭에서 한 학생을 자기 계급의 가장 큰 정수까지 올리는 데 필요한 횟수가 일정하므로 최대 인원을 증명하고 기록을 구성한다.",
  cases: [
    make(4, [4, 6, 8, 2], 14),
    make(3, [2, 6, 4, 8], 13),
    make(5, [6, 2, 8, 4], 23),
    make(6, [4, 8, 6, 2], 35),
    make(4, [8, 2, 4, 6], 18),
    make(3, [4, 8, 2, 4], 11),
    make(5, [2, 4, 8, 6], 27),
    make(6, [6, 4, 2, 8], 30),
    makeLeast(4, [2, 5, 3, 6], 3),
    makeLeast(5, [3, 2, 6, 4], 5),
  ],
  solve(content, figure) {
    const { maximum } = solvePrinted(content, figure);
    return content.endsWith(leastEnd) ? least(maximum) : answer(maximum);
  },
  methodEvidence(content, figure) {
    const { width, values, sum, base, budget, cost, maximum, remainder } =
      solvePrinted(content, figure);
    const terms = values.map((n, i) => `${n}\\times${i * width}`);
    if (content.endsWith(leastEnd)) {
      const students = values.reduce((a, b) => a + b, 0);
      const lessThanTop = base + students * (cost - 1);
      return [
        [`=${lessThanTop}$`],
        [`${sum}-${lessThanTop}=${maximum}`],
        [`${lessThanTop}+${maximum}=${sum}`],
      ];
    }
    return [
      [baseline(terms, base)],
      [difference(sum, base), division(budget, cost, maximum, remainder)],
      [`$${base}+${cost}\\times${maximum}+${remainder}=${sum}$`],
    ];
  },
};
