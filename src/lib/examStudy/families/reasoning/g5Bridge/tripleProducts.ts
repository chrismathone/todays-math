import type { ReasoningCase } from "../types";
import {
  fifth,
  list,
  mark,
  pairs,
  range,
  read,
  requireList,
  tuple,
} from "../g5Depth/common";
import { firstCommon } from "./common";

type ProductClues = [total: number, a: number, b: number];
const clues: ProductClues[] = [
  [17, 2, 3],
  [20, 2, 3],
  [22, 2, 3],
  [28, 3, 4],
  [29, 2, 5],
  [32, 2, 5],
  [23, 2, 5],
  [25, 3, 4],
  [27, 2, 5],
  [29, 2, 7],
  [31, 2, 7],
  [32, 3, 5],
];

function division(n: number, d: number) {
  const rest = n % d;
  return `${n}=${d}\\times${Math.floor(n / d)}${rest ? `+${rest}` : ""}`;
}

// A fixed first entry and the sum leave just one free choice, the middle entry.
function middleOptions(x: number, total: number, unit: number) {
  const left = total - x;
  const high = Math.floor((left - 1) / 2);
  const start = x * (x + 1);
  const end = x * high;
  const lowFactor = Math.ceil(start / unit);
  const highFactor = Math.floor(end / unit);
  const products = range(lowFactor, highFactor).map((i) => i * unit);
  const options = products.filter((n) => n % x === 0).map((n) => n / x);
  const reason = products.length
    ? `이 범위에 있는 $${unit}$의 배수는 ${list(products)}이다. ${products.map((p) => `$${division(p, x)}$`).join(", ")}이므로 ${options.length ? `가운데 수로 가능한 값은 ${list(options)}이다.` : "나누어떨어지는 경우가 없다."}`
    : `$${unit}\\times${highFactor}=${highFactor * unit}<${start}$이고 $${unit}\\times${lowFactor}=${lowFactor * unit}>${end}$이므로 이 사이에 $${unit}$의 배수는 없다.`;
  const line = `첫 수가 $${x}$이면 나머지 두 수의 합은 $${total}-${x}=${left}$이다. 가운데 수는 $${x + 1}$ 이상이고 $${high}\\times2=${2 * high}<${left}$이지만 $${high + 1}\\times2=${2 * high + 2}$는 $${left}$ 이상이므로 $${high}$ 이하이다. 따라서 첫 수와 가운데 수의 곱은 $${x}\\times${x + 1}=${start}$ 이상 $${x}\\times${high}=${end}$ 이하이다. ${reason}`;
  return { line, triples: options.map((y) => [x, y, left - y]) };
}

function make([total, a, b]: ProductClues): ReasoningCase {
  const { first: unit, proof } = firstCommon(a, b);
  const max = Math.floor((total - 3) / 3);
  const starts = range(1, max);
  const heads = starts.filter((x) => (x * (total - x)) % unit === 0);
  const groups = heads.map((x) => middleOptions(x, total, unit));
  const choices = groups.flatMap((group) => group.triples);
  const good = choices.filter(([, y, z]) => (y * z) % unit === 0);
  const bad = choices.find(([, y, z]) => (y * z) % unit !== 0)!;
  const answer = pairs(good);
  const [x, y, z] = good[0];
  return {
    parameters: { total, a, b },
    branch: groups.some((group) => !group.triples.length)
      ? "missing-middle"
      : "last-product",
    content: `서로 다른 세 자연수의 합은 $${total}$이다. 이 중 어느 두 수를 골라 곱해도 그 곱은 $${a}$의 배수이면서 $${b}$의 배수이다.\n\n조건에 맞는 세 수를 작은 수부터 한 조로 묶어 모두 쓰고, 빠진 경우가 없는 이유를 설명하시오.`,
    answer,
    steps: [
      `어느 두 수의 곱이든 $${a}$과 $${b}$의 공배수여야 한다. ${proof} 따라서 세 쌍의 곱은 모두 최소공배수 $${unit}$의 배수여야 한다.`,
      `세 수를 작은 수부터 나열한다. 첫 수가 $${max + 1}$ 이상이면 나머지 두 수는 아무리 작아도 $${max + 2}$와 $${max + 3}$이다. 이때도 $${max + 1}+${max + 2}+${max + 3}=${3 * max + 6}>${total}$이므로 첫 수는 $1$부터 $${max}$까지만 살피면 된다.`,
      `첫 수를 나머지 두 수에 각각 곱한 뒤 더하면, 첫 수에 나머지 두 수의 합을 곱한 것과 같다. 두 곱이 모두 $${unit}$의 배수라면 더한 값도 $${unit}$씩 묶을 수 있다. 따라서 첫 수에 $${total}$에서 첫 수를 뺀 값을 곱하여 $${unit}$의 배수가 되는지 확인한다.`,
      `첫 수가 $1$부터 $${max}$까지일 때 차례로 계산하면 ${starts.map((n) => `$${n}\\times(${total}-${n})=${n}\\times${total - n}=${division(n * (total - n), unit)}$`).join(", ")}이다. 따라서 첫 수는 ${list(heads)} 중 하나이다.`,
      "가운데 수는 첫 수보다 크고 마지막 수보다 작다. 그러므로 가운데 수의 두 배는 가운데 수와 마지막 수의 합보다 작아야 한다. 이 범위에서 첫 수와 가운데 수의 곱이 될 수 있는 공배수를 찾고 첫 수로 나눈다.",
      ...groups.map((group) => group.line),
      `가운데 수가 정해지면 합에서 앞의 두 수를 빼서 마지막 수를 구할 수 있다. 세 쌍의 곱을 모두 확인한다.`,
      ...choices.map(
        ([p, q, r]) =>
          `마지막 수는 $${total}-${p}-${q}=${r}$이다. 이때 ${tuple([p, q, r])}에서 $${p}\\times${q}=${division(p * q, unit)}$, $${p}\\times${r}=${division(p * r, unit)}$, $${q}\\times${r}=${division(q * r, unit)}$이다. ${(q * r) % unit ? `마지막 곱은 $${(q * r) % unit}$이 남으므로 제외한다.` : `세 곱이 모두 $${unit}$의 배수이고 $${p}+${q}+${r}=${total}$이므로 조건에 맞는다.`}`,
      ),
      `첫 수와 가운데 수의 범위를 빠짐없이 확인했고 마지막 수는 하나로 정해진다. 따라서 가능한 조는 ${answer}이다.`,
    ],
    methods: [
      mark(
        `세 곱이 모두 $${unit}$의 배수임을 보이고 합과 서로 다른 자연수 조건에서 첫 수를 $${max}$ 이하로 제한한다.`,
        `$${a}$과 $${b}$의 최소공배수 $${unit}$만 찾거나 첫 수가 $${max + 1}$ 이상일 수 없음만 보인다.`,
        `첫 수가 $${max + 1}$이면 그 수를 세 번 더한 값에 적어도 $1+2=3$을 더해야 한다고 설명한다.`,
        `세 수 자체가 모두 $${unit}$의 배수여야 한다고 생각해 ${tuple([x, y, z])}를 놓친다.`,
      ),
      mark(
        `첫 수가 들어 있는 두 곱의 합으로 ${list(heads)}만 남기고 가운데 수의 범위와 곱을 따져 ${pairs(choices)}를 모두 만든다.`,
        `첫 수 $${x}$에서 나머지 두 수의 합 $${total - x}$을 구하고 가운데 수의 일부를 찾는다.`,
        `첫 수를 $1$부터 $${max}$까지 바꾸며 남은 합을 서로 다른 두 수로 나누어 놓고, 두 수가 모두 첫 수보다 큰 조에서 곱을 조사한다.`,
        `가운데 수를 남은 합의 절반으로 정해 뒤의 두 수가 같아지는 경우를 허용한다.`,
      ),
      mark(
        `${tuple(bad)}에서 $${bad[1]}\\times${bad[2]}=${bad[1] * bad[2]}$이 공배수가 아니므로 이 조를 제외한다. 나머지 조도 세 쌍의 곱과 합을 확인한다.`,
        `${tuple([x, y, z])}의 세 곱을 바르게 확인했으나 제외한 조의 근거를 쓰지 않는다.`,
        `각 조의 세 곱을 $${a}$과 $${b}$로 각각 나누어 나머지가 하나라도 생기는 조를 지운다.`,
        `${tuple(bad)}에서 첫 수가 들어 있는 두 곱만 확인하고 조 전체를 답에 넣는다.`,
      ),
    ],
  };
}

export const tripleProducts = fifth({
  id: "reasoning-g5-bridge-triple-products",
  section: "1-2-5 공배수와 최소공배수",
  title: "세 자연수로 만든 조",
  insight:
    "두 곱의 합을 이용해 가장 작은 수를 좁힌 뒤 나머지 두 수의 순서와 곱을 따져야 한다. 앞의 두 곱이 공배수여도 마지막 곱이 공배수가 되지 않을 수 있다.",
  cases: clues.map(make),
  solve(content, figure) {
    const [total, a, b] = read(
      content,
      /^서로 다른 세 자연수의 합은 \$([1-9]\d?)\$이다\. 이 중 어느 두 수를 골라 곱해도 그 곱은 \$([1-9]\d?)\$의 배수이면서 \$([1-9]\d?)\$의 배수이다\.\n\n조건에 맞는 세 수를 작은 수부터 한 조로 묶어 모두 쓰고, 빠진 경우가 없는 이유를 설명하시오\.$/,
      figure,
    ).map(Number);
    const result: number[][] = [];
    for (let x = 1; x < total; x++) {
      for (let y = x + 1; y < total - x; y++) {
        const z = total - x - y;
        if (
          y < z &&
          [x * y, y * z, z * x].every((n) => n % a === 0 && n % b === 0)
        )
          result.push([x, y, z]);
      }
    }
    return pairs(requireList(result));
  },
});
