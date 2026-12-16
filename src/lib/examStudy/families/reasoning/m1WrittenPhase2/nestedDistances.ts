import { advanced } from "../m1Bridge/advanced";
import { mark, read } from "../m1Medium/shared";
import type { ReasoningCase } from "../types";

const distance = (point: number) =>
  `|x${point < 0 ? `+${-point}` : `-${point}`}|`;
const half = (twice: number) =>
  twice % 2 === 0
    ? `${twice / 2}`
    : `${twice < 0 ? "-" : ""}\\frac{${Math.abs(twice)}}{2}`;
const answers = (
  outerLeft: number,
  innerLeft: number,
  innerRight: number,
  outerRight: number,
  leftTwice: number,
  rightTwice: number,
) =>
  `가 $x\\le ${outerLeft}$ 또는 $x\\ge ${outerRight}$, 나 $x=${half(leftTwice)}$ 또는 $x=${half(rightTwice)}$, 다 $${innerLeft}\\le x\\le ${innerRight}$`;

function make(
  center: number,
  inner: number,
  gap: number,
  offset: number,
): ReasoningCase {
  const l = center - inner - gap;
  const p = center - inner;
  const q = center + inner;
  const r = center + inner + gap;
  const outer = `${distance(l)}+${distance(r)}`;
  const inside = `${distance(p)}+${distance(q)}`;
  const left = 2 * l + offset;
  const right = 2 * r - offset;
  const answer = answers(l, p, q, r, left, right);
  return {
    parameters: { l, p, q, r, offset },
    branch:
      offset % 2
        ? "중간 등식의 해 두 개가 정수가 아님"
        : "중간 등식의 해 두 개가 정수임",
    content: `유리수 $x$에 대한 세 등식이 있다. 가는 $${outer}=${inside}$, 나는 $${outer}=${inside}+${offset}$, 다는 $${outer}=${inside}+${2 * gap}$이다. 각 등식을 참으로 만드는 $x$를 빠짐없이 구하고 그 이유를 설명하시오.`,
    answer,
    steps: [
      `절댓값 $${distance(l)}$은 수직선에서 $x$와 $${l}$ 사이의 거리이다. 바깥 두 점 $${l},\\ ${r}$까지의 거리의 합에서 안쪽 두 점 $${p},\\ ${q}$까지의 거리의 합을 뺀 값을 살핀다. 가, 나, 다가 참이 되려면 이 차가 각각 $0,\\ ${offset},\\ ${2 * gap}$이어야 한다.`,
      `$x\\le ${l}$이면 왼쪽의 거리에서는 안쪽 점까지가 $${gap}$만큼 더 멀고, 오른쪽의 거리에서는 바깥 점까지가 $${gap}$만큼 더 멀다. 두 차가 서로 상쇄되어 거리 합의 차는 $0$이다. $x\\ge ${r}$일 때도 더 멀어지는 쪽만 바뀌므로 차는 $0$이다.`,
      `$${p}\\le x\\le ${q}$이면 양쪽 모두 바깥 점까지 가려면 $${gap}$씩 더 가야 한다. 따라서 거리 합의 차는 $${gap}+${gap}=${2 * gap}$이다.`,
      `$${l}<x<${p}$에서는 오른쪽에서 늘 생기는 차 $${gap}$을 왼쪽 두 거리의 차와 더한다. $${gap}$은 왼쪽 두 거리의 합과 같아, 왼쪽 바깥 점에서 $x$까지의 거리가 두 번 남는다. 따라서 전체 차는 $2\\bigl(x-(${l})\\bigr)$이다. $${q}<x<${r}$에서도 같은 방법으로 오른쪽 바깥 점까지의 거리가 두 번 남아 전체 차는 $2\\bigl(${r}-x\\bigr)$이다.`,
      `두 사이 구간에서는 바깥 점까지의 거리가 $0$보다 크고 $${gap}$보다 작으므로 거리 합의 차는 $0$이나 $${2 * gap}$일 수 없다. 차가 $${offset}$이 되려면 바깥 점까지의 거리가 $${offset}\\div 2=${half(offset)}$이어야 한다. 왼쪽에서는 $x=${half(left)}$, 오른쪽에서는 $x=${half(right)}$이다. 두 값 모두 해당 구간 안에 있다.`,
      `바깥쪽과 안쪽 구간에 끝점을 포함했고, 그 사이 두 구간도 확인했다. 따라서 각 등식을 참으로 만드는 값은 ${answer}이다.`,
    ],
    methods: [
      mark(
        "두 절댓값의 합을 각각 바깥 두 점과 안쪽 두 점까지의 거리의 합으로 해석하고, 세 조건에서 비교하는 것이 그 두 합의 차임을 밝혔다.",
        "절댓값 하나를 수직선 위 두 수 사이의 거리로 해석했다.",
        "네 끝점을 기준으로 절댓값 안의 식의 부호를 표시했다.",
        "거리의 합 대신 두 구간의 길이를 모든 입력에 그대로 적용했다.",
      ),
      mark(
        `양쪽 바깥 구간에서 $${gap}$만큼의 차가 상쇄되고 안쪽 구간에서는 두 차를 더해 $${2 * gap}$임을 끝점까지 보였다.`,
        "바깥쪽 한 구간이나 가운데 구간에서 차를 바르게 설명했다.",
        "바깥 두 구간과 가운데 구간에서 절댓값을 풀어 합을 각각 정리했다.",
        "네 끝점을 어느 구간에도 포함하지 않았다.",
      ),
      mark(
        `두 사이 구간에서 각각 왼쪽 또는 오른쪽 바깥 점까지의 거리의 두 배가 남음을 보이고 차가 $0$과 $${2 * gap}$ 사이임을 확인했다.`,
        "한쪽 사이 구간에서 거리의 두 배가 남음을 보였다.",
        "사이 구간 각각의 부호로 절댓값을 제거하고 두 거리 합을 뺐다.",
        "사이 구간에서도 거리 합의 차가 일정하다고 생각했다.",
      ),
      mark(
        `차가 $${offset}$일 때 바깥 점에서 $${half(offset)}$만큼 안쪽인 두 해를 찾고 해당 구간에 속함을 확인했다.`,
        "두 해 중 하나를 해당 거리 조건으로 구했다.",
        "구간별로 계산한 두 거리 합의 차에 두 해를 각각 대입해 검산했다.",
        "바깥 점에서 안쪽으로 들어오는 양에 전체 차를 그대로 썼다.",
      ),
    ],
  };
}

export const nestedDistances = advanced({
  id: "reasoning-m1-phase2-nested-distances",
  section: "방정식과 그 해",
  directSelectionOnly: true,
  prerequisites: ["m1-02-01-c7", "m1-02-02-c1"],
  title: "두 거리 합의 차가 일정한 곳과 달라지는 곳 찾기",
  insight:
    "네 기준점이 수직선을 나누는 다섯 구간에서 두 거리 합의 차가 상쇄되는지, 더해지는지, 한 거리의 두 배가 되는지 판별한다. 그 결과로 구간 전체가 참인 경우와 두 값만 참인 경우를 빠짐없이 설명해야 한다.",
  cases: [-11, -1, 1, 11].flatMap((center) =>
    [2, 4].flatMap((inner) =>
      [2, 3, 4].flatMap((gap) =>
        [gap - 1, gap].map((offset) => make(center, inner, gap, offset)),
      ),
    ),
  ),
  solve(content, figure) {
    const [
      left,
      right,
      innerLeft,
      innerRight,
      l2,
      r2,
      p2,
      q2,
      offset,
      l3,
      r3,
      p3,
      q3,
      peak,
    ] = read(
      content,
      figure,
      /^유리수 \$x\$에 대한 세 등식이 있다\. 가는 \$\|x([+-]\d+)\|\+\|x([+-]\d+)\|=\|x([+-]\d+)\|\+\|x([+-]\d+)\|\$, 나는 \$\|x([+-]\d+)\|\+\|x([+-]\d+)\|=\|x([+-]\d+)\|\+\|x([+-]\d+)\|\+(\d+)\$, 다는 \$\|x([+-]\d+)\|\+\|x([+-]\d+)\|=\|x([+-]\d+)\|\+\|x([+-]\d+)\|\+(\d+)\$이다\. 각 등식을 참으로 만드는 \$x\$를 빠짐없이 구하고 그 이유를 설명하시오\.$/,
    ).map(Number);
    const l = -left;
    const p = -innerLeft;
    const q = -innerRight;
    const r = -right;
    if (
      left !== l2 ||
      l2 !== l3 ||
      right !== r2 ||
      r2 !== r3 ||
      innerLeft !== p2 ||
      p2 !== p3 ||
      innerRight !== q2 ||
      q2 !== q3 ||
      !(l < p && p < q && q < r) ||
      !(0 < offset && offset < peak)
    )
      throw Error("절댓값 식의 조건을 확인해야 합니다.");
    const diff = (x: number) =>
      Math.abs(x - l) + Math.abs(x - r) - Math.abs(x - p) - Math.abs(x - q);
    // The difference is affine on each open interval, so the endpoint
    // values determine the entire interval. Test a sample on each ray too.
    const points = [l - 1, l, p, q, r, r + 1];
    if (points.map(diff).join() !== [0, 0, peak, peak, 0, 0].join())
      throw Error("거리의 합을 비교하는 조건이 다릅니다.");
    const between = (a: number, b: number) =>
      2 * (a + ((b - a) * (offset - diff(a))) / (diff(b) - diff(a)));
    return answers(l, p, q, r, between(l, p), between(q, r));
  },
});
