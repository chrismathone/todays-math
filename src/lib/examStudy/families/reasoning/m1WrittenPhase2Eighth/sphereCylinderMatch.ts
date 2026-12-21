import { mark, read } from "../m1Medium/shared";
import type { ReasoningCase, ReasoningFamily } from "../types";

const prompt =
  /반지름이 \$(\d+)\$ cm인 구와 원기둥을 비교한다\. 원기둥의 옆넓이는 구의 겉넓이와 같고, 원기둥의 부피는 구의 부피와 같다\. 밑면의 반지름과 높이는 cm 단위로 자연수이다\. 원기둥의 밑면의 반지름과 높이를 구하시오\. 구와 원기둥을 변형하지 않고 구 전체를 이 원기둥의 내부에 넣을 수 있는지 이유를 설명하시오\./u;
const tex = String.raw;

function conclusion(radius: number, height: number, fits: boolean) {
  const placement = fits ? "넣을 수 있다." : "넣을 수 없다.";
  return tex`원기둥의 밑면의 반지름은 $${radius}$ cm, 높이는 $${height}$ cm이고, 구 전체를 원기둥의 내부에 ${placement}`;
}

function make(radius: number): ReasoningCase {
  const baseRadius = (2 * radius) / 3;
  const height = 3 * radius;
  const area = 4 * radius ** 2;
  const volume = (4 * radius ** 3) / 3;
  const formulas = tex`원기둥의 밑면의 반지름이 $a$ cm, 높이가 $h$ cm이면 옆넓이는 $2\pi ah$이다. 구의 겉넓이는 $4\pi\times${radius}^2=${area}\pi$이므로 $2ah=${area}$이다. 원기둥의 부피는 $\pi a^2h$이고, 구의 부피는 $\frac43\pi\times${radius}^3=${volume}\pi$이다. 따라서 $a^2h=${volume}$이다.`;
  const determination = tex`$2ah=${area}$에서 $ah=${area / 2}$이다. $a^2h$는 $ah$에 $a$를 곱한 값이므로 $a=${volume}\div${area / 2}=${baseRadius}$이다. 높이는 $h=${area / 2}\div${baseRadius}=${height}$이다. 그러므로 두 길이가 정해지며, 실제로 $2\times${baseRadius}\times${height}=${area}$이고 $${baseRadius}^2\times${height}=${volume}$이어서 두 조건을 모두 만족한다.`;
  const sections = tex`구의 중심을 지나고 원기둥의 밑면에 나란한 평면으로 자르면, 구의 단면은 지름이 $${2 * radius}$ cm인 원이다. 같은 평면으로 원기둥을 자른 단면은 밑면과 같아서 지름이 $${2 * baseRadius}$ cm이다.`;
  const fit = tex`$${2 * radius}>${2 * baseRadius}$이다. 원기둥의 그 단면에서 가장 긴 선분은 지름이므로, 구의 단면에서 지름의 양 끝을 원기둥 안에 둘 수 없다. 따라서 구 전체를 원기둥 안에 넣을 수 없다.`;
  const result = conclusion(baseRadius, height, false);
  return {
    parameters: { radius },
    branch: "옆넓이와 부피는 같지만 밑면이 좁아서 들어가지 않음",
    content: tex`반지름이 $${radius}$ cm인 구와 원기둥을 비교한다. 원기둥의 옆넓이는 구의 겉넓이와 같고, 원기둥의 부피는 구의 부피와 같다. 밑면의 반지름과 높이는 cm 단위로 자연수이다. 원기둥의 밑면의 반지름과 높이를 구하시오. 구와 원기둥을 변형하지 않고 구 전체를 이 원기둥의 내부에 넣을 수 있는지 이유를 설명하시오.`,
    answer: result,
    steps: [formulas, determination, sections, fit, result],
    methods: [
      mark(
        formulas,
        "옆넓이가 같다는 관계와 부피가 같다는 관계 중 하나를 올바른 공식으로 세웠다.",
        "옆넓이와 부피를 각각 원주율로 나누고 원기둥의 반지름과 높이에 관한 두 관계를 얻었다.",
        "원기둥의 옆넓이에 두 밑면의 넓이를 더했다.",
      ),
      mark(
        determination,
        tex`공통인 곱 $ah$의 값 또는 밑면 반지름 $${baseRadius}$ cm를 구했다.`,
        "옆넓이 조건을 만족하는 자연수 반지름과 높이의 쌍을 모두 만들고 부피 조건과 비교했다.",
        "두 입체의 부피가 같으므로 밑면의 반지름을 구의 반지름과 같다고 놓았다.",
      ),
      mark(
        sections + " " + fit,
        "원기둥의 밑면 지름과 구의 지름을 바르게 계산했다.",
        "구의 중심을 지나고 밑면에 나란한 지름의 두 끝이 원기둥의 같은 가로 단면에 있어야 하는데 그 단면에서 가능한 가장 긴 선분은 밑면의 지름임을 설명했다.",
        "원기둥의 높이가 구의 지름보다 크다는 이유만으로 들어간다고 판단했다.",
      ),
    ],
  };
}

function solvePrinted(content: string, figure?: Record<string, unknown>) {
  const [sphere] = read(content, figure, prompt).map(Number);
  if (!Number.isSafeInteger(sphere) || sphere < 1 || sphere > 100) {
    throw Error("구의 반지름을 확인해야 합니다.");
  }
  const matches = [];
  for (let radius = 1; radius <= 2 * sphere ** 2; radius++) {
    const height = (2 * sphere ** 2) / radius;
    if (
      Number.isInteger(height) &&
      3 * radius ** 2 * height === 4 * sphere ** 3
    ) {
      matches.push({
        radius,
        height,
        fits: radius >= sphere && height >= 2 * sphere,
      });
    }
  }
  if (matches.length !== 1)
    throw Error("원기둥의 크기를 하나로 정할 수 없습니다.");
  return matches[0];
}

const modifiedEnd =
  "원기둥의 밑면의 반지름과 높이를 구한 뒤, 구 전체를 원기둥 안에 넣을 수 있는지 두 길이를 모두 근거로 설명하시오. 서로의 표면이 닿아도 된다.";
function modifiedPrompt(sphere: number, multiplier: string) {
  return tex`반지름이 $${sphere}$ cm인 구와 원기둥을 비교한다. 원기둥의 옆넓이는 구의 겉넓이와 같다. 원기둥의 부피는 구의 부피의 $${multiplier}$배이다. 밑면의 반지름과 높이는 cm 단위로 자연수이다. ${modifiedEnd}`;
}

function makeModified(sphere: number, exact: boolean): ReasoningCase {
  const radius = exact ? sphere : (4 * sphere) / 3;
  const height = exact ? 2 * sphere : (3 * sphere) / 2;
  const area = 4 * sphere ** 2;
  const volume = exact ? 2 * sphere ** 3 : (8 * sphere ** 3) / 3;
  const equations = tex`밑면의 반지름이 $a$ cm이고 높이가 $h$ cm인 경우를 나타낸다. 원기둥의 옆넓이는 $2\pi ah$이므로 구의 겉넓이와 같으면 $2ah=${area}$이다. 주어진 부피 배수를 원기둥의 부피 공식 $\pi a^2h$에 적용하면 $a^2h=${volume}$이다.`;
  const solve = tex`첫 관계에서 $ah=${area / 2}$이다. 둘째 관계의 값에는 밑면 반지름이 한 번 더 곱해져 있으므로 $a=${volume}\div${area / 2}=${radius}$이고, $h=${area / 2}\div${radius}=${height}$이다.`;
  const shape = exact
    ? tex`원기둥의 밑면 지름과 높이는 모두 구의 지름 $${2 * sphere}$ cm와 같다. 구의 중심을 원기둥의 밑면 중심을 지나는 축의 높이 가운데에 놓으면, 모든 가로 단면은 밑면보다 크지 않고 구의 위아래 끝은 두 밑면에 닿는다. 따라서 구가 꼭 맞게 들어간다.`
    : tex`밑면 지름은 $${2 * radius}$ cm로 구의 지름 $${2 * sphere}$ cm보다 크다. 그러나 높이는 $${height}$ cm로 구의 지름보다 작다. 구에서 밑면에 수직인 방향의 지름 양 끝은 높이 방향으로 구의 지름만큼 떨어져 있으므로, 구 전체를 그 사이에 넣을 수 없다.`;
  const answer = conclusion(radius, height, exact);
  return {
    parameters: { sphere, volumeRatio: exact ? [3, 2] : [2, 1] },
    branch: exact
      ? "밑면과 높이가 모두 지름에 꼭 맞음"
      : "밑면은 충분하지만 높이가 모자람",
    content: modifiedPrompt(sphere, exact ? tex`\frac{3}{2}` : "2"),
    answer,
    steps: [
      "옆넓이와 부피에는 원주율이 공통으로 들어 있으므로 계수를 비교한다.",
      equations,
      solve,
      shape,
      answer,
    ],
    methods: [
      mark(
        equations,
        "옆넓이 공식이나 정해진 배수를 적용한 부피 조건 중 하나를 바르게 세웠다.",
        "원주율을 포함한 두 식을 먼저 구한 다음 양변에서 원주율을 약분했다.",
        "구와 원기둥의 부피가 같다고 놓았다.",
      ),
      mark(
        solve,
        "두 관계에서 반지름을 구하거나 이를 대입해 높이를 바르게 구했다.",
        "옆넓이 계수로 가능한 반지름과 높이의 곱을 구한 뒤 부피로 확인했다.",
        "부피 식에 반지름이 한 번 더 들어 있다는 사실을 놓쳤다.",
      ),
      mark(
        shape,
        "구의 지름과 밑면 지름 또는 원기둥의 높이를 정확히 비교했다.",
        "구의 중심을 지나는 가로 단면과 세로 방향의 지름을 각각 확인했다.",
        "밑면이 충분한지만 보고 높이를 확인하지 않았다.",
      ),
    ],
  };
}

function checkModified(content: string, figure?: Record<string, unknown>) {
  const m = /반지름이 \$(\d+)\$ cm/.exec(content);
  const sphere = Number(m?.[1]);
  const exact = content === modifiedPrompt(sphere, tex`\frac{3}{2}`);
  if (
    figure ||
    !Number.isInteger(sphere) ||
    sphere < 1 ||
    sphere > 100 ||
    (!exact && content !== modifiedPrompt(sphere, "2"))
  )
    throw Error("구의 반지름과 부피 배수를 확인해야 합니다.");
  const candidates: { radius: number; height: number }[] = [];
  for (let r = 1; r <= 2 * sphere ** 2; r++) {
    const h = (2 * sphere ** 2) / r;
    if (!Number.isInteger(h)) continue;
    if (
      exact ? r * r * h === 2 * sphere ** 3 : 3 * r * r * h === 8 * sphere ** 3
    )
      candidates.push({ radius: r, height: h });
  }
  if (candidates.length !== 1)
    throw Error("원기둥의 두 길이가 유일해야 합니다.");
  const { radius, height } = candidates[0];
  return {
    sphere,
    radius,
    height,
    fits: radius >= sphere && height >= 2 * sphere,
  };
}

export const sphereCylinderMatch: ReasoningFamily = {
  id: "reasoning-m1-phase2-sphere-cylinder-match",
  grade: "중1",
  section: "구의 겉넓이와 부피",
  difficulty: "심화하",
  directSelectionOnly: true,
  prerequisites: ["m1-07-03-c7", "m1-07-03-c10", "m1-07-04-c5"],
  title: "겉넓이와 부피에 맞춘 원기둥에 구가 들어가는지 판단",
  insight:
    "구와 옆넓이·부피가 같도록 원기둥의 두 길이를 정한 뒤, 높이와 별개로 구의 중심을 지나는 가로 단면의 지름을 비교한다.",
  cases: [
    ...Array.from({ length: 20 }, (_, i) => make(3 * (i + 1))),
    ...Array.from({ length: 10 }, (_, i) => [
      makeModified(4 * (i + 1), true),
      makeModified(6 * (i + 1), false),
    ]).flat(),
  ],
  solve(content, figure) {
    if (content.endsWith(modifiedEnd)) {
      const { radius, height, fits } = checkModified(content, figure);
      return conclusion(radius, height, fits);
    }
    const { radius, height, fits } = solvePrinted(content, figure);
    return conclusion(radius, height, fits);
  },
  methodEvidence(content, figure) {
    if (content.endsWith(modifiedEnd)) {
      const { sphere, radius, height } = checkModified(content, figure);
      return [
        ["옆넓이는", "부피 공식"],
        [`=${radius}$`, `=${height}$`],
        [`$${2 * sphere}$ cm`],
      ];
    }
    const { radius, height } = solvePrinted(content, figure);
    return [
      ["옆넓이는", "원기둥의 부피"],
      ["=" + radius + "$", "=" + height + "$"],
      ["밑면과 같아서", "$" + 2 * radius + "$ cm", "넣을 수 없다"],
    ];
  },
};
