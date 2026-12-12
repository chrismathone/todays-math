import type { ReasoningCase } from "../types";
import { fraction } from "../g5Bridge/common";
import { fifth, mark, read, requireList } from "../g5Depth/common";
import { conversion, section, thousandths } from "./decimals";

type Meet = [number[][], string[], number];
const meets: Meet[] = [
  [
    [
      [6, 25],
      [21, 40],
      [23, 50],
      [27, 50],
    ],
    ["0.24", "0.54", "0.46", "0.35"],
    2,
  ],
  [
    [
      [17, 50],
      [1, 4],
      [3, 8],
      [13, 25],
    ],
    ["0.275", "0.375", "0.25", "0.34"],
    2,
  ],
  [
    [
      [12, 25],
      [7, 20],
      [19, 50],
      [17, 40],
    ],
    ["0.35", "0.38", "0.26", "0.48"],
    2,
  ],
  [
    [
      [13, 50],
      [21, 40],
      [7, 20],
      [33, 50],
    ],
    ["0.375", "0.35", "0.26", "0.325"],
    1,
  ],
  [
    [
      [3, 5],
      [17, 25],
      [19, 40],
      [11, 25],
    ],
    ["0.36", "0.6", "0.475", "0.46"],
    1,
  ],
  [
    [
      [7, 20],
      [19, 40],
      [23, 40],
      [14, 25],
    ],
    ["0.54", "0.35", "0.56", "0.34"],
    1,
  ],
  [
    [
      [29, 40],
      [2, 5],
      [33, 50],
      [31, 50],
    ],
    ["0.35", "0.675", "0.62", "0.4"],
    1,
  ],
  [
    [
      [17, 40],
      [27, 50],
      [14, 25],
      [9, 20],
    ],
    ["0.45", "0.24", "0.56", "0.275"],
    1,
  ],
  [
    [
      [9, 25],
      [33, 50],
      [27, 50],
      [5, 8],
    ],
    ["0.42", "0.54", "0.65", "0.32"],
    1,
  ],
  [
    [
      [19, 40],
      [21, 50],
      [13, 20],
      [39, 50],
    ],
    ["0.525", "0.325", "0.475", "0.44"],
    1,
  ],
  [
    [
      [33, 50],
      [37, 50],
      [3, 8],
      [3, 4],
    ],
    ["0.74", "0.58", "0.52", "0.32"],
    1,
  ],
  [
    [
      [33, 40],
      [33, 50],
      [7, 20],
      [11, 20],
    ],
    ["0.44", "0.35", "0.68", "0.275"],
    1,
  ],
];

const print = (values: string[]) => values.map((x) => `$${x}$`).join(", ");
const order = (values: string[]) => `$(${values.join(", ")})$`;
const shortFirst = (values: string[]) =>
  [...values].sort((x, y) => thousandths(x) - thousandths(y));

function play(blue: string[], white: string[], draws: string[]) {
  const opponents: string[][] = [],
    lines: string[] = [];
  const left = shortFirst(blue.filter((v) => !draws.includes(v)));
  const right = shortFirst(white.filter((v) => !draws.includes(v)));
  lines.push(
    `비긴 기록을 ${print(draws)}로 정하면 남은 청팀 기록은 ${print(left)}이고 백팀 기록은 ${print(right)}이다.`,
  );
  // Work from the shortest jump and carry forward only unused, strictly shorter opponents.
  function wins(choices: string[], available: string[], branch: string) {
    const jump = left[choices.length];
    const ok = available.filter((x) => thousandths(x) < thousandths(jump));
    const start = `${branch}청팀의 $${jump}$`;
    if (!ok.length) {
      const first = available[0];
      lines.push(
        `${start}를 남은 백팀의 가장 짧은 기록 $${first}$와 비교해도 $${jump}${jump === first ? "=" : "<"}${first}$이므로 이길 수 없다. 이 경우는 제외한다.`,
      );
      return;
    }
    const comparisons = available
      .map(
        (x) => `$${jump}${jump === x ? "=" : ok.includes(x) ? ">" : "<"}${x}$`,
      )
      .join(", ");
    lines.push(
      `${start}를 남은 기록과 비교하면 ${comparisons}이다. 가능한 상대의 기록은 ${print(ok)}뿐이다.`,
    );
    for (const score of ok) {
      const picked = [...choices, score];
      if (picked.length === left.length) {
        opponents.push(
          blue.map((value) =>
            draws.includes(value) ? value : picked[left.indexOf(value)],
          ),
        );
      } else
        wins(
          picked,
          available.filter((x) => x !== score),
          ok.length === 1
            ? ""
            : `청팀 $${jump}$의 상대를 백팀 $${score}$로 정한 경우, `,
        );
    }
  }
  wins([], right, "");
  return { opponents, lines };
}

function make([fractions, white, ties]: Meet): ReasoningCase {
  const printed = fractions.map(([n, d]) => `$${fraction(n, d)}$`).join(", ");
  const converted = fractions.map(conversion);
  const blue = converted.map((r) => r.value);
  const equal = shortFirst(blue.filter((x) => white.includes(x)));
  const draws =
    ties === 1
      ? equal.map((x) => [x])
      : equal.map((x) => equal.filter((v) => v !== x));
  const groups = draws.map((row) => play(blue, white, row));
  const options = groups.flatMap((g) => g.opponents);
  const answer = options.map(order).sort().join(", ");
  const explanation =
    equal.length === 1
      ? `비길 수 있는 기록이 하나뿐이므로 이 두 선수가 서로 겨뤘다.`
      : ties === 1
        ? `이 가운데 한 기록에서만 비겼으므로 한 번씩 그 기록을 바꾸어 살핀다.`
        : `이 중 두 기록에서 비겼으므로 비기지 않은 기록을 하나씩 바꾸어 살피면 세 경우가 전부이다.`;
  return {
    parameters: { fractions, white, ties },
    branch:
      equal.length === 1
        ? "forced-draw"
        : ties === 1
          ? "select-one"
          : "leave-one",
    content: `청팀과 백팀에서 한 명씩 짝을 지어 종이 개구리 멀리뛰기를 했다. 각자 한 경기씩 했고 더 멀리 뛴 쪽이 이겼다. 두 기록이 같으면 비겼다. 기록의 단위는 모두 $\\mathrm{m}$이다.\n\n청팀 기록은 ${printed}이다.\n백팀 기록은 ${print(white)}이다.\n\n청팀은 한 번도 지지 않았고 정확히 $${ties}$경기에서 비겼다. 청팀의 기록이 적힌 순서대로 상대의 기록을 나열하여 가능한 경우를 모두 쓰고 그 이유를 설명하시오.`,
    answer,
    steps: [
      `분수와 소수로 적힌 기록을 모두 소수로 나타내면 같은 자리의 숫자끼리 비교할 수 있다. 분모와 분자에 같은 수를 곱하여 분모를 $10$, $100$, $1000$ 중 하나로 만든다.`,
      `청팀의 네 기록은 적힌 순서대로 ${converted.map((r) => r.proof).join(", ")}이다. 소수의 자릿수가 다르면 끝에 $0$을 덧붙여 맞추어도 크기는 같다.`,
      `두 팀에서 크기가 같은 기록은 ${print(equal)}뿐이다. ${explanation} 청팀은 한 번도 지지 않았으므로 비긴 경기를 빼면 반드시 청팀 기록이 더 크다.`,
      "남은 청팀 선수 중 기록이 짧은 선수부터 상대를 정한다. 남은 백팀 기록을 모두 비교하되, 한 번 짝지은 상대는 다음 선수와 다시 짝지을 수 없다.",
      ...groups.flatMap((g) => g.lines),
      ...options.map(
        (row) =>
          `상대의 기록이 ${order(row)}이면 처음 적힌 청팀 순서로 비교한 결과는 ${blue.map((x, i) => `$${x}${x === row[i] ? "=" : ">"}${row[i]}$`).join(", ")}이다. 각자 한 경기씩 했고 청팀은 $${ties}$경기에서 비기고 $${4 - ties}$경기에서 이겼다.`,
      ),
      `비긴 경기와 남은 경기의 상대를 빠짐없이 살폈으므로 답은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `청팀의 기록을 차례로 ${print(blue)}로 바꾸고 양 팀에 함께 있는 기록 ${print(equal)}를 모두 찾는다.`,
        `분모와 분자에 같은 수를 곱해 ${converted[0].proof}임을 보였다.`,
        "백팀 기록을 분모가 $1000$인 분수로 바꾸고 청팀 기록도 같은 분모로 맞춰 비교한다.",
        `${printed}의 분모만 $1000$으로 바꾸고 분자를 그대로 두어 동점을 잘못 찾는다.`,
      ),
      mark(
        `비긴 경기를 고르는 방법 $${draws.length}$가지를 살피고, 남은 백팀 선수를 한 번씩만 써서 청팀이 모두 이기는 경우 $${options.length}$가지를 찾는다.`,
        `비긴 기록 한 묶음을 정하고 남은 청팀 선수가 이기려면 상대 기록이 더 짧아야 함을 밝혔다.`,
        `백팀 기록 중 가장 긴 것부터 상대를 배정하고, 청팀이 모든 경기에서 이기거나 비긴 경우만 남겨 비긴 횟수가 $${ties}$번인지 확인한다.`,
        `각 경기를 따로 비교하여 같은 백팀 선수를 여러 번 쓰거나 이미 $${ties}$번 비겼는데 또 같은 기록끼리 짝지었다.`,
      ),
    ],
  };
}

export const matches = fifth({
  id: "reasoning-g5-reach-matches",
  section,
  title: "종이 개구리 멀리뛰기",
  difficulty: "심화중",
  insight:
    "분수와 소수가 같은 크기일 수 있음을 이용해 비긴 경기를 찾고, 한 번씩만 겨뤄야 하므로 상대를 정한 뒤 남은 기록을 다시 비교한다.",
  cases: meets.map(make),
  solve(content, figure) {
    const [fractionText, decimalText, count] = read(
      content,
      /^청팀과 백팀에서 한 명씩 짝을 지어 종이 개구리 멀리뛰기를 했다\. 각자 한 경기씩 했고 더 멀리 뛴 쪽이 이겼다\. 두 기록이 같으면 비겼다\. 기록의 단위는 모두 \$\\mathrm\{m\}\$이다\.\n\n청팀 기록은 ((?:\$\\frac\{[1-9]\d?\}\{[1-9]\d?\}\$, ){3}\$\\frac\{[1-9]\d?\}\{[1-9]\d?\}\$)이다\.\n백팀 기록은 ((?:\$0\.\d{1,3}\$, ){3}\$0\.\d{1,3}\$)이다\.\n\n청팀은 한 번도 지지 않았고 정확히 \$([12])\$경기에서 비겼다\. 청팀의 기록이 적힌 순서대로 상대의 기록을 나열하여 가능한 경우를 모두 쓰고 그 이유를 설명하시오\.$/,
      figure,
    );
    const blue = Array.from(
      fractionText.matchAll(/\\frac\{(\d+)\}\{(\d+)\}/g),
      ([, x, y]) => [Number(x), Number(y)],
    );
    const white = Array.from(decimalText.matchAll(/0\.\d+/g), (m) => m[0]);
    if (
      blue.some(([x, y]) => x >= y || 1000 % y !== 0) ||
      new Set(blue.map(([x, y]) => (x * 1000) / y)).size !== 4 ||
      white.some((x) => !thousandths(x)) ||
      new Set(white.map(thousandths)).size !== 4
    )
      throw Error("각 팀의 네 기록을 확인합니다.");
    const found: string[] = [];
    // Evaluate the 24 complete schedules directly with exact cross products.
    for (const a of white)
      for (const b of white)
        for (const c of white) {
          if (a === b || a === c || b === c) continue;
          const row = [
            a,
            b,
            c,
            white.find((x) => x !== a && x !== b && x !== c)!,
          ];
          const margins = blue.map(
            ([n, d], i) => n * 1000 - d * thousandths(row[i]),
          );
          if (
            margins.every((x) => x >= 0) &&
            margins.filter((x) => x === 0).length === Number(count)
          )
            found.push(order(row));
        }
    return requireList(found).sort().join(", ");
  },
});
