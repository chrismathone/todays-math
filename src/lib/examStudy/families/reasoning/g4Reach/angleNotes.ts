import { degrees as deg } from "../g4Depth/shared";
import { check, mark, read } from "../g4Medium/common";
import type { ReasoningCase, ReasoningFamily } from "../types";
import { angleGroup, bySize, degreeDiff, degreeSum } from "./angles";

const ranks = ["가장 작은 각", "가운데 각", "가장 큰 각"] as const;
const notes = [
  "작은 두 각",
  "가장 작은 각과 가장 큰 각",
  "큰 두 각",
  "가장 큰 각과 나머지 중 한 각",
  "가운데 각과 나머지 중 한 각",
  "가장 작은 각과 나머지 중 한 각",
] as const;
type Note = readonly [
  given: "한 각" | "두 각의 합",
  reading: number,
  difference: number,
  pair: (typeof notes)[number],
];
const slips: readonly Note[] = [
  ["한 각", 39, 9, notes[0]],
  ["한 각", 59, 17, notes[1]],
  ["한 각", 77, 13, notes[2]],
  ["한 각", 72, 24, notes[3]],
  ["한 각", 50, 28, notes[4]],
  ["한 각", 56, 8, notes[5]],
  ["두 각의 합", 136, 18, notes[0]],
  ["두 각의 합", 110, 20, notes[1]],
  ["두 각의 합", 107, 11, notes[2]],
  ["두 각의 합", 126, 42, notes[3]],
  ["두 각의 합", 119, 41, notes[4]],
  ["두 각의 합", 114, 10, notes[5]],
];

function recover([given, reading, difference, pair]: Note): ReasoningCase {
  const h = given === "한 각" ? reading : 180 - reading;
  const remaining = 180 - h;
  const clue = notes.indexOf(pair);
  // Exactly three ways to locate the known angle with respect to
  // the measured pair. None of the authored triples contains a tie.
  function trial(low: number, high: number, other: number, work: string) {
    const triple = [low, high, other].sort(bySize);
    check(
      triple[0] > 0 &&
        new Set(triple).size === 3 &&
        triple.every(Number.isInteger),
    );
    const pos = triple.indexOf(other);
    const allowed = clue < 3 ? pos === 2 - clue : pos !== 5 - clue;
    const comparisons = [0, 1, 2]
      .filter((omitted) =>
        clue < 3 ? omitted === 2 - clue : omitted !== 5 - clue,
      )
      .map((omitted) => triple.filter((_, i) => i !== omitted));
    check(allowed === comparisons.some(([a, b]) => b - a === difference));
    const gaps = comparisons.map(([a, b]) => degreeDiff(b, a)).join(", ");
    const why = allowed
      ? `차가 ${deg(difference)}인 짝이 있어 기록에 맞는다.`
      : `차가 ${deg(difference)}인 짝이 없어 제외한다.`;
    const compare = `작은 것부터 ${angleGroup(triple)}이다. 처음 비교한 두 각은 ${ranks[triple.indexOf(low)]}과 ${ranks[triple.indexOf(high)]}이다. 기록에 적힌 ${pair}을 골라 차를 구하면 ${gaps}이다. ${why}`;
    return { triple, allowed, work: `${work} ${compare}` };
  }
  const up = h + difference,
    down = h - difference;
  const smaller = (remaining - difference) / 2,
    larger = smaller + difference;
  const rows = [
    trial(
      h,
      up,
      remaining - up,
      `${deg(h)}가 비교한 두 각 중 작은 쪽이면 큰 쪽은 ${degreeSum(h, difference)}이다. 남은 한 각은 ${degreeDiff(remaining, up)}이다.`,
    ),
    trial(
      down,
      h,
      remaining - down,
      `${deg(h)}가 비교한 두 각 중 큰 쪽이면 작은 쪽은 ${degreeDiff(h, difference)}이다. 남은 한 각은 ${degreeDiff(remaining, down)}이다.`,
    ),
    trial(
      smaller,
      larger,
      h,
      `${deg(h)}를 빼고 다른 두 각을 비교했다면 두 각의 합은 ${deg(remaining)}이다. 큰 쪽에서 차이만큼 덜어 내면 작은 각 두 개의 합은 ${degreeDiff(remaining, difference)}이다. 작은 쪽은 $${remaining - difference}^\\circ\\div2=${smaller}^\\circ$이고 큰 쪽은 ${degreeSum(smaller, difference)}이다.`,
    ),
  ];
  const valid = rows
    .filter((r) => r.allowed)
    .map((r) => r.triple)
    .sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  check(valid.length && valid.length < 3);
  const answer = valid.map(angleGroup).join(", ");
  const rejected = rows.find((r) => !r.allowed)!;
  return {
    parameters: { given, reading, difference, pair },
    branch: `${pair}의 차가 알려짐`,
    content: `삼각형의 세 각을 작은 것부터 차례로 놓았다. ${given === "한 각" ? `한 각의 크기는 ${deg(reading)}이다.` : `어느 두 각의 크기를 더하면 ${deg(reading)}이다.`} ${pair}의 크기 차는 ${deg(difference)}이다.\n\n가능한 세 각의 크기를 작은 것부터 차례로 묶어 모두 쓰고, 다른 경우가 없는 이유를 설명하시오.`,
    answer,
    steps: [
      given === "한 각"
        ? `삼각형의 세 각의 크기의 합은 ${deg(180)}로 일정하다. 따라서 ${deg(h)}를 뺀 두 각의 합은 ${degreeDiff(180, h)}이다. 그중 하나를 알면 나머지도 정해진다.`
        : `삼각형의 세 각의 크기의 합은 ${deg(180)}이다. 합이 ${deg(reading)}인 두 각을 제외하면 한 각의 크기는 ${degreeDiff(180, reading)}이다. 이 각을 기준으로 나머지 두 각을 찾을 수 있다.`,
      `차가 ${deg(difference)}인 두 각이 어느 두 각인지가 중요하다. ${deg(h)}가 그중 작은 쪽인 경우와 큰 쪽인 경우, 비교한 두 각에 들어 있지 않은 경우로 나누면 빠짐이 없다.`,
      ...rows.map((r) => r.work),
      ...valid.map((v) => {
        const rest = v.slice();
        rest.splice(rest.indexOf(h), 1);
        return `${angleGroup(v)}에서 ${degreeSum(...v)}이고 ${deg(h)}를 뺀 두 각도 ${degreeSum(...rest)}이다. 세 각이 모두 ${deg(0)}보다 크고 합이 반 바퀴이므로 한 변의 양 끝에서 같은 쪽으로 앞의 두 각을 그리면 두 선이 만나 나머지 각도 만들어진다.`;
      }),
      `따라서 가능한 세 각의 크기는 ${answer}이다.`,
    ],
    methods: [
      mark(
        `한 각은 ${deg(h)}, 나머지 두 각의 합은 ${deg(remaining)}임을 이용해 비교한 두 각에 ${deg(h)}가 들어가는지를 나누었다.`,
        `세 각의 합으로 ${given === "한 각" ? deg(remaining) : deg(h)}를 구했다.`,
        `${deg(180)}인 반 바퀴를 ${deg(h)}와 나머지 부분으로 나누어 비교할 각의 위치를 표시했다.`,
        `${deg(h)}는 반드시 차가 ${deg(difference)}인 두 각에 들어간다고 가정했다.`,
      ),
      mark(
        `${deg(h)}에 ${deg(difference)}를 더하거나 뺀 경우와 합이 ${deg(remaining)}인 두 각의 차를 이용한 경우를 모두 구했다.`,
        `${degreeSum(h, difference)}로 한 경우를 계산했다.`,
        `${deg(h)}의 크기 순서를 작은 쪽, 가운데, 큰 쪽으로 나누어 ${pair}의 차를 만족하는 세 각을 찾았다.`,
        `합이 ${deg(remaining)}인 두 각에서 차 ${deg(difference)}를 먼저 빼지 않고 바로 둘로 똑같이 나누었다.`,
      ),
      mark(
        `크기 순서를 확인해 ${angleGroup(rejected.triple)}를 제외하고 ${answer}에서 각의 합과 차를 모두 확인했다.`,
        `${angleGroup(valid[0])}의 세 각을 더해 ${deg(180)}임을 확인했다.`,
        `각 후보에서 ${pair}에 해당하는 차를 따로 계산해 ${deg(difference)}와 대조했다.`,
        `${angleGroup(rejected.triple)}에서 어느 두 각의 차만 맞으면 된다고 보아 순서를 확인하지 않았다.`,
      ),
    ],
  };
}

export const angleNotes: ReasoningFamily = {
  id: "reasoning-g4-reach-angle-notes",
  grade: "초4",
  difficulty: "심화중",
  section: "1-2-5 삼각형의 세 각의 크기의 합",
  title: "삼각형을 재고 남긴 두 기록",
  insight:
    "세 각의 합으로 크기를 아는 한 각을 찾은 뒤, 그 각과 비교한 두 각의 관계를 따져 다시 크기 순서를 확인한다.",
  cases: slips.map(recover),
  solve(content, figure) {
    const [one, together, comparison, delta] = read(
      content,
      /^삼각형의 세 각을 작은 것부터 차례로 놓았다\. (?:한 각의 크기는 \$([1-9]\d{0,2})\^\\circ\$이다|어느 두 각의 크기를 더하면 \$([1-9]\d{0,2})\^\\circ\$이다)\. (작은 두 각|큰 두 각|가장 작은 각과 가장 큰 각|(?:가장 작은 각|가운데 각|가장 큰 각)과 나머지 중 한 각)의 크기 차는 \$([1-9]\d{0,2})\^\\circ\$이다\.\n\n가능한 세 각의 크기를 작은 것부터 차례로 묶어 모두 쓰고, 다른 경우가 없는 이유를 설명하시오\.$/,
      figure,
    );
    const results: string[] = [];
    // Search in half-degrees: one angle is integral, and if the measured
    // pair leaves it out then the other two have integral sum and gap.
    for (let a = 1; a <= 120; a++)
      for (let b = a; 2 * b + a <= 360; b++) {
        const c = 360 - a - b;
        if (
          one
            ? ![a, b, c].includes(2 * Number(one))
            : ![a + b, b + c, c + a].includes(2 * Number(together))
        )
          continue;
        const gaps: Record<string, number[]> = {
          "작은 두 각": [b - a],
          "큰 두 각": [c - b],
          "가장 작은 각과 가장 큰 각": [c - a],
          "가장 큰 각과 나머지 중 한 각": [c - a, c - b],
          "가장 작은 각과 나머지 중 한 각": [b - a, c - a],
          "가운데 각과 나머지 중 한 각": [b - a, c - b],
        };
        if (gaps[comparison].includes(2 * Number(delta)))
          results.push(angleGroup([a / 2, b / 2, c / 2]));
      }
    check(results.length);
    return results.join(", ");
  },
};
