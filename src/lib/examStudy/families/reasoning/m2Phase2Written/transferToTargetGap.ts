import { mark, read, requireCondition, written } from "../foundations/shared";
import { response } from "../lessons/shared";
import { ratio } from "../m2Depth/shared";

const tex = String.raw;
const direction = (toFirst: boolean) =>
  toFirst ? "나에서 가로" : "가에서 나로";
const liters = (value: string) => tex`$${value}\,\mathrm{L}$`;
const conclusion = (
  toFirst: boolean,
  amount: string,
  first: string,
  second: string,
) =>
  `${direction(toFirst)} ${liters(amount)}를 옮기면 가에는 ${liters(first)}, 나에는 ${liters(second)}가 남는다.`;

function make(whole: number, a: number, b: number, c: number) {
  const initial = a - b;
  const change = c - initial;
  const toFirst = change > 0;
  const amount = ratio(Math.abs(change), 18);
  const afterFirst = ratio(18 * whole + 2 * a + change, 18);
  const afterSecond = ratio(18 * whole + 2 * b - change, 18);
  return {
    parameters: { whole, a, b, c },
    branch: direction(toFirst),
    content: tex`가 통에는 $${whole}.\overline{${a}}\,\mathrm{L}$, 나 통에는 $${whole}.\overline{${b}}\,\mathrm{L}$의 물이 있다. 한 통의 물을 다른 통으로 한 번 옮겨서 가 통의 물이 나 통의 물보다 $0.\overline{${c}}\,\mathrm{L}$ 더 많게 하려고 한다. 어느 통에서 어느 통으로 얼마를 옮겨야 하는지, 옮긴 뒤 각 통에 얼마가 있는지 구하시오. 옮기는 양과 두 통의 차가 변하는 양 사이의 관계를 설명하고, 모든 양은 기약분수로 쓰시오.`,
    ...response(
      conclusion(toFirst, amount, afterFirst, afterSecond),
      mark(
        `가는 ${liters(ratio(whole * 9 + a, 9))}, 나는 ${liters(ratio(whole * 9 + b, 9))}이다. 각각 한 자리씩 반복되므로 반복하는 숫자는 분모가 $9$인 분수의 분자가 된다. 목표인 가와 나의 차는 ${liters(ratio(c, 9))}이다.`,
        "가, 나, 목표로 주어진 세 소수 중 두 수를 분수로 바르게 나타냈다.",
        "각 순환소수를 $10$배한 식에서 원래 식을 빼서 분수로 바꿀 수 있다.",
        "되풀이되는 숫자를 분모가 $10$인 분수로 바꾸었다.",
      ),
      mark(
        tex`가에서 나를 뺀 처음 차는 $\frac{${a}-(${b})}{9}=${ratio(initial, 9)}$리터이다. 목표에서 이 차를 빼면 차는 ${liters(ratio(Math.abs(change), 9))}만큼 ${toFirst ? "커져야" : "작아져야"} 한다. 따라서 물은 ${direction(toFirst)} 옮긴다.`,
        "가에서 나를 뺀 처음의 차를 부호까지 바르게 구했다.",
        "처음 차와 목표 차를 같은 분모에서 비교하고 차를 늘려야 하는지 줄여야 하는지 판정할 수 있다.",
        "두 통에 처음 들어 있던 물의 양만 비교해 목표 차와 관계없이 방향을 정했다.",
      ),
      mark(
        `물이 들어간 통의 양은 옮긴 양만큼 늘고, 물이 나온 통의 양은 같은 양만큼 줄어든다. 따라서 두 통의 차가 변하는 양은 옮긴 양의 $2$배이다. 필요한 이동량은 ${liters(amount)}이다.`,
        "옮길 때 두 통의 물이 같은 양만큼 늘고 줄어듦을 짚었으나, 차가 어떻게 변하는지는 쓰지 못했다.",
        `$t$리터를 옮긴 뒤의 두 양을 식으로 쓰고 빼서 $t$의 계수가 $2$ 또는 $-2$가 됨을 보여도 된다.`,
        "차가 변해야 하는 양을 그대로 옮기는 양으로 삼았다.",
      ),
      mark(
        `${direction(toFirst)} ${liters(amount)}를 옮기면 가에는 ${liters(afterFirst)}, 나에는 ${liters(afterSecond)}가 남는다. 두 값에서 가의 양에서 나의 양을 빼면 목표인 ${liters(ratio(c, 9))}가 된다.`,
        "옮긴 뒤 두 통 중 한 통의 양을 올바르게 구했다.",
        "한 통의 양을 구한 뒤 두 통의 합이 보존된다는 사실로 나머지 양을 구할 수 있다.",
        "양쪽 통의 물을 모두 같은 방향으로 늘리거나 줄였다.",
      ),
      "정해진 방향으로 옮길 때 차는 옮긴 양의 두 배만큼 변하므로, 같은 목표 차에 도달하는 다른 이동량은 없다.",
    ),
  };
}

export const transferToTargetGap = written({
  id: "reasoning-m2-lower-transfer-to-target-gap",
  grade: "중2",
  section: "순환소수를 포함한 식의 계산",
  difficulty: "심화하",
  title: "순환소수로 주어진 양을 옮겨 목표 차 만들기",
  directSelectionOnly: true,
  prerequisites: ["m2-01-03-c2", "m1-02-03-c5"],
  insight:
    "처음 차와 목표 차를 분수로 비교해 이동 방향을 정하고, 같은 양이 한쪽에서 줄고 다른 쪽에서 늘어 차가 두 배로 변함을 이용한다.",
  cases: [
    [2, 1, 6, 2],
    [3, 8, 2, 3],
    [2, 5, 4, 6],
    [4, 7, 1, 4],
    [3, 2, 7, 4],
    [2, 8, 3, 1],
    [4, 4, 5, 7],
    [3, 6, 1, 3],
  ].map(([whole, a, b, c]) => make(whole, a, b, c)),
  inspect(content) {
    const [firstWhole, a, secondWhole, b, c] = read(
      content,
      /^가 통에는 \$(\d)\.\\overline\{([1-8])\}\\,\\mathrm\{L\}\$, 나 통에는 \$(\d)\.\\overline\{([1-8])\}\\,\\mathrm\{L\}\$의 물이 있다\. 한 통의 물을 다른 통으로 한 번 옮겨서 가 통의 물이 나 통의 물보다 \$0\.\\overline\{([1-8])\}\\,\\mathrm\{L\}\$ 더 많게 하려고 한다\. 어느 통에서 어느 통으로 얼마를 옮겨야 하는지, 옮긴 뒤 각 통에 얼마가 있는지 구하시오\. 옮기는 양과 두 통의 차가 변하는 양 사이의 관계를 설명하고, 모든 양은 기약분수로 쓰시오\.$/,
    ).map(Number);
    const first = firstWhole * 18 + 2 * a;
    const second = secondWhole * 18 + 2 * b;
    const total = first + second;
    // Use the invariant total and test every feasible pair in units of 1/18 L.
    // Their difference decreases strictly as the second volume increases.
    for (let y = 0; y <= total; y++) {
      const x = total - y;
      if (x - y !== 2 * c) continue;
      requireCondition(x !== first);
      const toFirst = x > first;
      const amount = ratio(Math.abs(x - first), 18);
      return {
        answer: conclusion(toFirst, amount, ratio(x, 18), ratio(y, 18)),
        methods: [
          [
            liters(ratio(first, 18)),
            liters(ratio(second, 18)),
            liters(ratio(c, 9)),
          ],
          [direction(toFirst), ratio(first - second, 18)],
          [liters(amount), "$2$배"],
          [liters(ratio(x, 18)), liters(ratio(y, 18))],
        ],
      };
    }
    throw Error("목표 차를 만드는 이동량을 찾을 수 없습니다.");
  },
});
