import { mark, medium, read } from "../m1Medium/shared";
import type { ReasoningCase } from "../types";

const prompt =
  /밑이 같은 거듭제곱 네 개의 지수는 작은 것부터 연속한 자연수이다\. 밑은 \$2\$ 이상인 자연수이다\. 각 거듭제곱의 값에 같은 자연수를 더해 지수가 작은 것부터 그 결과를 기록했다\. 둘째와 셋째 기록 중 하나만 지워졌고, 남은 기록은 차례대로 \$([0-9]+)\$, \$([0-9]+)\$, \$([0-9]+)\$이다\. 처음 거듭제곱의 밑과 지수, 네 값에 공통으로 더한 수를 각각 구하시오\. 어느 기록이 지워졌는지도 밝히고, 다른 경우가 없는 이유를 설명하시오\./u;

const answerOf = (
  base: number,
  exponent: number,
  offset: number,
  lost: number,
) =>
  `밑 $${base}$, 처음 지수 $${exponent}$, 공통으로 더한 수 $${offset}$, 지워진 기록은 ${lost === 2 ? "둘째" : "셋째"}`;

function checkPage(content: string, figure?: Record<string, unknown>) {
  const [first, middle, last] = read(content, figure, prompt).map(Number);
  const answers = [];
  for (let base = 2; base ** 4 < last; base++) {
    for (
      let power = base, exponent = 1;
      power < first;
      power *= base, exponent++
    ) {
      const offset = first - power;
      if (power * base ** 3 + offset !== last) continue;
      if (power * base + offset === middle)
        answers.push({ base, exponent, offset, lost: 3 });
      if (power * base ** 2 + offset === middle)
        answers.push({ base, exponent, offset, lost: 2 });
    }
  }
  if (answers.length !== 1)
    throw new Error("거듭제곱 기록의 해가 하나여야 합니다.");
  return {
    firstDifference: `$${middle}-${first}=${middle - first}$`,
    lastDifference: `$${last}-${middle}=${last - middle}$`,
    ...answers[0],
  };
}

function readingCase(
  base: number,
  exponent: number,
  offset: number,
  lost: 2 | 3,
): ReasoningCase {
  const power = base ** exponent;
  const records = Array.from(
    { length: 4 },
    (_, i) => power * base ** i + offset,
  );
  const [first, middle, last] = records.filter((_, i) => i !== lost - 1);
  const firstGap = middle - first;
  const lastGap = last - middle;
  const integerRatio = lost === 3;
  const gapFactor = integerRatio ? base - 1 : base ** 2 - 1;
  const answer = answerOf(base, exponent, offset, lost);
  return {
    parameters: { first, middle, last },
    branch: integerRatio ? "셋째 기록이 지워짐" : "둘째 기록이 지워짐",
    content: `밑이 같은 거듭제곱 네 개의 지수는 작은 것부터 연속한 자연수이다. 밑은 $2$ 이상인 자연수이다. 각 거듭제곱의 값에 같은 자연수를 더해 지수가 작은 것부터 그 결과를 기록했다. 둘째와 셋째 기록 중 하나만 지워졌고, 남은 기록은 차례대로 $${first}$, $${middle}$, $${last}$이다. 처음 거듭제곱의 밑과 지수, 네 값에 공통으로 더한 수를 각각 구하시오. 어느 기록이 지워졌는지도 밝히고, 다른 경우가 없는 이유를 설명하시오.`,
    answer,
    steps: [
      `밑을 $a$, 처음 거듭제곱의 값을 $P$라 하면 네 값은 $P$, $aP$, $a^2P$, $a^3P$이다. 이웃한 두 기록의 차를 구할 때 공통으로 더한 수는 없어지므로, 원래 이웃한 세 차는 $(a-1)P$, $a(a-1)P$, $a^2(a-1)P$이다. 남아 있는 기록에서 앞의 차는 $${middle}-${first}=${firstGap}$, 뒤의 차는 $${last}-${middle}=${lastGap}$이다.`,
      "셋째 기록이 지워졌다면 뒤의 차에 원래의 두 차가 합쳐지므로 뒤의 차를 앞의 차로 나눈 값은 $a+a^2$이다. 둘째 기록이 지워졌다면 앞의 차에 원래의 두 차가 합쳐지므로 그 값은 $a^2/(a+1)$이다. $a^2=(a+1)(a-1)+1$이므로 이 경우 두 차의 비는 $a-1$보다 크고 $a$보다 작다.",
      integerRatio
        ? `두 차의 비는 $${lastGap}/${firstGap}=${lastGap / firstGap}$으로 자연수이므로 셋째 기록이 지워졌다. $a+a^2$는 $a$가 커질수록 커지고 $${base}+${base}^2=${lastGap / firstGap}$이므로 밑은 $${base}$로 정해진다.`
        : `두 차의 비를 나타낸 분수 $${lastGap}/${firstGap}$의 값은 $${base - 1}$보다 크고 $${base}$보다 작다. 자연수가 아니므로 둘째 기록이 지워졌고, 두 차의 비보다 큰 바로 다음 자연수가 밑이므로 밑은 $${base}$이다.`,
      `남은 기록에서 앞의 차 $${firstGap}$는 ${integerRatio ? "$(a-1)P$" : "$(a^2-1)P$"}와 같고, 밑이 $${base}$이므로 처음 값의 $${gapFactor}$배이다. 따라서 처음 값은 $${power}=${base}^{${exponent}}$이다. 밑이 $2$ 이상일 때 지수가 커질수록 값도 커지므로 처음 지수는 $${exponent}$이다. 공통으로 더한 수는 $${first}-${power}=${offset}$이다. 이 수를 더한 네 기록 $${records.join(",\\ ")}$에서 지워진 곳을 빼면 주어진 세 기록과 같다.`,
      `따라서 ${answer}이다.`,
    ],
    methods: [
      mark(
        `연속한 거듭제곱의 값이 매번 밑만큼 곱해지고, 기록의 차에서는 공통으로 더한 수가 없어진다. 이를 이용하여 남은 두 차 $${middle}-${first}=${firstGap}$, $${last}-${middle}=${lastGap}$를 구했다.`,
        "연속한 거듭제곱의 값 사이에 일정한 배율이 있음을 썼거나 남은 두 차를 구했다.",
        "직접 계산한 네 거듭제곱 후보의 차를 세 기록의 차와 비교했다.",
        "공통으로 더한 수가 있는 기록 자체를 서로 나누어 밑으로 보았다.",
      ),
      mark(
        "셋째 기록이 빠진 경우의 두 차의 비 $a+a^2$와 둘째 기록이 빠진 경우의 비 $a^2/(a+1)$을 구분했다. 비가 자연수인지, 어느 연속한 두 자연수 사이인지 따져 지워진 자리와 밑을 유일하게 정했다.",
        "지워질 수 있는 두 자리 중 한 경우에서 합쳐진 차를 올바르게 나타냈다.",
        "범위 안의 밑과 처음 값의 후보를 두 가지 삭제 위치에서 빠짐없이 비교했다.",
        "지워진 기록이 있는데 남은 두 차를 모두 원래 이웃한 값의 차로 보았다.",
      ),
      mark(
        `앞의 차에서 처음 값 $${power}=${base}^{${exponent}}$과 처음 지수를 찾았다. 처음 기록의 차로 공통으로 더한 수를 구해 복원한 기록이 주어진 세 기록과 같음을 확인했다.`,
        "앞의 차에서 처음 거듭제곱 값을 구했거나, 처음 기록과 그 값의 차로 공통으로 더한 수를 구했다.",
        "밑과 지수 후보로 기록 네 개를 복원하고 지워진 자리를 빼어 확인했다.",
        "처음 기록 전체를 거듭제곱의 값으로 놓았다.",
      ),
    ],
  };
}

export const missingPowerReading = medium({
  id: "reasoning-m1-phase2-missing-power-reading",
  section: "소수와 거듭제곱",
  directSelectionOnly: true,
  prerequisites: ["m1-01-01-c5"],
  title: "기록의 차로 지워진 거듭제곱의 자리 찾기",
  insight:
    "기록의 차로 공통으로 더한 수를 없애면 어느 쪽에서 두 차가 합쳐졌는지에 따라 비가 자연수이거나 연속한 자연수 사이에 놓인다. 이 차이로 밑과 지워진 자리를 함께 알아낸다.",
  cases: [
    readingCase(2, 3, 7, 3),
    readingCase(2, 4, 9, 2),
    readingCase(3, 2, 5, 3),
    readingCase(3, 3, 13, 2),
    readingCase(4, 2, 7, 3),
    readingCase(4, 1, 12, 2),
    readingCase(5, 1, 4, 3),
    readingCase(5, 2, 16, 2),
  ],
  solve(content, figure) {
    const { base, exponent, offset, lost } = checkPage(content, figure);
    return answerOf(base, exponent, offset, lost);
  },
  methodEvidence(content, figure) {
    const { firstDifference, lastDifference, base, exponent } = checkPage(
      content,
      figure,
    );
    return [
      [firstDifference, lastDifference],
      ["셋째 기록", "둘째 기록", "$a^2/(a+1)$"],
      [`$${base ** exponent}=${base}^{${exponent}}$`],
    ];
  },
});
