import { printed } from "../g6Depth/print";
import { numbers, range, readPrompt } from "../space/shared";
import type { ReasoningCase, ReasoningFamily } from "../types";

type Recordings = [left: number, right: number, front: number, back: number];
const records: Recordings[] = [
  [3, 4, 2, 3],
  [5, 4, 3, 5],
  [2, 5, 5, 3],
  [3, 5, 5, 6],
  [4, 6, 3, 4],
  [2, 6, 6, 5],
  [2, 3, 4, 2],
  [3, 2, 4, 3],
  [7, 2, 3, 6],
  [6, 5, 5, 4],
  [5, 3, 6, 5],
  [6, 2, 4, 5],
];
const captions = [
  "앞에서 본 왼쪽",
  "앞에서 본 오른쪽",
  "오른쪽에서 본 앞줄",
  "오른쪽에서 본 뒷줄",
];
function corrections(values: readonly number[][]) {
  return values
    .map((items, i) =>
      items.length ? `${captions[i]}은 ${numbers(items, "층")}` : "",
    )
    .filter(Boolean)
    .join(" / ");
}

function misprintCase(v: Recordings): ReasoningCase {
  const [left, right, front, back] = v;
  const conflicts = right > front || back > left;
  const cause = conflicts
    ? `${right > front ? `앞줄 오른쪽에 $${right}$층짜리가 있는데 앞줄이 $${front}$층으로 보일 수 없다.` : `뒷줄 왼쪽에 $${back}$층짜리가 있는데 왼쪽이 $${left}$층으로 보일 수 없다.`} 이 두 기록 중 하나를 고쳐야 한다.`
    : `왼쪽 기록이 $${left}$층이고 앞줄 기록이 $${front}$층인데 두 기록에 함께 들어가는 앞줄 왼쪽 기둥은 두 높이 중 더 낮은 $${Math.min(left, front)}$층을 넘을 수 없다. ${left > front ? `이 기둥과 뒷줄 $${back}$층짜리 모두 $${left}$층에 닿지 않는다.` : `이 기둥과 앞줄 오른쪽 $${right}$층짜리 모두 $${front}$층에 닿지 않는다.`}`;
  const choices: number[][] = captions.map(() => []);
  const proofs = captions.map((caption, i) => {
    // In each sightline pair one reading gives a single pillar and
    // the other gives the greater height of that pillar and the common one.
    const [shared, single, otherMax, otherSingle] =
      i === 0 || i === 3 ? [0, 3, 2, 1] : [2, 1, 0, 3];
    const ceiling = v[otherMax],
      fixed = v[otherSingle];
    const prefix = `${caption} 기록을 고치는 경우에는 ${captions[otherMax]} 기록 $${ceiling}$층과 ${captions[otherSingle]} 기록 $${fixed}$층이 맞아야 한다.`;
    if (fixed > ceiling)
      return `${prefix} $${fixed}>${ceiling}$이어서 한 기둥이 그 기둥을 포함한 줄보다 높아지므로 불가능하다.`;
    const bottom = fixed === ceiling ? 1 : ceiling;
    const bound =
      fixed === ceiling
        ? `한 기둥이 이미 $${ceiling}$층이므로 앞줄 왼쪽은 $1$층부터 $${ceiling}$층까지 가능하다.`
        : `$${fixed}<${ceiling}$이므로 앞줄 왼쪽이 반드시 $${ceiling}$층이다.`;
    let why: string;
    if (i === shared) {
      const arm = v[single];
      const low = Math.max(arm, bottom),
        high = Math.max(arm, ceiling);
      choices[i] = range(low, high);
      why = `이 높이와 ${captions[single]}의 $${arm}$층 중 더 높은 쪽을 기록하므로 ${low === high ? `$${low}$층으로만 고칠 수 있다.` : `$${low}$층부터 $${high}$층까지가 전부이다.`}`;
    } else {
      const target = v[shared];
      if (target < bottom)
        return `${prefix} ${bound} ${captions[shared]} 기록 $${target}$층보다 높으므로 불가능하다.`;
      choices[i] = target <= ceiling ? range(1, target) : [target];
      why =
        `${captions[shared]} 기록 $${target}$층을 맞추려면 ` +
        (target > ceiling
          ? `앞줄 왼쪽으로는 부족하므로 다른 기둥이 $${target}$층이어야 한다.`
          : `앞줄 왼쪽을 $${target}$층으로 정할 수 있으므로 다른 기둥은 $1$층부터 $${target}$층까지 가능하고 이보다 높으면 안 된다.`);
    }
    const checks = choices[i].map((value) => {
      const [l, r, f, b] = v.map((n, j) => (j === i ? value : n));
      const corner = Math.min(l, f);
      return `$${value}$층으로 고칠 때 세 기둥을 $${corner}$층, $${r}$층, $${b}$층으로 놓으면 왼쪽은 $${corner}$층과 $${b}$층이 겹쳐 $${l}$층, 앞줄은 $${corner}$층과 $${r}$층이 겹쳐 $${f}$층으로 보인다.`;
    });
    return [prefix, bound, why, ...checks].join(" ");
  });
  const answer = corrections(choices);
  const first = choices.findIndex((row) => row.length);
  return printed({
    parameters: { fromFront: [left, right], fromRight: [front, back] },
    branch: conflicts
      ? "한 기둥이 줄의 기록을 넘는 경우"
      : "두 줄에 걸친 기둥이 필요한 높이에 못 미치는 경우",
    content: `가로와 세로가 두 칸씩인 판의 오른쪽 뒤 한 칸만 비우고 나머지 칸에 쌓기나무를 바닥부터 한 기둥씩 쌓았다. 수평으로 본 높이를 앞에서는 왼쪽부터 $${left}$층, $${right}$층으로, 오른쪽에서는 앞줄부터 $${front}$층, $${back}$층으로 적었다.\n\n네 기록 중 딱 한 곳만 틀렸다. 어느 기록을 몇 층으로 고칠 수 있는지 모두 구하고, 고칠 때마다 실제로 쌓을 수 있음을 설명하시오.`,
    answer,
    steps: [
      `오른쪽 뒤가 비어서 앞에서 본 오른쪽은 앞줄 오른쪽 기둥 하나, 오른쪽에서 본 뒷줄은 뒷줄 왼쪽 기둥 하나의 높이이다. 다른 두 기록은 각각 앞줄 왼쪽 기둥과 한 기둥이 겹쳐 보인 높이이다.`,
      `같은 줄에서 두 기둥이 겹치면 더 높은 쪽까지 보인다. 두 높이가 같으면 그 높이 그대로 보인다. ${cause}`,
      `한 곳씩 고친다고 보고 다른 세 기록을 그대로 둔다. 실제 배치는 앞줄 왼쪽, 앞줄 오른쪽, 뒷줄 왼쪽 순서로 적는다. 두 번째와 세 번째 높이가 한 기둥씩 보이는 두 기록이다.`,
      ...proofs,
      `네 곳을 하나씩 확인했고 각 예는 처음 기록에서 한 곳만 달라진다. 따라서 가능한 수정은 ${answer}이다.`,
    ],
    methods: [
      {
        full: `빈칸 때문에 $${right}$층과 $${back}$층은 각각 한 기둥의 기록이고 $${left}$층과 $${front}$층은 두 기둥이 겹친 기록임을 구분한다.`,
        partial: `앞에서 본 오른쪽 $${right}$층과 옆에서 본 뒷줄 $${back}$층이 각각 한 기둥의 높이임을 찾는다.`,
        alternative: `위에서 본 세 칸에 시선을 따라 화살표를 긋고 $${left}$층과 $${front}$층의 두 화살표가 앞줄 왼쪽에서 만남을 보인다.`,
        error: `오른쪽 뒤에 기둥이 있다고 보아 $${right}$층과 $${back}$층을 그 기둥의 높이로 함께 사용한다.`,
      },
      {
        full: `각각 $${left}$층, $${right}$층, $${front}$층, $${back}$층인 네 기록 중 세 곳을 고정하고 공통 기둥의 높이를 제한하여 ${choices.filter((a) => a.length).length === 2 ? "두" : "세"} 곳만 고칠 수 있음을 보인다.`,
        partial: `${captions[first]} 기록 $${v[first]}$층을 고칠 때 가능한 높이 중 $${choices[first][0]}$층을 찾는다.`,
        alternative: `앞줄 왼쪽을 한 층부터 네 기록 중 가장 높은 $${Math.max(...v)}$층까지 놓아 보며 나머지 두 기둥과 대조한다. 이를 넘으면 두 방향의 기록이 모두 틀린다.`,
        error: `${captions[first]} 기록을 그대로 두어도 된다는 이유로 이 기록이 $${choices[first][0]}$층으로 바뀌는 경우를 빼 버린다.`,
      },
      {
        full: `고칠 수 있는 $${choices.flat().length}$가지 각각에 대해 세 기둥을 제시하고 두 방향의 높이를 확인한다.`,
        partial: `${captions[first]} 기록을 $${choices[first][0]}$층으로 고칠 수 있는 실제 배치 하나를 제시한다.`,
        alternative: `각 수정안에서 두 줄의 공통 기둥을 허용되는 가장 높은 층까지 쌓고 처음 네 기록 $${left}$층, $${right}$층, $${front}$층, $${back}$층 중 세 곳이 맞는지 확인한다.`,
        error: `두 방향에서 가장 높게 보이는 층수만 비교하고 $${left}$층, $${right}$층의 순서나 앞뒤 위치를 확인하지 않는다.`,
      },
    ],
  });
}

export const misprint: ReasoningFamily = {
  id: "reasoning-g6-spatial-misprint",
  grade: "초6",
  difficulty: "심화중",
  section: "2-3-3 쌓은 모양과 쌓기나무의 개수 알아보기 (2)",
  title: "관찰 기록에서 잘못 적은 한 곳",
  insight:
    "위에서 본 빈자리로 한 기둥만 보이는 곳을 찾고 두 방향의 기록에 함께 영향을 주는 기둥의 높이를 제한해 고칠 수 있는 값을 빠짐없이 찾아야 한다.",
  cases: records.map(misprintCase),
  solve(content, figure) {
    const v = readPrompt(
      content,
      /^가로와 세로가 두 칸씩인 판의 오른쪽 뒤 한 칸만 비우고 나머지 칸에 쌓기나무를 바닥부터 한 기둥씩 쌓았다\. 수평으로 본 높이를 앞에서는 왼쪽부터 \$([1-9])\$층, \$([1-9])\$층으로, 오른쪽에서는 앞줄부터 \$([1-9])\$층, \$([1-9])\$층으로 적었다\.\n\n네 기록 중 딱 한 곳만 틀렸다\. 어느 기록을 몇 층으로 고칠 수 있는지 모두 구하고, 고칠 때마다 실제로 쌓을 수 있음을 설명하시오\.$/,
      figure,
    ).map(Number);
    const fixes = v.map(() => new Set<number>());
    // Every pillar contributes to two readings. At least one must be correct.
    const heights = range(1, Math.max(...v));
    for (const a of heights)
      for (const b of heights)
        for (const c of heights) {
          const actual = [Math.max(a, c), b, Math.max(a, b), c];
          const errors = actual.flatMap((n, i) => (v[i] === n ? [] : [i]));
          if (errors.length === 1) fixes[errors[0]].add(actual[errors[0]]);
        }
    if (!fixes.some((row) => row.size))
      throw Error("한 곳만 고칠 수 없습니다.");
    return corrections(fixes.map((row) => [...row].sort((x, y) => x - y)));
  },
};
