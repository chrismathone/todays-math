import type { ReasoningCase } from "../types";
import {
  angle,
  deg,
  line,
  list,
  mark,
  point,
  questions,
  rangeFamily,
  ray,
  roman,
  segment,
} from "./shared";

const [A, B, C, Q, H] = [..."ABCQH"].map(point);
const [ab, ac, ad, bc, bq, cq, ch, aq] = [
  "AB",
  "AC",
  "AD",
  "BC",
  "BQ",
  "CQ",
  "CH",
  "AQ",
].map(segment);
const [x, y, diag] = ["BAP", "DAP", "BAC"].map(angle);
const views = {
  both: `${deg(30)}<${x}<${deg(60)}`,
  low: `${deg(30)}<${x}<${y}`,
  high: `${y}<${x},\\quad \\sin${x}\\le \\frac{4}{5}`,
};
const givens = {
  sides: `$${ab}=#$, $${ad}=#$`,
  perimeter: `$${ab}=#$이고 둘레는 $#$`,
  area: `$${ad}=#$이고 넓이는 $#$`,
  diagonal: `$${ad}=#$이고 $${ac}^2=#$`,
};
const prompt = questions(
  ["both", "low", "high"],
  ["sides", "perimeter", "area", "diagonal"],
  ["counts"],
  (view, measure) =>
    `직사각형 $${roman("ABCD")}$에서 ${givens[measure]}이다. $${angle("BAD")}$의 내부에 점 ${point("P")}를 잡아 $${views[view]}$가 되게 한다. ${C}에서 직선 $${line("AP")}$까지의 거리가 자연수 $d$이다. $${x}$의 크기가 한 가지인 $d$와 두 가지인 $d$를 각각 모두 구하고 그 이유를 설명하시오.`,
);
const sides = [
  [13, 10],
  [12, 13],
  [14, 12],
  [14, 15],
  [15, 10],
  [17, 15],
  [18, 13],
  [22, 19],
  [33, 39],
  [31, 33],
  [28, 34],
  [16, 18],
] as const;

function endpoint(degrees: number, a: number, b: number, isLow: boolean) {
  const twice = isLow ? "2v" : "-2v";
  // Each positive endpoint distance is (m sqrt(r) - n)/2.
  const m = degrees === 30 ? b : degrees === 60 ? a : Math.abs(a - b);
  const r = degrees === 45 ? 2 : 3,
    n = degrees === 30 ? a : degrees === 60 ? b : 0;
  const t = Math.floor((m * Math.sqrt(r) - n) / 2);
  const lo = 2 * t + n,
    hi = lo + 2;
  if (!t || lo * lo >= m * m * r || hi * hi <= m * m * r)
    throw Error("거리의 양 끝값을 확인해야 합니다.");
  const root = `${m}\\sqrt{${r}}`;
  const doubled =
    degrees === 30
      ? `${b}\\sqrt{3}-${a}`
      : degrees === 60
        ? `${a}\\sqrt{3}-${b}`
        : `(${Math.max(a, b)}-${Math.min(a, b)})\\sqrt{2}=${root}`;
  return {
    t,
    work: [
      `$x=${deg(degrees)}$이면 ${degrees === 30 ? `$\\cos x=\\frac{\\sqrt{3}}{2}$, $\\sin x=\\frac{1}{2}$` : degrees === 60 ? `$\\cos x=\\frac{1}{2}$, $\\sin x=\\frac{\\sqrt{3}}{2}$` : `$\\sin x=\\cos x=\\frac{\\sqrt{2}}{2}$`}이므로 $${twice}=${doubled}$이다.`,
      `$(${root})^2=${m * m}\\times ${r}=${m * m * r}$이다. $${lo}^2=${lo * lo}<${m * m * r}<${hi * hi}=${hi}^2$이므로 $${lo}<${root}<${hi}$이다. ${n ? `각 변에서 $${n}$을 빼면 ` : "따라서 "}$${2 * t}<${twice}<${2 * t + 2}$이므로 $${t}<${isLow ? "v" : "-v"}<${t + 1}$이다.`,
    ],
  };
}

function make([a, b]: (typeof sides)[number], i: number): ReasoningCase {
  const { a: view, b: measure, print } = prompt.at(i);
  const [low, high] =
    view === "both" ? [30, 60] : view === "low" ? [30, 45] : [45, 60];
  const closed = view === "high";
  const cap = (4 * a - 3 * b) / 5;
  const lo = endpoint(low, a, b, true);
  const hi = closed
    ? {
        t: cap,
        work: [
          `$x=z$이면 $\\sin z=\\frac{4}{5}$이다. 직각삼각형에서 빗변과 한 직각변이 $5$, $4$이면 나머지는 $\\sqrt{5^2-4^2}=\\sqrt{25-16}=\\sqrt{9}=3$이다. 따라서 $\\cos z=\\frac{3}{5}$이다.`,
          `이때 $5v=3\\times ${b}-4\\times ${a}=${3 * b}-${4 * a}=-${5 * cap}$이다. 따라서 $-v=${5 * cap}\\div 5=${cap}$이다.`,
        ],
      }
    : endpoint(high, a, b, false);
  if (
    lo.t === hi.t ||
    (low === 45 ? b < a : 3 * b * b <= a * a) ||
    (closed
      ? !Number.isInteger(cap) || cap < 1
      : high === 45
        ? a < b
        : 3 * a * a <= b * b)
  )
    throw Error("대각선이 각의 범위에 들어야 합니다.");
  const start = Math.min(lo.t, hi.t),
    end = Math.max(lo.t, hi.t);
  const positiveTo = (max: number) =>
    max === 1 ? "d=1" : `1\\le d\\le ${max}`;
  const one = list(
      Array.from({ length: end - start }, (_, i) => start + i + 1),
    ),
    two = list(Array.from({ length: start }, (_, i) => i + 1));
  const answer = `한 가지일 때 ${one}, 두 가지일 때 ${two}`;
  const p = 2 * (a + b),
    s = a * b,
    d2 = a * a + b * b;
  const values: Record<string, number> = {
    sides: { ab: a, ad: b },
    perimeter: { ab: a, perimeter: p },
    area: { ad: b, area: s },
    diagonal: { ad: b, diagonalSquared: d2 },
  }[measure];
  const restore = {
    sides: `$${bc}=${ad}=${b}$이다.`,
    perimeter: `$${bc}=${p}\\div 2-${a}=${a + b}-${a}=${b}$이다.`,
    area: `$${ab}=${s}\\div ${b}=${a}$, $${bc}=${b}$이다.`,
    diagonal: `$${bc}=${b}$, $${ab}^2=${d2}-${b}^2=${d2}-${b * b}=${a * a}$이므로 $${ab}=${a}$이다.`,
  }[measure];
  const interval =
    view === "both"
      ? `$${deg(30)}<x<${deg(60)}$이다.`
      : view === "low"
        ? `$x<${deg(90)}-x$에서 $2x<${deg(90)}$, 곧 $${deg(30)}<x<${deg(45)}$이다.`
        : `$${deg(90)}-x<x$에서 $2x>${deg(90)}$, $x>${deg(45)}$이다. $\\sin z=\\frac{4}{5}$인 예각을 $z$라 하면 사인값은 예각이 커질수록 커지므로 $x\\le z$이다.`;
  return {
    parameters: { ...values, angleRange: views[view] },
    branch: lo.t < hi.t ? "큰 각 쪽에만 남는 거리" : "작은 각 쪽에만 남는 거리",
    content: print(...Object.values(values)),
    answer,
    steps: [
      `직선 $${line("AP")}$가 ${C}를 지날 때 거리는 $0$이므로 대각선 양쪽을 나눈다. ${restore} $${x}=x$로 놓으면 $${y}=${deg(90)}-x$이므로 ${interval}`,
      `$${ray("AP")}$와 $${ray("BC")}$의 교점을 ${Q}라 한다. 삼각형 $${roman("ABQ")}$에서 $${bq}\\div ${aq}=\\sin x$, $${ab}\\div ${aq}=\\cos x$이므로 $${bq}\\cos x=${ab}\\sin x$이다.`,
      `${C}에서 직선 $${line("AP")}$에 내린 수선의 발을 ${H}라 한다. $${cq}$와 직선이 이루는 예각은 $${deg(90)}-x$이므로 $${angle("QCH")}=x$이다. 따라서 $${ch}=${cq}\\cos x$이다.`,
      `$${cq}=|${b}-${bq}|$이다. $v=(${b}-${bq})\\cos x=${b}\\cos x-${a}\\sin x$라 놓으면 $d=|v|$이다. ${Q}가 ${B}와 ${C} 사이이면 $v>0$, ${C} 너머이면 $v<0$이다. ${closed ? `$${deg(45)}$는 제외하고 $z$는 포함하므로 두 경계에서의 거리를 구한다.` : "두 끝각은 제외하되 그때의 거리를 비교한다."}`,
      ...lo.work,
      ...hi.work,
      `두 끝에서 ${Q}가 각각 ${C}의 앞과 뒤에 있으므로 $${deg(low)}<${diag}<${closed ? "z" : deg(high)}$이다. 대각선과 반직선 $${ray("AP")}$가 이루는 각 $u$는 예각이다. 따라서 ${H}는 이 반직선 위에 있고 $d=${ac}\\sin u$이다. 예각에서 사인값은 각과 함께 커지므로 각 방향에서 같은 거리는 한 번만 나온다.`,
      `한쪽 끝의 거리보다 작은 양수 $d$는 $${ac}$보다도 작다. 그쪽에 빗변 $${ac}$, $${ch}=d$인 직각삼각형을 만들면 $u$도 끝까지의 각보다 작아 직선 $${line("AH")}$가 조건에 맞는다. ${closed ? `또 $x=z$에서 $d=${cap}$도 가능하다. ` : ""}따라서 작은 각 쪽은 $${positiveTo(lo.t)}$, 큰 각 쪽은 $${positiveTo(hi.t)}$이다.`,
      `$${positiveTo(start)}$이면 양쪽 모두, $${start}<d\\le ${end}$이면 ${lo.t < hi.t ? "큰" : "작은"} 각 쪽만 가능하고 그보다 큰 자연수는 불가능하다. 따라서 답은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `$${bc}=${b}$와 $${ab}=${a}$를 이용해 대각선이 두 끝각 사이에 있음을 보였다.`,
        `$\\tan${diag}=${b}\\div ${a}$를 구했다.`,
        `대각선의 사인값을 두 끝각의 사인값과 비교했다.`,
        `대각선이 언제나 $${deg(45)}$의 각을 만든다고 했다.`,
      ),
      mark(
        `교점의 위치에 따라 $${b}\\cos x-${a}\\sin x$ 또는 그 반대 부호가 거리임을 보였다.`,
        `$${cq}$와 수선의 길이의 비를 구했다.`,
        `두 직각삼각형의 넓이의 차로 수선의 길이를 구했다.`,
        `두 위치 모두 $${cq}=${b}-${bq}$로 놓았다.`,
      ),
      mark(
        `두 경계에서 등호의 허용 여부까지 따져 가능한 자연수 거리의 최댓값이 각각 $${lo.t}$, $${hi.t}$임을 보였다.`,
        `한쪽에서 근호를 포함한 거리의 값을 구했다.`,
        `거리의 제곱을 연속한 두 자연수의 제곱과 직접 비교했다.`,
        closed
          ? `$x=z$가 허용되는데도 $d=${cap}$인 쪽을 제외했다.`
          : `근삿값을 반올림한 수까지 모두 가능하다고 했다.`,
      ),
      mark(
        `양쪽에 직각삼각형을 만들고 $${start}$와 $${start + 1}$에서 경우의 수가 바뀌는 까닭을 밝혔다.`,
        `$${start + 1}$이 가능한 쪽을 맞게 골랐다.`,
        `중심이 ${C}이고 반지름이 $d$인 원에 ${A}에서 그은 두 접선을 비교했다.`,
        `대각선의 양쪽에 항상 두 직선이 가능하다고 했다.`,
      ),
    ],
  };
}

export const cornerLines = rangeFamily({
  id: "reasoning-m3-range-corner-lines",
  section: "삼각비의 값",
  difficulty: "심화상",
  geometryPoints: "ABCDPHQ",
  title: "직사각형의 꼭짓점을 지나는 직선",
  insight:
    "대각선 양쪽의 거리 변화를 따로 밝혀 두 경계를 비교하고 각 거리마다 직선을 실제로 그을 수 있는지 증명해야 한다.",
  cases: sides.map(make),
  solve(content, figure) {
    const {
      a: view,
      b: measure,
      values: [m, n],
    } = prompt.read(content, figure);
    const [width, height] =
      measure === "sides"
        ? [m, n]
        : measure === "perimeter"
          ? [m, n / 2 - m]
          : measure === "area"
            ? [n / m, m]
            : [Math.sqrt(n - m * m), m];
    if (!(width > 0 && height > 0))
      throw Error("직사각형의 길이를 확인해야 합니다.");
    // For each possible distance, search tangents t=BQ/AB. From the
    // right triangles, (BC-AB·t)^2 = d²(1+t²). Count its distinct
    // positive roots in the printed angle window, including the case
    // where the quadratic term vanishes.
    const low = view === "high" ? 1 : 1 / Math.sqrt(3);
    const high = view === "low" ? 1 : view === "high" ? 4 / 3 : Math.sqrt(3);
    const one: number[] = [],
      two: number[] = [];
    for (let d = 1; d < Math.hypot(width, height); d++) {
      const a = width ** 2 - d ** 2,
        b = width * height,
        c = height ** 2 - d ** 2;
      const root = d * Math.sqrt(width ** 2 + height ** 2 - d ** 2);
      const candidates = [c / (b + root)];
      if (a !== 0) candidates.push((b + root) / a);
      const count = candidates.filter(
        (t) =>
          low + 1e-10 < t &&
          (view === "high" ? t <= high + 1e-10 : t < high - 1e-10),
      ).length;
      if (count === 1) one.push(d);
      if (count === 2) two.push(d);
    }
    if (!one.length && !two.length)
      throw Error("가능한 자연수 거리가 없습니다.");
    return `한 가지일 때 ${list(one) || "없음"}, 두 가지일 때 ${list(two) || "없음"}`;
  },
});
