import { stableStringify } from "../../identity";
import { mark, requireCondition } from "./foundations/shared";
import { range, response } from "./lessons/shared";
import { ratio } from "./m2Depth/shared";
import { angle, deg, segment, triangle } from "./m2Plane/common";
import type { ReasoningFamily } from "./types";

const section = "삼각비의 뜻";
const tex = String.raw;
const [ac, bc, df, ef] = ["AC", "BC", "DF", "EF"].map(segment);
const [atA, atB, atC, atD, atF] = ["BAC", "ABC", "ACB", "EDF", "DFE"].map(
  angle,
);
const ninety = deg(90);
const fraction = (a: number | string, b: number | string) =>
  tex`\frac{${a}}{${b}}`;

function evaluatedRatio(a: number, b: number) {
  const raw = fraction(a, b);
  const reduced = ratio(a, b);
  return raw === reduced ? raw : `${raw}=${reduced}`;
}

// The primitive leg lengths also give integer drawing coordinates.
const legPairs = [
  [3, 4],
  [5, 12],
  [8, 15],
  [7, 24],
] as const;

function referenceFigure(horizontal: number, vertical: number) {
  const scale = Math.floor(168 / Math.max(horizontal, vertical));
  return {
    version: 2,
    style: { padding: 15, font_size: 17 },
    points: {
      A: [0, 0],
      B: [scale * horizontal, -scale * vertical],
      C: [scale * horizontal, 0],
    },
    segments: { AB: ["A", "B"], AC: ["A", "C"], BC: ["B", "C"] },
    labels: {
      A: { text: "A", position: "SW" },
      B: { text: "B", position: "NE" },
      C: { text: "C", position: "SE" },
    },
    angles: {
      rightC: { vertex: "C", points: ["A", "B"], right: true, radius: 11 },
    },
  };
}

function referencePrompt(horizontal: number, vertical: number, fromA: boolean) {
  const fractionText = fromA ? fraction(bc, ac) : fraction(ac, bc);
  return tex`직각삼각형 $${triangle("ABC")}$에서 $${atC}=${ninety}$, $${ac}=${horizontal}$, $${bc}=${vertical}$이다. 기준각을 적지 않은 탄젠트 기록에 $\tan x=${fractionText}$가 남아 있다. 기록을 보고 두 예각 $${atA}$와 $${atB}$ 중 $x$를 골라 그 이유를 설명하고, 두 예각의 탄젠트를 각각 구하시오.`;
}

function referenceAnswer(horizontal: number, vertical: number, fromA: boolean) {
  return tex`기준각 $x$는 $${fromA ? atA : atB}$이다. $\tan${atA}=${ratio(vertical, horizontal)}$, $\tan${atB}=${ratio(horizontal, vertical)}$이다.`;
}

function readReference(content: string) {
  const [horizontal, vertical] = [...content.matchAll(/=(\d+)\$/g)].map(
    ([, n]) => Number(n),
  );
  const fromA = content.includes(tex`$\tan x=${fraction(bc, ac)}$`);
  requireCondition(
    horizontal !== undefined &&
      vertical !== undefined &&
      horizontal > 0 &&
      vertical > 0 &&
      horizontal !== vertical &&
      content === referencePrompt(horizontal, vertical, fromA),
  );
  return { horizontal, vertical, fromA };
}

const referenceRecovery: ReasoningFamily = {
  id: "reasoning-m3-basic-trig-tangent-reference-record",
  grade: "중3",
  section,
  difficulty: "기본",
  directSelectionOnly: true,
  geometryPoints: "ABC",
  title: "탄젠트 기록에서 빠진 기준각 복원하기",
  insight:
    "두 직각변이 분자와 분모에 적힌 순서에서 기준각을 역으로 찾는다. 다른 예각을 기준으로 삼으면 두 직각변의 역할이 서로 바뀐다.",
  cases: legPairs.flatMap(([a, b]) =>
    range(1, 4).flatMap((scale) =>
      [true, false].map((fromA) => {
        const horizontal = scale * a;
        const vertical = scale * b;
        const numberSide = fromA ? bc : ac;
        const baseSide = fromA ? ac : bc;
        const otherAngle = fromA ? atB : atA;
        const answer = referenceAnswer(horizontal, vertical, fromA);
        return {
          parameters: { horizontal, vertical, fromA },
          branch: fromA ? "점 A의 각이 기준" : "점 B의 각이 기준",
          content: referencePrompt(horizontal, vertical, fromA),
          figureSpec: referenceFigure(a, b),
          ...response(
            answer,
            "탄젠트는 기준각에 마주 보는 직각변의 길이를 그 각에 붙은 직각변의 길이로 나눈 비이다.",
            mark(
              tex`기록의 분자는 $${numberSide}$의 길이이고 분모는 $${baseSide}$의 길이이다. 변 $${numberSide}$와 마주 보며 변 $${baseSide}$를 끼고 있는 예각은 $${fromA ? atA : atB}$이므로 이 각이 기준각 $x$이다.`,
              "기록의 분자와 분모 중 하나가 기준각에 대해 어떤 변을 나타내는지 밝혔다.",
              "먼저 분자에 적힌 변과 마주 보는 각을 찾아 분모의 변이 그 예각에 붙는지 확인해도 된다.",
              "탄젠트의 분모를 빗변으로 보았다.",
            ),
            tex`다른 예각인 $${otherAngle}$를 기준으로 하면 마주 보는 직각변은 $${baseSide}$가 되고, 그 각에 붙은 직각변은 $${numberSide}$가 된다.`,
            mark(
              tex`따라서 $\tan${atA}=${fraction(bc, ac)}=${evaluatedRatio(vertical, horizontal)}$이고 $\tan${atB}=${fraction(ac, bc)}=${evaluatedRatio(horizontal, vertical)}$이다. 두 직각변의 길이가 다르므로 두 값도 서로 다르다.`,
              "두 예각 중 하나의 탄젠트를 바르게 구했다.",
              "기준각을 바꾸면 직각변의 역할이 서로 바뀌므로 앞에서 구한 값의 역수를 써도 된다.",
              "기준각을 바꾼 뒤에도 같은 변의 길이를 분자에 넣었다.",
            ),
            answer,
          ),
        };
      }),
    ),
  ),
  solve(content, figure) {
    const { horizontal, vertical, fromA } = readReference(content);
    const sides = legPairs.find(([a, b]) => a * vertical === b * horizontal);
    requireCondition(
      sides !== undefined &&
        stableStringify(figure) ===
          stableStringify(referenceFigure(sides[0], sides[1])),
    );
    return referenceAnswer(horizontal, vertical, fromA);
  },
  methodEvidence(content) {
    const { horizontal, vertical, fromA } = readReference(content);
    return [
      [fromA ? atA : atB, fromA ? bc : ac, fromA ? ac : bc],
      [fraction(vertical, horizontal), fraction(horizontal, vertical)],
    ];
  },
};

function matchPrompt(a: number, b: number, c: number, d: number) {
  return tex`두 직각삼각형 $${triangle("ABC")}$와 $${triangle("DEF")}$에서 $${atC}=${atF}=${ninety}$이다. $${ac}=${a}$, $${bc}=${b}$, $${df}=${c}$, $${ef}=${d}$이다. 예각 $${atA}$와 $${atD}$의 탄젠트를 각각 구하시오. 두 변의 비와 삼각형의 닮음을 근거로 두 예각의 크기가 같은지도 설명하시오.`;
}

function matchAnswer(a: number, b: number, c: number, d: number) {
  return tex`$\tan${atA}=${ratio(b, a)}$, $\tan${atD}=${ratio(d, c)}$이다. 두 예각의 크기는 ${b * c === d * a ? "서로 같다" : "서로 다르다"}.`;
}

function readMatch(content: string) {
  const [a, b, c, d] = [...content.matchAll(/=(\d+)\$/g)].map(([, n]) =>
    Number(n),
  );
  requireCondition(
    a !== undefined &&
      b !== undefined &&
      c !== undefined &&
      d !== undefined &&
      a > 0 &&
      b > 0 &&
      c > 0 &&
      d > 0 &&
      content === matchPrompt(a, b, c, d),
  );
  return { a, b, c, d };
}

const compareAcuteAngles: ReasoningFamily = {
  id: "reasoning-m3-basic-trig-tangent-angle-match",
  grade: "중3",
  section,
  difficulty: "기본",
  directSelectionOnly: true,
  geometryPoints: "ABCDEF",
  title: "두 직각삼각형의 탄젠트로 예각 비교하기",
  insight:
    "두 직각변의 비를 비교하고, 그 비가 같으면 끼인 직각을 이용한 닮음으로 예각의 같음을 설명한다.",
  cases: legPairs.flatMap(([width, height]) =>
    range(1, 4).flatMap((scale) =>
      [true, false].map((equal) => {
        const a = width * scale;
        const b = height * scale;
        const c = width * (scale + 1);
        const d = height * (scale + 1) + (equal ? 0 : 1);
        const answer = matchAnswer(a, b, c, d);
        return {
          parameters: { a, b, c, d },
          branch: equal ? "두 직각변의 비가 같음" : "두 직각변의 비가 다름",
          content: matchPrompt(a, b, c, d),
          ...response(
            answer,
            "두 삼각형에서 직각의 위치를 확인하고 각 기준각의 맞은편 직각변과 그 각에 붙은 직각변을 짝지어 읽는다.",
            mark(
              tex`$${atA}$의 탄젠트는 $\tan${atA}=${fraction(bc, ac)}=${evaluatedRatio(b, a)}$이다. $${atD}$의 탄젠트는 $\tan${atD}=${fraction(ef, df)}=${evaluatedRatio(d, c)}$이다.`,
              "한 예각의 탄젠트를 바르게 구했다.",
              "관련 직각변 두 개의 길이의 비를 적고 약분해도 된다.",
              "기준각에 붙은 직각변을 분자로 놓았다.",
            ),
            tex`두 직각변의 비를 비교하면 $${b}\times${c}=${b * c}$이고 $${d}\times${a}=${d * a}$이므로 두 탄젠트는 ${equal ? "같다" : "다르다"}.`,
            mark(
              equal
                ? tex`대응하는 직각변끼리의 길이의 비도 $${fraction(df, ac)}=${ratio(c, a)}$와 $${fraction(ef, bc)}=${ratio(d, b)}$로 같다. 그 두 변이 이루는 각은 모두 직각이므로 두 삼각형은 $\mathrm{SAS}$ 닮음이다. $${atA}$와 $${atD}$는 대응하는 각이므로 크기가 같다.`
                : tex`만약 $${atA}$와 $${atD}$의 크기가 같다면 두 삼각형은 두 각이 각각 같아서 $\mathrm{AA}$ 닮음이다. 그러면 대응하는 직각변의 비가 같아서 두 탄젠트도 같아야 한다. 실제 두 탄젠트는 $${ratio(b, a)}$와 $${ratio(d, c)}$로 다르므로 두 예각의 크기는 다르다.`,
              equal
                ? "대응하는 두 쌍의 길이의 비가 같음을 확인하거나, 끼인 직각을 이용하는 닮음 조건을 밝혔다."
                : "두 예각이 같다고 가정하면 두 직각과 함께 두 쌍의 각이 각각 같다는 사실을 밝혔다.",
              "같은 방향에 놓이도록 두 삼각형을 돌려 대응하는 각과 변을 짝지어도 된다.",
              "직각삼각형이라는 사실만으로 바로 닮음이라고 했다.",
            ),
            answer,
          ),
        };
      }),
    ),
  ),
  solve(content, figure) {
    requireCondition(figure === undefined);
    const { a, b, c, d } = readMatch(content);
    return matchAnswer(a, b, c, d);
  },
  methodEvidence(content) {
    const { a, b, c, d } = readMatch(content);
    const equal = b * c === d * a;
    return [
      [fraction(b, a), fraction(d, c)],
      equal
        ? [fraction(df, ac), fraction(ef, bc), tex`\mathrm{SAS}`]
        : [ratio(b, a), ratio(d, c), tex`\mathrm{AA}`],
    ];
  },
};

export const m3BasicTrigMeaning = [referenceRecovery, compareAcuteAngles];
