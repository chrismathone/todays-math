import type { ReasoningCase } from "../types";
import { minus, plus } from "./shared";
import { cap, ml, toMillilitres, unit } from "./volume";

type Clues = readonly [
  a: number,
  b: number,
  c: number,
  start: number,
  goal: "가" | "나" | "다",
  full: boolean,
];

// Distinct sets of successful pour directions, not just rescaled amounts.
const jugs: readonly Clues[] = [
  [1100, 850, 950, 450, "가", false],
  [1250, 650, 1050, 300, "나", true],
  [1100, 700, 1200, 300, "가", false],
  [1250, 900, 1150, 200, "다", true],
  [1100, 1350, 1500, 900, "나", false],
  [1050, 1100, 1550, 650, "다", true],
  [1100, 550, 1600, 400, "가", false],
  [1050, 1500, 800, 450, "다", true],
  [1050, 1450, 750, 800, "가", false],
  [1300, 1150, 700, 200, "나", true],
  [1050, 1250, 1300, 350, "가", false],
  [1050, 1150, 1300, 700, "나", true],
  [1100, 1400, 1350, 800, "나", false],
  [1100, 1500, 1350, 950, "다", true],
  [1050, 1400, 850, 250, "가", false],
  [1300, 750, 800, 250, "다", true],
];
const labels = ["가", "나", "다"];
const tuple = (values: number[]) => `$(${values.join(", ")})$`;

function make([a, b, c, start, goal, full]: Clues): ReasoningCase {
  const capacities = [a, b, c],
    initial = [a, start, 0];
  const target = labels.indexOf(goal);
  const end = full ? capacities[target] : 0;
  const direction = (from: number, to: number) =>
    `${labels[from]} 통에서 ${labels[to]} 통으로`;
  function pour(state: number[], from: number, to: number) {
    const room = capacities[to] - state[to];
    const amount = Math.min(state[from], room);
    const next = state.slice();
    next[from] -= amount;
    next[to] += amount;
    const name = direction(from, to);
    const opening =
      state[to] === 0
        ? `빈 ${labels[to]} 통에 ${room}까지 들어간다.`
        : `${labels[to]} 통의 빈자리는 ${minus(capacities[to], state[to])}이다.`;
    const why =
      room === state[from]
        ? "붓는 통이 비면서 받는 통이 가득 찬다"
        : room < state[from]
          ? "받는 통이 먼저 찬다"
          : "붓는 통이 먼저 빈다";
    const text =
      amount === 0
        ? `${name}는 ${state[from] === 0 ? "보낼 물이 없다" : "더 담을 수 없다"}.`
        : `${name} 옮길 때 ${opening} ${amount}을 옮기면 ${why}. ${labels[from]} 통은 ${minus(state[from], amount)}, ${labels[to]} 통은 ${plus(state[to], amount)}이 되어 ${tuple(next)}이다.`;
    return { amount, next, name, text };
  }
  // Generate only directions compatible with the final full/empty condition.
  // A goal already reached must be left alone on the second pour.
  const starts = [
    [0, 1],
    [0, 2],
    [1, 2],
  ].map(([from, to]) => {
    const first = pour(initial, from, to);
    const keep = first.next[target] === end;
    const [u, v] = [0, 1, 2].filter((id) => id !== target);
    const next = keep
      ? [
          [u, v],
          [v, u],
        ]
      : full
        ? [
            [u, target],
            [v, target],
          ]
        : [
            [target, u],
            [target, v],
          ];
    const seconds = next.map(([i, j]) => pour(first.next, i, j));
    return { first, keep, seconds };
  });
  const valid = starts.flatMap(({ first, seconds }) =>
    seconds
      .filter((t) => t.amount && t.next[target] === end)
      .map((second) => ({
        first,
        second,
        record: tuple([first.amount, second.amount]),
      })),
  );
  valid.sort(
    (u, v) =>
      u.first.amount - v.first.amount || u.second.amount - v.second.amount,
  );
  const answer = valid.map((t) => t.record).join(", ");
  const example = valid[0]!;
  const bad = starts.flatMap(({ first, seconds }) =>
    seconds
      .filter((t) => t.amount && t.next[target] !== end)
      .map((second) => ({ first, second })),
  )[0];
  // On each page at least one of the first pours from 가 needs more
  // millilitres than are written alongside the litre on that jug.
  const borrow = starts.find(
    ({ first }) =>
      first.next[0] < a && first.amount < 1000 && first.amount > a - 1000,
  )!.first;
  const goalText = full ? "가득 찬" : "빈";
  const forced = full
    ? `${goal} 통으로 부어 가득 채워야 한다`
    : `${goal} 통에서 다른 통으로 부어 비워야 한다`;
  return {
    parameters: { capacities, start, goal, full },
    branch: full ? "full" : "empty",
    content: `가, 나, 다 통의 들이는 차례로 ${cap(a)}, ${cap(b)}, ${cap(c)}입니다. 가 통은 물이 가득 차 있고 나 통에는 ${ml(start)}가 들어 있으며 다 통은 비어 있습니다. 물을 버리거나 보태지 않고 두 번 옮겼습니다. 한 번에 한 통에서 다른 통으로 물을 붓고, 붓는 통이 비거나 받는 통이 가득 찰 때까지 멈추지 않습니다. 두 번 옮긴 뒤 ${goal} 통이 ${full ? "가득 찼습니다" : "비었습니다"}. 처음 옮긴 양과 다음에 옮긴 양을 ${unit} 단위로 차례로 쓴 짝을 모두 구하고 이유를 설명하세요.`,
    answer,
    steps: [
      toMillilitres(capacities),
      `한 번에 옮기는 양은 붓는 통에 든 양과 받는 통의 빈자리 중 작은 쪽이다. 두 양이 같으면 한쪽이 비면서 다른 쪽이 가득 찬다. 가, 나, 다 통 순서로 적은 처음 물의 양은 ${tuple(initial)}이다.`,
      `처음에는 가 통에 더 담을 수 없고 다 통에서 부을 물도 없다. 따라서 가 통에서 나 통이나 다 통으로, 또는 나 통에서 다 통으로 옮기는 세 가지뿐이다.`,
      `마지막에 ${goal} 통이 ${goalText} 상태여야 한다. 처음 옮긴 뒤 이미 그 상태라면 두 번째에는 ${goal} 통을 그대로 두어야 한다. 아직 그 상태가 아니라면 두 번째에는 ${forced}.`,
      ...starts.flatMap(({ first, seconds, keep }) => [
        `처음에 ${first.text}${first === borrow ? ` 가 통에서 ${ml(first.amount)}를 뺄 때 ${cap(a)}의 ${ml(a - 1000)}만으로는 모자란다. 그래서 ${cap(1000)}를 ${ml(1000)}로 바꾸어 ${plus(1000, a - 1000)}에서 뺀 것이다.` : ""}`,
        `이제 ${keep ? `${goal} 통을 제외한 두 통 사이에서만 옮긴다` : forced}. ${seconds.map((t) => t.text + (t.amount ? (t.next[target] === end ? ` 이때 ${goal} 통은 ${end}이므로 맞다.` : ` 이때 ${goal} 통은 ${t.next[target]}으로 ${end}과 달라 뺀다.`) : "")).join(" ")}`,
      ]),
      `맞는 경우만 되짚으면 ${valid.map(({ first, second, record }) => `${first.name}, 이어서 ${second.name} 옮긴 양이 ${record}`).join(", ")}이다. 따라서 답은 ${answer}이다.`,
    ],
    methods: [
      {
        full: `단위를 맞추고 처음 물의 양 ${tuple(initial)}에서 가능한 세 방향을 빠짐없이 찾는다.`,
        partial: `가 통의 양 ${ml(a)}와 나 통의 빈자리 ${ml(b - start)}를 정확히 구한다.`,
        alternative: `세 통 사이의 여섯 방향을 적은 다음 가 통으로 받거나 다 통에서 붓는 방향을 지운다.`,
        error: `가 통이 이미 가득 찼는데 나 통의 ${ml(start)}를 곧바로 가 통에 부을 수 있다고 본다.`,
      },
      {
        full: `붓는 양과 빈자리를 비교해 처음 옮긴 뒤의 양 ${starts.map((p) => tuple(p.first.next)).join(", ")}을 모두 구한다.`,
        partial: `${example.first.name} 옮긴 뒤의 물의 양 ${tuple(example.first.next)}을 확인한다.`,
        alternative: `두 통의 물을 합하여 받는 통의 들이를 넘는 만큼만 붓는 통에 남기는 방법으로 각 경우를 구한다.`,
        error: `나 통에 이미 ${ml(start)}가 있는데도 또 ${ml(b)}를 부을 수 있다고 생각한다.`,
      },
      {
        full: `두 번째에 ${goal} 통이 ${goalText} 상태가 되는 모든 방향을 확인하고 옮긴 양의 순서까지 적는다.`,
        partial: `${example.record}처럼 실제로 가능한 짝을 하나 확인하되 다른 처음 방향을 빠뜨린다.`,
        alternative: `처음 세 방향마다 두 번째에 가능한 여섯 방향을 전부 시험하여 물이 실제로 옮겨지고 ${goal} 통의 양이 ${ml(end)}인 것만 남긴다.`,
        error: bad
          ? `${bad.first.name}, ${bad.second.name} 옮겨 ${goal} 통에 ${ml(bad.second.next[target])}가 남는 경우도 포함한다.`
          : `옮긴 양 ${example.record} 대신 두 번 옮긴 뒤 세 통에 남은 양 ${tuple(example.second.next)}을 쓴다.`,
      },
    ],
  };
}
export const pourCases = jugs.map(make);
