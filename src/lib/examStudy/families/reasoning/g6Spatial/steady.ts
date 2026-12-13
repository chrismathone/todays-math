import { printed } from "../g6Depth/print";
import { numbers, range, readPrompt, requireResults } from "../space/shared";
import type { ReasoningCase, ReasoningFamily } from "../types";

type Views = [high: number, right: number, near: number, keepTop: boolean];
const views: Views[] = [
  [5, 3, 3, true],
  [6, 4, 4, false],
  [7, 5, 5, true],
  [5, 2, 2, false],
  [8, 4, 4, true],
  [6, 3, 3, false],
  [5, 3, 4, true],
  [6, 4, 2, false],
  [7, 5, 3, true],
  [7, 4, 5, false],
  [6, 3, 5, true],
  [8, 6, 3, false],
];

const result = (total: number, corner: number[]) =>
  `최소 $${total}$개, 맨 앞줄 오른쪽 끝은 ${numbers(corner, "층")}`;
function steadyCase([high, right, near, keepTop]: Views): ReasoningCase {
  const base = keepTop ? 2 : 1,
    same = right === near;
  const block = 4 * high,
    small = Math.min(near, right),
    big = Math.max(near, right);
  const long = near > right ? "맨 앞 가로줄" : "맨 오른쪽 세로줄";
  const short = near > right ? "맨 오른쪽 세로줄" : "맨 앞 가로줄";
  const shared = 3 * small + 2 * base;
  const separate = 2 * big + 2 * small + base;
  const minimum = block + (same ? shared : separate);
  const corners = same ? [small] : [base, small];
  const answer = result(minimum, corners);
  const construction = corners.map((corner) => {
    // The other four outer cells are the two arms meeting at the front right.
    const horizontal = corner === near ? [near, base] : [near, near];
    const vertical = corner === right ? [right, base] : [right, right];
    const side = horizontal.concat(vertical);
    const s = side[0] + side[1],
      t = side[2] + side[3];
    return `오른쪽 앞 끝을 $${corner}$층으로 두고 맨 앞줄을 왼쪽부터 ${numbers([...horizontal, corner], "층")}, 맨 오른쪽 줄을 앞에서부터 ${numbers([corner, ...vertical], "층")}으로 놓는다. 다섯 칸은 $${side[0]}+${side[1]}+${side[2]}+${side[3]}+${corner}=${s}+${t}+${corner}=${s + t}+${corner}=${s + t + corner}$개이다. 여기에 나머지 네 칸을 더하면 $${s + t + corner}+${block}=${minimum}$개이다.`;
  });
  const lowWork = same
    ? [
        `남은 다섯 칸은 맨 앞 가로줄과 맨 오른쪽 세로줄에 있다. 두 줄 모두 $${small}$층 기둥이 두 개씩 필요하다. 두 줄이 만나는 오른쪽 앞 끝 한 칸만 함께 쓸 수 있으므로 적어도 $2+2-1=4-1=3$개의 기둥이 $${small}$층이어야 한다.`,
        `이때 나머지 $5-3=2$칸은 $${base}$층씩 두어도 되므로 다섯 칸에는 적어도 $${small}\\times3+${base}\\times2=${3 * small}+${2 * base}=${shared}$개가 필요하다. 오른쪽 앞 끝이 $${small}$층에 못 미치면 따로 네 기둥을 세워야 해서 $${small}\\times4+${base}=${4 * small}+${base}=${4 * small + base}$개 이상 필요하다. $${4 * small + base}>${shared}$이므로 가장 적게 쓸 때 그 끝은 꼭 $${small}$층이다.`,
      ]
    : [
        `남은 다섯 칸은 맨 앞 가로줄과 맨 오른쪽 세로줄에 있다. 두 줄이 만나는 오른쪽 앞 끝은 ${short}에서 보이는 $${small}$층을 넘지 못한다. 따라서 ${long}에서 필요한 $${big}$층짜리 두 기둥은 그 끝을 뺀 두 칸에 꼭 세워야 한다.`,
        `${short}의 세 칸 중 두 칸 이상은 $${small}$층이어야 하며 남은 한 칸은 적어도 $${base}$층이다. 다섯 칸에는 적어도 $${big}\\times2+${small}\\times2+${base}=${2 * big}+${2 * small}+${base}=${2 * big + 2 * small}+${base}=${separate}$개가 필요하다. 하나라도 더 높으면 이 수를 넘으므로 오른쪽 앞 끝의 높이는 $${base}$층 또는 $${small}$층뿐이다.`,
      ];
  return printed({
    parameters: { high, right, near, keepTop },
    branch: same
      ? "두 낮은 줄이 꼭대기 하나를 함께 씀"
      : "낮은 두 줄의 꼭대기를 따로 세움",
    content: `가로와 세로가 세 칸씩인 판의 모든 칸에 쌓기나무를 바닥부터 한 기둥씩 쌓는다. 앞에서 수평으로 보면 맨 오른쪽은 $${right}$층, 오른쪽에서 수평으로 보면 맨 앞은 $${near}$층이고 두 방향의 나머지 줄은 모두 $${high}$층으로 보여야 한다.\n\n어느 기둥을 골라 맨 위 한 개를 빼더라도 앞과 오른쪽에서 본 모양은 그대로여야 한다. 위에서 본 모양은 ${keepTop ? "그대로여야 한다" : "바뀌어도 된다"}. 필요한 최소 개수와 이때 맨 앞줄 오른쪽 끝의 가능한 높이를 모두 구하고 이유를 설명하시오.`,
    answer,
    steps: [
      `한 줄에서 가장 높은 기둥이 하나뿐이면 그 꼭대기를 뺄 때 보이는 높이가 낮아진다. 가장 높은 기둥이 두 개 이상이면 하나를 낮춰도 다른 하나가 남는다. 따라서 각 줄에서 보이는 높이에 닿는 기둥이 적어도 두 개씩 있어야 하고, 그렇게 놓으면 두 방향의 높이는 그대로이다.`,
      keepTop
        ? `한 층짜리 기둥에서 하나를 빼면 위에서 보이던 한 칸이 사라진다. 두 층 이상이면 $2-1=1$개 이상 남으므로 모든 칸에 적어도 $2$개씩 필요하다.`
        : `처음에는 모든 칸에 한 기둥씩 있어야 하므로 각 칸에 적어도 $1$개가 필요하다. 위에서 본 모양은 바뀌어도 되므로 하나를 뺀 뒤에는 그 칸이 비어도 된다.`,
      `맨 앞 가로줄은 $${near}$층, 맨 오른쪽 세로줄은 $${right}$층을 넘을 수 없다. $${high}$층짜리가 들어갈 수 있는 곳은 뒤의 두 가로줄과 왼쪽 두 세로줄이 만나는 $2\\times2=4$칸뿐이다. 뒤의 두 가로줄마다 두 개씩 필요하므로 네 칸이 전부 $${high}$층이다. 그러면 왼쪽 두 세로줄도 조건에 맞는다.`,
      `이 네 칸에는 $${high}\\times4=${block}$개가 들어간다. 전체 $3\\times3=9$칸에서 이들을 빼면 $9-4=5$칸이 남는다.`,
      ...lowWork,
      ...construction,
      `실제로 맨 앞줄에는 $${near}$층짜리가 두 개, 맨 오른쪽 줄에는 $${right}$층짜리가 두 개 있고 나머지 줄에도 $${high}$층짜리가 두 개씩 있다. 모든 칸이 $${base}$층 이상이므로 위에서 본 모양에 대한 조건도 지킨다. 이보다 적게 쓸 수 없으므로 답은 ${answer}이다.`,
    ],
    methods: [
      {
        full: `어느 한 곳을 낮춰도 높이를 지키려면 각 줄에 가장 높은 기둥이 둘 이상이어야 하고 처음 각 칸에는 적어도 $${base}$개가 필요함을 설명한다.`,
        partial: `맨 앞 가로줄에 $${near}$층짜리가 하나뿐이면 그 꼭대기를 뺄 수 없음을 설명한다.`,
        alternative: `맨 오른쪽 줄의 $${right}$층에 있는 쌓기나무를 하나씩 가려 보며 같은 층에 다른 쌓기나무가 있어야 함을 나머지 줄에도 적용한다.`,
        error: `각 줄에 높이가 맞는 기둥 하나만 있으면 충분하다고 보고 $${high}$층짜리 하나가 사라질 때를 놓친다.`,
      },
      {
        full: `$${right}$층과 $${near}$층으로 보이는 줄을 제외한 네 칸 모두에 $${high}$층씩 쌓아야 하므로 $${block}$개를 먼저 확보한다.`,
        partial: `맨 앞줄에는 $${high}$층 기둥을 둘 수 없다는 것을 찾는다.`,
        alternative: `왼쪽 두 세로줄에서 각각 $${high}$층짜리 두 개를 먼저 놓고 나면 뒤의 두 가로줄도 완성됨을 보인다.`,
        error: `$${high}$층으로 보여야 하는 네 줄의 기둥을 서로 따로 세어 $8$개가 필요하다고 한다.`,
      },
      {
        full: `맨 앞줄과 맨 오른쪽 줄의 높이 $${near}$층, $${right}$층을 함께 고려해 다섯 칸에 적어도 $${minimum - block}$개가 필요함을 보인다.`,
        partial: `두 줄이 함께 쓰는 끝 칸은 $${small}$층을 넘을 수 없음을 확인한다.`,
        alternative: `다섯 칸에 $${base}$개씩 깐 뒤 두 줄의 꼭대기까지 올릴 자리를 골라 적어도 $${minimum - block - 5 * base}$개를 더 올려야 함을 보인다.`,
        error: same
          ? `$${small}$층인 끝 기둥을 두 줄이 공유할 수 없다고 본다.`
          : `$${small}$층까지 쌓을 수 있는 끝 기둥을 $${big}$층짜리로도 센다.`,
      },
      {
        full: `최소 $${minimum}$개인 예를 보이고 끝 기둥의 높이가 ${numbers(corners, "층")}일 때만 가능함을 설명한다.`,
        partial: `끝을 $${corners[0]}$층으로 놓은 한 가지 배치에서 두 줄의 기록을 확인한다.`,
        alternative: `가장 적게 쓴 배치에서 각 층의 쌓기나무를 따로 세어 합이 $${minimum}$개이고 꼭대기를 어느 하나 빼도 필요한 높이가 유지됨을 검사한다.`,
        error: `$${minimum}$개보다 더 쓰는 예를 들어 끝의 다른 높이도 가능하다고 주장한다.`,
      },
    ],
  });
}

export const steady: ReasoningFamily = {
  id: "reasoning-g6-spatial-steady",
  grade: "초6",
  difficulty: "심화상",
  title: "꼭대기 한 개를 뺀 뒤의 모습",
  section: "2-3-3 쌓은 모양과 쌓기나무의 개수 알아보기 (2)",
  insight:
    "어느 한 곳을 낮춰도 각 방향의 높이를 유지할 조건을 찾고, 두 줄에 필요한 기둥을 함께 쓸 수 있는지 따져 가장 적게 쓴 배치를 증명해야 한다.",
  cases: views.map(steadyCase),
  solve(content, figure) {
    const [a, b, c, top] = readPrompt(
      content,
      /^가로와 세로가 세 칸씩인 판의 모든 칸에 쌓기나무를 바닥부터 한 기둥씩 쌓는다\. 앞에서 수평으로 보면 맨 오른쪽은 \$([1-9])\$층, 오른쪽에서 수평으로 보면 맨 앞은 \$([1-9])\$층이고 두 방향의 나머지 줄은 모두 \$([1-9])\$층으로 보여야 한다\.\n\n어느 기둥을 골라 맨 위 한 개를 빼더라도 앞과 오른쪽에서 본 모양은 그대로여야 한다\. 위에서 본 모양은 (그대로여야 한다|바뀌어도 된다)\. 필요한 최소 개수와 이때 맨 앞줄 오른쪽 끝의 가능한 높이를 모두 구하고 이유를 설명하시오\.$/,
      figure,
    );
    const front = [+c, +c, +a],
      side = [+b, +c, +c];
    const intact = (row: number[], height: number) =>
      Math.max(...row) === height &&
      row.every(
        (_, i) =>
          Math.max(...row.map((n, j) => (i === j ? n - 1 : n))) === height,
      );
    // Enumerate each horizontal row, actually deleting each top cube in turn.
    const rows = side.map((h) => {
      const possible: number[][] = [];
      for (const x of range(1, h))
        for (const y of range(1, h))
          for (const z of range(1, Math.min(h, +a))) {
            const row = [x, y, z];
            if (top === "그대로여야 한다" && row.includes(1)) continue;
            if (intact(row, h)) possible.push(row);
          }
      return possible;
    });
    let best = Infinity;
    const corners = new Set<number>();
    for (const first of rows[0])
      for (const middle of rows[1])
        for (const last of rows[2]) {
          if (!front.every((h, i) => intact([first[i], middle[i], last[i]], h)))
            continue;
          const count = [...first, ...middle, ...last].reduce(
            (x, y) => x + y,
            0,
          );
          if (count < best) {
            best = count;
            corners.clear();
          }
          if (count === best) corners.add(first[2]);
        }
    return result(
      best,
      requireResults([...corners]).sort((x, y) => x - y),
    );
  },
};
