import { mark, read, requireCondition, written } from "../foundations/shared";
import { proof, range, response } from "../lessons/shared";

const tuple = (d: number, x: number, y: number) => `$(${d},${x},${y})$`;
const finish = (options: number[][]) =>
  `가능한 $(d,x,y)$는 ${options.map(([d, x, y]) => tuple(d, x, y)).join(", ")}이다.`;

function make(z: number, h: number, k: number, f: number, q: number) {
  const decimal = (z / 10).toFixed(1);
  const upper = Math.floor((z - 2) / 3);
  const candidates = range(1, upper).flatMap((y) => {
    if ((z - 3 * y) % 2 !== 0) return [];
    const x = (z - 3 * y) / 2;
    const d = (f * (x + h)) / (f * q + y - k);
    return [{ x, y, d }];
  });
  const inRange = (d: number) => Number.isInteger(d) && d >= 2 && d <= 8;
  const hits = candidates
    .filter((item) => inRange(item.d))
    .map(({ d, x, y }) => [d, x, y]);
  const answer = finish(hits);
  return {
    parameters: { z, h, k, f, q },
    branch: hits.length === 1 ? "분모와 해 한 가지" : "분모와 해 두 가지",
    content: `연립방정식 $0.2x+0.3y=${decimal}$, $\\frac{x+${h}}{d}-\\frac{y-${k}}{${f}}=${q}$에서 $d$는 $2$ 이상 $8$ 이하의 자연수이다. 해 $x$, $y$가 모두 자연수인 경우를 $(d,x,y)$로 모두 구하시오.`,
    ...response(
      answer,
      "어떤 분모를 고르든 해는 먼저 소수가 들어 있는 첫째 식을 만족해야 한다.",
      mark(
        `첫째 식의 양변에 $10$을 곱하면 $2x+3y=${z}$이다. $x\\ge 1$이므로 $3y\\le ${z - 2}$이다. 따라서 $y$는 $1$부터 $${upper}$까지이고 $x=(${z}-3y)\\div 2$는 자연수여야 한다. 이 범위에서 $${z}-3y$가 짝수인 $y$는 $${candidates.map(({ y }) => y).join(",")}$이고, 대응하는 $x$는 차례로 $${candidates.map(({ x }) => x).join(",")}$이다.`,
        "첫째 식의 모든 항에 $10$을 곱해 정수 계수 식을 썼다.",
        "$x$의 범위를 먼저 구하고 $y$가 자연수가 되는지 검사해도 된다.",
        "좌변의 소수만 정수로 고치고 우변은 그대로 두었다.",
      ),
      "첫째 식의 자연수 해가 정해지면 둘째 식에서 그 해를 허용하는 분모를 확인할 수 있다.",
      mark(
        `둘째 식의 양변에 $${f}d$를 곱하면 $${f}(x+${h})-d(y-${k})=${f * q}d$이다. $d$가 든 항을 오른쪽으로 모으면 $${f}(x+${h})=d(${f * q}+y-${k})$이다. 후보의 $y$는 $1$ 이상이고 $${f * q}+1-${k}=${f * q + 1 - k}>0$이므로 각 후보에서 $d=\\frac{${f}(x+${h})}{${f * q}+y-${k}}$로 정해진다.`,
        "둘째 식에서 두 분모가 없어지도록 양변 전체에 같은 수를 곱했다.",
        `둘째 식에서 $\\frac{x+${h}}{d}$를 먼저 남기고 오른쪽을 통분해도 된다.`,
        `$y-${k}$ 중 한 항에만 $d$를 곱하거나 상수항에 $${f}d$를 곱하지 않았다.`,
      ),
      mark(
        `후보를 차례로 대입한다. ${candidates.map(({ x, y, d }) => `$(x,y)=(${x},${y})$이면 $d=\\frac{${f * (x + h)}}{${f * q + y - k}}$이다. ${inRange(d) ? `나눈 값은 $${d}$이므로 남긴다.` : Number.isInteger(d) ? `나눈 값 $${d}$는 주어진 범위 밖이므로 제외한다.` : "자연수가 아니므로 제외한다."}`).join(" ")} 분모를 없애는 데 쓴 수는 $0$이 아니므로 남은 순서쌍은 처음 두 식을 만족한다. ${answer}`,
        "후보 하나를 대입해 분모가 허용되는지 정확히 판단했다.",
        "각 분모에서 분모를 없앤 뒤 첫째 식과 연립하여 두 좌표가 자연수인지 검사해도 된다.",
        "분모가 자연수인지 또는 $2$부터 $8$까지의 수인지 확인하지 않았다.",
      ),
    ),
  };
}

export const missingDenominator = written({
  id: "reasoning-m2-lower-system-missing-denominator",
  grade: "중2",
  section: "여러 가지 연립방정식의 풀이",
  difficulty: "심화하",
  directSelectionOnly: true,
  prerequisites: ["m1-03-03-c3", "m2-03-01-c9"],
  title: "소수와 분수 연립방정식에서 가능한 분모 복원",
  insight:
    "소수 식에서 자연수 해를 빠짐없이 찾고, 분수 식의 분모를 없애 각 후보를 허용하는 분모가 있는지 판단한다.",
  cases: [
    make(16, 1, 1, 2, 1),
    make(17, 1, 2, 2, 2),
    make(18, 1, 1, 2, 3),
    make(19, 1, 1, 2, 1),
    make(17, 1, 4, 3, 2),
    make(18, 4, 1, 2, 2),
    make(19, 2, 2, 2, 3),
    make(20, 3, 1, 2, 2),
  ],
  inspect(content) {
    const [units, tenths, h, k, f, q] = read(
      content,
      /^연립방정식 \$0\.2x\+0\.3y=(\d+)\.(\d)\$, \$\\frac\{x\+(\d+)\}\{d\}-\\frac\{y-(\d+)\}\{(\d+)\}=(\d+)\$에서 \$d\$는 \$2\$ 이상 \$8\$ 이하의 자연수이다\. 해 \$x\$, \$y\$가 모두 자연수인 경우를 \$\(d,x,y\)\$(?:로|으로) 모두 구하시오\.$/,
    ).map(Number);
    const z = 10 * units + tenths;
    requireCondition(z < 50 && f > 0 && f * q + 1 > k);
    const hits = range(1, z).flatMap((y) =>
      range(1, z).flatMap((x) => {
        if (2 * x + 3 * y !== z) return [];
        return range(2, 8)
          .filter((d) => (x + h) * f - (y - k) * d === q * d * f)
          .map((d) => [d, x, y]);
      }),
    );
    requireCondition(hits.length > 0);
    return proof(
      finish(hits),
      `$2x+3y=${z}$`,
      `$${f}(x+${h})-d(y-${k})=${f * q}d$`,
      hits.map(([d, x, y]) => tuple(d, x, y)),
    );
  },
});
