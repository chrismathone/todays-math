import { eulReul, eunNeun } from "@/lib/middle/m2Josa";
import { advanced } from "../m1Bridge/advanced";
import { list, mark, read } from "../m1Medium/shared";
import { tuples } from "../middle/shared";
import type { ReasoningCase } from "../types";
import { factors, factorText } from "./arithmetic";

const givens = [
  [200, 10],
  [216, 6],
  [144, 6],
  [400, 20],
  [432, 6],
  [432, 18],
  [432, 12],
  [1296, 18],
  [864, 12],
  [864, 36],
  [2592, 54],
  [2592, 36],
  [2592, 108],
  [288, 12],
] as const;

const through = (from: number, to: number) =>
  Array.from({ length: to - from + 1 }, (_, i) => from + i);
function pick(values: number[], size: number): number[][] {
  if (size === 0) return [[]];
  return values.flatMap((v, i) =>
    pick(values.slice(i + 1), size - 1).map((tail) => [v, ...tail]),
  );
}

/** In increasing order of the first exponent, the second must strictly
 * decrease. The shorter list bounds the size and both bounds are attained. */
function side(p: number, q: number, xs: number[], ys: number[]) {
  const size = Math.min(xs.length, ys.length);
  const first = pick(xs, size),
    second = pick(ys, size).map((row) => row.reverse());
  const choices = first.flatMap((row) =>
    second.map((other) => row.map((x, i) => p ** x * q ** other[i])),
  );
  const numbers = xs.flatMap((x) =>
    ys.map((y) => `$(${x},${y})$${eunNeun(y)} $${p ** x * q ** y}$`),
  );
  const text = `이쪽에서 $${p}$의 개수로 가능한 값은 ${list(xs)}이고 $${q}$의 개수로 가능한 값은 ${list(ys)}이다. 각 짝에 해당하는 수를 쓰면 ${numbers.join(", ")}이다. 각 개수를 중복해서 쓸 수 없으므로 두 가짓수 $${xs.length}$과 $${ys.length}$ 중 작은 쪽인 $${size}$개까지만 고를 수 있다.`;
  const selections = `$${size}$개를 고를 때 $${p}$의 개수를 작은 순서로 고르는 방법은 ${tuples(first)}이고 $${q}$의 개수를 큰 순서로 고르는 방법은 ${tuples(second)}이다. 두 목록에서 하나씩 골라 같은 자리끼리 짝지으면 ${tuples(choices)}이므로 실제로 $${size}$개를 고를 수 있다.`;
  const conflict =
    xs.length > 1 || ys.length > 1
      ? { small: p ** xs[0] * q ** ys[0], factor: xs.length > 1 ? p : q }
      : null;
  return { size, choices, text, selections, conflict };
}

function make([greatest, required]: (typeof givens)[number]): ReasoningCase {
  const [[p, a], [q, b]] = factors(greatest);
  const [[, i], [, j]] = factors(required);
  const left = side(p, q, through(0, i - 1), through(j + 1, b));
  const right = side(p, q, through(i + 1, a), through(0, j - 1));
  const { small, factor } = (left.conflict ?? right.conflict)!;
  const large = small * factor;
  const size = left.size + right.size + 1;
  const groups = left.choices.flatMap((x) =>
    right.choices.map((y) => [...x, required, ...y].sort((x, y) => x - y)),
  );
  groups.sort((a, b) => {
    for (let k = 0; k < size; k++) if (a[k] !== b[k]) return a[k] - b[k];
    return 0;
  });
  const answer = `최대 $${size}$개, ${tuples(groups)}`;
  const example = [...left.choices[0], required, ...right.choices[0]];
  return {
    parameters: { greatest, required },
    branch:
      left.size === 1 && right.size === 1
        ? "양쪽에서 하나씩 선택"
        : left.size === 1 || right.size === 1
          ? "한쪽에서만 여러 수 선택"
          : "양쪽 모두에서 여러 수 선택",
    content: `두 자연수의 최대공약수는 $${greatest}$이다. 공약수 중에서 $${required}$${eulReul(required)} 반드시 포함하여 서로 다른 수를 고른다. 고른 수 중 어느 두 수도 한쪽이 다른 쪽의 약수가 되어서는 안 된다. 가장 많이 고를 때의 개수와 그때 고를 수 있는 묶음을 모두 구하고 그 이유를 설명하시오.`,
    answer,
    steps: [
      `두 수의 공약수는 $${greatest}=${factorText(greatest)}$의 약수 전체이다. 각 약수에 들어 있는 $${p}$와 $${q}$의 개수를 이 순서로 짝지어 나타내면 첫 수는 $0$부터 $${a}$까지, 둘째 수는 $0$부터 $${b}$까지이다. 소인수를 하나도 쓰지 않으면 그 개수는 $0$이다.`,
      `한 수의 두 개수가 다른 수의 두 개수보다 각각 작거나 같으면 부족한 소인수만 더 곱해 다른 수를 만들 수 있다. 따라서 앞의 수는 뒤의 수의 약수이다. 거꾸로 약수라면 어느 쪽 개수도 더 많을 수 없다.`,
      `그러므로 첫 개수가 같은 두 수는 함께 고를 수 없다. 첫 개수가 작은 순서로 놓으면 둘째 개수는 반드시 작아져야 한다. 둘째가 같거나 커지면 앞의 수가 뒤의 수의 약수가 되기 때문이다.`,
      `반드시 포함할 $${required}=${factorText(required)}$의 짝은 $(${i},${j})$이다. 이보다 앞에 놓을 수는 첫 개수가 $${i}$ 미만이고 둘째 개수가 $${j}$ 초과이다. 뒤에 놓을 수는 첫 개수가 $${i}$ 초과이고 둘째 개수가 $${j}$ 미만이다.`,
      `이 범위에 있어도 한꺼번에 다 고를 수는 없다. 예를 들어 $${small}$과 $${large}$은 각각 $${required}$과 함께 고를 수 있지만 $${small}\\times${factor}=${large}$이므로 둘을 함께 고를 수 없다.`,
      `먼저 $${required}$ 앞에 놓일 수를 살핀다. ${left.text}`,
      left.selections,
      `이제 $${required}$ 뒤에 놓일 수를 살핀다. ${right.text}`,
      right.selections,
      `앞쪽에서 고른 수와 뒤쪽에서 고른 수도 첫 개수와 둘째 개수의 대소가 서로 반대이므로 두 쪽을 자유롭게 합칠 수 있다. 따라서 가장 많이 고르면 $${left.size}+1+${right.size}=${size}$개이고 묶음은 $${left.choices.length}\\times${right.choices.length}=${groups.length}$가지이다.`,
      `예를 들어 ${list(example)}의 개수의 짝은 차례로 ${tuples(example.map((n) => [p, q].map((prime) => factors(n).find(([v]) => v === prime)?.[1] ?? 0)))}이다. 모두 $${greatest}$의 약수이고 $${required}$을 포함한다. 어느 두 짝에서도 첫 개수가 커지면 둘째 개수가 작아진다. 위의 모든 선택이 같은 규칙을 따르므로 약수 관계가 생기지 않는다.`,
      `각 묶음 안의 수를 작은 것부터 다시 쓰면 답은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `$${greatest}$의 약수 중 $${required}$과 함께 고를 수 있는 두 범위를 소인수 개수의 짝 $(${i},${j})$${eulReul(j)} 기준으로 구했다.`,
        `$${greatest}$의 약수를 소인수 $${p}$와 $${q}$의 개수로 나타냈다.`,
        `$${greatest}$의 약수 $${(a + 1) * (b + 1)}$개를 모두 적고 $${required}$ 자신을 따로 둔 뒤 그 약수나 배수인 나머지 수를 지웠다.`,
        `서로 다른 공약수라는 이유만으로 $${required}$과 그 약수 $${required / p}$를 같이 골랐다.`,
      ),
      mark(
        `첫 개수가 커질 때 둘째 개수가 작아져야 하므로 양쪽에서 많아야 $${left.size}$개, $${right.size}$개까지 가능하다고 설명했다.`,
        `소인수 $${p}$의 개수가 같은 두 수는 동시에 고를 수 없음을 보였다.`,
        `각 쪽에서 가짓수가 적은 소인수의 개수가 같은 수끼리 모아 각 무리에서 하나씩만 뽑을 수 있음을 보였다.`,
        `$${small}$과 $${large}$은 모두 $${required}$과 약수 관계가 없다는 이유로 $${large}\\div${small}=${factor}$인데도 함께 골랐다.`,
      ),
      mark(
        `양쪽의 모든 선택을 조합해 $${groups.length}$가지가 나오고 서로 다른 쪽의 두 수도 약수 관계가 아님을 보였다.`,
        `$${required}$을 포함하는 한 묶음 ${list(example)}을 동시에 고를 수 있음을 확인했다.`,
        `$${required}$과 함께 남을 수 있는 수를 두 개씩 비교한 뒤 서로 나누어떨어지지 않는 $${size}$개짜리 묶음만 빠짐없이 적었다.`,
        `같은 묶음의 순서만 바꾸어도 새 경우로 세어 $${groups.length}$가지보다 많이 셌다.`,
      ),
    ],
  };
}

export const commonChoices = advanced({
  id: "reasoning-m1-reach-common-choices",
  section: "공약수와 최대공약수",
  title: "공약수로 만든 묶음",
  insight:
    "공약수의 약수 관계를 두 소인수 개수의 대소 관계로 바꾼다. 꼭 골라야 하는 수 양쪽의 개수 한도를 따로 구하고 양쪽을 함께 고를 수 있음을 보여야 한다.",
  cases: givens.map(make),
  solve(content, figure) {
    const [greatest, required] = read(
      content,
      figure,
      /^두 자연수의 최대공약수는 \$([1-9]\d{0,3})\$이다\. 공약수 중에서 \$([1-9]\d{0,3})\$(?:을|를) 반드시 포함하여 서로 다른 수를 고른다\. 고른 수 중 어느 두 수도 한쪽이 다른 쪽의 약수가 되어서는 안 된다\. 가장 많이 고를 때의 개수와 그때 고를 수 있는 묶음을 모두 구하고 그 이유를 설명하시오\.$/,
    ).map(Number);
    if (greatest % required) throw Error("반드시 고를 수가 공약수가 아닙니다.");
    // Exhaust the divisor subsets in increasing order. Never infer the
    // bound from the number of prime powers or the author's partition.
    const pool: number[] = [];
    for (let d = 1; d <= greatest; d++)
      if (
        greatest % d === 0 &&
        (d === required || (d % required && required % d))
      )
        pool.push(d);
    const groups: number[][] = [];
    let max = 0;
    function collect(chosen: number[], rest: number[]) {
      if (chosen.length + rest.length < max) return;
      if (!rest.length) {
        if (!chosen.includes(required)) return;
        if (chosen.length > max) {
          groups.length = 0;
          max = chosen.length;
        }
        groups.push(chosen);
        return;
      }
      const [next, ...tail] = rest;
      collect(
        [...chosen, next],
        tail.filter((n) => n % next !== 0),
      );
      if (next !== required) collect(chosen, tail);
    }
    collect([], pool);
    return `최대 $${max}$개, ${tuples(groups)}`;
  },
});
