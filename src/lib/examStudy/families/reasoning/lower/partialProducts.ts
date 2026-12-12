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
    ? "세 자리 수의 10배는 적어도 1000이므로 10은 뺀다. "
    : "";
  const short =
    tooSmall.factor === 10
      ? ""
      : `${multiplication(tooSmall.x, tooSmall.factor)}에서 ${tooSmall.x}은 두 자리 수여서 뺀다. `;
  return {
    parameters: { cards, relation, value, tens },
    branch: sum ? "add-rows" : "compare-rows",
    content:
      `숫자 카드 ${cards.join(", ")} 중 두 장을 골라 두 자리 수를 만들고, 어떤 세 자리 수에 이 두 자리 수를 곱했습니다. ` +
      `세 자리 수에 고른 두 카드의 숫자를 각각 곱해서 얻은 두 수의 ${statement} ${value}입니다. ` +
      `처음 구한 곱의 십의 자리 숫자는 ${tens}입니다. 처음 구한 곱은 얼마인지 이유와 함께 쓰세요.`,
    answer,
    steps: [
      `카드 ${example.a}, ${example.b}를 고르면 세 자리 수의 ${example.a}배와 ${example.b}배의 ${statement} 세 자리 수의 ${example.factor}배이다. 따라서 두 숫자의 ${sum ? "합이" : "차가"} 얼마인지 알면 세 자리 수의 몇 배가 ${value}인지 알 수 있다.`,
      `카드 두 장을 고르는 방법은 ${combinations.map((c) => `(${c.a}, ${c.b})`).join(", ")}이고 이에 따른 ${statement} 차례로 ${combinations.map((c) => c.factor).join(", ")}이다. 같은 수를 한 번씩만 쓰면 ${factors.join(", ")}이다.`,
      `${skipTen}${value}을 각각의 수로 나눈 몫은 세 자리 수이고 나머지는 없어야 한다. 나누어떨어지는 경우를 곱셈으로 확인하면 ${exact.map((c) => multiplication(c.x, c.factor)).join(", ")}이다. ${short}이 조건을 만족하는 경우는 ${candidates.join(", ")}이다.`,
      `같은 두 카드를 고르더라도 십의 자리와 일의 자리를 바꾸면 처음 구한 곱이 달라진다. 그래서 남은 카드 짝마다 두 순서를 모두 살펴본다.`,
      `곱셈에서 십의 자리 숫자로 곱한 줄은 한 칸 왼쪽으로 옮긴다. 예를 들어 $${x}\\times${y}$에서는 ${multiplication(x, u)}의 십의 자리 숫자 ${Math.floor((x * u) / 10) % 10}과 ${multiplication(x, t)}의 일의 자리 숫자 ${(x * t) % 10}을 더한다. 합이 ${(Math.floor((x * u) / 10) % 10) + ((x * t) % 10)}이므로 그 합의 일의 자리 숫자 ${tens}이 곱의 십의 자리 숫자이다.`,
      `다른 경우도 같은 방법으로 계산하면 ${choices.map((c) => multiplication(c.x, c.y)).join(", ")}이다. 이 중 십의 자리 숫자가 ${tens}인 것은 ${multiplication(x, y)}뿐이다.`,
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
