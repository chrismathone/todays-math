import { iGa } from "@/lib/middle/m2Josa";
import { list, mark, medium, read } from "../m1Medium/shared";
import type { ReasoningCase } from "../types";

// Coefficient of x, last substitution for a, number and sum of positive
// integral solutions. Even given the sum, the count cannot be inferred.
const givens = [
  [3, 8, 2, 9],
  [3, 10, 3, 18],
  [4, 17, 4, 30],
  [2, 11, 5, 45],
  [4, 22, 5, 45],
  [5, 17, 3, 18],
  [3, 14, 4, 30],
  [4, 6, 2, 5],
  [4, 11, 3, 9],
  [3, 11, 4, 18],
  [4, 13, 4, 18],
  [3, 14, 5, 30],
  [5, 12, 3, 9],
  [5, 8, 2, 3],
] as const;

function make([m, last, count, sum]: (typeof givens)[number]): ReasoningCase {
  const gaps = Array.from({ length: count }, (_, i) => i);
  const extra = gaps.reduce((a, b) => a + b);
  const first = (sum - extra) / count,
    end = first + count - 1;
  const roots = gaps.map((n) => first + n);
  const values: number[] = [];
  const work: string[] = [];
  const rejected: number[] = [];
  for (let a = 1; a <= m; a++) {
    const used = gaps.map((i) => a + m * i);
    const limit = used[used.length - 1];
    const after = limit + m;
    const b = m * end + a;
    const following = used.slice(1).map((v, i) => `$${used[i]}+${m}=${v}$`);
    const line = `가장 큰 해에 대응하는 $a$가 $${a}$이면 $b=${m}\\times${end}+${a}=${m * end}+${a}=${b}$이다. 해를 $1$씩 줄일 때 필요한 다음 $a$의 값은 차례로 ${following.join(", ")}이다.`;
    if (limit > last) {
      rejected.push(b);
      work.push(
        `${line} 해 $${first}$에 필요한 값이 $${limit}>${last}$이므로 제외한다.`,
      );
    } else if (first > 1 && after <= last) {
      rejected.push(b);
      work.push(
        `${line} 그런데 $a=${limit}+${m}=${after}$도 $${last}$ 이하이므로 $x=${first}-1=${first - 1}$까지 기록된다. 해가 더 생겨 제외한다.`,
      );
    } else {
      values.push(b);
      const check = used.map(
        (n, i) => `$${m}\\times${end - i}+${n}=${m * (end - i)}+${n}=${b}$`,
      );
      work.push(
        `${line} 모두 범위 안에 있다. ${first === 1 ? `이보다 작은 해는 $0$ 이하이므로 기록되지 않는다.` : `한 번 더 늘리면 $${limit}+${m}=${after}>${last}$이므로 해가 더 생기지 않는다.`}`,
        `실제로 해를 큰 수부터 넣으면 ${check.join(", ")}이므로 모두 원래 방정식의 해이다.`,
      );
    }
  }
  const answer = list(values);
  const low = last < count * m;
  return {
    parameters: { m, last, count, sum },
    branch: low ? "가장 작은 해가 빠짐" : "더 작은 해까지 기록됨",
    content: `자연수 $b$를 하나 정하고 $a$에 $1$부터 $${last}$까지의 자연수를 차례로 넣어 방정식 $${m}x+a=b$를 풀었다. 해가 자연수인 경우에만 그 해를 적었더니 적힌 수는 $${count}$개이고 그 합은 $${sum}$이었다. 가능한 $b$를 모두 구하고 그 이유를 설명하시오.`,
    answer,
    steps: [
      `양변에서 $a$를 빼면 $${m}x=b-a$이다. 양변을 $${m}$으로 나누면 $x=(b-a)\\div${m}$이므로 해는 하나뿐이다. 해가 자연수일 때 $a$에 $${m}$을 더하면 $b-a$가 $${m}$만큼 작아져 해는 $1$만큼 작아진다.`,
      `서로 다른 두 자연수 해의 차가 $1$이면 그에 대응하는 $a$의 차는 $${m}$이다. 그보다 멀리 떨어진 두 해가 적혔다면 그 사이의 자연수에 맞는 $a$도 두 값 사이에 있어 반드시 사용되었다. 따라서 적힌 해들은 연속한 자연수이다.`,
      `가장 작은 해를 $y$라 하면 합은 $${gaps.map((n) => (n ? `(y+${n})` : "y")).join("+")}=${count}y+(${gaps.join("+")})=${count}y+${extra}$이다. 따라서 $${count}y=${sum}-${extra}=${sum - extra}$이고 $y=${sum - extra}\\div${count}=${first}$이다.`,
      `해들은 $${roots.join(",")}$이고 합은 $${roots.join("+")}=${sum}$이다. 가장 큰 해 $${end}$에 대응하는 $a$가 $${m}$보다 크다면 $a$에서 $${m}$을 빼도 $1$ 이상이므로 $${end}+1=${end + 1}$도 기록된다.`,
      `그러므로 가장 큰 해에 대응하는 $a$는 $1$부터 $${m}$까지이다. 각 경우 해가 $1$씩 작아지도록 $a$를 $${m}$씩 늘려 마지막 해가 빠지거나 다른 자연수 해가 더 들어오는지 검사한다.`,
      ...work,
      `가장 큰 해를 만드는 $a$를 모두 확인했으므로 가능한 $b$는 ${answer}이다.`,
    ],
    methods: [
      mark(
        `연속한 자연수 해에 대응하는 $a$의 간격이 $${m}$임을 밝히고 중간 해가 빠질 수 없는 이유를 설명했다.`,
        `$a$가 $${m}$ 커지면 해가 $1$ 작아진다는 점을 설명했다.`,
        `$b-1$부터 $b-${last}$까지 한 칸씩 작아지는 수 중 $${m}$의 양의 배수만 고르면 몫이 연속함을 보였다.`,
        `$a$가 $1$씩 늘 때마다 해도 정수로 $1$씩 작아진다고 보았다.`,
      ),
      mark(
        `자연수 $${count}$개의 합 $${sum}$에서 가장 작은 해 $${first}$와 가장 큰 해 $${end}$를 얻었다.`,
        `가장 작은 해가 $y$일 때 합을 $${count}y+${extra}$로 나타냈다.`,
        `가장 큰 해에서 거꾸로 $1$씩 빼면서 합을 나타내고 $${count}$배에서 $${extra}$를 빼면 $${sum}$이 됨을 이용했다.`,
        `연속한 수의 합을 한 수가 반복된 합으로 보아 $${sum}\\div${count}$를 가장 작은 해로 삼았다.`,
      ),
      mark(
        `가장 큰 해에 대한 $a$의 후보를 $${m}$개로 좁히고 양 끝을 확인하여 ${answer}만 남겼다.`,
        `$b=${values[0]}$일 때 $${roots.join(",")}$${iGa(end)} 모두 얻어짐을 보였다.`,
        `가장 작은 해 $${first}$가 나오는 $a$부터 $${m}$씩 거꾸로 줄여 해의 개수를 대조하고 더 작은 자연수 해가 나올 수 있는지도 검사했다.`,
        `$b=${rejected[0]}$이면 ${low ? `$${first}$이 기록되지 않는데도` : `$${first - 1}$도 기록되는데`} 가장 큰 해만 보고 가능한 값으로 골랐다.`,
      ),
    ],
  };
}

export const recordedRoots = medium({
  id: "reasoning-m1-equations-recorded-roots",
  section: "일차방정식의 활용(해의 응용)",
  title: "방정식을 풀어 적은 수",
  insight:
    "여러 번의 대입에서 자연수인 해들만 모아도 중간에 빠진 수가 없음을 밝혀야 한다. 해의 양 끝을 정한 뒤 처음과 마지막의 대입 범위가 해의 개수에 미치는 영향을 판정한다.",
  cases: givens.map(make),
  solve(content, figure) {
    const [limit, m, n, total] = read(
      content,
      figure,
      /^자연수 \$b\$를 하나 정하고 \$a\$에 \$1\$부터 \$([1-9]\d?)\$까지의 자연수를 차례로 넣어 방정식 \$([2-9])x\+a=b\$를 풀었다\. 해가 자연수인 경우에만 그 해를 적었더니 적힌 수는 \$([2-9])\$개이고 그 합은 \$([1-9]\d?)\$이었다\. 가능한 \$b\$를 모두 구하고 그 이유를 설명하시오\.$/,
    ).map(Number);
    const answers: number[] = [];
    // Every qualifying b occurs for some natural x up to the required
    // sum. For each such right side, solve all the printed equations,
    // including any additional natural root that exceeds the target sum.
    for (let b = m + 1; b <= m * total + limit; b++) {
      let hits = 0,
        sum = 0;
      for (let a = 1; a <= limit; a++) {
        const root = (b - a) / m;
        if (root > 0 && Number.isInteger(root)) {
          hits++;
          sum += root;
        }
      }
      if (hits === n && sum === total) answers.push(b);
    }
    if (!answers.length) throw Error("그 개수와 합이 동시에 나오지 않습니다.");
    return list(answers);
  },
});
