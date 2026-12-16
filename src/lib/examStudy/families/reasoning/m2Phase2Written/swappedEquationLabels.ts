import { mark, only, requireCondition, written } from "../foundations/shared";
import { range, response } from "../lessons/shared";
import { ratio } from "../m2Depth/shared";
import { special } from "../m2Reach/common";
import { reasoningJosa } from "../reasoningJosa";

function prompt(k: number, c: number, s: number, t: number) {
  return `두 방정식 $2x+y=${c}$, $${k}x+${2 * k}y=${k * c}$ 중 한 식에서만 $x$와 $y$의 자리를 서로 바꾸어 적었다. 그 식의 두 문자를 제자리로 돌려 놓으면 연립방정식의 해가 무수히 많고 그중 하나는 $(${s},${t})$이다. 어느 식에서 두 문자의 자리를 고쳐야 하는지 설명하고, 고치기 전 적힌 두 식을 연립하여 해를 구하시오.`;
}

const answerFor = (swapFirst: boolean, c: number) =>
  `${swapFirst ? "첫째" : "둘째"} 식을 고쳐야 하며, 고치기 전 해는 $(${ratio(c, 3)},${ratio(c, 3)})$이다.`;

function make(k: number, c: number, u: number, swapFirst: boolean) {
  const v = c - 2 * u;
  const [s, t] = swapFirst ? [v, u] : [u, v];
  const answer = answerFor(swapFirst, c);
  return {
    parameters: { k, c, s, t },
    branch: swapFirst ? "첫째 식의 문자 교환" : "둘째 식의 문자 교환",
    content: prompt(k, c, s, t),
    ...response(
      answer,
      mark(
        `첫째 식에서 두 문자를 바꾸면 $x+2y=${c}$이고 둘째 식을 $${k}$로 나눈 식과 같다. 둘째 식에서만 두 문자를 바꾸고 $${k}$로 나누면 $2x+y=${c}$가 되어 처음의 첫째 식과 같다. 어느 식을 고치든 두 식은 같은 조건을 나타내며, $y$에 어떤 값을 넣어도 $x$를 정할 수 있으므로 해가 무수히 많다.`,
        "둘 중 한 식의 문자만 바꾸어 두 식이 같은 조건이 됨을 보였다.",
        "두 경우 각각 한 식의 영이 아닌 배수가 다른 식과 같음을 보일 수 있다.",
        "문자 두 개를 바꾼다는 말을 두 방정식 자체의 순서를 바꾸는 것으로 해석했다.",
      ),
      mark(
        `해 $(${s},${t})$를 두 조건에 대입한다. $x+2y$는 $${s}+2\\times ${t}=${s + 2 * t}$이고 $2x+y$는 $2\\times ${s}+${t}=${2 * s + t}$이다. $${c}$와 같은 값은 ${swapFirst ? "첫째 식을 고친 경우" : "둘째 식을 고친 경우"}에서만 나오므로 이 경우가 맞다.`,
        "주어진 해를 두 후보 중 하나에 대입해 그 후보가 가능한지 올바르게 판단했다.",
        "주어진 순서쌍을 고치기 전 두 식에 직접 대입하여 그대로 둘 식을 찾을 수 있다.",
        "두 경우 모두 해가 무수히 많다는 정보만으로 하나를 골랐다.",
      ),
      mark(
        `고치기 전 둘째 식의 양변을 $${k}$로 나누면 $x+2y=${c}$이다. 첫째 식 $2x+y=${c}$에서 이 식을 빼면 $x-y=0$이므로 $x=y$이다. 첫째 식에 대입하면 $3y=${c}$에서 $y=${ratio(c, 3)}$이고 $x=${ratio(c, 3)}$이다.`,
        "고치기 전 식 두 개에서 $x=y$를 얻었거나 한 좌표를 올바르게 구했다.",
        "고치기 전 두 식을 더해 좌표의 합을 구한 뒤 그 합과 한 식을 연립하여 풀어도 된다.",
        "문자의 자리를 고친 뒤의 연립방정식을 다시 풀었다.",
      ),
      `구한 값을 넣으면 고치기 전 두 식에서 계수를 맞춘 좌변 $2x+y$와 $x+2y$가 모두 $3y=${c}$가 된다. 소거로 좌표가 하나씩 정해졌고 두 식을 모두 만족하므로 이 순서쌍이 유일한 해이다.`,
      answer,
    ),
  };
}

export const swappedEquationLabels = written({
  id: "reasoning-m2-medium-special-system-swapped-equation-labels",
  grade: "중2",
  section: special,
  difficulty: "심화중",
  directSelectionOnly: true,
  prerequisites: ["m2-03-02-c3", "m2-03-02-c6"],
  title: "두 문자 자리가 바뀐 식을 한 해로 가려내기",
  insight:
    "두 교정 모두 두 방정식을 같게 만들 수 있으므로 실제로 주어진 해가 어느 교정을 지지하는지 확인한다.",
  cases: range(0, 7).flatMap((i) => [
    make(3 + (i % 4), 11 + i, 2 + (i % 3), true),
    make(3 + (i % 4), 11 + i, 2 + (i % 3), false),
  ]),
  inspect(content) {
    const values = [...content.matchAll(/-?\d+/g)].map(([n]) => Number(n));
    const [, c, k, , , s, t] = values;
    requireCondition(
      k >= 3 &&
        k <= 6 &&
        c >= 11 &&
        c <= 18 &&
        s > 0 &&
        t > 0 &&
        reasoningJosa(prompt(k, c, s, t)) === content,
    );
    // The untouched row must still accept the witness. Check the original
    // intersection on a thirds grid, since adding the rows gives 3(x+y)=2c.
    const untouched = only(
      [2 * s + t === c, k * s + 2 * k * t === k * c].flatMap((holds, i) =>
        holds ? [i] : [],
      ),
    );
    const n = only(
      range(0, 2 * c).filter(
        (x) =>
          2 * x + (2 * c - x) === 3 * c &&
          k * x + 2 * k * (2 * c - x) === 3 * k * c,
      ),
    );
    return {
      answer: answerFor(untouched === 1, n),
      methods: [
        [`x+2y=${c}`, `2x+y=${c}`],
        [
          `${s + 2 * t}`,
          `${2 * s + t}`,
          untouched === 1 ? "첫째 식을 고친 경우" : "둘째 식을 고친 경우",
        ],
        ["x-y=0", `3y=${c}`, `x=${ratio(n, 3)}`],
      ],
    };
  },
});
