import type { ReasoningCase } from "../types";
import {
  angle,
  deg,
  layer,
  mark,
  point,
  prompt,
  ratio,
  roman,
  segment,
  triangles,
} from "./shared";
const [A, B, C, D, H] = [..."ABCDH"].map(point);
const [ab, ac, ad, bd, dc, ch] = ["AB", "AC", "AD", "BD", "DC", "CH"].map(
  segment,
);
const [bad, dac, bac] = ["BAD", "DAC", "BAC"].map(angle);
const question = prompt(
  `삼각형 $${roman("ABC")}$에서 ${B}와 ${C} 사이에 점 ${D}가 있고 $${bd}:${dc}=#:#$이다. $${bad}$와 $${dac}$의 크기는 순서 없이 $${deg(30)}$, $${deg(90)}$이다. $${ab}$가 $${ac}$보다 $#$만큼 길다. 삼각형 $${roman("ABC")}$의 넓이를 $s$라 할 때 가능한 $(${ab},${ac},s)$를 모두 구하고 그 이유를 설명하시오.`,
);
const conditions = [
  [2, 1, 6],
  [3, 2, 4],
  [4, 3, 5],
  [5, 3, 14],
  [7, 4, 10],
  [8, 5, 11],
  [3, 1, 10],
  [4, 1, 14],
  [5, 1, 18],
  [6, 1, 44],
  [5, 2, 8],
  [7, 2, 12],
] as const;

function format(rows: number[][]) {
  return rows
    .sort(([a], [b]) => a - b)
    .map(([x, y, k]) => `$(${x},${y},${k}\\sqrt{3})$`)
    .join(", ");
}
function make([p, q, difference]: (typeof conditions)[number]): ReasoningCase {
  const rows: number[][] = [],
    work: string[] = [];
  for (const first of [true, false]) {
    const a = first ? 2 * p : p,
      b = first ? q : 2 * q;
    work.push(
      `$${bad}=${deg(first ? 30 : 90)}$이면 $${dac}=${deg(first ? 90 : 30)}$이다. 두 높이의 비가 $${first ? "\\frac{x}{2}:y" : "x:\\frac{y}{2}"}=${p}:${q}$이므로 $x:y=${a}:${b}$이다.`,
    );
    if (a <= b) {
      work.push(
        a === b
          ? `$${a}:${b}=1:1$이면 $x-y=0$이므로 차가 $${difference}$일 수 없다.`
          : `$${a}<${b}$이므로 $x<y$가 되어 $x-y=${difference}$에 어긋난다.`,
      );
      continue;
    }
    const k = difference / (a - b),
      x = k * a,
      y = k * b;
    if (!Number.isInteger(k) || (x * y) % 4)
      throw Error("두 길이와 넓이 재확인");
    rows.push([x, y, (x * y) / 4]);
    work.push(
      `$x=${a}k$, $y=${b === 1 ? "" : b}k$로 두면 $(${a}-${b})k=${difference}$이다. 따라서 $k=${difference}\\div ${a - b}=${k}$이고 $x=${a}\\times ${k}=${x}$, $y=${b}\\times ${k}=${y}$이다.`,
      `실제로 $${x}-${y}=${difference}$이고 높이의 비는 $${ratio(x, first ? 2 : 1)}:${ratio(y, first ? 1 : 2)}=${p}:${q}$이다. 넓이는 $s=\\frac{${x}\\times ${y}}{4}\\sqrt{3}=${(x * y) / 4}\\sqrt{3}$이다.`,
    );
  }
  const answer = format(rows);
  return {
    parameters: { p, q, difference },
    content: question.print(p, q, difference),
    answer,
    branch:
      p > 2 * q
        ? "두 각 배치 모두 가능"
        : p === 2 * q
          ? "두 변이 같아지는 배치 제외"
          : "두 변의 순서가 뒤집히는 배치 제외",
    steps: [
      `두 삼각형 $${roman("ABD")}$, $${roman("ACD")}$는 밑변을 $${bd}$, $${dc}$로 잡으면 ${A}에서 잰 높이가 같다. 따라서 넓이의 비는 $${p}:${q}$이다. 대신 공통인 $${ad}$를 밑변으로 잡으면 이 비는 ${B}, ${C}에서 잰 높이의 비와 같다.`,
      `$${ab}=x$, $${ac}=y$라 한다. ${A}에서 밑변과 이루는 각이 $${deg(30)}$인 쪽은 $\\sin ${deg(30)}=\\frac{1}{2}$이므로 높이가 그쪽 변의 절반이다. $${deg(90)}$인 쪽은 변 자체가 높이이다. 어느 각이 어느 쪽인지에 따라 비가 달라진다.`,
      `전체 넓이에는 $${bac}=${deg(30)}+${deg(90)}=${deg(120)}$를 쓴다. $${ab}$를 ${A} 너머로 늘려 ${C}에서 연장선에 내린 수선의 발을 ${H}라 하면 $${angle("CAH")}=${deg(180)}-${deg(120)}=${deg(60)}$이다.`,
      `$${ch}=y\\sin ${deg(60)}=\\frac{\\sqrt{3}}{2}y$이다. 따라서 $s=\\frac{1}{2}x\\times\\frac{\\sqrt{3}}{2}y=\\frac{xy}{4}\\sqrt{3}$이다.`,
      ...work,
      `남은 각 경우에 두 변을 $${deg(120)}$로 벌려 그린다. ${A}에서 각을 위와 같이 나누는 반직선을 그으면 $${segment("BC")}$의 내부와 만난다. 그 교점을 ${D}로 잡으면 위에서 확인한 높이의 비가 곧 밑변의 비이므로 조건이 맞는다. 따라서 가능한 결과는 ${answer}이다.`,
    ],
    methods: [
      mark(
        `밑변을 바꿔 $${p}:${q}$를 두 높이의 비로 옮기고 두 각의 위치를 구별했다.`,
        `두 삼각형의 넓이비가 $${p}:${q}$임을 밝혔다.`,
        "두 삼각형의 넓이를 공통변과 끼인각으로 각각 구해 비교했다.",
        "높이를 구하지 않고 두 변의 길이의 비를 그대로 밑변의 비로 놓았다.",
      ),
      mark(
        `각 배치에서 변의 비와 차 $${difference}$로 가능한 길이를 모두 찾았다.`,
        `$${bad}=${deg(30)}$에서 $x:y=${2 * p}:${q}$를 구했다.`,
        `$x=y+${difference}$를 두 높이의 비에 대입해 양의 해를 골랐다.`,
        p > 2 * q
          ? "긴 변이 반드시 작은 각 쪽에 있어야 한다고 보았다."
          : "두 변의 차가 양수라는 조건을 무시했다.",
      ),
      mark(
        `$${deg(60)}$로 높이를 구해 각 넓이와 ${D}의 위치를 검산했다.`,
        `$${bac}=${deg(120)}$를 확인했다.`,
        `$${ad}$의 길이를 직각삼각형에서 구해 두 부분의 넓이를 더했다.`,
        `전체 높이를 구할 때 $${deg(30)}$의 사인을 사용했다.`,
      ),
    ],
  };
}

export const splitAngle = layer({
  id: "reasoning-m3-layers-split-angle",
  section: triangles,
  difficulty: "심화중",
  geometryPoints: "ABCDH",
  title: "한 꼭짓점에서 나뉜 두 각",
  insight:
    "넓이비를 두 방향에서 읽어 각의 배치에 따라 변의 순서가 맞는지 가린 다음 둔각인 꼭짓점에서 전체 높이를 다시 구해야 한다.",
  cases: conditions.map(make),
  solve(text, figure) {
    const [p, q, difference] = question.read(text, figure);
    // D divides BC with weights q,p. Relative to AD the signed heights of
    // B,C must cancel with those weights. Each linear condition can have
    // at most one positive length with the prescribed nonzero difference.
    const rows: number[][] = [];
    for (const [m, n] of [
      [1, 2],
      [2, 1],
    ]) {
      const balance = (y: number) => q * m * (y + difference) - p * n * y;
      const y = -balance(0) / (balance(1) - balance(0)),
        x = y + difference;
      if (!(y > 0 && Number.isFinite(y))) continue;
      // Project B and C onto AD and divide that interval in the same
      // ratio. One projection is A. Then sum the two component areas.
      const projected = m === 1 ? q * x : p * y;
      const k = (projected * (m * x + n * y)) / (8 * (p + q));
      if (!Number.isInteger(k) || balance(y) !== 0)
        throw Error("넓이를 정확히 확인해야 합니다.");
      rows.push([x, y, k]);
    }
    if (!rows.length) throw Error("두 각의 위치가 맞지 않습니다.");
    return format(rows);
  },
});
