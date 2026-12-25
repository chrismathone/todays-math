import { eulReul } from "../../../../middle/m2Josa";
import type { ReasoningFamily } from "../types";
import {
  ang,
  deg,
  fail,
  line,
  m,
  mark,
  need,
  r,
  readAll,
  seg,
  type Case,
} from "./shared";

/**
 * 평행사변형 ABCD 에서 ∠A, AB, 대각선 BD 를 주면 B 에서 AD 에 내린 수선의 발 H 를 두고 D 가 놓일 자리가 둘이다.
 * ∠ADB 가 예각인지 둔각인지로 하나를 고른다(객관식·단답 M3-114 는 AB · AD · ∠A 를 주고 대각선의 각을 묻는다).
 * A=60° 는 AB=c, A=45° 는 AB=c√2 — AH 와 BH 가 정수이거나 √3 배가 되게.
 */
const SPECS = [
  { A: 60, c: 8, bd: 7, obtuse: true },
  { A: 45, c: 4, bd: 5, obtuse: false },
  { A: 60, c: 16, bd: 14, obtuse: false },
  { A: 45, c: 12, bd: 13, obtuse: true },
] as const;

const abTex = (A: number, c: number) => (A === 45 ? m`${c}\sqrt{2}` : `${c}`);
const kind = (obtuse: boolean) => (obtuse ? "둔각" : "예각");
const prompt = (A: number, c: number, bd: number, obtuse: boolean) =>
  m`평행사변형 $${r("ABCD")}$에서 $${ang("A")}=${deg(A)}$, $${seg("AB")}=${abTex(A, c)}$, $${seg("BD")}=${bd}$이고 $${ang("ADB")}$는 ${kind(obtuse)}이다. $${seg("AD")}$의 길이와 평행사변형 $${r("ABCD")}$의 넓이를 구하고, $${ang("ADB")}$의 조건이 필요한 까닭을 설명하시오.`;
const PATTERN =
  /\\angle\\mathrm\{A\}=(\d+)\^\{\\circ\}\$, \$\\overline\{\\mathrm\{AB\}\}=(\d+)(?:\\sqrt\{2\})?\$, \$\\overline\{\\mathrm\{BD\}\}=(\d+)\$이고 \$\\angle\\mathrm\{ADB\}\$는 (예각|둔각)이다\./;

/** AH, BH(√3 계수 따로), HD, AD, 넓이 */
function geometry(A: number, c: number, bd: number, obtuse: boolean) {
  need(A === 60 || A === 45);
  // A=60: AH=c/2, BH=c√3/2 · A=45: AH=BH=c
  const ah = A === 60 ? c / 2 : c;
  const bh2 = A === 60 ? (3 * c * c) / 4 : c * c;
  const hd = Math.sqrt(bd * bd - bh2);
  need(Number.isInteger(ah) && Number.isInteger(hd) && hd > 0);
  const ad = obtuse ? ah - hd : ah + hd;
  if (ad <= 0) fail();
  const bhTex = A === 60 ? m`${c / 2}\sqrt{3}` : `${c}`;
  const areaTex = A === 60 ? m`${(ad * c) / 2}\sqrt{3}` : `${ad * c}`;
  const other = obtuse ? ah + hd : ah - hd;
  return { ah, bh2, hd, ad, bhTex, areaTex, other };
}
const answerOf = (ad: number, areaTex: string) =>
  m`$${seg("AD")}=${ad}$, 넓이는 $${areaTex}$`;

function make({ A, c, bd, obtuse }: (typeof SPECS)[number]): Case {
  const { ah, bh2, hd, ad, bhTex, areaTex, other } = geometry(A, c, bd, obtuse);
  const answer = answerOf(ad, areaTex);
  const sinTex = A === 60 ? m`\dfrac{\sqrt{3}}{2}` : m`\dfrac{\sqrt{2}}{2}`;
  const cosTex = A === 60 ? m`\dfrac{1}{2}` : m`\dfrac{\sqrt{2}}{2}`;
  const where = obtuse
    ? m`점 $${r("D")}$는 $${r("A")}$와 $${r("H")}$ 사이에 있어 $${seg("AD")}=${ah}-${hd}=${ad}$`
    : m`점 $${r("H")}$는 $${r("A")}$와 $${r("D")}$ 사이에 있어 $${seg("AD")}=${ah}+${hd}=${ad}$`;
  return {
    parameters: { A, c, bd, obtuse },
    branch: `각 A 가 ${A}도 · 각 ADB 가 ${kind(obtuse)}`,
    content: prompt(A, c, bd, obtuse),
    answer,
    steps: [
      m`점 $${r("B")}$에서 직선 $${line("AD")}$에 내린 수선의 발을 $${r("H")}$라 하면 $${seg("BH")}=${abTex(A, c)}\sin ${deg(A)}=${abTex(A, c)}\times${sinTex}=${bhTex}$이고 $${seg("AH")}=${abTex(A, c)}\times${cosTex}=${ah}$이다.`,
      m`직각삼각형 $${r("BHD")}$에서 $${seg("HD")}=\sqrt{${bd}^{2}-${bh2}}=${hd}$이다.`,
      m`점 $${r("D")}$는 직선 $${line("AD")}$ 위에서 $${r("H")}$로부터 $${hd}$만큼 떨어진 두 자리 가운데 하나에 있을 수 있고, 그때 $${seg("AD")}$는 $${ah}+${hd}$ 또는 $${ah}-${hd}$이다.`,
      m`$${ang("ADB")}$가 ${kind(obtuse)}이므로 ${where}이다. 다른 자리 $${seg("AD")}=${other}$에서는 $${ang("ADB")}$가 ${kind(!obtuse)}이어서 조건에 맞지 않는다.`,
      m`넓이는 밑변 $${seg("AD")}$와 높이 $${seg("BH")}$의 곱이므로 $${ad}\times${bhTex}=${areaTex}$이다.`,
      m`따라서 답은 ${answer}이다.`,
    ],
    methods: [
      mark(
        m`$${r("B")}$에서 직선 $${line("AD")}$에 수선을 내려 $${seg("BH")}=${bhTex}$, $${seg("AH")}=${ah}$${eulReul(ah)} 삼각비로 구하고 $${seg("HD")}=\sqrt{${bd}^{2}-${bh2}}=${hd}$${eulReul(hd)} 피타고라스 정리로 구한다.`,
        m`높이와 $${seg("AH")}$는 구했으나 $${seg("HD")}$를 구하지 못했다.`,
        m`$${seg("AD")}=x$로 놓고 직각삼각형 $${r("BHD")}$에서 $(x-${ah})^{2}+${bh2}=${bd}^{2}$을 풀어도 된다.`,
        m`$${seg("BD")}$를 높이로 보거나 $${seg("AH")}$를 $${abTex(A, c)}\sin ${deg(A)}$로 계산했다.`,
      ),
      mark(
        m`$${ang("ADB")}$가 ${kind(obtuse)}이라는 조건으로 두 자리 가운데 ${where}임을 고르고 넓이 $${areaTex}$${eulReul(A === 60 ? 3 : ad * c)} 구한다.`,
        m`두 자리를 모두 찾았으나 조건으로 하나를 고르지 못했다.`,
        m`각 자리마다 $${r("D")}$가 $${r("H")}$의 어느 쪽에 있는지 그려 $${ang("ADB")}$의 크기를 비교해도 된다.`,
        m`$${seg("AD")}=${other}$${eulReul(other)} 답으로 쓰거나 두 값을 모두 답으로 썼다.`,
      ),
    ],
  };
}

export const parallelogramReasoning: ReasoningFamily = {
  id: "reasoning-m3-gap4-parallelogram-diagonal-two-positions",
  grade: "중3",
  section: "삼각비의 활용",
  directSelectionOnly: true,
  geometryPoints: "ABCDH",
  title: "평행사변형의 한 각과 대각선으로 정해지는 두 자리 가운데 고르기",
  difficulty: "심화중",
  insight:
    "한 꼭짓점에서 수선을 내려 높이와 발까지의 거리를 삼각비로 구하면 대각선의 길이를 만족하는 자리가 둘 생기고, 대각선이 이루는 각이 예각인지 둔각인지로 하나를 고른다.",
  cases: SPECS.map(make),
  solve(content, figure) {
    need(!figure);
    const [Araw, craw, bdraw, word] = readAll(content, PATTERN);
    const [A, c, bd] = [Araw, craw, bdraw].map(Number);
    const obtuse = word === "둔각";
    need(content === prompt(A, c, bd, obtuse));
    // H 는 A 에서 AB·cosA 만큼, D 는 H 에서 √(BD²−BH²) 만큼 — 둔각이면 A 쪽
    const ah = A === 60 ? c / 2 : c;
    const bh2 = A === 60 ? (3 * c * c) / 4 : c * c;
    const hd = Math.sqrt(bd * bd - bh2);
    need(Number.isInteger(hd) && hd > 0);
    const ad = obtuse ? ah - hd : ah + hd;
    if (ad <= 0) fail();
    return answerOf(ad, A === 60 ? m`${(ad * c) / 2}\sqrt{3}` : `${ad * c}`);
  },
  methodEvidence(content) {
    const [Araw, craw, bdraw, word] = readAll(content, PATTERN);
    const [A, c, bd] = [Araw, craw, bdraw].map(Number);
    const g = geometry(A, c, bd, word === "둔각");
    return [
      [m`${seg("HD")}=\sqrt{${bd}^{2}-${g.bh2}}=${g.hd}`],
      [m`=${g.ad}`, m`$${g.areaTex}$`],
    ];
  },
};
