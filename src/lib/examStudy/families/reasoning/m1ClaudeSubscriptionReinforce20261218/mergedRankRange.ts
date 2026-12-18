import type { ReasoningCase } from "../types";
import {
  figured,
  mark,
  prompt,
  proof,
  requireCondition,
  response,
  sameFigure,
  tex,
} from "./shared";

// 중1 도수분포다각형 · 심화중. Two polygons are read class by class from
// the longest time. The rank within one class only fixes a range once
// the other class's students in the same interval can sit on either side.
const question = prompt(
  tex`그림은 어느 중학교 햇살반과 별빛반 학생들의 하루 운동 시간을 조사하여 나타낸 두 도수분포다각형이다. 두 반 학생들의 운동 시간은 모두 서로 다르다. 햇살반에서 운동 시간이 긴 쪽부터 $@$번째인 민서는 두 반 학생 전체에서 운동 시간이 긴 쪽부터 몇 번째일 수 있는지, 가능한 가장 앞의 순서와 가장 뒤의 순서를 구하시오. 단, 민서가 속한 계급을 정한 과정과 가장 앞과 가장 뒤가 되는 경우가 실제로 가능한 이유를 포함하여 답의 근거를 쓰시오.`,
);

const WIDTH = 10;

function chart(first: readonly number[], second: readonly number[]) {
  return {
    version: "elem-1",
    kind: "freqPolygon",
    classes: Array.from(
      { length: first.length + 1 },
      (_, i) => WIDTH * (i + 1),
    ),
    values: first.slice(),
    label: "햇살반",
    series2: { values: second.slice(), label: "별빛반" },
    xLabel: "(분)",
    yLabel: "(명)",
    yMax: 12,
    yStep: 2,
  };
}

function readChart(figure: Record<string, unknown>) {
  const values = figure.values;
  const series2 = figure.series2 as { values?: unknown } | undefined;
  requireCondition(Array.isArray(values) && Array.isArray(series2?.values));
  const first = (values as unknown[]).map(Number);
  const second = (series2!.values as unknown[]).map(Number);
  requireCondition(
    first.length === 5 &&
      second.length === 5 &&
      [...first, ...second].every(
        (v) => Number.isInteger(v) && v >= 1 && v <= 12,
      ),
  );
  sameFigure(figure, chart(first, second));
  return { first, second };
}

const interval = (i: number) =>
  tex`$${WIDTH * (i + 1)}$분 이상 $${WIDTH * (i + 2)}$분 미만`;

function locate(
  first: readonly number[],
  second: readonly number[],
  rank: number,
) {
  // Walk from the longest class downwards.
  let above1 = 0;
  let above2 = 0;
  for (let i = first.length - 1; i >= 0; i--) {
    if (rank <= above1 + first[i])
      return { i, j: rank - above1, above1, above2 };
    above1 += first[i];
    above2 += second[i];
  }
  throw Error("주어진 조건으로 풀이를 확인할 수 없습니다.");
}

function explain(
  first: readonly number[],
  second: readonly number[],
  rank: number,
) {
  const { i, j, above1, above2 } = locate(first, second, rank);
  const total1 = first.reduce((s, v) => s + v, 0);
  requireCondition(rank <= total1 && second[i] >= 2);
  const above = above1 + above2;
  const best = above + j;
  const worst = best + second[i];
  const answer = tex`가장 앞 $${best}$번째, 가장 뒤 $${worst}$번째`;
  const higher = Array.from(
    { length: first.length - 1 - i },
    (_, t) => first.length - 1 - t,
  );
  const walk1 = [4, 3, 2, 1, 0]
    .slice(0, first.length - i)
    .map((t) => tex`${interval(t)}이 $${first[t]}$명`)
    .join(", ");
  const sum1 = higher.length
    ? tex`민서보다 긴 계급의 햇살반 학생은 $${higher.map((t) => first[t]).join("+")}=${above1}$명이고, 여기에 ${interval(i)}의 $${first[i]}$명을 더하면 $${above1 + first[i]}$명이 된다. $${above1}<${rank}\le${above1 + first[i]}$이므로`
    : tex`가장 긴 계급의 햇살반 학생이 $${first[i]}$명이고 $${rank}\le${first[i]}$이므로`;
  const aboveText = higher.length
    ? tex`별빛반에서 민서가 속한 계급보다 긴 계급의 학생은 $${higher.map((t) => second[t]).join("+")}=${above2}$명이다. 따라서 그보다 긴 계급의 학생은 두 반을 합해 $${above1}+${above2}=${above}$명이고, 이들은 모두 민서보다 운동 시간이 길다.`
    : tex`민서가 속한 계급이 가장 긴 계급이므로 민서보다 긴 계급의 학생은 두 반 모두 없다.`;
  const bestText = above
    ? tex`$${above}+${j}=${best}$번째`
    : tex`$${best}$번째`;
  return {
    branch:
      i === 4
        ? "가장 긴 계급에 속함"
        : j === first[i]
          ? "계급의 마지막 학생"
          : "중간 계급의 가운데 학생",
    ...response(
      answer,
      tex`도수분포다각형에서 각 계급의 가운데에 찍힌 점의 높이가 그 계급의 도수이다. 운동 시간이 긴 쪽부터 세므로 가장 오른쪽 계급부터 차례로 읽는다.`,
      mark(
        tex`햇살반의 도수를 긴 계급부터 읽으면 ${walk1}이다. ${sum1} 민서는 ${interval(i)}인 계급에 속하고, 그 계급의 햇살반 학생 가운데 긴 쪽부터 ${above1 ? tex`$${rank}-${above1}=${j}$` : tex`$${j}$`}번째이다.`,
        tex`민서가 속한 계급은 바르게 찾았으나 그 계급 안에서 몇 번째인지 잘못 구했다.`,
        tex`햇살반의 도수를 긴 쪽부터 누적한 표를 만들어 $${rank}$번째가 들어가는 칸을 찾아도 된다.`,
        tex`도수를 짧은 계급부터 더해 민서의 계급을 반대쪽에서 정한다.`,
      ),
      mark(
        tex`${aboveText} 같은 계급 안의 학생끼리는 그래프만으로 순서를 알 수 없고, 민서보다 긴 계급의 학생과 짧은 계급의 학생은 모두 순서가 정해진다.`,
        tex`햇살반의 위 계급은 셌으나 별빛반의 위 계급 학생을 빠뜨렸다.`,
        tex`두 반의 도수를 계급마다 더한 표를 만들어 민서의 계급보다 긴 계급의 합을 구해도 된다.`,
        tex`별빛반의 순서는 햇살반과 상관없다고 보아 $${rank}$번째를 그대로 답한다.`,
      ),
      mark(
        tex`같은 계급의 햇살반 학생 가운데 민서보다 긴 학생은 $${j - 1}$명으로 정해져 있다. 같은 계급의 별빛반 학생 $${second[i]}$명이 모두 민서보다 짧으면 민서는 ${bestText}이고, 모두 민서보다 길면 $${best}+${second[i]}=${worst}$번째이다. 운동 시간이 모두 다르다는 조건 아래에서도 그 계급 안의 시간을 이렇게 정할 수 있으므로 두 경우 모두 실제로 가능하며, 그 사이의 순서도 별빛반 학생 일부만 민서보다 길게 두면 나온다.`,
        tex`가장 앞의 순서와 가장 뒤의 순서 중 하나만 바르게 구했다.`,
        tex`같은 계급의 별빛반 학생이 민서보다 긴 사람 수를 $0$명부터 $${second[i]}$명까지 바꾸어 가며 순서를 나열해도 된다.`,
        tex`같은 계급의 별빛반 학생도 햇살반과 같은 자리에 있다고 보아 순서를 하나로 정한다.`,
      ),
      tex`따라서 민서는 두 반 전체에서 가장 앞으로는 $${best}$번째, 가장 뒤로는 $${worst}$번째일 수 있다.`,
    ),
  };
}

const editions: readonly (readonly [number[], number[], number])[] = [
  [[2, 5, 8, 6, 3], [1, 4, 6, 7, 5], 7],
  [[3, 6, 7, 4, 2], [2, 3, 8, 6, 5], 10],
  [[4, 7, 6, 5, 3], [2, 5, 9, 6, 4], 2],
  [[2, 6, 8, 5, 4], [3, 7, 5, 6, 3], 9],
];

const cases: ReasoningCase[] = editions.map(([first, second, rank]) => ({
  parameters: { first, second, rank },
  content: question.print([rank]),
  figureSpec: chart(first, second),
  ...explain(first, second, rank),
}));

export const mergedRankRange = figured({
  id: "reasoning-m1-csr1218-two-polygon-merged-rank-range",
  grade: "중1",
  section: "도수분포다각형",
  difficulty: "심화중",
  directSelectionOnly: true,
  prerequisites: ["m1-08-03-c1", "m1-08-03-c3", "m1-08-03-c6"],
  title: "두 도수분포다각형을 함께 읽어 합친 순서의 범위 구하기",
  insight:
    "한 반의 도수를 긴 계급부터 누적해 학생이 속한 계급을 정하고, 두 반의 위 계급 학생은 모두 앞에 오지만 같은 계급의 다른 반 학생은 앞뒤를 알 수 없음을 이용해 순서의 범위를 양 끝까지 구해야 한다.",
  cases,
  inspect(content, figure) {
    const [rank] = question.parse(content);
    const { first, second } = readChart(figure);
    // Independent check: place every student at an unknown time inside its
    // class and count, for each possible order of the shared class, the rank.
    const total1 = first.reduce((s, v) => s + v, 0);
    requireCondition(rank >= 1 && rank <= total1);
    const people: { cls: number; team: 1 | 2 }[] = [];
    for (let c = 4; c >= 0; c--) {
      for (let k = 0; k < first[c]; k++) people.push({ cls: c, team: 1 });
      for (let k = 0; k < second[c]; k++) people.push({ cls: c, team: 2 });
    }
    const ones = people.filter((p) => p.team === 1);
    const me = ones[rank - 1];
    const sameBefore = ones
      .slice(0, rank - 1)
      .filter((p) => p.cls === me.cls).length;
    const higher = people.filter((p) => p.cls > me.cls).length;
    const others = second[me.cls];
    const ranks = Array.from(
      { length: others + 1 },
      (_, x) => higher + sameBefore + 1 + x,
    );
    const best = Math.min(...ranks);
    const worst = Math.max(...ranks);
    requireCondition(worst > best);
    return proof(
      tex`가장 앞 $${best}$번째, 가장 뒤 $${worst}$번째`,
      [tex`${sameBefore + 1}$번째이다`],
      [higher ? tex`=${higher}$명` : tex`두 반 모두 없다`],
      [tex`${best}$번째이고`, tex`=${worst}$번째`],
    );
  },
});
