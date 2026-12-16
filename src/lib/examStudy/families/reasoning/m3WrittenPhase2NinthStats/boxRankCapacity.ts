import { mark, requireCondition } from "../foundations/shared";
import { proof, range, response } from "../lessons/shared";
import { reasoningJosa } from "../reasoningJosa";
import type { ReasoningFamily } from "../types";
import { boxFigure, isFive, list, type Five } from "./boxShared";

function prompt(a: Five, b: Five, excluded: number[]) {
  return reasoningJosa(
    `두 상자그림은 가와 나의 점수 자료이다. 자료 안에서 점수는 서로 다른 정수이고, 가와 나의 중앙값은 차례로 $${a[2]}$점과 $${b[2]}$점이다. 가에는 $${excluded[0]}$점인 기록이 없고 나에는 $${excluded[1]}$점인 기록이 없다. 두 자료의 기록 수는 같으며 각각 $7$개 이상인 홀수이다. 자료마다 가운데 한 자리를 제외한 아래쪽과 위쪽 절반의 중앙값을 각각 제$1$사분위수와 제$3$사분위수로 정한다. 각 자료의 기록 수로 가능한 값을 모두 구하고, 기록 수가 가장 많은 예를 두 자료 모두 제시하여 설명하시오.`,
  );
}

const valuesIn = (first: number, last: number, excluded: number) =>
  range(first, last).filter((n) => n !== excluded);

function answerFor(counts: number[]) {
  return reasoningJosa(`각 자료의 가능한 기록 수는 ${list(counts)}개이다.`);
}

const countsText = (counts: number[]) =>
  counts.length
    ? `가능한 기록 수는 ${list(counts)}개이다.`
    : "가능한 기록 수가 없다.";

function capacity(values: Five, excluded: number) {
  const [min, q1, middle, q3, max] = values;
  const buckets = (left: number, right: number) => [
    valuesIn(min, q1 - left - 1, excluded),
    valuesIn(q1 + left + 1, middle - 1, excluded),
    valuesIn(middle + 1, q3 - right - 1, excluded),
    valuesIn(q3 + right + 1, max, excluded),
  ];
  const left = [q1 - 1, q1 + 1].includes(excluded) ? 2 : 1;
  const right = [q3 - 1, q3 + 1].includes(excluded) ? 2 : 1;
  const exact = buckets(0, 0);
  const paired = buckets(left, right);
  return {
    exact,
    exactLimits: exact.map((g) => g.length),
    pairedLimits: paired.map((g) => g.length),
    pairs: `${list([q1 - left, q1 + left])}와 ${list([q3 - right, q3 + right])}`,
  };
}

function exampleFor(five: Five, groups: number[][], n: number) {
  return list([
    ...groups[0].slice(0, n),
    five[1],
    ...groups[1].slice(0, n),
    five[2],
    ...groups[2].slice(0, n),
    five[3],
    ...groups[3].slice(-n),
  ]);
}

function make(a: Five, b: Five, excluded: number[]) {
  const [ga, na] = [a, b].map((five, i) => capacity(five, excluded[i]));
  const exactMax = Math.min(...ga.exactLimits, ...na.exactLimits);
  const pairMax = Math.min(...ga.pairedLimits, ...na.pairedLimits);
  const exactSizes = range(1, exactMax).map((k) => 4 * k + 3);
  const pairedSizes = range(1, pairMax).map((n) => 4 * n + 5);
  const counts = [...exactSizes, ...pairedSizes].sort((x, y) => x - y);
  requireCondition(exactMax >= 1 && counts.at(-1) === 4 * exactMax + 3);
  const answer = answerFor(counts);
  return {
    parameters: { a, b, excluded },
    branch: pairedSizes.length
      ? "사분위수가 각각 두 값의 평균인 자료도 가능"
      : "사분위수가 각각 두 값의 평균인 자료는 불가능",
    content: prompt(a, b, excluded),
    figureSpec: boxFigure(a, b),
    ...response(
      answer,
      `그림에서 최솟값, 세 사분위수, 최댓값을 차례로 읽으면 가는 ${list(a)}, 나는 ${list(b)}이다. 전체 기록 수가 홀수이므로 가운데 한 자리를 빼면 양쪽 절반에 같은 개수의 기록이 놓인다. 이 개수가 홀수인 경우와 짝수인 경우를 나눈다.`,
      mark(
        `각 절반이 $2k+1$개이면 전체는 $4k+3$개이고 $k\\geq 1$이다. 각 절반의 가운데 자리에 제$1$사분위수와 제$3$사분위수가 실제로 놓인다. 최솟값 이상 제$1$사분위수 미만, 제$1$사분위수와 중앙값 사이, 중앙값과 제$3$사분위수 사이, 제$3$사분위수 초과 최댓값 이하의 네 구간에 각각 $k$개씩 필요하다. 각 자료에 없다고 한 점수를 빼면 이 네 구간에서 쓸 수 있는 정수는 왼쪽부터 가에서 ${list(ga.exactLimits)}개, 나에서 ${list(na.exactLimits)}개이다. 두 자료 모두 네 구간을 채우려면 $1\\leq k\\leq ${exactMax}$이어야 한다. 이 범위에서는 처음 구간에 최솟값, 끝 구간에 최댓값을 포함해 필요한 개수만큼 고를 수 있다. ${countsText(exactSizes)}`,
        "절반이 홀수 개일 때 사분위수가 실제 기록임을 밝혔거나, 한 자료에서 네 구간 중 두 구간의 정수 수를 바르게 셌다.",
        "두 자료에서 각각 허용되는 기록 수를 구하고 공통인 수만 골라 같은 결론을 얻을 수 있다.",
        "사분위수와 전체 중앙값의 자리까지 네 구간의 빈자리에 포함하여 셌다.",
      ),
      mark(
        `각 절반이 $2k$개이면 전체는 $4k+1$개이고 $k\\geq 2$이다. 제$1$사분위수를 만드는 두 값은 제$1$사분위수에서 같은 거리만큼 떨어진 서로 다른 정수이며, 제$3$사분위수를 만드는 두 값도 마찬가지이다. 각 자료에 없다고 한 점수를 피하면서 두 값을 각 사분위수에 가장 가깝게 두면 가의 두 쌍은 ${ga.pairs}, 나의 두 쌍은 ${na.pairs}이다. 쌍을 더 벌리면 그 쌍의 작은 값 앞쪽과 큰 값 뒤쪽에서 쓸 수 있는 정수가 줄어든다. 따라서 가장 가까운 쌍으로도 필요한 자리를 채우지 못하면 더 먼 쌍을 택해도 채울 수 없다.`,
        "어느 한 사분위수를 만드는 두 값이 사분위수에서 같은 거리만큼 떨어져야 한다고 설명했다.",
        "두 값의 합을 사분위수의 두 배로 두고, 각 쌍을 벌려 보며 사분위수 쌍 바깥의 구간이 좁아짐을 보여도 된다.",
        "금지된 점수를 사분위수의 쌍에 넣었거나 두 값을 더 멀리 놓으면 오히려 양옆 자리가 늘어난다고 보았다.",
      ),
      mark(
        `가장 가까운 두 쌍을 놓으면 최솟값부터 왼쪽 쌍의 작은 값 전까지, 왼쪽 쌍의 큰 값과 중앙값 사이, 중앙값과 오른쪽 쌍의 작은 값 사이, 오른쪽 쌍의 큰 값 다음부터 최댓값까지의 네 구간에 $k-1$개씩 채워야 한다. 쓸 수 있는 정수는 왼쪽부터 가에서 ${list(ga.pairedLimits)}개, 나에서 ${list(na.pairedLimits)}개여서 $k-1$은 $${pairMax}$ 이하여야 한다. ${pairedSizes.length ? "이 범위에서는 양 끝 점수를 포함해 필요한 개수만큼 고르면 두 자료를 모두 만들 수 있다." : "$k-1$은 적어도 $1$이어야 하므로 이 경우에는 두 자료를 만들 수 없다."} ${countsText(pairedSizes)} 두 경우를 합하면 다음과 같다. ${answer} 기록 수가 가장 많은 예로 가는 ${exampleFor(a, ga.exact, exactMax)}, 나는 ${exampleFor(b, na.exact, exactMax)}이다. 두 자료 모두 각 절반의 기록 수는 $${2 * exactMax + 1}$개이며 그 절반의 가운데 값은 각각 그림의 제$1$사분위수와 제$3$사분위수이다.`,
        "짝수 개 절반에서 네 구간을 채울 자리 수를 바르게 설명했거나, 최댓값을 만드는 두 자료 가운데 하나를 바르게 구성했다.",
        "각 자료에 대해 양쪽 절반을 따로 구성하고 그중 개수가 같은 배열의 존재를 보이며 결론을 확인해도 된다.",
        "두 자료의 구간들 중 가장 좁은 조건을 적용하지 않았거나, 두 자료에서 기록 수가 달라도 된다고 보았다.",
      ),
      "두 자료의 기록 수가 같으려면 각 자료의 네 구간이 같은 자리 수를 채울 수 있어야 한다.",
    ),
  };
}

function observedHalfSizes(values: number[], goal: number) {
  const possible = new Set<number>();
  for (let mask = 1; mask < 2 ** values.length; mask += 2) {
    // The first value is the required extreme on either side.
    const sample = values.filter((_, i) => mask & (1 << i));
    const low = Math.floor((sample.length - 1) / 2);
    const high = Math.floor(sample.length / 2);
    if (sample[low] + sample[high] === 2 * goal) possible.add(sample.length);
  }
  return possible;
}

function actualSizes(five: Five, excluded: number) {
  const [min, q1, middle, q3, max] = five;
  requireCondition(
    middle - min <= 14 &&
      max - middle <= 14 &&
      min < excluded &&
      excluded < max &&
      !five.includes(excluded),
  );
  const lower = observedHalfSizes(valuesIn(min, middle - 1, excluded), q1);
  const upper = observedHalfSizes(
    valuesIn(middle + 1, max, excluded).reverse(),
    q3,
  );
  return [...lower]
    .filter((n) => n >= 3 && upper.has(n))
    .map((n) => 2 * n + 1)
    .sort((x, y) => x - y);
}

function inspect(content: string, spec?: Record<string, unknown>) {
  const a = spec?.values;
  const b = (spec?.series2 as { values?: unknown } | undefined)?.values;
  const excluded = [...content.matchAll(/\$(\d+)\$점인 기록이 없/g)].map((m) =>
    Number(m[1]),
  );
  requireCondition(
    isFive(a) &&
      isFive(b) &&
      spec?.kind === "boxPlot" &&
      excluded.length === 2 &&
      content === prompt(a, b, excluded),
  );
  const other = new Set(actualSizes(b, excluded[1]));
  const counts = actualSizes(a, excluded[0]).filter((n) => other.has(n));
  return proof(
    answerFor(counts),
    countsText(counts.filter((n) => n % 4 === 3)),
    "같은 거리만큼 떨어진",
    countsText(counts.filter((n) => n % 4 === 1)),
  );
}

export const boxRankCapacity: ReasoningFamily = {
  id: "reasoning-m3-high-box-feasible-record-counts",
  grade: "중3",
  section: "상자그림",
  difficulty: "심화상",
  directSelectionOnly: true,
  prerequisites: ["m1-08-01-c4", "m1-08-01-c6"],
  title: "두 상자그림을 만들 수 있는 공통 기록 수 모두 구하기",
  insight:
    "양쪽 절반의 홀짝에 따라 고정된 자리의 수가 달라진다. 사분위수를 만드는 가장 가까운 정수 쌍으로 양옆의 빈자리를 확보하고, 두 자료가 함께 만족하는 기록 수를 구한다.",
  cases: [
    make([3, 7, 11, 16, 21], [5, 9, 14, 20, 24], [6, 21]),
    make([4, 9, 12, 18, 23], [2, 7, 13, 18, 24], [10, 19]),
    make([5, 9, 14, 20, 24], [2, 7, 13, 18, 24], [21, 17]),
    make([6, 10, 15, 18, 23], [3, 8, 13, 19, 24], [17, 7]),
    make([2, 7, 13, 18, 24], [4, 8, 13, 19, 24], [19, 7]),
    make([3, 8, 11, 16, 22], [5, 9, 14, 20, 24], [9, 21]),
    make([4, 8, 13, 19, 24], [5, 11, 16, 20, 25], [7, 19]),
    make([5, 10, 16, 19, 25], [3, 7, 11, 16, 21], [18, 6]),
  ].map((item) => ({ ...item, steps: item.steps.map(reasoningJosa) })),
  solve: (content, spec) => inspect(content, spec).answer,
  methodEvidence: (content, spec) => inspect(content, spec).methods,
};
