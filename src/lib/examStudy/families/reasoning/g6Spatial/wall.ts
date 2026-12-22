import { printed } from "../g6Depth/print";
import { numbers, range, readPrompt, requireResults } from "../space/shared";
import type { ReasoningCase, ReasoningFamily } from "../types";

type Bricks = [rods: number, place: number, upright: number];
const walls: Bricks[] = [
  [5, 1, 0],
  [7, 3, 0],
  [9, 3, 0],
  [9, 5, 0],
  [6, 1, 3],
  [7, 4, 4],
  [8, 3, 1],
  [9, 5, 2],
  [4, 1, 2],
  [7, 4, 3],
  [8, 3, 4],
  [9, 5, 7],
];
const answerAt = (row: string, cells: number[]) =>
  `${row}에서 왼쪽부터 세어 ${numbers(cells, "번째")} 칸`;
function buildWall([rods, place, upright]: Bricks): ReasoningCase {
  const width = rods + 1,
    flat = rods - upright,
    odd = flat % 2 === 1;
  const row = odd ? "아래층" : "위층";
  const farthest = Math.max(place - 1, width - place);
  const distances = range(0, Math.min(flat, farthest)).filter(
    (d) => d % 2 === flat % 2,
  );
  const choices: number[] = [];
  const rejected: number[] = [];
  const evidence: string[] = [];
  for (const distance of distances) {
    const spare = flat - distance,
      doubles = spare / 2;
    const slots = [...new Set([place - distance, place + distance])].filter(
      (j) => j >= 1 && j <= width,
    );
    const leftReached =
      place - distance >= 1
        ? `왼쪽으로 가면 $${place}-${distance}=${place - distance}$번째이다.`
        : `왼쪽으로는 $${place - 1}$칸밖에 없어 갈 수 없다.`;
    const rightReached =
      place + distance <= width
        ? `오른쪽으로 가면 $${place}+${distance}=${place + distance}$번째이다.`
        : `오른쪽으로는 $${width - place}$칸밖에 없어 갈 수 없다.`;
    const detail = slots.map((slot) => {
      const first = Math.min(slot, place),
        last = Math.max(slot, place);
      const left = first - 1,
        right = width - last;
      const l = Math.min(Math.floor(left / 2), doubles),
        r = doubles - l;
      const prefix = `$${slot}$번째라면 바깥에 왼쪽 $${first}-1=${left}$줄과 오른쪽 $${width}-${last}=${right}$줄이 남는다.`;
      if (2 * r > right) {
        rejected.push(slot);
        return `${prefix} 왼쪽에 많아야 $${l}$쌍을 놓을 수 있다. $${l}\\times2=${2 * l}$줄을 쓰면 $${left}-${2 * l}=${left - 2 * l}$줄만 남기 때문이다. 남은 $${doubles}-${l}=${r}$쌍에는 $${r}\\times2=${2 * r}$줄이 필요한데 $${2 * r}>${right}$이므로 불가능하다.`;
      }
      choices.push(slot);
      const stand =
        spare === 0
          ? upright === 0
            ? "바깥에 남는 줄도 $0+0=0$줄이므로 막대를 세울 필요가 없다."
            : `바깥에 한 줄마다 막대를 세우면 $${left}+${right}=${upright}$개가 된다.`
          : `왼쪽에 $${l}$쌍, 오른쪽에 $${doubles}-${l}=${r}$쌍을 놓으면 각각 $${l}\\times2=${2 * l}$줄, $${r}\\times2=${2 * r}$줄을 쓴다. ` +
            (upright
              ? `남은 $${left}-${2 * l}=${left - 2 * l}$줄과 $${right}-${2 * r}=${right - 2 * r}$줄에 하나씩 세우면 $${left - 2 * l}+${right - 2 * r}=${upright}$개로 맞는다.`
              : `왼쪽에 $${left}-${2 * l}=0$줄, 오른쪽에 $${right}-${2 * r}=0$줄이 남으므로 막대를 세울 필요가 없다.`);
      return `${prefix} ${stand}`;
    });
    evidence.push(
      (distance === 0
        ? `차이가 $0$이면 $${place}$번째 위층이다.`
        : `차이가 $${distance}$인 경우이다. ${leftReached} ${rightReached}`) +
        ` 눕힐 막대는 $${flat}-${distance}=${spare}$개가 남아 바깥에 $${spare}\\div2=${doubles}$쌍을 놓는다. ${detail.join(" ")}`,
    );
  }
  choices.sort((a, b) => a - b);
  const answer = answerAt(row, choices);
  return printed({
    parameters: { rods, place, upright },
    branch:
      upright === 0
        ? "바깥까지 모두 눕혀 채움"
        : odd
          ? "두 낱개가 같은 층에 놓임"
          : "두 낱개가 다른 층에 놓임",
    content: `쌓기나무 두 개를 한 면끼리 꼭 맞게 붙인 막대 $${rods}$개와 낱개 두 개를 모두 써서 앞뒤로 한 칸, 높이 두 층인 직육면체 벽을 빈틈없이 만든다. 세운 막대는 $${upright}$개이고 나머지는 좌우로 눕힌다. 낱개 하나는 아래층의 왼쪽에서 $${place}$번째 칸에 놓는다.\n\n다른 낱개를 놓을 수 있는 층과 왼쪽에서 센 자리를 모두 구하시오. 각 자리에 놓을 수 있는 방법과 다른 자리는 안 되는 까닭을 설명하시오.`,
    answer,
    steps: [
      `막대와 낱개를 합치면 쌓기나무는 $${rods}\\times2+2=${2 * rods}+2=${2 * rods + 2}$개이다. 위아래 두 칸을 세로 한 줄로 보면 가로로 $${2 * rods + 2}\\div2=${width}$줄이다. 눕히는 막대는 $${rods}-${upright}=${flat}$개이다.`,
      `세로줄 사이에 선을 하나 그어 왼쪽 부분을 살핀다. 이 부분은 한 줄에 두 칸씩이므로 칸 수가 짝수이다. 선을 넘지 않는 막대도 두 칸씩 채운다. 선을 넘는 막대만 왼쪽에서 한 칸씩 차지한다.`,
      `낱개 두 개 사이에 선을 그으면 왼쪽에 낱개 하나만 들어간다. 짝수를 맞추려면 선을 넘는 막대 수가 홀수여야 한다. 위아래 두 층뿐이므로 정확히 한 개이다. 두 낱개 바깥의 선에서는 낱개가 없거나 둘이므로 막대가 선을 넘지 않거나 두 개가 함께 넘는다.`,
      `두 낱개의 자리 번호 차이만큼 그 사이에 선이 있다. 아래층 낱개에서 다른 낱개 쪽으로 가면 첫 선은 위층의 막대가 넘는다. 그다음 선은 위층이 이미 찼으므로 아래층의 막대가 넘는다. 이렇게 번갈아 놓으면 차이가 홀수일 때 다른 낱개도 아래층, 짝수일 때 위층이다. 차이가 $0$이면 같은 줄의 위층이다.`,
      `낱개가 있는 줄에서는 두 칸을 함께 쓸 수 없으므로 두 막대가 한꺼번에 바깥으로 이어질 수 없다. 그 바깥에서 선을 함께 넘는 막대 한 쌍은 세로 두 줄을 채운다. 나머지 줄에는 하나씩 세운다. 따라서 두 자리의 차이만큼 눕힌 막대를 쓰고 남은 수는 짝수여야 한다. $${flat}$개에서 짝수를 빼므로 차이도 ${odd ? "홀수" : "짝수"}이고 다른 낱개는 ${row}에 있다.`,
      `정해진 자리에서 왼쪽에는 $${place}-1=${place - 1}$줄, 오른쪽에는 $${width}-${place}=${width - place}$줄이 있다. 차이는 $${farthest}$와 눕힐 막대 수 $${flat}$ 중 어느 쪽도 넘을 수 없으므로 확인할 차이는 ${numbers(distances)}이다.`,
      ...evidence,
      `가능한 자리마다 두 낱개 사이에는 위아래로 번갈아 막대를 놓고 바깥에는 각 끝부터 필요한 쌍을 놓은 뒤 남은 줄에 막대를 세우면 된다. 사이와 바깥에서 쓰는 막대가 겹치지 않고 두 층이 다 찬다. 따라서 답은 ${answer}이다.`,
    ],
    methods: [
      {
        full: `벽의 가로가 $${width}$칸, 눕히는 막대가 $${flat}$개라는 두 수를 구한다.`,
        partial: `쌓기나무 전체를 $${2 * rods + 2}$개로 구한다.`,
        alternative: `낱개를 합쳐 한 막대만큼으로 보면 모두 $${width}$개 분량이고 한 세로줄도 한 막대 분량이라고 설명한다.`,
        error: `낱개 둘을 각각 한 줄로 더하여 벽의 가로를 $${rods + 2}$칸으로 정한다.`,
      },
      {
        full: `두 낱개 사이의 선은 막대 한 개씩, 바깥쪽 선은 없거나 두 개씩 넘어야 함을 짝수인 칸 수로 설명한다.`,
        partial: `$${place}$번째 아래층의 낱개가 있는 줄에서 그 위의 칸은 막대를 세워 채울 수 없음을 밝힌다.`,
        alternative: `양 끝에서 낱개 직전까지 막대 하나를 세우거나 두 개를 함께 눕혀 가며 채우고 $${place}$번째와 다른 낱개 사이에는 엇갈려 놓을 수밖에 없음을 보인다.`,
        error: `$${place}$번째 낱개만 있는 쪽에 세운 막대와 눕힌 두 막대의 쌍만 넣어도 모두 찬다고 본다.`,
      },
      {
        full: `두 자리 차이만큼 번갈아 눕힌 후 $${flat}$개 중 남은 것이 짝수여야 함을 이용하여 ${odd ? "아래층과" : "위층과"} 차이 ${numbers(distances)}만 남긴다.`,
        partial: `두 낱개 사이에서 쓸 수 있는 막대가 $${flat}$개 이하이고 두 자리는 $${farthest}$칸보다 멀리 떨어질 수 없음을 밝힌다.`,
        alternative: `전체 $${width}$줄에서 세워 둔 $${upright}$줄을 뺀 뒤 바깥쪽을 두 줄씩 줄여 가며 두 낱개를 포함한 부분의 길이를 살핀다.`,
        error: `눕히는 $${flat}$개를 낱개 사이에서만 써야 한다고 보아 바깥에 두 개씩 남길 수 있음을 놓친다.`,
      },
      {
        full: `후보마다 바깥쪽 왼쪽과 오른쪽에 막대를 놓아 보며 정확히 $${upright}$개를 세우는 자리를 모두 찾는다.`,
        partial: `왼쪽에서 $${choices[0]}$번째 ${row}에 낱개를 놓을 수 있는 예를 보인다.`,
        alternative: `$${choices.length}$개 자리 각각에서 세운 막대를 먼저 배치하고 바깥의 나머지 부분이 양쪽에서 따로 두 줄씩 남게 한다.`,
        error: rejected.length
          ? `왼쪽과 오른쪽의 떨어진 칸을 한데 모아 $${rejected[0]}$번째도 가능하다고 본다.`
          : `$${choices[0]}$번째만 확인하고 $${choices.at(-1)}$번째 배치를 빠뜨린다.`,
      },
    ],
  });
}

export const wall: ReasoningFamily = {
  id: "reasoning-g6-spatial-wall",
  grade: "초6",
  difficulty: "심화상",
  section: "2-3-6 여러 가지 모양 만들기",
  title: "두 층 벽에서 낱개가 놓이는 자리",
  insight:
    "두 낱개 사이와 바깥에서 경계를 지나는 막대 수가 다른 까닭을 밝히고, 엇갈린 배치와 양쪽에 남는 줄의 수를 함께 맞춰야 한다.",
  cases: walls.map(buildWall),
  solve(content, figure) {
    const [m, v, p] = readPrompt(
      content,
      /^쌓기나무 두 개를 한 면끼리 꼭 맞게 붙인 막대 \$([1-9]|1[0-4])\$개와 낱개 두 개를 모두 써서 앞뒤로 한 칸, 높이 두 층인 직육면체 벽을 빈틈없이 만든다\. 세운 막대는 \$(0|[1-9]|1[0-4])\$개이고 나머지는 좌우로 눕힌다\. 낱개 하나는 아래층의 왼쪽에서 \$([1-9]|1[0-5])\$번째 칸에 놓는다\.\n\n다른 낱개를 놓을 수 있는 층과 왼쪽에서 센 자리를 모두 구하시오\. 각 자리에 놓을 수 있는 방법과 다른 자리는 안 되는 까닭을 설명하시오\.$/,
      figure,
    ).map(Number);
    const width = m + 1;
    if (p > width || v > m) throw Error("벽의 크기를 확인하세요.");
    const occupied = Array<boolean>(2 * width).fill(false);
    occupied[p - 1] = true;
    // Fill the first free space by trying every legal placement of a rod.
    function tile(vertical: number): boolean {
      if (vertical < 0) return false;
      const first = occupied.indexOf(false);
      if (first === -1) return vertical === 0;
      const choices: number[] = [];
      if (first % width !== width - 1) choices.push(first + 1);
      if (first < width) choices.push(first + width);
      for (const mate of choices) {
        if (occupied[mate]) continue;
        occupied[first] = occupied[mate] = true;
        const fits = tile(vertical - Number(mate === first + width));
        occupied[first] = occupied[mate] = false;
        if (fits) return true;
      }
      return false;
    }
    const result: string[] = [];
    for (const row of [0, 1]) {
      const slots: number[] = [];
      for (let i = 0; i < width; i++) {
        const j = row * width + i;
        if (occupied[j]) continue;
        occupied[j] = true;
        if (tile(v)) slots.push(i + 1);
        occupied[j] = false;
      }
      if (slots.length) result.push(answerAt(row ? "위층" : "아래층", slots));
    }
    return requireResults(result).join(" / ");
  },
};
