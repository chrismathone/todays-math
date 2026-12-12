import type { ReasoningCase } from "../types";
import { division, list, mark, range, read, third } from "./common";

// Each comparison starts again from the same unknown stock. The signed
// changes and the observed changes in full rows are the printed givens.
type Trial = readonly [change: number, rows: -1 | 0 | 1];
type Facts = readonly [
  width: number,
  rows: number,
  first: Trial,
  second: Trial,
];
const facts: readonly Facts[] = [
  [6, 5, [2, 0], [-1, 0]],
  [8, 4, [-3, 0], [3, 0]],
  [9, 7, [1, 0], [-5, 0]],
  [7, 8, [-2, 0], [1, 0]],
  [5, 9, [3, 1], [-4, -1]],
  [8, 6, [-6, -1], [5, 1]],
  [7, 4, [6, 1], [-5, -1]],
  [9, 5, [-7, -1], [4, 1]],
  [6, 7, [1, 0], [4, 1]],
  [8, 3, [7, 1], [3, 0]],
  [7, 9, [3, 0], [5, 1]],
  [9, 6, [6, 1], [2, 0]],
  [5, 6, [-1, 0], [-3, -1]],
  [8, 7, [-5, -1], [-2, 0]],
  [9, 4, [-4, 0], [-8, -1]],
  [7, 5, [-6, -1], [-4, 0]],
];

function observation([change, effect]: Trial) {
  const amount = change > 0 ? "많으면" : "적으면";
  const result =
    effect === 0
      ? "그대로입니다"
      : effect > 0
        ? "한 줄 늘어납니다"
        : "한 줄 줄어듭니다";
  return `처음보다 $${Math.abs(change)}$장 ${amount} 채운 줄 수는 ${result}.`;
}

function bound(width: number, [change, effect]: Trial) {
  const threshold = change > 0 ? width - change : -change;
  const atLeast = change > 0 ? effect === 1 : effect === 0;
  const reason =
    change > 0
      ? `$${change}$장을 더 받아 한 줄을 더 채우려면 처음에 적어도 $${width}-${change}=${threshold}$장이 남아 있어야 한다.`
      : `$${-change}$장을 덜어 내고도 채운 줄 수가 같으려면 처음에 적어도 $${threshold}$장이 남아 있어야 한다.`;
  const result =
    effect > 0
      ? "한 줄이 늘었으므로"
      : effect < 0
        ? "한 줄이 줄었으므로"
        : "줄 수가 그대로이므로";
  const count = atLeast
    ? `적어도 $${threshold}$장`
    : `많아야 $${threshold}-1=${threshold - 1}$장`;
  return {
    low: atLeast ? threshold : 0,
    high: atLeast ? width - 1 : threshold - 1,
    text: `${reason} ${result} 처음에 남은 스티커는 ${count}이다.`,
  };
}

function make([width, rows, first, second]: Facts): ReasoningCase {
  const base = width * rows;
  const limits = [bound(width, first), bound(width, second)];
  const low = Math.max(...limits.map((l) => l.low));
  const high = Math.min(...limits.map((l) => l.high));
  const spare = range(low, high);
  const totals = spare.map((r) => base + r);
  const answer = list(totals, "장");
  const [a, b] = [first[0], second[0]];
  const check = ([change, effect]: Trial) => {
    const count = rows + effect;
    const changed = totals.map(
      (t) =>
        `$${t}${change > 0 ? "+" : "-"}${Math.abs(change)}=${t + change}$장`,
    );
    const verb = change > 0 ? "더하면" : "빼면";
    return `처음 수에${change < 0 ? "서" : ""} 각각 $${Math.abs(change)}$장씩 ${verb} 차례로 ${changed.join(", ")}이다. 모두 $${width}\\times${count}=${width * count}$장만큼은 있지만 $${width}\\times${count + 1}=${width * (count + 1)}$장에는 못 미치므로 $${count}$줄을 채운다.`;
  };
  return {
    parameters: { width, rows, first, second },
    branch:
      a > 0 && b > 0
        ? "더 받는 수에 따라 한 줄이 늘어나는 때"
        : a < 0 && b < 0
          ? "덜어 내는 수에 따라 한 줄이 줄어드는 때"
          : first[1] === 0
            ? "더 받아도 덜어 내도 같은 줄 수"
            : "한 줄이 늘거나 줄어드는 두 경우",
    content: `스티커를 한 줄에 $${width}$장씩 붙입니다. 더는 한 줄을 채울 수 없을 때 남는 스티커는 따로 둡니다. 처음에는 $${rows}$줄을 채웠습니다. ${observation(first)} ${observation(second)} 처음에 있던 스티커 수를 모두 구하고, 두 경우에 줄 수가 설명과 맞는지 확인하여 다른 답이 없는 이유를 써 보세요.`,
    answer,
    steps: [
      `한 줄을 더 채울 수 있는지는 따로 둔 스티커 수에 달려 있다. 처음에 채운 $${rows}$줄에는 $${width}\\times${rows}=${base}$장이 있다. $${width}$장이 남으면 한 줄을 더 채울 수 있으므로 따로 둔 수는 $0$장부터 $${width}-1=${width - 1}$장까지이다.`,
      limits[0].text,
      limits[1].text,
      `두 조건에 모두 맞는 나머지는 ${list(spare, "장")}뿐이다. 채운 줄의 수에 맞추어 처음 수를 구하면 차례로 ${spare.map((r) => `$${base}+${r}=${base + r}$장`).join(", ")}이다.`,
      check(first),
      check(second),
      `따라서 처음에 있던 스티커 수는 ${answer}이다.`,
    ],
    methods: [
      mark(
        `채운 줄에 $${base}$장이 있고 남는 수가 $${width}$장보다 적어야 하는 이유를 설명한다.`,
        `처음 $${rows}$줄에 붙인 스티커가 $${base}$장임을 구한다.`,
        `$${rows}$줄을 채우는 첫 수 $${base}$와 다음 줄까지 채우는 첫 수 $${base + width}$를 찾아 그 사이를 표시한다.`,
        `처음 수에 $${base + width}$장도 넣어 $${rows + 1}$줄을 채울 수 있는 경우를 포함한다.`,
      ),
      mark(
        `두 변화에서 남은 수의 양쪽 끝 $${low}$장과 $${high}$장을 찾고 그 사이의 수를 모두 포함한다.`,
        `처음보다 $${Math.abs(a)}$장 ${a > 0 ? "많을" : "적을"} 때의 조건으로 나머지의 한쪽 끝을 찾는다.`,
        `처음 수를 $${base}$장부터 $${base + width - 1}$장까지 하나씩 두고 두 경우의 몫을 나란히 쓴다.`,
        `첫 변화가 끝난 수에서 다시 $${Math.abs(b)}$장을 ${b > 0 ? "더한다" : "뺀다"}.`,
      ),
      mark(
        `처음 수를 복원하여 두 경우에 각각 $${rows + first[1]}$줄, $${rows + second[1]}$줄이 채워짐을 모두 확인한다.`,
        `처음에 $${totals[0]}$장이 있을 때 두 경우의 줄 수를 확인한다.`,
        `각각의 나머지에서 스티커를 더하거나 덜어내어 한 줄분인 $${width}$장을 채우거나 풀어야 하는지 확인한다.`,
        `따로 둔 ${list(spare, "장")}만 답으로 쓰고 채운 줄에 들어간 수를 빠뜨린다.`,
      ),
    ],
  };
}

export const rowsFamily = third({
  id: "reasoning-g3-row-thresholds",
  title: "한 줄이 달라지는 두 경계",
  section: division,
  insight:
    "두 번의 변화를 각각 처음 수에 적용한다. 한 줄을 더 채우거나 이미 채운 줄을 풀어야 하는 때를 찾아 나머지의 양쪽 끝을 정한다.",
  cases: facts.map(make),
  solve(content, figure) {
    const [w, q, ...trials] = read(
      content,
      /^스티커를 한 줄에 \$([2-9])\$장씩 붙입니다\. 더는 한 줄을 채울 수 없을 때 남는 스티커는 따로 둡니다\. 처음에는 \$([1-9]\d?)\$줄을 채웠습니다\. 처음보다 \$([1-9])\$장 (많으면|적으면) 채운 줄 수는 (그대로입니다|한 줄 늘어납니다|한 줄 줄어듭니다)\. 처음보다 \$([1-9])\$장 (많으면|적으면) 채운 줄 수는 (그대로입니다|한 줄 늘어납니다|한 줄 줄어듭니다)\. 처음에 있던 스티커 수를 모두 구하고, 두 경우에 줄 수가 설명과 맞는지 확인하여 다른 답이 없는 이유를 써 보세요\.$/,
      figure,
    );
    // Count complete rows directly for each possible stock and both trials.
    const predictions = [0, 3].map((i) => ({
      delta: Number(trials[i]) * (trials[i + 1] === "많으면" ? 1 : -1),
      count:
        Number(q) +
        (trials[i + 2] === "한 줄 늘어납니다"
          ? 1
          : trials[i + 2] === "한 줄 줄어듭니다"
            ? -1
            : 0),
    }));
    const hits: number[] = [];
    for (let total = 1; Math.floor(total / Number(w)) <= Number(q); total++) {
      if (
        Math.floor(total / Number(w)) === Number(q) &&
        predictions.every(
          ({ delta, count }) =>
            Math.floor((total + delta) / Number(w)) === count,
        )
      )
        hits.push(total);
    }
    if (!hits.length)
      throw new Error("두 경우를 만족하는 스티커 수가 없습니다.");
    return list(hits, "장");
  },
});
