import { eulReul, waGwa } from "../../../../middle/m2Josa";
import type { ReasoningFamily } from "../types";
import {
  ang,
  carry,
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
 * 빗변은 hc√hr — hr=1 이면 자연수. 서16 은 서13 과 닮은 삼각형이라 3:1 · 2√10 으로 바꿨다(1차 검토 fix-mid1b 20번).
 */
const SPECS = [
  { p: 3, q: 4, hc: 10, hr: 1 },
  { p: 12, q: 5, hc: 26, hr: 1 },
  { p: 8, q: 15, hc: 34, hr: 1 },
  { p: 3, q: 1, hc: 2, hr: 10 },
] as const;

const CM = m`\,\mathrm{cm}`;
const CM2 = m`\,\mathrm{cm}^{2}`;
const rootTex = (c: number, rr: number) =>
  rr === 1 ? `${c}` : `${c === 1 ? "" : c}\\sqrt{${rr}}`;
const kk = (n: number) => (n === 1 ? "k" : `${n}k`);
const kk2 = (n: number) => (n === 1 ? "k^{2}" : `(${n}k)^{2}`);

const prompt = (p: number, q: number, hc: number, hr: number) =>
  m`$${ang("C")}=90^{\circ}$인 직각삼각형 $${r("ABC")}$에서 $\sin \mathrm{A}:\sin \mathrm{B}=${p}:${q}$이고 $${seg("AB")}=${rootTex(hc, hr)}${CM}$이다. $\tan \mathrm{A}$의 값과 $${tri("ABC")}$의 넓이를 구하고, $\sin \mathrm{A}:\sin \mathrm{B}$가 어떤 두 변의 길이의 비와 같은지 그 까닭과 함께 설명하시오.`;
const PATTERN =
  /\\sin \\mathrm\{A\}:\\sin \\mathrm\{B\}=(\d+):(\d+)\$이고 \$\\overline\{\\mathrm\{AB\}\}=(\d*)(?:\\sqrt\{(\d+)\})?\\,\\mathrm\{cm\}\$이다\./;
const readSpec = (content: string) => {
  const [p, q, hc, hr] = readAll(content, PATTERN);
  return {
    p: Number(p),
    q: Number(q),
    hc: hc === "" ? 1 : Number(hc),
    hr: hr === undefined ? 1 : Number(hr),
  };
};

/** 빗변의 배율 — √(p²+q²)·k = hc√hr 에서 k 가 자연수여야 한다. */
function solveRaw(p: number, q: number, hc: number, hr: number) {
  const n2 = p * p + q * q;
  const s = Math.round(Math.sqrt(n2));
  const square = s * s === n2;
  // √n2·k = hc√hr — 제곱근 안이 같거나(√10k = 2√10) 둘 다 자연수(5k = 10)
  const t = square ? (hr === 1 ? hc / s : NaN) : hr === n2 ? hc : NaN;
  need(Number.isInteger(t) && t > 0);
  const hypTex = square ? `${s}k` : `\\sqrt{${n2}}k`;
  const bc = p * t;
  const ac = q * t;
  return { hypTex, t, bc, ac, area: (bc * ac) / 2 };
}
const answerOf = (p: number, q: number, area: number) =>
  m`$\tan \mathrm{A}=${frac(p, q)}$, 넓이는 $${area}${CM2}$`;

function make({ p, q, hc, hr }: (typeof SPECS)[number]): Case {
  const { hypTex, t, bc, ac, area } = solveRaw(p, q, hc, hr);
  const answer = answerOf(p, q, area);
  const h = rootTex(hc, hr);
  return {
    parameters: { p, q, h: hr === 1 ? hc : `${hc}√${hr}` },
    branch: `각 A 가 ${p < q ? "작은" : "큰"} 예각 · 빗변 ${hr === 1 ? hc : `${hc}√${hr}`}`,
    content: prompt(p, q, hc, hr),
    answer,
    steps: [
      m`$\sin \mathrm{A}=\dfrac{${seg("BC")}}{${seg("AB")}}$, $\sin \mathrm{B}=\dfrac{${seg("AC")}}{${seg("AB")}}$이다. 두 값의 분모가 빗변으로 같으므로 $\sin \mathrm{A}:\sin \mathrm{B}=${seg("BC")}:${seg("AC")}$이다.`,
      m`즉 $\sin \mathrm{A}:\sin \mathrm{B}$는 각 $${r("A")}$, $${r("B")}$와 마주 보는 두 변의 길이의 비와 같으므로 $${seg("BC")}=${kk(p)}$, $${seg("AC")}=${kk(q)}$ $(k>0)$로 놓는다.`,
      m`피타고라스 정리에서 $${seg("AB")}=\sqrt{${kk2(p)}+${kk2(q)}}=${hypTex}$이고 $${hypTex}=${h}$이므로 $k=${t}$이다.`,
      m`따라서 $${seg("BC")}=${bc}${CM}$, $${seg("AC")}=${ac}${CM}$이고 $\tan \mathrm{A}=\dfrac{${seg("BC")}}{${seg("AC")}}=${frac(p, q)}$이다.`,
      m`넓이는 $\dfrac{1}{2}\times${bc}\times${ac}=${area}${CM2}$이다.`,
      m`따라서 답은 ${answer}이다.`,
    ],
    methods: [
      mark(
        m`두 사인의 분모가 같은 빗변임을 밝혀 $\sin \mathrm{A}:\sin \mathrm{B}=${seg("BC")}:${seg("AC")}$로 바꾸고, $${seg("BC")}=${kk(p)}$, $${seg("AC")}=${kk(q)}$로 놓는다.`,
        m`사인의 비를 변의 비로 바꾸었으나 분모가 같은 빗변이라는 까닭을 쓰지 않았다.`,
        // 1차 검토(fix-mid1b 7번): sin²A+sin²B=1 로 푸는 길은 «어떤 두 변의 비인지와 까닭»을 건너뛰어 뺐다.
        m`$\dfrac{\sin \mathrm{A}}{\sin \mathrm{B}}=\dfrac{${seg("BC")}}{${seg("AB")}}\div\dfrac{${seg("AC")}}{${seg("AB")}}=\dfrac{${seg("BC")}}{${seg("AC")}}$로 빗변이 약분됨을 보여도 된다.`,
        m`$\sin \mathrm{A}$를 $\dfrac{${seg("AC")}}{${seg("AB")}}$로 보아 비를 거꾸로 놓았다.`,
      ),
      mark(
        m`빗변 $${hypTex}=${h}$에서 $k=${t}$${eulReul(t)} 구하여 $\tan \mathrm{A}=${frac(p, q)}$${waGwa(p)} 넓이 $${area}${CM2}$를 얻는다.`,
        carry(m`$\tan \mathrm{A}$와 넓이 가운데 하나만 바르게 구했다.`),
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
    const { p, q, hc, hr } = readSpec(content);
    need(content === prompt(p, q, hc, hr));
    // BC:AC = p:q, AB² = BC² + AC² — AB² = hc²·hr
    const k = Math.sqrt((hc * hc * hr) / (p * p + q * q));
    need(Number.isInteger(k) && k > 0);
    return answerOf(p, q, (p * k * q * k) / 2);
  },
  methodEvidence(content) {
    const { p, q, hc, hr } = readSpec(content);
    const { hypTex, t, area } = solveRaw(p, q, hc, hr);
    return [
      [m`${seg("BC")}=${kk(p)}`],
      [m`${hypTex}=${rootTex(hc, hr)}`, m`k=${t}`, m`$${area}${CM2}$`],
    ];
  },
};
