import type { ReasoningCase } from "../types";
import {
  applicationSection,
  coefficient,
  factor,
  mark,
  medium,
  ratio,
  read,
  signed,
} from "../m2Bridge/common";
import { point, segment, sentence, triangle } from "../m2Medium/geometry";
import { numbers } from "../m2Medium/common";

// The last two fields are the printed speed or duration, not two speeds
// inferred from the run. The offset belongs to the outward-moving point.
const trips = [
  [12, 21, 10, 0, "B", "속력", 2, 3],
  [18, 12, 14, 0, "B", "P", 6, 4],
  [10, 18, 8, 0, "B", "Q", 2, 9],
  [25, 16, 14, 5, "B", "속력", 5, 2],
  [27, 18, 12, 3, "B", "P", 8, 3],
  [22, 24, 18, 6, "B", "Q", 4, 12],
  [15, 12, 10, 0, "A", "속력", 3, 2],
  [28, 18, 14, 0, "A", "P", 7, 3],
  [24, 18, 12, 0, "A", "Q", 4, 9],
  [8, 23, 18, 3, "A", "속력", 2, 4],
  [15, 35, 16, 5, "A", "P", 5, 5],
  [24, 22, 14, 7, "A", "Q", 4, 5],
] as const;
const [A, B, C, D, P, Q, M] = [..."ABCDPQM"].map(point);
const [AB, DC, AD, AM, MD, AP, DQ] = [
  "AB",
  "DC",
  "AD",
  "AM",
  "MD",
  "AP",
  "DQ",
].map(segment);
const shape = `사다리꼴 $${point("ABCD")}$에서 $${AB}\\parallel ${DC}$, $${AD}\\perp ${AB}$이다`;
const dimensions = (
  a: number | string,
  b: number | string,
  h: number | string,
) => `$${AB}=${a}$, $${DC}=${b}$, $${AD}=${h}$이다`;
function trip(out: boolean, offset: number | string) {
  const p = out
    ? offset
      ? `$${AP}=${offset}$인 변 $${AB}$ 위의 점`
      : `점 $${A}$`
    : `점 $${B}$`;
  const q = out
    ? `점 $${C}$`
    : offset
      ? `$${DQ}=${offset}$인 변 $${DC}$ 위의 점`
      : `점 $${D}$`;
  return `점 $${P}$는 ${p}에서 점 $${out ? B : A}$까지, 점 $${Q}$는 ${q}에서 점 $${out ? D : C}$까지 각각 변을 따라 움직인다`;
}
const motion =
  "두 점은 동시에 출발하여 각자 일정한 속력으로 움직이고 도착하면 멈춘다";
function rates(mode: string, u: number | string, v: number | string) {
  const first =
    mode === "P" ? `도착까지 $${u}$초가 걸리고` : `매초 $${u}$씩 움직이고`;
  const second =
    mode === "Q" ? `도착까지 $${v}$초가 걸린다` : `매초 $${v}$씩 움직인다`;
  return `점 $${P}$는 ${first}, 점 $${Q}$는 ${second}`;
}
const fixed = `변 $${AD}$의 양 끝 사이에 점 $${M}$을 고정했다`;
const condition = `출발부터 두 점이 모두 멈출 때까지 $${triangle("MPQ")}$의 넓이가 $s$인 순간이 세 번 이상 있다`;
const ask = `$${AM}$과 $s$를 구하고, 넓이가 $s$인 시간과 그렇지 않은 시간을 각각 초 단위로 구하여 그 이유를 설명하시오`;

function make([
  a,
  b,
  h,
  offset,
  end,
  mode,
  one,
  two,
]: (typeof trips)[number]): ReasoningCase {
  const out = end === "B",
    p = out ? offset : a,
    q = out ? b : offset;
  const distP = out ? a - p : a,
    distQ = out ? b : b - q;
  const u = mode === "P" ? distP / one : one,
    v = mode === "Q" ? distQ / two : two;
  const tp = distP / u,
    tq = distQ / v,
    t = Math.min(tp, tq),
    finish = Math.max(tp, tq);
  const x = (h * u) / (u + v),
    y = h - x;
  const area = (p * y + q * x) / 2;
  const dp = out ? u : -u,
    dq = out ? -v : v;
  const atStop = p + dp * t,
    otherStop = q + dq * t;
  const movingOut = tp < tq !== out;
  if (
    tp === tq ||
    ![u, v, tp, tq, x, area].every((n) => Number.isInteger(n) && n > 0)
  )
    throw Error("점의 거리와 시간을 확인하세요.");
  const time = (
    name: string,
    d: number,
    len: number,
    rate: number,
    seconds: number,
    seq: string,
  ) => {
    const path = len === d ? `$${d}$` : `$${len}-${offset}=${d}$`;
    const calc =
      mode === name
        ? `$${seconds}$초가 걸리므로 매초 $${d}\\div ${seconds}=${rate}$씩 움직인다`
        : `매초 $${rate}$씩 움직이므로 $${d}\\div ${rate}=${seconds}$초가 걸린다`;
    return `점 $${point(name)}$가 점 $${seq}$까지 가는 거리는 ${path}이다. ${calc}.`;
  };
  const path = (i: number, r: number) =>
    `${i || ""}${i && r > 0 ? "+" : ""}${coefficient(r)}t`;
  const first = tp < tq ? P : Q,
    last = tp < tq ? Q : P;
  const answer = `$${AM}=${x}$, $s=${area}$, 넓이가 $s$인 시간 $${t}$초, 그렇지 않은 시간 $${finish - t}$초`;
  const delta = out
    ? `${u}(${h}-x)-${coefficient(v)}x`
    : `${coefficient(v)}x-${u}(${h}-x)`;
  const rate = tp < tq ? x * dq : y * dp;
  return {
    parameters: { a, b, h, offset, end, mode, one, two },
    branch: movingOut ? "한 점이 멈춘 뒤 증가" : "한 점이 멈춘 뒤 감소",
    content: `${shape}. ${dimensions(a, b, h)}. ${trip(out, offset)}. ${motion}. ${rates(mode, one, two)}. ${fixed}. ${condition}. ${ask}.`,
    answer,
    steps: [
      `먼저 도착한 점은 멈추므로 그 뒤에는 두 길이 중 하나만 변한다. 두 점이 함께 움직일 때와 한 점만 움직일 때로 나누기 위해 먼저 도착 시각을 구한다.`,
      `${time("P", distP, a, u, tp, out ? B : A)} ${time("Q", distQ, b, v, tq, out ? D : C)} 따라서 $${t}$초 후에 점 $${first}$가 먼저 멈추고 $${finish}$초 후에 점 $${last}$가 멈춘다.`,
      `$${AM}=x$라 두면 $0<x<${h}$이고 $${MD}=${h}-x$이다. 두 점이 움직이는 변 $${AB}$, $${DC}$는 평행하고 그 사이의 거리는 $${h}$이다. 두 길이가 모두 양수일 때 두 선분을 평행한 두 변으로 하는 사다리꼴 $${point("APQD")}$의 넓이는 $(${AP}+${DQ})\\times ${h}\\div 2$이다.`,
      `여기에서 양쪽의 $${triangle("AMP")}$와 $${triangle("DMQ")}$를 빼면 $${triangle("MPQ")}$만 남는다. 구하려는 넓이를 $z$라 하면 $2z=${h}(${AP}+${DQ})-x${AP}-(${h}-x)${DQ}$이다. 같은 길이끼리 모으면 $2z=(${h}-x)${AP}+x${DQ}$이다. 한 밑변의 길이가 $0$이면 그에 딸린 넓이도 $0$이므로 같은 식이 성립한다.`,
      `두 점이 함께 움직이는 동안 출발 후 $t$초에 $${AP}=${path(p, dp)}$, $${DQ}=${path(q, dq)}$이다. 따라서 $2z$는 매초 $${delta}$만큼 일정하게 변한다.`,
      `점 $${first}$가 멈춘 뒤에는 $${tp < tq ? DQ : AP}$만 매초 $${Math.abs(tp < tq ? dq : dp)}$만큼 ${movingOut ? "늘어난다" : "줄어든다"}. 그 앞에 곱한 $${tp < tq ? "x" : `${h}-x`}$가 양수이므로 넓이는 계속 ${movingOut ? "커진다" : "작아진다"}. 이 구간에서 같은 넓이는 한 번밖에 나올 수 없다.`,
      `처음 구간에서도 넓이가 한 방향으로 변한다면 두 구간을 합쳐도 넓이가 $s$인 순간은 많아야 두 번이다. 경계는 한 번만 센다. 따라서 처음 구간의 넓이가 일정하고 그 값이 바로 $s$여야 한다.`,
      `처음 구간의 변화량이 $0$이므로 $${delta}=0$, 즉 $${u}(${h}-x)=${coefficient(v)}x$이다. 괄호를 풀면 $${u * h}-${coefficient(u)}x=${coefficient(v)}x$이므로 $${u + v}x=${u * h}$이다. 따라서 $x=${u * h}\\div ${u + v}=${x}$이고 $${MD}=${h}-${x}=${y}$이다.`,
      `실제로 $0<${x}<${h}$이고 $${u}\\times ${y}=${v}\\times ${x}=${u * y}$이므로 처음 구간의 두 변화량이 크기가 같고 방향이 반대이다. 처음 넓이는 $(${y}\\times ${p}+${x}\\times ${q})\\div 2=${area}$이다. $${t}$초 뒤에도 $${AP}=${p}${signed(dp)}\\times ${t}=${atStop}$, $${DQ}=${q}${signed(dq)}\\times ${t}=${otherStop}$이므로 넓이는 $(${y}\\times ${atStop}+${x}\\times ${otherStop})\\div 2=${area}$이다.`,
      `그러므로 처음 $${t}$초 동안은 어느 세 시각을 골라도 넓이가 $${area}$이다. 그 뒤에는 $2z$가 매초 $${tp < tq ? x : y}\\times ${factor(tp < tq ? dq : dp)}=${rate}$만큼 변해 이 넓이가 다시 나오지 않는다. 남은 시간은 $${finish}-${t}=${finish - t}$초이다. 따라서 답은 ${answer}이다.`,
    ],

    methods: [
      mark(
        `각각 $${tp}$초와 $${tq}$초에 멈춤을 구하고, 두 삼각형을 빼어 $2z=(${h}-x)${AP}+x${DQ}$를 얻었다.`,
        `사다리꼴에서 빼야 하는 두 삼각형의 높이를 $x$와 $${h}-x$로 나타내고 점 $${P}$가 $${distP}$만큼 움직임을 밝혔다.`,
        `점 $${P}$가 점 $${A}$에 있을 때 넓이가 $x${DQ}\\div 2$임을 보이고, 점 $${P}$를 옮기면 $${triangle("APQ")}$의 넓이에서 $${triangle("APM")}$의 넓이를 뺀 $(${h}-x)${AP}\\div 2$만큼 커짐을 보였다.`,
        `양쪽에서 빼는 두 삼각형의 높이를 서로 바꾸어 $${AP}$에 $${h}-x$ 대신 $x$를 곱했다.`,
      ),
      mark(
        `나중 $${finish - t}$초 동안 넓이가 일정할 수 없음을 밝히고 처음 $${t}$초의 변화량이 $0$이어야 함을 보였다.`,
        `한 점만 움직일 때 $${tp < tq ? DQ : AP}$의 변화 방향이 일정함을 밝혔다.`,
        `나중 구간에서 같은 넓이는 한 번뿐이므로 처음 $${t}$초 안의 서로 다른 두 시각에서 넓이가 같음을 이용했다. 두 식을 빼서 $${delta}=0$을 얻었다.`,
        `점 $${first}$가 멈춘 $${t}$초를 두 구간에서 한 번씩 세어 서로 다른 두 시각으로 보았다.`,
      ),
      mark(
        `$${AM}=${x}$일 때 처음 넓이 $${area}$가 유지됨을 보이고 이후에는 계속 ${movingOut ? "증가" : "감소"}함을 확인했다.`,
        `변화량이 $0$인 식으로 $${AM}=${x}$를 구했다.`,
        `처음과 $${t}$초 뒤의 두 넓이를 같게 놓아 $${AM}:${MD}=${u}:${v}$를 구한 뒤, 두 점이 멈출 때의 넓이와 $${area}$를 비교했다.`,
        `전체 $${finish}$초 동안 처음 두 점의 속력이 그대로 유지된다고 보아 $${finish - t}$초를 구분하지 않았다.`,
      ),
    ],
  };
}

export const fixedPoint = medium({
  id: "reasoning-m2-context-fixed-point",
  section: applicationSection,
  title: "사다리꼴의 두 변 위를 움직이는 점",
  geometryPoints: "ABCDPQM",
  insight:
    "두 점이 움직여도 두 넓이의 변화가 서로 상쇄될 수 있다. 점이 멈추기 전후에 같은 넓이가 몇 번 나올 수 있는지로 고정된 점의 위치를 결정한다.",
  cases: trips.map(make),
  solve(content, figure) {
    const [, [size], [way], , [pace]] = read(
      content,
      figure,
      shape,
      sentence(dimensions("#", "#", "#")),
      sentence(
        ...[true, false].flatMap((dir) => [trip(dir, 0), trip(dir, "#")]),
      ),
      motion,
      sentence(...["속력", "P", "Q"].map((kind) => rates(kind, "#", "#"))),
      fixed,
      condition,
      ask,
    );
    const [a, b, h] = numbers(size),
      [offset = 0] = numbers(way),
      [one, two] = numbers(pace);
    const out = way.includes(`점 $${B}$까지`);
    if (offset >= (out ? a : b) || a === b)
      throw Error("사다리꼴과 출발점의 위치를 확인하세요.");
    const start = out ? [offset, b] : [a, offset],
      end = out ? [a, 0] : [0, b];
    const [left, right] = pace.split(", ");
    const changes = end.map((e, i) => e - start[i]);
    // Compare the two whole travel times in the same units. Multiply the
    // area change for M=A and M=D by their common time denominator.
    const unit = one * two;
    const tp = left.includes("도착") ? unit * one : Math.abs(changes[0]) * two;
    const tq = right.includes("도착") ? unit * two : Math.abs(changes[1]) * one;
    if (tp === tq) throw Error("서로 다른 두 도착 시각이 필요합니다.");
    const atA = Math.abs(changes[0] * tq),
      atD = Math.abs(changes[1] * tp);
    const den = atA + atD;
    const level = h * (atD * start[0] + atA * start[1]);
    return `$${AM}=${ratio(h * atA, den)}$, $s=${ratio(level, 2 * den)}$, 넓이가 $s$인 시간 $${ratio(Math.min(tp, tq), unit)}$초, 그렇지 않은 시간 $${ratio(Math.abs(tp - tq), unit)}$초`;
  },
});
