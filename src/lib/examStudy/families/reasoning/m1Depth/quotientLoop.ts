import { eulReul, iGa } from "@/lib/middle/m2Josa";
import { fraction, gcd, tuples } from "../middle/shared";
import type { ReasoningCase, ReasoningFamily } from "../types";
import { operand, read } from "./shared";

type Ratio = readonly [numerator: number, denominator: number];

// Only the first entry and the three surviving quotients are supplied.
// Each row uses different magnitudes even after taking reciprocals.
const rows: readonly [number, Ratio, Ratio, Ratio][] = [
  [5, [-1, 2], [4, 5], [5, 4]],
  [-4, [-2, 1], [3, 4], [4, 3]],
  [4, [-2, 1], [-2, 3], [-1, 2]],
  [-8, [-3, 1], [-4, 3], [-1, 3]],
  [3, [-3, 2], [-2, 3], [-1, 3]],
  [-8, [-5, 2], [-2, 1], [-2, 5]],
  [3, [-3, 2], [-2, 3], [-1, 5]],
  [-6, [-3, 2], [-4, 3], [-2, 3]],
  [10, [-5, 3], [-3, 5], [-1, 2]],
  [-4, [-5, 2], [-3, 2], [-2, 5]],
  [12, [-3, 2], [-2, 3], [4, 5]],
  [-12, [-2, 1], [-6, 5], [-1, 2]],
  [2, [-4, 1], [-1, 4], [2, 3]],
  [-6, [-3, 1], [5, 6], [6, 5]],
  [6, [-3, 1], [-1, 3], [2, 5]],
];

function reduce(n: number, d: number): Ratio {
  const common = gcd(Math.abs(n), Math.abs(d)) * Math.sign(d);
  return [n / common, d / common];
}

function inverse([n, d]: Ratio): Ratio {
  return reduce(d, n);
}
function print([n, d]: Ratio): string {
  return (n < 0 ? "-" : "") + fraction(Math.abs(n), d);
}
function factor(r: Ratio): string {
  return r[0] < 0 ? `(${print(r)})` : print(r);
}
function division(value: number, r: Ratio) {
  const [n, d] = inverse(r);
  const result = reduce(value * n, d);
  const work = `$${operand(value)}\\div${factor(r)}=${operand(value)}\\times${factor([n, d])}=${print(result)}$`;
  return { r, result, work };
}
function compare([, a, b, c]: number[], [, u, v, w]: number[]) {
  return a - u || b - v || c - w;
}

function make([first, ...ratios]: (typeof rows)[number]): ReasoningCase {
  const [[a, b], [c, d], [e, f]] = ratios;
  const multiplied = reduce(a * c * e, b * d * f);
  const lost = inverse(multiplied);
  const rest = [...ratios, lost];
  const r = rest.shift()!;
  const partner = rest.findIndex(([n, d]) => n * r[0] === d * r[1]);
  if (partner < 0) throw new Error("역수인 쌍이 필요합니다.");
  const [other] = rest.splice(partner, 1);
  const left = [r, other].map((x) => division(first, x));
  const right = rest.map((x) => division(first, x));
  const label = (values: typeof left) =>
    values.map((v) => `$${print(v.r)}$`).join(", ");
  const work = (values: typeof left) => values.map((v) => v.work).join(", ");
  const candidate = (values: typeof left) =>
    values.filter(({ result }) => result[1] === 1);
  const possibleLeft = candidate(left),
    possibleRight = candidate(right);
  const middleSteps: string[] = [];
  const checks: string[] = [];
  const lines: number[][] = [];
  let middleFails = false;
  for (const {
    r: firstRatio,
    result: [second],
  } of possibleLeft) {
    for (const {
      r: nextRatio,
      result: [fourth],
    } of possibleRight) {
      const {
        work,
        result: [third, denominator],
      } = division(second, nextRatio);
      const lead = `첫째 몫이 $${print(firstRatio)}$, 둘째 몫이 $${print(nextRatio)}$이면 셋째 수는 ${work}이다.`;
      if (denominator !== 1) {
        middleFails = true;
        middleSteps.push(`${lead} 정수가 아니므로 이 경우는 제외한다.`);
        continue;
      }
      const line = [first, second, third, fourth];
      lines.push(line, [first, fourth, third, second]);
      middleSteps.push(
        `${lead} 따라서 ${tuples([line])}${iGa(fourth)} 가능하고, 뒤의 세 수를 거꾸로 읽은 ${tuples([[first, fourth, third, second]])}도 가능하다.`,
      );
      const equations = line.map((v, i) => {
        const next = line[(i + 1) % 4];
        return `$${operand(v)}\\div${operand(next)}=${print(reduce(v, next))}$`;
      });
      checks.push(
        `${tuples([line])}의 네 수는 모두 다르고, 실제 몫은 ${equations.join(", ")}이다.`,
      );
    }
  }
  const invalid = [...left, ...right].filter(({ result }) => result[1] !== 1);
  const exclusion = invalid.length
    ? `${invalid.map((x) => `$${print(x.result)}$`).join(", ")}처럼 정수가 아닌 값이 생기는 경우를 제외한다.`
    : "둘째 수와 넷째 수의 후보는 모두 정수이다.";
  const answer = `지워진 몫 $${print(lost)}$, 배열 ${tuples(lines.sort(compare))}`;
  return {
    parameters: { first, ratios },
    branch: middleFails
      ? "middle-fraction"
      : lines.length === 2
        ? "both-neighbours-forced"
        : "two-orientations",
    content: `서로 다른 네 정수를 한 줄에 놓았다. 맨 앞의 수는 $${first}$이다. 각 수를 바로 뒤의 수로 나누되 마지막 수는 맨 앞의 수로 나누어 몫을 네 개 얻었다. 몫 하나를 지우고 나머지를 섞으니 ${ratios.map((r) => `$${print(r)}$`).join(", ")} 순서였다. 지워진 몫과 가능한 네 수의 배열을 모두 구하고 그 이유를 설명하시오.`,
    answer,
    steps: [
      `네 몫을 분수로 쓰면 처음의 네 수가 분자와 분모에 각각 한 번씩 나타난다. 각 수가 한 번씩 나누는 수가 되었으므로 어느 수도 $0$이 아니다. 따라서 모두 약분되어 네 몫의 곱은 $1$이다.`,
      `남은 세 몫의 곱은 $${ratios.map(factor).join("\\times")}=${print(multiplied)}$이다. 지운 몫은 이 수와 곱해 $1$이 되는 역수이므로 $${print(lost)}$이다. 서로 역수인 두 쌍은 ${label(left)} 한 쌍과 ${label(right)} 한 쌍이다.`,
      `이어진 두 몫을 곱하면 중간 수가 약분되어 처음 수를 두 칸 뒤의 수로 나눈 값이 된다. 만약 두 몫이 서로 역수이면 이 값이 $1$이 되어 두 수가 같아진다. 마지막 몫과 첫째 몫도 이어지므로 역수끼리는 반드시 첫째와 셋째, 둘째와 넷째에 떨어져 놓인다.`,
      `맨 앞의 수는 그대로 두고 뒤의 세 수만 거꾸로 놓으면 나누는 방향이 모두 바뀌어 몫들은 각각의 역수가 된다. 두 쌍 모두 역수를 갖추고 있어 네 몫은 순서만 바뀐다. 이때 새 첫째 몫은 원래 넷째 몫의 역수인 둘째 몫이다. 두 쌍의 자리가 바뀌므로 먼저 첫째 몫을 ${label(left)} 중에서 고르고 뒤집은 배열까지 넣으면 충분하다.`,
      `둘째 수는 맨 앞의 수를 첫째 몫으로 나누어 구한다. 계산하면 ${work(left)}이다. 넷째 수를 맨 앞의 수로 나눈 몫은 둘째 몫의 역수이므로 넷째 수는 맨 앞의 수를 둘째 몫으로 나눈 값이다. 따라서 ${work(right)}이다.`,
      `${exclusion} 가능한 첫째 몫은 ${label(possibleLeft)}이고 가능한 둘째 몫은 ${label(possibleRight)}이다. 둘째 수를 둘째 몫으로 나누어 셋째 수도 정수인지 확인한다.`,
      ...middleSteps,
      ...checks,
      `뒤집은 배열도 같은 네 몫을 한 번씩 준다. 역수인 두 몫이 붙는 경우는 이미 제외했으므로 답은 ‘${answer}’이다.`,
    ],
    methods: [
      {
        full: `모든 수가 한 번씩 약분되는 까닭과 세 몫의 곱 $${print(multiplied)}$에서 역수를 취하는 이유를 밝혔다.`,
        partial: `남은 세 몫을 곱해 $${print(multiplied)}$까지 구했다.`,
        alternative: `남은 몫 중 서로 역수인 두 수를 지워 곱이 $1$임을 이용하고 나머지 한 몫에 짝이 되는 $${print(lost)}$${eulReul(lost[0])} 찾았다.`,
        error: `지운 몫을 남은 세 몫의 곱 $${print(multiplied)}$ 그대로 적었다.`,
      },
      {
        full: `${label(left)} 두 몫이 붙으면 같은 수가 반복됨을 보이고 역수 두 쌍을 번갈아 놓았다.`,
        partial: `네 몫을 ${label(left)} 및 ${label(right)} 두 쌍으로 묶었다.`,
        alternative: `첫째 몫을 네 가지로 모두 바꾸어 보면서 같은 수로 되돌아가는 순서를 하나씩 제외했다.`,
        error: `맨 앞이 $${first}$인데 ${label(left)} 두 몫을 연달아 써서 셋째 수도 $${first}$${iGa(first)} 되었다.`,
      },
      {
        full: `세 자리 모두 정수인지 검사하고 뒤집은 배열까지 포함한 $${lines.length}$가지를 원래 몫으로 확인했다.`,
        partial: `${tuples([lines[0]])}에서 네 몫을 얻었으나 다른 순서까지 확인하지 못했다.`,
        alternative: `몫을 지웠던 자리를 바꾸어 가며 $${first}$에서 앞뒤로 값을 복원하여 정수가 아닌 배열과 중복을 제외했다.`,
        error: invalid.length
          ? `${invalid[0].work}에서 정수가 아닌 값까지 네 수에 포함했다.`
          : `둘째 수와 넷째 수만 정수인지 확인하고 셋째 수가 정수가 아닌 배열을 포함했다.`,
      },
    ],
  };
}

function parseRatio(token: string): Ratio {
  const m = /^\$(-?)(?:([1-9]\d*)|\\frac\{([1-9]\d*)\}\{([1-9]\d*)\})\$$/.exec(
    token,
  );
  if (!m || m[0] !== token) throw new Error("몫의 표기가 올바르지 않습니다.");
  const n = Number(m[2] ?? m[3]),
    d = Number(m[4] ?? 1);
  if ((m[4] && d === 1) || gcd(n, d) !== 1)
    throw new Error("몫은 정수나 기약분수로 씁니다.");
  return [m[1] ? -n : n, d];
}

export const quotientLoop: ReasoningFamily = {
  id: "reasoning-m1-quotient-loop",
  grade: "중1",
  section: "유리수의 나눗셈",
  title: "지워진 몫과 네 정수의 배열 복원",
  difficulty: "심화상",
  insight:
    "나누는 수와 나누어지는 수가 한 번씩 나타나므로 네 몫의 곱은 정해진다. 역수인 두 몫의 위치를 제한한 뒤 각 자리에 정수가 남는지 검사해야 한다.",
  cases: rows.map(make),
  solve(content, figure) {
    const [initial, list] = read(
      content,
      figure,
      /^서로 다른 네 정수를 한 줄에 놓았다\. 맨 앞의 수는 \$(-?[1-9]\d*)\$이다\. 각 수를 바로 뒤의 수로 나누되 마지막 수는 맨 앞의 수로 나누어 몫을 네 개 얻었다\. 몫 하나를 지우고 나머지를 섞으니 ([\d$\\frac{}, -]+) 순서였다\. 지워진 몫과 가능한 네 수의 배열을 모두 구하고 그 이유를 설명하시오\.$/,
    );
    const ratios = list.split(", ").map(parseRatio);
    if (ratios.length !== 3) throw new Error("몫 세 개가 필요합니다.");
    // Try all four locations of the erased quotient. Fill from the first
    // number up to the gap, then backwards from the end, in every order.
    const solutions = new Map<string, number[]>();
    const missing = new Set<string>();
    for (let gap = 0; gap < 4; gap++)
      for (let i = 0; i < 3; i++)
        for (let j = 0; j < 3; j++) {
          if (i === j) continue;
          const known = [ratios[i], ratios[j], ratios[3 - i - j]];
          const line = [Number(initial)];
          for (let k = 0; k < gap; k++)
            line[k + 1] = (line[k] * known[k][1]) / known[k][0];
          for (let k = 3; k > gap; k--)
            line[k] = (line[(k + 1) % 4] * known[k - 1][0]) / known[k - 1][1];
          if (!line.every(Number.isSafeInteger) || new Set(line).size !== 4)
            continue;
          const x = line[gap],
            y = line[(gap + 1) % 4];
          missing.add(
            (Math.sign(x) === Math.sign(y) ? "" : "-") +
              fraction(Math.abs(x), Math.abs(y)),
          );
          solutions.set(line.join(","), line);
        }
    if (!solutions.size || missing.size !== 1)
      throw new Error("정수 배열로 복원할 수 없는 몫입니다.");
    return `지워진 몫 $${[...missing][0]}$, 배열 ${tuples([...solutions.values()].sort(compare))}`;
  },
};
