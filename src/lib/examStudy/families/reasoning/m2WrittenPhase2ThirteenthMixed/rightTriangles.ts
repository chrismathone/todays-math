import { stableStringify } from "../../../identity";
import { angle, point, roman, segment } from "../challenge/notation";
import { mark } from "../m2Functions/common";
import type { ReasoningCase, ReasoningFamily } from "../types";

const tex = String.raw;
const [A, E, F, P] = Array.from("AEFP", point);
const [ab, ac, bc, be, cf, ep, fp] = [
  "AB",
  "AC",
  "BC",
  "BE",
  "CF",
  "EP",
  "FP",
].map(segment);
const [abc, fpc, acb] = ["ABC", "FPC", "ACB"].map(angle);
const sameAngle = tex`$${abc}=${fpc}$`;
const congruent = tex`$\triangle ${roman("BEP")}\equiv\triangle ${roman("PFC")}$`;
const pairs = tex`$${be}=${fp},\quad ${cf}=${ep}$`;

function prompt(sum: number, delta: number) {
  return tex`점 ${A}에서 직각인 삼각형 $${roman("ABC")}$에서 점 ${P}는 $${bc}$의 중점이다. 점 ${P}에서 $${ab}$, $${ac}$에 내린 수선의 발을 각각 ${E}, ${F}라 한다. $${be}+${cf}=${sum}$이고 $${ep}-${fp}=${delta}$일 때 $${be}$와 $${cf}$의 길이를 각각 구하시오. 두 직각삼각형의 합동 조건을 이용해 그 이유를 설명하시오.`;
}

function diagram(b: number, c: number) {
  const x = 14 * b;
  const y = 14 * c;
  return {
    version: 2,
    style: { font_size: 13, padding: 18 },
    points: {
      A: [0, 0],
      B: [2 * x, 0],
      C: [0, -2 * y],
      E: [x, 0],
      F: [0, -y],
      P: [x, -y],
    },
    labels: {
      A: { text: "A", dx: -10, dy: 10 },
      B: { text: "B", dx: 10, dy: 10 },
      C: { text: "C", dx: -10, dy: -10 },
      E: { text: "E", dx: 0, dy: 11 },
      F: { text: "F", dx: -11, dy: 0 },
      P: { text: "P", dx: 10, dy: -10 },
    },
    segments: {
      AB: ["A", "B"],
      AC: ["A", "C"],
      BC: ["B", "C"],
      EP: ["E", "P"],
      FP: ["F", "P"],
    },
    angles: {
      atA: { vertex: "A", points: ["B", "C"], right: true, radius: 9 },
      atE: { vertex: "E", points: ["B", "P"], right: true, radius: 9 },
      atF: { vertex: "F", points: ["C", "P"], right: true, radius: 9 },
    },
  };
}

const answerFor = (b: number, c: number) =>
  tex`$${be}=${b}$, $${cf}=${c}$이다.`;

function readGivens(content: string, figure?: Record<string, unknown>) {
  const givens = [...content.matchAll(/=(-?\d+)\$/gu)].map(([, n]) =>
    Number(n),
  );
  const [sum, delta] = givens;
  const b = (sum - delta) / 2;
  const c = sum - b;
  if (
    b <= 0 ||
    c <= 0 ||
    !Number.isInteger(b) ||
    !Number.isInteger(c) ||
    content !== prompt(sum, delta) ||
    stableStringify(figure) !== stableStringify(diagram(b, c))
  ) {
    throw Error("수선의 발, 중점과 길이 조건을 확인해야 합니다.");
  }
  return { b, c };
}

function makeCase(b: number, c: number): ReasoningCase {
  const sum = b + c;
  const delta = c - b;
  const answer = answerFor(b, c);
  return {
    parameters: { b, c },
    branch:
      delta > 0
        ? "첫 수선이 더 김"
        : delta < 0
          ? "둘째 수선이 더 김"
          : "두 수선이 같음",
    content: prompt(sum, delta),
    figureSpec: diagram(b, c),
    answer,
    steps: [
      tex`두 수선의 발에서 직각이 생긴다. 점 ${P}가 빗변 $${bc}$의 중점이므로 두 작은 직각삼각형의 빗변 $${segment("BP")}$와 $${segment("PC")}$의 길이가 같다.`,
      tex`삼각형 $${roman("ABC")}$의 두 예각 $${abc}$와 $${acb}$의 합은 $90^\circ$이다. 직각삼각형 $${roman("PFC")}$에서도 $${fpc}$와 $${acb}$의 합이 $90^\circ$이다. 따라서 ${sameAngle}이다.`,
      tex`빗변의 길이와 한 예각의 크기가 같으므로 $\mathrm{RHA}$ 합동에 의해 ${congruent}이다.`,
      tex`합동인 삼각형의 대응변 길이는 같으므로 ${pairs}이다. 주어진 두 번째 길이 조건을 바꾸어 쓰면 $${cf}-${be}=${delta}$이다.`,
      tex`두 길이의 합에서 이 차를 빼면 $2${be}=${sum}-(${delta})=${2 * b}$이다. 이 길이를 두 길이의 합에서 빼면 나머지 길이도 하나로 정해진다. ${answer}`,
    ],
    methods: [
      mark(
        tex`두 빗변의 길이가 같고 두 예각의 여각이 같음을 근거로 ${sameAngle}을 얻었다.`,
        "중점에서 두 빗변의 길이가 같다는 결론을 얻었다.",
        "공통으로 쓰인 세로 방향과 가로 방향이 직각임을 이용해 두 예각이 같음을 보였다.",
        "같은 이름의 점에 있는 각끼리 대응한다고 보았다.",
      ),
      mark(
        tex`$\mathrm{RHA}$ 합동에 의해 ${congruent}이다. 대응변에서 ${pairs}을 얻었다.`,
        "합동을 보이고 대응변의 등식 하나 이상을 썼다.",
        "나머지 예각도 같음을 보인 뒤 빗변을 낀 두 각으로 합동을 보였다.",
        "두 삼각형의 대응 순서를 반대로 적어 서로 다른 길이의 변을 같다고 보았다.",
      ),
      mark(
        tex`두 대응변의 합과 차를 이용해 각각의 길이를 구했다. ${answer}`,
        "대응변의 길이의 차를 새 식으로 세웠다.",
        "한 대응변을 다른 대응변의 길이와 주어진 차로 나타내어 합에 대입했다.",
        "주어진 차에서 빼는 선분의 순서를 바꾸면서 부호를 바꾸지 않았다.",
      ),
    ],
  };
}

export const midpointProjections: ReasoningFamily = {
  id: "reasoning-m2-phase2-midpoint-projections",
  grade: "중2",
  section: "직각삼각형의 합동",
  difficulty: "심화하",
  directSelectionOnly: true,
  prerequisites: ["m1-06-02-c1", "m1-05-07-c4", "m2-03-02-c3"],
  geometryPoints: "ABCEFP",
  title: "빗변 중점에서 내린 두 수선과 남은 길이",
  insight:
    "두 큰 예각의 합을 이용해 다른 꼭짓점의 예각을 짝짓는다. 합동에서 수선과 밑변 조각의 대응을 찾아야 서로 다른 선분의 합과 차를 같은 두 길이로 나타낼 수 있다.",
  cases: [
    [3, 5],
    [6, 4],
    [5, 5],
    [4, 7],
    [7, 5],
    [6, 6],
    [5, 8],
    [8, 6],
    [7, 7],
    [6, 9],
    [9, 7],
    [8, 8],
  ].map(([b, c]) => makeCase(b, c)),
  solve(content, figure) {
    const { b, c } = readGivens(content, figure);
    return answerFor(b, c);
  },
  methodEvidence(content, figure) {
    const { b, c } = readGivens(content, figure);
    return [[sameAngle], [congruent, pairs], [answerFor(b, c)]];
  },
};
