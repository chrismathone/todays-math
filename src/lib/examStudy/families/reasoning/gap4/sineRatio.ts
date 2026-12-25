import { eulReul, waGwa } from "../../../../middle/m2Josa";
import type { ReasoningFamily } from "../types";
import {
  ang,
  frac,
  m,
  mark,
  need,
  r,
  readAll,
  seg,
  tri,
  type Case,
} from "./shared";

/**
 * ∠C=90° 인 직각삼각형에서 sin A : sin B = p : q 와 빗변 AB 를 준다(객관식·단답 M3-113 은 둘레나 넓이를 준다).
 * 넓이는 두 변을 바꿔 읽어도 같으므로 tan A 를 함께 물어 «마주 보는 변»의 판단을 가른다.
 */
const SPECS = [
  { p: 3, q: 4, h: 10 },
  { p: 12, q: 5, h: 26 },
  { p: 8, q: 15, h: 34 },
  { p: 4, q: 3, h: 15 },
] as const;

const prompt = (p: number, q: number, h: number) =>
  m`$${ang("C")}=90^{\circ}$인 직각삼각형 $${r("ABC")}$에서 $\sin \mathrm{A}:\sin \mathrm{B}=${p}:${q}$이고 $${seg("AB")}=${h}$이다. $\tan \mathrm{A}$의 값과 $${tri("ABC")}$의 넓이를 구하고, $\sin \mathrm{A}:\sin \mathrm{B}$가 어떤 두 변의 길이의 비와 같은지 그 까닭과 함께 설명하시오.`;
const PATTERN =
  /\\sin \\mathrm\{A\}:\\sin \\mathrm\{B\}=(\d+):(\d+)\$이고 \$\\overline\{\\mathrm\{AB\}\}=(\d+)\$이다\./;

function solveRaw(p: number, q: number, h: number) {
  const hyp = Math.sqrt(p * p + q * q);
  const t = h / hyp;
  need(Number.isInteger(hyp) && Number.isInteger(t));
  const bc = p * t;
  const ac = q * t;
  return { hyp, t, bc, ac, area: (bc * ac) / 2 };
}
const answerOf = (p: number, q: number, area: number) =>
  m`$\tan \mathrm{A}=${frac(p, q)}$, 넓이는 $${area}$`;

function make({ p, q, h }: (typeof SPECS)[number]): Case {
  const { hyp, t, bc, ac, area } = solveRaw(p, q, h);
  const answer = answerOf(p, q, area);
  return {
    parameters: { p, q, h },
    branch: `각 A 가 ${p < q ? "작은" : "큰"} 예각 · 빗변 ${h}`,
    content: prompt(p, q, h),
    answer,
    steps: [
      m`$\sin \mathrm{A}=\dfrac{${seg("BC")}}{${seg("AB")}}$, $\sin \mathrm{B}=\dfrac{${seg("AC")}}{${seg("AB")}}$이다. 두 값의 분모가 빗변으로 같으므로 $\sin \mathrm{A}:\sin \mathrm{B}=${seg("BC")}:${seg("AC")}$이다.`,
      m`즉 $\sin \mathrm{A}:\sin \mathrm{B}$는 각 $${r("A")}$, $${r("B")}$와 마주 보는 두 변의 길이의 비와 같으므로 $${seg("BC")}=${p}k$, $${seg("AC")}=${q}k$ $(k>0)$로 놓는다.`,
      m`피타고라스 정리에서 $${seg("AB")}=\sqrt{(${p}k)^{2}+(${q}k)^{2}}=${hyp}k$이고 $${hyp}k=${h}$이므로 $k=${t}$이다.`,
      m`따라서 $${seg("BC")}=${bc}$, $${seg("AC")}=${ac}$이고 $\tan \mathrm{A}=\dfrac{${seg("BC")}}{${seg("AC")}}=${frac(p, q)}$이다.`,
      m`넓이는 $\dfrac{1}{2}\times${bc}\times${ac}=${area}$이다.`,
      m`따라서 답은 ${answer}이다.`,
    ],
    methods: [
      mark(
        m`두 사인의 분모가 같은 빗변임을 밝혀 $\sin \mathrm{A}:\sin \mathrm{B}=${seg("BC")}:${seg("AC")}$로 바꾸고, $${seg("BC")}=${p}k$, $${seg("AC")}=${q}k$로 놓는다.`,
        m`사인의 비를 변의 비로 바꾸었으나 분모가 같은 빗변이라는 까닭을 쓰지 않았다.`,
        m`$\sin \mathrm{A}=${p}t$, $\sin \mathrm{B}=${q}t$로 놓고 $\sin^{2}\mathrm{A}+\sin^{2}\mathrm{B}=1$을 써도 된다.`,
        m`$\sin \mathrm{A}$를 각 $${r("A")}$에 이웃한 변 $${seg("AC")}$로 나누어 비를 거꾸로 놓았다.`,
      ),
      mark(
        m`빗변 $${hyp}k=${h}$에서 $k=${t}$${eulReul(t)} 구하여 $\tan \mathrm{A}=${frac(p, q)}$${waGwa(p)} 넓이 $${area}$${eulReul(area)} 얻는다.`,
        m`$k$는 구했으나 $\tan \mathrm{A}$와 넓이 가운데 하나를 틀렸다.`,
        m`$\tan \mathrm{A}=\dfrac{\sin \mathrm{A}}{\sin \mathrm{B}}$임을 써서 $\tan \mathrm{A}$를 먼저 구해도 된다.`,
        m`$${seg("AB")}=(${p}+${q})k$로 놓아 빗변을 두 변의 합으로 계산했다.`,
      ),
    ],
  };
}

export const sineRatioReasoning: ReasoningFamily = {
  id: "reasoning-m3-gap4-right-triangle-sine-ratio",
  grade: "중3",
  section: "삼각비의 뜻",
  directSelectionOnly: true,
  geometryPoints: "ABC",
  title: "직각삼각형의 두 예각의 사인의 비와 빗변",
  difficulty: "심화하",
  insight:
    "두 예각의 사인은 분모가 같은 빗변이라 그 비가 마주 보는 두 변의 비가 되고, 빗변으로 배율을 정하면 탄젠트와 넓이가 함께 나온다.",
  cases: SPECS.map(make),
  solve(content, figure) {
    need(!figure);
    const [p, q, h] = readAll(content, PATTERN).map(Number);
    need(content === prompt(p, q, h));
    // BC:AC = p:q, AB² = BC² + AC²
    const k = h / Math.sqrt(p * p + q * q);
    need(Number.isInteger(k));
    return answerOf(p, q, (p * k * q * k) / 2);
  },
  methodEvidence(content) {
    const [p, q, h] = readAll(content, PATTERN).map(Number);
    const { hyp, t, area } = solveRaw(p, q, h);
    return [
      [m`${seg("BC")}=${p}k`],
      [m`${hyp}k=${h}`, m`k=${t}`, m`$${area}$`],
    ];
  },
};
