import { stableStringify } from "../../identity";
import { mark, only, read, requireCondition } from "./foundations/shared";
import { range, response } from "./lessons/shared";
import { line, roman, segment } from "./m3Cyclic/shared";
import type { ReasoningFamily } from "./types";

const tex = String.raw;
const section = "삼각형의 외심";
const [A, B, C, M, N, O, P, Q] = Array.from("ABCMNOPQ", roman);
const [ab, am, bc, bn, cn, oa, ob, oc, om, on, pa, pb, pc, pq, qa, qb, qc] = [
  "AB",
  "AM",
  "BC",
  "BN",
  "CN",
  "OA",
  "OB",
  "OC",
  "OM",
  "ON",
  "PA",
  "PB",
  "PC",
  "PQ",
  "QA",
  "QB",
  "QC",
].map(segment);
const tri = (vertices: string) => tex`\triangle${roman(vertices)}`;
const style = { padding: 17, font_size: 18 };

function midpointFigure(shorterBC: boolean) {
  // Keep both feet and the equidistance exact in the schematic, with neither
  // of the two printed half-lengths drawn to scale.
  const half = shorterBC ? 60 : 80;
  return {
    version: 2,
    style,
    points: {
      A: [-140, 0],
      B: [0, 0],
      C: [(-6 * half) / 5, (-8 * half) / 5],
      M: [-70, 0],
      N: [(-3 * half) / 5, (-4 * half) / 5],
      O: [-70, -(5 * half - 210) / 4],
    },
    labels: {
      A: { text: "A", dx: -13, dy: 7 },
      B: { text: "B", dx: 12, dy: 7 },
      C: { text: "C", dx: 5, dy: -13 },
      M: { text: "M", dx: 0, dy: 14 },
      N: { text: "N", dx: 16, dy: -7 },
      O: { text: "O", dx: -18, dy: -7 },
    },
    segments: {
      AB: ["A", "B"],
      BC: ["B", "C"],
      CA: ["C", "A"],
      OM: ["O", "M"],
      ON: ["O", "N"],
      OB: { points: ["O", "B"], dash: "4 3" },
      OC: { points: ["O", "C"], dash: "4 3" },
    },
    angles: {
      rightM: { vertex: "M", points: ["B", "O"], right: true, radius: 11 },
      rightN: { vertex: "N", points: ["B", "O"], right: true, radius: 11 },
    },
  };
}

function midpointAnswer(left: number, right: number) {
  return `$${ab}+${bc}=${2 * (left + right)}$, 점 $${O}$는 삼각형 $${roman("ABC")}$의 외심이다.`;
}

function midpointGivens(content: string) {
  const [first, second] = read(
    content,
    /^삼각형 \$\\mathrm\{ABC\}\$에서 점 \$\\mathrm\{M\}\$은 변 \$\\overline\{\\mathrm\{AB\}\}\$의 중점이고, 점 \$\\mathrm\{N\}\$은 변 \$\\overline\{\\mathrm\{BC\}\}\$의 내부에 있다\. 점 \$\\mathrm\{O\}\$에서 두 변에 내린 수선의 발이 각각 \$\\mathrm\{M\}\$, \$\\mathrm\{N\}\$이다\. \$\\overline\{\\mathrm\{OB\}\}=\\overline\{\\mathrm\{OC\}\}\$이고 두 선분 \$\\overline\{\\mathrm\{AM\}\}\$, \$\\overline\{\\mathrm\{BN\}\}\$의 길이는 차례로 \$(\d+)\$, \$(\d+)\$이다\. 두 변 \$\\overline\{\\mathrm\{AB\}\}\$, \$\\overline\{\\mathrm\{BC\}\}\$의 길이의 합을 구하고, \$\\mathrm\{O\}\$가 삼각형 \$\\mathrm\{ABC\}\$의 외심인지 설명하시오\. 그림은 점과 선분의 위치 관계를 나타낸다\.$/,
  ).map(Number);
  requireCondition(first > 0 && second > 0 && first !== second);
  return { first, second };
}

const recoverSecondMidpoint: ReasoningFamily = {
  id: "reasoning-m2-lower-circumcenter-recover-second-midpoint",
  grade: "중2",
  section,
  difficulty: "심화하",
  directSelectionOnly: true,
  geometryPoints: "ABCMNO",
  title: "두 직각삼각형의 합동으로 두 번째 중점을 밝혀 외심 판정",
  insight:
    "등거리와 공통 직각변으로 두 직각삼각형의 합동을 보여 알려지지 않은 중점을 찾고, 두 수직이등분선의 교점이 외심임을 설명한다.",
  cases: range(7, 14).flatMap((first) =>
    [-2, -1, 1, 2].map((offset) => {
      const second = first + offset;
      return {
        parameters: { first, second },
        branch: offset < 0 ? "두 번째 변이 더 짧음" : "두 번째 변이 더 김",
        figureSpec: midpointFigure(second < first),
        content: tex`삼각형 $${roman("ABC")}$에서 점 $${M}$은 변 $${ab}$의 중점이고, 점 $${N}$은 변 $${bc}$의 내부에 있다. 점 $${O}$에서 두 변에 내린 수선의 발이 각각 $${M}$, $${N}$이다. $${ob}=${oc}$이고 두 선분 $${am}$, $${bn}$의 길이는 차례로 $${first}$, $${second}$이다. 두 변 $${ab}$, $${bc}$의 길이의 합을 구하고, $${O}$가 삼각형 $${roman("ABC")}$의 외심인지 설명하시오. 그림은 점과 선분의 위치 관계를 나타낸다.`,
        ...response(
          midpointAnswer(first, second),
          tex`$${M}$은 $${ab}$의 중점이고 $${om}\perp${ab}$이므로, 직선 $${line("OM")}$은 $${ab}$의 수직이등분선이다.`,
          mark(
            tex`두 삼각형 $${tri("BNO")}$와 $${tri("CNO")}$는 모두 $${N}$에서 직각이다. 빗변 $${ob}$와 $${oc}$의 길이가 같고 직각변 $${on}$은 공통이다. 따라서 빗변과 한 직각변의 길이가 각각 같아 두 삼각형은 합동이다. 대응하는 두 변이 같으므로 $${bn}=${cn}$이다.`,
            tex`두 삼각형에서 빗변이 같고 $${on}$이 공통인 직각변임을 확인했거나, $${ob}=${oc}$를 수직이등분선의 성질과 연결했다.`,
            tex`$${O}$가 $${B}$와 $${C}$에서 같은 거리에 있으므로 $${bc}$의 수직이등분선 위에 있다. $${N}$은 그 직선이 $${bc}$와 만나는 점이므로 중점이라고 설명해도 된다.`,
            tex`수선의 발이라는 이유만으로 $${N}$이 중점이라고 판단했다.`,
          ),
          tex`$${N}$은 $${bc}$의 내부에 있으므로 $${bn}=${cn}$이면 $${N}$이 중점이다. $${on}\perp${bc}$이므로 직선 $${line("ON")}$은 $${bc}$의 수직이등분선이다.`,
          mark(
            tex`두 변의 길이는 $${ab}=2\times${first}=${2 * first}$, $${bc}=2\times${second}=${2 * second}$이므로 그 합은 $${2 * first}+${2 * second}=${2 * (first + second)}$이다. $${O}$는 $${ab}$와 $${bc}$의 수직이등분선 위에 모두 있으므로 삼각형 $${roman("ABC")}$의 외심이다.`,
            "한 변의 전체 길이를 바르게 구했거나, 두 수직이등분선의 교점이 외심임을 설명했다.",
            tex`$${om}$이 놓인 수직이등분선에서 $${oa}=${ob}$이고 $${ob}=${oc}$이므로 세 꼭짓점까지 거리가 같아 외심이라고 마무리해도 된다.`,
            "중점까지의 거리 두 개만 더하여 두 변 전체의 길이로 썼다.",
          ),
          tex`세 꼭짓점까지의 거리가 같으므로 $${O}$를 중심으로 그리고 $${B}$를 지나는 원은 $${A}$와 $${C}$도 지난다.`,
        ),
      };
    }),
  ),
  solve(content, figure) {
    const { first, second } = midpointGivens(content);
    // Reflect each known endpoint about the foot. At N the equal distances
    // certify the reflected point as C, rather than any other point on BC.
    requireCondition(
      stableStringify(figure) ===
        stableStringify(midpointFigure(second < first)),
    );
    return midpointAnswer(first, second);
  },
  methodEvidence(content) {
    const { first, second } = midpointGivens(content);
    return [[`$${bn}=${cn}$`], [`=${2 * (first + second)}$`, "외심이다"]];
  },
};

const orderText = (beyondQ: boolean) =>
  (beyondQ ? [M, P, Q, C] : [C, M, P, Q])
    .map((point) => `$${point}$`)
    .join(", ");

function candidateFigure(beyondQ: boolean) {
  // An unscaled figure shows the common perpendicular bisector and the
  // stated order. No circle or candidate radius is drawn in the question.
  return {
    version: 2,
    style,
    points: {
      A: [-86, 0],
      B: [86, 0],
      C: [0, beyondQ ? -137 : 82],
      M: [0, 0],
      P: { x: 0, y: -36, dot: true },
      Q: { x: 0, y: -70, dot: true },
    },
    labels: {
      A: { text: "A", dx: -13, dy: beyondQ ? 9 : -8 },
      B: { text: "B", dx: 13, dy: beyondQ ? 9 : -8 },
      C: { text: "C", dx: 11, dy: beyondQ ? -12 : 12 },
      M: { text: "M", dx: -13, dy: beyondQ ? 14 : -13 },
      P: { text: "P", dx: 13, dy: -2 },
      Q: { text: "Q", dx: 13, dy: -2 },
    },
    segments: {
      AB: ["A", "B"],
      BC: ["B", "C"],
      CA: ["C", "A"],
      axis: { points: beyondQ ? ["M", "C"] : ["C", "Q"], dash: "5 3" },
    },
    angles: {
      rightM: { vertex: "M", points: ["B", "P"], right: true, radius: 11 },
    },
  };
}

const candidateAnswer = (
  isP: boolean,
  radius: number,
  fromP: number,
  fromQ: number,
) =>
  `$${pc}=${fromP}$, $${qc}=${fromQ}$. 외심은 점 $${isP ? P : Q}$이고, 외접원의 반지름은 $${radius}$이다.`;

// Both candidate distances come from real points on the same bisector.
// For the data builder only: [distance MP, distance MQ, distance PA, distance QB].
const profiles = [
  [5, 16, 13, 20],
  [8, 20, 17, 25],
  [15, 21, 25, 29],
  [7, 10, 25, 26],
] as const;

function readCandidate(content: string) {
  const [order, givenSide, leftRadius, rightRadius, gap, end, requestedSide] =
    read(
      content,
      /^삼각형 \$\\mathrm\{ABC\}\$에서 점 \$\\mathrm\{M\}\$은 선분 \$\\overline\{\\mathrm\{AB\}\}\$의 중점이다\. 점 \$\\mathrm\{P\}\$, \$\\mathrm\{Q\}\$, \$\\mathrm\{C\}\$는 모두 \$\\overline\{\\mathrm\{AB\}\}\$의 수직이등분선 위에 있다\. 이 직선 위에서 점의 순서는 (\$\\mathrm\{M\}\$, \$\\mathrm\{P\}\$, \$\\mathrm\{Q\}\$, \$\\mathrm\{C\}\$|\$\\mathrm\{C\}\$, \$\\mathrm\{M\}\$, \$\\mathrm\{P\}\$, \$\\mathrm\{Q\}\$)이다\. 네 선분 \$\\overline\{\\mathrm\{PA\}\}\$, \$\\overline\{\\mathrm\{QB\}\}\$, \$\\overline\{\\mathrm\{PQ\}\}\$, \$\\overline\{\\mathrm\{([PQ])C\}\}\$의 길이는 차례로 \$(\d+)\$, \$(\d+)\$, \$(\d+)\$, \$(\d+)\$이다\. 선분 \$\\overline\{\\mathrm\{([PQ])C\}\}\$의 길이를 구하시오\. 또한 \$\\mathrm\{P\}\$와 \$\\mathrm\{Q\}\$ 중 외심을 고르고 외접원의 반지름을 구하시오\. 고르지 않은 점을 제외하는 이유도 설명하시오\. 그림은 점과 선분의 위치 관계를 나타낸다\.$/,
    );
  const beyondQ = order === orderText(true);
  requireCondition(givenSide === (beyondQ ? "Q" : "P"));
  requireCondition(requestedSide === (beyondQ ? "P" : "Q"));
  const [rP, rQ, d, length] = [leftRadius, rightRadius, gap, end].map(Number);
  requireCondition(d > 0 && length > 0);
  const c = beyondQ ? d + length : -length;
  const possible = [
    { isP: true, radius: rP, third: Math.abs(c) },
    { isP: false, radius: rQ, third: Math.abs(c - d) },
  ];
  const chosen = only(possible.filter(({ radius, third }) => radius === third));
  return {
    ...chosen,
    beyondQ,
    fromP: possible[0].third,
    fromQ: possible[1].third,
  };
}

const selectOnBisector: ReasoningFamily = {
  id: "reasoning-m2-lower-circumcenter-select-on-bisector",
  grade: "중2",
  section,
  difficulty: "심화하",
  directSelectionOnly: true,
  geometryPoints: "ABCMPQ",
  title: "한 수직이등분선 위의 두 후보에서 외심 고르기",
  insight:
    "두 후보 모두 밑변 양 끝과 같은 거리에 있음을 확인하고, 한 직선 위의 점 순서로 세 번째 꼭짓점까지의 거리를 채워 외심을 판정한다.",
  cases: profiles.flatMap(([atP, atQ, rP, rQ]) =>
    [1, 2].flatMap((scale) =>
      [false, true].flatMap((beyondQ) =>
        [false, true].map((isP) => {
          const target = isP ? P : Q;
          const radius = scale * (isP ? rP : rQ);
          const c = scale * (isP ? atP : atQ) + (beyondQ ? radius : -radius);
          const left = scale * rP;
          const right = scale * rQ;
          const gap = scale * (atQ - atP);
          const fromP = Math.abs(c - scale * atP);
          const fromQ = Math.abs(c - scale * atQ);
          const next = beyondQ ? qc : pc;
          const end = beyondQ ? fromQ : fromP;
          const exclusion = isP
            ? tex`$${qc}=${fromQ}\ne${right}=${qb}$`
            : tex`$${pc}=${fromP}\ne${left}=${pa}$`;
          return {
            parameters: { beyondQ, left, right, gap, end },
            branch: beyondQ
              ? "두 후보가 꼭짓점과 밑변 사이에 있음"
              : "꼭짓점과 두 후보가 밑변의 서로 다른 쪽에 있음",
            figureSpec: candidateFigure(beyondQ),
            content: tex`삼각형 $${roman("ABC")}$에서 점 $${M}$은 선분 $${ab}$의 중점이다. 점 $${P}$, $${Q}$, $${C}$는 모두 $${ab}$의 수직이등분선 위에 있다. 이 직선 위에서 점의 순서는 ${orderText(beyondQ)}이다. 네 선분 $${pa}$, $${qb}$, $${pq}$, $${next}$의 길이는 차례로 $${left}$, $${right}$, $${gap}$, $${end}$이다. 선분 $${beyondQ ? pc : qc}$의 길이를 구하시오. 또한 $${P}$와 $${Q}$ 중 외심을 고르고 외접원의 반지름을 구하시오. 고르지 않은 점을 제외하는 이유도 설명하시오. 그림은 점과 선분의 위치 관계를 나타낸다.`,
            ...response(
              candidateAnswer(isP, radius, fromP, fromQ),
              tex`외심은 삼각형의 세 꼭짓점까지 거리가 모두 같은 점이다.`,
              mark(
                tex`$${P}$와 $${Q}$는 모두 $${ab}$의 수직이등분선 위에 있다. 따라서 $${pa}=${pb}=${left}$이고 $${qa}=${qb}=${right}$이다. 각 점에서 $${C}$까지의 거리도 이 값과 같은지 확인해야 한다.`,
                "두 후보 중 한 점에 대해 밑변 양 끝까지의 거리가 같음을 수직이등분선의 성질로 설명했다.",
                "각 후보에서 중점으로 선분을 그어 양쪽에 생기는 두 직각삼각형의 합동을 이용해도 된다.",
                "한 변의 두 끝까지 거리가 같다는 이유만으로 두 점 모두 외심이라고 했다.",
              ),
              beyondQ
                ? tex`점 $${P}$, $${Q}$, $${C}$가 이 순서로 놓이므로 $${pc}=${pq}+${qc}=${gap}+${end}=${fromP}$이다. 주어진 $${qc}$는 $${fromQ}$이다.`
                : tex`점 $${C}$, $${P}$, $${Q}$가 이 순서로 놓이므로 $${qc}=${pc}+${pq}=${end}+${gap}=${fromQ}$이다. 주어진 $${pc}$는 $${fromP}$이다.`,
              mark(
                tex`따라서 $${pc}=${fromP}$, $${qc}=${fromQ}$이다. 점 $${target}$에서 세 꼭짓점까지의 거리는 모두 $${radius}$이다. 반면 ${exclusion}이므로 다른 후보는 세 꼭짓점까지의 거리가 같지 않다. 따라서 점 $${target}$가 외심이고 외접원의 반지름은 $${radius}$이다.`,
                tex`점의 순서를 이용해 $${beyondQ ? pc : qc}$의 길이를 바르게 구했거나, 한 후보가 세 꼭짓점까지 등거리인지 바르게 판단했다.`,
                tex`각 후보를 중심으로 $${A}$를 지나는 원을 생각하고 $${C}$가 그 원 위에 있게 하는 후보를 골라도 된다.`,
                tex`$${C}$와 더 가까운 후보를 세 꼭짓점까지의 거리 비교 없이 외심으로 골랐다.`,
              ),
              tex`외접원은 외심 $${target}$를 중심으로 세 꼭짓점을 지나므로, 구한 거리가 그 원의 반지름이다.`,
            ),
          };
        }),
      ),
    ),
  ),
  solve(content, figure) {
    const { isP, radius, beyondQ, fromP, fromQ } = readCandidate(content);
    requireCondition(
      stableStringify(figure) === stableStringify(candidateFigure(beyondQ)),
    );
    return candidateAnswer(isP, radius, fromP, fromQ);
  },
  methodEvidence(content) {
    const { fromP, fromQ, isP, radius } = readCandidate(content);
    return [
      [`${pa}=${pb}`, `${qa}=${qb}`],
      [
        `$${pc}=${fromP}$`,
        `$${qc}=${fromQ}$`,
        `$${isP ? P : Q}$`,
        `$${radius}$`,
      ],
    ];
  },
};

export const m2LowerCircumcenter = [recoverSecondMidpoint, selectOnBisector];
