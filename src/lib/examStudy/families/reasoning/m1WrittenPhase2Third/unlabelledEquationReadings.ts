import { mark, medium, read } from "../m1Medium/shared";
import { reasoningJosa } from "../reasoningJosa";
import type { ReasoningCase } from "../types";

const operand = (value: number) => (value < 0 ? `(${value})` : `${value}`);
const rightTerm = (coefficient: number) =>
  coefficient === -1 ? "-x" : `${coefficient}x`;
const conclusion = (x: number, a: number, b: number) =>
  `해 $x=${x}$, 상수 $a=${a}$, $b=${b}$`;

function make(
  input: number,
  left: number,
  right: number,
  low: number,
  direction: number,
  distance: number,
): ReasoningCase {
  const change = left - right;
  const high = low + change * distance;
  const candidates = [input + direction, input + 2 * direction].sort(
    (a, b) => a - b,
  );
  const x = input + direction * distance;
  const leftValue = direction > 0 ? low : high;
  const rightValue = direction > 0 ? high : low;
  const a = leftValue - left * input;
  const b = rightValue - right * input;
  const common = left * x + a;
  const answer = conclusion(x, a, b);
  const diffs = candidates.map((candidate) => change * (candidate - input));
  return {
    parameters: { input, left, right, low, high, candidates },
    branch: direction > 0 ? "좌변의 기록값이 더 작음" : "좌변의 기록값이 더 큼",
    content: reasoningJosa(
      `방정식 $${left}x+a=${rightTerm(right)}+b$에 $x=${input}$을 넣어 양변의 값을 따로 계산했다. 기록에는 $${low}$와 $${high}$만 남아 어느 것이 좌변의 값인지 알 수 없다. $${candidates[0]}$와 $${candidates[1]}$ 중 하나가 이 방정식의 해이다. 그 해와 상수 $a$, $b$를 구하고 그 이유를 설명하시오.`,
    ),
    answer,
    steps: [
      `처음 좌변의 값에서 우변의 값을 빼면 $${low}-${high}=${low - high}$ 또는 $${high}-${low}=${high - low}$이다. 이 차가 $0$이 되는 입력이 해이다.`,
      `입력이 처음보다 $d$만큼 바뀌면 좌변은 $${left}d$만큼, 우변은 $${right === -1 ? "-d" : `${right}d`}$만큼 바뀐다. 따라서 좌변에서 우변을 뺀 값은 $(${left}-${operand(right)})d=${change}d$만큼 바뀐다.`,
      `$x=${candidates[0]}$에서는 $d=${candidates[0]}-${operand(input)}=${candidates[0] - input}$이므로 차가 $${diffs[0]}$만큼 바뀐다. $x=${candidates[1]}$에서는 $d=${candidates[1]}-${operand(input)}=${candidates[1] - input}$이므로 차가 $${diffs[1]}$만큼 바뀐다.`,
      `차를 $0$으로 만드는 짝은 처음 차 $${leftValue - rightValue}$와 차의 변화 $${rightValue - leftValue}$이다. 따라서 해는 $x=${x}$이고, 처음 기록 중 좌변은 $${leftValue}$, 우변은 $${rightValue}$이다. 다른 후보의 변화량으로는 처음 차 어느 쪽도 $0$이 되지 않는다.`,
      `처음 대입값에서 $${left}\\times${operand(input)}+a=${leftValue}$이므로 $a=${leftValue}-${operand(left * input)}=${a}$이다. 또 $${right}\\times${operand(input)}+b=${rightValue}$이므로 $b=${rightValue}-${operand(right * input)}=${b}$이다.`,
      `방정식에 $x=${x}$을 넣으면 좌변은 $${left}\\times${operand(x)}+${a}=${common}$, 우변은 $${right}\\times${operand(x)}+${b}=${common}$이다. 따라서 답은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `처음에 좌변에서 우변을 뺀 차가 $${low - high}$ 또는 $${high - low}$이고, 그 차의 변화량은 입력 변화량의 $${change}$배임을 설명했다.`,
        "처음 차의 두 부호를 모두 쓰거나 입력이 바뀔 때 양변 중 한쪽의 변화를 정했다.",
        "두 기록을 좌변과 우변에 각각 배정해 두 식을 따로 세우고 후보를 대입했다.",
        "작은 기록을 좌변의 값으로 고정했다.",
      ),
      mark(
        `두 후보의 차의 변화 $${diffs[0]}$, $${diffs[1]}$를 비교해 $x=${x}$만 가능하고 처음 좌변과 우변의 값이 각각 $${leftValue}$, $${rightValue}$임을 판정했다.`,
        "한 후보에서 양변의 차가 얼마나 바뀌는지 바르게 구했다.",
        "두 후보에서 양변이 같아지려면 처음 기록의 차가 각각 얼마여야 하는지 역으로 구했다.",
        "차의 크기만 확인하고 어느 기록이 좌변의 값인지 반대로 적었다.",
      ),
      mark(
        `처음 대입값과 정해진 좌우 기록에서 $a=${a}$, $b=${b}$를 복원하고 해에서 양변이 $${common}$으로 같음을 확인했다.`,
        "처음 대입값과 좌우 기록으로 두 상수 중 하나를 바르게 복원했다.",
        "후보 방정식을 먼저 만든 뒤 처음 대입값과 해에서 양변을 각각 검산했다.",
        "처음 대입값 대신 해를 넣고 처음의 두 기록값이 나오도록 상수를 정했다.",
      ),
    ],
  };
}

export const unlabelledEquationReadings = medium({
  id: "reasoning-m1-phase2-unlabelled-equation-readings",
  section: "방정식과 그 해",
  directSelectionOnly: true,
  prerequisites: ["m1-03-01-c3", "m1-02-04-c6", "m1-02-03-c5"],
  title: "좌우를 잃은 대입 기록과 방정식의 해",
  insight:
    "대입 기록의 두 값은 순서가 없어서 차의 부호가 정해지지 않는다. 후보 입력에서 두 변의 차가 변하는 양을 비교하면 해와 처음 기록의 좌우를 함께 정할 수 있다.",
  cases: [-3, -1, 2, 4].flatMap((input) =>
    [
      [2, -1, 19],
      [4, -2, 27],
    ].flatMap(([left, right, low]) =>
      [-1, 1].flatMap((direction) =>
        [1, 2].map((distance) =>
          make(input, left, right, low, direction, distance),
        ),
      ),
    ),
  ),
  solve(content, figure) {
    const [left, right, input, low, high, first, second] = read(
      content,
      figure,
      /^방정식 \$(\d+)x\+a=-(\d*)x\+b\$에 \$x=(-?\d+)\$(?:을|를) 넣어 양변의 값을 따로 계산했다\. 기록에는 \$(\d+)\$(?:과|와) \$(\d+)\$만 남아 어느 것이 좌변의 값인지 알 수 없다\. \$(-?\d+)\$(?:과|와) \$(-?\d+)\$ 중 하나가 이 방정식의 해이다\. 그 해와 상수 \$a\$, \$b\$를 구하고 그 이유를 설명하시오\.$/,
    );
    const m = Number(left),
      n = -Number(right || 1),
      t = Number(input);
    const records = [Number(low), Number(high)];
    const found = [];
    for (const [l, r] of [records, records.toReversed()]) {
      const a = l - m * t;
      const b = r - n * t;
      for (const x of [Number(first), Number(second)]) {
        if (m * x + a === n * x + b) found.push(conclusion(x, a, b));
      }
    }
    if (found.length !== 1)
      throw Error("해와 좌우 기록을 하나로 정할 수 없습니다.");
    return found[0];
  },
});
