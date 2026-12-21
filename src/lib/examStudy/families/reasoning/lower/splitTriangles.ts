import type { ReasoningCase } from "../types";

type Split = readonly [
  atB: number,
  atC: number,
  target: "ㄱ" | "ㄹ" | "largest",
];

// ㄱ is the original vertex; ㄹ is strictly between ㄴ and ㄷ. No orientation,
// lengths, drawn proportions or unmarked equality of angles is assumed.
const clues: readonly Split[] = [
  [44, 46, "ㄹ"],
  [34, 68, "ㄱ"],
  [48, 42, "largest"],
  [32, 64, "ㄱ"],
  [38, 52, "ㄹ"],
  [56, 28, "ㄱ"],
  [56, 34, "largest"],
  [26, 52, "ㄱ"],
  [26, 76, "largest"],
  [48, 24, "ㄹ"],
  [62, 28, "ㄹ"],
  [22, 44, "ㄹ"],
  [68, 28, "largest"],
  [36, 18, "ㄱ"],
  [18, 72, "ㄹ"],
  [32, 16, "ㄱ"],
];

function casesAtD(angle: number) {
  return [angle, 180 - angle - angle, (180 - angle) / 2];
}

function explainAngles(point: "B" | "C", value: number, atD: number[]) {
  const name = point === "B" ? "각 $\\mathrm{BDA}$" : "각 $\\mathrm{ADC}$";
  return `삼각형 $\\mathrm{A${point}D}$에서 ${value}도인 각이 밑각인 경우를 살펴봅니다. ${name}이 다른 밑각이면 ${value}도이고, 꼭지각이면 $180-${value}-${value}=${atD[1]}$도입니다. 이번에는 ${value}도인 각이 꼭지각인 경우를 살펴봅니다. 나머지 두 각의 합은 180도에서 ${value}도를 뺀 ${180 - value}도입니다. 두 밑각이 같으므로 ${name}은 그 절반인 ${atD[2]}도입니다.`;
}

function triangleCase([atB, atC, target]: Split): ReasoningCase {
  const left = casesAtD(atB),
    right = casesAtD(atC);
  const matches = left.filter((value) => right.includes(180 - value));
  if (matches.length !== 1)
    throw new Error("점 $\\mathrm{D}$에서 만나는 두 각을 확인하세요.");
  const d1 = matches[0]!,
    d2 = 180 - d1;
  const a1 = 180 - atB - d1,
    a2 = 180 - atC - d2;
  const topic =
    target === "largest"
      ? "두 작은 삼각형에서 가장 큰 각을 하나씩 골랐습니다. 고른 두 각"
      : target === "ㄱ"
        ? "각 $\\mathrm{BAD}$와 각 $\\mathrm{DAC}$"
        : "각 $\\mathrm{BDA}$와 각 $\\mathrm{ADC}$";
  const request =
    target === "largest"
      ? "각 삼각형에서 가장 큰 각"
      : `점 $\\mathrm{${target === "ㄱ" ? "A" : "D"}}$에서의 두 각`;
  const first =
    target === "largest" ? Math.max(atB, d1, a1) : target === "ㄱ" ? a1 : d1;
  const second =
    target === "largest" ? Math.max(atC, d2, a2) : target === "ㄱ" ? a2 : d2;
  const difference = Math.abs(first - second);
  const branch =
    d1 === a1 || d2 === a2
      ? "given-apex"
      : d1 === atB || d2 === atC
        ? "one-base"
        : "two-apices";
  const answer = `${difference}도`;
  const rejected = left.filter((d) => d !== d1).map((d) => 180 - d);
  const sameLeft = d1 === a1 ? d1 : atB;
  const sameRight = d2 === a2 ? d2 : atC;
  const compared =
    target === "largest"
      ? `삼각형 $\\mathrm{ABD}$의 ${atB}도, ${d1}도, ${a1}도 중 가장 큰 각은 ${first}도입니다. 삼각형 $\\mathrm{ACD}$의 ${atC}도, ${d2}도, ${a2}도 중 가장 큰 각은 ${second}도입니다.`
      : `구하려는 두 각은 점 $\\mathrm{${target === "ㄱ" ? "A" : "D"}}$에서 만나는 ${first}도와 ${second}도입니다.`;
  return {
    parameters: { atB, atC, target },
    branch,
    content:
      "삼각형 $\\mathrm{ABC}$의 변인 선분 $\\overline{\\mathrm{BC}}$ 위에서 두 끝점 사이에 점 $\\mathrm{D}$를 찍었습니다. 선분 $\\overline{\\mathrm{AD}}$로 나눈 두 삼각형 $\\mathrm{ABD}$, $\\mathrm{ACD}$는 모두 이등변삼각형입니다.\n\n" +
      `각 $\\mathrm{ABD}$의 크기는 ${atB}도이고 각 $\\mathrm{ACD}$의 크기는 ${atC}도입니다. ${topic}의 크기는 몇 도 차이가 나는지 그 까닭과 함께 쓰세요.`,
    answer,
    steps: [
      "점 $\\mathrm{D}$는 점 $\\mathrm{B}$와 점 $\\mathrm{C}$ 사이에 있습니다. 따라서 각 $\\mathrm{BDA}$와 각 $\\mathrm{ADC}$를 합하면 일직선이 되어 180도입니다. 두 삼각형에서 이 두 각의 크기로 가능한 값을 찾고, 합이 180도가 되는지 확인합니다.",
      "삼각형의 세 각의 합은 180도입니다. 이등변삼각형에서 길이가 같은 두 변이 만나는 곳의 각은 꼭지각이고 나머지 두 각은 크기가 같은 밑각입니다. 어느 변의 길이가 같은지는 모르므로 주어진 각이 밑각일 때와 꼭지각일 때를 모두 살펴야 합니다.",
      explainAngles("B", atB, left),
      explainAngles("C", atC, right),
      `각 $\\mathrm{BDA}$의 후보 ${left.join("도, ")}도를 180도에서 하나씩 빼면 각 $\\mathrm{ADC}$은 차례로 ${left.map((d) => 180 - d).join("도, ")}도여야 합니다. 그런데 ${rejected[0]}도와 ${rejected[1]}도는 각 $\\mathrm{ADC}$의 후보 ${right.join("도, ")}도에 없습니다. 그러므로 맞는 짝은 ${d1}도와 ${d2}도뿐입니다.`,
      `두 삼각형에서 남은 각의 크기도 구합니다. 각 $\\mathrm{BAD}$은 $180-${atB}-${d1}=${a1}$도이고, 각 $\\mathrm{DAC}$은 $180-${atC}-${d2}=${a2}$도입니다.`,
      `확인해 보면 삼각형 $\\mathrm{ABD}$에는 ${sameLeft}도인 각이 두 개, 삼각형 $\\mathrm{ACD}$에는 ${sameRight}도인 각이 두 개 있어 두 삼각형 모두 이등변삼각형의 조건에 맞습니다. 점 $\\mathrm{D}$에서도 ${d1}도와 ${d2}도를 더하면 180도가 됩니다.`,
      `${compared} 큰 각 ${Math.max(first, second)}도에서 작은 각 ${Math.min(first, second)}도를 빼면 두 각의 차는 ${answer}입니다.`,
    ],
    methods: [
      {
        full: `두 밑각이 같음을 이용하고 꼭지각의 위치를 모두 살펴 각 $\\mathrm{BDA}$은 ${left.join("도, ")}도, 각 $\\mathrm{ADC}$은 ${right.join("도, ")}도가 가능함을 설명한다.`,
        partial: `한쪽 삼각형에서만 세 경우를 모두 찾거나 ${atB}도인 각을 밑각으로 본 두 경우만 구한다.`,
        alternative: `두 삼각형에서 길이가 같은 변 두 개를 각각 고르고, 마주 보는 두 각을 같게 놓아 점 $\\mathrm{A}$에서의 가능한 각을 구한다.`,
        error: `${atB}도와 ${atC}도가 모두 꼭지각이라고 처음부터 단정한다.`,
      },
      {
        full: `직선 위의 두 각을 맞춰 ${d1}도와 ${d2}도만 남는 까닭을 밝히고 ${request}을 비교하여 크기가 각각 ${first}도와 ${second}도임을 보인다.`,
        partial: `점 $\\mathrm{D}$에서의 합이 180도임을 쓰거나 ${d1}도와 ${d2}도가 맞음을 확인하되 다른 짝을 제외하지 못한다.`,
        alternative: `큰 삼각형에서 각 $\\mathrm{BAC}$이 ${180 - atB - atC}도임을 이용하여 점 $\\mathrm{A}$의 두 각을 먼저 정하고 ${request}의 차를 구한다.`,
        error:
          target === "largest"
            ? `세 각을 모두 비교하지 않고 주어진 ${atB}도와 ${atC}도가 각각 가장 크다고 본다.`
            : target === "ㄱ"
              ? `점 $\\mathrm{A}$에서 생긴 두 각 대신 점 $\\mathrm{D}$에서 만나는 ${d1}도와 ${d2}도의 차를 구한다.`
              : `점 $\\mathrm{D}$에서 만나는 두 각 대신 처음 주어진 ${atB}도와 ${atC}도의 차를 구한다.`,
      },
    ],
  };
}

export const splitTriangleCases = clues.map(triangleCase);
