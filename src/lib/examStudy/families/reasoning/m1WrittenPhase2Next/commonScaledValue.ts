import { advanced } from "../m1Bridge/advanced";
import { mark, read } from "../m1Medium/shared";
import { tuples } from "../middle/shared";
import type { ReasoningCase } from "../types";

function make(
  i: number,
  j: number,
  factor: number,
  k: number,
  edge: number,
  span: number,
): ReasoningCase {
  const a = factor * i;
  const b = factor * j;
  const u = j * k - edge;
  const v = k + 2;
  const stride = i + j;
  const limit = (k + span) * stride + v - u + edge;
  const start = k + 1 - edge;
  const pairs = Array.from({ length: k + span - start + 1 }, (_, n) => {
    const t = start + n;
    return [j * t - u, i * t + v];
  });
  const last = pairs.at(-1)!;
  const answer = tuples(pairs);

  return {
    parameters: { i, j, factor, k, edge, span },
    branch: edge ? "경계의 첫째 수가 1" : "경계의 첫째 수가 0",
    content: `두 자연수 $x$, $y$가 등식 $${a}(x+${u})=${b}(y-${v})$를 만족시키고, $x+y$는 $${limit}$ 이하이다. 순서쌍 $(x,y)$를 모두 구하고 그 이유를 설명하시오.`,
    answer,
    steps: [
      `$${factor}$는 $0$이 아니므로 양변을 $${factor}$로 나누면 $${i}(x+${u})=${j}(y-${v})$이다. 왼쪽은 양수이므로 오른쪽도 양수이다. 따라서 양변의 공통인 값은 $${i}$와 $${j}$의 양의 공배수이다.`,
      `$${i}$와 $${j}$는 서로소이므로 최소공배수는 $${i}\\times ${j}=${i * j}$이다. 공배수는 최소공배수의 배수이므로 공통인 값을 $${i * j}t$로 쓸 수 있다. 여기서 $t$는 자연수이다. 왼쪽 등식의 양변을 $${i}$로 나눈 뒤 $${u}$를 빼면 $x=${j}t-${u}$이고, 오른쪽 등식의 양변을 $${j}$로 나눈 뒤 $${v}$를 더하면 $y=${i}t+${v}$이다.`,
      `$t=${k}$이면 $x=${edge}$이고, $t$가 $1$씩 줄 때마다 $x$는 $${j}$씩 줄어든다. 따라서 $x$가 자연수가 되는 첫 $t$는 $${start}$이다. 그때부터 $y$도 양의 정수이다. $t$가 $1$씩 늘 때마다 두 수의 합은 $${j}+${i}=${stride}$씩 늘어난다. $t=${k + span}$일 때 두 수의 합은 $${last[0] + last[1]}$로 $${limit}$ 이하이고, 그다음 값 $${last[0] + last[1] + stride}$는 $${limit}$를 넘는다. 따라서 $t$는 $${start}$부터 $${k + span}$까지이다.`,
      `이 범위에서 각 $t$에 대응하는 순서쌍은 ${answer}이다. 각 쌍의 $x+${u}$는 $${j}t$이고 $y-${v}$는 $${i}t$이므로 처음 등식의 양변은 모두 $${factor * i * j}t$이다.`,
      "공통인 값은 반드시 최소공배수의 배수이고 그중 두 수의 조건을 만족하는 범위를 모두 찾았으므로 다른 순서쌍은 없다.",
    ],
    methods: [
      mark(
        `양변을 $${factor}$로 나누어 공통인 값이 $${i}$와 $${j}$의 양의 공배수임을 설명했다.`,
        `양변을 $${factor}$로 나눈 등식을 바르게 썼다.`,
        "처음 등식의 양변이 처음 두 계수의 양의 공배수임을 이용했다.",
        "한쪽 계수만 약분하거나 괄호 안의 수에도 나눗셈을 적용했다.",
      ),
      mark(
        `공통인 값을 $${i * j}t$로 놓고 $x=${j}t-${u}$, $y=${i}t+${v}$를 모두 얻었다.`,
        `최소공배수 $${i * j}$를 구하거나 공통으로 쓰이는 자연수 $t$로 둘 중 한 수를 나타냈다.`,
        `$x+${u}$가 $${j}$의 배수이고 $y-${v}$가 $${i}$의 배수이며 두 몫이 같음을 정수의 곱으로 설명했다.`,
        "최소공배수 자체만 두 식의 공통인 값이 될 수 있다고 보았다.",
      ),
      mark(
        `자연수 조건과 합의 상한을 각각 적용하여 $t$가 $${start}$부터 $${k + span}$까지임을 확인했다.`,
        "자연수 조건을 적용해 가장 작은 값을 정하거나 합의 상한에서 가장 큰 값을 정했다.",
        "공통인 값의 양의 배수를 작은 것부터 대입하여 자연수가 아닌 값과 합이 상한을 넘는 값을 제외했다.",
        "합의 조건을 확인했으나 첫째 수가 자연수인지 확인하지 않았다.",
      ),
      mark(
        `가능한 순서쌍 ${answer}를 모두 찾고 처음 등식에도 성립함을 공통인 값으로 확인했다.`,
        "범위 안의 자연수 하나에 해당하는 순서쌍을 구해 원래 등식으로 확인했다.",
        "가능한 순서쌍의 두 괄호를 각각 계산하여 처음 등식에 대입했다.",
        "순서쌍의 두 수를 바꾸어 적었다.",
      ),
    ],
  };
}

export const commonScaledValue = advanced({
  id: "reasoning-m1-phase2-common-scaled-value",
  section: "등식의 성질",
  directSelectionOnly: true,
  prerequisites: ["e5-1-2-5-c3", "m1-01-04-c4"],
  title: "공통으로 얻는 값에서 자연수 두 수 찾기",
  insight:
    "양변의 같은 인수를 제거한 뒤 공통인 값을 공배수로 본다. 같은 매개값에서 얻는 두 수가 자연수라는 조건과 두 수의 합의 상한이 허용 범위를 정한다.",
  cases: [
    [2, 3],
    [3, 4],
    [3, 5],
    [4, 5],
  ].flatMap(([i, j]) =>
    [2, 3].flatMap((factor) =>
      [1, 3].flatMap((k) =>
        [0, 1].flatMap((edge) =>
          [2, 3].map((span) => make(i, j, factor, k, edge, span)),
        ),
      ),
    ),
  ),
  solve(content, figure) {
    const [a, u, b, v, limit] = read(
      content,
      figure,
      /^두 자연수 \$x\$, \$y\$가 등식 \$(\d+)\(x\+(\d+)\)=(\d+)\(y-(\d+)\)\$를 만족시키고, \$x\+y\$는 \$(\d+)\$ 이하이다\. 순서쌍 \$\(x,y\)\$를 모두 구하고 그 이유를 설명하시오\.$/,
    ).map(Number);
    const pairs: number[][] = [];
    for (let x = 1; x < limit; x++) {
      const y = (a * (x + u)) / b + v;
      if (Number.isInteger(y) && y > 0 && x + y <= limit) pairs.push([x, y]);
    }
    if (!pairs.length) throw Error("조건을 만족하는 순서쌍이 없습니다.");
    return tuples(pairs);
  },
});
