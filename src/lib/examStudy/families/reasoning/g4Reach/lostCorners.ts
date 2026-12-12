import { degrees as deg } from "../g4Depth/shared";
import { check, mark, read } from "../g4Medium/common";
import type { ReasoningCase, ReasoningFamily } from "../types";
import { degreeDiff, degreeSum, measures } from "./angles";

const cards = ["가", "나", "다"];
const readings = ["작은 쪽의 크기", "큰 쪽의 크기", "크기 차이"] as const;
const bounds = [
  "보다 작다",
  "와 같거나 그보다 작다",
  "보다 크다",
  "와 같거나 그보다 크다",
] as const;
type Cut = readonly [
  marked: readonly [number, number, number],
  plain: readonly [number, number, number, number],
  limit: number,
  feature: (typeof readings)[number],
  rule: (typeof bounds)[number],
];

const cutouts: readonly Cut[] = [
  [[29, 67, 76], [49, 53, 55, 60], 55, readings[0], bounds[0]],
  [[49, 58, 96], [25, 59, 63, 68], 25, readings[0], bounds[1]],
  [[48, 78, 96], [40, 41, 44, 61], 41, readings[0], bounds[2]],
  [[42, 74, 77], [35, 67, 68, 71], 38, readings[0], bounds[3]],
  [[32, 61, 68], [40, 69, 72, 79], 76, readings[1], bounds[0]],
  [[48, 62, 66], [36, 41, 77, 78], 78, readings[1], bounds[1]],
  [[39, 45, 50], [64, 66, 69, 77], 69, readings[1], bounds[2]],
  [[29, 39, 56], [68, 72, 73, 79], 73, readings[1], bounds[3]],
  [[34, 45, 70], [63, 66, 72, 80], 34, readings[2], bounds[0]],
  [[55, 83, 100], [34, 46, 62, 63], 27, readings[2], bounds[1]],
  [[51, 97, 99], [28, 32, 49, 55], 31, readings[2], bounds[2]],
  [[41, 53, 81], [39, 60, 67, 72], 49, readings[2], bounds[3]],
];

function restore([marked, plain, limit, feature, rule]: Cut): ReasoningCase {
  const needs = marked.map((a) => 180 - a);
  const acceptsEqual = rule.startsWith("와");
  const less = rule.endsWith("작다");
  const sums: string[] = [];
  const intact: { paper: number; a: number; b: number; rest: number[] }[] = [];
  for (let i = 0; i < plain.length; i++)
    for (let j = i + 1; j < plain.length; j++) {
      const a = plain[i],
        b = plain[j];
      const paper = needs.indexOf(a + b);
      sums.push(`${degreeSum(a, b)}${paper === -1 ? "" : `(${cards[paper]})`}`);
      if (paper >= 0)
        intact.push({
          paper,
          a,
          b,
          rest: plain.filter((_, k) => k !== i && k !== j),
        });
    }
  const trials = intact.flatMap(({ paper, a, b, rest }) => {
    const [i, j] = [0, 1, 2].filter((k) => k !== paper);
    return [rest, [...rest].reverse()].map(([u, v]) => {
      const x = needs[i] - u,
        y = needs[j] - v;
      check(x > 0 && y > 0 && x !== y);
      const bigger = Math.max(x, y),
        smaller = Math.min(x, y);
      const gap = feature === "크기 차이";
      const measure = gap
        ? bigger - smaller
        : feature === "작은 쪽의 크기"
          ? smaller
          : bigger;
      const ok =
        measure === limit
          ? acceptsEqual
          : less
            ? measure < limit
            : measure > limit;
      const reason =
        measure === limit
          ? `기준인 ${deg(limit)}와 같고 같은 값은 ${acceptsEqual ? "포함하므로" : "제외하므로"}`
          : `$${measure}^\\circ${measure < limit ? "<" : ">"}${limit}^\\circ$이므로`;
      const label = `(${cards[i]} ${deg(x)}, ${cards[j]} ${deg(y)})`;
      return {
        label,
        ok,
        measure,
        paper,
        step: `${cards[paper]}에 ${deg(a)}, ${deg(b)}를 놓고 ${cards[i]}에 ${deg(u)}, ${cards[j]}에 ${deg(v)}를 놓으면 잃어버린 각은 ${cards[i]}에서 ${degreeDiff(needs[i], u)}, ${cards[j]}에서 ${degreeDiff(needs[j], v)}이다. ${feature}는 ${gap ? degreeDiff(bigger, smaller) : deg(measure)}이다. ${reason} ${ok ? "조건에 맞는다" : "제외한다"}.`,
        proof: `${label}일 때 ${cards[paper]}는 ${degreeSum(marked[paper], a, b)}, ${cards[i]}는 ${degreeSum(marked[i], u, x)}, ${cards[j]}는 ${degreeSum(marked[j], v, y)}이다.`,
      };
    });
  });
  const choices = trials.filter((t) => t.ok).sort((a, b) => b.paper - a.paper);
  check(choices.length === 2 && choices[0].paper !== choices[1].paper);
  const answer = choices.map((c) => c.label).join(", ");
  const boundary = trials.find((t) => t.measure === limit)!;
  const example = intact[0];
  return {
    parameters: { marked, plain, limit, feature, rule },
    branch: `${feature}의 경계를 ${acceptsEqual ? "포함" : "제외"}`,
    content: `삼각형 모양 종이 가, 나, 다에서 한 각씩 골라 별표를 했다. 그 크기는 차례로 ${measures(marked)}이다. 각 종이에서 세 꼭짓점 부분을 한 조각씩 잘라 냈는데, 서로 다른 두 종이에서 별표 없는 조각을 한 개씩 잃어버렸다.\n\n별표 없는 조각 중 남은 네 조각의 각도는 ${measures(plain)}이다. 잃어버린 두 각${feature === "크기 차이" ? "의" : " 중"} ${feature}는 ${deg(limit)}${rule}. 잃어버린 두 조각의 종이 이름과 각의 크기를 짝지어 가능한 경우를 모두 구하고, 다른 경우가 없는 이유를 설명하시오.`,
    answer,
    steps: [
      `서로 다른 두 종이에서 한 조각씩 잃어버렸으므로 세 조각이 모두 남은 종이가 꼭 한 장 있다. 그 종이의 별표 없는 두 각은 남은 네 조각에서 함께 찾아야 한다.`,
      `삼각형마다 세 각의 합은 ${deg(180)}이다. 별표 없는 두 각의 합은 ${marked.map((a, i) => `${cards[i]}에서 ${degreeDiff(180, a)}`).join(", ")}이다.`,
      `남은 네 조각을 작은 것부터 하나씩 고르고 그보다 큰 것과 짝지으면 같은 짝을 다시 세지 않는다. 두 각을 더한 결과는 ${sums.join(", ")}이다. 이 중 앞서 구한 합과 맞는 짝만 세 조각이 온전히 남은 종이에 놓을 수 있다.`,
      `그런 짝을 고르면 남은 두 조각은 나머지 두 종이에 하나씩 놓아야 한다. 두 조각의 자리를 서로 바꾸는 두 가지를 모두 살피면 잃어버린 두 각의 크기도 정해진다.`,
      ...trials.map((t) => t.step),
      ...choices.map((c) => c.proof),
      `두 경우 모두 남은 네 조각을 한 번씩 썼고 두 종이에만 각을 하나씩 보탰다. 각 종이에서 한 변의 양 끝에 앞의 두 각을 같은 쪽으로 그리면 합이 ${deg(180)}보다 작아 두 선이 만나고, 남은 각도 위에서 확인한 크기가 된다.`,
      `따라서 잃어버린 조각의 짝은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `세 조각이 남은 종이가 한 장임을 설명하고 필요한 두 각의 합 ${measures(needs)}와 맞는 짝을 빠짐없이 찾았다.`,
        `${cards[example.paper]}에서 ${degreeSum(example.a, example.b)}인 짝을 찾았다.`,
        `별표 있는 ${measures(marked)}에 남은 조각 하나를 더한 다음 ${deg(180)}를 만드는 나머지 조각을 네 조각 중에서 찾았다.`,
        `${deg(example.a)}와 ${deg(example.b)}를 한 종이에 놓고 나서도 이 중 한 조각을 다른 종이에 또 썼다.`,
      ),
      mark(
        `남은 두 각의 자리까지 바꾸어 ${feature}에 대한 ${deg(limit)}의 조건을 모든 배치에 적용했다.`,
        `${measures(example.rest)}를 놓는 두 가지 중 한 가지만 계산했다.`,
        `온전한 한 장을 정하고 남은 두 종이의 각을 합친 ${deg(360)}에서 보이는 네 각을 뺀 뒤 한쪽의 잃어버린 각을 구해 다른 쪽을 알아냈다.`,
        `${boundary.label}에서 ${feature}가 ${deg(limit)}인 경우를 잘못 ${acceptsEqual ? "제외했다" : "포함했다"}.`,
      ),
      mark(
        `${answer}에서 원래 세 종이의 각을 모두 만들어 합과 조각 수를 확인했다.`,
        `${choices[0].label}에 대해서만 세 각의 합을 확인했다.`,
        `${choices[1].label}를 포함하여 각 답의 세 묶음이 모두 반 바퀴를 이루고 빼낸 뒤 ${measures(plain)}가 남는지 거꾸로 확인했다.`,
        `${choices[0].label}에서 잃어버린 각의 크기만 쓰고 어느 종이의 각인지 구별하지 않았다.`,
      ),
    ],
  };
}

export const lostCorners: ReasoningFamily = {
  id: "reasoning-g4-reach-lost-corners",
  grade: "초4",
  difficulty: "심화상",
  section: "1-2-5 삼각형의 세 각의 크기의 합",
  title: "사라진 두 꼭짓점 조각",
  insight:
    "세 각이 모두 남은 한 장부터 알아내고, 그 선택에 따라 달라지는 나머지 조각의 자리를 바꾸어 두 각의 조건을 끝까지 확인한다.",
  cases: cutouts.map(restore),
  solve(content, figure) {
    const [stars, survivors, kind, end, rule] = read(
      content,
      /^삼각형 모양 종이 가, 나, 다에서 한 각씩 골라 별표를 했다\. 그 크기는 차례로 (\$[1-9]\d{0,2}\^\\circ\$(?:, \$[1-9]\d{0,2}\^\\circ\$){2})이다\. 각 종이에서 세 꼭짓점 부분을 한 조각씩 잘라 냈는데, 서로 다른 두 종이에서 별표 없는 조각을 한 개씩 잃어버렸다\.\n\n별표 없는 조각 중 남은 네 조각의 각도는 (\$[1-9]\d{0,2}\^\\circ\$(?:, \$[1-9]\d{0,2}\^\\circ\$){3})이다\. 잃어버린 두 각( 중 작은 쪽의 크기| 중 큰 쪽의 크기|의 크기 차이)는 \$([1-9]\d{0,2})\^\\circ\$(보다 작다|와 같거나 그보다 작다|보다 크다|와 같거나 그보다 크다)\. 잃어버린 두 조각의 종이 이름과 각의 크기를 짝지어 가능한 경우를 모두 구하고, 다른 경우가 없는 이유를 설명하시오\.$/,
      figure,
    );
    const first = stars.match(/\d+/g)!.map(Number);
    const pieces = survivors.match(/\d+/g)!.map(Number);
    const solutions = new Set<string>();
    // Independently assign every surviving unmarked corner to any of
    // the three papers. Check the count and total of each resulting pile.
    for (let mask = 0; mask < 81; mask++) {
      const piles = first.map((x) => [x]);
      pieces.forEach((p, i) => piles[Math.floor(mask / 3 ** i) % 3].push(p));
      const sums = piles.map((p) => p.reduce((a, v) => a + v, 0));
      if (
        !piles.every((p, i) =>
          p.length === 3 ? sums[i] === 180 : p.length === 2 && sums[i] < 180,
        )
      )
        continue;
      const [a, b] = piles.flatMap((p, i) => (p.length === 2 ? [i] : []));
      const x = 180 - sums[a],
        y = 180 - sums[b];
      const value =
        kind === "의 크기 차이"
          ? Math.abs(x - y)
          : kind === " 중 작은 쪽의 크기"
            ? Math.min(x, y)
            : Math.max(x, y);
      if (
        rule === "보다 작다"
          ? value < +end
          : rule === "보다 크다"
            ? value > +end
            : rule === "와 같거나 그보다 작다"
              ? value <= +end
              : value >= +end
      ) {
        solutions.add(`(${cards[a]} ${deg(x)}, ${cards[b]} ${deg(y)})`);
      }
    }
    check(solutions.size);
    return [...solutions]
      .sort((a, b) => {
        const names = (s: string) => s.replace(/[^가나다]/g, "");
        return names(a) === names(b)
          ? a.localeCompare(b)
          : names(a) < names(b)
            ? -1
            : 1;
      })
      .join(", ");
  },
};
