import type { ReasoningCase } from "../types";
import { mark, medium, read } from "./common";

const rules = [
  [6, "배수", 2, "합", 8, "적어도 하나"],
  [7, "배수", 3, "합", 9, "정확히 하나"],
  [7, "배수", 3, "차", 2, "적어도 하나"],
  [6, "배수", 3, "차", 3, "정확히 하나"],
  [7, "배수", 3, "배", 2, "적어도 하나"],
  [9, "배수", 3, "배", 3, "정확히 하나"],
  [7, "이하", 3, "합", 7, "적어도 하나"],
  [6, "이하", 4, "합", 8, "정확히 하나"],
  [5, "이하", 2, "차", 3, "적어도 하나"],
  [8, "이하", 5, "차", 4, "정확히 하나"],
  [6, "이하", 2, "배", 2, "적어도 하나"],
  [8, "이하", 3, "배", 3, "정확히 하나"],
] as const;
const claim =
  "지우는 두 조건에 맞는 경우의 수를 따로 구해 그대로 더하면 된다고 하였다";
const list = (values: number[]) => values.map((v) => `$${v}$`).join(", ");
const pairs = (xs: number[][]) =>
  xs.map(([x, y]) => `$(${x},${y})$`).join(", ");

function make([
  limit,
  first,
  k,
  relation,
  t,
  goal,
]: (typeof rules)[number]): ReasoningCase {
  const rows = Array.from(
    { length: first === "배수" ? Math.floor(limit / k) : k },
    (_, i) => (first === "배수" ? (i + 1) * k : i + 1),
  );
  const left =
    first === "배수" ? `첫째 수가 $${k}$의 배수` : `첫째 수가 $${k}$ 이하`;
  const leftCount = rows.length * limit;
  const right =
    relation === "합"
      ? `두 수의 합이 $${t}$`
      : relation === "차"
        ? `큰 수와 작은 수의 차가 $${t}$`
        : `큰 수가 작은 수의 $${t}$배`;
  const matches: number[][] = [];
  let construction: string;
  if (relation === "합") {
    const lo = Math.max(1, t - limit),
      hi = Math.min(limit, t - 1);
    for (let i = lo; i <= hi; i++) matches.push([i, t - i]);
    construction = `나 조건에서 첫째 수가 $x$이면 둘째 수는 $${t}-x$이다. 두 수가 모두 $1$ 이상 $${limit}$ 이하여야 하므로 $1\\le x\\le ${limit}$과 $${t}-${limit}\\le x\\le ${t}-1$이 함께 성립한다. 따라서 $${lo}\\le x\\le ${hi}$에서 $${hi}-${lo}+1=${matches.length}$가지가 나온다.`;
  } else {
    const max = relation === "차" ? limit - t : Math.floor(limit / t);
    for (let small = 1; small <= max; small++) {
      const large = relation === "차" ? small + t : small * t;
      matches.push([small, large], [large, small]);
    }
    construction = `나 조건에서 작은 수가 $x$이면 큰 수는 $${relation === "차" ? `x+${t}` : `${t}x`}$이다. 큰 수가 $${limit}$ 이하이므로 ${relation === "차" ? `$x\\le ${limit}-${t}=${max}$` : `$${t}\\times ${max}\\le ${limit}<${t}\\times ${max + 1}$에서 $x\\le ${max}$`}이다. 작은 수는 $1$부터 $${max}$까지이고 두 수의 순서를 바꾼 경우도 각각 세면 $${max}\\times 2=${matches.length}$가지이다.`;
  }
  const both = matches.filter(([x]) => rows.includes(x));
  const overlap = both.length;
  const onlyLeft = leftCount - overlap,
    onlyRight = matches.length - overlap;
  const once = goal === "적어도 하나";
  const total = leftCount + matches.length - (once ? overlap : 2 * overlap);
  const adjustment = once
    ? "한 번만 남겨야 하므로 한 번씩"
    : "하나도 남기지 않아야 하므로 두 번씩";
  const answer = `$${total}$가지`;
  return {
    parameters: { limit, first, k, relation, t, goal },
    branch:
      relation === "합"
        ? "합으로 둘째 수 정하기"
        : relation === "차"
          ? "작은 수에 차를 더해 순서 바꾸기"
          : "배수인 두 수의 순서 바꾸기",
    content: `두 칸에 각각 $${limit}$ 이하의 자연수를 하나씩 쓴다. 같은 수를 두 번 써도 되며 순서가 다르면 다르게 센다. 가 조건은 ${left}인 것이고, 나 조건은 ${right}인 것이다. ${claim}. 두 조건 중 ${goal}를 만족하는 경우의 수를 구하고, 지우의 방법을 어떻게 고쳐야 하는지 그 이유를 설명하시오.`,
    answer,
    steps: [
      "두 조건을 따로 세면 두 조건을 모두 만족하는 순서쌍은 두 번 들어간다. 따라서 어느 순서쌍이 겹치는지 먼저 밝혀야 한다.",
      `가 조건에서 첫째 수로 가능한 값은 ${list(rows)}이다. 각각에 대해 둘째 수가 $1$부터 $${limit}$까지 모두 가능하므로 $${rows.length}\\times ${limit}=${leftCount}$가지이다.`,
      construction,
      `이에 따라 나 조건을 만족하는 순서쌍은 ${pairs(matches)}이다. 이 중 첫째 수가 가 조건에도 맞는 순서쌍은 ${pairs(both)}이다. 따라서 $${overlap}$가지가 겹친다.`,
      `지우가 구한 합은 $${leftCount}+${matches.length}=${leftCount + matches.length}$이다. ${goal}를 만족하는 짝을 세려면 겹치는 순서쌍은 ${adjustment} 뺀다. 그러면 $${leftCount + matches.length}-${once ? "" : "2\\times "}${overlap}=${total}$이다.`,
      `실제로 가 조건만 맞는 것은 $${leftCount}-${overlap}=${onlyLeft}$가지, 나 조건만 맞는 것은 $${matches.length}-${overlap}=${onlyRight}$가지이다. ${once ? `두 조건이 모두 맞는 $${overlap}$가지까지 더하면` : "이 두 부류만 더하면"} $${onlyLeft}+${onlyRight}${once ? `+${overlap}` : ""}=${total}$이다. 따라서 구하는 경우의 수는 ${answer}이다.`,
    ],
    methods: [
      mark(
        `가 조건에 맞는 첫째 수 ${list(rows)}에 둘째 수를 빠짐없이 짝지어 $${leftCount}$가지를 구했다.`,
        `첫째 수의 후보 $${rows.length}$개를 모두 찾았다.`,
        `둘째 수를 먼저 고정하고 가능한 첫째 수의 개수를 $${limit}$번 더했다.`,
        "같은 수를 쓸 수 있는데 첫째 수와 같은 둘째 수를 뺐다.",
      ),
      mark(
        `나 조건의 $${matches.length}$가지를 빠짐없이 구성하고 겹치는 순서쌍 ${pairs(both)}를 골랐다.`,
        `나 조건에서 ${pairs([matches[0]])}처럼 가능한 순서쌍을 찾고 두 수의 관계를 설명했다.`,
        `첫째 수와 둘째 수를 행과 열에 적은 표에 가와 나를 다른 표시로 넣어 두 표시가 있는 $${overlap}$칸을 찾았다.`,
        relation === "합"
          ? `합만 확인하고 한 수가 $${limit}$보다 큰 짝까지 허용했다.`
          : "큰 수를 앞에 둔 경우와 작은 수를 앞에 둔 경우를 한 가지로 세었다.",
      ),
      mark(
        `겹친 $${overlap}$가지를 ${once ? "한" : "두"} 번씩 빼는 이유를 밝히고 서로 겹치지 않는 부류로 확인했다.`,
        `처음의 합 $${leftCount + matches.length}$에 같은 순서쌍이 두 번 들어 있음을 지적했다.`,
        `가 조건을 만족하는 행에서 $${once ? leftCount : onlyLeft}$칸을 세고 나머지 행에서 나 조건을 만족하는 $${onlyRight}$칸을 세었다.`,
        once
          ? "두 조건에 모두 맞는 순서쌍까지 모두 제외했다."
          : "두 조건에 모두 맞는 순서쌍도 한 번은 남겨 두었다.",
      ),
    ],
  };
}

export const overlap = medium({
  id: "reasoning-m2-overlap",
  section: "경우의 수",
  title: "두 조건으로 센 순서쌍에서 중복 바로잡기",
  insight:
    "순서를 구별한 채 두 조건이 겹치는 짝을 찾고, 적어도 하나인지 정확히 하나인지에 따라 겹친 짝을 몇 번 빼야 할지 판단해야 한다.",
  cases: rules.map(make),
  solve(content, figure) {
    const [[size], , [value, kind, relation], , [goal]] = read(
      content,
      figure,
      /두 칸에 각각 \$(\d{1,2})\$ 이하의 자연수를 하나씩 쓴다/,
      "같은 수를 두 번 써도 되며 순서가 다르면 다르게 센다",
      /가 조건은 첫째 수가 \$(\d+)\$(의 배수| 이하)인 것이고, 나 조건은 (두 수의 합이 \$\d+\$|큰 수와 작은 수의 차가 \$\d+\$|큰 수가 작은 수의 \$\d+\$배)인 것이다/,
      claim,
      /두 조건 중 (적어도 하나|정확히 하나)를 만족하는 경우의 수를 구하고, 지우의 방법을 어떻게 고쳐야 하는지 그 이유를 설명하시오/,
    );
    const t = Number(relation.match(/\d+/)![0]);
    if (relation.endsWith("배") && t < 2)
      throw Error("두 수의 배수를 확인하세요.");
    let count = 0;
    for (let a = 1; a <= Number(size); a++)
      for (let b = 1; b <= Number(size); b++) {
        const first =
          kind === "의 배수" ? a % Number(value) === 0 : a <= Number(value);
        const second = relation.endsWith("배")
          ? a === b * t || b === a * t
          : relation.startsWith("두")
            ? a + b === t
            : Math.abs(a - b) === t;
        if (goal === "정확히 하나" ? first !== second : first || second)
          count++;
      }
    return `$${count}$가지`;
  },
});
