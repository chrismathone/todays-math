import type { ReasoningCase } from "../types";

type CrossClues = readonly [
  yellow: number,
  blue: number,
  relation: "합" | "차",
  value: number,
];

// Sums already force two-digit dividends. For differences, the two-digit
// condition removes actual solutions, and both orders must be considered.
const clues: readonly CrossClues[] = [
  [5, 8, "합", 45],
  [5, 7, "차", 4],
  [7, 9, "합", 68],
  [4, 7, "차", 9],
  [9, 5, "합", 52],
  [7, 9, "차", 2],
  [8, 5, "합", 51],
  [5, 9, "차", 20],
  [4, 9, "합", 60],
  [7, 5, "차", 8],
  [9, 7, "합", 84],
  [7, 4, "차", 12],
  [5, 9, "합", 58],
  [9, 5, "차", 24],
  [9, 7, "합", 58],
  [9, 7, "차", 2],
];

function crossedCase([
  yellow,
  blue,
  relation,
  value,
]: CrossClues): ReasoningCase {
  const sum = relation === "합";
  const intro = sum
    ? `노란 카드와 파란 카드에 쓴 두 수의 합은 ${value}입니다.`
    : `노란 카드와 파란 카드에 두 자리 수를 하나씩 썼습니다. 두 수의 차는 ${value}입니다.`;
  const start = sum ? 0 : 1;
  const yFactor = sum ? yellow + 1 : yellow - 1;
  const bFactor = sum ? blue + 1 : blue - 1;
  const yParts = Array.from(
    { length: blue - start },
    (_, i) => yFactor * (i + start),
  );
  const bParts = Array.from(
    { length: yellow - start },
    (_, i) => bFactor * (i + start),
  );
  // Transfer the two leftovers (sum) or take the same amount away from
  // both cards (difference). Match the resulting two short lists.
  const matches = yParts.flatMap((left) =>
    bParts
      .filter(
        (right) => (sum ? left + right : Math.abs(left - right)) === value,
      )
      .map((right) => {
        const q = left / yFactor,
          r = right / bFactor;
        return { left, right, q, r, y: yellow * q + r, b: blue * r + q };
      }),
  );
  const valid = matches.filter(({ y, b }) => sum || (y >= 10 && b >= 10));
  const example = valid.find(({ q, r }) => q !== r)!;
  const answer = valid.map(({ y }) => y).join(", ");
  const pairs = matches
    .map(({ left, right }) => `(${left}, ${right})`)
    .join(", ");
  const cards = valid.map(({ y, b }) => `(${y}, ${b})`).join(", ");
  const ruledOut = matches.filter((p) => !valid.includes(p));
  const limit = !ruledOut.length
    ? ""
    : ` ${ruledOut.map(({ y, b }) => `(${y}, ${b})`).join(", ")}에는 한 자리 수가 있어 뺍니다.`;
  const first = sum
    ? "나머지는 0일 수도 있습니다."
    : "두 자리 수를 한 자리 수로 나누면 몫이 0일 수 없습니다.";
  return {
    parameters: { yellow, blue, relation, value },
    branch: sum ? "exchange" : "subtract-both",
    content:
      `${intro} 노란 카드의 수를 ${yellow}로 나누고 파란 카드의 수를 ${blue}로 나누었습니다. ` +
      "노란 쪽의 몫은 파란 쪽의 나머지와 같고, 노란 쪽의 나머지는 파란 쪽의 몫과 같습니다. " +
      "노란 카드에 쓸 수 있는 수를 모두 구하고, 빠짐없이 찾은 까닭을 설명하세요.",
    answer,
    steps: [
      `${first} 각 몫은 다른 쪽의 나머지라서 그쪽의 나누는 수보다 작습니다. 노란 쪽의 몫은 ${start}부터 ${blue - 1}까지, 파란 쪽의 몫은 ${start}부터 ${yellow - 1}까지 살펴보면 됩니다.`,
      sum
        ? `두 수를 합칠 때 나머지만 서로 바꾸어 더해도 합은 같습니다. 노란 몫의 ${yellow}배에 파란 쪽 나머지를 더하면 노란 몫이 한 번 더 들어가 ${yFactor}배가 됩니다. 파란 쪽도 같은 까닭으로 파란 몫의 ${bFactor}배가 됩니다.`
        : `두 수에서 두 몫의 합만큼씩 빼도 차는 같습니다. 노란 수에서 파란 몫을 빼면 나머지가 없어져 노란 몫의 ${yellow}배가 됩니다. 노란 몫까지 빼면 ${yFactor}배가 남습니다. 파란 쪽도 마찬가지로 파란 몫의 ${bFactor}배가 남습니다.`,
      `노란 쪽은 ${yParts.join(", ")}이고 파란 쪽은 ${bParts.join(", ")}입니다. 노랑, 파랑 순으로 짝을 지어 ${sum ? `합이 ${value}인` : `어느 쪽이 더 크든 차가 ${value}인`} 짝을 모두 찾으면 ${pairs}입니다.`,
      `예를 들어 (${example.left}, ${example.right})에서 두 몫은 각각 ${example.q}, ${example.r}입니다. 다른 쪽의 몫을 나머지로 쓰면 노란 수는 $${yellow}\\times${example.q}+${example.r}=${example.y}$, 파란 수는 $${blue}\\times${example.r}+${example.q}=${example.b}$입니다.`,
      `이렇게 모든 짝에서 원래 수를 구합니다.${limit} 가능한 두 수는 노랑, 파랑 순으로 ${cards}이므로 노란 카드에 쓸 수 있는 수는 ${answer}입니다.`,
    ],
    methods: [
      {
        full: `다른 쪽의 나머지와 연결해 노란 몫은 ${start}부터 ${blue - 1}까지, 파란 몫은 ${start}부터 ${yellow - 1}까지 조사하면 충분함을 보인다.`,
        partial: `노란 몫이 ${blue}보다 작아야 하는 까닭 등 한쪽의 범위만 바르게 설명한다.`,
        alternative: sum
          ? `합이 ${value}인 두 수를 노란 수가 0인 경우부터 ${value}인 경우까지 차례로 놓아 빠짐없이 조사한다.`
          : `작은 수를 10부터 ${99 - value}까지 놓고 ${value}만큼 큰 수와 두 가지 순서로 짝짓는다.`,
        error: `노란 몫을 정할 때 파란 쪽에서 나누는 수 ${blue} 대신 노란 쪽에서 나누는 수 ${yellow}만 고려한다.`,
      },
      {
        full: `두 몫의 ${yFactor}배와 ${bFactor}배를 비교할 수 있는 까닭을 설명하고 ${relation} 조건에 맞는 짝이 ${pairs}뿐임을 보인다.`,
        partial: `${relation} 조건을 이용해 (${example.left}, ${example.right}) 등 가능한 짝을 일부 찾는다.`,
        alternative: `두 몫의 모든 조합에서 각 수를 복원해 ${relation} 조건을 확인하거나, 주어진 ${relation}에 맞는 두 수를 직접 나누어 두 관계를 모두 확인한다.`,
        error: sum
          ? `두 나머지를 빠뜨리고 몫의 ${yellow}배와 ${blue}배만 더해 ${value}인지 본다.`
          : `노란 쪽이 더 큰 경우에만 ${value}만큼 차이가 나는지 살핀다.`,
      },
      {
        full: `노랑, 파랑 순으로 가능한 두 수가 ${cards}뿐임을 확인하고 각 노란 수가 가능한 근거를 보인다.`,
        partial: `노랑, 파랑 순으로 (${example.y}, ${example.b})인 경우를 확인하되 다른 가능한 경우를 놓친다.`,
        alternative: `구한 두 수를 각각 ${yellow}로, ${blue}로 나누어 몫과 나머지가 서로 맞바뀌는지 모든 짝에서 검산한다.`,
        error: ruledOut.length
          ? `한 자리 수가 있는 (${ruledOut[0]!.y}, ${ruledOut[0]!.b})까지 넣는다.`
          : `노란 카드의 수 ${example.y} 대신 ${sum ? "나머지를 바꾼" : "두 몫을 뺀"} 뒤의 수 ${example.left}만 쓴다.`,
      },
    ],
  };
}

export const crossedCases = clues.map(crossedCase);
