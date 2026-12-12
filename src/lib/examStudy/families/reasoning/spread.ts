import type { ReasoningCase, ReasoningFamily } from "./types";
import { mathJosa } from "@/lib/elementary/format";

// Independent search in the printed domain. Translation to minimum 0 gives
// exactly three interior integers. No deviation factorization is used here.
function solveSpread(
  content: string,
  figure?: Record<string, unknown>,
): string {
  if (figure !== undefined) throw Error("산포도 문제에 별도 그림이 없습니다.");
  const match =
    /^서로 다른 다섯 자연수의 평균은 중앙값과 같고 분산은 \$(\d{1,3})\$이다\. 가장 큰 수와 가장 작은 수의 차는 \$(\d{1,2})\$이다\. 이 중 두 수를 골랐을 때 두 수의 차의 절댓값이 다섯 수의 표준편차보다 작은 쌍을 센다\. 순서를 구별하지 않을 때, 쌍의 개수로 가능한 값을 모두 구하고 다른 값은 나올 수 없는 이유를 설명하시오\.$/.exec(
      content,
    );
  if (!match || match[0] !== content) throw new Error("산포도 발문 누락");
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
  const tested: string[] = [];
  const configurations: string[][] = [];
  const counts = new Set<number>();
  const threshold = Math.ceil(Math.sqrt(variance)) - 1;
  for (let t = range % 2; t <= limit; t += 2) {
    trials.push(t);
    const remainder = balance - 2 * t * t;
    const s = Math.sqrt(remainder),
      floor = Math.floor(s);
    const line = `$t=${t}$이면 $s^2=${balance}-2\\times ${t}^2=${remainder}$이다.`;
    if (!Number.isInteger(s)) {
      tested.push(
        `${line} $${floor}^2<${remainder}<${floor + 1}^2$이므로 정수 $s$가 없다.`,
      );
      continue;
    }
    if (s < t + 2 || s >= range - 2 * t) {
      tested.push(
        `${line} $s=${s}$은 $${t + 2}\\le s<${range - 2 * t}$를 만족하지 않는다.`,
      );
      continue;
    }
    if ((s + t) % 2) {
      tested.push(`${line} $s=${s}$과 $t=${t}$의 홀짝이 달라 제외한다.`);
      continue;
    }
    tested.push(
      `${line} $s=${s}$이고 $${t + 2}\\le ${s}<${range - 2 * t}$이므로 가능하다.`,
    );
    const data = [
      -(range + t) / 2,
      -(s - t) / 2,
      0,
      (s + t) / 2,
      (range - t) / 2,
    ];
    const [left, inner, , c, d] = data;
    const shift = 1 - left;
    const differences = data
      .slice(0, 4)
      .map((x, i) => data.slice(i + 1).map((y) => y - x));
    const byLeft = differences.map(
      (ds, i) => `$${data[i]}$에서 $${ds.join(",")}$`,
    );
    const pairs = data.flatMap((x, i) =>
      data
        .slice(i + 1)
        .filter((y) => y - x <= threshold)
        .map((y) => `$(${x},${y})$`),
    );
    counts.add(pairs.length);
    configurations.push([
      `$(t,s)=(${t},${s})$을 대입하면 $a=(${range}+${t})\\div 2=${-left}$, $d=(${range}-${t})\\div 2=${d}$, $b=(${s}-${t})\\div 2=${-inner}$, $c=(${s}+${t})\\div 2=${c}$이다. 따라서 편차는 $${data.join(",")}$이다.`,
      `각 편차에서 오른쪽에 있는 수까지의 거리를 순서대로 구하면 ${byLeft.join(", ")}이다. 이와 같이 작은 쪽을 먼저 고르면 $4+3+2+1=10$쌍을 빠짐없이 한 번씩 조사할 수 있다. 거리가 $${threshold}$ 이하인 쌍은 ${pairs.join(", ")}이므로 $${pairs.length}$쌍이다.`,
      `이 편차들에 $${shift}$을 더하면 다섯 자연수가 차례로 $${data.map((x) => x + shift).join(",")}$이다. 같은 수를 더했으므로 이들은 여전히 서로 다르다. 편차의 합이 $0$이므로 평균은 중앙값인 $${shift}$이고, 양 끝의 차는 $${1 + range}-1=${range}$이다. 편차의 제곱합도 $${data.map((x) => x * x).join("+")}=${5 * variance}$이므로 분산은 $${5 * variance}\\div 5=${variance}$이다.`,
    ]);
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
  const thirdBound = Math.floor((range - 3) / 3),
    squareBound = Math.floor(Math.sqrt(balance / 2));
  return {
    parameters: { variance, range },
    branch,
    content: `서로 다른 다섯 자연수의 평균은 중앙값과 같고 분산은 $${variance}$이다. 가장 큰 수와 가장 작은 수의 차는 $${range}$이다. 이 중 두 수를 골랐을 때 두 수의 차의 절댓값이 다섯 수의 표준편차보다 작은 쌍을 센다. 순서를 구별하지 않을 때, 쌍의 개수로 가능한 값을 모두 구하고 다른 값은 나올 수 없는 이유를 설명하시오.`,
    answer,
    steps: [
      "다섯 수를 작은 것부터 차례로 놓으면 세 번째 수가 중앙값이다. 평균이 이 수와 같으므로 평균도 정수이다. 각 수에서 평균을 빼면 앞의 두 수는 음수, 가운데 수는 $0$, 뒤의 두 수는 양수가 된다.",
      "편차를 차례로 $-a,-b,0,c,d$로 나타내면 $a>b\\ge 1$, $d>c\\ge 1$이다. 편차끼리의 차는 원래 두 수의 차와 같으므로 편차만으로도 쌍의 개수를 셀 수 있다.",
      "편차의 부호를 모두 바꾸고 순서를 뒤집으면 $-d,-c,0,b,a$가 된다. 편차의 합은 여전히 $0$이고 제곱합, 양 끝의 차와 두 수 사이의 거리는 바뀌지 않는다. 따라서 양 끝 중 왼쪽이 평균에서 더 멀거나 같은 $a\\ge d$인 경우만 조사해도 된다.",
      `양 끝의 차에서 $a+d=${range}$이다. 편차의 합은 $-a-b+c+d=0$이므로 $a-d=c-b$이다. 이 두 차의 공통값을 $t$, 안쪽 두 편차 사이의 거리를 $s=b+c$로 놓으면 $t\\ge 0$이다.`,
      `$a+d=${range}$와 $a-d=t$를 더하거나 빼면 $2a=${range}+t$, $2d=${range}-t$이다. 같은 방법으로 $b+c=s$, $c-b=t$에서 $2b=s-t$, $2c=s+t$를 얻는다.`,
      `분산은 편차의 제곱의 평균이므로 $a^2+b^2+c^2+d^2=5\\times ${variance}=${5 * variance}$이다. 각 편차를 따로 구하기 전에 이미 아는 합과 차를 이용해 이 식을 정리할 수 있다.`,
      `$(a+d)^2$과 $(a-d)^2$을 더하면 $2ad$와 $-2ad$가 없어져 $2(a^2+d^2)=${range}^2+t^2$이다. 마찬가지로 $2(b^2+c^2)=s^2+t^2$이다. 두 식을 더하면 $${range * range}+s^2+2t^2=${10 * variance}$이므로 $s^2=${balance}-2t^2$이다.`,
      `$2b=s-t\\ge 2$에서 $s\\ge t+2$이다. 또 $2d>2c$에서 $${range}-t>s+t$이므로 $s<${range}-2t$이다. 따라서 $t+2<${range}-2t$이고 정수 $t$는 $3t\\le ${range - 3}$을 만족한다.`,
      `$s^2\\ge 0$이므로 $2t^2\\le ${balance}$이기도 하다. 첫 번째 조건에서 $3\\times ${thirdBound}\\le ${range - 3}<3\\times ${thirdBound + 1}$이므로 $t\\le ${thirdBound}$이다. 두 번째 조건에서 $2\\times ${squareBound}^2\\le ${balance}<2\\times ${squareBound + 1}^2$이므로 $t\\le ${squareBound}$이다. 두 범위를 겹치면 $0\\le t\\le ${limit}$이다. $${range}-t=2d$와 $s-t=2b$가 모두 짝수이므로 $s,t$는 모두 ${range % 2 ? "홀수" : "짝수"}이다. 따라서 조사할 $t$는 ${trials.map((n) => `$${n}$`).join(", ")}이다. $s=b+c$는 양수이므로 양의 제곱근만 확인한다. 또 $a\\ge d>c\\ge b$이므로 $d>c$가 성립하면 $a>b$도 성립한다.`,
      ...tested,
      `표준편차는 $\\sqrt{${variance}}$이다. $${threshold}^2<${variance}${(threshold + 1) ** 2 === variance ? "=" : "<"}${threshold + 1}^2$이고 두 수의 차의 절댓값은 정수이므로, 표준편차보다 작으려면 그 거리가 $${threshold}$ 이하여야 한다.${(threshold + 1) ** 2 === variance ? ` 거리가 $${threshold + 1}$인 쌍은 표준편차와 같으므로 세지 않는다.` : ""}`,
      ...configurations.flat(),
      `가능한 편차를 모두 조사했고 각 경우에 알맞은 자연수도 확인했다. 원래 수를 모두 같은 만큼 옮기거나 편차의 부호를 모두 바꾸어도 새로운 개수는 나오지 않는다. 따라서 구하는 값은 ${answer.replace(/\d+/g, (n) => `$${n}$`)}이다.`,
    ].map(mathJosa),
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
