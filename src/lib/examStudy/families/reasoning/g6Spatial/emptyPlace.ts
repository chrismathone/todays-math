import { printed } from "../g6Depth/print";
import { range, readPrompt, requireResults } from "../space/shared";
import type { ReasoningCase, ReasoningFamily } from "../types";

type Outline = [left: number, center: number, right: number, stock: number];
const outlines: Outline[] = [
  [2, 4, 3, 8],
  [3, 6, 4, 11],
  [5, 7, 4, 14],
  [6, 3, 7, 15],
  [2, 5, 6, 9],
  [3, 2, 5, 8],
  [5, 6, 2, 10],
  [5, 3, 7, 12],
  [3, 3, 6, 9],
  [8, 4, 4, 11],
  [5, 5, 6, 9],
  [4, 7, 4, 9],
];
const names = ["왼쪽", "가운데", "오른쪽"];
const pair = (blank: number, total: number) =>
  `빈칸은 ${names[blank]}, 전체 $${total}$개`;

function emptyPlaceCase([left, center, right, stock]: Outline): ReasoningCase {
  const heights = [left, center, right],
    all = left + center + right;
  const lacking = all - stock;
  const possible: string[] = [];
  const trials = names.map((where, empty) => {
    const [a, b] = [0, 1, 2]
      .filter((i) => i !== empty)
      .sort((i, j) => heights[i] - heights[j]);
    const h = heights[a],
      same = h === heights[b];
    const capacity = same ? 2 * (h - 1) : h - 1;
    const premise = `뒷줄 ${where} 칸이 비면 남은 두 곳은 ${names[a]} 칸과 ${names[b]} 칸이다. 앞에서 각각 $${h}$층, $${heights[b]}$층으로 보이므로 뒷줄은 두 곳 모두 $${h}$층이다.`;
    const limit = same
      ? `두 곳 모두 앞 기둥을 $${h}-1=${h - 1}$층씩 낮출 수 있어 합쳐서 $${h - 1}+${h - 1}=${capacity}$층까지 낮출 수 있다.`
      : `${names[b]} 칸의 앞 기둥은 $${heights[b]}$층 그대로여야 한다. ${names[a]} 칸의 앞 기둥만 $${h}-1=${capacity}$층까지 낮출 수 있다.`;
    if (lacking > capacity)
      return `${premise} ${limit} $${capacity}<${lacking}$이므로 앞줄을 $${stock}$개로 만들 수 없다.`;
    const first = Math.min(h - 1, lacking),
      rest = lacking - first;
    const row = heights.slice();
    row[a] -= first;
    row[b] -= rest;
    possible.push(pair(empty, stock + 2 * h));
    const split = same
      ? `${names[a]} 칸에서 $${first}$층, ${names[b]} 칸에서 $${lacking}-${first}=${rest}$층 낮추면 각각 $${h}-${first}=${row[a]}$층, $${h}-${rest}=${row[b]}$층이 된다.`
      : `${names[a]} 칸의 앞 기둥을 $${h}-${lacking}=${row[a]}$층으로 만들면 된다.`;
    return `${premise} ${limit} ${split} 앞줄의 개수는 왼쪽부터 더하면 $${row.join("+")}=${row[0] + row[1]}+${row[2]}=${stock}$개이다. 뒷줄은 $${h}\\times2=${2 * h}$개이므로 전체는 $${stock}+${2 * h}=${stock + 2 * h}$개이다.`;
  });
  const answer = possible.join(" / ");
  const tallest = Math.max(...heights),
    example = possible[0];
  return printed({
    parameters: { heights, stock },
    branch:
      possible.length === 3
        ? "어디를 비워도 가능한 경우"
        : new Set(heights).size === 2
          ? "두 앞 기둥을 모두 낮추는 경우"
          : "한 곳에서만 앞 기둥을 낮출 수 있는 경우",
    content: `앞뒤 두 줄에 가로로 세 칸씩 있다. 쌓기나무 $${stock}$개를 앞줄 세 칸에 나누어 모두 쌓고, 뒷줄에는 한 칸을 비워 둔 채 두 칸에 같은 높이로 더 쌓았다. 앞줄에는 빈칸이 없고 각 기둥은 바닥부터 빈틈없이 쌓았다. 앞에서 수평으로 본 높이는 왼쪽부터 $${left}$층, $${center}$층, $${right}$층이다.\n\n가능한 뒷줄의 빈칸 위치와 쌓기나무 전체 개수를 짝지어 모두 구하고, 다른 경우가 없는 까닭을 설명하시오.`,
    answer,
    steps: [
      `앞에서 본 높이만큼 앞줄에 쌓으면 $${left}+${center}+${right}=${left + center}+${right}=${all}$개이다. 실제 앞줄은 $${stock}$개이므로 이렇게 쌓은 것보다 합쳐서 $${all}-${stock}=${lacking}$개가 적어야 한다.`,
      `앞 기둥이 보이는 높이보다 낮은 곳에서는 뒷기둥이 그 높이에 꼭 닿아야 한다. 뒤에서 위로 드러난 쌓기나무도 바닥까지 받쳐야 하므로 뒷기둥에는 그 높이만큼 쌓기나무가 있다.`,
      `뒷기둥 두 개의 높이는 같으므로 두 자리에서 보이는 높이 중 더 낮은 쪽을 넘을 수 없다. 그보다도 낮으면 두 곳 다 앞 기둥이 보이는 높이를 전부 채워야 한다. 뒤가 빈 곳도 마찬가지여서 앞줄에 $${all}$개가 필요하므로 불가능하다. 따라서 뒷기둥의 높이는 두 높이 중 작은 값이고, 두 높이가 같으면 바로 그 값이다.`,
      `앞줄에는 빈칸이 없으므로 앞 기둥을 낮추더라도 적어도 한 층은 남겨야 한다. 뒷기둥이 꼭대기까지 올라오는 자리에서만 합쳐서 $${lacking}$층을 낮출 수 있는지 살핀다.`,
      ...trials,
      `남은 배치에서는 낮춘 자리마다 뒤에 원래 보이던 높이의 기둥이 있고 나머지는 앞 기둥이 그대로여서 왼쪽부터 $${left}$층, $${center}$층, $${right}$층으로 보인다. 빈칸 위치가 같다면 앞줄에서 나누어 놓는 방법이 달라도 뒷기둥의 높이와 전체 개수는 달라지지 않는다. 빈칸 세 곳을 모두 확인했으므로 답은 ${answer}이다.`,
    ],
    methods: [
      {
        full: `앞에서 보이는 높이의 합 $${all}$과 앞줄 $${stock}$개의 차이 $${lacking}$개만큼 뒤에서 드러나야 함을 밝힌다.`,
        partial: `앞에서 보이는 세 높이를 더해 $${all}$을 구한다.`,
        alternative: `앞에서 보이는 $${all}$개 중 앞줄의 $${stock}$개에 표시하고 나머지를 뒷기둥 위쪽의 쌓기나무로 구별한다.`,
        error: `뒤에서 드러나는 $${lacking}$개를 받치고 있는 쌓기나무를 빠뜨려 전체를 $${all}$개라고 한다.`,
      },
      {
        full: `뒷기둥이 같은 높이이므로 두 자리의 낮은 높이를 넘지 못하며 이에 못 미쳐도 앞에 $${all}$개가 필요함을 보인다.`,
        partial: `뒷줄 왼쪽이 비면 뒤의 두 기둥은 $${Math.min(center, right)}$층을 넘을 수 없음을 설명한다.`,
        alternative: `뒷기둥 중 위가 드러난 기둥 하나를 고른 뒤 같은 높이의 다른 뒷기둥이 $${left}$층, $${center}$층, $${right}$층 중 어디에 들어가는지 나누어 살핀다.`,
        error: `뒤의 높이를 항상 가장 큰 $${tallest}$층으로 놓아 더 낮게 보이는 자리를 확인하지 않는다.`,
      },
      {
        full: `세 위치마다 앞에 한 층 이상을 남기면서 모두 $${lacking}$층을 낮출 수 있는지 검사하고 뒷기둥 두 개를 포함한 전체 수를 구한다.`,
        partial: `‘${example}’에 맞게 앞줄을 실제로 나누어 놓는다.`,
        alternative: `$${stock}$개를 세 자리의 보이는 높이 이내에서 한 개 이상씩 나누고 부족한 곳을 모두 받치도록 같은 높이의 뒷기둥을 놓아 본다.`,
        error: `뒷기둥 하나의 높이만 앞줄 $${stock}$개에 더해 다른 하나를 빠뜨린다.`,
      },
    ],
  });
}

export const emptyPlace: ReasoningFamily = {
  id: "reasoning-g6-spatial-empty-place",
  grade: "초6",
  difficulty: "심화중",
  section: "2-3-2 쌓은 모양과 쌓기나무의 개수 알아보기 (1)",
  title: "뒷줄에 남은 한 칸",
  insight:
    "보이는 수에서 앞줄에 쓴 수를 뺀 결과는 뒤에서 드러난 부분뿐이다. 같은 높이인 뒷기둥의 받침까지 복원하고 앞줄에 한 개씩 남길 수 있는지 확인해야 한다.",
  cases: outlines.map(emptyPlaceCase),
  solve(content, figure) {
    const [count, ...outline] = readPrompt(
      content,
      /^앞뒤 두 줄에 가로로 세 칸씩 있다\. 쌓기나무 \$([1-9]\d?)\$개를 앞줄 세 칸에 나누어 모두 쌓고, 뒷줄에는 한 칸을 비워 둔 채 두 칸에 같은 높이로 더 쌓았다\. 앞줄에는 빈칸이 없고 각 기둥은 바닥부터 빈틈없이 쌓았다\. 앞에서 수평으로 본 높이는 왼쪽부터 \$([1-9])\$층, \$([1-9])\$층, \$([1-9])\$층이다\.\n\n가능한 뒷줄의 빈칸 위치와 쌓기나무 전체 개수를 짝지어 모두 구하고, 다른 경우가 없는 까닭을 설명하시오\.$/,
      figure,
    ).map(Number);
    const found: string[] = [];
    for (let i = 0; i < 3; i++) {
      for (const h of range(1, Math.max(...outline))) {
        const rear = outline.map((_, j) => (i === j ? 0 : h));
        const possible = range(1, outline[0]).some((a) =>
          range(1, outline[1]).some((b) => {
            const front = [a, b, count - a - b];
            return front.every(
              (v, j) => v >= 1 && Math.max(v, rear[j]) === outline[j],
            );
          }),
        );
        if (possible)
          found.push(pair(i, count + rear.reduce((x, y) => x + y, 0)));
      }
    }
    return requireResults(found).join(" / ");
  },
};
