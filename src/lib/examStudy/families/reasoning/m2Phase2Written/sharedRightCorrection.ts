import {
  mark,
  only,
  read,
  requireCondition,
  written,
} from "../foundations/shared";
import { range, response } from "../lessons/shared";
import { factor } from "../m2Depth/shared";
import { special } from "../m2Reach/common";

const tex = String.raw;

function prompt(d: number, k: number, a: number, b: number, y: number) {
  return `같은 정수를 두 방정식의 우변에 각각 더해 $x+${d}y=${a}$와 $${k}x+${k * d}y=${b}$를 얻었다. 더하기 전 두 방정식을 연립했을 때에는 해가 무수히 많았다고 한다. 더한 정수를 구하고, 더하기 전 연립방정식의 해 중에서 $y=${y}$인 순서쌍 $(x,y)$를 구하시오.`;
}

const answerFor = (error: number, x: number, y: number) =>
  `더한 정수는 $${error}$이고, 조건을 만족하는 해는 $(${x},${y})$이다.`;

function make(d: number, k: number, a: number, t: number, y: number) {
  const b = k * a - (k - 1) * t;
  const original = a - t;
  const x = original - d * y;
  const answer = answerFor(t, x, y);
  return {
    parameters: { d, k, a, b, y },
    branch: t > 0 ? "양의 정수를 더한 기록" : "음의 정수를 더한 기록",
    content: prompt(d, k, a, b, y),
    ...response(
      answer,
      mark(
        `더한 정수를 $t$라 하면 원래 우변은 각각 $${a}-t$, $${b}-t$이다. 둘째 좌변이 첫째 좌변의 $${k}$배이므로, 우변이 같은 배수가 아니면 둘째 식에서 첫째 식의 $${k}$배를 뺐을 때 왼쪽은 $0$이고 오른쪽은 $0$이 아닌 수가 된다. 따라서 원래 두 식에 공통인 해가 있으려면 $${k}(${a}-t)=${b}-t$여야 한다.`,
        "원래 우변 둘을 같은 정수 $t$를 빼서 나타냈다.",
        "원래 첫째 우변을 문자로 놓고 둘째 우변을 그 배수로 나타내어, 두 기록과의 차가 같다고 둘 수 있다.",
        "한 우변에서만 $t$를 빼거나, 두 우변에 서로 다른 수를 뺐다.",
      ),
      mark(
        tex`괄호를 풀면 $${k * a}-${k}t=${b}-t$이다. 정리하면 $${k - 1}t=${k * a}-${b}=${(k - 1) * t}$이므로 $t=${t}$이다. $${k - 1}$은 $0$이 아니므로 이 조건에 맞는 값은 하나이다.`,
        "배수 조건을 전개하여 $t$의 항을 한쪽으로 모았다.",
        tex`기록에서 $${k}$배 한 첫째 우변과 둘째 우변의 차가 $${k - 1}t$임을 바로 이용할 수 있다.`,
        "기록의 우변 차이를 그대로 더한 정수로 보았다.",
      ),
      mark(
        tex`기록의 우변에서 각각 $t=${t}$를 빼면 $${a}-${factor(t)}=${original}$, $${b}-${factor(t)}=${k * original}$이다. $${k * original}=${k}\times ${original}$이므로 원래 둘째 식은 첫째 식의 $${k}$배이다. 첫째 식 $x+${d}y=${original}$에 $y=${y}$를 넣으면 $x+${d * y}=${original}$이므로 $x=${x}$이다.`,
        "자신이 구한 $t$로 첫째 우변을 복원했거나, 주어진 $y$를 복원한 식에 올바르게 대입했다.",
        "복원한 둘째 식을 먼저 써서 $x$를 구하고 첫째 식에 대입해 확인해도 된다.",
        "복원하기 전 기록에 주어진 $y$를 대입했다.",
      ),
      "첫째 식에서 $y$를 아무 실수로 정하면 $x$를 하나 정할 수 있고, 첫째 식을 만족하면 둘째 식도 만족한다. 따라서 원래 해는 무수히 많으며, 지정한 $y$에 대응하는 해는 이 순서쌍 하나이다.",
      answer,
    ),
  };
}

export const sharedRightCorrection = written({
  id: "reasoning-m2-medium-special-system-shared-right-correction",
  grade: "중2",
  section: special,
  difficulty: "심화중",
  directSelectionOnly: true,
  prerequisites: ["m2-03-02-c5"],
  title: "우변에 더한 같은 정수를 되짚어 원래의 해 찾기",
  insight:
    "두 기록에서 같은 수를 빼도 원래 우변의 배수 관계가 복원되는 값은 하나이다. 그 값을 사용해 해 중 한 좌표가 지정된 순서쌍을 구한다.",
  cases: range(0, 7).flatMap((i) => [
    make(2 + (i % 4), 3 + (i % 3), 10 + i, 2 + (i % 3), 2 + (i % 4)),
    make(2 + (i % 4), 3 + (i % 3), 11 + i, -2 - (i % 4), 3 + (i % 4)),
  ]),
  inspect(content) {
    const [d, first, multiplier, leftY, b, y] = read(
      content,
      /^같은 정수를 두 방정식의 우변에 각각 더해 \$x\+(\d)y=(\d+)\$(?:와|과) \$(\d)x\+(\d+)y=(\d+)\$(?:을|를) 얻었다\. 더하기 전 두 방정식을 연립했을 때에는 해가 무수히 많았다고 한다\. 더한 정수를 구하고, 더하기 전 연립방정식의 해 중에서 \$y=(\d)\$인 순서쌍 \$\(x,y\)\$(?:을|를) 구하시오\.$/,
    ).map(Number);
    requireCondition(
      multiplier >= 3 &&
        multiplier <= 5 &&
        leftY === multiplier * d &&
        first >= 10 &&
        first <= 18 &&
        b <= 120 &&
        y > 0,
    );
    // Try original intercepts and apply the same change to both records.
    const original = only(
      range(1, 50).filter((n) => n * multiplier + (first - n) === b),
    );
    const t = first - original;
    requireCondition(t !== 0);
    const x = only(
      range(-100, 100).filter(
        (v) => v + d * y === original && multiplier * v + leftY * y === b - t,
      ),
    );
    return {
      answer: answerFor(t, x, y),
      methods: [
        [`${first}-t`, `${b}-t`, `${multiplier}(${first}-t)=${b}-t`],
        [
          `${multiplier - 1}t=${multiplier * first}-${b}=${(multiplier - 1) * t}`,
          `t=${t}`,
        ],
        [`x+${d}y=${original}`, `y=${y}`, `x=${x}`],
      ],
    };
  },
});
