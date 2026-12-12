import type { ReasoningCase } from "../types";
import {
  fifth,
  list,
  mark,
  range,
  read,
  requireList,
  tuple,
} from "../g5Depth/common";

type Game = [number[], number[], number, "이하" | "미만", number];
const games: Game[] = [
  [[8, 14, 16, 18], [6, 9, 10, 11, 18, 19], 5, "이하", 2],
  [[6, 10, 13, 16], [7, 8, 10, 14, 16, 17], 5, "미만", 2],
  [[8, 14, 18, 20], [10, 11, 15, 19, 21], 8, "미만", 2],
  [[11, 12, 17, 19, 21], [9, 11, 14, 15, 18, 20], 6, "이하", 3],
  [[9, 14, 16, 17, 19], [7, 12, 13, 15, 16, 17], 4, "이하", 3],
  [[8, 10, 12, 14, 19], [6, 8, 9, 16, 17, 18, 19], 8, "미만", 3],
  [[11, 12, 14, 17, 21], [6, 10, 17, 18, 19], 8, "미만", 3],
  [[7, 11, 14, 19], [6, 7, 10, 13, 16, 19], 5, "이하", 2],
  [[12, 14, 15, 16], [6, 8, 16, 21], 7, "이하", 2],
  [[10, 11, 13, 18, 19], [6, 10, 11, 17, 18, 19, 20], 7, "이하", 3],
  [[8, 10, 11, 16, 17], [6, 8, 10, 12, 14, 15, 19], 6, "미만", 3],
  [[9, 11, 15, 17, 18], [7, 9, 11, 19, 23], 9, "미만", 3],
];
type Kept = { a: number[]; b: number[] };
const arrangement = ({ a, b }: Kept) =>
  `파란 통 ${tuple(a)}, 노란 통 ${tuple(b)}`;
const result = (removed: number, ways: Kept[]) =>
  `$${removed}$장, 남길 카드는 ${ways.map(arrangement).join(" 또는 ")}`;
const gap = (x: number, y: number) =>
  `$${Math.max(x, y)}-${Math.min(x, y)}=${Math.abs(x - y)}$`;

function make([left, right, bound, edge, minimum]: Game): ReasoningCase {
  const d = edge === "이하" ? bound : bound - 1;
  const size = left.length + right.length;
  const rows = left.flatMap((start, i) =>
    range(i + minimum - 1, left.length - 1).map((j) => {
      const a = left.slice(i, j + 1),
        end = left[j];
      const bottom = end - d,
        top = start + d;
      const b = right.filter((n) => n >= bottom && n <= top);
      const count = a.length + b.length;
      const why = `파란 통에 ${tuple(a)}만 남기면 노란 통의 수는 $${end}-${d}=${bottom}$ 이상, $${start}+${d}=${top}$ 이하여야 한다.`;
      const choice =
        bottom > top
          ? `$${bottom}>${top}$이므로 해당하는 카드가 없다.`
          : b.length === 0
            ? "이 사이에 노란 통의 카드가 없다."
            : b.length < minimum
              ? `가능한 수는 ${list(b)}뿐이어서 $${minimum}$장을 남길 수 없다.`
              : `노란 통에 ${tuple(b)}만 남기면 모두 $${a.length}+${b.length}=${count}$장이다.`;
      return { a, b, count, proof: why + " " + choice };
    }),
  );
  const best = Math.max(
    ...rows.filter((r) => r.b.length >= minimum).map((r) => r.count),
  );
  const optimal = rows.filter((r) => r.count === best && r.b.length >= minimum);
  const mixed = new Set(optimal.map((o) => o.a.length)).size > 1;
  const answer = result(size - best, optimal);
  const [example] = optimal;
  return {
    parameters: { left, right, bound, edge, minimum },
    branch: mixed ? "trade-between-boxes" : "different-windows",
    content: `아래 수가 적힌 카드가 각 통에 한 장씩 들어 있다.\n파란 통 $${left.join(", ")}$\n노란 통 $${right.join(", ")}$\n두 통에서 보지 않고 한 장씩 뽑아 두 수의 차가 $${bound}$ ${edge}이면 성공이고, 그렇지 않으면 실패이다.\n\n각 통에 적어도 $${minimum}$장씩 남도록 카드를 미리 빼서 성공이 확실하도록 하려 한다. 최소 몇 장을 빼야 하는지 구하시오. 이때 두 통에 남길 카드를 정하는 방법을 모두 쓰고 그 이유를 설명하시오.`,
    answer,
    steps: [
      `성공이 확실하려면 실패가 불가능해야 한다. 따라서 남은 두 통에서 어느 두 장을 뽑아도 조건에 맞아야 한다. ${edge === "미만" ? `카드에 적힌 수는 자연수이므로 차가 $${bound}$ 미만이면 차는 $${bound}-1=${d}$ 이하이다.` : `차가 $${d}$일 때도 성공하고 $${d}$를 넘을 때만 실패한다.`}`,
      `노란 통의 수가 파란 통의 가장 큰 수에서 $${d}$를 뺀 값보다 작으면 그 두 장을 뽑을 때 실패한다. 반대로 파란 통의 가장 작은 수에 $${d}$를 더한 값보다 커도 실패한다.`,
      `이 두 조건을 지키면 파란 통의 양 끝 어느 쪽과도 차가 $${d}$ 이하이다. 그 사이의 수와 비교해도 더 멀어질 수 없으므로 반드시 성공한다. 파란 통에서 양 끝 사이의 카드를 빼도 이 두 조건은 바뀌지 않는다. 그 카드를 도로 넣어도 성공하므로 가장 적게 뺀 경우에는 중간에 빠진 카드가 없다. 노란 통에서도 두 조건에 맞는 카드는 모두 남겨야 한다.`,
      `따라서 파란 통의 수를 작은 수부터 보면서 연이어 $${minimum}$장 이상 남기는 경우만 살피면 빠짐이 없다. 각 경우에 노란 통에도 $${minimum}$장 이상을 남길 수 있는지 확인한다.`,
      ...rows.map((row) => row.proof),
      `남길 수 있는 카드는 두 통을 합하여 많아야 $${best}$장이다. ${mixed ? "파란 통에 남기는 장수가 달라도 노란 통에 남길 수 있는 장수가 달라져 합이 같아질 수 있다." : `이때 파란 통에 $${example.a.length}$장, 노란 통에 $${example.b.length}$장이 남지만 카드에 적힌 수는 서로 다를 수 있다.`}`,
      ...optimal.map(
        ({ a, b }) =>
          `${arrangement({ a, b })}의 경우 파란 통의 가장 큰 수와 노란 통의 가장 작은 수의 차는 ${gap(a.at(-1)!, b[0])}이고, 파란 통의 가장 작은 수와 노란 통의 가장 큰 수의 차는 ${gap(a[0], b.at(-1)!)}이다. 두 차 모두 $${d}$ 이하이므로 반드시 성공한다.`,
      ),
      `처음에는 모두 $${left.length}+${right.length}=${size}$장이므로 적어도 $${size}-${best}=${size - best}$장을 빼야 한다. 이때 남길 카드는 ${optimal.map(arrangement).join(" 또는 ")}이다.`,
    ],
    methods: [
      mark(
        `파란 통에 남긴 양 끝과 비교하여 노란 통의 모든 수가 차이 $${d}$ 이내여야 하고 이것으로 충분함을 설명한다.`,
        `파란 통의 가장 큰 수와 노란 통의 가장 작은 수가 함께 나올 수 있다는 점을 짚었다.`,
        `파란 통의 카드마다 노란 통의 모든 카드와 짝지어 차가 $${d}$보다 큰 칸에 금지 표시를 한다.`,
        `작은 수끼리, 큰 수끼리만 뽑는다고 보고 다른 짝의 실패 가능성을 놓친다.`,
      ),
      mark(
        `파란 통의 중간 카드를 남겨도 안전한 이유를 밝히고 두 통에 각각 $${minimum}$장 이상 남기는 경우를 모두 비교한다.`,
        `파란 통에 ${tuple(example.a)}만 남길 때 노란 통에 남길 수 있는 카드가 ${tuple(example.b)}임을 찾았다.`,
        `노란 통에서 $${minimum}$장 이상 고르는 방법을 하나씩 표시한 뒤 그중 어느 것과 만나도 되는 파란 통의 카드를 모두 센다.`,
        `한 통에서 $${minimum}$장보다 적게 남겨도 두 통의 합만 크면 된다고 여긴다.`,
      ),
      mark(
        `$${best}$장을 남기는 $${optimal.length}$가지 방법 모두에서 실패할 수 없음을 보이고 $${size - best}$장보다 적게 뺄 수 없음을 밝힌다.`,
        `${arrangement(example)}처럼 실제로 $${best}$장을 남기는 방법 하나를 확인했다.`,
        `뺀 카드로 실패할 수 있는 짝을 모두 지웠는지 살피고, $${size - best - 1}$장 이하로는 지울 수 없는 짝이 남음을 보인다.`,
        mixed
          ? "한 통에 남길 장수를 먼저 정해 버려 다른 통에 더 많이 남기는 방법을 놓친다."
          : "두 통에 남기는 장수가 같으면 남기는 카드도 같다고 여긴다.",
      ),
    ],
  };
}

export const draw = fifth({
  id: "reasoning-g5-reach-draw",
  section: "2-6-3 일이 일어날 가능성",
  title: "두 통에서 뽑는 카드",
  insight:
    "어느 두 장을 뽑아도 실패하지 않을 조건을 두 통의 양 끝에서 찾고, 중간 카드를 빼는 방법이 가장 좋을 수 없는 까닭을 밝혀 가장 적게 빼는 모든 방법을 가린다.",
  cases: games.map(make),
  solve(content, figure) {
    const [first, second, bound, edge, minimum] = read(
      content,
      /^아래 수가 적힌 카드가 각 통에 한 장씩 들어 있다\.\n파란 통 \$([1-9]\d?(?:, [1-9]\d?){1,7})\$\n노란 통 \$([1-9]\d?(?:, [1-9]\d?){1,7})\$\n두 통에서 보지 않고 한 장씩 뽑아 두 수의 차가 \$([1-9]\d?)\$ (이하|미만)이면 성공이고, 그렇지 않으면 실패이다\.\n\n각 통에 적어도 \$([1-9])\$장씩 남도록 카드를 미리 빼서 성공이 확실하도록 하려 한다\. 최소 몇 장을 빼야 하는지 구하시오\. 이때 두 통에 남길 카드를 정하는 방법을 모두 쓰고 그 이유를 설명하시오\.$/,
      figure,
    );
    function choices(text: string) {
      const cards = text
        .split(", ")
        .map(Number)
        .sort((a, b) => a - b);
      if (new Set(cards).size !== cards.length)
        throw Error("한 통에 같은 번호가 겹칩니다.");
      const sets = range(1, 2 ** cards.length - 1)
        .map((mask) => cards.filter((_, i) => mask & (1 << i)))
        .filter((set) => set.length >= +minimum);
      return { cards, sets };
    }
    const left = choices(first),
      right = choices(second);
    const ways: Kept[] = [];
    let fewest = Infinity;
    for (const a of left.sets)
      for (const b of right.sets) {
        if (
          !a.every((x) =>
            b.every((y) =>
              edge === "미만"
                ? Math.abs(x - y) < +bound
                : Math.abs(x - y) <= +bound,
            ),
          )
        )
          continue;
        const removed =
          left.cards.length - a.length + right.cards.length - b.length;
        if (removed < fewest) {
          ways.length = 0;
          fewest = removed;
        }
        if (removed === fewest) ways.push({ a, b });
      }
    return result(
      fewest,
      requireList(ways).sort(
        (p, q) => p.a[0] - q.a[0] || p.a.length - q.a.length,
      ),
    );
  },
});
