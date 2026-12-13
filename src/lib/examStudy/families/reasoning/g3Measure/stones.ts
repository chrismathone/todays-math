import type { ReasoningCase } from "../types";
import { list, mark, measure, minus, n, plus, read, weighing } from "./common";

const sets = [
  [4, 5],
  [4, 7],
  [5, 6],
  [5, 9],
  [6, 9],
  [7, 8],
  [7, 12],
  [8, 11],
  [4, 10],
  [4, 12],
  [4, 13],
  [6, 17],
  [6, 19],
  [3, 11],
  [3, 14],
  [5, 19],
] as const;

// Work inward from consecutive readings that need no beads. The two
// boundaries meet or become neighbours, so no rounding rule is needed.
function cover(low: number, high: number) {
  const width = high - low;
  const need = Math.floor(width / 2);
  const left = low + need,
    right = high - need;
  const hardest = left === right ? [left] : [left, right];
  const proof = `차가 ${minus(high, low)}`;
  if (!need)
    return {
      need,
      hardest: [],
      proof: proof + "이므로 사이에 다른 수가 없다.",
    };
  const rest = need - 1;
  const meeting = left === right ? "같아진다" : "서로 이웃한다";
  const exclusion =
    rest === 0
      ? "구슬 없이는 양 끝만 재므로"
      : `${minus(need, 1)}개로는 ${plus(low, rest)}, ${minus(high, rest)}까지만 되어`;
  return {
    need,
    hardest,
    proof: `${proof}인 곳은 구슬 ${need}개로 ${plus(low, need)}, ${minus(high, need)}까지 가면 두 수가 ${meeting}. ${exclusion} ${list(hardest)}을 잴 수 없다.`,
  };
}

const result = (count: number, targets: number[]) =>
  `필요한 구슬 ${n(count)}개, 다 써야 하는 무게는 구슬 ${list(targets, "개")}의 무게`;

function make([small, big]: readonly [number, number]): ReasoningCase {
  const max = small + big,
    difference = big - small;
  const readings = [0, small, big, max, difference].sort((a, b) => a - b);
  const sections = readings.slice(1).map((high, i) => cover(readings[i], high));
  const count = Math.max(...sections.map((x) => x.need));
  const targets = sections
    .filter((x) => x.need === count)
    .flatMap((x) => x.hardest);
  const answer = result(count, targets);
  const added: string[] = [],
    taken: string[] = [];
  for (const x of targets) {
    const from = readings.find((y) => Math.abs(x - y) === count)!;
    if (from < x) added.push(plus(from, count));
    else taken.push(minus(from, count));
  }
  const check = [
    added.length ? `맞은편에 놓아 ${added.join(", ")}` : "",
    taken.length ? `물건 쪽에 놓아 ${taken.join(", ")}` : "",
  ]
    .filter(Boolean)
    .join(", ");
  return {
    parameters: { small, big },
    branch:
      difference < small
        ? "두 추의 차가 작은 추보다 가벼움"
        : targets.length > 2
          ? "여러 틈에서 같은 수의 구슬이 필요"
          : "작은 추와 두 추의 차 사이가 가장 넓음",
    content: `가벼운 추와 무거운 추는 각각 똑같은 구슬 ${small}개, ${big}개와 무게가 같습니다. 양팔저울 한쪽에 물건을 놓고, 추와 구슬은 필요한 만큼 어느 쪽에나 놓아 수평을 맞춥니다. 구슬 한 개 무게부터 두 추를 합한 무게까지 구슬 한 개 무게씩 늘려 따로 잽니다. 구슬이 적어도 몇 개 필요하며, 꼭 다 써야 하는 무게는 구슬 몇 개와 같은지 모두 구하고, 까닭을 써 보세요.`,
    answer,
    steps: [
      `무게를 구슬 수로 나타낸다. 구슬 없이 잴 수 있는 수부터 찾으면 그 사이만 구슬로 채우면 된다.`,
      `물건 맞은편에 추 하나만 놓으면 ${small} 또는 ${big}, 둘 다 놓으면 ${plus(small, big)}이다. 작은 추를 물건과 함께 놓고 큰 추로 맞추면 물건의 무게는 ${minus(big, small)}이다.`,
      `물건을 놓기 전부터 그쪽 추가 더 무거우면 그 차이만큼 구슬이 더 든다. 그때는 추를 다 빼는 편이 낫다. 추를 놓지 않은 0까지 넣으면 ${list(readings)}이다.`,
      `맞은편에 구슬을 놓으면 그만큼 무거운 물건을, 물건 쪽에 놓으면 그만큼 가벼운 물건을 잰다. 양쪽에 놓으면 양쪽에서 한 개씩 빼도 수평이므로 구슬을 아낄 수 없다.`,
      `이웃한 두 수 사이에서는 더 먼 수에서 시작할수록 구슬이 더 든다. 양 끝에서 한 개씩 더하고 빼며 두 수가 같아지거나 이웃하면 빈 곳이 없다. 한 개 덜 썼을 때 남는 수도 살핀다.`,
      ...sections.map((x) => x.proof),
      `네 곳에서 필요한 구슬 수는 차례로 ${list(
        sections.map((x) => x.need),
        "개",
      )}이다. 매번 다시 쓰므로 이 중 가장 많은 ${count}개면 1부터 ${max}까지 모두 잰다. ${minus(count, 1)}개로는 ${list(targets)}을 잴 수 없고 나머지는 모두 잰다.`,
      `실제로 구슬 ${count}개를 ${check}을 잰다. 따라서 답은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `${small}, ${big}인 두 추를 따로, 함께, 양쪽에 나누어 놓아 구슬 없이 잴 수 있는 ${list(readings.slice(1))}을 모두 구한다.`,
        `두 추를 맞은편에 함께 놓아 ${max}를 잴 수 있음을 보인다.`,
        `맞은편에 추를 놓지 않거나 하나 또는 둘을 놓을 때 남은 추를 물건 쪽에 놓는 경우도 살펴 ${difference}를 찾아낸다.`,
        `두 추를 양쪽에 나누어 놓으면 ${difference}를 잴 수 있음을 빠뜨린다.`,
      ),
      mark(
        `구슬이 놓인 쪽에 따라 한 개씩 더하거나 빼서 ${list(readings)} 사이를 채우고 더 먼 수에서 출발해도 구슬을 아끼지 못함을 설명한다.`,
        `구슬을 물건 쪽에 놓으면 ${big}보다 가벼운 무게도 잴 수 있음을 보인다.`,
        `구슬을 쓰지 않고 잴 수 있는 수마다 구슬을 한 개, 두 개씩 더하거나 빼며 1부터 ${max}까지 처음 나타난 때를 적는다.`,
        `수평을 맞출 때 물건 쪽에도 구슬을 놓을 수 있는데 맞은편에 놓는 경우만 센다.`,
      ),
      mark(
        `${count}개로 모두 잴 수 있는 방법을 보이고 ${count - 1}개로는 정확히 ${list(targets)}만 남는 까닭을 밝힌다.`,
        `${targets[0]}를 구슬 ${count}개로 실제로 재는 방법을 제시한다.`,
        `1부터 ${max}까지 각 수와 ${list(readings)}의 차이 중 가장 작은 수를 구하여 그 차이가 ${count}인 곳을 모두 찾는다.`,
        `한 번 쓴 구슬을 다시 쓰지 못한다고 보고 여러 무게에 필요한 구슬 수를 더한다.`,
      ),
    ],
  };
}

export const stones = measure({
  id: "reasoning-g3-measure-stones",
  section: weighing,
  difficulty: "심화상",
  title: "추 두 개와 구슬",
  insight:
    "두 추를 함께 놓을 때와 나누어 놓을 때 수평을 이루는 무게를 찾고, 구슬을 놓는 쪽에 따라 빠진 무게를 양쪽에서 채운다.",
  cases: sets.map(make),
  solve(content, figure) {
    const [a, b] = read(
      content,
      figure,
      /^가벼운 추와 무거운 추는 각각 똑같은 구슬 \$([1-9]\d?)\$개, \$([1-9]\d?)\$개와 무게가 같습니다\. 양팔저울 한쪽에 물건을 놓고, 추와 구슬은 필요한 만큼 어느 쪽에나 놓아 수평을 맞춥니다\. 구슬 한 개 무게부터 두 추를 합한 무게까지 구슬 한 개 무게씩 늘려 따로 잽니다\. 구슬이 적어도 몇 개 필요하며, 꼭 다 써야 하는 무게는 구슬 몇 개와 같은지 모두 구하고, 까닭을 써 보세요\.$/,
    ).map(Number);
    if (a >= b || a + b > 50) throw Error("추의 무게를 확인하세요.");
    const absent = new Set(Array.from({ length: a + b }, (_, i) => i + 1));
    // Place each weight and every bead physically, with the object on
    // the left. A positive difference balances exactly that object.
    for (let used = 0; used <= a + b; used++) {
      const newMasses: number[] = [];
      for (const x of [-1, 0, 1])
        for (const y of [-1, 0, 1])
          for (let left = 0; left <= used; left++) {
            const right = used - left;
            const object = x * a + y * b + right - left;
            if (absent.delete(object)) newMasses.push(object);
          }
      if (!absent.size)
        return result(
          used,
          newMasses.sort((x, y) => x - y),
        );
    }
    throw Error("잴 수 없는 무게가 있습니다.");
  },
});
