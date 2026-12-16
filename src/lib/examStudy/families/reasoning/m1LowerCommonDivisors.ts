import { divisors } from "@/lib/elementary/math";
import { mark, requireCondition } from "./foundations/shared";
import { range, response } from "./lessons/shared";
import { gcd } from "./middle/shared";
import type { ReasoningFamily } from "./types";

const section = "공약수와 최대공약수";
const tex = String.raw;

function factorization(value: number) {
  const factors: string[] = [];
  let remaining = value;
  for (let prime = 2; prime <= remaining; prime++) {
    let exponent = 0;
    while (remaining % prime === 0) {
      remaining /= prime;
      exponent++;
    }
    if (exponent > 0) factors.push(power(prime, exponent));
  }
  return factors.join(tex`\times`);
}

function power(prime: number, exponent: number) {
  return exponent === 1 ? String(prime) : `${prime}^{${exponent}}`;
}

function changePrompt(first: number, second: number) {
  return tex`두 자연수 $a=${first}$, $b=${second}$의 최대공약수를 $g$라 하자. 두 수 대신 합 $a+b$와 양의 차 $a-b$를 써도 최대공약수는 그대로라는 주장이 있다. 처음 최대공약수와 바꾼 뒤의 최대공약수를 구하고 이 경우에 주장이 맞는지 판단하시오. 바꾼 뒤의 최대공약수가 $g$와 $2g$ 중 하나일 수밖에 없는 까닭도 설명하시오.`;
}

function changeAnswer(before: number, after: number) {
  return tex`처음 최대공약수는 $${before}$이고 바꾼 뒤의 최대공약수는 $${after}$이다. 이 경우에 주장은 ${before === after ? "맞다" : "틀리다"}.`;
}

function readChange(content: string) {
  const match = /두 자연수 \$a=(\d+)\$, \$b=(\d+)\$/.exec(content);
  requireCondition(match !== null);
  const [a, b] = match.slice(1).map(Number);
  requireCondition(a > b && b > 0 && content === changePrompt(a, b));
  return { a, b };
}

const compareSumAndDifference: ReasoningFamily = {
  id: "reasoning-m1-lower-gcd-sum-difference-parity",
  grade: "중1",
  section,
  difficulty: "심화하",
  directSelectionOnly: true,
  title: "두 수를 합과 차로 바꾸면 최대공약수가 어떻게 되는지 판단하기",
  insight:
    "바꾼 두 수의 최대공약수는 원래 최대공약수의 배수인 동시에 그 두 배의 약수이다. 두 배가 공약수인지 약분한 몫의 홀짝으로 결정한다.",
  cases: (
    [
      [5, 3],
      [7, 3],
      [9, 5],
      [11, 7],
      [7, 2],
      [9, 4],
      [11, 6],
      [12, 5],
    ] as const
  ).flatMap(([x, y]) =>
    [6, 10, 12, 18].map((g) => {
      const a = g * x;
      const b = g * y;
      const doubled = (x + y) % 2 === 0;
      const answer = changeAnswer(g, doubled ? 2 * g : g);
      return {
        parameters: { a, b },
        branch: doubled ? "합과 차에서 두 배가 됨" : "최대공약수가 유지됨",
        content: changePrompt(a, b),
        ...response(
          answer,
          tex`$a=${factorization(a)}$, $b=${factorization(b)}$이다. 공통인 소인수의 지수를 작은 쪽에 맞추면 $g=${g}$이다.`,
          mark(
            tex`$g$는 $a$와 $b$의 공약수이므로 $a+b$와 $a-b$도 나누어떨어지게 한다. 따라서 $g$는 바꾼 두 수의 최대공약수의 약수이다. 한편 바꾼 두 수를 모두 나누어떨어지게 하는 수는 두 수의 합 $(a+b)+(a-b)=2a$와 차 $(a+b)-(a-b)=2b$도 나누어떨어지게 한다. $2a$와 $2b$의 최대공약수는 $2g$이다. 두 수의 소인수분해에서 모두 $2$의 지수만 하나씩 늘기 때문이다.`,
            "바꾼 두 수에 대해 원래 최대공약수가 공약수임을 보였거나, 바꾼 두 수의 공약수가 원래 두 수의 두 배도 나누어떨어지게 함을 밝혔다.",
            "바꾼 두 수의 공약수는 그 두 수의 정수 배를 더하거나 뺀 값도 나누어떨어지게 한다고 설명해도 된다.",
            "합과 차의 최대공약수가 원래 최대공약수와 항상 같다고 두었다.",
          ),
          tex`따라서 바꾼 두 수의 최대공약수는 $g$의 배수이면서 $2g$의 약수이므로 $g$와 $2g$ 중 하나이다.`,
          mark(
            tex`$a+b=${g}\times${x + y}$이고 $a-b=${g}\times${x - y}$이다. $g$로 나눈 두 몫 $${x + y}$, $${x - y}$는 모두 ${doubled ? "짝수" : "홀수"}이다. 따라서 $2g$는 바꾼 두 수의 공약수가 ${doubled ? "되고, 최대공약수는 $2g$이다" : "될 수 없고, 최대공약수는 $g$이다"}.`,
            "합 또는 차 중 하나를 원래 최대공약수로 나눈 몫을 구하고 그 몫의 홀짝을 바르게 확인했다.",
            "합과 차를 직접 구해 원래 최대공약수의 두 배로 각각 나누어떨어지는지 보여도 된다.",
            "한쪽이 두 배로 나누어진다는 사실만 확인하고 두 배가 공약수라고 했다.",
          ),
          answer,
        ),
      };
    }),
  ),
  solve(content, figure) {
    requireCondition(figure === undefined);
    const { a, b } = readChange(content);
    return changeAnswer(gcd(a, b), gcd(a + b, a - b));
  },
  methodEvidence(content) {
    const { a, b } = readChange(content);
    const g = gcd(a, b);
    return [
      ["$(a+b)+(a-b)=2a$", "$(a+b)-(a-b)=2b$", "$2g$"],
      [
        tex`$a+b=${g}\times${(a + b) / g}$`,
        tex`$a-b=${g}\times${(a - b) / g}$`,
      ],
    ];
  },
};

function inclusionPrompt(a: number, b: number, c: number) {
  return tex`세 자연수는 $a=${a}$, $b=${b}$, $c=${c}$이다. 가의 목록에는 $a$와 $b$의 공약수를 모두 적고, 나의 목록에는 $a$와 $c$의 공약수를 모두 적었다. 두 쌍의 최대공약수를 소인수분해를 이용해 구하시오. “나의 최대공약수가 가의 최대공약수보다 크므로, 가에 적힌 수는 모두 나에도 적혀 있다.”라는 주장이 이 경우에 맞는지 설명하시오. 틀리면 가에만 적힌 가장 작은 수를 찾아 그보다 작은 수는 될 수 없는 이유를 쓰시오.`;
}

function inclusionAnswer(
  first: number,
  second: number,
  missing: number | undefined,
) {
  return tex`가의 최대공약수는 $${first}$이고 나의 최대공약수는 $${second}$이다. ${missing === undefined ? "이 경우에 주장은 맞다." : `이 경우에 주장은 틀리며, 가에만 적힌 가장 작은 수는 $${missing}$이다.`}`;
}

function readInclusion(content: string) {
  const match = /세 자연수는 \$a=(\d+)\$, \$b=(\d+)\$, \$c=(\d+)\$이다/.exec(
    content,
  );
  requireCondition(match !== null);
  const [a, b, c] = match.slice(1).map(Number);
  requireCondition(
    a > 0 && b > 0 && c > 0 && content === inclusionPrompt(a, b, c),
  );
  return { a, b, c };
}

const checkCommonDivisorInclusion: ReasoningFamily = {
  id: "reasoning-m1-lower-gcd-common-divisor-list-inclusion",
  grade: "중1",
  section,
  difficulty: "심화하",
  directSelectionOnly: true,
  title: "최대공약수가 더 크면 공약수도 모두 포함하는지 판단하기",
  insight:
    "공약수 목록을 최대공약수의 약수 목록으로 본다. 한 목록에만 있는 가장 작은 수는 두 최대공약수에서 허용하는 소인수 지수가 처음 어긋나는 거듭제곱이다.",
  cases: (
    [
      [2, 3],
      [2, 5],
      [3, 2],
      [3, 5],
    ] as const
  ).flatMap(([p, q]) =>
    [7, 11].flatMap((r) =>
      (
        [
          [2, 1, 1],
          [1, 1, 3],
          [2, 0, 3],
          [1, 0, 3],
        ] as const
      ).map(([i, j, k]) => {
        const a = p ** 2 * q * r ** 2;
        const b = p ** 3 * q;
        const c = p ** i * q ** j * r ** k;
        const first = p ** 2 * q;
        const second = p ** i * q ** j * r ** Math.min(k, 2);
        const lost = [...(i < 2 ? [p ** 2] : []), ...(j < 1 ? [q] : [])];
        const missing = lost.length ? Math.min(...lost) : undefined;
        const answer = inclusionAnswer(first, second, missing);
        const secondFactors = [
          power(p, i),
          ...(j ? [String(q)] : []),
          power(r, Math.min(k, 2)),
        ].join(tex`\times`);
        const rule = [
          ...(i < 2
            ? [
                tex`$${p}$의 지수는 가의 최대공약수에는 $2$까지 가능하고 나의 최대공약수에는 $1$까지만 가능하므로 $${p}^2=${p ** 2}$이 가에만 있다.`,
              ]
            : []),
          ...(j < 1
            ? [
                tex`$${q}$는 나의 최대공약수에 들어 있지 않으므로 $${q}$도 가에만 있다.`,
              ]
            : []),
        ];
        return {
          parameters: { a, b, c },
          branch:
            missing === undefined
              ? "가의 모든 공약수가 나에도 있음"
              : lost.length === 2
                ? "두 소인수에서 지수 차이가 남"
                : "한 소인수에서 지수 차이가 남",
          content: inclusionPrompt(a, b, c),
          ...response(
            answer,
            tex`$a=${factorization(a)}$, $b=${factorization(b)}$, $c=${factorization(c)}$이다.`,
            mark(
              tex`두 쌍에서 각각 공통인 소인수를 골라 그 지수를 작은 쪽에 맞춘다. 가의 최대공약수는 $${p}^2\times${q}=${first}$이고, 나의 최대공약수는 $${secondFactors}=${second}$이다. $${first}<${second}$이므로 나의 최대공약수가 더 크다.`,
              "한 쌍의 최대공약수를 소인수의 지수를 비교하여 바르게 구했다.",
              "공통인 소인수만 남겨 각 쌍에서 함께 나눌 수 있는 횟수를 비교해도 된다.",
              "공통인 소인수의 큰 지수를 골라 최대공약수를 만들었다.",
            ),
            "각 쌍의 공약수는 그 쌍의 최대공약수의 약수이다. 따라서 가에 있는 수가 모두 나에 있으려면 가의 최대공약수 자체가 나의 최대공약수의 약수여야 하고, 그 조건이면 가의 나머지 공약수도 모두 나에 들어간다.",
            mark(
              missing === undefined
                ? tex`$${second}=${first}\times${second / first}$이므로 가의 최대공약수는 나의 최대공약수의 약수이다. 따라서 이 경우에는 가에 적힌 수가 모두 나에도 들어간다.`
                : tex`${rule.join(" ")} 가에 있는 수가 나에 없으려면 $${p}$나 $${q}$의 지수가 나에서 허용하는 지수보다 커야 한다. 그런 수는 적어도 $${lost.join(", ")}$ 중 하나의 배수이다. 그중 가장 작은 $${missing}$ 자체가 가에만 있으므로, 이보다 작은 수는 가에만 있을 수 없다.`,
              missing === undefined
                ? "두 최대공약수의 약수 관계를 바르게 확인했거나 공약수가 최대공약수의 약수라는 성질을 사용했다."
                : "가에만 적힌 수를 하나 바르게 찾았으나 가장 작음을 보이지 않았다.",
              "가의 최대공약수의 약수를 작은 것부터 나열하고 나의 최대공약수의 약수인지 차례로 확인해도 된다.",
              "최대공약수의 크기만 보고 공약수 목록의 포함 여부가 결정된다고 했다.",
            ),
            answer,
          ),
        };
      }),
    ),
  ),
  solve(content, figure) {
    requireCondition(figure === undefined);
    const { a, b, c } = readInclusion(content);
    const firstList = divisors(a).filter((value) => b % value === 0);
    const secondList = divisors(a).filter((value) => c % value === 0);
    const missing = [...firstList]
      .sort((x, y) => x - y)
      .find((value) => !secondList.includes(value));
    return inclusionAnswer(
      Math.max(...firstList),
      Math.max(...secondList),
      missing,
    );
  },
  methodEvidence(content) {
    const { a, b, c } = readInclusion(content);
    const first = gcd(a, b);
    const second = gcd(a, c);
    const missing = range(1, first).find(
      (value) => first % value === 0 && second % value !== 0,
    );
    return [
      [`=${first}$`, `=${second}$`],
      missing === undefined
        ? [
            tex`$${second}=${first}\times${second / first}$`,
            "가에 적힌 수가 모두",
          ]
        : [tex`$${missing}$`, "이보다 작은 수는"],
    ];
  },
};

export const m1LowerCommonDivisors = [
  compareSumAndDifference,
  checkCommonDivisorInclusion,
];
