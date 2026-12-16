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
    [6, 48, 0],
    [6, 60, 18],
    [5, 35, 7],
    [7, 63, 9],
    [6, 72, 6],
    [8, 96, 32],
    [5, 45, 15],
    [6, 84, 12],
  ].map(make),
  solve(content, figure) {
    return fromPage(content, figure).answer;
  },
  methodEvidence(content, figure) {
    const { count, total, gap, answer } = fromPage(content, figure);
    return [[firstEquation(count, total)], [balance(total, gap)], [answer]];
  },
};
