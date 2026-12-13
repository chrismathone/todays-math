import { printed } from "../g6Depth/print";
import { numbers, range, readPrompt, requireResults } from "../space/shared";
import type { ReasoningCase, ReasoningFamily } from "../types";

type Strips = [
  width: number,
  short: number,
  long: number,
  one: number,
  two: number,
];
const layers: Strips[] = [
  [9, 2, 3, 5, 7],
  [10, 2, 5, 4, 7],
  [11, 3, 4, 7, 10],
  [12, 3, 5, 7, 11],
  [10, 2, 6, 7, 8],
  [11, 2, 6, 8, 9],
  [12, 3, 5, 6, 7],
  [13, 3, 6, 10, 12],
  [8, 2, 3, 4, 7],
  [9, 2, 5, 3, 7],
  [10, 3, 4, 4, 7],
  [11, 2, 6, 4, 10],
];
const gapAnswer = (left: number, gaps: number[]) =>
  `왼쪽 $${left}$개일 때 빈칸 ${numbers(gaps, "번")}`;
function gapCase([width, short, long, one, two]: Strips): ReasoningCase {
  const count = short + long,
    length = count + 1,
    limit = width - count;
  const first = Math.max(1, two - count),
    last = Math.min(one, limit);
  const starts = range(first, last);
  const possible: number[] = [];
  const outcomes: string[] = [];
  const work = [short, long].map((left) => {
    const valid: number[] = [];
    const checks = starts.map((start) => {
      const gap = start + left;
      const evaluation = `$${start}$번에서 시작하면 빈칸은 $${start}+${left}=${gap}$번이다.`;
      if (gap === one || gap === two)
        return `${evaluation} $${gap}$번의 셋째 층이 뜨므로 제외한다.`;
      valid.push(gap);
      possible.push(gap);
      const end = start + count;
      const detail =
        gap < one
          ? "두 곳 모두 빈칸 오른쪽에"
          : gap > two
            ? "두 곳 모두 빈칸 왼쪽에"
            : "두 곳이 빈칸 양쪽에 하나씩";
      return `${evaluation} 끝은 $${start}+${count}=${end}$번이고 ${detail} 받침이 있다.`;
    });
    if (valid.length) outcomes.push(gapAnswer(left, valid));
    return `왼쪽에 $${left}$개를 놓는 경우이다. ${checks.join(" ")}`;
  });
  const answer = outcomes.join(" / ");
  const together = possible.some((g) => g < one || g > two),
    apart = possible.some((g) => g > one && g < two);
  const example = possible[0];
  const widthTop = two - one + 1;
  const reason =
    two === one + 1
      ? `$${one}$번과 $${two}$번은 이웃하므로 그 사이에 빈칸을 둘 수 없다. 두 받침은 한 묶음 안에 있어야 한다.`
      : widthTop > long
        ? `두 자리를 한 묶음에서 받치려면 양 끝을 포함해 $${two}-${one}+1=${two - one}+1=${widthTop}$칸이 필요하다. 더 긴 묶음도 $${long}$칸뿐이므로 두 자리는 반드시 빈칸 양쪽에 나뉜다.`
        : `두 자리를 포함한 길이는 $${two}-${one}+1=${two - one}+1=${widthTop}$칸으로 긴 묶음의 $${long}$칸을 넘지 않는다. 빈칸이 두 자리 사이는 물론 바깥에 올 수 있는지도 확인해야 한다.`;
  return printed({
    parameters: { width, lengths: [short, long], supports: [one, two] },
    branch:
      together && apart
        ? "두 받침이 한 묶음 또는 두 묶음에 놓임"
        : together
          ? "한 묶음이 두 곳을 함께 받침"
          : "두 묶음이 한 곳씩 받침",
    content: `쌓기나무를 첫째 층에 $${width}$개 빈틈없이 한 줄로 놓고 왼쪽부터 $1$번, $2$번 순으로 번호를 붙였다. 둘째 층에는 $${short}$개와 $${long}$개를 각각 한 묶음으로 이어 놓았다. 두 묶음 사이는 한 칸 비웠다. 두 묶음의 순서는 정해지지 않았다. 셋째 층은 $${one}$번과 $${two}$번 자리에 하나씩 놓았다.\n\n위층의 쌓기나무마다 바로 아래에 쌓기나무가 있다. 둘째 층의 왼쪽 묶음에 있는 쌓기나무 수와 두 묶음 사이 빈칸의 번호를 짝지어 모두 구하고 이유를 설명하시오.`,
    answer,
    steps: [
      `셋째 층의 $${one}$번과 $${two}$번에는 바로 아래인 둘째 층에도 쌓기나무가 있어야 한다. 두 자리 모두 둘째 층의 처음과 끝 사이에 양 끝을 포함해 들어가야 하며 묶음 사이의 빈칸도 될 수 없다.`,
      reason,
      `둘째 층에는 $${short}+${long}=${count}$개가 있고 사이의 빈칸까지 $${count}+1=${length}$칸을 차지한다. 첫 자리에서 오른쪽으로 $${length}-1=${count}$칸 가면 끝이다. 따라서 첫 자리는 아무리 늦어도 $${width}-${count}=${limit}$번이다.`,
      `${two <= length ? `$1$번에서 시작해도 끝이 $1+${count}=${length}$번이므로 $${two}$번까지 닿는다.` : `끝이 $${two}$번까지는 닿아야 하므로 첫 자리는 $${two}-${count}=${two - count}$번보다 앞일 수 없다.`} 또 $${one}$번을 받치려면 $${one}$번보다 뒤에서 시작할 수 없다. 판 안에서 가능한 첫 자리는 ${numbers(starts, "번")}이다.`,
      `왼쪽 묶음의 첫 자리에서 그 묶음의 개수만큼 오른쪽으로 가면 묶음 바로 다음 빈칸이 된다. 두 순서에서 이 빈칸이 어느 자리에 오는지 비교한다.`,
      ...work,
      `남은 배치마다 처음부터 빈칸 바로 전까지 왼쪽 묶음을 놓고 빈칸 다음부터 끝까지 나머지 묶음을 놓으면 된다. 두 묶음은 모두 첫째 층 위에 있고, $${one}$번과 $${two}$번도 빠짐없이 받친다. 따라서 답은 ${answer}이다.`,
    ],
    methods: [
      {
        full: `두 받침 $${one}$번과 $${two}$번이 모두 둘째 층의 양 끝 안에 있어야 하고 두 묶음 사이에 빠져도 안 됨을 설명한다.`,
        partial: `$${one}$번에는 빈칸을 둘 수 없음을 설명한다.`,
        alternative: `셋째 층에서 수직으로 내려와 첫째 층 $${one}$번과 $${two}$번에 표시한 후 그 위 둘째 층 자리를 먼저 채운다.`,
        error: `$${one}$번과 $${two}$번이 $${length}$칸 안에만 있으면 된다고 보아 사이의 빈칸이 그중 하나인 경우도 허용한다.`,
      },
      {
        full: `전체 $${width}$칸 안에서 두 자리를 포함하도록 $${length}$칸을 놓는 시작점을 ${numbers(starts, "번")}으로 좁힌다.`,
        partial: `끝이 $${width}$번을 넘지 않게 하는 마지막 시작점 $${limit}$번을 찾는다.`,
        alternative: `둘째 층의 오른쪽 끝부터 정한다. $${two}$번 이상 $${width}$번 이하에서 $${count}$칸 되돌아가 처음이 $${one}$번 이내인지 검사한다.`,
        error: `시작 번호에 $${length}$를 더한 곳이 끝이라고 보아 실제보다 한 칸 길게 센다.`,
      },
      {
        full: `왼쪽 묶음이 $${short}$개일 때와 $${long}$개일 때를 모두 조사하여 실제로 받침이 있는 $${possible.length}$가지 짝만 남긴다.`,
        partial: `빈칸이 $${example}$번인 배치를 한 가지 보인다.`,
        alternative: `빈칸을 한 칸씩 옮기며 양옆에 $${short}$개와 $${long}$개를 두 순서로 나란히 붙인 뒤 $${one}$번과 $${two}$번의 바로 아래를 확인한다.`,
        error: `빈칸이 $${example}$번이라는 것만 쓰고 왼쪽 묶음에 있는 쌓기나무 수를 밝히지 않는다.`,
      },
    ],
  });
}

export const gap: ReasoningFamily = {
  id: "reasoning-g6-spatial-gap",
  grade: "초6",
  section: "2-3-5 쌓은 모양과 쌓기나무의 개수 알아보기 (4)",
  difficulty: "심화중",
  title: "두 묶음 사이의 빈칸",
  insight:
    "두 묶음이 차지하는 길이뿐 아니라 셋째 층의 두 자리가 실제로 받쳐지는지 확인하고 두 순서에 따라 달라지는 빈칸을 찾아야 한다.",
  cases: layers.map(gapCase),
  solve(content, figure) {
    const [n, a, b, p, q] = readPrompt(
      content,
      /^쌓기나무를 첫째 층에 \$([1-9]\d?)\$개 빈틈없이 한 줄로 놓고 왼쪽부터 \$1\$번, \$2\$번 순으로 번호를 붙였다\. 둘째 층에는 \$([1-9]\d?)\$개와 \$([1-9]\d?)\$개를 각각 한 묶음으로 이어 놓았다\. 두 묶음 사이는 한 칸 비웠다\. 두 묶음의 순서는 정해지지 않았다\. 셋째 층은 \$([1-9]\d?)\$번과 \$([1-9]\d?)\$번 자리에 하나씩 놓았다\.\n\n위층의 쌓기나무마다 바로 아래에 쌓기나무가 있다\. 둘째 층의 왼쪽 묶음에 있는 쌓기나무 수와 두 묶음 사이 빈칸의 번호를 짝지어 모두 구하고 이유를 설명하시오\.$/,
      figure,
    ).map(Number);
    if (a >= b || p >= q || q > n)
      throw Error("묶음과 받침 위치를 확인하세요.");
    const answers: string[] = [];
    for (const left of [a, b]) {
      const valid: number[] = [];
      for (let hole = 1; hole <= n; hole++) {
        const occupied = [
          ...range(hole - left, hole - 1),
          ...range(hole + 1, hole + (left === a ? b : a)),
        ];
        if (
          occupied.every((pos) => pos >= 1 && pos <= n) &&
          occupied.includes(p) &&
          occupied.includes(q)
        )
          valid.push(hole);
      }
      if (valid.length) answers.push(gapAnswer(left, valid));
    }
    return requireResults(answers).join(" / ");
  },
};
