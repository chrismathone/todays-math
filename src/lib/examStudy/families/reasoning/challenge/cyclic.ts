import type { ReasoningCase } from "../types";

import { angle, point, roman, segment } from "./notation";

const [A, B, C, D, X] = ["A", "B", "C", "D", "X"].map(point);
const [BX, CX] = ["BX", "CX"].map(segment);
const [AXB, BAC, CAD, ABD, DBC, ACB, BXC] = [
  "AXB",
  "BAC",
  "CAD",
  "ABD",
  "DBC",
  "ACB",
  "BXC",
].map(angle);
const [ABX, triangleBXC, AB, BC, CD, DA] = [
  "ABX",
  "BXC",
  "AB",
  "BC",
  "CD",
  "DA",
].map(roman);

// ∠AXB, unsigned gaps at A and B, whether BX is shorter than CX.
const givens = [
  [73, 30, 17, true],
  [107, 35, 10, false],
  [76, 8, 20, true],
  [79, 43, 18, false],
  [85, 27, 32, true],
  [96, 29, 41, false],
  [86, 16, 24, true],
  [84, 31, 9, false],
  [91, 29, 24, true],
  [108, 23, 13, false],
  [71, 12, 31, true],
  [80, 19, 45, false],
  [75, 22, 9, true],
  [102, 15, 25, false],
  [95, 30, 11, true],
  [87, 38, 25, false],
  [74, 16, 30, true],
  [109, 23, 16, false],
] as const;

function build(
  axb: number,
  gapA: number,
  gapB: number,
  shorter: boolean,
): ReasoningCase {
  const sum = 180 - axb;
  // u = ∠BAC, v = ∠ABD. Cyclicity identifies the other two parts as x.
  const candidates = [gapA, -gapA]
    .flatMap((a) =>
      [gapB, -gapB].map((b) => {
        const x = (sum - a - b) / 2;
        return { x, u: x + a, v: x + b, acb: axb - x };
      }),
    )
    .sort((a, b) => a.x - b.x);
  const possible = candidates.filter(
    ({ x, u, v, acb }) =>
      Math.min(x, u, v, acb) > 0 && (shorter ? acb < x : acb > x),
  );
  if (
    sum <= gapA + gapB ||
    possible.length < 2 ||
    possible.length === candidates.length
  )
    throw new Error("선분의 대소로 구별할 수 있는 여러 배치가 필요합니다.");

  const comparison = shorter ? "짧다" : "길다";
  const range = shorter ? `$${axb / 2}<x<${axb}$` : `$0<x<${axb / 2}$`;
  const all = candidates.map(({ x }) => x).join(", ");
  const kept = possible.map(({ x }) => x).join(", ");
  const excluded = candidates
    .filter((c) => !possible.includes(c))
    .map(({ x, acb }) => {
      if (acb <= 0)
        return `$x=${x}$이면 $${ACB}=${acb}^\\circ$가 되어 삼각형이 생기지 않는다.`;
      if (acb === x) return `$x=${x}$이면 $${BX}=${CX}$가 된다.`;
      return `$x=${x}$이면 $${ACB}=${acb}^\\circ$로 $${BX}$가 오히려 더 ${shorter ? "길다" : "짧다"}.`;
    })
    .join(" ");
  const parts = possible.map(({ u, v }) => `(${u}°, ${v}°)`).join(", ");
  const doubles = candidates.map(({ x }) => 2 * x).join(", ");
  const readings = possible.map(({ acb }) => `${acb}°`).join(", ");
  const answer = possible
    .map(({ acb }) => acb)
    .sort((a, b) => a - b)
    .map((a) => `${a}°`)
    .join(", ");
  return {
    parameters: { axb, gapA, gapB, shorter },
    branch: `${shorter ? "shorter" : "longer"}-${possible.length}`,
    content:
      `시계 방향으로 ${A}, ${B}, ${C}, ${D}를 차례로 이은 볼록사각형의 두 대각선이 ${X}에서 만난다. ` +
      `$${AXB}=${axb}^\\circ$이고 $${BX}$가 $${CX}$보다 ${comparison}. $${BAC}$와 $${CAD}$는 $${gapA}^\\circ$만큼 차이 나고, $${ABD}$와 $${DBC}$는 $${gapB}^\\circ$만큼 차이 난다.\n\n` +
      `네 꼭짓점을 모두 지나는 원을 그릴 수 있다면 $${ACB}$는 몇 도가 될 수 있을까? 가능한 값을 모두 구하고 그 값들만 가능한 이유를 설명하시오.`,
    answer,
    steps: [
      `두 꼭짓점에서 잰 각의 차를 연결하기 위해 크기가 같은 두 각을 찾는다. ${A}와 ${B}가 직선 $${CD}$의 같은 쪽에 있으므로 네 점이 한 원 위에 있을 때 같은 호 $${CD}$를 보는 $${CAD}$와 $${DBC}$가 같다. 이 각을 $x^\\circ$라 한다.`,
      `$${BAC}=u^\\circ$, $${ABD}=v^\\circ$라 한다. ${X}가 두 대각선 위에 있으므로 이 두 각은 삼각형 $${ABX}$의 두 내각이다. 따라서 $u+v=180-${axb}=${sum}$이다.`,
      `어느 각이 더 큰지 모르므로 $u=x\\pm${gapA}$, $v=x\\pm${gapB}$이다. 두 식을 더해 두 수를 이항하면 $2x=${sum}\\pm${gapA}\\pm${gapB}$이다. 두 부호를 따로 고르는 네 경우에 $2x$의 값은 ${doubles}이므로 $x$의 후보는 ${all}이다.`,
      `${A}, ${X}, ${C}가 한 직선 위에 이 순서로 놓여 있어 $${BXC}$는 $${AXB}$와 합이 $180^\\circ$라서 $${sum}^\\circ$이다. 삼각형 $${triangleBXC}$에서 ${B}의 각은 $x^\\circ$이므로 $${ACB}=(180-${sum}-x)^\\circ=(${axb}-x)^\\circ$이다.`,
      `이 삼각형에서 $${BX}$와 $${CX}$의 맞은편 각은 각각 $${ACB}$와 $${DBC}$이다. 더 긴 변의 맞은편 각이 더 크므로 $${axb}-x${shorter ? "<" : ">"}x$이다. 두 각이 양수인 것도 반영하면 ${range}이다. ${excluded}`,
      `남은 $x$의 값은 ${kept}이다. 이항할 때 바뀐 두 부호를 원래대로 되돌려 $u$와 $v$를 구하면 $(${BAC}, ${ABD})$는 차례로 ${parts}이다. 각 쌍에서 $|u-x|=${gapA}$, $|v-x|=${gapB}$이고 $u+v=${sum}$이다.`,
      `한 바퀴를 $360^\\circ$로 보고 시계 방향의 네 호 $${AB}$, $${BC}$, $${CD}$, $${DA}$의 크기를 차례로 $2(${axb}-x)^\\circ$, $2u^\\circ$, $2x^\\circ$, $2v^\\circ$로 잡는다. 모두 양수이고 합은 $2(${axb}+${sum})^\\circ=360^\\circ$이므로 실제로 그릴 수 있다.`,
      `원주각의 크기는 그 각이 보는 호의 크기의 절반이므로 앞서 정한 각이 모두 나온다. 특히 $${AXB}=(180-${sum})^\\circ=${axb}^\\circ$이고 $${ACB}$는 차례로 ${readings}이다. 따라서 작은 값부터 쓰면 ${answer}이다.`,
    ],
    methods: [
      {
        full: `$${CAD}=${DBC}=x^\\circ$와 $${BAC}+${ABD}=${sum}^\\circ$를 밝힌다.`,
        partial: `같은 호 $${CD}$를 보는 두 각을 찾는다.`,
        alternative: `시계 방향의 호 $${BC}$와 호 $${DA}$의 크기의 합이 $${2 * sum}^\\circ$임을 이용한다.`,
        error: `$${BAC}+${ABD}$를 $${axb}^\\circ$로 놓는다.`,
      },
      {
        full: `부호 네 쌍에서 $x$의 후보가 ${all}임을 보인다.`,
        partial: "한 꼭짓점에서만 두 각의 대소를 나눈다.",
        alternative: `$${BAC}$와 $${ABD}$의 차가 $${gapA + gapB}^\\circ$ 또는 $${Math.abs(gapA - gapB)}^\\circ$임을 쓴다.`,
        error: `근거 없이 $${BAC}$가 $x^\\circ$보다 $${gapA}^\\circ$ 크다고 단정한다.`,
      },
      {
        full: `${range}임을 보이고 $x$가 ${kept}일 때 네 호를 구성한다.`,
        partial: `${range}임은 보이나 실제로 그릴 수 있는지 확인하지 않는다.`,
        alternative: `삼각형 $${ABX}$의 두 변을 연장해 ${C}, ${D}를 잡고 원주각의 성질의 역을 쓴다.`,
        error: `$${BX}$와 마주 보는 각을 $${DBC}$로 잘못 짚는다.`,
      },
    ],
  };
}
export const cyclicCases = givens.map(([angle, a, b, shorter]) =>
  build(angle, a, b, shorter),
);
