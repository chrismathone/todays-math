import type { ReasoningCase } from "../types";
import {
  angle,
  arc,
  cyclic,
  deg,
  line,
  mark,
  point,
  questions,
  roman,
  segment,
} from "./shared";

const [A, B, C, D, E, F, O] = [..."ABCDEFO"].map(point);
const [abc, adc, aeb, dfc, bac, dac, afd, bad, bcd, bod] = [
  "ABC",
  "ADC",
  "AEB",
  "DFC",
  "BAC",
  "DAC",
  "AFD",
  "BAD",
  "BCD",
  "BOD",
].map(angle);
const ac = segment("AC"),
  bd = line("BD");
const prompt = questions(
  ["AEB", "BEC"],
  ["DFC", "AFD"],
  ["BOD", "OBD", "BAD", "BCD"],
  (left, right, goal) =>
    `중심이 ${O}인 원에 내접하는 사각형 $${roman("ABCD")}$에서 $${abc}$와 $${adc}$의 이등분선이 $${ac}$와 만나는 점을 각각 ${E}, ${F}라 한다. $${angle(left)}=${deg("#")}$, $${angle(right)}=${deg("#")}$이다. 직선 $${bd}$를 기준으로 ${O}가 ${A}, ${C} 중 어느 점과 같은 쪽에 있는지 밝히고 $${angle(goal)}$의 크기를 구하여 그 이유를 설명하시오.`,
);
const measurements = [
  [83, 59],
  [56, 91],
  [124, 86],
  [77, 95],
  [75, 62],
  [68, 119],
  [116, 57],
  [102, 127],
  [121, 89],
  [53, 117],
  [96, 49],
  [85, 102],
  [113, 78],
  [51, 126],
  [119, 67],
  [66, 96],
] as const;

function make([p, q]: (typeof measurements)[number], i: number): ReasoningCase {
  const { a: left, b: right, goal, print } = prompt.at(i);
  const first = left === "AEB" ? p : 180 - p,
    second = right === "DFC" ? q : 180 - q;
  const atA = 90 + q - p,
    atC = 180 - atA;
  const nearA = atA < 90;
  const [side, other, acute, small, large]: [
    string,
    string,
    string,
    number,
    number,
  ] = nearA ? [A, C, bad, atA, atC] : [C, A, bcd, atC, atA];
  const result = { BOD: 2 * small, OBD: 90 - small, BAD: atA, BCD: atC }[goal];
  const answer = `${side}와 같은 쪽, $${deg(result)}$`;
  const check = [
    left === "BEC"
      ? `$${angle(left)}=${deg(180)}-${deg(p)}=${deg(first)}$`
      : "",
    right === "AFD"
      ? `$${angle(right)}=${deg(180)}-${deg(q)}=${deg(second)}$`
      : "",
  ].filter(Boolean);
  const ab = p - 45,
    bc = 135 - p,
    cd = q - 45,
    da = 135 - q;
  if (Math.min(ab, bc, cd, da) <= 0 || p === q)
    throw new Error("각의 배치를 확인해야 합니다.");
  return {
    parameters: { [left]: first, [right]: second },
    branch: nearA ? "첫째 꼭짓점 쪽" : "맞은편 꼭짓점 쪽",
    content: print(first, second),
    answer,
    steps: [
      `${A}와 ${C}에서 보는 현 $${segment("BD")}$는 같다. 두 원주각 중 예각을 찾으면 그 각이 보는 작은 호로 중심각을 알 수 있다. 이를 위해 ${A}에서 대각선이 나누는 두 각을 구한다.`,
      ...(left === "BEC"
        ? [
            `${E}에서 이웃한 두 각의 합이 $${deg(180)}$이므로 $${aeb}=${deg(180)}-${deg(first)}=${deg(p)}$이다.`,
          ]
        : []),
      `$${angle("ABE")}=x^{\\circ}$, $${angle("ADF")}=y^{\\circ}$로 놓는다. 두 이등분선과 내접사각형의 대각의 합에 의해 $2x+2y=180$이다. 따라서 $x+y=90$이다.`,
      `삼각형 $${roman("ABE")}$에서 ${E}가 $${ac}$ 위에 있으므로 $${bac}=(180-${p}-x)^{\\circ}$이다. 즉 $${bac}=(${180 - p}-x)^{\\circ}$이다.`,
      `${right === "DFC" ? `${F}는 ${A}와 ${C} 사이에 있으므로 $${afd}=${deg(180)}-${deg(q)}=${deg(180 - q)}$이다. ` : ""}삼각형 $${roman("ADF")}$에서 $${dac}=(180-${180 - q}-y)^{\\circ}=(${q}-y)^{\\circ}$이다.`,
      `두 각을 더하면 $${bad}=(${180 - p}+${q}-x-y)^{\\circ}$이다. $x+y=90$이므로 $${bad}=${deg(180 - p + q)}-${deg(90)}=${deg(atA)}$이다. 마주 보는 각은 $${bcd}=${deg(180)}-${deg(atA)}=${deg(atC)}$이다.`,
      `$${deg(small)}<${deg(90)}<${deg(large)}$이므로 $${acute}$가 보는 호는 작은 호이다. 이 호는 직선 $${bd}$가 원을 나눈 두 부분 중 중심을 포함하지 않는 쪽에 있고 ${other}를 지난다. 따라서 ${O}는 ${side}와 같은 쪽에 있다.`,
      `반대쪽 호의 중심각은 $${deg(large)}\\times 2=${deg(large * 2)}$로 $${deg(180)}$보다 크다. 그러므로 작은 쪽인 $${bod}$는 $${deg(small)}\\times 2=${deg(2 * small)}$로 정해진다.`,
      ...(goal === "OBD"
        ? [
            `두 반지름 $${segment("OB")}$와 $${segment("OD")}$가 같아 두 밑각도 같다. 따라서 $${angle(goal)}=(180-${2 * small})^{\\circ}\\div 2=${deg(result)}$이다.`,
          ]
        : []),
      `실현되는 예를 만들기 위해 $x=y=45$로 정하면 $${ac}$가 지름이다. 두 반원에 ${B}와 ${D}를 하나씩 놓되 $${bac}=(${180 - p}-45)^{\\circ}=${deg(bc)}$, $${dac}=(${q}-45)^{\\circ}=${deg(cd)}$가 되면 된다.`,
      `호 $${arc("AB")}$, $${arc("BC")}$의 중심각을 $${deg(2 * ab)}$, $${deg(2 * bc)}$로, 호 $${arc("CD")}$, $${arc("DA")}$의 중심각을 $${deg(2 * cd)}$, $${deg(2 * da)}$로 놓을 수 있다. 각 쌍에서 두 값이 모두 양수이고 합이 $${deg(180)}$이다.`,
      `반원을 보는 두 직각을 이등분하면 $x=y=45$이다. 원주각 $${bac}$와 $${angle("DCA")}$는 각각 $${deg(bc)}$, $${deg(da)}$이다. 따라서 $${aeb}=(180-${bc}-45)^{\\circ}=${deg(p)}$, $${dfc}=(180-${da}-45)^{\\circ}=${deg(q)}$이다. ${check.length ? `이웃한 각은 ${check.join(", ")}이다. ` : ""}구하는 답은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `두 이등분선에서 $x+y=90$을 얻고 $${afd}=${deg(180 - q)}$를 삼각형에 적용한다.`,
        `$${abc}+${adc}=${deg(180)}$임을 설명한다.`,
        `두 반각을 $x^{\\circ}$와 $(90-x)^{\\circ}$로 놓고 ${F}의 외각을 쓴다.`,
        `$${afd}$를 $${deg(q)}$로 놓는다.`,
      ),
      mark(
        `${A}에서 두 각을 더해 $${bad}=${deg(atA)}$를 얻는다.`,
        `$${bac}=(${180 - p}-x)^{\\circ}$를 구한다.`,
        `${C}에서 삼각형 $${roman("BCE")}$와 $${roman("DCF")}$로 $${bcd}=${deg(atC)}$를 구한다.`,
        `$${deg(p)}$와 $${deg(q)}$를 모두 ${A} 쪽 삼각형의 내각으로 쓴다.`,
      ),
      mark(
        `작은 호가 ${other}를 지남을 밝혀 ${side} 쪽을 고르고 $${angle(goal)}=${deg(result)}$를 얻는다.`,
        `원주각 $${deg(small)}$가 보는 호가 반원보다 작음을 밝힌다.`,
        `큰 호의 중심각 $${deg(2 * large)}$를 한 바퀴에서 뺀다.`,
        `작은 호가 지나는 점 ${other}와 중심이 같은 쪽이라고 한다.`,
      ),
      mark(
        `두 반원을 나누어 $${angle(left)}=${deg(first)}$, $${angle(right)}=${deg(second)}$가 모두 실현됨을 보인다.`,
        `지름 $${ac}$로 $x=y=45$인 예를 구상한다.`,
        `$${bac}=${deg(bc)}$, $${dac}=${deg(cd)}$인 직각삼각형을 지름 양쪽에 그린다.`,
        `두 이등분선이 존재한다는 것만으로 주어진 각도 성립한다고 한다.`,
      ),
    ],
  };
}

export const bisectorSides = cyclic({
  id: "reasoning-m3-bisector-sides",
  title: "두 이등분선과 대각선에 대한 중심의 위치",
  geometryPoints: "ABCDEFO",
  difficulty: "심화중",
  insight:
    "마주 보는 반각을 함께 처리하고, 두 교점에서 잰 각의 방향과 중심이 놓인 쪽을 따로 확인해야 한다.",
  cases: measurements.map(make),
  solve(content, figure) {
    const {
      a,
      b,
      goal,
      values: [u, v],
    } = prompt.read(content, figure);
    const p = a === "AEB" ? u : 180 - u,
      q = b === "DFC" ? v : 180 - v;
    if (p >= 180 || q >= 180) throw new Error("삼각형의 내각이 아닙니다.");
    // Work at C. For t = half the angle at B, the four angles
    // BCE, DCF, BAE, DAF are positive exactly on this open interval.
    const lower = Math.max(0, q - 90, 90 - q);
    const upper = Math.min(90, p, 180 - p);
    if (lower >= upper) throw new Error("두 이등분선을 구성할 수 없습니다.");
    const t = (lower + upper) / 2;
    const bce = p - t;
    const dcf = 180 - q - (90 - t);
    const throughA = 2 * (bce + dcf);
    if (throughA === 180) throw new Error("중심이 대각선 위에 있습니다.");
    const centre = Math.min(throughA, 360 - throughA);
    const value =
      goal === "BOD"
        ? centre
        : goal === "OBD"
          ? (180 - centre) / 2
          : goal === "BCD"
            ? throughA / 2
            : 180 - throughA / 2;
    return `${point(throughA < 180 ? "C" : "A")}와 같은 쪽, $${deg(value)}$`;
  },
});
