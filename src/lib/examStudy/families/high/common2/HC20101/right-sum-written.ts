/**
 * 1-24 직각삼각형이 되는 꼭짓점의 모든 경우 — 서술 (심화하 · 서술형 · 그림 없음). 설계 §1 #24.
 *
 * 묶음 «직각의 세 경우»(1-13 과 같은 판단). 서술형이라 세 경우를 각각 채점한다: ∠A=90° · ∠B=90° 의 일차방정식, ∠C=90° 의
 * 이차방정식과 판별식(실근 둘 · 하나 · 없음). 묻는 것은 1-13 과 같이 모든 a 의 합이다(C 의 근이 무리수여도 합은 정수).
 * 갈래: 1-13 과 같다.
 *
 * 같은 수: 1-13 의 열쇠(`rt:`)를 함께 쓴다 — 1-13 이 고른 배치는 고르지 않는다.
 */
import { int, need, res } from "../../check";
import { sgn } from "../../mp";
import { spec } from "../../spec";
import { BRANCH, keyOf, partsOf } from "./right-sum";
import { P, pick, wr } from "./kit";

const KEY = "right-sum-written";
type Args = [p1: number, q1: number, p2: number, q2: number];
const R = [-6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6];

export const rightSumWritten = spec<Args>({
  key: KEY,
  format: "서술형",
  difficulty: "심화하",
  title: "직각삼각형이 되도록 하는 꼭짓점의 모든 경우 — 과정 서술",
  ability: "reasoning",
  plan: "직각인 꼭짓점을 A · B · C 의 세 경우로 나누어 피타고라스 정리로 방정식을 세우고, C 에서 직각인 경우의 이차방정식은 판별식으로 실근의 개수를 가린 뒤 서로 다른 값을 모두 더한다.",
  why: "경우 나누기(직각인 꼭짓점 셋)와 근의 판별(이차방정식의 실근의 개수)을 함께 하고, 그 과정을 경우마다 적는다.",
  concepts: [4, 2],
  pre: ["HC10208", "HC10209"],
  bundle: "직각의 세 경우",
  prompt: `좌표평면 위의 두 점 $${P("A")}(@, @)$, $${P("B")}(@, @)$와 $x$축 위의 점 $${P("C")}(a, 0)$에 대하여 삼각형 $${P("ABC")}$가 직각삼각형이 되도록 하는 모든 실수 $a$의 값의 합을 구하고, 그 과정을 서술하시오.`,
  args: [],
  more: {
    domain: "두 점의 좌표는 0 이 아닌 -6 ~ 6 의 정수",
    when: "1-13 과 같다. 각 경우의 오류 칸대로 하면 합이 정답과 다르다.",
    branch: BRANCH.join(" / "),
    load: "AB 의 제곱은 90 이하",
    each: () =>
      pick(
        R.flatMap((p1) => R.flatMap((q1) => R.flatMap((p2) => R.map((q2): Args => [p1, q1, p2, q2])))),
        KEY,
        // 1-13 이 앞에서 고른 배치를 피하고도 세 갈래가 다 들어오도록 후보를 모두 본다
        R.length ** 4,
      ),
    test: (...a) => {
      const [p1, , p2] = a;
      if (p1 === p2) return "두 점의 x좌표가 같다";
      const c = partsOf(...a);
      return (
        ((!Number.isInteger(c.aA) || !Number.isInteger(c.aB)) && "A, B 에서 직각인 값이 정수가 아니다") ||
        (c.aA === c.aB && "두 값이 같다") ||
        (c.ab > 90 && "두 점이 멀다") ||
        (!Number.isInteger(c.sum) && "합이 정수가 아니다") ||
        (c.wrongs.some((w) => w === c.sum) && "흔한 오류의 합이 정답과 같다") ||
        (c.t === 0 && c.nC === 2 && "C 에서 직각인 경우의 근에 0 이 있다") ||
        ((c.aA === 0 || c.aB === 0) && "한 경우의 값이 0 이다")
      );
    },
    twin: (...a) => keyOf(...a),
    same: (...a) => [keyOf(...a)],
    count: 10,
    drop: (...a) => {
      const c = partsOf(...a);
      return `$${c.nC === 0 ? c.aA + c.aB + c.s : c.aA + c.aB}$`;
    },
    audit: (...a) => {
      const [p1, q1, p2, q2] = a;
      const c = partsOf(...a);
      // 다른 길: 수직 조건(좌표의 차를 곱해 더한 값이 0)으로 A, B 의 경우를 다시 구한다
      const aA = p1 + ((q2 - q1) * q1) / (p2 - p1);
      const aB = p2 + ((q1 - q2) * q2) / (p1 - p2);
      if (aA !== c.aA || aB !== c.aB) return "다른 길로 구한 값이 다르다";
      // 오류 칸대로 계산한 합이 정답과 달라야 한다
      // 재검토 16: 같은 값은 한 번만 더한다 — 빗변을 잘못 잡으면 그 경우의 값이 다른 경우의 값과 같아져 빠진다
      const wrongs = [
        c.sum - c.aA,
        c.sum - c.aB,
        c.nC === 2 ? c.aA + c.aB : c.aA + c.aB + c.s,
      ];
      const hit = wrongs.findIndex((w) => w === c.sum);
      return hit < 0 ? false : `오류 칸 ${hit + 1} 의 합이 정답과 같다`;
    },
  },
  make(...a) {
    const [p1, q1, p2, q2] = a;
    const c = partsOf(...a);
    const sqA = `(a${sgn(-p1)})^2+${wr(q1)}^2`;
    const sqB = `(a${sgn(-p2)})^2+${wr(q2)}^2`;
    const quad = `a^2${c.s === 0 ? "" : c.s === 1 ? "-a" : c.s === -1 ? "+a" : `${sgn(-c.s)}a`}${sgn(c.t)}=0`;
    const dText = `$D=${wr(-c.s)}^2-4\\times ${wr(c.t)}=${c.disc}$`;
    const third =
      c.nC === 2
        ? `${dText.slice(0, -1)}>0$이므로 서로 다른 두 실근을 갖고, 두 근의 합은 $${c.s}$이다.`
        : c.nC === 1
          ? `${dText}이므로 중근 $a=${c.s / 2}$를 갖는다.`
          : `${dText.slice(0, -1)}<0$이므로 실근이 없다.`;
    const cError =
      c.nC === 2
        ? `판별식의 부호를 잘못 보아 실근이 없다고 하고, 이 경우의 값을 더하지 않아 합을 $${c.aA + c.aB}$로 얻었다.`
        : c.nC === 1
          ? `중근을 서로 다른 두 근으로 보아 두 근의 합 $${c.s}$를 더해 합을 $${c.aA + c.aB + c.s}$로 얻었다.`
          : `실근이 없는데 두 근의 합 $${c.s}$를 더해 합을 $${c.aA + c.aB + c.s}$로 얻었다.`;
    const parts = [c.aA, c.aB, ...(c.nC ? [c.sumC] : [])].filter((v) => v !== 0);
    const joined = parts.map((v, i) => (i === 0 || v < 0 ? `${v}` : `+${v}`)).join("");
    return {
      branch: BRANCH[2 - c.nC]!,
      slots: [p1, q1, p2, q2],
      answer: `$${c.sum}$`,
      steps: [
        `$\\overline{${P("AB")}}^2=(${p2}-${wr(p1)})^2+(${q2}-${wr(q1)})^2=${c.ab}$이고 $\\overline{${P("AC")}}^2=${sqA}$, $\\overline{${P("BC")}}^2=${sqB}$이다. 직각인 꼭짓점에 따라 세 경우로 나눈다.`,
        [
          `(i) $\\angle ${P("A")}=90^{\\circ}$일 때 $\\overline{${P("AB")}}^2+\\overline{${P("AC")}}^2=\\overline{${P("BC")}}^2$에서 $${c.kA}a=${c.mA}$, 곧 $a=${c.aA}$이다.`,
          "$\\angle \\mathrm{A}=90^{\\circ}$인 경우의 식을 세웠으나 $a$의 값을 구하지 못했다.",
          "$\\overline{\\mathrm{BC}}^2-\\overline{\\mathrm{AC}}^2=\\overline{\\mathrm{AB}}^2$처럼 옮긴 꼴로 세워도 같은 값을 얻는다.",
          `빗변을 $\\overline{${P("AC")}}$로 잡아 $\\overline{${P("AB")}}^2+\\overline{${P("BC")}}^2=\\overline{${P("AC")}}^2$을 세워 (ii)와 같은 $a=${c.aB}$를 얻고, 같은 값은 한 번만 더해 합을 $${c.sum - c.aA}$로 얻었다.`,
          [],
          { evidence: "$\\angle \\mathrm{A}=90^{\\circ}$인 경우의 $a$의 값" },
        ],
        [
          `(ii) $\\angle ${P("B")}=90^{\\circ}$일 때 $\\overline{${P("BA")}}^2+\\overline{${P("BC")}}^2=\\overline{${P("AC")}}^2$에서 $${c.kB}a=${c.mB}$, 곧 $a=${c.aB}$이다.`,
          "$\\angle \\mathrm{B}=90^{\\circ}$인 경우의 식을 세웠으나 $a$의 값을 구하지 못했다.",
          "$\\overline{\\mathrm{AC}}^2-\\overline{\\mathrm{BC}}^2=\\overline{\\mathrm{AB}}^2$처럼 옮긴 꼴로 세워도 같은 값을 얻는다.",
          `빗변을 $\\overline{${P("BC")}}$로 잡아 $\\overline{${P("AB")}}^2+\\overline{${P("AC")}}^2=\\overline{${P("BC")}}^2$을 세워 (i)과 같은 $a=${c.aA}$를 얻고, 같은 값은 한 번만 더해 합을 $${c.sum - c.aB}$로 얻었다.`,
          [],
          { evidence: "$\\angle \\mathrm{B}=90^{\\circ}$인 경우의 $a$의 값" },
        ],
        [
          `(iii) $\\angle ${P("C")}=90^{\\circ}$일 때 $\\overline{${P("CA")}}^2+\\overline{${P("CB")}}^2=\\overline{${P("AB")}}^2$을 정리하면 $${quad}$이다. ${third}`,
          "이차방정식을 세웠으나 판별식으로 실근의 개수를 가리지 못했다.",
          "근의 공식이나 인수분해로 두 근을 직접 구해 실근인지 보아도 된다.",
          cError,
          [],
          { evidence: "$\\angle \\mathrm{C}=90^{\\circ}$인 경우의 이차방정식의 판별식" },
        ],
        parts.length > 1
          ? `따라서 모든 $a$의 값의 합은 $${joined}=${c.sum}$이다.`
          : `따라서 모든 $a$의 값의 합은 $${c.sum}$이다.`,
      ],
    };
  },
  check(slots) {
    const [P1, Q1, P2, Q2] = slots.map(int);
    need(P1 !== P2, "두 점의 x좌표가 같습니다.");
    // 다른 길: 직각인 꼭짓점에서 두 변의 좌표의 차를 곱해 더한 값이 0 이다(수직 조건) — 1-13 과 같은 검산
    const aA = P1 + ((Q2 - Q1) * Q1) / (P2 - P1);
    const aB = P2 + ((Q1 - Q2) * Q2) / (P1 - P2);
    const D = (P1 - P2) ** 2 - 4 * Q1 * Q2;
    const sumC = D > 0 ? P1 + P2 : D === 0 ? (P1 + P2) / 2 : 0;
    const total = aA + aB + sumC;
    need(Number.isInteger(total), "합이 정수가 아닙니다.");
    // 판별식은 a²−(p1+p2)a+(p1p2+q1q2) 의 것: (p1+p2)²−4(p1p2+q1q2)
    const disc = (P1 + P2) ** 2 - 4 * (P1 * P2 + Q1 * Q2);
    return res(total, [aA], [aB], [disc]);
  },
});
