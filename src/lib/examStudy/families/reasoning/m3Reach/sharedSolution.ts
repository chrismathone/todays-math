import type { ReasoningCase } from "../types";
import { algebra, coefficient, mark, operand, ratio, read } from "./shared";

// r is the shared input; a repeated factor may belong to either equation.
// Only the two expanded equations appear in the question and parameters.
const settings = [
  [2, 5, 2, 7],
  [3, 8, 4, 2],
  [5, 1, 3, 7],
  [7, 5, 4, 2],
  [4, 6, 5, 7],
  [8, 2, 3, 5],
  [2, 2, 3, 7],
  [3, 3, 2, 4],
  [4, 4, 5, 1],
  [6, 6, 4, 3],
  [7, 7, 6, 8],
  [2, 6, 4, 2],
  [3, 1, 5, 3],
  [5, 6, 2, 5],
  [7, 3, 3, 7],
  [8, 5, 6, 8],
] as const;
function make([r, u, l, v]: (typeof settings)[number]): ReasoningCase {
  const a = r + u,
    b = r * u,
    c = l * (r + v),
    d = l * r * v;
  const m = l * (r - v),
    n = u - r;
  const linear = ratio(-1, l);
  const quadratic = m ? ratio(n, m) : null;
  const scale = m ? ratio(m + l * n, m) : null;
  const answer = `공통해는 $x=${r}$이고 가능한 경우는 $k=${linear}$인 일차방정식${quadratic ? `과 $k=${quadratic}$인 이차방정식` : ""}`;
  const second = `x-${u}+${l}k(x-${v})`;
  return {
    parameters: { a, b, l, c, d },
    branch:
      u === r
        ? "첫째 방정식에 중근이 있음"
        : v === r
          ? "둘째 방정식에 중근이 있음"
          : "나머지 두 해가 서로 다름",
    content: `두 방정식 $x^2-${a}x+${b}=0$, $${l}x^2-${c}x+${d}=0$의 공통해를 구하시오. 첫째 좌변에 둘째 좌변의 $k$배를 더하여 $0$과 같게 놓았다. 새 방정식의 해가 원래의 공통해와 정확히 같아지는 실수 $k$를 모두 구하고 각 경우 몇 차 방정식인지 설명하시오.`,
    answer,
    steps: [
      `두 좌변이 동시에 $0$이 되면 둘째 좌변에 어떤 수를 곱해 더해도 그 해는 남는다. 따라서 공통해를 먼저 찾고 새 식에서 다른 해가 생기는지 확인한다.`,
      `두 일차식의 곱으로 인수분해한다. $${r}+${u}=${a}$, $${r}\\times ${u}=${b}$이므로 첫째 식은 $(x-${r})(x-${u})=0$이다. 둘째 좌변에서 $${l}$를 묶으면 괄호 안은 $x^2-${r + v}x+${r * v}$이다. $${r}+${v}=${r + v}$, $${r}\\times ${v}=${r * v}$이므로 둘째 식은 $${l}(x-${r})(x-${v})=0$이다.`,
      `곱이 $0$이 되려면 적어도 한 인수가 $0$이다. 첫째 식의 해는 ${u === r ? `중근 $${r}$` : `$${r},${u}$`}이고 둘째 식의 해는 ${v === r ? `중근 $${r}$` : `$${r},${v}$`}이다. 공통해는 $x=${r}$뿐이다.`,
      `새 식은 $(x-${r})\\{${second}\\}=0$이다. 중괄호 안에서 $x$의 계수가 $1+${l}k$이므로 이 수가 $0$이면 이차항이 사라진다.`,
      `$1+${l}k=0$이면 $k=${linear}$이다. 중괄호 안은 $x-${u}-(x-${v})=${v}-${u}=${v - u}$이다. $0$이 아니므로 새 식은 $${coefficient(v - u)}(x-${r})=0$인 일차방정식이고 해는 정확히 $${r}$이다.`,
      `$k\\ne ${linear}$이면 중괄호 안은 일차식이므로 이를 $0$으로 만드는 수가 하나 있다. 이 수가 $${r}$와 같아야만 다른 해가 생기지 않는다.`,
      m === 0
        ? `중괄호 안에 $x=${r}$을 넣으면 $${l}k(${r}-${v})=0$이다. 나머지는 $${r}-${u}=${r - u}\\ne 0$이므로 $k$를 어떻게 골라도 중괄호 안이 $0$이 되지 않는다.`
        : `중괄호 안에 $x=${r}$을 넣으면 $${r}-${u}+${l}k(${r}-${v})=0$이어야 한다. $${l}\\times ${operand(r - v)}=${m}$이고 $${u}-${r}=${n}$이므로 $${coefficient(m)}k=${n}$이다.`,
      quadratic
        ? `따라서 $k=${operand(n)}\\div ${operand(m)}=${quadratic}$이다. 실제로 $1+${l}\\times ${quadratic.startsWith("-") ? `(${quadratic})` : quadratic}=${scale}\\ne 0$이고 중괄호 안의 값은 $x=${r}$에서 $${r - u}+${operand(m)}\\times ${quadratic.startsWith("-") ? `(${quadratic})` : quadratic}=0$이다. 따라서 새 식은 $${scale === "1" ? "" : scale === "-1" ? "-" : scale}(x-${r})^2=0$이고 $${r}$만 중근으로 갖는다.`
        : `따라서 새 식이 이차방정식이면 $${r}$ 이외의 해가 반드시 생긴다. 이때는 이차항이 사라지는 경우만 조건에 맞는다.`,
      `따라서 ${answer}뿐이다.`,
    ],
    methods: [
      mark(
        `두 식을 인수분해해 $x=${r}$ 이외에는 공통해가 없음을 확인했다.`,
        `첫째 식을 $(x-${r})(x-${u})=0$으로 썼다.`,
        `둘째 식에서 첫째 식의 $${l}$배를 빼고 남는 일차식을 푼 뒤 두 원식에 대입했다.`,
        `한쪽에만 나타나는 $${u === r ? v : u}$까지 공통해로 보았다.`,
      ),
      mark(
        `$k=${linear}$에서 두 번째 인수가 상수 $${v - u}$임을 확인했다.`,
        `이차항의 계수 $1+${l}k$를 구했다.`,
        `새 식을 모두 전개하고 $k=${linear}$를 넣어 일차항과 상수항을 확인했다.`,
        `이차항이 없어지면 공통해도 사라진다고 보았다.`,
      ),
      mark(
        `두 번째 인수도 $x=${r}$에서 $0$이 되어야 하는 이유와 ${quadratic ? `$k=${quadratic}$의 성립` : "모순"}을 보였다.`,
        `두 번째 인수에 $x=${r}$을 넣었다.`,
        `이차항이 남을 때 새 좌변을 $(x-${r})^2$의 상수배와 비교했다.`,
        `$${r}$가 해라는 사실만 확인하고 다른 해가 추가되는 경우까지 포함했다.`,
      ),
    ],
  };
}

export const sharedSolution = algebra({
  id: "reasoning-m3-reach-shared-solution",
  section: "이차방정식의 풀이",
  title: "두 방정식을 더한 뒤의 해",
  difficulty: "심화중",
  insight:
    "한 해가 남는 경우를 이차항이 사라지는 경우와 두 해가 겹치는 경우로 나누고, 어느 식에서 이미 해가 겹쳤는지도 확인해야 한다.",
  cases: settings.map(make),
  solve(content, figure) {
    const [a, b, l, c, d] = read(
      content,
      figure,
      /^두 방정식 \$x\^2-([1-9]\d?)x\+([1-9]\d?)=0\$, \$([2-9])x\^2-([1-9]\d?)x\+([1-9]\d{0,2})=0\$의 공통해를 구하시오\. 첫째 좌변에 둘째 좌변의 \$k\$배를 더하여 \$0\$과 같게 놓았다\. 새 방정식의 해가 원래의 공통해와 정확히 같아지는 실수 \$k\$를 모두 구하고 각 경우 몇 차 방정식인지 설명하시오\.$/,
    ).map(Number);
    const f = (x: number) => x * x - a * x + b;
    const g = (x: number) => l * x * x - c * x + d;
    // Eliminate x² before inspecting the two original equalities. A genuine
    // quadratic with only this root has equal values one unit on either side.
    const x = (d - l * b) / (c - l * a);
    if (!Number.isInteger(x) || f(x) || g(x))
      throw Error("공통해가 하나로 정해지지 않습니다.");
    const up = f(x - 1) - f(x + 1),
      down = g(x + 1) - g(x - 1);
    let second = "";
    if (down && down + l * up !== 0) {
      if (down * f(x) + up * g(x) !== 0)
        throw Error("중근을 확인할 수 없습니다.");
      second = `과 $k=${ratio(up, down)}$인 이차방정식`;
    }
    return `공통해는 $x=${x}$이고 가능한 경우는 $k=-\\frac{1}{${l}}$인 일차방정식${second}`;
  },
});
