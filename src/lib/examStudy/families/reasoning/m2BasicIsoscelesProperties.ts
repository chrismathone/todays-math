import { stableStringify } from "../../identity";
import { mark, requireCondition } from "./foundations/shared";
import { range, response } from "./lessons/shared";
import { angle, deg, roman, segment, triangle } from "./m2Plane/common";
import type { ReasoningFamily } from "./types";

const section = "이등변삼각형의 성질";
const tex = String.raw;
const [B, C, D, E] = [..."BCDE"].map(roman);
const [ab, ac, bc, bd, ce] = ["AB", "AC", "BC", "BD", "CE"].map(segment);
const [abd, abc, bca, bac] = ["ABD", "ABC", "BCA", "BAC"].map(angle);
const cm = (value: number) => tex`${value}\,\mathrm{cm}`;

function exteriorPrompt(exterior: number, interior: number, length: number) {
  return tex`삼각형 $${roman("ABC")}$에서 점 $${D}$, $${B}$, $${C}$가 이 순서로 한 직선 위에 있다. $${abd}=${deg(exterior)}$, $${bca}=${deg(interior)}$, $${ab}=${cm(length)}$이다. 두 변 $${ab}$와 $${ac}$의 길이가 같은지 근거를 들어 판단하시오. 같다면 $${ac}$의 길이도 구하시오.`;
}

function exteriorAnswer(equal: boolean, length: number) {
  return equal
    ? tex`두 변의 길이는 같고 $${ac}=${cm(length)}$이다.`
    : tex`두 변 $${ab}$와 $${ac}$의 길이는 서로 다르다.`;
}

function readExterior(content: string) {
  const [exterior, atC] = [...content.matchAll(/=(\d+)\^\{\\circ\}\$/g)].map(
    ([, value]) => Number(value),
  );
  const [, value] = /=(\d+)\\,\\mathrm\{cm\}\$/.exec(content) ?? [];
  const length = Number(value);
  requireCondition(
    exterior !== undefined &&
      atC !== undefined &&
      atC > 0 &&
      exterior > atC &&
      exterior < 180 &&
      length > 0 &&
      content === exteriorPrompt(exterior, atC, length),
  );
  return { exterior, atC, length, atB: 180 - exterior };
}

const exteriorInterior: ReasoningFamily = {
  id: "reasoning-m2-basic-isosceles-exterior-record",
  grade: "중2",
  section,
  difficulty: "기본",
  directSelectionOnly: true,
  geometryPoints: "ABCD",
  title: "외각을 내각으로 바꾸어 같은 변 판정하기",
  insight:
    "한쪽 외각을 이웃한 내각으로 바꾼 뒤 맞은편 두 내각을 비교하여 지정된 두 변의 길이가 같은지 판정한다.",
  cases: range(0, 15).flatMap((i) =>
    [true, false].map((equal) => {
      const exterior = 108 + i;
      const atB = 180 - exterior;
      const atC = atB + (equal ? 0 : i % 2 === 0 ? 8 : -7);
      const length = 8 + (i % 5);
      const answer = exteriorAnswer(equal, length);
      return {
        parameters: { exterior, atC, length },
        branch: equal
          ? "두 내각이 같아 두 변의 길이 복원"
          : "두 내각이 달라 같은 변 제외",
        content: exteriorPrompt(exterior, atC, length),
        ...response(
          answer,
          tex`점 $${B}$에서 점 $${D}$와 점 $${C}$로 향하는 반직선은 서로 반대 방향이다.`,
          mark(
            tex`$${abd}$와 $${abc}$는 이웃하여 평각을 이루므로 $${abc}=${deg(180)}-${deg(exterior)}=${deg(atB)}$이다.`,
            "외각과 이웃한 내각의 합이 평각이라고 설명했다.",
            "반직선 두 개가 한 직선을 이룬다는 근거로 내각을 구해도 된다.",
            "기록된 외각을 삼각형의 내각으로 사용했다.",
          ),
          tex`변 $${ab}$와 마주 보는 내각은 $${bca}$이고, 변 $${ac}$와 마주 보는 내각은 $${abc}$이다.`,
          mark(
            equal
              ? tex`두 내각은 모두 $${deg(atC)}$로 같다. 크기가 같은 두 내각의 맞은편에 있는 변의 길이는 같으므로 $${ab}=${ac}$이다.`
              : tex`$${abc}=${deg(atB)}$이고 $${bca}=${deg(atC)}$로 서로 다르다. 두 변 $${ab}$와 $${ac}$의 길이가 같다면 이 각들이 두 밑각이 되어 서로 같아야 한다. 실제로 두 각이 다르므로 두 변의 길이도 다르다.`,
            "두 내각을 정확히 비교하거나, 비교하는 내각이 두 변의 맞은편에 있음을 밝혔다.",
            "크기가 같은 두 내각이 있는 삼각형의 조건이나, 이등변삼각형의 두 밑각이 같다는 성질을 경우에 맞게 사용해도 된다.",
            "서로 다른 두 내각을 보고도 두 변의 길이가 같다고 판단했다.",
          ),
          answer,
        ),
      };
    }),
  ),
  solve(content, figure) {
    requireCondition(figure === undefined);
    const { exterior, atC, length } = readExterior(content);
    return exteriorAnswer(exterior + atC === 180, length);
  },
  methodEvidence(content) {
    const { exterior, atB, atC } = readExterior(content);
    return [
      [tex`${deg(180)}-${deg(exterior)}=${deg(atB)}`],
      [deg(atC), atB === atC ? tex`${ab}=${ac}` : "두 변의 길이도 다르다"],
    ];
  },
};

function candidateFigure(base: number, left: number, right: number) {
  const half = base / 2;
  return {
    version: 2,
    style: { padding: 16, font_size: 17 },
    points: {
      A: { x: 10 * half, y: -Math.max(76, 9 * half), dot: true },
      B: { x: 0, y: 0, dot: true },
      C: { x: 10 * base, y: 0, dot: true },
      D: { x: 10 * left, y: 0, dot: true },
      E: { x: 10 * (base - right), y: 0, dot: true },
    },
    segments: {
      AB: ["A", "B"],
      AC: ["A", "C"],
      BC: ["B", "C"],
      AD: ["A", "D"],
      AE: ["A", "E"],
    },
    labels: {
      A: { text: "A", position: "N" },
      B: { text: "B", position: "SW" },
      C: { text: "C", position: "SE" },
      D: { text: "D", position: "S" },
      E: { text: "E", position: "S" },
    },
  };
}

function bisectPrompt(base: number, left: number, right: number) {
  return tex`$${ab}=${ac}$인 $${triangle("ABC")}$에서 점 $${D}$와 점 $${E}$는 밑변 $${bc}$의 내부에 있고 점의 순서는 $${B}$, $${D}$, $${E}$, $${C}$이다. $${bc}=${cm(base)}$, $${bd}=${cm(left)}$, $${ce}=${cm(right)}$이다. 선분 $${segment("AD")}$와 선분 $${segment("AE")}$ 중 $${bac}$를 이등분하는 것을 고르시오. 고른 선분에 대해서는 같은 길이와 삼각형의 합동을 이용하고, 다른 선분이 이등분하지 않는 이유도 설명하시오.`;
}

function bisectAnswer(target: string) {
  return tex`$${bac}$를 이등분하는 것은 선분 $${segment("A" + target)}$이다.`;
}

function readCandidates(content: string) {
  const [base, left, right] = [
    ...content.matchAll(/=(\d+)\\,\\mathrm\{cm\}\$/g),
  ].map(([, value]) => Number(value));
  requireCondition(
    base !== undefined &&
      left !== undefined &&
      right !== undefined &&
      left > 0 &&
      right > 0 &&
      left + right < base &&
      content === bisectPrompt(base, left, right),
  );
  const half = base / 2;
  const positions = [
    ["D", left],
    ["E", base - right],
  ] as const;
  const matches = positions.filter(([, position]) => position === half);
  requireCondition(matches.length === 1);
  return { base, left, right, half, target: matches[0]![0] };
}

const bisectByMidpoint: ReasoningFamily = {
  id: "reasoning-m2-basic-isosceles-two-bisector-candidates",
  grade: "중2",
  section,
  difficulty: "기본",
  directSelectionOnly: true,
  geometryPoints: "ABCDE",
  title: "중점을 찾아 합동으로 이등분선 판정하기",
  insight:
    "두 후보점을 밑변의 같은 쪽 끝에서 비교해 중점을 찾고, 세 변의 길이를 이용한 합동과 이등분선이 갖추어야 할 조건을 각각 적용한다.",
  cases: range(4, 19).flatMap((half) =>
    [true, false].map((first) => {
      const base = 2 * half;
      const left = first ? half : half - 2;
      const right = first ? half - 2 : half;
      const target = first ? "D" : "E";
      const other = first ? "E" : "D";
      const answer = bisectAnswer(target);
      const ax = segment("A" + target);
      const bx = segment("B" + target);
      const xc = segment(target + "C");
      return {
        parameters: { base, left, right },
        branch: first ? "D가 중점" : "E가 중점",
        content: bisectPrompt(base, left, right),
        figureSpec: candidateFigure(base, left, right),
        ...response(
          answer,
          "밑변의 두 후보점을 같은 쪽 끝에서 재면 중점을 찾을 수 있다.",
          "이등변삼각형의 꼭지각 이등분선은 밑변을 이등분하므로 중점이 아닌 점으로 그은 선분은 후보에서 제외할 수 있다.",
          mark(
            tex`밑변의 절반은 $${base}\div2=${half}$센티미터이다. 점 $${B}$에서 재면 $${bd}=${cm(left)}$이고 $${segment("BE")}=${base}-${right}=${cm(base - right)}$이다. 따라서 점 $${roman(target)}$만 중점이므로 $${bx}=${xc}$이다. 점 $${roman(other)}$는 중점이 아니므로 선분 $${segment("A" + other)}$는 꼭지각을 이등분하지 않는다.`,
            "밑변의 절반 또는 점 B에서 점 E까지의 거리를 바르게 구했다.",
            "두 후보에서 밑변의 양 끝까지의 거리가 같은지 각각 비교해도 된다.",
            "서로 다른 쪽 끝에서 잰 두 거리를 모두 점 B에서 잰 거리로 읽었다.",
          ),
          mark(
            tex`$${triangle("AB" + target)}$와 $${triangle("AC" + target)}$에서 $${ab}=${ac}$, $${bx}=${xc}$이고 $${ax}$는 공통인 변이다. 따라서 두 삼각형이 $\mathrm{SSS}$ 합동이고, 대응하는 각이므로 $${angle("BA" + target)}=${angle("CA" + target)}$이다.`,
            "공통인 변을 포함해 대응하는 세 변의 길이가 각각 같음을 설명하거나, 합동에서 대응하는 두 각을 바르게 골랐다.",
            "두 삼각형의 대응 관계를 변별로 적은 뒤 같은 꼭짓점에서 대응하는 각을 짚어도 된다.",
            "증명하려는 각의 같음을 합동의 근거로 사용했다.",
          ),
          answer,
        ),
      };
    }),
  ),
  solve(content, figure) {
    const { base, left, right, target } = readCandidates(content);
    requireCondition(
      stableStringify(figure) ===
        stableStringify(candidateFigure(base, left, right)),
    );
    return bisectAnswer(target);
  },
  methodEvidence(content) {
    const { base, right, half, target } = readCandidates(content);
    return [
      [
        tex`${base}\div2=${half}`,
        tex`${segment("BE")}=${base}-${right}=${cm(base - right)}`,
      ],
      [
        tex`${segment("B" + target)}=${segment(target + "C")}`,
        tex`\mathrm{SSS}`,
        tex`${angle("BA" + target)}=${angle("CA" + target)}`,
      ],
    ];
  },
};

export const m2BasicIsoscelesProperties = [exteriorInterior, bisectByMidpoint];
