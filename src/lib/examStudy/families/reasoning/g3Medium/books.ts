import type { ReasoningCase } from "../types";
import { division, mark, range, read, third } from "./common";

type Facts = readonly [ga: number, gaSize: number, na: number, naSize: number];
// A smaller move is possible for either classroom on its own. Cases include
// equal first distances in opposite directions and reopening a whole bundle.
// Both directions can work, so the minimum matters even if both keep books.
const facts: readonly Facts[] = [
  [29, 5, 44, 6],
  [47, 7, 59, 8],
  [46, 6, 59, 7],
  [31, 8, 74, 9],
  [36, 5, 46, 7],
  [65, 7, 32, 9],
  [29, 4, 28, 5],
  [58, 8, 34, 7],
  [26, 4, 34, 5],
  [37, 5, 41, 8],
  [32, 6, 41, 7],
  [41, 8, 36, 5],
  [35, 4, 33, 7],
  [33, 5, 43, 6],
  [34, 6, 35, 9],
  [45, 6, 34, 5],
];

function direction(move: number) {
  return move > 0 ? "가 반에서 나 반으로" : "나 반에서 가 반으로";
}

function make([ga, gaSize, na, naSize]: Facts): ReasoningCase {
  const spare = ga % gaSize;
  const short = gaSize - spare;
  // Positive transfers leave 가. Work from its nearest full bundles in
  // both directions; there is no need to try individual books in between.
  const moves = range(0, Math.floor((ga + na) / gaSize))
    .map((count) => ga - count * gaSize)
    .sort((a, b) => Math.abs(a) - Math.abs(b));
  const valid = moves.filter((m) => (na + m) % naSize === 0);
  const best = valid[0];
  if (!best || valid.includes(-best))
    throw new Error("가장 적게 옮기는 방법이 하나가 아닙니다.");
  const size = Math.abs(best);
  const fromGa = best > 0;
  const gaAfter = ga - best,
    naAfter = na + best;
  const trials = moves.filter((m) => Math.abs(m) <= size);
  const rejected = trials.find((m) => m !== best)!;
  const answer = `${direction(best)} $${size}$권, 가 반 $${gaAfter}$권, 나 반 $${naAfter}$권`;
  const explain = (move: number) => {
    const after = na + move,
      left = after % naSize;
    const change = move > 0 ? "+" : "-";
    const expr = `$${na}${change}${Math.abs(move)}=${after}$`;
    return (
      `${direction(move)} $${Math.abs(move)}$권을 옮기면 나 반은 ${expr}권이다. ` +
      (left
        ? `$${naSize}\\times${Math.floor(after / naSize)}+${left}=${after}$이므로 $${left}$권이 남아 안 된다.`
        : `$${naSize}\\times${after / naSize}=${after}$이므로 한 권도 남지 않는다.`)
    );
  };
  return {
    parameters: { ga, gaSize, na, naSize },
    branch: fromGa
      ? size === spare
        ? "가 반이 남는 책만 보내기"
        : "가 반이 한 묶음 더 보내기"
      : size === short
        ? "가 반이 모자란 만큼만 받기"
        : "가 반이 한 묶음 더 받기",
    content: `가 반에는 책이 $${ga}$권, 나 반에는 책이 $${na}$권 있습니다. 한 반에서 다른 반으로만 책을 옮긴 뒤 가 반은 $${gaSize}$권씩, 나 반은 $${naSize}$권씩 묶어 두 반 모두 남는 책이 없게 하려고 합니다. 가장 적게 옮기는 방법과 옮긴 뒤 두 반의 책 수를 각각 구하고, 더 적게 옮길 수 없는 이유를 써 보세요.`,
    answer,
    steps: [
      `두 반 모두 책이 남지 않아야 하므로 먼저 가 반에서 남는 책이 없게 옮기는 방법만 찾는다. $${gaSize}\\times${Math.floor(ga / gaSize)}+${spare}=${ga}$이므로 가 반에는 $${spare}$권이 남는다.`,
      `가 반에서 보낼 때는 남는 $${spare}$권만 보내거나 여기서 온전한 묶음을 더 보내야 한다. 다음으로 적게 보내는 수는 $${spare}+${gaSize}=${spare + gaSize}$권이다.`,
      `가 반에서 받을 때는 먼저 $${gaSize}-${spare}=${short}$권을 받아 한 묶음을 채운다. 다음으로 적게 받는 수는 $${short}+${gaSize}=${short + gaSize}$권이다. 어느 쪽이든 그다음부터는 $${gaSize}$권씩 더 옮겨야 한다.`,
      ...trials.map(explain),
      `$${size}$권보다 적게 옮겨 가 반이 딱 맞는 경우에는 나 반에 책이 남는다. $${size}$권을 ${fromGa ? "보낸" : "받은"} 가 반은 $${ga}${fromGa ? "-" : "+"}${size}=${gaAfter}$권이고 $${gaAfter}\\div${gaSize}=${gaAfter / gaSize}$묶음이다. 나 반도 $${naAfter}\\div${naSize}=${naAfter / naSize}$묶음으로 딱 맞는다.`,
      `따라서 가장 적게 옮기는 방법과 옮긴 뒤 책 수는 ${answer}이다.`,
    ],
    methods: [
      mark(
        `가 반에서 보내는 첫 수 $${spare}$권과 받는 첫 수 $${short}$권을 구하고 각각 $${gaSize}$권씩 더 옮길 수 있는 이유를 쓴다.`,
        `가 반에 $${spare}$권이 남거나 한 묶음에 $${short}$권이 모자람을 구한다.`,
        `나 반의 $${na}$권을 $${naSize}$권씩 묶어서 보낼 때와 받을 때의 수를 먼저 찾는다.`,
        spare === short
          ? `가 반에서 $${spare}$권을 보내는 경우만 살피고 받을 때도 한 묶음이 완성됨을 놓친다.`
          : `가 반이 받을 때에도 처음에 남는 수인 $${spare}$권만큼 받아야 한다고 단정한다.`,
      ),
      mark(
        `$${size}$권까지 양쪽 방향을 빠짐없이 살피고, 더 적게 옮기는 방법을 모두 제외한다.`,
        `${direction(rejected)} $${Math.abs(rejected)}$권을 옮기면 나 반에 $${(na + rejected) % naSize}$권이 남음을 보인다.`,
        `한 권부터 $${size}$권까지 두 반의 책 수를 양쪽 방향으로 바꿔 가며 각각 나누어 본다.`,
        `${direction(rejected)} $${Math.abs(rejected)}$권을 옮겨 가 반만 맞춘 채 나 반을 확인하지 않는다.`,
      ),
      mark(
        `${direction(best)} $${size}$권을 옮긴 뒤 각각 $${gaAfter / gaSize}$묶음과 $${naAfter / naSize}$묶음으로 남지 않음을 확인한다.`,
        `옮긴 뒤 한쪽의 책 수와 묶음 수를 맞게 구한다.`,
        `$${gaSize}\\times${gaAfter / gaSize}=${gaAfter}$, $${naSize}\\times${naAfter / naSize}=${naAfter}$를 구하고 처음 수와 비교하여 한쪽에서 줄고 다른 쪽에서 늘어난 수가 모두 $${size}$권임을 확인한다.`,
        `책을 보내는 반과 받는 반의 책 수에 모두 $${size}$권을 더한다.`,
      ),
    ],
  };
}

export const booksFamily = third({
  id: "reasoning-g3-book-transfer",
  title: "두 반의 책을 가장 적게 옮기는 방법",
  section: division,
  insight:
    "한 반의 나머지를 없애는 가장 작은 변화로는 다른 반에 책이 남는다. 책을 보내는 경우와 받는 경우를 모두 따져 더 적은 이동을 제외한다.",
  cases: facts.map(make),
  solve(content, figure) {
    const [ga, na, a, b] = read(
      content,
      /^가 반에는 책이 \$([1-9]\d)\$권, 나 반에는 책이 \$([1-9]\d)\$권 있습니다\. 한 반에서 다른 반으로만 책을 옮긴 뒤 가 반은 \$([2-9])\$권씩, 나 반은 \$([2-9])\$권씩 묶어 두 반 모두 남는 책이 없게 하려고 합니다\. 가장 적게 옮기는 방법과 옮긴 뒤 두 반의 책 수를 각각 구하고, 더 적게 옮길 수 없는 이유를 써 보세요\.$/,
      figure,
    ).map(Number);
    // Try both destinations for each move size, without using the author's
    // progression of possible bundle counts.
    for (let count = 1; count <= Math.max(ga, na); count++) {
      const results: string[] = [];
      for (const give of [true, false]) {
        const x = give ? ga - count : ga + count;
        const y = give ? na + count : na - count;
        if (
          x < 0 ||
          y < 0 ||
          !Number.isInteger(x / a) ||
          !Number.isInteger(y / b)
        )
          continue;
        results.push(
          `${give ? "가 반에서 나 반으로" : "나 반에서 가 반으로"} $${count}$권, 가 반 $${x}$권, 나 반 $${y}$권`,
        );
      }
      if (results.length > 1) throw new Error("두 방향의 답이 같습니다.");
      if (results.length) return results[0];
    }
    throw new Error("두 반에 남는 책이 없는 방법이 없습니다.");
  },
});
