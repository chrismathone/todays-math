import { mark, read, requireCondition, written } from "../foundations/shared";
import { proof, response } from "../lessons/shared";

function answerFor(roots: readonly number[]) {
  return `가능한 실수는 $${roots.join(", ")}$이다.`;
}

function make(
  shift: number,
  subtract: number,
  add: number,
  secondRoot: number,
) {
  const center = subtract - add;
  const final = secondRoot ** 2;
  const low = center - secondRoot;
  const high = center + secondRoot;
  const outer = Math.sqrt(high);
  const inner = Math.sqrt(low);
  const roots = [shift - outer];
  if (low === 0) roots.push(shift);
  if (low > 0) roots.push(shift - inner, shift + inner);
  roots.push(shift + outer);
  const answer = answerFor(roots);
  return {
    parameters: { shift, subtract, add, final },
    branch:
      low < 0
        ? "음수 제외"
        : low === 0
          ? "영에서 한 해"
          : "두 양수에서 각각 두 해",
    content: `어떤 실수에서 $${shift}$만큼 뺀 수를 제곱하고 그 결과에서 $${subtract}$만큼 빼면 중간값이 된다. 중간값에 $${add}$만큼 더한 수를 제곱하면 $${final}$이다. 처음 실수로 가능한 값을 모두 구하고, 중간값의 두 후보가 각각 가능한지 설명하시오.`,
    ...response(
      answer,
      "마지막 제곱부터 거꾸로 풀어서 중간값의 후보를 구한 뒤, 각 후보로 이어지는 처음 실수를 찾는다.",
      mark(
        `중간값을 $y$라 하면 $(y+${add})^2=${final}$이다. 제곱근을 이용하면 $y+${add}=\\pm${secondRoot}$이므로 $y=${-secondRoot - add}$ 또는 $y=${secondRoot - add}$이다.`,
        "중간값의 제곱 방정식을 바르게 세웠으나 제곱근의 한 부호만 사용했다.",
        `$(y+${add})^2-${final}$을 제곱의 차로 인수분해해 두 후보를 구해도 된다.`,
        "마지막 제곱의 제곱근을 양수 한 개만 취했다.",
      ),
      mark(
        `처음 실수를 $x$라 하면 $(x-${shift})^2=y+${subtract}$이다. 작은 중간값으로는 $(x-${shift})^2=${low}$가 된다. ${low < 0 ? "실수의 제곱은 음수가 될 수 없으므로 이 중간값을 만드는 실수는 없다." : low === 0 ? `제곱이 영이 되려면 제곱한 수가 영이어야 하므로 $x=${shift}$ 하나가 나온다.` : `제곱근의 두 부호를 취하면 $x=${shift}\\pm${inner}$이므로 $x=${shift - inner}$ 또는 $x=${shift + inner}$이다.`}`,
        "작은 중간값을 대입한 제곱식을 얻었으나 우변의 값에 따라 가능한 해를 모두 확인하지 못했다.",
        "작은 중간값을 처음 식에 대입하여 이항한 뒤 인수분해할 수 있는지 확인해도 된다.",
        "마지막 조건을 만족하는 중간값이면 처음 제곱에서도 반드시 실수가 나온다고 판단했다.",
      ),
      mark(
        `큰 중간값으로는 $(x-${shift})^2=${high}$가 된다. 따라서 $x=${shift}\\pm${outer}$이므로 $x=${shift - outer}$ 또는 $x=${shift + outer}$이다. 두 단계에서 같은 수를 양변에 더하거나 빼고 가능한 제곱근을 모두 취했으므로 얻은 값은 원래 두 단계를 만족하며 다른 값은 없다.`,
        "큰 중간값을 대입한 제곱식을 얻었으나 양쪽 제곱근에서 나온 처음 실수를 모두 구하지 못했다.",
        "큰 중간값을 넣은 식의 우변을 좌변으로 옮긴 뒤 제곱의 차를 인수분해해도 된다.",
        "중간값의 후보를 처음 실수의 후보로 그대로 적었다.",
      ),
      answer,
    ),
  };
}

export const twoStageSquares = written({
  id: "reasoning-m3-medium-quadratic-two-stage-squares",
  grade: "중3",
  section: "이차방정식의 풀이",
  difficulty: "심화중",
  directSelectionOnly: true,
  prerequisites: ["m3-01-01-c5"],
  title: "두 제곱 단계를 거꾸로 풀어 처음 값 찾기",
  insight:
    "마지막 제곱의 양쪽 제곱근에서 중간값을 복원한다. 첫 제곱의 우변은 중간값에 따라 달라지므로 음수, 영, 양수일 때 가능한 처음 값을 구별한다.",
  cases: [
    [3, 2, 3, 5],
    [6, 4, 3, 8],
    [2, 11, 3, 8],
    [7, 19, 1, 18],
    [4, 9, 4, 4],
    [5, 18, 5, 12],
    [8, 12, 2, 6],
    [2, 22, 5, 8],
  ].map(([shift, subtract, add, secondRoot]) =>
    make(shift, subtract, add, secondRoot),
  ),
  inspect(content) {
    const [shift, subtract, add, final] = read(
      content,
      /^어떤 실수에서 \$(\d+)\$만큼 뺀 수를 제곱하고 그 결과에서 \$(\d+)\$만큼 빼면 중간값이 된다\. 중간값에 \$(\d+)\$만큼 더한 수를 제곱하면 \$(\d+)\$이다\. 처음 실수로 가능한 값을 모두 구하고, 중간값의 두 후보가 각각 가능한지 설명하시오\.$/,
    ).map(Number);
    const bound = shift + subtract + add + final;
    requireCondition(bound <= 400);
    const squareRoot = Math.sqrt(final);
    requireCondition(final > 0 && Number.isInteger(squareRoot));
    const squares = [-squareRoot, squareRoot].map((n) => n - add + subtract);
    requireCondition(
      squares.every((n) => n < 0 || Number.isInteger(Math.sqrt(n))),
    );
    const roots = Array.from(
      { length: 2 * bound + 1 },
      (_, i) => i - bound,
    ).filter((x) => {
      const firstOutput = (x - shift) ** 2 - subtract;
      return (firstOutput + add) ** 2 === final;
    });
    requireCondition(roots.length > 0);
    return proof(
      answerFor(roots),
      `$(y+${add})^2=${final}$`,
      `$(x-${shift})^2=${squares[0]}$`,
      `$(x-${shift})^2=${squares[1]}$`,
    );
  },
});
