import { degrees as deg } from "../g4Depth/shared";
import { check, mark, read } from "../g4Medium/common";
import { angleGroup, degreeDiff, degreeSum, measures } from "../g4Reach/angles";
import type { ReasoningCase, ReasoningFamily } from "../types";

const positions = ["왼쪽", "가운데", "오른쪽"];
const notes = [
  [60, 36, 48, 0, 1, false],
  [70, 14, 42, 0, 1, true],
  [50, 10, 20, 1, 0, false],
  [80, 32, 64, 1, 0, true],
  [90, 54, 63, 0, 2, false],
  [90, 20, 50, 0, 2, true],
  [56, 14, 35, 2, 0, false],
  [110, 44, 77, 2, 0, true],
  [108, 48, 72, 1, 2, false],
  [64, 16, 24, 1, 2, true],
  [72, 9, 54, 2, 1, false],
  [54, 30, 48, 2, 1, true],
] as const;
const rows = (values: number[][]) =>
  [...new Set(values.map(angleGroup))].sort().join(", ");
function make([
  total,
  p,
  q,
  a,
  b,
  equal,
]: (typeof notes)[number]): ReasoningCase {
  const single = p + q < total;
  const comparison = equal ? "크지 않다" : "작다";
  const rule = `${positions[a]} 각은 ${positions[b]} 각보다 ${comparison}`;
  const work: string[] = [],
    hits: number[][] = [],
    no: number[][] = [];
  function screen(candidates: number[][]) {
    const allowed: number[][] = [],
      rejected: number[][] = [];
    for (const v of candidates) {
      if (v[a] < v[b] || (equal && v[a] === v[b])) allowed.push(v);
      else rejected.push(v);
    }
    hits.push(...allowed);
    no.push(...rejected);
    const stop = rejected.length
      ? `${rows(rejected)}에서는 ${positions[a]} 각이 ${positions[b]} 각보다 ${equal ? "크므로" : "크거나 같으므로"} 제외한다. `
      : "";
    return `${stop}조건에 맞는 순서는 ${rows(allowed)}이다.`;
  }
  const recorded = degreeSum(p, q);
  if (single) {
    const r = total - p - q;
    work.push(
      `두 기록이 모두 틈 하나씩을 잰 것이라면 ${recorded}이므로 남은 틈은 ${degreeDiff(total, p + q)}이다. ${measures([p, q, r])}를 어느 순서로 놓아도 두 기록이 생긴다.`,
      screen([
        [p, q, r],
        [p, r, q],
        [q, p, r],
        [q, r, p],
        [r, p, q],
        [r, q, p],
      ]),
    );
  } else
    work.push(
      `두 기록이 모두 틈 하나씩을 잰 것이라면 ${recorded}로 이미 전체 ${deg(total)}보다 커서 불가능하다.`,
    );
  const inner = q - p,
    last = total - q;
  work.push(
    `한 기록만 두 틈을 합친 것이라면 나머지 기록이 그 두 틈의 바깥에 있을 수 없다. 그럴 경우 ${recorded}가 전체 ${deg(total)}와 같아야 하기 때문이다.`,
    `따라서 큰 기록 ${deg(q)} 안에 작은 기록 ${deg(p)}가 들어간다. 그 옆의 틈은 ${degreeDiff(q, p)}이고 밖의 틈은 ${degreeDiff(total, q)}이다. 밖의 틈을 양 끝 중 한 곳에 놓고 안의 두 틈은 순서를 바꿀 수 있다.`,
    screen([
      [p, inner, last],
      [inner, p, last],
      [last, p, inner],
      [last, inner, p],
    ]),
  );
  if (single) {
    work.push(
      `두 기록이 모두 두 틈씩 잰 것이라면 가운데 틈이 두 번 들어가 합이 전체보다 커야 한다. ${recorded}로 전체 ${deg(total)}보다 작으므로 불가능하다.`,
    );
  } else {
    const middle = p + q - total,
      left = total - q,
      right = total - p;
    work.push(
      `두 기록이 모두 두 틈씩 잰 것이라면 가운데 틈만 두 번 들어간다. ${recorded}이므로 가운데 틈은 ${degreeDiff(p + q, total)}이다. 양 끝의 틈은 ${degreeDiff(p, middle)}, ${degreeDiff(q, middle)}이다.`,
      screen([
        [left, middle, right],
        [right, middle, left],
      ]),
    );
  }
  check(hits.length && no.length);
  const verify = single
    ? `틈 하나씩을 잰 경우에는 ${degreeSum(p + q, total - p - q)}이다.`
    : `두 틈씩 잰 경우에는 가운데 틈을 양 끝의 틈에 각각 붙이면 ${degreeSum(total - q, p + q - total)}, ${degreeSum(p + q - total, total - p)}이다. 전체는 ${degreeSum(p, total - p)}이다.`;
  const answer = rows(hits);
  return {
    parameters: {
      total,
      p,
      q,
      first: positions[a],
      second: positions[b],
      equal,
    },
    branch: single
      ? "두 기록이 각각 한 틈일 수 있음"
      : "두 기록이 모두 두 틈일 수 있음",
    content: `한 점에서 펼친 부챗살 네 개가 있다. 양 끝의 살이 이루는 각은 ${deg(total)}이다. 그 안에 나머지 두 살이 있다. 두 살씩 골라 각을 재었는데 ${deg(p)}와 ${deg(q)}의 기록만 남았다.\n\n이웃한 살 사이의 세 각 중 ${rule}. 세 각의 크기를 왼쪽부터 차례로 묶어 모두 구하고, 다른 경우가 없는 이유를 설명하시오.`,
    answer,
    steps: [
      `이웃한 살 사이를 한 틈으로 보면 전체는 세 틈이다. 두 기록 ${deg(p)}와 ${deg(q)}는 모두 전체 ${deg(total)}보다 작다. 따라서 기록에 남은 각은 한 틈이거나 이웃한 두 틈을 붙인 각이다. 두 틈을 재는 방법은 왼쪽 두 틈과 오른쪽 두 틈뿐이다.`,
      ...work,
      `${verify} 한 기록만 두 틈을 잰 경우에는 ${degreeSum(p, inner)}이고 ${degreeSum(q, last)}이다. 따라서 남긴 순서마다 기록이 맞고 세 틈 모두 ${deg(0)}보다 커서 그 순서로 부챗살을 펼 수 있다.`,
      `두 기록이 몇 틈을 잰 것인지 모두 살폈으므로 가능한 순서는 ${answer}이다.`,
    ],
    methods: [
      mark(
        `${recorded}와 전체 ${deg(total)}를 비교해 두 기록이 모두 한 틈일 때와 모두 두 틈일 때를 구별했다.`,
        `한 틈을 잰 기록과 두 틈을 합쳐 잰 기록이 가능함을 밝혔다.`,
        `전체 ${deg(total)}에서 각각 ${deg(p)}, ${deg(q)}를 빼고 남은 부분이 양 끝의 두 틈 하나씩이 될 수 있는지 확인했다.`,
        `두 틈씩 잰 두 기록의 합을 구할 때 가운데 틈이 두 번 들어감을 놓쳤다.`,
      ),
      mark(
        `한 기록만 두 틈일 때 ${deg(p)}가 ${deg(q)} 안에 들어감을 보이고 ${deg(inner)}와 ${deg(last)}를 구했다.`,
        `큰 기록에서 작은 기록을 빼서 ${deg(inner)}를 구했다.`,
        `먼저 ${deg(last)}를 한쪽 끝에 놓고 다른 두 틈의 합을 ${deg(q)}로 정한 뒤 ${deg(p)}의 자리를 바꾸어 보았다.`,
        `${deg(p)}가 ${deg(q)} 바깥에 있다고 놓고 두 각의 합과 전체 각을 대조하지 않았다.`,
      ),
      mark(
        `${rule}는 조건으로 ${angleGroup(no[0])} 등을 제외하고 ${answer}의 모든 순서를 확인했다.`,
        `${angleGroup(hits[0])}가 두 기록과 크기 비교에 맞음을 확인했다.`,
        `한 틈 또는 두 틈의 후보를 왼쪽부터 하나씩 배치하고, ${positions[a]} 각과 ${positions[b]} 각을 비교한 뒤 두 기록이 실제로 나타나는지 검사했다.`,
        `${angleGroup(no[0])}도 두 측정값이 나온다는 이유만으로 답에 넣었다.`,
      ),
    ],
  };
}

export const ribs: ReasoningFamily = {
  id: "reasoning-g4-motion-ribs",
  grade: "초4",
  section: "1-2-4 각의 크기를 어림하고 각도의 합과 차 계산하기",
  difficulty: "심화상",
  title: "부챗살 사이에서 잰 각",
  insight:
    "어느 살을 골랐는지에 따라 다른 각의 일부를 다시 쟀을 수 있다. 두 기록에 함께 들어가는 부분을 가리고 세 각의 실제 순서까지 확인한다.",
  cases: notes.map(make),
  solve(content, figure) {
    const [t, p, q, a, b, relation] = read(
      content,
      /^한 점에서 펼친 부챗살 네 개가 있다\. 양 끝의 살이 이루는 각은 \$([1-9]\d{0,2})\^\\circ\$이다\. 그 안에 나머지 두 살이 있다\. 두 살씩 골라 각을 재었는데 \$([1-9]\d{0,2})\^\\circ\$와 \$([1-9]\d{0,2})\^\\circ\$의 기록만 남았다\.\n\n이웃한 살 사이의 세 각 중 (왼쪽|가운데|오른쪽) 각은 (왼쪽|가운데|오른쪽) 각보다 (작다|크지 않다)\. 세 각의 크기를 왼쪽부터 차례로 묶어 모두 구하고, 다른 경우가 없는 이유를 설명하시오\.$/,
      figure,
    );
    // Complementary notes may leave an arbitrary real-valued third opening.
    // Otherwise each pair fixes the other two gaps by sums and differences.
    check(+t < 180 && +p < +q && +q < +t && +p + +q !== +t && a !== b);
    const out: number[][] = [];
    for (let first = 1; first < +t - 1; first++)
      for (let next = first + 1; next < +t; next++) {
        const gaps = [first, next - first, +t - next];
        const dif = gaps[positions.indexOf(a)] - gaps[positions.indexOf(b)];
        if (dif > 0 || (dif === 0 && relation === "작다")) continue;
        const marks = [0, first, next, +t],
          seen = new Set<number>();
        for (let i = 0; i < 3; i++)
          for (let j = i + 1; j < 4; j++)
            if (i !== 0 || j !== 3) seen.add(marks[j] - marks[i]);
        if (seen.has(+p) && seen.has(+q)) out.push(gaps);
      }
    check(out.length);
    return rows(out);
  },
};
