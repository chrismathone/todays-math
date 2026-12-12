import type { ReasoningCase, ReasoningFamily } from "./types";

// Independent search in the printed domain. Translation to minimum 0 gives
// exactly three interior integers. No deviation factorization is used here.
function solveSpread(content: string): string {
  const match =
    /^서로 다른 다섯 자연수의 평균은 중앙값과 같고 분산은 \$(\d{1,3})\$이다\. 가장 큰 수와 가장 작은 수의 차는 \$(\d{1,2})\$이다\. 이 중 두 수를 골랐을 때 두 수의 차의 절댓값이 다섯 수의 표준편차보다 작은 쌍을 센다\. 순서를 구별하지 않을 때, 쌍의 개수로 가능한 값을 모두 구하고 다른 값은 나올 수 없는 이유를 설명하시오\.$/.exec(
      content,
    );
  if (!match) throw new Error("산포도 발문 누락");
  const variance = Number(match[1]),
    range = Number(match[2]);
  const counts = new Set<number>();
  for (let i = 1; i < range - 2; i++) {
    for (let j = i + 1; j < range - 1; j++) {
      for (let k = j + 1; k < range; k++) {
        if (i + j + k + range !== 5 * j) continue;
        const data = [0, i, j, k, range];
        if (data.reduce((sum, v) => sum + (v - j) ** 2, 0) !== 5 * variance)
          continue;
        let pairs = 0;
        for (let x = 0; x < data.length; x++)
          for (let y = 0; y < x; y++)
            if ((data[x] - data[y]) ** 2 < variance) pairs++;
        counts.add(pairs);
      }
    }
  }
  if (!counts.size) throw new Error("조건에 맞는 자료 없음");
  return [...counts]
    .sort((a, b) => a - b)
    .map((n) => `${n}쌍`)
    .join(" 또는 ");
}

function spreadCase(variance: number, range: number): ReasoningCase {
  const balance = 10 * variance - range ** 2;
  const limit = Math.min(
    Math.floor((range - 3) / 3),
    Math.floor(Math.sqrt(balance / 2)),
  );
  const trials: number[] = [];
  const squares: number[] = [];
  const configurations: string[] = [];
  const counts = new Set<number>();
  const threshold = Math.ceil(Math.sqrt(variance)) - 1;
  for (let t = range % 2; t <= limit; t += 2) {
    trials.push(t);
    const remainder = balance - 2 * t * t;
    squares.push(remainder);
    const s = Math.sqrt(remainder);
    if (!Number.isInteger(s) || s <= t || s >= range - 2 * t || (s + t) % 2)
      continue;
    const data = [
      -(range + t) / 2,
      -(s - t) / 2,
      0,
      (s + t) / 2,
      (range - t) / 2,
    ];
    const pairs = data.flatMap((x, i) =>
      data
        .slice(i + 1)
        .filter((y) => y - x <= threshold)
        .map((y) => `(${x},${y})`),
    );
    counts.add(pairs.length);
    configurations.push(
      `$(t,s)=(${t},${s})$이면 편차는 $(${data.join(",")})$이다. 조건에 맞는 쌍을 나열하면 ${pairs.map((pair) => `$${pair}$`).join(", ")}이다. 모두 ${pairs.length}쌍이다.`,
    );
  }
  if (!counts.size) throw new Error("빈 산포도 생성 조건");
  const answer = [...counts]
    .sort((a, b) => a - b)
    .map((k) => `${k}쌍`)
    .join(" 또는 ");
  const branch =
    configurations.length === 1
      ? "한 모양"
      : counts.size === 1
        ? "두 모양에서 같은 개수"
        : "서로 다른 개수";
  return {
    parameters: { variance, range },
    branch,
    content: `서로 다른 다섯 자연수의 평균은 중앙값과 같고 분산은 $${variance}$이다. 가장 큰 수와 가장 작은 수의 차는 $${range}$이다. 이 중 두 수를 골랐을 때 두 수의 차의 절댓값이 다섯 수의 표준편차보다 작은 쌍을 센다. 순서를 구별하지 않을 때, 쌍의 개수로 가능한 값을 모두 구하고 다른 값은 나올 수 없는 이유를 설명하시오.`,
    answer,
    steps: [
      "작은 수부터 나열하면 평균은 세 번째 수이므로 정수이다. 각 수에서 평균을 뺀 편차를 차례로 $-a,-b,0,c,d$라 하자. 편차의 부호를 모두 바꾸어도 두 수 사이의 거리는 같으므로 $a\\ge d$인 경우만 살펴도 된다.",
      `$a+d=${range}$이고 편차의 합이 $0$이므로 $a-d=c-b=t$로 놓을 수 있다. $b+c=s$라 하면 $a,d$는 각각 $(${range}+t)/2,(${range}-t)/2$이고 $b,c$는 각각 $(s-t)/2,(s+t)/2$이다.`,
      `편차의 제곱합은 $5\\times ${variance}=${5 * variance}$이다. 여기에 $2(a^2+d^2)=(a+d)^2+(a-d)^2$을 쓰고 $b,c$에도 같은 식을 적용하면 $${range}^2+2t^2+s^2=${10 * variance}$, 즉 $s^2=${balance}-2t^2$이다.`,
      `$b\\ge 1$이고 $d>c$이므로 $t+2\\le s<${range}-2t$이다. 두 정수의 합과 차는 홀짝이 같으므로 $s,t$는 모두 ${range % 2 ? "홀수" : "짝수"}이고 $t\\ge0$, $2t^2\\le ${balance}$이다. 따라서 $t$의 후보는 ${trials.map((x) => `$${x}$`).join(", ")}이고, 이때 $s^2$은 차례로 ${squares.map((x) => `$${x}$`).join(", ")}이다. 이 중 $s^2$이 완전제곱수이고 $s$가 위 범위에 드는 경우만 남긴다.`,
      `두 수의 차의 절댓값은 정수이므로 $\\sqrt{${variance}}$보다 작으려면 $${threshold}$ 이하여야 한다. 편차끼리 비교해도 차는 같다.`,
      ...configurations,
      `각 편차에 충분히 큰 정수를 똑같이 더하면 실제로 다섯 자연수를 만들 수 있다. 따라서 가능한 개수는 ${answer}이다.`,
    ],
    methods: [
      {
        full: `편차의 합과 범위에서 $a-d=c-b$, $a+d=${range}$를 모두 얻는다.`,
        partial: "평균이 중앙값이므로 가운데 편차가 0임을 이용한다.",
        alternative:
          "최솟값을 기준으로 다섯 수를 옮겨 평균과 중앙값의 관계를 세운다.",
        error: "평균과 중앙값이 같다는 이유로 양쪽이 대칭이라고 단정함",
      },
      {
        full: `$s^2+2t^2=${balance}$와 정수의 범위로 가능한 자료를 빠짐없이 찾는다.`,
        partial:
          "분산으로 편차의 제곱합을 구하고 한 가지 가능한 자료를 찾는다.",
        alternative:
          "양 끝의 편차를 먼저 정하고 나머지 두 편차의 합과 제곱합으로 후보를 모두 조사한다.",
        error: "조건에 맞는 자료 하나만 보이고 다른 자료를 확인하지 않음",
      },
      {
        full: `차의 절댓값이 ${threshold} 이하인 쌍을 각 경우에 중복 없이 세고 원래 수로 되돌려도 결과가 같음을 밝힌다.`,
        partial: "비교할 정수 범위를 정확히 정하고 한 경우에서 쌍을 센다.",
        alternative: "차의 제곱을 분산과 직접 비교하여 열 쌍을 확인한다.",
        error: "순서만 바꾼 쌍을 다시 세거나 이웃한 수만 확인함",
      },
    ],
  };
}

// Each pair admits a counterexample when either the range or median
// constraint is removed. The tests search for these witnesses separately.
const conditions = [
  [34, 17],
  [50, 19],
  [58, 22],
  [58, 23],
  [78, 24],
  [100, 28],
  [106, 29],
  [106, 31],
  [118, 29],
  [118, 31],
  [126, 33],
  [142, 32],
  [150, 34],
  [178, 37],
  [274, 47],
  [310, 47],
  [310, 52],
  [196, 42],
  [324, 54],
  [162, 39],
] as const;

export const spreadFamily: ReasoningFamily = {
  id: "reasoning-m3-spread",
  grade: "중3",
  section: "대푯값과 산포도",
  title: "다섯 자료에서 조건에 맞는 쌍 찾기",
  difficulty: "심화상",
  insight:
    "원자료가 유일하지 않은 상황에서 평행이동과 부호 반전을 이용해 모든 편차 후보를 복원하고, 가능한 결론을 서로 비교해야 한다.",
  cases: conditions.map(([v, r]) => spreadCase(v, r)),
  solve: solveSpread,
};
