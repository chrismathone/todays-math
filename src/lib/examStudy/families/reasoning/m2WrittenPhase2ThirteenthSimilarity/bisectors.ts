import {
  angle,
  checkFigure,
  frac,
  givens,
  line,
  m,
  mark,
  middleTwo,
  point,
  s,
  tex,
  tri,
} from "./common";
import type { ReasoningCase, ReasoningFamily } from "../types";

const section = "삼각형의 각의 이등분선";
const [A, B, C, D, E] = [..."ABCDE"].map(point);
const [ab, ac, ae, bc, bd, cd, ce, dc] = [
  "AB",
  "AC",
  "AE",
  "BC",
  "BD",
  "CD",
  "CE",
  "DC",
].map(s);
const abc = m(tri("ABC"));

const equalPrompt = (side: number, perimeter: number) =>
  tex`${abc}에서 ${m(angle("BAC"))}의 이등분선이 변 ${m(bc)}와 만나는 점을 ${D}, ${m(angle("ABC"))}의 이등분선이 변 ${m(ac)}와 만나는 점을 ${E}라 한다. ${m(tex`${bd}=${ae}`)}이고 변 ${m(ab)}의 길이는 ${m(side)}, 삼각형의 둘레는 ${m(perimeter)}이다. 변 ${m(ac)}와 변 ${m(bc)}의 길이가 같아야 하는 이유를 설명하고 ${m(ac)}, ${m(bc)}, ${m(bd)}의 길이를 각각 구하시오.`;
const equalSides = m(tex`${ac}=${bc}`);
const equalAnswer = (side: number, cut: string) =>
  tex`${m(tex`${ac}=${bc}=${side}`)}이고 ${m(tex`${bd}=${cut}`)}이다.`;

function equalCase(side: number, other: number): ReasoningCase {
  const perimeter = side + 2 * other;
  const cut = frac(side * other, side + other);
  const shares = tex`내각의 이등분선의 성질에 따라 ${m(tex`${bd}:${dc}=${ab}:${ac}`)}이고 ${m(tex`${ae}:${ce}=${ab}:${bc}`)}이다. 따라서 ${m(bd)}는 ${m(bc)}의 ${m(tex`\frac{${ab}}{${ab}+${ac}}`)}이고, ${m(ae)}는 ${m(ac)}의 ${m(tex`\frac{${ab}}{${ab}+${bc}}`)}이다.`;
  const symmetry = tex`${m(bc)}가 ${m(ac)}보다 길면 ${m(bd)}는 더 긴 변에서 더 큰 비율만큼을 차지하므로 ${m(ae)}보다 길다. 반대로 ${m(ac)}가 ${m(bc)}보다 길면 ${m(ae)}가 더 길다. 두 조각이 같으므로 두 부등호의 경우가 모두 제외되어 ${equalSides}이다. 따라서 꼭짓점 ${C} 쪽 두 변이 같은 이등변삼각형이다.`;
  const lengths = tex`둘레에서 밑변 ${m(ab)}의 길이를 빼면 두 같은 변의 합은 ${m(tex`${perimeter}-${side}=${2 * other}`)}이다. 따라서 각 변의 길이는 ${m(tex`${2 * other}\div2=${other}`)}이다. 처음 구한 밑변 조각의 비율에 대입하면 ${m(tex`${bd}=${other}\times${frac(side, side + other)}=${cut}`)}이다.`;
  return {
    parameters: { side, perimeter },
    branch:
      side > other ? "밑변이 같은 두 변보다 김" : "밑변이 같은 두 변보다 짧음",
    content: equalPrompt(side, perimeter),
    answer: equalAnswer(other, cut),
    steps: [
      shares,
      tex`두 조각이 차지하는 비율은 각 분수의 분자가 같아 분모가 작을수록 크다. 분모의 차이는 두 옆변 ${m(ac)}와 ${m(bc)}의 길이 차이에서 생긴다.`,
      symmetry,
      lengths,
      tex`옆변 길이가 같을 때 두 분수와 두 변 전체가 각각 같으므로 계산한 두 조각은 실제로 주어진 등식을 만족한다.`,
    ],
    methods: [
      mark(
        shares,
        "둘 중 한 이등분선이 만드는 밑변 조각의 비를 바르게 세웠다.",
        "공통인 변의 길이를 문자로 두고 두 조각을 각각 식으로 나타냈다.",
        "각의 이등분선이 각 변을 무조건 반으로 나눈다고 보았다.",
      ),
      mark(
        symmetry,
        "두 변 중 한 변이 더 길다고 가정한 경우를 제외했다.",
        "두 조각을 나타내는 분수를 같게 놓고 교차곱을 한 뒤 옆변 길이 차와 양수인 인수의 곱이 영임을 보였다.",
        "서로 다른 변의 일부인 두 선분이 같다는 이유만으로 전체 길이가 같다고 보았다.",
      ),
      mark(
        lengths,
        "둘레로부터 길이가 같은 두 변을 각각 구했다.",
        "두 밑변 조각의 비를 수치로 구한 뒤 변 전체를 그 비로 나누었다.",
        "둘레에서 이미 알려진 밑변을 빼지 않고 나누었다.",
      ),
    ],
  };
}

function equalData(content: string, figure?: Record<string, unknown>) {
  checkFigure(figure);
  const [side, perimeter] = givens(content, equalPrompt, 2);
  const doubled = perimeter - side;
  if (doubled <= side || doubled % 2 !== 0)
    throw Error("같은 두 변과 밑변이 삼각형을 이룰 수 있는지 확인하세요.");
  // Cross multiplication of the two equal shares gives
  // (BC-AC)(AB+AC+BC)=0. The second factor is the given perimeter.
  return { other: doubled / 2, cut: frac(doubled * side, perimeter + side) };
}

export const equalBisectorShares: ReasoningFamily = {
  ...middleTwo,
  section,
  id: "reasoning-m2-phase2-equal-bisector-shares",
  geometryPoints: "ABCDE",
  title: "두 이등분선이 자른 같은 길이에서 이등변삼각형 찾기",
  insight:
    "서로 다른 변 위의 두 조각을 각 전체의 몫으로 바꾸고, 긴 변 쪽이 더 큰 비율로 잘리는 관계로 두 전체 길이가 같음을 증명한다.",
  prerequisites: ["m2-05-01-c2"],
  cases: [
    [6, 9],
    [12, 9],
    [8, 10],
    [15, 12],
  ].flatMap(([side, other]) =>
    [1, 2, 3].map((k) => equalCase(side * k, other * k)),
  ),
  solve(content, figure) {
    const { other, cut } = equalData(content, figure);
    return equalAnswer(other, cut);
  },
  methodEvidence(content, figure) {
    const { other, cut } = equalData(content, figure);
    return [
      [tex`${bd}:${dc}`, tex`${ae}:${ce}`],
      [equalSides],
      [tex`=${other}$`, tex`=${cut}$`],
    ];
  },
};

const boundsPrompt = (base: number, extension: number, trial: number) =>
  tex`${abc}에서 꼭짓점 ${A}의 외각의 이등분선이 직선 ${m(line("BC"))}와 만나는 점은 ${D}이다. 점 ${B}, ${C}, ${D}는 그 순서로 놓인다. ${m(bc)}와 ${m(cd)}의 길이는 각각 ${m(base)}, ${m(extension)}이다. 이 조건을 만족하는 삼각형의 둘레가 가질 수 있는 범위를 구하시오. 둘레가 ${m(trial)}인 삼각형이 가능한지 판단하고, 가능하면 ${m(ab)}와 ${m(ac)}의 길이도 구하시오.`;
const boundsRange = (low: number, high: number) => m(tex`${low}<p<${high}`);

function boundsAnswer(
  low: number,
  high: number,
  trial: number,
  first: string,
  second: string,
) {
  const decision =
    trial > low && trial < high
      ? tex`둘레가 ${m(trial)}인 삼각형을 만들 수 있고 ${m(tex`${ab}=${first}`)}, ${m(tex`${ac}=${second}`)}이다.`
      : tex`둘레가 ${m(trial)}인 삼각형은 만들 수 없다.`;
  return tex`둘레 ${m("p")}의 범위는 ${boundsRange(low, high)}이다. ${decision}`;
}

function boundsCase(
  base: number,
  extension: number,
  trial: number,
): ReasoningCase {
  const long = base + extension,
    denom = base + 2 * extension;
  const low = 2 * base,
    high = 2 * (base + extension);
  const first = frac((trial - base) * long, denom),
    second = frac((trial - base) * extension, denom);
  const branch =
    trial === low
      ? "하한과 같음"
      : trial === high
        ? "상한과 같음"
        : trial > high
          ? "상한을 넘음"
          : "허용 범위 내부";
  const scale = tex`점 ${D}가 ${C} 너머에 있으므로 ${m(bd)}는 ${m(tex`${base}+${extension}=${long}`)}이다. 외각의 이등분선의 성질에 따라 ${m(tex`${ab}:${ac}=${bd}:${cd}=${long}:${extension}`)}이다. 양수 ${m("t")}를 써서 두 옆변의 길이를 각각 ${m(tex`${long}t`)}와 ${m(tex`${extension}t`)}로 나타낼 수 있다.`;
  const constraint = tex`${m(ab)}가 ${m(ac)}보다 길다. 밑변이 두 옆변의 합보다 짧아야 하므로 ${m(tex`${base}<${denom}t`)}이고, 더 긴 옆변이 다른 두 변의 합보다 짧아야 하므로 ${m(tex`${long}t<${extension}t+${base}`)}, 곧 ${m(tex`${base}t<${base}`)}이다. 나머지 옆변 ${m(ac)}는 ${m(ab)}보다 짧으므로 ${m(ab)}와 양수인 밑변의 길이를 합한 값보다도 짧다. 따라서 정확히 ${m(tex`${frac(base, denom)}<t<1`)}일 때 삼각형을 만들 수 있다.`;
  const range = tex`이 범위에서 만든 삼각형의 두 옆변은 길이가 다르므로 외각 이등분선은 밑변의 직선과 만난다. 만일 평행하면 엇각과 동위각이 외각의 두 절반과 각각 같아 두 밑각과 그에 마주 보는 두 변이 같아지기 때문이다. 이등분점은 ${C} 너머에 있다. ${B} 너머에서라면 ${m(bd)}가 ${m(cd)}보다 짧아져 옆변의 비와 모순되기 때문이다. ${C} 너머에서 두 거리는 길이 차가 ${m(base)}이고 비가 ${m(tex`${long}:${extension}`)}이므로 ${m(cd)}는 반드시 ${m(extension)}이다. 둘레는 ${m(tex`p=${base}+${denom}t`)}이므로 가능한 범위는 ${boundsRange(low, high)}이다.`;
  const test =
    trial > low && trial < high
      ? tex`${m(trial)}은 위 범위에 포함된다. 두 옆변 길이의 합은 ${m(tex`${trial}-${base}=${trial - base}`)}이므로 이 합을 ${m(tex`${long}:${extension}`)}로 나누어 ${m(tex`${ab}=${first}`)}와 ${m(tex`${ac}=${second}`)}를 얻는다.`
      : tex`${m(trial)}은 위 범위에 포함되지 않는다. 두 변의 합과 나머지 한 변의 길이가 같아지는 경계에서도 세 점이 한 직선 위에 놓여 삼각형을 만들 수 없다.`;
  return {
    parameters: { base, extension, trial },
    branch,
    content: boundsPrompt(base, extension, trial),
    answer: boundsAnswer(low, high, trial, first, second),
    steps: [
      scale,
      constraint,
      tex`두 옆변의 합과 밑변의 길이가 같거나 두 옆변의 차와 밑변의 길이가 같으면 세 점이 한 직선 위에 놓인다. 따라서 두 부등식에서 등호는 허용되지 않는다.`,
      range,
      test,
    ],
    methods: [
      mark(
        scale,
        "연장된 직선 위에서 두 끝점까지의 거리 중 모르는 한 거리를 구했다.",
        "외분하는 두 거리의 차가 밑변임을 이용하여 외각의 이등분선의 비를 구했다.",
        "대변의 내부에서 잘린 길이의 합으로 밑변을 표현했다.",
      ),
      mark(
        constraint,
        "삼각형이 되기 위한 두 제한 중 하나를 구했다.",
        "두 옆변 길이의 합과 차 사이에 밑변 길이가 있어야 한다고 보았다.",
        "두 길이의 합과 나머지 한 길이가 같은 경우도 삼각형으로 인정했다.",
      ),
      mark(
        range + " " + test,
        "가능한 둘레 범위를 구했거나 그 범위로 주어진 둘레가 가능한지 판단했다.",
        "둘레에서 밑변을 뺀 길이로 두 옆변을 표현한 뒤 둘레에 대한 부등식을 바로 세웠다.",
        "옆변 두 길이의 비만 맞으면 어떤 둘레에서도 삼각형을 만들 수 있다고 보았다.",
      ),
    ],
  };
}

function boundsData(content: string, figure?: Record<string, unknown>) {
  checkFigure(figure);
  const [base, extension, trial] = givens(content, boundsPrompt, 3);
  const totalRatio = base + 2 * extension;
  // If the sum of the two side lengths is S, their difference is
  // S·BC/(BC+2·CD). For triangles S>BC and this difference is <BC.
  const sideSum = trial - base;
  return {
    low: 2 * base,
    high: base + totalRatio,
    trial,
    sideBound: m(tex`${frac(base, totalRatio)}<t<1`),
    first: frac(sideSum * (base + extension), totalRatio),
    second: frac(sideSum * extension, totalRatio),
    ratio: m(tex`${ab}:${ac}=${bd}:${cd}=${base + extension}:${extension}`),
  };
}

export const exteriorBisectorPerimeters: ReasoningFamily = {
  ...middleTwo,
  section,
  id: "reasoning-m2-phase2-exterior-bisector-perimeter-bounds",
  geometryPoints: "ABCD",
  title: "외각의 이등분점에서 가능한 둘레 범위 찾기",
  insight:
    "외분하는 길이의 차에서 두 옆변의 비를 정하고, 삼각형이 성립하는 두 쪽 제한을 각각 둘레의 열린 경계로 바꾼다.",
  prerequisites: ["m1-05-06-c6", "m2-02-01-c8", "m2-05-01-c9"],
  cases: [
    [12, 6],
    [15, 5],
    [20, 8],
  ].flatMap(([base, extension]) =>
    [0, 1, 2, 3].map((k) =>
      boundsCase(base, extension, 2 * base + k * extension),
    ),
  ),
  solve(content, figure) {
    const { low, high, trial, first, second } = boundsData(content, figure);
    return boundsAnswer(low, high, trial, first, second);
  },
  methodEvidence(content, figure) {
    const { low, high, sideBound, ratio } = boundsData(content, figure);
    return [[ratio], [sideBound], [boundsRange(low, high)]];
  },
};
