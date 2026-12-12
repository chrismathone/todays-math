import type { ReasoningCase, ReasoningFamily } from "../types";
import { range, readPrompt } from "../upper/shared";
import { printed } from "../g6Depth/print";

const seasons = ["봄", "여름", "가을", "겨울"];
type Rule = "앞" | "이웃" | "따로";
type Strip = [
  fromRight: boolean,
  ticks: [number, number, number],
  total: number,
  counts: [number, number, number],
  first: string,
  other: string,
  rule: Rule,
];
const strips: Strip[] = [
  [false, [25, 45, 70], 80, [8, 24, 28], "봄", "가을", "앞"],
  [false, [24, 40, 56], 125, [20, 40, 30], "여름", "겨울", "앞"],
  [false, [20, 32, 64], 150, [18, 36, 66], "봄", "가을", "이웃"],
  [false, [16, 36, 56], 175, [28, 42, 70], "여름", "겨울", "이웃"],
  [false, [20, 48, 72], 50, [8, 18, 14], "봄", "가을", "따로"],
  [false, [16, 40, 68], 75, [9, 24, 30], "여름", "겨울", "따로"],
  [true, [40, 64, 76], 100, [8, 24, 28], "봄", "가을", "앞"],
  [true, [40, 45, 75], 100, [25, 35, 30], "여름", "겨울", "앞"],
  [true, [48, 60, 72], 150, [18, 42, 36], "봄", "가을", "이웃"],
  [true, [40, 68, 84], 175, [28, 56, 70], "여름", "겨울", "이웃"],
  [true, [44, 64, 80], 50, [4, 14, 10], "봄", "가을", "따로"],
  [true, [36, 60, 76], 75, [3, 24, 18], "여름", "겨울", "따로"],
];
const name = (order: number[]) => order.map((i) => seasons[i]).join("·");
const percent = (n: number) => `$${n}\\%$`;
const list = (numbers: number[]) => numbers.map(percent).join(", ");
const labels = (results: number[][]) => results.map(name).join(", ");
function stripCase([
  fromRight,
  ticks,
  total,
  counts,
  first,
  other,
  rule,
]: Strip): ReasoningCase {
  const cuts = fromRight ? ticks.map((n) => 100 - n).reverse() : ticks;
  const known = counts.reduce((a, b) => a + b);
  const data = [...counts, total - known];
  const widths = data.map((n) => (n * 100) / total);
  const left = seasons.indexOf(first),
    right = seasons.indexOf(other);
  const restriction =
    rule === "앞"
      ? `${first}은 ${other}보다 왼쪽에 놓는다`
      : `${first}과 ${other}은 서로 ${rule === "이웃" ? "붙여 놓는다" : "붙이지 않는다"}`;
  const ids = [0, 1, 2, 3];
  const subsets = range(1, 14).map((mask) => {
    const group = ids.filter((i) => mask & (1 << i));
    const value = group.reduce((s, i) => s + widths[i], 0);
    const work =
      group.length === 2
        ? `${group.map((i) => widths[i] + "\\%").join("+")}`
        : `100\\%-${widths[ids.find((i) => !group.includes(i))!]}\\%`;
    return { group, value, sum: `${name(group)} $${work}=${value}\\%$` };
  });
  const matching = cuts.map((c) => {
    const found = subsets.filter((s) => s.value === c);
    if (found.length !== 1)
      throw Error(
        "이 구성에서는 각 경계의 왼쪽 조각이 하나로 정해져야 합니다.",
      );
    return found[0].group;
  });
  const winners: number[][] = [];
  const failures: number[][] = [];
  const reasoning: string[] = [];
  for (const [i, j] of [
    [0, 1],
    [0, 2],
    [1, 2],
  ]) {
    const before = matching[i],
      through = matching[j];
    const caption = `${percent(cuts[i])}와 ${percent(cuts[j])}`;
    const missing = before.find((v) => !through.includes(v));
    if (missing !== undefined) {
      reasoning.unshift(
        `${caption}를 함께 맞춘다고 하면 앞 경계 왼쪽에 있는 ${seasons[missing]} 조각이 뒤 경계 왼쪽에서는 빠진다. 한 번 놓은 조각은 뒤 경계까지 셀 때도 들어가므로 이 두 곳은 함께 맞출 수 없다. 따라서 세 곳 모두 맞추는 것도 불가능하다.`,
      );
      continue;
    }
    const groups = [
      before,
      through.filter((x) => !before.includes(x)),
      ids.filter((x) => !through.includes(x)),
    ];
    const pair = groups.find((g) => g.length === 2)!;
    const options = [
      groups.flat(),
      groups.flatMap((g) => (g.length === 2 ? [g[1], g[0]] : g)),
    ];
    const notes = options.map((order) => {
      const x = order.indexOf(left) + 1,
        y = order.indexOf(right) + 1;
      const passes =
        rule === "앞"
          ? x < y
          : Math.abs(x - y) === 1
            ? rule === "이웃"
            : rule === "따로";
      (passes ? winners : failures).push(order);
      return `${name(order)} 순서에서 ${first}과 ${other}은 왼쪽부터 각각 $${x}$번째와 $${y}$번째이므로 ${passes ? "조건에 맞는다" : "조건에 맞지 않는다"}.`;
    });
    reasoning.push(
      `${caption}를 함께 맞추면 왼쪽, 두 경계 사이, 오른쪽에는 차례로 ${groups.map((g) => `(${name(g)})`).join(", ")} 조각이 놓인다. ${name(pair)} 안의 순서만 바꿀 수 있다. ${notes.join(" ")}`,
    );
  }
  winners.sort((a, b) => Number(a.join("")) - Number(b.join("")));
  const checks = winners.map((order) => {
    const [a, b, c, d] = order.map((i) => widths[i]);
    const match = cuts.filter((t) => [a, a + b, a + b + c].includes(t));
    return `${name(order)} 순서의 경계는 ${percent(a)}, $${a}\\%+${b}\\%=${a + b}\\%$, $${a + b}\\%+${c}\\%=${a + b + c}\\%$이다. 마지막 조각까지 합하면 $${a + b + c}\\%+${d}\\%=100\\%$이고, ${list(match)} 두 곳이 맞는다.`;
  });
  const answer = `최대 $2$곳, 순서는 ${labels(winners)}`;
  return printed({
    parameters: { fromRight, ticks, total, counts, first, other, rule },
    branch: {
      앞: "앞뒤 순서로 후보 가리기",
      이웃: "이웃한 조각으로 후보 가리기",
      따로: "떨어진 조각으로 후보 가리기",
    }[rule],
    content: `길이가 같은 두 띠그래프의 양 끝을 위아래로 맞춘다. 위 띠의 안쪽 경계는 ${fromRight ? "오른쪽" : "왼쪽"} 끝에서 띠 전체 길이의 ${list(ticks)}만큼 떨어진 세 곳이다. 아래 띠에는 $${total}$명이 각자 가장 좋아하는 계절 한 가지를 고른 결과를 나타낸다. 봄 $${counts[0]}$명, 여름 $${counts[1]}$명, 가을 $${counts[2]}$명이고 나머지는 겨울이다.\n\n아래 띠에서 계절마다 한 조각씩 놓되 ${restriction}. 위아래로 일치하는 안쪽 경계는 최대 몇 곳인지 구하시오. 그때 아래 띠의 순서를 왼쪽부터 모두 쓰고 빠짐없이 찾은 까닭을 설명하시오.`,
    answer,
    steps: [
      `띠의 안쪽 경계는 그 왼쪽에 놓인 조각의 백분율을 모두 더한 위치이다. 따라서 위 띠의 경계마다 아래 띠에서 그만큼을 채우는 계절들을 찾은 다음, 두 경계를 함께 맞출 수 있는지 살핀다.`,
      fromRight
        ? `위 띠의 오른쪽 끝에서 잰 길이를 왼쪽 끝 기준으로 바꾼다. 왼쪽부터 ${ticks
            .slice()
            .reverse()
            .map((t) => `$100\\%-${t}\\%=${100 - t}\\%$`)
            .join(", ")} 위치이다.`
        : `위 띠의 세 경계는 왼쪽 끝에서 잰 ${list(cuts)} 위치이다.`,
      `봄, 여름, 가을을 고른 학생은 $${counts.join("+")}=${known}$명이므로 겨울은 $${total}-${known}=${total - known}$명이다. 전체 $${total}$명을 기준으로 한 백분율은 ${data.map((v, i) => `${seasons[i]} $${v}\\div${total}=\\frac{${widths[i]}}{100}=${widths[i]}\\%$`).join(", ")}이다.`,
      `안쪽 경계의 왼쪽에는 한 조각, 두 조각 또는 세 조각만 있다. 한 조각의 백분율은 앞에서 구했다. 두 조각을 더하는 여섯 가지는 ${subsets
        .filter((s) => s.group.length === 2)
        .map((s) => s.sum)
        .join(", ")}이다.`,
      `세 조각은 전체에서 나머지 한 조각을 빼면 된다. 네 가지는 ${subsets
        .filter((s) => s.group.length === 3)
        .map((s) => s.sum)
        .join(", ")}이다.`,
      `따라서 ${matching.map((g, i) => `${percent(cuts[i])}까지는 ${name(g)}`).join(", ")} 조각만 놓을 수 있다. 세 경계 중 두 곳을 고르는 방법은 세 가지이다.`,
      ...reasoning,
      ...checks,
      `세 곳을 모두 맞출 수 없고 두 곳이 맞는 모든 순서를 확인했다. 따라서 답은 ${answer}이다.`,
    ],
    methods: [
      {
        full: `경계를 왼쪽 끝 기준 ${list(cuts)}로 놓고 겨울 $${total - known}$명을 복원하여 네 조각의 백분율 ${list(widths)}를 구한다.`,
        partial: `겨울이 $${total - known}$명이고 봄의 비율이 ${percent(widths[0])}임을 구한다.`,
        alternative: `위 띠의 세 위치를 아래 띠의 인원 기준으로 바꾸어 왼쪽부터 $${cuts.map((c) => (c * total) / 100).join(", ")}$명까지 포함한 자리로 나타낸다.`,
        error: fromRight
          ? `오른쪽에서 잰 첫 위치 ${percent(ticks[0])}를 왼쪽 끝에서 잰 값으로 사용한다.`
          : `두 번째 경계를 두 번째 조각만의 너비 ${percent(ticks[1])}로 읽는다.`,
      },
      {
        full: `경계별로 가능한 왼쪽 조각 묶음 ${matching.map(name).join(", ")}을 모두 찾아 앞에서 센 조각이 뒤에서 빠질 수 없다는 점으로 세 곳 일치를 배제한다.`,
        partial: `${percent(cuts[0])}까지 놓일 조각 ${name(matching[0])}을 찾지만 다른 경계와 함께 놓을 수 있는지는 설명하지 않는다.`,
        alternative: `세 경계가 모두 맞으려면 왼쪽부터 너비가 ${list([cuts[0], cuts[1] - cuts[0], cuts[2] - cuts[1], 100 - cuts[2]])}가 되어야 하므로 실제 네 조각으로 불가능함을 보인다.`,
        error: `${list(cuts)}를 각각 채울 방법이 있다는 사실만으로 동시에 세 곳을 맞출 수 있다고 본다.`,
      },
      {
        full: `두 곳을 고르는 세 가지를 모두 조사하고 ‘${restriction}’를 적용한 뒤 ${labels(winners)}의 실제 경계를 확인한다.`,
        partial: `${name(winners[0])} 순서가 두 곳을 맞추는 것을 보이나 다른 순서를 다 찾지 못한다.`,
        alternative: `첫 조각 네 가지마다 나머지 세 조각의 순서 여섯 가지를 나열하여 위치 조건을 만족하는 순서 중 두 곳이 맞는 것만 남긴다.`,
        error: `경계 두 곳이 맞아도 위치 조건을 어긴 ${name(failures[0])} 순서를 포함한다.`,
      },
    ],
  });
}
export const alignedStrips: ReasoningFamily = {
  id: "reasoning-g6-bridge-aligned-strips",
  grade: "초6",
  difficulty: "심화상",
  section: "1-5-2 띠그래프로 나타내기",
  title: "두 띠그래프의 경계를 가장 많이 맞추는 순서",
  insight:
    "각 경계를 따로 만들 수 있어도 앞 경계에 들어간 조각은 뒤 경계에도 남아야 한다. 함께 맞는 경계를 골라 조각의 위치 조건까지 지키는 모든 배열을 찾아야 한다.",
  cases: strips.map(stripCase),
  solve(content, figure) {
    const [side, u, v, w, size, a, b, c, first, other, relation] = readPrompt(
      content,
      /^길이가 같은 두 띠그래프의 양 끝을 위아래로 맞춘다\. 위 띠의 안쪽 경계는 (오른쪽|왼쪽) 끝에서 띠 전체 길이의 \$([1-9]\d?)\\%\$, \$([1-9]\d?)\\%\$, \$([1-9]\d?)\\%\$만큼 떨어진 세 곳이다\. 아래 띠에는 \$([1-9]\d{0,2})\$명이 각자 가장 좋아하는 계절 한 가지를 고른 결과를 나타낸다\. 봄 \$([1-9]\d?)\$명, 여름 \$([1-9]\d?)\$명, 가을 \$([1-9]\d?)\$명이고 나머지는 겨울이다\.\n\n아래 띠에서 계절마다 한 조각씩 놓되 (봄|여름)(?:은 |과 )(가을|겨울)(보다 왼쪽에 놓는다|은 서로 붙여 놓는다|은 서로 붙이지 않는다)\. 위아래로 일치하는 안쪽 경계는 최대 몇 곳인지 구하시오\. 그때 아래 띠의 순서를 왼쪽부터 모두 쓰고 빠짐없이 찾은 까닭을 설명하시오\.$/,
      figure,
    );
    const ticks = [+u, +v, +w];
    const counts = [+a, +b, +c, +size - (+a + +b + +c)];
    const ahead = relation.startsWith("보다");
    if (
      !(+u < +v && +v < +w) ||
      counts[3] <= 0 ||
      !content.includes(`${first}${ahead ? "은" : "과"} ${other}${relation}`)
    )
      throw Error("띠의 너비와 위치 조건을 확인하세요.");
    // Place the pieces in every order. Compare student counts at the
    // three actual divisions with the printed distances, without rounding.
    const answers: string[] = [];
    let best = -1;
    function extend(order: string[], running: number, hits: number) {
      if (order.length === 4) {
        const x = order.indexOf(first),
          y = order.indexOf(other);
        if (
          ahead
            ? x >= y
            : relation.includes("붙이지")
              ? Math.abs(x - y) === 1
              : Math.abs(x - y) !== 1
        )
          return;
        if (hits < best) return;
        if (hits > best) {
          answers.length = 0;
          best = hits;
        }
        answers.push(order.join("·"));
        return;
      }
      seasons.forEach((season, i) => {
        if (order.includes(season)) return;
        const added = running + counts[i];
        const distance = side === "왼쪽" ? added : +size - added;
        const matched = ticks.some((t) => distance * 100 === +size * t);
        extend([...order, season], added, hits + Number(matched));
      });
    }
    extend([], 0, 0);
    return `최대 $${best}$곳, 순서는 ${answers.join(", ")}`;
  },
};
