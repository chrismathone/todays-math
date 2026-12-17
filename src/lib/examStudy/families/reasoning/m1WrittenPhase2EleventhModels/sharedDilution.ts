import { mark, read } from "../m1Medium/shared";
import type { ReasoningCase, ReasoningFamily } from "../types";

const prompt =
  /가 그릇에는 농도 \$(\d+)\\%\$인 소금물 \$(\d+)\\,\\mathrm\{g\}\$이, 나 그릇에는 농도 \$(\d+)\\%\$인 소금물 \$(\d+)\\,\\mathrm\{g\}\$이 들어 있다\. 두 그릇에 넣을 물 \$(\d+)\\,\\mathrm\{g\}\$을 남김없이 나누어 넣고 각각 잘 저었더니 두 그릇의 농도가 같아졌다\. 소금물을 옮기거나 덜어 내지는 않았다\. 각 그릇에 넣은 물의 양과 같아진 농도를 구하고, 물의 전체 양과 농도 조건을 모두 확인하시오\./u;
const answer = (a: number, b: number, rate: number) =>
  `가에 $${a}\\,\\mathrm{g}$, 나에 $${b}\\,\\mathrm{g}$의 물을 넣었고, 두 농도는 모두 $${rate}\\%$이다.`;

function make(
  rateA: number,
  massA: number,
  rateB: number,
  massB: number,
  rate: number,
): ReasoningCase {
  const saltA = (rateA * massA) / 100;
  const saltB = (rateB * massB) / 100;
  const finalA = (saltA * 100) / rate;
  const finalB = (saltB * 100) / rate;
  const a = finalA - massA;
  const b = finalB - massB;
  const water = a + b;
  const salt = `가의 소금은 $${massA}\\times\\frac{${rateA}}{100}=${saltA}$그램, 나의 소금은 $${massB}\\times\\frac{${rateB}}{100}=${saltB}$그램이다. 물을 넣어도 두 그릇에 있던 소금의 양은 각각 그대로이다.`;
  const masses = `가에 넣은 물을 $x\\,\\mathrm{g}$이라 하면, 물을 남김없이 나누었으므로 나에는 $(${water}-x)\\,\\mathrm{g}$을 넣는다. 넣은 뒤 소금물의 양은 가가 $(${massA}+x)\\,\\mathrm{g}$, 나가 $(${massB + water}-x)\\,\\mathrm{g}$이다.`;
  const equation = `두 농도가 같으므로 두 그릇에서 소금의 양을 소금물의 양으로 나눈 값이 같다. 따라서 $\\frac{${saltA}}{${massA}+x}=\\frac{${saltB}}{${massB + water}-x}$이다. 두 소금물의 양은 모두 양수이므로 양변에 두 분모를 곱할 수 있다. 그 결과 $${saltA}(${massB + water}-x)=${saltB}(${massA}+x)$이고, 정리하면 $${saltA + saltB}x=${(saltA + saltB) * a}$이므로 $x=${a}$이다.`;
  const check = `나에 넣은 물은 $${water}-${a}=${b}$그램이다. 두 양은 모두 양수이고 합은 $${a}+${b}=${water}$그램이다. 물을 넣은 뒤 농도는 가가 $\\frac{${saltA}}{${finalA}}\\times100\\%= ${rate}\\%$, 나가 $\\frac{${saltB}}{${finalB}}\\times100\\%= ${rate}\\%$로 같다.`;
  return {
    parameters: { rateA, massA, rateB, massB, water },
    branch: a > b ? "가에 더 많은 물을 넣음" : "나에 더 많은 물을 넣음",
    content: `가 그릇에는 농도 $${rateA}\\%$인 소금물 $${massA}\\,\\mathrm{g}$이, 나 그릇에는 농도 $${rateB}\\%$인 소금물 $${massB}\\,\\mathrm{g}$이 들어 있다. 두 그릇에 넣을 물 $${water}\\,\\mathrm{g}$을 남김없이 나누어 넣고 각각 잘 저었더니 두 그릇의 농도가 같아졌다. 소금물을 옮기거나 덜어 내지는 않았다. 각 그릇에 넣은 물의 양과 같아진 농도를 구하고, 물의 전체 양과 농도 조건을 모두 확인하시오.`,
    answer: answer(a, b, rate),
    steps: [salt, masses, equation, check, answer(a, b, rate)],
    methods: [
      mark(
        salt + " " + masses,
        "두 그릇의 소금 양 또는 두 그릇에 넣을 물의 양을 바르게 나타냈다.",
        "물의 전체 양에서 한쪽에 넣는 양을 빼고 각 그릇에 남는 소금 양을 따로 구했다.",
        "물의 양이 늘어난 비율만큼 소금의 양도 늘린다.",
      ),
      mark(
        equation,
        "두 그릇의 소금 양을 최종 소금물 양으로 나눈 값이 같다는 식을 세웠다.",
        "최종 농도가 같으므로 두 소금물 양의 비가 두 소금 양의 비와 같음을 이용했다.",
        "처음 농도가 높은 쪽의 농도에서 낮은 쪽의 농도를 뺐다.",
      ),
      mark(
        check,
        "물의 양의 합 또는 두 최종 농도를 올바르게 검산했다.",
        "두 소금물의 총량에 공통 농도를 적용해 두 소금의 양의 합과 맞는지도 확인했다.",
        "두 농도의 단순 평균으로 최종 농도를 검산했다.",
      ),
    ],
  };
}

function solvePrinted(content: string, figure?: Record<string, unknown>) {
  const [rateA, massA, rateB, massB, water] = read(content, figure, prompt).map(
    Number,
  );
  const saltA = (rateA * massA) / 100;
  const saltB = (rateB * massB) / 100;
  const total = massA + massB + water;
  // At equal concentrations, a share of the salt is the same share of the solution.
  const finalA = (total * saltA) / (saltA + saltB);
  const a = finalA - massA;
  const b = water - a;
  const rate = (100 * (saltA + saltB)) / total;
  if (
    rateA >= 100 ||
    rateB >= 100 ||
    Math.min(saltA, saltB, a, b) <= 0 ||
    ![saltA, saltB, a, b, rate].every(Number.isSafeInteger)
  )
    throw Error("각 그릇에 넣는 물의 양과 농도를 확인해야 합니다.");
  return { saltA, saltB, massA, massB, water, a, b, rate };
}

export const sharedDilution: ReasoningFamily = {
  id: "reasoning-m1-phase2-shared-dilution",
  grade: "중1",
  section: "일차방정식의 활용(도형, 농도, 일)",
  difficulty: "심화하",
  directSelectionOnly: true,
  prerequisites: ["m1-03-07-c3", "m1-03-06-c2"],
  title: "정해진 물을 두 그릇에 나누어 농도 일치시키기",
  insight:
    "전체 물의 양으로 두 그릇에 넣는 양의 합을 정하고, 보존된 소금으로 각각의 농도를 식으로 나타내어 같게 놓는다.",
  cases: [
    make(12, 300, 10, 200, 5),
    make(9, 200, 15, 300, 6),
    make(20, 150, 12, 250, 6),
    make(10, 300, 12, 400, 6),
    make(15, 200, 8, 300, 6),
    make(18, 200, 16, 150, 6),
    make(8, 300, 15, 200, 6),
    make(9, 400, 12, 300, 6),
  ],
  solve(content, figure) {
    const { a, b, rate } = solvePrinted(content, figure);
    return answer(a, b, rate);
  },
  methodEvidence(content, figure) {
    const { saltA, saltB, massA, massB, water, a, b, rate } = solvePrinted(
      content,
      figure,
    );
    return [
      [`=${saltA}$그램`, `=${saltB}$그램`, `(${water}-x)\\,\\mathrm{g}`],
      [
        `\\frac{${saltA}}{${massA}+x}=\\frac{${saltB}}{${massB + water}-x}`,
        `x=${a}`,
      ],
      [
        `${a}+${b}=${water}`,
        `\\frac{${saltA}}{${massA + a}}\\times100\\%= ${rate}\\%`,
        `\\frac{${saltB}}{${massB + b}}\\times100\\%= ${rate}\\%`,
      ],
    ];
  },
};
