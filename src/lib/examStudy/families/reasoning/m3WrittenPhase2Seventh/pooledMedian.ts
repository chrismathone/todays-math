import { stableStringify } from "../../../identity";
import { mark, requireCondition } from "../foundations/shared";
import { proof, range, response } from "../lessons/shared";
import { reasoningJosa } from "../reasoningJosa";
import type { ReasoningFamily } from "../types";

type Five = [number, number, number, number, number];
const list = (values: number[]) => "$" + values.join(", ") + "$";

function prompt(a: Five, b: Five) {
  return `그림은 가와 나의 점수 자료를 각각 나타낸 상자그림이다. 각 자료에는 서로 다른 정수 점수가 $7$개 있다. 가의 중앙값은 $${a[2]}$점이고 나의 제$1$사분위수는 $${b[1]}$점이다. 각 자료를 작은 것부터 놓고, 가운데 한 자리를 제외한 아래쪽과 위쪽 절반의 중앙값을 각각 제$1$사분위수와 제$3$사분위수로 정한다. 두 자료를 합칠 때 두 자료에 같은 점수가 있으면 각각 한 번씩 센다. 그림만으로 두 자료를 합친 중앙값을 하나로 정할 수 있는지 판단하시오. 그 중앙값의 최솟값과 최댓값을 구하고, 각각을 실제로 만드는 가와 나의 일곱 점수씩을 제시하시오.`;
}

function figure(a: Five, b: Five) {
  const axisMin = Math.min(a[0], b[0]);
  return {
    version: 2,
    kind: "boxPlot",
    label: "가",
    values: a,
    series2: { label: "나", values: b },
    axisMin,
    axisMax: Math.max(a[4], b[4]),
    axisStep: 1,
    maxWidth: 460,
    xLabel: "(점)",
    xLabelPosition: "below",
  };
}

function example(a: Five, b: Five, x: number, y: number) {
  return {
    a: [a[0], a[1], a[1] + 1, a[2], x, a[3], a[4]],
    b: [b[0], b[1], y, b[2], b[2] + 1, b[3], b[4]],
  };
}

type Records = { a: number[]; b: number[] };
type Bound = { median: number; records: Records };

function answerFor(min: Bound, max: Bound) {
  return `합친 자료의 중앙값의 최솟값은 $${min.median}$점이고, 이를 만드는 예로 가는 ${list(min.records.a)}, 나는 ${list(min.records.b)}이다. 최댓값은 $${max.median}$점이고, 이를 만드는 예로 가는 ${list(max.records.a)}, 나는 ${list(max.records.b)}이다. 두 상자그림만으로 합친 중앙값을 하나로 정할 수 없다.`;
}

function make(p: number, gap: number, offset: number) {
  const q = p + gap;
  const a: Five = [p - 5, p - 3, p, q - offset, q + 3];
  const b: Five = [p - 4, p + offset, q, q + 2, q + 4];
  const xLow = a[2] + 1;
  const xHigh = a[3] - 1;
  const yLow = b[1] + 1;
  const yHigh = b[2] - 1;
  const min = (xLow + yLow) / 2;
  const max = (xHigh + yHigh) / 2;
  const small = example(a, b, xLow, yLow);
  const large = example(a, b, xHigh, yHigh);
  const answer = answerFor(
    { median: min, records: small },
    { median: max, records: large },
  );
  return {
    parameters: { a, b },
    branch:
      offset === 0
        ? "두 가운데 후보의 범위가 같음"
        : "두 가운데 후보의 범위가 어긋남",
    content: prompt(a, b),
    figureSpec: figure(a, b),
    ...response(
      answer,
      mark(
        "상자그림에서 최솟값, 세 사분위수, 최댓값을 읽으면 가는 " +
          list(a) +
          ", 나는 " +
          list(b) +
          "이다. 일곱 값을 정렬하면 네 번째가 중앙값이다. 이 한 자리를 빼면 두 절반에 세 값씩 있으므로 제$1$사분위수는 두 번째, 제$3$사분위수는 여섯 번째이다. 그림에 나타난 다섯 수는 각 자료의 첫째, 둘째, 넷째, 여섯째, 일곱째 기록이다.",
        "두 상자그림 중 하나의 다섯 수를 바르게 읽었거나, 사분위수가 차지하는 자리를 바르게 설명했다.",
        "아래쪽 세 값과 위쪽 세 값을 자리 번호로 각각 써서 어느 자리의 값인지 보여도 된다.",
        "일곱 값에서 네 번째를 양쪽 절반에 다시 포함해 사분위수를 구했다.",
      ),
      mark(
        "가의 다섯째를 $x$, 나의 셋째를 $y$라 하면, 앞뒤 자리에 있는 값과 정수 조건으로 $" +
          xLow +
          "\\leq x\\leq " +
          xHigh +
          "$, $" +
          yLow +
          "\\leq y\\leq " +
          yHigh +
          "$이다. 가의 앞 네 값과 나의 앞 두 값은 모두 $x,y$ 이하이다. 가의 뒤 두 값과 나의 뒤 네 값은 모두 $x,y$ 이상이다. 따라서 합친 열네 값을 나열했을 때, 값이 같으면 자리를 바꾸어도 중앙값이 변하지 않으므로 일곱째와 여덟째에는 $x,y$를 작은 순서대로 놓을 수 있다.",
        "합친 자료에서 일곱째와 여덟째 기록을 평균 내야 함을 밝혔거나, $x,y$ 중 한 값의 범위를 바르게 구했다.",
        "가와 나의 기록을 한 수직선에 놓아 가운데 두 값보다 앞이나 뒤에 놓을 수 있는 값이 각각 여섯 개임을 보여도 된다.",
        "두 모둠의 중앙값을 평균 내면 합친 자료의 중앙값이 된다고 판단했다.",
      ),
      mark(
        "합친 중앙값은 $\\frac{x+y}{2}$이다. $" +
          xLow +
          "$와 $" +
          yLow +
          "$를 택한 가와 나의 전체 기록은 각각 " +
          list(small.a) +
          ", " +
          list(small.b) +
          "이다. 이때 중앙값은 $\\frac{" +
          xLow +
          "+" +
          yLow +
          "}{2}=" +
          min +
          "$이다. $" +
          xHigh +
          "$와 $" +
          yHigh +
          "$를 택한 가와 나의 전체 기록은 각각 " +
          list(large.a) +
          ", " +
          list(large.b) +
          "이다. 이때 중앙값은 $\\frac{" +
          xHigh +
          "+" +
          yHigh +
          "}{2}=" +
          max +
          "$이다. 두 경우 모두 각 자료의 첫째, 둘째, 넷째, 여섯째, 일곱째를 읽으면 그림에 나타난 다섯 수와 같다. 두 중앙값보다 작거나 큰 값은 $x,y$의 범위 때문에 나올 수 없다.",
        "최솟값 또는 최댓값을 만드는 두 자료를 한 쌍 제시하고 합친 중앙값을 바르게 구했다.",
        "다른 셋째 또는 다섯째 값을 사용해도 두 그림의 다섯 수를 보존하고 같은 극단을 얻으면 된다.",
        "각각의 경계값만 계산하고 그것들을 한꺼번에 이루는 기록을 제시하지 않았다.",
      ),
      "두 경우의 가와 나에서 상자그림은 각각 같지만 합친 자료의 중앙값은 다르다. 따라서 두 그림에 표시된 사분위수는 정확히 읽을 수 있어도 합친 중앙값은 하나로 알 수 없다.",
      answer,
    ),
  };
}

function isFive(value: unknown): value is Five {
  return (
    Array.isArray(value) &&
    value.length === 5 &&
    value.every((x, i) => Number.isInteger(x) && (i === 0 || x > value[i - 1]))
  );
}

function records(values: Five) {
  const result: number[][] = [];
  for (const third of range(values[1] + 1, values[2] - 1)) {
    for (const fifth of range(values[2] + 1, values[3] - 1)) {
      result.push([
        values[0],
        values[1],
        third,
        values[2],
        fifth,
        values[3],
        values[4],
      ]);
    }
  }
  return result;
}

function inspect(stem: string, spec: Record<string, unknown> | undefined) {
  const a = spec?.values;
  const b = (spec?.series2 as { values?: unknown } | undefined)?.values;
  requireCondition(
    isFive(a) &&
      isFive(b) &&
      stem === prompt(a, b) &&
      Math.max(a[4], b[4]) - Math.min(a[0], b[0]) <= 24 &&
      stableStringify(spec) === stableStringify(figure(a, b)),
  );
  let min: Bound | undefined;
  let max: Bound | undefined;
  const bs = records(b);
  for (const row of records(a)) {
    for (const other of bs) {
      const sorted = [...row, ...other].sort((x, y) => x - y);
      const median = (sorted[6] + sorted[7]) / 2;
      if (!min || median < min.median)
        min = { median, records: { a: row, b: other } };
      if (!max || median > max.median)
        max = { median, records: { a: row, b: other } };
    }
  }
  requireCondition(
    min !== undefined &&
      max !== undefined &&
      min.median < max.median &&
      a[2] < b[2] &&
      b[1] - a[2] >= 0 &&
      b[1] - a[2] <= 1 &&
      b[2] - a[3] >= 0 &&
      b[2] - a[3] <= 1,
  );
  return proof(
    answerFor(min, max),
    [list(a), list(b), "첫째, 둘째, 넷째, 여섯째, 일곱째"],
    [
      "$" + (a[2] + 1) + "\\leq x\\leq " + (a[3] - 1) + "$",
      "$" + (b[1] + 1) + "\\leq y\\leq " + (b[2] - 1) + "$",
      "일곱째와 여덟째",
    ],
    [
      "$\\frac{x+y}{2}$",
      `}=${min.median}$`,
      `}=${max.median}$`,
      list(min.records.a),
      list(min.records.b),
      list(max.records.a),
      list(max.records.b),
    ],
  );
}

export const pooledMedian: ReasoningFamily = {
  id: "reasoning-m3-lower-box-pooled-median",
  grade: "중3",
  section: "상자그림",
  difficulty: "심화하",
  directSelectionOnly: true,
  prerequisites: ["m1-08-01-c6", "m1-04-01-c1"],
  title: "두 상자그림에서 합친 자료의 중앙값 범위 찾기",
  insight:
    "두 요약의 사분위수는 고정되지만 합친 자료의 가운데에는 그림에 표시되지 않은 기록이 들어갈 수 있다.",
  cases: (
    [
      [8, 4],
      [12, 5],
      [16, 6],
      [20, 7],
    ] as const
  ).flatMap(([p, gap]) =>
    [make(p, gap, 0), make(p, gap, 1)].map((item) => ({
      ...item,
      steps: item.steps.map(reasoningJosa),
    })),
  ),
  solve: (stem, spec) => inspect(stem, spec).answer,
  methodEvidence: (stem, spec) => inspect(stem, spec).methods,
};
