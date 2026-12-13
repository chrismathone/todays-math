import type { ReasoningCase } from "../types";
import { bridge, mark, minus, plus, read } from "./common";
import { grams, mass, measurePattern as qty } from "./measure";

type Given = readonly [
  loadFirst: boolean,
  limit: number,
  first: number,
  second: number,
  third: number,
];
// A different stop restricts each end of the starting load interval.
// Restoring the load immediately before unloading always requires a kg carry.
const givens: readonly Given[] = [
  [true, 2350, 400, 1350, 1700],
  [true, 2600, 900, 1800, 2150],
  [true, 2850, 900, 1350, 2100],
  [true, 3150, 1550, 1750, 2160],
  [true, 3100, 400, 1750, 2600],
  [true, 2700, 1100, 1400, 2100],
  [true, 3450, 400, 1600, 1800],
  [true, 2550, 500, 1850, 2040],
  [false, 3300, 1450, 1650, 2160],
  [false, 3800, 1150, 1850, 2400],
  [false, 3950, 950, 1500, 1950],
  [false, 2550, 900, 1900, 2350],
  [false, 3300, 750, 1500, 2340],
  [false, 2700, 700, 1350, 2220],
  [false, 3600, 400, 1850, 2640],
  [false, 3450, 400, 1500, 1680],
];
const { format: weight } = grams;
const result = (low: number, high: number) =>
  `가장 가벼울 때 ${weight(low)}, 가장 무거울 때 ${weight(high)}`;

function make([loadFirst, limit, first, second, third]: Given): ReasoningCase {
  const load = loadFirst;
  const midLimit = limit - third;
  const low = load ? second - first : third - second + first;
  const high = load ? midLimit + second - first : limit - second + first;
  const answer = result(low, high);
  const movement = load ? "싣고" : "내리고";

  const checks = [low, high].map((initial, i) => {
    const one = load ? initial + first : initial - first;
    const two = load ? one - second : one + second;
    const end = load ? two + third : two - third;
    const expressions = load
      ? [plus(initial, first), minus(one, second), plus(two, third)]
      : [minus(initial, first), plus(one, second), minus(two, third)];
    return `처음에 ${initial}을 실었다면 차례로 ${expressions.join(", ")}이 된다. 가장 가벼울 때는 ${Math.min(initial, one, two, end)}이고 가장 무거울 때는 ${Math.max(initial, one, two, end)}이므로 ${i === 0 ? "필요한 만큼 모두 내리며 마지막까지 무게가 알맞다" : "한도를 넘지 않고 필요한 만큼 내릴 수도 있다"}.`;
  });
  const a = load ? midLimit : limit - second;
  const b = load ? second : first;
  return {
    parameters: { loadFirst, limit, first, second, third },
    branch: load
      ? "먼저 싣고 가운데서 내릴 양 확인"
      : "먼저 내리고 마지막에 내릴 양 확인",
    content: `수레에는 쌀을 ${weight(limit)}까지 실을 수 있습니다. 처음에 쌀이 실려 있었고, 그 뒤 ${weight(first)}을 ${movement} ${weight(second)}을 ${load ? "내린" : "실은"} 다음 ${weight(third)}을 ${load ? "실었습니다" : "내렸습니다"}. 실은 쌀의 무게가 한 번도 한도를 넘지 않았습니다. 처음에 쌀을 가장 적게 실었을 때와 가장 많이 실었을 때의 무게를 각각 구하고, 두 무게가 모두 가능한 이유를 써 보세요.`,
    answer,
    steps: [
      `쌀을 내리기 직전에는 내릴 만큼이 실려 있어야 하고, 실은 직후에는 한도를 넘을 수 없다. 두 번 ${load ? "싣고 한 번 내리므로 내리는 때와 마지막으로 싣는 때" : "내리고 한 번 실으므로 싣는 때와 마지막으로 내리는 때"}에서 거꾸로 따진다.`,
      grams.convert([limit, first, second, third]),
      ...(load
        ? [
            `처음에 ${first}을 더 싣고 ${second}을 내려야 하므로 처음에는 적어도 ${minus(second, first)}이 있어야 한다. 이보다 가벼우면 ${first}을 보태도 ${second}을 내릴 수 없다.`,
            `마지막에 ${third}을 실어야 하므로 바로 전에는 많아야 ${minus(limit, third)}이다. 그보다 앞서 내린 쌀을 도로 싣는다고 보면 내리기 직전의 가장 무거운 무게는 ${weight(a)}와 ${weight(b)}의 합이다.`,
          ]
        : [
            `마지막에 ${third}을 내리려면 그 전에 ${second}을 보태기 직전부터 적어도 ${minus(third, second)}이 있어야 한다. 처음에 내린 ${first}까지 보태면 처음 무게는 적어도 ${plus(third - second, first)}이다. 이보다 가벼우면 마지막에 쌀이 모자란다.`,
            `가운데에서 ${second}을 더 실으려면 그 직전에는 많아야 ${minus(limit, second)}이다. 처음에 내린 쌀을 도로 싣는다고 보면 처음의 가장 무거운 무게는 ${weight(a)}와 ${weight(b)}의 합이다.`,
          ]),
      grams.add(a, b),
      `${grams.unit} 단위로 다시 쓰면 ${plus(a, b)}이다. ${load ? `여기에서 처음에 더 실은 ${first}을 빼면 처음 무게는 많아야 ${minus(a + b, first)}이다.` : `따라서 처음 무게는 많아야 ${high}이다.`}`,
      `처음에 ${high}보다 더 무거우면 같은 양을 ${movement} 같은 양을 ${load ? "내려도" : "실어도"} 그만큼 더 무겁다. 그래서 ${load ? "마지막으로" : "가운데에서"} 쌀을 실었을 때 ${limit}을 넘는다. 두 끝에서 나머지 조건도 맞는지 실제 순서로 확인한다.`,
      ...checks,
      `따라서 처음에 실린 쌀의 무게는 ${answer}이다.`,
    ],
    methods: [
      mark(
        `${load ? "가운데에서" : "맨 끝에서"} 쌀을 내릴 수 있어야 함을 이용해 처음에는 적어도 ${weight(low)}가 필요함을 설명한다.`,
        `${load ? weight(second) : weight(third)}을 내리기 전에 그만큼이 필요하다고 밝힌다.`,
        `해당 지점에서 수레가 비었다고 보고 그때까지의 변화를 거꾸로 되돌려 ${weight(low)}를 구한다.`,
        `처음부터 ${weight(load ? second : third)}이 꼭 있어야 한다고 하여 중간에 싣는 쌀을 놓친다.`,
      ),
      mark(
        `쌀을 실은 뒤 한도 ${weight(limit)}를 넘지 않도록 거꾸로 따져 ${weight(high)}보다 무거울 수 없음을 설명한다.`,
        `${weight(load ? third : second)}을 싣기 직전에는 많아야 ${weight(load ? midLimit : limit - second)}임을 보인다.`,
        `처음 무게에 비해 가장 많이 늘었을 때 늘어난 무게 ${weight(limit - high)}를 구해 한도에서 뺀다.`,
        `처음 무게도 한도 ${weight(limit)}까지 된다고 보고 나중에 더 싣는 쌀을 빠뜨린다.`,
      ),
      mark(
        `두 무게에서 세 번의 변화를 모두 확인하고 ${weight(a)}와 ${weight(b)}의 합에서 작은 단위를 올려 계산한다.`,
        `처음 무게 ${weight(low)}일 때 세 번의 변화가 모두 가능한지 확인한다.`,
        `수레에 더 실을 수 있는 무게를 차례로 적어 빈 수레와 가득 찬 수레 사이에서만 바뀌는지 두 경우에 확인한다.`,
        `${weight(a)}와 ${weight(b)}를 더할 때 ${grams.small(1000)}을 ${grams.large(1)}로 바꾸고도 작은 단위에서 빼지 않는다.`,
      ),
    ],
  };
}

export const cart = bridge({
  id: "reasoning-g3-bridge-rice-cart",
  title: "쌀을 싣고 내리기 전의 가장 가벼운 무게와 가장 무거운 무게",
  section: mass,
  difficulty: "심화중",
  insight:
    "내릴 쌀이 모자라지 않아야 한다는 조건과 실은 뒤 한도를 넘지 않아야 한다는 조건을 서로 다른 시점에서 처음으로 되돌린다.",
  cases: givens.map(make),
  solve(content, figure) {
    const [cap, a, x, b, y, c, z] = read(
      content,
      figure,
      new RegExp(
        String.raw`^수레에는 쌀을 ${qty}까지 실을 수 있습니다\. 처음에 쌀이 실려 있었고, 그 뒤 ${qty}을 (싣고|내리고) ${qty}을 (내린|실은) 다음 ${qty}을 (실었습니다|내렸습니다)\. 실은 쌀의 무게가 한 번도 한도를 넘지 않았습니다\. 처음에 쌀을 가장 적게 실었을 때와 가장 많이 실었을 때의 무게를 각각 구하고, 두 무게가 모두 가능한 이유를 써 보세요\.$`,
      ),
    );
    if (
      (x === "싣고") !== (y === "내린") ||
      (x === "싣고") !== (z === "실었습니다")
    )
      throw new Error("싣고 내리는 순서가 다릅니다.");
    const max = grams.parse(cap);
    const moves = [a, b, c].map(
      (v, i) =>
        grams.parse(v) *
        (["싣고", "실은", "실었습니다"].includes([x, y, z][i]) ? 1 : -1),
    );
    // Integral changes make every attainable endpoint an integral gram.
    // Simulate the trip for all possible initial loads.
    const valid: number[] = [];
    for (let start = 0; start <= max; start++) {
      let rice = start;
      if (
        moves.every((move) => {
          rice += move;
          return rice >= 0 && rice <= max;
        })
      )
        valid.push(start);
    }
    if (!valid.length || valid[0] === 0)
      throw new Error("처음 무게의 두 끝이 정해지지 않습니다.");
    return result(valid[0], valid.at(-1)!);
  },
});
