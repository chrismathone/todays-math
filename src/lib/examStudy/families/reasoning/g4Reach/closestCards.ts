import { n } from "@/lib/elementary/format";
import { numbers } from "../g4Depth/shared";
import { check, mark, read } from "../g4Medium/common";
import type { ReasoningCase, ReasoningFamily } from "../types";

const positions = ["천", "백", "십", "일"] as const;
type Cards = readonly [
  nonzero: readonly number[],
  smallZeros: 2 | 3,
  shared: (typeof positions)[number],
];
const decks: readonly Cards[] = [
  [[1, 2, 4, 5, 6, 8, 9], 2, "천"],
  [[1, 2, 3, 5, 6, 7, 9], 2, "백"],
  [[1, 3, 4, 6, 7, 8, 9], 2, "십"],
  [[1, 2, 3, 4, 6, 8, 9], 2, "일"],
  [[1, 2, 4, 5, 7, 8], 2, "천"],
  [[1, 2, 3, 5, 6, 9], 2, "백"],
  [[1, 3, 4, 5, 8, 9], 2, "십"],
  [[2, 3, 5, 6, 8, 9], 2, "일"],
  [[1, 2, 4, 6, 7, 9], 3, "천"],
  [[1, 3, 4, 5, 7, 8], 3, "백"],
  [[1, 2, 3, 4, 7, 9], 3, "십"],
  [[2, 3, 5, 7, 8, 9], 3, "일"],
];

function closest([digits, smallZeros, shared]: Cards): ReasoningCase {
  const blanks = 10 - digits.length,
    largeZeros = blanks - smallZeros;
  const cards = [...Array<number>(blanks).fill(0), ...digits];
  const available = positions.filter((place) => place !== shared);
  const leaders = digits.filter((d) => digits.includes(d + 1));
  function place(first: number, free: number[]) {
    let value = first;
    for (const p of positions)
      value = value * 10 + (p === shared ? 0 : free.shift()!);
    return value;
  }
  const trials = leaders.map((d) => {
    const others = digits.filter((k) => k !== d && k !== d + 1);
    const left = others.slice(4 - largeZeros).reverse();
    const right = others.slice(0, 4 - largeZeros);
    const low = place(d, [...left, ...Array<number>(smallZeros - 1).fill(0)]);
    const high = place(d + 1, [
      ...Array<number>(largeZeros - 1).fill(0),
      ...right,
    ]);
    const from = low % 10000,
      to = high % 10000;
    return {
      d,
      low,
      high,
      gap: high - low,
      left,
      right,
      proof: `만의 자리 숫자가 ${n(d)}, ${n(d + 1)}이면 남은 숫자 중 $0$을 빼고 작은 수에 ${numbers(left)}, 큰 수에 ${numbers(right)}을 차례로 넣는다. 두 수는 ${n(low)}, ${n(high)}이다. 다음 만까지 $10000-${from}=${10000 - from}$이고, 거기서 큰 수까지 더 가면 차는 $${10000 - from}+${to}=${high - low}$이다.`,
    };
  });
  check(trials.length > 1);
  const [best, next] = [...trials].sort((a, b) => a.gap - b.gap);
  check(best.gap < next.gap && best.gap < 10000);
  const pairs = leaders.map((d) => `$(${d}, ${d + 1})$`).join(", ");
  const smallPlaces = available.slice(0, 4 - smallZeros).join(", ");
  const largePlaces = available.slice(largeZeros - 1).join(", ");
  const answer = `작은 수는 ${n(best.low)}, 큰 수는 ${n(best.high)}, 두 수의 차는 ${n(best.gap)}`;
  const zeros =
    largeZeros === 1
      ? `큰 수에는 $0$이 더 남지 않는다. 따라서 ${largePlaces}의 자리를 모두 $0$이 아닌 숫자로 채운다.`
      : `큰 수의 남은 $${largeZeros}-1=${largeZeros - 1}$장은 가장 높은 ${available[0]}의 자리에 놓는다. 그러면 ${largePlaces}의 자리가 남는다.`;
  return {
    parameters: { cards, smallZeros, shared },
    branch:
      blanks === 3
        ? "큰 수에는 정해진 자리만 빔"
        : smallZeros === 2
          ? "두 수에서 빈 자리가 하나씩 더 필요함"
          : "작은 수에서 빈 자리가 두 개 더 필요함",
    content: `$0$이 적힌 카드 ${blanks === 3 ? "세" : "네"} 장과 ${numbers(digits)}이 적힌 카드 한 장씩이 있다. 카드를 모두 한 번씩 써서 다섯 자리 수 두 개를 만든다. 두 수 모두 ${shared}의 자리 숫자가 $0$이고, 작은 수에는 $0$이 모두 ${smallZeros === 2 ? "두" : "세"} 개 들어간다.\n\n두 수의 차가 가장 작을 때의 두 수와 그 차를 구하고, 더 작은 차가 나올 수 없는 이유를 설명하시오.`,
    answer,
    steps: [
      `맨 앞에는 $0$이 올 수 없고 나머지 숫자는 모두 한 장씩이므로 두 수의 만의 자리 숫자가 다르다. 두 수 중 어느 쪽이 작은지는 이 자리에서 정해진다.`,
      `만의 자리 숫자의 차가 $2$만 되어도 그 자리가 나타내는 값의 차는 $10000\\times2=20000$이다. 아래 네 자리가 좁힐 수 있는 차는 많아야 $9999-0=9999$이므로 두 수의 차는 아무리 작아도 $20000-9999=10001$이다.`,
      `따라서 만의 자리 숫자의 차가 $1$인 때에 $10001$보다 작은 차가 나오는지 살핀다. 카드에 적힌 ${numbers(digits)}에서 연달아 있는 숫자를 찾으면 작은 수 쪽부터 ${pairs}뿐이다.`,
      `만의 자리 숫자를 정한 뒤에는 작은 수를 키우고 큰 수를 줄일수록 두 수가 가까워진다. 아래 자리가 모두 바뀌어도 더 높은 자리의 숫자가 하나 바뀌는 차이를 메우지 못한다. 따라서 작은 수에서는 높은 자리에 큰 숫자를, 큰 수에서는 높은 자리에 작은 숫자를 놓아야 한다.`,
      `$0$은 ${n(blanks)}장이므로 큰 수에는 $${blanks}-${smallZeros}=${largeZeros}$장이 들어간다. 두 수의 ${shared}의 자리에 한 장씩 놓으면 남은 자리는 높은 쪽부터 ${available.join(", ")}의 자리이다. 작은 수에서 더 써야 할 $0$은 $${smallZeros}-1=${smallZeros - 1}$장이다. 남은 자리 중 가장 낮은 자리부터 $0$을 채우면 ${smallPlaces}의 자리가 남는다. ${zeros}`,
      `작은 수에 들어갈 숫자보다 큰 숫자가 큰 수에 남아 있다면 두 카드를 바꾸어 작은 수를 키우고 큰 수를 줄일 수 있다. 그러므로 만의 자리와 $0$을 제외한 카드 중 큰 것부터 $${4 - smallZeros}$장을 작은 수에 큰 순서로, 나머지 $${4 - largeZeros}$장을 큰 수에 작은 순서로 넣어야 한다.`,
      ...trials.map((t) => t.proof),
      `비교한 차 ${numbers(trials.map((t) => t.gap))} 중 가장 작은 것은 ${n(best.gap)}이고 $${best.gap}<10001$이므로 만의 자리 숫자의 차가 더 큰 경우도 답이 될 수 없다.`,
      `${n(best.low)}, ${n(best.high)}의 ${shared}의 자리에는 모두 $0$이 있고 작은 수에는 $0$이 ${n(smallZeros)}개 있다. $0$은 $${smallZeros}+${largeZeros}=${blanks}$장, 나머지는 만의 자리 ${n(best.d)}, ${n(best.d + 1)}과 두 수에 채운 ${numbers(best.left)}, ${numbers(best.right)}으로 모두 한 장씩 썼다. $${best.low}+${best.gap}=${best.high}$도 맞는다.`,
      `따라서 ${answer}이다.`,
    ],
    methods: [
      mark(
        `만의 자리 숫자의 차가 둘 이상이면 두 수의 차는 $10001$보다 작을 수 없음을 보이고, 차가 $1$인 만의 자리 숫자의 짝으로 ${pairs}만 남겼다.`,
        `${numbers(digits)} 중 서로 다른 두 숫자만 만의 자리에 올 수 있다고 판단했다.`,
        `${n(best.low)}에서 출발해 만의 자리 숫자가 두 번 바뀌기까지 남은 양을 따지고 다른 맨 앞 숫자에서도 아래 네 자리는 $9999$를 넘을 수 없음을 이용했다.`,
        `두 수의 ${shared}의 자리를 비우는 대신 한 수의 맨 앞에 $0$을 놓아도 된다고 보았다.`,
      ),
      mark(
        `${shared}의 자리를 고정한 채 작은 수의 ${smallPlaces}, 큰 수의 ${largePlaces}의 자리에 넣을 숫자와 그 순서를 정하는 까닭을 밝혔다.`,
        `작은 수와 큰 수에 $0$이 각각 ${n(smallZeros)}개, ${n(largeZeros)}개 들어간다고 구했다.`,
        `${shared}의 자리와 만의 자리를 빼고 작은 수에서 높은 자리부터 ${n(4 - smallZeros)}곳, 큰 수에서 낮은 자리부터 ${n(4 - largeZeros)}곳의 순서로 큰 숫자를 먼저 배정했다.`,
        `두 수의 차를 줄이면서 작은 수의 ${available[0]}의 자리에도 남은 $0$을 먼저 놓았다.`,
      ),
      mark(
        `모든 만의 자리 후보에서 가장 작은 차를 비교하고 카드 조건과 $${best.low}+${best.gap}=${best.high}$를 확인했다.`,
        `${n(next.low)}와 ${n(next.high)}의 차가 ${n(next.gap)}임을 구했으나 다른 후보와 비교하지 않았다.`,
        `만의 자리 차가 하나인 짝마다 아래 네 자리가 차를 좁힌 양을 구하고 가장 많이 좁힌 $${best.low % 10000}-${best.high % 10000}=${10000 - best.gap}$을 $10000$에서 뺐다.`,
        `만의 자리 숫자가 하나 차이 나는 ${n(next.low)}, ${n(next.high)}에서 멈춰 더 가까운 두 수를 놓쳤다.`,
      ),
    ],
  };
}

export const closestCards: ReasoningFamily = {
  id: "reasoning-g4-reach-closest-cards",
  grade: "초4",
  difficulty: "심화상",
  section: "1-1-2 다섯 자리 수 알아보기",
  title: "두 수를 만드는 카드 열 장",
  insight:
    "아래 네 자리의 값으로 좁힐 수 있는 차에는 한계가 있다. 만의 자리 후보마다 영을 놓을 위치와 나머지 카드의 배분을 함께 정해야 한다.",
  cases: decks.map(closest),
  solve(content, figure) {
    const [zeros, printed, slot, howMany] = read(
      content,
      /^\$0\$이 적힌 카드 (세|네) 장과 (\$[1-9]\$(?:, \$[1-9]\$){5,6})(?:이|가) 적힌 카드 한 장씩이 있다\. 카드를 모두 한 번씩 써서 다섯 자리 수 두 개를 만든다\. 두 수 모두 ([천백십일])의 자리 숫자가 \$0\$이고, 작은 수에는 \$0\$이 모두 (두|세) 개 들어간다\.\n\n두 수의 차가 가장 작을 때의 두 수와 그 차를 구하고, 더 작은 차가 나올 수 없는 이유를 설명하시오\.$/,
      figure,
    );
    const deck = printed.match(/\d/g)!.map(Number);
    const fixed = "만천백십일".indexOf(slot);
    const need = howMany === "두" ? 2 : 3;
    // Permute the actual deck across ten slots; no restriction on the
    // leading gap or the order of any tail. A tie is not a unique problem.
    const counts = Array<number>(10).fill(0);
    counts[0] = zeros === "세" ? 3 : 4;
    check(deck.length + counts[0] === 10 && new Set(deck).size === deck.length);
    for (const card of deck) counts[card]++;
    check(counts[0] > need);
    let distance = Infinity;
    const solutions = new Set<string>();
    function deal(slot: number, a: number, b: number, zeros: number) {
      if (slot === 5 && zeros !== need) return;
      if (slot === 10) {
        if (a >= b) return;
        const difference = b - a;
        if (difference < distance) {
          distance = difference;
          solutions.clear();
        }
        if (difference === distance)
          solutions.add(
            `작은 수는 $${a}$, 큰 수는 $${b}$, 두 수의 차는 $${difference}$`,
          );
        return;
      }
      const pos = slot % 5;
      for (
        let card = pos === 0 ? 1 : 0;
        card <= (pos === fixed ? 0 : 9);
        card++
      ) {
        if (!counts[card]) continue;
        counts[card]--;
        if (slot < 5)
          deal(slot + 1, 10 * a + card, b, zeros + Number(card === 0));
        else deal(slot + 1, a, 10 * b + card, zeros);
        counts[card]++;
      }
    }
    deal(0, 0, 0, 0);
    check(solutions.size === 1);
    return [...solutions][0];
  },
};
