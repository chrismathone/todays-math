import { list, mark, read } from "../m1Medium/shared";
import type { ReasoningCase, ReasoningFamily } from "../types";
import { leafFigure, pairedRows, readLeafColumns, stemRows } from "./leafData";

const tex = String.raw;
const headers = ["가 줄기", "가 잎", "나 줄기", "나 잎"];
const prompt =
  /그림은 가 모둠과 나 모둠 학생들이 종이비행기를 날린 거리를 나타낸 줄기와 잎 그림이다\. 잎 하나는 한 학생의 기록이다\. 가 모둠에서는 \$2\\mid4\$가 \$24\$ cm를 뜻한다\. 나 모둠에서는 \$2\\mid4\$가 \$24\$ cm를 뜻하는 방식과 \$240\$ cm를 뜻하는 방식 중 하나를 썼다\. 두 모둠 모두에서 나온 서로 다른 거리 값은 두 개이다\. 나 모둠에서 \$(\d+)\\mid(\d)\$에 해당하는 거리와 두 모둠에 공통인 거리 값을 구하고, 두 거리 중 어느 하나를 날린 학생은 모둠별로 모두 몇 명인지 설명하시오\./u;
const stemLeaf = (value: number) =>
  tex`$${Math.floor(value / 10)}\mid${value % 10}$`;

function conclusion(
  queried: number,
  scale: number,
  shared: number[],
  leftCount: number,
  rightCount: number,
) {
  return tex`나 모둠에서 ${stemLeaf(queried)}에 해당하는 거리는 $${queried * scale}$ cm이다. 공통인 거리는 ${list(shared)} cm이고, 이 거리 중 하나를 날린 학생은 가 모둠 $${leftCount}$명, 나 모둠 $${rightCount}$명이다.`;
}

function make(
  stem: number,
  digits: readonly number[],
  scale: number,
): ReasoningCase {
  const [x, y, z, w] = digits.map(
    (digit, i) => 10 * (stem + (i >= 2 ? 1 : 0)) + digit,
  );
  const otherScale = scale === 1 ? 10 : 1;
  const left = [
    scale * x,
    scale * x,
    scale * z,
    otherScale * y,
    otherScale * (w + 1),
  ];
  const rightCodes = [x, x, y, z, z, w];
  const shared = [scale * x, scale * z];
  const queried = scale === 1 ? x : y;
  const result = conclusion(queried, scale, shared, 3, 4);
  const interpretation = tex`가 모둠의 방식으로는 줄기에 $10$을 곱하고 잎을 더한다. 그림의 기록을 그대로 읽으면 가 모둠의 거리는 ${list([...left].sort((a, b) => a - b))} cm이다. 나 모둠의 $2\mid4$가 $24$ cm라면 같은 방식으로 읽는다. $240$ cm라면 줄기와 잎으로 읽은 수 전체에 $10$을 곱한다.`;
  const atUnit = scale === 1 ? shared : [y];
  const atTen = scale === 10 ? shared : [10 * y];
  const comparison = tex`나 모둠을 $24$ cm 방식으로 읽으면 공통인 거리 값은 ${list(atUnit)} cm이다. $240$ cm 방식으로 읽으면 공통인 거리 값은 ${list(atTen)} cm이다.`;
  const choice = tex`같은 거리가 여러 번 나와도 거리 값의 종류는 하나이다. 서로 다른 값 두 개가 공통으로 나오는 것은 $${24 * scale}$ cm 방식뿐이다. 따라서 물어본 나 모둠의 거리는 $${queried}\times${scale}=${queried * scale}$ cm이다.`;
  const people = tex`거리 값의 종류를 셀 때는 같은 값을 한 번만 세지만 학생 수를 셀 때는 반복된 잎도 각각 한 명이다. 가 모둠에서 $${shared[0]}$ cm를 날린 학생은 두 명, $${shared[1]}$ cm를 날린 학생은 한 명이다. 나 모둠에서는 두 기록에 잎이 두 개씩 있으므로 각각 두 명이다.`;
  return {
    parameters: { stem, digits: [...digits], scale },
    branch:
      scale === 1 ? "일의 자리까지 나타낸 방식" : "십의 자리까지 나타낸 방식",
    content: tex`그림은 가 모둠과 나 모둠 학생들이 종이비행기를 날린 거리를 나타낸 줄기와 잎 그림이다. 잎 하나는 한 학생의 기록이다. 가 모둠에서는 $2\mid4$가 $24$ cm를 뜻한다. 나 모둠에서는 $2\mid4$가 $24$ cm를 뜻하는 방식과 $240$ cm를 뜻하는 방식 중 하나를 썼다. 두 모둠 모두에서 나온 서로 다른 거리 값은 두 개이다. 나 모둠에서 ${stemLeaf(queried)}에 해당하는 거리와 두 모둠에 공통인 거리 값을 구하고, 두 거리 중 어느 하나를 날린 학생은 모둠별로 모두 몇 명인지 설명하시오.`,
    figureSpec: leafFigure(
      headers,
      pairedRows(stemRows(left), stemRows(rightCodes)),
    ),
    answer: result,
    steps: [interpretation, comparison, choice, people, result],
    methods: [
      mark(
        interpretation,
        "가 모둠의 줄기와 잎을 바르게 합쳐 실제 거리를 읽었다.",
        "각 나 모둠 기록을 두 방식에 따라 한 값씩 해석하여 가 모둠과 같은 단위로 맞췄다.",
        "나 모둠을 큰 단위로 읽을 때 줄기에만 십을 곱하고 잎의 자리는 그대로 두었다.",
      ),
      mark(
        comparison + " " + choice,
        "두 방식 중 하나에서 공통인 거리의 종류와 값을 올바르게 찾았다.",
        "가 모둠의 거리마다 나 모둠에서 그 거리의 잎이 생기는지 두 방식으로 거꾸로 확인했다.",
        "공통인 거리가 같은 값으로 두 번 나오면 서로 다른 두 거리라고 셌다.",
      ),
      mark(
        people,
        "공통으로 나온 거리에서 모둠 하나의 학생 수를 정확히 셌다.",
        "공통 거리마다 모둠별로 잎의 개수를 표시하고, 그 수를 모둠별로 더했다.",
        "공통인 거리 값이 두 종류라는 이유로 모둠마다 두 명으로 셌다.",
      ),
    ],
  };
}

function solvePrinted(task: string, figure?: Record<string, unknown>) {
  const [stem, leaf] = read(task, undefined, prompt).map(Number);
  const queried = 10 * stem + leaf;
  const [left, right] = readLeafColumns(figure, headers);
  if (!right.includes(queried)) throw Error("물어본 잎이 그림에 없습니다.");
  const candidates = [1, 10]
    .map((scale) => {
      const shared = [
        ...new Set(left.filter((value) => right.includes(value / scale))),
      ];
      return {
        queried,
        scale,
        shared,
        leftCount: left.filter((value) => shared.includes(value)).length,
        rightCount: right.filter((value) => shared.includes(value * scale))
          .length,
      };
    })
    .filter(({ shared }) => shared.length === 2);
  if (candidates.length !== 1)
    throw Error("나 모둠의 기록 방식을 하나로 정할 수 없습니다.");
  return candidates[0];
}

export const leafKeyOverlap: ReasoningFamily = {
  id: "reasoning-m1-phase2-leaf-key-overlap",
  grade: "중1",
  section: "줄기와 잎 그림",
  difficulty: "심화하",
  directSelectionOnly: true,
  title: "공통인 거리 값으로 줄기와 잎 그림의 단위 복원",
  insight:
    "같은 줄기와 잎을 두 자리값으로 해석하여 공통 거리의 종류를 비교하고, 방식을 정한 뒤 반복된 잎으로 인원수를 센다.",
  cases: [2, 3, 4, 5, 6].flatMap((stem) =>
    [1, 10].flatMap((scale) =>
      [
        [1, 4, 2, 7],
        [2, 6, 3, 8],
      ].map((digits) => make(stem, digits, scale)),
    ),
  ),
  solve(task, figure) {
    const { queried, scale, shared, leftCount, rightCount } = solvePrinted(
      task,
      figure,
    );
    return conclusion(queried, scale, shared, leftCount, rightCount);
  },
  methodEvidence(task, figure) {
    const { scale, shared } = solvePrinted(task, figure);
    return [
      ["줄기에 $10$을 곱하고 잎을 더한다", "$10$을 곱한다"],
      [list(shared), "$" + 24 * scale + "$ cm 방식뿐"],
      ["반복된 잎도 각각 한 명", "한 명", "각각 두 명"],
    ];
  },
};
