import { fraction, tuples } from "../middle/shared";
import { read } from "../m1Depth/shared";
import { list, mark } from "../m1Medium/shared";
import type { ReasoningCase } from "../types";
import { advanced } from "./advanced";

const givens = [
  [6, 324, 384],
  [6, 396, 432],
  [6, 432, 432],
  [8, 896, 736],
  [6, 576, 504],
  [2, 112, 184],
  [6, 288, 360],
  [8, 704, 640],
  [8, 896, 704],
  [2, 128, 200],
  [6, 324, 372],
  [8, 832, 688],
  [6, 900, 660],
  [2, 108, 180],
  [3, 360, 396],
  [2, 144, 228],
] as const;

const entry = (heights: number[], centers: number[]) =>
  `$(${heights.join(",")})$일 때 가운데 $${centers.join(",")}$`;

function make([side, volume, surface]: (typeof givens)[number]): ReasoningCase {
  const base = side * side;
  const sum = volume / base;
  const before = 6 * base + 4 * side * sum;
  const contact = (before - surface) / (2 * side);
  const shortest = contact / 2;
  const work: string[] = [];
  const centered: number[][] = [];
  if (contact % 2)
    work.push(
      `가장 낮은 기둥을 가운데에 놓으면 두 곳에서 모두 높이 $x$만큼 가려진다. 따라서 $2x=${contact}$인데 $x=${contact}\\div 2=${fraction(contact, 2)}$는 자연수가 아니므로 이 배치는 불가능하다.`,
    );
  else {
    const remaining = sum - shortest;
    const start = shortest + 1;
    const max = Math.floor((remaining - 1) / 2);
    work.push(
      `가장 낮은 기둥이 가운데이면 두 곳에서 모두 높이 $x$만큼 가려진다. 따라서 $2x=${contact}$, $x=${contact}\\div 2=${shortest}$이고 $y+z=${sum}-${shortest}=${remaining}$이다.`,
    );
    if (start > max)
      work.push(
        `$y$는 적어도 $${start}$이고 $z$는 그보다 크다. 따라서 $y+z$는 적어도 $${start}+${start + 1}=${2 * start + 1}$이므로 $${remaining}$이 될 수 없다.`,
      );
    else {
      for (let y = start; y <= max; y++)
        centered.push([shortest, y, remaining - y]);
      work.push(
        `$y$는 $${shortest}$보다 크므로 $${start}$ 이상이다. $y<z$이므로 $2y<${remaining}$이다. $2\\times ${max}=${2 * max}$까지는 작지만 $2\\times ${max + 1}=${2 * (max + 1)}$부터는 작지 않다. 따라서 $y$는 ${list(centered.map((t) => t[1]))}이고, $z=${remaining}-y$로 구한 세 높이는 ${tuples(centered)}이다.`,
      );
    }
  }
  const z = sum - contact;
  const lower = Math.max(1, contact - z + 1);
  const upper = Math.floor((contact - 1) / 2);
  const others = Array.from({ length: upper - lower + 1 }, (_, i) => [
    lower + i,
    contact - lower - i,
    z,
  ]);
  const rows = [...others, ...centered];
  const answer = rows
    .map(([a, b, c]) => entry([a, b, c], a === shortest ? [a] : [b, c]))
    .join(" / ");
  const [x0, y0, z0] = others[0];
  return {
    parameters: { side, volume, surface },
    branch: centered.length
      ? "가장 낮은 기둥도 가운데 가능"
      : contact % 2
        ? "맞닿는 높이의 합이 홀수"
        : "나머지 두 높이를 서로 다르게 정할 수 없음",
    content: `직육면체 세 개의 밑면은 모두 한 변의 길이가 $${side}\\,\\mathrm{cm}$인 정사각형이다. 세 높이는 $\\mathrm{cm}$ 단위로 서로 다른 자연수이다. 같은 바닥 위에 세 기둥을 세우고 밑면의 변끼리 맞대어 가로로 한 줄에 붙였다. 합친 입체의 부피는 $${volume}\\,\\mathrm{cm}^3$이고 아랫면까지 포함한 겉넓이는 $${surface}\\,\\mathrm{cm}^2$이다.\n\n세 높이를 작은 것부터 순서대로 묶어 모두 구하고, 각 경우에 가운데 놓을 수 있는 기둥의 높이를 모두 밝히시오. 다른 배치에서 새로운 답이 나오지 않는 이유를 설명하시오.`,
    answer,
    steps: [
      `높이를 작은 것부터 $x,y,z$라 하고 길이는 $\\mathrm{cm}$ 단위로 나타낸다. 밑넓이가 각각 $${side}\\times ${side}=${base}$로 같으므로 부피를 더하면 $${base}(x+y+z)=${volume}$이다. 따라서 $x+y+z=${volume}\\div ${base}=${sum}$이다.`,
      `기둥을 붙일 때 가려지는 옆면의 넓이를 알아내기 위해 먼저 따로 놓았을 때의 겉넓이를 더한다. 위아래 정사각형이 모두 여섯 개이고 각 기둥의 옆넓이는 밑면의 둘레 $4\\times ${side}=${4 * side}$에 높이를 곱한 값이다. 합은 $6\\times ${base}+${4 * side}\\times ${sum}=${6 * base}+${4 * side * sum}=${before}$이다.`,
      `이웃한 두 기둥이 맞닿으면 낮은 쪽 높이까지만 가려진다. 같은 크기의 직사각형이 양쪽에서 하나씩 빠지므로 두 곳에서 맞닿은 높이의 합은 $(${before}-${surface})\\div(2\\times ${side})=${before - surface}\\div ${2 * side}=${contact}$이다.`,
      ...work,
      `가장 낮은 기둥이 한쪽 끝에 있으면 이 기둥은 이웃과 높이 $x$만큼 맞닿는다. 나머지 두 기둥은 서로 이웃하므로 어느 쪽을 가운데에 놓아도 높이 $y$만큼 맞닿는다. 따라서 $x+y=${contact}$, $z=${sum}-${contact}=${z}$이다.`,
      `$y=${contact}-x$가 $${z}$보다 작으려면 $x$는 $${contact}-${z}=${contact - z}$보다 커야 한다. 자연수이므로 가장 작은 후보는 $${lower}$이다. 또 $x<y$이므로 $2x<${contact}$이다. $2\\times ${upper}=${2 * upper}$는 작지만 $2\\times ${upper + 1}=${2 * (upper + 1)}$는 작지 않아 $x$는 ${list(others.map((t) => t[0]))}뿐이다.`,
      `각각 $y=${contact}-x$를 계산하면 세 높이는 ${tuples(others)}이다. 각 묶음에서 가장 낮은 것만 끝에 두면 되므로 가운데 높이는 나머지 두 값 중 어느 것이어도 된다.`,
      `예를 들어 $(${x0},${y0},${z0})$에서 양쪽 끝에 $${x0}$과 $${z0}$을 놓거나 $${x0}$과 $${y0}$를 놓아도 맞닿은 높이의 합은 $${x0}+${y0}=${contact}$이다. ${centered.length ? `가장 낮은 기둥이 가운데인 경우에도 $${shortest}+${shortest}=${contact}$이다.` : "가장 낮은 기둥이 가운데인 경우는 앞에서 제외했다."}`,
      `어느 묶음이나 높이의 합은 $${sum}$이므로 부피는 $${base}\\times ${sum}=${volume}$이다. 겉넓이는 $${before}-2\\times ${side}\\times ${contact}=${before}-${before - surface}=${surface}$이다. 가장 낮은 기둥의 위치를 모두 살폈으므로 답은 ‘${answer}’이다.`,
    ],
    methods: [
      mark(
        `부피에서 높이의 합 $${sum}$을 얻고 붙이기 전의 겉넓이 합 $${before}$를 구했다.`,
        `부피를 밑넓이 $${base}$로 나누면 높이의 합을 얻는다고 설명했다.`,
        `위아래 여섯 면과 앞뒤 여섯 면의 넓이 $6\\times ${base}+2\\times ${side}\\times ${sum}$을 먼저 떼어 냈다.`,
        `세 기둥의 높이가 모두 $${sum}$인 것으로 잘못 계산했다.`,
      ),
      mark(
        `낮은 쪽 높이만큼 양쪽에서 가려진다는 점으로부터 두 접촉 부분의 높이 합 $${contact}$를 구했다.`,
        `한 곳에서 맞닿으면 같은 직사각형 두 개가 겉넓이에서 빠짐을 보였다.`,
        `한쪽 끝에서 반대쪽까지 드러난 옆면을 양 끝 높이와 이웃한 높이의 차 두 개로 나누어 계산했다.`,
        `겉넓이가 $${before - surface}$ 줄어들 때 가려지는 직사각형을 한쪽에서만 뺐다.`,
      ),
      mark(
        `두 위치에서 $2x=${contact}$ 또는 $x+y=${contact}$를 얻고 자연수와 크기 순서로 후보를 빠짐없이 가렸다.`,
        `가장 낮은 기둥이 끝에 있으면 가장 높은 기둥의 높이가 $${z}$임을 구했다.`,
        `합이 $${sum}$인 서로 다른 자연수 세 개를 작은 순서로 나열해 가운데 높이를 바꾸며 겉넓이를 검사했다.`,
        `$x+y=${contact}$에서 $x=y$가 되거나 $x>y$가 되는 $x=${upper + 1}$까지 허용했다.`,
      ),
      mark(
        `세 높이 $${rows.length}$묶음마다 가운데 올 수 있는 높이를 정하고 부피와 겉넓이를 검산했다.`,
        `$(${x0},${y0},${z0})$에서 높이 $${y0}$인 기둥이 가운데인 경우를 검산했다.`,
        `배치를 좌우로 뒤집어도 접촉 면적이 같다는 점으로 높이 한 묶음당 세 배치만 검사했다.`,
        `$(${x0},${y0},${z0})$에서 가운데 올 수 있는 높이가 $${z0}$뿐이라고 했다.`,
      ),
    ],
  };
}

export const joinedPrisms = advanced({
  id: "reasoning-m1-bridge-joined-prisms",
  section: "기둥의 겉넓이와 부피",
  title: "한 줄로 붙인 세 기둥의 높이와 가운데 자리",
  insight:
    "부피에서 높이의 합을 구해 붙이기 전 겉넓이를 복원한다. 맞닿아 사라진 두 쌍의 면이 어느 높이까지 가려지는지를 가장 낮은 기둥의 위치에 따라 구별한다.",
  cases: givens.map(make),
  solve(content, figure) {
    const [s, v, a] = read(
      content,
      figure,
      /^직육면체 세 개의 밑면은 모두 한 변의 길이가 \$([1-9]\d*)\\,\\mathrm\{cm\}\$인 정사각형이다\. 세 높이는 \$\\mathrm\{cm\}\$ 단위로 서로 다른 자연수이다\. 같은 바닥 위에 세 기둥을 세우고 밑면의 변끼리 맞대어 가로로 한 줄에 붙였다\. 합친 입체의 부피는 \$([1-9]\d*)\\,\\mathrm\{cm\}\^3\$이고 아랫면까지 포함한 겉넓이는 \$([1-9]\d*)\\,\\mathrm\{cm\}\^2\$이다\.\n\n세 높이를 작은 것부터 순서대로 묶어 모두 구하고, 각 경우에 가운데 놓을 수 있는 기둥의 높이를 모두 밝히시오\. 다른 배치에서 새로운 답이 나오지 않는 이유를 설명하시오\.$/,
    ).map(Number);
    if (v % (s * s)) throw Error("높이가 모두 자연수일 수 없습니다.");
    // Count only the EXPOSED faces of the actual row. The skyline has
    // two end walls and two steps, irrespective of where its peak lies.
    const total = v / (s * s);
    const groups = new Map<string, { heights: number[]; centers: number[] }>();
    for (let left = 1; left < total; left++)
      for (let mid = 1; mid + left < total; mid++) {
        const right = total - left - mid;
        if (left >= right || mid === left || mid === right) continue;
        const sideWalls =
          left + Math.abs(left - mid) + Math.abs(mid - right) + right;
        if (s * (6 * s + 2 * (left + mid + right) + sideWalls) !== a) continue;
        const heights = [left, mid, right].sort((x, y) => x - y);
        const key = heights.join();
        const row = groups.get(key) ?? { heights, centers: [] as number[] };
        row.centers.push(mid);
        groups.set(key, row);
      }
    if (!groups.size) throw Error("조건을 만족하는 배치가 없습니다.");
    return [...groups.values()]
      .sort(({ heights: a }, { heights: b }) => a[0] - b[0] || a[1] - b[1])
      .map(({ heights, centers }) =>
        entry(
          heights,
          centers.sort((x, y) => x - y),
        ),
      )
      .join(" / ");
  },
});
