import { stableStringify } from "../../identity";
import { mark, read, requireCondition } from "./foundations/shared";
import { only, range, response } from "./lessons/shared";
import { angle, deg, ray, roman, segment } from "./m3Cyclic/shared";
import type { ReasoningFamily } from "./types";

const section = "삼각형의 내각과 외각";
const tex = String.raw;
const abc = roman("ABC");
const [bac, atB, acb, dbc, abe, dbe] = [
  "BAC",
  "ABC",
  "ACB",
  "DBC",
  "ABE",
  "DBE",
].map(angle);
const [A, B, C, D, E] = Array.from("ABCDE", roman);
const [ab, bc, cb] = ["AB", "BC", "CB"].map(segment);
const [bd, be] = ["BD", "BE"].map(ray);

// Cotangents on the finite angle grid, in millionths. Keeping these as
// literals avoids platform-specific trig results in serialized diagrams.
const cotangent: Readonly<Record<number, number>> = {
  30: 1732051,
  32: 1600335,
  34: 1482561,
  36: 1376382,
  38: 1279942,
  40: 1191754,
  42: 1110613,
  44: 1035530,
  46: 965689,
  47: 932515,
  48: 900404,
  50: 839100,
  52: 781286,
  53: 753554,
  54: 726543,
  56: 674509,
  57: 649408,
  58: 624869,
  60: 577350,
};

const fixed = (n: number) => Math.round(n * 1000) / 1000;

function triangleFigure(atLeft: number, atRight: number, extended: boolean) {
  const base = 192;
  const sum = cotangent[atLeft] + cotangent[atRight];
  const ax = fixed((base * cotangent[atLeft]) / sum);
  const ay = -fixed((base * 1_000_000) / sum);
  const points = {
    A: [ax, ay],
    B: [0, 0],
    C: [base, 0],
    ...(extended ? { D: [-ax / 2, -ay / 2], E: [-72, 0] } : {}),
  };
  return {
    version: 2,
    style: { padding: 16, font_size: 18 },
    points,
    segments: {
      AB: ["A", "B"],
      BC: ["B", "C"],
      AC: ["A", "C"],
      ...(extended ? { BD: ["B", "D"], BE: ["B", "E"] } : {}),
    },
    labels: {
      A: { text: "A", dx: 0, dy: -15 },
      B: { text: "B", dx: -8, dy: extended ? -14 : 15 },
      C: { text: "C", dx: 11, dy: 12 },
      ...(extended
        ? {
            D: { text: "D", dx: -11, dy: 12 },
            E: { text: "E", dx: -12, dy: -8 },
          }
        : {}),
    },
    angles: {
      atB: { vertex: "B", points: ["C", "A"], radius: 18 },
      ...(extended
        ? {}
        : {
            atA: { vertex: "A", points: ["B", "C"], radius: 18 },
            atC: { vertex: "C", points: ["A", "B"], radius: 18 },
          }),
    },
  };
}

function recordAnswer(last: number, correct: boolean) {
  return `$${acb}=${deg(last)}$이다. 기록은 ${correct ? "맞다" : "틀리다"}.`;
}

function readRecord(content: string) {
  const [first, second, record] = read(
    content,
    /^삼각형 \$\\mathrm\{ABC\}\$의 내각을 잰 기록에서 \$\\angle\s*\\mathrm\{BAC\}=(\d+)\^\{\\circ\}\$, \$\\angle\s*\\mathrm\{ABC\}=(\d+)\^\{\\circ\}\$는 정확하다\. 같은 기록에 \$\\angle\s*\\mathrm\{ACB\}=(\d+)\^\{\\circ\}\$라고 적혀 있다\. \$\\angle\s*\\mathrm\{ACB\}\$의 바른 값을 구하고, 마지막 기록이 맞는지 세 내각의 관계를 이용하여 설명하시오\.$/,
  ).map(Number);
  const last = only(
    range(1, 179).filter((value) => first + second + value === 180),
  );
  requireCondition(first > 0 && second in cotangent && last in cotangent);
  return { first, second, last, record, correct: record === last };
}

const interiorRecord: ReasoningFamily = {
  id: "reasoning-m1-basic-triangle-interior-record",
  grade: "중1",
  section,
  difficulty: "기본",
  directSelectionOnly: true,
  geometryPoints: "ABC",
  title: "세 내각의 합으로 마지막 각의 기록 확인",
  insight:
    "측정값 두 개를 확정하면 내각의 합으로 나머지 각이 하나로 정해진다. 그 값과 마지막 기록을 비교한다.",
  cases: [32, 36, 40, 44, 48, 52, 56, 60].flatMap((second, row) =>
    [36, 42, 52, 57].map((last, column) => {
      const first = 180 - second - last;
      const correct = (row + column) % 2 === 0;
      const record = correct ? last : last + (row % 2 === 0 ? 5 : -5);
      const answer = recordAnswer(last, correct);
      return {
        parameters: { first, second, record },
        branch: correct ? "내각 기록이 맞음" : "내각 기록을 고쳐야 함",
        content: tex`삼각형 $${abc}$의 내각을 잰 기록에서 $${bac}=${deg(first)}$, $${atB}=${deg(second)}$는 정확하다. 같은 기록에 $${acb}=${deg(record)}$라고 적혀 있다. $${acb}$의 바른 값을 구하고, 마지막 기록이 맞는지 세 내각의 관계를 이용하여 설명하시오.`,
        figureSpec: triangleFigure(second, last, false),
        ...response(
          answer,
          tex`삼각형 $${abc}$의 세 내각은 $${bac}$, $${atB}$, $${acb}$이다.`,
          mark(
            tex`삼각형의 세 내각의 크기의 합은 $${deg(180)}$이다. 앞의 두 각은 정확한 값이므로 $${deg(first)}+${deg(second)}+${acb}=${deg(180)}$이 성립한다.`,
            "삼각형의 세 내각의 크기의 합이 평각임을 바르게 썼다.",
            "두 각의 합과 나머지 한 각을 더하면 평각이 된다고 써도 된다.",
            "외각을 세 내각에 포함시켰다.",
          ),
          tex`이미 알고 있는 두 내각의 합은 $${deg(first)}+${deg(second)}=${deg(first + second)}$이다.`,
          mark(
            tex`따라서 $${acb}=${deg(180)}-${deg(first + second)}=${deg(last)}$이다. 마지막에 적힌 $${deg(record)}$는 이 값과 ${correct ? "같다" : "다르다"}.`,
            "평각에서 확인한 두 내각의 합을 빼어 나머지 내각을 바르게 구했다.",
            "기록값을 넣은 합을 확인한 뒤 평각이 되도록 다시 계산해도 된다.",
            "이미 알고 있는 두 내각의 합을 그대로 나머지 내각으로 썼다.",
          ),
          answer,
        ),
      };
    }),
  ),
  solve(content, figure) {
    const { second, last, correct } = readRecord(content);
    requireCondition(
      stableStringify(figure) ===
        stableStringify(triangleFigure(second, last, false)),
    );
    return recordAnswer(last, correct);
  },
  methodEvidence(content) {
    const { first, second, last } = readRecord(content);
    return [
      [`${deg(first)}+${deg(second)}+${acb}=${deg(180)}`],
      [`${acb}=${deg(180)}-${deg(first + second)}=${deg(last)}`],
    ];
  },
};

function exteriorAnswer(exterior: string, interior: number) {
  return `두 각 중 $${exterior}$가 꼭짓점 $${B}$의 외각이며 크기는 $${deg(180 - interior)}$이다.`;
}

function readExterior(content: string) {
  const [interior, first, second] = read(
    content,
    /^삼각형 \$\\mathrm\{ABC\}\$에서 선분 \$\\overline\{\\mathrm\{AB\}\}\$를 \$\\mathrm\{B\}\$ 쪽으로 연장한 곳에 점 \$\\mathrm\{D\}\$, 선분 \$\\overline\{\\mathrm\{CB\}\}\$를 \$\\mathrm\{B\}\$ 쪽으로 연장한 곳에 점 \$\\mathrm\{E\}\$가 있다\. \$\\angle\s*\\mathrm\{ABC\}=(\d+)\^\{\\circ\}\$일 때 \$\\angle\s*\\mathrm\{(DBC|ABE|DBE)\}\$와 \$\\angle\s*\\mathrm\{(DBC|ABE|DBE)\}\$ 중 꼭짓점 \$\\mathrm\{B\}\$의 외각을 골라 그 크기를 구하시오\. 삼각형의 변과 그 연장선으로 외각을 고른 이유를 설명하시오\.$/,
  );
  const given = Number(interior);
  requireCondition(given >= 30 && given <= 60 && given % 2 === 0);
  const exterior = only([first, second].filter((key) => key !== "DBE"));
  requireCondition([first, second].includes("DBE"));
  return { interior: given, exterior, atRight: exterior === "DBC" ? 47 : 53 };
}

const adjacentExterior: ReasoningFamily = {
  id: "reasoning-m1-basic-triangle-adjacent-exterior",
  grade: "중1",
  section,
  difficulty: "기본",
  directSelectionOnly: true,
  geometryPoints: "ABCDE",
  title: "삼각형의 변을 포함하는 외각과 이웃한 내각 찾기",
  insight:
    "두 연장선만으로 생긴 각과 한 변을 포함하는 외각을 가린다. 외각과 이웃한 내각이 이루는 평각에서 외각의 크기를 구한다.",
  cases: range(15, 30).flatMap((value) =>
    [true, false].map((extendAB) => {
      const interior = value * 2;
      const exterior = extendAB ? dbc : abe;
      const [first, second] =
        value % 2 === 0 ? [exterior, dbe] : [dbe, exterior];
      const supplementary = 180 - interior;
      const answer = exteriorAnswer(exterior, interior);
      return {
        parameters: { interior, extendAB },
        branch: extendAB ? "선분 AB의 연장과 변 BC" : "선분 CB의 연장과 변 AB",
        content: tex`삼각형 $${abc}$에서 선분 $${ab}$를 $${B}$ 쪽으로 연장한 곳에 점 $${D}$, 선분 $${cb}$를 $${B}$ 쪽으로 연장한 곳에 점 $${E}$가 있다. $${atB}=${deg(interior)}$일 때 $${first}$와 $${second}$ 중 꼭짓점 $${B}$의 외각을 골라 그 크기를 구하시오. 삼각형의 변과 그 연장선으로 외각을 고른 이유를 설명하시오.`,
        figureSpec: triangleFigure(interior, extendAB ? 47 : 53, true),
        ...response(
          answer,
          tex`삼각형의 한 외각은 한 변과 그에 이웃한 다른 변의 연장선이 이루는 각이다.`,
          mark(
            tex`$${exterior}$는 변 $${extendAB ? bc : ab}$와, 변 $${extendAB ? ab : cb}$를 $${B}$ 쪽으로 연장해 얻은 반직선 $${extendAB ? bd : be}$가 이루는 각이다. 두 각의 후보 중 $${dbe}$는 두 연장선으로만 이루어져 삼각형의 변을 한쪽에 포함하지 않는다. 따라서 외각은 $${exterior}$이다.`,
            "삼각형의 변을 한쪽에 포함하는 각을 바르게 골랐거나, 두 연장선만으로 생긴 각을 구별했다.",
            "고른 외각과 내각이 어느 변을 공유하는지 설명해도 된다.",
            "삼각형 밖에 그려진 각을 모두 외각으로 보았다.",
          ),
          tex`점 $${extendAB ? A : C}$, 점 $${B}$, 점 $${extendAB ? D : E}$는 이 순서로 한 직선 위에 있다. 따라서 $${exterior}$와 이웃한 내각 $${atB}$는 그 직선의 한쪽에서 평각을 이룬다.`,
          mark(
            tex`두 각의 합은 $${deg(180)}$이다. 따라서 $${exterior}=${deg(180)}-${deg(interior)}=${deg(supplementary)}$이다.`,
            "이웃한 내각과 외각의 합이 평각임을 쓰거나, 평각에서 주어진 각을 빼는 식을 바르게 세웠다.",
            "고른 외각을 미지수로 놓고 평각을 만드는 덧셈식을 세워도 된다.",
            "이웃한 내각과 외각의 크기를 같다고 했다.",
          ),
          answer,
        ),
      };
    }),
  ),
  solve(content, figure) {
    const { interior, exterior, atRight } = readExterior(content);
    requireCondition(
      stableStringify(figure) ===
        stableStringify(triangleFigure(interior, atRight, true)),
    );
    return exteriorAnswer(angle(exterior), interior);
  },
  methodEvidence(content) {
    const { interior, exterior } = readExterior(content);
    return [
      [`외각은 $${angle(exterior)}$`],
      [
        `${angle(exterior)}=${deg(180)}-${deg(interior)}=${deg(180 - interior)}`,
      ],
    ];
  },
};

export const m1BasicTriangleAngles = [interiorRecord, adjacentExterior];
