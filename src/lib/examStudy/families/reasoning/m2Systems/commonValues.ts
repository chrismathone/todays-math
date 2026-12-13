import type { ReasoningCase } from "../types";
import {
  coefficient,
  integerSpan,
  linear,
  list,
  mark,
  meaning,
  medium,
  read,
  requireData,
  row,
  tuples,
} from "./common";

// The same right side must work twice, but with different witnesses.
const records = [
  [1, 2, 7, 2, 1, 11, 1, -1],
  [2, 1, 12, 3, 1, 13, 1, -1],
  [4, 1, 14, 2, 3, 27, 1, -1],
  [2, 1, 9, 1, 3, 16, 1, 2],
  [2, 3, 29, 3, 4, 39, 1, 2],
  [2, 1, 11, 4, 1, 13, 2, -1],
  [1, 2, 9, 3, 1, 16, 2, 1],
  [3, 4, 31, 1, 3, 17, 2, 1],
  [1, 2, 9, 3, 2, 19, 1, -2],
  [2, 1, 11, 3, 4, 39, 1, -2],
  [1, 2, 8, 1, 3, 13, 1, 1],
  [2, 3, 29, 4, 3, 31, 2, -3],
] as const;
const intro = "$x$, $y$는 자연수이고 $k$는 정수이다";
const rule =
  "(가)와 (다)를 연립한 해와 (나)와 (다)를 연립한 해가 서로 다른 순서쌍이어야 한다";
const ask =
  "가능한 $(k,x_1,y_1,x_2,y_2)$를 모두 구하고 빠짐없는 이유를 설명하시오";
const order = "두 해를 위 순서대로 $(x_1,y_1)$, $(x_2,y_2)$라 한다";

function make([
  a,
  b,
  m,
  c,
  d,
  n,
  p,
  q,
]: (typeof records)[number]): ReasoningCase {
  const target = linear(p, q);
  function table(label: string, u: number, v: number, r: number) {
    const end = Math.floor((r - v) / u);
    const pairs = integerSpan(1, end)
      .filter((x) => (r - u * x) % v === 0)
      .map((x) => [x, (r - u * x) / v]);
    const values = pairs.map(([x, y]) => p * x + q * y);
    const [x, y] = pairs[0];
    const test =
      v === 1
        ? "이 범위의 모든 자연수에 대해 양의 정수인 $y$가 정해진다."
        : `$${r}-${coefficient(u)}x$가 $${v}$의 배수인 $x$만 남기면 ${list(pairs.map((pair) => pair[0]))}이다.`;
    return {
      pairs,
      values,
      steps: [
        `${label}에서 $y\\ge 1$이므로 $${coefficient(u)}x\\le ${r}-${v}=${r - v}$이다. 따라서 $x$는 $1$부터 $${end}$까지이다. ${test}`,
        `$y=(${r}-${coefficient(u)}x)\\div ${v}$에서 얻은 해는 ${tuples(pairs)}이다. 첫 쌍은 $(${r}-${u}\\times ${x})\\div ${v}=${y}$로 확인된다.`,
        `${label}의 해를 (다)에 넣어 구한 $k$는 차례로 ${list(values)}이다. 첫 값은 $${p}\\times ${x}${q > 0 ? "+" : ""}${q}\\times ${y}=${values[0]}$이다.`,
      ],
    };
  }
  const first = table("(가)", a, b, m),
    second = table("(나)", c, d, n);
  const common = first.values
    .filter((k) => second.values.includes(k))
    .sort((x, y) => x - y);
  const matches = common.map((k) => [
    k,
    ...first.pairs[first.values.indexOf(k)],
    ...second.pairs[second.values.indexOf(k)],
  ]);
  const keep = matches.filter(([, x, y, u, v]) => x !== u || y !== v);
  const answer = tuples(keep);
  const rejected = matches.find(([, x, y, u, v]) => x === u && y === v);
  return {
    parameters: { a, b, m, c, d, n, p, q },
    branch: rejected
      ? keep.length === 1
        ? "같은 해를 제외하고 한 값"
        : "같은 해를 제외하고 두 값"
      : "두 값 모두 서로 다른 해",
    content: `${intro}. (가) $${row(a, b, m)}$, (나) $${row(c, d, n)}$, (다) $${target}=k$. ${rule}. ${order}. ${ask}.`,
    answer,
    steps: [
      `(가)의 해와 (나)의 해를 따로 구한다. 두 쌍에서 $${target}$의 값이 같아야 하나의 $k$로 (다)를 두 번 쓸 수 있다.`,
      ...first.steps,
      ...second.steps,
      `두 목록에 공통인 수는 ${list(common)}이고 각 목록에 한 번씩만 있다. 따라서 각각의 수에 대응하는 두 해는 한 쌍씩 정해진다.`,
      ...matches.map(
        ([k, x, y, u, v]) =>
          `$k=${k}$일 때 두 해는 $(${x},${y})$, $(${u},${v})$이다. ${x === u && y === v ? "같은 순서쌍이므로 제외한다." : "서로 다른 순서쌍이므로 남긴다."}`,
      ),
      `자연수인 해를 모두 대조했으므로 답은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `(가)의 자연수 해 ${tuples(first.pairs)}를 $y\\ge 1$과 정수 조건으로 빠짐없이 구했다.`,
        `(가)에서 $${coefficient(a)}x\\le ${m - b}$까지 범위를 좁혔다.`,
        `$${b}$씩 줄어드는 $${m}-${coefficient(b)}y$에서 $${a}$의 양의 배수를 골랐다.`,
        `(가)에서 $${coefficient(a)}x+${coefficient(b)}y=${m}$만 확인하고 $y$가 자연수인지 검사하지 않았다.`,
      ),
      mark(
        `(나)의 해 ${tuples(second.pairs)}를 구하고 두 목록에서 $${target}$의 공통값 ${list(common)}를 찾았다.`,
        `(나)의 자연수 해 $${second.pairs.length}$쌍을 빠짐없이 찾았다.`,
        `(가)에서 얻은 $k$의 후보 ${list(first.values)}를 하나씩 (나), (다)에 넣어 자연수 해를 구했다.`,
        `(나)의 첫 해에 해당하는 $k=${second.values[0]}$만 구하고 다른 해를 누락했다.`,
      ),
      mark(
        `공통값마다 양쪽 순서쌍을 대조하여 서로 다른 경우 $${keep.length}$개만 남기고 각 목록에서 다른 해가 없음을 확인했다.`,
        `$k=${keep[0][0]}$일 때 첫 해 $(${keep[0][1]},${keep[0][2]})$에 대응하는 둘째 해를 찾았다.`,
        `두 해 목록에서 한 쌍씩 고른 뒤 같은 쌍을 먼저 빼고 $${target}$의 값이 일치하는 조합을 모두 표시했다.`,
        rejected
          ? `$k=${rejected[0]}$에서 두 해가 같은데도 포함했다.`
          : `$k=${keep[0][0]}$에서 두 순서쌍이 달라야 한다는 조건을 반대로 적용했다.`,
      ),
    ],
  };
}

export const commonValues = medium({
  id: "reasoning-m2-systems-common-values",
  section: meaning,
  title: "두 연립방정식에 함께 쓰는 우변",
  insight:
    "한 식의 자연수 해를 모두 찾은 뒤 같은 우변을 만드는 두 목록의 쌍을 연결해야 한다. 우변이 같아도 해까지 같으면 조건을 어긴다.",
  cases: records.map(make),
  solve(content, figure) {
    const [, [A, B, M, C, D, N, P, sign, Q]] = read(
      content,
      figure,
      intro,
      /\(가\) \$([2-9]?)x\+([2-9]?)y=([1-9]\d?)\$, \(나\) \$([2-9]?)x\+([2-9]?)y=([1-9]\d?)\$, \(다\) \$([2-9]?)x([+-])([2-9]?)y=k\$/,
      rule,
      order,
      ask,
    );
    const [a, b, m, c, d, n, p, q] = [A, B, M, C, D, N, P, sign + (Q || 1)].map(
      (s) => Number(s || 1),
    );
    requireData(a * q !== b * p && c * q !== d * p);
    // Pair the witnesses directly. No author table or projection lookup.
    const results: number[][] = [];
    for (let x = 1; x < m; x++)
      for (let y = 1; y < m; y++) {
        if (a * x + b * y !== m) continue;
        for (let u = 1; u < n; u++)
          for (let v = 1; v < n; v++)
            if (
              c * u + d * v === n &&
              (u !== x || v !== y) &&
              p * (x - u) === q * (v - y)
            )
              results.push([p * x + q * y, x, y, u, v]);
      }
    requireData(results.length);
    return tuples(results.sort(([k], [l]) => k - l));
  },
});
