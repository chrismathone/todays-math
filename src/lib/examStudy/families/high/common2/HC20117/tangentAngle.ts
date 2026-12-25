/**
 * 17-8 두 접선이 이루는 각 (심화하 · 단답형 · 그림 없음). 설계 §2 · 묶음 «각» · 총괄 HC20117 지시 7.
 *
 * 판단: 두 접점을 A, B, 중심을 C 라 하면 두 직각삼각형 CAP · CBP 가 합동(RHS)이므로 ∠APC = ½∠APB.
 *   삼각비는 공통수학2 밖이라 특수한 직각삼각형만 쓴다 — ∠APB = 60° 이면 ∠APC = 30° 라 CP = 2r(CP² = 4r²),
 *   90° 이면 직각이등변삼각형이라 CP² = 2r². 각은 60° 와 90° 만 쓴다(지시 7).
 * 묻는 것을 섞는다(지시 7 — r : d 가 두 가지로 몰리므로):
 *   갈래 «각»: ∠APB = θ° 의 θ(60° 만 — 90° 는 ∠ACB 와 헷갈려도 90 이라 실수가 답과 같다). «두 접선이 이루는 각»은 θ 와
 *     180° − θ 둘이라 모호하므로 ∠APB 로 묻는다.
 *   갈래 «점의 상수»: ∠APB 를 주고 점의 한 좌표 a — 모든 a 의 값의 곱 · 양수 a · 음수 a(17-4 처럼 양수 · 음수를 반씩).
 *   갈래 «반지름의 상수»: ∠APB 를 주고 원 (x − h)² + (y − k)² = r² 의 r².
 * 핵심 실수(`test`): ∠APB 와 ∠APC 를 바꿈(이루는 각과 그 절반 — 지시 7) · ∠ACB 를 답으로 · CP 의 비를 제곱하지 않음 · CP² 대신 PA² ·
 *   부호 · 두 값의 합 / (반지름) 다른 각의 비 · r = CP.
 * 같은 문항 열쇠: `h2f17:len:…`(17-2 ~ 17-7 과 같은 꼴 — 반지름의 상수는 답의 r² 로).
 */
import { eq, n as num, need, res } from "../../check";
import { spec } from "../../spec";
import {
  circleText,
  pick,
  pt,
  readEq,
  rootText,
  scrub,
  span,
  usedBefore,
} from "./kit";

const KEY = "circle-tangent-angle";
/** 갈래(0 점의 상수 · 1 반지름의 상수 · 2 각) · 묻는 것(0 곱 · 1 양수 · 2 음수 · 3 r² · 4 θ) · 미지수 자리(0 y · 1 x) · 각(0 60° · 1 90°) · 중심 · 실제 점 · r² */
type Args = [
  br: number,
  ask: number,
  side: number,
  ang: number,
  h: number,
  k: number,
  a: number,
  b: number,
  R: number,
];
const BRANCH = ["점의 상수", "반지름의 상수", "각"] as const;
const ANGLE = [60, 90] as const;
const EPS = 1e-9;
const close = (x: number, y: number) => Math.abs(x - y) < EPS;
/** CP² ÷ r² (각마다) */
const RATIO = [4, 2] as const;

function pointParts(side: number, h: number, k: number, a: number, b: number) {
  return side === 0
    ? { m: k, f: a - h, t0: b, fixed: a }
    : { m: h, f: b - k, t0: a, fixed: b };
}
function askValue(ask: number, m: number, S: number) {
  if (!(S > 0)) return NaN;
  const [p, q] = [m + Math.sqrt(S), m - Math.sqrt(S)];
  if (ask === 0) return p * q;
  const pos = [p, q].filter((t) => t > EPS);
  const neg = [p, q].filter((t) => t < -EPS);
  if (ask === 1) return pos.length === 1 ? pos[0]! : NaN;
  return neg.length === 1 ? neg[0]! : NaN;
}

function solve(...g: Args) {
  const [br, ask, side, ang, h, k, a, b, R] = g;
  const d2 = (a - h) ** 2 + (b - k) ** 2;
  if (br === 0) {
    const D = RATIO[ang]! * R;
    const { m, f, t0 } = pointParts(side, h, k, a, b);
    const S = D - f * f;
    const t1 = 2 * m - t0;
    const answer = ask === 0 ? t0 * t1 : t0;
    // 실수마다 CP² 를 다르게 잡은 값
    const wrongD: Record<string, number> = {
      // ∠APB 를 ∠APC 로: 60° 이면 ∠APC = 60° 라 CA : CP = √3 : 2
      half: ang === 0 ? (4 / 3) * R : NaN,
      // CP = 2r 을 제곱하지 않고 CP² = 2r²
      noSq: ang === 0 ? 2 * R : NaN,
      leg: [3, 1][ang]! * R,
    };
    const slips: Record<string, number> = {
      sign: -answer,
      sum: ask === 0 ? t0 + t1 : NaN,
    };
    for (const [key, w] of Object.entries(wrongD))
      slips[key] = askValue(ask, m, w - f * f);
    return { d2, D, S, m, t0, t1, answer, slips };
  }
  if (br === 2) {
    // 각: CP² = 4r² 이면 ∠APC = 30°, ∠APB = 60°
    return {
      d2,
      D: d2,
      S: NaN,
      m: NaN,
      t0: NaN,
      t1: NaN,
      answer: 60,
      slips: { half: 30, acb: 120 } as Record<string, number>,
    };
  }
  // 반지름의 상수: r² = CP² ÷ 비
  const answer = d2 / RATIO[ang]!;
  const slips: Record<string, number> = {
    cp: d2,
    other: d2 / RATIO[1 - ang]!,
  };
  return { d2, D: d2, S: NaN, m: NaN, t0: NaN, t1: NaN, answer, slips };
}

function bad(...g: Args): string | false {
  const [br, ask, side, ang, h, k, a, b, R] = g;
  if (ang !== 0 && ang !== 1) return "각";
  if (br === 0 && (ask < 0 || ask > 2)) return "묻는 것";
  if (br === 1 && (ask !== 3 || side !== 0)) return "반지름의 상수의 물음";
  if (br === 2 && (ask !== 4 || side !== 0 || ang !== 0)) return "각의 물음";
  if (Math.abs(a) > 9 || Math.abs(b) > 9) return "점의 좌표가 큼";
  const s = solve(...g);
  if (s.d2 > 90) return "점이 멂";
  if (br === 0) {
    if (!close(s.d2, s.D)) return "실제 점이 각의 조건을 만족하지 않음";
    if (usedBefore(h, k, R)) return "앞 차시의 원";
    if (s.t0 === s.t1) return "미지수가 한 값";
    if (ask === 0 && s.t0 < s.t1) return "같은 문항(두 근의 차례)";
    if (ask === 1 && !(s.t0 > 0 && s.t1 <= 0)) return "양수가 하나가 아님";
    if (ask === 2 && !(s.t0 < 0 && s.t1 >= 0)) return "음수가 하나가 아님";
    if (pointParts(side, h, k, a, b).f === 0) return "고정 좌표가 중심과 같음";
  } else if (br === 1) {
    if (R !== 1) return "반지름의 상수는 r² 를 답으로(R 칸은 1)";
    if (a === h || b === k)
      return "점이 중심과 가로 · 세로로 나란함(0 을 더하는 식)";
    if (!Number.isInteger(s.answer) || s.answer < 2) return "r² 가 정수가 아님";
    if (usedBefore(h, k, s.answer)) return "앞 차시의 원";
  } else {
    if (s.d2 !== 4 * R) return "CP² = 4r² 가 아님";
    if (a === h || b === k)
      return "점이 중심과 가로 · 세로로 나란함(0 을 더하는 식)";
    if (usedBefore(h, k, R)) return "앞 차시의 원";
  }
  if (s.answer === 0) return "답이 0";
  if (br !== 2 && Math.abs(s.answer) > 30) return "답이 큼";
  for (const [key, w] of Object.entries(s.slips))
    if (Number.isFinite(w) && close(w, s.answer))
      return `실수(${key})의 값이 정답과 같다`;
  const printed =
    br === 0
      ? [pointParts(side, h, k, a, b).fixed, h, k, R, ANGLE[ang]]
      : br === 1
        ? [a, b, h, k, ANGLE[ang]]
        : [a, b, h, k, R];
  if (printed.map(Math.abs).includes(Math.abs(s.answer)))
    return "답이 발문의 수와 같다";
  return false;
}

const shapeKey = (u: number, v: number, R: number) => {
  const [p, q] = [Math.abs(u), Math.abs(v)].sort((x, y) => x - y);
  return `${R}|${p}|${q}`;
};

let pool: Args[] | undefined;
export const all = () =>
  (pool ??= (() => {
    const list: Args[] = [];
    for (const h of span(-3, 3))
      for (const k of span(-3, 3))
        for (const a of span(-9, 9))
          for (const b of span(-9, 9)) {
            const d2 = (a - h) ** 2 + (b - k) ** 2;
            for (const ang of [0, 1]) {
              // 점의 상수: CP² = 비 × r² 를 만족하는 r² 만
              const R = d2 / RATIO[ang]!;
              if (Number.isInteger(R) && R >= 2 && R <= 30)
                for (const ask of [0, 1, 2])
                  for (const side of [0, 1]) {
                    const g: Args = [0, ask, side, ang, h, k, a, b, R];
                    if (!bad(...g)) list.push(g);
                  }
              const c: Args = [1, 3, 0, ang, h, k, a, b, 1];
              if (!bad(...c)) list.push(c);
            }
            const R4 = d2 / 4;
            if (Number.isInteger(R4) && R4 >= 2 && R4 <= 30) {
              const t: Args = [2, 4, 0, 0, h, k, a, b, R4];
              if (!bad(...t)) list.push(t);
            }
          }
    const lane = (f: (g: Args) => boolean, tag: string) =>
      pick(list.filter(f), `${KEY}:${tag}`, 30);
    const lanes = [
      lane((g) => g[0] === 1 && g[3] === 0, "r60"),
      lane((g) => g[1] === 0 && g[3] === 1, "p90"),
      lane((g) => g[0] === 2, "t"),
      lane((g) => g[1] === 2, "n"),
      lane((g) => g[0] === 1 && g[3] === 1, "r90"),
      lane((g) => g[1] === 1, "y"),
      lane((g) => g[0] === 2, "t2"),
    ];
    const out: Args[] = [];
    for (let i = 0; lanes.some((l) => i < l.length); i++)
      for (const l of lanes) if (i < l.length) out.push(l[i]!);
    return out;
  })());

const sq = (n: number) => (n < 0 ? `(${n})^{2}` : `${n}^{2}`);
const minusText = (v: string, m: number) =>
  m === 0 ? v : m > 0 ? `${v}-${m}` : `${v}+${-m}`;
/** 원 (x − h)² + (y − k)² = r² 의 글 */
const rCircle = (h: number, k: number) =>
  circleText(h, k, 1).replace(/=1$/, "=r^{2}");

function slotsOf(...g: Args): string[] {
  const [br, , side, ang, h, k, a, b, R] = g;
  if (br === 0) {
    const P = side === 0 ? `(${a}, a)` : `(a, ${b})`;
    return [P, circleText(h, k, R), String(ANGLE[ang])];
  }
  if (br === 1) return [pt(a, b), rCircle(h, k), String(ANGLE[ang])];
  return [pt(a, b), circleText(h, k, R)];
}

const HEAD =
  "점 $\\mathrm{P}@$에서 원 $@$에 그은 두 접선의 접점을 각각 $\\mathrm{A}$, $\\mathrm{B}$라 할 때,";
const ASK_TEXT = [
  "모든 실수 $a$의 값의 곱을 구하시오.",
  "양수 $a$의 값을 구하시오.",
  "음수 $a$의 값을 구하시오.",
  "$r^{2}$의 값을 구하시오. (단, $r>0$)",
] as const;

/** ∠APC 와 그때의 특수한 직각삼각형 */
function special(ang: number) {
  return [
    {
      half: 30,
      text: "$\\angle \\mathrm{APC}=30^{\\circ}$인 직각삼각형이고 $\\overline{\\mathrm{CP}}=2\\overline{\\mathrm{CA}}$",
    },
    {
      half: 45,
      text: "$\\angle \\mathrm{APC}=45^{\\circ}$인 직각이등변삼각형이고 $\\overline{\\mathrm{PA}}=\\overline{\\mathrm{CA}}$",
    },
  ][ang]!;
}
/** CP² = (비) × r² 의 글 */
const ratioText = (ang: number, r2: string) =>
  [`4\\times ${r2}`, `2\\times ${r2}`][ang]!;
const CONGRUENT = `반지름 $\\mathrm{CA}$, $\\mathrm{CB}$와 접선 $\\mathrm{PA}$, $\\mathrm{PB}$는 서로 수직이고, $\\overline{\\mathrm{CA}}=\\overline{\\mathrm{CB}}$이며 빗변 $\\mathrm{CP}$가 공통이므로 두 직각삼각형 $\\mathrm{CAP}$, $\\mathrm{CBP}$는 합동이다.`;

export const tangentAngle = spec<Args>({
  key: KEY,
  format: "단답형",
  // 첫 검토(총괄 msg_14fe587ccf6c 4): 여섯 가운데 셋이 식 한 번이라 유형 전체를 응용으로
  difficulty: "응용",
  title: "두 접선이 이루는 각",
  ability: "understanding",
  plan: "합동인 두 직각삼각형으로 ∠APC = ½∠APB 를 얻고, 특수한 직각삼각형의 변의 비로 중심과 점 사이의 거리와 반지름을 잇는다 — 거리와 반지름에서 각을 구하거나, 각에서 거리의 식을 세워 모르는 상수를 구한다.",
  why: "두 접선이 이루는 각은 중심과 점을 잇는 선분이 이등분한다 — 반으로 나눈 각이 $30^{\\circ}$, $45^{\\circ}$이면 직각삼각형의 세 변의 비가 정해져 거리와 반지름이 이어진다.",
  concepts: [2, 3],
  pre: [],
  bundle: "각",
  prompt: [
    ...ASK_TEXT.map(
      (w) => `${HEAD} $\\angle \\mathrm{APB}=@^{\\circ}$이다. ${w}`,
    ),
    `${HEAD} $\\angle \\mathrm{APB}=\\theta^{\\circ}$이다. $\\theta$의 값을 구하시오. (단, $0<\\theta<180$)`,
  ],
  args: [],
  more: {
    domain:
      "∠APB 는 60° · 90° · 각: CP² = 4r² 인 점과 원(60° 만) · 점의 상수: 표준형의 원(중심 −3 ~ 3, 반지름의 제곱 2 ~ 30, 앞 차시가 쓴 원은 뺀다) · 점의 한 좌표가 a · 반지름의 상수: (x − h)² + (y − k)² = r² 의 r²(정수 2 이상) · 점의 좌표 −9 ~ 9 · 중심과 점 사이 거리의 제곱 90 이하 · 답은 0 이 아니고 절댓값 30 이하(각 제외)",
    when: "∠APB 와 ∠APC 를 바꾼 값 · ∠ACB · CP 의 비를 제곱하지 않은 값 · CP² 대신 PA² 를 쓴 값 · 부호를 바꾼 값 · 두 값의 합(점의 상수) / 다른 각의 비 · r = CP 로 본 값(반지름의 상수)이 정답과 다르다.",
    branch: [
      `${BRANCH[0]} · 곱`,
      `${BRANCH[0]} · 양수`,
      `${BRANCH[0]} · 음수`,
      BRANCH[1],
      BRANCH[2],
    ].join(" / "),
    load: "접선과 반지름의 수직 · 직각삼각형의 합동 · 특수한 직각삼각형의 변의 비 · 두 점 사이의 거리 · 이차방정식",
    each: all,
    test: (...a) => bad(...a),
    twin: (...a) => a.join("|"),
    same: (...a) => {
      const [br, , side, , h, k, x, y, R] = a;
      const s = solve(...a);
      const r2 = br === 1 ? s.answer : R;
      const keys = [`h2f17:len:${shapeKey(x - h, y - k, r2)}`];
      if (br === 0) {
        const other =
          side === 0
            ? shapeKey(x - h, s.t1 - k, R)
            : shapeKey(s.t1 - h, y - k, R);
        keys.push(`h2f17:len:${other}`);
      }
      return [...new Set(keys)];
    },
    count: 6,
    audit(...a) {
      const got = byText(a[1], ...(slotsOf(...a) as [string, string, string]));
      return !close(got.value, solve(...a).answer) && "다시 셈한 값과 다르다";
    },
    // 묶음의 바탕(각을 반으로)을 빼면 ∠APB 와 ∠APC 를 바꾼 값 — 그 실수가 없는 각이면 CP² 대신 PA²
    drop: (...a) => {
      const sl = solve(...a).slips;
      const v = [sl.half, sl.leg, sl.other].find(
        (x) => x !== undefined && Number.isFinite(x),
      );
      return `$${Math.round((v ?? 0) * 1000) / 1000}$`;
    },
  },
  make(...g) {
    if (bad(...g)) throw Error("성립하지 않는 조건");
    const [br, ask, side, ang, h, k, a, b, R] = g;
    const s = solve(...g);
    const slots = slotsOf(...g);
    const sp = special(ang);
    const C = `$\\mathrm{C}${pt(h, k)}$`;
    const halfText = `따라서 $\\angle \\mathrm{APC}=\\dfrac{1}{2}\\angle \\mathrm{APB}=${sp.half}^{\\circ}$이다.`;
    if (br === 0) {
      const { m, f } = pointParts(side, h, k, a, b);
      const fixedSq = sq(f);
      const aSq = m === 0 ? "a^{2}" : `(${minusText("a", m)})^{2}`;
      const cp = side === 0 ? `${fixedSq}+${aSq}` : `${aSq}+${fixedSq}`;
      const roots = [m + Math.sqrt(s.S), m - Math.sqrt(s.S)];
      const last =
        ask === 0
          ? `따라서 모든 실수 $a$의 값의 곱은 $${roots[0]}\\times ${roots[1]! < 0 ? `(${roots[1]})` : roots[1]}=${s.answer}$이다.`
          : `이 가운데 ${ask === 1 ? "양수" : "음수"}는 $a=${s.answer}$이다.`;
      return scrub({
        branch: `${BRANCH[0]} · ${["곱", "양수", "음수"][ask]}`,
        form: ask,
        slots,
        answer: `$${s.answer}$`,
        steps: [
          `원의 중심은 ${C}, 반지름의 길이는 $${rootText(R)}$이다. ${CONGRUENT} ${halfText}`,
          `삼각형 $\\mathrm{CAP}$는 ${sp.text}이므로 $\\overline{\\mathrm{CP}}^{2}=${ratioText(ang, String(R))}=${s.D}$이다.`,
          `두 점 사이의 거리로 쓰면 $\\overline{\\mathrm{CP}}^{2}=${cp}$이다. $${fixedSq}=${f * f}$이므로 $${aSq}=${s.D}-${f * f}=${s.S}$이고, $${minusText("a", m)}=\\pm ${Math.sqrt(s.S)}$에서 $a=${roots[0]}$ 또는 $a=${roots[1]}$이다.`,
          last,
        ],
      });
    }
    if (br === 1) {
      const r2Text = ["\\dfrac{", "\\dfrac{"][ang]!;
      const den = ["4", "2"][ang]!;
      return scrub({
        branch: BRANCH[1],
        form: 3,
        slots,
        answer: `$${s.answer}$`,
        steps: [
          `원의 중심은 ${C}, 반지름의 길이는 $r$이고, $\\overline{\\mathrm{CP}}^{2}=${sq(a - h)}+${sq(b - k)}=${s.d2}$이다.`,
          `${CONGRUENT} ${halfText}`,
          `삼각형 $\\mathrm{CAP}$는 ${sp.text}이므로 $\\overline{\\mathrm{CP}}^{2}=${ratioText(ang, "r^{2}")}$이다.`,
          `따라서 $r^{2}=${r2Text}${s.d2}}{${den}}=${s.answer}$이다.`,
        ],
      });
    }
    return scrub({
      branch: BRANCH[2],
      form: 4,
      slots,
      answer: "$60$",
      steps: [
        `원의 중심은 ${C}, 반지름의 길이는 $${rootText(R)}$이고, $\\overline{\\mathrm{CP}}^{2}=${sq(a - h)}+${sq(b - k)}=${s.d2}$이다.`,
        // 첫 검토 8: 직각이라는 까닭(합동)을 먼저, 그다음 변의 비 → 각
        CONGRUENT,
        `$\\overline{\\mathrm{CP}}^{2}=${s.d2}=4\\times ${R}$이므로 $\\overline{\\mathrm{CP}}=2\\overline{\\mathrm{CA}}$이다. 직각삼각형 $\\mathrm{CAP}$에서 빗변이 $\\overline{\\mathrm{CA}}$의 $2$배이므로 $\\angle \\mathrm{APC}=30^{\\circ}$이다.`,
        `따라서 $\\angle \\mathrm{APB}=2\\angle \\mathrm{APC}=60^{\\circ}$이고 $\\theta=60$이다.`,
      ],
    });
  },
  check(slots, form) {
    const got = byText(
      form,
      String(slots[0]),
      String(slots[1]),
      slots[2] === undefined ? "" : String(slots[2]),
    );
    return res(
      num(got.value),
      [eq("\\overline{\\mathrm{CP}}^{2}", got.cp2)],
      ...got.roots.map((r) => [eq("a", r)]),
    );
  },
});

/** 인쇄된 점 · 원 · 각으로(저작 쪽 셈을 부르지 않는다) */
function byText(ask: number, P0: string, C0: string, A0: string) {
  if (ask === 4) {
    const c = readEq(C0.trim());
    const m = /^\((-?\d+), (-?\d+)\)$/.exec(P0.trim());
    need(!!m, "점을 읽을 수 없습니다.");
    const [a, b] = [Number(m![1]), Number(m![2])];
    const d2 = (a - c.h) ** 2 + (b - c.k) ** 2;
    need(d2 === 4 * c.r2, "중심과 점 사이의 거리가 반지름의 2배가 아닙니다.");
    return { value: 60, cp2: d2, roots: [] as number[] };
  }
  const ang = ANGLE.indexOf(Number(A0.trim()) as (typeof ANGLE)[number]);
  need(ang >= 0, "각을 읽을 수 없습니다.");
  const ratio = RATIO[ang]!;
  if (ask === 3) {
    const c = readEq(C0.trim().replace(/=r\^\{2\}$/, "=1"));
    const m = /^\((-?\d+), (-?\d+)\)$/.exec(P0.trim());
    need(!!m, "점을 읽을 수 없습니다.");
    const [a, b] = [Number(m![1]), Number(m![2])];
    const d2 = (a - c.h) ** 2 + (b - c.k) ** 2;
    return { value: d2 / ratio, cp2: d2, roots: [] as number[] };
  }
  const c = readEq(C0.trim());
  const my = /^\((-?\d+), a\)$/.exec(P0.trim());
  const mx = /^\(a, (-?\d+)\)$/.exec(P0.trim());
  need(!!my || !!mx, "점을 읽을 수 없습니다.");
  const [fixed, centreFixed, m] = my
    ? [Number(my[1]), c.h, c.k]
    : [Number(mx![1]), c.k, c.h];
  const D = ratio * c.r2;
  const S = D - (fixed - centreFixed) ** 2;
  need(S > 0, "점의 상수가 실수가 아닙니다.");
  const s = Math.sqrt(S);
  return { value: askValue(ask, m, S), cp2: D, roots: [m + s, m - s] };
}
