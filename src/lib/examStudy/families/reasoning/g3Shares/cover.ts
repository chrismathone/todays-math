import type { ReasoningCase } from "../types";
import {
  fraction,
  fractionOrder,
  mark,
  minus,
  mixed,
  n,
  range,
  read,
  requireGivens,
  shares,
  times,
  tuple,
} from "./common";
import { face, readFaces, type Face } from "./faces";

type Facts = readonly [denominator: number, cards: readonly Face[]];
const rows: readonly Facts[] = [
  [9, [[21], [17], [1, 2], [2, 3], [24], [2, 6]]],
  [8, [[9], [2, 4], [11], [1, 1], [20], [2, 5]]],
  [6, [[1, 1], [8], [15], [11], [1, 4], [2, 3]]],
  [5, [[6], [2, 1], [2, 2], [2, 4], [13], [12]]],
  [7, [[3, 3], [25], [2, 6], [16], [23], [3, 4]]],
  [7, [[10], [2, 3], [19], [16], [1, 3], [2, 2]]],
  [5, [[1, 3], [2, 1], [8], [1, 1], [9], [11]]],
  [9, [[1, 2], [1, 4], [15], [13], [11], [1, 5]]],
  [5, [[11], [6], [2, 2], [2, 1], [12], [2, 4]]],
  [8, [[2, 3], [20], [19], [23], [2, 4], [2, 6]]],
  [8, [[11], [1, 3], [21], [2, 3], [25], [2, 5]]],
  [6, [[16], [7], [2, 4], [15], [2, 3], [2, 5]]],
  [7, [[1, 2], [2, 4], [2, 2], [16], [9], [17]]],
  [7, [[9], [1, 5], [12], [1, 2], [15], [1, 4]]],
  [7, [[2, 4], [2, 1], [2, 6], [15], [18], [23]]],
  [8, [[2, 1], [18], [2, 3], [17], [20], [2, 2]]],
];

const display = (size: number, blocks: number[][]) =>
  `${n(size)}장, ${blocks.map(tuple).join(", ")}`;

function make([denominator, cards]: Facts): ReasoningCase {
  const d = denominator;
  const printed = cards.map((c) => face(c, d));
  const conversions: string[] = [];
  const values = cards.map((c, i) => {
    if (c.length === 2) return c;
    const units = Math.floor(c[0] / d);
    const rest = c[0] % d;
    requireGivens(rest > 0);
    conversions.push(
      `${i + 1}번은 ${printed[i]}이다. ${d}개씩 ${units}묶음이면 ${times(d, units)}개이고 ${minus(c[0], d * units)}개가 남는다. ${n(`${rest}<${d}`)}이므로 한 묶음을 더 만들 수 없다. 따라서 ${mixed(units, rest, d)}이다.`,
    );
    return [units, rest] as const;
  });
  const asMixed = values.map(([w, u]) => mixed(w, u, d));
  // The initial reversed pairs are precisely the pairs a single cover
  // must touch. Afterwards at most one new pair becomes neighbours.
  function compare(left: number, right: number) {
    const [a, b] = values[left - 1],
      [c, e] = values[right - 1];
    const [x, y] = a === c ? [b, e] : [a, c];
    const why = a === c ? `자연수 부분이 ${a}로 같고 분자는` : "자연수 부분은";
    const relation = n(`${x}${x === y ? "=" : x > y ? ">" : "<"}${y}`);
    return {
      fall: x > y,
      text: `${left}번과 ${right}번을 비교하면 ${why} ${relation}이므로 ${x === y ? "두 수가 같다" : x > y ? "왼쪽 수가 더 크다" : "오른쪽 수가 더 크다"}.`,
    };
  }
  const neighbours = range(1, 5).map((i) => compare(i, i + 1));
  const falls = range(1, 5).filter((i) => neighbours[i - 1].fall);
  requireGivens(falls.length === 2);
  const [a, b] = falls;
  const together = b === a + 1;
  const pair = (i: number) => `${i}번과 ${i + 1}번`;
  const impossible = together
    ? `두 쌍에 모두 들어 있는 카드는 ${b}번뿐이다. 이 한 장만 가리면 ${a}번과 ${b + 1}번이 이웃한다. ${compare(a, b + 1).text} 따라서 한 장으로는 안 된다.`
    : "두 쌍에 함께 들어 있는 카드가 없으므로 한 장으로는 두 쌍을 모두 고칠 수 없다.";
  const proof: string[] = [];
  const ways: number[][] = [];
  for (let k = 2; k <= 6 && !ways.length; k++) {
    const choices = range(1, 6 - k + 1);
    proof.push(
      `${k}장을 이어서 가리면 마지막 카드는 첫 카드에서 오른쪽으로 ${minus(k, 1)}칸 떨어져 있다. 마지막 번호가 ${6}을 넘을 수 없으므로 첫 번호는 커도 ${minus(6, k - 1)}이다. 따라서 ${1}번부터 ${choices.at(-1)}번까지 차례로 가리기 시작한다.`,
    );
    const untouched = new Map<number, string[]>();
    const touching: string[] = [];
    for (const start of choices) {
      const end = start + k - 1;
      const block = range(start, end);
      const open = falls.find((i) => i + 1 < start || i > end);
      if (open) {
        untouched.set(open, [...(untouched.get(open) ?? []), tuple(block)]);
        continue;
      }
      const check =
        start === 1 || end === 6
          ? {
              text: "한쪽 끝부터 가려 새로 이웃하는 두 카드가 없다.",
              fall: false,
            }
          : compare(start - 1, end + 1);
      const first = `${tuple(block)}을 가리면 두 쌍이 모두 끊어진다. ${check.text}`;
      if (check.fall) {
        touching.push(
          `${first} 새로 이웃한 두 수가 거꾸로 놓여 있으므로 안 된다.`,
        );
        continue;
      }
      const visible = asMixed.filter((_, i) => !block.includes(i + 1));
      ways.push(block);
      touching.push(
        `${first} 실제로 ${visible.join(", ")} 순서로 보여 조건에 맞는다.`,
      );
    }
    for (const [open, blocks] of untouched) {
      const which =
        blocks.length === 1
          ? `${blocks[0]}을`
          : `${blocks.join(", ")} 중 어느 묶음을`;
      proof.push(
        `${which} 가려도 ${pair(open)}이 그대로 이웃하고 ${asMixed[open - 1]}이 ${asMixed[open]}보다 크므로 안 된다.`,
      );
    }
    proof.push(...touching);
    if (!ways.length)
      proof.push(
        `${k}장을 이어서 가리는 경우도 모두 안 되므로 ${k + 1}장을 살펴야 한다.`,
      );
  }
  const size = ways[0].length;
  const answer = display(size, ways);
  return {
    parameters: { denominator, cards },
    branch: together
      ? "거꾸로 놓인 두 쌍이 한 카드를 공유함"
      : "거꾸로 놓인 두 쌍에 겹치는 카드가 없음",
    content: `왼쪽부터 번호가 $1$번, $2$번, …, $6$번인 카드에 차례로 ${printed.join(", ")}이 적혀 있습니다. 한 장이나 이웃한 여러 장을 이어서 가려 남은 수가 왼쪽부터 작은 순서로 보이게 합니다. 같은 수가 이어져도 됩니다. 가장 적게 가릴 때의 장수와 그때 가릴 수 있는 카드 번호의 묶음을 모두 구하고 이유를 설명하세요.`,
    answer,
    steps: [
      `같은 수라도 가분수와 대분수로 다르게 적혀 있을 수 있다. ${fraction(1, d)}을 가분수의 분자만큼 모아 ${d}개씩 묶으면 한 묶음이 $1$이므로 모두 대분수로 바꾸어 비교할 수 있다.`,
      ...conversions,
      `대분수는 자연수 부분부터 비교한다. 이 부분이 같으면 분모가 모두 ${d}이므로 분수 부분의 분자가 큰 쪽이 더 크다. 두 부분이 모두 같으면 순서가 맞다.`,
      ...neighbours.map((c) => c.text),
      `왼쪽 수가 더 큰 곳은 ${pair(a)}, ${pair(b)}이다. 어느 쌍이든 두 카드가 모두 보이면 순서가 맞지 않으므로 각 쌍에서 적어도 한 장은 가려야 한다. ${impossible}`,
      "이어진 카드를 가리고 나면 왼쪽에 남은 카드끼리도 오른쪽에 남은 카드끼리도 원래 순서가 그대로이다. 두 쌍을 모두 끊었더라도 가린 곳 양옆의 카드가 새로 이웃하면 그 두 수의 크기도 비교해야 한다.",
      ...proof,
      `이보다 적게 가리면 순서가 맞지 않고, ${size}장을 가릴 수 있는 자리를 모두 확인했다. 따라서 가장 적은 장수와 가능한 카드 번호의 묶음은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `가분수를 대분수로 바꾸고 자연수 부분과 분수 부분을 차례로 비교하여 ${pair(a)}, ${pair(b)}에서 순서가 거꾸로임을 밝힌다.`,
        `${printed[cards.findIndex((c) => c.length === 1)]}을 대분수로 바꾸어 이웃한 수와 비교한다.`,
        `대분수를 모두 분모가 ${d}인 가분수로 바꾸어 이웃한 두 분자를 비교한다.`,
        `${printed.join(", ")}에서 자연수 부분을 무시하고 적힌 분자만 비교한다.`,
      ),
      mark(
        `각 쌍에서 한 장은 가려야 하고 ${together ? `${b}번 한 장을 가려도 ${a}번이 ${b + 1}번보다 크므로` : "두 쌍에 공통인 카드가 없으므로"} 한 장으로는 안 됨을 설명한다.`,
        `${pair(a)} 중 한 장을 가려야 하는 이유를 말한다.`,
        `한 장씩 번갈아 가리고 남은 다섯 수에서 앞이 더 큰 두 수를 매번 찾아낸다.`,
        `${a}번 한 장만 가리면 ${pair(b)}의 순서도 바로잡힌다고 본다.`,
      ),
      mark(
        `가린 곳 양옆이 새로 이웃하는 경우도 확인해 ${size}장이 가장 적고 가능한 묶음이 ${ways.length}가지임을 설명한다.`,
        `${tuple(ways[0])}을 가렸을 때 보이는 수가 차례대로 놓였음을 확인한다.`,
        `왼쪽 끝과 오른쪽 끝에서 각각 남길 수 있는 수를 차례로 늘려 가며 두 줄을 이어도 순서가 맞는 경우 중 가장 많이 남는 것을 모두 찾는다.`,
        `${pair(a)}, ${pair(b)}에서 하나씩만 가리면 떨어진 카드를 골라도 된다고 본다.`,
      ),
    ],
  };
}

export const cover = shares({
  id: "reasoning-g3-shares-cover",
  section: fractionOrder,
  difficulty: "심화중",
  title: "종이로 가린 수 카드",
  insight:
    "가분수와 대분수의 크기를 비교해 처음 순서가 어긋난 자리를 찾고, 가린 곳 양옆이 새로 이웃하면서 순서가 다시 어긋나지 않는지 확인해야 한다.",
  cases: rows.map(make),
  solve(content, figure) {
    const [cards] = read(
      content,
      figure,
      /^왼쪽부터 번호가 \$1\$번, \$2\$번, …, \$6\$번인 카드에 차례로 (.+?)(?:이|가) 적혀 있습니다\. 한 장이나 이웃한 여러 장을 이어서 가려 남은 수가 왼쪽부터 작은 순서로 보이게 합니다\. 같은 수가 이어져도 됩니다\. 가장 적게 가릴 때의 장수와 그때 가릴 수 있는 카드 번호의 묶음을 모두 구하고 이유를 설명하세요\.$/,
    );
    const counts = readFaces(cards, 6).map(
      (c) => c.whole * c.denominator + c.numerator,
    );
    // Maximise the number retained in a left part and a right part.
    let best = -1;
    const ways: number[][] = [];
    for (let left = 0; left <= counts.length; left++) {
      for (let right = left; right <= counts.length; right++) {
        const row = [...counts.slice(0, left), ...counts.slice(right)];
        if (row.length < best || row.some((v, i) => i > 0 && row[i - 1] > v))
          continue;
        if (row.length > best) ways.length = 0;
        best = row.length;
        ways.push(range(left + 1, right));
      }
    }
    requireGivens(best >= 0 && best < counts.length);
    return display(counts.length - best, ways);
  },
});
