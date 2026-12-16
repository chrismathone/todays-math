import { mark, read, requireCondition, written } from "../foundations/shared";
import { proof, range, response } from "../lessons/shared";
import { coefficient, row, solving } from "../m2Systems/common";

const tuple = (b: number, x: number, y: number) => `$(${b},${x},${y})$`;
const finish = (pairs: number[][]) =>
  `가능한 $(b,x,y)$는 ${pairs.map(([b, x, y]) => tuple(b, x, y)).join(", ")}이다.`;

function make(
  a: number,
  c: number,
  d: number,
  total: number,
  lo: number,
  hi: number,
) {
  const divisor = c + d * a;
  const numerators = range(lo, hi).map((b) => total - d * b);
  const integerCases = numerators.flatMap((n, i) => {
    if (n % divisor !== 0) return [];
    const b = lo + i;
    const x = n / divisor;
    return [[b, x, a * x + b]];
  });
  const hits = integerCases.filter(([, x, y]) => x > 0 && y > 0);
  const answer = finish(hits);
  return {
    parameters: { a, c, d, total, lo, hi },
    branch:
      hits.length === integerCases.length
        ? "정수 후보 모두 자연수"
        : "정수 후보 일부 탈락",
    content: `정수 $b$의 범위는 $${lo}\\le b\\le ${hi}$이다. 연립방정식 $y=${coefficient(a)}x+b$, $${row(c, d, total)}$의 해에서 $x$, $y$가 모두 자연수인 경우를 $(b,x,y)$로 모두 구하고, 빠짐없는 이유를 설명하시오.`,
    ...response(
      answer,
      "먼저 두 식을 한 미지수에 관한 식으로 합치면 각 정수 후보를 같은 기준으로 검사할 수 있다.",
      mark(
        `첫째 식은 $y$에 관한 식이므로 둘째 식의 $y$에 $${coefficient(a)}x+b$를 괄호로 묶어 넣는다. 그러면 $${coefficient(c)}x+${d}(${coefficient(a)}x+b)=${total}$이다. 괄호를 풀고 $x$항을 모으면 $${divisor}x=${total}-${d}b$가 된다. $${divisor}$는 $0$이 아니므로 각 $b$에서 $x$가 하나로 정해지고 첫째 식에서 $y$도 하나로 정해진다.`,
        "첫째 식의 우변을 둘째 식의 $y$ 자리에 넣었다.",
        "둘째 식에서 첫째 식을 이용해 $y$에 해당하는 항을 없애도 된다.",
        "괄호를 풀면서 $b$에 $y$의 계수를 곱하지 않았다.",
      ),
      "정수 후보를 구한 다음에도 두 좌표의 부호를 따로 확인해야 한다.",
      mark(
        `$b$가 $${lo}$에서 $${hi}$까지 $1$씩 늘면 $${total}-${d}b$는 $${numerators[0]}$부터 $${numerators.at(-1)}$까지 $${d}$씩 줄어든다. 이 목록에서 $${divisor}$로 나누어떨어지는 값은 $${integerCases.map(([b]) => total - d * b).join(",")}$이다. 따라서 정수인 $x$를 주는 $b$는 $${integerCases.map(([b]) => b).join(",")}$이다.`,
        "정수인 $x$를 얻으려면 우변이 $x$의 계수의 배수여야 함을 밝혔다.",
        "우변이 $x$의 계수의 배수이도록 나머지를 검사해도 된다.",
        "값이 정수인지 확인하지 않고 모든 $b$에서 자연수 해가 나온다고 판단했다.",
      ),
      mark(
        `각 후보에서 나누어 구한 $x$를 첫째 식에 대입한다. ${integerCases.map(([b, x, y]) => `$b=${b}$이면 $x=(${total - d * b})\\div ${divisor}=${x}$이고 $y=${a}\\times (${x})+(${b})=${y}$이다. ${x > 0 && y > 0 ? "두 값이 모두 자연수이다." : "두 값이 모두 자연수라는 조건을 만족하지 않는다."}`).join(" ")} 대입해서 얻은 $x$와 그에 따른 $y$는 두 식을 만족한다. 자연수 조건도 통과한 경우를 모았다. ${answer}`,
        "정수 후보에서 $y$를 구했거나 두 값의 자연수 조건을 검사했다.",
        "둘째 식에서 가능한 자연수 해를 모두 찾고 각각에서 $b=y-ax$를 구해 주어진 범위를 검사해도 된다.",
        "좌표 중 $0$ 또는 음수가 있어도 정수라는 이유로 포함했다.",
      ),
    ),
  };
}

export const integerIntercepts = written({
  id: "reasoning-m2-lower-system-integer-intercepts",
  grade: "중2",
  section: solving,
  difficulty: "심화하",
  directSelectionOnly: true,
  prerequisites: ["m1-03-03-c3", "m2-03-01-c9"],
  title: "대입법으로 자연수 해를 만드는 상수항 찾기",
  insight:
    "대입으로 한 좌표의 정수 조건을 배수로 나타내고, 그 후보에서 두 좌표가 양수인지 따로 확인한다.",
  cases: [
    make(2, 3, 2, 32, -4, 8),
    make(3, 4, 3, 39, -5, 7),
    make(2, 1, 3, 31, -4, 9),
    make(1, 2, 5, 32, -5, 8),
    make(2, 3, 2, 32, -20, 16),
    make(3, 4, 3, 39, -16, 21),
    make(2, 1, 3, 31, -16, 18),
    make(1, 2, 5, 32, -16, 16),
  ],
  inspect(content) {
    const [LO, HI, A, C, D, T] = read(
      content,
      /^정수 \$b\$의 범위는 \$(-?\d+)\\le b\\le (-?\d+)\$이다\. 연립방정식 \$y=(\d*)x\+b\$, \$(\d*)x\+(\d+)y=(\d+)\$의 해에서 \$x\$, \$y\$가 모두 자연수인 경우를 \$\(b,x,y\)\$(?:로|으로) 모두 구하고, 빠짐없는 이유를 설명하시오\.$/,
    );
    const [lo, hi, a, c, d, total] = [LO, HI, A || "1", C || "1", D, T].map(
      Number,
    );
    requireCondition(a > 0 && c > 0 && d > 0 && total <= 100 && lo <= hi);
    const pairs = range(1, total)
      .flatMap((x) =>
        range(1, total)
          .filter((y) => c * x + d * y === total)
          .map((y) => [y - a * x, x, y]),
      )
      .filter(([b]) => lo <= b && b <= hi)
      .sort(([b], [z]) => b - z);
    requireCondition(pairs.length > 0);
    return proof(
      finish(pairs),
      `$${c + d * a}x=${total}-${d}b$`,
      `$${c + d * a}$`,
      pairs.map(([b, x, y]) => tuple(b, x, y)),
    );
  },
});
