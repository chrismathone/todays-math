import { fraction } from "../middle/shared";
import { read } from "../m1Depth/shared";
import { mark, medium } from "../m1Medium/shared";
import type { ReasoningCase } from "../types";

const givens = [
  [1, 240, 1, 2],
  [1, 216, 1, 3],
  [1, 280, 4, 1],
  [1, 300, 5, 1],
  [1, 288, 2, 1],
  [1, 300, 3, 2],
  [1, 240, 3, 5],
  [1, 264, 3, 8],
  [2, 336, 2, 1],
  [2, 276, 3, 1],
  [2, 288, 1, 6],
  [2, 236, 7, 1],
  [2, 216, 2, 1],
  [2, 228, 1, 3],
  [2, 220, 4, 1],
  [2, 300, 2, 3],
] as const;

const point = (i: number) => `\\mathrm{${"ABC"[i]}}`;
const choice = (indices: number[]) => `$${indices.map(point).join(",")}$`;
const result = (indices: number[], angles: string[]) =>
  `${choice(indices)}에서 외각, $(${angles.map((t) => t + "^\\circ").join(",")})$`;

function make([count, sum, a, b]: (typeof givens)[number]): ReasoningCase {
  const single = count === 1;
  const fixed = single ? 180 - sum / 2 : (sum - 180) / 2;
  const other = 180 - fixed;
  const roles = [0, 1, 2];
  const answers: string[] = [];
  const work: string[] = [];
  const firstReason = single
    ? `외각 하나를 고른 꼭짓점의 내각을 $x$, 다른 두 내각을 $y$, $z$라 한다. 이 외각의 크기는 $y+z$이다. 고른 세 각의 합은 $(y+z)+y+z=2(y+z)$이므로 $y+z=${sum}\\div 2=${other}$이다.`
    : `내각 하나를 고른 꼭짓점의 내각을 $x$, 다른 두 내각을 $y$, $z$라 한다. 두 외각은 각각 $x+z$, $x+y$이다. 따라서 고른 세 각의 합은 $x+(x+z)+(x+y)=2x+(x+y+z)=2x+180$이다.`;
  for (const index of roles) {
    const parts = [a, b, a + b][index];
    const value = index === 2 ? other : fixed;
    const unit = value / parts;
    const [u, v] = [a * unit, b * unit];
    const w = 180 - u - v;
    const lead = `$\\angle ${point(index)}=${fixed}$이면 ${index === 2 ? `나머지 두 내각의 합이 $${other}$이므로 $${a}+${b}=${a + b}$몫이 $${other}$이다.` : `이 각이 $${parts}$몫에 해당한다.`} 한 몫은 $${value}\\div ${parts}=${unit}$이다.`;
    const angles = `$\\angle ${point(0)}=${unit}\\times ${a}=${u}$, $\\angle ${point(1)}=${unit}\\times ${b}=${v}$이므로 $\\angle ${point(2)}=180-${u}-${v}=${w}$이다.`;
    if (w <= 0) {
      work.push(
        `${lead} ${angles} ${w === 0 ? "내각이 $0$이면 두 변이 벌어지지 않아 삼각형이 생기지 않는다." : "내각이 음수가 될 수 없으므로 이 경우는 제외한다."}`,
      );
      continue;
    }
    const inside = [u, v, w];
    const marked = single ? [index] : roles.filter((i) => i !== index);
    const check = inside.map((m, i) =>
      marked.includes(i) ? `(180-${m})` : String(m),
    );
    const values = inside.map((m, i) => (marked.includes(i) ? 180 - m : m));
    work.push(
      `${lead} ${angles} ${choice(marked)}에서 외각을 고르면 합은 $${check.join("+")}=${values.join("+")}=${sum}$이고 $${u}:${v}=${a}:${b}$도 성립한다.`,
    );
    answers.push(result(marked, inside.map(String)));
  }
  const answer = answers.join(" / ");
  return {
    parameters: { count, sum, ratio: [a, b] },
    branch: single
      ? "외각을 고른 한 곳의 내각 찾기"
      : "내각을 고른 한 곳의 내각 찾기",
    content: `$\\triangle \\mathrm{ABC}$의 각 꼭짓점에서 내각과 외각 중 하나씩 골랐다. 고른 세 각 중 외각은 $${count}$개이고 세 각의 크기의 합은 $${sum}^\\circ$이다. 두 내각의 크기의 비는 $\\angle \\mathrm{A}:\\angle \\mathrm{B}=${a}:${b}$이다.\n\n외각을 고른 꼭짓점과 그때의 세 내각의 크기를 $(\\angle \\mathrm{A},\\angle \\mathrm{B},\\angle \\mathrm{C})$ 순서로 짝지어 모두 구하고 그 이유를 설명하시오.`,
    answer,
    steps: [
      `어느 꼭짓점에서 외각을 골랐는지 모르므로 한 곳에서만 고른 종류의 각에 주목한다. 각의 크기는 도 단위로 나타낸다. 한 꼭짓점의 외각은 $180$에서 그 꼭짓점의 내각을 뺀 값이다. 세 내각의 합이 $180$이므로 이 값은 다른 두 내각의 합과 같다.`,
      `${firstReason}`,
      single
        ? `세 내각의 합이 $180$이므로 $x=180-${other}=${fixed}$이다.`
        : `$2x+180=${sum}$이므로 $2x=${sum}-180=${sum - 180}$, $x=${sum - 180}\\div 2=${fixed}$이다. 따라서 $y+z=180-${fixed}=${other}$이다.`,
      `$x$는 세 내각 중 어느 하나이다. 두 내각 $\\angle \\mathrm{A}$와 $\\angle \\mathrm{B}$를 각각 $${a}$몫과 $${b}$몫으로 보고 $x$의 위치에 따라 한 몫을 정한다.`,
      ...work,
      `남긴 경우마다 세 내각이 모두 양수이고 합이 $180$이다. 임의의 선분 $\\overline{\\mathrm{AB}}$의 양 끝에서 구한 두 내각만큼 같은 쪽으로 반직선을 그으면 두 각의 합이 $180$보다 작아 한 점 $\\mathrm{C}$에서 만난다. 따라서 모두 실제 삼각형으로 만들 수 있다.`,
      `가능한 세 위치를 모두 살폈으므로 답은 ‘${answer}’이다.`,
    ],
    methods: [
      mark(
        `외각이 이웃하지 않은 두 내각의 합임을 이용해 ${single ? "외각" : "내각"}을 고른 한 꼭짓점의 내각이 $${fixed}^\\circ$임을 보였다.`,
        `고른 외각 한 개를 나머지 두 내각의 합으로 바꾸었다.`,
        single
          ? `내각 하나 대신 외각을 넣었을 때 늘어난 $${sum}-180=${sum - 180}$을 두 각의 차로 보고 합 $180$과 함께 이용했다.`
          : `세 외각의 합 $360$에서 $${sum}$을 뺀 값이 내각을 고른 곳의 외각과 내각의 차임을 이용했다.`,
        `고른 세 각의 합 $${sum}^\\circ$를 세 내각의 합으로 잘못 사용했다.`,
      ),
      mark(
        `크기가 $${fixed}^\\circ$인 내각의 위치를 세 곳으로 나누고 나머지 두 각의 크기의 비가 $${a}:${b}$임을 이용해 두 각의 크기를 모두 구했다.`,
        `$\\angle \\mathrm{C}=${fixed}^\\circ$인 경우 한 몫을 $${other}\\div ${a + b}=${other / (a + b)}$로 구했다.`,
        `세 내각을 도 단위로 $${a === 1 ? "" : a}t$, $${b === 1 ? "" : b}t$, $180-${a + b}t$로 놓고 각 식이 $${fixed}$인 경우를 따로 풀었다.`,
        `주어진 내각의 비 $${a}:${b}$를 두 외각의 비로 사용했다.`,
      ),
      mark(
        `세 내각이 모두 양수인 경우가 $${answers.length}$가지임을 보이고 외각의 위치와 합을 확인했다.`,
        `$\\angle \\mathrm{C}=${fixed}^\\circ$일 때 고른 세 각의 합이 $${sum}^\\circ$임을 확인했다.`,
        `양수인 두 내각으로 반직선을 그려 만나는지 판단하고 선택한 외각마다 $180^\\circ$에서 해당 내각을 빼어 검산했다.`,
        `$${fixed}^\\circ$를 그대로 선택한 외각의 크기로 잘못 읽었다.`,
      ),
    ],
  };
}

export const turns = medium({
  id: "reasoning-m1-bridge-turns",
  section: "삼각형의 내각과 외각",
  geometryPoints: "ABC",
  title: "세 꼭짓점에서 따로 고른 내각과 외각",
  insight:
    "외각을 다른 두 내각의 합으로 바꾸어 크기가 정해지는 내각을 찾고, 그 각의 세 위치에 따라 비가 정하는 나머지 내각이 실제로 가능한지 판별한다.",
  cases: givens.map(make),
  solve(content, figure) {
    const [k, total, a, b] = read(
      content,
      figure,
      /^\$\\triangle \\mathrm\{ABC\}\$의 각 꼭짓점에서 내각과 외각 중 하나씩 골랐다\. 고른 세 각 중 외각은 \$([12])\$개이고 세 각의 크기의 합은 \$([1-9]\d*)\^\\circ\$이다\. 두 내각의 크기의 비는 \$\\angle \\mathrm\{A\}:\\angle \\mathrm\{B\}=([1-9]\d*):([1-9]\d*)\$이다\.\n\n외각을 고른 꼭짓점과 그때의 세 내각의 크기를 \$\(\\angle \\mathrm\{A\},\\angle \\mathrm\{B\},\\angle \\mathrm\{C\}\)\$ 순서로 짝지어 모두 구하고 그 이유를 설명하시오\.$/,
    ).map(Number);
    // Evaluate each possible sum of supplements at zero and one part.
    // Its change per part gives the unique scale even for fractional angles.
    const answers: string[] = [];
    for (const marked of k === 1
      ? [[0], [1], [2]]
      : [
          [1, 2],
          [0, 2],
          [0, 1],
        ]) {
      const sumAt = (t: number) =>
        [a * t, b * t, 180 - a * t - b * t].reduce(
          (s, x, i) => s + (marked.includes(i) ? 180 - x : x),
          0,
        );
      const step = sumAt(1) - sumAt(0);
      const den = Math.abs(step),
        num = (total - sumAt(0)) * Math.sign(step);
      const angles = [a * num, b * num, 180 * den - (a + b) * num];
      if (angles.every((v) => v > 0))
        answers.push(
          result(
            marked,
            angles.map((x) => fraction(x, den)),
          ),
        );
    }
    if (!answers.length) throw Error("세 내각이 모두 양수인 경우가 없습니다.");
    return answers.join(" / ");
  },
});
