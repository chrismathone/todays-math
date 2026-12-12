import { tuples } from "../middle/shared";
import { read } from "../m1Depth/shared";
import { list, mark } from "../m1Medium/shared";
import type { ReasoningCase } from "../types";
import { advanced } from "./advanced";

// The fourth uncut length forces a lower bound on one perimeter. The
// sample includes pages where no optimal split separates the two pieces,
// pages allowing both arrangements and pages requiring separation.
const givens = [
  [2, 4, 7, 8, 10],
  [3, 4, 10, 12, 16],
  [3, 7, 11, 13, 15],
  [3, 4, 7, 10, 12],
  [3, 5, 9, 11, 14],
  [3, 7, 9, 11, 10],
  [4, 5, 9, 12, 16],
  [5, 6, 8, 12, 17],
  [2, 3, 5, 8, 7],
  [3, 8, 13, 14, 11],
  [4, 7, 10, 12, 9],
  [5, 6, 11, 12, 8],
  [3, 5, 8, 13, 17],
  [4, 8, 11, 13, 15],
  [5, 8, 11, 14, 16],
  [6, 10, 12, 13, 11],
] as const;

function make([a, b, c, d, length]: (typeof givens)[number]): ReasoningCase {
  const total = a + b + c + d + length;
  const target = d + 1;
  const big = d + target,
    small = total - big;
  const gap = big - small;
  const sticks = [a, b, c];
  const cuts = new Set<number>();
  const work: string[] = [];
  const matching = sticks.find((t) => a + b + c - t === target);
  const equations = `$${a}+${b}=${a + b}$, $${a}+${c}=${a + c}$, $${b}+${c}=${b + c}$`;
  const intro = `길이가 $${d}$인 막대와 함께 자르지 않은 막대 두 개를 쓰는 경우, 가능한 두 길이의 합은 ${equations}이다.`;
  if (matching) {
    const rest = sticks.filter((t) => t !== matching);
    const least = Math.floor((length - matching) / 2) + 1;
    const most = Math.floor(length / 2);
    const valid = Array.from({ length: most - least + 1 }, (_, i) => least + i);
    valid.forEach((x) => cuts.add(x));
    work.push(
      `${intro} 합이 $${target}$인 두 길이는 $${rest[0]}$와 $${rest[1]}$이므로 다른 삼각형에는 길이 $${matching}$인 막대와 자른 두 조각이 들어간다.`,
      `두 조각을 $x$, $${length}-x$라 하고 $x$가 더 길지 않게 잡는다. $x$와 같거나 더 긴 조각이 하나 더 있으므로 $2x$는 $${length}$을 넘지 않는다. $2\\times ${most}=${2 * most}$이고 $2\\times ${most + 1}=${2 * (most + 1)}>${length}$이므로 $x$는 $1$부터 $${most}$까지이다. 두 조각의 합은 $${length}>${matching}$이다. 길이가 $${length}-x$인 조각도 나머지 두 변의 합보다 짧아야 하므로 $${length}-x<x+${matching}$, 즉 $2x>${length}-${matching}=${length - matching}$이어야 한다.`,
      `$2\\times ${least - 1}=${2 * (least - 1)}$까지는 이 조건에 맞지 않고 $2\\times ${least}=${2 * least}$부터 맞는다. 따라서 가능한 $x$는 ${list(valid)}이고 두 조각의 길이는 ${tuples(valid.map((x) => [x, length - x]))}이다. 이때 다른 삼각형의 둘레는 언제나 $${matching}+${length}=${small}$이다.`,
    );
  } else work.push(`${intro} 합이 $${target}$인 짝은 없다.`);
  let separate = 0;
  for (const t of sticks) {
    const piece = target - t;
    const left = length - piece;
    const lead = `길이가 $${d}$와 $${t}$인 두 막대에 붙일 조각은 $${target}-${t}=${piece}$이고 남는 길이는 $${length}-${piece}=${left}$이다.`;
    if (left <= 0) {
      work.push(`${lead} 두 조각이 모두 양수여야 하므로 불가능하다.`);
      continue;
    }
    const [u, v, w] = [...sticks.filter((x) => x !== t), left].sort(
      (x, y) => x - y,
    );
    const test = `다른 세 길이는 $${u},${v},${w}$이고 $${u}+${v}=${u + v}${u + v === w ? "" : u + v > w ? ">" + w : "<" + w}$이다.`;
    if (u + v <= w) {
      work.push(
        `${lead} ${test} ${u + v === w ? "두 짧은 길이의 합이 가장 긴 길이와 같아 세 점이 한 직선에 놓인다." : "두 짧은 길이의 합이 가장 긴 길이보다 작아 두 원이 만나지 않는다."}`,
      );
      continue;
    }
    cuts.add(Math.min(piece, left));
    separate++;
    work.push(
      `${lead} ${test} 따라서 두 삼각형을 모두 작도할 수 있고 둘레는 $${d}+${t}+${piece}=${big}$, $${u}+${v}+${w}=${small}$이다.`,
    );
  }
  const splits = [...cuts].sort((m, n) => m - n).map((x) => [x, length - x]);
  const answer = `최소 차 $${gap}\\,\\mathrm{cm}$, 두 조각의 길이 ${tuples(splits)}`;
  return {
    parameters: { sticks: [a, b, c, d], length },
    branch: matching
      ? separate
        ? "두 조각을 모아도 나누어도 가능"
        : "두 조각을 같은 삼각형에 써야 함"
      : "두 조각을 서로 다른 삼각형에 써야 함",
    content: `길이의 단위는 $\\mathrm{cm}$이다. 길이가 $${a},${b},${c},${d}$인 막대가 하나씩 있다. 길이가 $${length}$인 다른 막대 하나를 길이가 자연수인 두 조각으로 잘라 보탠다. 여섯 막대의 길이를 세 개씩 나누어 두 삼각형의 세 변으로 각각 한 번씩 사용한다.\n\n두 삼각형을 모두 작도할 수 있을 때 둘레의 차의 최솟값과 그때 가능한 두 조각의 길이를 모두 구하시오. 두 조각의 순서는 구별하지 않는다. 그보다 차를 줄일 수 없는 이유와 실제로 작도할 수 있는 이유를 설명하시오.`,
    answer,
    steps: [
      `자르는 위치가 달라도 두 둘레의 합은 $${a}+${b}+${c}+${d}+${length}=${total}$로 일정하다. 따라서 한 삼각형의 둘레가 반드시 절반을 넘는다면 그 둘레를 가장 작게 만들어야 차도 가장 작아진다.`,
      `길이가 $${d}$인 막대가 들어간 삼각형에 주목한다. 다른 두 변의 합은 $${d}$보다 크고 자연수이므로 적어도 $${d}+1=${target}$이다. 따라서 이 삼각형의 둘레는 적어도 $${d}+${target}=${big}$이고 다른 둘레는 아무리 커도 $${total}-${big}=${small}$이다.`,
      `$${big}>${small}$이므로 차는 적어도 $${big}-${small}=${gap}$이다. 큰 둘레가 $1$ 늘 때 작은 둘레는 $1$ 줄어 차는 $2$ 늘어난다. 따라서 이 차를 얻으려면 길이 $${d}$와 짝지을 두 변의 합이 정확히 $${target}$이어야 한다.`,
      `두 자연수의 합이 $${target}$이면 각각 $${target}-1=${d}$ 이하이다. 따라서 길이 $${d}$인 변이 가장 긴 변이고, 다른 두 변의 합 $${target}$이 이보다 크므로 삼각형을 이룬다. 자른 두 조각끼리는 합이 $${length}$이어서 $${target}$과 다르므로 이 자리에 함께 쓸 수 없다.`,
      ...work,
      `남긴 경우마다 두 삼각형에서 각각 가장 긴 변을 먼저 옮긴다. 그 양 끝을 중심으로 나머지 두 길이를 반지름으로 하는 원을 그리면, 중심 사이의 거리는 반지름의 차보다 크고 합보다 작아 두 점에서 만난다. 반지름의 차는 큰 반지름보다도 작고 큰 반지름은 처음 옮긴 변보다 길지 않기 때문이다. 교점 하나를 양 끝과 이으면 삼각형이 작도된다.`,
      `이처럼 두 둘레가 $${big}$와 $${small}$인 작도가 가능하다. 조각의 순서만 다른 경우와 같은 절단이 반복된 경우를 한 번씩 세면 답은 ‘${answer}’이다.`,
    ],
    methods: [
      mark(
        `세 변의 길이 조건으로 한 둘레가 $${big}$ 이상임을 보이고 합 $${total}$에서 차가 적어도 $${gap}$임을 보였다.`,
        `길이 $${d}$에 붙는 두 변의 합이 적어도 $${target}$임을 보였다.`,
        `작은 둘레를 $p$라 하고 $${total}-p$가 길이 $${d}$인 막대를 쓰는 삼각형의 둘레 이상이므로 $p$가 $${small}$을 넘지 못함을 보였다.`,
        `다른 두 변의 합이 $${d}$와 같을 때에도 삼각형을 만들 수 있다고 보았다.`,
      ),
      mark(
        `두 변의 합이 $${target}$일 때 자른 두 조각을 한 삼각형에서 쓰는 경우를 판정하고, 자르지 않은 두 변의 세 짝을 모두 조사했다.`,
        `두 조각의 합 $${length}$이 $${target}$과 다름을 확인했다.`,
        `자르지 않은 세 변으로 한 삼각형을 만드는 경우부터 조사하여 그 둘레가 $${big}$ 또는 $${small}$인 경우만 검사했다.`,
        `두 조각의 합만 살피고 나머지 막대 중 두 개를 길이 $${d}$인 막대와 함께 쓰는 경우를 조사하지 않았다.`,
      ),
      mark(
        `길이 $${d}$인 막대와 조각 한 개를 함께 쓸 때 남은 세 변도 확인하여 가능한 배치가 $${separate}$가지임을 보였다.`,
        `길이 $${a}$인 막대를 함께 쓴다면 필요한 조각이 $${target - a}$임을 계산했다.`,
        `다른 삼각형의 둘레 $${small}$에서 자르지 않은 두 길이를 빼어 남는 조각을 복원하고 세 길이를 대조했다.`,
        `길이 $${d}$인 막대가 있는 삼각형만 조사하고 반대쪽 삼각형의 가장 긴 변을 확인하지 않았다.`,
      ),
      mark(
        `절단 방법 $${splits.length}$가지를 중복 없이 세고 각각 두 원이 두 점에서 만나므로 차 $${gap}$을 이룰 수 있음을 보였다.`,
        `절단 $(${splits[0].join(",")})$에서 실제 두 둘레를 확인했다.`,
        `짧은 조각의 길이를 차례로 늘리며 여섯 길이를 나누고, 양쪽에서 한 변이 다른 두 변의 차보다 크고 합보다 작은 경우만 남겼다.`,
        `둘레가 $${big}$ 이상이라는 것만 보이고 두 삼각형을 실제로 작도할 수 있는지는 밝히지 않았다.`,
      ),
    ],
  };
}

export const construction = advanced({
  id: "reasoning-m1-bridge-construction",
  section: "작도",
  title: "막대 하나를 잘라 두 삼각형의 둘레 차 줄이기",
  insight:
    "한 변의 길이와 둘레의 합으로 차가 얼마나 작아질 수 있는지 증명하고, 두 조각을 모아 쓰거나 나누어 쓰는 각 배치에서 양쪽 작도가 동시에 가능한지 확인한다.",
  cases: givens.map(make),
  solve(content, figure) {
    const [a, b, c, d, length] = read(
      content,
      figure,
      /^길이의 단위는 \$\\mathrm\{cm\}\$이다\. 길이가 \$([1-9]\d*),([1-9]\d*),([1-9]\d*),([1-9]\d*)\$인 막대가 하나씩 있다\. 길이가 \$([1-9]\d*)\$인 다른 막대 하나를 길이가 자연수인 두 조각으로 잘라 보탠다\. 여섯 막대의 길이를 세 개씩 나누어 두 삼각형의 세 변으로 각각 한 번씩 사용한다\.\n\n두 삼각형을 모두 작도할 수 있을 때 둘레의 차의 최솟값과 그때 가능한 두 조각의 길이를 모두 구하시오\. 두 조각의 순서는 구별하지 않는다\. 그보다 차를 줄일 수 없는 이유와 실제로 작도할 수 있는 이유를 설명하시오\.$/,
    ).map(Number);
    // Enumerate every partition of the six actual lengths. Fix the
    // first stick to avoid exchanging the two unlabeled triangles.
    const perimeter = (sides: number[]) => {
      const sum = sides.reduce((x, y) => x + y, 0);
      return sides.every((x) => 2 * x < sum) ? sum : 0;
    };
    let best = Infinity;
    const cuts = new Set<number>();
    for (let x = 1; 2 * x <= length; x++) {
      const others = [b, c, d, x, length - x];
      for (let i = 0; i < 4; i++)
        for (let j = i + 1; j < 5; j++) {
          const first = perimeter([a, others[i], others[j]]);
          const second = perimeter(others.filter((_, k) => k !== i && k !== j));
          if (!first || !second) continue;
          const diff = Math.abs(first - second);
          if (diff < best) {
            best = diff;
            cuts.clear();
          }
          if (diff === best) cuts.add(x);
        }
    }
    if (!cuts.size) throw Error("두 삼각형을 동시에 작도할 수 없습니다.");
    return `최소 차 $${best}\\,\\mathrm{cm}$, 두 조각의 길이 ${tuples([...cuts].map((x) => [x, length - x]))}`;
  },
});
