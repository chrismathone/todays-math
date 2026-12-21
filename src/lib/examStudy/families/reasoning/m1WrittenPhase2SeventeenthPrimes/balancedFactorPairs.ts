import { mark, medium, read } from "../m1Medium/shared";
import type { ReasoningCase } from "../types";

type PrimePower = readonly [prime: number, exponent: number];
type Triple = readonly [number, number, number];
type Pair = readonly [number, number];

const prompt =
  /자연수 \$N=([0-9]+)\^\{([0-9]+)\}\\times([0-9]+)\^\{([0-9]+)\}\\times([0-9]+)\^\{([0-9]+)\}\$이다\. 두 자연수 \$x,y\$에 대해 \$x\\le y\$이고 \$xy=N\$이다\. 각 수를 소인수분해할 때 같은 소수가 여러 번 곱해지면 그 횟수만큼 센다\. 예를 들어 \$12=2\\times2\\times3\$의 소인수는 이렇게 세면 \$3\$개이고, \$1\$은 \$0\$개이다\. 이 방법으로 센 두 수의 소인수 개수가 같아지는 순서쌍 \$\(x,y\)\$ 전체와 그 개수를 구하고, 빠진 경우가 없는 이유를 설명하시오\./u;

const tuple = (values: readonly number[]) => `$(${values.join(",")})$`;
const listed = (groups: readonly (readonly number[])[]) =>
  groups.map(tuple).join(", ");
const answerOf = (pairs: readonly Pair[]) =>
  pairs.length
    ? `${listed(pairs)}, 모두 $${pairs.length}$쌍`
    : "조건에 맞는 약수쌍은 없다.";

function countFactors(value: number) {
  let count = 0;
  for (let factor = 2; factor * factor <= value; factor++) {
    while (value % factor === 0) {
      value /= factor;
      count++;
    }
  }
  return count + Number(value > 1);
}

function checkPage(content: string, figure?: Record<string, unknown>) {
  const [p, a, q, b, r, c] = read(content, figure, prompt).map(Number);
  const n = p ** a * q ** b * r ** c;
  const pairs: Pair[] = [];
  for (let x = 1; x * x <= n; x++) {
    if (n % x !== 0) continue;
    const y = n / x;
    if (countFactors(x) === countFactors(y)) pairs.push([x, y]);
  }
  return { pairs, half: (a + b + c) / 2 };
}

function balancedCase(
  first: PrimePower,
  second: PrimePower,
  third: PrimePower,
): ReasoningCase {
  const [p, aMax] = first;
  const [q, bMax] = second;
  const [r, cMax] = third;
  const total = aMax + bMax + cMax;
  const half = total / 2;
  const n = p ** aMax * q ** bMax * r ** cMax;
  const exponentChoices: Triple[] = [];
  for (let a = 0; a <= aMax; a++) {
    for (let b = 0; b <= bMax; b++) {
      const c = half - a - b;
      if (c >= 0 && c <= cMax) exponentChoices.push([a, b, c]);
    }
  }
  const candidates = exponentChoices
    .map(([a, b, c]) => p ** a * q ** b * r ** c)
    .sort((a, b) => a - b);
  const pairs: Pair[] = candidates
    .filter((x) => x <= n / x)
    .map((x) => [x, n / x]);
  const choicesByFirstExponent = [
    ...Map.groupBy(exponentChoices, ([a]) => a),
  ].map(([a, choices]) => `$a=${a}$일 때 ${listed(choices)}`);
  const factorization = `$${p}^{${aMax}}\\times${q}^{${bMax}}\\times${r}^{${cMax}}$`;
  const answer = answerOf(pairs);
  const content = `자연수 $N=${factorization.slice(1)}이다. 두 자연수 $x,y$에 대해 $x\\le y$이고 $xy=N$이다. 각 수를 소인수분해할 때 같은 소수가 여러 번 곱해지면 그 횟수만큼 센다. 예를 들어 $12=2\\times2\\times3$의 소인수는 이렇게 세면 $3$개이고, $1$은 $0$개이다. 이 방법으로 센 두 수의 소인수 개수가 같아지는 순서쌍 $(x,y)$ 전체와 그 개수를 구하고, 빠진 경우가 없는 이유를 설명하시오.`;
  if (total % 2) {
    const answer = answerOf([]);
    const tally = `같은 소수의 반복도 각각 세면 $N$의 소인수는 $${aMax}+${bMax}+${cMax}=${total}$개이다.`;
    const parity = `두 수의 곱이 $N$이므로 두 소인수 개수의 합은 $${total}$이다. 같은 두 자연수의 합은 항상 짝수인데 $${total}$은 홀수이므로 두 개수가 같을 수 없다.`;
    return {
      parameters: { first, second, third },
      branch: "총 소인수 개수가 홀수여서 균등 배분 불가",
      content,
      answer,
      steps: [
        "곱에서 소인수는 없어지거나 새로 생기지 않고 두 수의 목록을 합친 만큼 들어 있다.",
        tally,
        parity,
        "약수쌍을 어떤 순서로 쓰더라도 두 소인수 개수의 합은 바뀌지 않는다.",
        answer,
      ],
      methods: [
        mark(
          tally,
          "전체 개수를 구했으나 홀짝에 미치는 영향을 설명하지 않았다.",
          "소인수분해 식의 지수를 모두 더했다.",
          "서로 다른 소인수의 종류만 세었다.",
        ),
        mark(
          parity,
          "같은 개수씩 배분할 수 없다는 결론을 썼다.",
          "소인수를 두 묶음에 같은 수만큼 배분한 뒤 한 개가 남음을 보였다.",
          "소인수를 반 개씩 둘로 나눌 수 있다고 보았다.",
        ),
      ],
    };
  }
  return {
    parameters: { first, second, third },
    branch: pairs.some(([x, y]) => x === y)
      ? "같은 두 약수도 한 쌍"
      : "모든 쌍의 두 약수가 다름",
    content,
    answer,
    steps: [
      `곱이 $${n}$으로 고정되어 있으므로 두 수에 들어 있는 소인수 개수를 더하면 $N$에 들어 있는 개수와 같다. 그 개수는 $${aMax}+${bMax}+${cMax}=${total}$이므로 두 수에는 소인수가 각각 $${half}$개씩 있어야 한다.`,
      `한쪽 수에 소수 $${p}$, $${q}$, $${r}$가 들어 있는 횟수를 각각 $a,b,c$라 두면, $0\\le a\\le${aMax}$, $0\\le b\\le${bMax}$, $0\\le c\\le${cMax}$이고 $a+b+c=${half}$이다. 여기서 횟수가 $0$이면 그 소수가 들어 있지 않다. 다른 소수가 들어가거나 정해진 횟수를 넘으면 두 수의 곱이 $N$이 될 수 없다.`,
      `$a$의 범위에서 가능한 값을 하나씩 정하고, 각 $a$마다 $b$를 범위 안에서 바꾸면 $c=${half}-a-b$로 정해진다. $c$도 범위에 드는 $(a,b,c)$는 ${choicesByFirstExponent.join(", ")}이다.`,
      `이 지수들로 만든 한쪽 수의 후보 각각에 대해 다른 쪽 수는 $N$을 그 후보로 나눈 몫이다. 나머지 소인수가 정확히 $${half}$개이므로 두 수의 개수 조건을 만족한다. $x\\le y$이므로 후보가 몫보다 작거나 같은 경우만 남긴다.`,
      `이렇게 얻은 순서쌍은 ${listed(pairs)}이다. 가능한 지수들을 빠짐없이 확인했고 순서를 뒤집은 쌍은 빼었으므로 모두 $${pairs.length}$쌍이다.`,
    ],
    methods: [
      mark(
        `두 수의 소인수 개수를 더하면 $N$의 소인수 개수이고, 따라서 두 수에 각각 $${half}$개씩 필요함을 설명했다.`,
        "주어진 소인수분해에서 같은 소수도 반복된 횟수만큼 세어 전체 개수를 구했다.",
        "소인수 목록을 두 수에 배분하므로 전체의 절반씩 써야 함을 보였다.",
        "소수가 몇 종류인지만 세어 두 수가 가져야 할 소인수 개수를 정했다.",
      ),
      mark(
        `각 소인수의 지수 범위를 지키며 $a+b+c=${half}$인 지수 조합을 빠짐없이 구했다.`,
        "올바른 지수 범위나 지수의 합을 이용해 일부 후보를 찾았다.",
        "약수 목록을 모두 만든 뒤 소인수분해로 개수 조건을 만족하는 후보를 골랐다.",
        "원래 수의 소인수 지수보다 큰 지수도 하나의 약수에 쓸 수 있다고 했다.",
      ),
      mark(
        `후보와 그 몫을 짝지어 $x\\le y$인 ${listed(pairs)}을 빠짐없이 확인했다.`,
        "후보 중 적어도 하나에 맞는 몫을 구해 조건을 확인했다.",
        "곱이 $N$인 약수쌍을 작은 약수부터 대조해 중복 없이 정리했다.",
        "두 순서만 다른 쌍을 따로 세거나 같은 값으로 이루어진 쌍을 제외했다.",
      ),
    ],
  };
}

export const balancedFactorPairs = medium({
  id: "reasoning-m1-phase2-balanced-factor-pairs",
  section: "소인수분해",
  directSelectionOnly: true,
  prerequisites: ["m1-01-02-c4", "m1-01-01-c6"],
  title: "소인수 개수를 반으로 나누는 약수쌍",
  insight:
    "곱의 소인수 지수를 한쪽 약수에 얼마나 배분할지 정하면 반대편 지수는 남은 만큼으로 결정된다. 지수 합의 절반을 배분하고 약수쌍의 순서를 한 번만 센다.",
  cases: [
    balancedCase([2, 2], [3, 2], [5, 2]),
    balancedCase([2, 1], [3, 2], [5, 3]),
    balancedCase([2, 2], [3, 3], [5, 3]),
    balancedCase([2, 4], [3, 2], [7, 2]),
    balancedCase([2, 3], [5, 1], [7, 2]),
    balancedCase([3, 1], [5, 3], [7, 2]),
    balancedCase([2, 2], [3, 4], [7, 2]),
    balancedCase([2, 4], [5, 1], [7, 1]),
    balancedCase([2, 2], [3, 1], [5, 2]),
    balancedCase([2, 3], [3, 2], [7, 2]),
  ],
  solve(content, figure) {
    return answerOf(checkPage(content, figure).pairs);
  },
  methodEvidence(content, figure) {
    const { pairs, half } = checkPage(content, figure);
    if (!Number.isInteger(half))
      return [[`=${2 * half}$개`], [`합은 $${2 * half}$`, "홀수"]];
    return [[`$${half}$개`], [`$a+b+c=${half}$`], [listed(pairs)]];
  },
});
