import { mark, read, requireCondition, written } from "../foundations/shared";
import { proof, response } from "../lessons/shared";
import { ratio } from "../m2Depth/shared";
import { special } from "../m2Reach/common";

const conclusion = (t: string, total: string) =>
  `$t=${t}$이고, 일정한 값은 $${total}$이다.`;

function make(a: number, b: number, base: number, scale: number, p: number) {
  const c = a * base;
  const t = ratio(p * b, a);
  const multiplier = ratio(p, a);
  const total = p * base;
  const first = `${a}x+${b}y=${c}`;
  const second = `${scale * a}x+${scale * b}y=${scale * c}`;
  const answer = conclusion(t, String(total));
  return {
    parameters: { a, b, c, scale, p },
    branch: (p * b) % a ? "분수 계수" : "정수 계수",
    content: `연립방정식 $${first}$, $${second}$에서 $x,y$는 실수이다. 연립방정식의 해가 무수히 많음을 설명하고, 어느 해를 넣어도 $${p}x+ty$의 값이 일정하도록 하는 실수 $t$와 그 일정한 값을 구하시오.`,
    ...response(
      answer,
      "먼저 두 방정식이 어떤 관계인지 보고 공통해를 찾는다.",
      mark(
        `첫째 식의 양변에 $${scale}$을 곱하면 $${second}$가 된다. 따라서 두 식은 같은 조건을 나타낸다. $y$를 실수로 자유롭게 정하고 $x=\\frac{${c}-${b}y}{${a}}$로 정하면 두 식을 모두 만족하므로 해가 무수히 많다.`,
        "두 식의 계수가 각각 몇 배인지 확인했다.",
        "한 식을 다른 식에서 소거하여 $0=0$을 얻고 첫째 식의 모든 해가 공통해임을 설명해도 된다.",
        "첫째 식과 둘째 식의 우변이 다르다는 이유로 해가 없다고 판단했다.",
      ),
      "모든 해에서 값이 일정하다면 그중 어느 두 해를 골라도 식의 값이 서로 같아야 한다.",
      mark(
        `공통해 중 $y=0$인 해는 $(${base},0)$이고, $y=${a}$인 해는 $(${base - b},${a})$이다. 두 해에서 식의 값이 같아야 하므로 $${total}=${p}\\times(${base - b})+${a}t$이다. 이를 풀면 $${a}t=${p * b}$, $t=${t}$이다.`,
        "서로 다른 두 공통해를 찾아 두 값이 같아야 한다는 식을 세웠다.",
        "첫째 식에서 구한 $x$를 주어진 식에 대입해 $y$의 계수가 영이 되어야 한다고 설명해도 된다.",
        "공통해 하나만 넣어 $t$가 하나로 정해졌다고 판단했다.",
      ),
      mark(
        `구한 값을 대입하면 주어진 식은 $${p}x+${t}y$가 된다. 이는 첫째 식의 좌변에 $${multiplier}$를 곱한 것과 같다. 그러므로 모든 공통해에서 그 값은 $${multiplier}\\times${c}=${total}$로 일정하다. ${answer}`,
        "구한 $t$에서 두 항의 계수가 첫째 식과 같은 비율임을 확인했다.",
        "모든 공통해의 $x$를 $y$로 나타내어 대입하고 $y$항이 없어지는 것을 보여도 된다.",
        "고른 두 해에서만 값이 같음을 확인하고 모든 해에서도 같다고 결론지었다.",
      ),
    ),
  };
}

export const invariantExpression = written({
  id: "reasoning-m2-lower-special-invariant-expression",
  grade: "중2",
  section: special,
  difficulty: "심화하",
  directSelectionOnly: true,
  title: "해가 무수히 많을 때 일정한 식의 값",
  insight:
    "해를 하나로 좁힐 수 없어도, 같은 직선 위에서 일정한 식을 찾을 수 있다. 서로 다른 두 해로 계수를 정하고 모든 해에서 일정함을 확인한다.",
  prerequisites: ["m2-03-01-c8", "m2-03-02-c2"],
  cases: [
    make(2, 3, 6, 2, 4),
    make(3, 2, 5, 2, 4),
    make(3, 4, 8, 3, 6),
    make(4, 3, 7, 2, 2),
    make(4, 2, 9, 3, 6),
    make(5, 3, 8, 2, 4),
    make(5, 2, 6, 3, 10),
    make(6, 4, 9, 2, 5),
  ],
  inspect(content) {
    const [a, b, c, A, B, C, p] = read(
      content,
      /^연립방정식 \$(\d+)x\+(\d+)y=(\d+)\$, \$(\d+)x\+(\d+)y=(\d+)\$에서 \$x,y\$는 실수이다\. 연립방정식의 해가 무수히 많음을 설명하고, 어느 해를 넣어도 \$(\d+)x\+ty\$의 값이 일정하도록 하는 실수 \$t\$와 그 일정한 값을 구하시오\.$/,
    ).map(Number);
    requireCondition(
      [a, b, c, A, B, C, p].every((v) => v > 0 && v < 1000) &&
        A * b === B * a &&
        A * c === C * a &&
        c % a === 0,
    );
    const t = ratio(p * b, a);
    const total = (p * c) / a;
    return proof(
      conclusion(t, String(total)),
      [`$${A}x+${B}y=${C}$`, `$x=\\frac{${c}-${b}y}{${a}}$`],
      [`$(${c / a},0)$`, `$(${c / a - b},${a})$`, `$t=${t}$`],
      [`$${p}x+${t}y$`, `$${ratio(p, a)}\\times${c}=${total}$`],
    );
  },
});
