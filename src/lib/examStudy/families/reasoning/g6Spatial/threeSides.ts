import { printed } from "../g6Depth/print";
import { range, readPrompt, requireResults } from "../space/shared";
import type { ReasoningCase, ReasoningFamily } from "../types";

type Walls = [
  side: number,
  height: number,
  front: number,
  right: number,
  back: number,
];
const records: Walls[] = [
  [3, 4, 9, 10, 7],
  [4, 4, 5, 9, 6],
  [3, 5, 13, 11, 4],
  [3, 3, 7, 5, 3],
  [3, 4, 4, 5, 7],
  [3, 5, 2, 6, 9],
  [3, 2, 2, 3, 5],
  [4, 4, 8, 5, 13],
  [3, 5, 4, 8, 14],
  [4, 3, 10, 7, 2],
  [4, 4, 11, 10, 14],
  [4, 5, 16, 10, 15],
];

function threeSidesCase([
  side,
  height,
  front,
  right,
  back,
]: Walls): ReasoningCase {
  const outer = (side - 1) * height,
    middle = (side - 2) * height;
  const smallFront = Math.max(0, front - outer),
    smallBack = Math.max(0, back - outer);
  const bigFront = Math.min(front, height),
    bigBack = Math.min(back, height);
  const high = Math.min(right, bigFront + bigBack);
  const low = Math.max(smallFront + smallBack, right - middle);
  const total = front + right + back;
  const answer = `가장 적을 때 $${total - high}$개, 가장 많을 때 $${total - low}$개`;
  const limit = (name: string, count: number, min: number, max: number) =>
    `${name}에서 본 빨간색 $${count}$개 중 오른쪽 끝 기둥에는 많아야 $${max}$개가 들어간다. ${count > outer ? `다른 곳에는 $${outer}$개밖에 들어가지 않으므로 끝 기둥에 적어도 $${count}-${outer}=${min}$개가 있어야 한다.` : `다른 곳에 $${count}$개가 다 들어가므로 끝 기둥에 $0$개를 놓아도 이쪽 기록은 맞출 수 있다.`}`;
  function build(shared: number) {
    // Fill the front corner as far as the compulsory back corner allows.
    const f = Math.min(bigFront, shared - smallBack),
      b = shared - f;
    return `두 번 셀 $${shared}$개 중 맨 뒤 기둥에 필요한 $${smallBack}$개를 남기면 $${shared}-${smallBack}=${shared - smallBack}$개이다. 이 중 앞쪽 한도인 $${bigFront}$개를 넘지 않게 맨 앞 기둥에 $${f}$개를 놓고, 맨 뒤 기둥에 $${shared}-${f}=${b}$개를 놓는다. 앞쪽의 나머지 자리에는 $${front}-${f}=${front - f}$개, 뒤쪽의 나머지 자리에는 $${back}-${b}=${back - b}$개를 놓으면 각각 $${outer}$개를 넘지 않는다. 오른쪽 가운데에는 $${right}-${shared}=${right - shared}$개를 놓으면 $${middle}$개를 넘지 않는다. 이렇게 하면 앞에서 $${front - f}+${f}=${front}$개, 오른쪽에서 $${f}+${right - shared}+${b}=${f + right - shared}+${b}=${right}$개, 뒤에서 $${back - b}+${b}=${back}$개로 모두 맞는다.`;
  }
  const tightRight = right < bigFront + bigBack;
  const tightMiddle = right - middle > smallFront + smallBack;
  return printed({
    parameters: { side, height, front, right, back },
    branch:
      (tightRight ? "오른쪽의 빨간색 수" : "양 끝 기둥의 한도") +
      (tightMiddle ? "와 가운데 자리 부족" : "와 앞뒤 자리 부족"),
    content: `가로와 세로가 각각 $${side}$칸인 정사각형 판에 빨간색과 흰색 쌓기나무를 칸마다 $${height}$층씩 쌓았다. 오른쪽은 앞에서 본 기준이다. 앞, 오른쪽, 뒤에서 수평으로 보니 빨간색이 각각 $${front}$개, $${right}$개, $${back}$개 보였다. 빨간색은 모두 이 세 방향 중 적어도 한 방향에서 보인다.\n\n빨간 쌓기나무는 가장 적을 때와 가장 많을 때 각각 몇 개인지 구하시오. 두 경우의 배치를 보이고 그보다 적거나 많을 수 없는 까닭을 설명하시오.`,
    answer,
    steps: [
      `모든 기둥의 높이가 같아서 어느 쪽에서든 가장 가까운 한 줄만 보인다. 앞과 뒤에서는 서로 다른 줄이 보이고, 오른쪽 줄의 맨 앞 기둥은 앞에서도, 맨 뒤 기둥은 뒤에서도 보인다. 나머지는 세 방향 중 한 방향에서만 보이거나 아예 보이지 않는다.`,
      `세 기록을 더하면 $${front}+${right}+${back}=${front + right}+${back}=${total}$개이다. 빠진 빨간색은 없고 오른쪽 양 끝 기둥의 빨간색만 두 번씩 셌다. 따라서 그 두 기둥에 든 빨간색 수를 한 번 빼면 된다.`,
      `오른쪽 양 끝 기둥에는 각각 $${height}$개씩 들어간다. 앞줄과 뒷줄에서 오른쪽 끝 기둥을 빼면 각각 $${side}-1=${side - 1}$칸이므로 $${side - 1}\\times${height}=${outer}$개씩 들어간다. 오른쪽 줄에서 양 끝을 빼면 $${side}-2=${side - 2}$칸이므로 가운데에는 $${side - 2}\\times${height}=${middle}$개가 들어간다.`,
      limit("앞", front, smallFront, bigFront),
      limit("뒤", back, smallBack, bigBack),
      `양 끝 기둥의 빨간색은 합쳐서 $${bigFront}+${bigBack}=${bigFront + bigBack}$개를 넘지 못하고 오른쪽에서 보이는 $${right}$개보다 많을 수도 없다. 두 한도에 모두 맞는 가장 큰 수는 $${high}$개이다. 따라서 실제 빨간색은 적어도 $${total}-${high}=${total - high}$개이다.`,
      build(high),
      `반대로 양 끝 기둥에는 앞뒤 기록 때문에 적어도 $${smallFront}+${smallBack}=${smallFront + smallBack}$개의 빨간색이 필요하다. ${right > middle ? `오른쪽 가운데에 빨간색을 가득 채워도 $${right}-${middle}=${right - middle}$개는 양 끝으로 가야 한다.` : `오른쪽 기록만 보면 가운데에 $${right}$개를 모두 놓을 수 있어 양 끝에 필요한 수는 $0$개이다.`} 두 조건을 모두 지키려면 양 끝에 적어도 $${low}$개가 있어야 한다. 따라서 실제 빨간색은 많아야 $${total}-${low}=${total - low}$개이다.`,
      build(low),
      `두 배치 모두 각 부분에서 한 기둥씩 아래부터 정한 수만큼 빨간색을 채우고 남은 자리는 전부 흰색으로 채우면 된다. 빨간색은 모두 앞줄, 오른쪽 줄, 뒷줄 중 한 곳 이상에 있으므로 보이지 않는 빨간색도 없다. 따라서 답은 ${answer}이다.`,
    ],
    methods: [
      {
        full: `앞과 뒤는 겹치지 않고 오른쪽 양 끝에서만 두 번 세므로 $${total}$개에서 두 기둥의 빨간색을 한 번씩 빼야 함을 설명한다.`,
        partial: `오른쪽 맨 앞 기둥의 $${height}$개가 앞에서도 보임을 찾는다.`,
        alternative: `위에서 본 바닥 칸마다 보이는 쪽을 적어 앞줄의 $${front}$개와 뒷줄의 $${back}$개에 오른쪽 가운데의 빨간색만 더한다.`,
        error: `세 기록을 그대로 더한 $${total}$개를 모두 서로 다른 쌓기나무로 여긴다.`,
      },
      {
        full: `양 끝에 놓을 수 있는 수의 합 $${bigFront + bigBack}$개와 오른쪽 기록 $${right}$개를 비교하여 두 번 센 수가 $${high}$개 이하임을 밝힌다.`,
        partial: `앞에서 보이는 $${front}$개 중 오른쪽 끝에 놓을 수 있는 빨간색이 많아야 $${bigFront}$개임을 밝힌다.`,
        alternative: `앞뒤에서 이미 센 빨간색을 오른쪽으로 최대한 옮긴 뒤 오른쪽 기록에 모자라는 $${right - high}$개만 가운데에 더 둔다.`,
        error: tightRight
          ? `양 끝에 빨간색을 $${high + 1}$개 놓아 오른쪽 기록 $${right}$개를 넘긴다.`
          : `양 끝에 빨간색을 $${high + 1}$개 놓아 앞과 뒤에서 각각 가능한 $${bigFront}$개와 $${bigBack}$개의 합을 넘긴다.`,
      },
      {
        full: `앞뒤에 각각 $${outer}$개, 오른쪽 가운데에 $${middle}$개까지 따로 놓을 수 있으므로 두 번 센 것이 적어도 $${low}$개임을 보인다.`,
        partial: `오른쪽 가운데에는 $${middle}$개까지 들어간다는 계산을 한다.`,
        alternative: `앞뒤 기록을 지키면서 오른쪽 가운데에 놓을 수 있는 빨간색이 많아야 $${right - low}$개임을 구한 뒤 앞뒤 기록에 더한다.`,
        error: tightMiddle
          ? `양 끝에 빨간색을 $${low - 1}$개만 두고, 오른쪽 가운데에 $${middle}$개를 넘는 $${right - low + 1}$개를 놓는다.`
          : `양 끝에 빨간색을 $${low - 1}$개만 두어 앞과 뒤에서 각각 필요한 $${smallFront}$개와 $${smallBack}$개의 합에 못 미친다.`,
      },
      {
        full: `두 번 세는 수를 $${high}$개와 $${low}$개로 만드는 배치를 각각 제시하고 세 기록과 빨간색이 모두 보인다는 조건을 확인한다.`,
        partial: `오른쪽의 $${right}$개 중 $${high}$개를 양 끝에 놓아 세 방향의 기록에 맞는 예를 보인다.`,
        alternative: `각 기둥에서 빨간색을 위부터 놓아 층별로 세 방향의 개수를 확인하고 전체가 $${total - high}$개와 $${total - low}$개인 두 예를 보인다.`,
        error: `세 방향에서 보이지 않는 안쪽에 빨간색을 넣어 $${total - low}$개보다 많아도 된다고 한다.`,
      },
    ],
  });
}

export const threeSides: ReasoningFamily = {
  id: "reasoning-g6-spatial-three-sides",
  grade: "초6",
  difficulty: "심화상",
  title: "세 방향에서 본 두 색의 쌓기나무",
  section: "2-3-1 어느 방향에서 보았는지 알아보기",
  insight:
    "어느 쌓기나무가 두 번 보이는지 가려내고 세 방향의 기록을 함께 지키면서 그 수를 가장 크게 또 가장 작게 만드는 배치를 각각 찾아야 한다.",
  cases: records.map(threeSidesCase),
  solve(content, figure) {
    const [n, h, f, r, b] = readPrompt(
      content,
      /^가로와 세로가 각각 \$([3-6])\$칸인 정사각형 판에 빨간색과 흰색 쌓기나무를 칸마다 \$([1-9])\$층씩 쌓았다\. 오른쪽은 앞에서 본 기준이다\. 앞, 오른쪽, 뒤에서 수평으로 보니 빨간색이 각각 \$([1-9]\d?)\$개, \$([1-9]\d?)\$개, \$([1-9]\d?)\$개 보였다\. 빨간색은 모두 이 세 방향 중 적어도 한 방향에서 보인다\.\n\n빨간 쌓기나무는 가장 적을 때와 가장 많을 때 각각 몇 개인지 구하시오\. 두 경우의 배치를 보이고 그보다 적거나 많을 수 없는 까닭을 설명하시오\.$/,
      figure,
    ).map(Number);
    // Classify actual columns by which observers see them. Try every colour
    // count in each shared column, then fill the three private regions.
    const spaces = [0, 0, 0, 0, 0, 0, 0, 0];
    for (let row = 0; row < n; row++)
      for (let col = 0; col < n; col++) {
        const visible =
          (row === 0 ? 1 : 0) +
          (col === n - 1 ? 2 : 0) +
          (row === n - 1 ? 4 : 0);
        spaces[visible] += h;
      }
    const totals: number[] = [];
    for (const a of range(0, spaces[3]))
      for (const z of range(0, spaces[6])) {
        const own = [f - a, r - a - z, b - z];
        if (own.every((count, i) => count >= 0 && count <= spaces[1 << i]))
          totals.push(a + z + own.reduce((x, y) => x + y, 0));
      }
    requireResults(totals);
    return `가장 적을 때 $${Math.min(...totals)}$개, 가장 많을 때 $${Math.max(...totals)}$개`;
  },
};
