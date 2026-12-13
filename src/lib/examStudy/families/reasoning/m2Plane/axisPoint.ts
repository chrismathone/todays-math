import type { ReasoningCase } from "../types";
import {
  angle,
  deg,
  isosceles,
  line,
  mark,
  plane,
  point,
  possible,
  questions,
  segment,
  triangle,
} from "./common";

const [A, B, M, P] = [..."ABMP"].map(point);
const [ab, ac, bc] = ["AB", "AC", "BC"].map(segment);
const [bac, abc, pbc, bpc, bap, abp, apb] = [
  "BAC",
  "ABC",
  "PBC",
  "BPC",
  "BAP",
  "ABP",
  "APB",
].map(angle);
const [big, small] = ["ABC", "ABP"].map(triangle);
const where = {
  같은쪽: `직선 $${line("BC")}$에 대하여 ${P}는 ${A}와 같은 쪽에 있다. `,
  건너편: `직선 $${line("BC")}$에 대하여 ${P}는 ${A}와 반대쪽에 있다. `,
  양쪽: "",
};
const prompt = questions(
  ["같은쪽", "건너편", "양쪽"],
  ["밑각", "꼭지각"],
  ["꼭지각과옆각", "밑각과끝각"],
  (side, given, goal) =>
    `$${ab}=${ac}$인 $${big}$에서 $${bac}$의 이등분선을 양쪽으로 연장한 직선 위에 ${A}와 다른 점 ${P}가 있다. ${where[side]}$${given === "밑각" ? pbc : bpc}=${deg("#")}$이고 $${small}$는 이등변삼각형이다. 가능한 $(${goal === "꼭지각과옆각" ? `${bac},${abp}` : `${abc},${apb}`})$를 모두 구하고 다른 경우가 없는 이유를 설명하시오.`,
);
const readings = [26, 52, 64, 45, 18, 32, 30, 58, 24, 46, 66, 40];
const d = (n: number) => `$${deg(n)}$`;
const format = (rows: readonly (readonly [number, number])[]) => {
  possible(rows.length > 0);
  return [
    ...new Set(
      [...rows]
        .sort(([u, v], [r, s]) => u - r || v - s)
        .map(([u, v]) => `$(${deg(u)},${deg(v)})$`),
    ),
  ].join(", ");
};

function make(t: number, i: number): ReasoningCase {
  const { a: side, b: given, goal, print } = prompt.at(i);
  const first = goal === "꼭지각과옆각",
    value = given === "밑각" ? t : 180 - 2 * t;
  const steps: string[] = [];
  const outcomes: [number, number][] = [];
  const accepted = new Set<string>();
  function keep(x: number, place: "사이" | "너머" | "반대쪽") {
    if (accepted.has(`${place}${x}`)) {
      steps.push(
        `이때도 $x=${x}$로 앞과 같은 위치이다. 세 각이 모두 $60^{\\circ}$인 정삼각형은 한 번만 센다.`,
      );
      return;
    }
    accepted.add(`${place}${x}`);
    const b = place === "사이" ? x - t : place === "너머" ? t - x : x + t;
    const a = place === "너머" ? 90 + x : 90 - x;
    const p = place === "사이" ? 90 + t : 90 - t;
    const bCalc =
      place === "사이"
        ? `${x}-${t}`
        : place === "너머"
          ? `${t}-${x}`
          : `${x}+${t}`;
    const pair: [number, number] = first ? [180 - 2 * x, b] : [x, p];
    outcomes.push(pair);
    steps.push(
      `$u=${place === "너머" ? `90+${x}` : `90-${x}`}=${a}$, $v=${bCalc}=${b}$이다.${first ? ` $2x=2\\times ${x}=${2 * x}$이다.` : ""} ${first ? `$${bac}=(180-${2 * x})^{\\circ}=${deg(180 - 2 * x)}$이다.` : `$${abc}=${deg(x)}$, $${apb}=${deg(p)}$이다.`}`,
    );
  }
  if (side !== "건너편") {
    const inside = (90 + t) / 2,
      outside = 2 * t - 90;
    steps.push(
      `${P}가 ${M}과 ${A} 사이이면 $${apb}+${angle("BPM")}=180^{\\circ}$이므로 $w=180-${90 - t}=${90 + t}$이다. 이 각이 둔각이므로 나머지 두 각이 같아 $u=v$이다.`,
      `$90-x=u=v=x-${t}$이다. 양변에 $x+${t}$를 더하면 $2x=90+${t}=${90 + t}$이므로 $x=${90 + t}\\div 2=${inside}$이고 $${t}<${inside}<90$이다.`,
    );
    keep(inside, "사이");
    steps.push(
      `${M}에서 보아 ${P}가 ${A} 너머이면 $u=180-(90-x)=90+x$이므로 $v=${t}-x$와 $w=${90 - t}$가 같아야 한다. $${t}-x=${90 - t}$에서 $x=${t}-${90 - t}=${outside}$이다. ${outside > 0 ? `$0<${outside}<${t}$이므로 이 순서도 가능하다.` : `$${outside}\\le 0$이므로 삼각형의 밑각이 될 수 없다.`}`,
    );
    if (outside > 0) keep(outside, "너머");
  }
  if (side !== "같은쪽") {
    const half = (90 - t) / 2,
      other = 90 - 2 * t;
    steps.push(
      `${M}이 ${A}, ${P} 사이이면 $u=90-x$, $v=x+${t}$, $w=${90 - t}$에서 같은 두 각을 고른다.`,
      `$u=w$에서 $90-x=${90 - t}$이므로 $x=90-${90 - t}=${t}$이고 $0<${t}<90$이다.`,
    );
    keep(t, "반대쪽");
    steps.push(
      `$u=v$이면 $90-x=x+${t}$이다. 양변에 $x$를 더하고 $${t}$를 빼면 $2x=90-${t}=${90 - t}$이므로 $x=${90 - t}\\div 2=${half}$이다. $0<${half}<90$이다.`,
    );
    keep(half, "반대쪽");
    steps.push(
      `$v=w$에서 $x+${t}=${90 - t}$이므로 $x=${90 - t}-${t}=${other}$이다. ${other > 0 ? `$0<${other}<90$이다.` : `$${other}\\le 0$이므로 제외한다.`}`,
    );
    if (other > 0) keep(other, "반대쪽");
  }
  const answer = format(outcomes);
  const obs = given === "밑각" ? pbc : bpc;
  const [u, v] = outcomes[0];
  return {
    parameters: { side, observation: given, angle: value, target: goal },
    branch:
      side === "같은쪽"
        ? "같은 쪽에서 점의 앞뒤를 판별"
        : side === "건너편"
          ? "반대쪽에서 세 밑변을 조사"
          : "양쪽의 모든 위치를 합침",
    content: print(value),
    answer,
    steps: [
      `꼭지각의 이등분선은 밑변 $${bc}$를 ${M}에서 수직이등분한다. 이 선을 따라 접으면 $${segment("PB")}=${segment("PC")}$이다. ${P}가 ${M}이면 $${obs}=${given === "밑각" ? deg(0) : deg(180)}\\ne ${deg(value)}$이므로 제외한다.`,
      `${given === "꼭지각" ? `$${triangle("PBC")}$의 두 밑각은 같으므로 $${pbc}=(180-${value})^{\\circ}\\div 2=${deg(2 * t)}\\div 2=${deg(t)}$이다.` : `$${pbc}=${deg(t)}$이므로 $${bpc}=(180-2\\times ${t})^{\\circ}=(180-${2 * t})^{\\circ}=${deg(180 - 2 * t)}$이다.`} $${triangle("PBM")}$에서 $${angle("BPM")}=(90-${t})^{\\circ}=${deg(90 - t)}$이다.`,
      `$${abc}=x^{\\circ}$이면 $0<x<90$, $${angle("BAM")}=(90-x)^{\\circ}$이다. $${small}$에서 ${A}, ${B}, ${P}의 각을 각각 $u^{\\circ}$, $v^{\\circ}$, $w^{\\circ}$라 한다. ${side === "건너편" ? "이등변삼각형이므로 같은 각이 적어도 둘이다." : `밑변의 같은 쪽에서는 ${M}에 가까운 점을 향한 반직선이 먼 점을 향한 각을 나누므로 ${M}에서 멀수록 밑각이 크다.`}`,
      ...steps,
      `거꾸로 ${B}에서 밑변과 $x^{\\circ}$, ${d(t)}를 이루는 반직선을 각 경우의 쪽으로 긋는다. 두 각이 예각이므로 수직이등분선과 ${A}, ${P}에서 만나며 대칭으로 $${ab}=${ac}$, $${obs}=${deg(value)}$가 성립한다.`,
      `위치마다 같은 두 각의 모든 짝을 살폈으므로 답은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `밑변의 수직이등분선을 찾아 $${pbc}=${deg(t)}$, $${angle("BPM")}=${deg(90 - t)}$를 얻었다.`,
        `꼭지각의 이등분선이 $${bc}$에 수직임을 설명했다.`,
        `$${triangle("PBM")}$과 $${triangle("PCM")}$의 두 변과 끼인각이 같음을 이용해 ${d(t)}인 두 밑각을 찾았다.`,
        `이등분된 각을 혼동해 $${bpc}$의 절반을 $${pbc}$로 보았다.`,
      ),
      mark(
        `${side === "같은쪽" ? "두 점의 앞뒤에 따라 둔각을 가려" : side === "건너편" ? "세 각 중 같은 두 각을 차례로 택하여" : "점이 놓이는 양쪽을 나누어"} $0<x<90$에 맞는 각만 남겼다.`,
        `$${bap}$와 $${side === "건너편" ? apb : abp}$를 비교하여 ${format([[u, v]])}에 이르는 한 경우를 조사했다.`,
        `세 변 중 밑변을 먼저 고른 뒤 양 끝 각이 같다는 식을 세우고 $${obs}=${deg(value)}$인 위치에 맞추어 풀었다.`,
        `${side === "건너편" ? `두 각을 더해야 하는 곳에서 $${abp}$를 $x^{\\circ}$와 ${d(t)}의 차로 계산했다.` : `${A}가 ${P}보다 멀 때도 $${apb}=${deg(90 - t)}$인 예각이라고 정했다.`}`,
      ),
      mark(
        `반직선을 그어 $${obs}=${deg(value)}$를 만족하는 모든 위치에서 이등변 조건을 검산했다.`,
        `${format([[u, v]])}에서 같은 크기의 각이 둘임을 확인했다.`,
        `먼저 $${pbc}=${deg(t)}$인 ${P}를 잡고 ${B}에서 각을 옮겨 각 후보에 맞는 ${A}를 구성했다.`,
        `$${obs}=${deg(value)}$만 맞추고 ${A}와 ${P}가 지정된 위치에 놓이는지 확인하지 않았다.`,
      ),
    ],
  };
}

export const axisPoint = plane({
  id: "reasoning-m2-plane-axis-point",
  section: isosceles,
  difficulty: "심화상",
  geometryPoints: "ABCMP",
  title: "이등분선 위의 점과 세 꼭짓점",
  insight:
    "같은 직선 위의 점도 꼭짓점 안쪽인지 바깥쪽인지에 따라 어떤 두 각을 더하고 빼야 하는지가 바뀐다. 같은 밑각이 되는 경우를 모두 찾고 실제 위치를 확인해야 한다.",
  cases: readings.map(make),
  solve(content, figure) {
    const {
      a,
      b,
      goal,
      values: [v],
    } = prompt.read(content, figure);
    // Quarter degrees suffice. A measured base angle is a half-integer at
    // worst. Equating two angles with slopes 0, 1 or -1 can only halve it.
    const t = b === "밑각" ? 4 * v : 2 * (180 - v);
    possible(t > 0 && t < 360);
    const rows: [number, number][] = [];
    for (const sign of [1, -1]) {
      if ((a === "같은쪽" && sign < 0) || (a === "건너편" && sign > 0))
        continue;
      for (let x = 1; x < 360; x++) {
        const turn = Math.abs(x - sign * t);
        if (!turn) continue;
        const top = sign * t > x ? 360 + x : 360 - x;
        const last = 720 - turn - top;
        if (last <= 0 || new Set([turn, top, last]).size === 3) continue;
        rows.push(
          goal === "꼭지각과옆각"
            ? [(720 - 2 * x) / 4, turn / 4]
            : [x / 4, last / 4],
        );
      }
    }
    return format(rows);
  },
});
