import type { ReasoningCase } from "../types";
import { real, read, mark, sequence, operand } from "./shared";

// p is to one side of both inner marks. The direction reverses the two inequalities.
const lines = [
  [2, -5, 3, 6, 10, 12, 17],
  [12, -4, 2, 4, 8, 9, 15],
  [-4, -8, -2, 1, 4, 6, 12],
  [9, -8, -4, -2, 3, 7, 13],
  [3, 1, 4, 7, 12, 13, 16],
  [11, -7, -2, 3, 6, 13, 14],
  [-1, -12, -5, 2, 8, 9, 13],
  [16, -6, 3, 5, 10, 11, 18],
  [1, -8, 2, 5, 7, 10, 11],
  [8, -10, -8, -6, -2, 3, 9],
  [-9, -13, -8, -4, 2, 4, 9],
  [17, 2, 4, 8, 11, 12, 15],
  [6, -2, 7, 9, 13, 17, 19],
  [6, -11, -7, -3, 2, 5, 10],
  [-3, -9, -1, 4, 8, 18, 20],
  [3, -13, -9, -5, -1, 5, 8],
] as const;

function write([p, a, b, c, d, e, f]: (typeof lines)[number]): ReasoningCase {
  const forward = p < c;
  const left = forward ? c - p : p - d,
    right = forward ? d - p : p - c;
  const order = [c, f, a, d, b, e];
  const x = `${p}${forward ? "+" : "-"}\\sqrt{n}`;
  const total = d - c + e - b + f - a;
  const count = right * right - left * left - 1 - (right - left - 1);
  const inside = sequence(left + 1, right - 1);
  const conditions = forward
    ? `각 변에서 $${p}$을 빼면 $${c}-${operand(p)}<\\sqrt{n}<${d}-${operand(p)}$이다.`
    : `각 변에서 $${p}$을 빼면 $${c - p}<-\\sqrt{n}<${d - p}$이다. 각 변에 $-1$을 곱하면 부등호의 방향이 바뀐다.`;
  const first = left * left + 1,
    last = right * right - 1;
  return {
    parameters: { p, forward, order },
    branch: forward ? "양의 방향으로 이동" : "음의 방향으로 이동",
    content: `수직선 위에 $${order.join(",")}$에 각각 대응하는 여섯 점이 있다. 자연수 $n$에 대하여 $x=${x}$라 한다. $x$는 무리수이고, $x$를 나타내는 점에서 여섯 점까지의 거리의 합은 유리수이다. 가능한 $n$의 개수와 이때의 거리의 합을 구하고 그 이유를 설명하시오.`,
    answer: `$n$은 $${count}$개, 거리의 합은 $${total}$`,
    steps: [
      `여섯 수를 작은 수부터 차례로 쓰면 $${[a, b, c, d, e, f].join("<")}$이다. $x$는 무리수이므로 어느 수와도 같지 않다.`,
      "여섯 점 중 $x$의 왼쪽에 있는 점의 개수를 $k$라 하면 오른쪽에는 $6-k$개가 있다. 왼쪽의 수 $u$까지의 거리는 $x-u$이고, 오른쪽의 수 $v$까지의 거리는 $v-x$이다.",
      "왼쪽에서 나온 $x$는 $k$개, 오른쪽에서 나온 $-x$는 $6-k$개이다. 나머지는 모두 정수이므로 거리의 합은 $(2k-6)x$에 정수를 더한 수이다.",
      "$2k-6$이 $0$이 아닌데 이 합이 유리수라면, 그 정수를 빼고 $2k-6$으로 나누어 얻은 $x$도 유리수가 된다. 이는 조건에 맞지 않는다.",
      `따라서 $2k-6=0$에서 $k=3$이다. 왼쪽과 오른쪽에 세 점씩 있으려면 $${c}<x<${d}$이어야 한다.`,
      `거꾸로 이 구간에서는 양 끝의 두 점까지의 거리의 합이 항상 $${f}-${operand(a)}=${f - a}$이다. 같은 방법으로 나머지 두 쌍에서 각각 $${e}-${operand(b)}=${e - b}$, $${d}-${operand(c)}=${d - c}$를 얻는다. 전체 합은 $${f - a}+${e - b}+${d - c}=${total}$로 유리수이다.`,
      `$${c}<${x}<${d}$의 ${conditions} 따라서 $${left}<\\sqrt{n}<${right}$이다.`,
      `세 수가 모두 양수이므로 제곱하면 $${left * left}<n<${right * right}$이다. 이 안에는 $${first}$부터 $${last}$까지 $${last}-${first}+1=${last - first + 1}$개의 자연수가 있다.`,
      `이 중 $${inside.map((k) => k + "^2=" + k * k).join(",\\;")}$이면 $\\sqrt{n}$이 정수가 되어 $x$가 유리수이다. 나머지는 모두 제곱수가 아니므로 $\\sqrt{n}$과 $x$가 무리수이다.`,
      `결국 $n$은 $${last - first + 1}-${inside.length}=${count}$개이고 어느 경우에도 거리의 합은 $${total}$이다.`,
    ],
    methods: [
      mark(
        "양쪽에 점이 세 개씩 있을 때에만 거리의 합에서 무리수 부분이 없어짐을 양방향으로 설명했다.",
        "왼쪽과 오른쪽의 거리에 나타나는 $x$의 부호를 구별했다.",
        "세 쌍으로 묶고 가운데 구간 밖에서는 같은 부호의 무리수 항이 남음을 보였다.",
        "한 쌍의 거리의 합이 정수라는 이유만으로 전체 합이 정수라고 판단함",
      ),
      mark(
        `가운데 구간에서 세 쌍의 거리의 합을 각각 구하고 $${left}<\\sqrt{n}<${right}$를 이끌었다.`,
        "세 쌍의 거리의 합을 각각 구했다.",
        "양쪽 세 수의 합을 각각 구해 뺀 뒤 좌표의 범위를 옮겼다.",
        "음수의 뺄셈이나 부등호의 방향을 잘못 처리함",
      ),
      mark(
        "자연수의 범위를 세고 그 안의 제곱수만 정확히 제외했다.",
        "두 끝을 제외한 자연수의 범위를 구했다.",
        "연속한 두 제곱수 사이마다 자연수의 개수를 더했다.",
        "무리수 조건을 다시 대조하지 않고 제곱수를 포함함",
      ),
    ],
  };
}
export const balancedDistances = real({
  id: "reasoning-m3-balanced-distances",
  title: "유리수가 되는 거리의 합",
  difficulty: "심화중",
  insight:
    "거리의 합에 남는 무리수의 계수로 점의 위치를 확정하고 두 끝 사이에서 제곱수를 제외한다.",
  cases: lines.map(write),
  solve(content, figure) {
    const [marks, base, sign] = read(
      content,
      figure,
      /^수직선 위에 \$(-?\d{1,2}(?:,-?\d{1,2}){5})\$에 각각 대응하는 여섯 점이 있다\. 자연수 \$n\$에 대하여 \$x=(-?\d{1,2})([+-])\\sqrt\{n\}\$라 한다\. \$x\$는 무리수이고, \$x\$를 나타내는 점에서 여섯 점까지의 거리의 합은 유리수이다\. 가능한 \$n\$의 개수와 이때의 거리의 합을 구하고 그 이유를 설명하시오\.$/,
    );
    const points = marks.split(",").map(Number),
      p = Number(base),
      direction = sign === "+" ? 1 : -1;
    if (new Set(points).size !== 6)
      throw new Error("서로 다른 여섯 점이 필요합니다.");
    // Beyond this radius every distance contains +sqrt(n). Evaluate each
    // distance separately in Z + Z*sqrt(n), without sorting the six points.
    const limit = Math.max(...points.map((t) => Math.abs(t - p))) ** 2;
    const totals = new Set<number>();
    let count = 0;
    for (let n = 1; n < limit; n++) {
      if (Number.isInteger(Math.sqrt(n))) continue;
      let constant = 0,
        coefficient = 0;
      for (const t of points) {
        const orient = p - t + direction * Math.sqrt(n) > 0 ? 1 : -1;
        constant += orient * (p - t);
        coefficient += orient * direction;
      }
      if (coefficient === 0) {
        totals.add(constant);
        count++;
      }
    }
    if (totals.size !== 1) throw new Error("결정되는 거리의 합이 없습니다.");
    return `$n$은 $${count}$개, 거리의 합은 $${[...totals][0]}$`;
  },
});
