/**
 * 13-10 공통현의 길이가 주어질 때 계수 (심화하 · 단답형 · 그림 없음). 설계 §3 · 묶음 «길이».
 *
 * 판단: 두 식을 빼서 공통현 → 첫 원의 중심에서 공통현까지의 거리 d 는 d² = r² − (길이의 절반)² → 점과 직선 사이의 거리의 식에서
 * 절댓값(제곱)의 두 경우 → 미지수의 두 값. 두 값 모두 d < r 이라 공통현의 직선이 첫 원과 두 점에서 만나고, 그 두 점은 둘째 식(= 첫 식 −
 * 직선의 식)도 만족시키므로 두 원이 만나는지는 따로 확인하지 않는다(총괄 5 — 해설에 한 줄) · 두 값 모두 둘째 식이 원인지 확인한다.
 * 묻는 것: 두 값 중 작은 값 / 큰 값. 두 값의 합은 근과 계수의 관계로 공통현의 길이와 상관없이 정해지고(발문의 길이가 답에 쓰이지 않는다),
 * 두 값의 곱은 미지수의 부호를 바꾼 식(+a → −a)에서도 같아 발문의 부호가 답에 쓰이지 않는다 — 둘 다 묻지 않는다(총괄 5 를 합 0 으로 지킨다).
 * 갈래: 미지수가 둘째 원의 상수항 / 둘째 원의 x 의 계수(a 의 이차방정식 — 두 근의 합이 0 이 아니어야 부호가 답에 쓰인다).
 * 핵심 실수(`test` — 끝까지 셈한 값이 정답과 다름): ④ 길이를 절반으로 나누지 않음 · 피타고라스 정리의 부호 · 한 경우만(큰 값이면 작은 값)
 * · (상수항) √(a² + b²) 로 나누지 않음.
 */
import { E, coef, eq, int, minus, n as num, need, put, res } from "../../check";
import { spec } from "../../spec";
import {
  ft,
  gcd,
  general,
  pick,
  poly,
  pt,
  rootText,
  scrub,
  span,
  standard,
  usedBefore,
} from "./kit";

const KEY = "chord-length-given";
/** 갈래(0 상수항 · 1 x 의 계수) · 묻는 것(0 작은 값 · 1 큰 값) · 첫 원 · 둘째 원의 A2(갈래 0) · B2 · C2(갈래 1) · 공통현의 길이의 제곱 */
type Args = [
  br: number,
  ask: number,
  h1: number,
  k1: number,
  R1: number,
  A2: number,
  B2: number,
  C2: number,
  L2: number,
];
const BRANCH = ["미지수가 상수항", "미지수가 일차항"] as const;
const ASK = [
  "상수 $a$의 값 중 작은 값을 구하시오.",
  "상수 $a$의 값 중 큰 값을 구하시오.",
] as const;

const isSq = (v: number) =>
  v >= 0 && Number.isInteger(v) && Math.round(Math.sqrt(v)) ** 2 === v;

/** 저작 쪽: 닫힌 꼴. d2 를 바꿔 넣어 실수의 값도 같은 식으로 */
function roots(
  br: number,
  h1: number,
  k1: number,
  R1: number,
  A2: number,
  B2: number,
  C2: number,
  d2: number,
) {
  const [A1, B1, C1] = general(h1, k1, R1);
  if (br === 0) {
    const s = (A1 - A2) ** 2 + (B1 - B2) ** 2;
    const u = (A1 - A2) * h1 + (B1 - B2) * k1 + C1;
    const w = Math.sqrt(d2 * s);
    return {
      lo: u - w,
      hi: u + w,
      s,
      u,
      w2: d2 * s,
      m: 0,
      c: 0,
      N: 0,
      qa: 0,
      qb: 0,
      qc: 0,
      disc: 0,
    };
  }
  // (A1 − a)x + my + c = 0 과 중심 (h1, k1) 사이의 거리의 제곱이 d² — (N − h1·a)² = d²((A1 − a)² + m²)
  const m = B1 - B2;
  const c = C1 - C2;
  const N = A1 * h1 + m * k1 + c;
  const qa = h1 * h1 - d2;
  const qb = -2 * N * h1 + 2 * d2 * A1;
  const qc = N * N - d2 * (A1 * A1 + m * m);
  const disc = qb * qb - 4 * qa * qc;
  const [x, y] = [
    (-qb - Math.sqrt(disc)) / (2 * qa),
    (-qb + Math.sqrt(disc)) / (2 * qa),
  ];
  return {
    lo: Math.min(x, y),
    hi: Math.max(x, y),
    s: 0,
    u: 0,
    w2: 0,
    m,
    c,
    N,
    qa,
    qb,
    qc,
    disc,
  };
}
const pickAsk = (ask: number, r: { lo: number; hi: number }) =>
  ask ? r.hi : r.lo;

const solve = (...g: Args) => {
  const [br, ask, h1, k1, R1, A2, B2, C2, L2] = g;
  const d2 = R1 - L2 / 4;
  const r = roots(br, h1, k1, R1, A2, B2, C2, d2);
  const answer = pickAsk(ask, r);
  // 실수: ④ 절반으로 나누지 않음 · 피타고라스의 부호 · 한 경우만 · (상수항) √s 로 나누지 않음
  const alt = (dd: number) =>
    dd > 0 ? pickAsk(ask, roots(br, h1, k1, R1, A2, B2, C2, dd)) : NaN;
  const slips = [alt(R1 - L2), alt(R1 + L2 / 4), ask ? r.lo : r.hi];
  if (br === 0)
    slips.push(
      pickAsk(ask, { lo: r.u - Math.sqrt(d2), hi: r.u + Math.sqrt(d2) }),
    );
  // 각 값에서 둘째 식의 반지름의 제곱
  const r2 = [r.lo, r.hi].map((a) =>
    br === 0 ? (A2 * A2 + B2 * B2) / 4 - a : (a * a + B2 * B2) / 4 - C2,
  );
  return { ...r, d2, answer, slips, r2 };
};

function bad(...g: Args): string | false {
  const [br, , h1, k1, R1, A2, B2, C2, L2] = g;
  const s = solve(...g);
  if (usedBefore(h1, k1, R1)) return "앞 차시가 쓴 원";
  if (!(s.d2 > 0)) return "공통현이 중심을 지나거나 없음";
  if (
    br === 0
      ? !isSq(s.w2) || s.w2 === 0
      : s.qa === 0 || !isSq(s.disc) || s.disc === 0
  )
    return "두 값이 정수가 아님";
  if (!Number.isInteger(s.lo) || !Number.isInteger(s.hi))
    return "두 값이 정수가 아님";
  // 두 근의 합이 0 이면 미지수의 부호를 바꾼 식에서도 같은 두 값이 나온다
  if (s.lo + s.hi === 0) return "두 값이 부호만 다름";
  if (br === 0 && (h1 === 0 || k1 === 0 || A2 === 0 || B2 === 0))
    return "중심이 축 위(부호가 답에 안 쓰임)";
  if (br === 1 && (h1 === 0 || k1 === 0 || B2 === 0 || s.m === 0 || C2 === 0))
    return "계수가 0";
  if (
    br === 0 &&
    (A2 === general(h1, k1, R1)[0] || B2 === general(h1, k1, R1)[1])
  )
    return "공통현이 축에 평행";
  if (s.r2.some((v) => !(v > 0))) return "어느 값에서 둘째 식이 원이 아님";
  const [A1, B1, C1] = general(h1, k1, R1);
  const shown = [A1, B1, C1, A2, B2, C2, s.lo, s.hi];
  if (shown.some((v) => Math.abs(v) > 30)) return "계수가 큼";
  if (s.answer === 0 || Math.abs(s.answer) > 400) return "답이 0 이거나 큼";
  if (s.slips.some((v) => v === s.answer)) return "실수의 값이 정답과 같다";
  if ([A1, B1, C1, A2, B2, C2, L2].map(Math.abs).includes(Math.abs(s.answer)))
    return "답이 발문의 수와 같다";
  return false;
}

/** 검토(HC20113a)를 지난 조건(수는 그대로 — 해설만 피타고라스 정리로 고침). 이 목록의 차례가 고른 차례다. */
const REVIEWED: Args[] = [
  [0, 0, 1, 1, 15, 6, -8, 0, 56],
  [1, 0, -1, -1, 24, 0, -5, 6, 64],
  [0, 1, 2, -1, 19, -2, 4, 0, 68],
  [1, 1, 4, -1, 7, 0, 5, 7, 12],
  [0, 0, -3, -3, 29, 8, 4, 0, 108],
  [1, 1, -2, -2, 16, 0, 6, 3, 44],
];
/** 검토 전에 쓰던 고르기(닫은 뒤에는 쓰지 않는다 — 조건을 다시 볼 때만) */
let pool: Args[] | undefined;
export const all = () =>
  (pool ??= (() => {
    const lanes: Args[][] = [[], [], [], []];
    // 첫 원은 정해진 차례에서 120 개만(시간 — 차시 전체를 한 번에 짓는 시험의 한도)
    const firsts = pick(
      span(-4, 4).flatMap((h1) =>
        span(-4, 4).flatMap((k1) =>
          span(2, 30)
            .filter((R1) => !usedBefore(h1, k1, R1))
            .map((R1) => [h1, k1, R1] as const),
        ),
      ),
      `${KEY}:first`,
      120,
    );
    for (const [h1, k1, R1] of firsts) {
      const [A1, B1] = general(h1, k1, R1);
      for (let H = 1; H < R1; H++) {
        const d2 = R1 - H;
        // 갈래 0: 둘째 원의 중심 (X, Y) — A2 = −2X · B2 = −2Y
        for (const X of span(-4, 4))
          for (const Y of span(-4, 4)) {
            const [A2, B2] = [-2 * X, -2 * Y];
            const s = (A1 - A2) ** 2 + (B1 - B2) ** 2;
            if (!isSq(d2 * s)) continue;
            for (const ask of [0, 1]) {
              const a: Args = [0, ask, h1, k1, R1, A2, B2, 0, 4 * H];
              if (!bad(...a)) lanes[ask]!.push(a);
            }
          }
        // 갈래 1: a 의 이차방정식의 판별식이 제곱수인 것만
        if (h1 === 0 || k1 === 0 || h1 * h1 === d2) continue;
        for (const B2 of span(-6, 6))
          for (const C2 of span(-12, 12)) {
            const m = B1 - B2;
            const N = A1 * h1 + m * k1 + (h1 * h1 + k1 * k1 - R1 - C2);
            const qa = h1 * h1 - d2;
            const qb = -2 * N * h1 + 2 * d2 * A1;
            const qc = N * N - d2 * (A1 * A1 + m * m);
            if (!isSq(qb * qb - 4 * qa * qc)) continue;
            for (const ask of [0, 1]) {
              const a: Args = [1, ask, h1, k1, R1, 0, B2, C2, 4 * H];
              if (!bad(...a)) lanes[2 + ask]!.push(a);
            }
          }
      }
    }
    const picked = lanes.map((l, i) => pick(l, `${KEY}:${i}`, 400));
    const out: Args[] = [];
    for (let i = 0; picked.some((l) => i < l.length); i++)
      for (const l of picked) if (i < l.length) out.push(l[i]!);
    return out;
  })());

const sgnTerm = (v: number, t: string) =>
  v === 0
    ? ""
    : `${v < 0 ? "-" : "+"}${Math.abs(v) === 1 && t ? "" : Math.abs(v)}${t}`;
const circleText = (A: number, B: number, C: number) =>
  `x^{2}+y^{2}${sgnTerm(A, "x")}${sgnTerm(B, "y")}${sgnTerm(C, "")}=0`;
/** 둘째 원(미지수 a 가 든 꼴) */
const secondText = (br: number, A2: number, B2: number, C2: number) =>
  br === 0
    ? `x^{2}+y^{2}${sgnTerm(A2, "x")}${sgnTerm(B2, "y")}+a=0`
    : `x^{2}+y^{2}+ax${sgnTerm(B2, "y")}${sgnTerm(C2, "")}=0`;
const minusU = (u: number) =>
  u === 0 ? "a" : `a${u < 0 ? "+" : "-"}${Math.abs(u)}`;

export const givenLength = spec<Args>({
  key: KEY,
  format: "단답형",
  difficulty: "심화하",
  title: "공통현의 길이가 주어질 때 계수",
  ability: "reasoning",
  plan: "두 식을 빼서 공통현의 방정식을 구한다. 공통현의 길이의 절반과 첫 원의 반지름으로 중심과 공통현 사이의 거리 d 를 구하고, 점과 직선 사이의 거리의 식에 넣어 미지수의 두 값을 구한다.",
  why: "원의 중심에서 현에 내린 수선은 현을 이등분하므로 현의 길이가 정해지면 중심과 현 사이의 거리가 정해진다 — 거리의 식이 절댓값(또는 제곱)이라 조건을 만족시키는 미지수는 두 개다.",
  concepts: [2, 4],
  pre: [],
  bundle: "길이",
  prompt: [0, 1, 0, 1].map(
    (ask) => `두 원 $@$, $@$의 공통현의 길이가 $@$일 때, ${ASK[ask]}`,
  ),
  args: [],
  more: {
    domain:
      "첫 원의 중심은 축 위에 있지 않은 -4 ~ 4 의 정수 좌표 · 반지름의 제곱 2 ~ 30 · 공통현의 길이의 절반의 제곱은 정수 · 미지수의 두 값은 정수로 합이 0 이 아니고 두 값 모두 둘째 식이 원 · (상수항) 둘째 원의 중심은 -4 ~ 4 의 정수 좌표로 축 위에 있지 않다 · 계수 30 이하 · 앞 차시가 쓴 원은 뺀다",
    when: "길이를 절반으로 나누지 않은 값 · d² = r² + (절반)² 로 본 값 · 다른 한 값 · (상수항) √(a² + b²) 로 나누지 않은 값이 정답과 다르다.",
    branch: BRANCH.join(" / "),
    load: "두 식 빼기 · 현의 수직이등분 · 점과 직선 사이의 거리 · 절댓값의 두 경우",
    each: () => REVIEWED.filter((a) => !bad(...a)),
    test: (...a) => bad(...a),
    twin: (...a) => a.join("|"),
    same: (...a) => {
      const [br, , h1, k1, R1, A2, B2, C2, L2] = a;
      return [`h2f13:given:${br}|${h1}|${k1}|${R1}|${A2}|${B2}|${C2}|${L2}`];
    },
    count: 6,
    audit(...a) {
      const [br, ask, h1, k1, R1, A2, B2, C2, L2] = a;
      const got = byText(
        circleText(...general(h1, k1, R1)),
        secondText(br, A2, B2, C2),
        rootText(L2),
        ask,
      );
      return got.value !== solve(...a).answer && "다시 셈한 값과 다르다";
    },
    // 묶음의 바탕(현의 수직이등분)을 빼면 길이를 절반으로 나누지 않은 값(없으면 한 경우만)
    drop: (...a) => {
      const s = solve(...a);
      const v =
        s.slips.find(
          (x) => Number.isFinite(x) && x !== s.answer && Number.isInteger(x),
        ) ?? s.slips[2]!;
      return `$${ft(v)}$`;
    },
  },
  make(...g) {
    if (bad(...g)) throw Error("성립하지 않는 조건");
    const [br, ask, h1, k1, R1, A2, B2, C2, L2] = g;
    const s = solve(...g);
    const [A1, B1, C1] = general(h1, k1, R1);
    const first = circleText(A1, B1, C1);
    const second = secondText(br, A2, B2, C2);
    const H = L2 / 4;
    const steps: string[] = [];
    if (br === 0) {
      const line = `${poly([
        [A1 - A2, "x"],
        [B1 - B2, "y"],
      ])}${sgnTerm(C1, "")}-a=0`;
      const rs = Math.round(Math.sqrt(s.s));
      const root = rs * rs === s.s ? `${rs}` : `\\sqrt{${s.s}}`;
      const w = Math.round(Math.sqrt(s.w2));
      steps.push(
        `두 식을 변끼리 빼면 공통현의 방정식은 $${line}$이다.`,
        `첫 원의 방정식을 완전제곱식으로 고치면 $${standard(h1, k1, R1)}$이므로 중심은 $${pt(h1, k1)}$, 반지름의 길이의 제곱은 $${R1}$이다. 중심에서 공통현에 내린 수선은 공통현을 이등분하므로, 중심과 공통현 사이의 거리를 $d$라 하면 공통현의 길이의 절반의 제곱이 $${H}$이고 $d^{2}=${R1}-${H}=${s.d2}$이다.`,
        `점 $${pt(h1, k1)}$와 공통현 사이의 거리는 $d=\\dfrac{|${minusU(s.u)}|}{${root}}$이므로 $(${minusU(s.u)})^{2}=${s.d2}\\times${s.s}=${s.w2}$이고, $${minusU(s.u)}=\\pm${w}$에서 $a=${ft(s.lo)}$ 또는 $a=${ft(s.hi)}$이다.`,
        `두 값 모두 첫 원의 중심에서 이 직선에 내린 수선의 발까지의 거리의 제곱이 $${s.d2}$이다. 직선 위에서 수선의 발의 양쪽으로 $${rootText(H)}$만큼 떨어진 두 점을 잡으면 피타고라스 정리에 의해 첫 원의 중심까지의 거리의 제곱이 $${s.d2}+${H}=${R1}$이므로 두 점은 첫 원 위에 있다. 두 점은 첫 원의 식과 직선의 식을 함께 만족시키므로 둘째 식도 만족시킨다. 그래서 두 원이 만나는지는 따로 확인하지 않아도 된다. 또 둘째 식의 반지름의 길이의 제곱은 $a=${ft(s.lo)}$일 때 $${ft(s.r2[0]!)}$, $a=${ft(s.hi)}$일 때 $${ft(s.r2[1]!)}$로 모두 양수이므로 두 값 모두 원이다.`,
      );
    } else {
      const line = `(${A1}-a)x${sgnTerm(s.m, "y")}${sgnTerm(s.c, "")}=0`;
      const num1 = `${s.N}${h1 > 0 ? "-" : "+"}${Math.abs(h1) === 1 ? "" : Math.abs(h1)}a`;
      // 이차방정식을 공약수로 나누고 a² 의 계수를 양수로
      const gq = gcdAll(s.qa, s.qb, s.qc) * (s.qa < 0 ? -1 : 1);
      const quad = `${poly([
        [s.qa / gq, "a^{2}"],
        [s.qb / gq, "a"],
        [s.qc / gq, ""],
      ])}=0`;
      steps.push(
        `두 식을 변끼리 빼면 공통현의 방정식은 $${line}$이다.`,
        `첫 원의 방정식을 완전제곱식으로 고치면 $${standard(h1, k1, R1)}$이므로 중심은 $${pt(h1, k1)}$, 반지름의 길이의 제곱은 $${R1}$이다. 중심에서 공통현에 내린 수선은 공통현을 이등분하므로, 중심과 공통현 사이의 거리를 $d$라 하면 공통현의 길이의 절반의 제곱이 $${H}$이고 $d^{2}=${R1}-${H}=${s.d2}$이다.`,
        `점 $${pt(h1, k1)}$와 공통현 사이의 거리는 $d=\\dfrac{|${num1}|}{\\sqrt{(${A1}-a)^{2}+${s.m * s.m}}}$이므로 $(${num1})^{2}=${s.d2}\\{(${A1}-a)^{2}+${s.m * s.m}\\}$이다. 정리하면 $${quad}$이고, $a=${ft(s.lo)}$ 또는 $a=${ft(s.hi)}$이다.`,
        `두 값 모두 첫 원의 중심에서 이 직선에 내린 수선의 발까지의 거리의 제곱이 $${s.d2}$이다. 직선 위에서 수선의 발의 양쪽으로 $${rootText(H)}$만큼 떨어진 두 점을 잡으면 피타고라스 정리에 의해 첫 원의 중심까지의 거리의 제곱이 $${s.d2}+${H}=${R1}$이므로 두 점은 첫 원 위에 있다. 두 점은 첫 원의 식과 직선의 식을 함께 만족시키므로 둘째 식도 만족시킨다. 그래서 두 원이 만나는지는 따로 확인하지 않아도 된다. 또 둘째 식의 반지름의 길이의 제곱은 $a=${ft(s.lo)}$일 때 $${ft(s.r2[0]!)}$, $a=${ft(s.hi)}$일 때 $${ft(s.r2[1]!)}$로 모두 양수이므로 두 값 모두 원이다.`,
      );
    }
    steps.push(
      ask
        ? `따라서 상수 $a$의 값 중 큰 값은 $${ft(s.answer)}$이다.`
        : `따라서 상수 $a$의 값 중 작은 값은 $${ft(s.answer)}$이다.`,
    );
    return scrub({
      branch: BRANCH[br]!,
      form: br * 2 + ask,
      slots: [first, second, rootText(L2)],
      answer: `$${ft(s.answer)}$`,
      steps,
    });
  },
  check([c1, c2, L], form) {
    const got = byText(String(c1), String(c2), String(L), form % 2);
    // 사실: 중심과 공통현 사이의 거리의 제곱
    return res(num(got.value), [eq("d^{2}", num(got.d2))]);
  },
});

const gcdAll = (...v: number[]) =>
  v.reduce((g, x) => gcd(g, Math.abs(x)), 0) || 1;

/** 인쇄된 길이(정수 · √n · k√n)의 제곱 */
function lengthSq(text: string): number {
  const m = /^(\d*)(?:\\sqrt\{(\d+)\})?$/.exec(text.replace(/\$/g, "").trim());
  need(!!m && (m[1] !== "" || m[2] !== undefined), "길이를 읽을 수 없습니다.");
  const k = m![1] === "" ? 1 : Number(m![1]);
  return m![2] === undefined ? k * k : k * k * Number(m![2]);
}

/**
 * 인쇄된 두 원과 길이로(저작 쪽 셈을 부르지 않는다): 공통현 (p0 + p1·a)x + (q0 + q1·a)y + (r0 + r1·a) = 0 과 첫 원의 중심 사이의 거리의
 * 제곱이 d² 인 a 의 이차방정식을 일반 꼴로 세워 푼다. 두 근 모두 정수이고 둘째 식이 원이어야 한다.
 */
function byText(c1: string, c2: string, L: string, ask: number) {
  const side = (t: string) => {
    const [l, r = "0"] = t.split("=");
    return minus(E(l!), E(r));
  };
  const S1 = side(c1);
  const S2 = side(c2);
  const k = (S: ReturnType<typeof E>, x: number, y: number) =>
    int(coef(coef(S, "x", x), "y", y));
  need(
    k(S1, 2, 0) === 1 && k(S1, 0, 2) === 1 && k(S1, 1, 1) === 0,
    "첫 식이 원의 꼴이 아닙니다.",
  );
  const [A1, B1, C1] = [k(S1, 1, 0), k(S1, 0, 1), k(S1, 0, 0)];
  const [h, kk] = [-A1 / 2, -B1 / 2];
  const r2 = h * h + kk * kk - C1;
  need(r2 > 0, "첫 식이 원이 아닙니다.");
  const at = (v: number) => put(S2, "a", v);
  const lin = (v: number) => {
    const S = at(v);
    need(
      k(S, 2, 0) === 1 && k(S, 0, 2) === 1 && k(S, 1, 1) === 0,
      "둘째 식이 원의 꼴이 아닙니다.",
    );
    return [A1 - k(S, 1, 0), B1 - k(S, 0, 1), C1 - k(S, 0, 0)] as const;
  };
  const [p0, q0, r0] = lin(0);
  const [P1, Q1, R1] = lin(1);
  const [p1, q1, r1] = [P1 - p0, Q1 - q0, R1 - r0];
  const d2 = r2 - lengthSq(L) / 4;
  need(d2 > 0, "공통현이 중심을 지나거나 없습니다.");
  // (n0 + n1 a)² = d²((p0 + p1 a)² + (q0 + q1 a)²)
  const [n0, n1] = [p0 * h + q0 * kk + r0, p1 * h + q1 * kk + r1];
  const qa = n1 * n1 - d2 * (p1 * p1 + q1 * q1);
  const qb = 2 * n0 * n1 - 2 * d2 * (p0 * p1 + q0 * q1);
  const qc = n0 * n0 - d2 * (p0 * p0 + q0 * q0);
  need(qa !== 0, "이차방정식이 아닙니다.");
  const disc = qb * qb - 4 * qa * qc;
  need(disc > 0, "두 값이 없습니다.");
  const xs = [
    (-qb - Math.sqrt(disc)) / (2 * qa),
    (-qb + Math.sqrt(disc)) / (2 * qa),
  ].map((v) => Math.round(v));
  for (const v of xs) {
    const [p, q, r] = lin(v);
    need(
      (p * h + q * kk + r) ** 2 === d2 * (p * p + q * q),
      "정수 근이 아닙니다.",
    );
    const S = at(v);
    const [A2, B2, C2] = [k(S, 1, 0), k(S, 0, 1), k(S, 0, 0)];
    need((A2 * A2 + B2 * B2) / 4 - C2 > 0, "둘째 식이 원이 아닙니다.");
  }
  need(xs[0] !== xs[1], "두 값이 같습니다.");
  const value = ask ? Math.max(...xs) : Math.min(...xs);
  return { value, d2 };
}
