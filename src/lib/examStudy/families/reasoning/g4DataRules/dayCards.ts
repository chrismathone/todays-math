import type { ReasoningCase } from "../types";
import { check, family, lines, mark, numbers, read, values } from "./common";

const records = [
  [9, 13, [2, 14, 16], "오름", 2, "같은 방향"],
  [23, 21, [4, 6, 25], "오름", 2, "첫 변화"],
  [13, 5, [2, 10, 17], "오름", 2, "중간 변화"],
  [20, 7, [9, 10, 11], "오름", 1, "더 높은 끝"],
  [18, 2, [9, 20, 22], "봉우리", 1, "반대 방향"],
  [7, 11, [8, 14, 21], "봉우리", 1, "첫 변화"],
  [13, 6, [11, 16, 22], "봉우리", 1, "중간 변화"],
  [19, 7, [8, 11, 16], "봉우리", 1, "더 높은 끝"],
  [3, 18, [11, 19, 21], "골짜기", 1, "반대 방향"],
  [25, 23, [4, 12, 15], "골짜기", 1, "첫 변화"],
  [2, 22, [6, 14, 24], "골짜기", 1, "중간 변화"],
  [23, 3, [4, 9, 25], "골짜기", 1, "더 높은 끝"],
] as const;
const intro =
  "월요일부터 금요일까지 날마다 낮에 놀이터에 있던 아이 수를 꺾은선그래프로 나타냈다. 왼쪽부터 날짜순으로 점을 찍고 이웃한 점을 이었다";
const ask =
  "화, 수, 목요일의 아이 수를 날짜순으로 쓴 것을 모두 구하고 빠짐없는 이유를 설명하시오";
const signals = {
  오름: "올라가는 선분",
  봉우리: "올라갔다가 바로 내려가는 곳",
  골짜기: "내려갔다가 바로 올라가는 곳",
};
const clues = {
  "같은 방향": "첫 선분과 마지막 선분은 둘 다 올라가거나 둘 다 내려간다",
  "반대 방향": "첫 선분과 마지막 선분 중 하나는 올라가고 다른 하나는 내려간다",
  "첫 변화": "월요일과 화요일의 인원 차가 목요일과 금요일의 인원 차보다 크다",
  "중간 변화": "화요일과 수요일의 인원 차가 수요일과 목요일의 인원 차보다 작다",
  "더 높은 끝": "화요일 점이 목요일 점보다 높다",
};
const triple = (b: number, c: number, d: number) =>
  `$${b}$명, $${c}$명, $${d}$명`;

function make([
  mon,
  fri,
  cards,
  kind,
  n,
  clue,
]: (typeof records)[number]): ReasoningCase {
  const [x, y, z] = cards;
  const symbol =
    kind === "오름"
      ? "\\nearrow"
      : kind === "봉우리"
        ? "\\nearrow\\,\\searrow"
        : "\\searrow\\,\\nearrow";
  const rows = [
    [x, y, z],
    [x, z, y],
    [y, x, z],
    [y, z, x],
    [z, x, y],
    [z, y, x],
  ].map(([b, c, d]) => {
    const points = [mon, b, c, d, fri];
    const up = points.slice(1).map((v, i) => points[i] < v);
    const arrows = `$${up.map((u) => (u ? "\\nearrow" : "\\searrow")).join("\\,")}$`;
    const count =
      kind === "오름"
        ? up.filter(Boolean).length
        : up
            .slice(0, 3)
            .filter((r, i) => r === (kind === "봉우리") && r !== up[i + 1])
            .length;
    const mid = clue === "중간 변화";
    const [p1, p2, q1, q2] = mid ? [b, c, c, d] : [mon, b, d, fri];
    const p = Math.abs(p1 - p2),
      q = Math.abs(q1 - q2);
    const same = up[0] === up[3];
    const matches =
      clue === "같은 방향"
        ? same
        : clue === "반대 방향"
          ? !same
          : clue === "더 높은 끝"
            ? b > d
            : mid
              ? p < q
              : p > q;
    const reason =
      clue === "같은 방향" || clue === "반대 방향"
        ? `처음과 끝의 방향이 ${same ? "같다" : "다르다"}`
        : clue === "더 높은 끝"
          ? `화요일 ${b}명은 목요일 ${d}명보다 ${b > d ? "많다" : "적다"}`
          : `두 인원 차는 차례로 $${Math.max(p1, p2)}-${Math.min(p1, p2)}=${p}$명과 $${Math.max(q1, q2)}-${Math.min(q1, q2)}=${q}$명이다`;
    const label = triple(b, c, d);
    const verdict =
      count !== n
        ? `방향에 관한 첫 조건과 달라 제외한다`
        : `${reason}. 따라서 ${matches ? "남긴다" : "제외한다"}`;
    return {
      count,
      matches,
      label,
      arrows,
      step: `${label}이면 방향은 ${arrows}이고 $${symbol}$ 모양이 ${count}개이다. ${verdict}.`,
    };
  });
  const pass = rows.filter((r) => r.count === n);
  const kept = pass.filter((r) => r.matches);
  const miss = pass.find((r) => !r.matches);
  const wrong = rows.find((r) => r.matches && r.count !== n);
  check(kept.length === 2 && miss && wrong);
  const answer = kept.map((r) => r.label).join(" 또는 ");
  return {
    parameters: { mon, fri, cards, kind, n, clue },
    branch: kind,
    content: `${intro}. 월요일은 $${mon}$명, 금요일은 $${fri}$명이다. 화, 수, 목요일의 기록 카드에 적힌 수를 작은 것부터 쓰면 ${numbers(cards)}명이다. 오른쪽으로 읽을 때 ${signals[kind]}은 모두 $${n}$개이다. ${clues[clue]}. ${ask}.`,
    answer,
    steps: [
      `다섯 점을 날짜순으로 이으면 선분은 $5-1=4$개이다. 아이 수가 늘면 $\\nearrow$, 줄면 $\\searrow$로 적는다.`,
      `월요일의 ${mon}명부터 금요일의 ${fri}명까지 네 선분의 방향을 적고, 그 안에서 $${symbol}$ 모양이 ${n}개인 경우를 찾는다.`,
      `화요일에 올 수 있는 카드는 세 장이다. 하나를 고르면 수요일은 $3-1=2$장 중 하나이고 목요일에는 남은 한 장이 온다.`,
      `따라서 $3\\times2=6$가지 순서를 확인하면 된다. ${kind === "오름" ? "이틀 연속 늘었다면 올라가는 선분을 두 개로 센다." : "이웃한 두 화살표가 정해진 모양이 될 때마다 한 곳으로 센다."}`,
      ...rows.map((r) => r.step),
      `방향에 관한 첫 조건을 만족하는 ${pass.length}가지 중 ‘${clues[clue]}’까지 맞는 것은 ${kept.length}가지이다.`,
      `따라서 가능한 순서는 ${answer}이다.`,
    ],
    methods: [
      mark(
        `세 장을 한 번씩 쓰는 ${rows.length}가지 순서를 화요일 카드에 따라 빠짐없이 나눴다.`,
        `화요일에 ${x}명이 오는 두 순서를 모두 찾았다.`,
        `목요일에 각각 ${numbers(cards)}명이 오는 경우로 나눠 앞의 두 장을 맞바꾸어 보았다.`,
        `${x}명과 ${y}명의 순서를 바꾸어도 같은 기록이라고 보았다.`,
      ),
      mark(
        `매번 월요일 ${mon}명과 금요일 ${fri}명도 넣어 네 선분의 방향을 모두 옳게 표시했다.`,
        `${rows[0].label}인 경우에 ${rows[0].arrows}를 얻었다.`,
        `양 끝의 높이 ${mon}명, ${fri}명을 고정하고 나머지 점을 여섯 가지로 이어 보았다.`,
        `화요일부터 목요일까지만 보아 월요일 ${mon}명에서 시작하는 선분을 빠뜨렸다.`,
      ),
      mark(
        `$${symbol}$ 모양을 세어 ${n}개가 되는 ${pass.length}가지 순서만 남겼다.`,
        `${wrong.label}인 경우 그 모양이 ${wrong.count}개라서 제외했다.`,
        kind === "오름"
          ? `모든 기록이 달라서 내려가는 선분이 ${4 - n}개인 경우를 찾았다.`
          : `화, 수, 목요일 중 양옆보다 모두 ${kind === "봉우리" ? "높은" : "낮은"} 점이 ${n}개인 경우를 골랐다.`,
        `${wrong.label}일 때 다른 조건만 보고 $${symbol}$ 모양도 ${n}개라고 했다.`,
      ),
      mark(
        `남은 경우에 ‘${clues[clue]}’를 적용해 ${kept.length}가지가 모두 맞음을 보였다.`,
        `${miss.label}이 마지막 조건에 어긋남을 확인했다.`,
        `여섯 순서에서 마지막 조건을 먼저 살피고 ${kept[0].label}인 경우를 비롯하여 방향 조건까지 맞는 것을 골랐다.`,
        `방향에 관한 첫 조건만으로 ${miss.label}도 된다고 했다.`,
      ),
    ],
  };
}

export const dayCards = family({
  id: "reasoning-g4-data-day-cards",
  section: lines,
  difficulty: "심화상",
  title: "날짜가 지워진 세 장의 기록 카드",
  insight:
    "세 기록을 배치할 때 양 끝의 선분까지 살피고, 그래프 전체의 모양과 특정한 날의 높이나 변화에 관한 조건을 함께 확인한다.",
  cases: records.map(make),
  solve(content, figure) {
    const [, , [m, f], [list], [shape, number], [rule]] = read(
      content,
      figure,
      ...intro.split(". "),
      /월요일은 \$([1-9]\d?)\$명, 금요일은 \$([1-9]\d?)\$명이다/,
      /화, 수, 목요일의 기록 카드에 적힌 수를 작은 것부터 쓰면 ((?:\$[1-9]\d?\$, ){2}\$[1-9]\d?\$)명이다/,
      /오른쪽으로 읽을 때 (올라가는 선분|올라갔다가 바로 내려가는 곳|내려갔다가 바로 올라가는 곳)은 모두 \$([0-4])\$개이다/,
      /(첫 선분과 마지막 선분은 둘 다 올라가거나 둘 다 내려간다|첫 선분과 마지막 선분 중 하나는 올라가고 다른 하나는 내려간다|월요일과 화요일의 인원 차가 목요일과 금요일의 인원 차보다 크다|화요일과 수요일의 인원 차가 수요일과 목요일의 인원 차보다 작다|화요일 점이 목요일 점보다 높다)/,
      ask,
    );
    const cards = values(list);
    check(cards[0] < cards[1] && cards[1] < cards[2]);
    check(new Set([+m, ...cards, +f]).size === 5);
    const out: string[] = [];
    // Work with adjacent heights directly. An interior maximum or minimum
    // is a vertex, whereas an increase belongs to an edge.
    for (const b of cards)
      for (const c of cards)
        for (const d of cards) {
          if (b === c || c === d || d === b) continue;
          const points = [+m, b, c, d, +f];
          let count = 0;
          for (let j = 1; j < points.length; j++) {
            const h = points[j],
              prev = points[j - 1],
              next = points[j + 1];
            if (
              shape === signals.오름
                ? h > prev
                : j < 4 &&
                  (shape === signals.봉우리
                    ? h > Math.max(prev, next)
                    : h < Math.min(prev, next))
            )
              count++;
          }
          if (count !== +number) continue;
          const first = b - Number(m),
            last = +f - d;
          if (
            rule === clues["같은 방향"]
              ? first * last > 0
              : rule === clues["반대 방향"]
                ? first * last < 0
                : rule === clues["더 높은 끝"]
                  ? b > d
                  : rule === clues["첫 변화"]
                    ? Math.abs(first) > Math.abs(last)
                    : Math.abs(c - b) < Math.abs(c - d)
          )
            out.push(triple(b, c, d));
        }
    check(out.length);
    return out.join(" 또는 ");
  },
});
