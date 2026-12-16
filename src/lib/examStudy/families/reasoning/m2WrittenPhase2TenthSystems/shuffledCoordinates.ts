import { mark, read, requireCondition, written } from "../foundations/shared";
import { proof, response } from "../lessons/shared";
import { meaning } from "../m2Systems/common";

type Four = readonly [number, number, number, number];
const list = (values: readonly number[]) => `$${values.join(",")}$`;
const pair = (x: number, y: number) => `$(${x},${y})$`;
const tuple = (values: readonly number[]) => `$(${values.join(",")})$`;
const answerText = (rows: number[][]) =>
  rows.length
    ? `가능한 기록은 ${rows.map(tuple).join(", ")}이다.`
    : "가능한 기록은 없다.";

function make(
  xs: Four,
  ys: Four,
  b: number,
  total: number,
  c: number,
  target: number,
) {
  const first = xs.flatMap((x) =>
    ys.filter((y) => x + b * y === total).map((y) => [x, y]),
  );
  const common = first.find(([x, y]) => c * x + y === target);
  const checks: string[] = [];
  const hits: number[][] = [];
  if (common) {
    for (const [u, v] of first) {
      if (u === common[0]) continue;
      const rest = ys.filter((y) => y !== v && y !== common[1]);
      const accepted: number[][] = [];
      const rejected: number[][] = [];
      for (const order of [rest, [...rest].reverse()]) {
        let i = 0;
        const attempt = xs.map((x) =>
          x === common[0] ? common[1] : x === u ? v : order[i++],
        );
        const count = xs.filter(
          (x, index) => x + b * attempt[index] === total,
        ).length;
        (count === 2 ? accepted : rejected).push(attempt);
      }
      hits.push(...accepted);
      checks.push(
        `첫째 식에만 맞는 쌍을 ${pair(u, v)}로 고르면 남은 두 수는 ${list(rest)}이다. ${accepted.length ? `${accepted.map(tuple).join(", ")}에서는 첫째 식을 만족하는 쌍이 정확히 두 개이다.` : ""} ${rejected.length ? `${rejected.map(tuple).join(", ")}에서는 남은 쌍도 첫째 식을 만족하므로 탈락한다.` : ""}`
          .trim()
          .replace(/ {2,}/g, " "),
      );
    }
  }
  hits.sort((a, z) => {
    const firstDifference = a.findIndex((y, i) => y !== z[i]);
    return firstDifference === -1 ? 0 : a[firstDifference] - z[firstDifference];
  });
  const answer = answerText(hits);
  return {
    parameters: { xs, ys, b, total, c, target },
    branch: hits.length
      ? "남은 수를 배치해 복원"
      : "두 조건을 함께 만족하는 배치 없음",
    content: `네 순서쌍의 $x$좌표는 순서대로 ${list(xs)}이다. $y$좌표는 ${list(ys)}를 각각 한 번씩 써서 정한다. 네 쌍 중 첫째 식 $x+${b}y=${total}$을 만족하는 쌍은 정확히 두 개이고, 그 두 쌍 중 둘째 식 $${c}x+y=${target}$도 만족하는 쌍은 정확히 한 개이다. 가능한 기록을 모두 구하시오. 기록은 주어진 $x$좌표 순서에 맞추어 네 $y$좌표를 적는다.`,
    ...response(
      answer,
      "각 가로 좌표에 세로 좌표 하나를 연결한다. 첫째 식에 맞는 연결부터 구한다.",
      mark(
        `첫째 식의 $y$좌표는 $y=(${total}-x)\\div ${b}$이다. 주어진 $x$ 순서대로 계산한 값은 $(${xs.map((x) => total - x).join(",")})$의 각 수를 $${b}$로 나눈 값이다. 나눈 결과가 주어진 $y$좌표 중 하나인 경우만 남기면 ${first.map(([x, y]) => pair(x, y)).join(", ")}이다.`,
        "첫째 식에서 주어진 $x$에 대응하는 $y$를 하나 이상 구했다.",
        "가능한 순서쌍을 표에 적고 첫째 식에 맞는 칸을 표시해도 된다.",
        "첫째 식을 만족하더라도 목록에 없는 $y$좌표를 사용할 수 있다고 판단했다.",
      ),
      "둘째 식에 맞는 쌍은 첫째 식에 맞는 목록 안에서만 센다.",
      mark(
        `이 쌍을 둘째 식의 좌변에 넣은 값은 차례로 ${list(first.map(([x, y]) => c * x + y))}이다. ${common ? `$${target}$에 해당하는 ${pair(common[0], common[1])}이 두 식의 공통해이므로 이 쌍이 기록에 반드시 있어야 한다.` : `$${target}$인 값이 없으므로 두 식에 공통으로 맞는 쌍을 기록할 수 없다.`}`,
        "첫째 식에 맞는 쌍을 둘째 식에 대입했다.",
        "둘째 식에 맞는 후보부터 표시하고 첫째 식에 맞는 후보와 겹치는 쌍을 찾아도 된다.",
        "둘째 식에만 맞는 쌍도 공통해로 셌다.",
      ),
      mark(
        common
          ? checks.length
            ? `공통해를 기록한 다음 첫째 식에만 맞는 쌍 하나를 고른다. 첫째 식은 서로 다른 $x$에 서로 다른 $y$를 정하므로 두 쌍의 좌표는 겹치지 않는다. ${checks.join(" ")} 가능한 둘째 쌍과 남은 두 자리의 두 배치를 모두 확인했다. ${answer}`
            : `첫째 식에 맞는 쌍은 공통해 하나뿐이다. 따라서 첫째 식을 만족하는 쌍을 두 개 기록할 수 없다. ${answer}`
          : `두 식에 공통으로 맞는 쌍을 반드시 기록해야 한다. 그런 쌍이 없으므로 나머지 수의 배치로 조건을 채울 수 없다. ${answer}`,
        common && checks.length
          ? "두 쌍을 고정한 다음 아직 쓰지 않은 $y$만 남겼다."
          : "두 조건을 동시에 만족시키려면 어떤 쌍이 더 필요한지 설명했다.",
        "네 $y$좌표의 모든 배열을 만들고 두 가지 개수 조건을 직접 확인해도 된다.",
        common && checks.length
          ? "한 $y$좌표를 두 번 쓰거나 남은 쌍이 첫째 식을 만족하는지 확인하지 않았다."
          : "첫째 식에 필요한 쌍이 모자라도 남은 수를 임의로 배치했다.",
      ),
    ),
  };
}

export const shuffledCoordinates = written({
  id: "reasoning-m2-lower-system-shuffled-coordinates",
  grade: "중2",
  section: meaning,
  difficulty: "심화하",
  directSelectionOnly: true,
  prerequisites: ["m1-04-01-c2"],
  title: "공통해를 단서로 뒤섞인 좌표 기록 맞추기",
  insight:
    "첫째 식이 허용하는 연결 중 공통해를 고정한 뒤, 남은 좌표를 한 번씩 배치해 두 가지 개수 조건을 함께 검사한다.",
  cases: [
    make([2, 7, 10, 11], [2, 3, 4, 6], 3, 19, 2, 23),
    make([5, 7, 8, 11], [2, 3, 4, 5], 4, 23, 4, 32),
    make([1, 4, 7, 10], [1, 3, 4, 6], 2, 13, 4, 10),
    make([1, 3, 5, 10], [2, 3, 4, 5], 2, 9, 2, 6),
    make([2, 7, 10, 11], [2, 3, 4, 6], 3, 19, 3, 26),
    make([5, 7, 8, 11], [2, 3, 4, 5], 4, 23, 3, 24),
    make([2, 4, 7, 10], [1, 3, 4, 6], 2, 8, 3, 9),
    make([1, 2, 5, 10], [1, 2, 3, 5], 2, 6, 4, 10),
  ],
  inspect(content) {
    const [X, Y, B, T, C, M] = read(
      content,
      /^네 순서쌍의 \$x\$좌표는 순서대로 \$([\d,]+)\$이다\. \$y\$좌표는 \$([\d,]+)\$(?:를|을) 각각 한 번씩 써서 정한다\. 네 쌍 중 첫째 식 \$x\+(\d+)y=(\d+)\$(?:을|를) 만족하는 쌍은 정확히 두 개이고, 그 두 쌍 중 둘째 식 \$(\d+)x\+y=(\d+)\$도 만족하는 쌍은 정확히 한 개이다\. 가능한 기록을 모두 구하시오\. 기록은 주어진 \$x\$좌표 순서에 맞추어 네 \$y\$좌표를 적는다\.$/,
    );
    const xs = X.split(",").map(Number),
      ys = Y.split(",").map(Number);
    const [b, total, c, target] = [B, T, C, M].map(Number);
    requireCondition(
      new Set(xs).size === 4 &&
        xs.length === 4 &&
        new Set(ys).size === 4 &&
        ys.length === 4,
    );
    const permute = (pool: number[]): number[][] =>
      pool.length === 0
        ? [[]]
        : pool.flatMap((y) =>
            permute(pool.filter((v) => v !== y)).map((rest) => [y, ...rest]),
          );
    const rows = permute(ys).filter((values) => {
      const first = xs
        .map((x, i) => [x, values[i]])
        .filter(([x, y]) => x + b * y === total);
      return (
        first.length === 2 &&
        first.filter(([x, y]) => c * x + y === target).length === 1
      );
    });
    return proof(
      answerText(rows),
      `$y=(${total}-x)\\div ${b}$`,
      `$${target}$`,
      rows.length ? rows.map(tuple) : answerText(rows),
    );
  },
});
