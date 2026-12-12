import type { ReasoningCase } from "../types";
import { multiplication, pairs } from "./cards";

type ProductClues = readonly [
  cards: number[],
  relation: "합" | "차",
  value: number,
  tens: number,
];

// One pair would also give the requested tens digit with a TWO-digit
// multiplicand. The hundreds place really has to be checked.
const clues: readonly ProductClues[] = [
  [[1, 2, 3, 5], "합", 525, 0],
  [[1, 3, 4, 8], "차", 616, 8],
  [[1, 2, 3, 5], "합", 640, 4],
  [[1, 2, 5, 7], "차", 474, 0],
  [[1, 2, 3, 7], "합", 780, 8],
  [[1, 2, 6, 9], "차", 456, 8],
  [[1, 2, 4, 6], "합", 720, 1],
  [[1, 2, 7, 9], "차", 672, 9],
  [[1, 3, 4, 5], "합", 882, 1],
  [[1, 3, 4, 9], "차", 552, 7],
  [[1, 3, 4, 6], "합", 740, 0],
  [[1, 3, 6, 7], "차", 594, 2],
  [[1, 3, 4, 6], "합", 640, 9],
  [[1, 4, 8, 9], "차", 784, 6],
  [[1, 2, 4, 6], "합", 780, 8],
  [[1, 5, 7, 8], "차", 372, 5],
];

function partialCase([
  cards,
  relation,
  value,
  tens,
]: ProductClues): ReasoningCase {
  const sum = relation === "합";
  const combinations = pairs(cards).map(([a, b]) => {
    const factor = sum ? a + b : b - a;
    return { a, b, factor, x: value / factor };
  });
  const factors = [...new Set(combinations.map((c) => c.factor))].sort(
    (a, b) => a - b,
  );
  const exact = combinations.filter(({ x }) => Number.isInteger(x));
  const orders = exact.flatMap(({ a, b, x, factor }) =>
    [a, b].map((t) => {
      const u = t === a ? b : a;
      const carry = Math.floor(((x % 10) * u) / 10);
      const column = carry + (Math.floor(x / 10) % 10) * u + (x % 10) * t;
      return { x, t, u, factor, y: 10 * t + u, digit: column % 10 };
    }),
  );
  const choices = orders.filter(({ x }) => x >= 100);
  const hit = choices.filter((c) => c.digit === tens);
  if (hit.length !== 1) throw new Error("곱이 하나로 정해지지 않습니다.");
  const { x, t, u, y, factor } = hit[0]!;
  const tooSmall = orders.find(
    (c) => c.x < 100 && c.digit === tens && c.x * c.y !== x * y,
  )!;
  const example = combinations[0]!;
  const candidates = exact
    .filter((c) => c.x >= 100)
    .map((c) => `${c.x}(카드 ${c.a}, ${c.b})`);
  const answer = String(x * y);
  const statement = sum ? "합은" : "차는";
  const skipTen = factors.includes(10)
    ? "세 자리 수의 10배는 적어도 1000이므로 10은 뺍니다. "
    : "";
  const short =
    tooSmall.factor === 10
      ? ""
      : `${multiplication(tooSmall.x, tooSmall.factor)}에서 ${tooSmall.x}은 두 자리 수여서 뺍니다. `;
  return {
    parameters: { cards, relation, value, tens },
    branch: sum ? "add-rows" : "compare-rows",
    content:
      `숫자 카드 ${cards.join(", ")} 중 두 장을 골라 두 자리 수를 만들고, 어떤 세 자리 수에 이 두 자리 수를 곱했습니다. ` +
      `세 자리 수에 고른 두 카드의 숫자를 각각 곱해서 얻은 두 수의 ${statement} ${value}입니다. ` +
      `처음 구한 곱의 십의 자리 숫자는 ${tens}입니다. 처음 구한 곱은 얼마인지 이유와 함께 쓰세요.`,
    answer,
    steps: [
      `카드 ${example.a}, ${example.b}를 고르면 세 자리 수의 ${example.a}배와 ${example.b}배의 ${statement} 세 자리 수의 ${example.factor}배입니다. 이처럼 두 숫자의 ${sum ? "합이" : "차가"} 얼마인지에 따라 몇 배인지 정해집니다.`,
      `카드 두 장에 적힌 수의 ${statement} ${factors.join(", ")} 중 하나입니다. ${skipTen}${value}을 앞에서 찾은 한 자리 수로 각각 나누어 나머지가 없고 몫이 세 자리인 경우를 찾습니다. ${short}남는 경우는 ${candidates.join(", ")}입니다.`,
      `십의 자리 숫자로 곱한 줄은 한 칸 왼쪽으로 옮깁니다. 예를 들어 $${x}\\times${y}$에서는 ${multiplication(x, u)}의 십의 자리 숫자와 ${multiplication(x, t)}의 일의 자리 숫자를 더합니다. 합이 ${(Math.floor((x * u) / 10) % 10) + ((x * t) % 10)}이므로 곱의 십의 자리 숫자는 ${tens}입니다.`,
      `각각 두 순서를 모두 살펴보면 ${choices.map((c) => `$${c.x}\\times${c.y}$`).join(", ")}에서 곱의 십의 자리 숫자는 차례로 ${choices.map((c) => c.digit).join(", ")}입니다. 따라서 처음 구한 곱은 ${multiplication(x, y)}입니다.`,
    ],
    methods: [
      {
        full: `두 숫자의 ${relation}에 따라 몇 배를 해야 ${value}이 되는지 따져 가능한 세 자리 수와 카드 짝을 모두 찾는다.`,
        partial: `세 자리 수가 ${x}인 ${factor}배의 경우를 찾거나, ${tooSmall.x}처럼 두 자리인 몫을 제외한다.`,
        alternative: `${value}을 나머지 없이 나누는 한 자리 수부터 찾고, 두 숫자의 ${sum ? "합이" : "차가"} 그 수와 같은 카드를 거꾸로 찾는다.`,
        error: `${tooSmall.x}도 ${tooSmall.factor}배 하면 ${value}이 된다는 이유로 세 자리 수 후보에 넣는다.`,
      },
      {
        full: `카드 순서를 바꾼 경우까지 비교하여 곱의 십의 자리 숫자가 ${tens}인 식이 $${x}\\times${y}$뿐임을 설명한다.`,
        partial: `${multiplication(x, u)}에서 십의 자리 숫자를 맞히거나 카드 한 쌍의 두 순서를 바르게 비교한다.`,
        alternative: `${choices.length}가지 곱을 각각 세로셈으로 끝까지 구하고 십의 자리 숫자를 비교한다.`,
        error: `${x}에 ${u}를 곱할 때 일의 자리에서 십의 자리로 올리는 ${Math.floor(((x % 10) * u) / 10)}을 빠뜨린다.`,
      },
    ],
  };
}

export const partialProductCases = clues.map(partialCase);
