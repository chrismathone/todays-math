import type { ReasoningCase } from "../types";
import {
  divide,
  division,
  mark,
  minus,
  plus,
  range,
  reach,
  read,
  times,
  tuple,
} from "./common";

type Given = readonly [children: number, atLeast: number, returned: number];
const games: readonly Given[] = [
  [5, 2, 4],
  [5, 2, 6],
  [6, 2, 1],
  [6, 2, 2],
  [10, 3, 2],
  [9, 4, 4],
  [6, 3, 5],
  [6, 3, 6],
  [7, 3, 6],
  [8, 2, 1],
  [10, 4, 6],
  [8, 3, 3],
  [8, 3, 5],
  [9, 2, 2],
  [9, 3, 4],
  [10, 2, 1],
];

function make([children, atLeast, returned]: Given): ReasoningCase {
  const checks: string[] = [];
  const possible: [number, number][] = [];
  let short = false;
  let rejected = 0;
  for (const late of range(atLeast, children - 1)) {
    const early = children - late;
    const pool = early * returned;
    const start = `뒤에 온 어린이가 ${late}명이면 먼저 온 어린이는 ${minus(children, late)}명이고, 모은 고리는 ${times(early, returned)}개이다.`;
    if (pool < late) {
      rejected = late;
      short = true;
      checks.push(
        `${start} 고리 ${pool}개로는 ${late}명에게 한 개씩도 줄 수 없다.` +
          (early > 1
            ? " 뒤에 온 어린이가 더 많으면 고리를 내놓는 사람은 줄고 받는 사람은 늘어나므로 역시 모자란다."
            : ""),
      );
      break;
    }
    const share = Math.floor(pool / late);
    if (pool % late) {
      rejected = late;
      checks.push(
        `${start} 한 명에게 ${share}개씩 주면 ${times(late, share)}개로 ${pool}개보다 적고, ${share + 1}개씩 주면 ${times(late, share + 1)}개로 ${pool}개보다 많다. 고리를 쪼갤 수 없으므로 남김없이 똑같이 나눌 수 없다.`,
      );
      continue;
    }
    possible.push([late, share]);
    checks.push(
      `${start} 모두 나누면 한 명의 몫이 ${divide(pool, late)}개로 딱 맞는다.`,
    );
  }
  const answer = possible.map(tuple).join(", ");
  const [first, amount] = possible[0];
  const [last, least] = possible[possible.length - 1];
  const initial = children - first;
  return {
    parameters: { children, atLeast, returned },
    branch: !short
      ? "먼저 온 한 명까지 모두 확인"
      : least === 1
        ? "한 개씩 받은 뒤부터 부족"
        : "한 개씩은 남김없이 나눌 수 없음",
    content: `고리 던지기를 하려고 먼저 온 어린이에게만 고리를 나누어 주었습니다. 뒤에 적어도 ${atLeast}명이 더 와서 모두 ${children}명이 되었습니다. 먼저 온 어린이가 한 명당 ${returned}개씩 내놓은 고리만 뒤에 온 어린이에게 남김없이 나누어 주니 모두 같은 수의 고리를 갖게 되었습니다. 뒤에 온 어린이 수와 마지막에 한 명이 가진 고리 수를 이 순서로 짝지어 모두 구하고, 다른 짝이 없는 이유를 써 보세요.`,
    answer,
    steps: [
      `뒤에 온 어린이가 받은 고리는 모두 먼저 온 어린이가 내놓은 것이다. 따라서 뒤에 온 어린이 수를 정하면 고리를 내놓은 사람 수와 모은 고리 수가 차례로 정해진다.`,
      `뒤에 온 어린이는 적어도 ${atLeast}명이다. 처음에 고리를 받은 어린이도 적어도 한 명이므로 뒤에 온 어린이는 많아야 ${minus(children, 1)}명이다. 모은 고리를 이들에게 남김없이 똑같이 줄 수 있어야 한다.`,
      ...checks,
      `먼저 온 어린이도 고리를 내놓고 나서 같은 수를 가져야 한다. 그러려면 처음에 마지막 몫보다 ${returned}개씩 더 받으면 된다.`,
      ...possible.map(([late, share]) => {
        const early = children - late;
        return `${tuple([late, share])}의 경우 먼저 온 ${early}명이 처음에 ${plus(share, returned)}개씩 받으면 ${minus(share + returned, returned)}개씩 남는다. 내놓은 ${times(early, returned)}개는 뒤에 온 ${late}명이 ${share}개씩 받는 데 필요한 ${times(late, share)}개와 같다. 이렇게 하면 ${plus(early, late)}명이 모두 ${share}개씩 갖는다.`;
      }),
      `따라서 구하는 짝은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `뒤에 온 어린이 수가 ${atLeast}명부터 ${children - 1}명까지이고 먼저 온 어린이 한 명당 ${returned}개를 모은다고 설명한다.`,
        `뒤에 ${first}명이 오면 ${initial}명이 고리를 내놓는다고 구한다.`,
        `먼저 온 어린이 수를 ${children - atLeast}명부터 한 명씩 줄여 가며 각 경우에 고리를 받을 사람 수를 적는다.`,
        `뒤에 온 사람까지 넣어 ${children}명 모두가 ${returned}개씩 내놓았다고 본다.`,
      ),
      mark(
        `모은 고리를 뒤에 온 사람들에게 같은 수씩 남김없이 줄 수 있는 ${possible.length}가지와 ${rejected}명일 때 안 되는 이유를 포함하여 범위를 빠짐없이 살핀다.`,
        `고리 ${initial * returned}개를 ${first}명에게 나누어 한 명당 ${amount}개가 됨을 구한다.`,
        `먼저 온 쪽에서 낸 고리 수와 뒤에 온 쪽에서 받은 고리 수가 같은지 곱셈구구로 찾는다. 예를 들어 ${last}명이 ${least}개씩 받으려면 ${last * least}개가 필요하다.`,
        `모은 ${initial * returned}개를 뒤에 온 ${first}명에게만 나누어야 하는데 ${children}명에게 다시 나눈다.`,
      ),
      mark(
        `각 짝에서 마지막 몫에 ${returned}개씩 보태어 처음 몫을 정하고 모두 같은 몫을 가질 수 있음을 확인한다.`,
        `뒤에 ${last}명이 온 경우 먼저 온 사람이 처음에 ${least + returned}개씩 가졌다고 밝힌다.`,
        `마지막에 한 사람당 ${amount}개씩 가진 모습에서 거꾸로 뒤에 온 ${first}명의 고리를 모아 먼저 온 ${initial}명에게 돌려주는 방법으로 각 짝을 확인한다.`,
        `먼저 온 사람이 처음에 받았던 ${amount + returned}개를 마지막 몫으로 쓴다.`,
      ),
    ],
  };
}

export const rings = reach({
  id: "reasoning-g3-reach-rings",
  section: division,
  title: "고리 던지기에 뒤늦게 온 어린이",
  difficulty: "심화중",
  insight:
    "뒤에 온 사람이 많아지면 고리를 내놓는 사람 수와 나누어 받을 사람 수가 반대로 바뀐다. 모은 고리를 나눌 수 있어도 먼저 온 사람의 몫까지 맞출 수 있는지 확인해야 한다.",
  cases: games.map(make),
  solve(content, figure) {
    const [minimum, total, give] = read(
      content,
      figure,
      /^고리 던지기를 하려고 먼저 온 어린이에게만 고리를 나누어 주었습니다\. 뒤에 적어도 \$([1-9])\$명이 더 와서 모두 \$([1-9]|10)\$명이 되었습니다\. 먼저 온 어린이가 한 명당 \$([1-9])\$개씩 내놓은 고리만 뒤에 온 어린이에게 남김없이 나누어 주니 모두 같은 수의 고리를 갖게 되었습니다\. 뒤에 온 어린이 수와 마지막에 한 명이 가진 고리 수를 이 순서로 짝지어 모두 구하고, 다른 짝이 없는 이유를 써 보세요\.$/,
    ).map(Number);
    // Work backwards from each possible initial quota. Its total must still
    // cover the whole group after each original child gives up some rings.
    const matches: string[] = [];
    for (let before = total * give; before > give; before--) {
      const all = total * (before - give);
      if (all % before) continue;
      const arrived = total - all / before;
      if (arrived >= minimum) matches.push(tuple([arrived, before - give]));
    }
    if (!matches.length) throw new Error("고리를 똑같이 나눌 수 없습니다.");
    return matches.join(", ");
  },
});
