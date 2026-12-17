import { read } from "../m1Medium/shared";
import { coefficient, factor, signed } from "../m2Depth/shared";
import { mark, ratio } from "../m2Functions/common";
import type { ReasoningCase, ReasoningFamily } from "../types";

const section = "일차함수의 식 구하기";
const tex = String.raw;
const answerFor = (m: number, b: number) =>
  `$y=${coefficient(m)}x${signed(b)}$이다.`;
const areaPrompt = (
  m: number,
  b: number,
  start: number,
  end: number,
  dir: string,
  area: number,
) =>
  tex`기준 직선은 $y=${m}x${signed(b)}$이다. 구하려는 일차함수의 그래프는 기준 직선과 $x=${start}$인 점에서 만난다. 또 직선 $x=${end}$에서 구하려는 그래프의 점은 기준 직선의 점보다 ${dir}에 있다. 이 세 직선으로 둘러싸인 삼각형의 넓이가 $${area}$일 때, 일차함수의 식을 구하고 이유를 설명하시오.`;
const areaPattern =
  /^기준 직선은 \$y=(-?\d+)x([+-]\d+)\$이다\. 구하려는 일차함수의 그래프는 기준 직선과 \$x=(-?\d+)\$인 점에서 만난다\. 또 직선 \$x=(-?\d+)\$에서 구하려는 그래프의 점은 기준 직선의 점보다 (위|아래)에 있다\. 이 세 직선으로 둘러싸인 삼각형의 넓이가 \$(\d+)\$일 때, 일차함수의 식을 구하고 이유를 설명하시오\.$/u;

function areaData(content: string, figure?: Record<string, unknown>) {
  const givens = read(content, figure, areaPattern);
  const [m, b, start, end, , area] = givens.map(Number);
  if (start === end || area <= 0)
    throw Error("삼각형의 조건을 확인해야 합니다.");
  const height = Math.abs(end - start);
  const gap = (2 * area) / height;
  const startY = m * start + b;
  const endY = m * end + b + (givens[4] === "위" ? gap : -gap);
  const slope = (endY - startY) / (end - start);
  if (!Number.isInteger(gap) || !Number.isInteger(slope) || !slope)
    throw Error("그래프의 조건을 확인해야 합니다.");
  return { height, gap, endY, slope, intercept: startY - slope * start };
}

function areaCase(
  m: number,
  b: number,
  start: number,
  end: number,
  change: number,
): ReasoningCase {
  const first = m * start + b;
  const reference = m * end + b;
  const width = Math.abs(end - start);
  const rise = (end - start) * change;
  const gap = Math.abs(rise);
  const area = (width * gap) / 2;
  const target = reference + rise;
  const dir = rise > 0 ? "위" : "아래";
  const slope = m + change;
  const answer = answerFor(slope, first - slope * start);
  const base = tex`$\text{밑변의 길이}=${area}\times 2\div ${width}=${gap}$`;
  const point = tex`$(${end},${target})$`;
  const slopeFact = tex`$a=${slope}$`;
  return {
    parameters: { m, b, start, end, dir, area },
    branch: (end > start ? "교점 오른쪽" : "교점 왼쪽") + " · " + dir,
    content: areaPrompt(m, b, start, end, dir, area),
    answer,
    steps: [
      tex`기준 직선에서 $x=${start}$일 때 $y=${first}$이므로 두 그래프의 교점은 $(${start},${first})$이다.`,
      tex`직선 $x=${end}$ 위에서 두 그래프와 만나는 점을 이은 세로 선분을 삼각형의 밑변으로 잡는다. 교점과 이 직선 사이의 가로 거리가 삼각형의 높이이므로 높이는 $${width}$이다.`,
      tex`삼각형의 넓이가 $${area}$이므로 ${base}이다.`,
      tex`$x=${end}$에서 기준 직선의 세로 좌표는 $${reference}$이다. 구하는 그래프의 점은 그보다 ${dir}에 있으므로 세로 좌표는 $${reference}${signed(rise)}=${target}$이다. 따라서 그래프는 점 ${point}을 지난다.`,
      tex`두 점 사이의 세로 변화량을 가로 변화량으로 나누면 기울기는 $${ratio(target - first, end - start)}$이므로 ${slopeFact}이다.`,
      tex`식 $y=ax+b$에 교점의 좌표를 넣으면 $${first}=${slope}\times ${factor(start)}+b$이다. 이를 풀면 $b=${first - slope * start}$이므로 구하는 식은 ${answer}`,
    ],
    methods: [
      mark(
        tex`가로 거리 $${width}$가 높이이고 ${base}이다. 주어진 위아래 위치를 사용하여 점 ${point}을 얻었다.`,
        "가로 거리를 높이로 구했거나 넓이에서 세로 밑변의 길이를 구했다.",
        "구하는 점의 세로 좌표를 미지수로 두고 넓이 식과 위아래 조건을 함께 적용했다.",
        "세로 좌표가 위인지 아래인지 고려하지 않고 늘 양의 길이를 더했다.",
      ),
      mark(
        tex`두 점으로부터 ${slopeFact}를 얻고 교점의 좌표를 대입해 $y$절편까지 구했다.`,
        "구한 두 점의 가로 변화량과 세로 변화량을 이용해 기울기를 구했다.",
        "기준 직선에 비해 변한 기울기를 세로 밑변의 길이와 가로 거리로 계산하고 교점을 대입했다.",
        "구하는 직선의 기울기를 기준 직선과 같다고 보았다.",
      ),
    ],
  };
}

export const areaAnchoredLine: ReasoningFamily = {
  id: "reasoning-m2-phase2-area-anchored-line",
  grade: "중2",
  section,
  difficulty: "심화하",
  directSelectionOnly: true,
  prerequisites: ["m2-04-03-c3"],
  title: "삼각형의 넓이에서 점을 복원하여 일차함수의 식 구하기",
  insight:
    "넓이와 가로 거리에서 같은 가로 좌표에 놓인 두 점의 세로 간격을 거꾸로 구한다. 안내된 위아래 위치로 두 후보 중 한 점을 정해 식을 복원한다.",
  cases: (
    [
      [2, 3, -1],
      [-2, -3, 2],
      [4, -1, 1],
    ] as const
  ).flatMap(([m, b, start]) =>
    [-4, 2].flatMap((span) =>
      [-3, 1].map((change) => areaCase(m, b, start, start + span, change)),
    ),
  ),
  solve(content, figure) {
    const { slope, intercept } = areaData(content, figure);
    return answerFor(slope, intercept);
  },
  methodEvidence(content, figure) {
    const { gap, endY, slope } = areaData(content, figure);
    const [, , , end] = read(content, figure, areaPattern);
    return [[tex`=${gap}$`, tex`$(${end},${endY})$`], [tex`$a=${slope}$`]];
  },
};

const identity = (h: number, k: number, u: number, v: number) =>
  tex`어떤 일차함수 $f$의 입력과 출력 사이에 다음 관계가 성립한다. 모든 $x$에 대하여 $f(x${signed(h)})=${coefficient(k)}f(x)${u < 0 ? "" : "+"}${coefficient(u)}x${signed(v)}$이다. 이 일차함수의 식을 구하고, 그 식이 모든 $x$에서 주어진 관계를 만족하는 이유를 설명하시오.`;
const identityPattern =
  /^어떤 일차함수 \$f\$의 입력과 출력 사이에 다음 관계가 성립한다\. 모든 \$x\$에 대하여 \$f\(x([+-]\d+)\)=(-|\d+)f\(x\)([+-]\d*)x([+-]\d+)\$이다\. 이 일차함수의 식을 구하고, 그 식이 모든 \$x\$에서 주어진 관계를 만족하는 이유를 설명하시오\.$/u;
const slopeEquation = (k: number, u: number, m: number) =>
  tex`$${coefficient(1 - k)}a=${u}$에서 $a=${m}$`;
const interceptEquation = (k: number, remainder: number, b: number) =>
  tex`$${coefficient(1 - k)}b=${remainder}$에서 $b=${b}$`;

function identityData(content: string, figure?: Record<string, unknown>) {
  const [h, scale, ux, v] = read(content, figure, identityPattern);
  const k = scale === "-" ? -1 : Number(scale);
  const u = Number(ux === "-" ? "-1" : ux === "+" ? "1" : ux);
  // Subtract the equality at x=0 from the equality at x=1: the left
  // increases by the slope, while the right increases by k times it plus u.
  const slope = u / (1 - k);
  const intercept = (Number(v) - Number(h) * slope) / (1 - k);
  if (!Number.isInteger(slope) || !slope || !Number.isInteger(intercept))
    throw Error("입력과 출력의 관계를 확인해야 합니다.");
  return {
    k,
    u,
    remainder: Number(v) - Number(h) * slope,
    slope,
    intercept,
  };
}

function identityCase(
  h: number,
  k: number,
  m: number,
  b: number,
): ReasoningCase {
  const u = (1 - k) * m;
  const v = h * m + (1 - k) * b;
  const left = tex`$f(x${signed(h)})=ax${h > 0 ? "+" : "-"}${Math.abs(h)}a+b$`;
  const multiplier = coefficient(k);
  const right = tex`$${multiplier}f(x)${u > 0 ? "+" : ""}${coefficient(u)}x${signed(v)}=(${multiplier}a${signed(u)})x${k > 0 ? "+" : ""}${multiplier}b${signed(v)}$`;
  const slope = slopeEquation(k, u, m);
  const constant = interceptEquation(k, v - h * m, b);
  const answer = answerFor(m, b);
  return {
    parameters: { h, k, u, v },
    branch:
      (h > 0 ? "입력 증가" : "입력 감소") +
      (k > 0 ? " · 출력 확대" : " · 출력 부호 전환"),
    content: identity(h, k, u, v),
    answer,
    steps: [
      tex`일차함수를 $f(x)=ax+b$로 놓는다. 입력이 바뀐 왼쪽은 ${left}이다.`,
      tex`오른쪽을 전개하고 $x$항을 모으면 ${right}이다.`,
      tex`모든 $x$에서 두 일차식이 같으므로 $x$의 계수는 같고 상수항도 같다. 계수에서 $a=${multiplier}a${signed(u)}$이므로 ${slope}를 얻는다.`,
      tex`상수항을 같게 놓으면 $${h}a+b=${multiplier}b${signed(v)}$이다. 이미 구한 기울기를 대입하면 ${constant}를 얻는다.`,
      tex`구한 두 값을 대입하면 주어진 관계의 왼쪽과 오른쪽은 모두 $${coefficient(m)}x${signed(m * h + b)}$이다. 이 식은 모든 $x$에서 같으므로 구하는 일차함수는 ${answer}`,
    ],
    methods: [
      mark(
        tex`양쪽을 $x$의 일차식으로 전개하고 계수를 같게 놓아 ${slope}를 얻었다.`,
        "왼쪽과 오른쪽의 일차식 중 하나를 올바르게 전개했다.",
        "두 입력에서의 관계를 적고 두 식을 빼서 기울기를 결정했다.",
        "모든 입력의 관계를 입력 한 곳에서만 확인하고 기울기를 정했다.",
      ),
      mark(
        tex`상수항을 같게 놓아 ${constant}를 얻고 두 식이 모든 입력에서 같은 식임을 확인했다.`,
        "상수항의 관계를 세웠거나 기울기를 넣어 절편을 구했다.",
        "입력이 영일 때의 관계에서 절편을 구한 뒤 양쪽 식이 같아짐을 보였다.",
        "입력을 바꿀 때 상수항에 생기는 변화량을 빠뜨렸다.",
      ),
    ],
  };
}

export const repeatedFunctionRule: ReasoningFamily = {
  id: "reasoning-m2-phase2-repeated-function-rule",
  grade: "중2",
  section,
  difficulty: "심화하",
  directSelectionOnly: true,
  prerequisites: ["m2-04-01-c5", "m2-01-07-c2"],
  title: "모든 입력에서 성립하는 관계를 이용해 일차함수의 식 구하기",
  insight:
    "두 곳에 나타난 같은 함수식을 각각 전개한다. 입력마다 값이 같으려면 두 일차식의 계수와 상수항이 각각 같아야 하므로 기울기와 절편이 차례로 정해진다.",
  cases: [-3, 2].flatMap((h) =>
    [-1, 2].flatMap((k) =>
      (
        [
          [-3, 2],
          [2, -3],
          [4, 5],
        ] as const
      ).map(([m, b]) => identityCase(h, k, m, b)),
    ),
  ),
  solve(content, figure) {
    const { slope, intercept } = identityData(content, figure);
    return answerFor(slope, intercept);
  },
  methodEvidence(content, figure) {
    const { k, u, remainder, slope, intercept } = identityData(content, figure);
    return [
      [slopeEquation(k, u, slope)],
      [interceptEquation(k, remainder, intercept)],
    ];
  },
};
