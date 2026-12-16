import { mark, requireCondition } from "./foundations/shared";
import { response } from "./lessons/shared";
import type { ReasoningFamily } from "./types";

const section = "정수와 유리수";
const tex = String.raw;
type Fraction = readonly [numerator: number, denominator: number];
type Triple = readonly [number, number, number];

function fraction(numerator: number, denominator: number) {
  const minus = numerator < 0 ? "-" : "";
  return tex`${minus}\frac{${Math.abs(numerator)}}{${denominator}}`;
}

function readFractions(content: string) {
  return [...content.matchAll(/\$(-?)\\frac\{(\d+)\}\{(\d+)\}\$/g)].map(
    ([, sign, numerator, denominator]): Fraction => [
      (sign === "-" ? -1 : 1) * Number(numerator),
      Number(denominator),
    ],
  );
}

function distancePrompt(
  lengths: Triple,
  denominator: number,
  distances: readonly [number, number],
  count: number,
) {
  const [a, b, c] = lengths.map((value) => fraction(value, denominator));
  const [ab, bc] = distances.map((value) => fraction(value, denominator));
  return tex`수직선에서 세 점 $\mathrm{A}$, $\mathrm{B}$, $\mathrm{C}$가 나타내는 수를 각각 $a$, $b$, $c$라 하자. 세 점에서 원점까지의 거리는 이 순서대로 $${a}$, $${b}$, $${c}$이다. $\mathrm{A}$와 $\mathrm{B}$ 사이의 거리는 $${ab}$이고, $\mathrm{B}$와 $\mathrm{C}$ 사이의 거리는 $${bc}$이다. 세 수 중 음의 정수는 정확히 $${count}$개이다. 가능한 $(a,b,c)$를 모두 구하고, 다른 경우가 없는 이유를 설명하시오.`;
}

function triple(values: Triple, denominator: number) {
  const coords = values.map((value) =>
    value % denominator === 0
      ? String(value / denominator)
      : fraction(value, denominator),
  );
  return tex`$\left(${coords.join(tex`,\,`)}\right)$`;
}

function distanceAnswer(triples: readonly Triple[], denominator: number) {
  return tex`가능한 $(a,b,c)$는 ${triples.map((values) => triple(values, denominator)).join(", ")}이다.`;
}

function distanceFacts(content: string) {
  const records = readFractions(content);
  const match = /정확히 \$(\d)\$개이다/.exec(content);
  requireCondition(records.length === 5 && match !== null);
  const [[a, d], [b], [c], [ab], [bc]] = records;
  const count = Number(match[1]);
  const lengths: Triple = [a, b, c];
  const distances = [ab, bc] as const;
  requireCondition(
    d > 1 &&
      records.every(([n, m]) => n > 0 && m === d) &&
      new Set(lengths).size === 3 &&
      a % d !== 0 &&
      b % d === 0 &&
      c % d !== 0 &&
      count <= 1 &&
      content === distancePrompt(lengths, d, distances, count),
  );
  return { lengths, distances, denominator: d, count };
}

function negativeIntegerCount(values: Triple, denominator: number) {
  return values.filter((value) => value < 0 && value % denominator === 0)
    .length;
}

function pairReason(
  left: number,
  right: number,
  denominator: number,
  sameSide: boolean,
  displayedDistance: number,
  pair: "AB" | "BC",
) {
  const names =
    pair === "AB"
      ? tex`$\mathrm{A}$와 $\mathrm{B}$`
      : tex`$\mathrm{B}$와 $\mathrm{C}$`;
  const l = fraction(Math.max(left, right), denominator);
  const r = fraction(Math.min(left, right), denominator);
  return tex`${names} 사이의 거리는 원점의 같은 쪽에 있을 때 $${l}-${r}=${fraction(Math.abs(left - right), denominator)}$이고, 서로 다른 쪽에 있을 때 $${l}+${r}=${fraction(left + right, denominator)}$이다. 주어진 거리는 $${fraction(displayedDistance, denominator)}$이므로 두 점은 원점의 ${sameSide ? "같은 쪽" : "서로 다른 쪽"}에 있다.`;
}

const signedDistanceConfigurations: ReasoningFamily = {
  id: "reasoning-m1-lower-integer-rational-signs-from-linked-distances",
  grade: "중1",
  section,
  difficulty: "심화하",
  directSelectionOnly: true,
  title: "원점까지의 거리와 두 점 사이의 거리로 가능한 부호 찾기",
  insight:
    "원점의 같은 쪽과 서로 다른 쪽에서 두 점 사이의 거리가 달라진다. 두 관계로 남는 부호 배치에서 음의 정수 개수로 가능한 배치를 고른다.",
  cases: [3, 4, 5, 6].flatMap((d) =>
    (
      [
        [true, true, 1],
        [true, true, 0],
        [false, false, 1],
        [false, false, 0],
        [true, false, 1],
        [false, true, 0],
      ] as const
    ).map(([abSame, bcSame, count], index) => {
      const [a, b, c] = [d + 1, ((index % 2) + 2) * d, 3 * d + 1] as const;
      const lengths = [a, b, c] as const;
      const ab = abSame ? Math.abs(a - b) : a + b;
      const bc = bcSame ? Math.abs(b - c) : b + c;
      const negativeA: Triple = [
        -a,
        abSame ? -b : b,
        abSame === bcSame ? -c : c,
      ];
      const positiveA: Triple = [-negativeA[0], -negativeA[1], -negativeA[2]];
      const candidates = [negativeA, positiveA];
      const possible = candidates.filter(
        (values) => negativeIntegerCount(values, d) === count,
      );
      const found = distanceAnswer(possible, d);
      return {
        parameters: { lengths, denominator: d, distances: [ab, bc], count },
        branch:
          abSame === bcSame ? "A와 C의 부호가 같음" : "A와 C의 부호가 다름",
        content: distancePrompt(lengths, d, [ab, bc], count),
        ...response(
          found,
          "두 점이 원점의 같은 쪽에 있으면 두 점 사이의 거리는 각각 원점까지 잰 거리의 차이다. 서로 다른 쪽에 있으면 원점을 지나므로 두 거리의 합이다.",
          mark(
            pairReason(a, b, d, abSame, ab, "AB") +
              " " +
              pairReason(b, c, d, bcSame, bc, "BC"),
            "한 쌍에 대해 원점의 같은 쪽인지 서로 다른 쪽인지 거리를 근거로 판단했다.",
            "가능한 부호를 주고 수직선에서 두 거리를 각각 계산하여 비교해도 된다.",
            "점의 부호에 관계없이 원점까지 잰 두 거리를 항상 더하거나 항상 뺐다.",
          ),
          mark(
            tex`$\mathrm{A}$가 원점의 왼쪽에 있으면 두 관계에 따라 좌표는 ${triple(negativeA, d)}이다. $\mathrm{A}$가 원점의 오른쪽에 있으면 세 좌표의 부호가 모두 반대이므로 ${triple(positiveA, d)}이다. 세 점의 원점까지의 거리가 모두 양수이므로 $\mathrm{A}$가 원점에 있는 경우는 없다.`,
            "두 쌍의 관계를 이어 가능한 부호 배치 하나를 바르게 구했다.",
            "각 점의 두 후보에 대하여 거리를 확인하고 조건을 통과한 배치 두 개를 남겨도 된다.",
            "한 점의 부호만 바꾼 배치도 두 거리 조건을 만족한다고 했다.",
          ),
          mark(
            tex`$|b|=${fraction(b, d)}=${b / d}$이므로 $b$는 정수이다. $|a|$와 $|c|$는 분자가 분모로 나누어떨어지지 않으므로 $a$와 $c$는 정수가 아니다. 앞에서 구한 두 배치의 음의 정수는 차례로 $${negativeIntegerCount(negativeA, d)}$개와 $${negativeIntegerCount(positiveA, d)}$개이다. 정확히 $${count}$개인 배치만 남긴다.`,
            "정수인 좌표를 바르게 골랐으나 두 배치에서 그 좌표의 부호를 모두 확인하지 않았다.",
            "두 배치에서 음수에 표시한 뒤 정수만 골라 그 개수를 확인해도 된다.",
            "정수가 아닌 음의 유리수도 음의 정수로 셌다.",
          ),
          found,
        ),
      };
    }),
  ),
  solve(content, figure) {
    requireCondition(figure === undefined);
    const {
      lengths: [a, b, c],
      distances: [ab, bc],
      denominator,
      count,
    } = distanceFacts(content);
    const matches: Triple[] = [];
    for (const x of [-a, a]) {
      for (const y of [-b, b]) {
        for (const z of [-c, c]) {
          if (
            Math.abs(x - y) === ab &&
            Math.abs(y - z) === bc &&
            negativeIntegerCount([x, y, z], denominator) === count
          )
            matches.push([x, y, z]);
        }
      }
    }
    requireCondition(matches.length === 1);
    return distanceAnswer(matches, denominator);
  },
  methodEvidence(content) {
    distanceFacts(content);
    return [
      ["같은 쪽에 있을 때", "서로 다른 쪽에 있을 때", "주어진 거리는"],
      ["원점의 왼쪽", "원점의 오른쪽", "부호가 모두 반대"],
      ["$b$는 정수", "정확히", "배치만 남긴다"],
    ];
  },
};

const boxes = ["가", "나", "다"] as const;
const labels = [
  "정수",
  "정수가 아닌 양의 유리수",
  "정수가 아닌 음의 유리수",
] as const;
type Swap = readonly [number, number];

function category([n, d]: Fraction) {
  if (n % d === 0) return 0;
  return n > 0 ? 1 : 2;
}

function cardList(cards: readonly Fraction[]) {
  return cards.map(([n, d]) => tex`$${fraction(n, d)}$`).join(", ");
}

function swapPrompt(cards: readonly Fraction[]) {
  const groups = boxes.map(
    (box, i) =>
      tex`${box} 상자(${labels[i]})에 들어 있는 수는 ${cardList(cards.slice(2 * i, 2 * i + 2))}이다.`,
  );
  return tex`분류 이름이 붙은 상자 세 개에 수 카드가 두 장씩 들어 있다.
${groups.join("\n")}
한 번 교환할 때 서로 다른 두 상자에서 카드 한 장씩을 골라 서로 바꾼다. 이 방법으로 모든 카드가 알맞은 상자에 들어가게 할 수 있는지 판단하시오. 가능하면 교환 횟수의 최솟값과 그 방법을 쓰고, 불가능하면 그 이유를 설명하시오.`;
}

function swapAnswer(count: number | undefined) {
  return count === undefined
    ? "교환만으로는 모든 카드를 알맞게 분류할 수 없다."
    : tex`모든 카드를 알맞게 분류할 수 있고, 교환 횟수의 최솟값은 $${count}$회이다.`;
}

function readSwap(content: string) {
  const cards = readFractions(content);
  requireCondition(
    cards.length === 6 &&
      cards.every(
        ([numerator, denominator]) =>
          Math.abs(numerator) <= 100 && denominator >= 2 && denominator <= 12,
      ) &&
      cards.every(([numerator, denominator], index) =>
        cards
          .slice(0, index)
          .every(([n, d]) => n * denominator !== numerator * d),
      ) &&
      content === swapPrompt(cards),
  );
  return cards;
}

function showSwaps(cards: readonly Fraction[], swaps: readonly Swap[]) {
  const order = [...cards];
  return swaps
    .map(([a, b]) => {
      const first = order[a];
      const second = order[b];
      [order[a], order[b]] = [second, first];
      return tex`${boxes[Math.floor(a / 2)]} 상자의 $${fraction(...first)}$ 카드와 ${boxes[Math.floor(b / 2)]} 상자의 $${fraction(...second)}$ 카드를 서로 바꾼다.`;
    })
    .join(" 이어서 ");
}

const sortWithCardSwaps: ReasoningFamily = {
  id: "reasoning-m1-lower-integer-rational-classification-swaps",
  grade: "중1",
  section,
  difficulty: "심화하",
  directSelectionOnly: true,
  title: "유리수 분류를 바르게 고치는 최소 교환 횟수",
  insight:
    "수의 부호와 정수 여부로 올바른 상자를 정한다. 상자별 카드 수가 유지됨을 이용해 가능성을 판단하고, 잘못 놓인 카드 수와 실제 교환 순서로 최소성을 증명한다.",
  cases: [3, 4, 5, 6].flatMap((d) =>
    (
      [
        { layout: [0, 2, 1, 3, 4, 5], swaps: [[1, 2]] },
        { layout: [0, 1, 2, 4, 3, 5], swaps: [[3, 4]] },
        {
          layout: [0, 2, 3, 4, 5, 1],
          swaps: [
            [1, 5],
            [3, 5],
          ],
        },
        {
          layout: [0, 4, 2, 1, 3, 5],
          swaps: [
            [1, 3],
            [3, 4],
          ],
        },
        { layout: [0, 2, 3, 4, 5, 1], extraInteger: 5 },
        { layout: [0, 4, 2, 1, 3, 5], extraInteger: 3 },
      ] as const
    ).map((arrangement) => {
      const { layout } = arrangement;
      const source: readonly Fraction[] = [
        [-2 * d, d],
        [0, d + 1],
        [d + 1, d],
        [
          "extraInteger" in arrangement && arrangement.extraInteger === 3
            ? 3 * d
            : 2 * d - 1,
          d,
        ],
        [-1, d + 1],
        [
          "extraInteger" in arrangement && arrangement.extraInteger === 5
            ? -3 * d
            : -(3 * d + 1),
          d,
        ],
      ];
      const swaps = "swaps" in arrangement ? arrangement.swaps : undefined;
      const cards = layout.map((i) => source[i]);
      const groups = labels.map((_, i) =>
        cards.filter((card) => category(card) === i),
      );
      const wrong = cards.filter(
        (card, i) => category(card) !== Math.floor(i / 2),
      ).length;
      const found = swapAnswer(swaps?.length);
      const integers = groups[0]
        .map(
          ([n, denominator]) =>
            tex`$${fraction(n, denominator)}=${n / denominator}$`,
        )
        .join(", ");
      return {
        parameters: { cards },
        branch: swaps
          ? swaps.length === 1
            ? "한 번 교환으로 고칠 수 있음"
            : "세 상자를 거쳐 두 번 교환해야 함"
          : "정수 카드가 두 장을 넘음",
        content: swapPrompt(cards),
        ...response(
          found,
          "분모가 양수이므로 분자의 부호로 양수와 음수를 구별한다. 분자가 분모로 나누어떨어지는 수는 정수이고, 나머지는 정수가 아닌 유리수이다.",
          mark(
            tex`정수인 카드는 ${integers}이다. 정수가 아닌 양의 유리수 카드는 ${cardList(groups[1])}이고, 정수가 아닌 음의 유리수 카드는 ${cardList(groups[2])}이다.`,
            "정수 카드 전체를 바르게 찾았거나, 정수가 아닌 카드 전체를 부호대로 나누었다.",
            "약분하거나 소수로 바꾸어 수의 종류를 판정해도 된다.",
            "분수 꼴이라는 이유로 정수가 아니라고 하거나 $0$을 양수 또는 음수로 분류했다.",
          ),
          mark(
            swaps
              ? tex`각 분류에 해당하는 카드는 두 장씩이고 처음에 잘못 놓인 카드는 $${wrong}$장이다. 한 번 교환하면 카드 두 장의 위치만 바뀌므로, ${wrong === 2 ? "한 번은 교환해야 한다" : "한 번으로는 모든 카드를 바로 놓을 수 없다"}.`
              : tex`교환할 때 각 상자는 한 장을 내주고 한 장을 받는다. 따라서 가 상자에 들어 있는 카드는 계속 두 장이다. 그런데 가 상자에 들어가야 하는 정수 카드는 $${groups[0].length}$장이다.`,
            swaps
              ? "잘못 놓인 카드 수와 한 번에 위치가 바뀌는 카드 수 중 하나를 바르게 밝혔다."
              : "가 상자의 카드 수가 유지된다는 사실과 정수 카드의 개수 중 하나를 바르게 밝혔다.",
            swaps
              ? "각각의 카드가 어디로 가야 하는지 적어서 필요한 교환의 하한을 설명해도 된다."
              : "세 상자에 필요한 카드 수와 실제 들어갈 수 있는 카드 수를 비교해도 된다.",
            swaps
              ? "한 번의 교환으로 세 장의 위치를 바꿀 수 있다고 했다."
              : "교환하면서 한 상자에 카드 세 장을 모아도 된다고 했다.",
          ),
          mark(
            swaps
              ? showSwaps(cards, swaps) +
                  " 그 결과 모든 카드가 분류 이름에 맞는 상자에 들어간다."
              : "가 상자에는 정수 카드를 모두 넣을 수 없으므로 교환을 아무리 많이 해도 분류를 바르게 할 수 없다.",
            swaps?.length === 1
              ? "서로 바꿔야 하는 카드 두 장을 찾았으나 어느 상자에서 교환하는지 적지 않았다."
              : swaps
                ? "아직 분류가 끝나지는 않았으나 올바른 교환을 하나 제시했다."
                : "가 상자에 넣을 수 없는 정수 카드가 남는다고 밝혔으나 교환을 반복해도 해결되지 않음을 설명하지 않았다.",
            swaps
              ? "같은 최소 횟수를 사용하는 다른 교환 순서도 결과가 바르면 인정한다."
              : "정수 카드 한 장이 반드시 다른 상자에 남는다고 설명해도 된다.",
            swaps
              ? "같은 상자 안에서 순서만 바꾸었거나 교환한 뒤에도 맞지 않는 카드가 남았다."
              : "한두 가지 교환만 시험해 보고 모든 방법이 불가능하다고 판단했다.",
          ),
          found,
        ),
      };
    }),
  ),
  solve(content, figure) {
    requireCondition(figure === undefined);
    const initial = readSwap(content).map(category);
    const states = [{ categories: initial, swaps: 0 }];
    const visited = new Set([initial.join("")]);
    for (const state of states) {
      if (
        state.categories.every(
          (group, index) => group === Math.floor(index / 2),
        )
      ) {
        return swapAnswer(state.swaps);
      }
      for (let a = 0; a < initial.length; a++) {
        for (let b = (Math.floor(a / 2) + 1) * 2; b < initial.length; b++) {
          const next = [...state.categories];
          const moved = next[a];
          next[a] = next[b];
          next[b] = moved;
          const key = next.join("");
          if (visited.has(key)) continue;
          visited.add(key);
          states.push({ categories: next, swaps: state.swaps + 1 });
        }
      }
    }
    return swapAnswer(undefined);
  },
  methodEvidence(content) {
    const cards = readSwap(content);
    const feasible = cards.filter((card) => category(card) === 0).length === 2;
    return [
      ["정수인 카드", "정수가 아닌 양의 유리수", "정수가 아닌 음의 유리수"],
      feasible
        ? ["잘못 놓인 카드", "카드 두 장"]
        : ["한 장을 내주고", "두 장이다"],
      feasible
        ? ["카드를 서로 바꾼다", "모든 카드"]
        : ["모두 넣을 수 없으므로", "분류를 바르게 할 수 없다"],
    ];
  },
};

export const m1LowerIntegerRational = [
  signedDistanceConfigurations,
  sortWithCardSwaps,
];
