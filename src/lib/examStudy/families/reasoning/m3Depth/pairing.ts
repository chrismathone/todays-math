import { eulReul, euroRo, waGwa, iGa } from "@/lib/middle/m2Josa";
import type { ReasoningCase, ReasoningFamily } from "../types";
import { fraction, gcd } from "../middle/shared";
import { read, root, times } from "./shared";

const givens = [
  [14, 18, 24, 25, 39, 44],
  [11, 12, 18, 27, 30, 46],
  [5, 24, 26, 30, 32, 36],
  [8, 16, 18, 25, 33, 42],
  [17, 23, 25, 31, 40, 42],
  [2, 19, 24, 32, 37, 45],
  [8, 12, 14, 17, 40, 44],
  [9, 13, 14, 20, 38, 40],
  [8, 15, 18, 19, 32, 43],
  [11, 16, 24, 25, 28, 45],
  [15, 17, 25, 34, 37, 40],
  [7, 15, 27, 31, 36, 45],
  [9, 12, 13, 24, 32, 38],
  [4, 6, 8, 17, 28, 34],
  [5, 10, 12, 24, 30, 36],
  [11, 12, 14, 22, 24, 28],
] as const;

type Pair = [number, number];
const show = (pairs: Pair[]) =>
  `$${pairs.map((pair) => `(${pair.join(",")})`).join(",\\ ")}$`;

// Typeset (a+b√r)/d in lowest terms after a pairing has been selected.
function surd(a: number, b: number, r: number, d: number) {
  if (r === 1) return fraction(a + b, d);
  const common = gcd(gcd(a, b), d);
  const top = `${a / common}+${times(b / common, root(r))}`;
  return d === common ? top : `\\frac{${top}}{${d / common}}`;
}

function make(cards: (typeof givens)[number]): ReasoningCase {
  const [a, b, c, d, e, f] = cards;
  const across: Pair[] = [
    [a, d],
    [b, e],
    [c, f],
  ];
  const tight = across.filter(([x, y]) =>
    across.every(([u, v]) => y * u <= x * v),
  );
  const [small, big] = tight[0],
    g = gcd(big, small),
    p = big / g,
    q = small / g;
  const bound = fraction(p, q);
  const [i, j, k, l] = cards.filter((x) => x !== small && x !== big);
  const rest: Pair[][] = [
    [
      [i, j],
      [k, l],
    ],
    [
      [i, k],
      [j, l],
    ],
    [
      [i, l],
      [j, k],
    ],
  ];
  const valid: Pair[][] = [];
  function check([x, y]: Pair) {
    const left = q * y,
      right = p * x;
    const comparison =
      left === right ? "" : `${left > right ? ">" : "<"}${right}`;
    return `$${q}\\times ${y}=${left}${comparison}=${p}\\times ${x}$`;
  }
  const choices = rest.map((row) => {
    const good = row.every(([x, y]) => q * y >= p * x);
    if (good) valid.push([...row, tight[0]].sort(([x], [y]) => x - y));
    return `${show(row)}${euroRo(row[1][1])} 짝지으면 ${row.map(check).join(", ")}이므로 ${good ? "두 쌍 모두 조건에 맞는다" : "작은 비가 경계에 못 미친다"}.`;
  });
  const product = big * small;
  let factor = Math.floor(Math.sqrt(product));
  while (product % (factor * factor)) factor--;
  const inside = product / (factor * factor),
    common = gcd(gcd(big + small, 2 * factor), big - small);
  const value = surd(big + small, 2 * factor, inside, big - small);
  const answer = `최솟값 $${value}$, 짝짓기는 ${valid.map(show).join(" 또는 ")}`;
  const rejected = rest.find((row) => row.some(([x, y]) => q * y < p * x))!;
  const fail = rejected.find(([x, y]) => q * y < p * x)!;
  return {
    parameters: { cards },
    branch:
      tight.length > 1
        ? "several-bounds"
        : valid.length > 1
          ? "several-matchings"
          : `forced-${across.indexOf(tight[0])}`,
    content: `카드 여섯 장에 적힌 수는 각각 $${cards.join(",")}$이다. 이 카드를 두 장씩 세 쌍으로 나눈다. 한 쌍의 작은 수를 $a$, 큰 수를 $b$라 하고 각 쌍의 값 $\\frac{\\sqrt b+\\sqrt a}{\\sqrt b-\\sqrt a}$를 구한다. 세 값 중 가장 큰 값의 최솟값을 분모에 근호가 없도록 나타내고, 이때 가능한 짝짓기를 모두 찾아 그 이유를 설명하시오.`,
    answer,
    steps: [
      `쌍마다 근호를 계산하기 전에 두 수의 비가 식의 크기에 미치는 영향을 살핀다. 분자와 분모를 양수 $\\sqrt a$로 나누면 $\\sqrt b\\div\\sqrt a=\\sqrt{b/a}$이고 $\\sqrt a\\div\\sqrt a=1$이다. 새 분자가 분모보다 $2$만큼 크므로 $\\frac{\\sqrt{b/a}+1}{\\sqrt{b/a}-1}=1+\\frac{2}{\\sqrt{b/a}-1}$이다.`,
      `$b>a>0$이므로 분모는 양수이다. $\\frac ba$가 클수록 분모가 커져 쌍의 값은 작아진다. 따라서 세 쌍 중 가장 작은 비를 최대한 크게 만들어야 한다. 이 비를 $R$이라 한다.`,
      `각 쌍에서 큰 수가 적힌 카드를 골라 세 장을 작은 수부터 늘어놓는다. 첫 장에 적힌 수는 $${d}$ 이하이다. 그보다 큰 카드는 두 장뿐이기 때문이다. 첫 장의 짝은 적어도 $${a}$이므로 $R\\le \\frac{${d}}{${a}}$이다.`,
      `앞의 두 장에 적힌 수는 모두 $${e}$ 이하이다. 두 장의 짝은 서로 다르므로 그중 적어도 한 장은 $${b}$ 이상이다. 따라서 $R\\le \\frac{${e}}{${b}}$이다. 또 세 장의 짝 중 적어도 한 장은 $${c}$ 이상이고 어떤 카드도 $${f}$보다 크지 않으므로 $R\\le \\frac{${f}}{${c}}$이다.`,
      `이 세 분수 중 가장 작은 값은 $\\frac{${big}}{${small}}${g === 1 ? "" : `=${bound}`}$이다. 실제로 각 분자에 $${q}$${eulReul(q)}, 각 분모에 $${p}$${eulReul(p)} 곱해 비교하면 ${across.map(check).join(", ")}이다.`,
      `${show(across)}${euroRo(f)} 짝지으면 방금 비교한 세 비가 나오므로 $R=${bound}$에 이른다. 또 앞의 설명에 따라 세 쌍 중에서 큰 수가 $${big}$ 이하이고 작은 수가 $${small}$ 이상인 쌍이 반드시 있다. 이 두 조건 중 한쪽이라도 등호가 성립하지 않으면 그 비가 $${bound}$보다 작아지므로 ${show([tight[0]])}의 두 수는 꼭 한 쌍이어야 한다.`,
      `남은 네 장에서 $${i}$의 짝을 $${j}$, $${k}$, $${l}$ 중 하나로 정하면 다른 한 쌍도 정해진다. 남은 각 쌍이 $\\frac ba\\ge ${bound}$, 곧 $${times(q, "b")}\\ge ${times(p, "a")}$를 만족하는지 확인한다.`,
      ...choices,
      `가능한 짝짓기에서는 모두 ${show([tight[0]])}의 값이 다른 두 쌍의 값보다 작지 않다. 분자와 분모에 $${root(big)}+${root(small)}$${eulReul(small)} 곱하면 분모는 $${big}+${root(product)}-${root(product)}-${small}=${big}-${small}=${big - small}$${iGa(big - small)} 된다. 분자는 $${big}+${root(product)}+${root(product)}+${small}=${big + small}+2${root(product)}$이다.`,
      `${factor > 1 ? `$${product}=${factor}^2\\times ${inside}$이므로 $2${root(product)}=${2 * factor}${root(inside)}$이다.` : `$${product}$에는 $1$보다 큰 제곱수인 인수가 없다.`} ${common > 1 ? `분자와 분모를 $${common}$${euroRo(common)} 나누면` : "이를 분수로 쓰면"} $${value}$이다. 따라서 답은 ${answer}이다.`,
    ],
    methods: [
      {
        full: `$\\sqrt a$로 나누어 $\\frac ba$가 가장 작은 쌍이 가장 큰 값을 준다는 사실을 설명했다.`,
        partial: `$(${small},${big})$의 값을 $1+\\frac{2}{\\sqrt{${bound}}-1}$로 바꾸었다.`,
        alternative: `두 쌍의 값을 통분한 뒤 양수인 분모를 지우고 분자에 남는 근호의 차로 대소를 판별했다.`,
        error: `$${big}$${waGwa(big)} $${small}$의 차만 보고 두 카드의 차가 클수록 쌍의 값이 항상 작아진다고 했다.`,
      },
      {
        full: `$${big}$ 이하인 큰 카드와 $${small}$ 이상인 작은 카드가 한 쌍이 될 수밖에 없음을 보이고 $R=${bound}$인 예를 들었다.`,
        partial: `${show(across)}${euroRo(f)} 짝지어 $R=${bound}$임을 확인했다.`,
        alternative: `비가 $${bound}$보다 큰 쌍만 허용하면 서로 다른 짝을 여섯 장 모두에게 줄 수 없음을 가능한 상대 목록으로 증명했다.`,
        error: `작은 카드와 큰 카드를 차례로 짝지으면 최선이라고 근거 없이 단정했다.`,
      },
      {
        full: `남은 세 가지 짝짓기를 빠짐없이 대조하여 $${valid.length}$가지를 남기고 분모를 $${big - small}$${euroRo(big - small)} 유리화했다.`,
        partial: `${show(rejected)}에서 $${fraction(fail[1], fail[0])}<${bound}$인 쌍을 찾아 제외했다.`,
        alternative: `한 장의 짝을 먼저 정한 뒤 남은 네 장을 짝짓는 방법을 모두 적어 $5\\times 3=15$가지에서 가장 큰 값을 비교하고 최솟값을 유리화했다.`,
        error: `${show(rejected)}도 가능하다고 보고 ${show([fail])}에서 가장 큰 값이 더 커지는 점을 놓쳤다.`,
      },
    ],
  };
}

export const pairing: ReasoningFamily = {
  id: "reasoning-m3-radical-pairing",
  grade: "중3",
  section: "근호를 포함한 식의 계산",
  title: "근호가 있는 분수의 크기를 고려한 최선의 짝짓기",
  difficulty: "심화상",
  insight:
    "비에 따라 분수의 크기 순서가 뒤집힘을 밝히고, 카드 수로 피할 수 없는 한 쌍을 찾아야 최솟값과 그 값을 내는 모든 짝짓기를 증명할 수 있다.",
  cases: givens.map(make),
  solve(content, figure) {
    const cards = read(
      content,
      figure,
      /^카드 여섯 장에 적힌 수는 각각 \$([1-9]\d?),([1-9]\d?),([1-9]\d?),([1-9]\d?),([1-9]\d?),([1-9]\d?)\$이다\. 이 카드를 두 장씩 세 쌍으로 나눈다\. 한 쌍의 작은 수를 \$a\$, 큰 수를 \$b\$라 하고 각 쌍의 값 \$\\frac\{\\sqrt b\+\\sqrt a\}\{\\sqrt b-\\sqrt a\}\$를 구한다\. 세 값 중 가장 큰 값의 최솟값을 분모에 근호가 없도록 나타내고, 이때 가능한 짝짓기를 모두 찾아 그 이유를 설명하시오\.$/,
    )
      .map(Number)
      .sort((x, y) => x - y);
    if (new Set(cards).size !== 6)
      throw new Error("여섯 장의 수가 서로 달라야 합니다.");
    // Exhaust all 15 matchings. Cross multiplying the printed fractions
    // cancels the two diagonal radicals. The difference has the sign
    // of √(a*d)−√(b*c) for pairs (a,b) and (c,d).
    function compare([a, b]: Pair, [c, d]: Pair) {
      return a * d - b * c;
    }
    const scores: { worst: Pair; chosen: Pair[] }[] = [];
    function visit(rest: number[], chosen: Pair[]) {
      if (!rest.length) {
        const worst = chosen.reduce((x, y) => (compare(x, y) > 0 ? x : y));
        scores.push({ worst, chosen });
        return;
      }
      for (let i = 1; i < rest.length; i++)
        visit(
          rest.filter((_, j) => j !== 0 && j !== i),
          [...chosen, [rest[0], rest[i]]],
        );
    }
    visit(cards, []);
    const best = scores
      .map(({ worst }) => worst)
      .reduce((x, y) => (compare(x, y) < 0 ? x : y));
    const matches = scores
      .filter(({ worst }) => compare(worst, best) === 0)
      .map(({ chosen }) => chosen);
    const [a, b] = best;
    // Write the chosen score as 1 + 2(a+√ab)/(b-a).
    let rem = a * b,
      outside = 1;
    for (let z = 2; z * z <= rem; z++)
      while (rem % (z * z) === 0) {
        rem /= z * z;
        outside *= z;
      }
    const answer = surd(b - a + 2 * a, 2 * outside, rem, b - a);
    return `최솟값 $${answer}$, 짝짓기는 ${matches.map(show).join(" 또는 ")}`;
  },
};
