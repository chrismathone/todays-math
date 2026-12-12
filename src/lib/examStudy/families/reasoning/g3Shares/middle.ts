import type { ReasoningCase } from "../types";
import {
  decimal,
  decimalOrder,
  list,
  mark,
  n,
  range,
  read,
  requireGivens,
  shares,
} from "./common";

// Distinct digit gaps even after reflecting a row or transposing the two
// places. In the second half the endpoints change sides under the faulty rule.
const ends: readonly (readonly [number, number])[] = [
  [42, 63],
  [85, 98],
  [18, 59],
  [23, 38],
  [16, 77],
  [13, 35],
  [56, 88],
  [43, 67],
  [37, 65],
  [78, 94],
  [16, 64],
  [38, 52],
  [15, 83],
  [48, 75],
  [15, 52],
  [28, 53],
];

function make([start, end]: readonly [number, number]): ReasoningCase {
  const left = Math.floor(start / 10),
    right = Math.floor(end / 10);
  const a = start % 10,
    b = end % 10;
  const same = a < b;
  const first = decimal(start),
    last = decimal(end);
  const low = Math.min(a, b),
    high = Math.max(a, b);
  const xs = range(same ? left : left + 1, same ? right : right - 1);
  const ys = range(same ? low : low + 1, same ? high : high - 1);
  const accepted = xs
    .flatMap((x) => ys.map((y) => x * 10 + y))
    .filter((v) => v !== start && v !== end);
  const answer = accepted.map(decimal).join(", ");
  const test = accepted[0];
  const tx = Math.floor(test / 10),
    ty = test % 10;
  const wrongLow = same ? left : right,
    wrongHigh = same ? right : left;
  const proof = (
    x: number,
    y: number,
    lo: number,
    hi: number,
    lower: number,
    upper: number,
  ) =>
    x === lo
      ? `첫 비교에서 ${lo}로 같을 때 ${n(`${lower}<${y}`)}이고, 다른 쪽과는 ${n(`${x}<${hi}`)}이다.`
      : x === hi
        ? `한쪽과는 ${n(`${lo}<${x}`)}이고, 첫 비교에서 ${hi}로 같을 때 ${n(`${y}<${upper}`)}이다.`
        : `${n(`${lo}<${x}<${hi}`)}이므로 첫 비교만으로 가운데에 놓인다.`;
  return {
    parameters: { start, end },
    branch: same ? "끝의 숫자와 같을 때도 가능" : "양쪽 끝의 숫자를 모두 제외",
    content: `소수점 양쪽에 숫자가 하나씩인 서로 다른 세 수 중 두 수는 ${first}와 ${last}입니다. 작은 수부터 놓으면 나머지 한 수가 가운데입니다. 소수점 오른쪽 숫자부터 비교하고 같을 때만 왼쪽을 비교해 놓아도 그 수가 가운데입니다. 나머지 한 수로 가능한 수를 모두 쓰고 그 이유를 설명하세요.`,
    answer,
    steps: [
      `바르게 비교할 때에는 소수점 왼쪽 숫자를 먼저 보고 같을 때 오른쪽 숫자를 본다. ${n(`${left}<${right}`)}이므로 ${first}가 ${last}보다 작다. 가운데 수의 왼쪽 숫자가 ${left}보다 작거나 ${right}보다 크면 이 두 수 사이에 올 수 없다.`,
      `오른쪽부터 비교하면 ${n(`${low}<${high}`)}이므로 ${same ? first : last}가 앞에, ${same ? last : first}가 뒤에 온다. 이때 가운데 수의 오른쪽 숫자는 ${low}부터 ${high}까지 중 하나이다.`,
      ...(same
        ? [
            `왼쪽이 ${left}이면 오른쪽이 ${a}보다 커야 하고, 왼쪽이 ${right}이면 오른쪽이 ${b}보다 작아야 한다. 오른쪽을 ${a}부터 ${b}까지만 쓰므로 ${first}와 ${last} 자체만 빼면 두 조건이 모두 맞는다.`,
            `오른쪽부터 볼 때도 오른쪽이 ${a}이면 왼쪽이 ${left}보다 크고, 오른쪽이 ${b}이면 왼쪽이 ${right}보다 작다. 그 밖에는 오른쪽 숫자만으로 가운데임을 알 수 있다.`,
          ]
        : [
            `왼쪽이 ${left}이면 ${first}보다 크려면 오른쪽이 ${a}보다 커야 하지만 ${a}까지만 쓸 수 있다. 왼쪽이 ${right}이면 ${last}보다 작으려면 오른쪽이 ${b}보다 작아야 하지만 ${b}부터만 쓸 수 있다.`,
            `오른쪽이 ${b}이면 오른쪽부터 볼 때 ${last} 뒤에 오려면 왼쪽이 ${right}보다 커야 한다. 오른쪽이 ${a}이면 ${first} 앞에 오려면 왼쪽이 ${left}보다 작아야 한다. 둘 다 불가능하므로 양쪽 모두 끝의 숫자를 뺀다.`,
          ]),
      `따라서 왼쪽에는 ${list(xs)}, 오른쪽에는 ${list(ys)}을 쓸 수 있다. ${same ? `두 자리의 숫자를 하나씩 골라 ${first}와 ${last}만 빼면` : "어떻게 짝지어도 각 자리의 숫자가 두 끝의 숫자 사이에 있으므로"} 어느 쪽부터 보아도 가운데에 온다.`,
      `실제로 ${decimal(test)}을 왼쪽부터 비교하면 ${proof(tx, ty, left, right, a, b)} 오른쪽부터 비교하면 ${proof(ty, tx, low, high, wrongLow, wrongHigh)}`,
      `왼쪽 숫자가 작은 것부터 짝을 빠짐없이 적으면 가능한 수는 ${answer}이다.`,
    ],
    methods: [
      mark(
        `바른 비교에서 왼쪽은 ${left}부터 ${right}까지, 다른 비교에서 오른쪽은 ${low}부터 ${high}까지로 좁힌다.`,
        `왼쪽이 ${left}보다 작으면 ${first}보다 작아짐을 설명한다.`,
        `소수점 왼쪽과 오른쪽을 바꾸어 쓴 수로 두 번째 순서를 정한 다음 원래 자리로 돌린다.`,
        `오른쪽부터 볼 때도 왼쪽 숫자 ${left}와 ${right}로 먼저 순서를 정한다.`,
      ),
      mark(
        same
          ? `끝의 숫자와 한 자리가 같을 때 다른 자리를 비교하여 ${first}와 ${last}만 뺀다.`
          : `두 끝의 순서가 뒤바뀌므로 어느 한 자리라도 끝의 숫자와 같으면 안 되는 까닭을 밝힌다.`,
        `왼쪽이 ${left}이면 오른쪽이 ${a}보다 커야 함을 보인다.`,
        `왼쪽 숫자를 줄마다 하나씩 정해 적고, 오른쪽부터 비교했을 때 어느 두 수 사이에 놓이는지 직접 검사한다.`,
        same
          ? `왼쪽이나 오른쪽이 ${first}와 한 자리라도 같으면 모두 뺀다.`
          : `왼쪽이 ${left}이고 오른쪽이 ${b}인 수를 가운데 놓는다.`,
      ),
      mark(
        `왼쪽 ${xs.length}가지와 오른쪽 ${ys.length}가지를 짝지어 ${accepted.length}개의 수가 두 순서에 모두 맞음을 설명한다.`,
        `${decimal(test)}을 두 방법으로 비교해 모두 가운데임을 확인한다.`,
        `바르게 놓았을 때 ${first}와 ${last} 사이에 오는 소수를 먼저 모두 쓰고 오른쪽을 먼저 보는 순서에서 가운데인 것만 표시한다.`,
        `${decimal(test)} 한 가지만 보이고 다른 수를 확인하지 않는다.`,
      ),
    ],
  };
}

export const middle = shares({
  id: "reasoning-g3-shares-middle",
  section: decimalOrder,
  difficulty: "심화중",
  title: "두 번 모두 가운데 놓인 소수",
  insight:
    "어느 자리부터 보느냐에 따라 양 끝의 순서가 바뀔 수 있다. 한쪽 자리의 숫자가 같은 경우를 양쪽에서 살펴야 한다.",
  cases: ends.map(make),
  solve(content, figure) {
    const [a, b] = read(
      content,
      figure,
      /^소수점 양쪽에 숫자가 하나씩인 서로 다른 세 수 중 두 수는 \$(\d\.[1-9])\$(?:과|와) \$(\d\.[1-9])\$입니다\. 작은 수부터 놓으면 나머지 한 수가 가운데입니다\. 소수점 오른쪽 숫자부터 비교하고 같을 때만 왼쪽을 비교해 놓아도 그 수가 가운데입니다\. 나머지 한 수로 가능한 수를 모두 쓰고 그 이유를 설명하세요\.$/,
    );
    requireGivens(a !== b);
    const reverse = (v: string) => v[2] + v[0];
    const values: string[] = [];
    // Actually sort the three printed decimals twice. All strings have
    // exactly one digit in each place, so lexicographic order is exact.
    for (let i = 0; i < 100; i++) {
      const value = `${Math.floor(i / 10)}.${i % 10}`;
      if (value === a || value === b) continue;
      const row = [a, value, b];
      if (
        row.sort()[1] === value &&
        row.map(reverse).sort()[1] === reverse(value)
      )
        values.push(n(value));
    }
    requireGivens(values.length > 0);
    return values.join(", ");
  },
});
