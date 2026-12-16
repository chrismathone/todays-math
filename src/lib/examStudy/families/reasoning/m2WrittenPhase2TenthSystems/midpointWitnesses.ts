import {
  mark,
  only,
  read,
  requireCondition,
  written,
} from "../foundations/shared";
import { proof, range, response } from "../lessons/shared";
import { meaning } from "../m2Systems/common";
import { reasoningJosa } from "../reasoningJosa";

const pair = (x: number, y: number) => `$(${x},${y})$`;
const ends = (x: number, y: number, b: number, t: number) =>
  `${pair(x - b * t, y + t)}와 ${pair(x + b * t, y - t)}`;
const absent = "조건을 만족하는 두 끝점은 없다.";
const result = (x: number, y: number, pairs: string[]) =>
  pairs.length
    ? `중점은 ${pair(x, y)}이고, 두 끝점의 조합은 ${pairs.join(", ")}이다.`
    : absent;

function make(total: number, b: number, c: number, y: number) {
  const x = total - b * y;
  const target = c * x + y;
  const upper = Math.floor((total - 1) / b);
  const candidates = range(1, upper).map((v) => [total - b * v, v]);
  const end = Math.min(Math.floor((x - 1) / b), y - 1);
  const offsets = range(1, end);
  const answer = result(
    x,
    y,
    offsets.map((t) => ends(x, y, b, t)),
  );
  return {
    parameters: { total, b, c, target },
    branch: end === 0 ? "자연수 끝점 없음" : "자연수 끝점 복원",
    content: `좌표가 모두 자연수인 서로 다른 두 점을 고르려 한다. 두 점은 각각 $x+${b}y=${total}$를 만족해야 한다. 두 점의 중점도 좌표가 모두 자연수이고 $${c}x+y=${target}$를 만족해야 한다. 중점의 좌표와 가능한 두 끝점의 조합을 모두 구하시오. 두 끝점의 순서만 다른 경우는 한 가지로 센다. 조건을 만족하는 두 끝점이 없으면 그 이유를 설명하시오.`,
    ...response(
      answer,
      "중점의 각 좌표는 두 끝점의 해당 좌표를 더한 뒤 $2$로 나눈 값이다.",
      mark(
        `두 끝점 각각에서 $x+${b}y=${total}$이고 좌표별 평균이 중점의 좌표이다. 따라서 중점에서도 $x+${b}y$는 두 끝점에서의 값의 평균인 $${total}$이다. $x=${total}-${b}y\\ge 1$이고 $y$는 자연수이므로 $y$는 $1$부터 $${upper}$까지이다. 이 범위에서 첫째 식을 만족하는 순서쌍은 ${candidates.map(([u, v]) => pair(u, v)).join(", ")}이다.`,
        "중점에서도 첫째 식이 성립함을 보이거나 중점 후보의 범위를 구했다.",
        "두 끝점에서 첫째 식을 더하고 양변을 $2$로 나누어 중점의 식을 얻어도 된다.",
        "중점이 끝점과 다르다는 이유로 중점은 첫째 식을 만족할 수 없다고 판단했다.",
      ),
      "중점이 정해지면 두 끝점은 중점에서 서로 반대 방향으로 같은 만큼 떨어져 있어야 한다.",
      mark(
        `이 후보를 둘째 식의 좌변에 넣으면 차례로 ${candidates.map(([u, v]) => `$${c * u + v}$`).join(", ")}이다. 이 중 $${target}$인 것은 ${pair(x, y)} 하나이므로 가능한 중점은 ${pair(x, y)}뿐이다.`,
        "후보 중 한 쌍을 두 식에 넣어 중점 후보임을 확인했다.",
        "첫째 식에서 구한 $x$를 둘째 식에 넣어 중점의 두 좌표가 하나로 정해짐을 보여도 된다.",
        "후보가 첫째 식을 만족하는지만 보고 중점으로 정했다.",
      ),
      mark(
        `두 끝점의 $y$좌표가 같으면 첫째 식에 의해 $x$좌표도 같아진다. 따라서 서로 다른 두 끝점의 $y$좌표는 $${y}+t$, $${y}-t$인 자연수이고 $t$는 양의 정수이다. 첫째 식에 따라 $x$좌표는 차례로 $${x}-${b}t$, $${x}+${b}t$이다. 작아지는 두 좌표가 모두 $1$ 이상이어야 하므로 $t\\le ${y - 1}$이고 $${b}t\\le ${x - 1}$이다. ${end === 0 ? "두 조건을 함께 적용하면 $t\\le 0$이어서 양의 정수인 $t$를 고를 수 없다." : `두 조건을 함께 적용하면 $1\\le t\\le ${end}$이다. 이 범위의 각 $t$에서 두 끝점은 첫째 식에 맞고 평균은 ${pair(x, y)}가 된다.`} ${answer}`,
        "중점을 사이에 두고 두 끝점의 $y$좌표 차이를 같은 크기로 두었다.",
        "후보 목록에서 좌표별 합이 중점 좌표의 두 배인 쌍을 모두 골라도 된다.",
        "두 끝점의 $y$좌표만 자연수인지 확인하고 $x$좌표의 조건은 빠뜨렸다.",
      ),
    ),
  };
}

export const midpointWitnesses = written({
  id: "reasoning-m2-lower-system-midpoint-witnesses",
  grade: "중2",
  section: meaning,
  difficulty: "심화하",
  directSelectionOnly: true,
  prerequisites: ["m1-04-01-c6"],
  title: "공통해가 중점이 되는 두 자연수 해",
  insight:
    "두 끝점이 한 방정식을 만족하면 좌표별 평균도 그 식을 만족한다. 공통해를 중점으로 정한 뒤 좌표 합이 맞는 끝점을 모두 찾는다.",
  cases: [
    make(14, 2, 2, 1),
    make(17, 2, 3, 8),
    make(19, 3, 2, 6),
    make(20, 3, 3, 1),
    make(18, 2, 3, 3),
    make(19, 2, 2, 4),
    make(22, 3, 2, 3),
    make(24, 3, 3, 4),
  ],
  inspect(content) {
    const [b, total, c, target] = read(
      content,
      /^좌표가 모두 자연수인 서로 다른 두 점을 고르려 한다\. 두 점은 각각 \$x\+(\d+)y=(\d+)\$(?:를|을) 만족해야 한다\. 두 점의 중점도 좌표가 모두 자연수이고 \$(\d+)x\+y=(\d+)\$(?:를|을) 만족해야 한다\. 중점의 좌표와 가능한 두 끝점의 조합을 모두 구하시오\. 두 끝점의 순서만 다른 경우는 한 가지로 센다\. 조건을 만족하는 두 끝점이 없으면 그 이유를 설명하시오\.$/,
    ).map(Number);
    requireCondition(b > 1 && total < 40 && c > 1);
    const points = range(1, total).flatMap((x) =>
      range(1, total)
        .filter((y) => x + b * y === total)
        .map((y) => ({ x, y })),
    );
    const { x, y } = only(points.filter((p) => c * p.x + p.y === target));
    const matches = points
      .flatMap((p) =>
        points
          .filter(
            (q) => p.x < q.x && p.x + q.x === 2 * x && p.y + q.y === 2 * y,
          )
          .map((q) => `${pair(p.x, p.y)}와 ${pair(q.x, q.y)}`),
      )
      .reverse();
    return proof(
      result(x, y, matches),
      "$1$",
      pair(x, y),
      matches.length ? matches.map(reasoningJosa) : absent,
    );
  },
});
