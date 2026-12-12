import type { ReasoningCase } from "../types";
import { gcd } from "../middle/shared";
import { mark, medium, read } from "./shared";

// The ratios of the two observations are all different. Some factorisations
// nearest the middle work, others share a divisor and must be discarded.
const givens = [
  [5, 60, "차"],
  [3, 54, "합"],
  [4, 80, "합"],
  [6, 144, "차"],
  [3, 84, "차"],
  [2, 96, "합"],
  [4, 160, "합"],
  [3, 150, "차"],
  [2, 90, "차"],
  [4, 216, "합"],
  [3, 168, "합"],
  [2, 120, "차"],
] as const;

function make([piece, row, target]: (typeof givens)[number]): ReasoningCase {
  const product = row / piece;
  const factors = [];
  for (let a = 1; a * a <= product; a++) {
    if (product % a) continue;
    const b = product / a;
    factors.push({
      a,
      b,
      d: gcd(a, b),
      value: target === "합" ? b + a : b - a,
    });
  }
  const good = factors.filter((p) => p.d === 1);
  const bad = factors.filter((p) => p.d > 1);
  const near = factors[factors.length - 1];
  const counter = bad[bad.length - 1];
  const best = good.reduce((p, q) => (p.value < q.value ? p : q));
  if (!counter || good.length < 2 || best === good[0])
    throw new Error("서로소 조건과 비교가 모두 필요합니다.");
  const { a, b, value } = best;
  const x = piece * a,
    y = piece * b;
  const sum = target === "합";
  const noun = sum ? "합이" : "차가";
  const pair = (p: typeof best) => `$(${p.a}, ${p.b})$`;
  const combinations = factors.map(pair).join(", ");
  const rejected = bad
    .map((p) => `${pair(p)}에서는 두 수가 모두 $${p.d}$의 배수이다.`)
    .join(" ");
  const comparison = good
    .map((p) => `$${p.b}${sum ? "+" : "-"}${p.a}=${p.value}$`)
    .join(", ");
  const result = `짧은 띠 $${x}$ cm, 긴 띠 $${y}$ cm, 두 길이의 ${target} $${piece * value}$ cm`;
  const wrong = piece * counter.d;
  return {
    parameters: { piece, row, target },
    branch:
      near.d === 1 ? "가장 가까운 두 몫이 서로소" : "가장 가까운 두 몫을 제외",
    content: `길이가 서로 다른 두 종류의 종이띠가 있다. 각 길이는 cm 단위로 자연수이다. 두 종류를 같은 길이로 남김없이 자를 때 가장 긴 조각은 $${piece}$ cm이다. 자르기 전의 종이띠를 종류별로 이어 두 줄의 길이를 같게 할 때 가장 짧은 한 줄의 길이는 $${row}$ cm이다.\n\n지우는 “가장 긴 조각으로 나눴을 때 두 띠에서 나온 조각 수의 곱만 맞으면 어떤 짝이든 가능하다.”라고 하였다. 지우의 말에 대한 반례를 들고, 원래 두 길이의 ${noun} 가장 작을 때 각각의 길이와 그 ${sum ? "합을" : "차를"} 구하여 두 조건에 맞는 이유를 설명하시오.`,
    answer: result,
    steps: [
      `두 길이를 남김없이 나누는 가장 큰 수는 $${piece}$이고, 두 길이의 공배수 중 가장 작은 수는 $${row}$이다. 두 길이를 최대공약수 $${piece}$로 나눈 몫이 각각 한 띠에서 나오는 조각 수이다.`,
      `두 조각 수에 $1$보다 큰 공약수가 있으면 그만큼씩 묶어 더 긴 조각으로 자를 수 있다. 따라서 두 조각 수는 서로소이다. 서로소인 두 수의 최소공배수는 두 수의 곱이므로 원래 두 길이의 최소공배수는 그 곱의 $${piece}$배이다.`,
      `두 조각 수의 곱은 $${row}\\div ${piece}=${product}$이다. ${factorStop(product)} 따라서 작은 수부터 짝을 지으면 ${combinations}이다.`,
      `두 수에 $1$보다 큰 공약수가 있는 짝은 제외한다. ${rejected} 예를 들어 조각 수의 짝이 ${pair(counter)}이면 두 길이는 $${piece}\\times ${counter.a}=${piece * counter.a}$ cm와 $${piece}\\times ${counter.b}=${piece * counter.b}$ cm이다. 둘 다 $${piece}\\times ${counter.d}=${wrong}$ cm씩 잘라도 남지 않으므로 $${piece}$ cm가 가장 길다는 조건에 어긋난다. 이것이 지우의 말에 대한 반례이다.`,
      `남는 짝 ${good.map(pair).join(", ")}에서는 각각 두 수가 서로소이다. 두 길이는 조각 수에 똑같이 $${piece}$를 곱한 것이므로 먼저 조각 수의 ${sum ? "합을" : "차를"} 비교하면 된다. 차례로 ${comparison}이므로 ${pair(best)}에서 가장 작다.`,
      `두 길이는 각각 $${piece}\\times ${a}=${x}$ cm, $${piece}\\times ${b}=${y}$ cm이고 두 길이의 ${sum ? "합은" : "차는"} $${y}${sum ? "+" : "-"}${x}=${piece * value}$ cm이다.`,
      `실제로 $${x}\\div ${piece}=${a}$이고 $${y}\\div ${piece}=${b}$이며 $${a}$와 $${b}$는 서로소이므로 최대공약수가 $${piece}$이다. 짧은 띠를 $${b}$장, 긴 띠를 $${a}$장 이으면 $${x}\\times ${b}=${y}\\times ${a}=${row}$이다. 조각 수의 최소공배수가 $${a}\\times ${b}=${product}$이므로 이보다 짧게 두 줄을 맞출 수 없다.`,
      `따라서 구하는 답은 ${result}이다.`,
    ],
    methods: [
      mark(
        `조각 수가 서로소여야 하는 이유를 밝히고 두 조각 수의 곱 $${product}$을 구했다.`,
        `가장 긴 조각 $${piece}$ cm와 가장 짧은 줄 $${row}$ cm를 최대공약수와 최소공배수로 해석했다.`,
        `두 길이의 곱 $${piece}\\times ${row}$을 $${piece}\\times ${piece}$로 나누고 몫끼리 $1$보다 큰 공약수가 남지 않음을 보였다.`,
        `최소공배수 $${row}$을 그대로 조각 수의 곱으로 썼다.`,
      ),
      mark(
        `곱이 $${product}$인 짝을 빠짐없이 찾고 $1$보다 큰 공약수가 남는 짝을 걸러 지우의 말에 대한 반례를 제시했다.`,
        `${pair(counter)}처럼 두 수가 서로소가 아닌 짝을 한 가지 찾았다.`,
        `두 길이가 $${piece * counter.a}$ cm와 $${piece * counter.b}$ cm이면 $${row}\\div ${counter.d}=${row / counter.d}$ cm만 이어도 두 줄의 길이가 같아짐을 보였다.`,
        `곱이 맞는다는 이유만으로 ${pair(counter)}도 가능하다고 보았다.`,
      ),
      mark(
        `가능한 모든 짝에서 ${sum ? "합을" : "차를"} 비교하고 $${x}$ cm와 $${y}$ cm일 때 두 원래 조건을 확인했다.`,
        `조각 수가 ${pair(best)}일 때 두 길이와 그 ${sum ? "합을" : "차를"} 구했다.`,
        `두 길이의 최대공약수와 최소공배수를 직접 구해 통과한 짝들만 길이 단위로 비교했다.`,
        `조각 수의 ${target} $${value}$에 한 조각의 길이 $${piece}$ cm를 곱하지 않았다.`,
      ),
    ],
  };
}

function factorStop(n: number) {
  let next = 1;
  while (next * next <= n) next++;
  const missing = [];
  for (let i = 1; i < next; i++)
    if (n % i) missing.push(`$${n}=${i}\\times ${Math.floor(n / i)}+${n % i}$`);
  return (
    `두 수가 모두 $${next}$ 이상이면 $${next}\\times ${next}=${next * next}>${n}$이므로 작은 수는 $1$부터 $${next - 1}$까지만 확인하면 된다.` +
    (missing.length
      ? ` 나머지가 생기는 경우는 ${missing.join(", ")}이므로 제외한다.`
      : "")
  );
}

export const ribbonLengths = medium({
  id: "reasoning-m1-ribbon-lengths",
  section: "최대공약수와 최소공배수의 활용",
  title: "조각 수의 곱만 맞춘 종이띠의 길이",
  insight:
    "최대공약수로 나눈 두 몫의 곱을 구한 뒤, 서로소 조건으로 반례와 가능한 짝을 구별하고 가장 작은 값을 찾는다.",
  cases: givens.map(make),
  solve(content, figure) {
    const [d, l, condition, asked] = read(
      content,
      figure,
      /^길이가 서로 다른 두 종류의 종이띠가 있다\. 각 길이는 cm 단위로 자연수이다\. 두 종류를 같은 길이로 남김없이 자를 때 가장 긴 조각은 \$([1-9]\d?)\$ cm이다\. 자르기 전의 종이띠를 종류별로 이어 두 줄의 길이를 같게 할 때 가장 짧은 한 줄의 길이는 \$([1-9]\d{0,2})\$ cm이다\.\n\n지우는 “가장 긴 조각으로 나눴을 때 두 띠에서 나온 조각 수의 곱만 맞으면 어떤 짝이든 가능하다\.”라고 하였다\. 지우의 말에 대한 반례를 들고, 원래 두 길이의 (합이|차가) 가장 작을 때 각각의 길이와 그 (합을|차를) 구하여 두 조건에 맞는 이유를 설명하시오\.$/,
    );
    if (condition[0] !== asked[0])
      throw new Error("비교할 값과 구하는 값이 다릅니다.");
    const piece = Number(d),
      row = Number(l);
    // Work with the two uncut lengths themselves: join whole ribbons until
    // the rows meet, and test every larger cut. No factor-pair shortcut.
    const lengths = [];
    for (let k = piece; k <= row; k += piece)
      if (row % k === 0) lengths.push(k);
    let answer = "",
      best = Infinity;
    const feasibleProducts = new Set<number>(),
      rejectedProducts = new Set<number>();
    for (const x of lengths)
      for (const y of lengths) {
        if (x >= y) continue;
        let first = y;
        while (first % x) first += y;
        let largest = x;
        while (x % largest || y % largest) largest--;
        if (first !== row || largest !== piece) {
          rejectedProducts.add(x * y);
          continue;
        }
        feasibleProducts.add(x * y);
        const value = condition === "합이" ? x + y : y - x;
        if (value < best) {
          answer = `짧은 띠 $${x}$ cm, 긴 띠 $${y}$ cm, 두 길이의 ${asked[0]} $${value}$ cm`;
          best = value;
        }
      }
    if (!answer || ![...feasibleProducts].some((p) => rejectedProducts.has(p)))
      throw new Error("조건을 만족하는 두 길이와 반례가 모두 필요합니다.");
    return answer;
  },
});
