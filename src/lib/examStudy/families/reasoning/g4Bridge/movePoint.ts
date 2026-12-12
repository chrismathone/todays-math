import { check, mark, read } from "../g4Medium/common";
import { range } from "../g4Depth/shared";
import type { ReasoningCase, ReasoningFamily } from "../types";

type Plan = readonly [
  unit: number,
  monday: number,
  moves: readonly [number, number, number, number],
];

// Signed numbers are the four printed moves, in grid spaces. The peak is
// inside the week, so choosing which of its two ends to move really matters.
const plans: readonly Plan[] = [
  [3, 39, [-2, 4, 6, 3]],
  [2, 22, [2, -7, -1, 0]],
  [4, 48, [-2, -6, 3, 0]],
  [5, 45, [-3, 1, 5, -1]],
  [3, 30, [2, 0, -5, -2]],
  [5, 60, [1, -2, 5, 3]],
  [2, 18, [1, 6, 2, 0]],
  [4, 56, [0, -2, -7, 5]],
  [3, 42, [-1, -6, -5, 0]],
  [4, 40, [-1, -2, 5, -2]],
  [5, 55, [2, -1, 7, -4]],
  [2, 26, [-1, 1, -6, 5]],
];

const days = ["월요일", "화요일", "수요일", "목요일", "금요일"];

function movePoint([unit, monday, moves]: Plan): ReasoningCase {
  const heights = [monday / unit];
  for (const change of moves) heights.push(heights.at(-1)! + change);
  const jumps = moves.map(Math.abs);
  const peak = Math.max(...jumps);
  const first = jumps.indexOf(peak);
  check((first === 1 || first === 2) && jumps.lastIndexOf(peak) === first);
  const ends = [first, first + 1].map((day) => {
    const fixed = jumps.filter((_, i) => i !== day && i !== day - 1);
    const left = heights[day - 1],
      right = heights[day + 1];
    const lo = Math.min(left, right),
      hi = Math.max(left, right);
    const half = Math.ceil((hi - lo) / 2);
    const limit = Math.max(half, ...fixed);
    return { day, fixed, lo, hi, half, limit };
  });
  const best = Math.min(...ends.map((p) => p.limit));
  check(best < peak && ends.every((p) => p.half > 0 && p.hi >= best));
  const options = ends.filter((p) => p.limit === best);
  const records: string[] = [];
  const solutions: string[] = [];
  for (const { day, hi, lo } of options) {
    const low = hi - best,
      high = lo + best;
    records.push(
      `${days[day]} 점은 높은 쪽인 $${hi}$칸에서 $${best}$칸 넘게 내려갈 수 없고 낮은 쪽인 $${lo}$칸에서 $${best}$칸 넘게 올라갈 수 없다. ${low === high ? `$${hi}-${best}=${low}$이고 $${lo}+${best}=${high}$이므로 $${low}$칸인 눈금만 가능하다.` : `따라서 $${hi}-${best}=${low}$칸부터 $${lo}+${best}=${high}$칸까지의 눈금만 가능하다.`}`,
    );
    for (const h of range(low, high)) {
      const row = heights.slice();
      row[day] = h;
      const gaps = moves.map((_, i) => Math.abs(row[i + 1] - row[i]));
      check(Math.max(...gaps) === best && heights[day] !== h);
      const calc = (v: number) =>
        `$${Math.max(h, v)}-${Math.min(h, v)}=${Math.abs(h - v)}$칸`;
      records.push(
        `${days[day]}을 $${h}$칸으로 옮기면 새 인원은 $${h}\\times${unit}=${h * unit}$명이다. 전날과의 차는 ${calc(row[day - 1])}, 다음 날과의 차는 ${calc(row[day + 1])}이다. 월요일부터 네 차는 차례로 ${gaps.map((g) => `$${g}$칸`).join(", ")}이다.`,
      );
      solutions.push(`${days[day]} $${h * unit}$명`);
    }
  }
  check(solutions.length >= 2);
  const answer = `가장 큰 차는 $${best * unit}$명이고, 가능한 변경은 ${solutions.join(", ")}`;
  const describe = moves.map((x) =>
    x === 0 ? "그대로" : `$${Math.abs(x)}$칸 ${x > 0 ? "위로" : "아래로"}`,
  );
  const edge = `${days[first]}과 ${days[first + 1]}`;
  const chosen = options[0];
  const wrong = chosen.lo + best + 1;
  return {
    parameters: { unit, monday, moves },
    branch:
      options.length === 2
        ? "양쪽 끝 모두 가능"
        : chosen.day === first
          ? "앞날만 변경"
          : "뒷날만 변경",
    content: `월요일부터 금요일까지 체험관의 하루 모집 인원을 꺾은선그래프로 그렸다. 세로 눈금은 $0$명부터 한 칸에 $${unit}$명이다. 월요일은 $${monday}$명이고, 선은 ${describe.join(", ")} 순서로 이어진다.\n\n하루의 점만 같은 날의 다른 눈금선으로 옮긴다. 이웃한 두 날의 인원 차 중 가장 큰 차를 될 수 있는 대로 작게 하려고 한다. 그때 가장 큰 차는 몇 명인지 구하시오. 바꿀 수 있는 날과 새 인원을 짝지어 모두 쓰고 그 이유를 설명하시오.`,
    answer,
    steps: [
      `어느 날이나 한 칸에 $${unit}$명씩이므로 칸 수의 차가 작을수록 인원 차도 작다. 월요일 점의 높이는 $${monday}\\div${unit}=${heights[0]}$칸이다.`,
      moves
        .map(
          (x, i) =>
            `${days[i + 1]}은 $${heights[i]}${x < 0 ? "-" : "+"}${Math.abs(x)}=${heights[i + 1]}$칸이다.`,
        )
        .join(" "),
      `오르내린 방향에 관계없이 이웃한 날의 차는 차례로 ${jumps.map((v) => `$${v}$칸`).join(", ")}이다. 가장 큰 $${peak}$칸의 차를 줄이려면 ${edge} 중 하루를 바꾸어야 한다. 다른 날을 바꾸면 이 차가 그대로 남는다.`,
      "한 점을 옮겨도 그 전날과 다음 날의 높이는 그대로이다. 이 두 높이 사이를 두 번에 걸쳐 이어야 하므로 두 번의 변화가 모두 작을 수 있는지 살피면 된다.",
      ...ends.map(
        ({ day, fixed, hi, lo, half, limit }) =>
          `${days[day]}을 바꾸는 경우 앞뒤 두 점의 높이 차는 $${hi}-${lo}=${hi - lo}$칸이다. 두 번 모두 $${half - 1}$칸을 넘지 않으면 합쳐도 $${half - 1}\\times2=${2 * (half - 1)}$칸으로 모자란다. 따라서 한 번은 적어도 $${half}$칸 변한다. 나머지 두 차는 $${fixed[0]}$칸과 $${fixed[1]}$칸 그대로이므로 네 차 중 가장 큰 차는 적어도 $${limit}$칸이다.`,
      ),
      `두 경우에 필요한 칸 수가 각각 $${ends[0].limit}$칸과 $${ends[1].limit}$칸이므로 $${best}$칸보다 작게는 만들 수 없다. $${best}$칸으로 만들 수 있는지 ${options.map((p) => days[p.day]).join("과 ")}의 눈금을 확인한다.`,
      ...records,
      `어느 짝이든 네 차 중 가장 큰 차가 실제로 $${best}$칸이므로 $${best}\\times${unit}=${best * unit}$명이다. 처음의 $${peak}\\times${unit}=${peak * unit}$명보다 작아 다른 날을 바꾸는 방법은 모두 제외된다.`,
      `따라서 ${answer}이다.`,
    ],
    methods: [
      mark(
        `월요일의 $${heights[0]}$칸에서 시작해 점의 높이를 칸 수로 복원하고 $${peak}$칸의 차를 바꿀 수 있는 ${edge}을 찾는다.`,
        `월요일 $${heights[0]}$칸에서 출발하여 다섯 높이를 읽었으나 바꿀 날을 좁히지 못한다.`,
        `인원을 $${monday}$명에서 시작해 ${heights
          .slice(1)
          .map((h) => `$${h * unit}$명`)
          .join(
            ", ",
          )}으로 적고 $${peak * unit}$명 차이가 나는 두 날을 표시한다.`,
        `$${peak}$칸의 차를 만드는 날 중 나중 날인 ${days[first + 1]}만 바꿀 수 있다고 본다.`,
      ),
      mark(
        `각 점의 앞뒤 높이 차와 바뀌지 않는 두 차를 모두 따져 $${best}$칸보다 줄일 수 없음을 밝힌다.`,
        `${days[first]}을 움직일 때 양옆 두 높이의 차 $${ends[0].hi - ends[0].lo}$칸만 고려한다.`,
        `두 날 각각에 대해 양옆 점에서 $${best - 1}$칸 안의 눈금을 표시하고, 겹치는 눈금이 없거나 나머지 두 차 중 더 큰 차가 있음을 보인다.`,
        `${days[chosen.day]}을 바꿨을 때 앞뒤 중 한쪽의 차만 작으면 된다고 판단한다.`,
      ),
      mark(
        `$${best}$칸까지 허용되는 눈금을 빠짐없이 찾고 ${solutions.length}가지 각각에서 네 차와 새 인원을 확인한다.`,
        `${solutions[0]}일 때 $${best}$칸이 가능함을 보이지만 다른 눈금까지 밝히지 못한다.`,
        `${edge}의 인원을 각각 $${unit}$명씩 바꾸어 양옆과의 차가 모두 $${best * unit}$명을 넘지 않는 경우를 전부 표시한다.`,
        `${days[chosen.day]}에 $${wrong}$칸을 허용하여 $${chosen.lo}$칸인 날과의 차가 $${best + 1}$칸으로 커진다.`,
      ),
    ],
  };
}

export const movePointFamily: ReasoningFamily = {
  id: "reasoning-g4-bridge-move-point",
  grade: "초4",
  section: "2-5-2 꺾은선그래프 내용 알아보기",
  title: "하루의 점만 옮겨 가장 큰 인원 차 줄이기",
  difficulty: "심화상",
  insight:
    "가장 큰 변화를 만드는 두 끝을 각각 움직여 보아야 한다. 앞뒤 이틀의 차와 움직이지 않는 두 차가 정하는 한계를 함께 따지고 모든 최선의 눈금을 찾아야 한다.",
  cases: plans.map(movePoint),
  solve(content, figure) {
    const [grid, initial, trace] = read(
      content,
      /^월요일부터 금요일까지 체험관의 하루 모집 인원을 꺾은선그래프로 그렸다\. 세로 눈금은 \$0\$명부터 한 칸에 \$([1-9])\$명이다\. 월요일은 \$([1-9]\d?)\$명이고, 선은 ((?:(?:\$[1-9]\$칸 (?:위로|아래로)|그대로), ){3}(?:\$[1-9]\$칸 (?:위로|아래로)|그대로)) 순서로 이어진다\.\n\n하루의 점만 같은 날의 다른 눈금선으로 옮긴다\. 이웃한 두 날의 인원 차 중 가장 큰 차를 될 수 있는 대로 작게 하려고 한다\. 그때 가장 큰 차는 몇 명인지 구하시오\. 바꿀 수 있는 날과 새 인원을 짝지어 모두 쓰고 그 이유를 설명하시오\.$/,
      figure,
    );
    const people = [+initial];
    check(+initial % +grid === 0);
    for (const part of trace.split(", ")) {
      let value = people.at(-1)!;
      if (part !== "그대로")
        value += (part.endsWith("위로") ? 1 : -1) * Number(part[1]) * +grid;
      check(value >= 0);
      people.push(value);
    }
    // Try every day, including both outer days. One grid step above the
    // original maximum is legal everywhere. Going higher strictly increases
    // every affected difference, so also cover any tie set by a fixed pair.
    const ceiling = Math.max(...people);
    let least = Infinity;
    const found: string[] = [];
    for (let i = 0; i < 5; i++) {
      for (let v = 0; v <= 2 * ceiling + +grid; v += +grid) {
        if (v === people[i]) continue;
        const next = people.slice();
        next[i] = v;
        const score = Math.max(
          ...next.slice(1).map((b, j) => Math.abs(b - next[j])),
        );
        if (score < least) {
          least = score;
          found.length = 0;
        }
        if (score === least) found.push(`${days[i]} $${v}$명`);
      }
    }
    check(found.length > 0);
    return `가장 큰 차는 $${least}$명이고, 가능한 변경은 ${found.join(", ")}`;
  },
};
