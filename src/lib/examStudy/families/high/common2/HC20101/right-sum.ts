/**
 * 1-13 직각삼각형이 되도록 하는 x축 위의 꼭짓점 — 모든 값의 합 (응용 · 단답형 · 그림 없음). 설계 §1 #13.
 *
 * 묶음 «직각의 세 경우». 판단: 직각인 꼭짓점을 A · B · C 의 세 경우로 나누어 피타고라스 정리로 방정식을 세운다. A, B 에서 직각이면
 * 일차방정식, C 에서 직각이면 이차방정식이 되어 판별식으로 실근의 개수(2 · 1 · 0)를 가린다.
 * 갈래: C 에서 직각인 경우의 실근이 둘 / 하나(중근) / 없다. 문항마다 그 판단을 빼면 합이 달라진다
 * (실근이 둘이면 그 경우를 빠뜨린 합, 중근이면 두 번 센 합, 없으면 근의 합을 더한 합이 정답과 다르다).
 *
 * 같은 수: 두 점 A, B 의 배치를 x축을 따라 옮기기 · 두 축에 대한 대칭 · 맞바꿈 · 배수로 맞춘 열쇠(머리 `rt:`).
 */
import { int, need, res } from "../../check";
import { sgn } from "../../mp";
import { spec } from "../../spec";
import { axisKey } from "./axis-equidistant";
import { P, pick, wr } from "./kit";

const KEY = "right-sum";
type Args = [p1: number, q1: number, p2: number, q2: number];
const R = [-6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6];

export function partsOf(p1: number, q1: number, p2: number, q2: number) {
  const ab = (p2 - p1) ** 2 + (q2 - q1) ** 2;
  // ∠A=90°: AB²+AC²=BC² → 2(p2−p1)a = p2²+q2²−p1²−q1²−AB²
  const [kA, mA] = [2 * (p2 - p1), p2 * p2 + q2 * q2 - p1 * p1 - q1 * q1 - ab];
  // ∠B=90°: BA²+BC²=AC² → 2(p1−p2)a = p1²+q1²−p2²−q2²−AB²
  const [kB, mB] = [2 * (p1 - p2), p1 * p1 + q1 * q1 - p2 * p2 - q2 * q2 - ab];
  // ∠C=90°: CA²+CB²=AB² → a²−(p1+p2)a+(p1p2+q1q2)=0
  const [s, t] = [p1 + p2, p1 * p2 + q1 * q2];
  const disc = s * s - 4 * t;
  const nC = disc > 0 ? 2 : disc === 0 ? 1 : 0;
  const [aA, aB] = [mA / kA, mB / kB];
  const sumC = nC === 2 ? s : nC === 1 ? s / 2 : 0;
  const sum = aA + aB + sumC;
  // 흔한 오류: C 의 경우를 빠뜨림 · 중근을 두 번 · 실근이 없는데 근의 합을 더함 · A, B 의 경우 하나를 빠뜨림
  const wrongs = [
    aA + aB,
    nC === 1 ? aA + aB + s : NaN,
    nC === 0 ? aA + aB + s : NaN,
    aB + sumC,
    aA + sumC,
  ].filter((v) => !Number.isNaN(v));
  return { ab, kA, mA, kB, mB, s, t, disc, nC, aA, aB, sumC, sum, wrongs };
}
export const BRANCH = [
  "C 에서 직각인 경우의 실근이 둘",
  "C 에서 직각인 경우의 실근이 하나(중근)",
  "C 에서 직각인 경우의 실근이 없다",
];
export const keyOf = (...a: Args) => axisKey(...a, 0).replace("axis:", "rt:");

export const rightSum = spec<Args>({
  key: KEY,
  format: "단답형",
  // 검토 10: 세 경우로 나누고 근의 개수를 판별식으로 가린다 — 심화하
  difficulty: "심화하",
  title: "직각삼각형이 되도록 하는 꼭짓점의 모든 값의 합",
  ability: "reasoning",
  plan: "직각인 꼭짓점을 세 경우로 나누어 피타고라스 정리로 방정식을 세우고, 이차방정식이 되는 경우는 판별식으로 실근의 개수를 가려 서로 다른 값을 모두 더한다.",
  why: "직각인 꼭짓점을 세 경우로 나누고, 이차방정식이 되는 경우의 실근의 개수를 판별식으로 가린다. 경우 나누기와 근의 판별이 함께 든다.",
  concepts: [4, 2],
  pre: ["HC10208", "HC10209"],
  bundle: "직각의 세 경우",
  prompt: `좌표평면 위의 두 점 $${P("A")}(@, @)$, $${P("B")}(@, @)$와 $x$축 위의 점 $${P("C")}(a, 0)$에 대하여 삼각형 $${P("ABC")}$가 직각삼각형이 되도록 하는 모든 실수 $a$의 값의 합을 구하시오.`,
  args: [],
  more: {
    domain: "두 점의 좌표는 0 이 아닌 -6 ~ 6 의 정수",
    when: "A, B 에서 직각인 값이 정수이고 서로 다르다. 흔한 오류(한 경우를 빠뜨림 · 중근을 두 번 셈 · 실근이 없는데 근의 합을 더함)의 합이 모두 정답과 다르다.",
    branch: BRANCH.join(" / "),
    load: "AB 의 제곱은 90 이하",
    each: () =>
      pick(
        R.flatMap((p1) => R.flatMap((q1) => R.flatMap((p2) => R.map((q2): Args => [p1, q1, p2, q2])))),
        KEY,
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
        // 검토 3: a²−sa=0 을 a 로 나누어 근 0 을 잃어도 합이 같다
        (c.t === 0 && c.nC === 2 && "C 에서 직각인 경우의 근에 0 이 있다")
      );
    },
    twin: (...a) => keyOf(...a),
    same: (...a) => [keyOf(...a)],
    count: 10,
    // 묶음에 더하는 판단(C 에서 직각인 경우와 그 근의 판별)을 빼면: 실근이 있으면 그 경우를 빠뜨리고, 없으면 근의 합을 더한다.
    drop: (...a) => {
      const c = partsOf(...a);
      return `$${c.nC === 0 ? c.aA + c.aB + c.s : c.aA + c.aB}$`;
    },
  },
  make(...a) {
    const [p1, q1, p2, q2] = a;
    const c = partsOf(...a);
    const sqA = `(a${sgn(-p1)})^2+${wr(q1)}^2`;
    const sqB = `(a${sgn(-p2)})^2+${wr(q2)}^2`;
    const quad = `a^2${c.s === 0 ? "" : c.s === 1 ? "-a" : c.s === -1 ? "+a" : `${sgn(-c.s)}a`}${sgn(c.t)}=0`;
    const third =
      c.nC === 2
        ? `판별식 $D=${wr(-c.s)}^2-4\\times ${wr(c.t)}=${c.disc}>0$이므로 서로 다른 두 실근을 갖고, 두 근의 합은 $${c.s}$이다.`
        : c.nC === 1
          ? `판별식 $D=${wr(-c.s)}^2-4\\times ${wr(c.t)}=0$이므로 중근 $a=${c.s / 2}$를 갖는다.`
          : `판별식 $D=${wr(-c.s)}^2-4\\times ${wr(c.t)}=${c.disc}<0$이므로 실근이 없다.`;
    const parts = [c.aA, c.aB, ...(c.nC ? [c.sumC] : [])].filter((v) => v !== 0);
    const joined = parts.map((v, i) => (i === 0 || v < 0 ? `${v}` : `+${v}`)).join("");
    return {
      branch: BRANCH[2 - c.nC]!,
      slots: [p1, q1, p2, q2],
      answer: `$${c.sum}$`,
      steps: [
        `$\\overline{${P("AB")}}^2=(${p2}-${wr(p1)})^2+(${q2}-${wr(q1)})^2=${c.ab}$이고 $\\overline{${P("AC")}}^2=${sqA}$, $\\overline{${P("BC")}}^2=${sqB}$이다. 직각인 꼭짓점에 따라 세 경우로 나눈다.`,
        `(i) $\\angle ${P("A")}=90^{\\circ}$일 때 $\\overline{${P("AB")}}^2+\\overline{${P("AC")}}^2=\\overline{${P("BC")}}^2$에서 $${c.ab}+${sqA}=${sqB}$이므로 $${c.kA}a=${c.mA}$, 곧 $a=${c.aA}$이다.`,
        `(ii) $\\angle ${P("B")}=90^{\\circ}$일 때 $\\overline{${P("BA")}}^2+\\overline{${P("BC")}}^2=\\overline{${P("AC")}}^2$에서 $${c.ab}+${sqB}=${sqA}$이므로 $${c.kB}a=${c.mB}$, 곧 $a=${c.aB}$이다.`,
        `(iii) $\\angle ${P("C")}=90^{\\circ}$일 때 $\\overline{${P("CA")}}^2+\\overline{${P("CB")}}^2=\\overline{${P("AB")}}^2$에서 $${sqA}+${sqB}=${c.ab}$을 정리하면 $${quad}$이다. ${third}`,
        parts.length > 1
          ? `따라서 모든 $a$의 값의 합은 $${joined}=${c.sum}$이다.`
          : `따라서 모든 $a$의 값의 합은 $${c.sum}$이다.`,
      ],
    };
  },
  check(slots) {
    const [P1, Q1, P2, Q2] = slots.map(int);
    need(P1 !== P2, "두 점의 x좌표가 같습니다.");
    // 다른 길: 직각인 꼭짓점에서 두 변의 좌표의 차를 곱해 더한 값이 0 이다(수직 조건).
    // A: (P2−P1)(a−P1)+(Q2−Q1)(0−Q1)=0 · B: (P1−P2)(a−P2)+(Q1−Q2)(0−Q2)=0 · C: (P1−a)(P2−a)+Q1Q2=0
    const aA = P1 + ((Q2 - Q1) * Q1) / (P2 - P1);
    const aB = P2 + ((Q1 - Q2) * Q2) / (P1 - P2);
    const D = (P1 - P2) ** 2 - 4 * Q1 * Q2;
    const sumC = D > 0 ? P1 + P2 : D === 0 ? (P1 + P2) / 2 : 0;
    const total = aA + aB + sumC;
    need(Number.isInteger(total), "합이 정수가 아닙니다.");
    return res(total, [aA], [aB]);
  },
});
