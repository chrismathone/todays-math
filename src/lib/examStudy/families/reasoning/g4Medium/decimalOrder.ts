import type { ReasoningCase } from "../types";
import { check, mark, medium, read } from "./common";

type Display = readonly [
  scores: readonly [string, string, string, string],
  start: string,
  direction: "낮은" | "높은",
  sameScore: "가나다라" | "라다나가",
];

// Even with the team names and actual digits removed, the twelve starting
// orders of the three score levels (one repeated) are all different.
const displays: readonly Display[] = [
  [["2.40", "2.4", "2.315", "2.399"], "나다가라", "낮은", "가나다라"],
  [["3.079", "3.080", "3.08", "3.1"], "라가다나", "낮은", "가나다라"],
  [["1.09", "1.100", "1.1", "1.099"], "다라나가", "낮은", "가나다라"],
  [["5.06", "5.067", "5.1", "5.060"], "나다가라", "낮은", "라다나가"],
  [["2.41", "2.04", "2.410", "2.405"], "라가다나", "낮은", "라다나가"],
  [["4.38", "4.401", "4.4", "4.400"], "다라나가", "낮은", "라다나가"],
  [["6.2", "6.25", "6.200", "6.205"], "나다가라", "높은", "가나다라"],
  [["1.11", "1.106", "1.2", "1.110"], "라가다나", "높은", "가나다라"],
  [["0.51", "0.507", "0.510", "0.5"], "다라나가", "높은", "가나다라"],
  [["3.699", "3.62", "3.70", "3.7"], "나다가라", "높은", "라다나가"],
  [["7.10", "7.1", "7.105", "7.092"], "라가다나", "높은", "라다나가"],
  [["4.1", "4.102", "4.090", "4.09"], "다라나가", "높은", "라다나가"],
];

function display([
  scores,
  start,
  direction,
  sameScore,
]: Display): ReasoningCase {
  const labels = "가나다라";
  const score = (c: string) => scores[labels.indexOf(c)];
  const pad = (c: string) => score(c).padEnd(5, "0");
  const show = (s: string) => [...s].join(", ");
  const lower = direction === "낮은";
  const target = [...labels]
    .sort((a, b) =>
      pad(a) === pad(b)
        ? sameScore.indexOf(a) - sameScore.indexOf(b)
        : pad(a) < pad(b) === lower
          ? -1
          : 1,
    )
    .join("");
  const equal = [...target].filter((c) =>
    [...target].some((v) => c !== v && pad(v) === pad(c)),
  );
  check(
    equal.length === 2 && start.indexOf(equal[0]) > start.indexOf(equal[1]),
  );
  const pairs: string[] = [];
  for (const a of start)
    for (const b of start) {
      if (
        start.indexOf(a) < start.indexOf(b) &&
        target.indexOf(a) > target.indexOf(b)
      )
        pairs.push(`(${a}, ${b})`);
    }
  const row = [...start];
  const moves: string[] = [];
  for (let i = 0; i < target.length; i++) {
    while (row[i] !== target[i]) {
      const at = row.indexOf(target[i]);
      check(at > i);
      const a = row[at - 1],
        b = row[at];
      [row[at - 1], row[at]] = [b, a];
      moves.push(`${a}와 ${b}의 자리를 바꾸면 ${row.join(", ")} 순서가 된다.`);
    }
  }
  check(
    moves.length === pairs.length && moves.length >= 3 && moves.length <= 5,
  );
  const sorted = [...target].map(pad);
  const levels = [...new Set(sorted)];
  const comparisons = levels.slice(1).map((right, i) => {
    const left = levels[i];
    const first = [...left].findIndex((digit, j) => digit !== right[j]);
    const place = [
      "자연수 부분",
      "",
      "소수 첫째 자리",
      "소수 둘째 자리",
      "소수 셋째 자리",
    ][first];
    check(place);
    return `$${left}$와 $${right}$는 ${place}에서 처음으로 숫자가 다르고, 그 자리에서는 $${left[first]}${lower ? "<" : ">"}${right[first]}$이다.`;
  });
  const order = sorted
    .map((v, i) =>
      i === 0 ? v : `${v === sorted[i - 1] ? "=" : lower ? "<" : ">"}${v}`,
    )
    .join("");
  const answer = `${show(target)} 순서이고, 가장 적은 교환 횟수는 $${pairs.length}$번`;
  return {
    parameters: { scores, start, direction, sameScore },
    branch: `${direction} 점수부터 놓고 동점은 ${sameScore === "가나다라" ? "가나다순" : "가나다의 역순"}으로 정하기`,
    content: `가, 나, 다, 라 네 모둠의 점수는 차례로 ${scores.map((x) => `$${x}$점`).join(", ")}이다. 지금 전광판에는 왼쪽부터 ${show(start)} 순서로 모둠이 표시되어 있다.\n\n점수가 ${direction} 모둠부터 왼쪽에 놓되 동점이면 ${show(sameScore)} 순서로 놓는다. 한 번에 바로 이웃한 두 모둠의 자리만 맞바꿀 수 있다. 완성된 순서와 가장 적은 교환 횟수를 구하시오. 실제로 바꾸는 한 가지 방법을 쓰고, 더 적게 바꿀 수 없는 이유를 설명하시오.`,
    answer,
    steps: [
      `소수 끝에 $0$을 붙여도 값은 그대로이다. 같은 자리끼리 비교하도록 소수 셋째 자리까지 맞추면 가, 나, 다, 라의 점수는 차례로 ${[...labels].map((c) => `$${pad(c)}$점`).join(", ")}이다.`,
      "자연수 부분부터 오른쪽으로 한 자리씩 비교하면 처음으로 다른 숫자가 있는 자리에서 크기가 정해진다.",
      ...comparisons,
      `따라서 ${direction} 점수부터 놓으면 $${order}$이다.`,
      `${equal[0]}와 ${equal[1]}는 $${score(equal[0])}=${score(equal[1])}$로 동점이다. 정해진 동점 순서에서는 ${equal[0]} 모둠이 먼저이므로 ${show(target)} 순서로 놓아야 한다.`,
      `처음 순서 ${show(start)}에서 각 모둠의 오른쪽에 있지만 그 모둠보다 앞으로 가야 하는 모둠을 찾는다. 이렇게 앞뒤가 바뀌어야 하는 짝은 ${pairs.join(", ")}로 모두 $${pairs.length}$쌍이다.`,
      `붙어 있는 두 모둠을 맞바꾸면 그 둘의 앞뒤만 바뀐다. 다른 모둠은 그 둘보다 앞에 있거나 뒤에 그대로 남으므로 한 번에 한 쌍만 바로잡을 수 있다. 따라서 적어도 $${pairs.length}$번은 바꾸어야 한다.`,
      "왼쪽에 올 모둠부터 차례로 바로 옆 모둠과 자리를 바꾸어 옮기면 필요한 짝만 한 번씩 바꿀 수 있다.",
      ...moves,
      `실제로 이웃한 자리만 $${moves.length}$번 맞바꾸어 점수의 순서와 동점 순서를 모두 맞추었다. 따라서 ${answer}이다.`,
    ],
    methods: [
      mark(
        `$${score(equal[0])}=${score(equal[1])}$임을 밝히고 동점 순서까지 지켜 ${show(target)}로 정한다.`,
        `${equal[0]}와 ${equal[1]}의 점수가 같음을 보이거나 서로 다른 점수의 크기만 바르게 비교한다.`,
        `각 점수에 $0.001$이 몇 개씩 들어 있는지 세어 비교하고 동점인 두 모둠의 순서를 정한다.`,
        `소수 끝의 $0$을 점수 차이로 잘못 읽어 ${equal[1]}를 ${equal[0]}보다 앞에 둔다.`,
      ),
      mark(
        `순서가 달라질 $${pairs.length}$쌍을 모두 찾고 이웃한 자리끼리 바꿀 때 한 쌍의 앞뒤만 변함을 근거로 필요한 횟수를 설명한다.`,
        `동점인 (${equal[1]}, ${equal[0]})도 한 번은 자리를 바꿔야 함을 보이지만 필요한 짝을 모두 세지 못한다.`,
        `완성될 순서의 맨 왼쪽 모둠부터 앞으로 이동할 때 반드시 지나야 하는 모둠의 수를 남은 줄에서 차례로 세어 합친다.`,
        `동점인 두 모둠은 바꾸지 않아도 된다고 생각해 $${pairs.length - 1}$쌍만 센다.`,
      ),
      mark(
        `${show(start)}에서 시작해 이웃한 두 자리만 $${moves.length}$번 바꾸어 정한 순서에 이르는 과정을 보인다.`,
        `마지막 교환 전까지의 순서를 바르게 만들지만 마지막에 어떤 모둠을 맞바꿀지 드러나지 않는다.`,
        `가장 오른쪽에 올 ${target[3]}부터 오른쪽으로 보낸 뒤 남은 모둠도 같은 방법으로 정리한다.`,
        `나란히 있지 않은 ${start[0]}와 ${start[2]}의 자리를 한 번에 바꾼다.`,
      ),
    ],
  };
}

export const decimalOrderFamily = medium({
  id: "reasoning-g4-decimal-order",
  section: "2-3-2 소수의 크기 비교하기",
  title: "동점까지 가려 전광판을 가장 적게 고치기",
  insight:
    "소수 끝에 영을 붙여도 값이 같다는 점을 이용해 완성 순서를 정한 뒤, 이웃한 두 자리를 바꿀 때 앞뒤가 달라지는 짝을 세어 가장 적은 횟수를 입증한다.",
  cases: displays.map(display),
  solve(content, figure) {
    const parts = read(
      content,
      /^가, 나, 다, 라 네 모둠의 점수는 차례로 \$([0-9]\.\d{1,3})\$점, \$([0-9]\.\d{1,3})\$점, \$([0-9]\.\d{1,3})\$점, \$([0-9]\.\d{1,3})\$점이다\. 지금 전광판에는 왼쪽부터 ([가나다라], [가나다라], [가나다라], [가나다라]) 순서로 모둠이 표시되어 있다\.\n\n점수가 (높은|낮은) 모둠부터 왼쪽에 놓되 동점이면 (가, 나, 다, 라|라, 다, 나, 가) 순서로 놓는다\. 한 번에 바로 이웃한 두 모둠의 자리만 맞바꿀 수 있다\. 완성된 순서와 가장 적은 교환 횟수를 구하시오\. 실제로 바꾸는 한 가지 방법을 쓰고, 더 적게 바꿀 수 없는 이유를 설명하시오\.$/,
      figure,
    );
    const scores = parts.slice(0, 4).map(Number);
    const start = parts[4].split(", ");
    check(new Set(start).size === 4 && new Set(scores).size === 3);
    const value = (c: string) => scores["가나다라".indexOf(c)];
    const legal = (row: string[]) =>
      row.every((c, i) => {
        if (!i) return true;
        const p = row[i - 1];
        if (value(p) === value(c))
          return parts[6].indexOf(p) < parts[6].indexOf(c);
        return parts[5] === "낮은" ? value(p) < value(c) : value(p) > value(c);
      });
    // Explore each of the 24 orders at its shortest distance. No inversion
    // count or target sorting is used to check the printed challenge.
    const queue = [{ row: start, count: 0 }],
      seen = new Set([start.join("")]);
    for (const { row, count } of queue) {
      if (legal(row))
        return `${row.join(", ")} 순서이고, 가장 적은 교환 횟수는 $${count}$번`;
      for (let i = 1; i < 4; i++) {
        const copy = row.slice();
        [copy[i - 1], copy[i]] = [copy[i], copy[i - 1]];
        const key = copy.join("");
        if (seen.has(key)) continue;
        seen.add(key);
        queue.push({ row: copy, count: count + 1 });
      }
    }
    throw new Error("완성 가능한 모둠 순서가 없습니다.");
  },
});
