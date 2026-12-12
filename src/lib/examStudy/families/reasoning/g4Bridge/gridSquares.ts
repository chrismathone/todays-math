import { unitNum } from "@/lib/elementary/format";
import { check, mark, read } from "../g4Medium/common";
import type { ReasoningCase, ReasoningFamily } from "../types";

type Rule =
  | "가로선이 세로선보다 많다"
  | "세로선이 가로선보다 많다"
  | "가로선과 세로선의 수가 같다"
  | "한 방향의 선만 있다"
  | "두 방향의 선이 모두 있다"
  | "두 방향의 선을 합쳐 두 줄이다"
  | "두 방향의 선을 합쳐 세 줄이다";
type Window = readonly [
  widths: readonly number[],
  heights: readonly number[],
  rule: Rule,
];

const windows: readonly Window[] = [
  [[1, 3, 4], [2, 1, 1], "가로선이 세로선보다 많다"],
  [[1, 1, 2], [4, 2, 2], "세로선이 가로선보다 많다"],
  [[1, 2, 3], [4, 1, 1], "가로선과 세로선의 수가 같다"],
  [[2, 4, 4], [2, 1, 1], "한 방향의 선만 있다"],
  [[1, 3, 1], [1, 3, 2], "두 방향의 선이 모두 있다"],
  [[3, 4, 3], [4, 2, 1, 1], "가로선이 세로선보다 많다"],
  [[2, 3, 3], [1, 4, 1, 3], "가로선과 세로선의 수가 같다"],
  [[1, 1, 2], [4, 2, 3, 3], "한 방향의 선만 있다"],
  [[3, 3, 2], [1, 1, 4, 2], "두 방향의 선이 모두 있다"],
  [[4, 1, 2, 1], [4, 1, 4], "두 방향의 선을 합쳐 두 줄이다"],
  [[3, 2, 1, 1], [4, 3, 3], "세로선이 가로선보다 많다"],
  [[2, 1, 2, 4], [1, 4, 1], "두 방향의 선을 합쳐 세 줄이다"],
];

function segments(widths: readonly number[]) {
  return widths.flatMap((_, i) => {
    let sum = 0;
    return widths.slice(i).map((w, j) => {
      sum += w;
      return {
        length: sum,
        inside: j,
        start: i + 1,
        expression:
          j === 0
            ? `$${w}$`
            : `$${widths.slice(i, i + j + 1).join("+")}=${sum}$`,
      };
    });
  });
}

function fits(rule: Rule, across: number, down: number) {
  switch (rule) {
    case "가로선이 세로선보다 많다":
      return across > down;
    case "세로선이 가로선보다 많다":
      return down > across;
    case "가로선과 세로선의 수가 같다":
      return across === down;
    case "한 방향의 선만 있다":
      return (across === 0) !== (down === 0);
    case "두 방향의 선이 모두 있다":
      return across > 0 && down > 0;
    case "두 방향의 선을 합쳐 두 줄이다":
      return across + down === 2;
    case "두 방향의 선을 합쳐 세 줄이다":
      return across + down === 3;
  }
}

const cm = (v: number) => unitNum(v, "cm");
const sizes = (a: readonly number[]) => a.map(cm).join(", ");

function squares([widths, heights, rule]: Window): ReasoningCase {
  const xs = segments(widths),
    ys = segments(heights);
  function describe(direction: string, all: typeof xs, n: number) {
    const spans = Array.from(
      { length: n },
      (_, i) =>
        `$${i + 1}$칸은 ${all
          .filter((r) => r.inside === i)
          .map((r) => r.expression)
          .join(", ")}`,
    );
    return `${direction} 길이를 $\\mathrm{cm}$ 단위로 구한다. 이어진 칸을 하나씩 늘려 가면 ${spans.join(", ")}이다.`;
  }
  const shared = [...new Set(xs.map((s) => s.length))]
    .filter((s) => ys.some((y) => y.length === s))
    .sort((a, b) => a - b);
  const pairs = shared.flatMap((length) =>
    xs
      .filter((s) => s.length === length)
      .flatMap((x) =>
        ys
          .filter((y) => y.length === length)
          .map((y) => ({
            x,
            y,
            length,
            keep: fits(rule, y.inside, x.inside),
          })),
      ),
  );
  const selected = pairs.filter((k) => k.keep);
  const excluded = pairs.find((k) => !k.keep);
  check(excluded && selected.length);
  const distinct = [...new Set(selected.map((p) => p.length))];
  const counts = distinct.map(
    (len) => selected.filter((r) => r.length === len).length,
  );
  const repeated = distinct[counts.findIndex((n) => n > 1)];
  check(distinct.length > 1 && repeated);
  const answer = distinct
    .map((len, i) => `${cm(len)}는 $${counts[i]}$개`)
    .join(", ");
  const location = (r: (typeof pairs)[number]) =>
    `왼쪽에서 $${r.x.start}$번째 칸부터 가로 $${r.x.inside + 1}$칸, 위에서 $${r.y.start}$번째 칸부터 세로 $${r.y.inside + 1}$칸`;
  const mixed = pairs.some((p) => !p.keep && distinct.includes(p.length));
  return {
    parameters: { widths, heights, rule },
    branch: mixed
      ? "같은 길이에서 일부만 포함"
      : "같은 길이에서 함께 포함하거나 제외",
    content: `직사각형 종이에 가로선과 세로선을 끝에서 끝까지 그어 직사각형 칸으로 나누었다. 칸의 너비는 왼쪽부터 ${sizes(widths)}이고, 높이는 위부터 ${sizes(heights)}이다.\n\n테두리와 그은 선을 따라 정사각형을 찾는다. 정사각형 안쪽을 가로지르는 선만 셀 때 ${rule}. 이 조건에 맞는 정사각형이 한 변의 길이별로 몇 개인지 구하고, 빠짐없이 센 이유를 설명하시오.`,
    answer,
    steps: [
      "칸의 선을 따라 만든 직사각형은 네 각이 직각이고 마주 보는 두 변의 길이가 같다. 따라서 가로와 세로의 길이가 같으면 네 변의 길이도 모두 같아 정사각형이다.",
      "한 변은 중간을 건너뛸 수 없으므로 이어진 칸의 길이만 더한다. 칸 수가 같아도 시작하는 곳에 따라 길이가 다를 수 있으므로 왼쪽 또는 위쪽부터 시작하는 자리를 하나씩 옮긴다.",
      describe("가로", xs, widths.length),
      describe("세로", ys, heights.length),
      `두 목록에 모두 있는 길이는 ${sizes(shared)}뿐이다. 이 길이마다 가로로 고른 칸과 세로로 고른 칸이 만나는 곳에 정사각형이 하나씩 생긴다. 같은 길이라도 시작하는 곳이나 칸 수가 다르면 다른 정사각형이다.`,
      `가로로 잇는 칸 사이에는 세로선이 있으므로 안쪽 세로선 수는 가로 칸 수보다 하나 적다. 마찬가지로 가로선 수는 세로 칸 수보다 하나 적다. 예를 들어 가로 $${selected[0].x.inside + 1}$칸이면 세로선은 $${selected[0].x.inside + 1}-1=${selected[0].x.inside}$줄이다.`,
      ...pairs.map(
        (p) =>
          `한 변이 ${cm(p.length)}이고 ${location(p)}인 경우, 안쪽은 가로선 $${p.y.inside}$줄과 세로선 $${p.x.inside}$줄이므로 ${p.keep ? "조건에 맞는다" : "제외한다"}.`,
      ),
      `같은 길이의 모든 짝에서 조건에 맞는 것만 남기면 모두 $${counts.join("+")}=${selected.length}$개이다. 한 변의 길이별로 세면 ${answer}이다.`,
    ],
    methods: [
      mark(
        `직각과 마주 보는 변의 성질로 이어진 가로와 세로의 길이가 같은 경우를 찾고 ${sizes(shared)}를 얻는다.`,
        `너비 ${cm(widths[0])}인 첫 칸에서 시작한 길이를 모두 구하지만 다른 시작점을 빠뜨린다.`,
        `종이의 왼쪽과 위쪽에서 선까지의 거리를 각각 적고 두 거리의 차로 ${sizes(shared)}가 모두 나옴을 보인다.`,
        `가로 칸 수와 세로 칸 수가 같아야 한다고 보고 실제 너비와 높이를 대조하지 않는다.`,
      ),
      mark(
        `가로와 세로의 각 위치를 짝지어 $${pairs.length}$개를 찾고 선의 방향과 수를 구별하여 $${selected.length}$개를 남긴다.`,
        `${location(selected[0])}인 정사각형의 안쪽 선 수만 바르게 센다.`,
        `한 꼭짓점을 정한 뒤 오른쪽과 아래로 같은 길이만큼 옮겨 둘 다 선에 닿는지 확인하고 안쪽 선을 직접 세어 ‘${rule}’라는 조건에 맞는지 살핀다.`,
        `${location(excluded)}인 ${cm(excluded.length)} 정사각형은 가로선 $${excluded.y.inside}$줄, 세로선 $${excluded.x.inside}$줄인데도 포함한다.`,
      ),
      mark(
        `길이가 ${cm(repeated)}인 정사각형도 자리마다 따로 세고 길이별 개수의 합이 $${selected.length}$개임을 확인한다.`,
        `정사각형이 ${sizes(distinct)}에서 생김을 보이지만 같은 길이에서 여러 곳에 생긴 경우를 구별하지 못한다.`,
        `${sizes(distinct)}를 한 변으로 하는 정사각형의 왼쪽 위 꼭짓점을 길이별로 표시한 뒤 그 수를 센다.`,
        `길이가 ${cm(repeated)}인 정사각형을 위치와 관계없이 하나로만 센다.`,
      ),
    ],
  };
}

export const gridSquaresFamily: ReasoningFamily = {
  id: "reasoning-g4-bridge-grid-squares",
  grade: "초4",
  section: "2-4-7 여러 가지 사각형",
  title: "간격이 다른 칸 속 정사각형 찾기",
  difficulty: "심화중",
  insight:
    "네 각이 직각인 칸에서 가로와 세로의 실제 길이를 맞추고, 길이가 같아도 칸 수와 위치에 따라 안쪽 선의 수를 다시 판단한다.",
  cases: windows.map(squares),
  solve(content, figure) {
    const [across, down, rule] = read(
      content,
      /^직사각형 종이에 가로선과 세로선을 끝에서 끝까지 그어 직사각형 칸으로 나누었다\. 칸의 너비는 왼쪽부터 (\$[1-9]\\,\\mathrm\{cm\}\$(?:, \$[1-9]\\,\\mathrm\{cm\}\$){1,3})이고, 높이는 위부터 (\$[1-9]\\,\\mathrm\{cm\}\$(?:, \$[1-9]\\,\\mathrm\{cm\}\$){1,3})이다\.\n\n테두리와 그은 선을 따라 정사각형을 찾는다\. 정사각형 안쪽을 가로지르는 선만 셀 때 (가로선이 세로선보다 많다|세로선이 가로선보다 많다|가로선과 세로선의 수가 같다|한 방향의 선만 있다|두 방향의 선이 모두 있다|두 방향의 선을 합쳐 두 줄이다|두 방향의 선을 합쳐 세 줄이다)\. 이 조건에 맞는 정사각형이 한 변의 길이별로 몇 개인지 구하고, 빠짐없이 센 이유를 설명하시오\.$/,
      figure,
    );
    // Mark the physical line positions. From each top-left corner try
    // every possible integer side; no shared list of lengths is needed.
    function lines(text: string) {
      const positions = [0];
      for (const v of text.match(/\d/g)!)
        positions.push(positions.at(-1)! + Number(v));
      return positions;
    }
    const vertical = lines(across),
      horizontal = lines(down);
    const found: string[] = [];
    for (
      let size = 1;
      size <= Math.min(vertical.at(-1)!, horizontal.at(-1)!);
      size++
    ) {
      let count = 0;
      for (const x of vertical)
        for (const y of horizontal) {
          if (!vertical.includes(x + size) || !horizontal.includes(y + size))
            continue;
          const v = vertical.filter((n) => x < n && n < x + size).length;
          const h = horizontal.filter((n) => y < n && n < y + size).length;
          if (
            rule.startsWith("가로선이")
              ? h > v
              : rule.startsWith("세로선이")
                ? v > h
                : rule.includes("같다")
                  ? v === h
                  : rule.includes("한 방향")
                    ? Math.min(v, h) === 0 && v + h > 0
                    : rule.includes("모두")
                      ? Math.min(v, h) !== 0
                      : v + h === (rule.includes("두 줄") ? 2 : 3)
          )
            count++;
        }
      if (count) found.push(`$${size}\\,\\mathrm{cm}$는 $${count}$개`);
    }
    check(found.length);
    return found.join(", ");
  },
};
