import { polyName } from "@/lib/elementary/format";
import { length as segment, point } from "../g4Depth/shared";
import { check, mark, read } from "../g4Medium/common";
import type { ReasoningCase, ReasoningFamily } from "../types";

const letters = "ABCDEFGH";
const steps = { E: "변", D: "대각선", "?": "변 또는 대각선" } as const;
type Move = keyof typeof steps;
type Route = readonly [
  size: number,
  goal: string,
  moves: readonly [Move, Move, Move],
];
const paths: readonly Route[] = [
  [6, "D", ["D", "D", "D"]],
  [7, "C", ["D", "D", "D"]],
  [7, "D", ["D", "D", "D"]],
  [7, "B", ["E", "D", "D"]],
  [8, "B", ["D", "D", "E"]],
  [6, "C", ["D", "?", "D"]],
  [6, "B", ["?", "D", "D"]],
  [6, "D", ["D", "D", "?"]],
  [7, "D", ["E", "?", "D"]],
  [8, "E", ["D", "?", "E"]],
  [6, "D", ["?", "E", "D"]],
  [7, "C", ["D", "E", "?"]],
];

const pair = (x: string, y: string) => `$(\\mathrm{${x}},\\mathrm{${y}})$`;
const names = (values: string[]) => values.map(point).join(", ");
function route([size, goal, moves]: Route): ReasoningCase {
  const polygon = letters.slice(0, size);
  const vertices = [...polygon];
  const around = (v: string) => {
    const i = polygon.indexOf(v);
    return [polygon[(i + size - 1) % size], polygon[(i + 1) % size]];
  };
  const possible = (v: string, rule: Move) => {
    const neighbours = around(v);
    return vertices.filter(
      (x) =>
        x !== v && (rule === "?" || neighbours.includes(x) === (rule === "E")),
    );
  };
  const first = possible("A", moves[0]),
    last = possible(goal, moves[2]);
  const starts = first.filter((x) => x !== goal);
  const ends = last.filter((x) => x !== "A");
  const explain = (
    start: string,
    other: string,
    rule: Move,
    list: string[],
    label: string,
  ) => {
    const initial =
      rule === "?"
        ? `자기 자신 이외의 모든 꼭짓점으로 갈 수 있다`
        : `${rule === "E" ? "이웃한 두 점으로만" : "이웃과 자기 자신을 뺀 점으로만"} 갈 수 있다`;
    const omit = list.includes(other)
      ? ` 이 중에는 ${point(other)}도 있으나 이미 출발점이나 도착점으로 쓰는 점이므로 뺀다.`
      : "";
    return `점 ${point(start)}에서 보면 양옆은 ${names(around(start))}이다. ${steps[rule]}을 따라 ${initial}.${omit} 따라서 ${label} 들를 수 있는 점은 ${names(list.filter((x) => x !== other))}이다.`;
  };
  const hits: string[] = [];
  const rows = starts.map((x) => {
    const use = possible(x, moves[1]);
    const keep = ends.filter((y) => use.includes(y));
    for (const y of keep) hits.push(pair(x, y));
    const test =
      moves[1] === "E"
        ? `양옆 ${names(around(x))}만 가능하다`
        : moves[1] === "D"
          ? `자기 자신과 양옆 ${names(around(x))}를 제외해야 한다`
          : `변과 대각선을 모두 쓸 수 있어 점 ${point(x)}만 다시 밟지 않으면 된다`;
    const found = keep.length
      ? `둘째 자리에는 ${names(keep)}만 남는다.`
      : "둘째 자리에 올 점이 하나도 남지 않는다.";
    return {
      x,
      keep,
      text: `첫째 점이 ${point(x)}이면 다음에는 ${test}. 둘째 점의 후보 ${names(ends)}와 대조하면 ${found}`,
    };
  });
  check(hits.length >= 2);
  const answer = hits.join(", ");
  const sample = rows.find((r) => r.keep.length)!;
  const x = sample.x,
    y = sample.keep[0];
  const proof = [
    ["A", x],
    [x, y],
    [y, goal],
  ]
    .map(
      ([a, b]) =>
        `${segment(a + b)}는 ${around(a).includes(b) ? "변" : "대각선"}`,
    )
    .join(", ");
  const routeText = moves.map((k) => steps[k]).join(", ");
  const blocked = moves[0] === "D" ? "A" : moves[2] === "D" ? goal : x;
  const repeated = first.flatMap((u) =>
    last.flatMap((v) =>
      (u === goal || v === "A") && possible(u, moves[1]).includes(v)
        ? [{ pair: pair(u, v), vertex: u === goal ? goal : "A" }]
        : [],
    ),
  )[0];
  check(repeated);
  return {
    parameters: { size, goal, moves },
    branch:
      moves[1] === "?"
        ? "두 가운데 점이 다르면 연결 가능"
        : moves[1] === "E"
          ? "가운데에서 이웃만 연결"
          : moves.includes("?")
            ? "한쪽 끝에서 자유롭게 출발"
            : "세 이동의 종류가 모두 정해짐",
    content: `${polyName(size, true)} ${point(polygon)}에서 말을 점 ${point("A")}에 놓고 세 번 움직여 점 ${point(goal)}에 도착한다. 한 번에 변이나 대각선 하나를 끝까지 따라가며, 한 번이라도 밟은 꼭짓점은 다시 밟지 않는다.\n\n차례로 사용할 수 있는 길은 ${routeText}이다. 첫 번째와 두 번째로 움직인 직후의 꼭짓점을 이 순서로 짝지어 모두 구하고, 빠짐없이 찾은 이유를 설명하시오.`,
    answer,
    steps: [
      `변은 둘레에서 이웃한 두 꼭짓점을 잇고 대각선은 이웃하지 않는 두 꼭짓점을 잇는다. 맨 끝의 점 ${point(polygon.at(-1)!)}와 맨 앞의 점 ${point("A")}도 이웃이다. 따라서 한 꼭짓점에서 대각선을 따라갈 수 있는 곳은 자신과 양옆을 빼고 $${size}-3=${size - 3}$곳이다.`,
      explain("A", goal, moves[0], first, "첫째로"),
      `마지막 길을 거꾸로 따라가면 둘째 점을 정할 수 있다. ${explain(goal, "A", moves[2], last, "둘째로")}`,
      `첫째 점에서 둘째 점으로 갈 때 ${steps[moves[1]]}을 쓸 수 있는지 확인한다. 이때 같은 점을 연달아 쓸 수 없다.`,
      ...rows.map((r) => r.text),
      `예를 들어 ${pair(x, y)}이면 차례로 선분 ${proof}이므로 조건에 맞는다. 점 ${names(["A", x, y, goal])}도 모두 다르다.`,
      `남은 짝들은 첫 길과 끝 길의 조건을 이미 만족하며 가운데 길로도 이어진다. 첫째 점과 둘째 점을 차례로 모두 살폈으므로 답은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `점 ${point("A")}에서 갈 수 있는 첫째 점 ${names(starts)}와 점 ${point(goal)}에서 되짚은 둘째 점 ${names(ends)}를 구했다.`,
        `점 ${point(blocked)}의 양옆 ${names(around(blocked))}를 제외해야 대각선이 된다고 설명했다.`,
        `${polyName(size, true)}의 각 꼭짓점에서 출발점과 도착점까지 이어지는 길을 따로 표시해 ${names(starts)}와 ${names(ends)}를 구했다.`,
        `${segment(polygon.at(-1)! + "A")}를 둘레의 변이 아닌 대각선으로 셌다.`,
      ),
      mark(
        `가운데에서 ${steps[moves[1]]}을 쓸 수 있는 점만 남기고 같은 점을 다시 밟지 않는 모든 짝 ${answer}를 확인했다.`,
        `점 ${point(x)}에서 둘째 점 ${names(sample.keep)}로 갈 수 있음을 확인했다.`,
        `둘째 점 ${names(ends)}에서 거꾸로 출발해 첫째 점을 모두 찾고 원래 순서로 ${answer}를 적었다.`,
        `${routeText} 순서로 점 ${point(goal)}에 닿는지만 보고 점 ${point(repeated.vertex)}를 두 번 밟는 ${repeated.pair}도 넣었다.`,
      ),
    ],
  };
}

export const diagonalRoute: ReasoningFamily = {
  id: "reasoning-g4-reach-diagonal-route",
  grade: "초4",
  difficulty: "심화중",
  section: "2-6-3 대각선",
  title: "세 번 움직이는 말",
  geometryPoints: letters,
  insight:
    "이웃한 두 꼭짓점과 대각선의 끝점을 구별하고, 출발과 도착의 양쪽에서 가능한 점을 알아내 가운데 길과 다시 밟을 수 없는 조건을 함께 확인한다.",
  cases: paths.map(route),
  solve(content, figure) {
    const [poly, vertices, goal, a, b, c] = read(
      content,
      /^(정(?:육|칠|팔)각형) \$\\mathrm\{([A-H]{6,8})\}\$에서 말을 점 \$\\mathrm\{A\}\$에 놓고 세 번 움직여 점 \$\\mathrm\{([B-H])\}\$에 도착한다\. 한 번에 변이나 대각선 하나를 끝까지 따라가며, 한 번이라도 밟은 꼭짓점은 다시 밟지 않는다\.\n\n차례로 사용할 수 있는 길은 (변|대각선|변 또는 대각선), (변|대각선|변 또는 대각선), (변|대각선|변 또는 대각선)이다\. 첫 번째와 두 번째로 움직인 직후의 꼭짓점을 이 순서로 짝지어 모두 구하고, 빠짐없이 찾은 이유를 설명하시오\.$/,
      figure,
    );
    check(
      polyName(vertices.length, true) === poly &&
        vertices === letters.slice(0, vertices.length) &&
        vertices.includes(goal),
    );
    // Walk every simple route and read its edge labels on the cyclic
    // boundary, rather than intersecting sets of possible neighbours.
    const boundary = vertices + "A";
    const result: string[] = [];
    for (const u of vertices)
      for (const v of vertices) {
        const path = ["A", u, v, goal];
        if (new Set(path).size !== 4) continue;
        if (
          [a, b, c].every((choice, i) => {
            const x = path[i],
              y = path[i + 1];
            const side = boundary.includes(x + y) || boundary.includes(y + x);
            return choice.split(" 또는 ").includes(side ? "변" : "대각선");
          })
        )
          result.push(pair(u, v));
      }
    check(result.length);
    return result.join(", ");
  },
};
