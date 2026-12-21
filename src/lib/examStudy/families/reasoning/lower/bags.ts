import type { ReasoningCase } from "../types";

type BagClues = readonly [
  red: number,
  blue: number,
  difference: number,
  canFill: boolean,
];

// Each row admits at least two sizes with the stated difference in leftovers.
// Even the one-digit bound matters: a larger bag can give another total.
const clues: readonly BagClues[] = [
  [39, 13, 2, false],
  [46, 19, 3, true],
  [69, 26, 3, false],
  [69, 19, 2, true],
  [75, 33, 2, false],
  [69, 25, 2, true],
  [76, 56, 2, false],
  [77, 26, 3, true],
  [87, 22, 2, false],
  [93, 51, 2, true],
  [87, 37, 2, false],
  [94, 67, 3, true],
  [93, 51, 2, false],
  [75, 25, 2, true],
  [99, 67, 2, false],
  [91, 17, 2, true],
];

function bagCase([red, blue, difference, canFill]: BagClues): ReasoningCase {
  // Pair full bags of different colours. The unmatched bags give a necessary
  // condition only: in some rows the red remainder wraps past a whole bag.
  const unmatched = red - blue - difference;
  const sizes = [];
  for (let size = difference + 1; size <= 9; size++) {
    if (unmatched % size === 0) sizes.push(size);
  }
  const sameGap = sizes.filter(
    (size) => (red % size) - (blue % size) === difference,
  );
  const spare = (size: number) => (red % size) + (blue % size);
  const possible = sameGap.filter((size) =>
    canFill ? spare(size) >= size : spare(size) < size,
  );
  if (possible.length !== 1) throw new Error("봉지 크기가 정해지지 않습니다.");
  const size = possible[0]!;
  const rejected = sameGap.find((s) => s !== size)!;
  const redBags = (red - (red % size)) / size;
  const blueBags = (blue - (blue % size)) / size;
  const answer = `${redBags + blueBags}봉지`;
  const clue = canFill
    ? "한데 모으면 한 봉지를 더 채울 수 있습니다"
    : "한데 모아도 한 봉지를 채우기에는 모자랍니다";
  const checks = sizes.map((s) => {
    const redCount = Math.floor(red / s);
    const blueCount = Math.floor(blue / s);
    const redLeft = red % s;
    const blueLeft = blue % s;
    const division = `${s}개씩 담으면 빨간 구슬은 $${s}\\times${redCount}+${redLeft}=${red}$에서 ${redLeft}개, 파란 구슬은 $${s}\\times${blueCount}+${blueLeft}=${blue}$에서 ${blueLeft}개가 남습니다.`;
    if (redLeft - blueLeft !== difference)
      return `${division} 빨간 구슬이 ${difference}개 더 남는다는 조건에 맞지 않습니다.`;
    const fill = spare(s) >= s;
    return `${division} 두 나머지의 합은 $${redLeft}+${blueLeft}=${spare(s)}$개입니다. ${fill ? "봉지를 하나 더 채울 수 있습니다." : "한 봉지를 채우기에는 모자랍니다."} ${fill === canFill ? "따라서 이 크기는 두 조건에 모두 맞습니다." : "따라서 이 크기는 두 번째 조건에 맞지 않습니다."}`;
  });

  return {
    parameters: { red, blue, difference, canFill },
    branch: !canFill ? "short" : spare(size) === size ? "exact" : "surplus",
    content:
      `빨간 구슬 ${red}개와 파란 구슬 ${blue}개를 색깔별로 담아 봉지를 최대한 많이 채웠습니다. ` +
      `한 봉지에는 색깔에 관계없이 똑같은 수의 구슬이 들어가며, 그 수는 한 자리 수입니다. ` +
      `빨간 구슬이 파란 구슬보다 ${difference}개 더 남았습니다. 남은 구슬을 ${clue}. ` +
      "색깔별로 채운 봉지는 모두 몇 봉지인지 이유와 함께 쓰세요.",
    answer,
    steps: [
      `빨간 구슬은 적어도 ${difference}개 남았습니다. 나머지는 한 봉지를 채우는 수보다 작으므로 한 봉지에는 ${difference + 1}개부터 9개까지 들어갈 수 있습니다.`,
      `두 색의 봉지를 하나씩 짝지어 빼고, 더 남은 빨간 구슬도 빼면 짝이 없는 빨간 봉지에 든 구슬은 $${red}-${blue}-${difference}=${unmatched}$개입니다. 앞에서 정한 범위에서 이 수를 나머지 없이 나누는 수는 ${sizes.join(", ")}입니다.`,
      ...checks,
      `따라서 한 봉지에 ${size}개씩 담았습니다. 가득 채운 봉지는 빨간색 ${redBags}봉지와 파란색 ${blueBags}봉지이므로 모두 $${redBags}+${blueBags}=${redBags + blueBags}$봉지입니다.`,
    ],
    methods: [
      {
        full: `나머지의 크기와 차를 따져 한 봉지에 담을 수 있는 구슬 수가 ${sameGap.join(", ")}뿐임을 설명한다.`,
        partial: `한 봉지에 ${difference}개보다 많이 들어가야 함을 밝히거나, 짝이 없는 봉지의 구슬 ${unmatched}개를 구한다.`,
        alternative: `한 봉지에 담는 구슬 수를 1부터 9까지 바꾸어 가며 ${red}개와 ${blue}개를 나누고 나머지를 비교한다.`,
        error: `${unmatched}개가 딱 나누어지기만 하면 빨강이 언제나 ${difference}개 더 남는다고 본다.`,
      },
      {
        full: `남은 구슬의 합과 봉지 크기를 비교해 ${size}개씩으로 정하고 빨강 ${redBags}봉지와 파랑 ${blueBags}봉지를 더한다.`,
        partial: `${rejected}개씩일 때 남는 ${spare(rejected)}개로 이 경우를 제외하거나, ${size}개씩일 때 한 색의 봉지 수를 맞힌다.`,
        alternative: `남은 구슬을 비교한 뒤 $${size}\\times${redBags}+${red % size}=${red}$, $${size}\\times${blueBags}+${blue % size}=${blue}$로 두 봉지 수를 각각 확인해 더한다.`,
        error: canFill
          ? `남은 ${spare(size)}개로 채울 수 있는 혼합 봉지까지 원래 봉지 수에 넣는다.`
          : `남은 ${spare(size)}개를 가득 찬 한 봉지로 센다.`,
      },
    ],
  };
}

export const bagCases = clues.map(bagCase);
