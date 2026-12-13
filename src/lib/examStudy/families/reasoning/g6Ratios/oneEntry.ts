import { ratioWork } from "./ratioWork";
import { printed } from "../g6Depth/print";
import type { ReasoningCase, ReasoningFamily } from "../types";
import { numbers, readPrompt, requireResults } from "../upper/shared";

type Copy = [first: number, second: number, third: number, fourth: number];
const slips: Copy[] = [
  [15, 10, 6, 8],
  [9, 18, 7, 10],
  [7, 5, 12, 15],
  [5, 15, 8, 6],
  [16, 8, 14, 10],
  [6, 5, 8, 4],
  [9, 6, 12, 14],
  [8, 18, 4, 6],
  [14, 8, 5, 4],
  [8, 4, 18, 5],
  [14, 4, 15, 6],
  [9, 6, 8, 4],
];

function oneEntry([a, b, c, d]: Copy): ReasoningCase {
  const terms = [a, b, c, d];
  const outside = a * d,
    inside = b * c;
  const large = Math.max(outside, inside),
    small = Math.min(outside, inside);
  const gap = large - small;
  const places = ["첫째", "둘째", "셋째", "넷째"];
  const failed: { where: string; partner: number; rest: number }[] = [];
  const possible: {
    where: string;
    partner: number;
    change: number;
    equation: string;
  }[] = [];
  const steps = terms.map((old, i) => {
    const partner = terms[3 - i],
      where = places[i];
    const outer = i === 0 || i === 3;
    const raise = (outer ? outside : inside) === small;
    const product = outer ? "양 끝의 곱" : "가운데의 곱";
    const why = `${where} 수를 고치면 ${product}에서 함께 곱하는 수는 $${partner}$이다.`;
    const change = Math.floor(gap / partner),
      rest = gap % partner;
    if (rest) {
      failed.push({ where, partner, rest });
      return `${why} $${gap}=${partner}\\times${change}+${rest}$이고 $0<${rest}<${partner}$이다. 차가 자연수라면 나머지가 없어야 하므로 이 자리는 고칠 수 없다.`;
    }
    const target = raise ? old + change : old - change;
    const [x, y, z, w] = terms.map((v, j) => (i === j ? target : v));
    const equation = `$${x}:${y}=${z}:${w}$`;
    possible.push({ where, partner, change, equation });
    return `${why} $${gap}\\div${partner}=${change}$이므로 ${product}을 $${gap}$만큼 ${raise ? "늘리려면" : "줄이려면"} $${old}${raise ? "+" : "-"}${change}=${target}$으로 고쳐야 한다. 그러면 $${x}\\times${w}=${x * w}$, $${y}\\times${z}=${y * z}$이고 ${ratioWork(x, y)}, ${ratioWork(z, w)}로 비율도 같으므로 ${equation}이 성립한다.`;
  });
  const best = possible.reduce((x, y) => (x.change < y.change ? x : y));
  const largest = Math.max(...terms);
  const direct = best.partner === largest;
  const answer = `가능한 비례식은 ${possible.map((v) => v.equation).join(", ")}이다. 차가 가장 작은 비례식은 ${best.equation}, 그 차는 $${best.change}$`;
  const invalid = failed[0];
  return printed({
    parameters: { terms },
    branch: direct
      ? "가장 큰 수와 짝인 자리를 고치는 경우"
      : "가장 큰 수로 나누면 나머지가 생기는 경우",
    content: `네 수가 모두 자연수인 비례식을 옮겨 적으면서 한 수만 잘못 적은 결과가 다음과 같다.\n\n$${a}:${b}=${c}:${d}$\n\n원래의 비례식으로 가능한 것을 모두 구하시오. 이 중 잘못 적은 수와 원래 수의 차가 가장 작은 비례식과 그 차를 구하고, 빠짐없이 찾은 이유를 설명하시오.`,
    answer,
    steps: [
      `비례식에서는 양 끝의 곱과 가운데의 곱이 같다. 한 수만 잘못 썼으므로 두 곱 중 하나는 원래 값 그대로이다. 어느 수가 틀렸는지 모르므로 네 자리를 하나씩 빈칸으로 보고 그 자리에 들어갈 수를 찾는다.`,
      `지금 양 끝의 곱은 $${a}\\times${d}=${outside}$, 가운데의 곱은 $${b}\\times${c}=${inside}$이다. 차는 $${large}-${small}=${gap}$이므로 큰 곱을 $${gap}$만큼 줄이거나 작은 곱을 $${gap}$만큼 늘려야 한다.`,
      `한 수를 $1$만큼 고칠 때마다 곱은 그 수와 함께 곱하는 수만큼 달라진다. 따라서 $${gap}$을 함께 곱하는 수로 나눈 몫이 고쳐야 할 차이다. 고치기 전과 고친 뒤의 수가 모두 자연수이므로 나머지가 없어야 한다.`,
      ...steps,
      `네 자리마다 고쳐야 하는 방향과 차가 정해지므로 다른 식은 없다. 가능한 차는 살펴본 순서대로 ${numbers(possible.map((v) => v.change))}이다. 같은 $${gap}$을 나눌 때 나누는 수가 클수록 몫이 작다. ${direct ? `네 수 중 가장 큰 수 $${largest}$로 나누어떨어지므로 이때 몫이 가장 작다.` : `네 수 중 가장 큰 수 $${largest}$로 나누면 나머지 $${gap % largest}$이 생긴다. 나누어떨어지는 수 중 가장 큰 수는 $${best.partner}$이다.`} 따라서 ${best.where} 수를 고칠 때의 차 $${best.change}$가 가장 작다.`,
      `${answer}이다.`,
    ],
    methods: [
      {
        full: `두 곱 $${outside}$와 $${inside}$의 차 $${gap}$을 구하고 한 곱만 바뀌는 까닭을 설명한다.`,
        partial: `두 곱 $${outside}$와 $${inside}$를 구하고 서로 다름을 확인한다.`,
        alternative: `양 끝의 수를 고칠 때는 $${inside}$, 가운데 수를 고칠 때는 $${outside}$가 원래의 곱임을 구별한다.`,
        error: `왼쪽 두 항의 곱 $${a}\\times${b}=${a * b}$과 오른쪽 두 항의 곱 $${c}\\times${d}=${c * d}$을 비교한다.`,
      },
      {
        full: `네 자리를 모두 검토하여 바꿀 수 있는 자리마다 고쳐야 할 차를 구하고, ${invalid.where} 수의 경우처럼 나머지가 $${invalid.rest}$인 자리를 제외한 까닭을 설명한다.`,
        partial: `${best.where} 수를 고칠 때 ${best.equation}이 성립한다는 사실만 보인다.`,
        alternative: `잘못 썼다고 본 수를 하나씩 가리고 반대쪽 곱을 짝이 되는 수로 나눈 값이 자연수인지 네 번 모두 확인한다.`,
        error: `$${gap}$을 $${invalid.partner}$로 나눈 나머지 $${invalid.rest}$을 버리고 ${invalid.where} 수를 고친다.`,
      },
      {
        full: `성립하는 비례식에서 차 ${numbers(possible.map((v) => v.change))}를 비교하여 ${best.equation}일 때 $${best.change}$로 가장 작음을 보인다.`,
        partial: `${best.equation}일 때의 차가 $${best.change}$임을 계산했지만 다른 경우와 비교하지 않는다.`,
        alternative: `$${gap}$의 약수인 짝 가운데 $${best.partner}$가 가장 커서 이에 대응하는 자리의 차가 가장 작음을 설명한다.`,
        error: `고친 뒤의 수가 가장 작으면 고친 차도 가장 작다고 단정하고 실제 차 $${best.change}$와 다른 차를 비교하지 않는다.`,
      },
    ],
  });
}

export const oneEntryFamily: ReasoningFamily = {
  id: "reasoning-g6-ratios-one-entry",
  grade: "초6",
  section: "2-4-4 비례식의 성질 알아보기",
  difficulty: "심화중",
  title: "비례식에서 잘못 옮겨 적은 수",
  insight:
    "곱 하나만 달라졌다는 사실로 각 자리의 수정 폭을 비교하되, 나머지가 생기는 경우를 제외하고 실제 두 비의 비율까지 확인해야 한다.",
  cases: slips.map(oneEntry),
  solve(content, figure) {
    const terms = readPrompt(
      content,
      /^네 수가 모두 자연수인 비례식을 옮겨 적으면서 한 수만 잘못 적은 결과가 다음과 같다\.\n\n\$([1-9]\d?):([1-9]\d?)=([1-9]\d?):([1-9]\d?)\$\n\n원래의 비례식으로 가능한 것을 모두 구하시오\. 이 중 잘못 적은 수와 원래 수의 차가 가장 작은 비례식과 그 차를 구하고, 빠짐없이 찾은 이유를 설명하시오\.$/,
      figure,
    ).map(Number);
    const found: { text: string; distance: number }[] = [];
    for (let i = 0; i < 4; i++) {
      const [a, b, c, d] = terms;
      const missing = [(b * c) / d, (a * d) / c, (a * d) / b, (b * c) / a][i];
      if (!Number.isInteger(missing) || terms[i] === missing) continue;
      const [x, y, z, w] = terms.map((v, j) => (j === i ? missing : v));
      if (x * w === y * z)
        found.push({
          text: `$${x}:${y}=${z}:${w}$`,
          distance: Math.abs(terms[i] - missing),
        });
    }
    const min = Math.min(...requireResults(found).map((i) => i.distance));
    const winners = found.filter((i) => i.distance === min);
    if (winners.length !== 1)
      throw Error("고친 차가 가장 작은 식이 하나로 정해지지 않습니다.");
    return `가능한 비례식은 ${found.map((i) => i.text).join(", ")}이다. 차가 가장 작은 비례식은 ${winners[0].text}, 그 차는 $${min}$`;
  },
};
