import { list, mark, medium } from "../m1Medium/shared";
import { reasoningJosa } from "../reasoningJosa";
import type { ReasoningCase } from "../types";

const id = "reasoning-m1-phase2-preserve-window-counts-by-sign-flips";

type Givens = {
  cards: readonly number[];
  required: number;
  first: readonly [number, number];
  second: readonly [number, number];
};

function statement({ cards, required, first, second }: Givens) {
  return reasoningJosa(
    `여섯 카드에 ${list(cards)}가 한 장에 하나씩 적혀 있다. 정수가 적힌 위치를 수직선에서 생각한다. 첫째 구간은 $${first[0]}$ 이상 $${first[1]}$ 이하이고, 둘째 구간은 $${second[0]}$ 이상 $${second[1]}$ 이하이다. $${required}$가 적힌 카드를 반드시 포함하여 몇 장을 고르고, 고른 카드에 적힌 수의 부호를 각각 반대로 바꾼다. 첫째 구간의 카드 수, 둘째 구간의 카드 수, 여섯 장 전체의 음수 카드 수가 각각 처음과 같아야 한다. 최소 몇 장의 부호를 바꾸어야 하는지 구하고, 그때 고를 수 있는 카드의 모음을 처음 적힌 수로 나타내어 모두 쓰시오. 그 이유를 설명하시오.`,
  );
}

function answerOf(groups: readonly number[][]) {
  const ordered = groups
    .map((group) => [...group].sort((a, b) => a - b))
    .sort((left, right) => {
      const different = left.findIndex((n, i) => n !== right[i]);
      return different === -1 ? 0 : left[different] - right[different];
    });
  return `최소 $${ordered[0].length}$장, ${ordered.map((group) => `$\\{${group.join(",")}\\}$`).join(", ")}`;
}

function caseOf(cards: readonly number[]): ReasoningCase {
  const [near, required, middleLeft, middleRight, outer, far] = [...cards].sort(
    (a, b) => Math.abs(a) - Math.abs(b),
  );
  const middles = [middleLeft, middleRight];
  const ends = [near, far];
  const entersFirst = middles.filter((n) => n > 0);
  const addsNegative = ends.filter((n) => n > 0);
  const groups = entersFirst.flatMap((middle) =>
    addsNegative.map((end) => [required, middle, outer, end]),
  );
  const givens: Givens = {
    cards,
    required,
    first: [-Math.abs(middleRight), Math.abs(near)],
    second: [required, Math.abs(outer)],
  };
  const answer = answerOf(groups);
  const paired = (n: number) => list([-Math.abs(n), Math.abs(n)]);
  return {
    parameters: givens,
    branch: `첫째 구간을 채우는 선택 ${entersFirst.length}개, 음수 수를 채우는 선택 ${addsNegative.length}개`,
    content: statement(givens),
    answer,
    steps: [
      `부호를 바꾸면 원점에서 같은 거리만큼 떨어진 반대쪽으로 간다. 수직선에서는 오른쪽 수가 더 크고 구간의 양 끝도 포함한다. ${paired(near)}는 둘 다 두 구간에 들어가고 ${paired(far)}는 둘 다 어느 구간에도 들어가지 않는다. 이 두 카드가 부호를 바꾸어도 구간의 카드 수는 달라지지 않는다.`,
      `$${required}$는 두 구간에 들어가고 $${-required}$는 둘째 구간에만 들어간다. 따라서 반드시 고르는 카드가 첫째 구간에서 빠진다. 처음 적힌 수가 ${list(middles)}인 두 카드는 부호가 음수일 때 첫째 구간에만, 양수일 때 둘째 구간에만 들어간다. 처음 적힌 수가 $${outer}$인 카드는 첫째 구간에는 어느 부호로도 들어가지 않는다. 따라서 첫째 구간을 채우려면 처음 적힌 수가 ${list(entersFirst)}인 카드 중 정확히 한 장의 부호를 바꾸어야 한다. 두 카드의 부호를 모두 바꾸면 첫째 구간의 카드 수가 그대로이거나 두 장 늘어나므로 맞지 않는다.`,
      `그 카드가 둘째 구간에서 빠진다. ${list(middles)}인 두 카드가 첫째 구간에서 한 장을 채우면, 두 카드가 둘째 구간에서는 모두 합해 한 장 줄어든다. $${outer}$는 둘째 구간 밖에 있고 $${-outer}$는 둘째 구간에 들어간다. 둘째 구간에서 줄어든 한 장을 채울 수 있는 나머지 카드는 $${outer}$가 적힌 카드뿐이므로 이 카드도 반드시 고른다.`,
      `$${required}$, $${outer}$가 양수가 되고 첫째 구간을 채운 카드가 음수가 되므로, 지금까지 바꾼 세 장에서 음수 카드는 한 장 줄었다. 따라서 적어도 한 장을 더 바꾸어야 한다. 네 장만 바꿀 때에는 구간의 카드 수를 그대로 두면서 음수 카드를 한 장 늘려야 한다. 남은 카드 중 이 조건을 만족하는 선택은 ${list(addsNegative)}이다.`,
      `첫째 구간을 채우는 카드와 마지막으로 음수가 되는 카드의 후보는 서로 겹치지 않는다. 각각 한 장씩 골라 $${required}$, $${outer}$의 카드와 함께 바꾸면 세 카드 수가 모두 처음과 같다. 네 장으로 가능하고, 네 장을 고를 때 반드시 거쳐야 할 선택을 모두 확인했다. 답은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `수직선에서 부호를 바꾼 수의 위치를 구간의 양 끝까지 포함하여 비교하고, $${required}$의 카드가 첫째 구간에서 빠진다는 사실과 두 구간의 카드 수를 바꾸지 않는 카드를 모두 밝혔다.`,
        `$${required}$가 첫째 구간에서 빠지지만 둘째 구간에서는 그대로 남음을 밝혔다.`,
        "각 카드에 대해 처음 수와 부호를 바꾼 수의 두 구간 포함 여부를 한 표에 바르게 나타냈다.",
        "구간의 끝에 있는 수는 구간에 넣지 않거나, 부호가 바뀌어도 수직선의 같은 쪽에 있다고 보았다.",
      ),
      mark(
        `첫째 구간을 채우려면 ${list(entersFirst)}인 카드가 필요하고, 둘째 구간에서 줄어든 한 장을 채우려면 $${outer}$의 카드도 필요함을 연결하여 설명했다.`,
        "첫째 구간을 채우는 후보를 맞게 찾았거나, 그 카드가 둘째 구간에서 빠짐을 설명했다.",
        "두 구간에 든 카드 수의 증가와 감소를 표에 적어, 서로 상쇄되는 선택에 들어갈 세 장을 찾아냈다.",
        "첫째 구간을 채운 카드가 둘째 구간에서 빠지는 것을 세지 않았다.",
      ),
      mark(
        `세 장에서 음수 카드는 한 장 줄어들므로 적어도 한 장을 더 바꾸어야 함을 보였다. 마지막 선택 ${list(addsNegative)}를 앞의 선택과 짝지어 모든 경우에서 세 카드 수가 처음과 같음을 설명했다.`,
        "음수 카드를 더 늘려야 함을 설명했거나, 네 장을 바꾸어 조건을 만족시키는 경우를 하나 확인했다.",
        "카드를 한 장 또는 세 장 바꾸면 처음과 음수 카드 수가 같을 수 없음을 보이고, 두 장으로는 두 구간을 지킬 수 없음을 보였다. 이어 네 장을 고르는 경우를 빠짐없이 비교했다.",
        "두 구간의 카드 수만 처음과 같으면 충분하다고 보고 세 장으로 끝냈다.",
      ),
    ],
  };
}

export const preserveWindowCountsBySignFlips = medium({
  id,
  section: "수의 대소관계",
  directSelectionOnly: true,
  prerequisites: ["m1-02-01-c7"],
  title: "두 구간의 카드 수를 유지하는 부호 바꾸기",
  insight:
    "한 구간에서 빠지는 카드를 채우면 다른 구간에서 카드가 빠진다. 두 구간의 카드 수를 차례로 맞춘 뒤 음수 카드 수도 처음과 같게 하는 최소 선택을 찾는다.",
  cases: [
    caseOf([2, -5, 7, -9, -12, -15]),
    caseOf([-18, 11, -4, 2, -14, 8]),
    caseOf([12, -15, -6, -3, 19, 7]),
    caseOf([-6, 13, 3, -17, 21, 9]),
    caseOf([25, -7, 11, -18, -4, -14]),
    caseOf([-22, 15, 4, -19, -10, 12]),
    caseOf([14, 23, -8, -20, 3, 17]),
    caseOf([-27, -9, -21, 5, 19, -12]),
  ],
  solve(content, figure) {
    const numbers = [...content.matchAll(/\$(-?\d+)\$/gu)].map(([, n]) =>
      Number(n),
    );
    const cards = numbers.slice(0, 6);
    const [lo, hi, secondLo, secondHi, required] = numbers.slice(6);
    if (
      figure !== undefined ||
      numbers.length !== 11 ||
      numbers.some((n) => !Number.isSafeInteger(n)) ||
      new Set(cards.map(Math.abs)).size !== 6 ||
      cards.includes(0) ||
      !cards.includes(required) ||
      lo > hi ||
      secondLo > secondHi ||
      content !==
        statement({
          cards,
          required,
          first: [lo, hi],
          second: [secondLo, secondHi],
        })
    ) {
      throw new Error("인쇄된 카드와 두 구간의 조건을 확인해야 합니다.");
    }
    const counts = (values: readonly number[]) => [
      values.filter((n) => lo <= n && n <= hi).length,
      values.filter((n) => secondLo <= n && n <= secondHi).length,
      values.filter((n) => n < 0).length,
    ];
    const initial = counts(cards);
    let best = cards.length + 1;
    let groups: number[][] = [];
    for (let mask = 0; mask < 2 ** cards.length; mask++) {
      const group = cards.filter((_, i) => (mask & (1 << i)) !== 0);
      if (!group.includes(required) || group.length > best) continue;
      const moved = cards.map((n) => (group.includes(n) ? -n : n));
      if (counts(moved).some((count, i) => count !== initial[i])) continue;
      if (group.length < best) {
        best = group.length;
        groups = [];
      }
      groups.push(group);
    }
    if (groups.length === 0) throw new Error("조건에 맞는 선택이 없습니다.");
    return answerOf(groups);
  },
  methodEvidence() {
    return [
      ["수직선에서", "구간의 양 끝"],
      ["첫째 구간을 채우려면", "둘째 구간에서 줄어든 한 장"],
      ["음수 카드는 한 장 줄", "적어도 한 장을 더 바꾸어야"],
    ];
  },
});

export const m1WrittenPhase2TwentiethOrderFamilies = [
  preserveWindowCountsBySignFlips,
];
