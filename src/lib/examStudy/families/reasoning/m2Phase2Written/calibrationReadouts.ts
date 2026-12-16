import { mark, requireCondition, written } from "../foundations/shared";
import { range, response } from "../lessons/shared";

function prompt(leftMax: number, rightMax: number, offset: number) {
  return `표시 장치에는 가 모드와 나 모드가 있다. 가 모드를 고르면 $1\\le x\\le ${leftMax}$인 자연수 $x$를 입력해 그 두 배를 표시한다. 나 모드를 고르면 $1\\le y\\le ${rightMax}$인 자연수 $y$를 입력해 그보다 $${offset}$만큼 큰 수를 표시한다. 표시할 수 있는 서로 다른 수를 작은 것부터 늘어놓고, 잇따른 두 수의 차가 $1$보다 커질 때마다 끊어서 묶는다. 수 하나만으로도 묶음을 이룬다. 묶음의 개수와 가장 긴 묶음의 처음 수 및 끝 수를 구하고 그 이유를 설명하시오.`;
}

function answerFor(groups: number, first: number, last: number) {
  return `묶음 $${groups}$개, 가장 긴 묶음은 $${first}$부터 $${last}$까지`;
}

function make(leftMax: number, rightMax: number, offset: number) {
  const low = offset + 1;
  const high = offset + rightMax;
  const joins = (n: number) => n >= 2 && n <= 2 * leftMax && n % 2 === 0;
  const first = low - Number(joins(low - 1));
  const last = high + Number(joins(high + 1));
  const firstEven = 2 * Math.ceil(first / 2);
  const lastEven = Math.min(2 * leftMax, 2 * Math.floor(last / 2));
  const included = Math.max(0, (lastEven - firstEven) / 2 + 1);
  const groups = 1 + leftMax - included;
  const answer = answerFor(groups, first, last);
  return {
    parameters: { leftMax, rightMax, offset },
    branch:
      first === low
        ? "나의 구간이 늘어나지 않음"
        : last === high
          ? "나의 구간이 왼쪽으로 한 칸 늘어남"
          : "나의 구간이 양쪽으로 한 칸씩 늘어남",
    content: prompt(leftMax, rightMax, offset),
    ...response(
      answer,
      "모드를 여러 번 바꿔도 묶음을 셀 때 같은 표시 수는 한 번만 적는다.",
      mark(
        `가의 표시 수는 $2$부터 $${2 * leftMax}$까지의 짝수 $${leftMax}$개이다. 나의 표시 수는 $${low}$부터 $${high}$까지의 연속한 자연수 $${rightMax}$개이다. 홀수는 나에서만 나오므로 나의 구간 바깥에서 가 모드의 숫자만으로는 두 수가 연속할 수 없다.`,
        "한 모드에서 나오는 수를 빠짐없이 나타냈다.",
        "모드마다 입력과 표시 수를 짝지은 표를 만들어도 된다.",
        "두 모드의 입력 범위를 곧바로 표시 수의 범위로 썼다.",
      ),
      mark(
        `나의 구간을 왼쪽으로 늘리려면 바로 앞의 수인 $${low - 1}$이 가에서 나와야 하고, 오른쪽으로 늘리려면 바로 뒤의 수인 $${high + 1}$이 가에서 나와야 한다. $${low - 1}$은 가의 표시 수에 ${first < low ? "포함되고" : "포함되지 않고"}, $${high + 1}$은 ${last > high ? "포함된다" : "포함되지 않는다"}. 가의 수 하나를 붙인 쪽에서는 그 바깥의 다음 수가 표시되지 않는 홀수이므로 더 이어지지 않는다. 나 구간의 바깥에서 따로 남은 가의 수끼리는 연속하지 않으므로, 가능한 긴 묶음은 하나뿐이다. 따라서 가장 긴 묶음의 처음과 끝은 각각 $${first}$, $${last}$이다.`,
        "가장 긴 묶음의 한쪽 끝을 판단하고, 바로 이웃한 수가 표시되는지 확인했다.",
        "나의 구간의 앞뒤에서 표시할 수 있는 수를 적고 처음으로 나타나는 빈칸에서 각각 끊어도 된다.",
        "나의 구간에서 떨어져 있는 짝수도 그 구간과 연결된 것으로 셌다.",
      ),
      mark(
        `${included ? `가의 수 중 $${firstEven}$부터 $${lastEven}$까지의 짝수 $${included}$개는 그 묶음 안에 들어 있다.` : "가의 표시 수는 그 묶음 안에 하나도 들어 있지 않다."} 나머지 가의 수는 중간에 표시되지 않는 홀수가 있으므로 각각 독립된 한 묶음이다. 따라서 묶음은 $1+${leftMax}-${included}=${groups}$개이다.`,
        "가의 수 중 가장 긴 묶음 바깥에 남은 수를 각각 따로 세었다.",
        "작은 수부터 표시 가능 여부를 표에 적고, 빈칸 바로 다음에 시작하는 묶음과 첫 묶음을 세어도 된다.",
        "가의 모든 짝수를 이미 긴 묶음에 들어 있는지도 확인하지 않고 한 묶음씩 더했다.",
      ),
      `따라서 ${answer}이다.`,
    ),
  };
}

export const calibrationReadouts = written({
  id: "reasoning-m2-lower-calibration-readouts",
  section: "경우의 수",
  grade: "중2",
  difficulty: "심화하",
  directSelectionOnly: true,
  prerequisites: ["m2-02-03-c1"],
  title: "두 표시 규칙으로 만든 연속 묶음",
  insight:
    "두 표시 규칙의 결과를 정수의 줄 위에 놓는다. 바로 이웃한 짝수만 연속 구간을 늘릴 수 있고, 그 바깥의 짝수는 각각 하나의 묶음으로 남는다.",
  cases: range(0, 4).flatMap((i) => [
    make(i + 5, i + 4, 2 * i + 11),
    make(i + 5, i + 5, 2 * i + 6),
    make(i + 8, 5, 2 * i + 4),
  ]),
  inspect(content) {
    const values = [...content.matchAll(/\\le (\d+)\$|\$(\d+)\$만큼/g)].map(
      ([, limit, shift]) => Number(limit ?? shift),
    );
    requireCondition(values.length === 3);
    const [leftMax, rightMax, offset] = values;
    requireCondition(leftMax > 0 && rightMax > 1 && offset >= 2);
    requireCondition(content === prompt(leftMax, rightMax, offset));
    const valuesShown = new Set([
      ...range(1, leftMax).map((n) => 2 * n),
      ...range(1, rightMax).map((n) => n + offset),
    ]);
    const starts = [...valuesShown].filter((n) => !valuesShown.has(n - 1));
    const longest = starts
      .map((start) => {
        let end = start;
        while (valuesShown.has(end + 1)) end++;
        return { start, end };
      })
      .sort((a, b) => b.end - b.start - (a.end - a.start))[0];
    return {
      answer: answerFor(starts.length, longest.start, longest.end),
      methods: [
        [
          `$${2 * leftMax}$까지의 짝수`,
          `$${offset + rightMax}$까지의 연속한 자연수`,
        ],
        [`$${longest.start}$, $${longest.end}$`, "바로 앞의"],
        ["각각 독립된 한 묶음", `=${starts.length}$개`],
      ],
    };
  },
});
