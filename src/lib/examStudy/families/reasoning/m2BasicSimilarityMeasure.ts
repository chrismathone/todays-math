import { mark, requireCondition } from "./foundations/shared";
import { range, response } from "./lessons/shared";
import { fraction, gcd } from "./middle/shared";
import type { ReasoningFamily } from "./types";

const section = "닮은 도형의 넓이의 비와 부피의 비";
const tex = String.raw;
const ratio = (first: number, second: number) => {
  const factor = gcd(first, second);
  return tex`${first / factor}:${second / factor}`;
};

function badgePrompt(firstCount: number, secondCount: number) {
  return tex`두 묶음의 종이 배지는 모두 서로 닮은 다각형이다. 가 묶음의 배지 $${firstCount}$장은 서로 합동이고, 나 묶음의 배지 $${secondCount}$장도 서로 합동이다. 각 배지의 테두리를 한 바퀴씩 둘러 장식한 결과, 가 묶음에 쓴 테두리 길이의 합과 나 묶음에 쓴 테두리 길이의 합이 같다. 가 묶음과 나 묶음에 들어 있는 배지들의 넓이의 합의 비를 가장 간단한 자연수의 비로 구하시오. 한 장의 둘레와 한 장의 넓이의 관계를 이용하여 설명하시오.`;
}

function badgeAnswer(first: number, second: number) {
  return tex`가 묶음과 나 묶음의 넓이 합의 비는 $${ratio(first, second)}$이다.`;
}

function readBadgeCounts(content: string) {
  const [, first, second] =
    /가 묶음의 배지 \$(\d+)\$장은 서로 합동이고, 나 묶음의 배지 \$(\d+)\$장도 서로 합동이다\./.exec(
      content,
    ) ?? [];
  const firstCount = Number(first);
  const secondCount = Number(second);
  requireCondition(
    firstCount > 0 &&
      secondCount > 0 &&
      firstCount !== secondCount &&
      content === badgePrompt(firstCount, secondCount),
  );
  return { firstCount, secondCount };
}

const compareEqualBorderBudgets: ReasoningFamily = {
  id: "reasoning-m2-basic-similarity-area-equal-total-border",
  grade: "중2",
  section,
  difficulty: "기본",
  directSelectionOnly: true,
  title: "테두리 길이의 합이 같은 두 배지 묶음의 넓이 비교",
  insight:
    "묶음의 전체 둘레가 같을 때 한 장의 닮음비를 먼저 복원하고, 넓이에는 제곱 배율을 적용한 뒤 장수를 반영한다.",
  cases: (
    [
      [2, 1],
      [3, 1],
      [4, 1],
      [3, 2],
      [4, 3],
      [5, 2],
      [5, 3],
      [5, 4],
    ] as const
  ).flatMap(([large, small]) =>
    [2, 3].flatMap((multiplier) =>
      (
        [
          [large, small],
          [small, large],
        ] as const
      ).map(([a, b]) => {
        const firstCount = a * multiplier;
        const secondCount = b * multiplier;
        const firstAreaParts = b ** 2;
        const secondAreaParts = a ** 2;
        const firstTotal = firstCount * firstAreaParts;
        const secondTotal = secondCount * secondAreaParts;
        const answer = badgeAnswer(firstTotal, secondTotal);
        return {
          parameters: { firstCount, secondCount },
          branch:
            firstCount > secondCount
              ? "가 묶음의 배지 한 장이 더 작음"
              : "나 묶음의 배지 한 장이 더 작음",
          content: badgePrompt(firstCount, secondCount),
          ...response(
            answer,
            tex`가 묶음과 나 묶음의 배지 한 장의 둘레를 각각 $p$와 $q$로 둔다. 같은 묶음의 배지끼리는 합동이므로 한 장의 둘레와 넓이가 묶음 안에서 일정하다.`,
            mark(
              tex`묶음마다 테두리 길이의 합이 같으므로 $${firstCount}p=${secondCount}q$이다. 따라서 한 장씩의 둘레의 비는 $p:q=${secondCount}:${firstCount}=${b}:${a}$이다. 닮은 평면도형에서는 대응하는 모든 변의 길이가 같은 비로 바뀌어, 둘레의 비도 닮음비와 같다.`,
              "두 묶음의 둘레 합이 같다는 식을 썼거나, 장수와 한 장의 둘레가 서로 반대 비로 놓임을 밝혔다.",
              "같은 전체 테두리 길이를 두 묶음의 장수로 각각 나누어 한 장씩의 둘레를 구해도 된다.",
              "묶음의 테두리 길이 합이 같으므로 한 장의 둘레도 같다고 보았다.",
            ),
            tex`닮은 다각형을 대응하는 삼각형들로 나누면 각 삼각형의 밑변과 그에 대한 높이가 모두 같은 길이 배율로 바뀐다.`,
            mark(
              tex`삼각형의 넓이는 밑변과 높이의 곱의 절반이므로 각 삼각형의 넓이와 그 합인 다각형의 넓이 모두 길이 배율의 제곱으로 바뀐다. 한 장씩의 넓이의 비는 $${b}^2:${a}^2=${firstAreaParts}:${secondAreaParts}$이다. 여기에 각 묶음의 장수를 곱하면 넓이 합의 비는 $(${firstCount}\times ${firstAreaParts}):(${secondCount}\times ${secondAreaParts})=${firstTotal}:${secondTotal}=${ratio(firstTotal, secondTotal)}$이다.`,
              "닮음비를 제곱하여 배지 한 장씩의 넓이의 비를 바르게 구했다.",
              "한 묶음의 넓이 합을 한 몫으로 두고 한 장의 넓이와 장수의 관계를 적용해도 된다.",
              "한 장씩의 넓이의 비를 그대로 두 묶음의 넓이 합의 비로 썼다.",
            ),
            answer,
          ),
        };
      }),
    ),
  ),
  solve(content) {
    const { firstCount, secondCount } = readBadgeCounts(content);
    // With a common perimeter budget P, the area sum in a group of n
    // copies is proportional to n(P/n)², hence inversely proportional to n.
    return badgeAnswer(secondCount, firstCount);
  },
  methodEvidence(content) {
    const { firstCount, secondCount } = readBadgeCounts(content);
    const factor = gcd(firstCount, secondCount);
    const a = firstCount / factor;
    const b = secondCount / factor;
    return [
      [
        tex`${firstCount}p=${secondCount}q`,
        tex`p:q=${secondCount}:${firstCount}`,
        "둘레의 비도 닮음비와 같다",
      ],
      [
        tex`${b}^2:${a}^2`,
        tex`(${firstCount}\times ${b * b}):(${secondCount}\times ${a * a})`,
      ],
    ];
  },
};

function enlargementPrompt(
  firstHeight: number,
  secondHeight: number,
  gain: number,
) {
  return tex`모형 가는 원기둥이고 모형 나는 직육면체이다. 처음 높이는 가 $${firstHeight}\,\mathrm{cm}$, 나 $${secondHeight}\,\mathrm{cm}$이다. 가와 나는 각자 처음 모형과 닮은 새 입체로 확대하되, 두 높이를 각각 $${gain}\,\mathrm{cm}$씩 더 높인다. 각각 새 모형의 부피가 처음 모형 부피의 몇 배인지 구하시오. 높이의 증가량이 같으므로 두 부피 배율도 같다는 말이 이 경우에 맞는지 설명하시오.`;
}

function enlargementAnswer(first: string, second: string) {
  return tex`가의 새 부피는 처음의 $${first}$배이고, 나의 새 부피는 처음의 $${second}$배이다. 두 부피 배율이 같다는 말은 이 경우 ${first === second ? "맞다" : "틀리다"}.`;
}

function readEnlargement(content: string) {
  const [, first, second, increase] =
    /처음 높이는 가 \$(\d+)\\,\\mathrm\{cm\}\$, 나 \$(\d+)\\,\\mathrm\{cm\}\$이다\..*두 높이를 각각 \$(\d+)\\,\\mathrm\{cm\}\$씩/.exec(
      content,
    ) ?? [];
  const firstHeight = Number(first);
  const secondHeight = Number(second);
  const gain = Number(increase);
  requireCondition(
    Math.min(firstHeight, secondHeight, gain) > 0 &&
      content === enlargementPrompt(firstHeight, secondHeight, gain),
  );
  return { firstHeight, secondHeight, gain };
}

const compareEqualHeightIncreases: ReasoningFamily = {
  id: "reasoning-m2-basic-similarity-volume-equal-height-increase",
  grade: "중2",
  section,
  difficulty: "기본",
  directSelectionOnly: true,
  title: "높이를 같은 길이만큼 늘린 두 모형의 부피 배율 확인",
  insight:
    "같은 길이를 더해도 처음 높이에 따라 확대 배율이 달라지는지 확인하고, 밑넓이와 높이의 배율을 곱해 부피 배율을 설명한다.",
  cases: (
    [
      [2, 3],
      [3, 2],
      [2, 2],
      [3, 3],
    ] as const
  ).flatMap(([a, b]) =>
    range(2, 5).flatMap((unit) =>
      [1, 2].map((step) => {
        const firstHeight = a * unit;
        const secondHeight = b * unit;
        const gain = step * unit;
        const firstNew = firstHeight + gain;
        const secondNew = secondHeight + gain;
        const firstScale = fraction(firstNew, firstHeight);
        const secondScale = fraction(secondNew, secondHeight);
        const firstVolume = fraction(firstNew ** 3, firstHeight ** 3);
        const secondVolume = fraction(secondNew ** 3, secondHeight ** 3);
        const answer = enlargementAnswer(firstVolume, secondVolume);
        return {
          parameters: { firstHeight, secondHeight, gain },
          branch:
            firstHeight === secondHeight
              ? "처음 높이가 같음"
              : firstHeight < secondHeight
                ? "가가 처음에 더 낮음"
                : "나가 처음에 더 낮음",
          content: enlargementPrompt(firstHeight, secondHeight, gain),
          ...response(
            answer,
            tex`각 모형과 그 모형을 확대해 만든 입체는 서로 닮았다. 따라서 각 모형의 확대에서 높이의 배율은 모든 대응하는 길이의 배율과 같다.`,
            mark(
              tex`가의 새 높이는 $${firstHeight}+${gain}=${firstNew}$ 센티미터, 나의 새 높이는 $${secondHeight}+${gain}=${secondNew}$ 센티미터이다. 새 높이를 처음 높이로 나누면 각 모형의 길이 배율은 가 $${firstNew}\div ${firstHeight}=${firstScale}$, 나 $${secondNew}\div ${secondHeight}=${secondScale}$이다.`,
              "한 모형의 새 높이를 바르게 구하고 처음 높이에 대한 길이 배율을 썼다.",
              "높이의 증가량을 처음 높이로 나눈 값에 $1$을 더해 길이 배율을 구해도 된다.",
              "늘어난 높이만 비교하거나 처음 높이와 새 높이의 나눗셈 순서를 바꾸었다.",
            ),
            tex`가의 확대 전후 밑면은 서로 닮았고, 나의 확대 전후 밑면도 서로 닮았다. 각 모형에서 새 밑면의 넓이는 처음 밑면 넓이에 길이 배율의 제곱을 곱한 값이다. 부피는 밑넓이에 높이를 곱한 값이므로, 부피의 배율은 길이 배율의 제곱에 길이 배율을 한 번 더 곱한 세제곱이다.`,
            mark(
              tex`밑넓이 배율에 높이 배율을 곱하면 가의 새 부피는 처음의 $\left(${firstScale}\right)^3=${firstVolume}$배, 나의 새 부피는 처음의 $\left(${secondScale}\right)^3=${secondVolume}$배이다. 두 모형의 처음 높이가 ${firstHeight === secondHeight ? "같아 길이 배율과 그 세제곱이 모두 같다" : "달라 길이 배율이 다르고, 따라서 그 세제곱도 다르다"}.`,
              "밑넓이에는 두 방향, 높이에는 한 방향의 배율이 반영됨을 설명했거나, 한 모형의 부피 배율을 세제곱으로 바르게 구했다.",
              "닮음비가 부피 공식의 곱에 세 번 들어가는 것을 모형별로 보여도 된다.",
              "부피를 구할 때 높이의 배율만 사용하거나 밑넓이 배율만 사용했다.",
            ),
            answer,
          ),
        };
      }),
    ),
  ),
  solve(content) {
    const { firstHeight, secondHeight, gain } = readEnlargement(content);
    const fromHeight = (height: number) => {
      const newHeight = height + gain;
      return fraction(
        newHeight * newHeight * newHeight,
        height * height * height,
      );
    };
    return enlargementAnswer(fromHeight(firstHeight), fromHeight(secondHeight));
  },
  methodEvidence(content) {
    const { firstHeight, secondHeight, gain } = readEnlargement(content);
    const firstNew = firstHeight + gain;
    const secondNew = secondHeight + gain;
    return [
      [
        tex`${firstHeight}+${gain}=${firstNew}`,
        tex`${secondHeight}+${gain}=${secondNew}`,
        tex`${firstNew}\div ${firstHeight}=${fraction(firstNew, firstHeight)}`,
        tex`${secondNew}\div ${secondHeight}=${fraction(secondNew, secondHeight)}`,
      ],
      [
        tex`\left(${fraction(firstNew, firstHeight)}\right)^3=${fraction(firstNew ** 3, firstHeight ** 3)}`,
        tex`\left(${fraction(secondNew, secondHeight)}\right)^3=${fraction(secondNew ** 3, secondHeight ** 3)}`,
        "처음 높이가",
      ],
    ];
  },
};

export const m2BasicSimilarityMeasure = [
  compareEqualBorderBudgets,
  compareEqualHeightIncreases,
];
