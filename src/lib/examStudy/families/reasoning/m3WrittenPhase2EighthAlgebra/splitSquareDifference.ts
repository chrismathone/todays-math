import { mark, read, requireCondition, written } from "../foundations/shared";
import { proof, range, response } from "../lessons/shared";

type Pair = readonly [number, number];
const quadratic = (sum: number, product: number) => `x^2+${sum}x+${product}`;
const factors = ([u, v]: Pair) => `(x+${u})(x+${v})`;
const bracket = (factor: Pair | undefined, sum: number, product: number) =>
  factor ? factors(factor) : `(${quadratic(sum, product)})`;
const answerFor = (first: string, second: string) =>
  `인수분해한 식은 $${first}${second}$이다.`;

function positivePairs(n: number) {
  return range(1, Math.floor(Math.sqrt(n)))
    .filter((a) => n % a === 0)
    .map((a) => [a, n / a] as const);
}

function make(m: number, n: number, s: number, t: number) {
  const a = (m + s) / 2;
  const b = (s - m) / 2;
  const c = (n + t) / 2;
  const d = (t - n) / 2;
  const left = positivePairs(n).find(([u, v]) => u + v === m);
  const right = positivePairs(t).find(([u, v]) => u + v === s);
  requireCondition(left !== undefined);
  const answer = answerFor(factors(left), bracket(right, s, t));
  const pairs = positivePairs(t);
  const list = (values: readonly number[]) =>
    values.map((value) => `$${value}$`).join(", ");
  return {
    parameters: { a, b, c, d },
    branch: right ? "두 이차식 모두 분해" : "한 이차식만 분해",
    content: `다항식 $(x^2+${a}x+${c})^2-(${b}x+${d})^2$를 정수 계수인 인수들로 끝까지 인수분해하시오. 이차인수가 남으면 정수 계수인 두 일차식으로 더 인수분해할 수 없는 이유를 설명하시오.`,
    ...response(
      answer,
      "먼저 차수가 낮은 인수로 나눈 뒤 각 인수를 다시 살핀다.",
      mark(
        `두 제곱의 차이므로 제곱하는 두 식의 차와 합을 각각 구해 곱한다. 차는 $${quadratic(m, n)}$이고 합은 $${quadratic(s, t)}$이다. 주어진 식은 $(${quadratic(m, n)})(${quadratic(s, t)})$이다.`,
        "제곱하는 두 식의 합이나 차 중 하나를 정확히 구했다.",
        "두 제곱의 차 공식에 각 식을 통째로 넣은 뒤 괄호 안을 정리해도 된다.",
        "두 제곱의 차를 차의 제곱으로 바꾸었다.",
      ),
      "각 이차식에서 일차항의 계수와 상수항은 인수에 들어갈 두 상수의 합과 곱으로 정해진다.",
      mark(
        String.raw`최고차항의 계수가 $1$인 이차식을 정수 계수인 두 일차식으로 분해하면 두 일차식의 최고차항 계수를 모두 $1$로 둘 수 있다. 두 계수는 곱이 $1$이므로, 모두 $-1$이면 두 인수의 부호를 함께 바꾼다. 차로 얻은 이차식에서는 $${left[0]}+${left[1]}=${m}$, $${left[0]}\times ${left[1]}=${n}$이므로 $${factors(left)}$로 인수분해된다.`,
        "첫째 이차식에 맞는 두 정수의 곱이나 합을 확인했다.",
        "찾은 두 일차식을 직접 전개하여 첫째 이차식과 같음을 확인해도 된다.",
        "상수항의 곱만 맞는 두 수를 인수의 상수항으로 골랐다.",
      ),
      mark(
        right
          ? String.raw`합으로 얻은 이차식에서는 $${right[0]}+${right[1]}=${s}$, $${right[0]}\times ${right[1]}=${t}$이다. 따라서 $${factors(right)}$로 인수분해되고, 얻은 인수들이 모두 일차식이므로 인수분해가 끝난다.`
          : `합으로 얻은 이차식에서 두 일차인수의 상수항의 곱은 $${t}$, 합은 $${s}$이어야 한다. 곱과 합이 모두 양수이므로 두 상수는 모두 양수이다. 곱이 $${t}$인 양의 약수 쌍은 ${pairs.map(([u, v]) => `$(${u},${v})$`).join(", ")}이고, 이 쌍들의 합은 차례로 ${list(pairs.map(([u, v]) => u + v))}이다. 합이 $${s}$인 쌍이 없으므로 이 이차식은 정수 계수인 두 일차식의 곱으로 더 나타낼 수 없다.`,
        "둘째 이차식에서 두 정수의 합과 곱에 해당하는 조건을 바르게 세웠다.",
        "$(x+u)(x+v)$를 전개한 뒤 두 계수를 대조하며 둘째 이차식의 모든 약수 쌍을 검사해도 된다.",
        "첫째 이차식이 인수분해되므로 둘째 이차식도 반드시 인수분해된다고 보았다.",
      ),
    ),
  };
}

export const splitSquareDifference = written({
  id: "reasoning-m3-medium-factoring-split-square-difference",
  grade: "중3",
  section: "인수분해",
  difficulty: "심화중",
  directSelectionOnly: true,
  prerequisites: ["m3-02-01-c5", "e5-1-2-1-c1"],
  title: "두 제곱의 차로 나눈 뒤 각 이차인수의 분해 가능성 판정하기",
  insight:
    "제곱하는 두 식의 합과 차가 첫 인수이다. 각 이차인수의 합과 곱 조건을 따로 검사해 더 분해되는 부분과 남는 부분을 정한다.",
  cases: [
    [5, 6, 9, 20],
    [7, 12, 11, 30],
    [6, 8, 12, 36],
    [8, 15, 12, 35],
  ].flatMap(([m, n, s, t], i) => [
    make(m, n, s, t),
    make(m, n, s, t + (i === 3 ? 4 : 2)),
  ]),
  inspect(content) {
    const [a, c, b, d] = read(
      content,
      /^다항식 \$\(x\^2\+(\d+)x\+(\d+)\)\^2-\((\d+)x\+(\d+)\)\^2\$(?:를|을) 정수 계수인 인수들로 끝까지 인수분해하시오\. 이차인수가 남으면 정수 계수인 두 일차식으로 더 인수분해할 수 없는 이유를 설명하시오\.$/,
    ).map(Number);
    requireCondition(a > b && c > d && c + d <= 60);
    const findPair = (linear: number, constant: number) =>
      range(1, Math.floor(linear / 2))
        .map((u) => [u, linear - u] as const)
        .find(([u, v]) => u * v === constant);
    const left = findPair(a - b, c - d);
    const right = findPair(a + b, c + d);
    requireCondition(left !== undefined);
    return proof(
      answerFor(factors(left), bracket(right, a + b, c + d)),
      [`$${quadratic(a - b, c - d)}$`, `$${quadratic(a + b, c + d)}$`],
      [`$${factors(left)}$`],
      right
        ? [`$${factors(right)}$`]
        : ["두 상수는 모두 양수이다", `합이 $${a + b}$인 쌍이 없으므로`],
    );
  },
});
