import { advanced } from "../m1Bridge/advanced";
import {
  expression,
  readCards,
  writeCards,
  type Linear,
} from "../m1Depth/linear";
import { operand } from "../m1Depth/shared";
import { mark, read } from "../m1Medium/shared";
import { fraction, gcd } from "../middle/shared";
import type { ReasoningCase } from "../types";

const givens = [
  [
    [
      [-2, 2],
      [4, 3],
      [4, 4],
      [-4, 5],
    ],
    1,
  ],
  [
    [
      [-2, -1],
      [-1, 0],
      [-5, 14],
      [2, -3],
    ],
    1,
  ],
  [
    [
      [3, 15],
      [-4, -3],
      [-2, -7],
      [4, 1],
    ],
    2,
  ],
  [
    [
      [-1, 11],
      [5, -13],
      [-1, 3],
      [3, -3],
    ],
    2,
  ],
  [
    [
      [-4, 10],
      [-3, 6],
      [4, 5],
      [-1, 1],
    ],
    1,
  ],
  [
    [
      [4, -12],
      [3, -12],
      [-3, 8],
      [-2, 4],
    ],
    2,
  ],
  [
    [
      [-3, 9],
      [-1, 2],
      [-3, -3],
      [-3, 6],
    ],
    2,
  ],
  [
    [
      [-2, 7],
      [-2, 9],
      [-2, 3],
      [2, -11],
    ],
    1,
  ],
  [
    [
      [-5, -5],
      [-2, -3],
      [-4, -9],
      [-5, -7],
    ],
    1,
  ],
  [
    [
      [2, 12],
      [3, 7],
      [-2, 4],
      [1, -3],
    ],
    2,
  ],
  [
    [
      [-5, 9],
      [3, -3],
      [2, -6],
      [-2, -6],
    ],
    1,
  ],
  [
    [
      [-4, -1],
      [3, 5],
      [3, 1],
      [-2, 7],
    ],
    2,
  ],
  // For these rows one pairing balances identically. The two possible
  // assignments of the inner pair and both signs must all be considered.
  [
    [
      [-3, 8],
      [-1, 12],
      [-2, 8],
      [-2, 12],
    ],
    2,
  ],
  [
    [
      [1, -6],
      [1, 0],
      [3, -6],
      [-1, 0],
    ],
    1,
  ],
  [
    [
      [1, -8],
      [4, -2],
      [4, -11],
      [1, 1],
    ],
    2,
  ],
  [
    [
      [-3, 2],
      [-4, 9],
      [-3, 4],
      [-4, 7],
    ],
    1,
  ],
] as const;
function answerText(pairs: string[][]) {
  return pairs.map(([x, d]) => `$(${x},${d})$`).join(", ");
}

function make([terms, k]: (typeof givens)[number]): ReasoningCase {
  const work: string[] = [];
  const trials = new Set<number>();
  const results: number[][] = [];
  const sums: string[] = [];
  let impossible = false;
  function combine(i: number, j: number, op: "+" | "-"): Linear {
    const [p, q] = terms[i],
      [u, v] = terms[j];
    const row: Linear = op === "+" ? [p + u, q + v] : [p - u, q - v];
    work.push(
      `$(${expression(terms[i])})${op}(${expression(terms[j])})=(${p}${op}${operand(u)})x+(${q}${op}${operand(v)})=${expression(row)}$이다.`,
    );
    return row;
  }
  function solvePair(left: Linear, right: Linear) {
    const [m, u] = left,
      [n, v] = right;
    const intro = `$${expression(left)}=${expression(right)}$에서 이항하면 $(${m}-${operand(n)})x=${v}-${operand(u)}$이다.`;
    const coef = m - n,
      difference = v - u;
    if (!coef) {
      work.push(
        `${intro} $0\\times x=${difference}$이므로 ${difference === 0 ? "모든 수에서 참이다." : "어떤 수를 넣어도 거짓이다."}`,
      );
      if (difference !== 0) impossible = true;
      return difference === 0;
    }
    const x = difference / coef;
    trials.add(x);
    work.push(
      `${intro} $${expression([coef, 0])}=${difference}$이므로 $x=${difference}\\div${operand(coef)}=${x}$이다.`,
    );
    return false;
  }

  work.push(
    `세 간격의 비가 $1:${k}:1$이므로 모두 양수이다. 작은 수부터 $a,b,c,d$라 하면 양 끝의 간격이 같아 $b-a=d-c$이다. 양변에 $a$와 $c$를 더하면 $b+c=a+d$이다. 따라서 네 식을 합이 같은 두 쌍으로 나눌 수 있어야 한다.`,
    `첫 식과 짝을 이루는 식이 정해지면 나머지 두 식이 다른 쌍이다. 각 쌍의 합이 같은지 먼저 조사하고, 그 뒤 실제 순서와 가운데 간격을 확인한다.`,
  );
  let balanced = false;
  for (const j of [1, 2, 3]) {
    const [p, q] = [1, 2, 3].filter((i) => i !== j);
    work.push(
      `첫 식과 ${["", "둘째", "셋째", "넷째"][j]} 식을 짝지으면 두 쌍의 합은 다음과 같다.`,
    );
    const first = combine(0, j, "+"),
      second = combine(p, q, "+");
    sums.push(`$${expression(first)}=${expression(second)}$`);
    if (!solvePair(first, second)) continue;

    balanced = true;
    work.push(
      `작은 수부터 $a<b<c<d$이다. $a$와 $b$를 묶으면 $a<c$, $b<d$이므로 $a+b<c+d$이다. $a$와 $c$를 묶어도 $a<b$, $c<d$이므로 $a+c<b+d$이다. 따라서 합이 같은 묶음은 양 끝과 안쪽으로 나누는 한 가지뿐이다.`,
    );
    const times = (k + 2) / k;
    work.push(
      `합만으로 $x$가 정해지지 않는다. 양 끝의 간격을 각각 $t$라 하면 가운데 간격은 $${k === 1 ? "t" : "2t"}$이다. 가장 큰 수와 작은 수의 차는 $t+${k === 1 ? "t" : "2t"}+t=${k + 2}t$이므로 안쪽 두 수의 차의 $${k + 2}\\div${k}=${times}$배이다.`,
    );
    const u = combine(0, j, "-"),
      v = combine(p, q, "-");
    work.push(
      `어느 쌍이 양 끝이고 어느 쪽 수가 더 큰지 모르므로 두 차 $${expression(u)}$, $${expression(v)}$ 중 하나가 다른 하나의 $${times}$배 또는 $-${times}$배인 경우를 모두 확인한다.`,
    );
    for (const [left, right] of [
      [u, v],
      [v, u],
    ])
      for (const scale of [times, -times]) {
        const [m, n] = right;
        const target: Linear = [m * scale, n * scale];
        work.push(
          `$${scale}(${expression(right)})=(${scale}\\times${operand(m)})x+(${scale}\\times${operand(n)})=${expression(target)}$이므로 이 식과 $${expression(left)}$의 값이 같은 경우를 구한다.`,
        );
        solvePair(left, target);
      }
    break;
  }
  const possible = [...trials].sort((a, b) => a - b);
  let trap = "";
  for (const x of possible) {
    const values = terms.map(([m, n]) => m * x + n);
    const [a, b, c, d] = [...values].sort((m, n) => m - n);
    const gaps = [b - a, c - b, d - c];
    const hits = gaps[0] > 0 && gaps[1] === k * gaps[0] && gaps[2] === gaps[0];
    const steps = terms.map(
      ([m, n], i) =>
        `$${m}\\times${operand(x)}+${operand(n)}=${m * x}+${operand(n)}=${values[i]}$`,
    );
    work.push(
      `$x=${x}$을 처음 네 식에 차례로 대입하면 ${steps.join(", ")}이다.`,
      `작은 순서로 나열한 네 수는 $${[a, b, c, d].join(",")}$이다. 차는 $${b}-${operand(a)}=${b - a}$, $${c}-${operand(b)}=${c - b}$, $${d}-${operand(c)}=${d - c}$이다. ${hits ? `$${k}\\times${b - a}=${c - b}$이고 양 끝의 차가 같으므로 조건에 맞는다.` : `$${k}\\times${b - a}=${k * (b - a)}\\ne${c - b}$이므로 가운데 차가 맞지 않는다.`}`,
    );
    if (hits) results.push([x, gaps[0]]);
    else
      trap = `$x=${x}$일 때 간격이 $${gaps.join(",")}$인데도 양 끝의 간격이 같다는 이유만으로 인정했다.`;
  }
  const answer = answerText(results.map((pair) => pair.map(String)));
  const [x, gap] = results[0];
  const [a, b, c, d] = terms.map(([m, n]) => m * x + n).sort((u, v) => u - v);
  return {
    parameters: { terms, k },
    branch: balanced
      ? "두 합이 항상 같음"
      : results.length > 1
        ? "두 후보가 통과"
        : impossible
          ? "모순인 짝이 있음"
          : "합은 같으나 간격이 다름",
    content: `네 식 ${writeCards(terms)}에 같은 수 $x$를 대입한 뒤 그 값을 작은 수부터 늘어놓았다. 이웃한 두 수의 차를 왼쪽부터 구했더니 그 비가 $1:${k}:1$이었다. 가능한 $x$와 그때의 첫 번째 차를 이 순서로 짝지어 모두 구하고 그 이유를 설명하시오.`,
    answer,
    steps: [
      ...work,
      `비가 맞으려면 위 후보에 반드시 포함되어야 하고, 각 후보의 세 간격을 모두 확인했다. 따라서 답은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `양 끝의 합과 가운데 두 수의 합이 같음을 보이고 ${sums.join(", ")}에서 가능한 묶음을 조사했다.`,
        `작은 순서로 놓았을 때 양 끝의 간격이 같음을 이용해 $b+c=a+d$를 얻었다.`,
        `가장 작은 수에서 시작해 차를 더하면 네 수는 $a$, $a+t$, $a+${k + 1}t$, $a+${k + 2}t$ 꼴이므로 두 합이 같음을 보였다.`,
        `처음 적힌 순서가 크기순이라고 보고 첫 식 $${expression(terms[0])}$의 값을 항상 가장 작다고 보았다.`,
      ),
      mark(
        `${balanced ? "두 쌍의 차에서 배수와 부호를 모두 고려해" : "두 합이 같은 방정식들을 풀어"} 가능한 값이 $${possible.join(",")}$임을 빠짐없이 밝혔다.`,
        `$x=${x}$일 때의 한 가지 짝짓기에서 합이 같음을 확인했다.`,
        `네 식을 작은 순서로 놓는 가능한 방법마다 이웃한 두 차가 $1:${k}$가 되는 식과 양 끝의 간격이 같은 식을 각각 검토했다.`,
        balanced
          ? `두 쌍의 합이 같다는 사실로 $x=${x}$ 하나만 확인하고 $x=${results[1][0]}$도 가능함을 놓쳤다.`
          : trap,
      ),
      mark(
        `원래 네 식에 후보를 대입하고 세 차의 비까지 확인해 ${answer}만 남겼다.`,
        `$x=${x}$에서 네 수가 $${a},${b},${c},${d}$ 순서임을 구했다.`,
        `각 후보에서 가장 작은 값에 필요한 간격을 차례로 더해 확인했다. $x=${x}$일 때 $${a}+${gap}=${b}$, $${b}+${gap * k}=${c}$, $${c}+${gap}=${d}$임을 보였다.`,
        `$x=${x}$일 때 가장 큰 값과 작은 값의 차 $${d - a}$를 첫 번째 간격으로 썼다.`,
      ),
    ],
  };
}

export const gaps = advanced({
  id: "reasoning-m1-equations-gaps",
  section: "일차방정식의 풀이",
  title: "네 식의 값과 세 간격",
  insight:
    "값의 순서가 정해지지 않아 세 가지 묶음의 합을 비교해야 한다. 합이 늘 같은 경우에는 두 쌍의 차를 비교하고 어느 경우든 실제로 나열한 세 간격을 검산한다.",
  cases: givens.map(make),
  solve(content, figure) {
    const [printed, factor] = read(
      content,
      figure,
      /^네 식 ([\dx$+ ,\-]+)에 같은 수 \$x\$를 대입한 뒤 그 값을 작은 수부터 늘어놓았다\. 이웃한 두 수의 차를 왼쪽부터 구했더니 그 비가 \$1:([1-9]):1\$이었다\. 가능한 \$x\$와 그때의 첫 번째 차를 이 순서로 짝지어 모두 구하고 그 이유를 설명하시오\.$/,
    );
    const cards = readCards(printed);
    if (cards.length !== 4 || new Set(printed.split(", ")).size !== 4)
      throw Error("서로 다른 네 식이 필요합니다.");
    const k = Number(factor);
    const found: { n: number; d: number; gap: number }[] = [];
    // Try every ordering. Measure the defects of the two ratio tests
    // at zero and one, then check an isolated candidate without rounding.
    function order(remaining: Linear[], chosen: Linear[]) {
      if (remaining.length) {
        for (const row of remaining)
          order(
            remaining.filter((x) => x !== row),
            [...chosen, row],
          );
        return;
      }
      function inspect(n: number, d: number) {
        const [a, b, c, e] = chosen.map(([m, s]) => m * n + s * d);
        return [c - b - k * (b - a), e - c - (b - a), b - a];
      }
      const zero = inspect(0, 1),
        one = inspect(1, 1);
      const pos = [0, 1].find((i) => zero[i] !== one[i]);
      if (pos === undefined) {
        if (!zero[0] && !zero[1] && (zero[2] > 0 || one[2] !== zero[2]))
          throw Error("가능한 값이 무수히 많습니다.");
        return;
      }
      const dy = one[pos] - zero[pos];
      const div = gcd(Math.abs(zero[pos]), Math.abs(dy));
      const n = (-zero[pos] * Math.sign(dy)) / div,
        d = Math.abs(dy) / div;
      const [f, g, gap] = inspect(n, d);
      if (!f && !g && gap > 0) found.push({ n, d, gap });
    }
    order(cards, []);
    if (!found.length) throw Error("주어진 비로 나열할 수 없습니다.");
    found.sort((a, b) => a.n * b.d - b.n * a.d);
    return answerText(
      found.map(({ n, d, gap }) => [fraction(n, d), fraction(gap, d)]),
    );
  },
});
