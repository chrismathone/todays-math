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

const equalityEnd =
  "가능한 $(a,b)$를 모두 구하고, 경계에 놓이는 해가 조건을 만족하는지 설명하시오.";
const equalityPrompt = (p: number, q: number, d: number, n: number) =>
  tex`연립방정식 $x+${p}y=a$, $${q}x+${q * p}y=b$에서 $a,b$는 자연수이다. $x,y$가 모두 자연수인 해가 정확히 $${n}$쌍이고, 그중 $x=${d}y$인 해가 있다. ${equalityEnd}`;

function makeEquality(p: number, q: number, d: number, y: number) {
  const a = (p + d) * y;
  const n = Math.floor((a - 1) / p);
  const lower = p * n + 1,
    upper = p * (n + 1);
  const limit = tex`첫째 식에서 $x=a-${p}y$가 양수여야 하므로 $${p}y<a$이다. 자연수 해가 정확히 $${n}$쌍이면 마지막으로 되는 $y$는 $${n}$이고 다음 값은 안 된다. 따라서 $a$의 범위는 $${bounds(lower, upper)}$이다.`;
  const exact = tex`$x=${d}y$인 해를 첫째 식에 넣으면 $a=${p + d}y$이다. 이때 $y$도 자연수이므로 $a$는 $${p + d}$의 배수이다. 앞 범위에 들어 있는 이 배수는 $${a}$뿐이다.`;
  const confirm = tex`이때 $y=${y}$, $x=${d * y}$가 자연수이고 실제로 $x=${d}y$이며, $b=${q}a=${q * a}$로 두면 두 식을 모두 만족한다.`;
  const answer = answerFor([`(${a},${q * a})`]);
  return {
    parameters: { p, q, d, n, equality: true },
    branch: "자연수 해의 개수 범위에서 경계 해가 만드는 배수만 남김",
    content: equalityPrompt(p, q, d, n),
    ...response(
      answer,
      mark(
        tex`두 번째 식에서 첫째 식의 $${q}$배를 빼면 $b=${q}a$이다. 두 식의 왼쪽이 비례하고 실제로 해가 있으므로 이 관계는 반드시 성립한다.`,
        "두 식의 상수항이 같은 배수 관계여야 함을 구했다.",
        "해 하나를 두 식에 대입해 두 상수항의 비를 찾았다.",
        "왼쪽만 같게 만들면 우변을 확인할 필요가 없다고 보았다.",
      ),
      mark(
        limit,
        "자연수인 해를 셀 때 마지막으로 허용되는 $y$를 구했다.",
        "가능한 $y$와 그 바로 다음 값을 첫째 식에 차례로 넣어 부등식을 세웠다.",
        "자연수 후보에서 $y=0$을 포함했다.",
      ),
      mark(
        exact,
        "등식 조건의 해를 대입하여 $a$가 만족하는 배수 관계를 구했다.",
        "앞의 범위 내의 각 후보에 대해 $x$와 $y$의 경계식이 성립하는 자연수 쌍을 찾아도 된다.",
        "등식으로 주어진 두 양이 한쪽이 더 커야 하는 조건이라고 해석했다.",
      ),
      mark(
        confirm,
        "가능한 두 상수항을 구하거나 경계 해를 원래 식에 바르게 대입했다.",
        "두 상수항에서 자연수 해를 직접 나열한 뒤 경계에 놓이는 쌍을 확인했다.",
        "배수 조건을 만족하는 정수를 범위 확인 없이 전부 답에 썼다.",
      ),
      answer,
    ),
  };
}

function inspectEquality(content: string) {
  const [p, q, qp, n, d] = read(
    content,
    /^연립방정식 \$x\+(\d+)y=a\$, \$(\d+)x\+(\d+)y=b\$에서 \$a,b\$는 자연수이다\. \$x,y\$가 모두 자연수인 해가 정확히 \$(\d+)\$쌍이고, 그중 \$x=(\d+)y\$인 해가 있다\. 가능한 \$\(a,b\)\$를 모두 구하고, 경계에 놓이는 해가 조건을 만족하는지 설명하시오\.$/,
  ).map(Number);
  requireCondition(qp === q * p && p >= 2 && p <= 7 && n >= 2 && n <= 15);
  const matches = [];
  for (let a = 1; a <= p * (n + 1); a++) {
    const solutions = range(1, a - 1).flatMap((x) => {
      const y = (a - x) / p;
      return Number.isInteger(y) ? [{ x, y }] : [];
    });
    const edge = solutions.find(({ x, y }) => x === d * y);
    if (solutions.length === n && edge) matches.push({ a, ...edge });
  }
  requireCondition(matches.length === 1);
  const { a, x, y } = matches[0];
  return {
    answer: answerFor([`(${a},${q * a})`]),
    methods: [
      [`$b=${q}a$`],
      [bounds(p * n + 1, p * (n + 1))],
      [`$a=${p + d}y$`],
      [`$y=${y}$`, `$x=${x}$`],
    ],
  };
}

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
  cases: [
    ...givens.map(([p, d, n, m], i) => make(p, 2 + (i % 3), d, n, m)),
    ...range(0, 13).map((i) =>
      makeEquality(
        3 + (i % 5),
        2 + (i % 3),
        2 + (i % 4),
        3 + Math.floor(i / 5),
      ),
    ),
  ],
  inspect(content) {
    if (content.endsWith(equalityEnd)) return inspectEquality(content);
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
