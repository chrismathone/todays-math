import type { ReasoningCase } from "../types";

// Total beads, inclusive run limits, non-neighbouring red-blue pairs.
const rings = [
  [53, 2, 6, 672],
  [57, 2, 6, 782],
  [83, 2, 4, 1680],
  [73, 2, 6, 1290],
  [77, 3, 8, 1452],
  [75, 2, 7, 1364],
  [59, 2, 6, 840],
  [109, 3, 9, 2928],
  [79, 3, 8, 1530],
  [91, 2, 7, 2014],
  [95, 2, 7, 2200],
  [111, 3, 9, 3038],
  [87, 2, 7, 1836],
  [93, 2, 7, 2106],
  [97, 2, 7, 2296],
  [105, 2, 7, 2684],
  [113, 2, 7, 3102],
  [67, 2, 6, 1080],
] as const;

const rows = [
  [61, 2, 4, 900],
  [63, 2, 4, 962],
  [65, 3, 6, 1036],
  [77, 2, 7, 1440],
  [95, 3, 8, 2226],
  [107, 2, 7, 2806],
  [117, 4, 9, 3392],
  [123, 4, 7, 3752],
] as const;

function build(
  total: number,
  min: number,
  max: number,
  pairs: number,
  row: boolean,
): ReasoningCase {
  // In a row the first bead has the less frequent colour. The total
  // and pair count force the last bead to have that colour too.
  const extra = Number(row);
  const constant = total * total - 4 * pairs;
  const low = Math.ceil((total - extra * max) / (2 * max));
  const high = Math.floor((total - extra * min) / (2 * min));
  const smallestSquare = constant - 8 * high;
  const largestSquare = constant - 8 * low;
  const candidates = [];
  for (let d = 1; d * d <= largestSquare; d += 2) {
    if (d * d < smallestSquare) continue;
    const k = (constant - d * d) / 8;
    const x = (total - d) / 2;
    const y = total - x;
    if (!Number.isInteger(k)) continue;
    const failure = x < min * (k + extra) ? "min" : y > max * k ? "max" : null;
    candidates.push({ k, x, y, failure });
  }
  const rejected = candidates.filter((c) => c.failure);
  const kept = candidates.filter((c) => !c.failure);
  if (
    total % 2 !== 1 ||
    (row && pairs % 2 !== 0) ||
    !rejected.length ||
    kept.length < 2 ||
    candidates.length > 4
  )
    throw new Error("색별 무리의 크기로 거를 수 있는 후보가 필요합니다.");
  const differences = candidates.map(({ x }) => total - 2 * x).join(", ");
  const list = candidates.map(({ x, k }) => `$(${x}, ${k})$`).join(", ");
  const reasons = rejected
    .map(({ k, x, y, failure }) =>
      failure === "min"
        ? `$k=${k}$이면 적은 쪽이 ${x}개로 최소 ${min * (k + extra)}개에 못 미친다.`
        : `$k=${k}$이면 많은 쪽이 ${y}개로 최대 ${max * k}개를 넘는다.`,
    )
    .join(" ");
  const capacities = kept
    .map(
      ({ x, y, k }) =>
        `$k=${k}$일 때 $${min * (k + extra)}\\le ${x}<${y}\\le ${max * k}$`,
    )
    .join(", ");
  const checks = kept
    .map(({ x, y, k }) => `$${x}\\times ${y}-2\\times ${k}=${pairs}$`)
    .join(", ");
  const answer = kept
    .map(({ x }) => x)
    .sort((a, b) => a - b)
    .map((x) => `${x}개`)
    .join(", ");
  const layout = row
    ? "한 줄로 늘어놓았다. 맨 앞에는 더 적게 쓴 색의 구슬이 있다."
    : "둥글게 꿰어 팔찌를 만들었다.";
  const runs = row ? "$2k+1$" : "$2k$";
  const totalBounds = row
    ? `$${min}(2k+1)\\le ${total}\\le ${max}(2k+1)$`
    : `$${2 * min}k\\le ${total}\\le ${2 * max}k$`;
  const range = `$${min}${row ? "(k+1)" : "k"}\\le x<${total}-x\\le ${max}k$`;
  const neighbours = row
    ? [
        `전체가 홀수라서 한 색의 구슬 수는 짝수이다. 서로 다른 색이 이웃한 쌍의 수 $x(${total}-x)-${pairs}$는 짝수에서 짝수를 뺀 값이다. 따라서 색이 짝수 번 바뀌어 맨 앞과 맨 끝의 색이 같다.`,
        `양 끝이 적게 쓴 색이므로 많이 쓴 색이 $k$무리이면 적게 쓴 색은 $k+1$무리이다. $2k+1$무리 사이에 경계가 $2k$곳 있다.`,
      ]
    : [
        `팔찌를 한 바퀴 돌면 빨간 무리와 파란 무리가 번갈아 나오므로 두 색의 무리 수가 같다. 각각 $k$무리라 하면 전체가 $2k$무리이다. 마지막과 처음 사이를 포함해 무리 사이의 경계는 $2k$곳이다.`,
      ];
  const arrangement = row
    ? "적게 쓴 색부터 두 색의 무리를 번갈아 놓으면 양 끝이 그 색이다."
    : "두 색 무리를 번갈아 이으면 처음과 끝도 다른 색이 된다.";
  return {
    parameters: { total, min, max, pairs, row },
    branch: `${row ? "row" : "ring"}-${rejected.map((c) => c.failure).join("-")}-${kept.length}`,
    content:
      `빨간 구슬과 파란 구슬을 합쳐 ${total}개를 ${layout} 색이 바뀌는 곳마다 나눴더니 모든 무리의 구슬 수가 ${min}개 이상 ${max}개 이하였다.\n\n` +
      `서로 이웃하지 않는 빨간 구슬 하나와 파란 구슬 하나를 고르는 방법은 ${pairs}가지다. 위치가 다른 구슬은 구별한다. 더 적게 쓴 색의 구슬은 몇 개일 수 있을까? 가능한 개수를 모두 구하고 그 개수만 가능한 이유를 설명하시오.`,
    answer,
    steps: [
      `적게 쓴 색의 구슬이 $x$개이면 다른 색의 구슬은 $${total}-x$개이다. 색이 다른 $x(${total}-x)$쌍 중 이웃한 쌍은 색이 바뀌는 곳마다 한 쌍씩 있다.`,
      ...neighbours,
      `이웃한 $2k$쌍을 빼면 $x(${total}-x)-2k=${pairs}$이다. 전개해 정리하면 $x^2-${total}x+${pairs}+2k=0$이다. 정수인 $x$를 찾기 위해 완전제곱식을 만든다. 4를 곱해 이항하면 $4x^2-${4 * total}x=-${4 * pairs}-8k$이고, 양변에 $${total}^2$을 더하면 $(${total}-2x)^2=${constant}-8k$이다.`,
      `${runs}무리 각각에 ${min}개 이상 ${max}개 이하가 들어가므로 ${totalBounds}이다. 정리하면 $\\frac{${total - max * extra}}{${2 * max}}\\le k\\le \\frac{${total - min * extra}}{${2 * min}}$이고 $k$는 정수이므로 $${low}\\le k\\le ${high}$이다. $${constant}-8k$는 $k$가 클수록 작으므로 최솟값은 ${smallestSquare}, 최댓값은 ${largestSquare}이다.`,
      `두 색의 개수 차 $d=${total}-2x$는 양수이고 홀수에서 짝수를 빼므로 홀수이다. $${smallestSquare}\\le d^2\\le ${largestSquare}$이므로 $d$는 ${differences}뿐이다. $x=(${total}-d)/2$, $k=(${constant}-d^2)/8$에 차례로 대입하면 $(x,k)$의 후보는 ${list}이다.`,
      `${row ? "적게 쓴 색에 무리가 하나 더 있어 최소 개수는 이쪽이 더 크고, 최대 개수는 많이 쓴 쪽이 더 작다." : `각 색을 $k$무리로 나눌 때 한 색에 최소 $${min}k$개, 최대 $${max}k$개가 들어간다.`} 따라서 ${range}여야 한다. ${reasons}`,
      `남은 후보를 확인하면 ${capacities}이다. 각 무리에 ${min}개씩 놓고 남은 구슬을 무리마다 ${max}개까지 차례로 채우면 두 색 모두 남거나 모자라지 않는다. ${arrangement}`,
      `이웃하지 않는 쌍을 다시 세면 차례로 ${checks}이다. 따라서 더 적게 쓴 색의 구슬 수는 ${answer}이다.`,
    ],
    methods: [
      {
        full: `${row ? "양 끝이 같은 색임을 보여" : "색이 다른 이웃을 세어"} $x(${total}-x)-2k=${pairs}$를 세운다.`,
        partial: row
          ? "색이 바뀐 횟수가 짝수임을 보인다."
          : "두 색의 무리 수가 같은 이유를 설명한다.",
        alternative: row
          ? "양 끝의 색이 다르면 이웃하지 않는 쌍이 홀수임을 보여 배제한다."
          : "빨간 무리마다 양 끝에서 파란 구슬과 만나는 두 쌍을 센다.",
        error: row
          ? "양 끝의 색이 같은데 두 색의 무리 수가 같다고 본다."
          : "마지막과 처음 사이 경계 한 곳을 빠뜨린다.",
      },
      {
        full: `$${low}\\le k\\le ${high}$에서 제곱수를 확인해 $(x,k)$의 후보 ${candidates.length}개를 빠짐없이 찾는다.`,
        partial: `$(${total}-2x)^2=${constant}-8k$를 얻지만 일부 후보만 찾는다.`,
        alternative: `$x$를 1부터 ${Math.floor(total / 2)}까지 대입해 무리 수가 맞는 경우를 거른다.`,
        error: `$${total}-2x$가 홀수라는 조건을 놓친다.`,
      },
      {
        full: `${range}인 ${kept.length}가지를 골라 무리를 실제로 구성한다.`,
        partial: "색별 개수는 확인하지만 무리를 만드는 근거가 없다.",
        alternative:
          "색별 구슬 수를 무리 수로 나눈 몫만큼씩 놓고 나머지는 한 개씩 더한다.",
        error: `전체 개수만 확인해 $k$가 ${rejected.map(({ k }) => k).join(", ")}인 경우를 허용한다.`,
      },
    ],
  };
}

export const beadCases = [
  ...rings.map(([n, min, max, pairs]) => build(n, min, max, pairs, false)),
  ...rows.map(([n, min, max, pairs]) => build(n, min, max, pairs, true)),
];
