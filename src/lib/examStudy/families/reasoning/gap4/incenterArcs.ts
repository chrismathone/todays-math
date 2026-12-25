import type { ReasoningFamily } from "../types";
import {
  ang,
  arc,
  deg,
  frac,
  line,
  m,
  mark,
  need,
  r,
  readAll,
  seg,
  tri,
  type Case,
} from "./shared";

/** ∠A 하나만 준다 — ∠B 와 ∠C 는 따로 정해지지 않는다. 객관식·단답(M3-111)의 각과 겹치지 않는다. */
const ANGLES = [48, 100, 56, 108] as const;

const prompt = (a: number) =>
  m`원 $${r("O")}$에 내접하는 $${tri("ABC")}$에서 $${ang("BAC")}=${deg(a)}$이다. $${tri("ABC")}$의 내심을 $${r("I")}$라 하고, 두 직선 $${line("BI")}$, $${line("CI")}$가 원 $${r("O")}$와 만나는 점 중 $${r("B")}$, $${r("C")}$가 아닌 점을 각각 $${r("Q")}$, $${r("P")}$라 하자. 점 $${r("C")}$를 포함하지 않는 호 $${arc("PA")}$와 점 $${r("B")}$를 포함하지 않는 호 $${arc("CQ")}$의 길이의 합은 원 $${r("O")}$의 둘레의 몇 배인지 구하고, $${ang("ABC")}$와 $${ang("ACB")}$의 크기를 몰라도 답이 하나로 정해지는 까닭을 설명하시오.`;
const PATTERN = /\\angle\\mathrm\{BAC\}=(\d+)\^\{\\circ\}\$이다\./;

function make(a: number): Case {
  const half = (180 - a) / 2;
  const central = 180 - a;
  const answer = m`$${frac(central, 360)}$배`;
  return {
    parameters: { angleA: a },
    branch: `${a < 90 ? "예각" : "둔각"}인 각 A 가 ${a}도 · 중심각의 합 ${central}도`,
    content: prompt(a),
    answer,
    steps: [
      m`$${r("I")}$는 내심이므로 $${seg("CI")}$는 $${ang("ACB")}$의 이등분선 위에 있고 $${seg("BI")}$는 $${ang("ABC")}$의 이등분선 위에 있다. 따라서 $${ang("PCA")}=\dfrac{1}{2}${ang("ACB")}$, $${ang("CBQ")}=\dfrac{1}{2}${ang("ABC")}$이다.`,
      m`$${ang("PCA")}$는 점 $${r("C")}$를 포함하지 않는 호 $${arc("PA")}$에 대한 원주각이고, $${ang("CBQ")}$는 점 $${r("B")}$를 포함하지 않는 호 $${arc("CQ")}$에 대한 원주각이다.`,
      m`두 원주각의 크기의 합은 $\dfrac{1}{2}(${ang("ABC")}+${ang("ACB")})=\dfrac{1}{2}\times(${deg(180)}-${deg(a)})=${deg(half)}$이다.`,
      m`원주각의 크기는 중심각의 크기의 $\dfrac{1}{2}$이므로 두 호에 대한 중심각의 크기의 합은 $${deg(central)}$이다.`,
      m`한 원에서 호의 길이는 중심각의 크기에 정비례하므로 두 호의 길이의 합은 둘레의 $\dfrac{${central}}{360}=${frac(central, 360)}$(배)이다.`,
      m`$${ang("ABC")}$와 $${ang("ACB")}$는 각각 정해지지 않지만 풀이에는 두 각의 합 $${deg(180)}-${deg(a)}$만 쓰이므로 답이 하나로 정해진다. 따라서 답은 ${answer}이다.`,
    ],
    methods: [
      mark(
        m`두 호에 대한 원주각을 $${ang("PCA")}$, $${ang("CBQ")}$로 찾고 그 합을 $\dfrac{1}{2}(${ang("ABC")}+${ang("ACB")})=${deg(half)}$로 구한다.`,
        m`각의 이등분선으로 두 원주각 가운데 하나를 바르게 나타냈다.`,
        m`$${r("O")}$와 두 호의 끝점을 이어 중심각을 각각 $${ang("ACB")}$, $${ang("ABC")}$로 나타낸 뒤 더해도 된다.`,
        m`호 $${arc("PA")}$에 대한 원주각을 $${ang("BAC")}$의 절반으로 보았다.`,
      ),
      mark(
        m`중심각의 합 $${deg(central)}$를 $${deg(360)}$로 나누어 둘레의 $${frac(central, 360)}$배임을 밝히고, 두 각의 합만 쓰여 답이 하나임을 설명한다.`,
        m`중심각의 합은 구했으나 둘레에 대한 비로 바꾸지 못했거나 답이 하나인 까닭을 쓰지 않았다.`,
        m`반지름을 $r$로 두고 두 호의 길이의 합을 $2\pi r$로 나누어도 된다.`,
        m`원주각의 합 $${deg(half)}$를 그대로 중심각으로 써서 절반의 값을 답했다.`,
      ),
    ],
  };
}

export const incenterArcsReasoning: ReasoningFamily = {
  id: "reasoning-m3-gap4-incenter-bisector-arcs",
  grade: "중3",
  section: "원주각",
  directSelectionOnly: true,
  geometryPoints: "ABCIOPQ",
  title: "내심을 지나는 두 이등분선이 외접원에서 자르는 호",
  difficulty: "심화중",
  insight:
    "두 이등분선이 만드는 원주각이 각각 이웃한 각의 절반이라는 것을 찾으면, 나머지 두 각을 몰라도 그 합만으로 두 호의 중심각의 합이 정해진다.",
  cases: ANGLES.map(make),
  solve(content, figure) {
    need(!figure);
    const [a] = readAll(content, PATTERN).map(Number);
    need(content === prompt(a));
    need(a > 0 && a < 180);
    // 두 원주각의 합 (180-a)/2 → 중심각 180-a → 둘레의 (180-a)/360
    return m`$${frac(180 - a, 360)}$배`;
  },
  methodEvidence(content) {
    const [a] = readAll(content, PATTERN).map(Number);
    return [
      [m`=${deg((180 - a) / 2)}$`],
      [m`$${deg(180 - a)}$`, m`$${frac(180 - a, 360)}$`],
    ];
  },
};
