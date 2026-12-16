import { stableStringify } from "../../identity";
import { mark, requireCondition } from "./foundations/shared";
import { range, response } from "./lessons/shared";
import { angle, line, roman, segment } from "./m3Cyclic/shared";
import type { ReasoningFamily } from "./types";

const section = "피타고라스 정리";
const tex = String.raw;
const [A, B, C, D, E] = [..."ABCDE"].map(roman);
const [ab, ac, ad, ae, bc, bd, be, cd, ce] = [
  "AB",
  "AC",
  "AD",
  "AE",
  "BC",
  "BD",
  "BE",
  "CD",
  "CE",
].map(segment);
const acLine = line("AC");
const bac = angle("BAC");
const cbe = angle("CBE");

function measurements(content: string) {
  return [...content.matchAll(/=(\d+)\$|\$(\d+)\$/g)].map(([, first, second]) =>
    Number(first ?? second),
  );
}

function extensionFigure(
  horizontal: number,
  vertical: number,
  extension: number,
) {
  const scale = 144 / (Math.max(horizontal, vertical) + extension);
  return {
    version: 2,
    style: { font_size: 16, padding: 16 },
    points: {
      A: [0, 0],
      B: [scale * horizontal, 0],
      C: [0, -scale * vertical],
      D: [scale * (horizontal + extension), 0],
      E: [0, -scale * (vertical + extension)],
    },
    segments: {
      AB: ["A", "B"],
      BD: ["B", "D"],
      AC: ["A", "C"],
      CE: ["C", "E"],
      BC: ["B", "C"],
      CD: ["C", "D"],
      BE: ["B", "E"],
    },
    labels: {
      A: { text: "A", position: "SW" },
      B: { text: "B", position: "S" },
      C: { text: "C", position: "W" },
      D: { text: "D", position: "SE" },
      E: { text: "E", position: "NW" },
    },
    angles: {
      rightA: { vertex: "A", points: ["B", "C"], right: true, radius: 11 },
    },
  };
}

function extensionPrompt(
  horizontal: number,
  vertical: number,
  extension: number,
) {
  return tex`직각삼각형 $${roman("ABC")}$에서 $${bac}=90^\circ$, $${ab}=${horizontal}$, $${ac}=${vertical}$이다. 변 $${ab}$를 점 $${B}$ 쪽으로, 변 $${ac}$를 점 $${C}$ 쪽으로 각각 연장하여 점 $${D}$와 점 $${E}$를 잡았다. $${bd}=${ce}=${extension}$이다. $${bc}^2$에 비해 $${cd}^2$과 $${be}^2$이 각각 얼마나 증가했는지 구하고, 선분 $${cd}$와 $${be}$ 중 어느 쪽이 더 긴지 이유를 설명하시오. 두 길이가 같으면 같다고 쓰시오.`;
}

function extensionDecision(difference: number) {
  if (difference === 0) return tex`선분 $${cd}$와 $${be}$의 길이는 같다.`;
  return tex`선분 $${difference > 0 ? cd : be}$의 길이가 더 길다.`;
}

function extensionAnswer(firstIncrease: number, secondIncrease: number) {
  return tex`$${cd}^2$은 $${firstIncrease}$, $${be}^2$은 $${secondIncrease}$ 증가했다. ${extensionDecision(firstIncrease - secondIncrease)}`;
}

function readExtension(content: string) {
  const [horizontal, vertical, extension] = measurements(content);
  requireCondition(
    horizontal > 0 &&
      vertical > 0 &&
      extension > 0 &&
      content === extensionPrompt(horizontal, vertical, extension),
  );
  return { horizontal, vertical, extension };
}

const compareHypotenuseGrowth: ReasoningFamily = {
  id: "reasoning-m2-basic-pythagoras-compare-extension-growth",
  grade: "중2",
  section,
  difficulty: "기본",
  directSelectionOnly: true,
  geometryPoints: "ABCDE",
  title: "두 직각변을 각각 늘려 빗변 제곱의 증가량 비교하기",
  insight:
    "각각 한 직각변만 바꾼 직각삼각형을 처음 삼각형과 비교하고, 공통인 제곱 항을 빼서 길이 순서를 판단한다.",
  cases: (
    [
      [3, 4],
      [4, 3],
      [4, 4],
      [4, 6],
      [6, 4],
      [5, 5],
      [5, 7],
      [7, 5],
    ] as const
  ).flatMap(([horizontal, vertical]) =>
    range(2, 5).map((extension) => {
      const longHorizontal = horizontal + extension;
      const longVertical = vertical + extension;
      const firstIncrease = longHorizontal ** 2 - horizontal ** 2;
      const secondIncrease = longVertical ** 2 - vertical ** 2;
      const decision = extensionDecision(firstIncrease - secondIncrease);
      return {
        parameters: { horizontal, vertical, extension },
        branch:
          horizontal === vertical
            ? "두 선분의 길이가 같음"
            : horizontal > vertical
              ? "CD가 더 김"
              : "BE가 더 김",
        content: extensionPrompt(horizontal, vertical, extension),
        figureSpec: extensionFigure(horizontal, vertical, extension),
        ...response(
          extensionAnswer(firstIncrease, secondIncrease),
          tex`점 $${D}$는 점 $${B}$ 너머에 있으므로 $${ad}=${horizontal}+${extension}=${longHorizontal}$이다. 점 $${E}$는 점 $${C}$ 너머에 있으므로 $${ae}=${vertical}+${extension}=${longVertical}$이다. 세 삼각형 $${roman("ABC")}$, $${roman("ADC")}$, $${roman("ABE")}$는 모두 점 $${A}$에서 직각이다.`,
          mark(
            tex`삼각형 $${roman("ABC")}$와 $${roman("ADC")}$에서 피타고라스 정리를 적용한다. 직각변 $${ac}$가 같으므로 $${cd}^2-${bc}^2=${ad}^2-${ab}^2=${longHorizontal}^2-${horizontal}^2=${firstIncrease}$이다.`,
            tex`$${ad}$의 길이를 바르게 구했거나, 두 삼각형에서 $${ac}^2$이 공통임을 밝혔다.`,
            tex`$${cd}^2$과 $${bc}^2$을 각각 계산한 뒤 빼도 된다.`,
            "늘어난 길이 자체를 제곱해 증가량이라고 썼다.",
          ),
          mark(
            tex`삼각형 $${roman("ABC")}$와 $${roman("ABE")}$에서 피타고라스 정리를 적용한다. 직각변 $${ab}$가 같으므로 $${be}^2-${bc}^2=${ae}^2-${ac}^2=${longVertical}^2-${vertical}^2=${secondIncrease}$이다.`,
            tex`$${ae}$의 길이를 바르게 구했거나, 두 삼각형에서 $${ab}^2$이 공통임을 밝혔다.`,
            tex`$${be}^2$과 $${bc}^2$을 각각 계산한 뒤 빼도 된다.`,
            "두 삼각형에서 달라지는 직각변을 바꾸어 계산했다.",
          ),
          tex`두 제곱의 기준은 같은 $${bc}^2$이므로 증가량을 비교하면 두 제곱의 대소를 알 수 있다.`,
          `길이는 양수이므로 제곱의 대소와 길이의 대소가 같다. ${decision}`,
        ),
      };
    }),
  ),
  solve(content, figure) {
    const { horizontal, vertical, extension } = readExtension(content);
    requireCondition(
      stableStringify(figure) ===
        stableStringify(extensionFigure(horizontal, vertical, extension)),
    );
    return extensionAnswer(
      extension * (2 * horizontal + extension),
      extension * (2 * vertical + extension),
    );
  },
  methodEvidence(content) {
    const { horizontal, vertical, extension } = readExtension(content);
    return [
      [
        tex`${cd}^2-${bc}^2=${ad}^2-${ab}^2`,
        tex`=${extension * (2 * horizontal + extension)}$`,
      ],
      [
        tex`${be}^2-${bc}^2=${ae}^2-${ac}^2`,
        tex`=${extension * (2 * vertical + extension)}$`,
      ],
    ];
  },
};

function alignmentPrompt(
  fromA: number,
  whole: number,
  nearArea: number,
  farArea: number,
) {
  return tex`점 $${B}$는 선분 $${ac}$의 내부에 있고, $${ab}=${fromA}$, $${ac}=${whole}$이다. 직선 $${acLine}$의 양쪽에 점 $${D}$와 점 $${E}$가 하나씩 있으며, $${bd}$는 직선 $${acLine}$에 수직이다. 선분 $${be}$와 $${ce}$를 각각 한 변으로 하는 정사각형의 넓이는 차례로 $${nearArea}$, $${farArea}$이다. 세 점 $${D}$, $${B}$, $${E}$가 이 순서로 한 직선 위에 있는지 이유를 써서 판정하시오.`;
}

function alignmentAnswer(aligned: boolean) {
  return tex`세 점 $${D}$, $${B}$, $${E}$는 이 순서로 한 직선 위에 ${aligned ? "있다" : "있지 않다"}.`;
}

function readAlignment(content: string) {
  const [fromA, whole, nearArea, farArea] = measurements(content);
  const base = whole - fromA;
  // The two reported distances must allow E to be strictly off line AC.
  const near = Math.sqrt(nearArea);
  const far = Math.sqrt(farArea);
  requireCondition(
    fromA > 0 &&
      base > 0 &&
      near > 0 &&
      far > 0 &&
      Math.abs(far - near) < base &&
      base < near + far &&
      content === alignmentPrompt(fromA, whole, nearArea, farArea),
  );
  return { fromA, whole, nearArea, farArea, base };
}

const decideCollinearity: ReasoningFamily = {
  id: "reasoning-m2-basic-pythagoras-square-areas-line-alignment",
  grade: "중2",
  section,
  difficulty: "기본",
  directSelectionOnly: true,
  geometryPoints: "ABCDE",
  title: "정사각형의 넓이로 세 점이 한 직선 위에 있는지 판정하기",
  insight:
    "두 정사각형의 넓이를 변의 제곱으로 읽어 수직인지 확인하고, 직선 양쪽에 있는 두 점의 위치로 세 점의 순서를 판단한다.",
  cases: range(3, 6).flatMap((base) =>
    [2, 3].flatMap((fromA) =>
      [8, 13].flatMap((nearArea) =>
        [true, false].map((aligned) => {
          const whole = fromA + base;
          const sum = base ** 2 + nearArea;
          const farArea = sum + (aligned ? 0 : nearArea === 8 ? 3 : -3);
          const answer = alignmentAnswer(aligned);
          return {
            parameters: { fromA, whole, nearArea, farArea },
            branch: aligned ? "수직선 위에 놓임" : "수직선에서 벗어남",
            content: alignmentPrompt(fromA, whole, nearArea, farArea),
            ...response(
              answer,
              tex`세 점이 한 직선 위에 있으려면 선분 $${be}$가 선분 $${bd}$와 같은 수직선 위에 있어야 한다.`,
              tex`거꾸로 선분 $${be}$가 직선 $${acLine}$에 수직이면, 점 $${B}$를 지나는 수선은 하나뿐이므로 두 선분은 같은 수직선 위에 있다.`,
              mark(
                tex`점 $${B}$가 선분 $${ac}$의 내부에 있으므로 $${bc}=${whole}-${fromA}=${base}$이다. 두 정사각형의 넓이는 각 변의 길이의 제곱이므로 $${be}^2=${nearArea}$, $${ce}^2=${farArea}$이다.`,
                tex`$${bc}$의 길이를 바르게 구했거나 두 정사각형의 넓이를 해당 변 길이의 제곱으로 읽었다.`,
                "세 변의 길이를 각각 적은 뒤 필요한 제곱을 계산해도 된다.",
                "정사각형의 넓이를 변의 길이로 읽었다.",
              ),
              mark(
                tex`점 $${E}$가 직선 $${acLine}$ 위에 없으므로 삼각형 $${roman("BCE")}$가 이루어진다. $${bc}^2+${be}^2=${base}^2+${nearArea}=${sum}$이고 $${ce}^2=${farArea}$이다. ${aligned ? tex`두 값이 같으므로 피타고라스 정리의 역에 의해 $${cbe}=90^\circ$이다.` : tex`두 값이 다르므로, 피타고라스 정리에 비추어 $${cbe}$는 직각일 수 없다.`}`,
                "직각이라면 빗변이 되는 선분을 바르게 짚었거나 비교할 두 제곱값을 바르게 구했다.",
                tex`$${ce}^2-${be}^2$이 $${bc}^2$과 같은지 비교해도 된다.`,
                "점에서 마주 보는 변을 확인하지 않고 다른 변의 제곱을 빗변의 제곱으로 삼았다.",
              ),
              aligned
                ? tex`따라서 두 선분은 같은 수직선 위에 있다. 점 $${D}$와 점 $${E}$가 직선 $${acLine}$의 서로 반대쪽에 있으므로 점 $${B}$가 그 사이에 있다. ${answer}`
                : tex`선분 $${be}$는 직선 $${acLine}$에 수직이 아니어서 선분 $${bd}$와 한 직선 위에 놓일 수 없다. ${answer}`,
            ),
          };
        }),
      ),
    ),
  ),
  solve(content, figure) {
    requireCondition(figure === undefined);
    const { nearArea, farArea, base } = readAlignment(content);
    // The projection of BE along BC is zero exactly when these are equal.
    return alignmentAnswer(farArea - nearArea === base * base);
  },
  methodEvidence(content) {
    const { fromA, whole, nearArea, farArea, base } = readAlignment(content);
    return [
      [
        tex`${bc}=${whole}-${fromA}=${base}`,
        tex`${be}^2=${nearArea}`,
        tex`${ce}^2=${farArea}`,
      ],
      [
        tex`${bc}^2+${be}^2=${base}^2+${nearArea}=${base ** 2 + nearArea}`,
        farArea - nearArea === base * base
          ? "피타고라스 정리의 역"
          : "직각일 수 없다",
      ],
    ];
  },
};

export const m2BasicPythagoras = [compareHypotenuseGrowth, decideCollinearity];
