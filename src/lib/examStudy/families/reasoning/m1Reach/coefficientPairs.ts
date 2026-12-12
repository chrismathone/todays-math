import { iGa } from "@/lib/middle/m2Josa";
import { operand } from "../m1Depth/shared";
import { list, mark, medium, read } from "../m1Medium/shared";
import { tuples } from "../middle/shared";
import type { ReasoningCase } from "../types";

// Every offered number occurs in at least one answer. Every page also has
// a pair of differences that fits, but reuses at least one number.
const givens = [
  [[2, 3, 4, 9, 10, 11], 2],
  [[2, 3, 5, 6, 12, 13], -2],
  [[2, 3, 5, 10, 11, 13], 2],
  [[2, 3, 4, 8, 9, 10], -3],
  [[2, 3, 4, 9, 11, 14], 3],
  [[2, 3, 6, 7, 8, 14], -3],
  [[2, 3, 8, 9, 12, 14], 3],
  [[2, 3, 4, 6, 12, 13], -4],
  [[2, 3, 5, 6, 10, 11], 4],
  [[2, 3, 6, 8, 11, 14], -4],
  [[2, 4, 5, 8, 10, 14], 4],
  [[2, 3, 4, 5, 6, 12], -5],
  [[2, 3, 4, 9, 11, 13], 5],
  [[2, 3, 5, 8, 10, 13], -5],
] as const;

function make([values, root]: (typeof givens)[number]): ReasoningCase {
  const choices: number[] = [...values];
  const magnitude = Math.abs(root);
  const span = values[5] - values[0],
    end = Math.floor(span / magnitude);
  const difference = root > 0 ? "d-b" : "b-d";
  const pairs = (gap: number) =>
    choices.filter((n) => choices.includes(n + gap)).map((n) => [n + gap, n]);
  const hits: number[][] = [],
    traps: number[][] = [];
  const work = Array.from({ length: end }, (_, i) => {
    const gap = i + 1;
    const first = pairs(gap),
      second = pairs(gap * magnitude).map((pair) =>
        root > 0 ? pair.reverse() : pair,
      );
    const head = `$a-c=${gap}$이면 $${difference}=${magnitude}\\times${gap}=${gap * magnitude}$이다.`;
    if (!first.length)
      return `${head} 주어진 수 중 차가 $${gap}$인 두 수가 없어 제외한다.`;
    if (!second.length)
      return `${head} $(a,c)$는 ${tuples(first)}이지만 차가 $${gap * magnitude}$인 두 수가 없어 제외한다.`;
    const compare = first.map(([a, c]) => {
      const good = second.filter(
        ([b, d]) => b !== a && b !== c && d !== a && d !== c,
      );
      const bad = second.filter((pair) => !good.includes(pair));
      for (const [b, d] of good) hits.push([a, b, c, d]);
      for (const [b, d] of bad) traps.push([a, b, c, d]);
      const conflicts = bad
        .map(
          ([b, d]) =>
            `$(${b},${d})$에서 ${list([b, d].filter((n) => n === a || n === c))}이 겹친다.`,
        )
        .join(" ");
      return `$(a,c)=(${a},${c})$일 때 ${conflicts ? conflicts + " " : ""}${good.length ? `가능한 $(b,d)$는 ${tuples(good)}이다.` : "남는 짝이 없다."}`;
    });
    return `${head} $(a,c)$의 후보는 ${tuples(first)}이고 $(b,d)$의 후보는 ${tuples(second)}이다. ${compare.join(" ")}`;
  });
  hits.sort(([a, b, c, d], [p, q, r, s]) => a - p || b - q || c - r || d - s);
  const answer = tuples(hits);
  const verify = hits.map(([a, b, c, d]) => {
    const value = (m: number, n: number) =>
      `$${m}\\times${operand(root)}+${n}=${m * root}+${n}=${m * root + n}$`;
    return `$(${a},${b},${c},${d})$에서 좌변은 ${value(a, b)}, 우변은 ${value(c, d)}이다.`;
  });
  const [a, b, c, d] = hits[0];
  const repeated = traps[0].find((n, i, arr) => arr.indexOf(n) !== i)!;
  return {
    parameters: { values, root },
    branch: root > 0 ? "큰 계수 쪽 상수항이 작음" : "큰 계수 쪽 상수항도 큼",
    content: `여섯 수 $${values.join(",")}$ 중 서로 다른 네 수를 골라 $a,b,c,d$에 하나씩 넣는다. $a>c$이고 $x=${root}$${iGa(root)} 방정식 $ax+b=cx+d$의 해가 되도록 하는 $(a,b,c,d)$를 모두 구하고 그 이유를 설명하시오.`,
    answer,
    steps: [
      `$x=${root}$이 해라는 것은 $a\\times${operand(root)}+b=c\\times${operand(root)}+d$가 참이라는 뜻이다. $a>c$이므로 왼쪽 곱에는 $${root}$이 $a-c$번 더 들어 있다.`,
      root > 0
        ? `따라서 왼쪽 곱이 오른쪽 곱보다 $${magnitude}\\times(a-c)$만큼 크다. 두 변이 같으려면 오른쪽 상수항이 그만큼 더 커야 하므로 $d-b=${magnitude}\\times(a-c)$이다.`
        : `음수 $${root}$을 한 번 더할 때마다 값이 $${magnitude}$만큼 작아진다. 왼쪽 곱이 오른쪽 곱보다 $${magnitude}\\times(a-c)$만큼 작으므로 이를 채우려면 $b-d=${magnitude}\\times(a-c)$이어야 한다.`,
      `상수항의 차는 가장 커도 $${values[5]}-${values[0]}=${span}$이다. $a-c$가 $${end + 1}$ 이상이면 필요한 차가 적어도 $${magnitude}\\times${end + 1}=${magnitude * (end + 1)}$이므로 불가능하다. 따라서 $a-c$는 $1$부터 $${end}$까지이다.`,
      `각 차에 대하여 주어진 수 하나에 그 차를 더한 수가 목록에도 있는지 확인하면 해당하는 두 수를 빠짐없이 찾을 수 있다. 계수에 이미 쓴 수는 상수항에 다시 쓰지 않는다.`,
      ...work,
      `남은 각 경우에 $x=${root}$을 넣어 두 변이 정말 같은지 확인한다. $x=0$을 넣으면 서로 다른 $b$, $d$가 남으므로 어느 등식도 항상 참이지는 않다.`,
      ...verify,
      `모두 $a>c$이고 네 수가 서로 다르다. 가능한 차를 전부 확인했으므로 답은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `$x=${root}$에서 계수 차에 따른 두 곱의 대소를 비교하여 $${difference}=${magnitude}\\times(a-c)$임을 설명했다.`,
        `$a>c$일 때 $a\\times${operand(root)}$${iGa(root)} $c\\times${operand(root)}$보다 ${root > 0 ? "크다" : "작다"}는 점을 밝혔다.`,
        `등호 양쪽에서 공통으로 들어 있는 $${root}$의 덧셈 $c$번을 지우고 남은 양을 비교했다.`,
        `상수항의 대소를 반대로 보아 $${root > 0 ? "b-d" : "d-b"}=${magnitude}\\times(a-c)$라고 썼다.`,
      ),
      mark(
        `상수항의 최대 차 $${span}$으로 $a-c$를 $${end}$ 이하로 좁히고 수를 다시 쓰는 경우를 제외했다.`,
        `$a-c=${a - c}$일 때 상수항의 차 $${Math.abs(d - b)}$를 구했다.`,
        `상수항 두 수를 먼저 골라 차가 $${magnitude}$의 배수인지 확인한 뒤 남은 수에서 필요한 차의 계수 쌍을 찾았다.`,
        `$(${traps[0].join(",")})$에서 $${repeated}$을 다시 쓰고도 차가 맞으면 된다고 했다.`,
      ),
      mark(
        `남은 $${hits.length}$가지에 $x=${root}$을 넣어 등식이 성립하고 네 수가 모두 다름을 확인했다.`,
        `$(${a},${b},${c},${d})$에서 양변의 값이 $${a * root + b}$으로 같음을 확인했다.`,
        `서로 다른 두 수로 만든 식을 $x=${root}$일 때의 값에 따라 나눈 뒤, 값이 $${a * root + b}$인 $${a}x+${b}$와 $${c}x+${d}$처럼 같은 값을 내고 쓴 수가 겹치지 않는 두 식을 짝지었다.`,
        `$(${c},${d},${a},${b})$도 답으로 썼지만 $${c}<${a}$이므로 계수 조건에 어긋난다.`,
      ),
    ],
  };
}

export const coefficientPairs = medium({
  id: "reasoning-m1-reach-coefficient-pairs",
  section: "방정식과 그 해",
  title: "네 수로 만든 방정식",
  insight:
    "주어진 해에서 두 곱의 차를 상수항이 어떻게 메워야 하는지 부호까지 따진다. 계수와 상수항의 범위를 맞추더라도 같은 수가 두 번 쓰인 경우는 제외해야 한다.",
  cases: givens.map(make),
  solve(content, figure) {
    const [text, solution] = read(
      content,
      figure,
      /^여섯 수 \$([1-9]\d?(?:,[1-9]\d?){5})\$ 중 서로 다른 네 수를 골라 \$a,b,c,d\$에 하나씩 넣는다\. \$a>c\$이고 \$x=(-?[1-9]\d?)\$(?:이|가) 방정식 \$ax\+b=cx\+d\$의 해가 되도록 하는 \$\(a,b,c,d\)\$를 모두 구하고 그 이유를 설명하시오\.$/,
    );
    const values = text
        .split(",")
        .map(Number)
        .sort((a, b) => a - b),
      x = Number(solution);
    if (new Set(values).size !== 6)
      throw Error("서로 다른 여섯 수가 필요합니다.");
    const matches: number[][] = [];
    for (const a of values)
      for (const b of values)
        for (const c of values)
          for (const d of values) {
            if (
              a > c &&
              new Set([a, b, c, d]).size === 4 &&
              a * x + b === c * x + d
            )
              matches.push([a, b, c, d]);
          }
    if (!matches.length) throw Error("주어진 해를 갖는 방정식이 없습니다.");
    return tuples(matches);
  },
});
