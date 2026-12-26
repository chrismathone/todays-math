/**
 * 19-10 대칭이동을 이용한 최단 거리(과정) (심화중 · 서술형 · 그림 없음). 설계 `2 · 묶음 «위치» · 총괄 HC20119 지시 11.
 *
 * 판단: 같은 쪽에 있는 두 점 A, B 와 축(또는 직선 y = x) 위의 점 P — A 를 대칭이동한 점 A′ 에 대하여 대칭축은 선분 AA′ 의 수직이등분선이라
 * AP = A′P 이고, AP + PB = A′P + PB ≥ A′B 이며 등호는 P 가 선분 A′B 위에 있을 때다(A′, B 는 대칭축의 서로 반대쪽이라 선분 A′B 는 대칭축과 만난다).
 * 갈래(설계 `4 의 6 — 한 발문에 둘을 묶지 않는다): 최솟값 / 그때의 점 P 의 좌표 하나. 대칭은 x축 · y축 · 직선 y = x 하나씩.
 * 두 축을 거치는 꺾인 길(공개 문항 H1-035)은 내지 않는다 — 한 직선 위의 점 하나만 거친다.
 * 최솟값은 근호가 남는 것만 둔다(완전제곱수 — 3 : 4 : 5 꼴로 떨어지는 것 — 은 두지 않는다).
 * 채점: 기준 1 대칭점과 AP = A′P 의 까닭 · 기준 2 A′P + PB ≥ A′B 와 등호 조건 · 기준 3 A′B 의 길이(최솟값) 또는 직선 A′B 와 대칭축의 교점(점 P).
 * 흔한 오류는 그 문항의 수로 실제로 나오는 값만: 다른 대칭으로 잡은 점 · 대칭이동하지 않은 선분 AB · 직선 AB 와 대칭축의 교점.
 * 같은 문항 열쇠: 두 점의 차례 · 뒤집기 · 맞바꿈을 지운 꼴 `h2f19:sp:…`(두 갈래가 같은 두 점을 쓰지 않는다).
 */
import { E, eq, n as num, need, res } from "../../check";
import { spec } from "../../spec";
import {
  about,
  flip,
  gcd2,
  lineOf,
  MIRROR_TEXT,
  pick,
  pointsKey,
  pt,
  rootText,
  scrub,
  span,
} from "./kit";

const KEY = "reflect-short-path";
/** 갈래(0 최솟값 · 1 점 P) · 대칭(0 x축 · 1 y축 · 3 y = x) · A(ax, ay) · B(bx, by) */
type Args = [
  br: number,
  k: number,
  ax: number,
  ay: number,
  bx: number,
  by: number,
];
const BRANCH = ["최솟값", "점 P"] as const;
/** 흔한 오류(기준 1)의 다른 대칭: x축 ↔ y축 · y = x → 원점 */
const WRONG: Record<number, number> = { 0: 1, 1: 0, 3: 2 };

/** 점의 대칭축에 대한 쪽(부호) — 0 이면 대칭축 위 */
const side = (k: number, x: number, y: number) =>
  Math.sign(k === 0 ? y : k === 1 ? x : y - x);
const d2Of = (p: [number, number], q: [number, number]) =>
  (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2;
const isSquare = (v: number) => Number.isInteger(Math.sqrt(v));

/** 두 점을 지나는 직선 ux + vy + w = 0(기약 · 첫 계수 양수) */
function through(p: [number, number], q: [number, number]) {
  let [u, v] = [q[1] - p[1], p[0] - q[0]];
  let w = -(u * p[0] + v * p[1]);
  const g = gcd2(gcd2(Math.abs(u), Math.abs(v)), Math.abs(w)) || 1;
  [u, v, w] = [u / g, v / g, w / g];
  if (u < 0 || (u === 0 && v < 0)) [u, v, w] = [-u, -v, -w];
  return [u, v, w] as [number, number, number];
}
/** 직선 ux + vy + w = 0 과 대칭축의 교점에서 묻는 좌표(x축 · y = x 는 x좌표, y축은 y좌표) — 평행이면 NaN */
function meet(k: number, [u, v, w]: [number, number, number]) {
  const den = k === 0 ? u : k === 1 ? v : u + v;
  return den === 0 ? NaN : -w / den;
}

function solve(...g: Args) {
  const [, k, ax, ay, bx, by] = g;
  const A: [number, number] = [ax, ay];
  const B: [number, number] = [bx, by];
  const A1 = flip(k, ax, ay);
  const line = through(A1, B);
  const W = flip(WRONG[k]!, ax, ay);
  return {
    A1,
    d2: d2Of(A1, B),
    line,
    t: meet(k, line),
    ab2: d2Of(A, B),
    W,
    wrong2: d2Of(W, B),
    t0: meet(k, through(A, B)),
  };
}

function bad(...g: Args): string | false {
  const [br, k, ax, ay, bx, by] = g;
  if (br !== 0 && br !== 1) return "갈래";
  if (k !== 0 && k !== 1 && k !== 3) return "대칭";
  const [sa, sb] = [side(k, ax, ay), side(k, bx, by)];
  if (!sa || !sb) return "대칭축 위의 점";
  if (sa !== sb) return "두 점이 서로 반대쪽";
  if (ax === bx && ay === by) return "같은 점";
  const s = solve(...g);
  const [u, v] = s.line;
  if (!u || !v) return "직선 A′B 가 축에 평행";
  if (s.d2 > 200) return "거리가 큼";
  const printed = [ax, ay, bx, by].map(Math.abs);
  if (br === 0) {
    if (isSquare(s.d2)) return "최솟값이 정수(3 : 4 : 5 꼴)";
    if (s.wrong2 === s.d2) return "다른 대칭의 값이 정답과 같다";
    if ((bx + s.A1[0]) ** 2 + (by - s.A1[1]) ** 2 === s.d2)
      return "가로의 합을 써도 답이 같다";
  } else {
    if (!Number.isInteger(s.t) || s.t === 0)
      return "점 P 의 좌표가 정수가 아니거나 0";
    if (Math.abs(s.t) > 12) return "점 P 가 멂";
    if (!Number.isFinite(s.t0)) return "직선 AB 가 대칭축에 평행";
    if (s.t0 === s.t) return "직선 AB 와의 교점이 정답과 같다";
    if (printed.includes(Math.abs(s.t))) return "답이 발문의 수와 같다";
  }
  return false;
}

/** 두 점의 차례까지 지운 같은 문항 열쇠 */
const pairKey = (k: number, A: [number, number], B: [number, number]) =>
  [pointsKey(k, [A, B]), pointsKey(k, [B, A])].sort()[0]!;

let pool: Args[] | undefined;
export const all = () =>
  (pool ??= (() => {
    const list: Args[] = [];
    for (const br of [0, 1])
      for (const k of [0, 1, 3])
        for (const ax of span(-6, 6))
          for (const ay of span(-6, 6))
            for (const bx of span(-6, 6))
              for (const by of span(-6, 6)) {
                const g: Args = [br, k, ax, ay, bx, by];
                if (!bad(...g)) list.push(g);
              }
    const lane = (br: number, k: number) =>
      pick(
        list.filter((g) => g[0] === br && g[1] === k),
        `${KEY}:${br}${k}`,
        30,
      );
    const lanes = [
      lane(0, 0),
      lane(1, 3),
      lane(0, 3),
      lane(1, 0),
      lane(0, 1),
      lane(1, 1),
    ];
    const out: Args[] = [];
    for (let i = 0; lanes.some((l) => i < l.length); i++)
      for (const l of lanes) if (i < l.length) out.push(l[i]!);
    return out;
  })());

/** 분수 n/d 의 글(기약분수, 정수면 정수) */
function fracText(n: number, d: number) {
  const g = gcd2(Math.abs(n), Math.abs(d)) || 1;
  const [a, b] = [(n / g) * Math.sign(d), Math.abs(d) / g];
  return b === 1 ? `${a}` : `${a < 0 ? "-" : ""}\\frac{${Math.abs(a)}}{${b}}`;
}
const sq = (v: number) => (v < 0 ? `(${v})^{2}` : `${v}^{2}`);
const A_ = "\\mathrm{A}";
const B_ = "\\mathrm{B}";
const P_ = "\\mathrm{P}";
const A1_ = "\\mathrm{A'}";
const LEN = "\\overline{\\mathrm{A'B}}";
/** 묻는 좌표의 이름 */
const COORD = ["$x$좌표", "$y$좌표", "", "$x$좌표"];
/** 대칭축에 넣는 식과 푸는 글자 */
const AXIS_EQ = ["y=0", "x=0", "", "y=x"];
const SOLVE_FOR = ["x", "y", "", "x"];
/** 대칭축 위의 점 P 를 좌표 t 로 */
const P_AT = ["(t, 0)", "(0, t)", "", "(t, t)"];
const P_OF: ((t: number) => [number, number])[] = [
  (t) => [t, 0],
  (t) => [0, t],
  (t) => [t, t],
  (t) => [t, t],
];
/** (t − c)² 의 글(c = 0 이면 t²) */
const tm = (c: number) =>
  c === 0 ? "t^{2}" : `(t${c > 0 ? "-" : "+"}${Math.abs(c)})^{2}`;
/** 점 (x, y) 와 대칭축 위의 점 P 사이의 거리의 제곱 — P 의 좌표 t 로 */
const apText = (k: number, x: number, y: number) =>
  k === 0
    ? `${tm(x)}+${sq(y)}`
    : k === 1
      ? `${sq(x)}+${tm(y)}`
      : `${tm(x)}+${tm(y)}`;

/** 발문 꼴: 갈래 × 대칭(x축 · y축 · y = x) */
const KS = [0, 1, 3];
const formOf = (br: number, k: number) => br * 3 + KS.indexOf(k);
const FORMS = [0, 1].flatMap((br) =>
  KS.map((k) =>
    br === 0
      ? `두 점 $${A_}(@, @)$, $${B_}(@, @)$와 ${MIRROR_TEXT[k]} 위의 점 $${P_}$에 대하여 $\\overline{${A_}${P_}}+\\overline{${P_}${B_}}$의 최솟값을 구하는 과정을, 그 값이 최솟값이 되는 까닭을 밝혀 서술하시오.`
      : `두 점 $${A_}(@, @)$, $${B_}(@, @)$와 ${MIRROR_TEXT[k]} 위의 점 $${P_}$에 대하여 $\\overline{${A_}${P_}}+\\overline{${P_}${B_}}$의 값이 최소가 되도록 하는 점 $${P_}$의 ${COORD[k]}를 구하는 과정을, 그때 최소가 되는 까닭을 밝혀 서술하시오.`,
  ),
);

export const shortPath = spec<Args>({
  key: KEY,
  format: "서술형",
  difficulty: "심화중",
  title: "대칭이동을 이용한 최단 거리(과정)",
  ability: "reasoning",
  plan: "한 점을 대칭축에 대하여 대칭이동하여 꺾인 선 AP + PB 를 A′P + PB 로 바꾸고, A′P + PB ≥ A′B 와 등호 조건(P 가 선분 A′B 위)으로 최솟값과 그때의 점 P 를 구한다.",
  why: "꺾인 선의 최소는 «곧게 편 선분»에서 나온다. 대칭이동하지 않고 선분 AB 를 쓰면 두 점이 같은 쪽에 있어 등호가 성립하지 않는다.",
  concepts: [2],
  pre: [],
  bundle: "위치",
  prompt: FORMS,
  args: [],
  more: {
    domain:
      "두 점은 −6 ~ 6 · 대칭축(x축 · y축 · 직선 y = x)의 같은 쪽 · 대칭축 위가 아님 · 직선 A′B 는 축에 평행하지 않다 · A′B² ≤ 200 / 최솟값은 근호가 남는 것만 / 점 P 의 좌표는 0 이 아닌 정수(절댓값 12 이하) · 직선 AB 는 대칭축에 평행하지 않다",
    when: "다른 대칭으로 잡은 점의 값 · 대칭이동하지 않은 선분 AB · 직선 AB 와 대칭축의 교점이 정답과 다르다.",
    branch: BRANCH.join(" / "),
    load: "점의 대칭이동 · 두 점 사이의 거리 · 두 점을 지나는 직선 · 삼각형의 두 변의 길이의 합",
    each: all,
    test: (...a) => bad(...a),
    twin: (...a) => a.join("|"),
    same: (...a) => {
      const [, k, ax, ay, bx, by] = a;
      return [`h2f19:sp:${pairKey(k, [ax, ay], [bx, by])}`];
    },
    count: 6,
    audit(...a) {
      const got = byText(formOf(a[0], a[1]), slotsOf(...a));
      const s = solve(...a);
      const want = a[0] === 0 ? `$${rootText(s.d2)}$` : s.t;
      return got.answer !== want && "다시 셈한 값과 다르다";
    },
    // 묶음의 바탕(대칭이동)을 빼면 선분 AB 의 길이
    drop: (...a) => `$${rootText(solve(...a).ab2)}$`,
  },
  make(...g) {
    if (bad(...g)) throw Error("성립하지 않는 조건");
    const [br, k, ax, ay, bx, by] = g;
    const s = solve(...g);
    const [p, q] = s.A1;
    const mir = MIRROR_TEXT[k]!;
    const B1 = flip(k, bx, by);
    const [w0, w1] = s.W;
    const c1 = [
      `점 $${A_}${pt(ax, ay)}$를 ${about(k)} 대칭이동한 점은 $${A1_}${pt(p, q)}$이다. ${mir}은 선분 $${A_}${A1_}$의 수직이등분선이므로 ${mir} 위의 점 $${P_}$에 대하여 $\\overline{${A_}${P_}}=\\overline{${A1_}${P_}}$이다. 실제로 $${P_}${P_AT[k]}$라 하면 $\\overline{${A_}${P_}}^{2}=${apText(k, ax, ay)}=${apText(k, p, q)}=\\overline{${A1_}${P_}}^{2}$이다.`,
      `대칭점 $${A1_}${pt(p, q)}$는 바르게 구했으나 $\\overline{${A_}${P_}}=\\overline{${A1_}${P_}}$인 까닭(${mir}이 선분 $${A_}${A1_}$의 수직이등분선)을 쓰지 않았다.`,
      `점 $${B_}$를 대칭이동한 점 $\\mathrm{B'}${pt(B1[0], B1[1])}$을 써서 $\\overline{${A_}${P_}}+\\overline{${P_}${B_}}=\\overline{${A_}${P_}}+\\overline{${P_}\\mathrm{B'}}$임을 보여도 만점이다. 좌표로 거리의 제곱을 비교해도 된다.`,
      `점 $${A_}$를 ${about(WRONG[k]!)} 대칭이동하여 $${pt(w0, w1)}$로 잡았다.`,
      undefined,
      { evidence: "대칭점과 길이가 같은 까닭" },
    ];
    const ab = rootText(s.ab2);
    const sideExpr = ["y", "x", "", "y-x"][k]!;
    const aSide = k === 0 ? q : k === 1 ? p : q - p;
    const bSide = k === 0 ? by : k === 1 ? bx : by - bx;
    const c2 = [
      `따라서 $\\overline{${A_}${P_}}+\\overline{${P_}${B_}}=\\overline{${A1_}${P_}}+\\overline{${P_}${B_}}\\geq \\overline{${A1_}${B_}}$이고, 등호는 점 $${P_}$가 선분 $${A1_}${B_}$ 위에 있을 때 성립한다. 두 점 $${A1_}$, $${B_}$에서 $${sideExpr}$의 값은 각각 $${aSide}$, $${bSide}$로 부호가 다르다. 따라서 두 점은 ${mir}의 서로 반대쪽에 있으므로 선분 $${A1_}${B_}$는 ${mir}과 만나고, 그 교점이 $${P_}$일 때 가장 작다.`,
      `$\\overline{${A1_}${P_}}+\\overline{${P_}${B_}}\\geq \\overline{${A1_}${B_}}$만 쓰고 등호가 성립하는 조건(점 $${P_}$가 선분 $${A1_}${B_}$ 위)을 쓰지 않았다.`,
      `점 $${B_}$를 대칭이동한 풀이도 선분 $${A_}\\mathrm{B'}$ 및 ${mir}의 교점에서 등호가 성립하는 까닭을 보이면 만점이다. 다른 풀이도 앞의 실수를 다시 깎지 않는다.`,
      `대칭이동하지 않고 선분 $${A_}${B_}$의 길이 $${ab}$를 최솟값으로 보았다. 두 점 $${A_}$, $${B_}$는 ${mir}의 같은 쪽에 있어 선분 $${A_}${B_}$는 ${mir}과 만나지 않으므로 등호가 성립하지 않는다.`,
      undefined,
      { evidence: "부등식과 등호 조건" },
    ];
    let c3: typeof c1;
    let last: string;
    if (br === 0) {
      const root = rootText(s.d2);
      const error2 = (bx + p) ** 2 + (by - q) ** 2;

      c3 = [
        `$${LEN}^{2}=${sq(bx - p)}+${sq(by - q)}=${s.d2}$이므로 최솟값은 $${LEN}=${root}$이다.`,
        `거리의 식은 바르게 세웠으나 셈을 마치지 못했거나 잘못하였다. 앞 기준의 대칭점이 틀려도 그 점으로 바르게 셈했으면 다시 깎지 않는다.`,
        `점 $${B_}$를 대칭이동한 풀이에서 $\\overline{${A_}\\mathrm{B'}}$의 길이를 구해도 만점이다.`,
        `두 점의 $x$좌표의 차 대신 합 $${bx + p}$을 써서 $${LEN}^{2}=${sq(bx + p)}+${sq(by - q)}=${error2}$에서 $${rootText(error2)}$를 얻었다.`,
        undefined,
        { evidence: "곧게 편 선분의 길이" },
      ];
      last = `따라서 $\\overline{${A_}${P_}}+\\overline{${P_}${B_}}$의 최솟값은 $${root}$이다.`;
    } else {
      const X = SOLVE_FOR[k]!;
      // 점 P 는 선분 A′B 를 (A′ 에서 대칭축까지) : (B 에서 대칭축까지) 로 내분한다
      const da = Math.abs(k === 0 ? ay : k === 1 ? ax : ay - ax);
      const db = Math.abs(k === 0 ? by : k === 1 ? bx : by - bx);
      const gd = gcd2(da, db) || 1;
      // 흔한 오류: 직선 AB 와 대칭축의 교점(분수일 수 있다)
      const [u0, v0, w0] = through([ax, ay], [bx, by]);
      const t0 = fracText(-w0, k === 0 ? u0 : k === 1 ? v0 : u0 + v0);
      c3 = [
        `직선 $${A1_}${B_}$의 방정식 $${lineOf(...s.line)}$에 ${mir}의 식 $${AXIS_EQ[k]}$을 넣어 풀면 $${X}=${s.t}$이므로 점 $${P_}$의 좌표는 $${pt(...P_OF[k]!(s.t))}$이다.`,
        `직선 $${A1_}${B_}$의 방정식이나 내분비는 바르게 구했으나 좌표의 셈을 마치지 못했거나 잘못하였다. 앞 기준의 대칭점이 틀려도 그 점으로 바르게 구했으면 다시 깎지 않는다.`,
        `점 $${P_}$는 선분 $${A1_}${B_}$를 $${da / gd}:${db / gd}$로 내분하므로 내분점의 좌표로 구해도 된다. 직선 $${A_}\\mathrm{B'}$ 및 ${mir}의 교점으로 구해도 만점이다.`,
        `대칭이동하지 않고 직선 $${A_}${B_}$와 ${mir}의 교점을 점 $${P_}$로 잡아 $${X}=${t0}$을 얻었다.`,
        undefined,
        { evidence: "곧게 편 직선과 대칭축이 만나는 점" },
      ];
      last = `따라서 점 $${P_}$의 ${COORD[k]}는 $${s.t}$이다.`;
    }
    return scrub({
      branch: BRANCH[br]!,
      form: formOf(br, k),
      slots: slotsOf(...g),
      answer: br === 0 ? `$${rootText(s.d2)}$` : `$${s.t}$`,
      steps: [
        `점 $${A_}$를 ${about(k)} 대칭이동하여 꺾인 선을 곧게 편다.`,
        c1 as never,
        c2 as never,
        c3 as never,
        last,
      ],
    });
  },
  check(slots, form) {
    const got = byText(
      form,
      slots.map((x) => String(x)),
    );
    // 직선의 방정식은 교점이 필요한 좌표 갈래의 마지막 기준에서만 본다.
    const k = KS[form % 3]!;
    return form < 3
      ? res(got.answer as string, [E(got.ap)], got.sides, [
          eq(`${LEN}^{2}`, got.d2),
        ])
      : res(num(got.answer as number), [E(got.ap)], got.sides, [
          E(got.lhs),
          eq(SOLVE_FOR[k]!, got.answer as number),
        ]);
  },
});

function slotsOf(...g: Args): string[] {
  const [, , ax, ay, bx, by] = g;
  return [ax, ay, bx, by].map(String);
}

/** 인쇄된 두 점과 발문의 대칭으로 다시 센다(저작 쪽 셈을 부르지 않는다) */
function byText(form: number, slots: string[]) {
  const [ax, ay, bx, by] = slots.map(Number) as [
    number,
    number,
    number,
    number,
  ];
  need(
    [ax, ay, bx, by].every(Number.isInteger),
    "두 점의 좌표를 읽을 수 없습니다.",
  );
  const br = Math.floor(form / 3);
  const k = KS[form % 3]!;
  const A1: [number, number] =
    k === 0 ? [ax, -ay] : k === 1 ? [-ax, ay] : [ay, ax];
  const d2 = (bx - A1[0]) ** 2 + (by - A1[1]) ** 2;
  const line = through(A1, [bx, by]);
  const lhs = lineOf(...line).replace(/=0$/, "");
  return {
    answer: br === 0 ? `$${rootText(d2)}$` : meet(k, line),
    d2,
    sides: [
      k === 0 ? A1[1] : k === 1 ? A1[0] : A1[1] - A1[0],
      k === 0 ? by : k === 1 ? bx : by - bx,
    ],
    lhs,
    ap: apText(k, ax, ay),
  };
}
