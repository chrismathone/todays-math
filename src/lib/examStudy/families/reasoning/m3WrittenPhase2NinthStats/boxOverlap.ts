import { mark, requireCondition } from "../foundations/shared";
import { proof, range, response } from "../lessons/shared";
import { reasoningJosa } from "../reasoningJosa";
import type { ReasoningFamily } from "../types";
import { boxFigure, isFive, list, type Five } from "./boxShared";

function prompt(a: Five, b: Five) {
  return reasoningJosa(
    `가와 나의 상자그림을 같은 축에 나타냈다. 각각 서로 다른 정수 점수가 $7$개 있고, 가와 나의 중앙값은 차례로 $${a[2]}$점, $${b[2]}$점이다. 전체의 가운데 한 자리는 빼고 양쪽 절반의 중앙값을 각각 제$1$사분위수와 제$3$사분위수로 정한다. 두 자료에 공통으로 들어 있는 점수 중 어느 그림에도 다섯 요약값으로 표시되지 않은 점수가 적어도 하나 있다. 두 자료에 공통으로 들어 있는 점수는 최대 몇 개인지 구하시오. 그 최댓값을 만들 때 두 그림에 모두 표시되지 않은 공통 점수로 가능한 값을 모두 구하고, 최댓값을 만드는 예를 들어 설명하시오.`,
  );
}

const positions = ["셋째", "다섯째"];
const ordered = (a: Five, third: number, fifth: number) => [
  a[0],
  a[1],
  third,
  a[2],
  fifth,
  a[3],
  a[4],
];

function answerFor(max: number, scores: number[]) {
  return reasoningJosa(
    `공통 점수는 최대 $${max}$개이다. 이때 어느 그림에도 표시되지 않은 공통 점수로 가능한 값은 ${list(scores)}점이다.`,
  );
}

function make(a: Five, b: Five) {
  const slots = [a, b].map((five) => [
    range(five[1] + 1, five[2] - 1),
    range(five[2] + 1, five[3] - 1),
  ]);
  const choices = slots[0]
    .flatMap((aSlot, i) =>
      slots[1].map((bSlot, j) => {
        const common = aSlot.filter((n) => bSlot.includes(n));
        const restA = slots[0][1 - i].find((n) => b.includes(n));
        const restB = slots[1][1 - j].find((n) => a.includes(n));
        return {
          i,
          j,
          common,
          restA,
          restB,
          max: 3 + Number(restA !== undefined) + Number(restB !== undefined),
        };
      }),
    )
    .filter(({ common }) => common.length);
  requireCondition(choices.length > 0 && choices.every(({ max }) => max >= 4));
  const max = Math.max(...choices.map((c) => c.max));
  const best = choices.filter((c) => c.max === max);
  const scores = [...new Set(best.flatMap((c) => c.common))].sort(
    (x, y) => x - y,
  );
  const answer = answerFor(max, scores);
  const { i, j, common, restA, restB } = best[0];
  const aPick = slots[0].map((s, k) => (k === i ? common[0] : (restA ?? s[0])));
  const bPick = slots[1].map((s, k) => (k === j ? common[0] : (restB ?? s[0])));
  const cases = choices.map((choice) => {
    const aMatch =
      choice.restA === undefined
        ? `가의 남은 ${positions[1 - choice.i]} 자리는 나의 표시값으로 채울 수 없고`
        : `가의 남은 ${positions[1 - choice.i]} 자리는 나에 표시된 $${choice.restA}$점으로 채울 수 있고`;
    const bMatch =
      choice.restB === undefined
        ? `나의 남은 ${positions[1 - choice.j]} 자리는 가의 표시값으로 채울 수 없다.`
        : `나의 남은 ${positions[1 - choice.j]} 자리는 가에 표시된 $${choice.restB}$점으로 채울 수 있다.`;
    return `가의 ${positions[choice.i]}와 나의 ${positions[choice.j]}를 같게 하면 그 점수는 ${list(choice.common)}점 중 하나이다. ${aMatch} ${bMatch} 이 경우 공통 점수는 최대 $${choice.max}$개이다.`;
  });
  return {
    parameters: { a, b },
    branch:
      best.length === choices.length
        ? "가능한 모든 자리 쌍이 최댓값을 만듦"
        : "일부 자리 쌍만 최댓값을 만듦",
    content: prompt(a, b),
    figureSpec: boxFigure(a, b),
    ...response(
      answer,
      "어느 그림에도 표시되지 않은 공통 점수는 두 자료에서 모두 그림에 나타나지 않은 자리를 차지한다.",
      mark(
        `그림에서 최솟값, 세 사분위수, 최댓값을 읽으면 가는 ${list(a)}, 나는 ${list(b)}이다. 네 번째가 중앙값이고, 아래와 위에 세 값씩 있어 둘째와 여섯째가 제$1$사분위수와 제$3$사분위수이다. 따라서 그림에 없는 자리는 셋째와 다섯째이다. 두 그림에 함께 표시된 점수는 $${a[0]}$점과 $${a[4]}$점뿐이다.`,
        "한 자료의 다섯 수를 정확히 읽었거나, 그림에 나타나지 않은 자리가 셋째와 다섯째임을 설명했다.",
        "일곱 칸에 최솟값, 사분위수, 최댓값을 차례로 표시해 두 빈칸을 찾을 수 있다.",
        "상자 안의 점수는 모두 그림에서 값을 읽을 수 있다고 보았다.",
      ),
      mark(
        `셋째는 제$1$사분위수와 중앙값 사이, 다섯째는 중앙값과 제$3$사분위수 사이의 정수이다. 두 자료에서 각각 셋째 또는 다섯째 하나를 골라 공통 점수로 쓸 수 있는 값은 두 자리의 범위에 모두 들어 있는 정수이다. 이렇게 공통 점수 하나를 쓰면 두 자료마다 빈자리가 하나씩 남는다. 남은 두 자리에서 각자 상대 그림에 이미 표시된 값 하나를 택하면 맞는 자리마다 공통 점수가 하나 더 생긴다. 남은 두 자리끼리 같은 점수를 택하면 공통 점수가 최대 하나 늘어난다.`,
        "적어도 한 자리 쌍에서 가능한 공통 점수의 범위를 구했거나, 표시되지 않은 공통 점수 하나가 두 자료에서 자리를 하나씩 차지한다는 것을 설명했다.",
        "네 자리 쌍을 표로 만들어 공통 점수와 남은 빈칸의 역할을 적어도 된다.",
        "같은 빈자리를 표시되지 않은 공통 점수와 상대 그림에 표시된 공통 점수에 동시에 사용했다.",
      ),
      mark(
        `${cases.join(" ")} 나머지 자리 쌍은 두 자리의 범위에 함께 들어가는 정수가 없다. 가능한 자리 쌍마다 남은 자리 적어도 하나에 상대 그림의 표시값을 쓸 수 있으므로 남은 두 자리끼리 맞추어도 각 경우의 최댓값을 넘지 못한다. 표시값을 쓸 수 있는 자리에는 그 값을 쓰고, 쓸 수 없는 자리는 허용 범위 안의 아무 값으로 채우면 된다. 이 방법은 최댓값을 주는 자리 쌍에서 공유하는 정수 어느 것에도 적용된다. 예를 들어 가를 ${list(ordered(a, aPick[0], aPick[1]))}, 나를 ${list(ordered(b, bPick[0], bPick[1]))}로 두면 그림의 다섯 수가 그대로이고 공통 점수가 $${max}$개이다. ${answer}`,
        "한 자리 쌍에서 가능한 공통 점수의 개수를 바르게 한정했거나, 두 그림과 일치하면서 두 그림에 없는 공통 점수를 갖는 실제 자료를 만들었다.",
        "그림과 일치하는 두 자료를 만들고 공통 점수를 한 줄씩 대조하여 자리 범위별 최댓값을 증명해도 된다.",
        "한 예만 찾아 가장 많이 공통으로 갖는 경우라고 결론 내렸다.",
      ),
      "가능한 두 자료는 각 그림이 고정하는 다섯 값과 서로 다른 정수라는 조건을 함께 만족해야 한다.",
    ),
  };
}

function enumerate(five: Five) {
  const result: number[][] = [];
  for (const third of range(five[1] + 1, five[2] - 1)) {
    for (const fifth of range(five[2] + 1, five[3] - 1)) {
      result.push(ordered(five, third, fifth));
    }
  }
  return result;
}

function inspect(content: string, spec?: Record<string, unknown>) {
  const a = spec?.values;
  const b = (spec?.series2 as { values?: unknown } | undefined)?.values;
  requireCondition(
    isFive(a) &&
      isFive(b) &&
      spec?.kind === "boxPlot" &&
      content === prompt(a, b),
  );
  const records = [a, b].map(enumerate);
  let max = 0;
  const scores = new Set<number>();
  for (const first of records[0]) {
    for (const second of records[1]) {
      const common = first.filter((n) => second.includes(n));
      const unmarked = common.filter((n) => !a.includes(n) && !b.includes(n));
      if (!unmarked.length || common.length < max) continue;
      if (common.length > max) {
        max = common.length;
        scores.clear();
      }
      unmarked.forEach((n) => scores.add(n));
    }
  }
  requireCondition(max > 0);
  return proof(
    answerFor(
      max,
      [...scores].sort((x, y) => x - y),
    ),
    [list(a), list(b)],
    "두 자료에서 각각 셋째 또는 다섯째",
    `$${max}$개`,
  );
}

export const boxOverlap: ReasoningFamily = {
  id: "reasoning-m3-high-box-overlap-unmarked-score",
  grade: "중3",
  section: "상자그림",
  difficulty: "심화상",
  directSelectionOnly: true,
  prerequisites: ["m1-08-01-c4"],
  title: "표시되지 않은 공통 점수를 남기며 두 자료의 겹침 최대화하기",
  insight:
    "두 자료의 숨은 자리를 공통 점수 하나에 먼저 배정하고, 남는 자리마다 상대 그림의 고정 점수와 짝지을 수 있는지 비교한다.",
  cases: [
    make([2, 4, 9, 15, 22], [2, 6, 11, 18, 22]),
    make([3, 5, 10, 17, 22], [3, 8, 12, 15, 22]),
    make([4, 7, 12, 19, 23], [4, 8, 15, 21, 23]),
    make([2, 4, 11, 19, 24], [2, 9, 14, 16, 24]),
    make([3, 5, 10, 16, 22], [3, 11, 15, 19, 22]),
    make([4, 6, 10, 20, 25], [4, 7, 13, 18, 25]),
    make([5, 7, 13, 20, 25], [5, 14, 19, 23, 25]),
    make([6, 8, 14, 23, 26], [6, 12, 16, 21, 26]),
  ].map((item) => ({ ...item, steps: item.steps.map(reasoningJosa) })),
  solve: (content, spec) => inspect(content, spec).answer,
  methodEvidence: (content, spec) => inspect(content, spec).methods,
};
