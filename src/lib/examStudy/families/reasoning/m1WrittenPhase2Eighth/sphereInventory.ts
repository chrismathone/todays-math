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

const countEnd =
  "가 상자의 두 종류의 구슬 개수를 구하고, 두 상자 중 부피의 합이 더 큰 쪽과 그 차를 설명하시오.";
function countPrompt(r: number, large: number, medium: number, count: number) {
  return tex`가 상자에는 반지름이 $${r}$ cm, $${large}$ cm인 구슬이 두 종류 모두 들어 있다. 나 상자에는 반지름이 $${medium}$ cm인 구슬만 $${count}$개 들어 있다. 가 상자도 구슬이 모두 $${count}$개이고, 두 상자의 구슬 겉넓이 합은 같다. ${countEnd}`;
}

function countAnswer(small: number, large: number, cubeDifference: number) {
  const volume =
    cubeDifference % 3 === 0
      ? tex`${(4 * cubeDifference) / 3}\pi`
      : tex`\frac{${4 * cubeDifference}}{3}\pi`;
  return tex`${conclusion(small, large)} 가 상자의 부피 합이 $${volume}$ $\mathrm{cm}^3$만큼 더 크다.`;
}

function makeCount(
  r: number,
  medium: number,
  large: number,
  count: number,
): ReasoningCase {
  const smallUnit = r ** 2;
  const mediumUnit = (r * medium) ** 2;
  const largeUnit = (r * large) ** 2;
  const allSmall = count * smallUnit;
  const allMedium = count * mediumUnit;
  const increase = largeUnit - smallUnit;
  const largeCount = (allMedium - allSmall) / increase;
  const smallCount = count - largeCount;
  const aCube = smallCount * r ** 3 + largeCount * (r * large) ** 3;
  const bCube = count * (r * medium) ** 3;
  const areas = tex`구의 겉넓이에서 공통 인수 $4\pi$를 빼고 반지름의 제곱만 비교한다. 가 상자를 모두 작은 구슬로 채운 경우의 합은 $${allSmall}$이고, 나 상자의 합은 $${allMedium}$이다.`;
  const replacement = tex`가에서 작은 구슬을 하나 빼고 큰 구슬 하나로 바꾸면 구슬 수는 그대로이고, 겉넓이의 제곱수 합은 $${largeUnit}-${smallUnit}=${increase}$만큼 늘어난다. 필요한 증가량은 $${allMedium}-${allSmall}=${allMedium - allSmall}$이므로 큰 구슬은 $${largeCount}$개, 작은 구슬은 $${smallCount}$개이다.`;
  const volume = tex`부피는 반지름 세제곱의 합을 각각 구한 뒤 같은 인수 $\frac43\pi$를 곱해 비교한다. 가의 세제곱 합은 $${smallCount}\times${r ** 3}+${largeCount}\times${(r * large) ** 3}=${aCube}$이고, 나의 합은 $${count}\times${(r * medium) ** 3}=${bCube}$이다. 두 합의 차 $${aCube}-${bCube}=${aCube - bCube}$에 $\frac43\pi$를 곱하면 부피 차가 된다.`;
  const answer = countAnswer(smallCount, largeCount, aCube - bCube);
  return {
    parameters: {
      r,
      mediumRadius: r * medium,
      largeRadius: r * large,
      count,
      equalCount: true,
    },
    branch: "개수를 유지한 채 구슬을 바꾸며 겉넓이를 맞추고 부피 비교",
    content: countPrompt(r, r * large, r * medium, count),
    answer,
    steps: [
      areas,
      replacement,
      volume,
      "큰 구슬 하나마다 늘어나는 양이 일정하므로 겉넓이를 맞추는 큰 구슬 수는 하나로 정해진다.",
      answer,
    ],
    methods: [
      mark(
        areas,
        "구의 겉넓이를 반지름 제곱의 합으로 바르게 비교했다.",
        "구의 겉넓이를 각각 직접 구해 공통인 계수만 따로 비교했다.",
        "겉넓이에 반지름의 세제곱을 사용했다.",
      ),
      mark(
        replacement,
        "큰 구슬 하나로 바뀔 때의 넓이 차를 구하거나 두 종류의 개수를 바르게 구했다.",
        "큰 구슬의 개수를 미지수로 두고 전체 개수와 겉넓이 합으로 작은 구슬을 나타내었다.",
        "작은 구슬을 빼지 않고 큰 구슬만 계속 더했다.",
      ),
      mark(
        volume,
        "한 상자의 부피 계수를 바르게 계산하거나 부피 차를 구했다.",
        "각 구의 부피를 따로 계산하여 두 종류의 구슬 수로 각각 곱한 뒤 비교했다.",
        "겉넓이의 총합이 같으므로 부피도 같다고 결론 내렸다.",
      ),
    ],
  };
}

function verifyCount(content: string, figure?: Record<string, unknown>) {
  const [r, large, medium, firstCount, secondCount] = [
    ...content.matchAll(/\$(\d+)\$/g),
  ].map(([, n]) => Number(n));
  if (
    figure ||
    !(0 < r && r < medium && medium < large) ||
    firstCount !== secondCount ||
    firstCount > 100 ||
    content !== countPrompt(r, large, medium, firstCount)
  )
    throw Error("구슬의 개수와 반지름을 확인해야 합니다.");
  const matches = Array.from(
    { length: firstCount - 1 },
    (_, i) => i + 1,
  ).filter(
    (largeCount) =>
      (firstCount - largeCount) * r ** 2 + largeCount * large ** 2 ===
      firstCount * medium ** 2,
  );
  if (matches.length !== 1) throw Error("구슬 개수가 하나로 정해져야 합니다.");
  const largeCount = matches[0],
    smallCount = firstCount - largeCount;
  const aCube = smallCount * r ** 3 + largeCount * large ** 3;
  const bCube = firstCount * medium ** 3;
  if (aCube <= bCube)
    throw Error("겉넓이가 같을 때의 부피 비교를 확인해야 합니다.");
  return {
    allSmall: firstCount * r ** 2,
    allMedium: firstCount * medium ** 2,
    largeCount,
    smallCount,
    aCube,
    bCube,
  };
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
  cases: [
    ...[1, 2, 3, 4, 5].flatMap((radius) =>
      [
        [2, 3, 9],
        [2, 4, 12],
        [2, 5, 25],
        [3, 4, 8],
      ].map(([medium, large, count]) =>
        make(radius, medium, large, radius % 2 ? count : 2 * count),
      ),
    ),
    ...[1, 2, 3, 4, 5].flatMap((r) =>
      [
        [2, 3, 8],
        [2, 4, 5],
        [2, 5, 8],
        [3, 4, 15],
      ].map(([medium, large, count]) =>
        makeCount(r, medium, large, count * ((r % 2) + 1)),
      ),
    ),
  ],
  solve(content, figure) {
    if (content.endsWith(countEnd)) {
      const { smallCount, largeCount, aCube, bCube } = verifyCount(
        content,
        figure,
      );
      return countAnswer(smallCount, largeCount, aCube - bCube);
    }
    const { small, large } = solvePrinted(content, figure);
    return conclusion(small, large);
  },
  methodEvidence(content, figure) {
    if (content.endsWith(countEnd)) {
      const { allSmall, allMedium, smallCount, largeCount, aCube, bCube } =
        verifyCount(content, figure);
      return [
        [`$${allSmall}$`, `$${allMedium}$`],
        [`$${smallCount}$개`, `$${largeCount}$개`],
        [`$${aCube}-${bCube}=${aCube - bCube}$`],
      ];
    }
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
