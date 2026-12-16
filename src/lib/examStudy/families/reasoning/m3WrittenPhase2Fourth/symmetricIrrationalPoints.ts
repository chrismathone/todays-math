import { mark, read, requireCondition, written } from "../foundations/shared";
import { range, response } from "../lessons/shared";

const tex = String.raw;
const answerFor = (n: number) =>
  tex`$n=${n}$이고, 두 점이 나타내는 수는 모두 무리수이다.`;

function make(center: number, d: number, left: number, right: number) {
  const gap = Math.min(left, right);
  const n = range(1, 45).find((k) => gap ** 2 * k ** 2 > 100 * d);
  requireCondition(n !== undefined && n > 1);
  const bound = 100 * d;
  const under = gap ** 2 * (n - 1) ** 2;
  const over = gap ** 2 * n ** 2;
  const answer = answerFor(n);
  return {
    parameters: { center, d, left, right },
    branch: left < right ? "왼쪽이 더 좁음" : "오른쪽이 더 좁음",
    content: tex`수직선에서 $${center}$를 기준으로 왼쪽으로 $\frac{${left}}{10}$, 오른쪽으로 $\frac{${right}}{10}$만큼 떨어진 두 경계점을 표시했다. $${center}-\frac{\sqrt{${d}}}{n}$과 $${center}+\frac{\sqrt{${d}}}{n}$을 나타내는 두 점이 모두 두 경계점의 안쪽에 오게 하는 가장 작은 자연수 $n$을 구하시오. 그때 두 점이 각각 유리수와 무리수 중 어느 쪽을 나타내는지도 설명하시오.`,
    ...response(
      answer,
      "새로 찍는 두 점은 기준점의 양쪽에 있고, 기준점에서 두 점까지의 거리는 같다.",
      mark(
        tex`이 공통 거리는 $\frac{\sqrt{${d}}}{n}$이다. 두 점이 모두 경계의 안쪽에 있으려면 공통 거리가 $\frac{${left}}{10}$과 $\frac{${right}}{10}$ 중 더 작은 $\frac{${gap}}{10}$보다 작아야 한다.`,
        "두 점의 공통 거리를 구하거나 한쪽 경계에 대한 부등식을 바르게 세웠다.",
        "두 점의 좌표를 각각 구간 부등식에 넣고 두 조건의 교집합을 구해도 된다.",
        "더 먼 경계까지의 거리만 확인했다.",
      ),
      mark(
        tex`이 부등식의 양변에 양수 $10n$을 곱하면 $10\sqrt{${d}}<${gap}n$이다. 두 변 모두 양수이므로 제곱을 비교하면 $${bound}<${gap ** 2}n^2$이다. $n=${n - 1}$이면 오른쪽이 $${under}$이므로 조건에 맞지 않고, $n=${n}$이면 $${over}$이므로 조건에 맞는다.`,
        "작은 쪽 거리와의 비교를 제곱으로 바꾸었거나 서로 이웃한 두 후보 중 하나를 정확히 판정했다.",
        "양쪽 경계를 각각 제곱으로 검사하여 두 점이 동시에 안쪽에 들어오는 첫 자연수를 찾아도 된다.",
        "자연수 후보를 확인하면서 더 작은 값이 가능한지 살피지 않았다.",
      ),
      tex`오른쪽 값 $${gap ** 2}n^2$은 자연수 $n$이 커질수록 증가한다. 따라서 $${n - 1}$보다 작은 자연수도 조건에 맞지 않아 $${n}$이 가장 작다.`,
      mark(
        tex`$${d}$은 제곱수가 아니므로 $\sqrt{${d}}$은 무리수이다. 두 점 중 하나의 좌표가 유리수라면 그 좌표와 정수 $${center}$의 차도 유리수이다. 그 차에 $${n}$을 곱하고 필요하면 부호를 바꾸어 얻는 $\sqrt{${d}}$도 유리수여야 하므로 모순이다.`,
        tex`$\sqrt{${d}}$이 무리수임을 밝히고 좌표를 유리수라고 가정하면 어떤 차를 얻는지 바르게 썼다.`,
        "정수와의 차를 유리수로 놓고 원래 근호를 복원하는 식을 두 좌표에서 각각 써도 된다.",
        "기준점이 정수이므로 두 좌표도 유리수라고 판단했다.",
      ),
      answer,
    ),
  };
}

export const symmetricIrrationalPoints = written({
  id: "reasoning-m3-lower-real-symmetric-irrational-points",
  grade: "중3",
  section: "무리수와 실수",
  difficulty: "심화하",
  directSelectionOnly: true,
  prerequisites: ["m3-01-01-c9", "m2-02-01-c8"],
  title: "두 경계 안에 들어오는 대칭인 무리수 찾기",
  insight:
    "한 기준점에서 같은 거리를 간 두 점은 더 가까운 경계가 허용 거리를 정한다. 그 조건을 양수의 제곱으로 확인하고 좌표가 유리수라고 가정하면 어떤 모순이 생기는지 밝힌다.",
  cases: [
    [-4, 2, 3, 7],
    [-3, 3, 4, 9],
    [-2, 5, 6, 8],
    [1, 6, 5, 7],
    [2, 7, 7, 9],
    [3, 10, 8, 9],
    [4, 11, 6, 7],
    [5, 13, 5, 8],
  ].flatMap(([center, d, a, b]) => [
    make(center, d, a, b),
    make(center, d, b, a),
  ]),
  inspect(content) {
    const [center, left, right, firstCenter, d, secondCenter, secondD] = read(
      content,
      /^수직선에서 \$(-?\d+)\$(?:을|를) 기준으로 왼쪽으로 \$\\frac\{(\d+)\}\{10\}\$, 오른쪽으로 \$\\frac\{(\d+)\}\{10\}\$만큼 떨어진 두 경계점을 표시했다\. \$(-?\d+)-\\frac\{\\sqrt\{(\d+)\}\}\{n\}\$(?:과|와) \$(-?\d+)\+\\frac\{\\sqrt\{(\d+)\}\}\{n\}\$(?:을|를) 나타내는 두 점이 모두 두 경계점의 안쪽에 오게 하는 가장 작은 자연수 \$n\$(?:을|를) 구하시오\. 그때 두 점이 각각 유리수와 무리수 중 어느 쪽을 나타내는지도 설명하시오\.$/,
    ).map(Number);
    requireCondition(
      center === firstCenter &&
        center === secondCenter &&
        d === secondD &&
        d > 1 &&
        d <= 13 &&
        !Number.isInteger(Math.sqrt(d)) &&
        left >= 3 &&
        right >= 3 &&
        left <= 9 &&
        right <= 9 &&
        left !== right,
    );
    const fits = (k: number, distance: number) => {
      const scaled = BigInt(k * distance);
      return scaled * scaled > BigInt(100 * d);
    };
    const n = range(1, 45).find((k) => fits(k, left) && fits(k, right));
    requireCondition(n !== undefined && n > 1);
    return {
      answer: answerFor(n),
      methods: [
        [tex`\frac{\sqrt{${d}}}{n}`, tex`\frac{${Math.min(left, right)}}{10}`],
        [`$n=${n - 1}$`, `$n=${n}$`],
        [tex`\sqrt{${d}}`, "유리수", "무리수", "모순"],
      ],
    };
  },
});
