import { mark, only, requireCondition, written } from "../foundations/shared";
import { proof, range, response } from "../lessons/shared";
import { gcd } from "../m2Bridge/common";
import { readGivens } from "../m2Phase2Written/readGivens";
import { mixtures } from "../m2Reach/common";

function prompt(rejected: number, labelA: number, labelB: number) {
  return `부품 가와 나를 검사했다. 가 부품의 $\\frac{1}{2}$과 나 부품의 $\\frac{1}{3}$이 검사에서 탈락했고, 탈락한 부품은 모두 $${rejected}$개이다. 검사에 통과한 부품만 가 또는 나로 기록했다. 통과한 가 부품의 $\\frac{1}{3}$을 실수로 나로 기록했고, 나머지는 모두 실제 종류대로 기록했다. 통과한 부품 가운데 기록상 가와 나의 개수의 비는 $${labelA}$ 대 $${labelB}$이다. 검사 전 가와 나 부품의 개수를 각각 구하시오.`;
}

const result = (x: number, y: number) =>
  `검사 전 가 부품은 $${x}$개이고 나 부품은 $${y}$개이다.`;

function make(u: number, v: number) {
  const x = 6 * u;
  const y = 3 * v;
  const rejected = 3 * u + v;
  const divisor = gcd(2 * u, 2 * v + u);
  const labelA = (2 * u) / divisor;
  const labelB = (2 * v + u) / divisor;
  const answer = result(x, y);
  return {
    parameters: { rejected, labelA, labelB },
    branch:
      labelA < labelB ? "기록상 나가 더 많음" : "기록상 가가 나보다 적지 않음",
    content: prompt(rejected, labelA, labelB),
    ...response(
      answer,
      "탈락 기록과 통과 기록에서 세는 부품의 범위가 다르다.",
      mark(
        `검사 전 가와 나의 부품 수를 각각 $x$, $y$라 한다. 탈락한 부품 수는 $\\frac{x}{2}$와 $\\frac{y}{3}$이다. 따라서 $\\frac{x}{2}+\\frac{y}{3}=${rejected}$이며, 양변에 $6$을 곱하면 $3x+2y=${6 * rejected}$이다.`,
        "가와 나의 탈락 수 중 하나를 검사 전 부품 수로 나타냈다.",
        "탈락한 부품 수를 두 문자로 놓고 검사 전 개수를 그 문자로 나타내도 된다.",
        "탈락 비율을 통과한 개수에 곱했다.",
      ),
      mark(
        `실제로 통과한 수는 가가 $\\frac{x}{2}$, 나가 $\\frac{2y}{3}$이다. 가가 통과한 수의 $\\frac{1}{3}$인 $\\frac{x}{6}$은 기록상 나로 옮겨 간다. 그러므로 기록상 가는 $\\frac{x}{3}$, 나는 $\\frac{2y}{3}+\\frac{x}{6}$이다. 이 두 수의 비가 $${labelA}:${labelB}$이므로 $${labelB}\\times\\frac{x}{3}=${labelA}\\left(\\frac{2y}{3}+\\frac{x}{6}\\right)$이다. 양변에 $6$을 곱하면 $${2 * labelB}x=${labelA}(4y+x)$를 얻는다.`,
        "나로 옮겨 적은 부품 수를 통과한 가의 수에서 구했다.",
        "기록상 가와 나의 수를 비례하는 두 수로 놓은 뒤 실제 통과 수로 되돌려도 된다.",
        "가에서 옮겨 적은 수를 빼고 나의 기록에는 더하지 않았다.",
      ),
      "검사 결과는 그대로이고, 잘못 적힌 부품만 기록상 한 종류에서 다른 종류로 이동한다.",
      mark(
        `탈락 식에서 $4y=${12 * rejected}-6x$이므로 비의 식에 넣으면 $${2 * labelB}x=${labelA}(${12 * rejected}-5x)$이다. 정리하면 $${2 * labelB + 5 * labelA}x=${12 * labelA * rejected}$이고 $x=${x}$이다. 탈락 식에 넣으면 $y=${y}$이다. 실제 탈락한 수는 $${3 * u}$개와 $${v}$개로 합해서 $${rejected}$개이다. 통과한 수는 $${3 * u}$개와 $${2 * v}$개이고, 가에서 나로 옮겨 적은 수는 $${u}$개이다. 이 값들은 모두 양의 정수이며, 기록상 가와 나의 수는 $${2 * u}$개와 $${2 * v + u}$개여서 비는 $${labelA}:${labelB}$이다. ${answer}`,
        "탈락 식과 기록 비의 식을 연립하여 하나의 부품 수를 구했다.",
        "탈락한 가의 수와 나의 수를 합이 일정한 두 정수로 놓고, 기록 비에 맞는 쌍을 빠짐없이 찾아도 된다.",
        "정수 개수인지, 잘못 기록한 수가 실제 가의 통과 수를 넘지 않는지 확인하지 않았다.",
      ),
    ),
  };
}

export const mislabeledParts = written({
  id: "reasoning-m2-lower-mislabeled-parts",
  grade: "중2",
  section: mixtures,
  difficulty: "심화하",
  directSelectionOnly: true,
  title: "탈락 수와 잘못 적힌 통과 기록의 비",
  insight:
    "탈락 비율은 검사 전 개수에, 잘못 분류된 비율은 통과 개수에 적용한다. 기록의 이동은 총 통과 수를 그대로 두고 종류별 비를 바꾼다.",
  prerequisites: ["m2-03-02-c3", "m2-03-02-c6"],
  cases: [
    make(4, 6),
    make(5, 8),
    make(6, 3),
    make(7, 10),
    make(8, 3),
    make(9, 2),
    make(10, 9),
    make(11, 4),
  ],
  inspect(content) {
    const [rejected, labelA, labelB] = readGivens(content, prompt);
    requireCondition(
      rejected > 0 &&
        rejected <= 100 &&
        labelA > 0 &&
        labelB > 0 &&
        gcd(labelA, labelB) === 1,
    );
    const [u, v] = only(
      range(1, Math.floor(rejected / 3)).flatMap((moved) => {
        const rejectedB = rejected - 3 * moved;
        return rejectedB > 0 &&
          2 * moved * labelB === (2 * rejectedB + moved) * labelA
          ? [[moved, rejectedB]]
          : [];
      }),
    );
    return proof(
      result(6 * u, 3 * v),
      `$3x+2y=${6 * rejected}$`,
      `$${2 * labelB}x=${labelA}(4y+x)$`,
      [`$x=${6 * u}$`, `$y=${3 * v}$`, `$${labelA}:${labelB}$`],
    );
  },
});
