import type { ReasoningCase } from "../types";
import {
  factor,
  gcd,
  list,
  mark,
  medium,
  ratio,
  read,
  slopeSection,
  sorted,
  tuples,
} from "./common";

// The x-coordinates are already in order. The card values are unordered.
const packs = [
  [
    [-3, 0, 3],
    [-4, -2, 0, 3],
  ],
  [
    [-4, -2, 2],
    [-3, -2, 0, 3],
  ],
  [
    [1, 5, 7],
    [-5, -3, 1, 7],
  ],
  [
    [-6, -2, 4],
    [-4, -2, 1, 3, 6],
  ],
  [
    [-3, 3, 7],
    [-6, 0, 2, 5, 9],
  ],
  [
    [-2, 1, 10],
    [1, 2, 4, 5, 6],
  ],
  [
    [-8, -2, 0],
    [-6, -3, -2, 0, 2],
  ],
  [
    [2, 4, 6],
    [1, 2, 3, 5, 8],
  ],
  [
    [-1, 1, 7],
    [-7, -4, -3, -1, 1],
  ],
  [
    [-5, 0, 2],
    [-6, -4, -1, 1, 3],
  ],
  [
    [0, 3, 9],
    [-5, -2, -1, 0, 1],
  ],
  [
    [-6, -4, -1],
    [-7, -4, 2, 6, 8],
  ],
] as const;
const choose =
  "이 중 세 장을 골라 한 장씩 써서 세 점의 $y$좌표를 정했더니 세 점이 한 일차함수의 그래프 위에 놓였다";
const ask =
  "가능한 기울기와 그때의 $y$좌표 배열을 모두 구하고 그 이유를 설명하시오";
const format = "배열은 $x$좌표가 작은 점부터 쓴다";

function describe(triples: number[][], width: number) {
  if (!triples.length)
    throw Error("세 점이 한 직선 위에 놓이는 배열이 없습니다.");
  const groups = new Map<number, number[][]>();
  for (const row of triples) {
    const rise = row[2] - row[0];
    const group = groups.get(rise) ?? [];
    group.push(row);
    groups.set(rise, group);
  }
  return sorted([...groups.keys()])
    .map(
      (rise) =>
        `기울기 $${ratio(rise, width)}$일 때 ${tuples(groups.get(rise)!.sort(([x], [y]) => x - y))}`,
    )
    .join(", ");
}

function make([xs, raw]: (typeof packs)[number]): ReasoningCase {
  const [l, m, r] = xs,
    cards: number[] = [...raw];
  const run = m - l,
    width = r - l,
    g = gcd(run, width),
    unit = width / g;
  const share = ratio(run, width);
  const ends: number[][] = [],
    valid: number[][] = [];
  for (const a of cards)
    for (const b of cards) if (a < b && (b - a) % unit === 0) ends.push([a, b]);
  const steps = [
    `$x$좌표는 처음 두 점 사이에서 $${m}-${factor(l)}=${run}$만큼, 첫 점과 마지막 점 사이에서 $${r}-${factor(l)}=${width}$만큼 증가한다.`,
    `일차함수의 기울기는 일정하고 $0$이 아니다. 따라서 $x$좌표가 커질 때 $y$좌표는 계속 커지거나 계속 작아진다.`,
    `양 끝에 놓는 두 카드에서 큰 수와 작은 수의 차를 $D$라고 한다. 기울기의 절댓값은 $\\frac{D}{${width}}$이다. 처음 두 점에서 $y$좌표가 변한 양의 절댓값은 $D\\times${share}$이다. 전체에 대한 처음 구간의 비율이 $${run}\\div${width}=${share}$이기 때문이다.`,
    `카드의 수가 모두 정수이므로 이 변화량도 정수이다. $${share}$은 기약분수이므로 $D$는 $${unit}$의 배수여야 한다. 카드에서 이런 차가 나는 두 수를 작은 수부터 짝지으면 ${tuples(ends)}이다.`,
  ];
  let absent: number | undefined;
  for (const [a, b] of ends) {
    const delta = ((b - a) * run) / width;
    const up = a + delta,
      down = b - delta;
    if (cards.includes(up)) valid.push([a, up, b]);
    else absent = up;
    if (cards.includes(down)) valid.push([b, down, a]);
    else absent = down;
    const check = (y: number) =>
      cards.includes(y) ? "카드가 있다" : "카드가 없다";
    steps.push(
      `$${a}$와 $${b}$의 경우 $D=${b}-${factor(a)}=${b - a}$이므로 처음 변화량의 크기는 $${b - a}\\times${share}=${delta}$이다. ` +
        (up === down
          ? `어느 쪽부터 놓아도 가운데 수는 $${a}+${delta}=${b}-${delta}=${up}$이다. 이 수가 적힌 ${check(up)}.`
          : `증가할 때 가운데 수는 $${a}+${delta}=${up}$이고 이 수가 적힌 ${check(up)}. 감소할 때는 $${b}-${delta}=${down}$이고 이 수가 적힌 ${check(down)}.`),
    );
  }
  const answer = describe(valid, width);
  const [a, b, c] = valid[0];
  const sign = valid.some(([x, , z]) => x < z),
    reverse = valid.some(([x, , z]) => x > z);
  return {
    parameters: { xs, cards },
    branch:
      sign && reverse
        ? "증가와 감소 모두 가능"
        : sign
          ? "증가만 가능"
          : "감소만 가능",
    content: `세 점의 $x$좌표는 작은 것부터 ${list(xs)}이다. 카드에 서로 다른 수가 하나씩 적혀 있고, 그 수는 ${list(cards)}이다. ${choose}. ${format}. ${ask}.`,
    steps: [
      ...steps,
      `가운데 수가 있으면 처음 두 점의 기울기가 첫 점과 마지막 점을 이은 직선의 기울기와 같으므로 세 점이 한 직선 위에 있다. 예를 들어 $(${a},${b},${c})$에서는 $(${b}-${factor(a)})\\div${run}=(${c}-${factor(a)})\\div${width}=${ratio(c - a, width)}$이다.`,
      `양 끝의 모든 짝에 대해 두 방향을 확인했다. 마지막 $y$좌표에서 처음 $y$좌표를 뺀 값을 $${width}$로 나누어 정리하면 답은 ${answer}이다.`,
    ],
    answer,
    methods: [
      mark(
        `기울기가 일정하므로 처음 두 점에서 일어나는 $y$좌표 변화의 크기가 전체 변화의 $${share}$배임을 보였다.`,
        `처음 두 점의 $x$좌표 차와 첫 점과 마지막 점의 $x$좌표 차를 각각 $${run}$과 $${width}$로 계산했다.`,
        `앞뒤 두 구간에서 $y$좌표의 변화량을 각각 기울기의 $${run}$배와 $${width - run}$배로 나타냈다.`,
        run * 2 === width
          ? `처음 두 점의 $x$좌표 차도 $${width}$라고 보았다.`
          : "가로로 움직인 양이 다른데도 두 구간에서 세로로 움직인 양이 같다고 보았다.",
      ),
      mark(
        `정수인 변화량에서 양 끝 카드의 차가 $${unit}$의 배수임을 이용해 가능한 짝을 $${ends.length}$개로 좁혔다.`,
        `두 카드의 차가 $${unit}$의 배수인 짝을 하나 이상 찾았다.`,
        `양 끝의 모든 카드 쌍에 대해 처음 구간의 변화량을 직접 계산하여 정수인 경우만 남겼다.`,
        `양 끝 카드의 차 대신 각 카드의 수가 모두 $${unit}$의 배수여야 한다고 보았다.`,
      ),
      mark(
        `두 방향에서 가운데 카드의 유무를 확인해 $${valid.length}$개 배열을 찾고 각 기울기의 부호와 크기를 구했다.`,
        `배열 $(${a},${b},${c})$에서 기울기 $${ratio(c - a, width)}$를 구했다.`,
        `세 장을 순서대로 놓은 모든 경우에서 이웃한 두 점의 기울기를 비교해 맞는 배열과 기울기를 정리했다.`,
        absent === undefined
          ? `$x$좌표 순서를 그대로 두고도 $y$좌표를 거꾸로 놓으면 기울기가 같다고 보았다.`
          : `가운데 수 $${absent}$가 적힌 카드가 없는데도 이 배열을 포함했다.`,
      ),
    ],
  };
}

export const coordinateCards = medium({
  id: "reasoning-m2-functions-coordinate-cards",
  section: slopeSection,
  title: "세 점을 한 직선에 놓는 좌표 카드",
  insight:
    "가로로 움직인 양의 비로 가운데 카드의 수를 정해야 한다. 양 끝에 같은 두 카드를 사용해도 순서에 따라 기울기의 부호가 달라지고 가운데 놓을 카드도 달라질 수 있다.",
  cases: packs.map(make),
  solve(content, figure) {
    const [[given], [pack]] = read(
      content,
      figure,
      /세 점의 \$x\$좌표는 작은 것부터 (\$(?:0|-?[1-9]\d?)\$(?:, \$(?:0|-?[1-9]\d?)\$){2})이다/,
      /카드에 서로 다른 수가 하나씩 적혀 있고, 그 수는 (\$(?:0|-?[1-9]\d?)\$(?:, \$(?:0|-?[1-9]\d?)\$){3,4})이다/,
      choose,
      format,
      ask,
    );
    const numbers = (s: string) =>
      s.split(", ").map((token) => Number(token.slice(1, -1)));
    const [l, m, r] = numbers(given),
      cards = numbers(pack);
    if (l >= m || m >= r || new Set(cards).size !== cards.length)
      throw Error("좌표 순서나 카드 구성을 확인하세요.");
    // Adjacent slopes agree exactly. No assumption about the order of the pack.
    const result: number[][] = [];
    for (const a of cards)
      for (const b of cards)
        for (const c of cards) {
          if (a === b || b === c || a === c) continue;
          if ((b - a) * (r - m) === (c - b) * (m - l)) result.push([a, b, c]);
        }
    return describe(result, r - l);
  },
});
