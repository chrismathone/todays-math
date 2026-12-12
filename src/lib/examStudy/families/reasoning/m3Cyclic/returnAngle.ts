import type { ReasoningCase } from "../types";
import {
  angle,
  arc,
  cyclic,
  deg,
  degrees,
  line,
  mark,
  point,
  questions,
  ray,
  roman,
  segment,
} from "./shared";

const [A, B, C, D, P] = [..."ABCDP"].map(point);
const [bcd, pcd, adc, pcb, pbc, bpc] = [
  "BCD",
  "PCD",
  "ADC",
  "PCB",
  "PBC",
  "BPC",
].map(angle);
const cp = segment("CP"),
  cb = segment("CB");
const X = point("X"),
  Y = point("Y");
const prompt = questions(
  ["BCD", "BAD", "arcBAD", "arcBCD"],
  ["PCD", "XCP"],
  ["ADC", "CDY"],
  (left, right, goal) => {
    const corner = left.startsWith("arc")
      ? `호 $${arc(left.slice(3))}$에 대한 중심각의 크기는 $${deg("#")}$`
      : `$${angle(left)}=${deg("#")}$`;
    const extend =
      right === "PCD"
        ? ""
        : ` $${segment("DC")}$를 ${C} 쪽으로 연장한 곳에 ${X}가 있다.`;
    const end =
      goal === "CDY"
        ? ` $${segment("AD")}$를 ${D} 쪽으로 연장한 곳에 ${Y}가 있다.`
        : "";
    return `원에 내접하는 사각형 $${roman("ABCD")}$의 변 $${segment("AB")}$를 ${B} 쪽으로 연장한 곳에 $${cp}=${cb}$인 점 ${P}가 있다.${extend}${end} ${corner}이고 $${angle(right)}=${deg("#")}$이다. $${angle(goal)}$의 크기로 가능한 값을 모두 구하고 그 이유를 설명하시오.`;
  },
);

const angles = [
  [62, 96],
  [80, 124],
  [72, 108],
  [73, 151],
  [51, 109],
  [61, 147],
  [58, 98],
  [84, 132],
  [83, 97],
  [66, 170],
  [64, 84],
  [57, 149],
  [77, 99],
  [69, 127],
  [54, 120],
  [79, 133],
] as const;

function make([b, turn]: (typeof angles)[number], i: number): ReasoningCase {
  const { a: left, b: right, goal, print } = prompt.at(i);
  const m = { BCD: b, BAD: 180 - b, arcBAD: 2 * b, arcBCD: 360 - 2 * b }[left];
  const n = right === "PCD" ? turn : 180 - turn;
  const premise = {
    BCD: "",
    BAD: `대각의 합에서 $${bcd}=${deg(180)}-${deg(m)}=${deg(b)}$이다.`,
    arcBAD: `호에 대한 원주각이므로 $${bcd}=${deg(m)}\\div 2=${deg(b)}$이다.`,
    arcBCD: `나머지 호를 보므로 $${bcd}=(360-${m})^{\\circ}\\div 2=${deg(b)}$이다.`,
  }[left];
  const short = turn - b,
    long = 360 - turn - b;
  const retained = [short, long].filter((v) => v > 0 && v < 180);
  const ts = retained.map((v) => (180 - v) / 2);
  if (short <= 0 || b <= 45 || b >= 90 || turn >= 180)
    throw new Error("돌아간 각의 범위 오류");
  const answer = degrees(goal === "ADC" ? ts : ts.map((t) => 180 - t));
  const both = ts.length === 2;
  return {
    parameters: { [left]: m, [right]: n },
    branch: both ? "두 방향 모두 성립" : "긴 쪽 제외",
    content: print(m, n),
    answer,
    steps: [
      ...[
        premise,
        right === "PCD"
          ? ""
          : `일직선에서 $${pcd}=${deg(180)}-${deg(n)}=${deg(turn)}$이다.`,
      ].filter(Boolean),
      `${B}에서 내접사각형의 외각은 맞은편 내각과 같으므로 $${adc}=${pbc}$이다. $${cp}=${cb}$이므로 $${pbc}=${bpc}$이기도 하다.`,
      `$${pcb}=x^{\\circ}$라 두면 삼각형 $${roman("BCP")}$에서 $0<x<180$이고 $${adc}=\\left(\\frac{180-x}{2}\\right)^{\\circ}$이다. 따라서 $x$를 구하면 된다.`,
      `직선 $${line("BC")}$에 대하여 ${A}, ${D}는 같은 쪽이고 ${P}는 반대쪽이다. 따라서 $${ray("CP")}$에서 $${ray("CB")}$를 거쳐 $${ray("CD")}$까지 돌아간 각은 두 각을 더한 $(x+${b})^{\\circ}$이다.`,
      `이 각이 반 바퀴보다 작으면 $x+${b}=${turn}$이다. 더 크면 나머지가 $${deg(turn)}$이므로 $x+${b}=360-${turn}=${360 - turn}$이다. $${deg(turn)}<${deg(180)}$라서 반 바퀴인 경우는 없다.`,
      `첫 식에서 $x=${turn}-${b}=${short}$이고 $0<${short}<180$이다. 둘째 식에서는 $x=${360 - turn}-${b}=${long}$이다. ${both ? `$0<${long}<180$이므로 이 값도 남는다.` : `$${long}${long === 180 ? "=" : ">"}180$이므로 두 밑각의 합이 $${deg(180)}-${deg(long)}=${deg(180 - long)}$가 되어 불가능하다.`}`,
      ...retained.map(
        (v, i) =>
          `$x=${v}$일 때 밑각의 합은 $${deg(180)}-${deg(v)}=${deg(180 - v)}$이므로 $${adc}=${deg(180 - v)}\\div 2=${deg(ts[i])}$이다.${goal === "CDY" ? ` 보각이므로 $${angle("CDY")}=${deg(180)}-${deg(ts[i])}=${deg(180 - ts[i])}$이다.` : ""}`,
      ),
      `거꾸로 이웃한 네 호 $${arc("AB")}$, $${arc("BC")}$, $${arc("CD")}$, $${arc("DA")}$의 중심각을 정한다. 앞의 두 각의 합은 $2${adc}$, 처음과 마지막의 합은 $${deg(2 * b)}$여야 한다.`,
      ...ts.map(
        (t) =>
          `$${adc}=${deg(t)}$일 때 네 각을 ${[t, t, 360 - t - 2 * b, 2 * b - t].map((v) => `$${deg(v)}$`).join(", ")}로 놓는다. 모두 양수이고 합은 $${deg(360)}$이다. $${deg(t)}+${deg(t)}=${deg(2 * t)}$, $${deg(t)}+${deg(2 * b - t)}=${deg(2 * b)}$로 맞는다.`,
      ),
      ...(left === "BAD"
        ? [`따라서 $${angle("BAD")}=${deg(180)}-${deg(b)}=${deg(m)}$이다.`]
        : left === "arcBCD"
          ? [
              `호 $${arc("BCD")}$의 중심각은 $${deg(360)}-${deg(2 * b)}=${deg(m)}$이다.`,
            ]
          : []),
      `각 경우에 $${pbc}$가 예각이므로 ${C}에서 직선 $${line("AB")}$에 내린 수선의 발은 ${B} 너머에 있다. 이 발이 $${segment("BP")}$의 중점이 되도록 ${P}를 잡으면 수직이등분선의 성질로 $${cp}=${cb}$이다.`,
      `이때 $${deg(short)}+${deg(b)}=${deg(turn)}$${both ? `이고 $${deg(long)}+${deg(b)}=${deg(360 - turn)}$의 나머지도 $${deg(360)}-${deg(360 - turn)}=${deg(turn)}$` : ""}이므로 $${pcd}$의 조건까지 맞는다.${right === "XCP" ? ` 그러므로 $${angle(right)}=${deg(180)}-${deg(turn)}=${deg(n)}$이다.` : ""} 따라서 가능한 값은 ${answer}이다.`,
    ],
    methods: [
      mark(
        goal === "ADC"
          ? `$${adc}=${pbc}=${bpc}$로 밑각과 구할 각을 연결한다.`
          : `$${adc}=${pbc}=${bpc}$이며 $${angle("CDY")}$는 이 밑각의 보각임을 보인다.`,
        `$${cp}=${cb}$에서 두 밑각이 같음을 밝힌다.`,
        `$${angle("ABC")}$와 $${adc}$의 합에서 이웃한 외각을 찾는다.`,
        `$${adc}$를 꼭지각 $${pcb}$와 같다고 본다.`,
      ),
      mark(
        `두 쪽의 위치를 밝혀 돌아간 각이 $${deg(turn)}$ 또는 $${deg(360 - turn)}$임을 보인다.`,
        `${P}와 ${D}가 직선 $${line("BC")}$의 반대쪽에 있음을 밝힌다.`,
        `$${ray("CD")}$에서 양쪽으로 $${deg(turn)}$씩 잰 뒤 ${B} 쪽의 각을 구한다.`,
        `반직선 $${ray("CB")}$가 반드시 작은 각 안에 있다고 본다.`,
      ),
      mark(
        `두 후보 $${short}$, $${long}$을 양 끝과 비교해 ${degrees(retained)}를 남긴다.`,
        `$x=${short}$에서 밑각 $${deg(ts[0])}$를 구한다.`,
        `두 밑각의 합이 양수이고 $${deg(180)}$보다 작은지 각 후보에서 조사한다.`,
        both
          ? `$${deg(long)}$가 둔각이라는 이유로 제외한다.`
          : `$${deg(long)}$를 삼각형의 내각으로 허용한다.`,
      ),
      mark(
        `네 호로 $${bcd}=${deg(b)}$를 만들고 ${P}의 존재와 $${pcd}$를 확인한다.`,
        `허용된 밑각이 예각이어서 ${P}를 잡을 수 있음을 설명한다.`,
        `이등변삼각형을 먼저 만들고 두 원주각에 맞도록 나머지 호를 정한다.`,
        `수선의 발이 ${B}의 어느 쪽에 있는지 확인하지 않고 ${P}를 잡는다.`,
      ),
    ],
  };
}

export const returnAngle = cyclic({
  id: "reasoning-m3-return-angle",
  title: "연장선 위의 점과 맞은편 꼭짓점의 각",
  difficulty: "심화중",
  geometryPoints: "ABCDPXY",
  insight:
    "연장한 변과 같은 길이 조건을 연결한 뒤 두 반직선 사이의 각을 어느 방향으로 재었는지 구별하고 원 위의 순서를 확인해야 한다.",
  cases: angles.map(make),
  solve(content, figure) {
    const {
      a,
      b,
      goal,
      values: [u, v],
    } = prompt.read(content, figure);
    const corner =
      a === "arcBAD"
        ? u / 2
        : a === "arcBCD"
          ? (360 - u) / 2
          : a === "BAD"
            ? 180 - u
            : u;
    const observed = b === "XCP" ? 180 - v : v;
    if (corner <= 0 || observed <= 0)
      throw new Error("주어진 호 또는 각의 범위 오류");
    if (corner >= 180 || observed >= 180) throw new Error("내각의 범위 오류");
    // The reported central angle can be odd. Twice the base angle
    // then lies on the half-degree grid, since the total turn is integral.
    // Check both rotations by measuring the sector avoiding B directly.
    const values: number[] = [];
    for (let twice = 0.5; twice < 180; twice += 0.5) {
      const outside = 180 - corner + twice;
      if (Math.min(outside, 360 - outside) !== observed) continue;
      // Half-arc AB must leave positive residual arcs BC, DA and CD.
      if (Math.max(0, corner + twice / 2 - 180) < Math.min(corner, twice / 2))
        values.push(goal === "ADC" ? twice / 2 : 180 - twice / 2);
    }
    return degrees(values);
  },
});
