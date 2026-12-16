import { list, mark, medium, read } from "../m1Medium/shared";
import type { ReasoningCase } from "../types";
import { primeProduct } from "./primeProduct";

const prompt =
  /종이 \$(\d+)\$장을 가 작업대와 나 작업대에 남김없이 나누어 준다\. 두 작업대 모두 종이를 한 장 이상 받아야 한다\. 가 작업대는 받은 종이 전부를 \$(\d+)\$장씩 묶어도, \$(\d+)\$장씩 묶어도 남는 종이가 없어야 한다\. 나 작업대는 받은 종이 전부를 \$(\d+)\$장씩 묶어도, \$(\d+)\$장씩 묶어도 남는 종이가 없어야 한다\. 가능한 배분을 \(가의 장수, 나의 장수\) 순서쌍으로 모두 구하고 그 이유를 설명하시오\. 가능한 배분이 없으면 그 이유를 설명하시오\./u;

function lcm(a: number, b: number) {
  let x = a;
  let y = b;
  while (y > 0) [x, y] = [y, x % y];
  return (a / x) * b;
}

type Split = [number, number];

function splitsText(pairs: Split[]) {
  return pairs.length
    ? pairs.map(([a, b]) => `$(${a},${b})$`).join(", ")
    : "가능한 배분이 없다";
}

function fromPage(content: string, figure?: Record<string, unknown>) {
  const [total, a, b, c, d] = read(content, figure, prompt).map(Number);
  const pairs: Split[] = [];
  for (let left = 1; left < total; left++) {
    const right = total - left;
    if (
      left % a === 0 &&
      left % b === 0 &&
      right % c === 0 &&
      right % d === 0
    ) {
      pairs.push([left, right]);
    }
  }
  const first = (p: number, q: number) => {
    for (let n = 1; n <= p * q; n++) if (n % p === 0 && n % q === 0) return n;
    throw new Error("공배수를 확인해야 합니다.");
  };
  return { total, leftStep: first(a, b), rightStep: first(c, d), pairs };
}

function splitCase(
  total: number,
  a: number,
  b: number,
  c: number,
  d: number,
): ReasoningCase {
  const leftStep = lcm(a, b);
  const rightStep = lcm(c, d);
  const left = Array.from(
    { length: Math.floor((total - rightStep) / leftStep) },
    (_, i) => leftStep * (i + 1),
  );
  const complements = left.map((count) => total - count);
  const pairs: Split[] = left.flatMap((count, i) =>
    complements[i] % rightStep === 0 ? [[count, complements[i]]] : [],
  );
  const answer = splitsText(pairs);
  const conclusion = pairs.length
    ? `따라서 가능한 순서쌍은 ${answer}이다.`
    : "이 중 나 작업대에 줄 수 있는 장수가 하나도 없으므로 가능한 배분이 없다.";
  return {
    parameters: { total, a, b, c, d },
    branch:
      pairs.length === 0
        ? "배분 불가"
        : pairs.length === 1
          ? "한 가지 배분"
          : "여러 배분",
    content: `종이 $${total}$장을 가 작업대와 나 작업대에 남김없이 나누어 준다. 두 작업대 모두 종이를 한 장 이상 받아야 한다. 가 작업대는 받은 종이 전부를 $${a}$장씩 묶어도, $${b}$장씩 묶어도 남는 종이가 없어야 한다. 나 작업대는 받은 종이 전부를 $${c}$장씩 묶어도, $${d}$장씩 묶어도 남는 종이가 없어야 한다. 가능한 배분을 (가의 장수, 나의 장수) 순서쌍으로 모두 구하고 그 이유를 설명하시오. 가능한 배분이 없으면 그 이유를 설명하시오.`,
    answer,
    steps: [
      `가 작업대가 받을 장수는 $${a}$와 $${b}$의 양의 공배수이다. 두 수를 소인수분해하면 $${a}=${primeProduct(a)}$와 $${b}=${primeProduct(b)}$이다. 두 수의 소인수를 모두 쓰되 지수는 큰 쪽에 맞추면 최소공배수는 $${primeProduct(leftStep)}=${leftStep}$이다. 가 작업대는 $${leftStep}$의 양의 배수만 받을 수 있다.`,
      `마찬가지로 $${c}=${primeProduct(c)}$와 $${d}=${primeProduct(d)}$의 최소공배수는 $${primeProduct(rightStep)}=${rightStep}$이다. 나 작업대는 $${rightStep}$의 양의 배수만 받을 수 있다.`,
      `나 작업대에 최소한 $${rightStep}$장을 남기면 가 작업대에 줄 수 있는 장수는 $${total - rightStep}$ 이하이다. 따라서 가 작업대의 장수 후보는 ${list(left)}이다. 이보다 큰 $${leftStep}$의 배수는 나 작업대에 필요한 최소 장수를 남기지 못한다.`,
      `가 작업대의 후보마다 전체에서 빼면 나 작업대에 돌아갈 장수는 같은 순서로 ${list(complements)}이다. 이 가운데 $${rightStep}$의 배수인 값${pairs.length ? `은 ${list(pairs.map(([, right]) => right))}이다.` : "은 없다."}`,
      conclusion,
    ],
    methods: [
      mark(
        `가 작업대는 $${leftStep}$의 양의 배수, 나 작업대는 $${rightStep}$의 양의 배수를 받아야 함을 설명했다.`,
        "두 작업대 중 한 곳의 최소공배수와 받을 수 있는 장수의 관계를 밝혔다.",
        "작업대별 두 묶음 크기의 소인수 지수에서 큰 쪽을 골라 장수의 간격을 구했다.",
        "두 곳에서 같은 장수를 받아야 한다고 보았다.",
      ),
      mark(
        `가 작업대의 장수가 $${total - rightStep}$ 이하임을 밝히고 후보마다 전체에서 빼 나머지를 구했다.`,
        "한 작업대에 줄 수 있는 후보들을 구했으나 상대 작업대에 돌아갈 장수를 연결하지 않았다.",
        "나 작업대의 후보를 빠짐없이 구한 뒤 전체 장수에서 각 후보를 빼 가 작업대의 장수를 구했다.",
        "한쪽 작업대에 전체 장수를 주는 경우도 포함했다.",
      ),
      mark(
        `남은 장수가 $${rightStep}$의 배수인지 빠짐없이 확인했다. ${conclusion}`,
        "남은 장수 중 일부가 조건을 만족하는지 확인했으나 모든 후보를 검사하지 않았다.",
        "가 작업대의 배수 목록과 전체에서 나 작업대의 후보를 각각 뺀 목록의 공통 원소를 모두 찾았다.",
        "각 작업대의 배수 조건만 따로 검사하고 전체 장수의 합을 확인하지 않았다.",
      ),
    ],
  };
}

export const commonMultipleOverlap = medium({
  id: "reasoning-m1-phase2-complementary-batch-splits",
  section: "공배수와 최소공배수",
  directSelectionOnly: true,
  prerequisites: ["m1-01-02-c4"],
  title: "정해진 전체를 두 공배수로 배분하기",
  insight:
    "작업대마다 다른 공배수 목록을 만든다. 한쪽에 최소 필요량을 남겨 후보를 제한하고, 각 후보의 보충량이 상대 목록에 들어가는지 판정한다.",
  cases: [
    splitCase(207, 6, 8, 9, 15),
    splitCase(170, 8, 12, 6, 10),
    splitCase(250, 10, 15, 8, 20),
    splitCase(246, 4, 9, 6, 7),
    splitCase(294, 6, 14, 10, 14),
    splitCase(254, 9, 12, 8, 10),
    splitCase(351, 8, 18, 9, 15),
    splitCase(296, 6, 10, 7, 14),
  ],
  solve(content, figure) {
    return splitsText(fromPage(content, figure).pairs);
  },
  methodEvidence(content, figure) {
    const { total, leftStep, rightStep, pairs } = fromPage(content, figure);
    return [
      [`$${leftStep}$의 양의 배수`, `$${rightStep}$의 양의 배수`],
      [`$${total - rightStep}$ 이하`],
      [splitsText(pairs)],
    ];
  },
});
