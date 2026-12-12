import type { ReasoningCase } from "../types";
import { fifth, range, list, mark, read } from "./common";
import { lcm } from "../upper/shared";
const facts = [
  [1, 5, 5, 9],
  [1, 5, 3, 5],
  [2, 5, 7, 9],
  [3, 7, 7, 9],
  [2, 7, 3, 5],
  [2, 7, 4, 7],
  [1, 7, 2, 5],
  [3, 5, 6, 7],
  [1, 5, 3, 7],
  [4, 7, 4, 5],
  [2, 7, 1, 2],
  [1, 7, 1, 3],
];
const frac = (a: number, b: number) => `$\\dfrac{${a}}{${b}}$`;
function make([a, b, c, d]: number[]): ReasoningCase {
  const rows = [];
  let winning: number[] = [];
  for (let n = 2; n <= 14; n++) {
    const base = lcm(lcm(b, d), n),
      unit = base / n;
    const low = (a * base) / b,
      high = (c * base) / d;
    const xs = range(1, n - 1).filter((i) => i * unit > low && i * unit < high);
    const keep = xs.filter((i) => lcm(i, n) === n * i);
    const bad = xs.filter((i) => !keep.includes(i));
    rows.push({ n, base, unit, low, high, xs, keep, bad });
    if (keep.length >= 2) {
      winning = keep;
      break;
    }
  }
  const n = rows.at(-1)!.n;
  const demo = rows.find((r) => r.xs.length >= 2 && r.keep.length < 2)!;
  if (!demo || !winning.length) throw Error("기약분수 조건을 확인합니다.");
  const fractions = winning.map((i) => frac(i, n)).join(", ");
  const answer = `분모 $${n}$, 기약분수 ${fractions}`;
  return {
    parameters: { a, b, c, d },
    branch: 2 * a < b && 2 * c > d ? "across-half" : "one-side",
    content: `${frac(a, b)}보다 크고 ${frac(c, d)}보다 작은 기약분수 중에서 분모가 같은 서로 다른 분수를 두 개 이상 고르려고 한다. 가능한 가장 작은 분모를 구하고, 그 분모로 고를 수 있는 기약분수를 모두 쓰시오. 더 작은 분모로는 고를 수 없는 이유도 설명하시오.`,
    answer,
    steps: [
      "두 수 사이의 분수는 모두 진분수이다. 분모를 차례로 늘려 가며 그 사이에 들어가는 분자를 찾는다. 분모가 $1$인 진분수는 없으므로 분모가 $2$인 경우부터 살핀다.",
      `예를 들어 분모가 $${demo.n}$인 경우, 두 끝의 분수와 비교하려는 분수를 모두 $${demo.base}$을 공통분모로 하여 통분한다. 양 끝의 수는 각각 ${frac(demo.low, demo.base)}, ${frac(demo.high, demo.base)}이다.`,
      `분모가 $${demo.n}$인 분수는 분모와 분자에 각각 $${demo.unit}$을 곱하면 된다. 통분한 분자가 $${demo.low}$보다 크고 $${demo.high}$보다 작은 $${demo.unit}$의 배수인 경우는 ${list(demo.xs.map((i) => i * demo.unit))}이다. 이를 $${demo.unit}$으로 나누면 처음 분자는 ${list(demo.xs)}이다.`,
      `여기서 약분할 수 있는 분수는 ${demo.bad.map((i) => frac(i, demo.n)).join(", ")}이다. 기약분수만 고르므로 이러한 분수는 제외한다. 약분한 뒤에는 분모가 $${demo.n}$이 아니므로 이 분모의 후보로 셀 수 없다.`,
      ...rows.map((r) => {
        const candidates = r.xs.length
          ? `사이에 들어가는 처음 분자는 ${list(r.xs)}`
          : "사이에 들어가는 분자는 없음";
        const result = r.keep.length
          ? `기약분수는 ${r.keep.map((i) => frac(i, r.n)).join(", ")}`
          : "기약분수는 없음";
        return `분모 $${r.n}$일 때 공통분모는 $${r.base}$이다. $${r.low}$와 $${r.high}$ 사이에서 $${r.unit}$의 배수를 고르면 ${candidates}이고, ${result}이다.`
          .replace("없음이고", "없고")
          .replace("없음이다.", "없다.");
      }),
      `분모가 $${n - 1}$일 때까지는 기약분수가 많아야 한 개이고 $${n}$일 때 처음으로 $${winning.length}$개가 된다. 따라서 구하는 답은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `공통분모로 통분하여 양 끝의 수를 제외한 분자를 찾는 방법을 설명한다.`,
        "두 기준 분수를 통분하거나 분모 하나를 골라 분자 범위를 찾는다.",
        "기준 분수를 각각 비교 대상과 따로 통분하여 두 조건을 검사한다.",
        "양 끝에 놓인 분수도 허용한다.",
      ),
      mark(
        `분모가 $${demo.n}$일 때 ${demo.bad.map((i) => frac(i, demo.n)).join(", ")} 등 약분되는 분수를 제외한다.`,
        "기약분수 조건을 언급하고 일부 후보만 검사한다.",
        "분모와 $1$ 이외의 공약수가 있는 분자를 먼저 빼고 남은 분수만 통분한다.",
        "약분한 결과를 원래 분모의 기약분수로 센다.",
      ),
      mark(
        `분모 $2$부터 $${n - 1}$까지는 두 개를 고를 수 없음을 보이고 분모 $${n}$에서 가능한 분수를 전부 찾는다.`,
        `분모 $${n}$의 적절한 두 분수를 찾았으나 그보다 작은 경우를 빠뜨린다.`,
        "각 분모에 대해 수직선에서 두 기준 사이에 놓이는 눈금 중 약분되지 않는 것을 센다.",
        "두 분수가 있어도 분모가 서로 다른 경우를 허용한다.",
      ),
    ],
  };
}
export const fractionFamily = fifth({
  id: "reasoning-g5-first-denominator",
  section: "1-4-4 분수의 크기 비교",
  title: "두 기약분수를 처음 고를 수 있는 분모",
  insight:
    "같은 간격의 분수 중 양쪽 경계에 걸친 수를 제외하고 약분이 되는 분수를 다시 걸러야 가장 작은 분모가 확정된다.",
  cases: facts.map(make),
  solve(content, figure) {
    const [a, b, c, d] = read(
      content,
      /^\$\\dfrac\{([1-9])\}\{([1-9]\d?)\}\$보다 크고 \$\\dfrac\{([1-9])\}\{([1-9]\d?)\}\$보다 작은 기약분수 중에서 분모가 같은 서로 다른 분수를 두 개 이상 고르려고 한다\. 가능한 가장 작은 분모를 구하고, 그 분모로 고를 수 있는 기약분수를 모두 쓰시오\. 더 작은 분모로는 고를 수 없는 이유도 설명하시오\.$/,
      figure,
    ).map(Number);
    if (a >= b || c >= d || a * d >= b * c) throw Error("기준 분수 오류");
    const seen: string[] = [];
    for (let n = 2; n <= 60; n++) {
      const answers: string[] = [];
      for (let i = 1; i < n; i++) {
        if (i * b <= a * n || i * d >= c * n) continue;
        // Reduced if this value never appeared with a smaller denominator.
        const old = seen.some((k) => {
          const [x, y] = k.split("/").map(Number);
          return x * n === y * i;
        });
        if (!old) {
          answers.push(frac(i, n));
          seen.push(`${i}/${n}`);
        }
      }
      if (answers.length >= 2)
        return `분모 $${n}$, 기약분수 ${answers.join(", ")}`;
    }
    throw Error("검산 범위를 벗어났습니다.");
  },
});
