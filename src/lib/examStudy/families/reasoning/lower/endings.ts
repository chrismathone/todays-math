import type { ReasoningCase } from "../types";
import { multiplication, pairs } from "./cards";

type EndingClues = readonly [
  cards: number[],
  ending: string,
  goal: "큰" | "작은",
];

// Two different units pairs survive in every row. If there is a zero, some
// surviving endings can only be the tail of the three-digit factor.
const clues: readonly EndingClues[] = [
  [[0, 1, 2, 3, 6, 9], "88", "작은"],
  [[1, 2, 3, 5, 6, 9], "28", "큰"],
  [[1, 2, 3, 6, 7, 9], "48", "작은"],
  [[0, 1, 2, 3, 7, 8], "34", "큰"],
  [[0, 1, 2, 6, 7, 9], "14", "작은"],
  [[1, 3, 4, 5, 6, 7], "98", "큰"],
  [[1, 2, 6, 7, 8, 9], "04", "작은"],
  [[0, 1, 3, 6, 8, 9], "54", "큰"],
  [[0, 1, 4, 7, 8, 9], "56", "작은"],
  [[1, 4, 5, 7, 8, 9], "86", "큰"],
  [[1, 3, 4, 5, 7, 8], "52", "작은"],
  [[0, 2, 3, 4, 5, 6], "52", "큰"],
  [[0, 2, 3, 4, 5, 7], "65", "작은"],
  [[2, 3, 4, 5, 6, 9], "52", "큰"],
  [[2, 3, 4, 5, 6, 9], "35", "작은"],
  [[0, 2, 3, 4, 7, 8], "94", "큰"],
];

function endingCase([cards, ending, goal]: EndingClues): ReasoningCase {
  const min = goal === "작은";
  const select = min ? Math.min : Math.max;
  const tens = Number(ending[0]),
    units = Number(ending[1]);
  const unitsPairs = pairs(cards).filter(([u, v]) => (u * v) % 10 === units);
  const groups = unitsPairs.map(([u, v]) => {
    const remaining = cards.filter((n) => n !== u && n !== v);
    const carry = Math.floor((u * v) / 10);
    const first = remaining.map((a) => (carry + a * v) % 10);
    const needed = first.map((digit) => (tens + 10 - digit) % 10);
    // Keep the unit digits in this order until the hundreds card is chosen:
    // interchanging the two suffixes cannot affect the final two digits.
    const options = remaining.flatMap((a, i) =>
      remaining
        .filter((b) => a !== b && (b * u) % 10 === needed[i])
        .map((b) => {
          const left = a * 10 + u,
            right = b * 10 + v;
          const hundreds = select(
            ...remaining.filter((h) => h && h !== a && h !== b),
          );
          const y =
            left < 10 || right < 10
              ? Math.max(left, right)
              : select(left, right);
          const x = 100 * hundreds + (left === y ? right : left);
          return { pair: `(${a}${u}, ${b}${v})`, x, y };
        }),
    );
    const description =
      `(${u}, ${v})에서는 ${carry}이 올라옵니다. ${u} 앞에 ${remaining.join(", ")} 순으로 놓고 그 숫자의 ${v}배를 올린 수에 더하면 끝은 차례로 ${first.join(", ")}입니다. ` +
      `${v} 앞 숫자의 ${u}배는 각각 ${needed.join(", ")}로 끝나야 하므로 남은 카드로 만들 수 있는 짝은 ${options.map((o) => o.pair).join(", ")}입니다.`;
    return { carry, options, description };
  });
  const options = groups.flatMap((g) => g.options);
  const best = select(...options.map(({ x, y }) => x * y));
  const winner = options.find(({ x, y }) => x * y === best)!;
  const unitList = unitsPairs.map(([a, b]) => `(${a}, ${b})`).join(", ");
  const pairList = options.map((o) => o.pair).join(", ");
  const zero = options.find((o) => o.x % 100 < 10);
  const [u, v] = unitsPairs[0]!;
  const which = min ? "작게" : "크게";
  // A worked column anchors the digit lists, using two ordinary two-digit numbers.
  const sample = options.find((o) => o.x % 100 >= 10)!;
  const left = sample.x % 100,
    right = sample.y;
  const a = Math.floor(left / 10),
    b = Math.floor(right / 10);
  const c = left % 10,
    d = right % 10;
  const carry = Math.floor((c * d) / 10);
  return {
    parameters: { cards, ending, goal },
    branch: `${min ? "min" : "max"}-${zero ? "zero" : "nonzero"}`,
    content:
      `숫자 카드 ${cards.join(", ")} 중 다섯 장을 골라 한 번씩 사용하여 세 자리 수와 두 자리 수를 하나씩 만듭니다. ` +
      `두 수를 곱한 값의 끝 두 자리가 ${ending}일 때, 만들 수 있는 가장 ${goal} 곱을 구하고 그 까닭을 설명하세요.`,
    answer: String(best),
    steps: [
      `일의 자리끼리 곱해서 끝이 ${units}인 짝은 ${unitList}입니다. 백의 자리의 값에 어떤 수를 곱해도 끝이 00이므로 두 수의 끝 두 자리씩만 먼저 정해 봅니다.`,
      `십의 자리에는 일의 자리에서 올라온 수와 두 번의 곱셈 결과가 모입니다. 예를 들어 $${left}\\times${right}$에서 ${multiplication(c, d)}이므로 ${carry}이 올라옵니다. 여기에 ${multiplication(a, d)}, ${multiplication(b, c)}의 결과를 더하면 $${carry}+${a * d}+${b * c}=${carry + a * d + b * c}$이므로 십의 자리 숫자는 ${tens}입니다.`,
      ...groups.map((g) => g.description),
      `끝 두 자리끼리 곱한 값은 두 수를 서로 바꾸어도 같습니다. 여기에 백의 자리의 값과 두 자리 수를 곱한 만큼이 더해집니다. 그러므로 남은 두 장 중 ${zero ? "0이 아닌 " : ""}가장 ${goal} 숫자를 백의 자리에 놓고, 두 자리 수로는 더 ${goal} 쪽을 고릅니다.` +
        (zero
          ? ` 다만 0${zero.x % 10}처럼 0으로 시작하면 두 자리 수가 될 수 없으므로 세 자리 수의 끝에 놓습니다.`
          : ""),
      `각 짝에서 곱을 가장 ${which} 만드는 식은 ${options.map((o) => multiplication(o.x, o.y)).join(", ")}입니다. 따라서 가장 ${goal} 곱은 ${best}입니다.`,
    ],
    methods: [
      {
        full: `일의 자리 짝이 ${unitList}뿐임을 보이고 백의 자리가 끝 두 자리 ${ending}에 영향을 주지 않는 까닭을 설명한다.`,
        partial: `${multiplication(u, v)}에서 곱의 일의 자리가 ${units}인 짝 하나를 찾는다.`,
        alternative: `일의 자리 두 장을 고른 뒤 남은 네 장을 놓는 순서를 빠짐없이 바꾸어 곱의 끝이 ${ending}인지 확인한다.`,
        error: `일의 자리 곱이 ${units}와 똑같아야 한다고 보아 ${multiplication(u, v)} 같은 경우를 빼 버린다.`,
      },
      {
        full: `십의 자리로 올라오는 수와 양쪽에서 곱해 더하는 수를 따져 끝 두 자리의 짝이 ${pairList}뿐임을 보인다.`,
        partial: `${winner.pair}에서 끝 두 자리가 ${ending}이 되는 계산을 보이지만 다른 짝을 놓친다.`,
        alternative: `일의 자리 짝마다 남은 네 장에서 십의 자리 두 장을 순서대로 고르는 12가지를 직접 곱해 끝이 ${ending}인지 확인한다.`,
        error: `일의 자리 ${u}, ${v}에서 십의 자리로 올리는 ${groups[0]!.carry}을 빠뜨린다.`,
      },
      {
        full: `각 짝에서 백의 자리와 곱할 두 자리 수를 정한 까닭을 밝히고 ${options.length}가지 곱을 비교해 ${multiplication(winner.x, winner.y)}을 고른다.`,
        partial: `${winner.pair}에서 ${multiplication(winner.x, winner.y)}을 구하지만 다른 배치와 비교하지 않는다.`,
        alternative: `${pairList} 각각에서 백의 자리와 두 수의 순서를 바꿔 가며 가능한 식을 모두 계산해 비교한다.`,
        error: zero
          ? `0${zero.x % 10}도 두 자리 수로 보거나 0을 백의 자리에 놓는다.`
          : `$${winner.x}\\times${winner.y}$에서 백의 자리 숫자 ${Math.floor(winner.x / 100)}을 ${winner.y} 앞에 옮겨도 곱이 같다고 본다.`,
      },
    ],
  };
}

export const endingCases = clues.map(endingCase);
