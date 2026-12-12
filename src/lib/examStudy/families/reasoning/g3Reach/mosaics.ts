import { n } from "@/lib/elementary/format";
import type { ReasoningCase } from "../types";
import {
  decimals,
  list,
  mark,
  minus,
  notation,
  plus,
  reach,
  read,
  times,
  tuple,
} from "./common";

type Given = readonly [digits: readonly number[], gap: number];
const tiles: readonly Given[] = [
  [[1, 4, 5, 7, 9], 34],
  [[1, 6, 7, 8, 9], 18],
  [[1, 4, 5, 8, 9], 44],
  [[1, 4, 6, 7, 9], 27],
  [[3, 4, 5, 7, 9], 19],
  [[2, 5, 6, 7, 8], 13],
  [[1, 2, 3, 5, 9], 14],
  [[1, 2, 5, 7, 9], 12],
  [[2, 3, 6, 7, 8], 45],
  [[2, 3, 6, 8, 9], 35],
  [[2, 5, 6, 8, 9], 24],
  [[1, 5, 6, 7, 8], 17],
  [[1, 2, 5, 8, 9], 37],
  [[3, 4, 6, 8, 9], 15],
  [[4, 5, 6, 7, 8], 17],
  [[2, 5, 6, 7, 9], 16],
];

const pair = (smaller: number, larger: number) =>
  n(`(${notation(smaller)}, ${notation(larger)})`);
function make([digits, gap]: Given): ReasoningCase {
  const width = digits[4] - digits[0];
  const low = Math.floor(gap / 10),
    high = low + 1;
  const min =
    low === 1
      ? "왼쪽 숫자가 서로 달라 차가 적어도 한 묶음은 된다."
      : `왼쪽 차가 ${low - 1}묶음까지라면 묶음에서 많아야 ${times(10, low - 1)}개, 낱개까지 더해도 많아야 ${plus((low - 1) * 10, width)}개 차이이므로 ${gap}개에 못 미친다.`;
  const max = `왼쪽 차가 ${high + 1}묶음부터는 묶음에서만 적어도 ${times(10, high + 1)}개 차이가 난다. 낱개로 가장 많이 줄여도 ${minus((high + 1) * 10, width)}개 차이이므로 ${gap}개를 넘는다.`;
  const candidates = (distance: number) => {
    const groups: number[][] = [];
    const trials: string[] = [];
    for (const start of digits) {
      const end = start + distance;
      if (end > digits[4]) {
        trials.push(
          `${plus(start, distance)}부터는 가장 큰 숫자 ${digits[4]}를 넘는다.`,
        );
        break;
      }
      const present = digits.includes(end);
      if (present) groups.push([start, end]);
      trials.push(
        `${plus(start, distance)}에 맞는 조각이 ${present ? "있다" : "없다"}.`,
      );
    }
    return { groups, proof: trials.join(" ") };
  };
  const fits: { small: number; large: number; grow: boolean }[] = [];
  const details: string[] = [];
  const repeated: number[] = [];
  for (const delta of [low, high]) {
    const bulk = delta * 10;
    const grow = bulk < gap;
    const need = grow ? gap - bulk : bulk - gap;
    const left = candidates(delta),
      right = candidates(need);
    details.push(
      `왼쪽 차가 ${delta}묶음이면 ${times(10, delta)}개 차이이다. ${gap}개 차이가 되려면 큰 수 쪽의 낱개가 작은 수 쪽보다 ${grow ? minus(gap, bulk) : minus(bulk, gap)}개 더 ${grow ? "많아야" : "적어야"} 한다.`,
    );
    details.push(
      `왼쪽 숫자를 찾으려고 작은 숫자부터 ${delta}씩 더한다. ${left.proof} ${left.groups.length ? `왼쪽 짝은 ${left.groups.map(tuple).join(", ")}이다.` : "왼쪽에 놓을 수 있는 짝이 없다."}`,
    );
    if (!left.groups.length) continue;
    const tails = right.groups.map(([a, b]) => (grow ? [a, b] : [b, a]));
    details.push(
      `오른쪽은 ${need}개 차이가 필요하다. ${right.proof} ${tails.length ? `작은 수 쪽부터 쓴 오른쪽 짝은 ${tails.map(tuple).join(", ")}이다.` : "오른쪽에 놓을 수 있는 짝이 없다."}`,
    );
    if (!tails.length) continue;
    for (const [a, c] of left.groups) {
      const checks = tails.map(([b, d]) => {
        const shared = [b, d].filter((x) => x === a || x === c);
        if (shared.length) {
          repeated.push(shared[0]);
          return `오른쪽 짝 ${tuple([b, d])}에는 ${list(shared)} 조각이 겹쳐서 안 된다.`;
        }
        const small = 10 * a + b;
        const large = 10 * c + d;
        fits.push({ small, large, grow });
        return `오른쪽 짝 ${tuple([b, d])}에는 겹치는 조각이 없다. ${pair(small, large)}에서 $0.1$의 개수를 센다. 작은 수는 묶음에 ${times(10, a)}개, 낱개까지 ${plus(10 * a, b)}개이다. 큰 수는 묶음에 ${times(10, c)}개, 낱개까지 ${plus(10 * c, d)}개이므로 차는 ${minus(large, small)}개로 맞는다.`;
      });
      details.push(
        `왼쪽 짝이 ${tuple([a, c])}인 경우이다. ${checks.join(" ")}`,
      );
    }
  }
  fits.sort((a, b) => a.small - b.small || a.large - b.large);
  const answer = fits.map((row) => pair(row.small, row.large)).join(", ");
  const { small, large } = fits[0];
  const first = pair(small, large);
  const more = fits.some((row) => row.grow),
    less = fits.some((row) => !row.grow);
  return {
    parameters: { digits, gap },
    branch:
      more && less
        ? "낱개가 더 많아도 더 적어도 가능"
        : more
          ? "낱개가 더 많아야 가능"
          : "낱개가 더 적어야 가능",
    content: `숫자 조각 ${list(digits)} 중 네 개를 골라 한 번씩만 씁니다. 소수점 왼쪽과 오른쪽에 조각을 한 개씩 놓아 소수 두 개를 만들었습니다. 두 수가 각각 $0.1$이 몇 개 모인 수인지 세어 보니 그 개수의 차가 ${gap}개였습니다. 두 수를 작은 수부터 짝지어 모두 구하고, 다른 짝이 없는 이유를 써 보세요.`,
    answer,
    steps: [
      `낱개인 $0.1$이 열 개 모이면 $1$이다. 소수점 왼쪽 숫자는 열 개씩 묶은 묶음 수이고, 오른쪽 숫자는 묶음에 넣지 않은 낱개 수이다. 따라서 묶음 수와 낱개 수를 나누어 비교할 수 있다.`,
      `숫자 조각을 한 번씩만 쓰므로 두 수의 왼쪽 숫자는 다르다. 오른쪽 숫자의 차는 많아야 ${minus(digits[4], digits[0])}개로 한 묶음인 $10$개에 못 미친다. 그러므로 왼쪽 숫자가 큰 쪽에 $0.1$이 더 많이 들어 있다.`,
      min,
      max,
      `따라서 왼쪽 숫자의 차는 ${low} 또는 ${high}뿐이다. 두 수의 왼쪽끼리, 오른쪽끼리 짝을 지을 때 모두 작은 수에 놓을 숫자를 먼저 쓴다.`,
      ...details,
      `왼쪽 숫자의 차에 따라 오른쪽 숫자의 차와 순서가 정해지며, 같은 조각을 두 번 쓴 경우는 모두 뺐다. 따라서 구하는 두 수의 짝은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `왼쪽 한 묶음은 $0.1$ 열 개이고 낱개 차는 많아야 ${width}개이므로 ${gap}개 차이에 맞는 왼쪽 숫자의 차를 ${low}와 ${high}로 좁힌다.`,
        `${first}에서 작은 수는 $0.1$이 ${small}개인 수임을 설명한다.`,
        `왼쪽에 놓을 수 있는 두 숫자를 모두 고르고 각 경우에 $0.1$ 개수 차가 ${gap}개가 되려면 오른쪽에서 얼마나 더 필요하거나 줄어야 하는지 구한다.`,
        `왼쪽 숫자와 오른쪽 숫자 한 칸을 모두 $0.1$ 한 개로 센다.`,
      ),
      mark(
        `${low}묶음 차이에서는 큰 수 쪽에 낱개가 ${gap - low * 10}개 더 많고, ${high}묶음 차이에서는 ${high * 10 - gap}개 더 적어야 함을 이용해 가능한 숫자를 짝짓는다.`,
        `${first}에서 낱개의 차가 ${Math.max(large % 10, small % 10) - Math.min(large % 10, small % 10)}개임을 구한다.`,
        `작은 수를 만들 수 있는 모든 조각 짝에 대하여 $0.1$의 개수를 ${gap}개 늘려 얻은 수의 왼쪽과 오른쪽 숫자를 읽는다.`,
        `큰 수의 오른쪽 숫자도 늘 더 커야 한다고 보아 ${high}묶음 차이를 확인하지 않는다.`,
      ),
      mark(
        `${repeated[0]}처럼 한 조각을 두 번 쓰는 경우를 빼고 ${fits.length}가지에서 각각 네 조각이 다르며 개수 차가 ${gap}개임을 보인다.`,
        `${first}에서 서로 다른 네 조각을 쓰고 $0.1$이 ${large}개와 ${small}개여서 차가 맞음을 보인다.`,
        `쓰지 않을 조각을 하나씩 바꿔 가며 남은 네 조각으로 두 수를 만드는 방법을 표에 적어 ${gap}개 차이가 나는 것만 모은다.`,
        `${repeated[0]} 조각을 왼쪽과 오른쪽에 거듭 쓴 경우도 넣는다.`,
      ),
    ],
  };
}

export const mosaics = reach({
  id: "reasoning-g3-reach-mosaics",
  section: decimals,
  title: "숫자 조각으로 만든 두 소수",
  difficulty: "심화상",
  insight:
    "한 묶음에 $0.1$이 열 개씩 들어 있다. 낱개가 많은 쪽에 묶음도 많다고 단정할 수 없으므로 두 가지 묶음 차이를 모두 살핀 뒤 숫자 조각이 겹치지 않는 짝만 골라야 한다.",
  cases: tiles.map(make),
  solve(content, figure) {
    const values = read(
      content,
      figure,
      /^숫자 조각 \$([1-9])\$, \$([1-9])\$, \$([1-9])\$, \$([1-9])\$, \$([1-9])\$ 중 네 개를 골라 한 번씩만 씁니다\. 소수점 왼쪽과 오른쪽에 조각을 한 개씩 놓아 소수 두 개를 만들었습니다\. 두 수가 각각 \$0\.1\$이 몇 개 모인 수인지 세어 보니 그 개수의 차가 \$([1-9]\d?)\$개였습니다\. 두 수를 작은 수부터 짝지어 모두 구하고, 다른 짝이 없는 이유를 써 보세요\.$/,
    );
    const goal = Number(values.pop());
    if (new Set(values).size !== 5) throw new Error("숫자 조각이 겹칩니다.");
    const matches: number[][] = [];
    // Permute four physical tiles. Concatenation reads their tenths count
    // directly, independent of the proof by two possible bundle gaps.
    for (const a of values)
      for (const b of values)
        for (const c of values)
          for (const d of values) {
            if (new Set([a, b, c, d]).size !== 4) continue;
            const x = Number(a + b),
              y = Number(c + d);
            if (y - x === goal) matches.push([x, y]);
          }
    if (!matches.length) throw new Error("만들 수 있는 두 수가 없습니다.");
    return matches
      .sort(([a], [b]) => a - b)
      .map(([a, b]) => pair(a, b))
      .join(", ");
  },
});
