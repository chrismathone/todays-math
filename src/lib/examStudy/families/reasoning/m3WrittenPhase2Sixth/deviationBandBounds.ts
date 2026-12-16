import { mark, requireCondition, written } from "../foundations/shared";
import { proof, range, response } from "../lessons/shared";

function prompt(
  mean: number,
  near: number,
  low: number,
  high: number,
  other: number,
) {
  return `가 자료에는 자연수인 측정값이 네 개 있고 평균은 $${mean}$이다. 평균까지의 거리가 $${near}$ 이하인 값은 두 개이고, 나머지 두 값의 평균까지의 거리는 각각 $${low}$ 이상 $${high}$ 이하이다. 같은 측정값도 각각 센다. 같은 단위로 잰 나 자료의 분산은 $${other}$이다. 이 정보로 가 자료의 분산이 나보다 반드시 작다고 할 수 있는지 판단하시오. 반드시 작지 않다면 가의 분산이 더 작은 경우와 더 큰 경우가 각각 가능한지도 근거를 들어 설명하시오.`;
}

function answerFor(min: number, max: number, other: number) {
  if (max < other) return "가 자료의 분산이 반드시 더 작다.";
  if (min < other && other < max)
    return "반드시 작다고 할 수 없다. 가 자료의 분산이 더 작은 경우와 더 큰 경우가 모두 가능하다.";
  throw Error("비교 조건이 출제 범위를 벗어났습니다.");
}

function make(
  mean: number,
  near: number,
  low: number,
  high: number,
  forced: boolean,
) {
  const min = low ** 2 / 2;
  const max = (near ** 2 + high ** 2) / 2;
  const other = forced ? max + 1 : Math.floor((min + max) / 2);
  const answer = answerFor(min, max, other);
  const narrow = [mean - low, mean, mean, mean + low].join(", ");
  const wide = [mean - high, mean - near, mean + near, mean + high].join(", ");
  return {
    parameters: { mean, near, low, high, other },
    branch: forced
      ? "상한만으로 비교 확정"
      : "같은 조건으로 반대 순서 모두 실현",
    content: prompt(mean, near, low, high, other),
    ...response(
      answer,
      "평균까지의 거리를 제곱하면 해당 측정값의 편차의 제곱과 같다. 따라서 거리 범위로 분산의 범위를 구할 수 있다.",
      mark(
        `가 자료에서 가까운 두 값은 편차의 제곱이 각각 $0$ 이상 $${near ** 2}$ 이하이다. 먼 두 값은 각각 $${low ** 2}$ 이상 $${high ** 2}$ 이하이다. 네 제곱의 합을 네 개로 나누면 가 자료의 분산은 $${min}$ 이상 $${max}$ 이하이다.`,
        "가까운 두 값 또는 먼 두 값의 편차 제곱 범위를 바르게 썼다.",
        "편차 제곱의 합에서 가능한 최소와 최대를 정한 뒤 나 자료의 분산에 네 개를 곱해 비교해도 된다.",
        "평균까지의 거리 자체를 더해 분산으로 사용했다.",
      ),
      forced
        ? mark(
            `가의 분산은 어떤 경우에도 $${max}$ 이하이고 $${max}<${other}$이다. 따라서 나 자료의 개별 측정값을 몰라도 가의 분산이 반드시 더 작다.`,
            "가의 분산에 상한이 있다는 점을 설명했다.",
            "가가 나만큼 큰 분산을 가지려면 편차 제곱합이 가능한 상한을 넘어야 함을 보여도 된다.",
            "가의 구체적인 자료 한 가지를 골라 작다는 사실만으로 모든 경우에 작다고 했다.",
          )
        : mark(
            `가 자료가 $${narrow}$이면 평균은 $${mean}$이고 가까운 거리 두 개는 $0$, 먼 거리 두 개는 $${low}$이다. 분산은 $${min}$이고 $${min}<${other}$이다. 가 자료가 $${wide}$이면 평균은 역시 $${mean}$이고 가까운 거리 두 개는 $${near}$, 먼 거리 두 개는 $${high}$이다. 분산은 $${max}$이고 $${other}<${max}$이다. 두 자료 모두 평균을 중심으로 같은 거리의 값을 양쪽에 두었으므로 필요한 거리 조건과 평균을 함께 만족한다.`,
            "모든 거리와 평균 조건을 만족하는 자료로 한쪽 비교를 실제로 보였다.",
            "편차를 직접 두 쌍의 반대 부호로 만든 뒤 모두에 평균을 더해 두 종류의 자료를 구성해도 된다.",
            "분산의 상한과 하한 사이에 나의 분산이 있다는 것만으로 두 비교가 모두 실제로 가능하다고 단정했다.",
          ),
      forced
        ? "가의 자료가 어느 위치에 놓이든 편차 제곱의 합이 앞서 구한 상한을 넘을 수 없다."
        : "같은 조건을 만족하는 두 가 자료에서 비교 결과가 달라지므로, 주어진 정보만으로 분산의 순서를 한쪽으로 정할 수 없다.",
      answer,
    ),
  };
}

export const deviationBandBounds = written({
  id: "reasoning-m3-lower-spread-deviation-band-bounds",
  grade: "중3",
  section: "대푯값과 산포도",
  difficulty: "심화하",
  directSelectionOnly: true,
  prerequisites: ["m1-08-01-c3"],
  title: "일부만 공개된 거리로 분산의 순서 판단",
  insight:
    "거리별 개수의 제약을 편차 제곱합의 상한으로 바꾼다. 상한만으로 순서를 고정할 수 없을 때는 평균과 거리 조건을 동시에 만족하는 두 자료로 반대 비교를 실현해야 한다.",
  cases: [
    [24, 2, 4, 6],
    [27, 2, 6, 8],
    [30, 4, 6, 10],
    [33, 4, 8, 12],
  ].flatMap(([mean, near, low, high]) => [
    make(mean, near, low, high, true),
    make(mean, near, low, high, false),
  ]),
  inspect(content) {
    const [mean, near, low, high, other] = [
      ...content.matchAll(/\$(\d+)\$/g),
    ].map((hit) => Number(hit[1]));
    requireCondition(
      mean > high &&
        high <= 25 &&
        0 < near &&
        near < low &&
        low <= high &&
        content === prompt(mean, near, low, high, other),
    );
    // Enumerate every feasible integer record by using the fourth deviation
    // required by the printed average, then evaluate the actual variance.
    const close = range(-near, near);
    const far = [...range(-high, -low), ...range(low, high)];
    let min = Infinity;
    let max = -Infinity;
    for (const a of close) {
      for (const b of close) {
        for (const c of far) {
          const d = -a - b - c;
          if (!far.includes(d)) continue;
          const variance = (a * a + b * b + c * c + d * d) / 4;
          min = Math.min(min, variance);
          max = Math.max(max, variance);
        }
      }
    }
    const narrow = [mean - low, mean, mean, mean + low].join(", ");
    const wide = [mean - high, mean - near, mean + near, mean + high].join(
      ", ",
    );
    return proof(
      answerFor(min, max, other),
      [
        `$${near ** 2}$`,
        `$${low ** 2}$`,
        `$${high ** 2}$`,
        `$${min}$`,
        `$${max}$`,
      ],
      max < other
        ? [`$${max}<${other}$`]
        : [
            `$${narrow}$`,
            `$${wide}$`,
            `$${min}<${other}$`,
            `$${other}<${max}$`,
          ],
    );
  },
});
