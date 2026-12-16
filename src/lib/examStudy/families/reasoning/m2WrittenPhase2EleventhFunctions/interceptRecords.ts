import { list, mark, interceptSection } from "../m2Functions/common";
import { read } from "../m2Bridge/common";
import type { ReasoningCase, ReasoningFamily } from "../types";

const labels = ["가", "나", "다"];
const coefficients = [1, -1, 2];
const intro =
  "가, 나, 다 세 일차함수의 식은 차례로 $y=x+a$, $y=-x+b$, $y=2x+c$이다";
const end =
  "각 목록의 수는 한 번씩만 쓴다. 각 그래프에서 $x$절편을 먼저, $y$절편을 나중에 적어 순서쌍을 만든다. 가, 나, 다 순서로 적을 때 가능한 배치를 모두 구하고 그 이유를 설명하시오";
const packs = [
  [
    [-5, -4, -2],
    [-4, 4, 5],
  ],
  [
    [-5, -4, -2],
    [-2, 4, 10],
  ],
  [
    [-5, -4, 2],
    [-5, -4, 4],
  ],
  [
    [-5, -4, 2],
    [-4, -2, 10],
  ],
  [
    [-5, -4, 4],
    [-8, -4, 5],
  ],
  [
    [-5, -4, 4],
    [4, 5, 8],
  ],
  [
    [-5, -4, 4],
    [-8, -5, 4],
  ],
  [
    [-5, -4, 4],
    [-5, -4, 8],
  ],
  [
    [-4, -2, 2],
    [-4, -2, 4],
  ],
  [
    [-2, -1, 1],
    [-2, -1, 2],
  ],
  [
    [-2, 2, 4],
    [-4, 2, 4],
  ],
  [
    [-1, 1, 2],
    [-2, 1, 2],
  ],
] as const;

type Pair = readonly [number, number];
const showPair = ([x, y]: Pair) => `$(${x},${y})$`;
const showSet = (pairs: Pair[]) => pairs.map(showPair).join(", ");

function recordAnswer(rows: Pair[][]) {
  if (!rows.length) throw Error("가능한 절편 배치가 없습니다.");
  return rows
    .sort((a, b) => a[0][0] - b[0][0] || a[1][0] - b[1][0])
    .map((row) =>
      row.map((pair, i) => `${labels[i]} ${showPair(pair)}`).join(", "),
    )
    .join(" 또는 ");
}

function makeCase([xs, ys]: (typeof packs)[number]): ReasoningCase {
  const givenY: readonly number[] = ys;
  const options = coefficients.map((a) =>
    xs.flatMap((x): Pair[] => (givenY.includes(-a * x) ? [[x, -a * x]] : [])),
  );
  const paired = options
    .map((pairs, i) => `${labels[i]}는 ${showSet(pairs)}`)
    .join(", ");
  const results: Pair[][] = [];
  const checks = options[0].map((first) => {
    const secondOptions = options[1].filter(
      (pair) => first[0] !== pair[0] && first[1] !== pair[1],
    );
    const completed: Pair[][] = [];
    for (const second of secondOptions) {
      const last = options[2].find(
        ([x, y]) =>
          x !== first[0] &&
          x !== second[0] &&
          y !== first[1] &&
          y !== second[1],
      );
      if (last) completed.push([first, second, last]);
    }
    results.push(...completed);
    return completed.length
      ? `가에 ${showPair(first)}를 쓰면 남은 수로 나, 다를 완성한 배치는 ${recordAnswer(completed)}이다.`
      : `가에 ${showPair(first)}를 쓰면 나와 다에 두 목록의 남은 수를 겹치지 않게 배정할 수 없다.`;
  });
  const answer = recordAnswer(results);
  return {
    parameters: { xs: [...xs], ys: [...ys] },
    branch: results.length === 1 ? "한 배치" : "두 배치",
    content: `${intro}. $x$절편의 목록은 ${list(xs)}이다. $y$절편의 목록은 ${list(ys)}이다. ${end}.`,
    answer,
    steps: [
      "한 그래프의 $x$절편을 $p$, $y$절편을 $q$라 하면 $x=0$일 때의 함숫값이 $q$이다. 따라서 각 식의 상수항은 그 그래프의 $q$이다.",
      "각 식에서 $x=p$일 때 $y=0$이다. 그래서 가에서는 $p+q=0$, 나에서는 $-p+q=0$, 다에서는 $2p+q=0$이다.",
      `각 $x$절편을 넣어 $q$를 구하고 $y$절편 목록에 있는 수만 남기면 ${paired}이다.`,
      ...checks,
      `가에 들어갈 짝을 모두 살폈고, 나에 맞는 짝을 쓰면 다에는 남은 두 수만 들어갈 수 있다. 따라서 가능한 배치는 ${answer}이다.`,
    ],
    methods: [
      mark(
        `$p+q=0$, $-p+q=0$, $2p+q=0$을 이용해 ${paired}를 얻었다.`,
        "세 그래프 중 하나에서 두 절편의 관계를 바르게 구했다.",
        "각 식에 두 후보 좌표를 차례로 대입하여 두 축 위에 놓이는 점의 짝만 남겼다.",
        "그래프의 상수항을 $x$절편으로 판단했다.",
      ),
      mark(
        `${checks.join(" ")} 가능한 배치는 ${answer}이다.`,
        "새로 선택한 짝이 이미 사용한 절편과 겹치는지 한 경우에서 바르게 확인했다.",
        "먼저 다에 넣을 짝을 정하고 나머지 두 $x$절편의 두 배정에서 $y$절편 목록을 확인했다.",
        "서로 다른 두 그래프에 목록의 같은 수를 두 번 배정했다.",
      ),
    ],
  };
}

function records(content: string, figure?: Record<string, unknown>) {
  const [, [rawX], [rawY]] = read(
    content,
    figure,
    intro,
    /\$x\$절편의 목록은 (\$-?\d+\$(?:, \$-?\d+\$){2})이다/,
    /\$y\$절편의 목록은 (\$-?\d+\$(?:, \$-?\d+\$){2})이다/,
    ...end.split(". "),
  );
  const numbers = (s: string) =>
    [...s.matchAll(/-?\d+/g)].map(([n]) => Number(n));
  const xs = numbers(rawX);
  const ys = numbers(rawY);
  if (new Set(xs).size !== 3 || new Set(ys).size !== 3)
    throw Error("각 목록에는 서로 다른 수가 있어야 합니다.");
  const results: Pair[][] = [];
  // Try all assignments of the three printed x-intercepts independently.
  for (const a of xs)
    for (const b of xs) {
      if (a === b) continue;
      const c = xs.find((x) => x !== a && x !== b)!;
      const pairs: Pair[] = [
        [a, -a],
        [b, b],
        [c, -2 * c],
      ];
      const chosen = pairs.map(([, y]) => y);
      if (ys.every((y) => chosen.includes(y))) results.push(pairs);
    }
  return { xs, ys, results };
}

export const assignInterceptRecords: ReasoningFamily = {
  id: "reasoning-m2-phase2-assign-intercept-records",
  grade: "중2",
  section: interceptSection,
  difficulty: "심화하",
  directSelectionOnly: true,
  prerequisites: ["m2-04-01-c4"],
  title: "세 그래프에 두 절편 목록의 수를 한 번씩 짝짓기",
  insight:
    "각 식에서 두 절편이 만족하는 관계로 가능한 짝을 찾고, 한 그래프가 쓴 수를 다른 그래프에 쓰지 않는 조건을 함께 적용한다.",
  cases: packs.map(makeCase),
  solve(content, figure) {
    return recordAnswer(records(content, figure).results);
  },
  methodEvidence(content, figure) {
    const { xs, ys, results } = records(content, figure);
    return [
      coefficients.map((a, i) => {
        const possible = ys.flatMap((y): Pair[] =>
          xs.includes(-y / a) ? [[-y / a, y]] : [],
        );
        possible.sort(([x], [z]) => x - z);
        return `${labels[i]}는 ${showSet(possible)}`;
      }),
      [recordAnswer(results)],
    ];
  },
};
