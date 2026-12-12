import type { ReasoningCase } from "../types";
import { real, read, mark, sequence, list, root } from "./shared";

const data = [
  [3, 15, 2, 16, true],
  [3, 21, 3, 24, false],
  [4, 9, 5, 16, true],
  [4, 35, 6, 32, false],
  [5, 27, 7, 32, true],
  [5, 33, 2, 64, false],
  [4, 21, 3, 48, true],
  [4, 15, 5, 16, false],
  [3, 35, 6, 32, true],
  [3, 45, 7, 16, false],
  [5, 39, 2, 96, true],
  [5, 55, 3, 32, false],
  [4, 45, 5, 32, true],
  [4, 65, 6, 48, false],
  [5, 63, 7, 64, true],
  [5, 75, 2, 96, false],
] as const;
const sum = (values: readonly number[]) => values.reduce((s, v) => s + v, 0);

function write([
  round,
  p,
  d,
  end,
  fromLeft,
]: (typeof data)[number]): ReasoningCase {
  const pieces = 2 ** round,
    step = end / pieces;
  const r = root(d),
    ref = fromLeft ? "왼쪽" : "오른쪽";
  const start = fromLeft ? `-${p}${r}` : `${end}+${p}${r}`;
  const gap = `${end}+(${p}+n)${r}`;
  const at = fromLeft
    ? `${step === 1 ? "" : step}j`
    : `${end}-${step === 1 ? "" : step}j`;
  const candidates = sequence(1, pieces - 1, 2).filter((j) => p % j === 0);
  const values = candidates.map((j) => (p / j) * (pieces - j));
  const places = candidates.map((j) => (fromLeft ? step * j : end - step * j));
  const answer = `$n$은 ${list([...values].reverse())}, 좌표의 합은 $${sum(places)}$`;
  const earlier = pieces / 2;
  return {
    parameters: { round, p, d, end, fromLeft },
    branch: fromLeft ? "왼쪽 끝에서 등분" : "오른쪽 끝에서 등분",
    content: `자연수 $n$에 대하여 수직선에 두 수 $-${fromLeft ? p : "n"}${r}$, $${end}+${fromLeft ? "n" : p}${r}$에 대응하는 점을 찍었다. 매번 이미 찍힌 점 중 서로 이웃한 두 점의 한가운데에 모두 새 점을 찍는다. $${round}$번째에 처음으로 좌표가 유리수인 점이 생겼다. 가능한 $n$을 모두 구하고 각 경우에 처음 나타난 유리수의 합을 구하시오.`,
    answer,
    steps: [
      `두 끝점의 좌표는 모두 무리수이다. 이웃한 두 점의 한가운데에 점을 찍을 때마다 한 구간이 같은 길이의 두 구간으로 나뉜다. 처음 한 구간이 한 번 뒤에는 $2$개, 두 번 뒤에는 $4$개가 되므로 $${round}$번 뒤에는 $2^{${round}}=${pieces}$개가 된다.`,
      `${ref} 끝에서 한 구간 길이의 $j$배만큼 안쪽에 있는 점을 생각한다. 바로 전에는 구간이 $${earlier}$개였으므로 이미 찍힌 점은 짝수 번째 칸의 끝이다. 이번에 새로 찍힌 점은 $1\\le j<${pieces}$인 홀수 $j$에 해당한다.`,
      `두 끝점 사이의 거리는 $${gap}$이다. ${ref} 끝의 좌표가 $${start}$이므로 $j$칸 떨어진 점의 좌표는 $${start}${fromLeft ? "+" : "-"}\\frac{j}{${pieces}}\\{${gap}\\}$이다.`,
      `괄호를 풀면 유리수 부분은 $${at}$이고 $${r}$의 계수는 $${fromLeft ? "-" : ""}${p}${fromLeft ? "+" : "-"}\\frac{j(${p}+n)}{${pieces}}$이다. 계수가 $0$이 아닌데 좌표가 유리수라면 유리수 부분을 빼고 계수로 나누어 $${r}$도 유리수가 되므로 모순이다.`,
      `따라서 근호가 곱해진 부분이 사라지려면 $j(${p}+n)=${pieces}\\times ${p}=${pieces * p}$이어야 한다. 거꾸로 이 등식이 성립하면 근호가 있는 항은 없어지고 유리수만 남는다. $n$이 정해지면 이 식의 양변을 같은 양수 $${p}+n$으로 나누어 $j$를 하나로 정할 수 있다. 이 $j$가 홀수이면 그보다 앞서 찍힌 어떤 점도 유리수인 좌표를 가질 수 없다.`,
      `위 식에서 $j$는 $${pieces * p}$의 약수이다. $j$는 홀수이고 $${pieces}$는 $2$만을 곱한 수이므로 $j$는 $${p}$의 약수여야 한다. $${p}$의 약수는 ${list(sequence(1, p).filter((j) => p % j === 0))}이고 이 중 $${pieces}$보다 작은 홀수는 ${list(candidates)}이다.`,
      `각각 $n=${pieces * p}\\div j-${p}$로 정해진다. $j<${pieces}$이므로 $${pieces * p}\\div j>${p}$이고 구한 값은 모두 자연수이다.`,
      ...candidates.map(
        (j, i) =>
          `$j=${j}$이면 $n=${pieces * p}\\div ${j}-${p}=${values[i]}$이다. 실제로 $${j}\\times(${p}+${values[i]})=${pieces * p}$이므로 근호가 든 항이 없어지고 좌표는 $${fromLeft ? "" : end + "-"}${step}\\times ${j}=${places[i]}$이다.`,
      ),
      `따라서 가능한 $n$은 ${list([...values].reverse())}이고 유리수의 합은 $${places.join("+")}=${sum(places)}$이다.`,
    ],
    methods: [
      mark(
        `$${round}$번 뒤에 생기는 같은 길이의 구간 수를 구하고, 새 점이 홀수 칸에 놓이는 이유를 설명했다.`,
        "매번 구간 수가 두 배가 되는 규칙을 찾았다.",
        "구간의 양 끝을 같은 분모로 표시한 뒤 기존 점과 새 점을 구별했다.",
        "이전에 찍힌 점까지 새 점에 포함함",
      ),
      mark(
        `등분점의 좌표에서 무리수 항이 없어지는 조건 $j(${p}+n)=${pieces * p}$을 이끌고 한 경우에 한 점뿐임을 보였다.`,
        "두 끝점 사이의 거리를 정확히 구했다.",
        "두 끝의 좌표에 가중치를 곱해 더하면서 무리수 부분이 상쇄되는 비를 구했다.",
        "한쪽 끝점의 무리수 부분을 빠뜨림",
      ),
      mark(
        "홀수 약수와 위치의 범위로 모든 후보를 확정하고 대응하는 자연수와 좌표를 구했다.",
        "가능한 홀수 약수 중 하나에서 자연수를 찾았다.",
        "모든 새 중점을 대입하고 이전 중점까지 확인해 남는 해를 구했다.",
        "짝수 약수나 등분 범위를 벗어난 약수를 포함함",
      ),
    ],
  };
}

// Bisect the actual segments. Every point is represented by
// constant + (known + unknown*n) sqrt(d), scaled by a power of two.
type Point = { constant: number; known: number; unknown: number };
export const midpointArrival = real({
  id: "reasoning-m3-midpoint-arrival",
  title: "유리수 좌표가 처음 생기는 때",
  difficulty: "심화상",
  insight:
    "여러 번 등분한 뒤 새로 찍힌 점을 홀수 칸으로 구별하고, 무리수 부분이 사라지는 모든 위치를 약수로 찾는다.",
  cases: data.map(write),
  solve(content, figure) {
    const [u, d, v, w, e, r] = read(
      content,
      figure,
      /^자연수 \$n\$에 대하여 수직선에 두 수 \$-(n|\d{1,2})\\sqrt\{(\d)\}\$, \$(\d{1,3})\+(n|\d{1,2})\\sqrt\{(\d)\}\$에 대응하는 점을 찍었다\. 매번 이미 찍힌 점 중 서로 이웃한 두 점의 한가운데에 모두 새 점을 찍는다\. \$(\d)\$번째에 처음으로 좌표가 유리수인 점이 생겼다\. 가능한 \$n\$을 모두 구하고 각 경우에 처음 나타난 유리수의 합을 구하시오\.$/,
    );
    if (
      (u === "n") === (w === "n") ||
      Number.isInteger(Math.sqrt(+d)) ||
      d !== e ||
      +r < 1 ||
      +r > 7 ||
      +v === 0 ||
      +u === 0 ||
      +w === 0
    )
      throw new Error("등분 조건을 확인해야 합니다.");
    let row: Point[] = [
      {
        constant: 0,
        known: u === "n" ? 0 : -Number(u),
        unknown: u === "n" ? -1 : 0,
      },
      {
        constant: +v,
        known: w === "n" ? 0 : Number(w),
        unknown: w === "n" ? 1 : 0,
      },
    ];
    const found = new Map<number, { round: number; at: number }>();
    for (let round = 1; round <= +r; round++) {
      const next: Point[] = [];
      for (const [i, x] of row.entries()) {
        next.push({
          constant: x.constant * 2,
          known: x.known * 2,
          unknown: x.unknown * 2,
        });
        const y = row[i + 1];
        if (!y) continue;
        const mid = {
          constant: x.constant + y.constant,
          known: x.known + y.known,
          unknown: x.unknown + y.unknown,
        };
        next.push(mid);
        if (!mid.unknown) continue;
        const n = -mid.known / mid.unknown;
        if (Number.isInteger(n) && n > 0 && !found.has(n))
          found.set(n, { round, at: mid.constant / 2 ** round });
      }
      row = next;
    }
    const answers = [...found]
      .filter(([, x]) => x.round === +r)
      .sort(([a], [b]) => a - b);
    if (!answers.length) throw new Error("유리수가 되는 중점이 없습니다.");
    return `$n$은 ${list(answers.map(([n]) => n))}, 좌표의 합은 $${answers.reduce((s, [, x]) => s + x.at, 0)}$`;
  },
});
