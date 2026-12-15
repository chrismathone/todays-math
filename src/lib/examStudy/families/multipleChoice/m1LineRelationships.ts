import { intBetween, pick } from "@/lib/elementary/rng";
import { nativeNumericChoice, readNumbers } from "./shared";

const faceDiagonals = [
  "AC",
  "BD",
  "EG",
  "FH",
  "AF",
  "BE",
  "BG",
  "CF",
  "CH",
  "DG",
  "DE",
  "AH",
];
const vertices = {
  A: [0, 0, 0],
  B: [1, 0, 0],
  C: [1, 1, 0],
  D: [0, 1, 0],
  E: [0, 0, 1],
  F: [1, 0, 1],
  G: [1, 1, 1],
  H: [0, 1, 1],
};

const directionLine = (name: string) =>
  `$\\overleftrightarrow{\\mathrm{${name}}}$`;

export const M1_LINE_RELATIONSHIP_MCQ = [
  nativeNumericChoice({
    key: "coplanar-crossings-after-overlaying-line-sheets",
    title: "두 투명판에서 겹치는 직선을 하나로 셌을 때의 수직인 쌍",
    grade: "중1",
    section: "두 직선의 위치 관계",
    difficulty: "심화하",
    basis:
      "두 판에서 일치하는 직선을 방향마다 합친 뒤 가로 직선과 세로 직선의 쌍을 센다.",
    make(rng) {
      const a = intBetween(rng, 4, 8);
      const b = intBetween(rng, 3, 6);
      const c = intBetween(rng, 5, 9);
      const d = intBetween(rng, 4, 7);
      const repeatedH = intBetween(rng, 1, 3);
      const repeatedV = intBetween(rng, 1, 2);
      const h = a + c - repeatedH;
      const v = b + d - repeatedV;
      return {
        parameters: { a, b, c, d, repeatedH, repeatedV },
        stem: `투명판 가에는 가로 직선 $${a}$개와 세로 직선 $${b}$개, 투명판 나에는 가로 직선 $${c}$개와 세로 직선 $${d}$개가 있다. 두 판을 한 평면에 겹치니 가의 가로 직선 중 $${repeatedH}$개가 나의 가로 직선과 일치하고, 가의 세로 직선 중 $${repeatedV}$개가 나의 세로 직선과 일치했다. 일치하는 직선은 하나로 세고 모든 표시선을 양쪽으로 연장한다. 서로 수직인 두 직선을 고르는 경우는 몇 가지인가?`,
        answer: h * v,
        distractors: [
          (h - 1) * (v - 1),
          h * (v - 1),
          h * (v + 1),
          (a + c) * (b + d),
        ],
        solution: `두 판에 모두 그려져 있어서 두 번 센 직선을 한 번씩 빼야 한다. 가로 직선은 $${a}+${c}-${repeatedH}=${h}$개이고, 세로 직선은 $${b}+${d}-${repeatedV}=${v}$개이다. 같은 방향의 직선은 수직으로 만나지 않는다. 가로 직선 하나와 세로 직선 하나를 고를 때마다 직각으로 만나므로 $${h}\\times${v}=${h * v}$가지이다.`,
      };
    },
    solve(stem) {
      const [a, b, c, d, h, v] = readNumbers(
        stem,
        /가에는 가로 직선 \$(\d+)\$개와 세로 직선 \$(\d+)\$개, 투명판 나에는 가로 직선 \$(\d+)\$개와 세로 직선 \$(\d+)\$개.*가로 직선 중 \$(\d+)\$개.*세로 직선 중 \$(\d+)\$개/,
      );
      const plate = (name: string, horizontal: number, vertical: number) =>
        [horizontal, vertical].flatMap((count, direction) =>
          Array.from(
            { length: count },
            (_, i) =>
              `${direction}:${i < [h, v][direction] ? "shared" : name}:${i}`,
          ),
        );
      const lines = [...new Set([...plate("a", a, b), ...plate("b", c, d)])];
      return lines.reduce(
        (count, line, i) =>
          count +
          lines.slice(i + 1).filter((other) => other[0] !== line[0]).length,
        0,
      );
    },
  }),
  nativeNumericChoice({
    key: "face-diagonals-skew-to-body-diagonal",
    title: "직육면체의 내부 대각선과 꼬인 면의 대각선",
    grade: "중1",
    section: "두 직선의 위치 관계",
    difficulty: "심화하",
    basis:
      "안쪽을 가로지르는 직선이 각 겉면의 평면에서 지나는 꼭짓점을 기준으로, 면의 대각선과 만나는지 판단한다.",
    make(rng) {
      const body = pick(rng, ["AG", "BH", "CE", "DF"]);
      const candidates = [...faceDiagonals];
      const size = intBetween(rng, 8, 11);
      for (let i = 0; i < size; i++) {
        const j = intBetween(rng, i, candidates.length - 1);
        [candidates[i], candidates[j]] = [candidates[j], candidates[i]];
      }
      const marked = candidates.slice(0, size).sort();
      const meeting = marked.filter((pair) =>
        [...body].some((vertex) => pair.includes(vertex)),
      );
      const answer = size - meeting.length;
      return {
        parameters: { body, marked },
        stem: `직육면체의 바닥 꼭짓점이 둘레를 따라 $\\mathrm{A,B,C,D}$이고, 각 꼭짓점 바로 위의 꼭짓점은 차례로 $\\mathrm{E,F,G,H}$이다. 겉면의 대각선을 포함하는 직선 중 다음 $${size}$개를 골랐다. ${marked.map(directionLine).join(", ")}. 이 중 직육면체의 내부를 가로지르는 직선 ${directionLine(body)}와 꼬인 위치인 것은 몇 개인가?`,
        answer,
        distractors: [answer - 2, answer - 1, answer + 1, answer + 2],
        solution: `직선 ${directionLine(body)}는 겉면을 포함하는 각 평면과 내부 대각선의 끝 꼭짓점 중 한 곳에서만 만난다. 따라서 고른 직선 중 ${directionLine(body)}와 만나는 것은 그 두 꼭짓점 중 하나를 지나는 ${meeting.map(directionLine).join(", ")}의 $${meeting.length}$개이다. 겉면을 포함하는 평면을 가로지르는 직선은 그 평면 위의 직선과 평행할 수 없다. 따라서 꼬인 위치인 직선은 $${size}-${meeting.length}=${answer}$개이다.`,
      };
    },
    solve(stem) {
      const names = [
        ...stem.matchAll(/\\overleftrightarrow\{\\mathrm\{([A-H]{2})\}\}/g),
      ].map(([, name]) => name);
      const [count] = readNumbers(stem, /중 다음 \$(\d+)\$개/);
      if (names.length !== count + 1 || new Set(names).size !== names.length)
        return NaN;
      const points = (name: string) =>
        [...name].map((letter) => vertices[letter as keyof typeof vertices]);
      const [from, to] = points(names[names.length - 1]);
      if (!from.every((coordinate, axis) => coordinate !== to[axis]))
        return NaN;
      let skew = 0;
      for (const name of names.slice(0, -1)) {
        const [p, q] = points(name);
        const axes = [0, 1, 2].filter((axis) => p[axis] !== q[axis]);
        if (axes.length !== 2) return NaN;
        const face = [0, 1, 2].find((axis) => !axes.includes(axis))!;
        const intersection = from[face] === p[face] ? from : to;
        const [a, b] = axes;
        if (
          (intersection[a] - p[a]) * (q[b] - p[b]) !==
          (intersection[b] - p[b]) * (q[a] - p[a])
        )
          skew++;
      }
      return skew;
    },
  }),
];
