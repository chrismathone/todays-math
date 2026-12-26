/**
 * 12-7 두 점을 바라보는 각이 직각인 점의 자취 (응용 · 단답형 · 그림 없음). 설계 §3 · 묶음 «제곱의 합 · 차».
 *
 * 판단: ∠APB = 90° (또는 두 직선 AP, BP 가 서로 수직) → 피타고라스 정리로 PA² + PB² = AB² → 전개해 2 로 나누면
 * 선분 AB 를 지름으로 하는 원(중심은 AB 의 중점, 반지름의 제곱은 AB²/4). P 가 A 나 B 이면 각이 정해지지 않으므로 두 점은 뺀다
 * (총괄 답 2 — 해설에 밝힌다. 발문은 «한 원 위에 있다»로 써서 뺀 두 점을 묻지 않는다).
 * 갈래: 각으로 / 두 직선의 수직으로 — 발문만 다르고 풂은 같다.
 * 묻는 것: 일반형 x² + y² + ax + by + c = 0 의 a + b + c / 원의 넓이 kπ 의 k.
 * 핵심 실수(`test`): 반지름을 AB 로 봄 · 중심의 부호를 바꿈(a + b + c) / 반지름의 제곱을 AB²/2 로 봄(넓이).
 * 같은 문항: 두 점만 있어 모든 조건이 닮았다 — 열쇠는 AB 의 방향(돌리기 · 뒤집기를 지움)과 자취의 원(차시 전체의 원 열쇠).
 */
import { E, n as num, need, res } from "../../check";
import { spec } from "../../spec";
import {
  P,
  circleKey,
  dihedral,
  ft,
  gcd,
  pick,
  poly,
  pt,
  scrub,
  seg,
  span,
  sqText,
  standard,
  usedBefore,
} from "./kit";

const KEY = "right-angle-locus";
/** A(a₁, a₂) · B(b₁, b₂) · 갈래(0 각 · 1 수직) · 묻는 것(0 a+b+c · 1 넓이) */
type Args = [
  a1: number,
  a2: number,
  b1: number,
  b2: number,
  br: number,
  ask: number,
];
const BRANCH = ["각으로", "두 직선의 수직으로"] as const;
const COND = [
  `$\\angle ${"\\mathrm{APB}"}=90^{\\circ}$`,
  `두 직선 $\\overleftrightarrow{\\mathrm{AP}}$, $\\overleftrightarrow{\\mathrm{BP}}$가 서로 수직`,
] as const;
const ASK = [
  "이 원의 방정식을 $x^{2}+y^{2}+ax+by+c=0$이라 할 때, $a+b+c$의 값을 구하시오. (단, $a$, $b$, $c$는 상수이다.)",
  "이 원의 넓이를 $k\\pi$라 할 때, 상수 $k$의 값을 구하시오.",
] as const;

const value = (X: number, Y: number, r2: number, ask: number) =>
  ask ? r2 : -2 * X - 2 * Y + X * X + Y * Y - r2;

function solve(...g: Args) {
  const [a1, a2, b1, b2, , ask] = g;
  const X = (a1 + b1) / 2;
  const Y = (a2 + b2) / 2;
  const L = (a1 - b1) ** 2 + (a2 - b2) ** 2;
  const r2 = L / 4;
  const answer = value(X, Y, r2, ask);
  // 반지름을 AB 로 · 중심의 부호를 바꿈 · 반지름의 제곱을 AB²/2 로
  // (넓이는 중심의 부호와 상관없어 빼고 본다)
  const slips = [
    value(X, Y, L, ask),
    ...(ask ? [] : [value(-X, -Y, r2, ask)]),
    value(X, Y, L / 2, ask),
  ];
  return { X, Y, L, r2, answer, slips };
}

function bad(...g: Args): string | false {
  const [a1, a2, b1, b2] = g;
  const s = solve(...g);
  if (a1 === b1 && a2 === b2) return "두 점이 같음";
  if (!Number.isInteger(s.X) || !Number.isInteger(s.Y))
    return "중점이 정수가 아님";
  if (usedBefore(s.X, s.Y, s.r2)) return "앞 차시가 쓴 원";
  if (s.slips.includes(s.answer)) return "실수의 값이 정답과 같다";
  if (s.answer === 0) return "답이 0";
  if ([a1, a2, b1, b2, 90].map(Math.abs).includes(Math.abs(s.answer)))
    return "답이 발문의 수와 같다";
  if (Math.abs(s.answer) > 60) return "답이 큼";
  return false;
}

function interleave(list: Args[]): Args[] {
  const lanes = [0, 1].flatMap((br) =>
    [0, 1].map((ask) => list.filter((a) => a[4] === br && a[5] === ask)),
  );
  const out: Args[] = [];
  for (let i = 0; lanes.some((l) => i < l.length); i++)
    for (const l of lanes) if (i < l.length) out.push(l[i]!);
  return out;
}
/** 첫 검토(fix-112a)를 지난 조건(통과) */
const REVIEWED: Args[] = [
  [-4, -5, -2, -1, 0, 0],
  [-5, -5, 5, -3, 1, 0],
  [5, 0, -5, 4, 0, 1],
  [2, -1, 2, 5, 1, 1],
  [2, 3, -4, -1, 0, 1],
  [0, -4, 2, 4, 1, 1],
];
/** 검토 전에 쓰던 고르기(닫은 뒤에는 쓰지 않는다 — 조건을 다시 볼 때만) */
let pool: Args[] | undefined;
export const all = () =>
  (pool ??= interleave(
    pick(
      span(-5, 5)
        .flatMap((a1) =>
          span(-5, 5).flatMap((a2) =>
            span(-5, 5).flatMap((b1) =>
              span(-5, 5).flatMap((b2) =>
                [0, 1].flatMap((br) =>
                  [0, 1].map((ask): Args => [a1, a2, b1, b2, br, ask]),
                ),
              ),
            ),
          ),
        )
        .filter((a) => !bad(...a)),
      `${KEY}:pool`,
      3000,
    ),
  ));

const dist = (x: number, y: number) => `${sqText("x", x)}+${sqText("y", y)}`;

export const rightAngle = spec<Args>({
  key: KEY,
  format: "단답형",
  difficulty: "응용",
  title: "두 점을 바라보는 각이 직각인 점의 자취",
  ability: "calculation",
  plan: "점 P 의 좌표를 (x, y) 로 놓고 직각삼각형 APB 에서 피타고라스 정리 PA² + PB² = AB² 을 x, y 의 식으로 쓴다. 정리해 x², y² 의 계수로 나누고 완전제곱식으로 고친다.",
  why: "∠APB 가 직각이면 PA² + PB² = AB² 이고, 이 식을 정리하면 선분 AB 를 지름으로 하는 원이 나온다 — 지름의 양 끝 A, B 에서는 각이 정해지지 않아 뺀다.",
  concepts: [1, 3],
  pre: [],
  bundle: "제곱의 합 · 차",
  prompt: COND.flatMap((c) =>
    ASK.map(
      (q) =>
        `두 점 $${P("A")}@$, $${P("B")}@$에 대하여 ${c}인 점 $${P("P")}$는 한 원 위에 있다. ${q}`,
    ),
  ),
  args: [],
  more: {
    domain:
      "두 점은 -5 ~ 5 의 정수 좌표(중점이 정수) · 답은 60 이하 · 앞 차시가 쓴 원은 뺀다",
    when: "반지름을 AB 로 본 값 · 중심의 부호를 바꾼 값 · 반지름의 제곱을 AB²/2 로 본 값이 정답과 다르다.",
    branch: BRANCH.join(" / "),
    load: "피타고라스 정리를 좌표로 · 정리해 2 로 나눔 · 완전제곱식 · 뺄 두 점",
    each: () => REVIEWED.filter((a) => !bad(...a)),
    test: (...a) => bad(...a),
    twin: (...a) => a.join("|"),
    same: (...a) => {
      const [a1, a2, b1, b2] = a;
      const s = solve(...a);
      const g = gcd(Math.abs(b1 - a1), Math.abs(b2 - a2)) || 1;
      return [
        `h2f12:rightdir:${dihedral((b1 - a1) / g, (b2 - a2) / g)}`,
        circleKey(s.X, s.Y, s.r2),
      ];
    },
    count: 6,
    audit(...a) {
      const s = solve(...a);
      const got = byText(pt(a[0], a[1]), pt(a[2], a[3]), a[5]);
      return got.value !== s.answer && "다시 셈한 값과 다르다";
    },
    // 묶음의 바탕(전개해 정리)을 빼고 지름을 반지름으로 본 값
    drop: (...a) => `$${ft(solve(...a).slips[0]!)}$`,
  },
  make(...g) {
    if (bad(...g)) throw Error("성립하지 않는 조건");
    const [a1, a2, b1, b2, br, ask] = g;
    const s = solve(...g);
    const raw = `${poly([
      [2, "x^{2}"],
      [2, "y^{2}"],
      [-2 * (a1 + b1), "x"],
      [-2 * (a2 + b2), "y"],
      [a1 * a1 + a2 * a2 + b1 * b1 + b2 * b2 - s.L, ""],
    ])}=0`;
    const why =
      br === 0
        ? `$\\angle \\mathrm{APB}=90^{\\circ}$이므로 삼각형 $\\mathrm{APB}$에서`
        : `두 직선 $\\overleftrightarrow{\\mathrm{AP}}$, $\\overleftrightarrow{\\mathrm{BP}}$가 서로 수직이면 $\\angle \\mathrm{APB}=90^{\\circ}$이므로 삼각형 $\\mathrm{APB}$에서`;
    const last = ask
      ? `따라서 반지름의 길이의 제곱이 $${ft(s.r2)}$이므로 원의 넓이는 $${ft(s.r2)}\\pi$이고 $k=${ft(s.r2)}$이다.`
      : `따라서 $a=${ft(-2 * s.X)}$, $b=${ft(-2 * s.Y)}$, $c=${ft(s.X * s.X + s.Y * s.Y - s.r2)}$이므로 $a+b+c=${ft(s.answer)}$이다.`;
    return scrub({
      branch: BRANCH[br]!,
      form: br * 2 + ask,
      slots: [pt(a1, a2), pt(b1, b2)],
      answer: `$${ft(s.answer)}$`,
      steps: [
        `점 $${P("P")}$의 좌표를 $(x, y)$라 하면, ${why} $${seg("PA")}^{2}+${seg("PB")}^{2}=${seg("AB")}^{2}$이다.`,
        `$${seg("PA")}^{2}=${dist(a1, a2)}$, $${seg("PB")}^{2}=${dist(b1, b2)}$, $${seg("AB")}^{2}=${s.L}$이므로 넣어 정리하면 $${raw}$이다.`,
        `양변을 $2$로 나누어 완전제곱식으로 고치면 $${standard(s.X, s.Y, s.r2)}$이다. 이 원은 선분 $${seg("AB")}$를 지름으로 하는 원이고, 점 $${P("P")}$가 점 $${P("A")}$나 점 $${P("B")}$이면 각이 정해지지 않으므로 두 점 $${P("A")}$, $${P("B")}$는 자취에서 빠진다.`,
        last,
      ],
    });
  },
  check(slots, form) {
    const got = byText(String(slots[0]), String(slots[1]), form % 2);
    return res(num(got.value), [
      E(`(x-(${got.X}))^{2}+(y-(${got.Y}))^{2}`),
      { name: `${seg("AB")}^{2}`, value: num(got.L) },
    ]);
  },
});

/** 인쇄된 두 점으로(저작 쪽 셈을 부르지 않는다): 선분 AB 를 지름으로 하는 원 */
function byText(A: string, B: string, ask: number) {
  const read = (s: string) => {
    const r = /^\((-?\d+), (-?\d+)\)$/.exec(s);
    need(!!r, "점을 읽을 수 없습니다.");
    return [Number(r![1]), Number(r![2])] as const;
  };
  const [p, q] = [read(A), read(B)];
  need(p[0] !== q[0] || p[1] !== q[1], "두 점이 같습니다.");
  const X = (p[0] + q[0]) / 2;
  const Y = (p[1] + q[1]) / 2;
  const L = (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2;
  return {
    X,
    Y,
    L,
    value: ask ? L / 4 : -2 * X - 2 * Y + X * X + Y * Y - L / 4,
  };
}
