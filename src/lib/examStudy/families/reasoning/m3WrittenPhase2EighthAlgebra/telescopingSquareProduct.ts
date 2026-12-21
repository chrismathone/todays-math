import { mark, read, requireCondition, written } from "../foundations/shared";
import { proof, response } from "../lessons/shared";

const tex = String.raw;
const conclusion = (n: number) =>
  `조건을 만족시키는 $n$의 최솟값은 $${n}$이다.`;

const nTerm = (coefficient: number) =>
  coefficient === 1 ? "n" : `${coefficient}n`;

function make(start: number, p: number, q: number) {
  const gain = start * p - q * (start - 1);
  const base = q * (start - 1);
  const n = Math.ceil(base / gain);
  requireCondition(n > start);
  return {
    parameters: { start, p, q },
    branch: n * gain === base ? "경계에서 같음" : "경계 사이에서 처음 만족",
    content: tex`자연수 $n\ge ${start}$에 대하여 $k$에 $${start}$부터 $n$까지의 자연수를 차례로 넣어 얻은 $1-\frac{1}{k^2}$의 값을 모두 곱한 수를 $T$라 한다. $T$의 값이 $\frac{${p}}{${q}}$ 이하가 되는 $n$의 최솟값을 구하시오. 곱해지는 각 식을 인수분해하여 중간 인수가 약분되는 까닭을 설명하시오.`,
    ...response(
      conclusion(n),
      "제곱의 차를 이용해 곱에 들어 있는 분수를 각각 두 분수의 곱으로 바꾼다.",
      mark(
        tex`$1-\frac{1}{k^2}$에서 분자를 제곱의 차로 인수분해하면 $\frac{k^2-1}{k^2}=\frac{k-1}{k}\cdot\frac{k+1}{k}$이다. 곱셈 순서를 바꾸어 $\frac{k-1}{k}$끼리, $\frac{k+1}{k}$끼리 각각 곱한다.`,
        "분자를 $(k-1)(k+1)$로 바르게 인수분해했다.",
        tex`두 식 $1-\frac{1}{k}$, $1+\frac{1}{k}$의 곱으로 먼저 바꾸어도 된다.`,
        "제곱의 차를 $(k-1)^2$로 바꾸었다.",
      ),
      "같은 수가 두 곱에서 나타나는 위치가 다르므로 각 곱의 양 끝을 따로 확인한다.",
      mark(
        tex`첫째 곱에서는 $\frac{k-1}{k}$의 분모와 바로 다음 분수 $\frac{k}{k+1}$의 분자가 같아 약분된다. 처음 분자와 마지막 분모로 쓴 결과는 $\frac{${start - 1}}{n}$이다. 둘째 곱에서는 $\frac{k+1}{k}$의 분자와 바로 다음 분수 $\frac{k+2}{k+1}$의 분모가 약분된다. 마지막 분자와 처음 분모로 쓴 결과는 $\frac{n+1}{${start}}$이다. $n=${start}$이면 각 곱에 분수가 하나뿐이므로 같은 결과가 성립한다. 따라서 $T=\frac{${start - 1}(n+1)}{${start}n}$이다.`,
        "두 곱 중 한쪽에서 같은 수가 약분되는 과정을 바르게 밝혔다.",
        "인수분해한 분자와 분모에 각 자연수가 몇 번 나타나는지 세어 약분해도 된다.",
        "중간 인수와 함께 처음과 마지막에 남아야 할 인수까지 약분했다.",
      ),
      mark(
        tex`양수 $${start * q}n$을 양변에 곱하면 $${base}(n+1)\le ${start * p}n$이다. 따라서 $${nTerm(gain)}\ge ${base}$이다. $n=${n - 1}$에서는 $${gain * (n - 1)}<${base}$이고 $n=${n}$에서는 $${gain * n}\ge ${base}$이다. $${gain}$이 양수이므로 더 작은 허용 자연수는 모두 조건에 맞지 않는다.`,
        "분모를 없애고 $n$의 일차부등식을 올바르게 세웠다.",
        tex`$T=\frac{${start - 1}}{${start}}(1+\frac{1}{n})$가 감소함을 보여 두 이웃 후보를 비교해도 된다.`,
        "곱의 값이 처음 기준과 같아진 경우를 제외했다.",
      ),
    ),
  };
}

const noneEnd =
  "곱이 주어진 기준보다 계속 작아질 수 있는지 판정하고, 가능한 자연수 범위를 설명하시오.";
const nonePrompt = (start: number, p: number, q: number) =>
  tex`자연수 $n\ge ${start}$에 대하여 $k$에 $${start}$부터 $n$까지의 자연수를 차례로 넣어 얻은 $1-\frac{1}{k^2}$의 값을 모두 곱한 수를 $T$라 한다. 기준은 $\frac{${p}}{${q}}$이다. ${noneEnd}`;
const noneAnswer = "기준보다 작은 값을 만드는 자연수는 없다.";

function makeNone(start: number, p: number, q: number) {
  const old = make(start, 2 * start - 1, 2 * start);
  const compare = tex`정리한 식은 $T=\frac{${start - 1}}{${start}}\left(1+\frac{1}{n}\right)$이다. 유한한 자연수 $n$에 대해 $\frac{1}{n}>0$이므로 곱은 항상 $\frac{${start - 1}}{${start}}$보다 크다. 기준 $\frac{${p}}{${q}}$는 이 값 이하이므로 기준보다 작아질 수 없다.`;
  return {
    ...old,
    parameters: { start, p, q, compareLowerBound: true },
    branch: "양 끝만 남긴 곱에서 자연수로 닿을 수 없는 하한 판단",
    content: nonePrompt(start, p, q),
    ...response(
      noneAnswer,
      old.steps[0],
      old.methods[0],
      old.methods[1],
      mark(
        compare,
        "곱을 양의 수를 더한 꼴로 고치거나 기준이 하한보다 높지 않음을 설명했다.",
        "양수인 분모를 곱했을 때 양의 상수가 영 이하가 되어야 하는 모순으로 설명했다.",
        "매번 감소하므로 아무리 작은 양수 기준도 정수에서 반드시 지난다고 보았다.",
      ),
      noneAnswer,
    ),
  };
}

export const telescopingSquareProduct = written({
  id: "reasoning-m3-medium-factor-use-telescoping-square-product",
  grade: "중3",
  section: "인수분해의 응용",
  difficulty: "심화중",
  directSelectionOnly: true,
  prerequisites: ["m3-02-02-c6", "m2-02-01-c8"],
  title: "제곱의 차를 약분하고 곱이 기준 이하가 되는 처음 지점 찾기",
  insight:
    "각 인수를 제곱의 차로 분해하면 이웃한 분자와 분모가 지워진다. 양 끝에 남는 인수로 곱을 나타내어 처음 기준을 만족하는 자연수를 구한다.",
  cases: [
    ...[
      [3, 3, 4],
      [3, 9, 13],
      [4, 5, 6],
      [4, 4, 5],
      [5, 8, 9],
      [5, 7, 8],
      [6, 9, 10],
      [6, 11, 13],
    ].map(([start, p, q]) => make(start, p, q)),
    makeNone(3, 2, 3),
    makeNone(4, 7, 10),
    makeNone(5, 4, 5),
    makeNone(6, 9, 11),
  ],
  inspect(content) {
    if (content.endsWith(noneEnd)) {
      const [start, p, q] = [
        ...content.matchAll(
          /\$n\\ge (\d+)\$|기준은 \$\\frac\{(\d+)\}\{(\d+)\}\$/g,
        ),
      ]
        .flatMap((match) => match.slice(1).filter(Boolean))
        .map(Number);
      requireCondition(
        content === nonePrompt(start, p, q) && start > 1 && q > 0,
      );
      // The cross-multiplied inequality has a nonpositive coefficient
      // of n on the larger side and a strictly positive constant right side.
      requireCondition(start * p - q * (start - 1) <= 0 && q * (start - 1) > 0);
      return proof(
        noneAnswer,
        [tex`=\frac{k-1}{k}\cdot\frac{k+1}{k}$`],
        [tex`$T=\frac{${start - 1}(n+1)}{${start}n}$`],
        [tex`$\frac{${p}}{${q}}$`, tex`$\frac{1}{n}>0$`],
      );
    }
    const [start, repeat, p, q] = read(
      content,
      /^자연수 \$n\\ge (\d+)\$에 대하여 \$k\$에 \$(\d+)\$부터 \$n\$까지의 자연수를 차례로 넣어 얻은 \$1-\\frac\{1\}\{k\^2\}\$의 값을 모두 곱한 수를 \$T\$라 한다\. \$T\$의 값이 \$\\frac\{(\d+)\}\{(\d+)\}\$ 이하가 되는 \$n\$의 최솟값을 구하시오\. 곱해지는 각 식을 인수분해하여 중간 인수가 약분되는 까닭을 설명하시오\.$/,
    ).map(Number);
    requireCondition(
      start === repeat &&
        start >= 2 &&
        start <= 20 &&
        0 < p &&
        p < q &&
        q <= 100,
    );
    let numerator = BigInt(1);
    let denominator = BigInt(1);
    let hit: number | undefined;
    for (let index = start; index <= 120; index++) {
      const k = BigInt(index);
      numerator *= k * k - BigInt(1);
      denominator *= k * k;
      if (numerator * BigInt(q) <= denominator * BigInt(p)) {
        hit = index;
        break;
      }
    }
    requireCondition(hit !== undefined && hit > start);
    const base = q * (start - 1);
    const gain = start * p - base;
    return proof(
      conclusion(hit),
      [tex`=\frac{k-1}{k}\cdot\frac{k+1}{k}$`],
      [tex`$T=\frac{${start - 1}(n+1)}{${start}n}$`],
      [tex`$${nTerm(gain)}\ge ${base}$`, `$n=${hit}$`],
    );
  },
});
