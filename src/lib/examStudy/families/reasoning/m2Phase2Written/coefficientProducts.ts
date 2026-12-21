import { mark, read, requireCondition, written } from "../foundations/shared";
import { range, response } from "../lessons/shared";
import { special } from "../m2Reach/common";

type Pair = readonly [number, number];
const pairsAsMath = (pairs: readonly Pair[]) =>
  pairs.map(([a, b]) => `$(${a},${b})$`).join(", ");
const totalsAsMath = (pairs: readonly Pair[]) =>
  pairs.map(([a, b]) => `$${2 * a + b}$`).join(", ");
const answerFor = (many: readonly Pair[], none: readonly Pair[]) =>
  many.length
    ? `해가 무수히 많은 경우는 ${pairsAsMath(many)}이고, 해가 없는 경우는 ${pairsAsMath(none)}이다.`
    : `해가 무수히 많은 계수쌍은 없다. 해가 없는 경우는 ${pairsAsMath(none)}이다.`;

function make(k: number, m: number, h: number) {
  const candidates = range(1, k)
    .filter((a) => k % a === 0)
    .map((a): Pair => [a, k / a]);
  const many = candidates.filter(([a, b]) => 2 * a + b === h);
  const none = candidates.filter(([a, b]) => 2 * a + b !== h);
  requireCondition(none.length > 0);
  const answer = answerFor(many, none);
  return {
    parameters: { k, m, h },
    branch: !many.length
      ? "우변이 일치하는 약수쌍이 없음"
      : many.length === 1
        ? "일치하는 계수쌍 하나"
        : "일치하는 계수쌍 둘",
    content: `두 식 $U=2x+y$, $V=x+y$를 이용해 연립방정식 $U+aV=${m}$, $bU+${k}V=2a+${m + 1}b-${h}$를 만들었다. $a,b$는 자연수이고 $x,y$는 실수이다. 해 $(x,y)$가 무수히 많아지는 순서쌍 $(a,b)$와 해가 하나도 없는 순서쌍 $(a,b)$를 각각 빠짐없이 구하시오.`,
    ...response(
      answer,
      mark(
        "두 식 $U=2x+y$와 $V=x+y$를 빼면 $x=U-V$이고, 이를 $V=x+y$에 대입하면 $y=2V-U$이다. 이렇게 구한 $x,y$는 두 식을 모두 만족하므로 $U,V$가 정해질 때마다 $x,y$가 한 쌍씩 정해진다.",
        "$x=U-V$ 또는 $y=2V-U$를 바르게 구했다.",
        "두 관계식을 연립하여 임의의 두 값 $U,V$에 대해 $x,y$가 유일함을 설명할 수 있다.",
        "$U,V$를 정해도 원래 $x,y$를 구할 수 없다고 판단했다.",
      ),
      mark(
        `둘째 식에서 첫째 식의 $b$배를 빼면 $(${k}-ab)V=2a+b-${h}$이다. $ab\\ne ${k}$이면 $V$가 하나로 정해지고, 첫째 식에서 $U$도 하나로 정해진다.`,
        "첫째 식을 $b$배 하여 $U$를 소거했다.",
        "첫째 식을 $U$에 대하여 정리해 둘째 식에 대입할 수 있다.",
        "영이 될 수 있는 계수로 먼저 나누었다.",
      ),
      "이렇게 구한 $U,V$는 첫째 식과 뺀 식을 만족한다. 뺀 식에 첫째 식의 $b$배를 다시 더하면 둘째 식이 되므로 원래 연립방정식의 해가 한 쌍이다.",
      mark(
        `$ab=${k}$이면 왼쪽이 $0$이다. $2a+b=${h}$이면 뺀 식은 $0=0$이므로 $V$를 아무 실수로 정하고 첫째 식에서 $U$를 정할 수 있다. 서로 다른 $V$는 서로 다른 $x+y$를 뜻하므로 해가 무수히 많다. $2a+b\\ne ${h}$이면 $0$이 아닌 수와 $0$이 같아야 하므로 해가 없다.`,
        "$V$의 계수가 영인 경우를 찾고 우변이 영인 경우나 영이 아닌 경우 중 하나를 올바르게 판정했다.",
        "첫째 식 전체를 $b$배 한 결과와 둘째 식을 직접 비교할 수 있다.",
        "$ab$만 맞으면 두 식의 우변도 맞는다고 판단했다.",
      ),
      mark(
        `가능한 $a$는 $${k}$의 양의 약수이고 $b=${k}\\div a$이다. 이 조건을 만족하는 순서쌍은 ${pairsAsMath(candidates)}이다. 이 순서대로 $2a+b$의 값은 ${totalsAsMath(candidates)}이다. ${many.length ? `그 값이 $${h}$인 쌍과 그렇지 않은 쌍을 나누면 된다.` : `이 값들 중 가장 작은 값도 $${h}$보다 크다. 따라서 계수의 곱이 맞는 어떤 쌍에서도 상수항은 일치하지 않는다.`} ${answer}`,
        "$ab$의 조건으로 약수쌍을 찾았지만 순서가 바뀐 일부 쌍을 누락하거나 우변에 따른 분류를 완료하지 못했다.",
        "$a$가 양의 약수일 때마다 $b$를 적고 두 식의 상수항을 비교한 표를 써도 된다.",
        "$2a+b$가 순서를 바꾸어도 같다고 판단했다.",
      ),
    ),
  };
}

export const coefficientProducts = written({
  id: "reasoning-m2-high-special-system-coefficient-products",
  grade: "중2",
  section: special,
  difficulty: "심화상",
  directSelectionOnly: true,
  prerequisites: ["m2-03-02-c3"],
  title: "두 묶음으로 쓴 연립방정식에서 특수한 계수쌍 분류하기",
  insight:
    "두 식에 반복되는 묶음의 값을 먼저 소거하고 원래 해와의 관계를 증명한 뒤, 곱 조건을 만족하는 양의 약수쌍과 순서에 민감한 우변을 각각 검사한다.",
  cases: [
    ...[
      [18, 2, 9],
      [24, 3, 8],
      [30, 5, 6],
      [32, 4, 8],
      [40, 4, 10],
      [48, 3, 16],
      [54, 3, 18],
      [60, 4, 15],
      [72, 6, 12],
      [84, 7, 12],
      [90, 5, 18],
      [96, 8, 12],
    ].flatMap(([k, a, b], i) =>
      [2 * a + b, a + 2 * b].map((h) => make(k, 2 + (i % 5), h)),
    ),
    make(18, 2, 10),
    make(24, 3, 11),
    make(30, 4, 12),
    make(40, 5, 13),
  ],
  inspect(content) {
    const [m, k, rightMultiplier, h] = read(
      content,
      /^두 식 \$U=2x\+y\$, \$V=x\+y\$를 이용해 연립방정식 \$U\+aV=([2-6])\$, \$bU\+([1-9]\d)V=2a\+([3-7])b-([1-9]\d)\$(?:을|를) 만들었다\. \$a,b\$는 자연수이고 \$x,y\$는 실수이다\. 해 \$\(x,y\)\$가 무수히 많아지는 순서쌍 \$\(a,b\)\$와 해가 하나도 없는 순서쌍 \$\(a,b\)\$를 각각 빠짐없이 구하시오\.$/,
    ).map(Number);
    requireCondition(
      m + 1 === rightMultiplier && k >= 18 && k <= 96 && h >= 10 && h <= 59,
    );
    // Expand back into x,y. Singular pairs lie inside [1,k]^2 because
    // equality of the two coefficient cross products implies a*b=k.
    const candidates: Pair[] = [];
    const many: Pair[] = [];
    const none: Pair[] = [];
    for (let a = 1; a <= k; a++) {
      for (let b = 1; b <= k; b++) {
        if ((2 + a) * (b + k) !== (1 + a) * (2 * b + k)) continue;
        const pair: Pair = [a, b];
        candidates.push(pair);
        const right = 2 * a + rightMultiplier * b - h;
        const matching = m * (2 * b + k) === right * (2 + a);
        (matching ? many : none).push(pair);
      }
    }
    requireCondition(none.length > 0);
    return {
      answer: answerFor(many, none),
      methods: [
        ["x=U-V", "y=2V-U"],
        [`(${k}-ab)V=2a+b-${h}`],
        [`ab=${k}`, `2a+b=${h}`, `2a+b\\ne ${h}`],
        [
          pairsAsMath(candidates),
          totalsAsMath(candidates),
          answerFor(many, none),
        ],
      ],
    };
  },
});
