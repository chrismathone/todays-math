import { mark, read, requireCondition, written } from "../foundations/shared";
import { range, response } from "../lessons/shared";

function conclusion(
  k: number | null,
  p: number,
  q: number,
  a: number,
  b: number,
) {
  return k === null
    ? "두 식을 모두 완전제곱식으로 만드는 $k$는 없다."
    : `$k=${k}$이고, 바뀐 두 식은 각각 $${p}(x+${a})^2$, $${q}(x-${b})^2$이다.`;
}

function make(p: number, q: number, a: number, b: number, c: number) {
  const first = p * a ** 2 - c;
  const second = q * b ** 2 - c;
  const answer = conclusion(first === second ? first : null, p, q, a, b);
  return {
    parameters: { p, q, a, b, c },
    branch:
      first !== second
        ? "공통 보정 불가능"
        : first > 0
          ? "같은 양수 보정"
          : "같은 음수 보정",
    content: `다항식 $P=${p}x^2+${2 * p * a}x+${c}$와 $Q=${q}x^2-${2 * q * b}x+${c}$가 있다. 두 식에 같은 실수 $k$를 더하여 각각 완전제곱식으로 만들 수 있는지 판단하시오. 가능하면 $k$를 구하고 두 식을 제곱 꼴로 나타내시오. 불가능하면 그 이유를 설명하시오.`,
    ...response(
      answer,
      `$P+k$와 $Q+k$의 상수항은 모두 $${c}+k$이다. 최고차항의 계수로 각 식을 묶으면 괄호 안의 이차항의 계수가 $1$이 된다.`,
      mark(
        `$P+k$에서 $${p}$를 묶으면 괄호 안의 일차항은 $${2 * a}x$이다. 따라서 괄호 안이 제곱이 되려면 $(x+${a})^2$이어야 하고, 상수항은 $${a ** 2}$이어야 한다. 바깥의 $${p}$를 곱한 상수항은 $${p * a ** 2}$이므로 $${c}+k=${p * a ** 2}$에서 $k=${first}$이다.`,
        "첫째 식에서 이차항의 계수를 묶고 괄호 안의 일차항을 바르게 얻었다.",
        "첫째 식이 어떤 제곱이어야 하는지 전개한 뒤 일차항과 상수항으로 보정값을 정해도 된다.",
        "괄호 안의 상수항을 원래 식의 상수항과 바로 같다고 놓았다.",
      ),
      mark(
        `$Q+k$에서 $${q}$를 묶으면 괄호 안의 일차항은 $-${2 * b}x$이다. 따라서 괄호 안이 제곱이 되려면 $(x-${b})^2$이어야 하고, 상수항은 $${b ** 2}$이어야 한다. 바깥의 $${q}$를 곱한 상수항은 $${q * b ** 2}$이므로 $${c}+k=${q * b ** 2}$에서 $k=${second}$이다.`,
        "둘째 식의 괄호 안에 들어갈 제곱을 찾았으나 식 전체의 보정값을 구하지 못했다.",
        "둘째 식을 제곱 꼴에서 전개해 일차항의 부호와 필요한 상수항을 확인해도 된다.",
        "일차항이 음수인데 괄호 안을 덧셈으로 썼다.",
      ),
      mark(
        "각 제곱의 괄호 안 상수는 그 식의 일차항에서 이미 정해지므로, 한 식에서 가능한 보정값은 하나뿐이다. " +
          (first === second
            ? `두 보정값이 모두 $${first}$이다. 이 값을 두 식에 더하면 각각 필요한 상수항이 되어 두 식의 조건을 모두 만족한다.`
            : `첫째 식에는 $${first}$가 필요하고 둘째 식에는 $${second}$가 필요하다. 두 값이 서로 다르므로 두 식을 동시에 만족시키는 값은 없다.`),
        "두 보정값의 일치 여부는 판단했으나 다른 값이 가능한지 설명하지 않았다.",
        "처음 두 식의 상수항이 같음을 이용해 두 제곱에 필요한 상수항을 직접 비교해도 된다.",
        "어느 한 식만 완전제곱식이 되는 값을 두 식의 공통 보정값으로 썼다.",
      ),
      answer,
    ),
  };
}

export const sharedSquareCorrection = written({
  id: "reasoning-m3-lower-factoring-shared-square-correction",
  grade: "중3",
  section: "인수분해",
  difficulty: "심화하",
  directSelectionOnly: true,
  prerequisites: ["m3-02-01-c3", "m3-02-01-c4"],
  title: "두 이차식을 완전제곱식으로 만드는 공통 보정 판정하기",
  insight:
    "두 이차식의 이차항 계수가 다르면 괄호 안에서 필요한 상수와 식 전체에서 필요한 상수를 구별해야 한다. 각 보정값이 유일함을 이용해 같은 값을 더할 수 있는지 판단한다.",
  cases: [
    [2, 8, 4, 2, 7],
    [2, 8, 6, 3, 80],
    [3, 12, 4, 2, 25],
    [3, 12, 6, 3, 120],
    [4, 16, 4, 2, 42],
    [4, 16, 6, 3, 150],
    [12, 3, 2, 4, 10],
    [8, 2, 3, 6, 80],
  ].flatMap(([p, q, a, b, c]) => [
    make(p, q, a, b, c),
    make(p, q, a, b + 1, c),
  ]),
  inspect(content) {
    const [p, linear, c, q, negativeLinear, repeat] = read(
      content,
      /^다항식 \$P=(\d+)x\^2\+(\d+)x\+(\d+)\$(?:와|과) \$Q=(\d+)x\^2-(\d+)x\+(\d+)\$(?:가|이) 있다\. 두 식에 같은 실수 \$k\$(?:을|를) 더하여 각각 완전제곱식으로 만들 수 있는지 판단하시오\. 가능하면 \$k\$(?:을|를) 구하고 두 식을 제곱 꼴로 나타내시오\. 불가능하면 그 이유를 설명하시오\.$/,
    ).map(Number);
    requireCondition(p >= 2 && q >= 2 && p !== q && c === repeat);
    const first = range(1, 12).find((v) => p * v + p * v === linear);
    const second = range(1, 12).find((v) => q * v + q * v === negativeLinear);
    requireCondition(first !== undefined && second !== undefined);
    const k1 = p * first * first - c;
    const k2 = q * second * second - c;
    return {
      answer: conclusion(k1 === k2 ? k1 : null, p, q, first, second),
      methods: [
        [`$(x+${first})^2$`, `$k=${k1}$`],
        [`$(x-${second})^2$`, `$k=${k2}$`],
        [
          "하나뿐이다",
          k1 === k2
            ? "두 식의 조건을 모두 만족한다"
            : "두 식을 동시에 만족시키는 값은 없다",
        ],
      ],
    };
  },
});
