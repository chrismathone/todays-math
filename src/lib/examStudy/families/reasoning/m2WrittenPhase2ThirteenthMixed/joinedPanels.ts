import { angle, point, roman, segment } from "../challenge/notation";
import { mark } from "../m2Functions/common";
import type { ReasoningCase, ReasoningFamily } from "../types";

const tex = String.raw;
const [A, B, C, D] = Array.from("ABCD", point);
const [ab, ac, ad, bc, bd] = ["AB", "AC", "AD", "BC", "BD"].map(segment);
const [cab, abc, acb] = ["CAB", "ABC", "ACB"].map(angle);
const degree = (n: number) => tex`${n}^{\circ}`;

function prompt(a: number, c: number) {
  return tex`합동인 두 삼각형 종이 조각에서 같은 길이의 변 하나씩을 포개어 붙인다. 첫 조각은 삼각형 $${roman("ABC")}$이고, 붙이는 변은 $${ab}$이다. $${cab}=${degree(a)}$, $${acb}=${degree(c)}$이다. 두 번째 조각의 나머지 꼭짓점을 ${D}라 하고, ${C}와 ${D}는 붙인 변의 서로 반대쪽에 둔다. (가)는 붙이는 변의 양 끝에 각각 같은 크기의 각이 오게 포갠 경우이다. (나)는 (가)에서 두 번째 조각의 붙이는 변 양 끝을 서로 바꾸어 포갠 경우이다. 두 경우의 사각형 $${roman("ACBD")}$에 대하여 직사각형, 마름모, 정사각형 중 해당하는 이름을 모두 쓰고 그 이유를 설명하시오. 해당하는 이름이 없으면 없다고 쓰시오.`;
}

const angleFact = (b: number) => tex`$${abc}=${degree(b)}$`;
const flippedSides = tex`$${ac}=${bd}$, $${bc}=${ad}$`;
const sameEndSides = tex`$${ac}=${ad}$, $${bc}=${bd}$`;
const both = "직사각형, 마름모, 정사각형";
const neither = "";

function classification(a: number, b: number, c: number) {
  if (a === b && c === 90) return { aligned: both, flipped: both };
  if (a === b) return { aligned: "마름모", flipped: "마름모" };
  return { aligned: neither, flipped: c === 90 ? "직사각형" : neither };
}
const answerFor = (aligned: string, flipped: string) =>
  [aligned, flipped]
    .map(
      (names, i) =>
        `${i === 0 ? "(가)" : "(나)"}에 해당하는 이름은 ${names ? `${names}이다.` : "없다."}`,
    )
    .join(" ");

function readPanels(content: string, figure?: Record<string, unknown>) {
  const [a, c] = [...content.matchAll(/=(\d+)\^\{\\circ\}\$/gu)].map(([, n]) =>
    Number(n),
  );
  const b = 180 - a - c;
  if (
    figure ||
    !(a > 0 && a < 90 && b > 0 && b < 90 && c > 0) ||
    content !== prompt(a, c)
  ) {
    throw Error("두 조각을 붙이는 방식과 삼각형의 각을 확인해야 합니다.");
  }
  // Both configurations have free-vertex angles c. In the aligned
  // case the other angles are 2a and 2b. In the flipped case they
  // are both a+b. Equal base angles are equivalent to four equal sides.
  const equalSides = a === b;
  const alignedRight = 2 * a === 90 && 2 * b === 90 && c === 90;
  const flippedRight = a + b === 90 && c === 90;
  const name = (right: boolean) =>
    right && equalSides
      ? both
      : right
        ? "직사각형"
        : equalSides
          ? "마름모"
          : neither;
  return { b, answer: answerFor(name(alignedRight), name(flippedRight)) };
}

function makeCase(a: number, c: number): ReasoningCase {
  const b = 180 - a - c;
  const { aligned, flipped } = classification(a, b, c);
  const answer = answerFor(aligned, flipped);
  const sideProof =
    a === b
      ? tex`두 밑각이 같아 $${ac}=${bc}$이다. 어느 경우에도 두 번째 삼각형의 나머지 두 변은 첫 삼각형의 두 변과 같은 길이이므로 네 변의 길이가 모두 같다.`
      : tex`두 밑각이 달라 $${ac}\ne${bc}$이다. 붙이는 방법을 바꾸어도 네 변의 길이를 모두 같게 할 수 없다.`;
  const rightProof =
    c === 90
      ? tex`(나)의 네 각은 모두 직각이다. (가)는 $2\cdot ${a}^\circ$와 $2\cdot ${b}^\circ$가 모두 직각일 때만 직사각형이다.`
      : tex`두 경우 모두 점 ${C}에서의 각이 직각이 아니므로 직사각형이 아니다.`;
  return {
    parameters: { a, c },
    branch:
      a === b
        ? c === 90
          ? "두 경우 모두 정사각형"
          : "두 경우 모두 마름모"
        : c === 90
          ? "뒤집은 경우만 직사각형"
          : "두 경우 모두 해당 없음",
    content: prompt(a, c),
    answer,
    steps: [
      tex`삼각형의 내각의 합에서 $180^\circ-${a}^\circ-${c}^\circ=${b}^\circ$이므로 ${angleFact(b)}이다.`,
      tex`(가)는 같은 각이 같은 끝에 놓이므로 ${sameEndSides}이다. (나)는 붙이는 변의 대응하는 끝을 반대로 놓았으므로 ${flippedSides}이다.`,
      sideProof,
      tex`두 경우 모두 점 ${C}, ${D}의 각은 $${degree(c)}$이다. (가)에서 점 ${A}, ${B}의 각은 각각 $${degree(2 * a)}$, $${degree(2 * b)}$이다. (나)에서는 점 ${A}, ${B}의 각이 각각 두 밑각의 합 $${degree(a + b)}$이다. ${rightProof}`,
      tex`네 변의 길이가 모두 같으면 마름모이고, 네 각이 모두 직각이면 직사각형이다. 두 조건을 모두 만족하는 경우에는 정사각형이기도 하다. ${answer}`,
    ],
    methods: [
      mark(
        tex`${angleFact(b)}을 구하고 (나)의 대응변에서 ${flippedSides}을 이끌어냈다.`,
        "세 번째 각을 구했거나 (나)에서 대응이 바뀌는 두 꼭짓점을 바르게 찾았다.",
        "삼각형 둘을 합동 순서대로 적고 사각형의 변이 서로 어떻게 대응하는지 읽었다.",
        "끝을 바꾸어 포개도 두 조각에서 각 끝의 대응이 같다고 보았다.",
      ),
      mark(
        tex`${sideProof} ${rightProof}`,
        "네 변의 길이가 같은지 또는 네 각이 모두 직각인지 한 조건을 설명했다.",
        "뒤집은 사각형의 두 대각선이 서로를 이등분함을 확인하고 한 꼭짓점의 각으로 직사각형을 판정했다.",
        "두 삼각형이 합동이면 조각 배치와 무관하게 네 변이 같다고 보았다.",
      ),
      mark(
        tex`직사각형과 마름모의 조건이 모두 성립할 때 정사각형임을 적용했다. ${answer}`,
        "두 경우 중 한 경우에서 해당하는 이름을 모두 찾았다.",
        "네 변과 네 각에 관한 조건을 각각 확인하고 성립하는 정의를 모두 적용했다.",
        "정사각형이라고 판단한 경우 직사각형과 마름모를 포함하지 않았다.",
      ),
    ],
  };
}

export const joinedPanels: ReasoningFamily = {
  id: "reasoning-m2-phase2-joined-congruent-panels",
  grade: "중2",
  section: "직사각형, 마름모, 정사각형",
  difficulty: "심화하",
  directSelectionOnly: true,
  prerequisites: ["m1-05-07-c4", "m2-05-01-c7", "m2-05-01-c9"],
  geometryPoints: "ABCD",
  title: "합동인 두 삼각형을 붙이는 방향과 사각형의 종류",
  insight:
    "두 삼각형의 대응을 유지하거나 바꾸었을 때 합쳐지는 각을 비교한다. 변의 길이가 모두 같은 조건과 직각 조건이 각각 어떻게 남는지 따진다.",
  cases: [
    [45, 90],
    [40, 100],
    [30, 90],
    [32, 82],
    [38, 104],
    [37, 90],
    [55, 70],
    [55, 90],
    [51, 76],
    [63, 90],
    [61, 84],
    [43, 90],
  ].map(([a, c]) => makeCase(a, c)),
  solve(content, figure) {
    return readPanels(content, figure).answer;
  },
  methodEvidence(content, figure) {
    const { b, answer } = readPanels(content, figure);
    return [[angleFact(b), flippedSides], ["직사각형"], [answer]];
  },
};
