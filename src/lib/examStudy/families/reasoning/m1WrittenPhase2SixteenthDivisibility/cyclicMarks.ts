import { list, mark, medium, read } from "../m1Medium/shared";
import type { ReasoningCase } from "../types";
import { primeProduct } from "./primeProduct";

const prompt =
  /두 줄에 각각 왼쪽 끝에서 떨어진 거리를 따라 표시를 찍는다\. 윗줄에는 \$(\d+)\$ cm마다 검정, 파랑의 순서로 색을 번갈아 찍는다\. 아랫줄에는 \$(\d+)\$ cm마다 동그라미, 별, 세모의 순서로 모양을 반복해 찍는다\. 두 줄 모두 왼쪽 끝에는 표시를 찍지 않는다\. 두 줄을 나란히 놓고 왼쪽 끝을 맞췄을 때 검정 표시와 별이 맞닿는 위치까지의 거리\(cm\) 중 작은 것부터 두 개를 구하시오\. 그런 위치가 없으면 없다고 쓰시오\. 그 이유도 설명하시오\./u;

const resultText = (distances: number[]) =>
  distances.length ? list(distances) : "그런 위치가 없다";

function fromPage(content: string, figure?: Record<string, unknown>) {
  const [top, bottom] = read(content, figure, prompt).map(Number);
  const distances = [];
  let common = 0;
  // The full upper/lower marking patterns both repeat after 6 * top * bottom.
  for (let x = 1; x <= 12 * top * bottom; x++) {
    if (x % top !== 0 || x % bottom !== 0) continue;
    if (common === 0) common = x;
    if ((x / top) % 2 === 1 && (x / bottom) % 3 === 2) distances.push(x);
    if (distances.length === 2) break;
  }
  if (common === 0) throw new Error("두 표시가 만나는 간격을 확인해야 합니다.");
  return { common, distances };
}

function marksCase(top: number, bottom: number): ReasoningCase {
  let a = top;
  let b = bottom;
  while (b > 0) [a, b] = [b, a % b];
  const common = (top / a) * bottom;
  const topOrder = common / top;
  const bottomOrder = common / bottom;
  const block = [1, 2, 3, 4, 5, 6];
  const topMatches = block.filter((k) => (k * topOrder) % 2 === 1);
  const bottomMatches = block.filter((k) => (k * bottomOrder) % 3 === 2);
  const chosen = topMatches.find((k) => bottomMatches.includes(k));
  const answer = resultText(
    chosen ? [chosen * common, (chosen + 6) * common] : [],
  );
  const topCheck = topMatches.length
    ? `이 중 검정 표시가 있는 차례는 ${list(topMatches)}이다.`
    : `윗줄의 표시 번호는 늘 짝수이므로 검정 표시가 없다.`;
  const bottomCheck = bottomMatches.length
    ? `별이 있는 차례는 ${list(bottomMatches)}이다.`
    : `아랫줄의 표시 번호는 늘 $3$의 배수이므로 별이 없다.`;
  const conclusion = chosen
    ? `한 묶음에서 두 조건을 모두 만족하는 차례는 $${chosen}$이다. 그다음은 $6$을 더한 $${chosen + 6}$번째이므로 왼쪽 끝에서 잰 거리는 차례로 ${answer}이다.`
    : `한 묶음에서 두 조건을 모두 만족하는 차례가 없다. 다음 묶음에서도 표시의 종류가 같으므로 ${answer}.`;
  return {
    parameters: { top, bottom },
    branch:
      chosen === 1
        ? "첫 동시 표시에서 조건 충족"
        : chosen
          ? "뒤의 동시 표시에서 조건 충족"
          : topMatches.length
            ? "별이 공통 위치에 없음"
            : "검정이 공통 위치에 없음",
    content: `두 줄에 각각 왼쪽 끝에서 떨어진 거리를 따라 표시를 찍는다. 윗줄에는 $${top}$ cm마다 검정, 파랑의 순서로 색을 번갈아 찍는다. 아랫줄에는 $${bottom}$ cm마다 동그라미, 별, 세모의 순서로 모양을 반복해 찍는다. 두 줄 모두 왼쪽 끝에는 표시를 찍지 않는다. 두 줄을 나란히 놓고 왼쪽 끝을 맞췄을 때 검정 표시와 별이 맞닿는 위치까지의 거리(cm) 중 작은 것부터 두 개를 구하시오. 그런 위치가 없으면 없다고 쓰시오. 그 이유도 설명하시오.`,
    answer,
    steps: [
      `두 줄에 모두 표시가 찍히는 거리는 $${top}$와 $${bottom}$의 양의 공배수이다. $${top}=${primeProduct(top)}$와 $${bottom}=${primeProduct(bottom)}$에서 소인수마다 큰 지수를 택하면 최소공배수는 $${primeProduct(common)}=${common}$이다. 따라서 이 거리는 $${common}$의 양의 배수이다.`,
      `$k$번째 공통 위치의 거리는 $${common}k$이다. 윗줄에서는 왼쪽부터 $${topOrder}k$번째 표시이고, 아랫줄에서는 $${bottomOrder}k$번째 표시이다.`,
      `윗줄에서 검정은 표시 번호가 홀수일 때 나오고, 아랫줄에서 별은 표시 번호를 $3$으로 나눈 나머지가 $2$일 때 나온다. $k$에 $6$을 더하면 윗줄의 번호는 $${6 * topOrder}$만큼, 아랫줄의 번호는 $${6 * bottomOrder}$만큼 늘어난다. 따라서 홀짝과 $3$으로 나눈 나머지는 모두 그대로이다.`,
      `처음 여섯 공통 위치의 윗줄 표시 번호는 차례로 ${list(block.map((k) => k * topOrder))}이고 아랫줄 표시 번호는 ${list(block.map((k) => k * bottomOrder))}이다. ${topCheck} ${bottomCheck}`,
      conclusion,
    ],
    methods: [
      mark(
        `두 줄 모두 표시가 있는 거리가 $${common}$의 양의 배수임을 설명했다.`,
        "두 줄의 표시 간격의 최소공배수를 구했다.",
        "두 표시 간격의 소인수 지수를 비교해 처음 두 표시가 만나는 위치와 반복 간격을 구했다.",
        "두 표시 간격을 더하여 첫 공통 위치로 삼았다.",
      ),
      mark(
        `두 표시의 번호 $${topOrder}k$, $${bottomOrder}k$에서 홀짝과 $3$으로 나눈 나머지를 확인하고, 같은 조건이 공통 위치 $6$개마다 반복됨을 설명했다.`,
        "두 줄 중 한 줄에서 필요한 표시 번호의 조건을 알아냈다.",
        "윗줄의 색 전체가 반복되는 거리와 아랫줄의 모양 전체가 반복되는 거리의 공배수만큼 이동해도 판정이 같음을 보였다.",
        "공통 위치의 차례를 두 줄 각각의 표시 번호로 그대로 사용했다.",
      ),
      mark(
        `한 번의 반복 구간에서 두 표시를 모두 만족하는 경우를 검사했다. ${conclusion}`,
        "첫 반복 구간에서 조건을 확인했으나 다음 위치나 불가능한 이유를 빠뜨렸다.",
        "반복 구간 내에서 검정 표시의 거리와 별 표시의 거리 목록을 직접 만들어 교집합을 확인했다.",
        "처음 두 표시가 만나는 위치의 색과 모양을 확인하지 않고 답으로 썼다.",
      ),
    ],
  };
}

export const cyclicMarks = medium({
  id: "reasoning-m1-phase2-cyclic-mark-alignment",
  section: "공배수와 최소공배수",
  directSelectionOnly: true,
  prerequisites: ["m1-01-02-c4"],
  title: "주기가 다른 표시에서 검정과 별 맞추기",
  insight:
    "먼저 두 표식이 모두 놓이는 거리의 간격을 찾는다. 공통 위치의 차례를 줄별 표시 번호로 바꾼 뒤 서로 다른 반복 조건을 한 구간에서 함께 확인한다.",
  cases: [
    marksCase(6, 10),
    marksCase(12, 18),
    marksCase(8, 10),
    marksCase(15, 6),
    marksCase(8, 12),
    marksCase(9, 15),
    marksCase(10, 12),
    marksCase(12, 21),
  ],
  solve(content, figure) {
    return resultText(fromPage(content, figure).distances);
  },
  methodEvidence(content, figure) {
    const { common, distances } = fromPage(content, figure);
    const [top, bottom] = read(content, figure, prompt).map(Number);
    return [
      [`$${common}$의 양의 배수`],
      [`$${common / top}k$`, `$${common / bottom}k$`],
      [resultText(distances)],
    ];
  },
});
