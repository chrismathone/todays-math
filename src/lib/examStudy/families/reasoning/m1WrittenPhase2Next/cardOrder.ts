import { advanced } from "../m1Bridge/advanced";
import { mark, read } from "../m1Medium/shared";
import { fraction } from "../middle/shared";
import type { ReasoningCase } from "../types";

const labels = ["가", "나", "다", "라"];
const half = (n: number) => (n < 0 ? `-${fraction(-n, 2)}` : fraction(n, 2));
const show = (n: number) => `$${half(n)}$`;
const choices = (groups: readonly number[][]) =>
  groups
    .map((indices) => indices.map((i) => labels[i]).join("와 "))
    .join(" / ");

function groupsOf(indices: number[]) {
  return indices.reduce<number[][]>(
    (groups, i) => [...groups, ...groups.map((group) => [...group, i])],
    [[]],
  );
}

function make(
  cards: number[],
  before: number,
  initial: number,
  scale: number,
): ReasoningCase {
  const total = cards.reduce((sum, value) => sum + value, 0);
  const outcome = scale * (2 * initial + before) + total - before;
  const positive = groupsOf([0, 1, 3]).sort(
    (g, h) => g.length - h.length || g.join().localeCompare(h.join()),
  );
  const sum = (indices: readonly number[]) =>
    indices.reduce((s, i) => s + cards[i], 0);
  const noNegative = positive.filter((group) => sum(group) === before);
  const plusNegative = positive
    .filter((group) => sum(group) === before - cards[2])
    .map((group) => [...group, 2].sort((a, b) => a - b));
  const answer = choices([...noNegative, ...plusNegative]);
  const sums = positive.map((group) => show(sum(group))).join(", ");
  return {
    parameters: { cards, before, initial, scale },
    branch: `앞에 오는 카드 ${[...noNegative, ...plusNegative].map((g) => g.length).join(", ")}장`,
    content: `등식 $x=${initial}$에서 시작하여 가, 나, 다, 라, 마 카드를 순서를 정해 한 번씩 사용한다. 가, 나, 다, 라 카드는 각각 ${cards.map(show).join(", ")}을 양변에 더하고, 마 카드는 양변에 $${scale}$를 곱한다. 마지막 등식의 우변이 ${show(outcome)}일 때, 마보다 먼저 사용한 카드의 모임을 모두 구하고 그 이유를 설명하시오. 같은 모임 안에서 순서만 다른 것은 한 가지로 센다.`,
    answer,
    steps: [
      `마를 쓰기 전에 더한 수의 합을 $s$라 한다. 네 덧셈 카드에 적힌 수를 모두 더하면 ${show(total)}이므로 마를 쓴 뒤에 더하는 수의 합은 $${half(total)}-s$이다. 같은 수를 더하거나 곱하는 연산을 양변에 똑같이 하므로 마지막 우변은 $(${initial}+s)\\times(${scale})+(${half(total)}-s)$이다.`,
      `마를 맨 처음에 쓰면 마지막 우변은 $(${initial})\\times(${scale})+(${half(total)})=${half(2 * initial * scale + total)}$이다. 어떤 수를 마 뒤에서 마 앞으로 옮기면 그 수에는 $${scale}$가 곱해져, 결과가 옮긴 수의 $${scale - 1}$배만큼 바뀐다. 따라서 $${half(2 * initial * scale + total)}+(${scale - 1})s=${half(outcome)}$이다. 양변에서 ${show(2 * initial * scale + total)}을 빼고 $${scale - 1}$로 나누면 $s=${half(before)}$이다.`,
      `양수 카드 가, 나, 라 중에서 고른다. 아무것도 고르지 않을 때, 한 장씩 고를 때, 가와 나, 가와 라, 나와 라를 고를 때, 세 장을 모두 고를 때의 합은 차례로 ${sums}이다. 다를 먼저 쓰지 않으면 이 합이 ${show(before)}여야 하므로 ${choices(noNegative)}가 가능하다. 다를 먼저 쓰면 양수 카드의 합이 ${show(before - cards[2])}여야 하므로 ${choices(plusNegative)}가 가능하다.`,
      `각 모임의 카드를 먼저 쓰고 마를 쓴 뒤 남은 카드를 쓰면 우변은 $(${initial}+${half(before)})\\times(${scale})+(${half(total - before)})=${half(outcome)}$이다.`,
      `덧셈 카드가 마의 같은 쪽에 있는 한 순서를 바꾸어도 합은 같다. 따라서 가능한 모임은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `마 앞의 합을 $s$로 두고 마 뒤의 합이 $${half(total)}-s$임을 이용해 마지막 우변을 나타냈다.`,
        `네 덧셈 카드의 수의 합 ${show(total)}을 바르게 계산했다.`,
        "각 카드가 마 앞에 있는지에 따라 그 카드가 마지막 우변에 더하는 양을 따로 표시했다.",
        "마를 쓰고 나서 더하는 수에도 같은 배수를 곱했다.",
      ),
      mark(
        `최종 우변을 나타낸 등식의 양변에서 같은 수를 뺀 뒤 같은 수로 나누어 $s=${half(before)}$를 얻었다.`,
        `마를 먼저 쓰는 순서의 마지막 우변 ${show(2 * initial * scale + total)}을 구했다.`,
        "마 앞에 모인 덧셈의 합에만 배수를 곱하여 식을 정리했다.",
        "마 앞에 둔 수의 기여분을 뒤에서 더하는 합에도 넣었다.",
      ),
      mark(
        `다를 먼저 쓰는 경우와 먼저 쓰지 않는 경우의 목표 합을 구별하여 ${answer}를 빠짐없이 찾았다.`,
        "다를 먼저 쓰는지에 따라 나눈 두 경우 중 한 경우의 모임을 모두 구했다.",
        "마의 양쪽에 카드를 배치하는 모든 경우를 나타내고 각 배치의 우변을 직접 계산했다.",
        "양수 카드만 살펴서 다가 포함되는 모임을 빠뜨렸다.",
      ),
    ],
  };
}

const signedHalf = (tex: string): number => {
  const part = /^(-?)\\frac\{(\d+)\}\{2\}$/.exec(tex);
  return part ? (part[1] ? -1 : 1) * Number(part[2]) : 2 * Number(tex);
};

export const cardOrder = advanced({
  id: "reasoning-m1-phase2-card-order",
  section: "등식의 성질",
  directSelectionOnly: true,
  prerequisites: ["e5-1-5-1-c1", "m1-02-03-c2", "m1-02-03-c3", "m1-02-04-c6"],
  title: "곱셈을 하기 전에 사용한 덧셈 카드",
  insight:
    "같은 값을 더해도 곱셈 앞뒤에 따라 마지막 값이 달라진다. 두 구간의 덧셈 합이 일정하다는 점에서 앞쪽 합을 복원하고 부호가 섞인 카드 모임을 모두 찾는다.",
  cases: [
    { cards: [3, 5, -2, 6], before: 6 },
    { cards: [5, 9, -4, 4], before: 5 },
    { cards: [3, 8, -5, 6], before: 3 },
  ].flatMap(({ cards, before }) =>
    [1, 3, 5].flatMap((k) =>
      [-3, 2, 5].flatMap((initial) =>
        [-2, -3].map((scale) =>
          make(
            cards.map((n) => k * n),
            k * before,
            initial,
            scale,
          ),
        ),
      ),
    ),
  ),
  solve(content, figure) {
    const [initial, a, b, c, d, scale, outcome] = read(
      content,
      figure,
      /^등식 \$x=(-?\d+)\$에서 시작하여 가, 나, 다, 라, 마 카드를 순서를 정해 한 번씩 사용한다\. 가, 나, 다, 라 카드는 각각 \$([^$]+)\$, \$([^$]+)\$, \$([^$]+)\$, \$([^$]+)\$을 양변에 더하고, 마 카드는 양변에 \$(-\d+)\$를 곱한다\. 마지막 등식의 우변이 \$([^$]+)\$일 때, 마보다 먼저 사용한 카드의 모임을 모두 구하고 그 이유를 설명하시오\. 같은 모임 안에서 순서만 다른 것은 한 가지로 센다\.$/,
    );
    const cards = [a, b, c, d].map(signedHalf);
    const groups = groupsOf([0, 1, 2, 3]).filter((indices) => {
      const mid = indices.reduce((s, i) => s + cards[i], 2 * Number(initial));
      const end = cards.reduce(
        (s, value, i) => (indices.includes(i) ? s : s + value),
        Number(scale) * mid,
      );
      return end === signedHalf(outcome);
    });
    groups.sort(
      (g, h) =>
        Number(g.includes(2)) - Number(h.includes(2)) ||
        g.length - h.length ||
        g.join().localeCompare(h.join()),
    );
    if (!groups.length) throw Error("최종 우변을 만드는 순서가 없습니다.");
    return choices(groups);
  },
});
