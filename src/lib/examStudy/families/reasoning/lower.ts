import { mathJosa, n } from "@/lib/elementary/format";
import type { MethodMark, ReasoningCase, ReasoningFamily } from "./types";
import { bagCases } from "./lower/bags";
import { crossedCases } from "./lower/crossed";
import { partialProductCases } from "./lower/partialProducts";
import { endingCases } from "./lower/endings";
import { recordingCases } from "./lower/recordings";
import { balanceCases } from "./lower/balances";
import { splitTriangleCases } from "./lower/splitTriangles";
import { shapeRowCases } from "./lower/shapeRows";
import {
  solveRecording,
  solveBalance,
  solveSplitTriangle,
  solveShapeRows,
} from "./lower/measureSolvers";
import {
  solveBags,
  solveCrossed,
  solveEndings,
  solvePartialProducts,
} from "./lower/printed";

// Keep number lists, a leading zero in a suffix, and existing equations intact.
// Apply the elementary math/particle convention to every printed field.
function print(text: string) {
  return mathJosa(
    text.replace(/\$[^$\n]+\$|\(\d+, \d+\)|\d+/g, (part) =>
      part.startsWith("$") ? part : n(part),
    ),
  );
}

function method(mark: MethodMark): MethodMark {
  return {
    full: print(mark.full),
    partial: print(mark.partial),
    alternative: print(mark.alternative),
    error: print(mark.error),
  };
}

function typeset(item: ReasoningCase): ReasoningCase {
  const [first, second, ...rest] = item.methods;
  return {
    ...item,
    content: print(item.content),
    answer: print(item.answer),
    steps: item.steps.map(print),
    methods: [method(first), method(second), ...rest.map(method)],
  };
}

const division = "2-2-3 나머지가 있는 (몇십몇)÷(몇)";
const multiplication = "1-3-2 (세 자리 수)×(두 자리 수)의 계산";

export const lowerFamilies: readonly ReasoningFamily[] = [
  {
    id: "reasoning-g3-spare-beads",
    grade: "초3",
    section: division,
    title: "색깔별로 채운 구슬 봉지",
    difficulty: "심화중",
    insight:
      "두 나머지의 차가 같은 봉지 크기가 여럿이다. 남은 구슬의 합과 각 봉지의 크기를 비교해야 처음의 두 몫이 정해진다.",
    cases: bagCases.map(typeset),
    solve: solveBags,
  },
  {
    id: "reasoning-g3-crossed-remainders",
    grade: "초3",
    section: division,
    title: "몫과 나머지가 뒤바뀐 두 카드",
    difficulty: "심화상",
    insight:
      "한쪽의 몫이 다른 쪽의 나머지이므로 두 몫의 범위를 서로 정해 준다. 그 범위와 두 수의 관계를 함께 만족하는 모든 짝을 찾아야 한다.",
    cases: crossedCases.map(typeset),
    solve: solveCrossed,
  },
  {
    id: "reasoning-g4-partial-products",
    grade: "초4",
    section: multiplication,
    title: "두 카드로 만든 곱셈식 되찾기",
    difficulty: "심화중",
    insight:
      "두 카드의 숫자를 각각 곱한 결과의 합이나 차만으로는 세 자리 수가 정해지지 않는다. 두 카드의 자리를 바꿔 가며 받아올림이 있는 십의 자리를 비교해야 한다.",
    cases: partialProductCases.map(typeset),
    solve: solvePartialProducts,
  },
  {
    id: "reasoning-g4-product-endings",
    grade: "초4",
    section: multiplication,
    title: "곱의 끝 두 자리가 정해진 카드 놀이",
    difficulty: "심화상",
    insight:
      "곱의 끝 두 자리가 같은 배치가 여러 가지다. 남은 카드 중 무엇을 백의 자리에 놓고 어느 쪽에 붙일지까지 비교해야 한다.",
    cases: endingCases.map(typeset),
    solve: solveEndings,
  },
  {
    id: "reasoning-g3-overlapping-recordings",
    grade: "초3",
    section: "1-5-6 시간의 뺄셈",
    title: "두 녹음에 함께 담긴 곡",
    difficulty: "심화중",
    insight:
      "길이를 아는 곡을 어느 자리에 놓아도 두 녹음과 맞는다. 세 곡의 길이를 비교해 겹쳐 녹음된 시간을 가려내야 한다.",
    cases: recordingCases.map(typeset),
    solve: solveRecording,
  },
  {
    id: "reasoning-g3-balance-exchange",
    grade: "초3",
    section: "2-5-6 무게의 합과 차",
    title: "양팔저울에서 맞바꾼 두 돌",
    difficulty: "심화상",
    insight:
      "한쪽에 늘어난 만큼 다른 쪽에서 줄어든다. 무게 차가 맞는 짝 중에서도 남은 네 돌을 나누어 실제로 저울을 맞출 수 있는 짝만 남겨야 한다.",
    cases: balanceCases.map(typeset),
    solve: solveBalance,
  },
  {
    id: "reasoning-g4-split-triangles",
    grade: "초4",
    geometryPoints: "ABCD",
    section: "2-2-2 이등변삼각형의 성질",
    title: "한 선분으로 나눈 두 이등변삼각형",
    difficulty: "심화중",
    insight:
      "주어진 각은 밑각일 수도 꼭지각일 수도 있다. 양쪽에서 찾은 각을 짝지어 한 직선 위에서 만날 수 있는지 확인해야 한다.",
    cases: splitTriangleCases.map(typeset),
    solve: solveSplitTriangle,
  },
  {
    id: "reasoning-g4-shape-neighbours",
    grade: "초4",
    section: "1-6-2 도형의 배열에서 규칙 찾기",
    title: "○와 △로 만든 줄의 처음 모습",
    difficulty: "심화상",
    insight:
      "한 쌍 안과 두 쌍 사이에서 나타나는 규칙이 다르다. 이웃한 모양이 같은 곳의 수로 바꾼 횟수를 가려내고 처음의 묶음을 모두 복원한다.",
    cases: shapeRowCases.map(typeset),
    solve: solveShapeRows,
  },
];
