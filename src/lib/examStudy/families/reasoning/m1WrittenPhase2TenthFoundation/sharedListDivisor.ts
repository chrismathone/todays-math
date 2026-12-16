import { mark, read } from "../m1Medium/shared";
import type { ReasoningCase, ReasoningFamily } from "../types";

const prompt =
  /가 목록에는 두 수 \$(\d+)\$, \$(\d+)\$의 양의 공배수를, 나 목록에는 두 수 \$(\d+)\$, \$(\d+)\$의 양의 공배수를 빠짐없이 적는다\. 두 목록에 적힌 모든 수의 약수인 자연수 중 가장 큰 수를 구하고 그 이유를 설명하시오\./u;

function gcd(a: number, b: number): number {
  return b === 0 ? a : gcd(b, a % b);
}

function lcm(a: number, b: number) {
  return (a / gcd(a, b)) * b;
}

function fromPage(content: string, figure?: Record<string, unknown>) {
  const [a, b, c, d] = read(content, figure, prompt).map(Number);
  if (!a || !b || !c || !d) throw new Error("자연수 조건을 확인해야 합니다.");
  function first(p: number, q: number) {
    for (let n = p; n <= p * q; n += p) if (n % q === 0) return n;
    throw new Error("공배수를 찾지 못했습니다.");
  }
  const m = first(a, b);
  const n = first(c, d);
  const divisors = Array.from(
    { length: Math.min(m, n) },
    (_, i) => i + 1,
  ).filter((p) => m % p === 0 && n % p === 0);
  return { m, n, largest: divisors.at(-1)! };
}

function divisorsOf(n: number) {
  return `$${Array.from({ length: n }, (_, i) => i + 1)
    .filter((k) => n % k === 0)
    .join(",\\ ")}$`;
}

function make(a: number, b: number, c: number, d: number): ReasoningCase {
  const m = lcm(a, b);
  const n = lcm(c, d);
  const largest = gcd(m, n);
  const answer = `$${largest}$`;
  const firsts = `가 목록의 첫 수는 $${m}$, 나 목록의 첫 수는 $${n}$`;
  const reduction = `두 목록의 모든 수를 나누는 수는 두 첫 수 $${m}$과 $${n}$도 나누어야 한다. 거꾸로 두 첫 수를 나누면 두 첫 수 각각의 배수도 모두 나눈다.`;
  return {
    parameters: { a, b, c, d },
    branch:
      largest === Math.min(m, n)
        ? "한 첫 수가 다른 첫 수를 나눔"
        : "두 첫 수보다 작은 최대공약수",
    content: `가 목록에는 두 수 $${a}$, $${b}$의 양의 공배수를, 나 목록에는 두 수 $${c}$, $${d}$의 양의 공배수를 빠짐없이 적는다. 두 목록에 적힌 모든 수의 약수인 자연수 중 가장 큰 수를 구하고 그 이유를 설명하시오.`,
    answer,
    steps: [
      `$${a}$와 $${b}$의 최대공약수는 $${gcd(a, b)}$이므로 최소공배수는 $${a}\\times${b}\\div${gcd(a, b)}=${m}$이다.`,
      `$${c}$와 $${d}$의 최대공약수는 $${gcd(c, d)}$이므로 최소공배수는 $${c}\\times${d}\\div${gcd(c, d)}=${n}$이다. 따라서 ${firsts}이다. 각 목록은 그 첫 수의 양의 배수로 이루어진다.`,
      reduction,
      `$${m}$의 약수는 ${divisorsOf(m)}이고 $${n}$의 약수는 ${divisorsOf(n)}이다. 두 약수 목록에 모두 들어 있는 수 중 가장 큰 것은 ${answer}이다.`,
      `따라서 ${answer}는 두 첫 수를 나누므로 두 목록의 모든 수를 나눈다. 이보다 큰 자연수는 두 첫 수 중 적어도 하나를 나눌 수 없으므로 조건을 만족하는 가장 큰 자연수는 ${answer}이다.`,
    ],
    methods: [
      mark(
        `${firsts}임을 밝혔고 각 목록이 그 첫 수의 배수임을 설명했다.`,
        "두 목록 중 하나의 최소공배수를 바르게 구했다.",
        "각 짝에서 한 수의 배수를 차례로 보아 첫 공배수를 찾았다.",
        "두 목록을 구분하지 않고 네 수의 최소공배수만 구했다.",
      ),
      mark(
        reduction,
        "두 첫 수를 모두 나누어야 한다고 밝혔다.",
        "첫 수의 임의의 양의 배수에 나누는 수가 인수로 들어 있음을 보였다.",
        "두 첫 수에 공통으로 들어 있는 배수만 고려했다.",
      ),
      mark(
        `두 첫 수의 최대공약수 ${answer}를 구했다. 이보다 큰 자연수는 두 첫 수 중 적어도 하나를 나눌 수 없음을 설명했다.`,
        "두 첫 수의 공약수를 찾았으나 가장 큰 값을 확인하지 않았다.",
        "두 첫 수를 소인수분해하고 각 소인수의 작은 지수를 골랐다.",
        "첫 수 중 작은 값을 약수인지 확인하지 않고 골랐다.",
      ),
    ],
  };
}

export const sharedListDivisor: ReasoningFamily = {
  id: "reasoning-m1-phase2-shared-list-divisor",
  grade: "중1",
  section: "공배수와 최소공배수",
  difficulty: "심화하",
  directSelectionOnly: true,
  prerequisites: ["m1-01-03-c3", "m1-01-03-c4"],
  title: "두 공배수 목록의 모든 수를 나누는 수",
  insight:
    "각 공배수 목록의 최소공배수는 목록의 첫 수이면서 나머지 수의 약수이다. 두 첫 수의 공약수를 구해 두 목록 전체를 판정한다.",
  cases: [
    make(6, 8, 9, 12),
    make(10, 15, 14, 21),
    make(8, 12, 9, 15),
    make(12, 16, 10, 14),
    make(6, 10, 12, 15),
    make(9, 12, 8, 18),
    make(10, 12, 6, 10),
    make(12, 18, 6, 9),
  ],
  solve(content, figure) {
    return `$${fromPage(content, figure).largest}$`;
  },
  methodEvidence(content, figure) {
    const { m, n, largest } = fromPage(content, figure);
    return [
      [`가 목록의 첫 수는 $${m}$, 나 목록의 첫 수는 $${n}$`],
      ["거꾸로 두 첫 수를 나누면"],
      [`$${largest}$`, "두 첫 수 중 적어도 하나"],
    ];
  },
};
