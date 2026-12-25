import { eulReul, waGwa } from "../../../../middle/m2Josa";
import type { ReasoningFamily } from "../types";
import {
  ang,
  carry,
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
 * A=60° 는 AB=c, A=45° 는 AB=c√2, A=30° 는 AB=c√3 — AH 가 정수, BH 가 정수이거나 √3 배가 되게.
 * 서19 는 서17 의 2배라 ∠A=30° 로 바꿨다(1차 검토 fix-mid1b 21번).
 */
const SPECS = [
  { A: 60, c: 8, bd: 7, obtuse: true },
  { A: 45, c: 4, bd: 5, obtuse: false },
  { A: 30, c: 10, bd: 14, obtuse: false },
  { A: 45, c: 12, bd: 13, obtuse: true },
] as const;

const CM = m`\,\mathrm{cm}`;
const CM2 = m`\,\mathrm{cm}^{2}`;
const abTex = (A: number, c: number) =>
  A === 45 ? m`${c}\sqrt{2}` : A === 30 ? m`${c}\sqrt{3}` : `${c}`;
const kind = (obtuse: boolean) => (obtuse ? "둔각" : "예각");
const prompt = (A: number, c: number, bd: number, obtuse: boolean) =>
  m`평행사변형 $${r("ABCD")}$에서 $${ang("A")}=${deg(A)}$, $${seg("AB")}=${abTex(A, c)}${CM}$, $${seg("BD")}=${bd}${CM}$이고 $${ang("ADB")}$는 ${kind(obtuse)}이다. $${seg("AD")}$의 길이와 평행사변형 $${r("ABCD")}$의 넓이를 구하고, $${ang("ADB")}$의 조건이 필요한 까닭을 설명하시오.`;
const PATTERN =
  /\\angle\\mathrm\{A\}=(\d+)\^\{\\circ\}\$, \$\\overline\{\\mathrm\{AB\}\}=(\d+)(?:\\sqrt\{[23]\})?\\,\\mathrm\{cm\}\$, \$\\overline\{\\mathrm\{BD\}\}=(\d+)\\,\\mathrm\{cm\}\$이고 \$\\angle\\mathrm\{ADB\}\$는 (예각|둔각)이다\./;

/** AH, BH² , BH 의 글, 넓이의 글 — ∠A 마다 */
function foot(A: number, c: number) {
  need(A === 60 || A === 45 || A === 30);
  // A=60: AH=c/2, BH=c√3/2 · A=45: AH=BH=c · A=30: AH=3c/2, BH=c√3/2
  const ah = A === 60 ? c / 2 : A === 45 ? c : (3 * c) / 2;
  const bh2 = A === 45 ? c * c : (3 * c * c) / 4;
  const root3 = A !== 45; // BH 가 √3 배
  return { ah, bh2, root3 };
}

/** AH, BH(√3 계수 따로), HD, AD, 넓이 */
function geometry(A: number, c: number, bd: number, obtuse: boolean) {
  const { ah, bh2, root3 } = foot(A, c);
  const hd = Math.sqrt(bd * bd - bh2);
  need(Number.isInteger(ah) && Number.isInteger(hd) && hd > 0);
  const ad = obtuse ? ah - hd : ah + hd;
  if (ad <= 0) fail();
  const bhTex = root3 ? m`${c / 2}\sqrt{3}` : `${c}`;
  const areaTex = root3 ? m`${(ad * c) / 2}\sqrt{3}` : `${ad * c}`;
  const other = obtuse ? ah + hd : ah - hd;
  return { ah, bh2, hd, ad, bhTex, areaTex, other };
}
const answerOf = (ad: number, areaTex: string) =>
  m`$${seg("AD")}=${ad}${CM}$, 넓이는 $${areaTex}${CM2}$`;

const SIN: Record<number, string> = {
  30: m`\dfrac{1}{2}`,
  45: m`\dfrac{\sqrt{2}}{2}`,
  60: m`\dfrac{\sqrt{3}}{2}`,
};
const COS: Record<number, string> = {
  30: m`\dfrac{\sqrt{3}}{2}`,
  45: m`\dfrac{\sqrt{2}}{2}`,
  60: m`\dfrac{1}{2}`,
};

function make({ A, c, bd, obtuse }: (typeof SPECS)[number]): Case {
  const { ah, bh2, hd, ad, bhTex, areaTex, other } = geometry(A, c, bd, obtuse);
  const answer = answerOf(ad, areaTex);
  // 단위는 수식 안에 둔다 — 밖에 두면 «\,\mathrm{cm}» 이 글자로 찍힌다(1차 재검토 fix-mid1c 막는 흠 1).
  const whereOpen = obtuse
    ? m`점 $${r("D")}$는 $${r("A")}$와 $${r("H")}$ 사이에 있어 $${seg("AD")}=${ah}-${hd}=${ad}`
    : m`점 $${r("H")}$는 $${r("A")}$와 $${r("D")}$ 사이에 있어 $${seg("AD")}=${ah}+${hd}=${ad}`;
  const where = `${whereOpen}$`;
  const whereCm = `${whereOpen}${CM}$`;
  const [lo, hi] = [ah - hd, ah + hd].sort((x, y) => x - y);
  // 45° 에서는 sin 과 cos 이 같아 «AH 를 sin 으로 계산»이 오류가 아니다(1차 검토 fix-mid1b 막는 흠 2) —
  // 그때는 AB 를 그대로 AH 로 둔 실수를 쓴다.
  const crit1Error =
    A === 45
      ? m`$${seg("AH")}$ 대신 $${seg("AB")}$를 그대로 써서 $${seg("AH")}=${abTex(A, c)}$로 두었다.`
      : m`$${seg("BD")}$를 높이로 보거나 $${seg("AH")}$를 $${abTex(A, c)}\sin ${deg(A)}$로 계산했다.`;
  return {
    parameters: { A, c, bd, obtuse },
    branch: `각 A 가 ${A}도 · 각 ADB 가 ${kind(obtuse)}`,
    content: prompt(A, c, bd, obtuse),
    answer,
    steps: [
      m`점 $${r("B")}$에서 직선 $${line("AD")}$에 내린 수선의 발을 $${r("H")}$라 하면 $${seg("BH")}=${abTex(A, c)}\sin ${deg(A)}=${abTex(A, c)}\times${SIN[A]}=${bhTex}$이고 $${seg("AH")}=${abTex(A, c)}\times${COS[A]}=${ah}$이다.`,
      m`직각삼각형 $${r("BHD")}$에서 $${seg("HD")}=\sqrt{${bd}^{2}-${bh2}}=${hd}$이다.`,
      m`점 $${r("D")}$는 직선 $${line("AD")}$ 위에서 $${r("H")}$로부터 $${hd}$만큼 떨어진 두 자리 가운데 하나에 있을 수 있고, 그때 $${seg("AD")}$는 $${ah}+${hd}=${ah + hd}$ 또는 $${ah}-${hd}=${ah - hd}$이다. 두 값 모두 양수라 조건이 없으면 $${seg("AD")}$가 하나로 정해지지 않는다.`,
      m`$${ang("ADB")}$가 ${kind(obtuse)}이므로 ${whereCm}이다. 다른 자리 $${seg("AD")}=${other}$에서는 $${ang("ADB")}$가 ${kind(!obtuse)}이어서 조건에 맞지 않는다.`,
      m`넓이는 밑변 $${seg("AD")}$와 높이 $${seg("BH")}$의 곱이므로 $${ad}\times${bhTex}=${areaTex}${CM2}$이다.`,
      m`따라서 답은 ${answer}이다.`,
    ],
    methods: [
      mark(
        m`$${r("B")}$에서 직선 $${line("AD")}$에 수선을 내려 $${seg("BH")}=${bhTex}$, $${seg("AH")}=${ah}$${eulReul(ah)} 삼각비로 구하고 $${seg("HD")}=\sqrt{${bd}^{2}-${bh2}}=${hd}$${eulReul(hd)} 피타고라스 정리로 구한다.`,
        m`높이와 $${seg("AH")}$는 구했으나 $${seg("HD")}$를 구하지 못했다.`,
        m`$${seg("AD")}=x$로 놓고 직각삼각형 $${r("BHD")}$에서 $(x-${ah})^{2}+${bh2}=${bd}^{2}$을 풀어도 된다.`,
        crit1Error,
      ),
      mark(
        m`조건이 없으면 $${seg("AD")}$가 $${lo}$${waGwa(lo)} $${hi}$ 둘 다 되어 하나로 정해지지 않음을 쓰고, $${ang("ADB")}$가 ${kind(obtuse)}이라는 조건으로 ${where}임을 골라 넓이 $${areaTex}${CM2}$를 구한다.`,
        carry(
          m`$${seg("AD")}$와 넓이는 맞았으나 조건이 필요한 까닭이 없거나, 두 자리를 모두 찾았으나 조건으로 하나를 고르지 못했다.`,
        ),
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
    const { ah, bh2, root3 } = foot(A, c);
    const hd = Math.sqrt(bd * bd - bh2);
    need(Number.isInteger(hd) && hd > 0);
    const ad = obtuse ? ah - hd : ah + hd;
    if (ad <= 0) fail();
    return answerOf(ad, root3 ? m`${(ad * c) / 2}\sqrt{3}` : `${ad * c}`);
  },
  methodEvidence(content) {
    const [Araw, craw, bdraw, word] = readAll(content, PATTERN);
    const [A, c, bd] = [Araw, craw, bdraw].map(Number);
    const g = geometry(A, c, bd, word === "둔각");
    return [
      [m`${seg("HD")}=\sqrt{${bd}^{2}-${g.bh2}}=${g.hd}`],
      [m`=${g.ad}`, m`$${g.areaTex}`],
    ];
  },
};
