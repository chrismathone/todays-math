import { mark, read, requireCondition, written } from "../foundations/shared";
import { range, response } from "../lessons/shared";
import { special } from "../m2Reach/common";

const tex = String.raw;
const bounds = (low: number, high: number) => tex`${low}\le a\le ${high}`;
const answerFor = (pairs: string[]) =>
  `가능한 $(a,b)$는 $${pairs.join(",\\ ")}$이다.`;

function make(p: number, q: number, d: number, n: number, m: number) {
  const low = p * n + 1;
  const high = p * (n + 1);
  const strongLow = (p + d) * m + 1;
  const strongHigh = (p + d) * (m + 1);
  const first = Math.max(low, strongLow);
  const last = Math.min(high, strongHigh);
  const answer = answerFor(range(first, last).map((a) => `(${a},${q * a})`));
  return {
    parameters: { p, q, d, n, m },
    branch: first === last ? "겹치는 자연수가 하나" : "겹치는 자연수가 여럿",
    content: `연립방정식 $x+${p}y=a$, $${q}x+${q * p}y=b$에서 $a,b$는 자연수이다. $x,y$가 모두 자연수인 해는 정확히 $${n}$쌍이고, 그중 $x>${d}y$인 해는 정확히 $${m}$쌍이다. 가능한 $(a,b)$를 모두 구하고 가능한 값을 빠짐없이 찾은 이유를 설명하시오.`,
    ...response(
      answer,
      mark(
        `둘째 식에서 첫째 식의 $${q}$배를 빼면 $0=b-${q}a$이다. 자연수인 해가 있으므로 $b=${q}a$이다. 이때 둘째 식은 첫째 식의 $${q}$배이므로 $x+${p}y=a$를 만족하는 해가 모두 공통해이다.`,
        "두 식을 소거하여 우변 사이의 관계를 구했다.",
        "공통해 한 쌍을 두 식에 넣어 상수항의 배수 관계를 밝힐 수 있다.",
        "두 식의 좌변이 비례하더라도 우변을 확인하지 않았다.",
      ),
      "첫째 식에서는 임의의 실수 $y$마다 실수 $x$를 하나씩 정할 수 있다. 이 해들 가운데 두 좌표가 자연수인 것만 개수 기록에 포함된다.",
      mark(
        tex`첫째 식을 정리하면 $x=a-${p}y$이다. 자연수 $y$마다 $x$가 하나씩 정해지고, $x>0$이려면 $${p}y<a$여야 한다. 가능한 $y$가 정확히 $${n}$개이려면 $y=${n}$은 되고 $y=${n + 1}$은 안 되어야 한다. 따라서 $${p * n}<a\le ${high}$이고 $a$가 자연수이므로 $${bounds(low, high)}$이다.`,
        "자연수 해를 세는 부등식을 세우거나 마지막으로 허용되는 $y$의 값을 찾았다.",
        "첫째 식에서 $y$를 하나씩 늘릴 때 $x$가 일정하게 줄어드는 것을 이용할 수 있다.",
        "허용되는 첫 번째 값으로 $y=0$을 포함했다.",
      ),
      mark(
        tex`$x>${d}y$를 만족하려면 $a-${p}y>${d}y$, 즉 $${p + d}y<a$여야 한다. 이 조건을 만족하는 자연수 $y$에서는 $x$도 양수이다. 정확히 $${m}$개가 남으려면 $y=${m}$은 되고 $y=${m + 1}$은 안 되어야 한다. 따라서 $${(p + d) * m}<a\le ${strongHigh}$이고 $${bounds(strongLow, strongHigh)}$이다.`,
        "$x$를 소거하여 두 번째 개수를 세는 부등식을 얻었다.",
        "가장 큰 허용값과 그다음 값의 $x$를 비교해 두 경계를 정할 수 있다.",
        `$x=${d}y$인 해도 두 번째 개수에 넣었다.`,
      ),
      mark(
        `두 범위를 모두 만족하는 자연수 $a$의 범위는 $${bounds(first, last)}$이다. 이 범위의 모든 $a$에서 두 개수 조건이 성립하고 $b=${q}a$로 정하면 두 식이 같은 조건을 나타낸다. 범위 밖에서는 두 개수 중 하나 이상이 달라진다. ${answer}`,
        "두 범위의 공통 부분을 구했지만 $b$까지 쓰지 못했거나 끝의 값을 하나 빠뜨렸다.",
        "첫 개수를 만족하는 각 후보를 둘째 개수로 직접 검사할 수 있다.",
        "두 범위 중 한 곳에만 속하는 값도 남겼다.",
      ),
    ),
  };
}

const givens = [
  [3, 2, 6, 3],
  [3, 2, 8, 5],
  [3, 4, 4, 2],
  [3, 4, 9, 4],
  [3, 5, 5, 2],
  [4, 2, 4, 2],
  [4, 2, 7, 5],
  [4, 3, 5, 2],
  [4, 3, 8, 5],
  [4, 5, 4, 2],
  [4, 5, 6, 3],
  [5, 2, 9, 7],
  [5, 3, 4, 2],
  [5, 3, 9, 6],
  [5, 4, 5, 2],
  [5, 4, 7, 4],
  [6, 2, 9, 7],
  [6, 3, 4, 2],
  [6, 3, 7, 5],
  [6, 4, 8, 5],
  [6, 5, 5, 2],
  [6, 5, 9, 5],
  [7, 2, 7, 6],
  [7, 4, 9, 6],
];

export const naturalSolutionCounts = written({
  id: "reasoning-m2-high-special-system-natural-solution-counts",
  grade: "중2",
  section: special,
  difficulty: "심화상",
  directSelectionOnly: true,
  prerequisites: ["m2-02-03-c5"],
  title: "자연수 해의 두 개수 기록으로 우변 복원하기",
  insight:
    "공통해가 있다는 사실로 두 식의 비례를 확정한 뒤, 서로 다른 두 개수에서 별도의 경계를 역산하고 공통으로 허용되는 자연수를 찾는다.",
  cases: givens.map(([p, d, n, m], i) => make(p, 2 + (i % 3), d, n, m)),
  inspect(content) {
    const [p, q, qp, n, d, m] = read(
      content,
      /^연립방정식 \$x\+([3-7])y=a\$, \$([2-4])x\+([1-9]\d?)y=b\$에서 \$a,b\$는 자연수이다\. \$x,y\$가 모두 자연수인 해는 정확히 \$([4-9])\$쌍이고, 그중 \$x>([2-5])y\$인 해는 정확히 \$([2-7])\$쌍이다\. 가능한 \$\(a,b\)\$를 모두 구하고 가능한 값을 빠짐없이 찾은 이유를 설명하시오\.$/,
    ).map(Number);
    requireCondition(q * p === qp && m < n);
    const all: number[] = [];
    const strong: number[] = [];
    const both: number[] = [];
    // Once a exceeds (p+d)*(n+1), the consecutive y=1,...,n+1
    // all satisfy even the stronger condition. Count actual lattice points.
    for (let a = 1; a <= (p + d) * (n + 1); a++) {
      let count = 0;
      let larger = 0;
      for (let x = 1; x < a; x++) {
        const y = (a - x) / p;
        if (!Number.isInteger(y)) continue;
        count++;
        if (x > d * y) larger++;
      }
      if (count === n) all.push(a);
      if (larger === m) strong.push(a);
      if (count === n && larger === m) both.push(a);
    }
    requireCondition(
      both.length > 0 &&
        both.length < all.length &&
        both.length < strong.length,
    );
    const answer = answerFor(both.map((a) => `(${a},${q * a})`));
    return {
      answer,
      methods: [
        [`0=b-${q}a`, `b=${q}a`],
        [bounds(all[0], all.at(-1)!)],
        [bounds(strong[0], strong.at(-1)!)],
        [bounds(both[0], both.at(-1)!), answer],
      ],
    };
  },
});
