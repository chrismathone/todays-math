import { check, mark, read } from "../g4Medium/common";
import type { ReasoningCase, ReasoningFamily } from "../types";

type Bars = readonly [number, number, number];
const rules = {
  aboveA: "다의 막대는 가보다 길다",
  belowB: "다의 막대는 나보다 짧다",
  noLessA: "다의 막대는 가보다 짧지 않다",
  noMoreB: "다의 막대는 나보다 길지 않다",
  longest: "다의 막대만 가장 길다",
  shortest: "다의 막대만 가장 짧다",
  middle: "다의 막대는 한 막대보다 길고 나머지 막대보다 짧다",
  nearA: "다와 가의 판매량 차이는 다와 나의 판매량 차이보다 작다",
  atTop: "다보다 긴 막대는 없다",
  atBottom: "다보다 짧은 막대는 없다",
  span: "가와 다의 판매량 차이는 가와 나의 판매량 차이보다 크지 않다",
  outside: "다의 막대는 가와 나보다 모두 길거나 모두 짧다",
} as const;
type Clue = keyof typeof rules;
type Sales = readonly [sat: Bars, sun: Bars, gap: number, rule: Clue];
const sales: readonly Sales[] = [
  [[13, 15, 17], [10, 12, 16], 4, "aboveA"],
  [[11, 15, 7], [13, 15, 21], 2, "belowB"],
  [[11, 5, 7], [10, 14, 18], 2, "noLessA"],
  [[10, 12, 8], [6, 12, 16], 8, "noMoreB"],
  [[13, 18, 20], [7, 9, 13], 1, "longest"],
  [[21, 12, 6], [9, 15, 21], 3, "shortest"],
  [[9, 8, 14], [11, 13, 19], 7, "middle"],
  [[11, 12, 16], [10, 13, 16], 2, "nearA"],
  [[6, 12, 10], [7, 11, 15], 2, "atTop"],
  [[21, 15, 16], [8, 13, 15], 1, "atBottom"],
  [[12, 13, 8], [10, 12, 17], 6, "span"],
  [[9, 12, 8], [5, 7, 9], 1, "outside"],
];

function keeps(rule: Clue, a: number, b: number, c: number) {
  const lo = Math.min(a, b),
    hi = Math.max(a, b);
  switch (rule) {
    case "aboveA":
      return c > a;
    case "belowB":
      return c < b;
    case "noLessA":
      return c >= a;
    case "noMoreB":
      return c <= b;
    case "longest":
      return c > hi;
    case "shortest":
      return c < lo;
    case "middle":
      return c > lo && c < hi;
    case "nearA":
      return Math.abs(c - a) < Math.abs(c - b);
    case "atTop":
      return c >= hi;
    case "atBottom":
      return c <= lo;
    case "span":
      return Math.abs(c - a) <= hi - lo;
    case "outside":
      return c < lo || c > hi;
  }
}

const difference = (x: number, y: number) =>
  `$${Math.max(x, y)}-${Math.min(x, y)}=${Math.abs(x - y)}$개`;
const tuple = (a: number, b: number, c: number) => `$(${a}, ${b}, ${c})$`;
const list = (ns: Bars) => ns.map((v) => `$${v}$개`).join(", ");

function market([sat, sun, gap, rule]: Sales): ReasoningCase {
  const [a, b, c] = sat;
  const first = a > b ? "가" : "나",
    second = a > b ? "나" : "가";
  const lead = Math.abs(a - b);
  const reverse = lead + gap,
    keep = Math.abs(lead - gap);
  const high = lead > gap ? second : first;
  const pairs = [
    [sun[0], sun[1]],
    [sun[0], sun[2]],
    [sun[1], sun[2]],
  ];
  const notes = pairs.map(([sm, lg]) => {
    const delta = lg - sm;
    const label = delta === keep ? high : delta === reverse ? second : null;
    return `$${sm}$개와 $${lg}$개의 차는 ${difference(sm, lg)}이므로 ${label ? `${label}에 $${lg}$개를 놓는다` : "제외한다"}.`;
  });
  const trials = pairs
    .flatMap(([sm, lg]) => {
      const delta = lg - sm;
      if (delta !== keep && delta !== reverse) return [];
      const winner = delta === keep ? high : second;
      const x = winner === "가" ? lg : sm,
        y = winner === "나" ? lg : sm,
        z = sun.find((v) => v !== x && v !== y)!;
      const u = a + x,
        v = b + y,
        w = c + z;
      const yes = keeps(rule, u, v, w);
      const describe = (n: number) =>
        w === n ? "길이가 같고" : w > n ? "길고" : "짧고";
      const firstGap = Math.abs(w - u),
        secondGap = rule === "nearA" ? Math.abs(w - v) : gap;
      const sign =
        firstGap === secondGap ? "=" : firstGap < secondGap ? "<" : ">";
      const compare =
        rule === "nearA" || rule === "span"
          ? `다와 가의 차는 ${difference(w, u)}이고 ${rule === "nearA" ? `다와 나의 차는 ${difference(w, v)}` : `가와 나의 차는 $${gap}$개`}이다. 두 차를 비교하면 $${firstGap}${sign}${secondGap}$이다.`
          : `다의 막대는 가와 비교하면 ${describe(u)}, 나와 비교하면 ${w === v ? "길이가 같다" : w > v ? "더 길다" : "더 짧다"}.`;
      check(Math.abs(u - v) === gap);
      return [
        {
          x,
          y,
          z,
          yes,
          flips: delta === reverse,
          summary: tuple(x, y, z),
          proof: `가와 나의 일요일 판매량이 각각 $${x}$개, $${y}$개이면 다의 판매량은 남은 $${z}$개이다. 이틀 판매량은 가, 나, 다 순서로 $${a}+${x}=${u}$개, $${b}+${y}=${v}$개, $${c}+${z}=${w}$개이다. 가와 나의 차는 ${difference(u, v)}이다. ${compare} 따라서 이 경우는 ${yes ? "두 조건에 맞는다" : "다의 조건에 맞지 않는다"}.`,
        },
      ];
    })
    .sort((p, q) => p.x - q.x || p.y - q.y);
  const selected = trials.filter((row) => row.yes);
  const rejected = trials.find((row) => !row.yes);
  check(rejected && selected.length);
  const answer = selected.map((row) => row.summary).join(", ");
  return {
    parameters: { sat, sun, gap, rule: rules[rule] },
    branch: selected.every((o) => o.flips)
      ? "이틀 합계에서 역전"
      : selected.some((o) => o.flips)
        ? "두 순서가 모두 가능"
        : "먼저 앞선 쪽이 끝까지 앞섬",
    content: `가, 나, 다 세 가게의 빵 판매량을 날마다 막대그래프로 그렸다. 토요일에 가, 나, 다의 막대 끝 눈금은 차례로 ${list(sat)}이다. 일요일은 짧은 막대부터 ${list(sun)}인데 가게 이름이 지워졌다.\n\n이틀을 합친 막대그래프에서 가와 나의 판매량은 $${gap}$개 차이가 나고, ${rules[rule]}. 일요일 판매량을 가, 나, 다 순서로 묶어 가능한 경우를 모두 구하고, 빠짐없이 찾은 이유를 설명하시오.`,
    answer,
    steps: [
      `막대 끝의 눈금이 클수록 판매량이 많다. 두 가게의 이틀 판매량 차가 $${gap}$개라는 말만으로는 가와 나 중 어느 쪽이 더 많이 팔았는지 알 수 없다. 토요일에는 ${first} 쪽이 ${difference(a, b)}만큼 앞서므로 이 차가 일요일에 어떻게 바뀌는지 살핀다.`,
      lead === gap
        ? `이틀을 합쳐도 ${first} 쪽이 $${gap}$개 앞서려면 일요일에는 두 가게의 판매량이 같아야 한다. 그런데 일요일의 ${list(sun)}는 모두 다르므로 불가능하다.`
        : `이틀을 합쳐도 ${first} 쪽이 앞서면 처음의 차가 $${lead}$개에서 $${gap}$개로 ${lead > gap ? "줄어든다" : "늘어난다"}. 따라서 일요일에는 ${high} 쪽이 ${difference(lead, gap)}만큼 더 팔아야 한다.`,
      `반대로 이틀을 합쳐 ${second} 쪽이 앞서려면 일요일에 먼저 $${lead}$개 차이를 따라잡고 $${gap}$개 더 팔아야 한다. 그러므로 일요일에는 ${second} 쪽이 $${lead}+${gap}=${reverse}$개 더 팔아야 한다.`,
      `일요일의 세 막대 중 가와 나에 놓을 두 막대를 고르는 방법은 다음 세 가지뿐이다. ${notes.join(" ")}`,
      "일요일의 두 막대를 정하면 남은 막대는 다의 것이다. 세 가게의 이틀 판매량을 구해 막대의 길이를 비교한다.",
      ...trials.map((t) => t.proof),
      `각 경우에 일요일 막대를 한 번씩만 썼고, 두 조건을 모두 만족하는 판매량은 가, 나, 다 순서로 ${answer}이다.`,
    ],
    methods: [
      mark(
        `토요일의 차 $${lead}$개에서 같은 쪽이 앞설 때와 뒤집힐 때의 일요일 차 $${keep}$개와 $${reverse}$개를 방향까지 가려낸다.`,
        `토요일 ${first} 쪽이 $${lead}$개 더 팔았음을 구하고 한 가지 방향만 확인한다.`,
        `토요일의 $${a}$개와 $${b}$개짜리 두 막대에 같은 눈금으로 그린 일요일 막대를 하나씩 이어 붙여 어느 쪽 끝이 $${gap}$개만큼 더 높은지 살핀다.`,
        `순서가 바뀌어도 토요일의 차와 이틀의 차 중 큰 쪽에서 작은 쪽을 빼기만 하여 $${reverse}$개 차이를 살피지 않는다.`,
      ),
      mark(
        `세 쌍의 차를 모두 확인해 일요일의 가와 나를 정하고, 남은 막대를 다에 배정해 $${trials.length}$가지 후보를 얻는다.`,
        `${selected[0].summary}에서 일요일 두 막대의 차를 구했지만 다른 두 막대를 고른 경우를 빠뜨린다.`,
        `다에 들어갈 막대를 ${list(sun)}로 차례로 정하고, 남은 둘의 순서를 바꾸어 가며 합계 차를 확인한다.`,
        `가와 나에 $${selected[0].x}$개와 $${selected[0].y}$개를 배정하고 남은 $${selected[0].z}$개 대신 $${selected[0].y}$개를 다에도 쓴다.`,
      ),
      mark(
        `각 후보의 이틀 판매량으로 ‘${rules[rule]}’라는 조건을 확인해 ${rejected.summary}인 경우를 제외하는 이유를 밝힌다.`,
        `${selected[0].summary}에서 다의 이틀 판매량 $${selected[0].z + c}$개와 두 가게의 판매량을 비교한다.`,
        `다를 기준으로 가와 나 각각에 대해 하루씩 앞서거나 뒤진 수를 비교해 이틀의 차와 순서를 정한다.`,
        `일요일 판매량이 ${rejected.summary}일 때도 가와 나의 차가 $${gap}$개라는 이유만으로 포함한다.`,
      ),
    ],
  };
}

export const marketFamily: ReasoningFamily = {
  id: "reasoning-g4-bridge-market",
  grade: "초4",
  section: "1-5-3 막대그래프의 활용",
  title: "이틀을 합친 막대에서 가게 이름 되찾기",
  difficulty: "심화상",
  insight:
    "두 막대의 차에는 어느 쪽이 긴지가 빠져 있다. 첫날의 순서가 유지되거나 뒤집히는 경우를 나누고 남은 막대의 위치까지 확인해야 한다.",
  cases: sales.map(market),
  solve(content, figure) {
    const fields = read(
      content,
      /^가, 나, 다 세 가게의 빵 판매량을 날마다 막대그래프로 그렸다\. 토요일에 가, 나, 다의 막대 끝 눈금은 차례로 \$([1-9]\d?)\$개, \$([1-9]\d?)\$개, \$([1-9]\d?)\$개이다\. 일요일은 짧은 막대부터 \$([1-9]\d?)\$개, \$([1-9]\d?)\$개, \$([1-9]\d?)\$개인데 가게 이름이 지워졌다\.\n\n이틀을 합친 막대그래프에서 가와 나의 판매량은 \$([1-9]\d?)\$개 차이가 나고, (다의 막대는 가보다 길다|다의 막대는 나보다 짧다|다의 막대는 가보다 짧지 않다|다의 막대는 나보다 길지 않다|다의 막대만 가장 길다|다의 막대만 가장 짧다|다의 막대는 한 막대보다 길고 나머지 막대보다 짧다|다와 가의 판매량 차이는 다와 나의 판매량 차이보다 작다|다보다 긴 막대는 없다|다보다 짧은 막대는 없다|가와 다의 판매량 차이는 가와 나의 판매량 차이보다 크지 않다|다의 막대는 가와 나보다 모두 길거나 모두 짧다)\. 일요일 판매량을 가, 나, 다 순서로 묶어 가능한 경우를 모두 구하고, 빠짐없이 찾은 이유를 설명하시오\.$/,
      figure,
    );
    const [a, b, c, l, m, h, g] = fields.slice(0, 7).map(Number);
    check(l < m && m < h);
    const rule = fields[7],
      out: string[] = [];
    // Assign the labels first, then read and rank all combined bars.
    for (const x of [l, m, h])
      for (const y of [l, m, h])
        for (const z of [l, m, h]) {
          if (new Set([x, y, z]).size !== 3) continue;
          const first = a + x,
            second = b + y,
            third = c + z;
          if (Math.abs(first - second) !== g) continue;
          const higher = Number(first > third) + Number(second > third);
          const lower = Number(first < third) + Number(second < third);
          const pass: Record<string, boolean> = {
            "다의 막대는 가보다 길다": third > first,
            "다의 막대는 나보다 짧다": third < second,
            "다의 막대는 가보다 짧지 않다": !(third < first),
            "다의 막대는 나보다 길지 않다": !(third > second),
            "다의 막대만 가장 길다": lower === 2,
            "다의 막대만 가장 짧다": higher === 2,
            "다의 막대는 한 막대보다 길고 나머지 막대보다 짧다":
              higher === 1 && lower === 1,
            "다와 가의 판매량 차이는 다와 나의 판매량 차이보다 작다":
              Math.max(third, first) - Math.min(third, first) <
              Math.max(third, second) - Math.min(third, second),
            "다보다 긴 막대는 없다": higher === 0,
            "다보다 짧은 막대는 없다": lower === 0,
            "가와 다의 판매량 차이는 가와 나의 판매량 차이보다 크지 않다":
              third <= first + g && first <= third + g,
            "다의 막대는 가와 나보다 모두 길거나 모두 짧다":
              higher === 2 || lower === 2,
          };
          if (pass[rule]) out.push(`$(${x}, ${y}, ${z})$`);
        }
    check(out.length);
    return out.join(", ");
  },
};
