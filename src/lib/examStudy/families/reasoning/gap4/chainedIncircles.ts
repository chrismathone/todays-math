import { eulReul } from "../../../../middle/m2Josa";
import type { ReasoningFamily } from "../types";
import { fail, m, mark, need, readAll, seg, tri, r, type Case } from "./shared";

/**
 * 점 A 에서의 접선의 길이 a 와 B..F 에서의 접선의 길이 — 바깥 변은 AB=a+b1, BC=b1+b2, …, AF=a+b5.
 * 네 삼각형만 낸다(셋이면 끝변이 정해지지 않는다). 좌우 대칭인 변의 줄, 닮은 줄은 두지 않았다.
 * A 에서의 네 각의 합은 74° ~ 99° (그려지는 부채꼴).
 */
const TANGENTS = [
  [12, 3, 2, 4, 1, 5],
  [10, 4, 1, 3, 2, 1],
  [9, 2, 3, 1, 4, 4],
  [14, 5, 2, 2, 3, 4],
] as const;

const NAMES = ["AB", "BC", "CD", "DE", "EF"] as const;
const prompt = (s: readonly number[]) =>
  m`한 점 $${r("A")}$에서 그은 선분 $${seg("AB")}$, $${seg("AC")}$, $${seg("AD")}$, $${seg("AE")}$, $${seg("AF")}$가 이 차례로 놓여 네 삼각형 $${tri("ABC")}$, $${tri("ACD")}$, $${tri("ADE")}$, $${tri("AEF")}$를 이루고, 이웃한 두 삼각형의 내접원은 서로 외접한다. ${NAMES.map((n, i) => m`$${seg(n)}=${s[i]}$`).join(", ")}일 때, $${seg("AF")}$의 길이를 구하시오. 또 삼각형이 $${tri("ABC")}$, $${tri("ACD")}$, $${tri("ADE")}$ 셋뿐이라면 같은 방법으로 $${seg("AE")}$의 길이를 정할 수 없는 까닭을 설명하시오.`;
const PATTERN = new RegExp(
  NAMES.map((n) => m`\\overline\{\\mathrm\{${n}\}\}=(\d+)`).join(m`\$, \$`),
);

/** 교대로 더하고 뺀다 — AB-BC+CD-DE+EF */
const alt = (s: readonly number[]) =>
  s.reduce((acc, v, i) => acc + (i % 2 === 0 ? v : -v), 0);

function make([a, ...b]: readonly number[]): Case {
  const s = [
    a! + b[0]!,
    b[0]! + b[1]!,
    b[1]! + b[2]!,
    b[2]! + b[3]!,
    b[3]! + b[4]!,
  ];
  const af = alt(s);
  need(af === a! + b[4]!);
  const answer = m`$${seg("AF")}=${af}$`;
  const expr = s
    .map((v, i) => (i === 0 ? `${v}` : i % 2 ? `-${v}` : `+${v}`))
    .join("");
  return {
    parameters: { sides: [...s] },
    branch: `끝변이 첫 변보다 ${af > s[0]! ? "김" : "짧음"} · 끝변 ${af}`,
    content: prompt(s),
    answer,
    steps: [
      m`이웃한 두 삼각형, 예를 들어 $${tri("ABC")}$와 $${tri("ACD")}$의 내접원은 둘 다 공통인 변 $${seg("AC")}$에 접하고 서로 외접하므로, 두 원은 $${seg("AC")}$ 위의 같은 점에서 $${seg("AC")}$에 접한다.`,
      m`한 점에서 원에 그은 두 접선의 길이는 같으므로, 점 $${r("A")}$에서 네 내접원에 그은 접선의 길이는 모두 같다. 이 길이를 $a$, 점 $${r("B")}$, $${r("C")}$, $${r("D")}$, $${r("E")}$, $${r("F")}$에서 그은 접선의 길이를 차례로 $b_{1}$, $b_{2}$, $b_{3}$, $b_{4}$, $b_{5}$라 한다.`,
      m`그러면 $${seg("AB")}=a+b_{1}$, $${seg("BC")}=b_{1}+b_{2}$, $${seg("CD")}=b_{2}+b_{3}$, $${seg("DE")}=b_{3}+b_{4}$, $${seg("EF")}=b_{4}+b_{5}$, $${seg("AF")}=a+b_{5}$이다.`,
      m`$${seg("AB")}-${seg("BC")}+${seg("CD")}-${seg("DE")}+${seg("EF")}=a+b_{5}$이므로 $${seg("AF")}=${expr}=${af}$이다.`,
      m`삼각형이 셋이면 $${seg("AB")}-${seg("BC")}+${seg("CD")}-${seg("DE")}=a-b_{4}$이고 $${seg("AE")}=a+b_{4}$이다. 주어진 길이로는 $a-b_{4}$만 알 수 있고 $b_{4}$는 따로 정해지지 않으므로 $${seg("AE")}$의 길이를 정할 수 없다.`,
      m`따라서 답은 ${answer}이다.`,
    ],
    methods: [
      mark(
        m`이웃한 내접원이 공통인 변 위의 같은 점에서 접함을 밝히고, 점 $${r("A")}$에서의 접선의 길이 $a$가 네 원에서 같다고 놓는다.`,
        m`각 삼각형에서 접선의 길이로 변을 나타냈으나 공통인 변 위의 접점이 같은 까닭을 쓰지 않았다.`,
        m`두 삼각형씩 묶어 $${seg("AB")}+${seg("CD")}=${seg("BC")}+${seg("AD")}$와 같은 관계를 차례로 써도 된다.`,
        m`각 삼각형의 내접원마다 점 $${r("A")}$에서의 접선의 길이가 다르다고 보아 식을 세우지 못했다.`,
      ),
      mark(
        m`변의 길이를 교대로 더하고 빼어 $${seg("AF")}=${expr}=${af}$${eulReul(af)} 구하고, 셋일 때는 $a-b_{4}$만 알 수 있어 정해지지 않음을 설명한다.`,
        m`끝변의 길이는 바르게 구했으나 삼각형이 셋일 때의 까닭을 쓰지 않았다.`,
        m`$a$와 $b_{1}$부터 차례로 문자를 지워 가며 $${seg("AF")}$를 구해도 된다.`,
        m`주어진 변의 길이를 모두 더하거나 부호를 바꾸지 않고 계산했다.`,
      ),
    ],
  };
}

export const chainedIncirclesReasoning: ReasoningFamily = {
  id: "reasoning-m3-gap4-chained-incircles",
  grade: "중3",
  section: "원의 접선",
  directSelectionOnly: true,
  geometryPoints: "ABCDEF",
  title: "한 꼭짓점을 공유하며 이어진 네 삼각형의 내접원",
  difficulty: "심화상",
  insight:
    "외접하는 두 내접원이 공통인 변의 같은 점에 접한다는 것을 찾으면 한 꼭짓점에서의 접선의 길이가 모든 원에서 같아져, 변의 길이를 교대로 더하고 빼는 식이 된다.",
  cases: TANGENTS.map(make),
  solve(content, figure) {
    need(!figure);
    const s = readAll(content, PATTERN).map(Number);
    need(content === prompt(s));
    need(s.every((v) => v > 0));
    const af = alt(s);
    if (af <= 0) fail();
    return m`$${seg("AF")}=${af}$`;
  },
  methodEvidence(content) {
    const s = readAll(content, PATTERN).map(Number);
    const expr = s
      .map((v, i) => (i === 0 ? `${v}` : i % 2 ? `-${v}` : `+${v}`))
      .join("");
    return [[m`$a$`], [m`${expr}=${alt(s)}`]];
  },
};
