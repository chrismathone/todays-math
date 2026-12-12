import type { ReasoningCase } from "../types";
import { comparison, frac, mark, range, read, third } from "./common";

const facts: readonly (readonly [whole: number, ga: number, na: number])[] = [
  [7, 5, 1],
  [8, 5, 3],
  [10, 8, 2],
  [9, 7, 3],
  [6, 4, 1],
  [8, 7, 2],
  [11, 10, 3],
  [9, 6, 1],
  [6, 2, 4],
  [8, 2, 6],
  [9, 1, 7],
  [11, 5, 9],
  [7, 2, 5],
  [10, 3, 8],
  [10, 1, 8],
  [12, 4, 9],
];

function make([whole, ga, na]: (typeof facts)[number]): ReasoningCase {
  const gaLarger = ga > na;
  const high = Math.max(ga, na),
    low = Math.min(ga, na);
  const erase = gaLarger ? "가" : "나",
    fill = gaLarger ? "나" : "가";
  const gap = high - low;
  const equal = gap % 2 === 0;
  const count = Math.floor(gap / 2) + 1;
  const finalGa = gaLarger ? ga - count : ga + count;
  const finalNa = gaLarger ? na + count : na - count;
  const answer = `$${count}$번, 가 띠 ${frac(finalGa, whole)}, 나 띠 ${frac(finalNa, whole)}`;
  return {
    parameters: { whole, ga, na },
    branch: `${erase} 띠에서 지워 ${equal ? "같아진 뒤 한 번 더" : "한 칸 차이에서 바로 뒤집기"}`,
    content: `크기가 같은 두 띠를 각각 똑같이 나누었습니다. 전체 칸 수를 분모로 하여 색칠한 부분을 나타내면 가 띠는 ${frac(ga, whole)}, 나 띠는 ${frac(na, whole)}입니다. 한 번에 한쪽 띠에서 색칠을 한 칸 지우고 다른 띠의 빈칸 하나를 칠합니다. 두 띠에서 색칠한 부분의 크기 순서를 처음과 반대로 만들려고 합니다. 가장 적은 횟수와 그때 두 띠의 분수를 구하고, 더 적은 횟수로는 안 되는 이유를 써 보세요.`,
    answer,
    steps: [
      `두 띠의 크기가 같고 모두 $${whole}$칸씩이므로 한 칸의 크기가 같다. 색칠한 칸 수는 가 띠가 $${ga}$칸, 나 띠가 $${na}$칸이다. $${high}>${low}$이므로 처음에는 ${erase} 띠의 색칠한 부분이 더 크다.`,
      `처음에 ${erase} 띠가 $${high}-${low}=${gap}$칸 더 많다. ${erase} 띠에서 한 칸을 지우고 ${fill} 띠에 한 칸을 칠하면 한쪽은 한 칸 줄고 다른 쪽은 한 칸 늘어 두 칸만큼 따라잡는다.`,
      `반대로 지우고 칠하면 ${erase} 띠가 더 앞서게 된다. 따라서 매번 ${erase} 띠에서 지우고 ${fill} 띠에 칠하는 것이 가장 빠르다.`,
      ...range(1, count).map(
        (i) =>
          `$${i}$번 바꾸면 ${erase} 띠는 $${high}-${i}=${high - i}$칸, ${fill} 띠는 $${low}+${i}=${low + i}$칸이다. ` +
          (high - i > low + i
            ? `아직 ${erase} 띠가 더 많다.`
            : high - i === low + i
              ? "두 띠의 색칠한 부분이 같아졌을 뿐 크기가 뒤바뀌지 않았다."
              : `이때 처음으로 ${fill} 띠가 더 많다.`),
      ),
      `색칠한 칸 수의 합은 처음에 $${ga}+${na}=${ga + na}$칸이고 바꾼 뒤에도 $${finalGa}+${finalNa}=${ga + na}$칸으로 같다. 두 띠 모두 전체 $${whole}$칸은 그대로이고 $${low + count}>${high - count}$이므로 분수의 크기 순서가 뒤바뀐다.`,
      `따라서 가장 적은 횟수와 그때의 분수는 ${answer}이다.`,
    ],
    methods: [
      mark(
        `두 띠에서 한 칸의 크기가 같은 이유를 밝히고 처음에 ${erase} 띠가 $${gap}$칸 더 많음을 구한다.`,
        `분모가 $${whole}$로 같아 분자를 비교하면 됨을 설명한다.`,
        `같은 길이에 $${whole}$칸을 그린 뒤 색칠한 $${ga}$칸과 $${na}$칸을 포개어 남는 칸을 센다.`,
        `분모가 모두 $${whole}$이므로 색칠한 부분까지 같다고 본다.`,
      ),
      mark(
        `${erase} 띠에서 지우고 ${fill} 띠를 칠할 때 두 칸씩 따라잡으며 $${count - 1}$번까지는 ${equal ? "같아질 뿐" : "아직 한 칸 적어서"} 부족함을 설명한다.`,
        `${erase} 띠에서 한 칸을 지울 때 ${fill} 띠에 한 칸이 늘어나는 변화를 보인다.`,
        `$${count - 1}$번 안에 ${fill} 띠는 많아야 $${low + count - 1}$칸, ${erase} 띠는 적어도 $${high - count + 1}$칸이어서 거꾸로 될 수 없음을 보인다.`,
        equal
          ? `$${count - 1}$번 만에 두 분수가 같아진 것을 순서가 뒤바뀐 것으로 본다.`
          : `한 번에 한 칸만 따라잡는다고 생각하여 $${gap}$번을 모두 바꾼다.`,
      ),
      mark(
        `$${count}$번 뒤의 분자가 각각 $${finalGa}$와 $${finalNa}$임을 구하고 처음과 반대 순서가 됨을 확인한다.`,
        `$${count}$번 뒤 한 띠의 색칠한 부분을 분모가 $${whole}$인 분수로 나타낸다.`,
        `두 띠의 색칠한 칸 수를 합한 $${ga + na}$칸에서 한쪽의 바뀐 칸 수를 빼 다른 쪽을 확인한다.`,
        `$${count}$칸을 지운 만큼 전체 칸 수도 줄었다고 하여 분모를 $${whole - count}$로 바꾼다.`,
      ),
    ],
  };
}

export const reverseFamily = third({
  id: "reasoning-g3-fraction-reversal",
  title: "두 띠의 색칠한 부분이 처음으로 뒤바뀔 때",
  section: comparison,
  insight:
    "한 번에 두 띠의 분자가 함께 달라진다. 두 분수가 같은 경우를 제외하고 더 작았던 쪽이 처음으로 더 커지는 때를 찾아야 한다.",
  cases: facts.map(make),
  solve(content, figure) {
    const [a, n, b, m] = read(
      content,
      /^크기가 같은 두 띠를 각각 똑같이 나누었습니다\. 전체 칸 수를 분모로 하여 색칠한 부분을 나타내면 가 띠는 \$\\frac\{([1-9]\d?)\}\{([1-9]\d?)\}\$, 나 띠는 \$\\frac\{([1-9]\d?)\}\{([1-9]\d?)\}\$입니다\. 한 번에 한쪽 띠에서 색칠을 한 칸 지우고 다른 띠의 빈칸 하나를 칠합니다\. 두 띠에서 색칠한 부분의 크기 순서를 처음과 반대로 만들려고 합니다\. 가장 적은 횟수와 그때 두 띠의 분수를 구하고, 더 적은 횟수로는 안 되는 이유를 써 보세요\.$/,
      figure,
    ).map(Number);
    if (a >= n || b >= m || a === b || n !== m)
      throw new Error("두 띠의 칸 수와 분수가 맞지 않습니다.");
    // Shortest path with both move directions legal, including backtracking.
    const queue = [[a, b, 0]];
    const seen = new Set<number>();
    for (const [x, y, turn] of queue) {
      if (seen.has(x)) continue;
      seen.add(x); // y is determined by the conserved number of shaded cells.
      if (a < b ? x > y : y > x)
        return `$${turn}$번, 가 띠 ${frac(x, n)}, 나 띠 ${frac(y, n)}`;
      if (x > 0 && y < n) queue.push([x - 1, y + 1, turn + 1]);
      if (y > 0 && x < n) queue.push([x + 1, y - 1, turn + 1]);
    }
    throw new Error("순서를 바꿀 수 없습니다.");
  },
});
