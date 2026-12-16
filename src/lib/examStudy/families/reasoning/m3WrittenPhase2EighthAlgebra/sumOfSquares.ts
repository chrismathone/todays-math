import { mark, read, requireCondition, written } from "../foundations/shared";
import { proof, range, response } from "../lessons/shared";

const none = "제곱하는 두 식 중 하나가 영이 되는 순서쌍은 없다.";
const conclusion = (x: number, y: number, value: number) =>
  `순서쌍은 $(${x},${y})$이고, 그때 $E=${value}$이다.`;
const total = (p: number, result: string) =>
  `$E$는 $x^2+y^2$의 $${p}$배이다. ${result}`;

function make(p: number, q: number, sum: number) {
  const x = (p * sum) / (p + q);
  const y = sum - x;
  const integral = Number.isInteger(x);
  const multiplier = p ** 2 + q ** 2;
  const value = (p * x + q * y) ** 2;
  return {
    parameters: { p, q, sum },
    branch: integral ? "자연수 쌍 있음" : "자연수 쌍 없음",
    content: `자연수 $x$, $y$에 대하여 $x<y$, $x+y=${sum}$이고, $E=(${p}x+${q}y)^2+(${p}y-${q}x)^2$이다. $E$를 $x^2+y^2$의 몇 배로 나타낼 수 있는지 전개하여 설명하시오. 또 제곱하는 두 식 중 하나가 영이 되는 순서쌍 $(x,y)$를 모두 구하고, 있다면 그때 $E$의 값도 구하시오.`,
    ...response(
      total(multiplier, integral ? conclusion(x, y, value) : none),
      "두 제곱을 각각 곱셈 공식으로 전개하고, 같은 문자 부분을 가진 항끼리 더한다.",
      mark(
        `첫째 제곱의 $xy$항은 $+${2 * p * q}xy$이고 둘째 제곱의 $xy$항은 $-${2 * p * q}xy$이므로 두 항의 합은 $0$이다. 남은 $x^2$, $y^2$의 계수는 각각 $${p}^2+${q}^2=${multiplier}$이다. 따라서 $E=${multiplier}(x^2+y^2)$이다.`,
        "두 제곱 중 하나를 바르게 전개했다.",
        "차수별로 각 항의 계수를 표로 나타내고 더해도 된다.",
        "차의 제곱에서 가운데 항을 양수로 썼다.",
      ),
      "제곱하는 식이 영이 되려면 그 식 자체의 값이 영이어야 한다.",
      mark(
        `$x$와 $y$가 자연수이므로 $${p}x+${q}y>0$이다. 따라서 영이 될 수 있는 식은 $${p}y-${q}x$뿐이다. $${p}y=${q}x$에 $y=${sum}-x$를 대입하면 $${p + q}x=${p * sum}$이다.`,
        "영이 될 수 있는 식을 찾아 두 수의 관계를 바르게 나타냈다.",
        "영이 되는 조건에서 두 수의 비를 구하고 합을 그 비로 나누어도 된다.",
        "양수인 두 항의 합도 영이 될 수 있다고 보았다.",
      ),
      mark(
        integral
          ? String.raw`따라서 $x=${x}$, $y=${y}$로 정해진다. 두 수는 자연수이고 $${x}<${y}$이며 합이 $${sum}$이다. $${p}\times ${y}=${q}\times ${x}$이므로 둘째 식은 실제로 $0$이다. 이때 $E=${multiplier}(${x}^2+${y}^2)=${value}$이다.`
          : `$${p * sum}$은 $${p + q}$의 배수가 아니므로 $${p + q}x=${p * sum}$을 만족시키는 자연수 $x$는 없다. 따라서 제곱하는 두 식 중 하나가 영이 되는 순서쌍은 없다.`,
        "자연수 여부를 판단했으나 조건 확인이나 값 계산을 마치지 못했다.",
        "합이 주어진 자연수 쌍을 작은 수부터 빠짐없이 대입해도 된다.",
        "자연수가 아닌 값을 반올림해 순서쌍으로 썼다.",
      ),
    ),
  };
}

export const sumOfSquares = written({
  id: "reasoning-m3-medium-product-sum-of-squares",
  grade: "중3",
  section: "다항식의 곱셈",
  difficulty: "심화중",
  directSelectionOnly: true,
  prerequisites: ["m1-03-06-c5"],
  title: "두 제곱을 전개하고 한 제곱이 사라지는 조건 찾기",
  insight:
    "두 제곱에서 교차항이 지워져 같은 계수를 남긴다. 제곱하기 전 두 식의 부호를 구별하고 합 조건으로 자연수 순서쌍이 가능한지 판정한다.",
  cases: [
    [2, 3, 3],
    [2, 5, 2],
    [3, 4, 3],
    [3, 5, 2],
  ].flatMap(([p, q, scale]) => [
    make(p, q, (p + q) * scale),
    make(p, q, (p + q) * scale + 1),
  ]),
  inspect(content) {
    const [sum, p, q, repeatP, repeatQ] = read(
      content,
      /^자연수 \$x\$, \$y\$에 대하여 \$x<y\$, \$x\+y=(\d+)\$(?:이고|고), \$E=\((\d+)x\+(\d+)y\)\^2\+\((\d+)y-(\d+)x\)\^2\$(?:이다|다)\. \$E\$(?:를|을) \$x\^2\+y\^2\$의 몇 배로 나타낼 수 있는지 전개하여 설명하시오\. 또 제곱하는 두 식 중 하나가 영이 되는 순서쌍 \$\(x,y\)\$(?:를|을) 모두 구하고, 있다면 그때 \$E\$의 값도 구하시오\.$/,
    ).map(Number);
    requireCondition(
      1 < p &&
        p < q &&
        q <= 9 &&
        repeatP === p &&
        repeatQ === q &&
        sum >= 3 &&
        sum <= 40,
    );
    const pairs = range(1, Math.floor((sum - 1) / 2))
      .map((x) => [x, sum - x] as const)
      .filter(([x, y]) => p * x + q * y === 0 || p * y - q * x === 0);
    requireCondition(pairs.length <= 1);
    const pair = pairs[0];
    const evaluate = (x: number, y: number) =>
      (p * x + q * y) ** 2 + (p * y - q * x) ** 2;
    const value = pair ? evaluate(...pair) : 0;
    return proof(
      total(evaluate(1, 0), pair ? conclusion(...pair, value) : none),
      [`$+${2 * p * q}xy$`, `$-${2 * p * q}xy$`],
      [`$${p}x+${q}y>0$`, `$${p + q}x=${p * sum}$`],
      pair ? [`$x=${pair[0]}$`, `=${value}$`] : ["자연수 $x$는 없다"],
    );
  },
});
