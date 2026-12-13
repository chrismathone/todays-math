import type { ReasoningCase, ReasoningFamily } from "../types";
import {
  multiplication,
  nonempty,
  numbers,
  range,
  read,
  times,
} from "./shared";

type Board = readonly [
  base: number,
  factors: readonly number[],
  subtractions: number | null,
  forbidden: number | null,
  different: boolean,
];
const boards: readonly Board[] = [
  [216, [51, 64, 82], null, null, false],
  [148, [22, 58, 77], null, 6, false],
  [357, [12, 39, 66], null, null, true],
  [187, [27, 54, 72], 1, null, false],
  [329, [22, 27, 43], 1, 5, false],
  [451, [41, 46, 54], 1, null, true],
  [263, [34, 61, 64], 2, null, false],
  [508, [14, 34, 69], 2, 9, false],
  [394, [19, 33, 69], 2, null, true],
  [156, [66, 67, 72, 77], 1, null, false],
  [437, [22, 31, 32, 33], 1, 9, false],
  [271, [15, 45, 52, 75], 1, null, true],
  [119, [62, 67, 78, 81], 2, null, false],
  [238, [38, 62, 73, 82], 2, 9, false],
  [304, [38, 45, 48, 76], 2, null, true],
  [345, [41, 45, 51, 81], 3, null, false],
  [182, [27, 32, 63, 77], 3, 6, false],
  [627, [14, 44, 58, 59], 3, null, true],
];

const tuple = (values: readonly number[]) => `$(${values.join(", ")})$`;

function make([
  base,
  factors,
  subtractions,
  forbidden,
  different,
]: Board): ReasoningCase {
  const options = factors.map((m) =>
    [false, true].map((sub) => {
      const left = Math.floor(m / 10) + (sub ? 1 : 0),
        right = sub ? 10 - (m % 10) : m % 10;
      const reject =
        left === right && different
          ? "같은 수를 두 번 쓰므로"
          : forbidden === left || forbidden === right
            ? `적을 수 없는 ${forbidden}배가 들어가므로`
            : "";
      const expression = `$${m}=${10 * left}${sub ? "-" : "+"}${right}$`;
      const work = `${expression}에는 ${left}배와 ${right}배가 필요하다.${reject ? ` ${reject} 이 방법을 제외한다.` : ""}`;
      return { m, left, right, sub, reject, work };
    }),
  );
  type Choice = (typeof options)[number][number];
  let routes: Choice[][] = [[]];
  for (const optionsForOne of options) {
    routes = routes.flatMap((route) =>
      optionsForOne.filter((x) => !x.reject).map((x) => [...route, x]),
    );
  }
  const alternatives = routes.flatMap((route) => {
    const minus = route.filter((x) => x.sub).map((x) => x.m);
    if (subtractions !== null && minus.length !== subtractions) return [];
    const digits = Array.from(
      new Set(route.flatMap((x) => [x.left, x.right])),
    ).sort((a, b) => a - b);
    const where =
      minus.length === 0
        ? "모두 더하면"
        : minus.length === factors.length
          ? "모두 빼면"
          : `${numbers(minus)}을 곱할 때만 빼면`;
    return [
      {
        digits,
        route,
        summary: `${where} 필요한 줄은 ${numbers(digits)}배로 모두 ${digits.length}줄이다.`,
      },
    ];
  });
  const min = Math.min(...alternatives.map((a) => a.digits.length));
  const winners = alternatives
    .filter(
      (c, i) =>
        c.digits.length === min &&
        alternatives.findIndex((a) => String(c.digits) === String(a.digits)) ===
          i,
    )
    .sort((a, b) => a.digits.join("").localeCompare(b.digits.join("")));
  const waste = alternatives.find((a) => a.digits.length > min);
  if (!waste || !winners.length) throw new Error("줄 수를 비교할 수 없습니다.");
  const answer = winners
    .map((w) => tuple(w.digits.map((d) => d * base)))
    .join(", ");
  const proof = winners.flatMap((w) => {
    const calculations = w.route.map(
      ({ m, left, right, sub }) =>
        `$${base}\\times${m}=${base * left * 10}${sub ? "-" : "+"}${base * right}=${base * m}$`,
    );
    return [
      `${numbers(w.digits)}배를 적으면 ${w.digits.map((d) => times(base, d)).join(", ")}이다.`,
      `먼저 고른 수의 끝에 0을 붙여 계산하면 ${calculations.join(", ")}이다.${subtractions !== null ? ` 뺄셈도 정확히 ${subtractions}번이다.` : ""}`,
    ];
  });
  const first = winners[0].route[0];
  const which = ["", "한", "두", "세"];
  return {
    parameters: { base, factors, subtractions, forbidden, different },
    branch:
      subtractions === null
        ? "free"
        : subtractions * 2 === factors.length
          ? "balanced"
          : subtractions * 2 > factors.length
            ? "mostly-minus"
            : "mostly-plus",
    content: `${base}에 ${numbers(factors)}을 각각 곱하려고 합니다. ${base}의 1배부터 9배까지 중 몇 개를 골라 한 줄에 하나씩 적습니다. 적은 수 하나의 끝에 0을 하나 붙인 뒤 적은 수 하나를 더하거나 빼서 각 곱을 만듭니다. 줄은 다시 쓸 수 있습니다. ${different ? "한 곱 안에서는 서로 다른 두 수를 골라야 합니다." : "한 곱 안에서도 같은 수를 두 번 골라도 됩니다."}${forbidden ? ` ${base}의 ${forbidden}배는 적을 수 없습니다.` : ""}${subtractions !== null ? ` 뺄셈은 모두 합해 꼭 ${which[subtractions]} 번 씁니다.` : ""} 줄 수가 가장 적을 때 적을 수들의 모임을 모두 구하고 더 줄일 수 없는 까닭을 설명하세요.`,
    answer,
    steps: [
      `모두 ${base}에 곱하므로 먼저 ${base}의 몇 배인지로 비교한다. 끝에 0을 하나 붙이면 10배가 되므로 ${first.left}배는 ${times(first.left, 10)}배가 된다. 여기에 더하거나 뺄 수 있는 양은 ${base}의 1배부터 9배까지이다.`,
      `따라서 각 두 자리 수를 바로 아래의 몇십에 일의 자리 숫자를 더하거나 바로 위의 몇십에서 모자라는 수를 빼서 만든다. 그보다 먼 몇십은 9를 더하거나 빼도 닿지 않는다.`,
      ...options.map((pair) => pair.map((x) => x.work).join(" ")),
      `${subtractions === null ? "각 곱에서 쓸 수 있는 계산 방법을 하나씩 고른다." : `뺄셈을 쓸 곱 ${subtractions}개를 고르면 나머지는 덧셈으로 정해진다.`} 필요한 줄을 몇 배인지로 나타내고 여러 번 쓰는 줄은 한 번만 센다.`,
      ...alternatives.map((x) => x.summary),
      `그 밖의 방법은 없으므로 적어도 ${min}줄이 필요하다. 실제로 이 줄들만으로 모든 곱을 만드는지 확인한다.`,
      ...proof,
      `따라서 가장 적은 ${min}줄에 적을 수들의 모임은 ${answer}이다.`,
    ],
    methods: [
      {
        full: `${first.m}을 포함한 모든 두 자리 수에서 바로 아래와 위의 몇십을 살피고 쓸 수 없는 방법을 가려낸다.`,
        partial: `${first.m}을 ${10 * first.left}${first.sub ? "에서" : "에"} ${first.right}을 ${first.sub ? "빼서" : "더해서"} 만들 수 있음을 보인다.`,
        alternative: `${base}의 10배부터 90배까지 10배씩 늘려 각 곱과의 차가 적을 수 있는 한 줄과 같은지 살핀다.`,
        error: `${first.m}을 만들 때 ${first.left}배 대신 ${10 * first.left}배인 줄을 따로 적어야 한다고 본다.`,
      },
      {
        full: `허용된 ${alternatives.length}가지에서 중복되는 줄은 한 번씩만 세어 최소 ${min}줄과 해당하는 모든 모임을 찾는다.`,
        partial: `${numbers(winners[0].digits)}배로 만들지만 줄을 더 줄일 수 없는 이유를 설명하지 못한다.`,
        alternative: `쓸 수 있는 줄을 한 줄부터 ${min}줄까지 골라 경우마다 만들 수 있는 곱을 조사하고 ${numbers(factors)}을 각각 곱한 값이 모두 나오는지 살핀다.`,
        error: `${numbers(waste.digits)}배로도 만들 수 있으므로 ${waste.digits.length}줄이 최소라고 판단한다.`,
      },
      {
        full: `${answer}에서 각 곱에 쓴 두 줄과 덧셈 또는 뺄셈을 밝혀 조건에 맞는지 확인한다.`,
        partial: `${times(base, first.left)}을 구해 왼쪽 줄의 끝에 0을 붙여 쓸 수 있음을 보인다.`,
        alternative: `각 곱을 먼저 구한 뒤 ${base * first.m}에서 ${base * first.right}을 ${first.sub ? "더하면" : "빼면"} ${base * first.left * 10}이 되는 것처럼 거꾸로 확인한다.`,
        error: `${base * first.left}의 끝에 0을 붙이지 않고 그대로 ${base * first.right}과 계산한다.`,
      },
    ],
  };
}

export const scratchRows: ReasoningFamily = {
  id: "reasoning-g4-shared-rows",
  grade: "초4",
  section: multiplication,
  title: "여러 곱셈에 함께 쓰는 가장 적은 계산 줄",
  difficulty: "심화상",
  insight:
    "한 곱에서 바로 위의 몇십을 쓰면 다른 곱의 부분 곱을 다시 쓸 수 있다. 각 곱을 따로 계산할 때 놓치는 공통 줄을 찾아 전체에서 필요한 줄 수를 비교한다.",
  cases: boards.map(make),
  solve(content, figure) {
    const [base, list, reuse, forbidden, count] = read(
      content,
      figure,
      /^([^\s]+)에 ((?:\$[1-9][1-9]\$, ){2,3}\$[1-9][1-9]\$)[을를] 각각 곱하려고 합니다\. \1의 \$1\$배부터 \$9\$배까지 중 몇 개를 골라 한 줄에 하나씩 적습니다\. 적은 수 하나의 끝에 \$0\$을 하나 붙인 뒤 적은 수 하나를 더하거나 빼서 각 곱을 만듭니다\. 줄은 다시 쓸 수 있습니다\. (한 곱 안에서는 서로 다른 두 수를 골라야 합니다|한 곱 안에서도 같은 수를 두 번 골라도 됩니다)\.(?: \1의 \$([1-9])\$배는 적을 수 없습니다\.)?(?: 뺄셈은 모두 합해 꼭 (한|두|세) 번 씁니다\.)? 줄 수가 가장 적을 때 적을 수들의 모임을 모두 구하고 더 줄일 수 없는 까닭을 설명하세요\.$/,
    );
    if (!/^\$[1-9]\d\d\$$/.test(base)) throw new Error("처음 수를 확인하세요.");
    const original = Number(base.slice(1, -1));
    const products = list
      .split(", ")
      .map((m) => original * Number(m.slice(1, -1)));
    if (new Set(products).size !== products.length)
      throw new Error("같은 곱이 겹칩니다.");
    const required = ["", "한", "두", "세"].indexOf(count);
    let best = 10;
    const answers: string[] = [];
    // Search the actual written values. For each product track all attainable
    // counts of subtractions rather than assuming one decomposition per row set.
    for (let mask = 1; mask < 512; mask++) {
      const rows = range(1, 9)
        .filter((d) => (mask & (1 << (d - 1))) !== 0)
        .map((d) => d * original);
      if (
        rows.length > best ||
        (forbidden && mask & (1 << (Number(forbidden) - 1)))
      )
        continue;
      let counts = new Set([0]);
      for (const product of products) {
        const next = new Set<number>();
        for (const left of rows)
          for (const right of rows) {
            if (reuse.includes("서로 다른") && left === right) continue;
            const shifted = Number(`${left}0`);
            if (shifted + right === product) counts.forEach((c) => next.add(c));
            if (shifted - right === product)
              counts.forEach((c) => next.add(c + 1));
          }
        counts = next;
        if (!counts.size) break;
      }
      if (!counts.size || (required >= 0 && !counts.has(required))) continue;
      if (rows.length < best) answers.length = 0;
      best = rows.length;
      answers.push(tuple(rows));
    }
    return nonempty(answers)
      .sort((a, b) => a.localeCompare(b, "en", { numeric: true }))
      .join(", ");
  },
};
