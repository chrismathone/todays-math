import { stableStringify } from "../../identity";
import { roman, segment } from "./challenge/notation";
import { mark, requireCondition } from "./foundations/shared";
import { range, response } from "./lessons/shared";
import type { ReasoningFamily } from "./types";

const section = "삼각형에서 평행선 사이의 선분의 길이의 비";
const tex = String.raw;
const [A, B, C, D, E, F, G] = Array.from("ABCDEFG", roman);
const [ab, ac, ad, ae, af, ag, bc, de, df, eg, fb, fg] = [
  "AB",
  "AC",
  "AD",
  "AE",
  "AF",
  "AG",
  "BC",
  "DE",
  "DF",
  "EG",
  "FB",
  "FG",
].map(segment);
const [abc, ade, afg] = ["ABC", "ADE", "AFG"].map(
  (name) => tex`\triangle ${roman(name)}`,
);
const frac = (top: string | number, bottom: string | number) =>
  tex`\frac{${top}}{${bottom}}`;
const [adRatio, aeRatio, afRatio, agRatio, dfRatio, egRatio, deRatio, fgRatio] =
  [
    [ad, ab],
    [ae, ac],
    [af, ab],
    [ag, ac],
    [df, ab],
    [eg, ac],
    [de, bc],
    [fg, bc],
  ].map(([top, bottom]) => frac(top!, bottom!));

function readLength(content: string, name: string) {
  const fragment = segment(name) + "=";
  const index = content.indexOf(fragment);
  const match =
    index < 0 ? null : /^(\d+)\$/.exec(content.slice(index + fragment.length));
  return Number(match?.[1]);
}

function shiftPrompt(
  left: number,
  right: number,
  shiftLeft: number,
  shiftRight: number,
) {
  return tex`$${abc}$에서 세 꼭짓점은 한 직선 위에 있지 않다. 변 $${ab}$ 위의 점은 $${A},\,\! ${D},\,\! ${F},\,\! ${B}$의 순서로, 변 $${ac}$ 위의 점은 $${A},\,\! ${E},\,\! ${G},\,\! ${C}$의 순서로 놓여 있다. $${de}\parallel ${bc}$이고 $${ab}=${left}$, $${ac}=${right}$, $${df}=${shiftLeft}$, $${eg}=${shiftRight}$이다. $${afRatio}$와 $${agRatio}$의 크기를 비교하고, $${fg}$가 $${bc}$와 평행한지 설명하시오.`;
}

function shiftAnswer(compare: string) {
  const relation = compare === "=" ? "평행하다" : "평행하지 않다";
  return tex`$${afRatio}${compare}${agRatio}$이고, $${fg}$는 $${bc}$와 ${relation}.`;
}

function comparison(delta: number) {
  return delta === 0 ? "=" : delta < 0 ? "<" : ">";
}

function readShift(content: string) {
  const [left, right, shiftLeft, shiftRight] = ["AB", "AC", "DF", "EG"].map(
    (name) => readLength(content, name),
  ) as [number, number, number, number];
  requireCondition(
    left > shiftLeft &&
      shiftLeft > 0 &&
      right > shiftRight &&
      shiftRight > 0 &&
      content === shiftPrompt(left, right, shiftLeft, shiftRight),
  );
  return { left, right, shiftLeft, shiftRight };
}

const compareMovesOnBothSides: ReasoningFamily = {
  id: "reasoning-m2-basic-triangle-parallel-compare-endpoint-moves",
  grade: "중2",
  section,
  difficulty: "기본",
  directSelectionOnly: true,
  geometryPoints: "ABCDEFG",
  title: "평행한 선분의 두 끝을 옮긴 뒤 평행 판정하기",
  insight:
    "처음 두 점의 비율이 같음을 이용해 위치를 몰라도 양쪽 이동 거리가 각 변에서 차지하는 비율로 평행을 판단한다.",
  cases: range(3, 8).flatMap((unit) =>
    [1, 2].flatMap((step) =>
      [-1, 0, 1].map((offset) => {
        const left = 4 * unit;
        const right = 6 * unit;
        const shiftLeft = 2 * step;
        const shiftRight = 3 * step + offset;
        const sign = comparison(-offset);
        const answer = shiftAnswer(sign);
        return {
          parameters: { left, right, shiftLeft, shiftRight },
          branch:
            offset < 0
              ? "왼쪽의 이동 비율이 큼"
              : offset > 0
                ? "오른쪽의 이동 비율이 큼"
                : "이동 비율이 같음",
          content: shiftPrompt(left, right, shiftLeft, shiftRight),
          ...response(
            answer,
            tex`$${de}$와 $${bc}$가 평행하여 대응하는 동위각이 같고 꼭짓각을 공유하므로, $${ade}$와 $${abc}$는 두 각의 크기가 각각 같은 닮은 삼각형이다.`,
            mark(
              tex`따라서 처음 두 점에 대해 $${adRatio}=${aeRatio}$이다. 점의 순서에 따라 $${af}=${ad}+${df}$, $${ag}=${ae}+${eg}$이므로 $${afRatio}=${adRatio}+${dfRatio}$, $${agRatio}=${aeRatio}+${egRatio}$이다. 처음 비율이 같으므로 각 변의 전체 길이에 대한 이동 비율만 비교하면 된다.`,
              "처음 두 점의 비율이 같다고 했거나, 한쪽에서 새 길이를 처음 길이와 이동한 길이의 합으로 올바르게 나타냈다.",
              "새 비율 두 개의 차에서 처음 비율이 서로 지워짐을 보여도 된다.",
              "옮긴 거리를 각 변의 전체 길이로 나누지 않고 거리가 같아야 평행하다고 보았다.",
            ),
            mark(
              tex`이동 비율은 각각 $${dfRatio}=${frac(shiftLeft, left)}$, $${egRatio}=${frac(shiftRight, right)}$이다. 분모가 모두 양수이므로 $${shiftLeft}\times ${right}=${shiftLeft * right}$와 $${shiftRight}\times ${left}=${shiftRight * left}$를 비교하면 $${frac(shiftLeft, left)}${sign}${frac(shiftRight, right)}$이다. 두 비율에 같은 처음 비율을 각각 더해도 대소 관계가 그대로이므로 $${afRatio}${sign}${agRatio}$이다. 두 점은 각각 두 변의 양 끝점 사이에 있으므로, 꼭짓점부터 잰 부분과 전체의 비가 같을 때에만 두 점을 이은 선분이 밑변과 평행하다.`,
              "이동 비율을 비교하여 새 위치의 비율이 어느 쪽이 큰지 또는 같은지 바르게 판단했다.",
              "교차곱 대신 통분이나 약분으로 두 이동 비율을 비교해도 된다.",
              "한쪽에는 이동 비율을 더하고 다른 쪽에서는 빼서 비교했다.",
            ),
            tex`이 경우에는 두 새 위치의 비가 ${sign === "=" ? "같으므로" : "다르므로"} $${fg}$가 $${bc}$와 ${sign === "=" ? "평행하다" : "평행하지 않다"}.`,
            answer,
          ),
        };
      }),
    ),
  ),
  solve(content) {
    const { left, right, shiftLeft, shiftRight } = readShift(content);
    return shiftAnswer(comparison(shiftLeft * right - shiftRight * left));
  },
  methodEvidence(content) {
    const { left, right, shiftLeft, shiftRight } = readShift(content);
    return [
      [
        tex`${adRatio}=${aeRatio}`,
        tex`${af}=${ad}+${df}`,
        tex`${ag}=${ae}+${eg}`,
      ],
      [
        frac(shiftLeft, left),
        frac(shiftRight, right),
        tex`${shiftLeft}\times ${right}=${shiftLeft * right}`,
        "같을 때에만",
      ],
    ];
  },
};

interface BarReadings {
  upper: number;
  middle: number;
  base: number;
}

function barsFigure(readings: BarReadings) {
  // One exact realization of the measurements uses a common excess of 3.
  const upper = readings.upper - 3;
  const middle = readings.middle - 3;
  const base = readings.base - 3;
  return {
    version: 2,
    style: { padding: 16, font_size: 18 },
    points: {
      A: [0, -12 * base],
      B: [-6 * base, 0],
      C: [8 * base, 0],
      D: [-6 * upper, -12 * (base - upper)],
      E: [8 * upper, -12 * (base - upper)],
      F: [-6 * middle, -12 * (base - middle)],
      G: [8 * middle, -12 * (base - middle)],
    },
    labels: {
      A: { text: "A", dx: 0, dy: -12 },
      B: { text: "B", dx: -11, dy: 9 },
      C: { text: "C", dx: 11, dy: 9 },
      D: { text: "D", dx: -24, dy: 0 },
      E: { text: "E", dx: 24, dy: 0 },
      F: { text: "F", dx: -24, dy: 0 },
      G: { text: "G", dx: 24, dy: 0 },
    },
    segments: {
      AB: ["A", "B"],
      AC: ["A", "C"],
      DE: ["D", "E"],
      FG: ["F", "G"],
      BC: ["B", "C"],
    },
  };
}

function barsPrompt({ upper, middle, base }: BarReadings) {
  return tex`$${abc}$에서 세 꼭짓점은 한 직선 위에 있지 않다. 변 $${ab}$ 위의 점은 $${A},\,\! ${D},\,\! ${F},\,\! ${B}$의 순서로 놓여 있다. 점 $${D}$와 $${F}$에서 각각 변 $${bc}$와 평행한 직선을 그었다. 이 두 직선이 변 $${ac}$와 만나는 점을 차례로 $${E}$와 $${G}$라 한다. 세 선분 $${de}$, $${fg}$, $${bc}$의 길이를 기록할 때 실제 길이에 똑같은 양을 더해 적었다. 기록된 세 길이는 차례로 $${upper}$, $${middle}$, $${base}$이다. 더한 양을 몰라도 $${df}:${fb}$를 알 수 있는 이유를 설명하고, 그 비를 가장 간단한 자연수의 비로 구하시오.`;
}

function barAnswer(first: number, second: number) {
  const divisor = range(1, Math.min(first, second))
    .filter((value) => first % value === 0 && second % value === 0)
    .at(-1)!;
  return tex`$${df}:${fb}=${first / divisor}:${second / divisor}$이다.`;
}

function readBars(content: string): BarReadings {
  const [, first, second, third] =
    /기록된 세 길이는 차례로 \$(\d+)\$, \$(\d+)\$, \$(\d+)\$이다\./.exec(
      content,
    ) ?? [];
  const readings = {
    upper: Number(first),
    middle: Number(second),
    base: Number(third),
  };
  requireCondition(
    readings.upper > 3 &&
      readings.upper < readings.middle &&
      readings.middle < readings.base &&
      content === barsPrompt(readings),
  );
  return readings;
}

const inferGapsFromRecordedLengths: ReasoningFamily = {
  id: "reasoning-m2-basic-triangle-parallel-cancel-common-reading-offset",
  grade: "중2",
  section,
  difficulty: "기본",
  directSelectionOnly: true,
  geometryPoints: "ABCDEFG",
  title: "같은 양이 더해진 길이 기록으로 선분의 비 구하기",
  insight:
    "꼭짓점에서의 길이에 일정한 비로 대응하는 세 평행선의 길이에서, 기록에 공통으로 더해진 양을 두 차로 없앤다.",
  cases: range(6, 13).flatMap((inner) =>
    [2, 3].flatMap((unit) =>
      [true, false].map((firstShorter) => {
        const first = (firstShorter ? 1 : 2) * unit;
        const second = (firstShorter ? 2 : 1) * unit;
        const readings = {
          upper: inner + 3,
          middle: inner + first + 3,
          base: inner + first + second + 3,
        };
        const { upper, middle, base } = readings;
        const answer = barAnswer(first, second);
        return {
          parameters: { upper, middle, base },
          branch: firstShorter ? "첫 간격이 더 짧음" : "둘째 간격이 더 짧음",
          content: barsPrompt(readings),
          figureSpec: barsFigure(readings),
          ...response(
            answer,
            tex`$${de}$와 $${fg}$는 모두 $${bc}$와 평행하다. 따라서 대응하는 동위각이 각각 같고 꼭짓점 $${A}$의 각이 공통이므로, $${ade}$와 $${afg}$는 각각 $${abc}$와 닮았다.`,
            mark(
              tex`닮은 삼각형의 대응변의 길이의 비를 쓰면 $${deRatio}=${adRatio}$이고 $${fgRatio}=${afRatio}$이다. 따라서 $${ad}$, $${af}$, $${ab}$에 같은 양의 수 $k=${frac(bc, ab)}$를 곱하면 각각 $${de}$, $${fg}$, $${bc}$가 된다. 이웃한 두 길이의 차를 내면 $${fg}-${de}=k(${af}-${ad})=k${df}$이고, $${bc}-${fg}=k(${ab}-${af})=k${fb}$이다.`,
              "한 쌍의 닮은 삼각형에서 대응변의 비를 올바르게 쓰거나, 두 간격 중 한쪽이 평행한 선분 길이의 차에 대응함을 설명했다.",
              "두 간격을 평행한 선분의 길이 차에 같은 비율을 곱해 나타내어도 된다.",
              "꼭짓점에서 잰 전체 길이와 이웃한 두 점 사이의 간격을 곧바로 서로 대응시켰다.",
            ),
            mark(
              tex`기록에 똑같이 더한 양을 $t$라 하면 실제 길이의 차는 $${fg}-${de}=(${middle}-t)-(${upper}-t)=${middle}-${upper}=${first}$와 $${bc}-${fg}=(${base}-t)-(${middle}-t)=${base}-${middle}=${second}$이다. 똑같이 더한 양은 빼는 과정에서 사라진다.`,
              "기록된 길이에서 이웃한 두 값의 차를 한 번 올바르게 구하거나, 같은 양을 더했으므로 길이 차가 유지된다고 설명했다.",
              "기록된 길이에서 같은 양을 빼어도 두 길이의 차는 변하지 않는다고 설명해도 된다.",
              "차를 구하기 전에 기록된 세 길이를 각각 비례하는 길이로 보았다.",
            ),
            tex`두 실제 길이의 차는 각각 $${df}$와 $${fb}$의 $k$배이다. 같은 양의 수를 곱해도 비는 변하지 않으므로 $${df}:${fb}=${first}:${second}$이다.`,
            answer,
          ),
        };
      }),
    ),
  ),
  solve(content, figure) {
    const readings = readBars(content);
    requireCondition(
      stableStringify(figure) === stableStringify(barsFigure(readings)),
    );
    const total = readings.base - readings.upper;
    const first = readings.middle - readings.upper;
    return barAnswer(first, total - first);
  },
  methodEvidence(content) {
    const { upper, middle, base } = readBars(content);
    return [
      [
        tex`${deRatio}=${adRatio}`,
        tex`${fgRatio}=${afRatio}`,
        tex`k(${af}-${ad})=k${df}`,
        tex`k(${ab}-${af})=k${fb}`,
      ],
      [
        tex`(${middle}-t)-(${upper}-t)=${middle}-${upper}=${middle - upper}`,
        tex`(${base}-t)-(${middle}-t)=${base}-${middle}=${base - middle}`,
      ],
    ];
  },
};

export const m2BasicTriangleParallel = [
  compareMovesOnBothSides,
  inferGapsFromRecordedLengths,
];
