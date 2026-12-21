import { mark, medium, read } from "../m1Medium/shared";
import type { ReasoningCase } from "../types";

const prompt =
  /세 자연수 \$a,b,c\$에서 \$a=([0-9]+)\$이다\. \$a\$와 \$b\$의 최대공약수는 \$([0-9]+)\$이고, \$a\$와 \$c\$의 최대공약수는 \$([0-9]+)\$이다\. \$a\$와 곱 \$bc\$의 최대공약수를 구하고, \$b\$와 \$c\$의 실제 값을 몰라도 답이 정해지는 까닭을 설명하시오\./u;

function fromPage(content: string, figure?: Record<string, unknown>) {
  const [a, gcdB, gcdC] = read(content, figure, prompt).map(Number);
  const divisors = Array.from({ length: a }, (_, i) => i + 1).filter(
    (d) => a % d === 0,
  );
  const withA = (value: number) => divisors.findLast((d) => value % d === 0);
  // The integers 1 through a represent all possible remainders modulo a.
  const residues = Array.from({ length: a }, (_, i) => i + 1);
  const possibleB = residues.filter((b) => withA(b) === gcdB);
  const possibleC = residues.filter((c) => withA(c) === gcdC);
  const results = new Set(
    possibleB.flatMap((b) => possibleC.map((c) => withA(b * c))),
  );
  const [answer] = results;
  if (results.size !== 1 || answer === undefined) {
    throw new Error("최대공약수가 하나로 정해지는지 확인해야 합니다.");
  }
  return { a, gcdB, gcdC, answer };
}

function productCase(a: number, gcdB: number, gcdC: number): ReasoningCase {
  const product = gcdB * gcdC;
  let x = a;
  let y = product;
  while (y > 0) [x, y] = [y, x % y];
  const answer = `$${x}$`;
  return {
    parameters: { a, gcdB, gcdC },
    branch:
      x === product
        ? "두 기록의 곱이 그대로 최대공약수"
        : "두 기록의 곱에서 여분의 인수 제거",
    content: `세 자연수 $a,b,c$에서 $a=${a}$이다. $a$와 $b$의 최대공약수는 $${gcdB}$이고, $a$와 $c$의 최대공약수는 $${gcdC}$이다. $a$와 곱 $bc$의 최대공약수를 구하고, $b$와 $c$의 실제 값을 몰라도 답이 정해지는 까닭을 설명하시오.`,
    answer,
    steps: [
      `어떤 소수가 $a$에 들어 있는 횟수만큼만 $a$와 다른 수의 최대공약수에 그 소수가 들어갈 수 있다. 따라서 기록 $${gcdB}$는 $b$에 들어 있는 횟수 중 $a$와 공통으로 들어 있는 만큼을, 기록 $${gcdC}$는 $c$에 대해 같은 정보를 알려 준다.`,
      `$bc$에서는 그 소수가 $b$에 들어 있는 횟수와 $c$에 들어 있는 횟수를 더한다. 두 기록에서 그 횟수가 모두 $a$에서보다 작으면 두 실제 횟수를 그대로 알 수 있다. 어느 기록에서든 그 횟수가 $a$에서와 같으면, 그 기록 하나로도 $a$에 들어 있는 횟수만큼 이미 확보된다.`,
      `따라서 두 기록의 곱 $${gcdB}\\times${gcdC}=${product}$를 만든 뒤, $a$에 없는 소인수를 빼고 각 소인수의 지수를 $a$와 비교하여 작은 쪽을 택하면 된다. 이렇게 구한 공약수는 실제 $bc$의 소인수 지수를 넘지 않으며, 어느 소인수의 지수도 더 높일 수 없다.`,
      `$${a}=${x}\\times${a / x}$이고 $${product}=${x}\\times${product / x}$이다. $${a / x}$와 $${product / x}$는 서로소이므로 $${a}$와 $${product}$의 최대공약수는 $${x}$이다.`,
      `두 기록으로 필요한 소인수의 지수가 모두 정해지므로 $a$와 $bc$의 최대공약수는 ${answer}이다.`,
    ],
    methods: [
      mark(
        `두 기록 $${gcdB}$, $${gcdC}$가 각 소인수의 지수를 $a$에서의 지수까지만 알려 준다는 점을 설명했다.`,
        "최대공약수에서 같은 소인수의 지수 중 작은 값을 고른다고 했다.",
        "소수별로 $a$에 들어 있는 개수를 한도로 두고 각 기록이 알려 주는 개수를 표시했다.",
        "기록의 지수가 항상 $b$ 또는 $c$의 실제 지수라고 보았다.",
      ),
      mark(
        "곱에서는 각 소인수가 두 수에 들어 있는 횟수를 더한다. 한 기록이 $a$의 한도에 닿으면 필요한 횟수가 이미 확보된다는 점과, 두 기록 모두 한도보다 작으면 실제 횟수를 안다는 점을 설명했다.",
        "곱의 소인수 지수는 각각의 지수를 더한 값임을 밝혔다.",
        "$a$의 소인수 거듭제곱을 하나씩 보며 필요한 인수 개수를 두 기록에서 확보할 수 있는지 검사했다.",
        "두 기록의 곱을 그대로 답으로 삼았다.",
      ),
      mark(
        `$${a}$와 $${product}$의 최대공약수를 구하고 두 몫이 서로소이므로 ${answer}에서 더 커질 수 없음을 설명했다.`,
        "두 기록의 곱을 구한 뒤 $a$와 공통인 소인수를 골랐다.",
        "두 수를 소인수분해하여 작은 지수의 거듭제곱만 곱했다.",
        "두 기록끼리만 최대공약수를 구했다.",
      ),
    ],
  };
}

const meetEnd =
  "두 수가 처음으로 함께 신호를 내는 시각과 $a$의 최대공약수를 구하고, 두 주기를 각각 알 필요가 없는 까닭을 설명하시오.";
const meetPrompt = (a: number, gcdB: number, gcdC: number) =>
  `자연수 $a=${a}$일 때, 장치 두 대가 동시에 처음 신호를 낸 뒤 각각 $b$초, $c$초마다 신호를 낸다. $a$와 $b$의 최대공약수는 $${gcdB}$이고, $a$와 $c$의 최대공약수는 $${gcdC}$이다. 첫 신호 이후만 생각한다. ${meetEnd}`;
const meetAnswer = (value: number) => `구하는 최대공약수는 $${value}$이다.`;

function meetCase(a: number, gcdB: number, gcdC: number): ReasoningCase {
  let answer = gcdB;
  while (answer % gcdC) answer += gcdB;
  const cap = `처음 함께 신호를 내는 시각은 $b,c$의 최소공배수이다. 소인수별로 두 수에서의 지수 중 큰 쪽을 고른다. 이 시각과 $a$의 최대공약수를 취하면 그 지수가 다시 $a$의 지수로 제한된다.`;
  const commute = `먼저 $a$의 한도에 맞추어 두 기록을 얻고, 기록 사이에서 더 큰 지수를 골라도 결과가 같다. 한 기록에서 이미 한도에 닿으면 더 큰 쪽도 그대로 그 한도이다. 둘 다 한도보다 작으면 실제 두 지수가 기록과 같으므로 기록에서 곧바로 큰 쪽을 고를 수 있다.`;
  const last = `따라서 $${gcdB}$와 $${gcdC}$에서 큰 지수를 모두 모은 최소공배수 $${answer}$가 구하는 최대공약수이다.`;
  return {
    parameters: { a, gcdB, gcdC, firstSharedSignal: true },
    branch: "곱셈이 아닌 최소공배수에서 각 지수의 최댓값을 제한",
    content: meetPrompt(a, gcdB, gcdC),
    answer: meetAnswer(answer),
    steps: [
      cap,
      commute,
      last,
      "두 기록 중 한쪽만으로도 필요한 지수가 충분한 경우와 둘 다 한도에 못 미치는 경우를 모두 따졌다.",
      meetAnswer(answer),
    ],
    methods: [
      mark(
        cap,
        "처음 함께 신호를 낼 때가 두 주기의 최소공배수라고 밝혔다.",
        "동시에 나타나는 양의 시각은 두 주기의 공배수라는 사실부터 설명했다.",
        "두 주기를 더하면 처음 겹친다고 판단했다.",
      ),
      mark(
        commute,
        "한 기록이 한도에 닿으면 그 지수를 그대로 쓸 수 있음을 밝혔다.",
        "공통으로 가질 수 있는 각 소수의 거듭제곱을 하나씩 확인했다.",
        "최소공배수에서 두 지수를 합했다.",
      ),
      mark(
        last,
        "두 기록의 최소공배수를 바르게 계산했다.",
        "두 기록의 공배수 중 가장 작은 양의 수를 찾았다.",
        "두 기록의 최대공약수를 답으로 삼았다.",
      ),
    ],
  };
}

function verifyMeet(content: string, figure?: Record<string, unknown>) {
  const [a, gcdB, gcdC] = [...content.matchAll(/\$(?:a=)?(\d+)\$/g)].map(
    ([, n]) => Number(n),
  );
  if (figure || a < 1 || a > 180 || content !== meetPrompt(a, gcdB, gcdC))
    throw Error("기준 수와 주기 기록을 확인해야 합니다.");
  const divisors = Array.from({ length: a }, (_, i) => i + 1).filter(
    (d) => a % d === 0,
  );
  const withA = (n: number) => divisors.findLast((d) => n % d === 0);
  const residues = Array.from({ length: a }, (_, i) => i + 1);
  const answers = new Set<number | undefined>();
  for (const b of residues.filter((n) => withA(n) === gcdB))
    for (const c of residues.filter((n) => withA(n) === gcdC)) {
      let time = b;
      while (time % c) time += b;
      answers.add(withA(time));
    }
  if (answers.size !== 1)
    throw Error("두 기록에서 최대공약수가 하나로 결정되어야 합니다.");
  return { gcdB, gcdC, value: [...answers][0]! };
}

export const productGcd = medium({
  id: "reasoning-m1-phase2-product-gcd-records",
  section: "공약수와 최대공약수",
  directSelectionOnly: true,
  prerequisites: ["m1-01-02-c4"],
  title: "두 최대공약수 기록으로 곱의 최대공약수 찾기",
  insight:
    "두 기록으로 각 소인수의 실제 지수를 다 알 수는 없지만, 기록의 지수를 더해 기준 수의 지수까지만 쓰면 곱의 공통 지수가 정확히 정해진다.",
  cases: [
    productCase(72, 12, 18),
    productCase(90, 6, 15),
    productCase(120, 12, 10),
    productCase(84, 14, 6),
    productCase(108, 6, 9),
    productCase(160, 8, 10),
    productCase(126, 9, 14),
    productCase(150, 10, 15),
    ...[
      [72, 8, 18],
      [90, 9, 15],
      [120, 8, 12],
      [108, 6, 9],
      [160, 8, 10],
      [126, 9, 14],
    ].map(([a, b, c]) => meetCase(a, b, c)),
  ],
  solve(content, figure) {
    if (content.endsWith(meetEnd))
      return meetAnswer(verifyMeet(content, figure).value);
    return `$${fromPage(content, figure).answer}$`;
  },
  methodEvidence(content, figure) {
    if (content.endsWith(meetEnd)) {
      const { gcdB, gcdC, value } = verifyMeet(content, figure);
      return [
        ["최소공배수", "큰 쪽"],
        ["한도", "기록"],
        [`$${gcdB}$`, `$${gcdC}$`, `$${value}$`],
      ];
    }
    const { gcdB, gcdC, answer } = fromPage(content, figure);
    return [
      [`$${gcdB}$`, `$${gcdC}$`],
      ["횟수를 더한다", "이미 확보"],
      [`$${gcdB * gcdC}$`, `$${answer}$`],
    ];
  },
});
