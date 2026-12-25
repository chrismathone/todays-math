/**
 * 11-2 두 축에 접하는 원의 방정식 (기본 · 단답형 · 그림 없음). 설계 §3 · 묶음 «축에 접하면 반지름 = 좌표».
 *
 * 판단 하나: 두 좌표축에 접하면 |a| = |b| = r — 중심이 어느 사분면인지로 부호가 정해져 중심은 (±r, ±r) 이다.
 * 묻는 것: 일반형 x²+y²+Ax+By+C=0 의 AB+C(= r²(4s₁s₂ − 1) — 사분면의 부호를 하나 잘못 잡으면 값이 바뀐다).
 * 핵심 실수(`test` — 실수대로 끝까지 셈한 값이 정답과 다름): ③ 사분면의 부호를 하나 잘못 잡음 ⑤ r² 을 좌표로 ② 중심의 부호(일반형의 계수).
 * 같은 원 열쇠(|a| · |b| · r²)로는 반지름마다 원이 하나뿐이라, 반지름 여섯(HC20110 이 쓴 2 · 3 · 4 를 뺀 1 · 5 ~ 9)에 여섯 문항이다.
 */
import { n, need, res } from "../../check";
import { spec } from "../../spec";
import {
  circleKey,
  ft,
  general,
  pick,
  pt,
  scrub,
  span,
  standard,
  tail,
  usedBefore,
} from "./kit";

const KEY = "both-axes-tangent";
/** 사분면 1 ~ 4 · 반지름 r */
type Args = [quad: number, r: number];
const SIGN: Record<number, [number, number]> = {
  1: [1, 1],
  2: [-1, 1],
  3: [-1, -1],
  4: [1, -1],
};
const BRANCH = ["제1사분면", "제2사분면", "제3사분면", "제4사분면"] as const;
const WORD = (s: number) => (s > 0 ? "양수" : "음수");

const value = (h: number, k: number, r2: number) => {
  const [A, B, C] = general(h, k, r2);
  return A * B + C;
};

function solve(...[quad, r]: Args) {
  const [sx, sy] = SIGN[quad]!;
  const [h, k] = [sx * r, sy * r];
  const answer = value(h, k, r * r);
  const slips = [
    // ③ 사분면의 부호를 하나 잘못 잡음
    value(-h, k, r * r),
    // ⑤ r² 을 좌표로
    value(sx * r * r, sy * r * r, r * r),
  ];
  return { h, k, answer, slips };
}

function bad(...a: Args): string | false {
  const [, r] = a;
  const s = solve(...a);
  if (usedBefore(s.h, s.k, r * r)) return "HC20110 이 쓴 원";
  if (s.slips[0] === s.answer)
    return "사분면의 부호를 잘못 잡은 값이 정답과 같다";
  if (r > 1 && s.slips[1] === s.answer)
    return "r² 을 좌표로 쓴 값이 정답과 같다";
  return false;
}

function interleave(list: Args[]): Args[] {
  const lanes = [1, 2, 3, 4].map((qd) => list.filter((a) => a[0] === qd));
  const out: Args[] = [];
  for (let i = 0; lanes.some((l) => i < l.length); i++)
    for (const l of lanes) if (i < l.length) out.push(l[i]!);
  return out;
}
let pool: Args[] | undefined;
const all = () =>
  (pool ??= interleave(
    pick(
      [1, 2, 3, 4].flatMap((quad) =>
        span(1, 9)
          .map((r): Args => [quad, r])
          .filter((a) => !bad(...a)),
      ),
      `${KEY}:pool`,
      200,
    ),
  ));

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
  prompt: [
    `중심이 제$@$사분면 위에 있고 반지름의 길이가 $@$인 원이 $x$축과 $y$축에 동시에 접한다. 이 원의 방정식을 $x^{2}+y^{2}+Ax+By+C=0$이라 할 때, $AB+C$의 값을 구하시오. (단, $A$, $B$, $C$는 상수이다.)`,
  ],
  args: [],
  more: {
    domain:
      "중심의 사분면 넷 · 반지름 1 ~ 8 의 자연수(HC20110 이 쓴 원은 뺀다) — 같은 원 열쇠로 반지름마다 원 하나",
    when: "사분면의 부호를 하나 잘못 잡은 값 · r² 을 좌표로 쓴 값이 정답과 다르다(반지름 1 은 r² = r 이라 둘째는 보지 않는다).",
    branch: BRANCH.join(" / "),
    load: "부호 정하기 · 표준형 전개 한 번",
    each: all,
    test: (...a) => bad(...a),
    twin: (...a) => a.join("|"),
    same: (quad, r) => {
      const s = solve(quad, r);
      return [circleKey(s.h, s.k, r * r)];
    },
    count: 6,
    audit(...a) {
      const [quad, r] = a;
      return byText(quad, r) !== solve(...a).answer && "다시 셈한 값과 다르다";
    },
    // 묶음의 바탕(반지름 = 좌표)을 빼면 사분면의 부호를 하나 잘못 잡은 것과 같은 중심이 나온다
    drop: (...a) => `$${ft(solve(...a).slips[0]!)}$`,
  },
  make(...a) {
    if (bad(...a)) throw Error("성립하지 않는 조건");
    const [quad, r] = a;
    const s = solve(...a);
    const [sx, sy] = SIGN[quad]!;
    const [A, B, C] = general(s.h, s.k, r * r);
    return scrub({
      branch: BRANCH[quad - 1]!,
      slots: [quad, r],
      answer: `$${ft(s.answer)}$`,
      steps: [
        `중심이 제$${quad}$사분면 위에 있으므로 중심의 $x$좌표는 ${WORD(sx)}, $y$좌표는 ${WORD(sy)}이다.`,
        `$x$축과 $y$축에 동시에 접하므로 반지름의 길이는 중심의 두 좌표의 절댓값과 같다. 곧 중심은 $${pt(s.h, s.k)}$이다.`,
        `원의 방정식은 $${standard(s.h, s.k, r * r)}$이고, 전개하면 $x^{2}+y^{2}${tail(A, B, C)}=0$이다.`,
        `따라서 $A=${ft(A)}$, $B=${ft(B)}$, $C=${ft(C)}$이므로 $AB+C=${ft(s.answer)}$이다.`,
      ],
    });
  },
  check(slots) {
    const [quad, r] = slots.map((x) => Number(x));
    need([1, 2, 3, 4].includes(quad!) && r! > 0, "조건을 읽을 수 없습니다.");
    const [sx, sy] = SIGN[quad!]!;
    return res(n(byText(quad!, r!)), [
      { name: "A", value: n(-2 * sx * r!) },
      { name: "B", value: n(-2 * sy * r!) },
    ]);
  },
});

/** 사분면과 반지름으로 중심 (±r, ±r) → AB + C */
function byText(quad: number, r: number): number {
  const [sx, sy] = SIGN[quad]!;
  const [A, B] = [-2 * sx * r, -2 * sy * r];
  const C = sx * sx * r * r + sy * sy * r * r - r * r;
  return A * B + C;
}
