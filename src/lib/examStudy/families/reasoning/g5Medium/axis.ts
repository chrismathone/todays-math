import { fifth, mark, list, range, read } from "../g5Depth/common";
import type { ReasoningCase } from "../types";
import { drawing, readDots } from "./mirrorGrid";

function author(i: number): ReasoningCase {
  const full = i % 2 === 1;
  const doubleGoal = 2 + Math.floor(i / 2);
  const single = [3, 5, 4, 6, 5, 4, 6, 7, 7, 3, 6, 5, 4, 6, 5, 4][i];
  const both = Math.min(
    10 - single,
    Math.max(1, doubleGoal - Math.floor(single / 2)),
  );
  const keep = doubleGoal - both;
  if (keep < 1 || keep >= single)
    throw Error("점을 찍고 지우는 과정이 모두 필요합니다.");
  const target = 2 * doubleGoal + (full ? 4 : 1);
  const grid = range(0, 4).map(() => [false, false, full, false, false]);
  for (const j of range(0, both + single - 1)) {
    const place = (j * [3, 7, 9, 1][i % 4] + 7 * i + 1) % 10;
    const row = grid[Math.floor(place / 2)];
    const col = place % 2;
    if (j < both || j % 3 === i % 3) row[col] = true;
    if (j < both || j % 3 !== i % 3) row[4 - col] = true;
  }
  const total = 2 * both + single + (full ? 5 : 0);
  const mismatches = grid.map(
    (row) => Number(row[0] !== row[4]) + Number(row[1] !== row[3]),
  );
  const middle = full ? "점 한 개를 지우면" : "점 한 개를 찍으면";
  return {
    parameters: { grid: grid.map((r) => r.map(Number).join("")), target },
    branch: full ? "가운데에서 지우기" : "가운데에 찍기",
    content: `가로와 세로가 각각 $5$칸인 모눈에 그림과 같이 점 $${total}$개가 찍혀 있다. 빈칸의 한가운데에 점 한 개를 찍거나 이미 찍힌 점 한 개를 지울 수 있다. 점을 한 개 찍거나 지울 때마다 한 번으로 센다.\n\n가운데 세로줄의 한가운데를 따라 접었을 때 모든 점이 겹치고 점이 모두 $${target}$개가 되도록 하려 한다. 최소 몇 번 손보아야 하는지 구하고, 그렇게 할 수 있는 방법과 그보다 적게 손볼 수 없는 까닭을 설명하세요.`,
    figureSpec: drawing(grid),
    answer: `$${single + 1}$번`,
    steps: [
      "왼쪽부터 첫째 칸은 다섯째 칸과, 둘째 칸은 넷째 칸과 겹친다. 가운데 칸은 제자리에서 겹치므로 짝을 따로 찾지 않는다.",
      `양쪽 중 한쪽에만 점이 찍힌 짝은 위에서부터 각 줄에 차례로 ${list(mismatches)}쌍이다. 이 수를 모두 더하면 $${mismatches.join("+")}=${single}$이므로 적어도 $${single}$번 손봐야 한다. 한 칸을 바꾸어 두 쌍을 한꺼번에 맞출 수는 없다.`,
      `짝이 맞는 바깥쪽의 점은 두 개씩 모이므로 그 수가 짝수이다. 점이 모두 $${target}$개가 되려면 가운데 세로줄의 점은 ${full ? "짝수" : "홀수"} 개여야 한다. 가운데에는 지금 ${full ? "점이 $5$개 있다" : "점이 하나도 없다"}. 그러므로 가운데에서도 적어도 한 번은 손봐야 한다.`,
      `따라서 적어도 $${single}+1=${single + 1}$번이 필요하다. 실제로 이 횟수만으로 점의 수까지 맞출 수 있는지 살펴본다.`,
      `가운데 세로줄에서 ${middle} 점이 $${full ? 4 : 1}$개 남는다. 바깥쪽에 있어야 할 점은 $${target}-${full ? 4 : 1}=${2 * doubleGoal}$개이므로 점이 두 개씩 있는 짝은 모두 $${2 * doubleGoal}\\div 2=${doubleGoal}$쌍이어야 한다.`,
      `그림에서 이미 양쪽에 점이 찍힌 $${both}$쌍은 그대로 둔다. 한쪽에만 점이 찍힌 $${single}$쌍 중 $${doubleGoal}-${both}=${keep}$쌍은 빈 쪽에 점을 찍고, 나머지 $${single}-${keep}=${single - keep}$쌍은 찍힌 점을 지운다.`,
      `이제 점이 $${doubleGoal}\\times 2+${full ? 4 : 1}=${target}$개이고 모두 겹친다. 손본 횟수는 $1+${keep}+${single - keep}=${single + 1}$이므로 처음 구한 가장 적은 횟수로 두 조건을 모두 만족한다.`,
    ],
    methods: [
      mark(
        `겹치지 않는 $${single}$쌍을 세고, 가운데를 그대로 두면 점의 수가 맞지 않아 적어도 $${single + 1}$번이 필요함을 설명한다.`,
        "겹치지 않는 짝은 모두 찾았으나 가운데에서도 손봐야 하는 까닭이 빠졌다.",
        "가운데를 그대로 두고 대칭인 그림을 만들 때 나올 수 있는 점의 수를 차례로 쓴다.",
        "가운데의 점도 따로 짝이 있어야 한다고 생각한다.",
      ),
      mark(
        `가운데를 한 번 바꾸고 바깥쪽의 $${keep}$쌍에 점을 더하고 $${single - keep}$쌍에서 점을 지워 $${target}$개를 만든다.`,
        "대칭은 맞추었으나 점의 수가 목표와 맞는지 확인하지 않았다.",
        "고친 칸에 표시하여 점의 개수와 대칭, 손본 횟수를 그림에서 직접 확인한다.",
        "한쪽에만 점이 찍힌 짝을 모두 채워 점의 수를 지나치게 늘린다.",
      ),
    ],
  };
}
export const axis = fifth({
  id: "reasoning-g5-axis-edit-count",
  section: "2-3-3 선대칭도형과 그 성질 알아보기",
  title: "점의 개수를 맞추면서 대칭 무늬 고치기",
  difficulty: "심화중",
  insight:
    "겹치지 않는 짝의 수만으로는 목표를 이룰 수 없다. 대칭축 위에 남을 점의 수를 홀짝으로 정하고 실제로 고칠 칸을 구성해야 한다.",
  cases: range(0, 15).map(author),
  solve(text, figure) {
    const [original, target] = read(
      text,
      /^가로와 세로가 각각 \$5\$칸인 모눈에 그림과 같이 점 \$([1-9]\d?)\$개가 찍혀 있다\. 빈칸의 한가운데에 점 한 개를 찍거나 이미 찍힌 점 한 개를 지울 수 있다\. 점을 한 개 찍거나 지울 때마다 한 번으로 센다\.\n\n가운데 세로줄의 한가운데를 따라 접었을 때 모든 점이 겹치고 점이 모두 \$([1-9]\d?)\$개가 되도록 하려 한다\. 최소 몇 번 손보아야 하는지 구하고, 그렇게 할 수 있는 방법과 그보다 적게 손볼 수 없는 까닭을 설명하세요\.$/,
    ).map(Number);
    const grid = readDots(figure);
    if (grid.flat().filter(Boolean).length !== original || target > 25)
      throw Error("점의 수를 확인하세요.");
    // Independent of the lower bound. Enumerate the eight legal rows and
    // minimize Hamming distance for every attainable total after each row.
    let best = new Map([[0, 0]]);
    for (const row of grid) {
      const next = new Map<number, number>();
      for (const n of range(0, 7)) {
        const pattern = [1, 2, 4, 2, 1].map((bit) => Boolean(n & bit));
        const used = pattern.filter(Boolean).length;
        const cost = row.filter((v, c) => v !== pattern[c]).length;
        for (const [count, prior] of best)
          next.set(
            count + used,
            Math.min(next.get(count + used) ?? Infinity, prior + cost),
          );
      }
      best = next;
    }
    if (!best.has(target)) throw Error("만들 수 없는 점의 수입니다.");
    return `$${best.get(target)}$번`;
  },
});
