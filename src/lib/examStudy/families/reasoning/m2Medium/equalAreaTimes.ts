import type { ReasoningCase } from "../types";
import { fraction, mark, medium, numbers, read } from "./common";
import { point, segment, sentence, triangle } from "./geometry";

const trips = [
  [10, 12, 2, 4, "C", "AB", "차", 11],
  [20, 32, 4, 2, "D", "AB", "차", 13],
  [24, 32, 2, 4, "C", "DC", "차", 21],
  [14, 18, 6, 2, "D", "DC", "차", 11],
  [24, 30, 6, 3, "C", "AB", "합", 15],
  [6, 32, 4, 2, "D", "AB", "합", 24],
  [24, 20, 4, 2, "C", "DC", "합", 18],
  [8, 24, 6, 2, "D", "DC", "합", 14],
  [22, 24, 2, 8, "C", "AB", "배", 3],
  [18, 24, 3, 6, "D", "AB", "배", 2],
  [14, 20, 2, 4, "C", "DC", "배", 5],
  [14, 24, 4, 2, "D", "DC", "배", 3],
] as const;

const A = point("A"),
  B = point("B"),
  C = point("C"),
  D = point("D"),
  P = point("P");
const AB = segment("AB"),
  AD = segment("AD"),
  DC = segment("DC"),
  CB = segment("CB");
const route = `점 $${P}$가 점 $${A}$에서 출발하여 세 변을 따라 점 $${D}$, 점 $${C}$를 차례로 지나 점 $${B}$에 도착하며 각 변에서 속력은 일정하다`;
const ask =
  "두 시각과 넓이 $s$를 구하고, 조건에 맞는 시각이 이 둘뿐인 이유를 설명하시오";

function make([
  w,
  h,
  a,
  b,
  turn,
  base,
  record,
  k,
]: (typeof trips)[number]): ReasoningCase {
  const middle = turn === "C" ? a : b;
  const firstLeg = h / a,
    secondLeg = w / middle,
    lastLeg = h / b;
  const T = firstLeg + secondLeg + lastLeg;
  const speed =
    turn === "C"
      ? `두 변 $${AD}$, $${DC}$에서는 매초 $${a}$씩, 변 $${CB}$에서는 매초 $${b}$씩 움직인다`
      : `변 $${AD}$에서는 매초 $${a}$씩, 두 변 $${DC}$, $${CB}$에서는 매초 $${b}$씩 움직인다`;
  const gap = record === "차",
    sum = record === "합";
  const secondExpr = gap ? `x+${k}` : sum ? `${k}-x` : `${k}x`;
  const clue = gap
    ? `두 시각의 차는 $${k}$초이다`
    : sum
      ? `두 시각의 합은 $${k}$초이다`
      : `나중 시각은 처음 시각의 $${k}$배이다`;
  const coef = gap ? a + b : sum ? a - b : a + b * k;
  const rhs = b * (record === "배" ? T : T - k);
  const x = rhs / coef;
  const later = gap ? x + k : sum ? k - x : k * x;
  const fromAB = a * x;
  const height = base === "AB" ? fromAB : h - fromAB;
  const S = (w * height) / 2;
  const fixed = segment(base);
  const check = gap
    ? `${later}-${x}=${k}`
    : sum
      ? `${later}+${x}=${k}`
      : `${x}\\times ${k}=${later}`;
  const expanded =
    record === "배"
      ? `${b}(${T}-${k}x)=${rhs}-${b * k}x`
      : `${b}(${T}-${k}${gap ? "-" : "+"}x)=${b}(${T - k}${gap ? "-" : "+"}x)=${rhs}${gap ? "-" : "+"}${b}x`;
  const answer = `출발 후 $${x}$초와 $${later}$초, 넓이 $${S}$`;
  const fromLine = `변 $${AB}$까지의 거리`;
  return {
    parameters: { w, h, a, b, turn, base, record, k },
    branch: gap
      ? "두 시각의 차로 복원"
      : sum
        ? "두 시각의 합으로 복원"
        : "두 시각의 배수로 복원",
    content: `직사각형 $${point("ABCD")}$에서 $${AB}=${w}$, $${AD}=${h}$이다. ${route}. ${speed}. 출발한 뒤부터 도착하기 전까지 $${triangle(base + "P")}$의 넓이가 어떤 양수 $s$와 같아지는 때가 정확히 두 번 있다. 출발한 순간부터 지난 시간을 초로 나타낼 때 ${clue}. ${ask}.`,
    answer,
    steps: [
      `밑변 $${fixed}$의 길이가 $${w}$로 일정하므로 두 넓이가 같으려면 높이가 같아야 한다. ${base === "AB" ? `높이는 점 $${P}$에서 ${fromLine}이다.` : `두 평행한 변 사이의 거리가 $${h}$이므로 높이는 $${h}$에서 점 $${P}$에서 ${fromLine}를 뺀 값이다.`} 따라서 두 시각에 점 $${P}$에서 ${fromLine}가 같다.`,
      `변 $${DC}$ 위에서는 ${fromLine}가 항상 $${h}$이다. ${base === "AB" ? "이때의 넓이는 움직이는 동안 계속 같아서 정확히 두 번이라는 조건에 맞지 않는다." : "세 점이 한 직선 위에 있게 되므로 양의 넓이가 나올 수 없다."} 변 $${AD}$ 위에서는 이 거리가 계속 늘고, 변 $${CB}$ 위에서는 계속 줄어드므로 처음은 변 $${AD}$ 위에서, 나중은 변 $${CB}$ 위에서 한 번씩이어야 한다.`,
      `직사각형에서 마주 보는 변의 길이는 같다. 세 변을 지나는 데 각각 $${h}\\div ${a}=${firstLeg}$초, $${w}\\div ${middle}=${secondLeg}$초, $${h}\\div ${b}=${lastLeg}$초가 걸리므로 도착 시각은 $${firstLeg}+${secondLeg}+${lastLeg}=${T}$초이다.`,
      `처음 시각을 $x$초라 놓으면 ${gap ? "두 시각의 차가" : sum ? "두 시각의 합이" : "나중 시각이 처음 시각의"} $${k}$${record === "배" ? "배" : "초"}이므로 나중 시각은 $${secondExpr}$초이다. 처음에는 출발한 뒤 $x$초 동안 간 거리가 곧 ${fromLine}이므로 그 값은 $${a}x$이다.`,
      `나중에는 점 $${B}$까지 남은 거리가 곧 ${fromLine}이다. 도착까지 남은 시간은 $${T}-(${secondExpr})$초이므로 이 거리는 $${expanded}$이다.`,
      `두 거리를 같게 놓으면 $${a}x=${rhs}${sum ? "+" : "-"}${record === "배" ? b * k : b}x$이다. $x$가 있는 항을 왼쪽으로 모으면 $${coef}x=${rhs}$이므로 $x=${rhs}\\div ${coef}=${x}$이다. 나중 시각은 $${gap ? `${x}+${k}` : sum ? `${k}-${x}` : `${k}\\times ${x}`}=${later}$초이다.`,
      `실제로 $0<${x}<${firstLeg}$이고 $${firstLeg}+${secondLeg}=${firstLeg + secondLeg}<${later}<${T}$이므로 각각 처음 변과 마지막 변 위에 있다. $${check}$이므로 시각의 조건도 맞는다. ${fromLine}는 처음에 $${a}\\times ${x}=${fromAB}$이고 나중에도 $${b}\\times (${T}-${later})=${b}\\times ${T - later}=${fromAB}$로 같다.`,
      `두 경우 모두 밑변 $${fixed}$에 대한 높이는 $${base === "AB" ? height : `${h}-${fromAB}=${height}`}$이므로 $s=${w}\\times ${height}\\div 2=${S}$이다. 이 높이는 처음 변과 마지막 변에서만 한 번씩 나타난다. 따라서 답은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `밑변 $${fixed}$의 길이가 일정하고 두 시각의 높이가 같아야 함을 밝혀 서로 다른 두 변 $${AD}$, $${CB}$를 골랐다.`,
        `점 $${P}$가 변 $${DC}$ 위에 있을 때 넓이가 변하지 않음을 확인했다.`,
        `변 $${AB}$에 평행한 선분을 그어 같은 높이의 두 점이 어느 변 위에 있는지 밝혔다.`,
        base === "AB"
          ? "가장 큰 넓이를 양쪽 꼭짓점에서만 갖는다고 보았다."
          : "세 점이 나란히 놓이는 동안에도 양의 넓이를 갖는다고 보았다.",
      ),
      mark(
        `도착까지 $${T}$초가 걸림을 구하고, 처음 이동한 거리와 나중에 남은 거리를 비교해 $${coef}x=${rhs}$를 얻었다.`,
        `처음 시각을 $x$초로 놓고 나중 시각이 $${secondExpr}$초임을 나타냈다.`,
        `변 $${DC}$까지의 거리를 $u$라 놓고 두 시각을 각각 $${firstLeg}-\\frac{u}{${a}}$, $${firstLeg + secondLeg}+\\frac{u}{${b}}$로 나타내어 시각의 조건을 적용했다.`,
        `마지막 변에서 남은 거리를 구할 때 도착까지 남은 시간 대신 출발부터 지난 시간에 $${b}$을 곱했다.`,
      ),
      mark(
        `$${x}$초와 $${later}$초에 위치와 시각 조건을 확인하고 공통인 높이 $${height}$에서 넓이 $${S}$를 구했다.`,
        `두 시각에 ${fromLine}가 $${fromAB}$임을 구했다.`,
        `변마다 밑변 $${fixed}$에 대한 높이를 시간의 식으로 나타내고 각 시각을 대입해 넓이가 $${S}$임을 확인했다.`,
        base === "AB"
          ? `높이를 $${h}$로 고정하여 점 $${P}$의 이동을 반영하지 않았다.`
          : `밑변이 $${DC}$인데 변 $${AB}$까지의 거리를 높이로 사용했다.`,
      ),
    ],
  };
}

export const equalAreaTimes = medium({
  id: "reasoning-m2-equal-area-times",
  title: "세 변을 따라 움직일 때 같은 넓이가 되는 두 시각",
  section: "일차함수의 활용(속력, 도형, 기타)",
  geometryPoints: "ABCDP",
  insight:
    "고정된 밑변에 대한 높이가 일정한 구간을 제외하고 처음에 간 거리와 나중에 남은 거리를 시간의 식으로 나타내야 한다. 속력이 바뀌므로 두 시각을 도착 시각의 절반을 기준으로 짝지을 수 없다.",
  cases: trips.map(make),
  solve(content, figure) {
    const [[size], , [speed], [shape], [clue]] = read(
      content,
      figure,
      sentence(`직사각형 $${point("ABCD")}$에서 $${AB}=#$, $${AD}=#$이다`),
      route,
      sentence(
        `두 변 $${AD}$, $${DC}$에서는 매초 $#$씩, 변 $${CB}$에서는 매초 $#$씩 움직인다`,
        `변 $${AD}$에서는 매초 $#$씩, 두 변 $${DC}$, $${CB}$에서는 매초 $#$씩 움직인다`,
      ),
      sentence(
        ...["ABP", "DCP"].map(
          (v) =>
            `출발한 뒤부터 도착하기 전까지 $${triangle(v)}$의 넓이가 어떤 양수 $s$와 같아지는 때가 정확히 두 번 있다`,
        ),
      ),
      sentence(
        ...[
          "두 시각의 차는 $#$초이다",
          "두 시각의 합은 $#$초이다",
          "나중 시각은 처음 시각의 $#$배이다",
        ].map((v) => `출발한 순간부터 지난 시간을 초로 나타낼 때 ${v}`),
      ),
      ask,
    );
    const [w, h] = numbers(size),
      [a, b] = numbers(speed),
      [k] = numbers(clue);
    // Use units of 1/(ab) second so that the time at each corner is integral.
    // For a fraction of the way from AB to DC the two times interpolate from
    // the outer pair A,B towards D,C. So does the timing error.
    const ticks = a * b;
    const atD = h * b,
      atC = atD + w * (speed.startsWith("두 변") ? b : a);
    const end = atC + h * a;
    function error(early: number, late: number) {
      if (clue.includes("합은")) return early + late - ticks * k;
      if (clue.includes("차는")) return late - early - ticks * k;
      return late - early * k;
    }
    const atAB = error(0, end),
      atDC = error(atD, atC);
    if (atAB * atDC >= 0)
      throw Error("서로 다른 두 시각을 하나의 짝으로 정할 수 없습니다.");
    const before = Math.abs(atAB),
      after = Math.abs(atDC),
      den = before + after;
    const early = fraction(atD * before, ticks * den);
    const late = fraction(end * after + atC * before, ticks * den);
    const area = fraction(
      w * h * (shape.includes(triangle("ABP")) ? before : after),
      2 * den,
    );
    return `출발 후 $${early}$초와 $${late}$초, 넓이 $${area}$`;
  },
});
