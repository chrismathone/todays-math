import { list, mark, read } from "../m1Medium/shared";
import type { ReasoningCase, ReasoningFamily } from "../types";

const stem =
  /^정수 \$a\$, \$b\$가 들어 있는 방정식 \$ax\+b=2x\+(\d+)\$(?:이|가) 있다\. \$x=(\d+)\$일 때 좌변에서 우변을 뺀 값은 \$(-?\d+)\$, \$x=(\d+)\$일 때 같은 방법으로 구한 값은 \$(-?\d+)\$이다\. \$a\$, \$b\$를 복원하고 \$1\$ 이상 \$(\d+)\$ 이하인 자연수 중 방정식의 해가 되는 값을 모두 구하시오\. 풀이를 쓰시오\.$/u;

function answerText(a: number, b: number, roots: number[], upper: number) {
  const solutions =
    roots.length === upper
      ? `$1$ 이상 $${upper}$ 이하인 자연수가 모두 해이다.`
      : roots.length
        ? `주어진 범위에서 해는 ${list(roots)}이다.`
        : "주어진 범위에 해가 없다.";
  return `$a=${a}$, $b=${b}$이고, ${solutions}`;
}

function residual(x: number, gap: number, c: number) {
  return `$${x}(a-2)+b-${c}=${gap}$`;
}

function coefficients(a: number, b: number) {
  return `$a=${a}$, $b=${b}$`;
}

function simplified(a: number, b: number, c: number) {
  return `$(${a - 2})x=${c - b}$`;
}

function make([c, p, q, first, last, upper]: number[]): ReasoningCase {
  const slope = (last - first) / (q - p);
  const a = slope + 2;
  const b = first + c - p * slope;
  const root = (c - b) / slope;
  const roots =
    slope === 0 && c === b
      ? Array.from({ length: upper }, (_, i) => i + 1)
      : Number.isInteger(root) && root >= 1 && root <= upper
        ? [root]
        : [];
  const readings = `좌변에서 우변을 뺀 식은 $(a-2)x+b-${c}$이다. 두 기록을 이 식에 넣으면 ${residual(p, first, c)}와 ${residual(q, last, c)}를 얻는다.`;
  const recovered = `둘째 등식에서 첫째 등식을 빼면 $${q - p}(a-2)=${last - first}$이므로 $a=${a}$이다. 이 값을 첫째 등식에 대입하여 $b=${b}$를 얻는다. 따라서 ${coefficients(a, b)}이다.`;
  const rootValue = Number.isInteger(root)
    ? root
    : `\\frac{${(c - b) * Math.sign(slope)}}{${Math.abs(slope)}}`;
  const reason =
    slope === 0
      ? c === b
        ? "좌변과 우변이 늘 같으므로 범위 안의 모든 자연수가 해이다."
        : "좌변은 항상 영이고 우변은 영이 아니므로 해가 없다."
      : `이 식의 해는 $x=${rootValue}$이고, ${roots.length ? "주어진 범위의 자연수이다." : "주어진 범위의 자연수가 아니다."}`;
  const check = `복원한 방정식을 정리하면 ${simplified(a, b, c)}이다. ${reason}`;
  const answer = answerText(a, b, roots, upper);
  return {
    parameters: { c, p, q, first, last, upper },
    branch:
      roots.length === upper
        ? "모두 해"
        : roots.length
          ? "해 하나"
          : slope === 0
            ? "영인 계수"
            : "범위를 만족하지 않는 해",
    content: `정수 $a$, $b$가 들어 있는 방정식 $ax+b=2x+${c}$가 있다. $x=${p}$일 때 좌변에서 우변을 뺀 값은 $${first}$, $x=${q}$일 때 같은 방법으로 구한 값은 $${last}$이다. $a$, $b$를 복원하고 $1$ 이상 $${upper}$ 이하인 자연수 중 방정식의 해가 되는 값을 모두 구하시오. 풀이를 쓰시오.`,
    answer,
    steps: [
      readings,
      recovered,
      `복원한 방정식을 정리하면 ${simplified(a, b, c)}이다.`,
      reason,
      answer,
    ],
    methods: [
      mark(
        readings,
        "기록 하나를 좌변에서 우변을 빼어 얻는 등식으로 바르게 나타냈다.",
        "각 기록의 차이를 해당 값에서의 좌변과 우변 사이의 부호 있는 차로 옮겼다.",
        "두 기록의 수를 각각 방정식의 해로 사용했다.",
      ),
      mark(
        recovered,
        "두 등식에서 상수항을 없애 계수 하나를 구했다.",
        "두 입력의 차에 대한 기록의 변화로 계수를 구하고 한 기록에서 상수를 구했다.",
        "기록의 차를 입력의 차로 나누지 않고 계수를 정했다.",
      ),
      mark(
        check,
        "복원한 두 계수로 방정식을 정리했다.",
        "복원한 식의 양변이 범위 안 각 자연수에서 같은지 조사했다.",
        "계수가 영인 경우에도 그 계수로 나누었다.",
      ),
    ],
  };
}

function fromPage(content: string, figure?: Record<string, unknown>) {
  const [c, p, first, q, last, upper] = read(content, figure, stem).map(Number);
  const bound = 2 + Math.abs(last - first);
  for (let a = -bound; a <= bound; a++) {
    const b = 2 * p + c + first - a * p;
    if (a * q + b - (2 * q + c) !== last) continue;
    const roots = Array.from({ length: upper }, (_, i) => i + 1).filter(
      (x) => a * x + b === 2 * x + c,
    );
    return { c, p, q, first, last, upper, a, b, roots };
  }
  throw Error("두 기록을 만족하는 정수 계수가 없습니다.");
}

export const residualReadings: ReasoningFamily = {
  id: "reasoning-m1-phase2-equation-residual-readings",
  grade: "중1",
  section: "일차방정식의 활용(해의 응용)",
  difficulty: "심화하",
  directSelectionOnly: true,
  prerequisites: ["m1-03-06-c3", "m1-03-06-c5"],
  title: "대입 결과의 차이 두 개로 방정식 복원",
  insight:
    "입력값의 차에 대한 양변 차이의 변화를 이용해 숨은 계수를 복원한다. 정리한 식의 계수가 영인 경우도 주어진 범위에서 해를 판단한다.",
  cases: [
    [12, 2, 6, -6, 6, 8],
    [10, 1, 5, 8, 0, 7],
    [8, 2, 5, -5, 1, 7],
    [11, 2, 5, -12, -6, 7],
    [7, 1, 4, 3, 9, 7],
    [9, 2, 5, 4, 4, 8],
    [13, 2, 7, 0, 0, 6],
    [14, 3, 7, -8, 8, 5],
  ].map(make),
  solve(content, figure) {
    const { a, b, roots, upper } = fromPage(content, figure);
    return answerText(a, b, roots, upper);
  },
  methodEvidence(content, figure) {
    const { c, p, q, first, last, a, b } = fromPage(content, figure);
    return [
      [residual(p, first, c), residual(q, last, c)],
      [coefficients(a, b)],
      [simplified(a, b, c)],
    ];
  },
};
