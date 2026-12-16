import { mark, read, requireCondition, written } from "../foundations/shared";
import { proof, range, response } from "../lessons/shared";

const noValue = "조건을 만족시키는 자연수 $t$는 없다.";
const conclusion = (t: number, degree: number) =>
  `$t=${t}$이고, 그때 전개식의 차수는 $${degree}$이다.`;

function make(n: number, count: number) {
  const t = (n + 1 - count) / 2;
  const degree = n + 2 * t;
  const integral = Number.isInteger(t);
  return {
    parameters: { n, count },
    branch: integral ? "자연수 간격 있음" : "자연수 간격 없음",
    content: `$P(x)$는 상수항부터 $x^{${n}}$항까지 빠짐없이 들어 있고 각 항의 계수가 $1$인 다항식이다. 자연수 $t$에 대하여 $P(x)(1+x^t+x^{2t})$의 전개식에서 계수가 $3$인 항이 정확히 $${count}$개가 되도록 하는 $t$를 모두 구하시오. 그런 $t$가 있으면 그때 전개식의 차수를 구하고, 없으면 그 이유를 설명하시오.`,
    ...response(
      integral ? conclusion(t, degree) : noValue,
      "거듭제곱의 곱에서는 밑이 같을 때 지수를 더한다.",
      mark(
        `곱을 $P(x)+x^tP(x)+x^{2t}P(x)$로 전개한다. 각 식에서 계수가 $1$인 항의 지수 범위는 차례로 $0$부터 $${n}$, $t$부터 $t+${n}$, $2t$부터 $2t+${n}$이다. 범위 안의 모든 정수 지수에 항이 있다.`,
        "곱을 세 다항식의 합으로 바르게 전개했다.",
        "각 항이 곱해질 때 더하는 지수가 각각 $0$, $t$, $2t$임을 표로 나타내도 된다.",
        "같은 문자의 거듭제곱을 곱할 때 지수끼리 곱했다.",
      ),
      "한 범위에서 특정 지수의 항은 최대 하나씩 나오므로 세 범위에서 계수의 합은 최대 삼이다.",
      mark(
        String.raw`계수가 $3$인 항의 지수는 세 범위에 모두 들어간다. $t>0$이므로 세 시작점 중 가장 큰 수는 $2t$이고 세 끝점 중 가장 작은 수는 $${n}$이다. 따라서 $2t>${n}$이면 그런 항이 없고, $2t\le ${n}$이면 $2t$부터 $${n}$까지의 정수 지수가 모두 해당하여 항이 $${n + 1}-2t$개이다.`,
        "계수 $3$이 되는 이유를 세 항의 겹침으로 설명했다.",
        "둘째 범위는 첫째와 셋째 범위가 겹치는 곳을 모두 포함하므로 양끝 범위만 비교해도 된다.",
        "두 범위에만 들어 있는 지수도 계수 $3$이라고 셌다.",
      ),
      mark(
        `요구한 항의 개수는 양수이므로 $${n + 1}-2t=${count}$에서 $2t=${2 * t}$이다. ${
          integral
            ? String.raw`따라서 자연수 $t=${t}$가 유일하고, $2t\le ${n}$도 만족한다. 가장 높은 항은 $x^{${n}}\cdot x^{${2 * t}}=x^{${degree}}$로, 다른 항에 의해 없어지지 않으므로 전개식의 차수는 $${degree}$이다.`
            : `자연수의 두 배는 짝수이지만 $${2 * t}$은 홀수이다. 따라서 조건을 만족시키는 자연수 $t$는 없다.`
        }`,
        "항의 개수 조건으로 방정식을 세웠다.",
        "계수가 $3$인 마지막 항부터 거꾸로 세어 첫 지수를 얻고, 그 값이 $2t$인지 확인해도 된다.",
        "두 끝 지수의 차만 세어 항의 개수를 하나 적게 구했다.",
      ),
    ),
  };
}

export const degreeOverlap = written({
  id: "reasoning-m3-medium-product-degree-overlap",
  grade: "중3",
  section: "다항식의 곱셈",
  difficulty: "심화중",
  directSelectionOnly: true,
  prerequisites: ["m2-01-05-c4", "m1-03-02-c7"],
  title: "세 곱에서 같은 차수의 항이 모이는 횟수 세기",
  insight:
    "곱셈에서 지수를 더해 세 지수 범위를 얻는다. 세 범위에 공통으로 속하는 지수의 개수로 간격이 가능한지와 전개식의 차수를 판단한다.",
  cases: [
    [6, 3],
    [7, 4],
    [8, 3],
    [9, 2],
  ].flatMap(([n, count]) => [make(n, count), make(n, count + 1)]),
  inspect(content) {
    const [n, count] = read(
      content,
      /^\$P\(x\)\$는 상수항부터 \$x\^\{(\d+)\}\$항까지 빠짐없이 들어 있고 각 항의 계수가 \$1\$인 다항식이다\. 자연수 \$t\$에 대하여 \$P\(x\)\(1\+x\^t\+x\^\{2t\}\)\$의 전개식에서 계수가 \$3\$인 항이 정확히 \$(\d+)\$개가 되도록 하는 \$t\$(?:를|을) 모두 구하시오\. 그런 \$t\$가 있으면 그때 전개식의 차수를 구하고, 없으면 그 이유를 설명하시오\.$/,
    ).map(Number);
    requireCondition(n >= 2 && n <= 20 && count >= 1 && count <= n - 1);
    const candidates = range(1, n).flatMap((t) => {
      const coefficients = Array<number>(n + 2 * t + 1).fill(0);
      for (const k of range(0, n)) {
        coefficients[k]++;
        coefficients[k + t]++;
        coefficients[k + 2 * t]++;
      }
      return coefficients.filter((c) => c === 3).length === count
        ? [{ t, degree: coefficients.length - 1 }]
        : [];
    });
    requireCondition(candidates.length <= 1);
    const hit = candidates[0];
    return proof(
      hit ? conclusion(hit.t, hit.degree) : noValue,
      ["$P(x)+x^tP(x)+x^{2t}"],
      [String.raw`$2t\le ${n}$`, `$${n + 1}-2t$`],
      hit ? [`$t=${hit.t}$`, `=x^{${hit.degree}}$`] : ["홀수이다"],
    );
  },
});
