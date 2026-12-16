import { list, mark, read } from "../m1Medium/shared";
import type { ReasoningCase, ReasoningFamily } from "../types";

const tex = String.raw;
const prompt =
  /가 작업대에는 빨간 단추 \$(\d+)\$개와 파란 단추 \$(\d+)\$개가 있고, 나 작업대에는 빨간 단추 \$(\d+)\$개와 파란 단추 \$(\d+)\$개가 있다\. 한 작업대를 골라 그곳의 단추를 남김없이 꾸러미에 나눈다\. 같은 색의 단추는 꾸러미마다 같은 개수씩 넣고, 모든 꾸러미에서 빨간 단추 수와 파란 단추 수가 모두 홀수여야 한다\. 어느 작업대에서 이 조건이 가능한지 판단하시오\. 그 작업대에서 만들 수 있는 꾸러미 수를 작은 것부터 모두 쓰고, 빠진 경우가 없는 이유를 설명하시오\./u;

function conclusion(station: string, counts: number[]) {
  return (
    station + " 작업대만 가능하며, 꾸러미 수는 " + list(counts) + "개이다."
  );
}

function make(power: number, odd: number, reverse: boolean): ReasoningCase {
  const gcd = power * odd;
  const red = 3 * gcd;
  const blue = 5 * gcd;
  const otherBlue = 2 * blue;
  const [good, bad] = reverse ? ["나", "가"] : ["가", "나"];
  const counts = Array.from({ length: odd }, (_, i) => i + 1)
    .filter((i) => odd % i === 0)
    .map((i) => power * i);
  const common = tex`꾸러미 수는 두 색의 단추 수의 공약수이다. 두 작업대 모두 두 단추 수를 $${gcd}$로 나누면 빨간색은 $3$이고 파란색은 $5$ 또는 $10$이다. $3$은 $5$와도 $10$과도 서로소이므로 두 작업대에서 두 단추 수의 최대공약수는 모두 $${gcd}$이다.`;
  const parity = tex`${bad} 작업대의 파란 단추 수에는 빨간 단추 수보다 소인수 $2$가 한 번 더 들어 있다. 공약수에는 빨간 단추 수에 들어 있는 것보다 많은 $2$가 들어갈 수 없으므로, 파란 단추를 나눈 몫에는 $2$가 남는다. 따라서 그 작업대에서는 두 색을 모두 홀수 개씩 담을 수 없다.`;
  const condition = tex`${good} 작업대에서는 두 색의 단추 수에 들어 있는 소인수 $2$의 개수가 같다. 두 몫이 홀수가 되려면 꾸러미 수가 그 $2$를 모두 포함하여 $${power}$의 배수여야 한다. 반대로 $${gcd}$의 약수이면서 $${power}$의 배수이면 두 색 모두 남지 않고 두 몫이 모두 홀수이다.`;
  const all = tex`$${gcd}=${power}\times${odd}$이므로 가능한 꾸러미 수는 $${power}$에 $${odd}$의 약수를 곱한 것과 정확히 일치한다. 그 값을 작은 것부터 쓰면 ${list(counts)}개이다.`;
  return {
    parameters: { power, odd, reverse },
    branch: reverse ? "나 작업대에서만 가능" : "가 작업대에서만 가능",
    content: tex`가 작업대에는 빨간 단추 $${red}$개와 파란 단추 $${reverse ? otherBlue : blue}$개가 있고, 나 작업대에는 빨간 단추 $${red}$개와 파란 단추 $${reverse ? blue : otherBlue}$개가 있다. 한 작업대를 골라 그곳의 단추를 남김없이 꾸러미에 나눈다. 같은 색의 단추는 꾸러미마다 같은 개수씩 넣고, 모든 꾸러미에서 빨간 단추 수와 파란 단추 수가 모두 홀수여야 한다. 어느 작업대에서 이 조건이 가능한지 판단하시오. 그 작업대에서 만들 수 있는 꾸러미 수를 작은 것부터 모두 쓰고, 빠진 경우가 없는 이유를 설명하시오.`,
    answer: conclusion(good, counts),
    steps: [common, parity, condition, all, conclusion(good, counts)],
    methods: [
      mark(
        common,
        "남김없이 나누려면 꾸러미 수가 두 색의 단추 수의 공약수임을 밝혔다.",
        "작업대별로 한 색의 약수를 모두 구한 뒤 다른 색도 나누는 값만 남겼다.",
        "두 색의 단추 수를 더한 뒤 그 합의 약수를 꾸러미 수로 사용했다.",
      ),
      mark(
        parity,
        "불가능한 작업대에서 두 단추 수에 들어 있는 소인수 이의 개수가 다름을 알아냈다.",
        "불가능한 작업대의 공약수를 각각 대입하여 파란 단추 몫이 모두 짝수임을 보였다.",
        "두 작업대의 최대공약수가 같다는 이유로 홀수 조건의 결과도 같다고 판단했다.",
      ),
      mark(
        condition + " " + all,
        tex`가능한 작업대에서 꾸러미 수는 $${power}$의 배수여야 함을 설명했다.`,
        "가능한 작업대의 공약수를 모두 쓰고 두 몫이 모두 홀수인 경우만 남겼다.",
        "최대공약수만 검사하고 그보다 작은 공약수는 모두 제외했다.",
      ),
    ],
  };
}

function solvePrinted(content: string, figure?: Record<string, unknown>) {
  const values = read(content, figure, prompt).map(Number);
  const options = ["가", "나"].flatMap((station, index) => {
    const [red, blue] = values.slice(2 * index, 2 * index + 2);
    if (
      !Number.isSafeInteger(red) ||
      !Number.isSafeInteger(blue) ||
      red < 1 ||
      blue < 1 ||
      Math.max(red, blue) > 10_000
    ) {
      throw Error("작업대의 단추 수를 확인해야 합니다.");
    }
    const counts = Array.from(
      { length: Math.min(red, blue) },
      (_, i) => i + 1,
    ).filter((i) => red % (2 * i) === i && blue % (2 * i) === i);
    return counts.length ? [{ station, counts }] : [];
  });
  if (options.length !== 1) throw Error("작업대 조건을 확인해야 합니다.");
  return options[0];
}

export const oddPacketCounts: ReasoningFamily = {
  id: "reasoning-m1-phase2-odd-packet-counts",
  grade: "중1",
  section: "최대공약수와 최소공배수의 활용",
  difficulty: "심화하",
  directSelectionOnly: true,
  prerequisites: ["m1-01-02-c5", "m1-01-03-c3", "m1-01-03-c4"],
  title: "두 색을 홀수 개씩 담는 꾸러미 수",
  insight:
    "공약수 중에서 두 몫을 홀수로 만드는 값을 찾고, 소인수 이의 지수가 다르면 같은 최대공약수라도 조건을 만족할 수 없음을 보인다.",
  cases: [2, 4, 8, 16].flatMap((power, row) =>
    [3, 5, 9, 15, 21].map((odd, column) =>
      make(power, odd, (row + column) % 2 === 1),
    ),
  ),
  solve(content, figure) {
    const { station, counts } = solvePrinted(content, figure);
    return conclusion(station, counts);
  },
  methodEvidence(content, figure) {
    const { station, counts } = solvePrinted(content, figure);
    return [
      ["공약수", "$" + counts.at(-1) + "$"],
      ["파란 단추를 나눈 몫에는 $2$", "수 없다"],
      [station + " 작업대에서는", list(counts)],
    ];
  },
};
