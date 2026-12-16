import { mark, requireCondition, written } from "../foundations/shared";
import { proof, range, response } from "../lessons/shared";
import { applicationSection } from "../m2Bridge/common";
import { readGivens } from "../m2Phase2Written/readGivens";

function prompt(
  total: number,
  capA: number,
  capB: number,
  baseA: number,
  rateA: number,
  baseB: number,
  rateB: number,
) {
  return `같은 무게의 상자 $${total}$개를 택배 가와 나에 한 번씩 나누어 맡긴다. 두 택배에 적어도 한 상자씩 맡겨야 한다. 가는 한 번에 $${capA}$개까지, 나는 $${capB}$개까지 받을 수 있다. 요금의 단위는 백 원이다. 가는 기본요금 $${baseA}$에 상자 한 개마다 $${rateA}$를 더하고, 나는 기본요금 $${baseB}$에 상자 한 개마다 $${rateB}$를 더한다. 두 결제 금액 중 더 큰 금액을 가능한 한 작게 하려고 한다. 그때 가에 맡길 수 있는 상자 수를 모두 구하고, 그때의 더 큰 결제 금액을 구하시오.`;
}

const result = (choices: number[], amount: number) =>
  `가는 $${choices.join("$개 또는 $")}$개를 맡을 수 있고, 더 큰 결제 금액의 최솟값은 $${amount * 100}$원이다.`;

function make(
  total: number,
  capA: number,
  capB: number,
  baseA: number,
  rateA: number,
  baseB: number,
  rateB: number,
) {
  const low = Math.max(1, total - capB);
  const high = Math.min(total - 1, capA);
  const takeA = (x: number) => baseA + rateA * x;
  const takeB = (x: number) => baseB + rateB * (total - x);
  const interceptB = takeB(0);
  const numerator = interceptB - baseA;
  const denominator = rateA + rateB;
  const intersection = numerator / denominator;
  const bound = (x: number) => Math.max(low, Math.min(high, x));
  const candidates = [
    ...new Set([
      bound(Math.floor(intersection)),
      bound(Math.ceil(intersection)),
    ]),
  ];
  const worst = (x: number) => Math.max(takeA(x), takeB(x));
  const smallest = Math.min(...candidates.map(worst));
  const choices = candidates.filter((x) => worst(x) === smallest);
  const answer = result(choices, smallest);
  const outside = intersection < low || intersection > high;
  const candidatesText = candidates
    .map(
      (x) =>
        `가에 $${x}$개, 나에 $${total - x}$개를 맡길 때 결제 금액은 각각 $${takeA(x)}$, $${takeB(x)}$이므로 더 큰 값은 $${worst(x)}$이다.`,
    )
    .join(" ");
  return {
    parameters: { total, capA, capB, baseA, rateA, baseB, rateB },
    branch: outside
      ? "교점이 허용 범위 밖에 있음"
      : choices.length > 1
        ? "이웃한 두 정수에서 같은 최솟값"
        : "허용 범위 안에서 하나의 최솟값",
    content: prompt(total, capA, capB, baseA, rateA, baseB, rateB),
    ...response(
      answer,
      "가에 맡기는 상자 수를 정하면 나에 맡기는 상자 수가 정해진다.",
      mark(
        `가에 $x$개를 맡기면 나에는 $${total}-x$개를 맡긴다. 두 업체 각각의 하한과 상한은 $1\\le x\\le ${capA}$, $1\\le ${total}-x\\le ${capB}$이다. 따라서 가능한 $x$는 $${low}\\le x\\le ${high}$인 정수이다. 백 원 단위로 가의 요금은 $${baseA}+${rateA}x$, 나의 요금은 $${baseB}+${rateB}(${total}-x)=${interceptB}-${rateB}x$이다.`,
        "상자 배분에 따라 한 업체의 요금 또는 용량 제한을 식으로 나타냈다.",
        "나에 맡기는 수를 미지수로 두어도 된다.",
        "두 업체에 맡기는 수가 바뀌는데 둘 모두에 같은 $x$를 적용했다.",
      ),
      mark(
        `가의 요금은 $x$가 늘 때 증가하고 나의 요금은 감소한다. 두 요금이 같아지는 값은 $x=\\frac{${numerator}}{${denominator}}$이다. 이 값 왼쪽에서는 나의 요금이 더 커서 두 금액 중 큰 값이 계속 감소한다. 오른쪽에서는 가의 요금이 더 커서 큰 값이 계속 증가한다. ${outside ? `두 요금이 같아지는 값은 허용 범위 밖에 있으므로 허용 범위 전체에서 큰 값이 한 방향으로만 변한다. 따라서 같아지는 값에 가장 가까운 범위의 끝 $x=${candidates[0]}$에서만 큰 값이 가장 작다.` : candidates.length === 1 ? `같아지는 값이 허용 범위에 속하는 정수 $${candidates[0]}$이므로 그 값에서만 큰 값이 가장 작다.` : `같아지는 값은 허용 범위 안의 이웃한 두 정수 $${candidates[0]}$, $${candidates[1]}$ 사이에 있으므로 두 정수에서만 최솟값이 나올 수 있다.`}`,
        "두 요금의 교점을 구하거나 교점 한쪽에서 더 큰 요금이 어떻게 변하는지 설명했다.",
        "허용되는 정수마다 더 큰 요금을 표에 써서 빠짐없이 비교해도 된다.",
        "요금이 같아지는 상자 수를 용량과 정수 조건을 확인하지 않고 답으로 삼았다.",
      ),
      "가능한 정수 배분에 원래 요금식을 적용해 최솟값과 배분을 확인한다.",
      mark(
        `${candidatesText} 각 배분은 두 업체의 용량을 넘지 않고 한 상자 이상씩 보낸다. 백 원 단위의 최솟값 $${smallest}$를 원 단위로 바꾸면 $${smallest * 100}$원이다. ${answer}`,
        "후보 하나에서 두 결제 금액 중 더 큰 값을 구했다.",
        "두 요금이 모두 최솟값 이하인 정수 배분을 확인하고 한도를 낮추면 배분이 없음을 보여도 된다.",
        "두 결제 금액의 합을 비교했다.",
      ),
    ),
  };
}

export const cappedDeliveryFees = written({
  id: "reasoning-m2-lower-capped-delivery-fees",
  grade: "중2",
  section: applicationSection,
  difficulty: "심화하",
  directSelectionOnly: true,
  title: "용량 제한 아래 두 택배비 중 큰 금액 줄이기",
  insight:
    "하나의 배분 변수를 늘리면 두 요금은 반대 방향으로 변한다. 큰 금액의 기울기가 바뀌는 곳을 찾아 정수와 용량 조건을 함께 적용한다.",
  prerequisites: ["m2-04-03-c2", "m2-04-03-c5"],
  cases: [
    make(18, 12, 14, 4, 3, 6, 2),
    make(20, 13, 16, 5, 3, 6, 2),
    make(24, 9, 19, 4, 2, 8, 3),
    make(23, 19, 7, 8, 3, 3, 2),
    make(17, 15, 12, 7, 4, 5, 3),
    make(20, 14, 16, 2, 4, 2, 4),
    make(15, 12, 10, 4, 3, 8, 2),
    make(19, 12, 12, 5, 2, 9, 3),
  ],
  inspect(content) {
    const [total, capA, capB, baseA, rateA, baseB, rateB] = readGivens(
      content,
      prompt,
    );
    requireCondition(
      total <= 100 &&
        [capA, capB, baseA, rateA, baseB, rateB].every((n) => n > 0),
    );
    const runs = range(1, total - 1)
      .filter((x) => x <= capA && total - x <= capB)
      .map((x) => ({
        x,
        cost: Math.max(baseA + rateA * x, baseB + rateB * (total - x)),
      }));
    requireCondition(runs.length > 0);
    const smallest = Math.min(...runs.map(({ cost }) => cost));
    const choices = runs
      .filter(({ cost }) => cost === smallest)
      .map(({ x }) => x);
    return proof(
      result(choices, smallest),
      [
        `$${baseA}+${rateA}x$`,
        `$${baseB}+${rateB}(${total}-x)=${baseB + rateB * total}-${rateB}x$`,
      ],
      `$x=\\frac{${baseB + rateB * total - baseA}}{${rateA + rateB}}$`,
      `$${smallest * 100}$원`,
    );
  },
});
