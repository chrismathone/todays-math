import type { ReasoningCase, ReasoningFamily } from "../types";
import { numbers, readPrompt, tuples } from "./shared";

type Transfer = [
  a: number,
  b: number,
  c: number,
  currentA: number,
  currentB: number,
  measure: number,
];
const groups = ["가", "나", "다"];

function transfers(fraction: boolean, givens: Transfer[]): ReasoningCase[] {
  return givens.map(([a, b, c, x, y, measure]) => {
    const ratio = [a, b, c];
    // The non-participant fixes either an observed share or the sum of both.
    const units = [x / a, y / b, (x + y) / (a + b)];
    const rows = units.map((unit, index) => {
      const initial = ratio.map((part) => part * unit);
      const changes = [
        x - initial[0],
        y - initial[1],
        initial[0] + initial[1] - x - y,
      ];
      const moved = Math.max(...changes);
      const from = groups[changes.findIndex((delta) => delta < 0)];
      const to = groups[changes.indexOf(moved)];
      return { still: groups[index], initial, moved, from, to };
    });
    const right = rows.find((row) =>
      fraction
        ? row.moved * measure === row.initial[2]
        : row.moved % measure === 0,
    )!;
    const wrong = rows.find((row) => row !== right)!;
    const answer = `$${right.initial[2]}$장`;
    const condition = fraction
      ? `건넨 장수는 다 모둠이 처음 받은 장수의 $\\frac{1}{${measure}}$이었습니다.`
      : `건넨 색종이를 $${measure}$장씩 묶으니 한 장도 남지 않았습니다.`;
    const amounts = numbers(rows.map((row) => row.moved));
    const required = numbers(rows.map((row) => row.initial[2] / measure));
    const check = fraction
      ? `다 모둠이 처음 받은 장수를 $${measure}$등분하면 차례로 ${required}장입니다. 건넨 장수와 같은 경우는 $${right.moved}$장일 때뿐입니다.`
      : `건넨 장수 ${amounts} 중 $${measure}$의 배수는 $${measure}\\times${right.moved / measure}=${right.moved}$뿐입니다.`;
    return {
      parameters: {
        ratio,
        x,
        y,
        ...(fraction ? { denominator: measure } : { pack: measure }),
      },
      branch: fraction ? "initial-share" : "packs",
      content:
        `색종이를 가, 나, 다 세 모둠에 $${ratio.join(":")}$의 비로 나누어 주었습니다. 그 뒤 한 모둠이 다른 한 모둠에 색종이를 한 번 건넸습니다. ` +
        `${condition} 지금 가 모둠에는 $${x}$장, 나 모둠에는 $${y}$장이 있습니다. 다 모둠이 처음 받은 색종이는 몇 장인지 구하고, 그렇게 정해지는 까닭을 설명하세요.`,
      answer,
      steps: [
        `두 모둠만 주고받았으므로 한 모둠의 장수는 그대로입니다. 비에서 $1$에 해당하는 장수는 가 모둠이 그대로라면 $${x}\\div${a}=${units[0]}$장, 나 모둠이 그대로라면 $${y}\\div${b}=${units[1]}$장입니다.`,
        `다 모둠이 그대로라면 가와 나 사이에서만 옮겼으므로 두 모둠이 가진 색종이의 합은 변하지 않습니다. 이때 비에서 $1$에 해당하는 장수는 $(${x}+${y})\\div(${a}+${b})=${units[2]}$장입니다.`,
        `각 경우에 이 장수의 $${a}$배, $${b}$배, $${c}$배가 처음에 가, 나, 다 모둠이 받은 장수입니다. 이제 가와 나가 처음에 받은 장수와 현재 장수를 각각 비교합니다.`,
        ...rows.map(
          (row) =>
            `${row.still} 모둠이 그대로라면 처음 장수는 ${tuples([row.initial])}입니다. ${row.from} 모둠이 ${row.to} 모둠에 $${row.moved}$장을 건넨 경우입니다.`,
        ),
        `${check} 따라서 ${right.still} 모둠의 장수가 그대로였고 다 모둠이 처음 받은 색종이는 ${answer}입니다.`,
      ],
      methods: [
        {
          full: `주고받지 않은 모둠에 따라 가의 $${x}$장, 나의 $${y}$장, 가와 나를 합한 $${x + y}$장 중 하나가 그대로인 세 경우로 나눈다.`,
          partial: `가의 $${x}$장 또는 나의 $${y}$장이 그대로인 경우를 찾지만 다 모둠만 그대로일 때를 빠뜨린다.`,
          alternative: `건넨 방향 여섯 가지를 나열하고 각 방향에서 $${x}$장, $${y}$장, $${x + y}$장 중 처음과 같은 수를 짚는다.`,
          error: `반드시 가와 나끼리 주고받았다고 보고 처음 두 모둠의 합을 $${x + y}$장으로만 정한다.`,
        },
        {
          full: `비에서 $1$에 해당하는 장수가 차례로 ${numbers(units)}장임을 구하고 처음과 지금을 비교해 건넨 장수가 각각 ${amounts}장임을 밝힌다.`,
          partial: `비례배분으로 ${tuples([rows[0].initial])}처럼 한 경우 이상의 처음 장수를 복원하지만 건넨 장수를 모두 구하지 못한다.`,
          alternative: `가 모둠이나 나 모둠의 장수가 그대로일 때는 비례식으로, 다 모둠의 장수가 그대로일 때는 $${x + y}$장을 $${a}:${b}$의 비로 나누어 세 경우를 복원한다.`,
          error: `주고받은 뒤에도 가와 나의 장수가 처음과 같은 $${a}:${b}$의 비를 이룬다고 본다.`,
        },
        {
          full: `${fraction ? `다 모둠이 처음 받은 장수의 $\\frac{1}{${measure}}$인 ${required}장과 각각 비교해` : `$${measure}$장씩 묶을 수 있는지 비교해`} $${right.moved}$장만 가능함을 보이고 다 모둠의 처음 장수와 연결한다.`,
          partial: `${right.from} 모둠이 ${right.to} 모둠에 $${right.moved}$장을 건네면 조건이 맞음을 확인하나 다른 경우를 배제하지 않는다.`,
          alternative: fraction
            ? `건넨 장수를 각각 $${measure}$배 하여 다 모둠의 처음 장수와 대조한다.`
            : `$${measure}$장씩 묶고 남은 수가 차례로 ${numbers(rows.map((row) => row.moved % measure))}장임을 보인다.`,
          error: `$${wrong.moved}$장을 건넸다고 하면 ${fraction ? `그 $${measure}$배가 다 모둠의 처음 장수 $${wrong.initial[2]}$장과 다른데도` : `$${measure}$장씩 묶고 $${wrong.moved % measure}$장이 남는데도`} 이 경우를 고른다.`,
        },
      ],
    };
  });
}

export const paperTransfer: ReasoningFamily = {
  id: "reasoning-g6-paper-transfer",
  grade: "초6",
  section: "2-4-5 비례배분",
  title: "한 번 주고받은 뒤 처음 몫 찾기",
  difficulty: "심화중",
  insight:
    "누가 건넸는지 모를 때 그대로인 한 모둠의 몫이나 두 모둠의 합을 기준으로 처음 배분을 복원해야 한다.",
  cases: [
    ...transfers(false, [
      [3, 4, 5, 21, 56, 6],
      [3, 7, 4, 54, 56, 6],
      [5, 4, 7, 35, 64, 6],
      [6, 5, 8, 126, 50, 10],
      [4, 3, 5, 36, 48, 14],
      [5, 3, 7, 35, 45, 10],
      [3, 7, 8, 45, 35, 14],
      [2, 3, 5, 38, 27, 15],
    ]),
    ...transfers(true, [
      [2, 3, 5, 30, 60, 5],
      [3, 4, 6, 42, 28, 3],
      [7, 3, 4, 105, 75, 2],
      [3, 5, 9, 48, 40, 3],
      [3, 5, 4, 48, 120, 4],
      [4, 5, 6, 36, 90, 3],
      [3, 7, 9, 42, 28, 3],
      [4, 7, 8, 84, 70, 4],
    ]),
  ],
  solve(content, figure) {
    const [a, b, c, denominator, pack, x, y] = readPrompt(
      content,
      /^색종이를 가, 나, 다 세 모둠에 \$([1-9]\d?):([1-9]\d?):([1-9]\d?)\$의 비로 나누어 주었습니다\. 그 뒤 한 모둠이 다른 한 모둠에 색종이를 한 번 건넸습니다\. (?:건넨 장수는 다 모둠이 처음 받은 장수의 \$\\frac\{1\}\{([1-9]\d?)\}\$이었습니다|건넨 색종이를 \$([1-9]\d?)\$장씩 묶으니 한 장도 남지 않았습니다)\. 지금 가 모둠에는 \$([1-9]\d{0,2})\$장, 나 모둠에는 \$([1-9]\d{0,2})\$장이 있습니다\. 다 모둠이 처음 받은 색종이는 몇 장인지 구하고, 그렇게 정해지는 까닭을 설명하세요\.$/,
      figure,
    ).map((value) => Number(value ?? 0));
    // Try totals, checking the three signed changes. At least one of the
    // observed groups did not give anything away, so its share bounds the total.
    const result: number[] = [];
    const sum = a + b + c;
    for (let total = x + y; total <= Math.max(x, y) * sum; total++) {
      const first = (total * a) / sum;
      const second = (total * b) / sum;
      if (!Number.isInteger(first) || !Number.isInteger(second)) continue;
      const third = total - first - second;
      const changes = [x - first, y - second, total - x - y - third].sort(
        (u, v) => u - v,
      );
      if (changes[1] !== 0 || changes[2] <= 0 || changes[2] !== -changes[0])
        continue;
      if (pack ? changes[2] % pack === 0 : changes[2] * denominator === third)
        result.push(third);
    }
    if (result.length !== 1)
      throw new Error("처음 장수가 하나로 정해지지 않습니다.");
    return `$${result[0]}$장`;
  },
};
