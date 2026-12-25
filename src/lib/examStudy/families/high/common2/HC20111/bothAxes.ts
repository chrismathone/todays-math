/**
 * 11-2 두 축에 접하는 원의 방정식 (기본 · 단답형 · 그림 없음). 설계 §3 · 묶음 «축에 접하면 반지름 = 좌표».
 *
 * 판단 하나: 두 좌표축에 접하면 |a| = |b| = r — 중심이 어느 사분면인지로 부호가 정해져 중심은 (±r, ±r) 이다.
 * 묻는 것(첫 검토 fix-111a 4): 일반형 x²+y²+Ax+By+C=0 의 A−B+C / A+B+C — 옛 물음 AB+C 는 중심의 부호를 반대로 보아도 값이 같았다.
 * 핵심 실수(`test` — 실수대로 끝까지 셈한 값이 정답과 다름): ② 중심의 부호를 반대로(반대 사분면) ③ 사분면의 부호를 하나 잘못 잡음 ⑤ r² 을 좌표로.
 * 같은 문항(첫 검토 fix-111a 3): 배수 · 맞바꿈 · 부호로 모든 문항이 하나다 — 물음마다 한 문항, 두 문항만 싣는다(검토의 11 · 14).
 */
import { n, need, res } from "../../check";
import { spec } from "../../spec";
import {
  circleKey,
  ft,
  general,
  pt,
  scrub,
  standard,
  tail,
  usedBefore,
} from "./kit";

const KEY = "both-axes-tangent";
/** 사분면 1 ~ 4 · 반지름 r · 묻는 것(1 A−B+C · 2 A+B+C) */
type Args = [quad: number, r: number, ask: number];
const SIGN: Record<number, [number, number]> = {
  1: [1, 1],
  2: [-1, 1],
  3: [-1, -1],
  4: [1, -1],
};
const BRANCH = ["제1사분면", "제2사분면", "제3사분면", "제4사분면"] as const;
const WORD = (s: number) => (s > 0 ? "양수" : "음수");
const ASKTEXT: Record<number, string> = { 1: "A-B+C", 2: "A+B+C" };

const value = (h: number, k: number, r2: number, ask: number) => {
  const [A, B, C] = general(h, k, r2);
  return ask === 1 ? A - B + C : A + B + C;
};

function solve(...[quad, r, ask]: Args) {
  const [sx, sy] = SIGN[quad]!;
  const [h, k] = [sx * r, sy * r];
  const answer = value(h, k, r * r, ask);
  const slips = [
    // ② 중심의 부호를 반대로
    value(-h, -k, r * r, ask),
    // ③ 사분면의 부호를 하나 잘못 잡음
    value(-h, k, r * r, ask),
    value(h, -k, r * r, ask),
    // ⑤ r² 을 좌표로
    value(sx * r * r, sy * r * r, r * r, ask),
  ];
  return { h, k, answer, slips };
}

function bad(...a: Args): string | false {
  const [, r] = a;
  const s = solve(...a);
  if (usedBefore(s.h, s.k, r * r)) return "HC20110 이 쓴 원";
  if (s.slips.slice(0, 3).includes(s.answer))
    return "중심의 부호를 잘못 잡은 값이 정답과 같다";
  if (r > 1 && s.slips[3] === s.answer)
    return "r² 을 좌표로 쓴 값이 정답과 같다";
  return false;
}

/** 첫 검토(fix-111a)를 지난 조건 — 검토의 11 · 14 */
const REVIEWED: Args[] = [
  [2, 7, 1],
  [3, 6, 2],
];

export const bothAxes = spec<Args>({
  key: KEY,
  format: "단답형",
  difficulty: "기본",
  title: "두 축에 접하는 원의 방정식",
  ability: "calculation",
  plan: "중심이 있는 사분면으로 두 좌표의 부호를 정하고, 두 좌표축에 접하므로 두 좌표의 절댓값이 모두 반지름임을 써서 중심을 구한 뒤 전개한다.",
  why: "x축에 접하면 |b| = r, y축에 접하면 |a| = r 이다 — 두 축에 모두 접하면 |a| = |b| = r 이고 부호는 사분면이 정한다.",
  concepts: [2],
  pre: [],
  bundle: "축에 접하면 반지름 = 좌표",
  prompt: [1, 2].map(
    (ask) =>
      `중심이 제$@$사분면 위에 있고 반지름의 길이가 $@$인 원이 $x$축과 $y$축에 동시에 접한다. 이 원의 방정식을 $x^{2}+y^{2}+Ax+By+C=0$이라 할 때, $${ASKTEXT[ask]}$의 값을 구하시오. (단, $A$, $B$, $C$는 상수이다.)`,
  ),
  args: [],
  more: {
    domain:
      "중심의 사분면 넷 · 반지름 1 ~ 9 의 자연수(HC20110 이 쓴 원은 뺀다) · 물음 둘 — 배수 · 맞바꿈 · 부호로 모두 같은 문항이라 물음마다 하나(검토를 지난 두 조건으로 닫았다)",
    when: "중심의 부호를 반대로 · 하나만 잘못 잡은 값 · r² 을 좌표로 쓴 값이 정답과 다르다.",
    branch: BRANCH.join(" / "),
    load: "부호 정하기 · 표준형 전개 한 번",
    each: () => REVIEWED.filter((a) => !bad(...a)),
    test: (...a) => bad(...a),
    twin: (...a) => a.join("|"),
    // 배수 · 맞바꿈 · 부호를 지우면 모든 문항이 하나 — 물음만 남는다
    same: (quad, r, ask) => {
      const s = solve(quad, r, ask);
      return [`h2f11:bothaxes:${ask}`, circleKey(s.h, s.k, r * r)];
    },
    count: 2,
    audit(...a) {
      const [quad, r, ask] = a;
      return (
        byText(quad, r, ask) !== solve(...a).answer && "다시 셈한 값과 다르다"
      );
    },
    // 묶음의 바탕(반지름 = 좌표)을 빼면 중심의 부호를 하나 잘못 잡은 것과 같은 중심이 나온다
    drop: (...a) => `$${ft(solve(...a).slips[1]!)}$`,
  },
  make(...a) {
    if (bad(...a)) throw Error("성립하지 않는 조건");
    const [quad, r, ask] = a;
    const s = solve(...a);
    const [sx, sy] = SIGN[quad]!;
    const [A, B, C] = general(s.h, s.k, r * r);
    return scrub({
      branch: BRANCH[quad - 1]!,
      form: ask - 1,
      slots: [quad, r],
      answer: `$${ft(s.answer)}$`,
      steps: [
        `중심이 제$${quad}$사분면 위에 있으므로 중심의 $x$좌표는 ${WORD(sx)}, $y$좌표는 ${WORD(sy)}이다.`,
        `$x$축과 $y$축에 동시에 접하므로 반지름의 길이는 중심의 두 좌표의 절댓값과 같다. 곧 중심은 $${pt(s.h, s.k)}$이다.`,
        `원의 방정식은 $${standard(s.h, s.k, r * r)}$이고, 전개하면 $x^{2}+y^{2}${tail(A, B, C)}=0$이다.`,
        `따라서 $A=${ft(A)}$, $B=${ft(B)}$, $C=${ft(C)}$이므로 $${ASKTEXT[ask]}=${ft(s.answer)}$이다.`,
      ],
    });
  },
  check(slots, form) {
    const [quad, r] = slots.map((x) => Number(x));
    need([1, 2, 3, 4].includes(quad!) && r! > 0, "조건을 읽을 수 없습니다.");
    const [sx, sy] = SIGN[quad!]!;
    return res(n(byText(quad!, r!, form + 1)), [
      { name: "A", value: n(-2 * sx * r!) },
      { name: "B", value: n(-2 * sy * r!) },
    ]);
  },
});

/** 사분면과 반지름으로 중심 (±r, ±r) → A−B+C · A+B+C */
function byText(quad: number, r: number, ask: number): number {
  const [sx, sy] = SIGN[quad]!;
  const [A, B] = [-2 * sx * r, -2 * sy * r];
  const C = sx * sx * r * r + sy * sy * r * r - r * r;
  return ask === 1 ? A - B + C : A + B + C;
}
