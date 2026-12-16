import { expression, readExpression } from "../m1Depth/linear";
import { mark, read } from "../m1Medium/shared";
import type { ReasoningCase, ReasoningFamily } from "../types";

const prompt =
  /긴 변의 길이가 \$([^$]+)\$, 짧은 변의 길이가 \$([^$]+)\$인 같은 직사각형 두 장을 내부가 서로 겹치지 않게 붙인다\. \$x\$는 자연수이고 길이의 단위는 같다\. 가에서는 짧은 변끼리 끝에서 끝까지 맞붙인다\. 나에서는 긴 변끼리 맞붙이되 붙이는 두 변에는 각각 길이가 \$([^$]+)\$인 부분이 맞닿지 않고 남는다\. 가와 나의 바깥 둘레를 각각 식으로 나타내고, 어느 쪽이 얼마나 더 긴지 또는 두 둘레가 같은지 설명하시오\./u;

function conclusion(a: string, b: string, difference: number) {
  const comparison =
    difference === 0
      ? "두 둘레가 같다"
      : `${difference > 0 ? "가" : "나"}가 $${Math.abs(difference)}$만큼 더 길다`;
  return `가의 둘레는 $${a}$, 나의 둘레는 $${b}$, ${comparison}.`;
}

function fromPage(content: string, figure?: Record<string, unknown>) {
  const [long, short, free] = read(content, figure, prompt).map(readExpression);
  function perimeters(x: number) {
    const [l, s, f] = [long, short, free].map(([a, b]) => a * x + b);
    // Count exposed sides directly. The second arrangement includes all four
    // short sides and the two exposed pieces of the joining sides.
    return [4 * l + 2 * s, 2 * l + 4 * s + 2 * f];
  }
  const base = perimeters(0);
  const next = perimeters(1);
  const slopes = next.map((n, i) => n - base[i]);
  if (slopes[0] !== slopes[1])
    throw new Error("둘레의 계수를 확인해야 합니다.");
  return {
    a: expression([slopes[0], base[0]]),
    b: expression([slopes[1], base[1]]),
    difference: base[0] - base[1],
    join: expression([long[0] - free[0], long[1] - free[1]]),
  };
}

function make(k: number, l: number, s: number, f: number): ReasoningCase {
  const long = expression([k + 1, l]);
  const short = expression([k, s]);
  const free = expression([1, f]);
  const join = expression([k, l - f]);
  const sum = expression([8 * k + 4, 4 * (l + s)]);
  const a = expression([6 * k + 4, 4 * l + 2 * s]);
  const b = expression([6 * k + 4, 2 * l + 4 * s + 2 * f]);
  const difference = 2 * (l - f - s);
  const answer = conclusion(a, b, difference);
  const boundary =
    "두 변이 맞닿은 부분은 두 장의 둘레에 한 번씩 들어 있지만 붙인 뒤에는 바깥 둘레에 들어 있지 않다.";
  const comparison = `가에서 나의 바깥 둘레를 빼면 같은 문자항이 없어져 $(${a})-(${b})=${difference}$이다.`;
  const aLine = `가에서는 두 장에서 각각 짧은 변 하나씩이 안쪽에 놓인다. 따라서 가의 바깥 둘레는 $(${sum})-2(${short})=${a}$이다.`;
  const bLine = `나에서 맞닿는 부분의 길이는 $(${long})-(${free})=${join}$이다. 각 장에서 그 길이만큼 안쪽에 놓이므로 나의 바깥 둘레는 $(${sum})-2(${join})=${b}$이다.`;
  return {
    parameters: { k, l, s, f },
    branch:
      difference > 0
        ? "가가 더 김"
        : difference < 0
          ? "나가 더 김"
          : "둘레가 같음",
    content: `긴 변의 길이가 $${long}$, 짧은 변의 길이가 $${short}$인 같은 직사각형 두 장을 내부가 서로 겹치지 않게 붙인다. $x$는 자연수이고 길이의 단위는 같다. 가에서는 짧은 변끼리 끝에서 끝까지 맞붙인다. 나에서는 긴 변끼리 맞붙이되 붙이는 두 변에는 각각 길이가 $${free}$인 부분이 맞닿지 않고 남는다. 가와 나의 바깥 둘레를 각각 식으로 나타내고, 어느 쪽이 얼마나 더 긴지 또는 두 둘레가 같은지 설명하시오.`,
    answer,
    steps: [
      `각 장에 긴 변과 짧은 변이 두 개씩 있으므로 두 장을 따로 놓았을 때 둘레의 합은 $4(${long})+4(${short})=${sum}$이다.`,
      boundary,
      aLine,
      bLine,
      `${comparison} 따라서 ${answer}`,
    ],
    methods: [
      mark(
        `두 장의 둘레 합 $${sum}$을 구했다. ${boundary}`,
        "두 장의 둘레 합이나 맞닿는 길이를 두 번 빼는 이유를 바르게 밝혔다.",
        "배치마다 밖에 드러나는 변만 직접 세었다.",
        "두 장의 둘레 합에서 맞닿은 길이를 한 번만 뺐다.",
      ),
      mark(
        `${aLine} ${bLine}`,
        "가 또는 나의 바깥 둘레를 하나만 정확히 구했다.",
        "나에서 긴 변의 맞닿지 않은 부분 두 개와 나머지 바깥 변을 더했다.",
        "나에서 맞닿지 않은 부분을 맞닿은 부분으로 바꾸어 빼었다.",
      ),
      mark(
        `${comparison} ${answer}`,
        "두 둘레 식의 문자항이 같다는 사실을 확인했다.",
        "두 배치의 둘레 합은 같으므로 맞닿는 길이 차의 두 배를 비교했다.",
        "특정한 자연수만 대입하고 모든 경우에 같은 비교가 성립한다고 단정했다.",
      ),
    ],
  };
}

export const joinedEdges: ReasoningFamily = {
  id: "reasoning-m1-phase2-joined-edges",
  grade: "중1",
  section: "일차식의 뜻Ⅱ",
  difficulty: "심화하",
  directSelectionOnly: true,
  prerequisites: ["m1-03-01-c3", "m1-03-02-c2"],
  title: "붙이는 변에 따라 달라지는 바깥 둘레",
  insight:
    "두 장의 둘레 합에서 각 배치의 맞닿는 부분을 두 번씩 빼고, 둘레의 차에서 문자항이 사라지는 이유를 설명한다.",
  cases: [
    make(2, 7, 3, 2),
    make(2, 7, 5, 4),
    make(2, 7, 4, 3),
    make(3, 8, 2, 3),
    make(3, 8, 6, 5),
    make(3, 8, 6, 2),
    make(4, 9, 5, 3),
    make(4, 9, 8, 4),
  ],
  solve(content, figure) {
    const { a, b, difference } = fromPage(content, figure);
    return conclusion(a, b, difference);
  },
  methodEvidence(content, figure) {
    const { a, b, difference, join } = fromPage(content, figure);
    return [
      ["바깥 둘레에 들어 있지 않다"],
      [`=${a}$`, `=${b}$`, `=${join}$`],
      [`-(${b})=${difference}$`],
    ];
  },
};
