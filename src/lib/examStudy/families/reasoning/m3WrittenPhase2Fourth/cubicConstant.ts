import { mark, read, requireCondition, written } from "../foundations/shared";
import { response } from "../lessons/shared";

const answerFor = (a: number, b: number, k: number) =>
  `$k=${k}$이고, 인수분해한 식은 $(x+${a})(x-${b})(x+${b})$이다.`;

function make(a: number, b: number) {
  const square = b ** 2;
  const k = -(a * square);
  const answer = answerFor(a, b, k);
  return {
    parameters: { a, b },
    branch: a < b ? "공통인수 상수가 작음" : "공통인수 상수가 큼",
    content: `다항식 $P=x^3+${a}x^2-${square}x+k$에서 한 인수가 $x+${a}$가 되도록 상수 $k$를 정하시오. 그런 다음 $P$를 세 일차식의 곱으로 나타내고, 다른 $k$가 될 수 없는 이유를 설명하시오.`,
    ...response(
      answer,
      "주어진 일차인수가 영이 되는 값에서는 전체 곱도 영이 된다.",
      mark(
        `따라서 $x=-${a}$에서 $P$의 값은 $0$이어야 한다. 이때 $x^3+${a}x^2=x^2(x+${a})=0$이므로 $P$의 값은 $${a * square}+k$이다. 이를 $0$으로 놓으면 $k=${k}$가 유일하게 정해진다.`,
        `$x=-${a}$에서 다항식이 영이어야 함을 보였으나 $k$를 구하지 못했다.`,
        "세 항의 일부를 먼저 묶고, 남은 상수 때문에 해당 인수가 사라지지 않는 조건을 찾아도 된다.",
        "인수의 상수항 부호를 그대로 써서 양수인 값을 대입했다.",
      ),
      mark(
        `구한 값을 넣으면 $P=x^3+${a}x^2-${square}x-${a * square}$이다. 앞의 두 항과 뒤의 두 항을 각각 묶으면 $P=x^2(x+${a})-${square}(x+${a})$이다. 두 항에서 $x+${a}$를 다시 묶으면 $(x+${a})(x^2-${square})$이다.`,
        "앞의 두 항이나 뒤의 두 항에서 공통인수를 한 번 바르게 묶었다.",
        "곱을 예상한 뒤 전개하여 네 항의 계수를 대조해도 된다.",
        "뒤의 두 항을 묶을 때 바깥의 음수 부호를 빠뜨렸다.",
      ),
      mark(
        `남은 인수는 $x^2-${b}^2$이므로 두 제곱의 차를 쓰면 $(x-${b})(x+${b})$이다. 따라서 $P=(x+${a})(x-${b})(x+${b})$이다. 이 곱에 주어진 인수가 들어 있으므로 구한 $k$는 조건을 실제로 만족한다.`,
        `남은 이차식이 $x^2-${b}^2$ 꼴임을 알아보았으나 두 일차인수 중 하나를 빠뜨렸다.`,
        "상수항의 곱과 일차항의 합을 이용해 두 일차인수를 정해도 된다.",
        "두 제곱의 차를 차의 제곱으로 잘못 바꾸었다.",
      ),
      answer,
    ),
  };
}

export const cubicConstant = written({
  id: "reasoning-m3-lower-factoring-cubic-constant",
  grade: "중3",
  section: "인수분해",
  difficulty: "심화하",
  directSelectionOnly: true,
  prerequisites: ["m1-03-01-c7", "m3-02-01-c5"],
  title: "주어진 인수가 생기도록 세제곱식의 상수항 복원하기",
  insight:
    "인수가 영이 되는 입력에서 원래 다항식도 영이어야 한다. 그 입력으로 상수항을 복원하고 공통인수와 제곱의 차를 차례로 찾아 세 일차인수를 완성한다.",
  cases: [
    [2, 3],
    [2, 4],
    [3, 4],
    [3, 5],
    [4, 5],
    [4, 6],
    [5, 6],
    [5, 7],
  ].flatMap(([a, b]) => [make(a, b), make(b, a)]),
  inspect(content) {
    const [a, square, claimed] = read(
      content,
      /^다항식 \$P=x\^3\+(\d+)x\^2-(\d+)x\+k\$에서 한 인수가 \$x\+(\d+)\$(?:이|가) 되도록 상수 \$k\$(?:을|를) 정하시오\. 그런 다음 \$P\$(?:을|를) 세 일차식의 곱으로 나타내고, 다른 \$k\$(?:이|가) 될 수 없는 이유를 설명하시오\.$/,
    ).map(Number);
    const b = Math.sqrt(square);
    requireCondition(
      a === claimed &&
        a >= 2 &&
        a <= 7 &&
        Number.isInteger(b) &&
        b >= 2 &&
        b <= 7 &&
        a !== b,
    );
    const at = -claimed;
    const k = -(at ** 3 + a * at ** 2 - square * at);
    const factors = [a, -b, b];
    requireCondition(
      factors.reduce((sum, m) => sum + m, 0) === a &&
        factors[0] * factors[1] +
          factors[0] * factors[2] +
          factors[1] * factors[2] ===
          -square &&
        factors.reduce((product, m) => product * m, 1) === k,
    );
    return {
      answer: answerFor(a, b, k),
      methods: [
        [`$x=-${a}$`, `$k=${k}$`],
        [`$(x+${a})(x^2-${square})$`],
        [`(x+${a})(x-${b})(x+${b})`, "조건"],
      ],
    };
  },
});
