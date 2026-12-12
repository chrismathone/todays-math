import { degrees as deg, point, length } from "../g4Depth/shared";
import { check, mark, read } from "../g4Medium/common";
import type { ReasoningCase, ReasoningFamily } from "../types";
import { angleGroup, degreeDiff, degreeSum, measures } from "./angles";

type Report =
  | readonly ["PHA", "A", number, "크다" | "작다"]
  | readonly ["PHB", "B", number, "크다" | "작다"]
  | readonly ["PHA", "P" | "A", number]
  | readonly ["PHB", "P" | "B", number]
  | readonly ["PAB", "P" | "A" | "B", number];
const pairs: readonly (readonly [Report, Report])[] = [
  [
    ["PHA", "P", 23],
    ["PHB", "P", 39],
  ],
  [
    ["PHA", "P", 44],
    ["PHB", "B", 71],
  ],
  [
    ["PHA", "A", 32, "크다"],
    ["PHB", "P", 42],
  ],
  [
    ["PHA", "A", 18, "작다"],
    ["PHB", "B", 72],
  ],
  [
    ["PHA", "P", 20],
    ["PAB", "P", 37],
  ],
  [
    ["PHA", "A", 18, "크다"],
    ["PAB", "P", 25],
  ],
  [
    ["PHB", "P", 30],
    ["PAB", "P", 30],
  ],
  [
    ["PHB", "B", 41],
    ["PAB", "P", 41],
  ],
  [
    ["PHB", "P", 37],
    ["PAB", "A", 68],
  ],
  [
    ["PHB", "B", 4, "크다"],
    ["PAB", "A", 102],
  ],
  [
    ["PHA", "P", 54],
    ["PAB", "B", 22],
  ],
  [
    ["PHA", "A", 32, "작다"],
    ["PAB", "B", 106],
  ],
];
const main = `삼각형 ${point("PAB")}`;
const foot = point("H"),
  tip = point("P");
function describe([shape, vertex, value, direction]: Report) {
  const head = `삼각형 ${point(shape)}에서 점 ${point(vertex)}에 있는 각은`;
  return direction
    ? `${head} 점 ${tip}에 있는 각보다 ${deg(value)} ${direction}.`
    : `${head} ${deg(value)}이다.`;
}
function locate(reports: readonly [Report, Report]): ReasoningCase {
  const parts: string[] = [];
  const angles: Record<string, number[]> = {};
  for (const [shape, vertex, reading, direction] of reports) {
    if (shape === "PAB") {
      angles[vertex] = [reading];
      parts.push(
        `${main}의 점 ${point(vertex)}에 있는 각은 주어진 대로 ${deg(reading)}이다.`,
      );
      continue;
    }
    const end = point(shape[2]);
    const least = (90 - reading) / 2;
    const acute = direction
      ? least + (direction === "크다" ? reading : 0)
      : vertex === "P"
        ? 90 - reading
        : reading;
    const explain = direction
      ? `큰 각에서 차이만큼 빼면 두 각이 같아진다. 따라서 두 각의 합에서 차를 빼면 작은 각 두 개의 합은 ${degreeDiff(90, reading)}이다. 작은 각은 $${90 - reading}^\\circ\\div2=${least}^\\circ$, 큰 각은 ${degreeSum(least, reading)}이다. 따라서 점 ${end}의 각은 ${deg(acute)}이다.`
      : vertex === "P"
        ? `점 ${tip}의 각이 ${deg(reading)}이므로 점 ${end}의 각은 ${degreeDiff(90, reading)}이다.`
        : `점 ${end}의 각이 ${deg(acute)}이다. 따라서 점 ${tip}의 각은 ${degreeDiff(90, acute)}이다.`;
    angles[shape[2]] = [acute, 180 - acute];
    parts.push(
      `삼각형 ${point(shape)}에서는 ${explain} ${main}에서도 점 ${end}가 가운데가 아니면 그 자리의 각은 ${deg(acute)}이다. 가운데이면 두 각을 붙여 반 바퀴가 되므로 ${degreeDiff(180, acute)}이다.`,
    );
  }
  const known = Object.keys(angles);
  const missing = ["A", "B", "P"].find((v) => !angles[v])!;
  const labels = known.map(point).join(", ");
  const results: { center: string; values: number[]; check: string }[] = [];
  for (const x of angles[known[0]])
    for (const y of angles[known[1]]) {
      const total = x + y;
      const intro = `점 ${labels}에서 차례로 ${deg(x)}, ${deg(y)}이면 합은 ${degreeSum(x, y)}이다.`;
      if (total >= 180) {
        parts.push(
          `${intro} ${total === 180 ? `이미 ${deg(180)}이므로 남은 각이 ${deg(0)}가 된다` : `두 각만으로 ${deg(180)}를 넘는다`}. 따라서 삼각형이 될 수 없다.`,
        );
        continue;
      }
      const rest = 180 - total;
      const v: Record<string, number> = {
        [known[0]]: x,
        [known[1]]: y,
        [missing]: rest,
      };
      const work = `${intro} 점 ${point(missing)}의 각은 ${degreeDiff(180, total)}이다.`;
      if (v.A === 90 || v.B === 90) {
        parts.push(
          `${work} 그러면 점 ${tip}와 점 ${point(v.A === 90 ? "A" : "B")}를 지나는 직선도 처음 직선의 수선이다. 점 ${tip}를 지나는 수선은 하나뿐이므로 점 ${point(v.A === 90 ? "A" : "B")}와 점 ${foot}가 같아져 조건에 맞지 않는다.`,
        );
        continue;
      }
      const center = v.A > 90 ? "A" : v.B > 90 ? "B" : "H";
      const why =
        center === "H"
          ? `점 ${point("A")}, ${point("B")}에서 모두 예각`
          : `점 ${point(center)}에서 ${deg(v[center])}로 둔각`;
      parts.push(`${work} ${why}이므로 가운데 점은 ${point(center)}이다.`);
      const verify = reports.flatMap(([shape, vertex, original, direction]) => {
        if (shape === "PAB") {
          check(v[vertex] === original);
          return [
            `${main}에서 점 ${point(vertex)}의 각도 처음에 주어진 ${deg(original)}와 같다.`,
          ];
        }
        const end = shape[2],
          base = v[end];
        const reversed = base > 90;
        const small = reversed ? 180 - base : base;
        const other = 90 - small;
        check(
          direction
            ? (direction === "크다" ? small - other : other - small) ===
                original
            : (vertex === "P" ? other : small) === original,
        );
        return [
          `삼각형 ${point(shape)}에서 점 ${point(end)}의 각은 ${reversed ? degreeDiff(180, base) : deg(base)}${vertex === "P" || direction ? `이고 점 ${tip}의 각은 ${degreeDiff(90, small)}` : ""}이다.${direction ? ` 그 차가 ${degreeDiff(Math.max(small, other), Math.min(small, other))}이므로 기록과 맞는다.` : ""}`,
        ];
      });
      results.push({
        center,
        values: [v.P, v.A, v.B],
        check: `가운데 점이 ${point(center)}이면 ${degreeSum(v.P, v.A, v.B)}이다. ${verify.join(" ")}`,
      });
    }
  const answer = results
    .sort((a, b) => a.center.localeCompare(b.center))
    .map((r) => `점 ${point(r.center)}, ${angleGroup(r.values)}`)
    .join(" 또는 ");
  check(results.length);
  const [shape, , reading] = reports[0];
  const end = shape[2],
    choices = angles[end];
  return {
    parameters: { reports },
    branch: known.includes("P")
      ? "꼭짓점의 각을 알고 나머지 각을 복원"
      : reports[1][0] === "PAB"
        ? "한쪽 끝의 각이 주어짐"
        : "두 직각삼각형에서 각각 위치를 나눔",
    content: `한 직선 위에 서로 다른 세 점 ${point("A")}, ${point("B")}, ${foot}가 있다. 세 점의 순서는 모른다. 이 직선 밖의 점 ${tip}와 점 ${foot}를 지나는 직선은 처음 직선의 수선이다.\n\n${reports.map(describe).join(" ")} 직선 위에서 가운데에 오는 점과 ${main}의 세 각의 크기를 점 ${tip}, ${point("A")}, ${point("B")} 순서로 묶어 가능한 경우를 모두 구하고, 그 이유를 설명하시오.`,
    answer,
    steps: [
      `수선은 처음 직선과 ${deg(90)}로 만난다. 따라서 삼각형 ${point("PHA")}와 삼각형 ${point("PHB")}에서는 점 ${foot}의 각이 직각이고 나머지 두 각의 합은 각각 ${degreeDiff(180, 90)}이다. 두 각은 모두 예각이다.`,
      `점 ${point("A")}가 가운데이면 점 ${point("A")}에서 점 ${foot} 쪽과 점 ${point("B")} 쪽은 서로 반대이다. 이때 ${main}의 점 ${point("A")}에 있는 각은 반 바퀴에서 예각을 뺀 둔각이다. 가운데가 아니면 두 점은 같은 쪽에 있어 그 각은 그대로 예각이다. 점 ${point("B")}도 같은 이유로 가운데일 때만 둔각이 된다.`,
      ...parts,
      `남은 경우에는 선분 ${length("AB")}의 양 끝에서 구한 두 각을 같은 쪽으로 그리면 합이 ${deg(180)}보다 작아 두 선이 만나 점 ${tip}가 생긴다. 이 점을 지나는 수선은 하나뿐이다. 양 끝의 각이 직각이 아니므로 점 ${foot}는 두 끝점과 다르고, 앞에서 판단한 자리에 놓인다.`,
      ...results.map((r) => r.check),
      `따라서 가능한 답은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `삼각형 ${point(shape)}에서 수선으로 생긴 직각과 ${deg(reading)}의 기록을 이용하여 ${main}에서 점 ${point(end)}의 각이 ${measures(choices)} 중 하나임을 밝혔다.`,
        `삼각형 ${point(shape)}에서 직각을 뺀 두 각을 더하면 ${deg(90)}가 된다고 밝혔다.`,
        `점 ${point(end)}가 가운데일 때 서로 붙은 두 각을 합치면 ${deg(180)}가 됨을 이용해 둔각 ${deg(choices[1])}에서 예각 ${deg(choices[0])}를 거꾸로 구했다.`,
        `점 ${point(end)}가 가운데에 올 때도 ${main}에서 각의 크기가 그대로 ${deg(choices[0])}라고 했다.`,
      ),
      mark(
        `점 ${labels}의 각을 각각 짝지어 점 ${point(missing)}의 각을 구하고 ${answer}의 위치와 크기가 모두 가능한 이유를 밝혔다.`,
        `가운데가 점 ${point(results[0].center)}일 때의 세 각 ${angleGroup(results[0].values)}을 계산했다.`,
        `점 ${foot}가 두 끝점 사이에 있거나 한쪽에 있는 세 가지 위치를 먼저 그려 ${deg(reports[0][2])}와 ${deg(reports[1][2])}를 모두 만족하는 경우를 골랐다.`,
        `${angleGroup(results[0].values)}에서 점 ${foot}가 선분 ${length("AB")}의 ${results[0].center === "H" ? "바깥" : "안쪽"}에 있다고 잘못 판단했다.`,
      ),
    ],
  };
}

export const footFamily: ReasoningFamily = {
  id: "reasoning-g4-reach-foot",
  grade: "초4",
  difficulty: "심화중",
  geometryPoints: "ABHP",
  section: "2-4-1 수직과 수선",
  title: "직선 위의 세 점",
  insight:
    "수선이 만드는 직각과 반 바퀴를 함께 이용해 한 점에서 달라질 수 있는 각을 구하고 세 점의 실제 위치를 확인한다.",
  cases: pairs.map(locate),
  solve(content, figure) {
    const [one, u, comparison, x, relation, two, v, y] = read(
      content,
      /^한 직선 위에 서로 다른 세 점 \$\\mathrm\{A\}\$, \$\\mathrm\{B\}\$, \$\\mathrm\{H\}\$가 있다\. 세 점의 순서는 모른다\. 이 직선 밖의 점 \$\\mathrm\{P\}\$와 점 \$\\mathrm\{H\}\$를 지나는 직선은 처음 직선의 수선이다\.\n\n삼각형 \$\\mathrm\{(PHA|PHB)\}\$에서 점 \$\\mathrm\{([PAB])\}\$에 있는 각은 (점 \$\\mathrm\{P\}\$에 있는 각보다 )?\$([1-9]\d?)\^\\circ\$(이다| 크다| 작다)\. 삼각형 \$\\mathrm\{(PHB|PAB)\}\$에서 점 \$\\mathrm\{([PAB])\}\$에 있는 각은 \$([1-9]\d{0,2})\^\\circ\$이다\. 직선 위에서 가운데에 오는 점과 삼각형 \$\\mathrm\{PAB\}\$의 세 각의 크기를 점 \$\\mathrm\{P\}\$, \$\\mathrm\{A\}\$, \$\\mathrm\{B\}\$ 순서로 묶어 가능한 경우를 모두 구하고, 그 이유를 설명하시오\.$/,
      figure,
    );
    check(one.includes(u) && two.includes(v) && one !== two);
    check(comparison ? u !== "P" && relation !== "이다" : relation === "이다");
    check(two !== "PAB" || one[2] !== v);
    const results: string[] = [];
    // Test each order of the three points. Read both angles at P
    // from their separation from PH. A difference of the acute angles
    // in a right triangle can introduce halves, but no smaller fractions.
    const tick = comparison && Number(x) % 2 ? 0.5 : 1;
    for (const center of ["A", "B", "H"])
      for (let a = tick; a < 90; a += tick)
        for (let b = tick; b < 90; b += tick) {
          if ((center === "A" && a >= b) || (center === "B" && b >= a))
            continue;
          const apex = center === "H" ? a + b : Math.abs(a - b);
          const baseA = 90 + (center === "A" ? a : -a),
            baseB = 90 + (center === "B" ? b : -b);
          const small = one === "PHA" ? a : b;
          if (comparison) {
            if (90 - small - small !== (relation === " 크다" ? +x : -Number(x)))
              continue;
          } else if ((u === "P" ? small : 90 - small) !== +x) continue;
          const observed =
            two === "PHB"
              ? v === "P"
                ? b
                : 90 - b
              : v === "P"
                ? apex
                : v === "A"
                  ? baseA
                  : baseB;
          if (observed === +y)
            results.push(
              `점 ${point(center)}, ${angleGroup([apex, baseA, baseB])}`,
            );
        }
    check(results.length);
    return results.join(" 또는 ");
  },
};
