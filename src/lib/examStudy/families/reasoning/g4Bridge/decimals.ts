import { check, mark, read } from "../g4Medium/common";
import { numbers } from "../g4Depth/shared";
import type { ReasoningCase, ReasoningFamily } from "../types";

type Rule = "작다" | "크지 않다" | "크다" | "작지 않다";
type Cards = readonly [
  digits: readonly [number, number, number, number],
  middleA: number | null,
  middleB: number | null,
  ruleA: Rule,
  limitA: string,
  ruleB: Rule,
  limitB: string,
];

// The fixed hundredths (when present) are printed, not extra cards.
const cards: readonly Cards[] = [
  [[0, 1, 6, 9], 4, 3, "크다", "0.14", "크지 않다", "0.93"],
  [[0, 2, 7, 8], 4, 3, "크다", "0.24", "크다", "0.73"],
  [[0, 2, 8, 9], null, 5, "작다", "0.29", "작다", "0.95"],
  [[0, 3, 6, 7], null, 4, "크다", "0.06", "크지 않다", "0.64"],
  [[0, 1, 6, 8], null, 2, "작지 않다", "0.08", "작다", "0.82"],
  [[0, 3, 8, 9], 6, null, "작지 않다", "0.36", "크지 않다", "0.93"],
  [[0, 4, 4, 9], 7, null, "작지 않다", "0.47", "작다", "0.94"],
  [[0, 2, 2, 7], null, 4, "크다", "0.02", "작다", "0.74"],
  [[0, 5, 5, 9], null, null, "작지 않다", "0.09", "크지 않다", "0.9"],
  [[0, 0, 1, 7], 5, null, "작다", "0.15", "작다", "0.71"],
  [[0, 0, 3, 8], 6, null, "크다", "0.06", "작다", "0.8"],
  [[0, 1, 9, 9], null, null, "크다", "0.01", "작지 않다", "0.9"],
];

const write = (start: number, middle: number | null, end: number) =>
  `0.${start}${middle ?? ""}${end}`;
const form = (fixed: number | null) => `$0.\\square${fixed ?? ""}\\square$`;
const pad = (s: string) => s.padEnd(5, "0");
function compare(a: string, b: string) {
  return `$${pad(a)}${pad(a) === pad(b) ? "=" : pad(a) < pad(b) ? "<" : ">"}${pad(b)}$`;
}
function permitted(value: string, rule: Rule, bound: string) {
  if (pad(value) === pad(bound)) return rule.includes("않다");
  return pad(value) < pad(bound)
    ? rule === "작다" || rule === "크지 않다"
    : rule === "크다" || rule === "작지 않다";
}

function decimals([
  digits,
  middleA,
  middleB,
  ruleA,
  limitA,
  ruleB,
  limitB,
]: Cards): ReasoningCase {
  const groups: string[] = [];
  const seen = new Set<string>();
  const accepted: { a: string; b: string; pair: string }[] = [];
  let same = "";
  // First place the two tenths in weakly increasing order. The two
  // remaining cards may or may not admit both assignments.
  for (let i = 0; i < 3; i++)
    for (let j = i + 1; j < 4; j++) {
      const left = digits[i],
        right = digits[j];
      const start = `$(${left}, ${right})$`;
      if (seen.has(start)) continue;
      seen.add(start);
      const [u, v] = digits.filter((_, k) => k !== i && k !== j);
      const choices =
        u === v
          ? [[u, v]]
          : [
              [u, v],
              [v, u],
            ];
      const attempts = choices.map(([x, y]) => {
        const a = write(left, middleA, x),
          b = write(right, middleB, y);
        const pair = `$(${a}, ${b})$`;
        if (pad(a) >= pad(b))
          return `${pair}에서는 ${compare(a, b)}이므로 (가)가 더 작아야 한다는 조건에 맞지 않는다.`;
        if (!permitted(a, ruleA, limitA))
          return `${pair}에서는 ${compare(a, limitA)}이므로 (가)의 조건에 맞지 않는다.`;
        if (!permitted(b, ruleB, limitB))
          return `${pair}에서는 ${compare(b, limitB)}이므로 (나)의 조건에 맞지 않는다.`;
        accepted.push({ a, b, pair });
        if (left === right) same = pair;
        return `${pair}에서는 ${compare(a, b)}이고 ${compare(a, limitA)}, ${compare(b, limitB)}이므로 가능하다.`;
      });
      groups.push(
        `첫째 자리가 ${start}이면 남은 카드는 $${u}$와 $${v}$이다. ${attempts.join(" ")}`,
      );
    }
  check(accepted.length >= 2);
  accepted.sort((p, q) => (p.pair < q.pair ? -1 : p.pair > q.pair ? 1 : 0));
  const answer = accepted.map((o) => o.pair).join(", ");
  const example = accepted[0];
  const used = [
    example.a[2],
    example.a.at(-1)!,
    example.b[2],
    example.b.at(-1)!,
  ].map(Number);
  const note = (rule: Rule, value: string) =>
    `$${value}=${pad(value)}$이고 ‘${rule}’에는 같은 값이 ${rule.includes("않다") ? "들어간다" : "들어가지 않는다"}.`;
  return {
    parameters: { digits, middleA, middleB, ruleA, limitA, ruleB, limitB },
    branch: same
      ? "첫째 자리가 같은 짝도 가능"
      : "첫째 자리에서 두 수의 순서가 결정됨",
    content: `숫자 카드 ${numbers(digits)} 네 장을 한 번씩 써서 (가) ${form(middleA)}, (나) ${form(middleB)}의 네모를 채운다. (가)는 (나)보다 작다.\n\n(가)는 $${limitA}$보다 ${ruleA}. (나)는 $${limitB}$보다 ${ruleB}. (가), (나) 순서로 가능한 두 수의 짝을 모두 구하고, 빠짐없이 찾은 이유를 설명하시오.`,
    answer,
    steps: [
      "자연수 부분은 모두 $0$이므로 소수 첫째 자리부터 오른쪽으로 한 자리씩 비교한다. 처음 다른 숫자가 나오는 자리에서 숫자가 더 작은 쪽이 작은 수이다.",
      `소수 끝에 $0$을 붙여도 크기는 그대로이므로 소수 셋째 자리까지 맞추어 본다. (가)의 기준은 ${note(ruleA, limitA)} (나)의 기준은 ${note(ruleB, limitB)}`,
      `(가)가 (나)보다 작아야 하므로 (가)의 첫째 자리 숫자가 더 클 수는 없다. ${same ? "같은 숫자의 카드가 두 장 있으므로 첫째 자리가 같을 때는 그다음 자리도 비교해야 한다." : "카드 네 장의 숫자가 모두 다르므로 첫째 자리가 같은 경우도 없다."}`,
      `네 장에서 두 장을 골라 작은 숫자부터 놓는다. 같은 숫자끼리 바꾼 경우를 거듭 세지 않으면 첫째 자리의 짝은 ${[...seen].join(", ")}이다. 각 짝에서 두 장이 남으므로 네모에 놓는 순서를 둘 다 확인하되 남은 숫자가 같으면 한 번만 확인한다.`,
      ...groups,
      `예를 들어 ${example.pair}에서 네모에 쓴 카드는 (가)부터 왼쪽에서 오른쪽으로 ${numbers(used)}이다. 남은 짝은 모두 첫째 자리에 놓은 두 장과 남은 두 장을 한 번씩만 썼으므로 실제로 만들 수 있다.`,
      `따라서 가능한 짝은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `크기를 바꾸지 않고 $${limitA}$와 $${limitB}$의 끝에 $0$을 붙여 비교하고 두 조건에서 같은 값의 허용 여부를 각각 구별한다.`,
        `$${limitA}=${pad(limitA)}$임을 보이나 (가)와 (나)의 경계에서 같은 값을 넣을지 판단하지 못한다.`,
        `두 기준 $${limitA}$와 $${limitB}$를 소수점에 맞춰 세로로 쓰고 빈자리에 $0$을 써서 비교한다.`,
        `자릿수가 더 많다는 이유로 $${pad(limitA)}$이 $${limitA}$보다 크다고 본다.`,
      ),
      mark(
        `첫째 자리에 놓을 $${seen.size}$가지 짝을 모두 정하고 남은 두 장을 놓는 순서까지 구별한다.`,
        `${example.pair}처럼 만드는 카드 순서를 찾지만 다른 첫째 자리의 짝을 모두 제시하지 못한다.`,
        `${numbers(digits)}에서 두 장을 골라 (가)의 네모를 채운 다음 남은 두 장으로 (나)를 만들어 두 수와 두 기준을 모두 비교한다.`,
        same
          ? `첫째 자리가 같으면 크기도 같다고 생각하여 ${same}인 경우를 버린다.`
          : `(가)와 (나)의 첫째 자리에 같은 $${digits[1]}$ 카드를 두 번 쓴다.`,
      ),
      mark(
        `남은 두 자리를 바꾸어 가며 세 비교를 모두 적용하고 겹치지 않는 $${accepted.length}$가지 짝을 얻는다.`,
        `${example.pair}에서 쓴 네 숫자와 두 크기 조건을 바르게 확인한다.`,
        `두 기준을 통과한 수를 따로 적고 $${example.a}$와 $${example.b}$처럼 쓴 카드가 서로 겹치지 않는 짝을 만든 후 (가)가 더 작은지 확인한다.`,
        `(나)가 $${limitB}$와 같을 때도 무조건 ${ruleB.includes("않다") ? "제외한다" : "포함한다"}.`,
      ),
    ],
  };
}

export const decimalsFamily: ReasoningFamily = {
  id: "reasoning-g4-bridge-decimals",
  grade: "초4",
  section: "2-3-2 소수의 크기 비교하기",
  title: "두 소수의 크기 조건을 함께 맞추는 카드",
  difficulty: "심화상",
  insight:
    "소수 끝의 영과 같은 수를 허용하는 경계를 구별해야 한다. 첫째 자리의 가능한 짝마다 남은 카드가 달라지므로 두 수의 순서와 각 조건을 동시에 확인한다.",
  cases: cards.map(decimals),
  solve(content, figure) {
    const input = read(
      content,
      /^숫자 카드 \$(\d)\$, \$(\d)\$, \$(\d)\$, \$(\d)\$ 네 장을 한 번씩 써서 \(가\) \$0\.\\square(\d?)\\square\$, \(나\) \$0\.\\square(\d?)\\square\$의 네모를 채운다\. \(가\)는 \(나\)보다 작다\.\n\n\(가\)는 \$(0\.\d{1,2})\$보다 (작다|크다|작지 않다|크지 않다)\. \(나\)는 \$(0\.\d{1,2})\$보다 (작다|크다|작지 않다|크지 않다)\. \(가\), \(나\) 순서로 가능한 두 수의 짝을 모두 구하고, 빠짐없이 찾은 이유를 설명하시오\.$/,
      figure,
    );
    const compare = (v: number, c: number, rule: string) => {
      if (rule === "크지 않다") return v <= c;
      if (rule === "작지 않다") return v >= c;
      return rule === "크다" ? v > c : v < c;
    };
    // Permute the physical cards, including identical-looking ones. No
    // assumptions about the tenths or padded strings in this verification.
    const pairs = new Set<string>();
    function place(placed: string[], remaining: string[]) {
      if (remaining.length) {
        remaining.forEach((v, i) =>
          place(
            [...placed, v],
            remaining.filter((_, j) => j !== i),
          ),
        );
        return;
      }
      const a = `0.${placed[0]}${input[4]}${placed[1]}`,
        b = `0.${placed[2]}${input[5]}${placed[3]}`;
      if (
        +a < +b &&
        compare(+a, +input[6], input[7]) &&
        compare(+b, +input[8], input[9])
      )
        pairs.add(`$(${a}, ${b})$`);
    }
    place([], input.slice(0, 4));
    check(pairs.size);
    return [...pairs].sort().join(", ");
  },
};
