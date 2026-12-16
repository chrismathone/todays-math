import {
  mark,
  only,
  read,
  requireCondition,
  written,
} from "../foundations/shared";
import { response } from "../lessons/shared";

const tex = String.raw;

const answerFor = (n: number, sign: string) => tex`$6^{${n}}${sign}2^{${n}}$`;

function make(n: number) {
  const even = n % 2 === 0;
  const sign = even ? "-" : "+";
  const half = Math.floor(n / 2);
  const divisor = tex`2^{${n + 2}}`;
  const factor = tex`2^{${n}}(3^{${n}}${sign}1)`;
  const remainder = even ? 1 : 3;
  return {
    parameters: { n },
    branch: even
      ? "짝수 지수에서 차가 나누어진다"
      : "홀수 지수에서 합이 나누어진다",
    content: tex`두 자연수 $6^{${n}}+2^{${n}}$와 $6^{${n}}-2^{${n}}$ 중 어느 것이 $${divisor}$의 배수인지 구하시오. 두 큰 수를 직접 계산하지 말고, 공통으로 들어 있는 거듭제곱을 이용하여 두 수를 모두 판정하시오.`,
    ...response(
      answerFor(n, sign),
      "두 수에서 공통인 거듭제곱을 묶으면, 남은 인수에서 배수 조건을 확인할 수 있다.",
      mark(
        tex`$6^{${n}}=(2\times3)^{${n}}=2^{${n}}\times3^{${n}}$이므로 두 수에 공통인 인수는 $2^{${n}}$이다. 두 수를 각각 $2^{${n}}(3^{${n}}+1)$, $2^{${n}}(3^{${n}}-1)$로 묶을 수 있다. $${divisor}=2^{${n}}\times4$이므로 괄호 안이 $4$의 배수인지 따지면 된다.`,
        tex`$6^{${n}}=2^{${n}}\times3^{${n}}$으로 바르게 나타냈다.`,
        "두 수를 공통인 거듭제곱으로 각각 나누어 몫을 비교해도 된다.",
        "덧셈이나 뺄셈에 곱셈의 지수법칙을 바로 적용했다.",
      ),
      "$4$로 나눈 나머지는 곱의 인수 $3$을 짝지으면 쉽게 구할 수 있다.",
      mark(
        tex`$9$는 $4$의 배수보다 $1$ 크다. $4$로 나누어 나머지가 $1$인 수를 $9$배 하면 여전히 나머지가 $1$이므로, $9^{${half}}$의 나머지도 $1$이다. ${even ? tex`$3^{${n}}=9^{${half}}$이므로 나머지는 $1$이다.` : tex`$3^{${n}}=9^{${half}}\times3$이므로 나머지는 $3$이다.`}`,
        "지수의 홀짝에 따라 $3$을 두 개씩 짝지었다.",
        "곱에 $3$을 한 번씩 곱할 때 나머지가 $1$과 $3$으로 번갈아 바뀜을 보여도 된다.",
        "지수가 홀수인데도 모든 인수 $3$을 두 개씩 짝지었다.",
      ),
      mark(
        tex`$3^{${n}}$을 $4$로 나눈 나머지가 $${remainder}$이므로 $3^{${n}}${sign}1$은 $4$의 배수이고, 반대 연산을 한 수는 나머지가 $2$이다. 따라서 $${divisor}$의 배수는 $${factor}$이다.`,
        "자신이 구한 나머지에서 $1$을 더하거나 빼서 두 괄호 중 하나의 나머지를 바르게 판단했다.",
        "한 괄호가 $4$의 배수이고 다른 괄호와의 차가 $2$인 점으로 판정해도 된다.",
        "두 괄호가 모두 짝수라는 이유로 둘 다 $4$의 배수라고 판단했다.",
      ),
      `따라서 조건을 만족하는 수는 ${answerFor(n, sign)} 하나이다.`,
    ),
  };
}

export const powerSumDivisibility = written({
  id: "reasoning-m2-lower-power-sum-divisibility",
  grade: "중2",
  section: "지수법칙",
  difficulty: "심화하",
  title: "두 거듭제곱의 합과 차에서 배수 판정",
  insight:
    "곱의 거듭제곱을 풀어 공통 인수를 묶고, 남은 인수의 나머지를 지수의 홀짝으로 가린다.",
  directSelectionOnly: true,
  prerequisites: ["e5-1-2-1-c2", "m1-02-04-c6"],
  cases: [8, 9, 10, 11, 12, 13, 14, 15].map(make),
  inspect(content) {
    const [n, n2, n3, n4, d] = read(
      content,
      /^두 자연수 \$6\^\{(\d+)\}\+2\^\{(\d+)\}\$(?:와|과) \$6\^\{(\d+)\}-2\^\{(\d+)\}\$ 중 어느 것이 \$2\^\{(\d+)\}\$의 배수인지 구하시오\. 두 큰 수를 직접 계산하지 말고, 공통으로 들어 있는 거듭제곱을 이용하여 두 수를 모두 판정하시오\.$/,
    ).map(Number);
    requireCondition(
      n >= 2 && n <= 100 && n === n2 && n === n3 && n === n4 && d === n + 2,
    );
    const whole = BigInt(6) ** BigInt(n);
    const part = BigInt(2) ** BigInt(n);
    const modulus = BigInt(2) ** BigInt(d);
    const sign = only(
      ["+", "-"].filter(
        (s) =>
          (s === "+" ? whole + part : whole - part) % modulus === BigInt(0),
      ),
    );
    return {
      answer: answerFor(n, sign),
      methods: [
        [tex`2^{${n}}\times3^{${n}}`],
        [tex`$9^{${Math.floor(n / 2)}}$`],
        [tex`$3^{${n}}${sign}1$`, "나머지가 $2$"],
      ],
    };
  },
});
