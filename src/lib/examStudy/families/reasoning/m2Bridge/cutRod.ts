import type { ReasoningCase } from "../types";
import { advanced, fraction, gcd, mark, read, tuples } from "./common";

const rods = [
  [14, "가운데 최장", "최장", 6],
  [18, "가운데 최장", "최단", 4],
  [18, "가운데 최장", "차", 3],
  [16, "가운데 최장", "포함", 6],
  [18, "가운데 최단", "최장", 8],
  [16, "가운데 최단", "최단", 3],
  [20, "가운데 최단", "차", 4],
  [18, "가운데 최단", "포함", 7],
  [16, "양끝 다름", "최장", 7],
  [20, "양끝 다름", "최단", 5],
  [18, "양끝 다름", "차", 3],
  [20, "양끝 다름", "포함", 6],
] as const;
const cut =
  "양 끝을 제외한 눈금 중 서로 다른 두 곳을 골라 그곳에서 막대를 잘라 세 조각으로 나눈다";
const uniform = "어느 두 눈금을 고르든 그 두 곳이 선택될 확률은 같다";
const position = {
  "가운데 최장": "가운데 조각이 양쪽 어느 조각보다도 짧지 않을",
  "가운데 최단": "가운데 조각이 양쪽 어느 조각보다도 길지 않을",
  "양끝 다름": "왼쪽 조각과 오른쪽 조각의 길이가 서로 다를",
};
const ask =
  "확률을 구하고, 세 조각의 원래 위치를 고려하여 센 방법을 설명하시오";
type Triple = readonly [number, number, number];

function make([n, place, rule, d]: (typeof rods)[number]): ReasoningCase {
  const cm = `$${d}\\,\\mathrm{cm}$`;
  const condition = {
    최장: `가장 긴 조각의 길이가 ${cm} 이상이며`,
    최단: `가장 짧은 조각의 길이가 ${cm} 이상이며`,
    차: `가장 긴 조각과 가장 짧은 조각의 길이 차가 ${cm} 이상이며`,
    포함: `길이가 ${cm}인 조각이 적어도 하나 있으며`,
  }[rule];
  const restriction = {
    최장: `$c\\ge ${d}$`,
    최단: `$a\\ge ${d}$`,
    차: `$c-a\\ge ${d}$`,
    포함: `세 수 중 적어도 한 수가 $${d}$`,
  }[rule];
  const bottom = Math.ceil(n / 3),
    top = Math.floor((n - 1) / 2);
  const options: Triple[] = [],
    lengths: string[] = [];
  for (let c = bottom; c <= top; c++) {
    const rest = n - c,
      from = rest - c,
      to = Math.floor(rest / 2);
    const triples = Array.from({ length: to - from + 1 }, (_, i): Triple => [
      from + i,
      c - i,
      c,
    ]);
    options.push(...triples);
    lengths.push(
      `$c=${c}$이면 $a+b=${n}-${c}=${rest}$이다. $b\\le ${c}$에서 $a\\ge ${rest}-${c}=${from}$이고 $a\\le b$에서 $2a\\le ${rest}$이므로 $${from}\\le a\\le ${to}$이다. $b=${rest}-a$로부터 $(a,b,c)$는 ${tuples(triples)}이다.`,
    );
  }
  const keep: Triple[] = [],
    reject: Triple[] = [];
  for (const t of options) {
    const [a, , c] = t;
    const ok =
      rule === "차"
        ? c - a >= d
        : rule === "최장"
          ? c >= d
          : rule === "최단"
            ? a >= d
            : t.includes(d);
    (ok ? keep : reject).push(t);
  }
  const figures =
    rule === "차"
      ? `위에서 구한 순서대로 차를 계산하면 ${options.map(([a, , c]) => `$${c}-${a}=${c - a}$`).join(", ")}이다. `
      : "";
  const ends = place === "양끝 다름",
    largest = place === "가운데 최장";
  const counting = ends
    ? "세 길이가 서로 다르면 가운데 조각의 길이를 정하는 방법이 세 가지이고, 매번 나머지 두 조각의 위치를 바꿀 수 있다. 두 길이가 같으면 그중 하나를 가운데에 놓아야 양 끝이 달라진다. 이때 같은 길이끼리 바꾸는 것은 구별하지 않으므로 양 끝을 바꾸는 두 가지뿐이다. 세 길이가 모두 같으면 양 끝이 다를 수 없다."
    : `가운데 조각의 길이는 $${largest ? "c" : "a"}$로 정해진다. 같은 길이끼리 자리를 바꾸어도 길이의 순서는 변하지 않는다. 양 끝에 남은 $${largest ? "a,b" : "b,c"}$가 다르면 좌우를 바꾸어 두 가지가 되고, 같으면 한 가지뿐이다.`;
  const weights = keep.map(([a, b, c]) => {
    if (ends) {
      if (a === c) return 0;
      return a === b || b === c ? 2 : 6;
    }
    const equalEnds = largest ? a === b : b === c;
    return equalEnds ? 1 : 2;
  });
  const how = keep.map(([a, b, c], i) => {
    const left = largest ? a : b,
      right = largest ? b : c;
    const count = weights[i] === 6 ? "3\\times2=6" : String(weights[i]);
    return `$(${a},${b},${c})$에서 ${ends ? (weights[i] === 6 ? "세 길이가 모두 달라" : `가운데에 $${a === b ? a : b}$만 올 수 있어`) : `양 끝의 길이가 $${left},${right}$이므로`} $${count}$가지`;
  });
  const total = ((n - 1) * (n - 2)) / 2,
    good = weights.reduce<number>((s, k) => s + k, 0);
  const divisor = gcd(good, total),
    answer = `$${fraction(good, total)}$`;
  const [a, b, c] = keep.find(([a, b, c]) => a < b && b < c)!;
  const [x, y, z] = ends ? [a, b, c] : largest ? [a, c, b] : [b, a, c];
  const confirmLength = {
    최장: `최장 길이는 $${c}\\ge ${d}$`,
    최단: `최단 길이는 $${a}\\ge ${d}$`,
    차: `길이 차는 $${c}-${a}=${c - a}\\ge ${d}$`,
    포함: `길이가 $${d}$인 조각은 한 개`,
  }[rule];
  const confirmOrder = ends
    ? `$${x}\\ne ${z}$`
    : largest
      ? `$${y}>${Math.max(x, z)}$`
      : `$${y}<${Math.min(x, z)}$`;
  const identical = keep.find(
    ([a, b, c]) =>
      a !== c && (ends ? a === b || b === c : largest ? a === b : b === c),
  )!;
  const repeated = `$(${identical})$`;
  const middle = ends
    ? "양끝이 다른"
    : largest
      ? "가운데가 가장 긴"
      : "가운데가 가장 짧은";
  return {
    parameters: { n, place, rule, d },
    branch: ends
      ? "양끝이 같은 배치 제외"
      : largest
        ? "가운데에 가장 긴 조각 고정"
        : "가운데에 가장 짧은 조각 고정",
    content: `길이가 $${n}\\,\\mathrm{cm}$인 막대에 왼쪽 끝부터 $1\\,\\mathrm{cm}$ 간격으로 눈금이 있다. ${cut}. ${uniform}. 세 조각을 그대로 세 변으로 하여 삼각형을 만들 수 있고, ${condition} ${position[place]} ${ask}.`,
    answer,
    steps: [
      `같은 가능성으로 선택되는 것은 눈금 두 곳이다. 막대 안의 눈금은 $${n}-1=${n - 1}$개이고 하나를 고르면 나머지는 $${n - 1}-1=${n - 2}$개이다. 두 눈금을 고른 순서만 바꾸면 같은 곳에서 자르므로 모든 경우의 수는 $${n - 1}\\times${n - 2}\\div2=${total}$이다.`,
      `길이는 $\\mathrm{cm}$ 단위로 나타낸다. 왼쪽부터 세 길이가 $x,y,z$이면 자른 곳은 왼쪽 끝에서 $x$, $x+y$만큼 떨어져 있다. 반대로 합이 $${n}$인 세 자연수를 순서대로 놓으면 두 곳이 막대 안의 서로 다른 눈금으로 정해진다. 따라서 길이의 순서를 구별하여 세면 된다.`,
      `삼각형을 만들 수 있는지는 위치와 관계없으므로 먼저 세 길이를 $a\\le b\\le c$ 순서로 정리한다. $a+b+c=${n}$에서 $3c\\ge ${n}$이다. 가장 긴 변이 나머지 두 변의 합보다 짧아야 하고 이 조건이면 삼각형이 만들어지므로 $c<${n}-c$, 즉 $2c<${n}$이다. $c=${n / 2}$이면 나머지 두 길이의 합과 같아 세 변이 일직선에 놓인다. 따라서 $${bottom}\\le c\\le ${top}$이다.`,
      ...lengths,
      `${figures}길이에 관한 조건은 ${restriction}이다. 따라서 ${tuples(reject)}에서 이 조건이 성립하지 않고, 남는 경우는 ${tuples(keep)}이다.`,
      counting,
      `${how.join(", ")}이다. 따라서 ${middle} 경우는 모두 $${weights.join("+")}=${good}$가지이다.`,
      `실제로 $(${x},${y},${z})$ 순서라면 왼쪽에서 $${x}$만큼 떨어진 곳과 $${x}+${y}=${x + y}$만큼 떨어진 곳을 자른 경우이다. $${n}-${x + y}=${z}$이고 $${a}+${b}=${a + b}>${c}$이므로 삼각형이 만들어진다. ${confirmLength}이고, 위치에 관한 조건도 ${confirmOrder}이므로 성립한다. 남은 모든 배치도 같은 방법으로 자른 위치를 되찾을 수 있고, 서로 다른 배치는 자른 곳이 다르다.`,
      `그러므로 구하는 확률은 ${divisor === 1 ? answer : `$\\frac{${good}}{${total}}$이고 분자와 분모를 $${divisor}$로 나누면 ${answer}`}이다.`,
    ],
    methods: [
      mark(
        `두 눈금을 고르는 순서만 다른 경우를 한 번으로 세어 전체 $${total}$가지를 구하고, 왼쪽부터의 세 길이가 각 경우를 정함을 밝혔다.`,
        `양 끝을 제외한 $${n - 1}$개 눈금에서 서로 다른 두 곳을 골랐다.`,
        `왼쪽 절단점을 차례로 정하고 그보다 오른쪽인 눈금 수를 $${n - 2}$개부터 한 개까지 더했다.`,
        `$${n - 1}\\times${n - 2}=${total * 2}$가지를 모두 다른 절단으로 세어 같은 눈금 쌍을 두 번 셌다.`,
      ),
      mark(
        `가장 긴 길이가 $${bottom}$ 이상 $${top}$ 이하인 경우를 빠짐없이 정리하고 ${restriction}인 길이 묶음 $${keep.length}$개를 남겼다.`,
        `$2c<${n}$에서 가장 긴 길이가 $${top}$ 이하임을 구하고 ${restriction}인 경우를 찾기 시작했다.`,
        `길이가 모두 $${n / 2}$ 미만인 세 조각만 남기도록 왼쪽과 오른쪽 절단점 사이의 거리 및 양 끝 조각의 길이에 각각 제한을 두었다.`,
        `가장 긴 길이가 $${n / 2}$인 경우에도 삼각형을 만들 수 있다고 보았다.`,
      ),
      mark(
        `${repeated}에서 같은 길이끼리의 교환을 한 번으로 세고 ${middle} 경우를 모두 합하여 $${good}$가지를 구했다.`,
        `세 길이가 다른 $(${a},${b},${c})$에서 ${middle} 배치가 $(${x},${y},${z})$ 순서를 포함해 $${ends ? 6 : 2}$가지임을 구했다.`,
        `두 눈금의 위치를 직접 나열해 ${middle} 경우 중 길이 조건까지 맞는 $${good}$쌍을 찾았다.`,
        `${repeated}와 $(${a},${b},${c})$가 나오는 경우의 수가 같다고 보아 길이 묶음마다 한 번씩만 셌다.`,
      ),
    ],
  };
}

export const cutRod = advanced({
  id: "reasoning-m2-bridge-cut-rod",
  section: "확률의 뜻과 성질",
  title: "막대의 두 절단점과 삼각형을 이루는 세 조각",
  insight:
    "두 눈금의 쌍은 같은 확률로 선택되지만 세 길이를 작은 순서로 적은 결과마다 가능성이 같지는 않다. 삼각형이 되는 길이의 범위를 구한 뒤 같은 길이의 유무와 가운데 조각의 조건으로 실제 배치 수를 복원한다.",
  cases: rods.map(make),
  solve(content, figure) {
    const [[size], , , [description, digits, order]] = read(
      content,
      figure,
      /길이가 \$(\d{1,2})\\,\\mathrm\{cm\}\$인 막대에 왼쪽 끝부터 \$1\\,\\mathrm\{cm\}\$ 간격으로 눈금이 있다/,
      cut,
      uniform,
      /세 조각을 그대로 세 변으로 하여 삼각형을 만들 수 있고, ((?:가장 긴 조각의 길이가 |가장 짧은 조각의 길이가 |가장 긴 조각과 가장 짧은 조각의 길이 차가 |길이가 )\$([1-9]\d?)\\,\\mathrm\{cm\}\$(?: 이상이며|인 조각이 적어도 하나 있으며)) (가운데 조각이 양쪽 어느 조각보다도 짧지 않을|가운데 조각이 양쪽 어느 조각보다도 길지 않을|왼쪽 조각과 오른쪽 조각의 길이가 서로 다를) 확률을 구하고, 세 조각의 원래 위치를 고려하여 센 방법을 설명하시오/,
    );
    const n = Number(size),
      d = Number(digits);
    if (
      n < 3 ||
      String(n) !== size ||
      d >= n ||
      description.startsWith("길이가") !== description.endsWith("있으며")
    )
      throw Error("길이 조건을 확인하세요.");
    let outcomes = 0,
      matches = 0;
    for (let i = 1; i < n; i++)
      for (let j = i + 1; j < n; j++) {
        outcomes++;
        const left = i,
          middle = j - i,
          right = n - j;
        if (
          left + middle <= right ||
          left + right <= middle ||
          middle + right <= left
        )
          continue;
        if (
          order.includes("짧지")
            ? middle < left || middle < right
            : order.includes("길지")
              ? middle > left || middle > right
              : left === right
        )
          continue;
        const parts = [left, middle, right];
        if (
          description.includes("차가")
            ? parts.some((x) => parts.some((y) => x - y >= d))
            : description.startsWith("가장 긴")
              ? parts.some((x) => x >= d)
              : description.startsWith("가장 짧은")
                ? parts.every((x) => x >= d)
                : parts.includes(d)
        )
          matches++;
      }
    return `$${fraction(matches, outcomes)}$`;
  },
});
