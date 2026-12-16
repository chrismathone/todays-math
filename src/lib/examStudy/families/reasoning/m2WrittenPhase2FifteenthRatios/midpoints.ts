import type { ReasoningCase, ReasoningFamily } from "../types";
import {
  checkFigure,
  givens,
  m,
  mark,
  middleTwo,
  point,
  s,
  tex,
  tri,
} from "../m2WrittenPhase2ThirteenthSimilarity/common";

const section = "삼각형의 두 변의 중점을 연결한 선분";
const [B, C, D, E, F, X, P, Q] = [..."BCDEFXPQ"].map(point);
const [ab, ac, bc, de, ef, df, dx, xe, bp, qc, pq, xp, xq] = [
  "AB",
  "AC",
  "BC",
  "DE",
  "EF",
  "DF",
  "DX",
  "XE",
  "BP",
  "QC",
  "PQ",
  "XP",
  "XQ",
].map(s);
const abc = m(tri("ABC"));

function projectionFigure(base: number, short: number) {
  const x = (short / base) * 300;
  return {
    version: 2,
    style: { padding: 22, font_size: 16 },
    points: {
      A: [94, -192],
      B: [0, 0],
      C: [300, 0],
      D: [47, -96],
      E: [197, -96],
      X: [47 + x, -96],
      P: [x, 0],
      Q: [150 + x, 0],
    },
    labels: {
      A: { text: "A", dx: 0, dy: -14 },
      B: { text: "B", dx: -8, dy: 13 },
      C: { text: "C", dx: 8, dy: 13 },
      D: { text: "D", dx: -13, dy: -4 },
      E: { text: "E", dx: 12, dy: -5 },
      X: { text: "X", dx: 0, dy: -13 },
      P: { text: "P", dx: 0, dy: 13 },
      Q: { text: "Q", dx: 0, dy: 13 },
    },
    segments: {
      AB: ["A", "B"],
      AC: ["A", "C"],
      BC: ["B", "C"],
      DE: ["D", "E"],
      XP: ["X", "P"],
      XQ: ["X", "Q"],
    },
  };
}

const projectionPrompt = (base: number, short: number) =>
  tex`${abc}에서 ${D}, ${E}는 각각 변 ${m(ab)}, ${m(ac)}의 중점이다. ${m(de)}의 내부에 점 ${X}를 잡는다. ${X}를 지나고 각각 ${m(ab)}, ${m(ac)}에 평행한 두 직선이 변 ${m(bc)}와 만나는 점을 차례로 ${P}, ${Q}라 한다. ${m(bc)}의 길이는 ${m(base)}이고 ${m(bp)}와 ${m(qc)} 중 짧은 쪽 길이는 ${m(short)}이다. ${m(pq)}의 길이가 ${X}의 위치와 관계없이 일정한 이유를 설명하고, 그 길이와 가능한 ${m(dx)}의 길이를 모두 구하시오. 그림은 배치의 한 예이다.`;

function projectionAnswer(half: number, short: number, long: number) {
  return tex`${m(tex`${pq}=${half}`)}이고, ${m(dx)}의 길이는 ${short === long ? m(short) : tex`${m(short)} 또는 ${m(long)}`}이다.`;
}

function projectionCase(half: number, short: number): ReasoningCase {
  const base = 2 * half;
  const long = half - short;
  const midline = tex`두 변의 중점을 잇는 선분의 성질에 따라 ${m(tex`${de}\parallel${bc}`)}이고 ${m(tex`${de}=${half}`)}이다.`;
  const invariant = tex`${m(xp)}, ${m(xq)}의 평행 조건을 함께 쓰면 사각형 ${point("BDXP")}와 ${point("XECQ")}는 평행사변형이다. 따라서 ${m(tex`${bp}=${dx}`)}, ${m(tex`${qc}=${xe}`)}이다. ${m(bp)}와 ${m(qc)}의 길이의 합은 ${m(de)}의 길이와 같아 ${m(bc)}보다 짧다. 두 점이 ${m(bc)} 위에 있으므로 ${B}, ${P}, ${Q}, ${C} 순서로 놓인다. 따라서 ${m(tex`${pq}=${bc}-(${dx}+${xe})=${bc}-${de}=${half}`)}이다.`;
  const positions = tex`따라서 ${m(dx)}와 ${m(xe)}의 합은 ${m(half)}이고, 둘 중 작은 값이 ${m(short)}이므로 다른 값은 ${m(tex`${half}-${short}=${long}`)}이다. 두 값이 모두 양수이므로 어느 값을 ${m(dx)}로 정해도 ${X}는 ${m(de)}의 내부에 있다. 그 점에서 두 평행선을 그으면 두 평행사변형의 길이 관계로 주어진 조건을 만족한다. 두 값이 같으면 이 위치는 하나이다.`;
  const answer = projectionAnswer(half, short, long);
  return {
    parameters: { base, short },
    branch: short === long ? "가운데 한 위치" : "양쪽 두 위치",
    content: projectionPrompt(base, short),
    figureSpec: projectionFigure(base, short),
    answer,
    steps: [
      midline,
      invariant,
      positions,
      short === long
        ? tex`두 조각이 같아서 ${X}는 ${m(de)}의 중점에 놓인다.`
        : tex`길이가 다른 두 조각을 서로 바꾸면 ${X}는 ${m(de)}의 중점 반대편에 놓인다.`,
      answer,
    ],
    methods: [
      mark(
        midline,
        "중점 연결선이 밑변과 평행하거나 길이가 밑변의 절반임을 확인했다.",
        "닮음비와 대응각으로 같은 결과를 보였다.",
        "중점 연결선과 밑변의 길이가 같다고 보았다.",
      ),
      mark(
        invariant,
        "한쪽 평행사변형의 대응하는 두 변이 같은 길이임을 설명했다.",
        "평행이동으로 양끝 조각의 합이 중점 연결선과 같음을 설명했다.",
        "그림에서 보이는 길이를 그대로 채택했다.",
      ),
      mark(
        positions,
        "다른 조각의 값을 구했거나 그 값으로 가능한 한 위치를 확인했다.",
        "중점 연결선을 각각 두 길이의 순서를 바꾸어 나눈 뒤 실현 가능성을 보였다.",
        "짧은 조각을 항상 왼쪽에만 두었다.",
      ),
    ],
  };
}

function projectionGivens(content: string, figure?: Record<string, unknown>) {
  const [base, short] = givens(content, projectionPrompt, 2);
  if (base % 2 || 4 * short > base)
    throw Error("중점 연결선의 구간 조건을 확인하세요.");
  checkFigure(figure, projectionFigure(base, short));
  return { half: base / 2, short };
}

export const midpointProjections: ReasoningFamily = {
  ...middleTwo,
  section,
  id: "reasoning-m2-phase2-midpoint-sliding-projections",
  geometryPoints: "ABCDEPQX",
  title: "중점 연결선 위의 점을 옮겨도 같은 길이 증명하기",
  insight:
    "두 방향의 평행선을 그으면 밑변 양끝에서 잘리는 길이의 합이 중점 연결선으로 고정된다. 양끝 길이를 바꾸어 놓아도 실현 가능한지 확인한다.",
  prerequisites: ["m2-05-06-c2", "m2-05-05-c2"],
  cases: [
    [16, 5],
    [18, 9],
    [20, 7],
    [22, 11],
    [24, 8],
    [26, 10],
    [28, 14],
    [30, 9],
    [32, 12],
    [34, 17],
    [36, 13],
    [40, 14],
  ].map(([half, short]) => projectionCase(half, short)),
  solve(content, figure) {
    const { half, short } = projectionGivens(content, figure);
    return projectionAnswer(half, short, half - short);
  },
  methodEvidence(content, figure) {
    const { half, short } = projectionGivens(content, figure);
    return [
      [tex`${de}=${half}`],
      [tex`${bp}=${dx}`, tex`${qc}=${xe}`, tex`${bc}-${de}=${half}`],
      [tex`${half}-${short}=${half - short}`, "모두 양수"],
    ];
  },
};

const lengthPrompt = (first: number, second: number, multiple: number) =>
  tex`${abc}에서 ${D}, ${E}, ${F}는 각각 변 ${m(ab)}, ${m(ac)}, ${m(bc)}의 중점이다. ${m(de)}와 ${m(ef)}의 길이는 각각 ${m(first)}, ${m(second)}이고 ${m(df)}의 길이는 자연수이다. ${abc}의 둘레가 ${m(2 * multiple)}의 배수일 때, 가능한 ${m(df)}의 길이를 모두 구하고 각각 실제로 가능한 이유를 설명하시오.`;

const lengthAnswer = (values: number[]) =>
  tex`${m(df)}의 가능한 길이는 ${values.map(m).join(", ")}이다.`;

function lengthCase(
  first: number,
  second: number,
  multiple: number,
): ReasoningCase {
  const total = first + second;
  const minimum = Math.abs(first - second);
  const values: number[] = [];
  for (
    let sum = (Math.floor((total + minimum) / multiple) + 1) * multiple;
    sum < 2 * total;
    sum += multiple
  )
    values.push(sum - total);
  const perimeter = tex`중점 연결선의 성질에 따라 ${abc}의 세 변은 각각 ${m(de)}, ${m(ef)}, ${m(df)}의 두 배에 해당한다. 따라서 ${abc}의 둘레가 ${m(2 * multiple)}의 배수이려면 ${m(tri("DEF"))}의 둘레 ${m(tex`${total}+${df}`)}가 ${m(multiple)}의 배수여야 한다.`;
  const bounds = tex`삼각형의 세 변에서 가장 긴 변은 나머지 두 변의 합보다 짧아야 한다. 세 길이가 삼각형을 이루려면 ${m(df)}는 ${m(de)}와 ${m(ef)}의 길이의 차보다 크고 합보다 작아야 하므로 ${m(tex`${minimum}<${df}<${total}`)}이다. 이 범위에서 ${m(tex`${total}+${df}`)}의 값 중 ${m(multiple)}의 배수는 ${values.map((v) => m(v + total)).join(", ")}이다.`;
  const existence = tex`이 배수들에서 ${m(total)}을 뺀 값에 대해 삼각형이 실제로 만들어진다. 각 후보 ${m(df)}는 두 길이의 차와 합 사이에 있으므로 ${m(de)}, ${m(ef)}, ${m(df)}는 삼각형의 세 변이 될 수 있다. 세 길이를 모두 두 배로 늘려도 같은 부등식이 성립하므로 그 길이들로 ${abc}를 만들 수 있다. 그 삼각형의 변들을 각각 이등분하여 이으면 중점 연결선이 주어진 길이가 되고, 둘레도 요구한 배수이다.`;
  const answer = lengthAnswer(values);
  return {
    parameters: { first, second, divisor: 2 * multiple },
    branch: values.length === 1 ? "한 후보" : "여러 후보",
    content: lengthPrompt(first, second, multiple),
    answer,
    steps: [
      perimeter,
      bounds,
      existence,
      tex`둘레 조건은 가능한 삼각형에 더해지는 조건이므로 차나 합과 같은 경계 길이는 배수 조건을 만족해도 제외된다.`,
      answer,
    ],
    methods: [
      mark(
        perimeter,
        "중점 연결선과 원래 삼각형 변의 길이가 반이라는 사실을 썼다.",
        "원래 둘레부터 두 배의 합으로 표현한 뒤 배수 조건을 얻었다.",
        "중점 삼각형의 둘레에도 원래 배수를 그대로 적용했다.",
      ),
      mark(
        bounds,
        "삼각형이 되는 범위의 한쪽 경계나 해당 범위의 배수 일부를 구했다.",
        "원래 삼각형에 삼각형 부등식을 적용하고 둘레 후보에서 연결선의 길이를 구했다.",
        "두 짧은 변이 일직선이 되는 경계값도 포함했다.",
      ),
      mark(
        existence,
        "후보들이 삼각형 부등식을 만족함을 확인했다.",
        "세 변의 길이로 삼각형을 작도한 뒤 중점을 이으면 원래 조건을 충족한다고 설명했다.",
        "배수가 된다는 조건만으로 삼각형이 존재한다고 판단했다.",
      ),
    ],
  };
}

function lengthGivens(content: string, figure?: Record<string, unknown>) {
  checkFigure(figure);
  const [first, second, divisor] = givens(
    content,
    (a, b, d) => lengthPrompt(a, b, d / 2),
    3,
  );
  if (divisor % 2) throw Error("짝수 둘레 배수가 필요합니다.");
  const values: number[] = [];
  for (let length = 1; length < first + second; length++) {
    const sides = [first, second, length].sort((a, b) => a - b);
    if (
      sides[0] + sides[1] > sides[2] &&
      (2 * (first + second + length)) % divisor === 0
    )
      values.push(length);
  }
  if (!values.length) throw Error("둘레에 맞는 삼각형이 없습니다.");
  return { first, second, values };
}

export const midpointPerimeterCandidates: ReasoningFamily = {
  ...middleTwo,
  section,
  id: "reasoning-m2-phase2-midpoint-perimeter-candidates",
  geometryPoints: "ABCDEF",
  title: "둘레가 배수인 삼각형의 중점 연결선 길이 찾기",
  insight:
    "중점 삼각형의 둘레에서 배수 후보를 찾고, 삼각형이 되는 범위를 양쪽에서 제한한 뒤 후보마다 원래 삼각형이 존재함을 보인다.",
  prerequisites: ["m1-05-06-c6"],
  cases: [
    [4, 7, 5],
    [6, 9, 6],
    [3, 8, 7],
    [5, 10, 5],
    [4, 9, 4],
    [7, 12, 7],
    [5, 8, 9],
    [8, 11, 6],
    [6, 7, 7],
    [8, 13, 9],
    [9, 14, 8],
    [7, 9, 5],
  ].map(([a, b, d]) => lengthCase(a, b, d)),
  solve(content, figure) {
    return lengthAnswer(lengthGivens(content, figure).values);
  },
  methodEvidence(content, figure) {
    const { first, second, values } = lengthGivens(content, figure);
    return [
      [tex`${first + second}+${df}`],
      [
        tex`${Math.abs(first - second)}<${df}<${first + second}`,
        ...values.map((value) => m(first + second + value)),
      ],
      ["세 길이를 모두 두 배로"],
    ];
  },
};
