import { list, mark, read } from "../m1Medium/shared";
import type { ReasoningCase, ReasoningFamily } from "../types";

const prompt =
  /학생들의 하루 독서량은 \$(\d+)\$쪽부터 \$(\d+)\$쪽까지의 정수이다\. 각 쪽수에 해당하는 학생 수를 작은 쪽수부터 차례대로 쓰면 ((?:\$[1-9]\d*\$, ){9}\$[1-9]\d*\$)명이다\.\n\n이 자료를 계급의 크기가 \$4\$쪽인 세 계급으로 나눈 도수분포표를 만들려고 한다\. 각 계급에는 아래 끝값 이상, 위 끝값 미만인 자료를 넣는다\. 계급의 경계는 모두 정수이며, 모든 학생을 포함하고 각 계급에 \$(\d+)\$명 이상이 들어야 한다\. 첫 계급의 아래 끝값으로 가능한 값을 모두 구하고, 각각에 대하여 세 계급의 도수를 왼쪽부터 쓰시오\. 그 이유를 설명하시오\./u;

const bounds = (first: number, last: number) =>
  `$${last - 11}\\le s\\le ${first}$`;
const frequencies = (counts: number[]) => `$(${counts.join(", ")})$`;
const answer = (choices: { start: number; counts: number[] }[]) =>
  choices
    .map(
      ({ start, counts }) =>
        `$${start}$쪽에서 시작하면 도수는 ${frequencies(counts)}이다.`,
    )
    .join(" ");

function make(first: number, minimum: number, counts: number[]): ReasoningCase {
  const last = first + counts.length - 1;
  const candidates = [first - 2, first - 1, first].map((start) => ({
    start,
    counts: [0, 1, 2].map((i) =>
      counts
        .slice(Math.max(start + 4 * i - first, 0), start + 4 * (i + 1) - first)
        .reduce((a, b) => a + b, 0),
    ),
  }));
  const choices = candidates.filter((row) =>
    row.counts.every((n) => n >= minimum),
  );
  const coverage = `첫 계급의 아래 끝값을 $s$라 하면 마지막 계급의 위 끝값은 $s+12$이다. 가장 적게 읽은 학생과 가장 많이 읽은 학생이 모두 포함되려면 $s\\le ${first}$이고 $${last}<s+12$여야 한다. $s$가 정수이므로 ${bounds(first, last)}이고, 후보는 ${list(candidates.map((row) => row.start))}이다.`;
  const tallies = candidates.map(({ start, counts: grouped }) => {
    const intervals = grouped.map(
      (_, i) => `$${start + i * 4}$쪽 이상 $${start + (i + 1) * 4}$쪽 미만`,
    );
    const sums = grouped.map((n, i) => {
      const values = counts.slice(
        Math.max(start + 4 * i - first, 0),
        start + 4 * (i + 1) - first,
      );
      return `$${values.join("+")}=${n}$`;
    });
    const least = Math.min(...grouped);
    return `$${start}$쪽에서 시작하면 계급은 ${intervals.join(", ")}이다. 각 구간에 속하는 인원을 더하면 ${sums.join(", ")}이므로 도수는 ${frequencies(grouped)}이다. 가장 작은 도수가 $${least}$명이므로 $${minimum}$명 이상이라는 조건을 ${least >= minimum ? "만족한다" : "만족하지 못한다"}.`;
  });
  const conclusion = answer(choices);
  return {
    parameters: { first, minimum, counts },
    branch: choices.map(({ start }) => start - first).join(","),
    content: `학생들의 하루 독서량은 $${first}$쪽부터 $${last}$쪽까지의 정수이다. 각 쪽수에 해당하는 학생 수를 작은 쪽수부터 차례대로 쓰면 ${list(counts)}명이다.\n\n이 자료를 계급의 크기가 $4$쪽인 세 계급으로 나눈 도수분포표를 만들려고 한다. 각 계급에는 아래 끝값 이상, 위 끝값 미만인 자료를 넣는다. 계급의 경계는 모두 정수이며, 모든 학생을 포함하고 각 계급에 $${minimum}$명 이상이 들어야 한다. 첫 계급의 아래 끝값으로 가능한 값을 모두 구하고, 각각에 대하여 세 계급의 도수를 왼쪽부터 쓰시오. 그 이유를 설명하시오.`,
    answer: conclusion,
    steps: [coverage, ...tallies, conclusion],
    methods: [
      mark(
        coverage,
        "마지막 계급의 위 끝값을 $s+12$로 나타냈다.",
        "가장 높은 쪽수가 마지막에 들어가는 가장 이른 출발점과 가장 낮은 쪽수가 처음에 들어가는 가장 늦은 출발점을 구했다.",
        "마지막 계급의 위 끝값에 해당하는 학생도 포함했다.",
      ),
      mark(
        tallies.join(" "),
        "한 후보의 세 계급 도수를 모두 바르게 구했다.",
        "누적 인원에서 앞 경계와 뒤 경계의 누적 차를 구했다.",
        "공통 경계의 쪽수를 양쪽 계급에 넣었다.",
      ),
      mark(
        "후보마다 가장 작은 도수를 기준과 비교하여 가능한 시작점과 각 도수를 밝혔다. " +
          conclusion,
        "후보 하나의 가능 여부를 가장 작은 도수로 판단했다.",
        "어느 한 계급이라도 기준보다 적은 후보를 제외했다.",
        "세 계급을 합친 인원을 기준과 비교했다.",
      ),
    ],
  };
}

function solvePrinted(content: string, figure?: Record<string, unknown>) {
  const [lo, hi, listText, min] = read(content, figure, prompt);
  const first = Number(lo);
  const last = Number(hi);
  const minimum = Number(min);
  const counts = [...listText.matchAll(/\$(\d+)\$/gu)].map((m) => Number(m[1]));
  if (first < 3 || first > 99 || last - first !== 9 || minimum < 1)
    throw Error("자료 범위와 최소 인원을 확인해야 합니다.");
  const trials = [];
  for (let start = 0; start <= first; start++) {
    const grouped = [0, 0, 0];
    let placed = 0;
    counts.forEach((n, i) => {
      const group = Math.floor((first + i - start) / 4);
      if (group < grouped.length) {
        grouped[group] += n;
        placed += n;
      }
    });
    if (placed === counts.reduce((a, b) => a + b, 0))
      trials.push({ start, counts: grouped });
  }
  const choices = trials.filter((row) => Math.min(...row.counts) >= minimum);
  if (!choices.length) throw Error("조건을 충족하는 도수분포표가 없습니다.");
  return { first, last, trials, choices };
}

export const classOrigins: ReasoningFamily = {
  id: "reasoning-m1-phase2-class-origins",
  grade: "중1",
  section: "도수분포표",
  difficulty: "심화하",
  directSelectionOnly: true,
  prerequisites: ["m1-08-02-c4"],
  title: "최소 도수를 만족하는 계급 시작점",
  insight:
    "세 계급이 모든 자료를 덮는 정수 시작점의 범위를 구하고, 시작점을 옮길 때 경계에 있는 자료가 어디로 가는지 추적하여 기준을 만족하는 표를 모두 고른다.",
  cases: [
    make(21, 7, [5, 3, 6, 5, 5, 5, 6, 4, 1, 2]),
    make(15, 7, [4, 1, 2, 2, 1, 2, 2, 5, 3, 4]),
    make(27, 7, [2, 6, 5, 1, 4, 6, 5, 6, 5, 2]),
    make(18, 8, [5, 3, 1, 2, 2, 2, 3, 2, 3, 4]),
    make(12, 8, [5, 4, 1, 4, 5, 6, 1, 4, 6, 3]),
    make(24, 8, [4, 5, 5, 6, 2, 6, 5, 6, 1, 1]),
    make(30, 7, [6, 3, 1, 4, 2, 1, 1, 3, 3, 4]),
    make(33, 10, [5, 2, 6, 2, 1, 5, 4, 1, 5, 6]),
  ],
  solve(content, figure) {
    return answer(solvePrinted(content, figure).choices);
  },
  methodEvidence(content, figure) {
    const { first, last, trials, choices } = solvePrinted(content, figure);
    return [
      [bounds(first, last)],
      trials.map((row) => frequencies(row.counts)),
      choices.map(
        (row) =>
          `$${row.start}$쪽에서 시작하면 도수는 ${frequencies(row.counts)}`,
      ),
    ];
  },
};
