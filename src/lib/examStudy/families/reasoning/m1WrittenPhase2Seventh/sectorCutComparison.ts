import { mark, read } from "../m1Medium/shared";
import type { ReasoningCase, ReasoningFamily } from "../types";

const tex = String.raw;
const prompt =
  /반지름의 길이가 \$(\d+)\\,\\mathrm\{cm\}\$, 중심각의 크기가 \$(\d+)\^\\circ\$인 부채꼴을 넓이의 비가 \$1:3\$인 두 조각으로 나눈다\. 가 방법은 중심에서 바깥쪽 호까지 선분 하나로 자른다\. 나 방법은 중심이 같고 두 반지름에 양 끝이 놓인 호 하나로 잘라 중심을 포함한 조각을 더 작게 만든다\. 나 방법에서 자르는 호가 속한 원의 반지름의 길이를 구하시오\. 두 방법에서 두 조각의 둘레의 합은 각각 자르기 전보다 얼마나 길어지는지 구하고, 어느 방법에서 덜 길어지는지 이유를 설명하시오\. 단, \$3<\\pi<4\$이다\./u;

function answer(
  inner: number,
  lineExtra: number,
  arcExtra: number,
  winner: string,
) {
  return tex`나 방법의 반지름의 길이는 $${inner}\,\mathrm{cm}$이고, 둘레의 합이 늘어나는 길이는 가 방법에서 $${lineExtra}\,\mathrm{cm}$, 나 방법에서 $${arcExtra}\pi\,\mathrm{cm}$이다. ${winner} 방법에서 덜 길어진다.`;
}

function make(radius: number, angle: number): ReasoningCase {
  const inner = radius / 2;
  const lineExtra = 2 * radius;
  const arcExtra = (radius * angle) / 180;
  const lineWins = angle >= 120;
  const winner = lineWins ? "가" : "나";
  const quarter = tex`넓이가 작은 조각은 전체 넓이의 $\frac{1}{1+3}=\frac14$이다. 가 방법에서는 반지름의 길이가 그대로이므로 중심각이 $${angle}^\circ$의 $\frac14$인 부채꼴이 작은 조각이다. 나 방법에서는 자르는 호 안쪽의 부채꼴이 원래 부채꼴과 중심각이 같다.`;
  const scaledRadius = tex`중심각이 같을 때 넓이에 곱하는 비율은 같으므로, 넓이의 비는 각 반지름으로 그린 원의 넓이의 비와 같다. 반지름의 길이를 절반으로 하면 원의 넓이가 $\frac14$이 되고, 반지름의 길이가 커질수록 같은 중심각의 부채꼴 넓이도 커진다. 따라서 안쪽이 작은 조각일 때 반지름의 길이는 $${radius}\div 2=${inner}$이다.`;
  const boundary = tex`두 방법 모두 원래 바깥쪽 둘레는 두 조각에 나뉘어 한 번씩 남고, 자르는 선은 두 조각의 둘레에 각각 한 번 들어간다. 가 방법에서 자른 선분의 길이는 반지름의 길이인 $${radius}\,\mathrm{cm}$이므로 늘어나는 길이는 $2\times ${radius}=${lineExtra}\,\mathrm{cm}$이다.`;
  const arc = tex`나 방법에서 자른 호의 길이는 반지름의 길이가 $${inner}\,\mathrm{cm}$인 원의 둘레에 $\frac{${angle}}{360}$을 곱한 값이다. 그 두 배가 늘어나므로 $2\times 2\pi\times ${inner}\times\frac{${angle}}{360}=${arcExtra}\pi\,\mathrm{cm}$가 더해진다.`;
  const compare = lineWins
    ? tex`$${arcExtra}\pi>3\times ${arcExtra}=${3 * arcExtra}\ge ${lineExtra}$이므로 가 방법의 증가량이 더 작다.`
    : tex`$${arcExtra}\pi<4\times ${arcExtra}=${4 * arcExtra}\le ${lineExtra}$이므로 나 방법의 증가량이 더 작다.`;
  return {
    parameters: { radius, angle },
    branch: lineWins
      ? "반지름을 따라 잘랐을 때가 짧음"
      : "호를 따라 잘랐을 때가 짧음",
    content: tex`반지름의 길이가 $${radius}\,\mathrm{cm}$, 중심각의 크기가 $${angle}^\circ$인 부채꼴을 넓이의 비가 $1:3$인 두 조각으로 나눈다. 가 방법은 중심에서 바깥쪽 호까지 선분 하나로 자른다. 나 방법은 중심이 같고 두 반지름에 양 끝이 놓인 호 하나로 잘라 중심을 포함한 조각을 더 작게 만든다. 나 방법에서 자르는 호가 속한 원의 반지름의 길이를 구하시오. 두 방법에서 두 조각의 둘레의 합은 각각 자르기 전보다 얼마나 길어지는지 구하고, 어느 방법에서 덜 길어지는지 이유를 설명하시오. 단, $3<\pi<4$이다.`,
    answer: answer(inner, lineExtra, arcExtra, winner),
    steps: [
      quarter,
      scaledRadius,
      boundary,
      arc,
      compare,
      answer(inner, lineExtra, arcExtra, winner),
    ],
    methods: [
      mark(
        quarter + " " + scaledRadius,
        "중심을 포함한 조각이 전체 넓이의 사분의 일임을 밝혔다.",
        "같은 중심각의 부채꼴 넓이 식에 반지름의 절반을 넣어 넓이가 사분의 일이 되는지 확인했다.",
        "넓이가 사분의 일이므로 반지름의 길이도 사분의 일이라고 보았다.",
      ),
      mark(
        boundary + " " + arc,
        "잘린 경계가 두 조각의 둘레에 각각 들어감을 설명했거나 자르는 호의 길이를 구했다.",
        "가 방법과 나 방법 각각에서 두 조각의 둘레를 따로 더한 뒤 원래 둘레를 빼서 늘어난 길이를 구했다.",
        "자른 선의 길이를 두 조각의 둘레의 합에 한 번만 더했다.",
      ),
      mark(
        compare,
        "원주율의 범위를 두 증가량 중 호를 포함하는 길이에 적용했다.",
        "두 증가량을 모두 같은 양의 길이로 나누어 나온 비를 원주율의 범위로 비교했다.",
        "원주율을 정확히 삼으로 두고 두 증가량을 비교했다.",
      ),
    ],
  };
}

function solvePrinted(content: string, figure?: Record<string, unknown>) {
  const [radius, angle] = read(content, figure, prompt).map(Number);
  if (
    radius < 12 ||
    radius > 60 ||
    radius % 12 !== 0 ||
    ![60, 90, 120, 150].includes(angle)
  )
    throw Error("부채꼴의 반지름과 중심각을 확인해야 합니다.");
  // Test quarter-area as an equality of the two circle area coefficients.
  const inner = Array.from(
    { length: radius - 1 },
    (_, index) => index + 1,
  ).find((candidate) => 4 * candidate ** 2 === radius ** 2);
  if (!inner) throw Error("안쪽 경계의 반지름을 구할 수 없습니다.");
  // Subtract the original perimeter from the explicit combined perimeters.
  const outerArc = (2 * radius * angle) / 360;
  const originalLine = radius + radius;
  const combinedLine = radius + radius + radius + radius;
  const combinedArc = outerArc + (4 * inner * angle) / 360;
  return {
    inner,
    lineExtra: combinedLine - originalLine,
    arcExtra: combinedArc - outerArc,
    winner:
      combinedArc * Math.PI + originalLine < outerArc * Math.PI + combinedLine
        ? "나"
        : "가",
  };
}

export const sectorCutComparison: ReasoningFamily = {
  id: "reasoning-m1-phase2-sector-cut-comparison",
  grade: "중1",
  section: "부채꼴의 호의 길이와 넓이",
  difficulty: "심화하",
  directSelectionOnly: true,
  prerequisites: ["m1-06-04-c4", "m1-06-04-c7"],
  title: "같은 넓이의 비로 자르는 두 방법의 둘레 비교",
  insight:
    "같은 넓이 비를 중심각을 줄이는 방법과 반지름을 줄이는 방법에서 각각 해석하고, 둘레의 증가량은 새로 드러나는 두 경계로 비교한다.",
  cases: [12, 24, 36, 48, 60].flatMap((radius) =>
    [60, 90, 120, 150].map((angle) => make(radius, angle)),
  ),
  solve(content, figure) {
    const { inner, lineExtra, arcExtra, winner } = solvePrinted(
      content,
      figure,
    );
    return answer(inner, lineExtra, arcExtra, winner);
  },
  methodEvidence(content, figure) {
    const { inner, lineExtra, arcExtra, winner } = solvePrinted(
      content,
      figure,
    );
    return [
      [tex`\frac{1}{1+3}=\frac14`, tex`\div 2=${inner}`],
      [
        "각각 한 번",
        tex`=${lineExtra}\,\mathrm{cm}`,
        tex`=${arcExtra}\pi\,\mathrm{cm}`,
      ],
      [tex`${arcExtra}\pi`, tex`${winner} 방법의 증가량이 더 작다`],
    ];
  },
};
