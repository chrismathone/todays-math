import { list, mark, read } from "../m1Medium/shared";
import type { ReasoningCase, ReasoningFamily } from "../types";

const stem =
  /^연속하는 양의 홀수 \$(\d+)\$개를 작은 수부터 한 줄에 적었다\. 전체의 합은 \$(\d+)\$이다\. 수 사이 한 곳에 선을 긋고, 오른쪽 수의 합에서 왼쪽 수의 합을 빼려고 한다\. 그 차가 \$(\d+)\$인 곳이 있는지 확인하시오\. 있다면 선의 바로 왼쪽 수와 바로 오른쪽 수를 구하고, 까닭을 설명하시오\.$/u;

function answerText(left?: number, right?: number) {
  return left === undefined
    ? "조건에 맞는 곳이 없다."
    : `선 바로 왼쪽 수는 $${left}$, 바로 오른쪽 수는 $${right}$이다.`;
}

function firstEquation(count: number, total: number) {
  return `$${count}x+${count * (count - 1)}=${total}$`;
}

function balance(total: number, gap: number) {
  return `$(${total}-s)-s=${gap}$`;
}

function make([count, total, gap]: number[]): ReasoningCase {
  const first = (total - count * (count - 1)) / count;
  const values = Array.from({ length: count }, (_, i) => first + 2 * i);
  const wanted = (total - gap) / 2;
  let sum = 0;
  const prefix = values.slice(0, -1).map((value) => (sum += value));
  const cut = prefix.indexOf(wanted);
  const answer =
    cut < 0 ? answerText() : answerText(values[cut], values[cut + 1]);
  const reconstruct = `가장 작은 홀수를 $x$라 하면 뒤로 갈 때마다 $2$씩 커진다. $x$가 $${count}$번 더해지고, 각 수가 $x$보다 큰 만큼 더하면 $${count * (count - 1)}$이므로 ${firstEquation(count, total)}이다. 따라서 $x=${first}$이고, 양의 홀수 목록은 ${list(values)}이다.`;
  const left = `선 왼쪽의 합을 $s$라 하면 오른쪽의 합은 $${total}-s$이다. 오른쪽 합에서 왼쪽 합을 뺀 값이 $${gap}$이므로 ${balance(total, gap)}에서 $s=${wanted}$이다.`;
  const difference =
    cut < 0
      ? `어느 합도 $${wanted}$이 되지 않는다.`
      : `왼쪽의 합이 $${wanted}$인 곳은 $${values[cut]}$의 바로 뒤에서 한 번뿐이다. 그때 오른쪽의 합은 $${total - wanted}$이고 두 합의 차는 $${gap}$이다.`;
  const compare = `선을 오른쪽으로 한 칸씩 옮길 때마다 양의 홀수가 하나씩 더해지므로 왼쪽의 합은 계속 커진다. 양쪽에 수가 남도록 선을 그었을 때, 왼쪽의 합은 앞에서부터 ${list(prefix)}이다.`;
  return {
    parameters: { count, total, gap },
    branch: cut < 0 ? "가능한 경계 없음" : "가능한 경계 하나",
    content: `연속하는 양의 홀수 $${count}$개를 작은 수부터 한 줄에 적었다. 전체의 합은 $${total}$이다. 수 사이 한 곳에 선을 긋고, 오른쪽 수의 합에서 왼쪽 수의 합을 빼려고 한다. 그 차가 $${gap}$인 곳이 있는지 확인하시오. 있다면 선의 바로 왼쪽 수와 바로 오른쪽 수를 구하고, 까닭을 설명하시오.`,
    answer,
    steps: [reconstruct, left, compare, difference, answer],
    methods: [
      mark(
        reconstruct,
        "연속하는 홀수의 간격이 둘임을 이용해 첫 수와 뒤의 수를 나타냈다.",
        "처음과 끝이 대칭으로 짝을 이룬다는 점을 이용해 전체 목록을 구했다.",
        "연속하는 홀수 사이의 간격을 하나로 놓았다.",
      ),
      mark(
        left,
        "한쪽 합을 전체의 합과 다른 쪽 합의 차로 나타냈다.",
        "전체 합에서 주어진 차를 빼면 왼쪽 합의 두 배가 됨을 설명했다.",
        "오른쪽 합에서 왼쪽 합을 빼야 하는데 그 반대로 식을 세웠다.",
      ),
      mark(
        `${compare} ${difference} ${answer}`,
        "왼쪽부터 이어지는 후보 한 곳의 합을 올바르게 계산했다.",
        "목표 합을 처음 넘을 때까지 왼쪽부터 더하거나, 인접한 후보의 합으로 목표를 끼워 경계의 존재를 확인했다.",
        "왼쪽에 처음 수부터 이어지는 수 대신 떨어져 있는 수를 골랐다.",
      ),
    ],
  };
}

function fromPage(content: string, figure?: Record<string, unknown>) {
  const [count, total, gap] = read(content, figure, stem).map(Number);
  for (let first = 1; first <= total; first += 2) {
    const values = Array.from({ length: count }, (_, i) => first + 2 * i);
    const add = (sublist: number[]) => sublist.reduce((a, b) => a + b, 0);
    if (add(values) !== total) continue;
    for (let cut = 1; cut < count; cut++) {
      if (add(values.slice(cut)) - add(values.slice(0, cut)) === gap)
        return {
          count,
          total,
          gap,
          answer: answerText(values[cut - 1], values[cut]),
        };
    }
    return { count, total, gap, answer: answerText() };
  }
  throw Error("전체 합에 맞는 연속한 양의 홀수가 없습니다.");
}

const nearestStem =
  /^연속하는 양의 홀수 \$(\d+)\$개를 작은 수부터 한 줄에 적었다\. 전체의 합은 \$(\d+)\$이다\. 수 사이 한 곳에 선을 긋고 오른쪽 합에서 왼쪽 합을 뺀다\. 그 값과 \$(\d+)\$의 차의 절댓값이 가장 작아지는 경계를 모두 찾아 선 양옆의 수를 쓰고 이유를 설명하시오\.$/u;
const nearestAnswer = (pairs: number[][], gap: number) =>
  `선 양옆의 수는 ${pairs.map(([left, right]) => `$(${left},${right})$`).join(" 또는 ")}이고, 가장 작은 차의 절댓값은 $${gap}$이다.`;
function nearestCase(
  first: number,
  count: number,
  index: number,
): ReasoningCase {
  const values = Array.from({ length: count }, (_, i) => first + 2 * i);
  const total = values.reduce((a, b) => a + b, 0);
  const prefix = values
    .slice(0, -1)
    .map((_, i) => values.slice(0, i + 1).reduce((a, b) => a + b, 0));
  const gaps = prefix.map((sum) => total - 2 * sum);
  const target = (gaps[index] + gaps[index + 1]) / 2;
  const distance = gaps[index] - target;
  const answer = nearestAnswer(
    [values.slice(index, index + 2), values.slice(index + 1, index + 3)],
    distance,
  );
  const recover = `첫 양의 홀수를 $x$라 하면 목록의 합은 ${firstEquation(count, total)}이다. 따라서 $x=${first}$이고 목록은 ${list(values)}이다.`;
  const order = `왼쪽 합이 $s$인 경계에서 오른쪽 합에서 왼쪽 합을 뺀 값은 $${total}-2s$이다. 경계를 오른쪽으로 옮기면 양의 홀수가 더해져 $s$가 증가하므로 차는 계속 감소한다. 각 경계의 차를 차례로 쓰면 ${list(gaps)}이다.`;
  const compare = `목표 $${target}$을 끼우는 두 차는 $${gaps[index]}$, $${gaps[index + 1]}$이고 둘 다 목표에서 $${distance}$만큼 떨어져 있다. 앞이나 뒤로 더 옮긴 위치는 차가 단조롭게 변하여 목표에서 더 멀어진다. ${answer}`;
  return {
    parameters: { first, count, target, nearest: true },
    branch: "목표 차를 끼우는 두 경계가 같은 오차를 냄",
    content: `연속하는 양의 홀수 $${count}$개를 작은 수부터 한 줄에 적었다. 전체의 합은 $${total}$이다. 수 사이 한 곳에 선을 긋고 오른쪽 합에서 왼쪽 합을 뺀다. 그 값과 $${target}$의 차의 절댓값이 가장 작아지는 경계를 모두 찾아 선 양옆의 수를 쓰고 이유를 설명하시오.`,
    answer,
    steps: [
      recover,
      order,
      compare,
      "두 합의 차를 목표값과 비교할 때는 더 큰 쪽과 더 작은 쪽의 거리를 모두 양수로 잰다.",
      answer,
    ],
    methods: [
      mark(
        recover,
        "첫 홀수나 목록의 합에 대한 관계를 올바르게 구했다.",
        "가운데 수의 평균과 항의 개수에서 처음 홀수를 구했다.",
        "연속한 양의 홀수의 간격을 일로 놓았다.",
      ),
      mark(
        order,
        "어떤 경계의 두 합의 차를 올바르게 계산했다.",
        "선이 한 칸 움직일 때 오른쪽과 왼쪽의 합이 각각 어떻게 바뀌는지 설명했다.",
        "오른쪽 합과 왼쪽 합이 함께 늘어난다고 보았다.",
      ),
      mark(
        compare,
        "최소 차의 절댓값 또는 그 값에 해당하는 한 경계를 바르게 찾았다.",
        "가능한 모든 차의 절댓값을 계산해 최솟값이 되는 위치를 모두 골랐다.",
        "같은 오차의 경계 중 하나만 골랐다.",
      ),
    ],
  };
}

function checkNearest(content: string, figure?: Record<string, unknown>) {
  const [count, total, target] = read(content, figure, nearestStem).map(Number);
  const first = (total - count * (count - 1)) / count;
  const lines = Array.from({ length: count }, (_, i) => first + 2 * i);
  const measurements = lines.slice(0, -1).map((_, i) => ({
    error: Math.abs(
      lines.slice(i + 1).reduce((n, a) => n + a, 0) -
        lines.slice(0, i + 1).reduce((n, a) => n + a, 0) -
        target,
    ),
    pair: lines.slice(i, i + 2),
  }));
  const min = Math.min(...measurements.map(({ error }) => error));
  return {
    count,
    total,
    min,
    pairs: measurements.filter((m) => m.error === min).map((m) => m.pair),
  };
}

export const oddListCut: ReasoningFamily = {
  id: "reasoning-m1-phase2-odd-list-cut",
  grade: "중1",
  section: "일차방정식의 활용(수)",
  difficulty: "심화하",
  directSelectionOnly: true,
  prerequisites: ["m1-03-06-c5"],
  title: "연속하는 홀수 줄에서 두 합의 차를 맞추는 경계",
  insight:
    "등간격인 수의 전체 합에서 목록을 복원한 뒤, 두 합의 차를 왼쪽의 목표 합으로 바꾸어 가능한 경계를 검사한다.",
  cases: [
    ...[
      [6, 48, 0],
      [6, 60, 18],
      [5, 35, 7],
      [7, 63, 9],
      [6, 72, 6],
      [8, 96, 32],
      [5, 45, 15],
      [6, 84, 12],
    ].map(make),
    nearestCase(3, 5, 1),
    nearestCase(5, 6, 1),
  ],
  solve(content, figure) {
    if (nearestStem.test(content)) {
      const { pairs, min } = checkNearest(content, figure);
      return nearestAnswer(pairs, min);
    }
    return fromPage(content, figure).answer;
  },
  methodEvidence(content, figure) {
    if (nearestStem.test(content)) {
      const { count, total, min, pairs } = checkNearest(content, figure);
      return [
        [firstEquation(count, total)],
        [`$${total}-2s$`],
        [nearestAnswer(pairs, min)],
      ];
    }
    const { count, total, gap, answer } = fromPage(content, figure);
    return [[firstEquation(count, total)], [balance(total, gap)], [answer]];
  },
};
