import { mark, read, requireCondition } from "./foundations/shared";
import { range, response } from "./lessons/shared";
import {
  checkMovingConstantEdition,
  movingConstantEditions,
} from "./m3MovingConstantEditions";
import type { ReasoningFamily } from "./types";

const section = "이차방정식의 풀이";
const tex = String.raw;
const linearTerm = (coefficient: number) =>
  coefficient === 1 ? "x" : String(coefficient) + "x";

const rootsAnswer = (small: number, large: number) =>
  `해는 $x=${small}$ 또는 $x=${large}$이다.`;

function readSquare(content: string) {
  const [offset, target] = read(
    content,
    /^이차방정식 \$x\^2\+(\d+)=(\d+)\$에서 \$x\^2\$만 왼쪽에 남도록 정리하고, 제곱근의 뜻을 이용해 해가 있는지 설명하시오\. 해가 있으면 모두 구해 원래 식에 대입하여 확인하시오\.$/,
  ).map(Number);
  requireCondition(offset > 0 && target > 0 && offset !== target);
  const roots = range(-target, target).filter((x) => x * x + offset === target);
  requireCondition(target < offset || roots.length === 2);
  return { offset, target, difference: target - offset, roots };
}

const squareSign: ReasoningFamily = {
  id: "reasoning-m3-basic-quadratic-square-sign",
  grade: "중3",
  section,
  difficulty: "기본",
  directSelectionOnly: true,
  title: "제곱만 남겨 해의 부호와 존재를 판단하기",
  insight:
    "상수항을 빼서 제곱만 남기고 그 값의 부호를 읽는다. 양수이면 반대 부호인 두 제곱근을 찾고, 음수이면 해가 없다고 판단한다.",
  cases: range(2, 9).flatMap((index) =>
    [0, 1].flatMap((step) =>
      [true, false].map((hasRoots) => {
        const root = index + step;
        const offset = 2 * index + 3;
        const difference = hasRoots ? root * root : -root;
        const target = offset + difference;
        return {
          parameters: { offset, target },
          branch: hasRoots
            ? "제곱값이 양수라 두 해"
            : "제곱값이 음수라 해가 없음",
          content: tex`이차방정식 $x^2+${offset}=${target}$에서 $x^2$만 왼쪽에 남도록 정리하고, 제곱근의 뜻을 이용해 해가 있는지 설명하시오. 해가 있으면 모두 구해 원래 식에 대입하여 확인하시오.`,
          ...response(
            hasRoots ? rootsAnswer(-root, root) : "해가 없다.",
            tex`왼쪽에서 상수항을 없애려면 양변에서 $${offset}$을 뺀다. 그러면 $x^2=${target}-${offset}=${difference}$이다.`,
            tex`따라서 제곱해서 $${difference}$이 되는 실수를 모두 찾으면 된다.`,
            mark(
              hasRoots
                ? tex`제곱해서 $${difference}$이 되는 수는 양수 $${root}$와 그 반대인 음수 $-${root}$이다. $${root}^2=${difference}$이고 $(-${root})^2=${difference}$이므로 $x=-${root}$ 또는 $x=${root}$이다.`
                : tex`실수의 제곱은 그 실수가 양수이든 음수이든 음수가 될 수 없고, $0$의 제곱도 $0$이다. 따라서 $x^2=${difference}$를 만족하는 실수는 없다.`,
              hasRoots
                ? "상수항을 빼어 제곱만 남겼거나, 두 제곱근 중 한 값을 바르게 구했다."
                : "상수항을 빼어 제곱만 남겼거나, 해가 없다는 결론을 바르게 썼다.",
              "제곱값이 양수인 경우 제곱근을 두 부호로 한꺼번에 써도 된다.",
              "제곱값이 양수일 때 양의 제곱근만 해로 보거나, 음수의 제곱이 음수라고 생각했다.",
            ),
            mark(
              hasRoots
                ? tex`원래 식에 $x=-${root}$를 넣으면 왼쪽은 $(-${root})^2+${offset}=${difference}+${offset}=${target}$이다. $x=${root}$를 넣어도 왼쪽은 $${root}^2+${offset}=${difference}+${offset}=${target}$이다. 각각 오른쪽과 같으므로 두 값 모두 해이다.`
                : tex`원래 식에서도 $x^2$은 $0$ 이상이므로 왼쪽은 $${offset}$ 이상이다. 그런데 오른쪽의 값은 $${target}$이고 $${target}<${offset}$이므로 양변을 같게 할 수 없다.`,
              hasRoots
                ? "두 후보 중 한 값을 원래 식에 대입하여 등식이 성립함을 확인했다."
                : "원래 식의 왼쪽이 상수항보다 작을 수 없음을 확인했다.",
              "두 해의 제곱이 같다는 점을 이용해 원래 식에서 두 값의 검산을 한꺼번에 써도 된다.",
              "음의 해라고 해서 원래 식에 넣지 않아도 틀린 해라고 보았다.",
            ),
            hasRoots
              ? rootsAnswer(-root, root)
              : "따라서 주어진 이차방정식은 해가 없다.",
          ),
        };
      }),
    ),
  ),
  solve(content, figure) {
    requireCondition(figure === undefined);
    const { roots } = readSquare(content);
    return roots.length === 2 ? rootsAnswer(roots[0], roots[1]) : "해가 없다.";
  },
  methodEvidence(content) {
    const { offset, difference, target, roots } = readSquare(content);
    return roots.length === 2
      ? [
          [`x=${roots[0]}`, `x=${roots[1]}`],
          [`=${difference}+${offset}=${target}`],
        ]
      : [[`x^2=${difference}`], [`${target}<${offset}`]];
  },
};

const moveAnswer = (
  coefficient: number,
  target: number,
  small: number,
  large: number,
) =>
  tex`바르게 정리한 식은 $x^2+${linearTerm(coefficient)}-${target}=0$이다. ${rootsAnswer(small, large)}`;

function readMove(content: string) {
  const [linear, constant, reportedLinear, reportedConstant] = read(
    content,
    /^이차방정식 \$x\^2\+(\d*)x=(\d+)\$의 풀이 기록에 \$x\^2\+(\d*)x\+(\d+)=0\$이라고 쓰여 있다\. 옮긴 상수항의 부호를 바르게 고치고, 인수분해로 해를 모두 구하시오\. 구한 해를 원래 식에 대입하여 확인하시오\.$/,
  );
  const coefficient = Number(linear || "1");
  const target = Number(constant);
  requireCondition(
    coefficient > 0 &&
      target > 0 &&
      reportedLinear === linear &&
      Number(reportedConstant) === target,
  );
  const bound = target + coefficient;
  const roots = range(-bound, bound).filter(
    (x) => x * x + coefficient * x === target,
  );
  requireCondition(roots.length === 2);
  return { coefficient, target, roots };
}

const movingConstant: ReasoningFamily = {
  id: "reasoning-m3-basic-quadratic-moving-constant",
  grade: "중3",
  section,
  difficulty: "기본",
  directSelectionOnly: true,
  title: "옮긴 상수항의 부호를 고쳐 인수분해하기",
  insight:
    "양변에서 같은 상수를 빼어 오른쪽을 $0$으로 만들고 옮긴 항의 부호를 바로잡는다. 합과 곱이 맞는 두 수로 인수분해한 뒤 원래 식에 대입한다.",
  cases: [
    ...range(1, 8).flatMap((positiveRoot) =>
      range(1, 4).map((coefficient) => {
        const magnitude = positiveRoot + coefficient;
        const target = positiveRoot * magnitude;
        const factorized = `(x-${positiveRoot})(x+${magnitude})=0`;
        const answer = moveAnswer(
          coefficient,
          target,
          -magnitude,
          positiveRoot,
        );
        const verification = tex`원래 식에 $x=-${magnitude}$를 넣으면 왼쪽은 $(-${magnitude})^2+${coefficient}\times(-${magnitude})=${magnitude * magnitude}-${coefficient * magnitude}=${target}$이다. $x=${positiveRoot}$를 넣으면 왼쪽은 $${positiveRoot}^2+${coefficient}\times${positiveRoot}=${positiveRoot * positiveRoot}+${coefficient * positiveRoot}=${target}$이다. 두 경우 모두 오른쪽과 같다.`;
        return {
          parameters: { coefficient, target },
          branch: "상수항의 부호를 고친 뒤 인수분해",
          content: tex`이차방정식 $x^2+${linearTerm(coefficient)}=${target}$의 풀이 기록에 $x^2+${linearTerm(coefficient)}+${target}=0$이라고 쓰여 있다. 옮긴 상수항의 부호를 바르게 고치고, 인수분해로 해를 모두 구하시오. 구한 해를 원래 식에 대입하여 확인하시오.`,
          ...response(
            answer,
            "오른쪽을 $0$으로 만들어 인수분해하면 곱이 $0$이 되는 조건을 쓸 수 있다.",
            mark(
              tex`양변에서 $${target}$을 빼면 오른쪽은 $${target}-${target}=0$이다. 왼쪽에도 같은 수를 빼야 하므로 상수항은 $+${target}$에서 $-${target}$로 고쳐야 한다. 따라서 $x^2+${linearTerm(coefficient)}-${target}=0$이다.`,
              "양변에서 같은 수를 빼야 한다고 설명했거나 상수항의 부호를 바르게 고쳤다.",
              "오른쪽의 양의 상수항을 왼쪽으로 이항하면 음의 상수항이 된다고 설명해도 된다.",
              "오른쪽은 $0$으로 만들고 왼쪽에는 같은 수를 더한다고 했다.",
            ),
            tex`두 수 $-${positiveRoot}$와 $${magnitude}$의 합은 $-${positiveRoot}+${magnitude}=${coefficient}$이고 곱은 $(-${positiveRoot})\times${magnitude}=-${target}$이다.`,
            mark(
              tex`따라서 좌변을 인수분해하면 $${factorized}$이다. 두 인수의 곱이 $0$이므로 $x-${positiveRoot}=0$ 또는 $x+${magnitude}=0$이다. 여기에서 $x=-${magnitude}$ 또는 $x=${positiveRoot}$를 구한다. ${verification}`,
              "인수분해를 바르게 했거나, 해를 모두 찾았으나 원래 식에서의 대입 확인이 빠졌다.",
              "고친 식을 전개하여 인수의 곱과 같은지 확인해도 된다.",
              "두 인수가 동시에 $0$이어야 한다고 생각하거나, 인수에서 해를 읽을 때 부호를 바꾸지 않았다.",
            ),
            rootsAnswer(-magnitude, positiveRoot),
          ),
        };
      }),
    ),
    ...movingConstantEditions,
  ],
  solve(content, figure) {
    requireCondition(figure === undefined);
    const edition = checkMovingConstantEdition(content);
    if (edition) return edition.answer;
    const { coefficient, target, roots } = readMove(content);
    return moveAnswer(coefficient, target, roots[0], roots[1]);
  },
  methodEvidence(content) {
    const edition = checkMovingConstantEdition(content);
    if (edition) return edition.methods;
    const { coefficient, target, roots } = readMove(content);
    return [
      [`x^2+${linearTerm(coefficient)}-${target}=0`],
      [
        `(x-${roots[1]})(x+${-roots[0]})=0`,
        `$x=${roots[0]}$`,
        `$x=${roots[1]}$`,
      ],
    ];
  },
};

export const m3BasicQuadraticSolving = [squareSign, movingConstant];
