import type { ReasoningCase } from "../types";
import {
  check,
  family,
  lines,
  mark,
  numbers,
  range,
  read,
  values,
} from "./common";

// Heights of the four surviving points in cells. Only two of the three
// direction counts survive. They do not locate Wednesday on their own.
const records = [
  [2, [5, 1, 8, 2], "오름과 내림", 2, 2, "월 초과"],
  [3, [7, 8, 2, 5], "오름과 내림", 2, 2, "금 미만"],
  [4, [3, 1, 6, 5], "오름과 내림", 2, 2, "둘 제외"],
  [5, [6, 9, 3, 1], "오름과 내림", 1, 3, "두 날 사이"],
  [3, [5, 2, 8, 3], "내림과 수평", 2, 1, "월 초과"],
  [5, [4, 7, 2, 5], "내림과 수평", 1, 1, "금 미만"],
  [4, [5, 2, 7, 7], "내림과 수평", 1, 2, "둘 제외"],
  [3, [7, 8, 6, 2], "내림과 수평", 2, 1, "두 날 사이"],
  [4, [5, 7, 8, 6], "오름과 수평", 2, 0, "월 초과"],
  [4, [9, 3, 2, 5], "오름과 수평", 2, 0, "금 미만"],
  [3, [7, 2, 6, 8], "오름과 수평", 2, 0, "둘 제외"],
  [3, [6, 4, 3, 1], "오름과 수평", 1, 0, "두 날 사이"],
] as const;
const intro =
  "월요일부터 금요일까지 아침마다 도서실에 온 학생 수를 꺾은선그래프로 나타냈다. 왼쪽부터 하루에 한 점씩 찍고 이웃한 점을 이었다";
const ask =
  "수요일에 온 학생 수로 가능한 값을 모두 구하고 다른 값은 될 수 없는 이유를 설명하시오";
const clues = {
  "월 초과": "수요일에는 월요일보다 많이 왔다",
  "금 미만": "수요일에는 금요일보다 적게 왔다",
  "둘 제외": "수요일의 학생 수는 월요일과도 금요일과도 다르다",
  "두 날 사이":
    "수요일의 학생 수는 월요일과 금요일 중 적게 온 날보다 많고 많이 온 날보다 적다",
};
const directions = ["올라가는", "내려가는", "수평인"];
const count = (ns: number[]) =>
  ns.map((n, i) => `${directions[i]} 선분 ${n}개`).join(", ");

function make([
  unit,
  heights,
  kind,
  first,
  second,
  filter,
]: (typeof records)[number]): ReasoningCase {
  const [mon, tue, thu, fri] = heights;
  const other = 4 - first - second;
  const [up, down, flat] =
    kind === "오름과 내림"
      ? [first, second, other]
      : kind === "내림과 수평"
        ? [other, first, second]
        : [first, other, second];
  const side = [Math.sign(tue - mon), Math.sign(fri - thu)];
  const missing = [up, down, flat].map(
    (n, i) => n - side.filter((d) => d === [1, -1, 0][i]).length,
  );
  const [low, high] = [Math.min(tue, thu), Math.max(tue, thu)];
  const turn = missing[0] === 1 && missing[1] === 1;
  const level = missing[2] === 1;
  const trials = turn
    ? [...range(1, low - 1), ...range(high + 1, 9)]
    : level
      ? [low, high]
      : range(low + 1, high - 1);
  const reason = turn
    ? `한 번 올라가고 한 번 내려간다. 수요일 점이 두 점보다 모두 높거나 모두 낮아야 하므로 ${low}칸보다 낮거나 ${high}칸보다 높다.`
    : level
      ? `한 선분이 수평이려면 수요일 점이 화요일 점 또는 목요일 점과 같은 높이여야 한다. 나머지 선분은 ${tue < thu ? "올라간다" : "내려간다"}.`
      : `두 선분이 모두 ${tue < thu ? "올라가므로" : "내려가므로"} 수요일 점은 ${low}칸과 ${high}칸 사이에 있어야 한다. 끝과 같으면 수평인 선분이 생긴다.`;
  const keep = trials.filter((h) =>
    filter === "월 초과"
      ? h > mon
      : filter === "금 미만"
        ? h < fri
        : filter === "둘 제외"
          ? h !== mon && h !== fri
          : h > Math.min(mon, fri) && h < Math.max(mon, fri),
  );
  const excluded = trials.filter((h) => !keep.includes(h));
  check(keep.length && excluded.length);
  const answer = keep.map((x) => `$${x * unit}$명`).join(", ");
  const line = (a: number, b: number) =>
    `$${a}${a === b ? "=" : a < b ? "<" : ">"}${b}$이므로 ${a === b ? "수평이다" : a < b ? "올라간다" : "내려간다"}`;
  const given = `${kind.startsWith("오름") ? directions[0] : directions[1]} 선분은 $${first}$개이고 ${kind.endsWith("내림") ? directions[1] : directions[2]} 선분은 $${second}$개이다`;
  return {
    parameters: { unit, heights, kind, first, second, filter },
    branch: turn ? "양쪽 바깥" : level ? "한쪽과 같은 높이" : "두 점 사이",
    content: `${intro}. 세로 한 칸은 $${unit}$명이고 모든 점은 $0$에서 위로 한 칸부터 아홉 칸까지의 가로 눈금선 위에 있다. 수요일 점과 그 양옆의 두 선분이 지워졌다. 남은 월, 화, 목, 금요일 점의 높이는 차례로 ${numbers(heights)}칸이다. 원래 그래프에서 오른쪽으로 ${given}. ${clues[filter]}. ${ask}.`,
    answer,
    steps: [
      `다섯 점 사이에 선분은 $5-1=4$개이다. 알려 주지 않은 방향의 선분은 $4-${first}-${second}=${other}$개이다.`,
      `따라서 전체는 ${count([up, down, flat])}이다.`,
      `월요일에서 화요일로 갈 때는 ${line(mon, tue)}. 목요일에서 금요일로 갈 때는 ${line(thu, fri)}.`,
      `이 두 선분을 빼면 화요일부터 목요일까지 남은 것은 ${count(missing)}이다.`,
      reason,
      `한 칸부터 아홉 칸까지에서 위 조건을 만족하는 높이는 ${numbers(trials)}칸뿐이다.`,
      `월요일은 ${mon}칸, 금요일은 ${fri}칸이다. ‘${clues[filter]}’라는 조건에 맞지 않는 ${numbers(excluded)}칸을 지우면 ${numbers(keep)}칸만 남는다.`,
      ...keep.map(
        (h) =>
          `수요일이 ${h}칸이면 화요일부터 $${tue}${tue < h ? "<" : tue === h ? "=" : ">"}${h}${h < thu ? "<" : h === thu ? "=" : ">"}${thu}$로 두 선분의 방향이 맞고, 학생 수는 $${h}\\times${unit}=${h * unit}$명이다.`,
      ),
      `따라서 수요일에 온 학생 수는 ${answer}${keep.length > 1 ? " 중 하나" : ""}이다.`,
    ],
    methods: [
      mark(
        `전체에서 양 끝의 두 선분을 빼서 남은 선분이 ${count(missing)}임을 구했다.`,
        `네 선분 중 알려지지 않은 방향이 ${other}개임을 구했다.`,
        `${mon}칸에서 ${tue}칸, ${thu}칸에서 ${fri}칸으로 가는 화살표를 표시하고 남은 방향을 맞춰 보았다.`,
        `점이 다섯 개라서 선분도 5개로 세었다.`,
      ),
      mark(
        `화요일 ${tue}칸과 목요일 ${thu}칸을 기준으로 가능한 높이 ${numbers(trials)}칸을 빠짐없이 구했다.`,
        `수요일이 ${keep[0]}칸이면 양옆의 두 방향이 맞음을 확인했다.`,
        `한 칸부터 9칸까지 점을 하나씩 찍어 이은 뒤 각 방향의 선분 수를 모두 세었다.`,
        `수요일이 ${tue}칸일 때 화요일부터의 수평인 선분을 내려가는 선분으로 세었다.`,
      ),
      mark(
        `${numbers(excluded)}칸을 제외한 뒤 남은 높이마다 한 칸에 ${unit}명씩 적용했다.`,
        `첫 후보 ${trials[0]}칸이 ‘${clues[filter]}’에 맞는지 확인했다.`,
        `먼저 월요일 ${mon * unit}명과 금요일 ${fri * unit}명을 이용해 인원 후보를 고르고 나서 높이를 비교했다.`,
        `방향만 맞는 ${excluded[0] * unit}명까지 넣었다.`,
      ),
    ],
  };
}

export const missingPoint = family({
  id: "reasoning-g4-data-missing-point",
  section: lines,
  difficulty: "심화중",
  title: "수요일 점이 놓일 수 있는 높이",
  insight:
    "남아 있는 선분의 방향을 제외하고 두 선분이 모두 맞는 높이를 찾은 뒤 다른 날의 기록과 비교한다.",
  cases: records.map(make),
  solve(content, figure) {
    const [, , [scale], , [row], [one, n, two, m], [clue]] = read(
      content,
      figure,
      ...intro.split(". "),
      /세로 한 칸은 \$([1-9])\$명이고 모든 점은 \$0\$에서 위로 한 칸부터 아홉 칸까지의 가로 눈금선 위에 있다/,
      "수요일 점과 그 양옆의 두 선분이 지워졌다",
      /남은 월, 화, 목, 금요일 점의 높이는 차례로 ((?:\$[1-9]\$, ){3}\$[1-9]\$)칸이다/,
      /원래 그래프에서 오른쪽으로 (올라가는|내려가는) 선분은 \$([0-4])\$개이고 (내려가는|수평인) 선분은 \$([0-4])\$개이다/,
      /(수요일에는 월요일보다 많이 왔다|수요일에는 금요일보다 적게 왔다|수요일의 학생 수는 월요일과도 금요일과도 다르다|수요일의 학생 수는 월요일과 금요일 중 적게 온 날보다 많고 많이 온 날보다 적다)/,
      ask,
    );
    check(one !== two && +n + +m <= 4);
    const [a, b, d, e] = values(row).map((x) => x * +scale);
    const answers: string[] = [];
    // Reconstruct the full line in people, including any level segments.
    for (let c = +scale; c <= 9 * +scale; c += +scale) {
      const series = [a, b, c, d, e];
      const path = series
        .slice(1)
        .map((v, i) =>
          v > series[i] ? "올라가는" : v < series[i] ? "내려가는" : "수평인",
        );
      if (
        path.filter((s) => s === one).length !== +n ||
        path.filter((s) => s === two).length !== +m
      )
        continue;
      if (
        clue === clues["월 초과"]
          ? c > a
          : clue === clues["금 미만"]
            ? c < e
            : clue === clues["둘 제외"]
              ? c !== a && c !== e
              : (a < c && c < e) || (e < c && c < a)
      )
        answers.push(`$${c}$명`);
    }
    check(answers.length);
    return answers.join(", ");
  },
});
