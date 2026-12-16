import { list, mark, medium, read } from "../m1Medium/shared";
import type { ReasoningCase } from "../types";

const prompt =
  /가 상자에는 구슬이 \$(\d+)\$개, 나 상자에는 \$(\d+)\$개 들어 있다\. 나 상자에만 구슬을 \$1\$개 이상 \$(\d+)\$개 이하로 더 넣는다\. 두 상자의 구슬을 섞지 않고 각각 남김없이 묶되, 두 상자에 같은 묶음 크기를 쓴다\. 가능한 묶음 크기 중 가장 큰 것이 정확히 \$(\d+)\$개가 되게 하려면 구슬을 몇 개 더 넣을 수 있는지 모두 구하고 그 이유를 설명하시오\./u;

function fromPage(content: string, figure?: Record<string, unknown>) {
  const [a, b, limit, size] = read(content, figure, prompt).map(Number);
  const divisors = Array.from({ length: a }, (_, i) => i + 1).filter(
    (d) => a % d === 0,
  );
  const eligible = Array.from({ length: limit }, (_, i) => i + 1).filter(
    (added) => divisors.findLast((d) => (b + added) % d === 0) === size,
  );
  if (!eligible.length) throw new Error("가능한 추가 개수를 확인해야 합니다.");
  return { a, b, limit, size, eligible };
}

function additionCase(
  a: number,
  b: number,
  limit: number,
  size: number,
): ReasoningCase {
  const fixed = a / size;
  const first = Math.ceil((b + 1) / size);
  const last = Math.floor((b + limit) / size);
  const quotients = Array.from(
    { length: last - first + 1 },
    (_, i) => first + i,
  );
  const coprime = quotients.filter((q) => {
    for (let d = 2; d <= fixed; d++)
      if (fixed % d === 0 && q % d === 0) return false;
    return true;
  });
  const additions = coprime.map((q) => size * q - b);
  const answer = list(additions);
  const comparison = quotients
    .map((q) => {
      const divisor = Array.from({ length: fixed - 1 }, (_, i) => i + 2).find(
        (d) => fixed % d === 0 && q % d === 0,
      );
      return divisor
        ? `$${q}$는 $${fixed}$와 공약수 $${divisor}$를 가져 제외된다.`
        : `$${q}$는 $${fixed}$와 서로소이므로 남는다.`;
    })
    .join(" ");
  return {
    parameters: { a, b, limit, size },
    branch:
      coprime[0] === first ? "첫 배수 후보가 가능함" : "첫 배수 후보가 제외됨",
    content: `가 상자에는 구슬이 $${a}$개, 나 상자에는 $${b}$개 들어 있다. 나 상자에만 구슬을 $1$개 이상 $${limit}$개 이하로 더 넣는다. 두 상자의 구슬을 섞지 않고 각각 남김없이 묶되, 두 상자에 같은 묶음 크기를 쓴다. 가능한 묶음 크기 중 가장 큰 것이 정확히 $${size}$개가 되게 하려면 구슬을 몇 개 더 넣을 수 있는지 모두 구하고 그 이유를 설명하시오.`,
    answer,
    steps: [
      `묶음 하나에 들어가는 개수는 각 상자의 구슬 수를 모두 나누어야 하므로 가장 큰 묶음 크기는 두 구슬 수의 최대공약수이다. 따라서 나 상자의 구슬 수도 $${size}$의 배수여야 한다.`,
      `나 상자에 있는 구슬은 추가한 뒤 $${b + 1}$개 이상 $${b + limit}$개 이하이다. 이 범위에 있는 $${size}$의 배수를 $${size}$로 나눈 몫은 ${list(quotients)}이다. 이 몫들은 $${first}$ 이상 $${last}$ 이하의 자연수 전체이다.`,
      `가 상자의 구슬을 $${size}$개씩 묶으면 $${fixed}$묶음이 된다. 두 상자의 묶음 수가 $1$보다 큰 공약수를 가지면, 그 공약수만큼 기존 묶음을 합쳐 두 상자에 더 큰 묶음 크기를 쓸 수 있다. 따라서 두 몫은 서로소여야 한다. 두 몫이 서로소이면 두 구슬 수의 공통 소인수는 $${size}$에 들어 있는 만큼만 있으므로 최대공약수는 정확히 $${size}$이다.`,
      comparison,
      `남은 몫을 각각 $${size}$와 곱해 추가 후의 구슬 수를 복원하고 처음의 $${b}$를 빼면 추가할 수 있는 개수는 ${answer}이다.`,
    ],
    methods: [
      mark(
        `묶음 크기가 공약수임을 설명하고 주어진 범위에서 $${size}$의 배수에 해당하는 몫 ${list(quotients)}을 모두 찾았다.`,
        "추가한 뒤 나 상자의 구슬 수가 목표 묶음 크기의 배수임을 밝혔다.",
        "처음 구슬 수에서 목표 묶음 크기의 다음 배수까지 필요한 개수를 구한 뒤 목표 크기만큼 더해 후보를 얻었다.",
        "더 넣는 구슬 수 자체가 목표 크기의 배수라고 보았다.",
      ),
      mark(
        `두 몫이 서로소일 때 최대공약수가 정확히 $${size}$임을 설명했다.`,
        "두 상자의 구슬 수를 각각 목표 크기로 나누었다.",
        "후보마다 두 구슬 수의 소인수 지수를 비교해 더 큰 공약수가 생기는지 검사했다.",
        "목표 크기가 공약수라는 사실만으로 충분하다고 보았다.",
      ),
      mark(
        `가능한 몫 ${list(coprime)}만 남겨 추가량 ${answer}를 모두 구했다.`,
        "서로소인 몫을 찾았으나 추가량을 구할 때 처음 구슬 수를 빼지 않았거나 일부 후보를 빠뜨렸다.",
        "모든 후보에 대해 두 구슬 수의 최대공약수를 직접 구해 목표 크기와 같은 경우의 추가량을 골랐다.",
        "후보 중 가장 작은 추가량만 남겼다.",
      ),
    ],
  };
}

export const exactGcdAddition = medium({
  id: "reasoning-m1-phase2-exact-gcd-additions",
  section: "공약수와 최대공약수",
  directSelectionOnly: true,
  prerequisites: ["m1-01-02-c4"],
  title: "최대 묶음 크기를 정해 주는 추가량",
  insight:
    "맞춰야 하는 묶음 크기의 배수가 되는 후보를 먼저 좁힌 뒤 두 몫이 서로소인 경우만 남겨 정확한 최대값을 보장한다.",
  cases: [
    additionCase(84, 46, 31, 7),
    additionCase(90, 31, 30, 6),
    additionCase(96, 37, 34, 8),
    additionCase(110, 63, 39, 10),
    additionCase(126, 48, 43, 9),
    additionCase(144, 77, 50, 12),
    additionCase(150, 71, 41, 10),
    additionCase(168, 62, 58, 14),
  ],
  solve(content, figure) {
    return list(fromPage(content, figure).eligible);
  },
  methodEvidence(content, figure) {
    const { size, eligible } = fromPage(content, figure);
    return [[`$${size}$의 배수`], ["두 몫이 서로소"], [list(eligible)]];
  },
});
