import { mark, read, requireCondition, written } from "../foundations/shared";
import { proof, range, response } from "../lessons/shared";

function list(values: readonly number[]) {
  return `$${values.join(", ")}$`;
}

function answerFor(values: readonly number[]) {
  return `가능한 $k$는 ${list(values)}이다.`;
}

function make(b: number, twoFirst: boolean) {
  const smallDenom = twoFirst ? 2 : 3;
  const largeDenom = twoFirst ? 3 : 2;
  const first = twoFirst ? 1 : b + 1;
  const last = twoFirst ? b - 1 : 2 * b - 1;
  const numerators = range(first, last).filter((n) => n % 12 === 6);
  const differences = numerators.map((n) => Math.abs(n - b));
  const valid = differences
    .map((s) => (b ** 2 - s ** 2) / 24)
    .sort((a, b) => a - b);
  const answer = answerFor(valid);
  return {
    parameters: { b, smallDenom, largeDenom },
    branch: twoFirst ? "작은 근의 분모가 2" : "큰 근의 분모가 2",
    content: `양의 정수 $k$에 대하여 이차방정식 $6x^2-${b}x+k=0$의 두 근은 서로 다른 양의 유리수이다. 기약분수로 나타내면 작은 근의 분모는 $${smallDenom}$, 큰 근의 분모는 $${largeDenom}$이다. 근의 공식을 이용하여 가능한 $k$를 모두 구하고 그 이유를 설명하시오.`,
    ...response(
      answer,
      "근의 공식에서 공통으로 나오는 분모를 이용하여 약분되기 전의 분자가 가질 수 있는 값을 찾는다.",
      mark(
        `근의 공식으로 두 근은 $\\dfrac{${b}\\pm s}{12}$이고 $s=\\sqrt{${b ** 2}-24k}$이다. 두 근이 서로 다르고 작은 근도 양수이므로 $0<s<${b}$이다. 근이 유리수이므로 $s$도 유리수이다. 정수의 제곱근이 유리수일 때, 이를 기약분수로 썼다면 제곱한 분수도 기약분수이다. 그 제곱이 정수이므로 분모가 $1$이고 $s$는 정수이다.`,
        "근의 공식으로 두 근을 적었으나 $s$가 정수임을 설명하거나 양수 범위를 정하지 못했다.",
        "두 근의 차에 $6$을 곱하면 $s$가 되므로 $s$가 유리수임을 보여도 된다.",
        "어떤 정수의 제곱근도 항상 정수라고 판단했다.",
      ),
      mark(
        `분모가 $2$로 약분되려면 원래 분모 $12$와 분자의 최대공약수가 $6$이어야 한다. 따라서 분자는 $6$의 홀수 배이다. 이 분자를 $N$이라 하면 분모가 $2$인 근은 ${twoFirst ? "작은 근" : "큰 근"}이므로 $N=${b}${twoFirst ? "-" : "+"}s$이다. $0<s<${b}$를 적용하면 $${twoFirst ? 0 : b}<N<${twoFirst ? b : 2 * b}$이고, 맞는 분자는 ${list(numerators)}이다. 다른 분자는 $${2 * b}-N$이다. $${b}$는 홀수이고 $3$의 배수가 아니므로 $${2 * b}$는 $4$로 나누면 나머지가 $2$이고 $3$으로 나누어떨어지지 않는다. $N$도 $4$로 나누면 나머지가 $2$인 $3$의 배수이다. 따라서 다른 분자는 $4$의 배수이면서 $3$의 배수가 아니어서 약분하면 분모가 $3$이다.`,
        "분모가 $2$가 되는 분자의 조건을 찾았으나 작은 근과 큰 근의 위치나 다른 분모를 확인하지 못했다.",
        "범위 안에서 분모가 $2$인 분수를 직접 나열하고 그 분자의 짝을 구해 각각 약분해도 된다.",
        "분자가 $6$의 배수이면 약분한 분모가 항상 $2$라고 판단해 $12$의 배수도 포함했다.",
      ),
      mark(
        `나열한 $N$으로부터 $s$는 각각 ${list(differences)}이다. $k=\\dfrac{${b ** 2}-s^2}{24}$에 대입해 작은 수부터 쓰면 ${list(valid)}이다. 이 값들은 모두 양의 정수이다. 각 값에서 $0<s<${b}$이고 두 분자의 약분 조건이 확인되었으므로 모두 가능하다. 어떤 답도 앞에서 나열한 $N$ 가운데 하나에서 나와야 하므로 빠진 값은 없다.`,
        "나열한 분자에서 $s$를 되찾았으나 $k$를 모두 계산하지 못했거나 원래 조건을 확인하지 않았다.",
        `각 $N$을 짝이 되는 $${2 * b}-N$과 곱해 $24$로 나누어도 같은 $k$가 나온다.`,
        "근호 밖의 분자나 $s$를 문제에서 찾는 계수 $k$로 적었다.",
      ),
      answer,
    ),
  };
}

function gcd(a: number, b: number): number {
  return b === 0 ? a : gcd(b, a % b);
}

export const rootDenominatorOrder = written({
  id: "reasoning-m3-high-quadratic-root-denominator-order",
  grade: "중3",
  section: "이차방정식의 근의 공식과 응용",
  difficulty: "심화상",
  directSelectionOnly: true,
  prerequisites: ["e5-1-4-2-c3", "m3-01-02-c1"],
  title: "약분한 두 근의 분모 순서로 상수항 복원하기",
  insight:
    "작은 근과 큰 근에 배정된 기약분수 분모를 공식의 원래 분자에 대한 약수 조건으로 바꾼다. 두 분자의 합이 일정하므로 한 분자를 정하면 다른 쪽의 약분까지 판정할 수 있다.",
  cases: [
    make(19, true),
    make(23, false),
    make(25, true),
    make(29, false),
    make(31, true),
    make(35, false),
    make(37, true),
    make(41, false),
  ],
  inspect(content) {
    const [b, smallDenom, largeDenom] = read(
      content,
      /^양의 정수 \$k\$에 대하여 이차방정식 \$6x\^2-(\d+)x\+k=0\$의 두 근은 서로 다른 양의 유리수이다\. 기약분수로 나타내면 작은 근의 분모는 \$(\d+)\$, 큰 근의 분모는 \$(\d+)\$이다\. 근의 공식을 이용하여 가능한 \$k\$를 모두 구하고 그 이유를 설명하시오\.$/,
    ).map(Number);
    requireCondition(b > 0 && b <= 100 && gcd(b, 6) === 1);
    requireCondition(
      (smallDenom === 2 && largeDenom === 3) ||
        (smallDenom === 3 && largeDenom === 2),
    );
    // Positive discriminant bounds k, independent of the numerator search.
    const valid = range(1, Math.floor((b * b - 1) / 24)).flatMap((k) => {
      const s = Math.sqrt(b * b - 24 * k);
      if (
        !Number.isInteger(s) ||
        12 / gcd(12, b - s) !== smallDenom ||
        12 / gcd(12, b + s) !== largeDenom
      )
        return [];
      return [{ k, numerator: smallDenom === 2 ? b - s : b + s }];
    });
    requireCondition(valid.length > 0);
    return proof(
      answerFor(valid.map(({ k }) => k)),
      [`$s=\\sqrt{${b ** 2}-24k}$`, `$0<s<${b}$`],
      list(valid.map(({ numerator }) => numerator).sort((a, b) => a - b)),
      list(valid.map(({ k }) => k)),
    );
  },
});
