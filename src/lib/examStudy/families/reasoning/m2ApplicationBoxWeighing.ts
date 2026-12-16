import { written, requireCondition } from "./foundations/shared";
import { range, response } from "./lessons/shared";
import { mark, read, special } from "./m2Reach/common";

const setup = "두 종류의 부품 A와 B는 같은 종류끼리 한 개의 무게가 일정하다";
const misread =
  "둘째 기록도 부품만 잰 값으로 잘못 보고 두 기록을 식으로 나타내어 연립했더니 해가 없었다";
const task =
  "둘째 기록에서 B 부품의 개수와 빈 상자의 무게를 구하고, 상자 무게를 빼도 A와 B 부품의 낱개 무게를 정할 수 없는 이유를 설명하시오";
const answerOf = (count: number, box: number) =>
  `B 부품은 $${count}$개이고 빈 상자의 무게는 $${box}$ g이다.`;

export const boxWeighing = written({
  id: "reasoning-m2-application-special-system-box-weighing",
  grade: "중2",
  section: special,
  difficulty: "응용",
  directSelectionOnly: true,
  title: "상자째 잰 기록에서 빠진 개수와 상자 무게 찾기",
  insight:
    "기록을 연립했을 때 해가 없다는 사실로부터 소거 후 남는 문자의 계수가 영임을 알아낸다. 이로써 빠진 개수를 복원하고, 상자 무게를 빼면 두 기록이 같은 조건을 준다는 것을 설명한다.",
  cases: range(0, 23).map((i) => {
    const firstA = 2 + (i % 4);
    const firstB = 2 + (i % 6);
    const scale = 2 + Math.floor(i / 8);
    const secondA = scale * firstA;
    const firstTotal = firstA * (12 + (i % 5)) + firstB * (16 + (i % 7));
    const secondB = scale * firstB;
    const net = scale * firstTotal;
    const box = 12 + i;
    const gross = net + box;
    const firstEquation = `${firstA}x+${firstB}y=${firstTotal}`;
    const secondEquation = `${secondA}x+ny=${gross}`;
    const scaledEquation = `${secondA}x+${secondB}y=${net}`;
    const answer = answerOf(secondB, box);
    return {
      parameters: { firstA, firstB, secondA, firstTotal, gross },
      branch: "상자 무게를 빼면 같은 식",
      content: `${setup}. 첫째 기록에는 A 부품 $${firstA}$개와 B 부품 $${firstB}$개를 상자 없이 재었더니 $${firstTotal}$ g이었다고 적혀 있다. 둘째 기록에는 A 부품 $${secondA}$개와 B 부품을 상자에 담아 잰 무게가 $${gross}$ g으로 적혀 있고, B 부품의 개수는 빠져 있다. ${misread}. ${task}.`,
      ...response(
        answer,
        mark(
          `A와 B 부품 한 개의 무게를 각각 $x$ g, $y$ g이라 하고, 둘째 기록의 B 부품 개수를 $n$이라 한다. 첫째 기록은 $${firstEquation}$이다. 상자의 무게를 따로 빼지 않은 둘째 식은 $${secondEquation}$이다.`,
          "각 문자의 뜻을 밝히고 상자 없는 첫째 기록을 식으로 나타냈다.",
          "빈 상자의 무게를 처음부터 문자로 두고, 그 무게를 영으로 놓았을 때 해가 없다는 조건을 써도 된다.",
          "첫째 기록에도 같은 상자 무게를 더했다.",
        ),
        mark(
          `A 부품 개수가 $${secondA}=${scale}\\times${firstA}$이므로 첫째 식의 양변에 $${scale}$을 곱하면 $${scaledEquation}$이다. 둘째 식에서 이 식을 빼면 $(n-${secondB})y=${gross}-${net}=${box}$이다. $n-${secondB}$가 영이 아니면 이 식에서 $y$가 하나로 정해지고, 그 값을 첫째 식에 넣으면 $x$도 하나로 정해진다. 해가 없었으므로 $n=${secondB}$이다. 이때 좌변은 $0$이고 우변은 $${box}$이므로 실제로 해가 없다.`,
          "A 부품의 무게 항을 소거하거나, 좌변 계수가 비례해야 함을 설명했다.",
          "두 식을 y에 관해 정리한 직선은 해가 없을 때 서로 평행하므로 기울기가 같음을 써도 된다.",
          "우변이 서로 다르다는 사실만으로 해가 없다고 판단했다.",
        ),
        mark(
          `두 종류의 개수가 각각 첫째 기록의 $${scale}$배이므로 둘째 기록에서 부품만의 무게는 $${net}$ g이다. 저울에 표시된 무게에서 이 값을 빼면 빈 상자의 무게는 $${gross}-${net}=${box}$ g이다.`,
          "둘째 기록의 부품만의 무게를 구했다.",
          "상자 무게를 포함한 둘째 식에서 첫째 식을 알맞게 몇 배 하여 빼도 된다.",
          "저울에 표시된 무게에서 첫째 기록의 무게를 그대로 뺐다.",
        ),
        mark(
          `상자 무게를 뺀 둘째 식은 $${scaledEquation}$이므로 첫째 식의 양변에 $${scale}$을 곱한 식과 같다. 첫째 식을 만족하는 모든 순서쌍이 둘째 식도 만족한다. $y$를 $0$보다 크고 $\\frac{${firstTotal}}{${firstB}}$보다 작게 정하면 $x=\\frac{${firstTotal}-${firstB}y}{${firstA}}$도 양수이다. 이런 $y$는 무수히 많으므로 각 부품 한 개의 무게를 하나로 정할 수 없다.`,
          "상자 무게를 빼면 두 식이 같은 조건을 준다는 것을 보였다.",
          "상자 무게를 뺀 두 식을 동시에 만족하는 서로 다른 양의 무게 순서쌍을 두 개 제시해도 된다.",
          "서로 다른 두 기록이 있으므로 두 무게가 각각 하나로 정해진다고 판단했다.",
        ),
        answer,
      ),
    };
  }),
  inspect(content) {
    const [, first, second] = read(
      content,
      undefined,
      setup,
      /첫째 기록에는 A 부품 \$(\d{1,2})\$개와 B 부품 \$(\d{1,2})\$개를 상자 없이 재었더니 \$(\d{1,3})\$ g이었다고 적혀 있다/,
      /둘째 기록에는 A 부품 \$(\d{1,2})\$개와 B 부품을 상자에 담아 잰 무게가 \$(\d{1,3})\$ g으로 적혀 있고, B 부품의 개수는 빠져 있다/,
      misread,
      task,
    );
    const [a, b, total] = first.map(Number);
    const [c, gross] = second.map(Number);
    requireCondition([a, b, c, total, gross].every((value) => value > 0));
    // Nonzero determinant gives a unique real intersection, so the stated
    // inconsistency forces determinant zero, i.e. a * count = b * c.
    const count = (b * c) / a;
    // Test the model at the positive solution x = y = total / (a + b).
    // Every other point on the first line gives this same net weight.
    const net = ((c + count) * total) / (a + b);
    const box = gross - net;
    requireCondition(
      Number.isInteger(count) && Number.isInteger(box) && box > 0,
    );
    return {
      answer: answerOf(count, box),
      methods: [
        [`${a}x+${b}y=${total}`, `${c}x+ny=${gross}`],
        [`n=${count}`, `(n-${count})y=${gross}-${net}=${box}`],
        [`${gross}-${net}=${box}`],
        [`${c}x+${count}y=${net}`, `\\frac{${total}-${b}y}{${a}}`],
      ],
    };
  },
});
