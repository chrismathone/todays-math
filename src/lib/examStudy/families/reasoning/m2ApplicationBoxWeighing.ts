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

const weighedTask =
  "상자를 제외한 두 기록을 이용해 A와 B 부품 한 개의 무게를 각각 구하고 하나로 정해지는 이유를 설명하시오";
function weighedPrompt(
  a: number,
  b: number,
  total: number,
  c: number,
  d: number,
  gross: number,
  box: number,
) {
  return `${setup}. 첫째 기록에는 A 부품 $${a}$개와 B 부품 $${b}$개를 상자 없이 재었더니 $${total}$ g이었다고 적혀 있다. 둘째 기록에는 A 부품 $${c}$개와 B 부품 $${d}$개를 같은 상자에 담아 잰 무게가 $${gross}$ g으로 적혀 있다. 빈 상자만 재었더니 $${box}$ g이었다. ${weighedTask}.`;
}
const weighedAnswer = (x: number, y: number) =>
  `A 부품 한 개는 $${x}$ g이고, B 부품 한 개는 $${y}$ g이다.`;

function weighedCase(i: number) {
  const a = 2 + (i % 4),
    b = 2 + (i % 3),
    multiple = 2 + (i % 2);
  const c = multiple * a,
    d = multiple * b + 1 + Math.floor(i / 8);
  const x = 8 + i,
    y = 5 + ((i * 3) % 17),
    box = 11 + i;
  const total = a * x + b * y,
    net = c * x + d * y,
    gross = net + box;
  const first = `두 부품 한 개의 무게를 차례로 $x$, $y$ g이라 하면 첫째 기록은 $${a}x+${b}y=${total}$이다.`;
  const second = `둘째 기록에서 빈 상자의 무게를 빼면 $${gross}-${box}=${net}$ g이다. 따라서 둘째 식은 $${c}x+${d}y=${net}$이다.`;
  const eliminate = `A 부품의 수가 둘째 기록에서 $${multiple}$배가 되었으므로 첫째 식의 $${multiple}$배를 둘째 식에서 뺀다. B 부품은 그 배수보다 $${d - multiple * b}$개 더 많으므로 $${d - multiple * b}y=${net}-${multiple * total}=${(d - multiple * b) * y}$이다. 따라서 $y=${y}$이다.`;
  const back = `첫째 식에 $y=${y}$를 대입하면 $${a}x=${total}-${b * y}=${a * x}$이므로 $x=${x}$이다. 두 무게가 차례로 하나씩 정해지며 두 식에 넣었을 때 등식이 모두 성립한다.`;
  const answer = weighedAnswer(x, y);
  return {
    parameters: { a, b, c, d, total, gross, box },
    branch: "상자 무게를 분리한 뒤 더 들어간 부품으로 낱개 무게 결정",
    content: weighedPrompt(a, b, total, c, d, gross, box),
    ...response(
      answer,
      mark(
        first,
        "문자의 뜻을 정하거나 첫째 기록을 바르게 식으로 나타냈다.",
        "첫째 기록의 총 무게를 각 낱개 무게에 개수를 곱하여 더한 것으로 설명했다.",
        "A와 B의 낱개 무게가 같다고 놓았다.",
      ),
      mark(
        second,
        "둘째 기록에서 빈 상자의 무게를 올바르게 뺐다.",
        "상자와 부품의 무게를 먼저 함께 쓴 뒤 상수항에서 상자의 무게를 뺐다.",
        "저울의 값 전체를 부품 무게로 그대로 사용했다.",
      ),
      mark(
        eliminate,
        "첫째 식을 늘려 A 부품의 무게 항을 소거했다.",
        "첫째 기록의 배수에 해당하는 부품들을 둘째 기록에서 직접 빼고 남은 부품을 확인했다.",
        "두 식에서 부품 개수가 다를 때 그대로 뺐다.",
      ),
      mark(
        back,
        "낱개 무게를 하나 구한 다음 다른 무게를 구할 식을 세웠다.",
        "둘째 식에 먼저 구한 한 부품의 무게를 넣어 다른 무게를 구했다.",
        "하나의 부품 무게를 구한 뒤 다른 부품도 같은 무게라고 판단했다.",
      ),
      answer,
    ),
  };
}

function verifyWeighed(content: string) {
  const [a, b, total, c, d, gross, box] = [
    ...content.matchAll(/\$(\d+)\$/g),
  ].map(([, n]) => Number(n));
  requireCondition(
    content === weighedPrompt(a, b, total, c, d, gross, box) &&
      a > 0 &&
      b > 0 &&
      a * d !== b * c,
  );
  const matches = range(1, Math.floor(total / a)).flatMap((x) => {
    const y = (total - a * x) / b;
    return y > 0 && c * x + d * y + box === gross ? [{ x, y }] : [];
  });
  requireCondition(matches.length === 1);
  return { ...matches[0], a, b, c, d, total, gross, box };
}

export const boxWeighing = written({
  id: "reasoning-m2-application-special-system-box-weighing",
  grade: "중2",
  section: special,
  difficulty: "응용",
  directSelectionOnly: true,
  title: "상자째 잰 기록에서 빠진 개수와 상자 무게 찾기",
  insight:
    "기록을 연립했을 때 해가 없다는 사실로부터 소거 후 남는 문자의 계수가 영임을 알아낸다. 이로써 빠진 개수를 복원하고, 상자 무게를 빼면 두 기록이 같은 조건을 준다는 것을 설명한다.",
  cases: [
    ...range(0, 23).map((i) => {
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
    ...range(0, 23).map(weighedCase),
  ],
  inspect(content) {
    if (content.endsWith(weighedTask + ".")) {
      const { a, b, c, d, total, gross, box, x, y } = verifyWeighed(content);
      return {
        answer: weighedAnswer(x, y),
        methods: [
          [`${a}x+${b}y=${total}`],
          [`${gross}-${box}=${gross - box}`, `${c}x+${d}y=${gross - box}`],
          [`y=${y}$`],
          [`x=${x}$`],
        ],
      };
    }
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
