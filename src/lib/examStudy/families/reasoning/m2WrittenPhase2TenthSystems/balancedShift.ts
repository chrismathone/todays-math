import { mark, read, requireCondition, written } from "../foundations/shared";
import { proof, response } from "../lessons/shared";
import { row, signed, solving } from "../m2Systems/common";

const originalPair = (x: number, y: number) => `$(x,y)=(${x},${y})$`;
const changedPair = (x: number, y: number) => `$(${x},${y})$`;
const finish = (x: number, y: number, k: number, u: number, v: number) =>
  `처음 해는 ${originalPair(x, y)}, 필요 조건을 만족하는 값은 $k=${k}$, 바꾼 뒤 해는 ${changedPair(u, v)}이다.`;

function make(
  a: number,
  b: number,
  c: number,
  d: number,
  x: number,
  y: number,
  shift: number,
) {
  const m = a * x + b * y;
  const n = c * x + d * y;
  const h = (c - d) * shift;
  const k = (a - b) * shift;
  const u = x + shift;
  const v = y - shift;
  const answer = finish(x, y, k, u, v);
  return {
    parameters: { a, b, c, d, m, n, h },
    branch:
      a === b
        ? "좌표 합과 함께 첫째 우변 유지"
        : "좌표 합을 유지하며 첫째 우변 변경",
    content: `연립방정식 $${row(a, b, m)}$, $${row(c, d, n)}$에서 첫째 식의 우변을 $${m}+k$, 둘째 식의 우변을 $${n}${signed(h)}$로 바꾼다. 해의 두 좌표의 합이 바꾸기 전과 같도록 하는 정수 $k$를 구하시오. 바꾸기 전과 바꾼 뒤의 해를 각각 구하고 이유를 설명하시오.`,
    ...response(
      answer,
      "계수가 같은 미지수의 항끼리 빼면 처음 해의 다른 좌표를 구할 수 있다.",
      mark(
        `처음 두 식에서 $y$를 없애기 위해 첫째 식의 $${d}$배에서 둘째 식의 $${b}$배를 뺀다. 그러면 $${a * d - b * c}x=${d * m - b * n}$이다. 이 식에서 $x=${x}$이고, 첫째 식에 넣어 $${b}y=${m}-${a * x}=${b * y}$이므로 $y=${y}$이다. 따라서 처음 해는 ${originalPair(x, y)}이고 좌표의 합은 $${x + y}$이다.`,
        "한 미지수의 계수를 맞추어 없애는 식을 구했다.",
        "첫째 식을 한 미지수에 관한 식으로 바꾸고 둘째 식에 대입해도 된다.",
        "두 식의 좌변을 각각 배수로 바꾸면서 우변은 그대로 두었다.",
      ),
      "바꾸기 전후에 계수는 같으므로 양변의 차를 내면 좌표의 변화량만 남는다.",
      mark(
        `바꾼 뒤 좌표와 처음 좌표의 차이를 각각 $p$, $q$라 한다. 좌표의 합이 같으려면 $p+q=0$이므로 $q=-p$이다. 바꾼 둘째 식에서 처음 둘째 식을 빼면 $${c}p+${d}q=${h}$이다. 따라서 $${c}p-${d}p=${h}$, 곧 $${c - d}p=${h}$이므로 $p=${shift}$, $q=${-shift}$이다.`,
        "합이 같다는 조건에서 $p+q=0$을 얻었다.",
        "바꾼 해의 좌표 합을 먼저 정하고, 바꾼 둘째 식과 연립하여 두 좌표를 정해도 된다.",
        "$p+q$가 $0$이므로 두 좌표가 모두 변하지 않는다고 판단했다.",
      ),
      mark(
        `첫째 식에서도 바꾼 식에서 처음 식을 빼면 $k=${a}p+${b}q=(${a}-${b})p=${k}$이다. ${a === b ? "첫째 식의 두 계수가 같으므로 좌표의 합이 같으면 첫째 우변도 그대로여야 한다." : "첫째 식의 두 계수가 서로 다르므로 두 좌표의 변화량을 더하면 없어져도 첫째 우변의 변화량은 남는다."} 바꾼 해 ${changedPair(u, v)}를 각 좌변에 넣으면 $${a * u}+${b * v}=${m + k}$, $${c * u}+${d * v}=${n + h}$로 두 우변과 같다. 좌표의 합은 $${u}+${v}=${x + y}$로 유지된다. 둘째 식과 합이 변화량을 하나로 정하므로 다른 $k$는 없다. ${answer}`,
        "구한 좌표를 첫째 식에 넣어 바뀐 우변을 구했다.",
        "새 좌표를 첫째 식에 대입한 값에서 원래 우변을 빼서 $k$를 구해도 된다.",
        "첫째 식의 우변 변화량과 $x$좌표의 변화량을 같은 수로 보았다.",
      ),
    ),
  };
}

export const balancedShift = written({
  id: "reasoning-m2-lower-system-balanced-shift",
  grade: "중2",
  section: solving,
  difficulty: "심화하",
  directSelectionOnly: true,
  prerequisites: ["m1-03-03-c2", "m2-03-01-c8"],
  title: "해의 좌표 합을 유지하는 우변 변화",
  insight:
    "두 해를 좌표별로 빼면 우변의 변화량과 좌표 합 보존을 연립할 수 있다.",
  cases: [
    make(5, 2, 4, 3, 4, 5, 2),
    make(3, 5, 7, 2, 6, 2, -2),
    make(2, 5, 3, 7, 5, 4, -3),
    make(6, 4, 2, 5, 4, 7, 3),
    make(5, 5, 2, 7, 7, 2, -3),
    make(2, 2, 5, 3, 6, 3, 2),
    make(4, 4, 3, 2, 2, 7, 3),
    make(7, 7, 3, 6, 5, 8, -2),
  ],
  inspect(content) {
    const [a, b, m, c, d, n, first, second, h] = read(
      content,
      /^연립방정식 \$(\d+)x\+(\d+)y=(\d+)\$, \$(\d+)x\+(\d+)y=(\d+)\$에서 첫째 식의 우변을 \$(\d+)\+k\$, 둘째 식의 우변을 \$(\d+)([+-]\d+)\$(?:로|으로) 바꾼다\. 해의 두 좌표의 합이 바꾸기 전과 같도록 하는 정수 \$k\$(?:를|을) 구하시오\. 바꾸기 전과 바꾼 뒤의 해를 각각 구하고 이유를 설명하시오\.$/,
    ).map(Number);
    const det = a * d - b * c;
    requireCondition(m === first && n === second && det !== 0 && c !== d);
    // Solve each intersection directly, using the preserved sum as a new row.
    const x = (m * d - b * n) / det;
    const y = (a * n - m * c) / det;
    const total = x + y;
    const v = (c * total - n - h) / (c - d);
    const u = total - v;
    const k = a * u + b * v - m;
    requireCondition(Number.isInteger(k));
    return proof(finish(x, y, k, u, v), originalPair(x, y), "$p+q=0$", [
      `$k=${k}$`,
      changedPair(u, v),
    ]);
  },
});
