import { mark, requireCondition } from "./foundations/shared";
import { range, response } from "./lessons/shared";
import type { ReasoningFamily } from "./types";

const section = "대푯값과 산포도";
const tex = String.raw;
type Group = "가" | "나";
const otherGroup = (group: Group): Group => (group === "가" ? "나" : "가");
const sequence = (values: readonly number[]) => values.join(", ");
const total = (values: readonly number[]) =>
  values.reduce((sum, value) => sum + value, 0);

function zeroSpreadPrompt(
  count: number,
  mean: number,
  gaVariance: number,
  naVariance: number,
) {
  return tex`같은 단위로 잰 측정값이 가 자료와 나 자료에 각각 $${count}$개씩 있다. 두 자료의 평균은 모두 $${mean}$이고, 분산은 가 자료가 $${gaVariance}$, 나 자료가 $${naVariance}$이다. 모든 측정값이 같은 자료를 고르고 그 측정값을 구하시오. 다른 자료에는 $${mean}$보다 큰 값과 작은 값이 각각 반드시 있는지 편차를 이용해 설명하시오.`;
}

function zeroSpreadAnswer(group: Group, mean: number) {
  return tex`${group} 자료의 모든 측정값은 $${mean}$이다. ${otherGroup(group)} 자료에는 $${mean}$보다 큰 값과 작은 값이 각각 반드시 있다.`;
}

function readZeroSpread(content: string) {
  const [count, mean, gaVariance, naVariance] = [
    ...content.matchAll(/\$(\d+)\$/g),
  ].map(([, value]) => Number(value));
  requireCondition(
    count !== undefined &&
      count >= 2 &&
      mean !== undefined &&
      gaVariance !== undefined &&
      naVariance !== undefined &&
      ((gaVariance === 0 && naVariance > 0) ||
        (gaVariance > 0 && naVariance === 0)) &&
      content === zeroSpreadPrompt(count, mean, gaVariance, naVariance),
  );
  return { count, mean, gaVariance, naVariance };
}

const zeroSpread: ReasoningFamily = {
  id: "reasoning-m3-basic-spread-zero-and-both-sides",
  grade: "중3",
  section,
  difficulty: "기본",
  directSelectionOnly: true,
  title: "분산으로 평균 양쪽의 측정값 판단하기",
  insight:
    "편차 제곱의 합과 부호 있는 편차의 합이 각각 무엇을 알려 주는지 이용해 개별 측정값을 판단한다.",
  cases: range(14, 21).flatMap((mean) =>
    [4, 5].flatMap((count) =>
      (["가", "나"] as const).map((zeroGroup) => {
        const distance = 1 + (mean % 4);
        const positiveVariance = (count === 4 ? 1 : 2) * distance ** 2;
        const [gaVariance, naVariance] =
          zeroGroup === "가" ? [0, positiveVariance] : [positiveVariance, 0];
        const unequal = otherGroup(zeroGroup);
        const answer = zeroSpreadAnswer(zeroGroup, mean);
        return {
          parameters: { count, mean, gaVariance, naVariance },
          branch:
            zeroGroup === "가"
              ? "가 자료의 모든 값이 일치함"
              : "나 자료의 모든 값이 일치함",
          content: zeroSpreadPrompt(count, mean, gaVariance, naVariance),
          ...response(
            answer,
            tex`각 측정값에서 평균 $${mean}$을 빼면 그 값의 편차가 된다. 분산은 편차를 제곱한 값들의 평균이다.`,
            mark(
              tex`${zeroGroup} 자료의 편차 제곱의 합은 $0\times${count}=0$이다. 각 제곱은 음수가 아니므로 합이 $0$이 되려면 모든 편차가 $0$이어야 한다. 따라서 모든 측정값은 평균인 $${mean}$이다.`,
              "편차 제곱의 합이 $0$임을 구했으나 각각의 편차가 왜 $0$인지 설명하지 못했다.",
              "평균과 다른 값이 하나라도 있으면 편차 제곱의 합이 양수가 됨을 보여도 된다.",
              "두 자료의 평균이 같다는 사실만으로 모든 값이 같다고 판단했다.",
            ),
            tex`${unequal} 자료의 편차 제곱의 합은 $${positiveVariance}\times${count}=${positiveVariance * count}>0$이다. 따라서 $0$이 아닌 편차가 적어도 하나 있다.`,
            mark(
              tex`한 자료에서 편차의 합은 $0$이다. $0$이 아닌 편차가 있으므로 음의 편차가 없으면 합은 양수가 되고 양의 편차가 없으면 합은 음수가 된다. 합이 $0$이 되려면 양의 편차와 음의 편차가 모두 있어야 한다.`,
              "편차의 합이 $0$임을 밝혔거나 두 부호 중 한 부호가 빠지면 합이 $0$일 수 없음을 설명했다.",
              "측정값이 모두 평균 이상이거나 모두 평균 이하라고 가정해 합으로 모순을 보여도 된다.",
              "편차의 합과 편차 제곱의 합을 같은 값으로 보았다.",
            ),
            answer,
          ),
        };
      }),
    ),
  ),
  solve(content) {
    const { mean, gaVariance } = readZeroSpread(content);
    return zeroSpreadAnswer(gaVariance === 0 ? "가" : "나", mean);
  },
  methodEvidence(content) {
    const { count, mean } = readZeroSpread(content);
    return [
      [tex`0\times${count}=0`, "모든 편차가", tex`$${mean}$`],
      ["편차의 합은 $0$", "음의 편차가 없으면", "양의 편차가 없으면"],
    ];
  },
};

function summaryPrompt(records: readonly number[]) {
  return tex`한 모둠의 다섯 날 종이 사용량은 차례로 $${sequence(records)}$장이다. 실제 기록 중 그 값보다 적게 쓴 날과 많이 쓴 날의 수가 같은 기준값을 구하시오. 또한 다섯 날 사용량의 총합을 유지하면서 매일 같은 장수를 쓴다면 하루에 몇 장을 써야 하는지 구하시오. 평균, 중앙값, 분산 중 어느 값을 각 목적에 써야 하는지 이유와 함께 설명하시오.`;
}

function summaryAnswer(median: number, mean: number) {
  return tex`적게 쓴 날과 많이 쓴 날의 수를 같게 하는 기준은 중앙값 $${median}$장이다. 총합을 유지하는 하루 사용량은 평균 $${mean}$장이다.`;
}

function readSummary(content: string) {
  const [, list] = /차례로 \$((?:\d+, ){4}\d+)\$장/.exec(content) ?? [];
  const records = list?.split(", ").map(Number) ?? [];
  requireCondition(
    records.length === 5 &&
      new Set(records).size === 5 &&
      records.every((record) => Number.isInteger(record) && record > 0) &&
      content === summaryPrompt(records),
  );
  return records;
}

const summaryByPurpose: ReasoningFamily = {
  id: "reasoning-m3-basic-center-rank-and-total",
  grade: "중3",
  section,
  difficulty: "기본",
  directSelectionOnly: true,
  title: "날 수의 균형과 총합 보존에 맞는 대푯값 고르기",
  insight:
    "자료에서 앞뒤의 개수가 같게 나누려면 순위를, 같은 값으로 바꾸어 총합을 보존하려면 합계를 읽어야 한다.",
  cases: range(16, 23).flatMap((center) =>
    [1, 2].flatMap((step) =>
      [-1, 1].map((sign) => {
        const records = [2, -3, 7, 0, -1].map(
          (offset) => center + offset * step * sign,
        );
        const ordered = [...records].sort((a, b) => a - b);
        const sum = total(records);
        const mean = center + step * sign;
        const answer = summaryAnswer(center, mean);
        return {
          parameters: { records },
          branch:
            sign === 1 ? "평균이 중앙값보다 큼" : "평균이 중앙값보다 작음",
          content: summaryPrompt(records),
          ...response(
            answer,
            "적게 쓴 날과 많이 쓴 날의 수를 비교할 때는 기록을 작은 값부터 크기순으로 놓는다.",
            mark(
              tex`크기순으로 정리하면 $${sequence(ordered)}$이다. 가운데인 셋째 값 $${center}$장보다 작은 기록은 두 개이고 큰 기록도 두 개이다. 이 값이 중앙값이므로 날 수를 양쪽에 같게 나누는 기준이 된다.`,
              "크기순으로 바르게 놓았거나 중앙값을 바르게 구했다.",
              "각 기록을 기준으로 양쪽 날 수를 세어 두 수가 같은 기록을 찾아도 된다.",
              "기록한 순서에서 가운데인 값을 중앙값으로 삼았다.",
            ),
            mark(
              tex`다섯 날의 사용량 합계는 $${records.join("+")}=${sum}$장이다. 합계를 바꾸지 않고 다섯 날에 똑같이 나누면 $\frac{${sum}}{5}=${mean}$장이다. 총합을 유지하는 데 쓰이는 대푯값은 평균이다.`,
              "다섯 날의 사용량 합계를 바르게 구했다.",
              "같은 장수에 $5$를 곱한 결과가 총합이 되도록 구해도 된다.",
              "중앙값을 다섯 번 더하면 원래의 총합이 된다고 생각했다.",
            ),
            "분산은 사용량이 평균 주위에서 얼마나 흩어져 있는지를 나타낸다. 기록의 가운데 위치나 총합을 맞추는 기준은 각각 순위와 합계에서 구한다.",
            answer,
          ),
        };
      }),
    ),
  ),
  solve(content) {
    const records = readSummary(content);
    const median = [...records].sort((a, b) => a - b)[2]!;
    return summaryAnswer(median, total(records) / records.length);
  },
  methodEvidence(content) {
    const records = readSummary(content);
    const ordered = [...records].sort((a, b) => a - b);
    const sum = total(records);
    return [
      [sequence(ordered), "셋째 값", "중앙값"],
      [
        tex`${records.join("+")}=${sum}`,
        tex`\frac{${sum}}{5}=${sum / 5}`,
        "평균",
      ],
    ];
  },
};

export const m3BasicCenterSpread = [zeroSpread, summaryByPurpose];
