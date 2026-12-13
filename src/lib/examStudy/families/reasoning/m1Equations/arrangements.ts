import { eulReul } from "@/lib/middle/m2Josa";
import { operand } from "../m1Depth/shared";
import { list, mark, medium, read } from "../m1Medium/shared";
import { tuples } from "../middle/shared";
import type { ReasoningCase } from "../types";

// Each unrestricted maximum is nonintegral. Sometimes a larger
// numerator still loses to a smaller one after the remaining card is added.
const givens = [
  [-3, -1, 2, 5],
  [-7, -5, -2, 2],
  [-4, -2, 3, 5],
  [-4, 3, 5, 9],
  [-7, -6, -2, 2],
  [-4, -1, 3, 5],
  [-6, -4, 2, 9],
  [-4, 2, 5, 7],
  [-7, -3, 2, 5],
  [-2, 1, 4, 5],
  [-7, -3, 4, 6],
  [-7, -6, -4, 5],
  [-5, -2, 1, 3],
  [-8, -5, 3, 7],
  [-9, -6, -4, 3],
  [-7, -5, 2, 4],
] as const;

const result = (value: number, rows: number[][]) =>
  `최댓값 $${value}$, $(a,b,c,d)$는 ${tuples(rows)}`;

function make(cards: (typeof givens)[number]): ReasoningCase {
  const work: string[] = [];
  const valid: { slots: number[]; value: number }[] = [];
  let rejected = "";
  let unrestricted = -Infinity;
  for (const b of cards) {
    const square = b * b;
    const trials: string[] = [];
    for (const a of cards) {
      if (a === b) continue;
      const [d, c] = cards.filter((t) => t !== a && t !== b);
      const gap = c - d;
      const left = `$a=${a}$이면 $c-d=${c}-${operand(d)}=${gap}$`;
      if (square % gap !== 0) {
        trials.push(
          `${left}이고 $${square}=${gap}\\times${Math.floor(square / gap)}+${square % gap}$이므로 제외한다.`,
        );
        if (a + square / gap > unrestricted) {
          unrestricted = a + square / gap;
          rejected = `${tuples([[a, b, c, d]])}에서 $${a}+\\frac{${square}}{${gap}}$의 값이 커도 정수가 아닌데 이를 답으로 골랐다.`;
        }
      } else {
        const value = a + square / gap;
        valid.push({ slots: [a, b, c, d], value });
        trials.push(
          `${left}이고 식의 값은 $${a}+${square}\\div${gap}=${a}+${square / gap}=${value}$이다.`,
        );
      }
    }
    work.push(
      `$b=${b}$일 때 $b^2=${operand(b)}^2=${operand(b)}\\times${operand(b)}=${square}$이다. ${trials.join(" ")}`,
    );
  }
  const values = [...new Set(valid.map((r) => r.value))].sort((x, y) => x - y);
  const best = values[values.length - 1];
  const winners = valid
    .filter((r) => r.value === best)
    .map((r) => r.slots)
    .sort(([a, b], [p, q]) => a - p || b - q);
  const [a, b, c, d] = winners[0];
  const maxSquare = Math.max(...cards.map((n) => n * n));
  work.push(
    `$c>d$일 때 나온 서로 다른 정숫값을 작은 수부터 쓰면 ${list(values)}이다. 그중 가장 큰 $${best}$을 얻은 배치를 원래 식으로 확인한다.`,
  );
  for (const [u, v, w, z] of winners)
    work.push(
      `$(a,b,c,d)=(${u},${v},${w},${z})$일 때 네 수를 한 번씩 썼고, $${u}+\\frac{${operand(v)}^2}{${w}-${operand(z)}}=${u}+\\frac{${v * v}}{${w - z}}=${u}+${(v * v) / (w - z)}=${best}$이다.`,
    );
  const answer = result(best, winners);
  return {
    parameters: { cards },
    branch:
      winners.length > 1
        ? "여러 배치가 동점"
        : b * b === maxSquare
          ? "가장 큰 제곱이 유리함"
          : valid.some((r) => r.slots[1] ** 2 === maxSquare)
            ? "가장 큰 제곱도 가능하지만 불리함"
            : "가장 큰 제곱으로는 정수가 안 됨",
    content: `네 수 ${list(cards)}${eulReul(cards[3])} 한 번씩 써서 $a,b,c,d$에 하나씩 대입한다. 식 $a+\\frac{b^2}{c-d}$의 값이 정수일 때, 그 최댓값과 이때 가능한 $(a,b,c,d)$를 모두 구하고 그 이유를 설명하시오.`,
    answer,
    steps: [
      `네 수가 모두 다르므로 $c-d$는 $0$이 아니다. $a$가 정수이므로 식의 값이 정수이려면 $b^2$이 $c-d$로 나누어떨어져야 하고, 이때는 반드시 정수가 된다.`,
      `네 수 중 $0$이 없으므로 $b^2$은 양수이다. $c<d$인 배치에서 식의 값이 정수라면 $c$와 $d$를 바꾸어도 몫의 부호만 바뀌므로 여전히 정수이다. 음수인 몫이 양수로 바뀌고 $a$는 그대로이므로 값은 반드시 커진다.`,
      `따라서 최댓값은 $c>d$일 때만 나온다. $b$와 $a$를 정하면 남은 두 수 중 큰 수가 $c$, 작은 수가 $d$로 정해진다. 각 $b$에 대하여 $a$를 고르는 세 경우에서 나머지가 있는 나눗셈은 제외한다.`,
      ...work,
      `이 밖의 배치에서는 더 작은 값이 나오거나 정수가 되지 않는다. 따라서 답은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `정수가 되는 조건을 밝히고 $c<d$이면 두 수를 바꾸어 정숫값을 키울 수 있음을 보였다. 따라서 두 값 $c=${c}$, $d=${d}$에서처럼 $c>d$인 경우만 조사했다.`,
        `$b=${b}$이면 $${operand(b)}^2=${b * b}$이므로 이 수를 분모로 나눈 몫이 정수여야 함을 보였다.`,
        `두 순서를 모두 계산해 비교했다. 예를 들어 $a=${a}$, $b=${b}$에서 나머지 두 수를 바꾸면 $${a}-${(b * b) / (c - d)}=${a - (b * b) / (c - d)}$, $${a}+${(b * b) / (c - d)}=${best}$을 얻었다.`,
        `$b=${cards[0]}$을 대입할 때 괄호를 쓰지 않아 $${operand(cards[0])}^2$을 $${cards[0]}^2$으로 계산했다.`,
      ),
      mark(
        `각 $b$에 대하여 나누어떨어지는 경우를 빠짐없이 찾아 $c>d$일 때 서로 다른 정숫값 ${list(values)}을 얻었다.`,
        `$b=${b}$인 경우에 $c-d=${c}-${operand(d)}=${c - d}$일 때 몫이 $${b * b}\\div${c - d}=${(b * b) / (c - d)}$임을 구했다.`,
        `먼저 분모의 두 수를 고른 뒤 남은 두 수의 제곱을 각각 분모로 나누었다. 예를 들어 분모가 $${c}-${operand(d)}$이면 분자의 후보는 $${a * a}$, $${b * b}$이다.`,
        rejected,
      ),
      mark(
        `최댓값과 그 값을 주는 배치 ${tuples(winners)}${eulReul(winners[winners.length - 1][3])} 모두 쓰고 대입하여 검산했다.`,
        `배치 ${tuples([winners[0]])}에서 $${best}$을 얻었으나 모든 배치를 조사했는지 설명하지 않았다.`,
        `정숫값 후보 중 $${best}$에서 $a$를 빼고 남은 수가 실제 몫인지 확인했다. 예를 들어 $${best}-${operand(a)}=${best - a}$이고 $${best - a}\\times${c - d}=${b * b}$이다.`,
        winners.length > 1
          ? `최댓값 $${best}$을 주는 ${tuples(winners.slice(1))}도 가능한데 첫 배치에서 조사를 멈추었다.`
          : `$${b * b}\\div${c - d}=${best - a}$까지만 계산하고 더해야 할 $a=${a}$를 빠뜨렸다.`,
      ),
    ],
  };
}

export const arrangements = medium({
  id: "reasoning-m1-equations-arrangements",
  title: "네 수로 얻은 정숫값",
  section: "문자의 사용과 식의 값",
  insight:
    "나누어떨어지는지는 분모의 부호와 무관하다. 분모의 두 수를 맞바꾸어 후보를 줄이고 남는 한 수가 바뀌는 것까지 고려해 비교한다.",
  cases: givens.map(make),
  solve(content, figure) {
    const [values, particle] = read(
      content,
      figure,
      /^네 수 (\$-?[1-9]\d?\$(?:, \$-?[1-9]\d?\$){3})(을|를) 한 번씩 써서 \$a,b,c,d\$에 하나씩 대입한다\. 식 \$a\+\\frac\{b\^2\}\{c-d\}\$의 값이 정수일 때, 그 최댓값과 이때 가능한 \$\(a,b,c,d\)\$를 모두 구하고 그 이유를 설명하시오\.$/,
    );
    const cards = values.split(", ").map((s) => Number(s.slice(1, -1)));
    if (new Set(cards).size !== 4 || eulReul(cards[3]) !== particle)
      throw Error("네 수의 구성과 표기를 확인해야 합니다.");
    // Read all ordered substitutions, including negative denominators.
    const sorted = cards.sort((a, b) => a - b);
    let max = -Infinity;
    let rows: number[][] = [];
    for (const a of sorted)
      for (const b of sorted)
        for (const c of sorted)
          for (const d of sorted) {
            const row = [a, b, c, d];
            if (new Set(row).size !== 4) continue;
            const numerator = a * (c - d) + b * b;
            const value = numerator / (c - d);
            if (!Number.isInteger(value) || value < max) continue;
            if (value > max) {
              max = value;
              rows = [];
            }
            rows.push(row);
          }
    if (!rows.length) throw Error("정숫값을 만들 수 없습니다.");
    return result(max, rows);
  },
});
