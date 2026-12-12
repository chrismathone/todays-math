import { degrees as deg } from "../g4Depth/shared";
import { n } from "@/lib/elementary/format";
import { check, mark, read } from "../g4Medium/common";
import type { ReasoningCase, ReasoningFamily } from "../types";
import { angleGroup, bySize, degreeSum, measures } from "./angles";

const labels = [
  "가장 작은",
  "작은 쪽에서 두 번째인",
  "가운데인",
  "큰 쪽에서 두 번째인",
  "가장 큰",
] as const;
const countNames = ["없음", "한", "두", "세"];
type Ring = readonly [
  tiles: readonly [number, number, number, number, number],
  rights: 1 | 2,
  acutes: 1 | 2 | 3,
  focus: (typeof labels)[number],
];
const rings: readonly Ring[] = [
  [[12, 20, 23, 54, 67], 1, 1, labels[3]],
  [[20, 25, 34, 40, 65], 1, 1, labels[4]],
  [[24, 28, 38, 52, 64], 1, 1, labels[1]],
  [[18, 21, 41, 49, 72], 1, 1, labels[0]],
  [[15, 22, 26, 64, 68], 2, 1, labels[2]],
  [[12, 16, 38, 56, 74], 1, 2, labels[2]],
  [[24, 35, 48, 55, 63], 1, 2, labels[0]],
  [[21, 29, 35, 58, 69], 1, 2, labels[3]],
  [[16, 35, 55, 70, 74], 1, 2, labels[1]],
  [[29, 34, 37, 56, 61], 2, 2, labels[4]],
  [[16, 22, 51, 74, 77], 1, 3, labels[1]],
  [[16, 33, 57, 71, 77], 1, 3, labels[4]],
];

function arrange([tiles, rights, acutes, focus]: Ring): ReasoningCase {
  const target = tiles[labels.indexOf(focus)];
  const pairs: number[][] = [];
  const additions: string[] = [];
  for (const a of tiles) {
    const calculations = tiles
      .filter((b) => b > a)
      .map((b) => {
        if (a + b === 90) pairs.push([a, b]);
        return degreeSum(a, b);
      });
    if (calculations.length) additions.push(calculations.join(", "));
  }
  const single = pairs.length === 1;
  const orders: number[][] = [];
  const [a, b] = pairs[0];
  const rest = tiles.filter((x) => x !== a && x !== b);
  const marked = pairs.map(angleGroup).join(", ");
  let restriction: string;
  if (single) {
    restriction = `직각삼각형을 만들 수 있는 짝은 하나뿐이므로 이 두 카드를 이웃하게 놓아야 한다. ${deg(a)}, ${deg(b)} 다음에 ${measures(rest)} 중 하나를 놓는 방법이 $3$가지이고 남은 두 장의 순서가 $2$가지여서 $3\\times2=6$가지이다.`;
    for (const x of rest) {
      const [y, z] = rest.filter((k) => k !== x);
      orders.push([a, b, x, y, z], [a, b, x, z, y]);
    }
  } else {
    const [c, d] = pairs[1];
    const free = rest.find((y) => y !== c && y !== d)!;
    if (rights === 2) {
      restriction = `두 짝이 모두 이웃해야 한다. ${deg(a)}, ${deg(b)}를 먼저 놓고, 나머지에서 ${deg(c)}, ${deg(d)}를 붙인 채 ${deg(free)} 앞이나 뒤에 놓는다. 붙인 두 장의 순서도 바꿀 수 있으므로 $2\\times2=4$가지이다.`;
      orders.push(
        [a, b, c, d, free],
        [a, b, d, c, free],
        [a, b, free, c, d],
        [a, b, free, d, c],
      );
    } else {
      restriction = `두 짝 중 하나만 이웃해야 한다. 이웃하게 놓을 한 짝을 먼저 정하면 남은 세 자리에서 다른 짝의 두 카드가 떨어지려면 그 사이에 ${deg(free)}가 와야 한다. 처음 짝이 $2$가지, 떨어뜨린 두 장의 순서가 $2$가지이므로 $2\\times2=4$가지이다.`;
      orders.push(
        [a, b, c, free, d],
        [a, b, d, free, c],
        [c, d, a, free, b],
        [c, d, b, free, a],
      );
    }
  }
  const hits = new Map<string, number[]>();
  const trials = orders.map((order) => {
    const sums = order.map((v, i) => v + order[(i + 1) % 5]);
    const count = sums.filter((s) => s > 90).length;
    check(sums.filter((s) => s === 90).length === rights);
    const center = order.indexOf(target);
    const pair = [order[(center + 4) % 5], order[(center + 1) % 5]].sort(
      bySize,
    );
    if (count === acutes) hits.set(pair.join(), pair);
    const outcome =
      count === acutes
        ? `맞고 ${deg(target)} 양옆은 ${angleGroup(pair)}이다.`
        : `맞지 않는다.`;
    return {
      count,
      order,
      proof: `${angleGroup(order)}에서 이웃한 두 각의 합은 차례로 ${measures(sums)}이다. 예각삼각형이 ${n(count)}개이므로 조건에 ${outcome}`,
    };
  });
  const good = trials.find((t) => t.count === acutes)!;
  const wrong = trials.find((t) => t.count !== acutes)!;
  check(hits.size >= 2 && wrong);
  const answer = [...hits.values()]
    .sort((x, y) => x[0] - y[0] || x[1] - y[1])
    .map(angleGroup)
    .join(", ");
  return {
    parameters: { tiles, rights, acutes, focus },
    branch:
      acutes === 1
        ? "예각삼각형이 하나인 배열"
        : acutes === 2
          ? "예각삼각형이 둘인 배열"
          : "예각삼각형이 셋인 배열",
    content: `${measures(tiles)}가 적힌 카드 다섯 장을 원 둘레에 놓는다. 이웃한 두 장마다 거기에 적힌 두 각을 가진 삼각형을 하나씩 그린다. 이렇게 그린 다섯 삼각형 중 직각삼각형은 ${countNames[rights]} 개, 예각삼각형은 ${countNames[acutes]} 개이다.\n\n각도가 ${focus} 카드의 양옆에 놓일 두 각도의 짝을 순서를 구별하지 않고 모두 구하시오. 각 짝에 맞는 배치를 보이고 다른 짝은 불가능한 이유를 설명하시오.`,
    answer,
    steps: [
      `두 카드의 각은 모두 ${deg(90)}보다 작아 합이 ${deg(180)}보다 작다. 한 변의 양 끝에서 이 두 각을 같은 쪽으로 그리면 삼각형이 만들어진다. 세 각의 합이 ${deg(180)}이므로 나머지 각의 크기에 따라 종류가 정해진다.`,
      `두 각의 합이 ${deg(90)}이면 남은 각은 $180^\\circ-90^\\circ=90^\\circ$로 가장 큰 각이 직각이다. 합이 ${deg(90)}보다 크면 남은 각까지 모두 예각이고, 합이 더 작으면 남은 각이 가장 큰 각이면서 둔각이다. 따라서 합이 ${deg(90)}인 이웃은 ${n(rights)}쌍, 넘는 이웃은 ${n(acutes)}쌍이어야 한다.`,
      `작은 카드부터 그보다 큰 카드와 한 번씩 더하면 ${additions.join(", ")}이다. 합이 ${deg(90)}인 짝은 ${marked}뿐이다.`,
      `원을 어디서부터 읽어도, 반대로 돌아도 이웃은 그대로이다. 직각삼각형을 만드는 한 쌍부터 작은 각, 큰 각 순서로 읽어도 빠지는 배치가 없다. ${restriction}`,
      `각 배치에서 맨 끝과 맨 앞도 이웃이므로 마지막 합은 이 둘을 더한다. 각도가 ${focus} 카드는 ${deg(target)}이다.`,
      ...trials.map((t) => t.proof),
      `이렇게 조건에 맞는 모든 배치에서 ${deg(target)}의 양옆을 읽고 두 각도가 같게 짝지어진 것은 한 번만 세면 답은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `세 번째 각의 크기로 분류하여 이웃한 두 각의 합이 직각인 짝 ${marked}와 직각을 넘는 짝을 구별했다.`,
        `${degreeSum(a, b)}에서 남은 각이 직각임을 확인했다.`,
        `${measures(tiles)} 중 두 장씩 고르고 ${deg(180)}에서 두 각을 뺀 뒤 가장 큰 각으로 종류를 나누었다.`,
        `${degreeSum(a, b)}인 두 각이 둘 다 예각이라는 이유로 예각삼각형에 넣었다.`,
      ),
      mark(
        `직각삼각형 ${n(rights)}개를 만드는 짝을 정하고 원을 도는 양쪽 방향을 고려해 ${n(orders.length)}가지 배치만 살펴도 됨을 설명했다.`,
        `${angleGroup(good.order)}에서 직각삼각형이 ${n(rights)}개 만들어짐을 보였다.`,
        `${deg(target)}의 양옆 두 장을 정하고 남은 두 장을 바꾸어 놓아 직각삼각형이 ${n(rights)}개인 경우를 모두 골랐다.`,
        `${angleGroup(good.order)}에서 맨 끝의 ${deg(good.order[4])}와 맨 앞의 ${deg(good.order[0])}도 이웃임을 놓쳤다.`,
      ),
      mark(
        `예각삼각형이 ${n(acutes)}개인 배치를 전부 제시하고 ${deg(target)}의 양옆을 읽어 ${answer}를 확인했다.`,
        `${angleGroup(good.order)}에서 예각삼각형의 수와 양옆의 각도가 맞음을 보였다.`,
        `직각삼각형을 가려낸 뒤 둔각삼각형이 $5-${rights}-${acutes}=${5 - rights - acutes}$개인 배치만 골라 ${deg(target)}의 이웃을 확인했다.`,
        `${angleGroup(wrong.order)}에서 예각삼각형은 ${n(wrong.count)}개이므로 조건에 맞지 않는데도 이 배치를 넣었다.`,
      ),
    ],
  };
}

export const angleRing: ReasoningFamily = {
  id: "reasoning-g4-reach-angle-ring",
  grade: "초4",
  difficulty: "심화상",
  section: "2-2-4 삼각형을 각의 크기에 따라 분류하기",
  title: "원 둘레에 놓은 각도 카드",
  insight:
    "두 각의 합으로 나머지 각의 종류를 구별해야 한다. 한 쌍을 이웃하게 놓으면 남은 자리도 달라지므로 마지막과 처음까지 연결하여 다섯 삼각형의 종류를 모두 확인한다.",
  cases: rings.map(arrange),
  solve(content, figure) {
    const [list, r, a, which] = read(
      content,
      /^(\$[1-9]\d?\^\\circ\$(?:, \$[1-9]\d?\^\\circ\$){4})가 적힌 카드 다섯 장을 원 둘레에 놓는다\. 이웃한 두 장마다 거기에 적힌 두 각을 가진 삼각형을 하나씩 그린다\. 이렇게 그린 다섯 삼각형 중 직각삼각형은 (한|두) 개, 예각삼각형은 (한|두|세) 개이다\.\n\n각도가 (가장 작은|작은 쪽에서 두 번째인|가운데인|큰 쪽에서 두 번째인|가장 큰) 카드의 양옆에 놓일 두 각도의 짝을 순서를 구별하지 않고 모두 구하시오\. 각 짝에 맞는 배치를 보이고 다른 짝은 불가능한 이유를 설명하시오\.$/,
      figure,
    );
    const values = list.match(/\d+/g)!.map(Number).sort(bySize);
    check(new Set(values).size === 5 && values.every((x) => x < 90));
    const rank = [
      "가장 작은",
      "작은 쪽에서 두 번째인",
      "가운데인",
      "큰 쪽에서 두 번째인",
      "가장 큰",
    ].indexOf(which);
    const target = values[rank],
      result: string[] = [];
    const others = values.filter((x) => x !== target);
    for (const l of others)
      for (const h of others) {
        if (l >= h) continue;
        const rest = others.filter((x) => x !== l && x !== h);
        // Fix the requested neighbours. Both orders of the two remaining
        // cards are possible; classify each triangle directly by its maximum.
        const possible = [rest, [...rest].reverse()].some((middle) => {
          const row = [target, l, ...middle, h, target];
          let right = 0,
            acute = 0;
          for (let i = 0; i < 5; i++) {
            const x = row[i],
              y = row[i + 1],
              large = Math.max(x, y, 180 - x - y);
            if (large === 90) right++;
            if (large < 90) acute++;
          }
          return (
            right === (r === "한" ? 1 : 2) &&
            acute === ["", "한", "두", "세"].indexOf(a)
          );
        });
        if (possible) result.push(angleGroup([l, h]));
      }
    check(result.length);
    return result.join(", ");
  },
};
