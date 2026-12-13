import { cm } from "../g6Depth/measures";
import { printed } from "../g6Depth/print";
import { numbers, range, readPrompt, requireResults } from "../space/shared";
import type { ReasoningCase, ReasoningFamily } from "../types";

type Sheet = [rim: number, height: number];
const sleeves: Sheet[] = [
  [9, 10],
  [9, 16],
  [9, 22],
  [15, 10],
  [15, 16],
  [21, 10],
  [6, 10],
  [9, 14],
  [9, 18],
  [12, 16],
  [6, 14],
  [15, 12],
];
const pairs = (values: number[][]) =>
  values.map(([vertical, across]) => `$(${vertical}, ${across})$`).join(", ");
function coverCase([rim, height]: Sheet): ReasoningCase {
  const area = rim * height,
    total = area / 6;
  const across = Math.floor(rim / 6),
    down = Math.floor(height / 6);
  const restX = rim - 6 * across,
    restY = height - 6 * down;
  const scanRows = range(1, Math.floor(height / 3)).map((i) => 3 * i);
  const scanCols = range(1, Math.floor(rim / 2)).map((i) => 2 * i);
  const byRows = scanRows.length * 3 * across,
    byColumns = scanCols.length * 2 * down;
  const limit = Math.min(byRows, byColumns);
  const groups = across * down;
  const candidates = range(0, groups).map((i) => i * 6);
  const upper = groups * 6;
  const answer = pairs(candidates.map((v) => [v, total - v]));
  const work = candidates.map((v, i) => {
    if (i === 0)
      return `아무 곳도 바꾸지 않으면 세로는 $0$장, 가로는 $${total}$장이다.`;
    return `정사각형 $${i}$곳을 바꾸면 세로는 $${i}\\times6=${v}$장, 가로는 $${total}-${v}=${total - v}$장이다.`;
  });
  return printed({
    parameters: { rim, height },
    branch:
      upper === limit
        ? "두 줄 방향에서 얻은 한도 중 작은 수를 채움"
        : "더 작은 한도까지 놓으면 묶음이 맞지 않음",
    content: `밑면의 둘레가 ${cm(rim)}, 높이가 ${cm(height)}인 원기둥의 전개도에서 옆면을 한 변이 ${cm(1)}인 모눈으로 나누었다. 두 변의 길이가 각각 두 칸과 세 칸인 직사각형 색종이를 모눈선에 맞춰 자르지 않고 옆면 안에 빈틈이나 겹침 없이 붙인다.\n\n긴 변이 높이 방향이면 세로, 밑면의 둘레 방향이면 가로로 놓았다고 한다. 가능한 세로로 놓은 장수와 가로로 놓은 장수를 이 순서로 짝지어 모두 구하고 다른 경우가 없는 까닭을 설명하시오.`,
    answer,
    steps: [
      `펼친 옆면의 가로는 밑면의 둘레 ${cm(rim)}, 세로는 원기둥의 높이 ${cm(height)}이다. 따라서 가로 $${rim}\\div1=${rim}$칸, 세로 $${height}\\div1=${height}$칸으로 모두 $${rim}\\times${height}=${area}$칸이다. 색종이 한 장은 $2\\times3=6$칸이므로 모두 $${area}\\div6=${total}$장이다.`,
      `넓이만 맞아도 줄마다 빈칸이 생길 수 있으므로 각 줄에서 세로로 놓은 색종이를 센다. 가로 한 줄은 $${rim}=3\\times${rim / 3}$칸이다. 가로로 놓은 색종이는 한 장에 세 칸씩 차지하므로 남은 칸 수도 $3$의 배수이다.`,
      `세로로 놓은 색종이는 이 줄에서 한 장에 두 칸씩 차지한다. 세 장이면 $2\\times3=6$칸이고 한 장이나 두 장이 남으면 $2$칸이나 $2\\times2=4$칸이 더 생겨 $3$으로 나누어떨어지지 않는다. 따라서 가로 한 줄에서 만나는 세로 색종이는 세 장씩 묶인다.`,
      `가로 한 줄에서 $6\\times${across}=${6 * across}$칸을 쓰면 $${rim}-${6 * across}=${restX}$칸만 남아 여섯 칸을 더 쓸 수 없다. 이 줄에서 세로 색종이는 많아야 $3\\times${across}=${3 * across}$장이다.`,
      `세로 색종이 한 장은 이어진 세 가로줄에 걸친다. 세 줄 연속이면 그 번호 중 딱 하나만 $3$의 배수이다. 위에서 ${numbers(scanRows, "번째")} 가로줄만 세면 세로 색종이를 한 번씩 빠짐없이 센다. 따라서 세로로 놓은 장수는 $3$의 배수이고 많아야 $${3 * across}\\times${scanRows.length}=${byRows}$장이다.`,
      `이번에는 세로 한 줄을 보면 $${height}=2\\times${height / 2}$칸이다. 가로 색종이가 두 칸씩 차지하므로 남은 칸 수도 짝수이다. 세로 색종이 한 장이 세 칸씩 차지하므로 한 장이 남으면 홀수가 된다. 따라서 이 줄에서는 세로 색종이가 두 장씩 묶인다.`,
      `두 장이면 $3\\times2=6$칸이다. $6\\times${down}=${6 * down}$칸을 쓰면 $${height}-${6 * down}=${restY}$칸만 남으므로 세로 한 줄에서 만나는 세로 색종이는 많아야 $2\\times${down}=${2 * down}$장이다.`,
      `세로 색종이는 이어진 두 세로줄에 걸치므로 왼쪽에서 ${numbers(scanCols, "번째")} 세로줄만 세면 한 장을 한 번씩 센다. 따라서 세로로 놓은 장수는 짝수이고 많아야 $${2 * down}\\times${scanCols.length}=${byColumns}$장이다.`,
      `세 장씩 묶었을 때 묶음 수가 홀수이면 전체 장수도 홀수가 된다. 짝수가 되려면 두 묶음씩 짝지어 $3\\times2=6$장씩 묶여야 한다. 한 장도 세로로 놓지 않는 경우부터 생각한다. ${byRows === byColumns ? `두 한도가 같아서` : byRows < byColumns ? `$${byRows}<${byColumns}$이므로 가로줄에서 구한 한도를 따라` : `$${byColumns}<${byRows}$이므로 세로줄에서 구한 한도를 따라`} $${limit}$장까지 여섯 장씩 늘리면 ${numbers(candidates, "장")}이다. ${upper < limit ? `$${limit}-${upper}=${limit - upper}$장의 여유가 있더라도 여섯 장 묶음을 하나 더 만들 수 없다. ` : ""}그다음은 $${upper}+6=${upper + 6}$장으로 $${limit}$장을 넘는다.`,
      `실제로 처음에는 전부 가로로 놓을 수 있다. 한 줄에 $${rim}\\div3=${rim / 3}$장씩 $${height}\\div2=${height / 2}$단을 놓으면 $${rim / 3}\\times${height / 2}=${total}$장이다. 왼쪽 위에서부터 가로세로 여섯 칸씩 정사각형을 가로 $${across}$개, 세로 $${down}$개로 나누면 $${across}\\times${down}=${groups}$곳이 생긴다. 각 정사각형의 가로와 세로가 각각 세 칸, 두 칸의 배수여서 색종이가 잘리지 않는다.`,
      `한 정사각형 안에는 가로로 놓은 색종이가 한 단에 $6\\div3=2$장씩 $6\\div2=3$단, 모두 $2\\times3=6$장 있다. 이들을 돌려 세로로 놓으면 한 단에 $6\\div2=3$장씩 $6\\div3=2$단, 모두 $3\\times2=6$장으로 같은 자리를 꼭 채운다. 나머지 부분은 그대로 둔다.`,
      ...work,
      `각 배치는 펼친 옆면의 가로와 세로를 그대로 채우므로 말아도 양 끝이 빈틈없이 맞는다. 세로로 놓은 장수가 정해지면 나머지는 모두 가로이므로 가능한 짝은 ${answer}이다.`,
    ],
    methods: [
      {
        full: `밑면의 둘레와 원기둥의 높이를 구별하여 옆면이 $${rim}$칸에 $${height}$칸임을 밝히고 전체 $${total}$장을 구한다.`,
        partial: `밑면에 맞닿는 변이 ${cm(rim)}임을 설명한다.`,
        alternative: `옆면 전체를 가로 세 칸, 세로 두 칸씩 묶어 $${rim / 3}$장씩 $${height / 2}$단으로 센다.`,
        error: `밑면 둘레 ${cm(rim)}를 높이로 보아 가로로 놓은 수와 세로로 놓은 수를 뒤바꾼다.`,
      },
      {
        full: `가로 한 줄에서 세로 색종이가 세 장씩 묶임을 설명하고 세 줄마다 세어 전체가 $3$의 배수이며 $${byRows}$장 이하임을 보인다.`,
        partial: `가로 $${rim}$칸에서 가로 색종이를 빼면 남은 칸 수도 $3$의 배수임을 찾는다.`,
        alternative: `한 가로줄에서 가능한 세로 색종이 수를 전부 찾은 뒤 위에서 $3$번째부터 세 줄마다 표시를 넣어 세로 색종이만 한 번씩 센다.`,
        error: `가로줄 $${height}$개를 모두 더하여 세로 색종이를 세 번씩 센다.`,
      },
      {
        full: `세로 한 줄에서 세로 색종이가 두 장씩 묶임을 설명하고 짝수 번째 줄에서 한 번씩 세어 $${byColumns}$장 이하인 짝수임을 보인다.`,
        partial: `세로 $${height}$칸에서 가로 색종이를 빼도 짝수 칸이 남음을 찾는다.`,
        alternative: `오른쪽에서 두 번째부터 한 줄씩 건너뛰어 모두 $${scanCols.length}$줄을 골라도 세로 종이 한 장이 한 번씩만 세어짐을 보인다.`,
        error: `세로 한 줄에서 세로 색종이가 $${2 * down + 1}$장까지 가능하다고 보아 ${restY < 3 ? `$${3 * (2 * down + 1)}$칸이 $${height}$칸을 넘는다는 점` : `남는 $${height - 3 * (2 * down + 1)}$칸을 가로 색종이로 채울 수 없다는 점`}을 놓친다.`,
      },
      {
        full: `$${limit}$장을 넘지 않고 두 장씩, 세 장씩 묶이는 세로로 놓은 장수 ${numbers(candidates, "장")}만 남긴다.`,
        partial: `세로로 놓은 장수가 짝수인 동시에 $3$의 배수임을 밝힌다.`,
        alternative: `$${byRows}$장 이내의 세 장씩 늘어나는 수 중 홀수와 $${byColumns}$장을 넘는 수를 지운다.`,
        error: `넓이만 맞으면 세로 $1$장과 가로 $${total - 1}$장도 가능하다고 본다.`,
      },
      {
        full: `세로로 바꿀 수 있는 정사각형 $${groups}$곳을 찾아 모든 짝에 대해 실제 배치를 보인다.`,
        partial: `가로로만 놓은 $${total}$장 중 한 정사각형 안의 여섯 장을 세로로 바꾸는 예를 보인다.`,
        alternative: `먼저 필요한 정사각형에만 세로로 여섯 장씩 놓고 같은 크기의 빈 곳과 남은 가로 $${restX}$칸 또는 세로 $${restY}$칸 부분을 가로 색종이로 채운다.`,
        error: `세로 $${upper}$장이 가능한 예만 보이고, 가로로만 $${total}$장을 놓을 수 있는지 확인하지 않는다.`,
      },
    ],
  });
}

export const cover: ReasoningFamily = {
  id: "reasoning-g6-spatial-cover",
  grade: "초6",
  difficulty: "심화상",
  section: "2-6-2 원기둥의 전개도 알아보기",
  title: "원기둥 옆면의 두 방향 색종이",
  insight:
    "옆면의 가로와 세로에서 서로 다른 간격으로 줄을 골라 같은 색종이를 한 번씩만 세고, 두 방향의 제한이 함께 맞는 장수마다 실제 배치를 구성해야 한다.",
  cases: sleeves.map(coverCase),
  solve(content, figure) {
    const [w, h] = readPrompt(
      content,
      /^밑면의 둘레가 \$([1-9]|1\d|2[0-2])\\,\\mathrm\{cm\}\$, 높이가 \$([1-9]|1\d|2[0-2])\\,\\mathrm\{cm\}\$인 원기둥의 전개도에서 옆면을 한 변이 \$1\\,\\mathrm\{cm\}\$인 모눈으로 나누었다\. 두 변의 길이가 각각 두 칸과 세 칸인 직사각형 색종이를 모눈선에 맞춰 자르지 않고 옆면 안에 빈틈이나 겹침 없이 붙인다\.\n\n긴 변이 높이 방향이면 세로, 밑면의 둘레 방향이면 가로로 놓았다고 한다\. 가능한 세로로 놓은 장수와 가로로 놓은 장수를 이 순서로 짝지어 모두 구하고 다른 경우가 없는 까닭을 설명하시오\.$/,
      figure,
    ).map(Number);
    if ((w * h) % 6 || Math.min(w, h) > 15)
      throw Error("옆면의 모눈을 확인하세요.");
    // Find every tiling by filling the leftmost lowest opening. A tile
    // starting there must rest on adjacent columns of equal height. Store
    // only counts for identical remaining profiles, not sample layouts.
    const swap = w > h,
      across = swap ? h : w,
      depth = swap ? w : h;
    const cache = new Map<string, Set<number>>();
    function fill(heights: number[]): Set<number> {
      const key = heights.join(",");
      const known = cache.get(key);
      if (known) return known;
      const level = Math.min(...heights);
      if (level === depth) return new Set([0]);
      const start = heights.indexOf(level);
      const found = new Set<number>();
      for (const length of [2, 3]) {
        const up = 5 - length;
        if (start + length > across || level + up > depth) continue;
        if (heights.slice(start, start + length).some((h) => h !== level))
          continue;
        const after = heights.map((v, i) =>
          start <= i && i < start + length ? v + up : v,
        );
        for (const count of fill(after))
          found.add(count + Number(swap ? length === 3 : up === 3));
      }
      cache.set(key, found);
      return found;
    }
    const counts = requireResults([...fill(Array<number>(across).fill(0))]);
    return pairs(counts.sort((a, b) => a - b).map((v) => [v, (w * h) / 6 - v]));
  },
};
