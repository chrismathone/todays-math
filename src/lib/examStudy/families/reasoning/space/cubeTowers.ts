import type { ReasoningCase, ReasoningFamily } from "../types";
import { readPrompt, requireResults, tuples } from "./shared";

type Clue = "known" | "span" | "middle";
type Stack = readonly [total: number, height: number, painted: number];
const ascending = (a: number, b: number) => a - b;
const byHeight = (a: number[], b: number[]) =>
  a[0] - b[0] || a[1] - b[1] || a[2] - b[2] || a[3] - b[3];

function candidates(clue: Clue, total: number, height: number) {
  const groups: number[][] = [];
  const search: string[] = [];
  // Bound the smallest free height. Three distinct increasing integers
  // start at x, x+1, x+2. For a gap clue one more height is forced.
  const available = clue === "known" ? total - height : total;
  const lowerBound = (x: number) => {
    if (clue === "known") return [x, x + 1, x + 2];
    if (clue === "span") return [x, x + 1, x + 2, x + height];
    return [1, x, x + height, x + height + 1];
  };
  const sum = (row: number[]) => row.reduce((a, b) => a + b, 0);
  const start = clue === "middle" ? 2 : 1;
  const anchor = {
    known: "나머지 세 기둥 중 가장 낮은 기둥",
    span: "가장 낮은 기둥",
    middle: "두 번째로 낮은 기둥",
  }[clue];
  const prefix = {
    known: `$${height}$층짜리 기둥 하나를 빼면 $${total}-${height}=${available}$개가 남는다. 나머지 세 높이는 서로 다르므로 낮은 쪽부터 적어도 한 층씩 높아져야 한다.`,
    span: `가장 낮은 기둥의 높이에 $${height}$층을 더하면 가장 높은 기둥의 높이가 된다. 그 사이 두 기둥은 낮은 쪽부터 적어도 한 층씩 높아져야 한다.`,
    middle: `제일 낮은 기둥도 한 층 이상이므로 두 번째 기둥은 두 층 이상이다. 두 번째 높이에 $${height}$층을 더하면 세 번째 높이가 되고, 마지막은 그보다 한 층 이상 높다.`,
  }[clue];
  const partition = {
    known: `나머지 세 기둥 중 가장 낮은 높이를 정한 뒤 남은 개수를 그보다 큰 두 수로 나눈다. 작은 쪽을 한 층씩 높이면서 두 수가 같아지거나 순서가 바뀌기 전까지 짝짓는다. 이미 쓴 $${height}$층은 또 쓸 수 없다.`,
    span: "양 끝의 높이를 정한 뒤 남은 개수를 가장 낮은 높이보다 큰 두 수로 나눈다. 작은 쪽을 한 층씩 높이며 큰 쪽보다 작은 동안만 짝짓는다. 이때 큰 쪽은 가장 높은 기둥보다 낮아야 한다.",
    middle:
      "가운데 두 높이를 정하고 남은 개수를 양 끝 기둥에 나눈다. 가장 낮은 높이를 한 층부터 두 번째 높이 바로 전까지 늘리며, 마지막 높이가 세 번째 높이보다 큰 경우만 남긴다.",
  }[clue];
  let x = start;
  while (sum(lowerBound(x)) <= available) {
    if (clue === "known" && x === height) {
      search.push(
        `나머지 세 기둥 중 가장 낮은 기둥을 $${x}$층으로 잡으면 처음 뺀 기둥과 높이가 같아지므로 제외한다.`,
      );
      x++;
      continue;
    }
    const right = clue === "known" ? height : x + height;
    const rest = total - right - x;
    const pairs: number[][] = [];
    const rejected: number[][] = [];
    const found: number[][] = [];
    const first = clue === "middle" ? 1 : x + 1;
    const last = clue === "middle" ? x - 1 : Math.floor((rest - 1) / 2);
    for (let y = first; y <= last; y++) {
      const z = rest - y;
      pairs.push([y, z]);
      const invalid =
        clue === "known"
          ? y === height || z === height
          : clue === "span"
            ? z >= right
            : z <= right;
      if (invalid) rejected.push([y, z]);
      else found.push([x, right, y, z].sort(ascending));
    }
    groups.push(...found);
    const restText =
      clue === "known"
        ? `$${available}-${x}=${rest}$개가 남는다.`
        : `${clue === "span" ? "가장 높은 기둥은" : "세 번째 기둥은"} $${x}+${height}=${right}$층이므로 $${total}-${x}-${right}=${rest}$개가 남는다.`;
    const notAllowed = {
      known: `$${height}$층이 겹치는`,
      span: `더 큰 수가 $${right}$ 이상인`,
      middle: `나머지 기둥이 $${right}$층을 넘지 못하는`,
    }[clue];
    const skip = rejected.length
      ? ` 제외할 쌍은 ${notAllowed} ${tuples(rejected)}이다.`
      : "";
    const remaining = found.length
      ? ` 높이 묶음은 ${tuples(found)}이다.`
      : " 남는 묶음이 없다.";
    search.push(
      `${anchor}이 $${x}$층이면 ${restText} 두 수로 나누면 ${tuples(pairs)}이다.${skip}${remaining}`,
    );
    x++;
  }
  const bound = lowerBound(x);
  const reason = `${anchor}이 $${x}$층 이상이면 적어도 $${bound.join("+")}=${sum(bound)}$개가 필요해서 $${available}$개로는 부족하다. 따라서 $${start}$층부터 $${x - 1}$층까지만 살펴본다.`;
  return {
    groups: groups.sort(byHeight),
    search: [prefix, reason, partition, ...search],
    anchor,
    start,
    limit: x - 1,
  };
}

function writeTower(
  clue: Clue,
  [total, height, painted]: Stack,
): ReasoningCase {
  const hint = {
    known: `그중 한 기둥은 $${height}$층이에요.`,
    span: `가장 높은 기둥과 가장 낮은 기둥은 $${height}$층 차이 나요.`,
    middle: `네 기둥을 높이순으로 세웠을 때 가운데 두 기둥은 $${height}$층 차이 나요.`,
  }[clue];
  const { groups, search, anchor, start, limit } = candidates(
    clue,
    total,
    height,
  );
  const trials = groups.map((heights) => {
    const [, many, third, last] = heights;
    const two = third - many;
    const one = last - third;
    const near = 4 + 8 * many + 6 * two + 4 * one;
    const diagonal = near + 2 * two;
    const decision =
      near === painted
        ? "높은 둘이 이웃할 때만 맞는다."
        : diagonal === painted
          ? "높은 둘이 대각선에 있을 때만 맞는다."
          : `어느 쪽도 $${painted}$개가 되지 않는다.`;
    const detail = `${tuples([heights])}에서 세 경우의 층수는 차례로 $${many}$층, $${third}-${many}=${two}$층, $${last}-${third}=${one}$층이다. 이웃하면 $4+8\\times${many}+6\\times${two}+4\\times${one}=${near}$개, 대각선이면 $${near}+2\\times${two}=${diagonal}$개이다. ${decision}`;
    return { heights, counts: [near, diagonal], detail, two };
  });
  const matches = requireResults(
    trials.filter((t) => t.counts.includes(painted)),
  );
  const example = matches[0];
  const [near, diagonal] = example.counts;
  const two = example.two;
  const invalid = trials.find((t) => !t.counts.includes(painted))!;
  const answer = tuples(matches.map((t) => t.heights));
  const confirm = matches.map(({ heights, counts }) => {
    const [a, b, c, d] = heights;
    const [front, back] =
      counts[0] === painted
        ? [
            [d, c],
            [b, a],
          ]
        : [
            [d, b],
            [a, c],
          ];
    const frontHeights = front.map((h, i) => Math.max(h, back[i]));
    const sideHeights = [Math.max(...front), Math.max(...back)];
    const sideFaces = [...frontHeights, ...sideHeights].join("+");
    const check =
      clue === "known"
        ? `$${height}$층 기둥도 있다.`
        : clue === "span"
          ? `가장 높은 기둥과 가장 낮은 기둥의 차이도 $${d}-${a}=${height}$층이다.`
          : `가운데 두 높이의 차이도 $${c}-${b}=${height}$층이다.`;
    return `왼쪽부터 앞줄 ${tuples([front])}, 뒷줄 ${tuples([back])} 순으로 쌓는다. 앞에서 본 높이는 왼쪽부터 $${frontHeights[0]}$층, $${frontHeights[1]}$층이고, 옆에서 본 높이는 앞줄부터 $${sideHeights[0]}$층, $${sideHeights[1]}$층이다. 반대쪽에서 본 높이는 순서만 달라지므로 윗면 네 개와 네 방향의 옆면을 더하면 $4+2\\times(${sideFaces})=${painted}$개이다. 쌓기나무는 $${heights.join("+")}=${total}$개이고 ${check}`;
  });
  return {
    parameters: { total, [clue]: height, painted },
    branch: clue,
    content: `가로 두 칸, 세로 두 칸인 판에 똑같은 쌓기나무 $${total}$개를 모두 쌓았어요. 쌓기나무 한 개가 한 칸에 꼭 맞아요. 네 칸에 한 기둥씩 쌓았는데 높이는 모두 달라요. ${hint}\n\n판에 닿거나 다른 쌓기나무와 맞닿은 면을 빼고 나머지 면을 모두 칠했더니 작은 정사각형 $${painted}$개가 칠해졌어요. 네 기둥의 높이로 가능한 경우를 낮은 순서대로 묶어 모두 쓰고, 왜 그 경우만 가능한지 설명하세요.`,
    answer,
    steps: [
      "한 기둥의 높이는 그 칸에 쌓은 개수와 같다. 따라서 전체 개수를 서로 다른 네 높이로 나눈 다음, 놓는 자리에 따라 칠하는 면 수를 비교한다.",
      ...search,
      `윗면은 기둥마다 하나씩 $4$개이므로 옆면은 $${painted}-4=${painted - 4}$개여야 한다. 한 층에 네 개가 꽉 차면 바깥 네 변에 두 면씩 있어 옆면은 $2\\times4=8$개이다. 세 개면 ㄴ자로 붙어 두 곳에서 두 면씩 가려지므로 $4\\times3-2\\times2=8$개이다.`,
      "한 층에 한 개만 있으면 옆면은 $4$개이다. 두 개만 있으면 이웃할 때는 $4\\times2-2=6$개, 대각선에 있을 때는 맞닿은 면이 없어 $4\\times2=8$개이다. 이때만 자리에 따라 한 층에 두 면씩 차이가 난다.",
      "두 번째로 낮은 기둥의 높이까지는 한 층에 세 개 이상이 있다. 그 위부터 세 번째 높이까지는 높은 두 기둥만 남고, 그보다 위는 한 기둥뿐이다. 두 개씩 있는 층에는 매번 같은 두 기둥만 남으므로 두 기둥이 이웃하는지 대각선에 있는지도 층마다 같다.",
      "각 높이 묶음에서 한 층에 세 개 이상, 두 개, 한 개가 있는 층수를 차례로 구한다. 이웃한 경우의 면 수에 두 개씩 놓인 층마다 두 면을 더하면 대각선인 경우의 면 수가 된다.",
      ...trials.map((t) => t.detail),
      "맞는 배치를 앞과 옆에서 보아 면 수를 검산한다. 앞에서 보면 앞뒤 두 기둥 중 높은 쪽까지 보이고, 옆에서 보면 같은 줄의 두 기둥 중 높은 쪽까지 보인다. 한 방향에서 그쪽을 향한 칠한 옆면은 보이는 작은 정사각형 수와 같다.",
      ...confirm,
      `어느 자리에 놓아도 높은 두 기둥은 이웃하거나 대각선에 있다. 모든 높이 묶음에 대해 두 배치를 확인했으므로 가능한 높이는 ${answer}뿐이다.`,
    ],
    methods: [
      {
        full: `${anchor}을 $${start}$층부터 $${limit}$층까지만 조사해도 되는 이유를 제시하고 높이 묶음 $${groups.length}$가지를 빠짐없이 찾았다.`,
        partial: `$${total}$개를 쓰면서 높이 조건을 지키는 묶음을 ${tuples([groups[0]])}처럼 한 가지 이상 만들었다.`,
        alternative: `$${total}$개를 서로 다른 네 높이로 나누되 가장 높은 기둥을 $${total - 6}$층부터 한 층씩 낮춰 가며 나머지 세 기둥을 정하고, 주어진 높이 조건을 적용해 $${groups.length}$가지를 남겼다.`,
        error: `같은 높이 묶음 ${tuples([example.heights])}도 놓는 자리가 바뀔 때마다 새로운 높이 묶음으로 셌다.`,
      },
      {
        full: `윗면 $4$개와 층별 옆면을 나누어 세고, 두 기둥만 남는 층에서 이웃하면 $6$개, 대각선이면 $8$개인 이유를 밝혔다. ${tuples([example.heights])}의 두 배치에서 $${near}$개와 $${diagonal}$개를 구했다.`,
        partial: `${tuples([example.heights])}에서 두 개씩만 놓인 층이 $${two}$개임을 찾았다.`,
        alternative: `모든 쌓기나무의 옆면 $4\\times${total}=${4 * total}$개에서 이웃한 두 기둥마다 낮은 쪽 높이의 두 배만큼 맞닿은 면을 빼고 윗면 $4$개를 더했다.`,
        error: `${tuples([example.heights])}에서 두 기둥이 대각선으로 만나도 면을 맞댄다고 보아 $${diagonal}$개 대신 $${near}$개로 셌다.`,
      },
      {
        full: `각 높이 묶음에서 높은 둘이 이웃하거나 대각선인 두 배치를 모두 따져 $${painted}$개가 되는 ${answer}만 가능함을 보였다.`,
        partial: `${tuples([example.heights])}에서 높은 두 기둥을 ${near === painted ? "이웃하게" : "대각선으로"} 놓아 $${painted}$개가 된다는 것을 보였다.`,
        alternative: `윗면을 뺀 $${painted - 4}$개에서 한 개만 있는 층과 세 개 이상인 층의 옆면 수를 먼저 빼고, 남은 개수가 두 개씩 놓인 층에 맞는지 확인했다.`,
        error: `${tuples([invalid.heights])}도 답에 넣었지만 이웃하면 $${invalid.counts[0]}$개, 대각선이면 $${invalid.counts[1]}$개여서 $${painted}$개가 될 수 없다.`,
      },
    ],
  };
}

// Walk around the board in cyclic order. Start with four top faces and
// every vertical face, then remove both faces at each shared contact.
const solve: ReasoningFamily["solve"] = (content, figure) => {
  const [total, known, span, middle, painted] = readPrompt(
    content,
    /^가로 두 칸, 세로 두 칸인 판에 똑같은 쌓기나무 \$([1-9]\d?)\$개를 모두 쌓았어요\. 쌓기나무 한 개가 한 칸에 꼭 맞아요\. 네 칸에 한 기둥씩 쌓았는데 높이는 모두 달라요\. (?:그중 한 기둥은 \$([1-9]\d?)\$층이에요|가장 높은 기둥과 가장 낮은 기둥은 \$([1-9]\d?)\$층 차이 나요|네 기둥을 높이순으로 세웠을 때 가운데 두 기둥은 \$([1-9]\d?)\$층 차이 나요)\.\n\n판에 닿거나 다른 쌓기나무와 맞닿은 면을 빼고 나머지 면을 모두 칠했더니 작은 정사각형 \$([1-9]\d{0,2})\$개가 칠해졌어요\. 네 기둥의 높이로 가능한 경우를 낮은 순서대로 묶어 모두 쓰고, 왜 그 경우만 가능한지 설명하세요\.$/,
    figure,
  ).map(Number);
  const possible = new Map<string, number[]>();
  for (let a = 1; a < total - 2; a++) {
    for (let b = 1; b < total - a - 1; b++) {
      for (let c = 1; c < total - a - b; c++) {
        const d = total - a - b - c;
        const contacts =
          Math.min(a, b) + Math.min(b, c) + Math.min(c, d) + Math.min(d, a);
        if (4 + 4 * total - 2 * contacts !== painted) continue;
        const h = [a, b, c, d].sort(ascending);
        if (new Set(h).size !== 4) continue;
        if (known && !h.includes(known)) continue;
        if (span && h[3] - h[0] !== span) continue;
        if (middle && h[2] - h[1] !== middle) continue;
        possible.set(h.join(","), h);
      }
    }
  }
  return tuples(requireResults([...possible.values()]).sort(byHeight));
};

const stacks: Record<Clue, readonly Stack[]> = {
  known: [
    [16, 4, 52],
    [17, 2, 52],
    [18, 4, 52],
    [19, 5, 56],
    [19, 7, 56],
    [20, 8, 60],
  ],
  span: [
    [22, 8, 68],
    [23, 9, 72],
    [24, 9, 76],
    [25, 8, 76],
    [25, 9, 80],
    [27, 9, 80],
  ],
  middle: [
    [18, 2, 60],
    [19, 2, 60],
    [20, 2, 60],
    [23, 4, 72],
  ],
};

export const cubeTowers: ReasoningFamily = {
  id: "reasoning-g6-painted-towers",
  grade: "초6",
  section: "2-3-4 쌓은 모양과 쌓기나무의 개수 알아보기 (3)",
  title: "네 기둥에 남은 색",
  difficulty: "심화상",
  insight:
    "높이의 합과 관찰한 높이에서 후보를 만든 뒤, 한 층에 두 개만 남을 때 그 두 기둥의 위치에 따라 겉으로 드러나는 면 수가 달라짐을 이용한다.",
  cases: (["known", "span", "middle"] as const).flatMap((clue) =>
    stacks[clue].map((row) => writeTower(clue, row)),
  ),
  solve,
};
