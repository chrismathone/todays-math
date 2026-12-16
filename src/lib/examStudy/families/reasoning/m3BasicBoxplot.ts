import { stableStringify } from "../../identity";
import { mark, requireCondition } from "./foundations/shared";
import { range, response } from "./lessons/shared";
import type { ReasoningFamily } from "./types";

const section = "상자그림";
const tex = String.raw;
type Five = [number, number, number, number, number];
type Group = "가" | "나";
const quartile = (n: number) => tex`제$${n}$사분위수`;
const ordinal = (n: number) => tex`$${n}$번째`;

function positionsPrompt(
  count: number,
  q1: number,
  median: number,
  q3: number,
) {
  return tex`서로 다른 수 $${count}$개를 작은 것부터 나열했다. 전체 자료의 가운데 한 자리를 제외한 두 절반의 중앙값을 각각 ${quartile(1)}, ${quartile(3)}으로 정한다. 상자그림을 그릴 때 상자의 왼쪽 끝, 상자 안의 세로선, 상자의 오른쪽 끝에 표시할 값은 차례로 $${q1}$, $${median}$, $${q3}$이다. 가운데 세로선의 값이 자료에서 몇 번째인지 구하고, 상자 양 끝의 값이 실제 자료에 들어 있는지 어떤 자리에서 정해지는지를 근거로 설명하시오.`;
}

function positionsAnswer(count: number, median: number) {
  return tex`가운데 세로선의 값 $${median}$은 작은 것부터 ${ordinal((count + 1) / 2)}이다. 상자 양 끝의 값은 모두 실제 자료에 ${count === 7 ? "들어 있다" : "들어 있지 않다"}.`;
}

function positionsData(content: string) {
  const [count, q1Index, q3Index, q1, median, q3] = [
    ...content.matchAll(/\$(\d+)\$/g),
  ].map(([, value]) => Number(value));
  requireCondition(
    (count === 7 || count === 9) &&
      q1Index === 1 &&
      q3Index === 3 &&
      q1 !== undefined &&
      median !== undefined &&
      q3 !== undefined &&
      q1 < median &&
      median < q3 &&
      content === positionsPrompt(count, q1, median, q3),
  );
  return { count, q1, median, q3 };
}

const observedPositions: ReasoningFamily = {
  id: "reasoning-m3-basic-box-quartiles-as-observations",
  grade: "중3",
  section,
  difficulty: "기본",
  directSelectionOnly: true,
  title: "상자 끝의 사분위수가 실제 자료에 있는지 판단하기",
  insight:
    "전체 가운데 자리와 양쪽 절반의 가운데 자리를 구별해, 사분위수가 한 기록인지 이웃한 두 기록 사이의 값인지 판정한다.",
  cases: range(20, 27).flatMap((median) =>
    [2, 3].flatMap((gap) =>
      [7, 9].map((count) => {
        const q1 = median - 3 * gap;
        const q3 = median + 4 * gap;
        const middle = (count + 1) / 2;
        const answer = positionsAnswer(count, median);
        return {
          parameters: { count, q1, median, q3 },
          branch:
            count === 7
              ? "각 절반의 중앙값이 한 기록임"
              : "각 절반의 중앙값이 기록 사이에 있음",
          content: positionsPrompt(count, q1, median, q3),
          ...response(
            answer,
            "상자 안의 세로선은 전체 중앙값을 나타낸다. 상자의 양 끝은 아래쪽 절반과 위쪽 절반의 중앙값을 나타낸다.",
            mark(
              tex`전체 $${count}$개 중 중앙값 $${median}$은 작은 것부터 ${ordinal(middle)}이다. 이 한 자리를 빼면 아래쪽과 위쪽에 각각 $${middle - 1}$개가 남는다.`,
              "전체 중앙값의 위치를 구했으나 각 절반에 남는 자료의 수를 설명하지 못했다.",
              "가운데를 기준으로 양쪽에 있는 자리의 개수를 써도 된다.",
              "가운데 자리를 두 절반 중 한쪽에 다시 넣었다.",
            ),
            mark(
              count === 7
                ? tex`아래쪽 세 자리의 가운데는 전체에서 ${ordinal(2)}이고, 위쪽 세 자리의 가운데는 전체에서 ${ordinal(6)}이다. 따라서 상자 양 끝 $${q1}$과 $${q3}$은 그 자리에 기록된 실제 자료이다.`
                : tex`아래쪽 절반의 중앙값은 전체 ${ordinal(2)}와 ${ordinal(3)} 값의 평균이고, 위쪽 절반의 중앙값은 ${ordinal(7)}와 ${ordinal(8)} 값의 평균이다. 자료가 모두 다르므로 각 평균은 이웃한 두 값 사이에 있다. 그 사이에는 기록된 값이 없으므로 상자 양 끝 $${q1}$과 $${q3}$은 실제 자료에 들어 있지 않다.`,
              "한쪽 사분위수에 해당하는 자리나 두 자리의 평균을 정확히 밝혔다.",
              "정렬한 자리의 번호에 표시하여 실제 기록인지를 설명해도 된다.",
              "정렬된 자료의 두 이웃한 값의 평균을 실제 기록이라고 보았다.",
            ),
            "상자그림의 세로선은 순서상의 기준값을 나타낸다. 실제 기록인지 판단하려면 기준값을 한 자리에서 읽는지, 두 자리의 평균으로 구하는지 확인해야 한다.",
            answer,
          ),
        };
      }),
    ),
  ),
  solve(content) {
    const { count, median } = positionsData(content);
    return positionsAnswer(count, median);
  },
  methodEvidence(content) {
    const { count, q1, median, q3 } = positionsData(content);
    const positions = count === 7 ? [2, 6] : [2, 3, 7, 8];
    return [
      [tex`$${median}$`, ordinal((count + 1) / 2), tex`$${(count - 1) / 2}$개`],
      [...positions.map(ordinal), tex`$${q1}$`, tex`$${q3}$`],
    ];
  },
};

function pairedPlot(axisMin: number, axisStep: number, ga: Five, na: Five) {
  return {
    version: 2,
    kind: "boxPlot",
    label: "가",
    values: ga,
    series2: { label: "나", values: na },
    axisMin,
    axisMax: axisMin + 15 * axisStep,
    axisStep,
    maxWidth: 420,
    xLabel: "(점)",
    xLabelPosition: "below",
  };
}

function spreadPrompt(origin: number, step: number, gaMin: number) {
  return tex`그림은 서로 다른 점수 $8$개인 가 자료와 서로 다른 점수 $12$개인 나 자료의 상자그림이다. 두 상자그림은 $${origin}$점부터 $${step}$점 간격인 같은 축 위에 있고 가 자료의 최솟값은 $${gaMin}$점이다. 두 자료의 전체 범위와 상자의 폭을 각각 구하시오. 상자가 더 긴 자료의 전체 범위도 더 크다고 할 수 있는지 두 결과를 근거로 설명하시오.`;
}

function spreadAnswer(
  gaRange: number,
  naRange: number,
  gaBox: number,
  naBox: number,
) {
  const longer: Group = gaBox > naBox ? "가" : "나";
  const wider: Group = gaRange > naRange ? "가" : "나";
  return tex`전체 범위는 가가 $${gaRange}$점, 나가 $${naRange}$점이고, 상자의 폭은 가가 $${gaBox}$점, 나가 $${naBox}$점이다. 상자는 ${longer} 자료가 더 길고, 전체 범위는 ${wider} 자료가 더 크다.`;
}

function isFive(values: unknown): values is Five {
  return (
    Array.isArray(values) &&
    values.length === 5 &&
    values.every(
      (value, i) =>
        Number.isInteger(value) && (i === 0 || value > values[i - 1]),
    )
  );
}

function spreadData(
  content: string,
  figure: Record<string, unknown> | undefined,
) {
  const [, , start, tick, minimum] = [...content.matchAll(/\$(\d+)\$/g)].map(
    ([, value]) => Number(value),
  );
  const { values: ga, series2 } = figure ?? {};
  const na = (series2 as Record<string, unknown> | undefined)?.values;
  requireCondition(
    start !== undefined &&
      tick !== undefined &&
      tick > 0 &&
      start >= 0 &&
      minimum !== undefined &&
      isFive(ga) &&
      isFive(na) &&
      minimum === ga[0] &&
      [...ga, ...na].every(
        (value) =>
          value >= start &&
          value <= start + 15 * tick &&
          (value - start) % tick === 0,
      ) &&
      content === spreadPrompt(start, tick, minimum) &&
      stableStringify(figure) ===
        stableStringify(pairedPlot(start, tick, ga, na)),
  );
  return { ga, na };
}

const layouts = [
  { wide: [1, 6, 8, 10, 15], compact: [3, 5, 8, 12, 14] },
  { wide: [2, 5, 8, 10, 15], compact: [4, 6, 9, 13, 15] },
] as const;

function scaleSummary(
  values: readonly [number, number, number, number, number],
  start: number,
  step: number,
): Five {
  const [a, b, c, d, e] = values;
  return [
    start + a * step,
    start + b * step,
    start + c * step,
    start + d * step,
    start + e * step,
  ];
}

const compareSpread: ReasoningFamily = {
  id: "reasoning-m3-basic-box-full-and-middle-spread",
  grade: "중3",
  section,
  difficulty: "기본",
  directSelectionOnly: true,
  title: "전체 범위와 상자의 폭을 나누어 비교하기",
  insight:
    "같은 축의 두 상자그림에서 수염 끝과 상자 끝을 각각 읽어, 비교하는 부분에 따라 넓은 자료가 달라질 수 있음을 설명한다.",
  cases: [20, 25, 30, 35].flatMap((start) =>
    [2, 3].flatMap((step) =>
      layouts.flatMap(({ wide, compact }) =>
        (["가", "나"] as const).map((wideGroup) => {
          const ga = scaleSummary(
            wideGroup === "가" ? wide : compact,
            start,
            step,
          );
          const na = scaleSummary(
            wideGroup === "나" ? wide : compact,
            start,
            step,
          );
          const [gaMin, gaQ1, , gaQ3, gaMax] = ga;
          const [naMin, naQ1, , naQ3, naMax] = na;
          const gaRange = gaMax - gaMin;
          const naRange = naMax - naMin;
          const gaBox = gaQ3 - gaQ1;
          const naBox = naQ3 - naQ1;
          const longer = wideGroup === "가" ? "나" : "가";
          const answer = spreadAnswer(gaRange, naRange, gaBox, naBox);
          return {
            parameters: { start, step, ga, na },
            branch:
              wideGroup === "가"
                ? "가의 범위와 나의 상자가 더 큼"
                : "나의 범위와 가의 상자가 더 큼",
            content: spreadPrompt(start, step, gaMin),
            figureSpec: pairedPlot(start, step, ga, na),
            ...response(
              answer,
              "두 상자그림이 같은 축에 있으므로 같은 길이는 같은 점수 차를 나타낸다.",
              mark(
                tex`수염의 맨 왼쪽 끝은 최솟값, 맨 오른쪽 끝은 최댓값이다. 전체 범위는 가가 $${gaMax}-${gaMin}=${gaRange}$점, 나가 $${naMax}-${naMin}=${naRange}$점이므로 ${wideGroup} 자료가 더 크다.`,
                "한 자료의 수염 양 끝을 바르게 읽고 전체 범위를 계산했다.",
                "한 칸의 점수에 수염 양 끝 사이의 칸 수를 곱해도 된다.",
                "상자 양 끝을 최솟값과 최댓값으로 읽었다.",
              ),
              mark(
                tex`상자의 왼쪽 끝은 ${quartile(1)}, 오른쪽 끝은 ${quartile(3)}이다. 상자의 폭은 가가 $${gaQ3}-${gaQ1}=${gaBox}$점, 나가 $${naQ3}-${naQ1}=${naBox}$점이므로 ${longer} 자료의 상자가 더 길다.`,
                "한 자료의 상자 양 끝을 바르게 읽고 상자의 폭을 계산했다.",
                "같은 축에서 각 상자 안의 칸 수에 한 칸의 점수를 곱해도 된다.",
                "중앙값 한쪽의 길이만 상자 전체의 폭으로 보았다.",
              ),
              tex`상자의 폭은 가운데 절반이 놓인 구간만 나타낸다. 이 그림에서 상자가 더 긴 ${longer} 자료는 전체 범위가 더 작으므로, 상자의 폭만 보고 전체 범위의 크기를 판단할 수 없다.`,
              answer,
            ),
          };
        }),
      ),
    ),
  ),
  solve(content, figure) {
    const { ga, na } = spreadData(content, figure);
    const width = (values: Five, a: number, b: number) =>
      values[b]! - values[a]!;
    return spreadAnswer(
      width(ga, 0, 4),
      width(na, 0, 4),
      width(ga, 1, 3),
      width(na, 1, 3),
    );
  },
  methodEvidence(content, figure) {
    const { ga, na } = spreadData(content, figure);
    return [
      [ga, na].map((v) => tex`${v[4]}-${v[0]}=${v[4] - v[0]}`),
      [ga, na].map((v) => tex`${v[3]}-${v[1]}=${v[3] - v[1]}`),
    ];
  },
};

export const m3BasicBoxplot = [observedPositions, compareSpread];
