import { printed } from "../g6Depth/print";
import { range, readPrompt, requireResults } from "../space/shared";
import type { ReasoningCase, ReasoningFamily } from "../types";

type Recordings = [
  front: number,
  back: number,
  visible: number,
  removed: number,
];
const observations: Recordings[] = [
  [2, 5, 6, 1],
  [6, 4, 5, 2],
  [3, 4, 6, 3],
  [5, 2, 7, 3],
  [5, 1, 5, 1],
  [2, 6, 3, 2],
  [7, 4, 4, 2],
  [3, 5, 5, 3],
  [4, 6, 2, 2],
  [6, 2, 3, 4],
  [3, 7, 2, 4],
  [5, 3, 4, 5],
];

const outcome = (side: string, initial: number, both: number, later: number) =>
  `${side}에서 먼저 보면 처음 높이 $${initial}$층, 두 번 모두 $${both}$개, 나중에만 $${later}$개`;

function secondLookCase([
  front,
  back,
  visible,
  removed,
]: Recordings): ReasoningCase {
  const directions = [
    { start: "앞", end: "뒤", near: front, far: back },
    { start: "뒤", end: "앞", near: back, far: front },
  ];
  const attempts = directions.map(({ start, end, near, far }) => {
    const top = near + visible,
      left = top - removed;
    const both = Math.max(0, left - Math.max(near, far));
    const later = Math.max(0, Math.min(near, left) - far);
    const brief = outcome(start, top, both, later);
    const check = `${start}쪽에서 처음 보이는 수는 $${top}-${near}=${visible}$개이다. 위에서 $${removed}$개를 빼면 $${top}-${removed}=${left}$층까지 남는다.`;
    const after =
      left <= far
        ? `${end}쪽의 흰 기둥이 $${far}$층이어서 남은 빨간색은 모두 가려진다. 따라서 두 번 다 보인 것도, 나중에만 보인 것도 $0$개이다.`
        : `${end}쪽에서는 $${far}+1=${far + 1}$층부터 $${left}$층까지 $${left}-${far}=${left - far}$개가 보인다. ` +
          (far > near
            ? `이 층들은 모두 처음에 보인 $${near + 1}$층부터 $${top}$층 사이에 있다. 두 번 다 보인 것은 $${both}$개이고 새로 보인 것은 $0$개이다.`
            : left <= near
              ? `이들은 모두 처음에 흰색에 가렸던 $${near}$층 이하에 있다. 두 번 다 보인 것은 $0$개이고 새로 보인 것은 $${later}$개이다.`
              : `처음에도 보인 것은 $${near}$층보다 높은 $${left}-${near}=${both}$개이고, 나중에만 보인 것은 $${far}$층을 넘고 $${near}$층을 넘지 않는 $${near}-${far}=${later}$개이다. 합도 $${both}+${later}=${left - far}$개로 맞는다.`);
    return {
      brief,
      work: [
        `${start}쪽에서 먼저 보면 빨간색은 $${near}+1=${near + 1}$층부터 보인다. 빨간 기둥은 처음에 $${near}+${visible}=${top}$층이어야 한다. ${check}`,
        after,
      ],
    };
  });
  const answer = attempts.map(({ brief }) => brief).join(" / ");
  const low = Math.min(front, back),
    high = Math.max(front, back);
  const branch =
    removed >= visible
      ? "처음 보인 부분을 모두 걷어 냄"
      : low + visible - removed <= high
        ? "낮은 쪽에서 시작하면 두 번째에 모두 가려짐"
        : "어느 쪽에서 시작해도 두 번 보인 층이 남음";
  return printed({
    parameters: { front, back, visible, removed },
    branch,
    content: `앞뒤로 늘어선 세 칸에 쌓기나무를 빈틈없이 한 기둥씩 쌓았다. 앞은 흰색 $${front}$층, 뒤는 흰색 $${back}$층이고 가운데는 모두 빨간색이다. 앞이나 뒤에서 수평으로 보니 빨간색이 $${visible}$개 보였다. 빨간 기둥의 맨 위부터 $${removed}$개를 빼고 반대쪽에서 수평으로 보았다.\n\n처음 본 쪽에 따라 빨간 기둥의 처음 높이와 두 번 모두 보인 빨간 쌓기나무 수, 나중에만 보인 빨간 쌓기나무 수를 각각 구하고 까닭을 설명하시오.`,
    answer,
    steps: [
      "수평으로 보면 같은 층에서 가장 가까운 쌓기나무 하나만 보인다. 빨간색은 가까운 흰 기둥보다 높은 층에서만 보이고, 더 먼 흰 기둥이 빨간색을 가릴 수는 없다.",
      `처음에 빨간색이 $${visible}$개 보였으므로 가까운 흰 기둥의 높이에 $${visible}$층을 더하면 빨간 기둥의 처음 높이가 된다. 위에서 빼도 남은 쌓기나무의 층은 바뀌지 않으므로 두 번의 기록을 층별로 비교할 수 있다.`,
      ...attempts.flatMap(({ work }) => work),
      `처음에 볼 수 있는 쪽은 앞과 뒤뿐이고 각각 빨간 기둥의 높이가 하나로 정해진다. 따라서 답은 ${answer}이다.`,
    ],
    methods: [
      {
        full: `가까운 흰 기둥에 가려지는 부분을 포함해 앞에서 시작하면 $${front + visible}$층, 뒤에서 시작하면 $${back + visible}$층이 됨을 밝힌다.`,
        partial: `앞에서 볼 때 빨간색이 처음 드러나는 곳이 $${front + 1}$층임을 찾는다.`,
        alternative: `맨 아래에 흰색 $${back}$칸을 그리고 그 위에 빨간색 $${visible}$칸을 그린 뒤, 가려진 빨간색까지 채워 뒤에서 본 경우를 복원한다. 앞에서도 흰색 $${front}$칸부터 같은 방식으로 그린다.`,
        error: `먼 쪽 흰 기둥도 빨간색을 가린다고 생각해 항상 $${high + visible}$층으로 정한다.`,
      },
      {
        full: `빨간색이 각각 $${front + visible - removed}$층, $${back + visible - removed}$층까지 남을 때 반대쪽의 $${back}$층, $${front}$층과 비교한다.`,
        partial: `뒤에서 시작했을 때 남은 빨간 기둥의 높이 $${back + visible - removed}$층을 구한다.`,
        alternative: `처음 높이마다 위의 $${removed}$칸에 빗금을 긋고 두 번째에 가까운 흰 기둥의 높이까지 가림판을 댄다.`,
        error: `위에서 $${removed}$개를 빼고도 처음 보인 $${visible}$개만 살펴 반대쪽에서 새로 보일 수 있는 층을 무시한다.`,
      },
      {
        full: `처음에 $${low}$층까지 가린 경우와 $${high}$층까지 가린 경우를 나누어 같은 층에 남은 빨간색과 새로 드러난 빨간색을 구별한다.`,
        partial: `앞에서 먼저 본 경우 나중에만 보일 수 있는 것은 처음 $${front}$층까지 가렸던 부분뿐임을 밝히고 처음의 $${visible}$개와 구별한다.`,
        alternative: `각 빨간 쌓기나무에 층수를 쓰고 두 관찰에서 보인 층수 목록을 만들어 두 목록에 있는 수와 나중 목록에만 있는 수를 따로 센다. 처음 목록에는 각각 $${visible}$개가 있다.`,
        error: `두 번째에 보인 것을 모두 처음에도 보인 것으로 간주해 $${low + 1}$층에서 새로 드러난 빨간색을 놓친다.`,
      },
    ],
  });
}

export const secondLook: ReasoningFamily = {
  id: "reasoning-g6-spatial-second-look",
  grade: "초6",
  section: "2-3-1 어느 방향에서 보았는지 알아보기",
  title: "두 번 관찰한 빨간 기둥",
  difficulty: "심화중",
  insight:
    "처음 보는 쪽에 따라 가려진 높이를 복원한 뒤, 반대쪽에서 보이는 쌓기나무를 처음의 층과 대조해야 한다.",
  cases: observations.map(secondLookCase),
  solve(content, figure) {
    const [f, b, v, k] = readPrompt(
      content,
      /^앞뒤로 늘어선 세 칸에 쌓기나무를 빈틈없이 한 기둥씩 쌓았다\. 앞은 흰색 \$([1-9]\d?)\$층, 뒤는 흰색 \$([1-9]\d?)\$층이고 가운데는 모두 빨간색이다\. 앞이나 뒤에서 수평으로 보니 빨간색이 \$([1-9]\d?)\$개 보였다\. 빨간 기둥의 맨 위부터 \$([1-9]\d?)\$개를 빼고 반대쪽에서 수평으로 보았다\.\n\n처음 본 쪽에 따라 빨간 기둥의 처음 높이와 두 번 모두 보인 빨간 쌓기나무 수, 나중에만 보인 빨간 쌓기나무 수를 각각 구하고 까닭을 설명하시오\.$/,
      figure,
    );
    const seen = (height: number, reverse: boolean) => {
      const columns = [+f, height, +b];
      const order = reverse ? [2, 1, 0] : [0, 1, 2];
      return range(1, height).filter(
        (layer) => order.find((i) => columns[i] >= layer) === 1,
      );
    };
    const findings: string[] = [];
    for (const reverse of [false, true]) {
      // Above the taller screen each extra layer would increase the first reading.
      for (let h = +k; h <= Math.max(+f, +b) + +v; h++) {
        const once = seen(h, reverse);
        if (once.length !== +v) continue;
        const twice = seen(h - +k, !reverse);
        findings.push(
          outcome(
            reverse ? "뒤" : "앞",
            h,
            twice.filter((i) => once.includes(i)).length,
            twice.filter((i) => !once.includes(i)).length,
          ),
        );
      }
    }
    return requireResults(findings).join(" / ");
  },
};
