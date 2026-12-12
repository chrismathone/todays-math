import type { ReasoningCase } from "../types";
import {
  addition,
  divide,
  division,
  list,
  mark,
  minus,
  plus,
  reach,
  read,
  sum,
  tuple,
} from "./common";

type Given = readonly [
  held: readonly [number, number, number],
  packs: readonly [number, number, number, number],
  loose: number,
];
const supplies: readonly Given[] = [
  [[7, 1, 0], [2, 3, 4, 5], 2],
  [[5, 2, 1], [2, 3, 5, 7], 2],
  [[5, 2, 0], [2, 3, 4, 6], 2],
  [[7, 2, 0], [2, 3, 4, 6], 3],
  [[5, 1, 0], [2, 4, 5, 7], 3],
  [[7, 2, 0], [2, 3, 4, 7], 2],
  [[4, 1, 0], [2, 3, 6, 8], 3],
  [[3, 1, 0], [2, 3, 7, 8], 3],
  [[4, 1, 0], [2, 4, 6, 7], 3],
  [[5, 2, 0], [3, 4, 5, 6], 2],
  [[5, 1, 0], [3, 4, 5, 7], 2],
  [[5, 2, 1], [2, 3, 4, 5], 2],
  [[5, 2, 0], [2, 4, 5, 6], 3],
  [[5, 2, 1], [2, 3, 5, 6], 3],
  [[7, 1, 0], [2, 4, 5, 6], 2],
  [[6, 1, 0], [2, 4, 5, 6], 3],
];

const group = ["가", "나", "다"];
const byRoom = (room: number[]) =>
  room.map((n, i) => `${group[i]} 모둠 ${n}개`).join(", ");

function make([held, packs, loose]: Given): ReasoningCase {
  const [a, b, c, d] = packs;
  const total = sum(held) + sum(packs) + loose;
  const share = total / 3;
  const space = held.map((x) => share - x);
  const options = new Set<string>();
  let duplicate = false;
  let blocked = false;
  // In these supplies the two largest packs fit only the last two groups,
  // and cannot go to the same one. Explain both orders and every rejection.
  if (space[0] >= c || space[1] < d || Math.max(...space) >= c + d)
    throw new Error("큰 묶음의 배치 조건을 확인하세요.");
  const orders = [
    [c, d],
    [d, c],
  ].flatMap(([middle, last]) => {
    const room = [space[0], space[1] - middle, space[2] - last];
    const steps = [
      `나 모둠에 ${middle}개짜리, 다 모둠에 ${last}개짜리를 주면 남은 자리는 가, 나, 다 차례로 ${room[0]}개, ${minus(space[1], middle)}개, ${minus(space[2], last)}개이다.`,
    ];
    let success = false;
    const fits = room.flatMap((value, i) => (value >= b ? [i] : []));
    if (!fits.length)
      steps.push(
        `어느 모둠에도 ${b}개가 들어갈 자리가 없으므로 이 배치는 불가능하다.`,
      );
    else
      steps.push(
        `이 중 ${b}개짜리를 받을 수 있는 곳은 ${fits.map((i) => group[i]).join(", ")} 모둠뿐이다.`,
      );
    for (const i of fits) {
      const left = room.slice();
      left[i] -= b;
      const places = left.flatMap((v, j) => (v >= a ? [j] : []));
      steps.push(
        `${group[i]} 모둠에 ${b}개짜리를 주면 그 모둠의 빈자리가 ${minus(room[i], b)}개가 되어 ${byRoom(left)}가 남는다. ${a}개짜리는 ` +
          (places.length
            ? `${places.map((j) => group[j]).join(", ")} 모둠에만 들어간다.`
            : "어느 곳에도 들어가지 않는다."),
      );
      for (const j of places) {
        success = true;
        const rest = left.slice();
        rest[j] -= a;
        const pair = tuple(rest);
        const seen = options.has(pair);
        const verify = held.map((v, g) =>
          addition([
            v,
            ...(g === 1 ? [middle] : g === 2 ? [last] : []),
            ...(i === g ? [b] : []),
            ...(j === g ? [a] : []),
            rest[g],
          ]),
        );
        steps.push(
          `${group[j]} 모둠에 ${a}개짜리를 주면 그곳에 남는 자리는 ${minus(left[j], a)}개이다. 필요한 낱개 수는 차례로 ${pair}이다. 낱개 수는 ${addition(rest)}이고, 세 모둠의 집게 수는 차례로 ${verify.join(", ")}로 같다.` +
            (seen ? " 이 낱개 배치는 앞에서도 나왔으므로 한 번만 센다." : ""),
        );
        if (seen) duplicate = true;
        options.add(pair);
      }
    }
    if (!success) blocked = true;
    return steps;
  });
  const answer = `한 모둠에 ${share}개, 낱개는 ${[...options].sort().join(", ")}`;
  return {
    parameters: { held, packs, loose },
    branch: blocked
      ? "큰 묶음을 놓는 한쪽 순서만 가능"
      : duplicate
        ? "서로 다른 배치에서 같은 낱개 수"
        : "두 순서에서 모두 다른 낱개 수",
    content: `가, 나, 다 모둠에는 집게가 차례로 ${list(held, "개")} 있습니다. 선생님은 집게 ${list(packs, "개짜리")} 한 묶음씩과 낱개 ${loose}개를 준비했습니다. 이를 남김없이 나누어 주니 세 모둠이 가진 집게 수가 같아졌습니다. 묶음은 풀지 않고 통째로 주었습니다. 마지막에 한 모둠이 가진 집게 수를 구하세요. 또 낱개로 받은 집게 수를 가, 나, 다 모둠 순서로 묶어 모두 구하고, 빠짐없이 찾은 이유를 써 보세요.`,
    answer,
    steps: [
      `먼저 가진 집게는 그대로 두고 선생님이 주는 집게를 더한다. 모두 합한 수가 정해져 있으므로 한 모둠의 몫을 구하면 각 모둠이 더 받을 집게 수가 정해진다.`,
      `처음 집게는 ${addition(held)}개, 선생님이 나누어 준 집게는 ${addition([...packs, loose])}개이다. 모두 ${plus(sum(held), sum(packs) + loose)}개이므로 한 모둠의 몫은 ${divide(total, 3)}개이다.`,
      `따라서 가, 나, 다 모둠에 차례로 ${held.map((v) => minus(share, v) + "개").join(", ")}를 더 주어야 한다. 이만큼씩 빈자리가 있다고 생각하면 한 묶음이 통째로 들어갈 수 있는지 알 수 있다.`,
      `가 모둠에는 ${space[0]}개의 자리뿐이라 ${c}개짜리도 ${d}개짜리도 들어가지 않는다. 두 묶음을 합치면 ${plus(c, d)}개로 가장 많이 받을 수 있는 다 모둠의 ${space[2]}개보다 많다. 따라서 나, 다 모둠에 한 묶음씩 주는 두 가지 배치만 살피면 된다.`,
      ...orders,
      `네 묶음의 자리가 정해지면 남는 자리는 반드시 낱개로 채워야 한다. 따라서 답은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `모두 ${total}개를 똑같이 나누어 한 모둠의 몫 ${share}개를 구하고 더 받을 수를 ${tuple(space)}로 정한다.`,
        `선생님이 나누어 준 ${sum(packs) + loose}개와 원래 있던 ${sum(held)}개를 합친다.`,
        `${share}개씩 세 모둠에 놓으면 ${total}개이고 한 개씩만 늘리거나 줄여도 전체와 달라짐을 보인다.`,
        `원래 가진 ${sum(held)}개를 빼고 새로 받은 집게만 똑같이 나눈다.`,
      ),
      mark(
        `${c}개짜리와 ${d}개짜리가 각각 가 모둠에 들어갈 수 없고 둘을 합한 ${c + d}개도 한 곳에 들어갈 수 없음을 밝혀 나, 다 모둠에 나누어 놓는다.`,
        `가 모둠에는 ${space[0]}개만 더 줄 수 있으므로 ${d}개짜리를 줄 수 없다고 판단한다.`,
        `가 모둠에 들어가는 작은 묶음부터 정한 뒤 나, 다 모둠의 자리를 넘지 않는 ${c}개짜리와 ${d}개짜리의 자리를 전부 확인한다.`,
        `${c + d}개를 한 모둠이 다 받아도 된다고 여겨 한 모둠의 몫을 넘긴다.`,
      ),
      mark(
        `두 순서에서 ${b}개짜리와 ${a}개짜리까지 넣은 뒤 낱개 ${loose}개로 모자란 곳을 채울 수 있는 서로 다른 ${options.size}가지를 확인한다.`,
        `낱개 수가 ${[...options][0]}일 때 네 묶음을 실제로 놓는 방법을 한 가지 제시한다.`,
        `낱개 ${loose}개를 나누는 방법부터 모두 적고, 각각 남은 자리를 ${list(packs, "개짜리")} 네 묶음으로 채울 수 있는지 확인한다.`,
        duplicate
          ? `같은 낱개 수라도 ${d}개짜리의 자리가 다르면 다른 답으로 센다.`
          : `${a}개짜리와 ${b}개짜리까지 풀어서 빈자리를 채운다.`,
      ),
    ],
  };
}

export const clips = reach({
  id: "reasoning-g3-reach-clips",
  section: division,
  title: "세 모둠의 집게",
  difficulty: "심화상",
  insight:
    "마지막 몫은 같아도 처음 가진 수에 따라 더 받을 수는 다르다. 큰 묶음을 넣을 수 있는 곳을 좁힌 뒤 작은 묶음까지 놓아야 낱개로 채울 수 있는 자리가 모두 드러난다.",
  cases: supplies.map(make),
  solve(content, figure) {
    const [ga, na, da, a, b, c, d, loose] = read(
      content,
      figure,
      /^가, 나, 다 모둠에는 집게가 차례로 \$(\d)\$개, \$(\d)\$개, \$(\d)\$개 있습니다\. 선생님은 집게 \$([2-9]|10)\$개짜리, \$([2-9]|10)\$개짜리, \$([2-9]|10)\$개짜리, \$([2-9]|10)\$개짜리 한 묶음씩과 낱개 \$([1-9])\$개를 준비했습니다\. 이를 남김없이 나누어 주니 세 모둠이 가진 집게 수가 같아졌습니다\. 묶음은 풀지 않고 통째로 주었습니다\. 마지막에 한 모둠이 가진 집게 수를 구하세요\. 또 낱개로 받은 집게 수를 가, 나, 다 모둠 순서로 묶어 모두 구하고, 빠짐없이 찾은 이유를 써 보세요\.$/,
    ).map(Number);
    if (new Set([a, b, c, d]).size !== 4)
      throw new Error("묶음 크기를 확인하세요.");
    // Start with the loose clips. Try every recipient independently, without
    // assuming an order of capacities or even knowing the common quota.
    const options: string[] = [];
    let quota = 0;
    for (let x = 0; x <= loose; x++)
      for (let y = 0; y <= loose - x; y++) {
        const z = loose - x - y;
        const counts = [ga + x, na + y, da + z];
        for (let way = 0; way < 81; way++) {
          const row = counts.slice();
          let code = way;
          for (const pack of [a, b, c, d]) {
            row[code % 3] += pack;
            code = Math.floor(code / 3);
          }
          if (row[0] === row[1] && row[1] === row[2]) {
            quota = row[0];
            options.push(tuple([x, y, z]));
            break;
          }
        }
      }
    if (!options.length) throw new Error("세 모둠에 나눌 수 없습니다.");
    return `한 모둠에 $${quota}$개, 낱개는 ${options.join(", ")}`;
  },
});
