import { advanced } from "../m1Bridge/advanced";
import { mark, read } from "../m1Medium/shared";
import type { ReasoningCase } from "../types";

const point = (name: string) => `\\mathrm{${name}}`;
const segment = (name: string) => `$\\overline{${point(name)}}$`;
const ray = (name: string) => `반직선 $\\overrightarrow{${point(name)}}$`;
const angle = (name: string) => `\\angle ${point(name)}`;
const degree = (n: number) => `$${n}^\\circ$`;
const landing = (side: number) =>
  side === 0
    ? `꼭짓점 $${point("A")}$`
    : `변 ${segment(side > 0 ? "AB" : "AC")}의 양 끝점 사이`;
const closer = (m: number, n: number) =>
  m === n ? "두 차가 같다" : `${ray(m < n ? "DM" : "DN")} 쪽의 차가 더 작다`;
const result = (m: number, n: number) =>
  `${ray("DM")}은 ${landing(m)}, ${ray("DN")}은 ${landing(n)}. ${closer(Math.abs(m), Math.abs(n))}.`;

function make(b: number, h: number, gap: number, shift: number): ReasoningCase {
  const target = 90 + h;
  const a = target - b;
  const u = h + shift;
  const v = u + gap;
  const m = 90 + u;
  const n = 90 + v;
  const answer = result(m - target, n - target);
  return {
    parameters: { b, h, gap, shift },
    branch: [Math.sign(m - target), Math.sign(n - target)].join(","),
    content: `삼각형 $${point("ABC")}$의 변 ${segment("BC")}에서 양 끝점 사이에 점 $${point("D")}$를 잡는다. $${angle("ABC")}=${b}^\\circ$, $${angle("BAD")}=${a}^\\circ$이다. 직선 $\\overleftrightarrow{${point("BC")}}$에 대하여 점 $${point("A")}$와 같은 쪽에 ${ray("DE")}와 ${ray("DF")}를 $${angle("CDE")}=${u}^\\circ$, $${angle("CDF")}=${v}^\\circ$가 되도록 그린다. 이 둘에 각각 수직인 ${ray("DM")}과 ${ray("DN")}도 점 $${point("A")}$와 같은 쪽에 그린다.\n\n${ray("DM")}과 ${ray("DN")}은 점 $${point("D")}$를 지난 뒤 삼각형의 둘레와 각각 어디에서 만나는지 쓰시오. 두 방향 각각이 ${ray("DC")}와 이루는 각의 크기를 $${angle("CDA")}$와 비교할 때, 어느 쪽의 차가 더 작은지도 구하시오. 차는 큰 각에서 작은 각을 뺀 값으로 한다. 두 차가 같으면 그 사실을 쓰고, 풀이의 근거를 제시하시오.`,
    answer,
    steps: [
      `$${angle("CDA")}$는 삼각형 $${point("ABD")}$의 꼭짓점 $${point("D")}$에서의 외각이다. 이 외각과 이웃하지 않는 두 내각은 $${angle("ABD")} = ${angle("ABC")}$와 $${angle("BAD")}$이다. 따라서 $${angle("CDA")}=${b}^\\circ+${a}^\\circ=${target}^\\circ$이다.`,
      `점 $${point("A")}$가 있는 쪽의 반평면에서 ${ray("DC")}부터 방향을 재면 ${ray("DE")}, ${ray("DF")}의 방향은 ${degree(u)}, ${degree(v)}이다. 각각에 수직인 두 방향은 직각만큼 떨어져 있다. 두 각에서 각각 $90^\\circ$를 빼면 음수가 되므로 그쪽 방향은 반평면을 벗어난다. 따라서 $${angle("CDM")}=${u}^\\circ+90^\\circ=${m}^\\circ$이고 $${angle("CDN")}=${v}^\\circ+90^\\circ=${n}^\\circ$이다.`,
      `${ray("DA")}는 삼각형을 두 부분으로 나눈다. ${ray("DC")}에서 잰 각이 ${degree(target)}보다 작으면 삼각형 $${point("ADC")}$ 안으로 들어가 변 ${segment("AC")}의 양 끝점 사이에서 만나고, 더 크면 삼각형 $${point("ABD")}$ 안으로 들어가 변 ${segment("AB")}의 양 끝점 사이에서 만난다. 각이 같으면 ${ray("DA")}와 겹쳐 꼭짓점 $${point("A")}$에서 만난다.`,
      `각을 각각 비교하면 ${ray("DM")}은 ${landing(m - target)}에서, ${ray("DN")}은 ${landing(n - target)}에서 만난다.`,
      `두 차는 차례로 ${degree(Math.abs(m - target))}, ${degree(Math.abs(n - target))}이므로 ${closer(Math.abs(m - target), Math.abs(n - target))}.`,
    ],
    methods: [
      mark(
        `삼각형 $${point("ABD")}$의 외각에서 $${angle("CDA")}=${target}^\\circ$를 구했다.`,
        `$${angle("CDA")}$가 삼각형 $${point("ABD")}$의 외각임을 확인했다.`,
        `삼각형 $${point("ABD")}$의 내각의 합으로 $${angle("BDA")}$를 구하고 평각에서 그 각을 뺐다.`,
        `$${angle("BDA")}$의 크기를 그대로 $${angle("CDA")}$에 사용했다.`,
      ),
      mark(
        `직각과 반평면 조건을 모두 적용해 수직인 두 반직선의 방향을 ${degree(m)}, ${degree(n)}로 정했다.`,
        "두 수직 방향 중 하나를 바르게 구했다.",
        `${ray("DB")}에서 보면 두 방향이 정해진 예각의 여각만큼 떨어져 있음을 이용했다.`,
        "주어진 예각에서 직각을 빼서 점 A의 반대쪽 방향을 골랐다.",
      ),
      mark(
        `두 방향을 ${ray("DA")}의 방향과 비교하여 만나는 변이나 꼭짓점을 둘 다 정하고, 구한 두 차를 비교했다.`,
        "만나는 위치 한 곳을 근거와 함께 정하거나 두 각의 차를 모두 구했다.",
        `삼각형 $${point("ABD")}$와 $${point("ADC")}$에서 점 $${point("D")}$의 각을 직접 비교해 반직선이 어느 각 안에 있는지 판단했다.`,
        "각이 같은 경우에도 양 끝점 사이의 점에서 만난다고 보았다.",
      ),
    ],
  };
}

export const perpendicularLandings = advanced({
  id: "reasoning-m1-phase2-perpendicular-landings",
  section: "삼각형의 내각과 외각",
  geometryPoints: "ABCDEFMN",
  directSelectionOnly: true,
  prerequisites: ["e4-1-2-1-c2", "m1-05-02-c9"],
  title: "수직인 반직선이 삼각형과 만나는 위치",
  insight:
    "작은 삼각형의 외각으로 변을 가르는 방향을 먼저 정한다. 수직의 두 방향에서 주어진 반평면에 있는 것만 선택하고, 두 방향이 그 경계와 이루는 차 및 만나는 변을 비교한다.",
  cases: [52, 63].flatMap((b) =>
    [18, 27].flatMap((h) =>
      [6, 10].flatMap((gap) =>
        [-gap - 3, -gap, -gap / 2, 0, 4].map((shift) => make(b, h, gap, shift)),
      ),
    ),
  ),
  solve(content, figure) {
    const [b, a, u, v] = read(
      content,
      figure,
      /^삼각형 .*? \$\\angle \\mathrm\{ABC\}=(\d+)\^\\circ\$, \$\\angle \\mathrm\{BAD\}=(\d+)\^\\circ\$이다\. .*? \$\\angle \\mathrm\{CDE\}=(\d+)\^\\circ\$, \$\\angle \\mathrm\{CDF\}=(\d+)\^\\circ\$가 되도록 [^\n]+\n\n[^\n]+$/,
    ).map(Number);
    // From DB the two bearings are the complements of the recorded angles.
    const fromB = 180 - b - a;
    return result(fromB - (90 - u), fromB - (90 - v));
  },
});
