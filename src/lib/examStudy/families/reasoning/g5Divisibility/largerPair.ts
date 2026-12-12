import {
  divisors,
  fifth,
  list,
  mark,
  range,
  read,
  requireList,
} from "../g5Depth/common";
import { firstCommon, multiples } from "../g5Bridge/common";
import { reasoningJosa } from "../reasoningJosa";
import type { ReasoningCase } from "../types";

const data = [
  [6, 9, 1, 58],
  [8, 12, 5, 74],
  [12, 18, 2, 85],
  [10, 15, 6, 122],
  [12, 16, 1, 100],
  [14, 21, 8, 91],
  [8, 20, 2, 138],
  [15, 20, 7, 182],
  [18, 24, 3, 165],
  [9, 15, 4, 185],
  [10, 25, 2, 157],
  [6, 14, 3, 130],
] as const;
function result(xs: number[]) {
  const sum = requireList(xs).reduce((t, x) => t + x);
  return `가능한 수 ${list(xs)}, 합 $${sum}$`;
}
function make([a, b, lo, hi]: (typeof data)[number]): ReasoningCase {
  const commonDs = divisors(a).filter((x) => b % x === 0);
  const low = commonDs.filter((x) => x >= lo);
  const { first, proof } = firstCommon(a, b);
  const high = multiples(first, hi);
  const next = first * (high.length + 1);
  const all = [...low, ...high];
  return {
    parameters: { a, b, lo, hi },
    branch: low.length
      ? "공약수와 공배수가 모두 남음"
      : "작은 쪽의 후보가 모두 범위를 벗어남",
    content: reasoningJosa(
      `서로 다른 세 자연수 중 두 수는 $${a}$와 $${b}$이고 나머지 한 수는 $${lo}$부터 $${hi}$까지의 수이다. 세 수에서 두 수씩 골라 만든 세 쌍 가운데 최소공배수가 그 쌍의 큰 수와 같은 쌍은 정확히 두 쌍이다. 나머지 한 수로 가능한 수를 모두 찾아 그 합을 구하고, 빠짐없이 찾은 이유를 설명하시오.`,
    ),
    answer: result(all),
    steps: [
      "두 수의 최소공배수가 큰 수이면 큰 수 자체가 작은 수의 배수이다. 반대로 큰 수가 작은 수의 배수이면 큰 수는 공배수이고, 큰 수보다 작은 자연수는 큰 수의 배수가 아니므로 큰 수가 곧 최소공배수이다.",
      `$${b}\\div${a}$의 나머지는 $${b % a}$이므로 $${a}$와 $${b}$의 쌍은 조건에 맞지 않는다. 따라서 나머지 수가 $${a}$와 이룬 쌍도, $${b}$와 이룬 쌍도 모두 조건에 맞아야 한다.`,
      `나머지 수가 $${a}$와 $${b}$ 사이에 있다면 $${a}$의 배수인 동시에 $${b}$의 약수이다. 그러면 $${b}$가 $${a}$의 배수여야 하므로 앞에서 구한 나머지와 맞지 않는다. 세 수는 서로 다르므로 양 끝의 수도 쓸 수 없다.`,
      `$${a}$보다 작다면 두 수의 공약수여야 한다. $${a}$의 약수 ${list(divisors(a))} 중에서 $${b}$도 나누어떨어지게 하는 수는 ${list(commonDs)}이다. ${low.length ? `이 가운데 주어진 범위에 드는 수는 ${list(low)}이다.` : `이들은 모두 $${lo}$보다 작아 쓸 수 없다.`}`,
      `$${b}$보다 크다면 두 수의 공배수여야 한다. ${proof} 공배수는 이 최소공배수의 배수이므로 $${hi}$까지는 ${list(high)}이다. 그다음 공배수는 $${first}\\times${high.length + 1}=${next}$로 범위를 벗어난다.`,
      `공약수를 고르면 두 쌍에서 각각 $${a}$와 $${b}$가 최소공배수가 되고, 공배수를 고르면 두 쌍에서 모두 고른 수가 최소공배수가 된다. 따라서 남은 수 ${list(all)}는 모두 두 쌍에서만 조건을 만족한다.`,
      `가능한 수의 합은 $${all.join("+")}=${all.reduce((s, x) => s + x)}$이다.`,
    ],
    methods: [
      mark(
        "최소공배수가 큰 수일 때와 큰 수가 작은 수의 배수일 때가 서로 같은 조건임을 보이고 알려진 두 수의 쌍을 제외했다.",
        "큰 수가 작은 수의 배수이면 조건에 맞는다고 설명했다.",
        "두 수의 배수를 나열하여 큰 수가 처음으로 겹치려면 어떤 관계여야 하는지 밝혀도 된다.",
        "공약수가 하나라도 있으면 큰 수가 최소공배수라고 했다.",
      ),
      mark(
        `$${a}$와 $${b}$ 사이의 수가 불가능한 이유를 밝히고 양쪽에서 각각 공약수와 공배수를 찾아야 함을 보였다.`,
        "작은 쪽이나 큰 쪽 중 한쪽의 조건만 밝혔다.",
        "주어진 범위에서 두 수 각각과 약수 또는 배수 관계인 수를 나열한 뒤 양쪽에 공통인 수만 남겨도 된다.",
        "나머지 수를 세 수 중 가장 크다고 가정했다.",
      ),
      mark(
        `범위와 세 쌍의 조건을 확인해 ${list(all)}를 모두 찾고 합을 옳게 구했다.`,
        `$${a}$와 $${b}$의 최소공배수 $${first}$를 구했다.`,
        "각 후보와 알려진 두 수가 이루는 쌍의 최소공배수를 직접 구해 확인해도 된다.",
        "최소공배수만 쓰고 그보다 큰 공배수를 놓쳤다.",
      ),
    ],
  };
}
export const largerPair = fifth({
  id: "reasoning-g5-larger-pair",
  section: "1-2-6 최소공배수 구하는 방법",
  difficulty: "심화중",
  title: "세 쌍 중 두 쌍에만 남는 표시",
  insight:
    "두 수의 최소공배수가 큰 수인 조건을 양쪽에서 적용하고, 세 수 중 가운데 자리에 올 수 없는 까닭을 밝힌다.",
  cases: data.map(make),
  solve(content, figure) {
    const [a, b, lo, hi] = read(
      content,
      /^서로 다른 세 자연수 중 두 수는 \$([1-9]\d?)\$[와과] \$([1-9]\d?)\$이고 나머지 한 수는 \$([1-9]\d?)\$부터 \$([1-9]\d{0,2})\$까지의 수이다\. 세 수에서 두 수씩 골라 만든 세 쌍 가운데 최소공배수가 그 쌍의 큰 수와 같은 쌍은 정확히 두 쌍이다\. 나머지 한 수로 가능한 수를 모두 찾아 그 합을 구하고, 빠짐없이 찾은 이유를 설명하시오\.$/,
      figure,
    ).map(Number);
    if (a === b) throw Error("서로 다른 수 확인");
    // Check each of the three unordered pairs directly, including the pair given in the stem.
    function hit(x: number, y: number) {
      let m = x;
      while (m % y !== 0) m += x;
      return m === Math.max(x, y);
    }
    const ok = range(lo, hi).filter(
      (x) =>
        x !== a &&
        x !== b &&
        [hit(a, b), hit(x, a), hit(x, b)].filter(Boolean).length === 2,
    );
    return result(ok);
  },
});
