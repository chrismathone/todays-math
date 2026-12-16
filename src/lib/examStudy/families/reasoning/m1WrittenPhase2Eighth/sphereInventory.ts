import { mark, read } from "../m1Medium/shared";
import type { ReasoningCase, ReasoningFamily } from "../types";

const prompt =
  /가 상자에는 반지름이 각각 \$(\d+)\$ cm, \$(\d+)\$ cm인 구슬이 두 종류 모두 들어 있다\. 나 상자에는 반지름이 \$(\d+)\$ cm인 구슬만 \$(\d+)\$개 들어 있다\. 두 상자의 구슬은 겉넓이의 합도 같고 부피의 합도 같다\. 가 상자의 작은 구슬과 큰 구슬은 각각 몇 개인지 구하시오\. 두 종류의 개수가 각각 하나로 정해지는 이유도 설명하시오\./u;
const tex = String.raw;

function conclusion(small: number, large: number) {
  return tex`작은 구슬은 $${small}$개, 큰 구슬은 $${large}$개이다.`;
}

function make(
  radius: number,
  medium: number,
  large: number,
  count: number,
): ReasoningCase {
  const areaTotal = medium ** 2 * count;
  const volumeTotal = medium ** 3 * count;
  const scoreGap = volumeTotal - areaTotal;
  const bigGap = large ** 3 - large ** 2;
  const largeCount = scoreGap / bigGap;
  const smallCount = areaTotal - largeCount * large ** 2;
  const areaEquation = tex`구의 겉넓이 $4\pi r^2$에서 반지름 $r$이 두 번 곱해진다. 반지름이 $${radius}$ cm인 구슬 한 개의 겉넓이를 기준으로 넓이의 배수를 비교하면 작은 구슬 한 개는 $1$배, 큰 구슬 한 개는 $${large}^2=${large ** 2}$배이다. 나 상자의 구슬 한 개는 $${medium}^2=${medium ** 2}$배이므로 두 상자에서 겉넓이의 합은 이 기준의 $${areaTotal}$배이다.`;
  const volumeEquation = tex`구의 부피 $\frac43\pi r^3$에서는 반지름 $r$이 세 번 곱해진다. 반지름이 $${radius}$ cm인 구슬 한 개의 부피를 기준으로 하면 작은 구슬 한 개는 $1$배이고 큰 구슬 한 개는 $${large}^3=${large ** 3}$배이다. 나 상자의 구슬 한 개는 $${medium}^3=${medium ** 3}$배이므로 두 상자에서 부피의 합은 이 기준의 $${volumeTotal}$배이다.`;
  const cancellation = tex`각 기준으로 구한 총 배수의 차는 $${volumeTotal}-${areaTotal}=${scoreGap}$이다. 작은 구슬은 두 배수에 똑같이 $1$씩 더하므로 이 차에는 영향을 주지 않는다. 큰 구슬 한 개는 차를 $${large ** 3}-${large ** 2}=${bigGap}$만큼 늘리므로 큰 구슬은 $${scoreGap}\div${bigGap}=${largeCount}$개로 정해진다.`;
  const verification = tex`겉넓이의 총 배수에서 큰 구슬 몫을 빼면 작은 구슬은 $${areaTotal}-${large ** 2}\times${largeCount}=${smallCount}$개로 정해진다. 이때 부피의 총 배수도 $${smallCount}+${large ** 3}\times${largeCount}=${volumeTotal}$이어서 두 조건을 모두 만족한다.`;
  const result = conclusion(smallCount, largeCount);
  return {
    parameters: { radius, medium, large, count },
    branch: "부피와 겉넓이의 기준 배수 차에서 작은 구슬의 몫이 사라짐",
    content: tex`가 상자에는 반지름이 각각 $${radius}$ cm, $${large * radius}$ cm인 구슬이 두 종류 모두 들어 있다. 나 상자에는 반지름이 $${medium * radius}$ cm인 구슬만 $${count}$개 들어 있다. 두 상자의 구슬은 겉넓이의 합도 같고 부피의 합도 같다. 가 상자의 작은 구슬과 큰 구슬은 각각 몇 개인지 구하시오. 두 종류의 개수가 각각 하나로 정해지는 이유도 설명하시오.`,
    answer: result,
    steps: [areaEquation, volumeEquation, cancellation, verification, result],
    methods: [
      mark(
        areaEquation + " " + volumeEquation,
        "구의 겉넓이 또는 부피 중 한 양을 올바른 기준을 써서 구슬 수와 연결했다.",
        "크기별 구슬 한 개의 넓이와 부피를 원주율을 포함해 구한 뒤, 같은 양끼리 계수를 비교하였다.",
        "구의 반지름이 커진 배수를 겉넓이와 부피에 그대로 사용했다.",
      ),
      mark(
        cancellation,
        "두 기준의 총 배수의 차를 구했거나 작은 구슬이 두 배수에 각각 일씩 들어감을 밝혔다.",
        "가능한 큰 구슬 수를 겉넓이 조건으로 제한하고, 각 후보에서 나온 작은 구슬 수를 부피 조건에 대입했다.",
        "겉넓이와 부피를 같은 단위인 양처럼 직접 뺐다.",
      ),
      mark(
        verification,
        "큰 구슬 수를 겉넓이의 식에 대입하여 작은 구슬 수를 계산했다.",
        "큰 구슬 수를 부피 조건에 넣어 작은 구슬 수를 구한 뒤 겉넓이 조건에서도 확인했다.",
        "큰 구슬만 센 뒤 두 상자의 구슬 수가 같다고 가정했다.",
      ),
    ],
  };
}

function solvePrinted(content: string, figure?: Record<string, unknown>) {
  const [smallR, largeR, mediumR, knownCount] = read(
    content,
    figure,
    prompt,
  ).map(Number);
  if (
    smallR < 1 ||
    mediumR <= smallR ||
    largeR <= mediumR ||
    largeR > 40 ||
    knownCount < 1 ||
    knownCount > 100
  ) {
    throw Error("구슬의 반지름이나 개수를 확인해야 합니다.");
  }
  // Match the coefficients of 4π and 4π/3 in the two actual totals.
  const area = knownCount * mediumR ** 2;
  const volume = knownCount * mediumR ** 3;
  const matches = [];
  for (let large = 1; large * largeR ** 2 < area; large++) {
    const remainder = area - large * largeR ** 2;
    if (remainder % smallR ** 2 !== 0) continue;
    const small = remainder / smallR ** 2;
    if (small * smallR ** 3 + large * largeR ** 3 === volume)
      matches.push({ small, large });
  }
  if (matches.length !== 1)
    throw Error("구슬의 개수를 하나로 정할 수 없습니다.");
  return matches[0];
}

export const sphereInventory: ReasoningFamily = {
  id: "reasoning-m1-phase2-sphere-inventory",
  grade: "중1",
  section: "구의 겉넓이와 부피",
  difficulty: "심화하",
  directSelectionOnly: true,
  title: "겉넓이와 부피가 각각 같은 두 구슬 상자",
  insight:
    "작은 구슬을 기준으로 제곱과 세제곱의 총 배수를 따로 구하고, 두 배수의 차에서 작은 구슬의 기여를 없애 큰 구슬 수를 정한다.",
  cases: [1, 2, 3, 4, 5].flatMap((radius) =>
    [
      [2, 3, 9],
      [2, 4, 12],
      [2, 5, 25],
      [3, 4, 8],
    ].map(([medium, large, count]) =>
      make(radius, medium, large, radius % 2 ? count : 2 * count),
    ),
  ),
  solve(content, figure) {
    const { small, large } = solvePrinted(content, figure);
    return conclusion(small, large);
  },
  methodEvidence(content, figure) {
    const { small, large } = solvePrinted(content, figure);
    return [
      ["겉넓이의 합은", "부피의 합은"],
      ["총 배수의 차는", "=" + large + "$개로 정해진다"],
      [
        "작은 구슬은",
        "=" + small + "$개로 정해진다",
        "두 조건을 모두 만족한다",
      ],
    ];
  },
};
