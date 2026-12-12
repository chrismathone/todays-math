import { eulReul } from "@/lib/middle/m2Josa";
import { advanced } from "../m1Bridge/advanced";
import { readCards, writeCards, type Linear } from "../m1Depth/linear";
import { operand } from "../m1Depth/shared";
import { list, mark, read } from "../m1Medium/shared";
import { tuples } from "../middle/shared";
import type { ReasoningCase } from "../types";

// The fixed first expression is x^2. In every instance, remembering which
// input gave which output would incorrectly admit an extra choice.
const givens = [
  [
    [-1, 1, 3],
    [
      [-4, -3],
      [4, -3],
      [2, 3],
    ],
  ],
  [
    [-3, -1, 4],
    [
      [4, -7],
      [3, 4],
      [-4, -3],
    ],
  ],
  [
    [-3, 0, 2],
    [
      [1, 7],
      [2, 0],
      [-3, 0],
    ],
  ],
  [
    [-4, -1, 0],
    [
      [5, 1],
      [-5, -4],
      [-4, 0],
    ],
  ],
  [
    [-3, -2, 4],
    [
      [-2, -2],
      [2, 8],
      [1, 12],
    ],
  ],
  [
    [-2, 1, 3],
    [
      [1, 3],
      [1, 6],
      [4, -3],
    ],
  ],
  [
    [-3, -2, -1],
    [
      [-3, -8],
      [3, 4],
      [-1, 6],
    ],
  ],
  [
    [-4, -1, 1],
    [
      [-6, -3],
      [-4, 5],
      [4, 5],
    ],
  ],
  [
    [-2, 1, 3, 4],
    [
      [-1, 5],
      [5, -4],
      [1, 6],
    ],
  ],
  [
    [-2, -1, 0, 2],
    [
      [-1, 1],
      [1, 2],
      [-1, 2],
    ],
  ],
  [
    [-3, -2, 0, 1],
    [
      [5, 4],
      [-5, -6],
      [1, 0],
    ],
  ],
  [
    [-2, -1, 0, 1],
    [
      [-1, -1],
      [1, 0],
      [-5, -6],
    ],
  ],
  [
    [-3, -1, 1, 4],
    [
      [4, -7],
      [5, -4],
      [-4, -3],
    ],
  ],
  [
    [-4, 0, 1, 2],
    [
      [-5, -2],
      [3, -2],
      [-3, 4],
    ],
  ],
  [
    [-2, -1, 1, 2],
    [
      [5, -6],
      [-5, -6],
      [6, -5],
    ],
  ],
  [
    [-3, -2, -1, 0],
    [
      [5, 6],
      [3, 0],
      [-3, -12],
    ],
  ],
] as const;

function conclusion(rows: number[][]) {
  const size = rows[0].length;
  return `최소 $${size}$개, 가능한 선택은 ${size === 1 ? list(rows.flat()) : tuples(rows)}`;
}

const names = ["첫째", "둘째", "셋째", "넷째"];
function substitute([a, b]: Linear, x: number) {
  const product = `${a}\\times${operand(x)}`;
  if (!b) return `$${product}=${a * x}$`;
  return `$${product}+${operand(b)}=${a * x}+${operand(b)}=${a * x + b}$`;
}

function make([xs, lines]: (typeof givens)[number]): ReasoningCase {
  const values = xs.map((x) => [x * x, ...lines.map(([m, n]) => m * x + n)]);
  const work: string[] = [
    "다른 두 식에서 같은 기록이 하나라도 나오면 그 기록만으로는 어느 식인지 정할 수 없다. 반대로 네 식에서 나오는 기록이 모두 다르면 어떤 기록을 받더라도 식이 하나로 정해진다.",
    "먼저 한 수만 고른 경우를 확인한다. 네 식의 값은 문제에 적힌 식의 순서대로 계산하며, 음수를 대입할 때에는 괄호로 묶는다.",
  ];
  for (const [i, x] of xs.entries()) {
    const row = values[i];
    const k = row.findIndex((v, j) => row.indexOf(v) !== j);
    const calcs = [
      `$${operand(x)}^2=${operand(x)}\\times${operand(x)}=${x * x}$`,
      ...lines.map((l) => substitute(l, x)),
    ];
    work.push(
      `$x=${x}$일 때 ${calcs.join(", ")}이다. ${names[row.indexOf(row[k])]} 식과 ${names[k]} 식에서 모두 $${row[k]}$을 얻는다.`,
    );
  }
  work.push(
    "어느 한 수로도 구별할 수 없다. 두 수를 고르면 대입 순서가 지워지므로 두 값의 순서만 바뀌어도 같은 기록이다. 각 식에서 나온 두 값을 작은 수부터 적어 비교한다.",
  );
  const winners: number[][] = [];
  let direct = 0;
  let swapped = "";
  let confusing = "";
  let matching = "";
  for (let i = 0; i < xs.length; i++)
    for (let j = i + 1; j < xs.length; j++) {
      const picked = [xs[i], xs[j]];
      const raw = values[i].map((u, k) => [u, values[j][k]]);
      const logs = raw.map((pair) => [...pair].sort((a, b) => a - b));
      const prefix = `${tuples([picked])}${eulReul(xs[j])} 고르면 네 식의 기록은 차례로 ${tuples(logs)}이다.`;
      const keys = logs.map((row) => row.join(","));
      const q = keys.findIndex((v, k) => keys.indexOf(v) !== k);
      if (q === -1) {
        winners.push(picked);
        work.push(`${prefix} 네 기록이 모두 다르므로 가능하다.`);
        if (!matching)
          matching = `${tuples([picked])}에서 얻는 ${tuples(logs)}`;
        continue;
      }
      const p = keys.indexOf(keys[q]);
      const same = raw[p][0] === raw[q][0];
      const witness = `${names[p]} 식과 ${names[q]} 식`;
      if (same) {
        direct++;
        work.push(
          `${prefix} ${witness}은 두 수 각각에서 값이 같으므로 불가능하다.`,
        );
      } else {
        swapped = tuples([picked]);
        confusing = `${witness}에서 대입한 순서대로 쓴 ${tuples([raw[p], raw[q]])}`;
        work.push(
          `${prefix} ${confusing}에서 두 값의 순서만 달라 실제 기록은 같다. 따라서 불가능하다.`,
        );
      }
    }
  const triple = !winners.length;
  if (triple) {
    const logs = names.map((_, j) =>
      values.map((row) => row[j]).sort((a, b) => a - b),
    );
    work.push(
      `두 수를 고르는 모든 경우가 불가능하므로 세 수를 모두 골라야 한다. 실제로 네 식의 기록은 차례로 ${tuples(logs)}이다. 같은 값이 반복된 횟수까지 비교하면 네 기록이 모두 다르므로 세 수로는 반드시 알아낼 수 있다.`,
    );
    winners.push([...xs]);
    matching = `세 수에서 얻는 ${tuples(logs)}`;
  } else {
    work.push(
      `서로 다른 두 수를 빠짐없이 짝지어 네 기록을 비교했다. 가능한 선택마다 어떤 기록도 두 식에서 동시에 나오지 않으며, 한 수만으로는 불가능하므로 두 수면 충분하다.`,
    );
  }
  const answer = conclusion(winners);
  const [p, q] = winners[0];
  const firstValue = values[0][0];
  const multiplicity = values[0].filter((v) => v === firstValue).length;
  return {
    parameters: { xs, lines },
    branch: triple
      ? "세 수가 모두 필요함"
      : !direct
        ? "순서를 지울 때만 두 식이 겹침"
        : "여러 쌍으로 구별 가능",
    content: `네 식 $x^2$, ${writeCards(lines)} 중 한 식을 숨겼다. 후보 ${list(xs)} 중에서 한 개 이상을 중복 없이 미리 골라 그 식의 $x$에 하나씩 대입한다. 결과는 작은 수부터 나열해 알려 주며 같은 값은 나온 횟수만큼 쓴다. 어떤 식을 숨겨도 결과만 보고 그 식을 알아내는 데 필요한 수의 최소 개수와 그때의 조합을 모두 구하고 그 이유를 설명하시오.`,
    answer,
    steps: [...work, `따라서 답은 ${answer}이다.`],
    methods: [
      mark(
        `후보 ${list(xs)} 각각에서 같은 값을 주는 두 식을 찾아 한 수로는 부족함을 밝혔다.`,
        `$x=${xs[0]}$을 넣은 네 값 ${list(values[0])}을 정확히 구했다.`,
        `한 수를 넣어 나오는 각 값 옆에 식의 개수를 적었다. 예를 들어 $x=${xs[0]}$일 때 네 값 ${list(values[0])} 중 $${firstValue}$은 $${multiplicity}$번 나온다. 각 후보마다 두 번 이상 나오는 값이 있음을 확인했다.`,
        `$x=${xs[0]}$에서 $x^2$의 값을 $${xs[0]}^2$으로 잘못 계산했다.`,
      ),
      mark(
        `모든 쌍에서 기록을 비교하고 ${swapped}에서처럼 순서를 바꾸어 일치하는 기록도 구별할 수 없음을 밝혔다.`,
        `${confusing}의 두 기록이 실제로는 같음을 확인했다.`,
        `두 식씩 골라 각 입력 쌍에서 같은 자리끼리 같거나 자리를 서로 바꾸면 같아지는 경우를 표시했다. ${swapped}도 표시하고 한 번이라도 표시된 선택을 제외했다.`,
        `${confusing}의 두 기록을 순서가 다르다는 이유로 구별했다.`,
      ),
      mark(
        `${matching} 등에서 네 기록이 다름을 확인하고 ${answer}임을 보였다.`,
        `${tuples([winners[0]])}에서 첫째 식의 값 중 $${operand(p)}^2=${p * p}$, $${operand(q)}^2=${q * q}$을 구했다.`,
        `${tuples([winners[0]])} 등 남은 선택마다 값별로 나온 횟수를 적어 두 식의 기록이 같은 경우가 없음을 확인하고, 그보다 적게 골랐을 때의 반례를 제시했다.`,
        triple
          ? `두 수로 알아낼 수 없다는 이유만으로 세 수 ${list(xs)}도 구별할 수 없다고 했다.`
          : `${tuples([winners[0]])}의 기록에서 첫째 식만 알아볼 수 있으면 충분하다고 했다.`,
      ),
    ],
  };
}

export const observations = advanced({
  id: "reasoning-m1-equations-observations",
  title: "가려 놓은 식과 대입 기록",
  section: "문자의 사용과 식의 값",
  insight:
    "어떤 식에서도 구별된다는 말은 두 식이 같은 기록을 만드는 경우가 전혀 없다는 뜻이다. 순서가 바뀐 경우와 값이 반복되는 경우까지 구별해 최소 개수를 정한다.",
  cases: givens.map(make),
  solve(content, figure) {
    const [printed, candidates] = read(
      content,
      figure,
      /^네 식 \$x\^2\$, ([\dx$+ ,\-]+) 중 한 식을 숨겼다\. 후보 (\$(?:0|-?[1-9]\d?)\$(?:, \$(?:0|-?[1-9]\d?)\$){2,3}) 중에서 한 개 이상을 중복 없이 미리 골라 그 식의 \$x\$에 하나씩 대입한다\. 결과는 작은 수부터 나열해 알려 주며 같은 값은 나온 횟수만큼 쓴다\. 어떤 식을 숨겨도 결과만 보고 그 식을 알아내는 데 필요한 수의 최소 개수와 그때의 조합을 모두 구하고 그 이유를 설명하시오\.$/,
    );
    const lines = readCards(printed);
    const xs = candidates
      .split(", ")
      .map((s) => Number(s.slice(1, -1)))
      .sort((a, b) => a - b);
    if (
      new Set(xs).size !== xs.length ||
      lines.length !== 3 ||
      new Set(printed.split(", ")).size !== 3
    )
      throw Error("서로 다른 식과 대입할 수를 확인해야 합니다.");
    const rows = [
      xs.map((x) => x ** 2),
      ...lines.map(([m, n]) => xs.map((x) => n + x * m)),
    ];
    // Match copies one by one. For unordered results, a subset that
    // works need not keep working after a further input is added.
    function distinguish(idx: number[]) {
      for (let i = 0; i < rows.length; i++)
        for (let j = 0; j < i; j++) {
          const pending = idx.map((k) => rows[j][k]);
          for (const k of idx) {
            const at = pending.indexOf(rows[i][k]);
            if (at < 0) break;
            pending.splice(at, 1);
          }
          if (!pending.length) return false;
        }
      return true;
    }
    const solutions: number[][] = [];
    for (let mask = 1; mask < 1 << xs.length; mask++) {
      const indices = xs.map((_, i) => i).filter((i) => mask & (1 << i));
      if (distinguish(indices)) solutions.push(indices.map((i) => xs[i]));
    }
    if (!solutions.length) throw Error("식이 하나로 정해지지 않습니다.");
    solutions.sort((a, b) => {
      if (a.length !== b.length) return a.length - b.length;
      const i = a.findIndex((x, j) => x !== b[j]);
      return i < 0 ? 0 : a[i] - b[i];
    });
    return conclusion(
      solutions.filter((row) => row.length === solutions[0].length),
    );
  },
});
