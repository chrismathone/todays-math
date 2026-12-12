import type { ReasoningCase } from "../types";
import { list, mark, medium, read } from "./shared";
import { point, segment, triangle } from "./geometry";

// Crossing, nested and coincident endpoints of the two sets of lengths.
// In particular, the two valid ranges can meet at one integer.
const givens = [
  [4, 6, 3, 9, "모두"],
  [3, 8, 4, 5, "모두"],
  [3, 6, 3, 10, "모두"],
  [4, 6, 4, 8, "하나"],
  [5, 6, 2, 7, "하나"],
  [4, 8, 3, 7, "하나"],
  [4, 5, 4, 9, "가"],
  [4, 11, 4, 7, "가"],
  [5, 9, 2, 8, "가"],
  [4, 8, 3, 5, "나"],
  [4, 5, 4, 8, "나"],
  [3, 9, 5, 8, "나"],
] as const;

const requirement = {
  모두: "두 삼각형을 모두 작도할 수 있도록",
  하나: "두 삼각형 중 정확히 하나만 작도할 수 있도록",
  가: "(가)는 작도할 수 있고 (나)는 작도할 수 없도록",
  나: "(나)는 작도할 수 있고 (가)는 작도할 수 없도록",
};

function candidates(label: string, x: number, y: number) {
  const lo = y - x,
    hi = x + y;
  const values = Array.from({ length: hi - lo - 1 }, (_, i) => lo + i + 1);
  return {
    values,
    reason: `(${label})에서 밑변은 $${x}+${y}=${hi}$보다 짧아야 한다. 밑변과 길이가 $${x}$인 변의 길이를 더한 값이 $${y}$보다 커야 하므로 밑변은 $${y}-${x}=${lo}$보다 길어야 한다. 따라서 가능한 자연수는 ${list(values)}이다.`,
  };
}

function make([
  ac,
  bc,
  ad,
  bd,
  condition,
]: (typeof givens)[number]): ReasoningCase {
  const a = candidates("가", ac, bc),
    b = candidates("나", ad, bd);
  const common = a.values.filter((n) => b.values.includes(n));
  const onlyA = a.values.filter((n) => !b.values.includes(n));
  const onlyB = b.values.filter((n) => !a.values.includes(n));
  const single = [...onlyA, ...onlyB].sort((x, y) => x - y);
  const valid = { 모두: common, 하나: single, 가: onlyA, 나: onlyB }[condition];
  if (!common.length || !single.length || !valid.length)
    throw new Error("두 작도의 조건을 구별할 수 없습니다.");
  const answer = list(valid);
  const excluded = condition === "모두" ? single[0] : common[0];
  const grouping = [
    onlyA.length
      ? `(가)만 가능한 길이는 ${list(onlyA)}이다.`
      : "(가)만 가능한 길이는 없다.",
    onlyB.length
      ? `(나)만 가능한 길이는 ${list(onlyB)}이다.`
      : "(나)만 가능한 길이는 없다.",
    `둘 다 가능한 길이는 ${list(common)}이다.`,
  ].join(" ");
  const summary = {
    모두: "두 목록에서 공통으로 나오는 길이만 남긴다.",
    하나: "두 목록에 공통으로 나오는 길이는 빼고 한쪽에만 나오는 길이를 모두 모은다.",
    가: "(가)의 목록에서 (나)에도 나오는 길이를 모두 뺀다.",
    나: "(나)의 목록에서 (가)에도 나오는 길이를 모두 뺀다.",
  }[condition];
  const verify = (base: number, x: number, y: number) =>
    base <= y - x
      ? `$${base}+${x}=${base + x}${base + x === y ? "" : "<" + y}$로 두 변의 길이의 합이 $${y}$보다 크지 않아 불가능하다.`
      : base >= x + y
        ? `$${x}+${y}=${x + y}${x + y === base ? "" : "<" + base}$로 두 고정된 변의 길이의 합이 밑변보다 크지 않아 불가능하다.`
        : `$${base}+${x}=${base + x}>${y}$이고 $${x}+${y}=${x + y}>${base}$이므로 가능하다.`;
  const examples =
    condition === "하나"
      ? [onlyA[0], onlyB[0]].filter((n) => n !== undefined)
      : [valid[0]];
  return {
    parameters: { ac, bc, ad, bd, condition },
    branch: {
      모두: "두 작도가 모두 가능",
      하나: "한쪽에서만 작도 가능",
      가: "첫째 작도만 가능",
      나: "둘째 작도만 가능",
    }[condition],
    content: `길이의 단위는 cm이다. 길이가 자연수인 선분 ${segment("AB")}를 밑변으로 다음 두 삼각형의 작도를 각각 시도한다.\n(가) $\\overline{\\mathrm{AC}}=${ac}$, $\\overline{\\mathrm{BC}}=${bc}$인 ${triangle("ABC")}\n(나) $\\overline{\\mathrm{AD}}=${ad}$, $\\overline{\\mathrm{BD}}=${bd}$인 ${triangle("ABD")}\n\n${requirement[condition]} 정할 수 있는 ${segment("AB")}의 길이를 모두 구하고, 두 원을 이용한 작도에서 다른 길이가 불가능한 이유를 설명하시오.`,
    answer,
    steps: [
      `점 ${point("A")}와 점 ${point("B")}를 중심으로 각각 주어진 변의 길이를 반지름으로 하는 원을 그린다. 두 원이 밑변을 포함하는 직선 밖에서 만나야 그 교점을 나머지 꼭짓점으로 잡을 수 있다.`,
      `밑변이 두 반지름의 합보다 길면 두 원이 떨어지고, 두 반지름의 차보다 짧으면 한 원이 다른 원 안에 들어간다. 두 반지름의 합이나 차와 같을 때는 두 원이 한 점에서만 만나 세 점이 한 직선 위에 놓인다. 따라서 밑변은 주어진 두 길이의 차보다 크고 합보다 작아야 한다.`,
      `거꾸로 이 두 조건이 맞으면 밑변과 주어진 짧은 변의 합은 긴 변보다 크고, 주어진 두 변의 합도 밑변보다 크다. 밑변과 긴 변의 길이를 더하면 짧은 변의 길이보다 항상 크다. 따라서 삼각형을 만드는 조건을 모두 만족한다.`,
      a.reason,
      b.reason,
      grouping,
      ...examples.map(
        (value) =>
          `밑변이 $${value}$일 때 (가)는 ${verify(value, ac, bc)} (나)는 ${verify(value, ad, bd)}`,
      ),
      `두 목록에 없는 길이는 어느 쪽도 작도할 수 없다. ${summary} 따라서 구하는 길이는 ${answer}이다.`,
    ],
    methods: [
      mark(
        `작도한 두 원의 교점이 밑변을 포함한 직선 밖에 있어야 함을 보이고 (가)의 두 경계 $${bc - ac}$과 $${ac + bc}$를 모두 제외했다.`,
        `(가)의 밑변이 $${ac + bc}$보다 작아야 함을 설명했다.`,
        `(가)에서 세 변 중 가장 긴 변이 바뀌는 경우를 나누어 삼각형이 되는 길이를 점검했다.`,
        `밑변이 $${bc - ac}$일 때도 두 원이 한 점에서 만나므로 삼각형을 그릴 수 있다고 보았다.`,
      ),
      mark(
        `(나)에서 밑변의 길이가 $${bd - ad}$보다 크고 $${ad + bd}$보다 작다는 두 조건으로 ${list(b.values)}을 구했다.`,
        `(나)에서 두 길이의 차 또는 합으로 가능한 길이의 한쪽 끝을 구했다.`,
        `반지름이 $${ad}$와 $${bd}$인 두 원이 두 점에서 만나는 자연수 간격을 빠짐없이 조사했다.`,
        `두 길이의 차 $${bd - ad}$ 이하에서는 한 원이 다른 원 안에 들거나 한 점에서만 만나는 것을 놓쳤다.`,
      ),
      mark(
        `두 목록에서 요구에 맞는 ${answer}을 모두 찾고 $${excluded}$을 제외해야 하는 이유를 보였다.`,
        `(가)와 (나)가 모두 가능한 길이 $${common[0]}$을 찾아 두 작도를 비교했다.`,
        `가능한 밑변 길이를 표의 가로 칸에 하나씩 쓰고 두 줄에 작도 가능 여부를 표시하여 골랐다.`,
        condition === "모두"
          ? `한쪽만 가능한 $${excluded}$도 포함했다.`
          : `두 삼각형이 모두 그려지는 $${excluded}$도 포함했다.`,
      ),
    ],
  };
}

export const sharedBase = medium({
  id: "reasoning-m1-shared-base",
  section: "작도",
  geometryPoints: "ABCD",
  title: "같은 밑변으로 시도하는 두 삼각형 작도",
  insight:
    "각 작도에서 두 원이 한 점에서만 만나는 길이를 빼고, 두 목록이 겹치는 부분과 한쪽에만 남는 부분을 구분한다.",
  cases: givens.map(make),
  solve(content, figure) {
    const [ac, bc, ad, bd, rule] = read(
      content,
      figure,
      /^길이의 단위는 cm이다\. 길이가 자연수인 선분 \$\\overline\{\\mathrm\{AB\}\}\$를 밑변으로 다음 두 삼각형의 작도를 각각 시도한다\.\n\(가\) \$\\overline\{\\mathrm\{AC\}\}=([1-9]\d?)\$, \$\\overline\{\\mathrm\{BC\}\}=([1-9]\d?)\$인 \$\\triangle \\mathrm\{ABC\}\$\n\(나\) \$\\overline\{\\mathrm\{AD\}\}=([1-9]\d?)\$, \$\\overline\{\\mathrm\{BD\}\}=([1-9]\d?)\$인 \$\\triangle \\mathrm\{ABD\}\$\n\n(두 삼각형을 모두 작도할 수 있도록|두 삼각형 중 정확히 하나만 작도할 수 있도록|\(가\)는 작도할 수 있고 \(나\)는 작도할 수 없도록|\(나\)는 작도할 수 있고 \(가\)는 작도할 수 없도록) 정할 수 있는 \$\\overline\{\\mathrm\{AB\}\}\$의 길이를 모두 구하고, 두 원을 이용한 작도에서 다른 길이가 불가능한 이유를 설명하시오\.$/,
    );
    // The largest of the three sides must be shorter than the other two
    // together, even when one of the compass radii is the longest side.
    const sides = [ac, bc, ad, bd].map(Number);
    const answers = [];
    for (let base = 1; base < 2 * Math.max(...sides); base++) {
      const possible = (a: number, b: number) =>
        2 * Math.max(base, a, b) < base + a + b;
      const first = possible(sides[0], sides[1]),
        second = possible(sides[2], sides[3]);
      if (
        rule.includes("모두")
          ? first && second
          : rule.includes("정확히")
            ? first !== second
            : rule.startsWith("(가)")
              ? first && !second
              : second && !first
      )
        answers.push(base);
    }
    if (!answers.length) throw new Error("조건에 맞는 작도가 없습니다.");
    return list(answers);
  },
});
