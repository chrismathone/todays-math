import { list, mark, medium, read } from "../m1Medium/shared";
import { pairs, range, requireList } from "../g5Depth/common";
import { total } from "../m1Depth/shared";
import type { ReasoningCase } from "../types";
import { leafTable, readLeaves } from "./leaves";

type Rule = "pairs" | "participants" | "teams" | "triples";
type Goal = "max" | "all" | number;
type Given = [Rule, Goal, number, number, string[]];

// The numeric goal is a stated observation to invert. Each counting rule
// has one extremum, one inverse problem and one complete classification.
const givens: readonly Given[] = [
  ["pairs", "max", 3, 4, ["7 8", "1 □ 5", "2 2 5 6"]],
  ["pairs", 3, 5, 8, ["2 6 9", "2 □ 6", "0 2 8 9"]],
  ["pairs", "all", 4, 6, ["2 6 7 9", "1 □ 5", "1 3"]],
  ["participants", "max", 2, 4, ["3 9", "4 □ 8", "0 2"]],
  ["participants", 6, 6, 5, ["2 4 5 9", "4 □ 8", "2 3 4"]],
  ["participants", "all", 3, 7, ["0 6 7", "0 □ 4", "2 4"]],
  ["teams", "max", 4, 4, ["5 9", "5 □ 9", "0 1 3 5"]],
  ["teams", 2, 2, 6, ["7 8", "1 □ 4", "2 8"]],
  ["teams", "all", 5, 7, ["1 9", "4 □ 7", "1 4 6"]],
  ["triples", "max", 3, 4, ["6 7", "0 □ 4", "0 1 4 8"]],
  ["triples", 2, 5, 4, ["5 5 7 9", "2 □ 6", "0 2 6"]],
  ["triples", "all", 6, 7, ["0 7 8", "3 □ 5", "0 2 4 9"]],
];

const rules = {
  pairs:
    "인 두 학생을 한 쌍으로 센다. 순서는 구별하지 않으며 한 학생이 여러 쌍에 들어갈 수 있다.",
  participants:
    "인 상대가 한 명 이상 있는 학생을 센다. 상대가 여러 명이어도 그 학생은 한 번만 센다.",
  teams:
    "인 두 학생씩 가능한 한 많이 짝을 짓는다. 한 학생은 한 쌍에만 들어갈 수 있다.",
  triples: "이면 한 조로 센다. 한 학생이 여러 조에 들어갈 수 있다.",
};
const units = { pairs: "쌍", participants: "명", teams: "쌍", triples: "조" };
const nouns = {
  pairs: "쌍의 수",
  participants: "해당하는 학생 수",
  teams: "짝의 수",
  triples: "조의 수",
};
function ask(rule: Rule, goal: Goal) {
  const noun = nouns[rule];
  if (goal === "max")
    return `${noun}가 가장 클 때 그 수와 가려진 점수로 가능한 값을 모두 구하고 그 이유를 설명하시오.`;
  if (goal === "all")
    return `가능한 ${noun}를 모두 구하고 각각에 해당하는 가려진 점수를 빠짐없이 찾아 그 이유를 설명하시오.`;
  return `${noun}가 $${goal}$${units[rule]}이다. 가려진 점수로 가능한 값을 모두 구하고 그 이유를 설명하시오.`;
}
interface Result {
  score: number;
  count: number;
}
function conclusion(rule: Rule, goal: Goal, rows: Result[]) {
  const counts = [...new Set(rows.map((r) => r.count))].sort((a, b) => a - b);
  const scores = (k: number) =>
    requireList(rows.filter((v) => v.count === k))
      .map((v) => `$${v.score}$점`)
      .join(", ");
  if (typeof goal === "number") return scores(goal);
  if (goal === "all")
    return counts
      .map((k) => `$${k}$${units[rule]}일 때 ${scores(k)}`)
      .join(", ");
  const high = Math.max(...counts);
  return `최대 $${high}$${units[rule]}, 가려진 점수 ${scores(high)}`;
}

// Pair off the lowest remaining student. Exchanging their partner for a
// later partner can never add a pair, as explained in the printed proof.
function teams(scores: number[], gap: number) {
  const left = scores.slice().sort((a, b) => a - b);
  const groups: number[][] = [],
    alone: number[] = [];
  while (left.length) {
    const low = left.shift()!;
    const j = left.indexOf(low + gap);
    if (j < 0) alone.push(low);
    else groups.push([low, left.splice(j, 1)[0]]);
  }
  return { groups, alone };
}
function make([rule, goal, firstStem, gap, leaves]: Given): ReasoningCase {
  const [left, , right] = leaves[1].split(" ").map(Number);
  const line = firstStem + 1,
    base = 10 * line;
  const known = leaves.flatMap((row, i) =>
    row
      .split(" ")
      .filter((s) => s !== "□")
      .map((d) => 10 * (firstStem + i) + Number(d)),
  );
  const distinct = [...new Set(known)];
  const freq = (x: number) => known.filter((n) => n === x).length;
  const linked = known.filter((x) => freq(x - gap) + freq(x + gap) > 0);
  const free = known.filter((x) => !linked.includes(x));
  const fixed: number[] = [];
  const counts = (rule === "pairs" || rule === "triples" ? distinct : []).map(
    (x) => {
      const y = x + gap,
        z = y + gap;
      if (!freq(y)) return `$${x}+${gap}=${y}$점인 학생은 없다.`;
      if (rule === "triples" && !freq(z))
        return `$${x}+${gap}=${y}$점은 있지만 $${y}+${gap}=${z}$점은 없다.`;
      const values = rule === "triples" ? [x, y, z] : [x, y];
      const ways = values.map(freq);
      const n = ways.reduce((p, q) => p * q, 1);
      fixed.push(n);
      const increments =
        rule === "triples"
          ? `$${x}+${gap}=${y}$이고 $${y}+${gap}=${z}$이다.`
          : `$${x}+${gap}=${y}$이다.`;
      return `${increments} 점수가 ${list(values)}점인 학생은 각각 ${ways.map((w) => `$${w}$명`).join(", ")}이므로 $${ways.join("\\times")}=${n}$${units[rule]}${rule === "triples" ? "가" : "이"} 나온다.`;
    },
  );
  const before = total(fixed);
  const scoreRange = range(base + left, base + right);
  const trials = scoreRange.map((score) => {
    const below = score - gap,
      above = score + gap;
    const near = `$${score}-${gap}=${below}$점과 $${score}+${gap}=${above}$점`;
    const open = [below, above].map((s) => free.filter((y) => y === s).length);
    if (rule === "teams") {
      const { groups, alone } = teams([...known, score], gap);
      const last = alone.length
        ? `남은 학생의 점수는 ${list(alone)}점이다.`
        : "남는 학생이 없다.";
      return {
        score,
        count: groups.length,
        why: `$${score}$점이면 점수가 ${pairs(groups)}인 학생끼리 짝을 이룬다. 모두 $${groups.length}$쌍이고 ${last}`,
      };
    }
    if (rule === "participants") {
      const self = Number(freq(below) + freq(above) > 0);
      const count = linked.length + total(open) + self;
      return {
        score,
        count,
        why: `$${score}$점이면 ${near}에서 새로 짝이 생기는 학생은 각각 $${open[0]}$명, $${open[1]}$명이다. 점수가 가려진 학생 ${self ? "본인도 세므로" : "본인에게도 상대가 없으므로"} $${linked.length}+${open[0]}+${open[1]}+${self}=${count}$명이다.`,
      };
    }
    if (rule === "triples") {
      const terms = [
        [below - gap, below],
        [below, above],
        [above, above + gap],
      ];
      const products = terms.map(([x, y]) => freq(x) * freq(y));
      const count = before + total(products);
      return {
        score,
        count,
        why: `$${score}$점이면 ${near}에서 한 번씩 더 나아간 점수는 $${below}-${gap}=${below - gap}$점과 $${above}+${gap}=${above + gap}$점이다. 추가되는 조는 ${terms.map(([x, y], i) => `$${freq(x)}\\times${freq(y)}=${products[i]}$조`).join(", ")}이므로 모두 $${before}+${products.join("+")}=${count}$조이다.`,
      };
    }
    const count = before + freq(below) + freq(above);
    return {
      score,
      count,
      why: `$${score}$점이면 ${near}인 학생이 각각 $${freq(below)}$명, $${freq(above)}$명이므로 모두 $${before}+${freq(below)}+${freq(above)}=${count}$쌍이다.`,
    };
  });
  const analysis =
    rule === "teams"
      ? [
          `같은 학생을 여러 번 쓸 수 없으므로 각 점수의 학생 수가 짝짓기의 한도가 된다. 보이는 점수는 ${list(known)}점이다.`,
          `남은 학생 중 가장 낮은 점수의 학생은 정확히 $${gap}$점 높은 학생과만 짝을 이룰 수 있다. 예를 들어 가장 낮은 $${known[0]}$점의 상대는 $${known[0]}+${gap}=${known[0] + gap}$점이어야 한다. 상대가 없으면 혼자 남는다.`,
          `상대가 있다면 먼저 이 둘을 짝지어도 된다. 같은 점수의 상대끼리는 자리를 바꾸어도 된다. 가장 많은 쌍을 만든 경우에 가장 낮은 점수의 학생이 혼자 남았다면 그 상대는 이미 다른 학생과 짝을 이룬다. 두 사람 모두 혼자라면 한 쌍을 더 만들 수 있기 때문이다. 이때 그 짝에 가장 낮은 점수의 학생을 대신 넣어도 쌍의 수는 그대로이다. 남은 학생에게도 똑같이 적용하고 한 쌍의 점수를 괄호로 묶어 적는다.`,
        ]
      : rule === "participants"
        ? [
            `상대가 여러 명이어도 한 번만 세므로 이미 상대가 있는 학생과 없는 학생을 나누어야 한다. 보이는 점수는 ${list(known)}점이다.`,
            `낮은 점수부터 $${gap}$점 높은 기록을 찾는다. ${distinct.map((x) => `$${x}+${gap}=${x + gap}$점인 학생은 $${freq(x + gap)}$명이다.`).join(" ")}`,
            `따라서 이미 상대가 있는 학생은 ${list(linked)}점인 $${linked.length}$명이고, 아직 상대가 없는 학생은 ${list(free)}점인 $${free.length}$명이다. 여기에 새로 상대가 생기는 학생과 점수가 가려진 학생 본인을 구별해서 더한다.`,
          ]
        : [
            `점수가 보이는 학생끼리 만드는 ${nouns[rule]}는 고정되어 있다. 점수가 낮은 학생부터 $${gap}$점씩 높은 기록을 찾아 순서가 달라져도 중복하여 세지 않는다.`,
            `보이는 점수는 ${list(known)}점이다. 점수가 같아도 다른 학생이므로 각 점수의 인원수를 곱한다. ${counts.join(" ")} 따라서 이미 $${fixed.join("+")}${fixed.length > 1 ? `=${before}` : ""}$${units[rule]}${rule === "triples" ? "가" : "이"} 있다.`,
            rule === "triples"
              ? `점수가 가려진 학생이 가장 높은 경우, 가운데인 경우, 가장 낮은 경우로 나뉜다. 나머지 두 사람은 각각 두 번 낮춘 점수와 한 번 낮춘 점수, 한 번 낮춘 점수와 한 번 높인 점수, 한 번 높인 점수와 두 번 높인 점수에서 골라야 한다. 이 순서로 추가되는 조의 수를 센다.`
              : `점수가 가려진 학생은 자신보다 $${gap}$점 낮거나 높은 학생과 각각 한 쌍을 이룬다. 이 학생이 들어가는 쌍은 앞에서 센 쌍과 겹치지 않는다.`,
          ];
  const answer = conclusion(rule, goal, trials);
  const winner =
    typeof goal === "number" ? goal : Math.max(...trials.map((t) => t.count));
  const matching = trials.filter((t) => t.count === winner);
  const excluded = trials.filter((t) => t.count !== winner);
  const match = requireList(matching)[0],
    other = requireList(excluded)[0];
  const accepted = goal === "all" ? trials : matching;
  const restore = accepted
    .map(({ score }) => `$${score}-${base}=${score - base}$`)
    .join(", ");
  const task =
    typeof goal === "number"
      ? `${list(excluded.map((t) => t.score))}점일 때는 $${goal}$${units[rule]}${rule === "triples" ? "가" : "이"} 될 수 없으므로 제외한다.`
      : goal === "max"
        ? `${list([...new Set(trials.map((t) => t.count))].sort((a, b) => a - b))} 중 가장 큰 수는 $${winner}$이므로 $${winner}$${units[rule]}인 경우만 남긴다.`
        : `${nouns[rule]}가 같은 점수를 모으면 모든 경우를 빠짐없이 분류할 수 있다.`;
  return {
    parameters: { rule, goal, firstStem, gap, leaves },
    branch: {
      pairs: "낮은 점수와 높은 점수의 인원 곱",
      participants: "새로 상대가 생기는 학생만 추가",
      teams: "가장 낮은 학생부터 겹치지 않게 배정",
      triples: "세 자리로 나누어 조 구성",
    }[rule],
    figureSpec: leafTable(firstStem, leaves),
    content: `그림은 학생들의 점수를 나타낸 줄기와 잎 그림이다. 잎은 일의 자리 숫자이고 네모가 잎 하나를 가렸다.\n\n${rule === "triples" ? "세 학생을 점수가 낮은 순서로 놓았을 때 이웃한 두 학생의 점수 차가 각각" : "점수 차가"} $${gap}$점${rules[rule]} ${ask(rule, goal)}`,
    answer,
    steps: [
      `줄기 $${line}$의 잎은 크기순이고 같은 숫자도 나란히 쓸 수 있다. 가려진 잎은 $${left}$ 이상 $${right}$ 이하이고 $${line}\\times10=${base}$이므로 가려진 점수는 $${base}+${left}=${base + left}$점부터 $${base}+${right}=${base + right}$점까지의 정수이다.`,
      ...analysis,
      ...trials.map((t) => t.why),
      `${task} ${goal === "all" ? "조사한" : "조건에 맞는"} 점수에서 줄기가 나타내는 $${base}$를 빼면 잎은 ${restore}이다. 어느 경우든 $${left}$ 이상 $${right}$ 이하이므로 네모에 넣어도 순서가 맞다. 따라서 답은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `같은 잎이 반복될 수 있으므로 $${base + left}$점부터 $${base + right}$점까지 모두 조사했다.`,
        `네모가 놓인 줄기 $${line}$을 정확히 읽었다.`,
        `일의 자리에 $0$부터 $9$까지 넣어 보고 앞의 $${left}$와 뒤의 $${right}$ 사이에서 크기순이 되는 경우만 남겼다.`,
        `같은 잎은 쓸 수 없다고 여겨 $${base + left}$점과 $${base + right}$점을 제외했다.`,
      ),
      mark(
        `가려진 점수가 $${match.score}$점일 때 ${nouns[rule]}가 $${winner}$${units[rule]}${rule === "triples" ? "가" : "이"} 되는 이유를 밝혔다.`,
        `점수 차가 $${gap}$점인 두 학생을 찾았다.`,
        rule === "teams"
          ? `$${match.score}$점을 넣고 짝이 될 수 있는 모든 두 학생을 찾은 뒤 사람이 겹치지 않는 묶음만 비교했다.`
          : rule === "participants"
            ? `$${match.score}$점을 넣고 짝이 하나도 없는 학생의 수를 전체에서 빼었다.`
            : rule === "triples"
              ? `$${match.score}$점을 넣은 뒤 각 학생을 한 번씩 가운데에 놓고 양쪽 점수에 해당하는 학생 수의 곱을 더했다.`
              : `$${match.score}$점을 넣고 각 학생의 상대를 전부 세어 $${winner * 2}$를 얻은 뒤 둘로 나누었다.`,
        {
          teams: "한 학생에게 두 명의 상대를 동시에 배정했다.",
          participants: "상대가 두 명인 학생을 두 번 셌다.",
          triples: "가려진 학생이 가운데에 있는 조만 조사했다.",
          pairs: "같은 두 학생의 순서를 바꾸어 두 번 셌다.",
        }[rule],
      ),
      mark(
        `가려진 점수에 따른 ${nouns[rule]}를 비교하여 ${answer}을 구하고 잎의 위치까지 확인했다.`,
        `$${other.score}$점의 경우 $${other.count}$${units[rule]}임을 구했다.`,
        `${nouns[rule]}에 따라 가능한 점수를 나눈 뒤 ${scoreRange.length === 3 ? "세 후보" : "모든 후보"}가 빠짐없이 포함되는지 대조했다.`,
        `$${other.score}$점일 때도 $${winner}$${units[rule]}${rule === "triples" ? "라고" : "이라고"} 잘못 판단했다.`,
      ),
    ],
  };
}

// Enumerate the possible opponents of the first remaining student, including
// leaving them unpaired. This does not rely on the exchange proof above.
function maxPairs(scores: number[], gap: number) {
  const cache = new Map<number, number>();
  function visit(mask: number): number {
    if (!mask) return 0;
    const seen = cache.get(mask);
    if (seen !== undefined) return seen;
    const i = 31 - Math.clz32(mask);
    const rest = mask ^ (1 << i);
    let max = visit(rest);
    for (let j = 0; j < i; j++)
      if (rest & (1 << j) && scores[i] - scores[j] === gap)
        max = Math.max(max, 1 + visit(rest ^ (1 << j)));
    cache.set(mask, max);
    return max;
  }
  return visit((1 << scores.length) - 1);
}

export const scoreGaps = medium({
  id: "reasoning-m1-statistics-score-gaps",
  section: "줄기와 잎 그림",
  title: "점수 차에 따른 짝과 조",
  insight:
    "잎의 위치가 허용하는 점수마다 겹쳐 세어도 되는 대상이 누구인지 살펴야 한다. 학생 수와 쌍의 수를 구별하고, 서로 겹치지 않게 배정하거나 세 명 중 가려진 학생의 자리를 나누어 빠짐없이 조사한다.",
  cases: givens.map(make),
  solve(content, figure) {
    const [subject, d, body] = read(
      content,
      undefined,
      /^그림은 학생들의 점수를 나타낸 줄기와 잎 그림이다\. 잎은 일의 자리 숫자이고 네모가 잎 하나를 가렸다\.\n\n(세 학생을 점수가 낮은 순서로 놓았을 때 이웃한 두 학생의 점수 차가 각각|점수 차가) \$([1-9]\d?)\$점(.+)$/,
    );
    const rule = (Object.keys(rules) as Rule[]).find((k) =>
      body.startsWith(rules[k] + " "),
    );
    if (!rule || subject.startsWith("세") !== (rule === "triples"))
      throw Error("학생을 세는 조건이 누락되었습니다.");
    const end = body.slice(rules[rule].length + 1);
    const noun = nouns[rule];
    let goal: Goal;
    if (
      end ===
      `${noun}가 가장 클 때 그 수와 가려진 점수로 가능한 값을 모두 구하고 그 이유를 설명하시오.`
    )
      goal = "max";
    else if (
      end ===
      `가능한 ${noun}를 모두 구하고 각각에 해당하는 가려진 점수를 빠짐없이 찾아 그 이유를 설명하시오.`
    )
      goal = "all";
    else {
      const [name, n, u] = read(
        end,
        undefined,
        /^(.+)가 \$([1-9]\d?)\$(쌍|명|조)이다\. 가려진 점수로 가능한 값을 모두 구하고 그 이유를 설명하시오\.$/,
      );
      if (name !== noun || u !== units[rule])
        throw Error("대상과 단위가 맞지 않습니다.");
      goal = Number(n);
    }
    const gap = Number(d);
    const records = readLeaves(figure).flatMap(({ stem, digits }) =>
      digits.map((digit) => ({ stem, digit })),
    );
    const missing = records.filter((v) => v.digit === null);
    if (missing.length !== 1) throw Error("잎 한 개가 가려져야 합니다.");
    const rows: Result[] = [];
    for (let leaf = 0; leaf < 10; leaf++) {
      const values = records.map(
        ({ stem, digit }) => stem * 10 + (digit ?? leaf),
      );
      if (values.some((v, i) => i > 0 && values[i - 1] > v)) continue;
      const people = new Set<number>();
      let pairs = 0,
        triples = 0;
      for (let i = 0; i < values.length; i++)
        for (let j = 0; j < i; j++) {
          if (values[i] - values[j] !== gap) continue;
          pairs++;
          people.add(i);
          people.add(j);
          for (let k = 0; k < j; k++)
            if (values[j] - values[k] === gap) triples++;
        }
      const count =
        rule === "teams"
          ? maxPairs(values, gap)
          : rule === "participants"
            ? people.size
            : rule === "triples"
              ? triples
              : pairs;
      rows.push({ score: missing[0].stem * 10 + leaf, count });
    }
    return conclusion(rule, goal, requireList(rows));
  },
});
