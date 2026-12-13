import type { ReasoningCase } from "../types";
import {
  cm,
  estimate,
  list,
  mark,
  measure,
  minus,
  plus,
  range,
  read,
} from "./common";

type Round = readonly [
  a: number,
  b: number,
  c: number,
  two: number,
  one: number,
];
// Three guesses and the two inclusive distances for scoring. Equal total
// scores need not come from the same distribution of stars.
const rounds: readonly Round[] = [
  [47, 48, 52, 1, 3],
  [67, 71, 72, 1, 4],
  [82, 83, 88, 1, 4],
  [50, 56, 57, 2, 4],
  [104, 105, 109, 1, 5],
  [88, 93, 94, 1, 5],
  [95, 96, 102, 2, 5],
  [117, 124, 125, 2, 5],
  [62, 63, 66, 1, 3],
  [69, 72, 74, 1, 3],
  [106, 108, 112, 1, 3],
  [43, 45, 48, 1, 4],
  [52, 53, 58, 2, 4],
  [112, 116, 118, 2, 4],
  [76, 78, 84, 2, 4],
  [89, 93, 94, 2, 5],
];
function make([a, b, c, two, one]: Round): ReasoningCase {
  const guesses = [a, b, c];
  const bands = guesses.map((x) => ({
    low: x - one,
    high: x + one,
    left: x - two,
    right: x + two,
    work: `어림값이 ${x}이면 ${minus(x, one)}부터 ${plus(x, one)}까지 별을 받는다. 그중 ${minus(x, two)}부터 ${plus(x, two)}까지는 두 개, 나머지는 한 개이다.`,
  }));
  const { low, high } = bands[1];
  // Partition the middle child's band where any child's award changes.
  const cuts = [
    ...new Set(bands.flatMap((t) => [t.low, t.left, t.right + 1, t.high + 1])),
  ]
    .filter((n) => n >= low && n <= high + 1)
    .sort((x, y) => x - y);
  const pieces = cuts.slice(0, -1).map((start, i) => {
    const end = cuts[i + 1] - 1;
    const counts = bands.map((t) =>
      start < t.low || start > t.high
        ? 0
        : start < t.left || start > t.right
          ? 1
          : 2,
    );
    const [u, v, w] = counts;
    const total = u + v + w;
    const where = start === end ? `${start}일 때` : `${start}부터 ${end}까지`;
    return {
      start,
      end,
      counts,
      total,
      work: `${where}는 차례로 ${list(counts, "개")}이다. ${plus(u, v)}, ${plus(u + v, w)}이므로 ${total === 3 ? "맞는다" : `합이 ${total}개라서 맞지 않는다`}.`,
    };
  });
  const accepted = pieces.filter((p) => p.total === 3);
  const lengths = accepted.flatMap((p) => range(p.start, p.end));
  const wrong = pieces.find((p) => p.total !== 3)!;
  const allOne = accepted.some((p) => p.counts.every((n) => n === 1));
  const answer = lengths.map(cm).join(", ");
  const verification = lengths.map((x) => {
    const diffs = guesses.map((n) => (n > x ? minus(n, x) : minus(x, n)));
    const awards = guesses.map((n) =>
      Math.abs(n - x) <= two ? 2 : Math.abs(n - x) <= one ? 1 : 0,
    );
    return `${x}일 때는 ${diffs.join(", ")}이므로 ${list(awards, "개")}를 받는다.`;
  });
  return {
    parameters: { a, b, c, two, one },
    branch: allOne
      ? "세 아이가 하나씩 받는 경우도 있음"
      : "두 아이만 별을 받음",
    content: `세 아이가 선반 길이를 ${cm(a)}, ${cm(b)}, ${cm(c)}로 어림했습니다. 잰 길이는 $1\\,\\mathrm{cm}$ 단위로 딱 떨어집니다. 잰 길이와 어림값의 차이가 ${cm(two)}까지면 별 두 개, 그보다 크고 ${cm(one)}까지면 한 개, 나머지는 받지 못합니다. 세 아이가 받은 별이 모두 세 개라면 잰 길이로 가능한 값을 모두 구하고, 까닭을 써 보세요.`,
    answer,
    steps: [
      "한 아이가 받을 수 있는 별은 많아야 두 개이므로 별 세 개를 받으려면 두 아이가 두 개와 한 개를 나누어 받거나 세 아이가 한 개씩 받아야 한다.",
      `가운데 어림값 ${cm(b)}를 쓴 아이는 꼭 별을 받는다. 이 아이가 별을 못 받는다면 잰 길이와의 차이가 ${cm(one)}보다 크다. 잰 길이가 ${cm(b)}보다 작으면 ${cm(c)}가 더 멀고, 크면 ${cm(a)}가 더 멀다. 이처럼 두 아이가 별을 못 받으면 나머지 한 아이만으로는 세 개가 될 수 없다.`,
      `길이를 $\\mathrm{cm}$ 단위로 나타낸다. 어림값에서 ${one}을 뺀 길이부터 ${one}을 더한 길이까지는 별을 받고, 그 안에서 양쪽으로 ${two}만큼까지는 두 개를 받는다. 모두 양 끝을 포함한다.`,
      ...bands.map((t) => t.work),
      `따라서 ${low}부터 ${high}까지만 살피면 된다. ${minus(low, 1)}에서는 가운데 값과의 차이가 ${minus(b, low - 1)}, ${plus(high, 1)}에서도 ${minus(high + 1, b)}이므로 이보다 더 멀어져도 안 된다.`,
      `잰 길이가 1씩 늘 때 어느 아이든 별의 개수가 달라지는 곳에서 나눈다. 별의 개수는 어림값 ${list(guesses)}의 순서로 적는다.`,
      ...pieces.map((p) => p.work),
      `남은 길이에서 세 어림값과의 차이를 직접 구해도 맞는다. ${verification.join(" ")}`,
      `${allOne ? "세 아이가 한 개씩 받는 길이도 함께 넣어야 한다" : "세 아이가 한 개씩 받는 길이는 없고 두 아이가 두 개와 한 개를 받는 길이만 남는다"}. 따라서 가능한 길이는 ${answer}이다.`,
    ],
    methods: [
      mark(
        `가운데 어림값 ${cm(b)}에서 별을 못 받으면 다른 한 명도 못 받으므로 ${cm(low)}부터 ${cm(high)}까지만 남긴다.`,
        `한 아이가 받는 별이 많아야 두 개여서 적어도 두 명이 별을 받아야 함을 밝힌다.`,
        `두 아이씩 골라 양쪽 모두 별을 받을 길이를 찾고 그 길이가 모두 ${cm(low)}부터 ${cm(high)} 사이에 있음을 보인다.`,
        `가장 작게 어림한 아이가 별을 받으면 가운데 아이의 어림값 ${cm(b)}와의 차이는 확인할 필요가 없다고 생각한다.`,
      ),
      mark(
        `세 어림값에서 ${cm(one)}와 ${cm(two)}만큼씩 양쪽으로 가서 별이 한 개인 곳과 두 개인 곳의 끝을 구한다.`,
        `가운데 아이가 별 두 개를 받을 길이는 ${cm(b - two)}부터 ${cm(b + two)}까지임을 구한다.`,
        `어림값 ${cm(a)}, ${cm(b)}, ${cm(c)}마다 한 칸을 $1\\,\\mathrm{cm}$로 두고 길이별로 별을 직접 그려 넣는다.`,
        `차이가 꼭 ${cm(two)}일 때 별을 한 개만 준다.`,
      ),
      mark(
        `${cm(wrong.start)}에서 합이 ${wrong.total}개임을 비롯하여 가능한 길이만 남기고 ${answer}의 차이를 검산한다.`,
        `${cm(lengths[0])}일 때 ${list(accepted[0].counts, "개")}로 합이 세 개임을 확인한다.`,
        `세 명이 하나씩 받는 경우와 두 개를 받는 아이 한 명, 한 개를 받는 아이 한 명을 고르는 경우를 모두 나누어 ${cm(low)}부터 ${cm(high)}까지의 길이를 가려낸다.`,
        allOne
          ? "별 세 개를 두 아이만 나눠 받아야 한다고 생각하여 한 개씩 받는 길이를 빠뜨린다."
          : `${cm(wrong.start)}에서 별이 ${wrong.total}개인데도 세 개라고 세어 넣는다.`,
      ),
    ],
  };
}
const guess = String.raw`\$([1-9]\d{0,2})\\,\\mathrm\{cm\}\$`;
export const stars = measure({
  id: "reasoning-g3-measure-stars",
  section: estimate,
  difficulty: "심화상",
  title: "선반 길이 어림 놀이",
  insight:
    "가운데 어림값과의 차이로 먼저 가능한 길이를 좁힌다. 별의 합이 같아도 각자 받는 개수는 다를 수 있어 두 종류의 경계를 모두 살펴야 한다.",
  cases: rounds.map(make),
  solve(content, figure) {
    const [a, b, c, two, one] = read(
      content,
      figure,
      new RegExp(
        String.raw`^세 아이가 선반 길이를 ${guess}, ${guess}, ${guess}로 어림했습니다\. 잰 길이는 \$1\\,\\mathrm\{cm\}\$ 단위로 딱 떨어집니다\. 잰 길이와 어림값의 차이가 ${guess}까지면 별 두 개, 그보다 크고 ${guess}까지면 한 개, 나머지는 받지 못합니다\. 세 아이가 받은 별이 모두 세 개라면 잰 길이로 가능한 값을 모두 구하고, 까닭을 써 보세요\.$`,
      ),
    ).map(Number);
    if (a >= b || b >= c || two >= one)
      throw Error("어림값과 별을 주는 조건을 확인하세요.");
    const matches: string[] = [];
    for (let length = 1; length <= c + one; length++) {
      let stars = 0;
      for (const guess of [a, b, c]) {
        const distance = Math.abs(guess - length);
        if (distance <= one) stars++;
        if (distance <= two) stars++;
      }
      if (stars === 3) matches.push(cm(length));
    }
    if (!matches.length) throw Error("세 개가 되는 길이가 없습니다.");
    return matches.join(", ");
  },
});
