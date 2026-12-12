import { sino } from "@/lib/elementary/format";
import type { ReasoningCase, ReasoningFamily } from "../types";
import { range, readPrompt, requireResults } from "../upper/shared";
import { printed } from "../g6Depth/print";

const clues = {
  꼭짓점: "칠한 면에 닿지 않는 꼭짓점은",
  모서리: "양쪽이 모두 빈 면인 모서리는",
  합: "칠한 면에 닿지 않는 꼭짓점 수와 양쪽이 모두 빈 면인 모서리 수의 합은",
};
type Colouring = [
  allFaces: boolean,
  painted: number,
  doubleEdges: number,
  clue: keyof typeof clues,
  blank: number,
  paintedRun: boolean,
];
const colourings: Colouring[] = [
  [false, 7, 11, "꼭짓점", 1, true],
  [true, 5, 6, "꼭짓점", 4, true],
  [false, 4, 10, "모서리", 3, true],
  [true, 6, 8, "모서리", 4, true],
  [false, 7, 12, "합", 8, true],
  [true, 6, 8, "합", 2, true],
  [false, 3, 3, "꼭짓점", 4, false],
  [true, 5, 4, "꼭짓점", 4, false],
  [false, 7, 11, "모서리", 7, false],
  [true, 4, 4, "모서리", 8, false],
  [false, 3, 1, "합", 19, false],
  [true, 4, 3, "합", 12, false],
];

function prismName(n: number) {
  const tens = Math.floor(n / 10),
    ones = n % 10;
  const prefix =
    n <= 12
      ? sino(n)
      : `${tens === 1 ? "" : sino(tens)}십${ones ? sino(ones) : ""}`;
  return prefix + "각기둥";
}
const triple = (sides: number, bases: number, limit: number) =>
  `${prismName(sides)}, 칠한 밑면 $${bases}$개, 가장 긴 줄 $${limit}$개`;

function prismCase([
  allFaces,
  painted,
  doubleEdges,
  clue,
  blank,
  paintedRun,
]: Colouring): ReasoningCase {
  const target = paintedRun ? "칠한" : "칠하지 않은";
  const countEdges = clue !== "꼭짓점",
    countCorners = clue !== "모서리";
  const work: string[] = [];
  const results: string[] = [];
  const records: {
    x: number;
    y: number;
    limit: number;
    groups: number;
    caps: number;
    n: number;
    blocks: string;
  }[] = [];
  for (const caps of [0, 1, 2]) {
    const x = allFaces ? painted - caps : painted;
    const horizontal = caps * x;
    const first = `밑면을 $${caps}$개 칠하면 칠한 옆면은 ${allFaces ? `$${painted}-${caps}=${x}$개` : `$${x}$개`}이다. 칠한 밑면과 칠한 옆면이 만나는 모서리는 $${caps}\\times${x}=${horizontal}$개이다.`;
    if (horizontal > doubleEdges) {
      work.push(
        `${first} 이 수만으로도 $${doubleEdges}$개를 넘으므로 불가능하다.`,
      );
      continue;
    }
    const joins = doubleEdges - horizontal;
    const vertical = `칠한 옆면끼리 만나는 모서리는 $${doubleEdges}-${horizontal}=${joins}$개가 되어야 한다.`;
    if (joins >= x) {
      work.push(
        `${first} ${vertical} 칠한 옆면이 모두 한 줄이어도 $${x}-1=${x - 1}$개뿐이므로 불가능하다.`,
      );
      continue;
    }
    const groups = x - joins,
      free = 2 - caps;
    work.push(
      `${first} ${vertical} 따라서 칠한 옆면은 $${x}-${joins}=${groups}$줄이고 칠하지 않은 줄도 $${groups}$줄이다.`,
    );
    if (!free && !countEdges) {
      work.push(
        `두 밑면을 모두 칠하면 모든 꼭짓점이 칠한 면에 닿는다. 남는 꼭짓점이 $0$개이므로 $${blank}$개라는 조건에 맞지 않는다.`,
      );
      continue;
    }
    const minimum = countEdges ? free * groups : 0;
    const increment = (countEdges ? free + 1 : 0) + (countCorners ? free : 0);
    const setup = `칠하지 않은 밑면은 $2-${caps}=${free}$개이다. 칠하지 않은 줄마다 옆면을 한 개씩만 두면 빈 옆면끼리 맞닿지 않으므로 ${countEdges ? `칠하지 않은 면끼리 만나는 모서리는 밑면 쪽 $${groups}\\times${free}=${minimum}$개` : ""}${countEdges && countCorners ? "이고 " : ""}${countCorners ? "칠한 면에 닿지 않는 꼭짓점은 $0$개" : ""}이다.`;
    if (minimum > blank) {
      work.push(
        `${setup} 이때도 이미 $${blank}$개를 넘고 옆면을 더 붙이면 수가 늘어나므로 제외한다.`,
      );
      continue;
    }
    const change = [
      "이제 빈 옆면 한 개를 같은 줄에 덧붙일 때마다 기록이 얼마나 커지는지 센다.",
      countEdges
        ? `빈 면끼리 만나는 모서리는 밑면 쪽 $${free}$개와 옆면 사이 한 개로 $${free}+1=${free + 1}$개 늘어난다.`
        : "",
      countCorners
        ? free
          ? `새로 맞닿은 빈 옆면 두 개가 빈 밑면과 함께 만나는 곳마다 칠한 면에 닿지 않는 꼭짓점이 한 개씩 생기므로 모두 $${free}$개 늘어난다.`
          : "두 밑면을 모두 칠했으므로 칠한 면에 닿지 않는 꼭짓점은 여전히 $0$개이다."
        : "",
      clue === "합"
        ? `따라서 합은 $${free + 1}+${free}=${increment}$개씩 늘어난다.`
        : "",
    ]
      .filter(Boolean)
      .join(" ");
    const gap = blank - minimum;
    const extra = Math.floor(gap / increment);
    const y = groups + extra;
    work.push(`${setup} ${change}`);
    if (gap % increment) {
      work.push(
        `$${blank}-${minimum}=${gap}$개가 더 필요하지만 $${gap}=${increment}\\times${extra}+${gap % increment}$이다. 옆면을 온전히 붙여서는 맞출 수 없다.`,
      );
      continue;
    }
    const n = x + y;
    const fill =
      gap === 0
        ? `이미 기록과 같은 $${blank}$개이고 더 늘릴 수 없으므로 빈 옆면은 줄마다 한 개씩 $${y}$개이다.`
        : `기록보다 모자라는 수는 $${blank}-${minimum}=${gap}$개이므로 $${gap}\\div${increment}=${extra}$개의 옆면을 더 둔다. 빈 옆면은 $${groups}+${extra}=${y}$개이다.`;
    work.push(
      `${fill} 옆면은 $${x}+${y}=${n}$개이다. 한 밑면의 변마다 옆면이 하나씩 있으므로 밑면은 변이 $${n}$개인 다각형이다. 따라서 면이 모두 $${n}+2=${n + 2}$개인 ${prismName(n)}이다.`,
    );
    const total = paintedRun ? x : y;
    const limit = Math.ceil(total / groups);
    const sizes = (count: number) =>
      range(1, groups).map(
        (j) => Math.floor(count / groups) + Number(j <= count % groups),
      );
    const colored = sizes(x),
      plain = sizes(y);
    const blocks = colored.map((s, j) => `$(${s},${plain[j]})$`).join(", ");
    const minimumProof =
      limit === 1
        ? `${target} 옆면이 $${total}$개이므로 가장 긴 줄도 적어도 한 개는 있어야 한다.`
        : `${target} 옆면 $${total}$개를 $${groups}$줄에 넣어야 한다. 한 줄에 $${limit - 1}$개까지만 두면 $${groups}\\times${limit - 1}=${groups * (limit - 1)}$개로 $${total}$개보다 적으므로 가장 긴 줄에 적어도 $${limit}$개가 필요하다.`;
    work.push(
      `${minimumProof} (칠한 옆면 수, 칠하지 않은 옆면 수)를 차례로 ${blocks}로 놓고 끝과 처음을 이으면 두 종류의 줄이 번갈아 나온다. 이때 ${target} 쪽의 가장 긴 줄은 정확히 $${limit}$개이다.`,
    );
    const blankEdges = free * y + y - groups,
      blankCorners = (y - groups) * free;
    const verify = [
      countEdges
        ? `빈 면끼리 만나는 모서리는 $${free}\\times${y}+(${y}-${groups})=${blankEdges}$개`
        : "",
      countCorners
        ? `칠한 면에 닿지 않는 꼭짓점은 $(${y}-${groups})\\times${free}=${blankCorners}$개`
        : "",
    ]
      .filter(Boolean)
      .join("이고 ");
    work.push(
      `실제로 칠한 ${allFaces ? `면은 $${caps}+${x}=${painted}$개` : `옆면은 $${groups > 1 ? colored.join("+") + "=" : ""}${painted}$개`}이고 양쪽을 칠한 모서리는 $${horizontal}+(${x}-${groups})=${doubleEdges}$개이다. ${verify}이다. ${clue === "합" ? `합도 $${blankCorners}+${blankEdges}=${blank}$개로 맞는다.` : "기록과 일치한다."}`,
    );
    results.push(triple(n, caps, limit));
    records.push({ x, y, limit, groups, caps, n, blocks });
  }
  const answer = results.join(" 또는 ");
  const example =
    records.find((r) => r.groups > 1) ?? requireResults(records)[0];
  return printed({
    parameters: { allFaces, painted, doubleEdges, clue, blank, paintedRun },
    branch: {
      꼭짓점: "꼭짓점으로 빈 줄 복원",
      모서리: "모서리로 빈 줄 복원",
      합: "모서리와 꼭짓점을 함께 세기",
    }[clue],
    content: `한 각기둥의 면 중 몇 개를 골라 면 전체에 색을 칠했다. 칠하지 않은 면을 빈 면이라 한다. ${allFaces ? "밑면과 옆면을 합해 칠한 면" : "칠한 옆면"}은 $${painted}$개이고, 양쪽 면을 모두 칠한 모서리는 $${doubleEdges}$개이다. ${clues[clue]} $${blank}$개이다.\n\n옆면을 한 바퀴 둘러볼 때 ${target} 옆면끼리 잇달아 있는 것을 한 줄로 센다. 혼자 있는 면도 한 줄이다. 가능한 각기둥의 이름과 칠한 밑면 수를 짝지어 모두 구하시오. 각 경우에 가장 긴 줄의 옆면 수를 최소 몇 개로 할 수 있는지 구하고, 실제 배열과 그보다 줄일 수 없는 이유를 설명하시오.`,
    answer,
    steps: [
      `두 밑면을 다 칠해도 ${allFaces ? `칠한 면 $${painted}$개 중 적어도 $${painted}-2=${painted - 2}$개는 옆면이다` : `칠한 옆면은 $${painted}$개이다`}. 모든 옆면을 칠하면 칠하지 않은 두 면이 만나는 곳도, 칠한 면에 닿지 않는 꼭짓점도 없다. 기록이 $${blank}$개이므로 칠하지 않은 옆면도 있다.`,
      `옆면을 둘러보면 칠한 줄과 칠하지 않은 줄이 번갈아 나오므로 두 종류의 줄 수는 같다. 한 줄에서 옆면끼리 만나는 모서리 수는 줄의 옆면 수보다 한 개 적다. 따라서 칠한 옆면 수에서 칠한 옆면끼리 만나는 모서리 수를 빼면 줄 수를 알 수 있다.`,
      `한 밑면은 모든 옆면과 모서리 하나씩을 공유한다. 양쪽 면을 모두 칠한 모서리 $${doubleEdges}$개 중 밑면과 옆면 사이의 것을 먼저 빼기 위해 칠한 밑면 수에 따라 경우를 나눈다.`,
      ...work,
      `칠한 밑면은 $0$개, $1$개, $2$개뿐이고 각 경우에 줄 수와 옆면 수를 확인했다. 따라서 답은 ${answer}이다.`,
    ],
    methods: [
      {
        full: `칠한 밑면 수에 따라 $${doubleEdges}$개에서 밑면 쪽을 빼고, 밑면을 $${example.caps}$개 칠하면 두 종류의 줄이 각각 $${example.groups}$줄인 이유를 설명한다.`,
        partial: `칠한 옆면 $${example.x}$개와 밑면 $${example.caps}$개가 만나는 모서리 수를 구한다.`,
        alternative: `밑면을 $${example.caps}$개 칠했을 때 칠한 옆면 $${example.x}$개 중 다음 옆면이 비어 있는 $${example.groups}$곳을 세어 칠한 줄의 끝을 찾는다.`,
        error: `$${doubleEdges}$개를 모두 옆면끼리 만나는 모서리로 정하고 밑면도 칠했을 가능성을 조사하지 않는다.`,
      },
      {
        full: `줄마다 한 개를 놓고 칠하지 않은 옆면을 더할 때마다 기록이 변하는 양을 세어 $${blank}$개에 맞는 모든 옆면 수를 구한다.`,
        partial: `밑면을 $${example.caps}$개 칠할 때 칠하지 않은 옆면이 적어도 $${example.groups}$개임을 판단한다.`,
        alternative: `칠하지 않은 옆면을 $${example.groups}$개부터 한 개씩 늘려 $${example.y}$개일 때 기록과 맞고 그 뒤로는 커짐을 확인하는 방법을 밑면 수마다 적용한다.`,
        error: `빈 옆면 $${example.y}$개가 모두 다음 빈 옆면과 맞닿는다고 보아 줄이 끊어지는 곳을 빼지 않는다.`,
      },
      {
        full: `가능한 모형별로 ${target} 옆면 수와 줄 수에서 가장 긴 줄을 더 줄일 수 없음을 보이고 실제로 ${example.blocks}처럼 놓아 주어진 기록을 확인한다.`,
        partial: `${prismName(example.n)}에서 가장 긴 줄을 $${example.limit}$개로 만드는 예만 제시한다.`,
        alternative: `${prismName(example.n)}에서 ${target} 줄의 길이가 두 개 이상 차이 날 때 긴 줄에서 짧은 줄로 한 개씩 옮겨 길이를 고르게 해도 두 종류의 줄 수가 그대로임을 보인다.`,
        error: `${prismName(example.n)}의 옆면을 한 바퀴 이었을 때 처음과 끝에서 이어지는 ${target} 부분을 서로 다른 줄로 센다.`,
      },
    ],
  });
}

type Prefix = {
  last: boolean;
  used: number;
  edges: number;
  observed: number;
  run: number;
  longest: number;
};

export const prisms: ReasoningFamily = {
  id: "reasoning-g6-bridge-prism-colours",
  grade: "초6",
  difficulty: "심화상",
  section: "1-2-2 각기둥의 이름과 구성 요소",
  title: "색칠한 각기둥을 둘러싼 옆면의 줄",
  insight:
    "칠한 밑면 수에 따라 모서리와 꼭짓점을 세고, 둘레에서 같은 색이 이어지는 줄을 복원한 뒤 가장 긴 줄을 줄일 수 있는 한계를 보여야 한다.",
  cases: colourings.map(prismCase),
  solve(content, figure) {
    const [scope, num, edges, record, value, paint] = readPrompt(
      content,
      /^한 각기둥의 면 중 몇 개를 골라 면 전체에 색을 칠했다\. 칠하지 않은 면을 빈 면이라 한다\. (밑면과 옆면을 합해 칠한 면|칠한 옆면)은 \$([3-9])\$개이고, 양쪽 면을 모두 칠한 모서리는 \$([1-9]\d?)\$개이다\. (칠한 면에 닿지 않는 꼭짓점은|양쪽이 모두 빈 면인 모서리는|칠한 면에 닿지 않는 꼭짓점 수와 양쪽이 모두 빈 면인 모서리 수의 합은) \$([1-9]|[12]\d)\$개이다\.\n\n옆면을 한 바퀴 둘러볼 때 (칠한|칠하지 않은) 옆면끼리 잇달아 있는 것을 한 줄로 센다\. 혼자 있는 면도 한 줄이다\. 가능한 각기둥의 이름과 칠한 밑면 수를 짝지어 모두 구하시오\. 각 경우에 가장 긴 줄의 옆면 수를 최소 몇 개로 할 수 있는지 구하고, 실제 배열과 그보다 줄일 수 없는 이유를 설명하시오\.$/,
      figure,
    );
    const target = paint === "칠한";
    const countSides = !record.endsWith("꼭짓점은"),
      countCorners = !record.endsWith("모서리는");
    const solutions: string[] = [];
    for (let caps = 0; caps <= 2; caps++) {
      const required = +num - (scope.startsWith("밑면") ? caps : 0);
      if (!countSides && caps === 2) continue;
      // Start the ring exactly where a run of the requested colour starts.
      // Appending one face visits its two horizontal edges, the preceding
      // vertical edge, and the two vertices on that edge, each exactly once.
      let current: Prefix[] = [
        { last: !target, used: 0, edges: 0, observed: 0, run: 0, longest: 0 },
      ];
      // Each blank side either follows a painted side or contributes
      // at least one blank edge or vertex to the printed measurement.
      for (
        let sides = 1;
        sides <= 2 * required + +value && current.length;
        sides++
      ) {
        const states = new Map<string, Prefix>();
        let best = Infinity;
        for (const prev of current)
          for (const next of [false, true]) {
            if (sides === 1 && next !== target) continue;
            const used = prev.used + Number(next);
            const joined = prev.edges + (next ? caps + Number(prev.last) : 0);
            const blankPair = !prev.last && !next;
            const seen =
              prev.observed +
              (countSides && !next ? 2 - caps + Number(blankPair) : 0) +
              (countCorners && blankPair ? 2 - caps : 0);
            if (used > required || joined > +edges || seen > +value) continue;
            const run = next === target ? prev.run + 1 : 0;
            const longest = Math.max(prev.longest, run);
            if (
              sides >= 3 &&
              next !== target &&
              used === required &&
              joined === +edges &&
              seen === +value
            )
              best = Math.min(best, longest);
            const key = [next, used, joined, seen, run].join(",");
            if ((states.get(key)?.longest ?? Infinity) > longest)
              states.set(key, {
                last: next,
                used,
                edges: joined,
                observed: seen,
                run,
                longest,
              });
          }
        if (Number.isFinite(best)) solutions.push(triple(sides, caps, best));
        current = [...states.values()];
      }
    }
    return requireResults(solutions).join(" 또는 ");
  },
};
