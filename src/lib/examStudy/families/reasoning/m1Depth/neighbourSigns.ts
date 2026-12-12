import { eulReul } from "@/lib/middle/m2Josa";
import type { ReasoningCase, ReasoningFamily } from "../types";
import { operand, read, signSection, total } from "./shared";

// Adjacency costs extra in every case even if an arbitrary pair could
// achieve the same final signs in fewer moves. Half-units are exact.
const rows = [
  [-3.5, 1, -1.5, 8, 7],
  [-6, -1, -7, 8.5, 1.5],
  [-6, -7, 2.5, 4.5, -4],
  [-6, 2.5, 4, 2, -8.5],
  [-3, 2.5, -2, -5, 7.5],
  [1, -4, -8.5, 7, -1.5],
  [-1, -3, -6.5, 7.5, -6],
  [-1.5, 2.5, -1, 8, -6],
  [1, 6.5, -4.5, -7, -8],
  [2.5, -5, 8.5, 3.5, 7.5, -1],
  [-8, -2, -7, -7.5, -2.5, 3],
  [2, -1.5, -3.5, -4, 3, 1],
  [-4, 8, -2.5, -4.5, -5, 7],
  [-2.5, -7.5, 3.5, 6.5, 5.5, -8.5],
  [7, -4.5, 6, -8, -2.5, 1],
];

function frontSigns(values: readonly number[]): string[] {
  let sign = 1;
  return values
    .slice(0, -1)
    .map((x) => ((sign *= Math.sign(x)) > 0 ? "+" : "-"));
}

function make(values: number[]): ReasoningCase {
  const count = values.filter((x) => x < 0).length;
  const odd = count % 2 === 1;
  const sizes = values.map(Math.abs);
  const least = Math.min(...sizes);
  const place = sizes.indexOf(least);
  const target = sizes.map((x, i) => (odd && i === place ? -x : x));
  const before = frontSigns(values);
  const after = frontSigns(target);
  const gaps = before.flatMap((sign, i) => (sign !== after[i] ? [i + 1] : []));
  const changed = values.flatMap((x, i) => (x !== target[i] ? [i + 1] : []));
  const work = values.slice();
  const trace = gaps.map((i) => {
    work[i - 1] *= -1;
    work[i] *= -1;
    return `$${i}$번째 틈 양쪽의 두 수에 각각 $-1$을 곱하면 $${work.join(",")}$ 순서가 된다.`;
  });
  const sum = total(sizes);
  const best = total(target);
  const answer = `가장 큰 합 $${best}$, 최소 $${gaps.length}$회`;
  return {
    parameters: { values },
    branch: !odd
      ? "all-positive"
      : values[place] < 0
        ? "keep-smallest-negative"
        : "move-negative",
    content: `$${values.join(",")}$ 순서로 수를 나란히 썼다. 한 번에 서로 이웃한 두 수를 골라 각각에 $-1$을 곱한다. 이 일을 원하는 만큼 되풀이할 때, 모든 수의 합의 최댓값과 그 합을 만드는 데 필요한 최소 횟수를 구하고 두 값의 근거를 설명하시오.`,
    answer,
    steps: [
      `한 번에 두 수의 부호만 바뀌므로 전체의 곱에는 $(-1)\\times(-1)=1$이 곱해진다. 처음 음수가 $${count}$개이므로 전체의 곱은 계속 ${odd ? "음수" : "양수"}이고, 음수의 개수는 늘 ${odd ? "홀수" : "짝수"}이다.`,
      `부호를 바꾸어도 절댓값의 합은 $${sizes.join("+")}=${sum}$이다. 어떤 수를 양수 대신 음수로 두면 그 절댓값의 두 배만큼 합이 작아진다.`,
      odd
        ? `음수가 적어도 하나 있어야 하므로 절댓값이 가장 작은 $${place + 1}$번째 수만 음수로 두는 것이 가장 유리하다. 절댓값이 모두 다르므로 합이 $${sum}-2\\times${least}=${best}$에 이르려면 반드시 $${target.join(",")}$ 순서가 되어야 한다.`
        : `음수를 하나도 남기지 않으면 합이 $${best}$이다. 이보다 커질 수 없고, 이 값에 이르려면 반드시 $${target.join(",")}$ 순서가 되어야 한다.`,
      `목표에 이르는 데 꼭 필요한 움직임을 찾기 위해 이웃한 두 수 사이의 틈마다 그 왼쪽에 있는 수를 모두 곱해 본다. 틈의 왼쪽에서 두 수를 함께 바꾸거나 오른쪽에서만 바꾸면 이 곱의 부호는 그대로이다. 그 틈을 사이에 둔 두 수를 바꿀 때만 왼쪽의 한 수가 바뀌어 곱의 부호가 달라진다.`,
      `왼쪽부터 수를 하나씩 더 곱하면 각 틈 왼쪽의 곱의 부호는 처음에 $(${before.join(",")})$, 목표에서는 $(${after.join(",")})$이다. 서로 다른 자리는 왼쪽부터 세어 $${gaps.join(",")}$번째이다. 한 번에 한 틈에서만 왼쪽 곱의 부호가 달라지므로 적어도 $${gaps.length}$회가 필요하다.`,
      `처음 배열에서 이 틈을 왼쪽부터 한 번씩 이용한다. ${trace.join(" ")}`,
      `마지막 합은 $${work.map(operand).join("+")}=${total(work)}$이다. 이웃한 두 수씩만 바꾸어 목표에 도달했고 꼭 필요한 틈을 한 번씩만 썼으므로 답은 ${answer}이다.`,
    ],
    methods: [
      {
        full: `두 수에 각각 $-1$을 곱해도 전체 곱의 부호가 바뀌지 않으므로 음수가 ${odd ? "홀수" : "짝수"} 개여야 함을 밝혔다.`,
        partial: `처음 음수 $${count}$개를 세고 처음 곱의 부호를 바르게 판단했다.`,
        alternative: `같은 부호끼리 바꾸면 음수가 두 개 늘거나 줄고, 다른 부호끼리 바꾸면 개수가 그대로이므로 $${count}$개에서 홀짝이 유지됨을 보였다.`,
        error: `한 번에 한 수만 바뀐다고 생각해 음수의 개수가 $${count - 1}$개로 바뀔 수 있다고 보았다.`,
      },
      {
        full: `절댓값의 합 $${sum}$에서 ${odd ? `가장 작은 절댓값 $${least}$의 두 배만 빼면 되는 이유` : "음수가 하나도 없어야 최댓값이 되는 이유"}를 설명하고 목표 배열을 찾았다.`,
        partial: `절댓값을 모두 더해 $${sum}$${eulReul(sum)} 구했으나 실제 가능한 최댓값인지 판단하지 못했다.`,
        alternative: `목표에서 음수가 두 개 더 있다면 둘을 양수로 바꿔 합을 키울 수 있음을 보이고, ${odd ? `남길 음수의 자리를 모두 비교해 $${place + 1}$번째를 골랐다.` : "모든 수가 양수인 배열을 골랐다."}`,
        error: odd
          ? `가장 작은 절댓값을 한 번만 빼 합을 $${sum}-${least}=${sum - least}$이라고 했다.`
          : `$${place + 1}$번째 수만 음수로 남겨 전체 곱의 부호가 달라졌다.`,
      },
      {
        full: `왼쪽 부분의 곱의 부호가 달라진 틈 $${gaps.length}$곳을 찾고 그 틈을 한 번씩만 쓰는 방법을 보였다.`,
        partial: `실제로 $${gaps.length}$회 만에 목표를 만들었지만 더 적은 횟수가 불가능한 이유를 밝히지 못했다.`,
        alternative: `왼쪽 끝부터 목표와 비교해 다르면 오른쪽 이웃과 함께 바꾸고, 같은 틈을 두 번 쓰는 일은 지울 수 있음을 이용해 $${gaps.join(",")}$번째 틈이 꼭 필요함을 보였다.`,
        error: `부호가 다른 자리 $${changed.length}$곳을 둘씩 짝지어 $${changed.length / 2}$회라고 했으나 서로 떨어진 두 수는 한 번에 바꿀 수 없다.`,
      },
    ],
  };
}

export const neighbourSigns: ReasoningFamily = {
  id: "reasoning-m1-neighbour-signs",
  grade: "중1",
  section: signSection,
  title: "이웃한 두 수의 부호를 바꾸어 만드는 가장 큰 합",
  difficulty: "심화상",
  insight:
    "전체 곱의 부호로 가장 유리한 배열을 찾고 왼쪽부터 곱한 값의 부호를 비교해 꼭 써야 하는 이웃 쌍까지 밝혀야 한다.",
  cases: rows.map(make),
  solve(content, figure) {
    const [list] = read(
      content,
      figure,
      /^\$(-?\d+(?:\.5)?(?:,-?\d+(?:\.5)?){3,7})\$ 순서로 수를 나란히 썼다\. 한 번에 서로 이웃한 두 수를 골라 각각에 \$-1\$을 곱한다\. 이 일을 원하는 만큼 되풀이할 때, 모든 수의 합의 최댓값과 그 합을 만드는 데 필요한 최소 횟수를 구하고 두 값의 근거를 설명하시오\.$/,
    );
    const start = list.split(",").map(Number);
    if (start.includes(0))
      throw new Error("부호를 바꿀 수 있는 수만 사용합니다.");
    // Breadth-first search measures the shortest path to every attainable
    // arrangement, including ties. No sign/product argument is assumed.
    const queue = [{ state: start, cost: 0 }];
    const seen = new Set([list]);
    let best = -Infinity,
      min = 0;
    for (const { state, cost } of queue) {
      const value = state.reduce((a, b) => a + b, 0);
      if (value > best) {
        best = value;
        min = cost;
      }
      for (let i = 1; i < state.length; i++) {
        const next = state.slice();
        next[i - 1] = -next[i - 1];
        next[i] = -next[i];
        const key = next.join(",");
        if (!seen.has(key)) {
          queue.push({ state: next, cost: cost + 1 });
          seen.add(key);
        }
      }
    }
    return `가장 큰 합 $${best}$, 최소 $${min}$회`;
  },
};
