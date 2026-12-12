import type { ReasoningCase } from "../types";
import {
  list,
  mark,
  operand,
  pairs,
  read,
  root,
  roots,
  signed,
} from "./shared";

// In every row one odd-sized choice has the desired sum but is unreachable.
// Of the two even-sized choices, either can win or they can tie.
const settings = [
  [[2, 12, 13, 3, 10], 10],
  [[9, 2, 7, 11, 13], 2],
  [[3, 8, 5, 9, 14], 5],
  [[5, 14, 9, 13, 4], 9],
  [[9, 3, 7, 6, 2], 9],
  [[5, 11, 9, 6, 2], 11],
  [[9, 4, 12, 8, 3], 12],
  [[8, 3, 14, 6, 11], 14],
  [[2, 3, 5, 4, 9], -5],
  [[11, 3, 6, 8, 2], -8],
  [[2, 11, 4, 5, 9], -9],
  [[14, 7, 5, 2, 12], -12],
] as const;

function make([values, target]: (typeof settings)[number]): ReasoningCase {
  const squares = values.map((v) => v * v);
  const symbols = squares.map((v) => `$\\pm${root(v)}$`).join(", ");
  const total = values.reduce<number>((sum, v) => sum + v, 0);
  const change = (total - target) / 2;
  const missing = total - change;
  const complements = values.map((v) => change - v);
  const groups: number[][] = [];
  const odd: number[] = [];
  for (const [i, value] of values.entries()) {
    if (value === change) odd.push(value);
    for (let j = i + 1; j < values.length; j++) {
      if (value + values[j] === change) groups.push([i, j]);
      for (let k = j + 1; k < values.length; k++)
        if (value + values[j] + values[k] === change)
          odd.push(value, values[j], values[k]);
    }
  }
  const two = pairs(groups.map((ids) => ids.map((i) => values[i])));
  const four = values.flatMap((v, i) => (v === missing ? [] : [i]));
  if (four.length === 4) groups.push(four);
  const possibilities = groups.map((ids) => {
    const points = ids.map((i) => i + 1);
    const prefix = [0, 1, 2, 3].map((i) => ids.filter((j) => j <= i).length);
    const cuts = prefix.flatMap((n, i) => (n % 2 ? [i + 1] : []));
    const line = values.map((v, i) => (ids.includes(i) ? -v : v));
    const sum = line.map((v, i) => (i ? signed(v) : String(v))).join("");
    const explanation = `$${points.join(",")}$번 칸을 음수로 만들 때 각 경계 왼쪽의 음수 개수는 차례로 $${prefix.join(",")}$이다. 따라서 $${cuts.join(",")}$번 경계를 한 번씩 쓰면 합은 $${sum}=${target}$이다.`;
    return {
      negatives: line.filter((v) => v < 0),
      cost: cuts.length,
      explanation,
    };
  });
  const best = Math.min(...possibilities.map((s) => s.cost));
  const winners = possibilities.filter((s) => s.cost === best);
  const answer = `최소 $${best}$번, 음수의 나열은 ${pairs(winners.map((w) => w.negatives))}`;
  const [u, v] = possibilities;
  return {
    parameters: { squares, target },
    branch:
      winners.length === 2
        ? "두 선택이 공동 최소"
        : winners[0].negatives.length === 4
          ? "네 칸이 더 빠른 경우"
          : "두 칸이 더 빠른 경우",
    content: `다섯 칸의 표시는 왼쪽부터 ${symbols}이다. 처음에는 모두 양의 제곱근을 고른다. 한 번에 이웃한 두 칸에서 동시에 선택을 바꾼다. 합이 $${target}$인 경우의 최소 횟수와 그때 고른 음수를 왼쪽부터 나열한 결과를 모두 구하고 그 이유를 설명하시오.`,
    answer,
    steps: [
      `제곱하여 ${list(squares)}이 되는 양수는 차례로 $${values.join(",")}$이다. 합은 $${values.join("+")}=${total}$이다. 음수로 바뀐 칸에서는 그 수의 두 배만큼 합이 줄어든다.`,
      `마지막에 고른 음수의 절댓값의 합을 $s$라 하면 $${total}-2s=${target}$이다. 따라서 $2s=${total}-${operand(target)}=${2 * change}$이고 $s=${2 * change}\\div 2=${change}$이다.`,
      `양수 둘을 바꾸면 음수가 두 개 늘고 음수 둘을 바꾸면 두 개 줄며 부호가 다르면 개수는 그대로이다. 처음에 없었으므로 끝에도 짝수 개이다. $s>0$이므로 두 개 또는 네 개뿐이다. ${odd.length === 1 ? `$-${change}$ 하나만 음수인 경우는` : `$${odd.join("+")}=${change}$이지만 이 세 칸만 음수인 경우는`} 이 조건에 맞지 않는다.`,
      `두 개라면 $${change}$에서 처음 다섯 수를 하나씩 뺀 결과가 나머지 네 수 중에 있어야 한다. 그 결과는 차례로 ${list(complements)}이므로 같은 칸을 두 번 쓰지 않고 만들 수 있는 짝은 ${two}이다.`,
      `네 개라면 양수로 남길 한 칸의 값은 $${total}-${change}=${missing}$이다. ${four.length === 4 ? `이 값을 뺀 나머지 네 칸이 후보이다.` : `처음 다섯 수에 $${missing}$이 없으므로 불가능하다.`}`,
      `칸 사이의 경계에 왼쪽부터 $1,2,3,4$번을 붙인다. 한 경계의 왼쪽만 보면 그 경계를 사이에 둔 두 칸을 바꿀 때만 음수 개수의 홀짝이 바뀐다. 왼쪽 안에서만 바꾸면 두 칸이 함께 바뀌기 때문이다.`,
      `따라서 왼쪽에 음수가 홀수 개인 경계는 적어도 한 번씩 써야 한다. 그 경계들만 한 번씩 쓰면 왼쪽의 음수 개수가 모두 원하는 홀짝이 된다. 왼쪽부터 한 칸씩 포함할 때 홀짝이 바뀌는 칸이 음수이다. 마지막 칸도 전체 음수 개수가 짝수여야 하므로 정해진다.`,
      ...possibilities.map((s) => s.explanation),
      `두 경우에 필요한 횟수는 차례로 $${u.cost}$번, $${v.cost}$번이다. 따라서 ${answer}이다.`,
    ],
    methods: [
      mark(
        `초기 합 $${total}$과 목표인 $${target}$의 차를 이용하여 $s=${change}$을 얻었다.`,
        `다섯 양의 제곱근의 합을 $${total}$으로 구했다.`,
        `양수끼리의 합과 음수의 절댓값의 합을 더하면 $${total}$이라는 식도 함께 풀었다.`,
        `합의 차 $${2 * change}$를 그대로 음수의 절댓값의 합으로 보았다.`,
      ),
      mark(
        `홀수 개를 제외하고 두 칸의 짝과 양수로 남길 값 $${missing}$을 모두 조사했다.`,
        `음수의 개수는 처음처럼 짝수임을 보였다.`,
        `다섯 부호 중 음수가 둘 또는 넷인 모든 선택에서 합을 계산했다.`,
        `합만 맞는 음수 ${list(odd.map((v) => -v))}를 가능한 선택으로 보았다.`,
      ),
      mark(
        `경계마다 왼쪽의 음수 개수를 세어 두 선택에 $${u.cost}$번, $${v.cost}$번 이상 필요함을 보였다.`,
        `한 경계의 왼쪽에서 홀짝이 바뀌는 조건을 밝혔다.`,
        `첫 칸부터 부호를 맞추며 같은 두 칸을 두 번 바꾸는 일은 지워도 됨을 보였다.`,
        `떨어진 두 칸도 한 번에 바꿀 수 있다고 보았다.`,
      ),
      mark(
        `필요한 경계를 실제로 써서 $${best}$번 만에 합 $${target}$을 만드는 경우를 모두 보였다.`,
        `합이 $${target}$이 되도록 음수 ${list(winners[0].negatives)}를 만드는 순서를 한 가지 제시했다.`,
        `짧은 순서부터 모든 도달 가능한 나열을 적고 처음 합이 $${target}$인 경우를 골랐다.`,
        `바꾼 순서만 다른 같은 나열을 별개의 답으로 셌다.`,
      ),
    ],
  };
}

export const neighbourFlips = roots({
  id: "reasoning-m3-neighbour-flips",
  title: "이웃한 제곱근을 함께 바꾸어 정해진 합 만들기",
  difficulty: "심화상",
  insight:
    "합이 같은 부호 선택도 가능한 이동과 최소 횟수가 다르므로 음수 개수의 홀짝을 전체와 각 경계의 왼쪽에서 따로 살펴야 한다.",
  cases: settings.map(make),
  solve(line) {
    const ns = read(
      line,
      /^다섯 칸의 표시는 왼쪽부터 \$\\pm\\sqrt\{([1-9]\d{0,2})\}\$, \$\\pm\\sqrt\{([1-9]\d{0,2})\}\$, \$\\pm\\sqrt\{([1-9]\d{0,2})\}\$, \$\\pm\\sqrt\{([1-9]\d{0,2})\}\$, \$\\pm\\sqrt\{([1-9]\d{0,2})\}\$이다\. 처음에는 모두 양의 제곱근을 고른다\. 한 번에 이웃한 두 칸에서 동시에 선택을 바꾼다\. 합이 \$(-?[1-9]\d{0,2}|0)\$인 경우의 최소 횟수와 그때 고른 음수를 왼쪽부터 나열한 결과를 모두 구하고 그 이유를 설명하시오\.$/,
    ).map(Number);
    const target = ns.pop()!;
    const start = ns.map(Math.sqrt);
    if (!start.every(Number.isInteger) || new Set(start).size !== 5)
      throw new Error("서로 다른 정수인 제곱근이 필요합니다.");
    // Explore legal moves in increasing length. Keep all first-arrival
    // states, without using parity, cut bounds or subset-sum formulae.
    const seen = new Set([start.join()]);
    let queue = [start];
    for (let depth = 0; queue.length; depth++) {
      const best = queue.filter((r) => r.reduce((a, b) => a + b, 0) === target);
      if (best.length) {
        if (depth === 0) return "최소 $0$번, 음수 없음";
        const rows = best.map((r) => r.filter((x) => x < 0));
        rows.sort(
          (a, b) =>
            a.length - b.length || start.indexOf(-a[0]) - start.indexOf(-b[0]),
        );
        return `최소 $${depth}$번, 음수의 나열은 ${pairs(rows)}`;
      }
      const next: number[][] = [];
      for (const r of queue)
        for (let i = 0; i < 4; i++) {
          const row = r.map((v, j) => (i === j || i + 1 === j ? -v : v));
          if (seen.has(row.join())) continue;
          seen.add(row.join());
          next.push(row);
        }
      queue = next;
    }
    throw new Error("이웃한 칸을 바꾸어 만들 수 없는 합입니다.");
  },
});
