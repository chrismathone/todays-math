import { written } from "../foundations/shared";
import { reasoningJosa } from "../reasoningJosa";
import type { ReasoningCase } from "../types";
import {
  list,
  mark,
  prompt,
  proof,
  requireCondition,
  response,
  tex,
} from "./shared";

// 중1 소수와 거듭제곱 · 심화상. Parity removes 2, remainders on division by
// 3 remove a whole class of primes, and the surviving class is checked to the bound.
const question = prompt(
  tex`$@$ 이하의 소수 $p$ 가운데 세 수 $p$, $p+@$, $p+@$가 모두 소수가 되는 $p$를 모두 구하시오. 단, $p$를 $3$으로 나눈 나머지에 따라 경우를 나누어 제외되는 소수와 남는 소수를 모두 밝히고 답의 근거를 쓰시오.`,
);

function isPrime(n: number) {
  if (n < 2) return false;
  for (let d = 2; d * d <= n; d++) if (n % d === 0) return false;
  return true;
}
function smallestFactor(n: number) {
  for (let d = 2; d * d <= n; d++) if (n % d === 0) return d;
  return n;
}
const primesUpTo = (limit: number) =>
  Array.from({ length: limit }, (_, i) => i + 1).filter(isPrime);
const factorText = (n: number) => {
  const d = smallestFactor(n);
  return tex`$${n}=${d}\times ${n / d}$`;
};

function explain(limit: number, a: number, b: number) {
  requireCondition(a % 2 === 0 && b % 2 === 0 && a < b && limit <= 60);
  // Residue r of p on division by 3 kills the class if r+a or r+b is a
  // multiple of 3 (then that number is a multiple of 3 greater than 3).
  const killer = (r: number) => [a, b].find((s) => (r + s) % 3 === 0);
  const [one, two] = [1, 2].map(killer);
  requireCondition((one === undefined) !== (two === undefined));
  const alive = one === undefined ? 1 : 2;
  const dead = alive === 1 ? 2 : 1;
  const deadShift = (alive === 1 ? two : one)!;
  const three = isPrime(3 + a) && isPrime(3 + b);
  const survivors = primesUpTo(limit).filter((p) => p > 3 && p % 3 === alive);
  const answers = [
    ...(three ? [3] : []),
    ...survivors.filter((p) => isPrime(p + a) && isPrime(p + b)),
  ];
  const failures = survivors.filter((p) => !(isPrime(p + a) && isPrime(p + b)));
  const deadList = primesUpTo(limit).filter((p) => p > 3 && p % 3 === dead);
  const checked = survivors
    .map((p) => {
      const bad = [p + a, p + b].find((n) => !isPrime(n));
      return bad === undefined
        ? tex`$${p}$이면 $${p + a}$, $${p + b}$가 모두 소수이다`
        : tex`$${p}$이면 ${factorText(bad)}이 소수가 아니다`;
    })
    .join(". ");
  const threeLine = three
    ? tex`$p=3$이면 세 수는 $3$, $${3 + a}$, $${3 + b}$이고 모두 소수이므로 $3$은 조건에 맞는다.`
    : tex`$p=3$이면 세 수는 $3$, $${3 + a}$, $${3 + b}$이고 ${factorText([3 + a, 3 + b].find((n) => !isPrime(n))!)}이 소수가 아니므로 $3$은 제외된다.`;
  const answer = list(answers);
  return {
    branch: three ? "셋이 남는 경우" : "셋이 제외되는 경우",
    ...response(
      answer,
      mark(
        tex`$p=2$이면 $p+${a}=${2 + a}$는 $2$보다 큰 짝수이므로 소수가 아니다. 따라서 $p$는 홀수인 소수이고, $p+${a}$와 $p+${b}$도 홀수이다. ${threeLine}`,
        tex`$p=2$와 $p=3$ 가운데 한 경우만 바르게 판단했다.`,
        tex`$p=2$, $3$을 직접 넣어 세 수를 계산하여 판단해도 된다.`,
        tex`$p=2$를 검토하지 않고 모든 소수가 홀수라고 단정한다.`,
      ),
      tex`$3$이 아닌 소수는 $3$의 배수가 아니므로 $3$으로 나눈 나머지가 $1$ 또는 $2$이다. 어떤 수에 $${a}$나 $${b}$를 더하면 $3$으로 나눈 나머지도 그 수만큼 바뀌므로 $p+${a}$, $p+${b}$를 $3$으로 나눈 나머지는 $p$의 나머지로 정해진다.`,
      mark(
        tex`$p$를 $3$으로 나눈 나머지가 $${dead}$이면 $p+${deadShift}$를 $3$으로 나눈 나머지는 $${dead}+${deadShift}=${dead + deadShift}$을 $3$으로 나눈 나머지인 $0$이다. 그러면 $p+${deadShift}$는 $3$보다 큰 $3$의 배수가 되어 소수가 아니므로 ${list(deadList)}는 모두 제외된다. 나머지가 $${alive}$이면 $p+${a}$, $p+${b}$를 $3$으로 나눈 나머지가 $0$이 아니므로 이 방법으로는 제외되지 않는다.`,
        tex`나머지가 $${dead}$인 경우가 제외되는 까닭은 밝혔으나 나머지가 $${alive}$인 경우가 남는다는 판단이 없다.`,
        tex`$${limit}$ 이하의 소수를 나머지별로 나누어 표로 정리하고 제외되는 줄을 지워도 된다.`,
        tex`$p+${a}$, $p+${b}$가 모두 짝수라고 보아 홀수인 $p$를 모두 제외한다.`,
      ),
      mark(
        tex`남은 후보는 $3$으로 나눈 나머지가 $${alive}$인 $${limit}$ 이하의 홀수인 소수 ${list(survivors)}이다. ${checked}.`,
        tex`후보 중 일부를 빠뜨렸거나 소수가 아닌 수를 하나 잘못 판단했다.`,
        tex`$p+${a}$와 $p+${b}$를 먼저 소수 목록에서 찾아 맞는 $p$를 고른 뒤 나머지 조건으로 확인해도 된다.`,
        tex`나머지 조건만으로 후보를 모두 답으로 쓰고 ${list(failures.slice(0, 2))} 같은 경우를 확인하지 않는다.`,
      ),
      tex`따라서 조건에 맞는 $p$는 ${answer}이고, 그 밖의 $${limit}$ 이하의 소수는 위에서 밝힌 까닭으로 모두 제외된다.`,
    ),
  };
}

const editions: readonly (readonly [number, number, number])[] = [
  [50, 2, 6],
  [50, 4, 6],
  [40, 2, 8],
  [40, 4, 10],
];

const cases: ReasoningCase[] = editions.map(([limit, a, b]) => ({
  parameters: { limit, a, b },
  content: question.print([limit, a, b]),
  ...explain(limit, a, b),
}));

export const primeTriples = written({
  id: "reasoning-m1-csr1218-prime-triple-remainder-classes",
  grade: "중1",
  section: "소수와 거듭제곱",
  difficulty: "심화상",
  directSelectionOnly: true,
  prerequisites: ["e3-2-2-3-c1", "e5-1-2-1-c2"],
  title: "3으로 나눈 나머지로 세 수가 모두 소수일 후보 가르기",
  insight:
    "짝수인 소수와 $3$을 따로 판단한 뒤, $3$으로 나눈 나머지가 같은 소수들을 한꺼번에 제외하는 이유를 세우고, 남은 나머지의 소수는 하나씩 확인해야 한다. 나머지 판단만으로 답을 정하면 남은 후보 가운데 합성수가 생기는 경우를 놓치고, 후보를 하나씩 보기만 하면 제외의 이유가 빠진다.",
  cases,
  inspect(content) {
    const [limit, a, b] = question.parse(content);
    requireCondition(limit >= 10 && limit <= 60 && a > 0 && b > a);
    // Independent check: test every prime up to the bound directly.
    const answers = primesUpTo(limit).filter(
      (p) => isPrime(p + a) && isPrime(p + b),
    );
    requireCondition(answers.length > 0);
    const largest = answers[answers.length - 1];
    return proof(
      list(answers),
      [tex`$p+${a}=${2 + a}$`],
      [tex`나머지인 $0$이다`],
      [
        reasoningJosa(
          tex`$${largest}$이면 $${largest + a}$, $${largest + b}$가 모두 소수이다`,
        ),
      ],
    );
  },
});
