import type { ReasoningCase } from "../types";
import { bigMark, smallMark, line, type Row } from "./pictograph";
import { minus, plus, times } from "./shared";

type Plan = readonly [
  large: number,
  small: number,
  rows: readonly [Row, Row, Row],
];
// In each plan the stock of large pictures is exactly one short of
// giving every class as many large pictures as will fit.
const plans: readonly Plan[] = [
  [
    6,
    2,
    [
      [0, 1],
      [0, 3],
      [2, 5],
    ],
  ],
  [
    10,
    2,
    [
      [4, 1],
      [0, 2],
      [1, 2],
    ],
  ],
  [
    6,
    1,
    [
      [1, 3],
      [1, 1],
      [3, 2],
    ],
  ],
  [
    6,
    1,
    [
      [1, 1],
      [5, 3],
      [2, 2],
    ],
  ],
  [
    6,
    1,
    [
      [5, 3],
      [3, 2],
      [0, 1],
    ],
  ],
  [
    6,
    2,
    [
      [1, 2],
      [4, 3],
      [0, 1],
    ],
  ],
  [
    5,
    1,
    [
      [1, 1],
      [2, 1],
      [5, 3],
    ],
  ],
  [
    12,
    2,
    [
      [5, 3],
      [0, 1],
      [0, 2],
    ],
  ],
  [
    6,
    1,
    [
      [2, 4],
      [2, 1],
      [4, 1],
    ],
  ],
  [
    6,
    2,
    [
      [0, 1],
      [2, 3],
      [0, 2],
    ],
  ],
  [
    12,
    2,
    [
      [5, 1],
      [0, 4],
      [0, 1],
    ],
  ],
  [
    5,
    1,
    [
      [3, 4],
      [5, 1],
      [0, 3],
    ],
  ],
  [
    3,
    1,
    [
      [2, 1],
      [1, 7],
      [5, 1],
    ],
  ],
  [
    6,
    2,
    [
      [1, 1],
      [0, 2],
      [4, 3],
    ],
  ],
  [
    6,
    1,
    [
      [1, 3],
      [1, 1],
      [3, 5],
    ],
  ],
  [
    12,
    2,
    [
      [4, 4],
      [1, 3],
      [0, 2],
    ],
  ],
];

const labels = ["가", "나", "다"];
const tuple = (xs: number[]) => `$(${xs.join(", ")})$`;
const addThree = ([a, b, c]: number[]) => `${plus(a, b)}, ${plus(a + b, c)}`;

function changes(name: string, start: number[], finish: number[]) {
  const extra: number[] = [];
  const surplus: string[] = [],
    from: string[] = [],
    to: string[] = [];
  for (const [i, n] of start.entries()) {
    const goal = finish[i];
    if (n > goal) {
      extra.push(n - goal);
      surplus.push(`${labels[i]} 줄에서 ${minus(n, goal)}개`);
    }
    for (let j = goal; j < n; j++) from.push(labels[i]);
    for (let j = n; j < goal; j++) to.push(labels[i]);
  }
  const transfers = from.map((source, i) => `${source} 줄에서 ${to[i]} 줄로`);
  const moves = Array.from(
    new Set(transfers),
    (t) => `${name}을 ${t} ${transfers.filter((x) => x === t).length}개`,
  );
  return {
    count: from.length,
    summary: surplus.length
      ? `${name}은 ${surplus.join(", ")}를 내놓아야 한다.${extra.length === 2 ? ` 합하면 ${plus(extra[0]!, extra[1]!)}개이다.` : ""}`
      : `${name}은 그대로 둔다.`,
    moves,
  };
}

function make([large, small, rows]: Plan): ReasoningCase {
  const bigs = rows.map((r) => r[0]),
    smalls = rows.map((r) => r[1]);
  const big = bigs.reduce((n, x) => n + x),
    little = smalls.reduce((n, x) => n + x);
  const all = big * large + little * small,
    target = all / 3,
    max = Math.floor(target / large);
  const rest = (k: number) => (target - k * large) / small;
  const split = (k: number) =>
    `큰 그림 ${k}개는 ${times(large, k)}권이다. 나머지 ${minus(target, k * large)}권은 ${times(small, rest(k))}이므로 작은 그림 ${rest(k)}개로 나타낸다.`;
  const choices = labels.map((label, i) => {
    const finish = labels.map((_, j) => (i === j ? max - 1 : max));
    const a = changes("큰 그림", bigs, finish);
    const b = changes("작은 그림", smalls, finish.map(rest));
    return { label, finish, a, b, cost: a.count + b.count };
  });
  const best = Math.min(...choices.map((c) => c.cost));
  const winners = choices.filter((c) => c.cost === best),
    loser = choices.find((c) => c.cost > best)!;
  const first = winners[0]!;
  const answer = `최소 ${best}번, ${winners.map((c) => tuple(c.finish)).join(", ")}`;
  return {
    parameters: { large, small, rows },
    branch: winners.length === 1 ? "one-plan" : "two-plans",
    content: `공책을 세 반에 나누어 줄 계획을 그림그래프로 나타냈습니다. 큰 그림 ${bigMark} 한 개는 ${large}권, 작은 그림 ${smallMark} 한 개는 ${small}권입니다. 가 반은 ${line(rows[0])}, 나 반은 ${line(rows[1])}, 다 반은 ${line(rows[2])}입니다. 그림을 바꾸거나 지우지 않고 한 번에 그림 하나를 다른 줄로 옮깁니다. 세 반이 똑같은 수의 공책을 받으려면 적어도 몇 번 옮겨야 하는지 구하세요. 그때 가, 나, 다 반의 큰 그림 수를 차례로 쓴 것을 모두 구하고 이유를 설명하세요.`,
    answer,
    steps: [
      `큰 그림과 작은 그림이 나타내는 권수가 다르므로 그림의 개수만 비교해서는 공책 수가 같은지 알 수 없다. 그림을 옮겨도 전체 공책 수는 그대로이다. 세 줄에서 큰 그림은 ${addThree(bigs)}개, 작은 그림은 ${addThree(smalls)}개이다. 큰 그림은 모두 ${times(large, big)}권, 작은 그림은 모두 ${times(small, little)}권이므로 합계는 ${plus(large * big, small * little)}권이다.`,
      `${times(target, 3)}이므로 한 반에 ${target}권이다. 큰 그림은 ${times(large, max)}권까지 넣을 수 있지만 한 개 더 넣으면 ${times(large, max + 1)}권이 되어 넘친다. 따라서 한 줄에 큰 그림은 많아야 ${max}개이다.`,
      `세 줄에 큰 그림을 ${max}개씩 넣으려면 ${times(max, 3)}개가 필요하다. 실제로는 ${big}개라서 ${minus(max * 3, big)}개만 모자란다. 한 줄에만 ${minus(max, 1)}개를 놓고 다른 두 줄에는 ${max}개씩 놓아야 한다.`,
      `${split(max - 1)} ${split(max)}`,
      `그림이 필요한 수보다 많은 줄에서는 넘는 만큼 반드시 옮겨야 한다. 큰 그림과 작은 그림을 따로 세어 넘는 그림을 모자란 줄로 바로 옮기면 그 횟수로 충분하다.`,
      ...choices.map(
        (c) =>
          `${c.label} 줄에 큰 그림을 가장 적게 놓으면 큰 그림 수는 ${tuple(c.finish)}, 작은 그림 수는 ${tuple(c.finish.map(rest))}이다. ${c.a.summary} ${c.b.summary} 따라서 ${plus(c.a.count, c.b.count)}번 옮겨야 한다.`,
      ),
      ...winners.map(
        (c) =>
          `실제로 ${[...c.a.moves, ...c.b.moves].join(", ")} 옮기면 큰 그림 수는 ${tuple(c.finish)}, 작은 그림 수는 ${tuple(c.finish.map(rest))}이다. 이때 ${c.label} 반은 ${plus(large * (max - 1), small * rest(max - 1))}권, 다른 두 반도 각각 ${plus(large * max, small * rest(max))}권이다.`,
      ),
      `세 가지를 모두 비교했으므로 더 적은 횟수로는 불가능하다. 답은 ${answer}이다.`,
    ],
    methods: [
      {
        full: `그림의 값과 전체 공책 수 ${all}권이 바뀌지 않아 한 반에 ${target}권씩 되어야 함을 밝힌다.`,
        partial: `큰 그림 ${big}개와 작은 그림 ${little}개를 따로 세고 어느 한 종류의 공책 수를 구한다.`,
        alternative: `각 반이 받을 예정이던 공책 수 ${rows.map(([a, b]) => large * a + small * b).join(", ")}를 먼저 구하고 그 합을 세 반에 똑같이 나눈다.`,
        error: `그림 크기를 무시하고 그림 개수만 세 줄에 똑같이 맞춘다.`,
      },
      {
        full: `큰 그림이 한 줄에 최대 ${max}개이고 모두 ${big}개여서 한 줄만 ${max - 1}개가 되는 세 가지 배치를 구한다.`,
        partial: `큰 그림 ${max + 1}개가 ${target}권을 넘는다는 점을 파악한다.`,
        alternative: `한 줄에 ${target}권을 나타내는 모든 그림 짝을 만들고 세 줄을 합쳤을 때 큰 그림 ${big}개와 작은 그림 ${little}개를 모두 쓰는 것만 남긴다.`,
        error: `그림을 마음대로 바꾸어 한 줄에 큰 그림을 ${max}개씩 놓을 수 있다고 본다.`,
      },
      {
        full: `세 배치에서 반드시 옮겨야 하는 횟수 ${choices.map((c) => c.cost).join(", ")}를 비교하고 ${best}번으로 되는 배치를 모두 확인한다.`,
        partial: `${tuple(first.finish)}이 되게 ${best}번 옮기는 예를 찾지만 다른 배치와 비교하지 않는다.`,
        alternative: `각 배치에서 제자리에 남길 수 있는 큰 그림과 작은 그림 수를 각각 세어 전체 그림 ${big + little}개에서 뺀다.`,
        error: `${tuple(loser.finish)}으로 옮기면 ${loser.cost}번에 되므로 이것이 가장 적다고 단정한다.`,
      },
    ],
  };
}
export const equalRowCases = plans.map(make);
