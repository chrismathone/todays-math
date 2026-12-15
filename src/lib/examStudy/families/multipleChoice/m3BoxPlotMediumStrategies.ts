import { intBetween, pick } from "@/lib/elementary/rng";
import { nativeNumericChoice, readNumbers } from "./shared";

const section = "상자그림";
const tex = String.raw;
const plotOffsets = [
  [4, 10, 16, 22],
  [6, 12, 18, 24],
  [4, 12, 18, 24],
  [4, 10, 18, 24],
] as const;

function medianText(values: number[], start: number, count: number) {
  const first = start + Math.floor((count - 1) / 2);
  const second = start + Math.floor(count / 2);
  return first === second
    ? String(values[first])
    : tex`(${values[first]}+${values[second]})\div2=${(values[first] + values[second]) / 2}`;
}

export const M3_BOX_PLOT_MEDIUM_STRATEGIES_MCQ = [
  nativeNumericChoice({
    key: "count-hidden-quartile-pair-with-adjacent-gap-limit",
    title: "제1사분위수와 이웃 간격으로 가려진 기록의 범위 찾기",
    grade: "중3",
    section,
    difficulty: "심화중",
    directSelectionOnly: true,
    basis:
      "아래쪽 절반의 사분위수로 가려진 두 값의 합을 구하고, 같은 중앙값에서 두 값이 떨어진 거리에 세 이웃 간격의 제한을 적용한다.",
    make(rng) {
      const halfGap = intBetween(rng, 5, 11);
      const gap = 2 * halfGap + 1;
      const lower = intBetween(rng, 3, halfGap - 2);
      const leftLonger = intBetween(rng, 0, 1);
      const left = gap + lower - (1 - leftLonger);
      const right = gap + lower - leftLonger;
      const q1 = intBetween(rng, 34, 50);
      const low = q1 - left;
      const fourth = q1 + right;
      const answer = halfGap - lower + 1;
      return {
        parameters: { low, fourth, q1, gap },
        stem: tex`서로 다른 정수 여덟 개를 작은 것부터 나열했다. 아래쪽 네 값은 이 순서대로 $${low},x,y,${fourth}$이고, 이 네 값의 중앙값인 제$1$사분위수는 $${q1}$이다. 아래쪽 네 값에서 이웃한 두 값의 차는 어느 것도 $${gap}$보다 크지 않다. 셋째 값 $y$가 될 수 있는 정수는 모두 몇 개인가?`,
        answer,
        distractors: [halfGap, answer - 1, answer + 1, gap - lower + 1],
        solution: tex`아래쪽 네 값의 가운데 두 수는 $x,y$이므로 제$1$사분위수의 정의에 따라 $(x+y)\div2=${q1}$이다. 두 값은 서로 다르고 $x<y$이므로 제$1$사분위수에서 오른쪽으로 떨어진 거리를 양의 정수 $t$라 하면 $y=${q1}+t$, $x=${q1}-t$이다.

이웃한 세 간격은 각각 $x-${low}=${left}-t$, $y-x=2t$, $${fourth}-y=${right}-t$이다. 양 끝 간격이 $${gap}$ 이하이려면 $t\ge${left - gap}$이고 $t\ge${right - gap}$이어야 하므로 함께 적용하면 $t\ge${lower}$이다. 가운데 간격도 $${gap}$ 이하이므로 $2t\le${gap}$이다. $t$는 정수여서 $t\le${halfGap}$이다.

$${lower}\le t\le${halfGap}$이면 세 간격은 양수이고 모두 $${gap}$ 이하이다. 따라서 이 범위의 모든 $t$가 원래 순서와 간격 조건을 만족한다. 나머지 네 값은 $${fourth}$보다 큰 서로 다른 정수로 채울 수 있다. $y$는 $${q1 + lower}$부터 $${q1 + halfGap}$까지 하나씩 가능하므로 개수는 $${halfGap}-${lower}+1=${answer}$이다.`,
      };
    },
    solve(stem) {
      const [low, fourth, q1, gap] = readNumbers(
        stem,
        /네 값은 이 순서대로 \$(\d+),x,y,(\d+)\$.*사분위수는 \$(\d+)\$.*어느 것도 \$(\d+)\$/,
      );
      let count = 0;
      for (let x = low + 1; x < q1; x++) {
        const y = 2 * q1 - x;
        if (y < fourth && Math.max(x - low, y - x, fourth - y) <= gap) count++;
      }
      return count;
    },
  }),
  nativeNumericChoice({
    key: "match-box-plot-among-mixed-size-records",
    title: "자료 개수가 다른 기록을 하나의 상자그림과 대조하기",
    grade: "중3",
    section,
    difficulty: "심화중",
    directSelectionOnly: true,
    figure: "elem-1",
    basis:
      "같은 상자그림에 대응하는 다섯 수를 읽고, 자료 수와 각 절반의 수에 따라 가운데 한 값 또는 두 값의 평균을 골라 기록을 가린다.",
    make(rng) {
      const origin = 2 * intBetween(rng, 5, 15);
      const step = intBetween(rng, 1, 3);
      const [q1, median, q3, high] = pick(rng, plotOffsets).map(
        (offset) => origin + step * offset,
      );
      const seven = [origin, q1, q1 + step, median, median + step, q3, high];
      const eight = [
        origin,
        q1 - step,
        q1 + step,
        median - step,
        median + step,
        q3 - step,
        q3 + step,
        high,
      ];
      const nine = [
        origin,
        q1 - step,
        q1 + step,
        median - step,
        median,
        median + step,
        q3 - step,
        q3 + step,
        high,
      ];
      const ten = [
        origin,
        q1 - step,
        q1,
        q1 + step,
        median - step,
        median + step,
        q3 - step,
        q3,
        q3 + step,
        high,
      ];
      const edge = [...seven];
      const changeMinimum = intBetween(rng, 0, 1) === 0;
      edge[changeMinimum ? 0 : 6] += changeMinimum ? step : -step;
      const lower = [...eight];
      lower[1] += step;
      const central = [...ten];
      central[5] += step;
      const upper = [...nine];
      upper[6] += step;
      const records = [
        { values: pick(rng, [seven, eight, nine, ten]), kind: "correct" },
        { values: edge, kind: "edge" },
        { values: lower, kind: "lower" },
        { values: central, kind: "central" },
        { values: upper, kind: "upper" },
      ];
      for (let i = records.length - 1; i > 0; i--) {
        const j = intBetween(rng, 0, i);
        [records[i], records[j]] = [records[j], records[i]];
      }
      const answer =
        records.findIndex((record) => record.kind === "correct") + 1;
      const recordText = records
        .map(
          ({ values }, i) => `$${i + 1}$번 기록은 $${values.join(", ")}$이다.`,
        )
        .join("\n");
      const elimination = records
        .flatMap(({ values, kind }, i) => {
          const record = `$${i + 1}$번 기록`;
          switch (kind) {
            case "edge":
              return `${record}의 ${changeMinimum ? "최솟값" : "최댓값"}은 $${edge[changeMinimum ? 0 : 6]}$이다. 그림의 값과 다르다.`;
            case "lower":
              return `${record}의 제$1$사분위수는 아래쪽 네 값의 가운데 두 수의 평균인 $${medianText(values, 0, 4)}$이다.`;
            case "central":
              return `${record}의 중앙값은 열 값 중 가운데 두 수의 평균인 $${medianText(values, 0, 10)}$이다.`;
            case "upper":
              return `${record}의 제$3$사분위수는 전체 중앙값을 제외하고 위쪽 네 값의 가운데 두 수를 평균한 $${medianText(values, 5, 4)}$이다.`;
            default:
              return [];
          }
        })
        .join(" ");
      const correct = records[answer - 1].values;
      const count = correct.length;
      const half = Math.floor(count / 2);
      const figureSpec = {
        version: "elem-1",
        kind: "boxPlot",
        values: [origin, q1, median, q3, high],
        label: "자료",
        axisMin: origin,
        axisMax: high,
        axisStep: 2 * step,
        maxWidth: 360,
        xLabel: "(점)",
      };
      return {
        parameters: {
          origin,
          step,
          q1,
          median,
          q3,
          high,
          rows: records.map(({ values }) => values),
        },
        figureSpec,
        stem: tex`그림은 한 자료의 상자그림이다. 아래 기록은 점수를 작은 값부터 나열한 것이다. 자료의 개수가 홀수이면 가운데 한 값을 제외한다. 남은 값을 같은 개수의 아래쪽과 위쪽으로 나누고, 각 부분의 중앙값을 제$1$사분위수와 제$3$사분위수로 정한다. 그림과 일치하는 것은 몇 번 기록인가?

${recordText}`,
        answer,
        distractors: [1, 2, 3, 4, 5].filter((number) => number !== answer) as [
          number,
          number,
          number,
          number,
        ],
        solution: tex`눈금에 맞추어 왼쪽 수염 끝, 상자의 왼쪽 끝, 상자 안의 세로선, 상자의 오른쪽 끝, 오른쪽 수염 끝을 읽는다. 최솟값, 제$1$사분위수, 중앙값, 제$3$사분위수, 최댓값은 차례대로 $${figureSpec.values.join(", ")}$이다.

${elimination} 이 네 기록은 각각 그림과 다른 값이 있다.

기록 $${answer}$의 자료는 $${count}$개이다. 가운데를 기준으로 아래쪽과 위쪽은 각각 $${half}$개이며, 전체 중앙값은 $${medianText(correct, 0, count)}$이다. 아래쪽과 위쪽의 중앙값은 차례로 $${medianText(correct, 0, half)}$, $${medianText(correct, count - half, half)}$이다. 처음과 끝 값도 차례로 $${origin}$, $${high}$이므로 다섯 수가 모두 그림과 일치하는 기록은 $${answer}$번이다.`,
      };
    },
    solve(stem, _choices, figure) {
      if (
        figure?.kind !== "boxPlot" ||
        figure.series2 ||
        !Array.isArray(figure.values) ||
        figure.values.length !== 5
      )
        return NaN;
      const expected = figure.values;
      const candidates = [
        ...stem.matchAll(/\$([1-5])\$번 기록은 \$([\d, ]+)\$이다/g),
      ];
      const median = (row: number[]) =>
        (row[Math.floor((row.length - 1) / 2)] +
          row[Math.floor(row.length / 2)]) /
        2;
      const matches = candidates.filter(([, , identifiers]) => {
        const row = identifiers
          .split(", ")
          .map(Number)
          .sort((a, b) => a - b);
        const half = Math.floor(row.length / 2);
        const summary = [
          row[0],
          median(row.slice(0, half)),
          median(row),
          median(row.slice(-half)),
          row.at(-1),
        ];
        return summary.every((value, i) => value === expected[i]);
      });
      return candidates.length === 5 && matches.length === 1
        ? Number(matches[0][1])
        : NaN;
    },
  }),
];
