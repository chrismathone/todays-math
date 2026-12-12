import type { ReasoningCase } from "../types";
import { fifth, divisors, list, read, requireList, mark } from "./common";

const facts = [
  [15, 25, 2],
  [14, 28, 2],
  [18, 24, 1],
  [24, 30, 1],
  [16, 40, 3],
  [21, 35, 2],
  [16, 32, 1],
  [24, 36, 1],
  [32, 48, 1],
  [32, 40, 1],
  [36, 48, 1],
  [40, 50, 1],
  [48, 64, 1],
  [48, 60, 1],
];
function make([a, b, extra]: number[]): ReasoningCase {
  const total = a + b,
    all = divisors(total);
  const possible = all.filter((n) => n <= a && a % n);
  const exclude = all.filter((n) => n <= a && a % n === 0);
  const larger = all.filter((n) => n > a);
  const left = (n: number) => Math.floor(a / n);
  // One extra piece is made after the original two cuts.
  const right = (n: number) => total / n - 1 - left(n);
  const good = possible.filter((n) => right(n) - left(n) === extra);
  const quantities = [possible.map(left), possible.map(right)];
  const check = good.map((n) => {
    const x = a - n * left(n),
      y = b - n * right(n);
    return `$${n}$ cm일 때 $${a}-${n}\\times ${left(n)}=${x}$, $${b}-${n}\\times ${right(n)}=${y}$이다. 두 나머지는 모두 $${n}$보다 작고 $${x}+${y}=${n}$이므로 조건에 맞는다.`;
  });
  const answer = good.map((n) => `$${n}$ cm`).join(", ");
  return {
    parameters: { a, b, extra },
    branch: good.length === 1 ? "only-one" : "several",
    content: `길이가 $${a}$ cm, $${b}$ cm인 두 종이띠가 있다. 두 띠를 각각 똑같은 자연수 길이의 조각으로 최대한 많이 잘랐다. 길이의 단위는 cm이고, 두 띠에서 각각 조각을 한 개 이상 얻고 두 띠 모두 자투리가 남았다.\n\n긴 띠에서 얻은 조각이 짧은 띠에서 얻은 조각보다 $${extra}$개 더 많았다. 두 자투리를 겹치지 않게 이어 붙였더니 처음에 자른 조각과 길이가 같은 조각 하나가 되었다. 처음에 자른 한 조각의 길이를 빠짐없이 구하고 그 이유를 설명하시오.`,
    answer,
    steps: [
      `자투리 두 개를 이으면 조각이 하나 더 생기므로 두 종이띠를 합친 길이 $${a}+${b}=${total}$ (cm)는 한 조각 길이의 배수이다. 한 조각의 길이는 $${total}$의 약수 ${list(all)} 중 하나이다.`,
      `짧은 띠에서도 한 조각 이상 얻었으므로 $${a}$보다 큰 ${list(larger)}은 제외한다. 또 $${a}$을 나누어떨어지게 하는 ${list(exclude)}은 짧은 띠에 자투리가 남지 않아 제외한다.`,
      `남은 길이는 작은 것부터 ${list(possible)}이다. 이 중 어느 길이를 택하더라도 긴 띠에는 자투리가 남는다. 긴 띠가 나누어떨어지면 합에서 긴 띠의 길이를 뺀 $${a}$도 나누어떨어져야 하기 때문이다.`,
      `짧은 띠를 각 길이로 나누어 몫을 구하면 ${list(quantities[0])}이다. 긴 띠에서 얻은 조각 수는 전체 조각 수에서 자투리를 이은 한 조각과 짧은 띠에서 얻은 조각 수를 뺀 값이다.`,
      `예를 들어 $${possible[0]}$ cm씩 자르면 긴 띠에서는 $${total}\\div ${possible[0]}-1-${left(possible[0])}=${right(possible[0])}$(개)를 얻는다. 같은 방법으로 구하면 긴 띠의 조각 수는 차례로 ${list(quantities[1])}이다.`,
      `각 길이에 대해 긴 띠와 짧은 띠에서 얻은 조각 수의 차는 차례로 ${possible.map((n) => `$${right(n)}-${left(n)}=${right(n) - left(n)}$`).join(", ")}이다. 차가 $${extra}$인 경우만 남겨 자투리 길이를 확인한다.`,
      ...check,
      `합의 약수를 빠짐없이 확인했으므로 한 조각의 길이로 가능한 것은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `두 자투리를 이어 만든 한 조각을 포함해 전체 길이 $${total}$이 한 조각 길이의 배수임을 설명한다.`,
        `두 띠를 합친 길이 $${total}$을 구한다.`,
        "자투리가 한 조각을 완성하므로 두 띠를 처음부터 이어서 자르면 자투리가 없음을 보인다.",
        "각 종이띠 길이의 공약수를 골라 두 자투리가 모두 없어지게 한다.",
      ),
      mark(
        `짧은 띠에서 한 조각 이상과 자투리가 남아야 하므로 가능한 길이를 ${list(possible)}로 제한한다.`,
        "자투리가 남지 않는 길이를 한 가지 이상 제외한다.",
        "가능한 모든 자연수 길이에 대하여 두 띠를 실제로 나눈 몫과 나머지를 적는다.",
        "짧은 띠를 자르지 못하는 길이도 남긴다.",
      ),
      mark(
        `몫의 차 $${extra}$와 자투리의 합을 확인하고 가능한 길이를 모두 찾는다.`,
        "조각 수를 정확히 구했지만 차 또는 두 자투리 조건을 빠뜨린다.",
        `두 띠의 조각 수와 이은 한 조각의 합이 전체 조각 수라는 사실을 이용해 차가 $${extra}$인 조합만 남긴다.`,
        "이어 붙인 마지막 조각을 긴 띠에서 얻은 개수에 더한다.",
      ),
    ],
  };
}
export const scrapsFamily = fifth({
  id: "reasoning-g5-joined-remainders",
  section: "1-2-1 약수와 배수",
  title: "자투리를 이어 완성한 마지막 한 조각",
  insight:
    "각 길이의 공약수를 찾기 쉬운 상황에서 합의 약수로 관점을 바꾸고 몫과 두 나머지를 함께 검토해야 한다.",
  cases: facts.map(make),
  solve(content, figure) {
    const [a, b, extra] = read(
      content,
      /^길이가 \$([1-9]\d?)\$ cm, \$([1-9]\d{1,2})\$ cm인 두 종이띠가 있다\. 두 띠를 각각 똑같은 자연수 길이의 조각으로 최대한 많이 잘랐다\. 길이의 단위는 cm이고, 두 띠에서 각각 조각을 한 개 이상 얻고 두 띠 모두 자투리가 남았다\.\n\n긴 띠에서 얻은 조각이 짧은 띠에서 얻은 조각보다 \$([1-9])\$개 더 많았다\. 두 자투리를 겹치지 않게 이어 붙였더니 처음에 자른 조각과 길이가 같은 조각 하나가 되었다\. 처음에 자른 한 조각의 길이를 빠짐없이 구하고 그 이유를 설명하시오\.$/,
      figure,
    ).map(Number);
    if (a >= b) throw Error("띠의 길이 순서 오류");
    const hits: string[] = [];
    for (let n = 1; n <= a; n++) {
      let short = a,
        long = b,
        diff = 0;
      while (short >= n) {
        short -= n;
        diff--;
      }
      while (long >= n) {
        long -= n;
        diff++;
      }
      if (short > 0 && long > 0 && short + long === n && diff === extra)
        hits.push(`$${n}$ cm`);
    }
    return requireList(hits).join(", ");
  },
});
