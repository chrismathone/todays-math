/**
 * 13-11 두 원의 교점과 원 위의 점이 만드는 삼각형의 넓이의 최댓값 (심화중 · 객관식 · 그림 없음). 설계 §3 · 묶음 «길이».
 *
 * 판단: 두 식을 빼서 직선 AB(공통현) → 점 P 가 움직이는 원의 중심에서 직선 AB 까지의 거리 d · 현의 절반 m(m² = r² − d²) →
 * 점 P 와 직선 AB 사이의 거리는 (P 와 중심 사이의 거리) + (중심과 직선 사이의 거리) = r + d 를 넘지 않고, 중심에서 직선 AB 에 내린 수선의
 * 연장선이 중심 너머에서 원과 만나는 점에서 그 값이 된다(총괄 6 — 해설에 그 까닭) → 최댓값 m(d + r).
 * 발문에 점 P 가 움직이는 원의 이름을 적는다(총괄 6). 그 원의 반지름은 정수 · d 는 유리수 · m 은 유리수이거나 m² 이 정수(검토 HC20113a —
 * 정답에 근호가 들어도 된다). 보기는 모두 m 의 유리수 배로 같은 근호를 쓴다.
 * 갈래: P 가 움직이는 원의 중심이 공통현에 더 가까운 원 / 더 먼 원.
 * 오답(끝까지 셈한 값): 높이를 r 로 · r − d 로(중심의 반대쪽에서 가장 먼 점) · d 로 · 밑변을 현의 절반으로 · 1/2 을 곱하지 않음 · 다른 원의 d + r 로.
 */
import { E, eq, n as num, need, res } from "../../check";
import { spec, type Wrong } from "../../spec";
import {
  P,
  chordOnAxis,
  ft,
  gcd,
  general,
  meetTwice,
  pick,
  poly,
  pt,
  readEq,
  scrub,
  span,
  standard,
  tail,
  usedBefore,
} from "./kit";
import { denOf } from "../HC20108/kit";

const KEY = "chord-triangle-max-area";
/** 꼴(0 P 의 원이 C₁ · 1 P 의 원이 C₂) · P 가 움직이는 원 · 다른 원 · 정답보다 작은 보기의 수 */
type Args = [
  form: number,
  hP: number,
  kP: number,
  RP: number,
  hQ: number,
  kQ: number,
  RQ: number,
  pos: number,
];
const BRANCH = [
  "중심이 공통현에 더 가까운 원 위",
  "중심이 공통현에 더 먼 원 위",
] as const;
type Cand = { v: number; why: string };
const close = (a: number, b: number) => Math.abs(a - b) < 1e-9;
const sqrtQ = (v: number) => {
  // 유리수 v 의 유리수 제곱근(없으면 NaN)
  if (!(v > 0)) return NaN;
  const d = denOf(v);
  const nn = Math.round(v * d * d);
  const r = Math.round(Math.sqrt(nn));
  return r * r === nn ? r / d : NaN;
};
/** 제곱 인수를 걷어낸 수(m² 의 근호 아래) */
const squarefree = (n: number) => {
  let out = 1;
  let rest = n;
  for (let p = 2; p * p <= rest; p++)
    while (rest % (p * p) === 0) rest /= p * p;
  out = rest;
  return out;
};
const rational = (v: number) => {
  if (!Number.isFinite(v)) return false;
  for (let d = 1; d <= 60; d++)
    if (Math.abs(v * d - Math.round(v * d)) < 1e-9) return true;
  return false;
};

type Circle = {
  A: number;
  B: number;
  C: number;
  h: number;
  k: number;
  r2: number;
};
/** P 가 움직이는 원 p · 다른 원 q(인쇄된 글에서 읽은 것과 같은 꼴) */
function core(p: Circle, q: Circle) {
  const [a0, b0, c0] = [p.A - q.A, p.B - q.B, p.C - q.C];
  const g0 =
    gcd(gcd(a0, b0), c0) * (a0 < 0 || (a0 === 0 && b0 < 0) ? -1 : 1) || 1;
  const [a, b, c] = [a0 / g0, b0 / g0, c0 / g0];
  const s = a * a + b * b;
  const rs = sqrtQ(s);
  const nP = a * p.h + b * p.k + c;
  const nQ = a * q.h + b * q.k + c;
  const d = Math.abs(nP) / rs;
  const dQ = Math.abs(nQ) / rs;
  const r = sqrtQ(p.r2);
  const m2 = p.r2 - d * d;
  const mq = sqrtQ(m2);
  // m 이 유리수가 아니면 m² 이 정수일 때만 √q 를 단위로(보기는 모두 그 유리수 배)
  const intM2 = Math.abs(m2 - Math.round(m2)) < 1e-9 && m2 > 0;
  const q0 = Number.isFinite(mq) ? 1 : intM2 ? squarefree(Math.round(m2)) : NaN;
  const unit = Math.sqrt(q0);
  const m = Number.isFinite(mq) ? mq : intM2 ? Math.sqrt(m2) : NaN;
  const rQ = sqrtQ(q.r2);
  const answer = m * (d + r);
  const cands: Cand[] = [
    {
      v: m * r,
      why: "점 $\\mathrm{P}$와 직선 $\\mathrm{AB}$ 사이의 거리의 최댓값을 반지름의 길이 $r$로 보았다.",
    },
    {
      v: m * (r - d),
      why: "직선 $\\mathrm{AB}$에 대하여 중심의 반대쪽에 있는 점 가운데 가장 먼 점을 잡아 높이를 $r-d$로 보았다.",
    },
    {
      v: m * d,
      why: "높이를 중심과 직선 $\\mathrm{AB}$ 사이의 거리 $d$로 보았다.",
    },
    {
      v: (m * (d + r)) / 2,
      why: "밑변을 선분 $\\mathrm{AB}$의 길이의 절반으로 보았다.",
    },
    {
      v: 2 * m * (d + r),
      why: "삼각형의 넓이를 구할 때 $\\dfrac{1}{2}$을 곱하지 않았다.",
    },
    {
      v: m * (dQ + rQ),
      why: "다른 원의 중심과 반지름으로 높이의 최댓값을 구하였다.",
    },
  ];
  return { a, b, c, s, rs, nP, d, dQ, r, m, m2, q0, unit, answer, cands };
}

const asCircle = (h: number, k: number, R: number): Circle => {
  const [A, B, C] = general(h, k, R);
  return { A, B, C, h, k, r2: R };
};

function solve(...g: Args) {
  const [, hP, kP, RP, hQ, kQ, RQ, pos] = g;
  const s = core(asCircle(hP, kP, RP), asCircle(hQ, kQ, RQ));
  const key = (v: number) => Math.round(v * 1e6);
  const seen = new Set([key(s.answer)]);
  const uniq = s.cands.filter(
    (w) =>
      w.v > 0 &&
      rational(w.v / s.unit) &&
      !seen.has(key(w.v)) &&
      (seen.add(key(w.v)), true),
  );
  const low = uniq.filter((w) => w.v < s.answer).slice(0, pos);
  const high = uniq.filter((w) => w.v > s.answer).slice(0, 4 - pos);
  const wrongs =
    low.length === pos && high.length === 4 - pos
      ? [...low, ...high]
      : undefined;
  return { ...s, wrongs };
}

function bad(...g: Args): string | false {
  const [, hP, kP, RP, hQ, kQ, RQ] = g;
  if (chordOnAxis(hP, kP, RP, hQ, kQ, RQ)) return "공통현이 좌표축";
  if (!meetTwice(hP, kP, RP, hQ, kQ, RQ)) return "두 점에서 만나지 않음";
  const s = solve(...g);
  if (!Number.isFinite(s.r) || !Number.isFinite(s.rs) || !Number.isFinite(s.m))
    return "넓이가 유리수이거나 정수의 제곱근의 유리수 배가 아님";
  if (s.d === 0 || close(s.d, s.dQ))
    return "두 중심과 공통현 사이의 거리가 같음";
  // 일차항의 계수 하나의 부호를 바꾼 식(중심의 한 좌표를 뒤집은 원)에서도 넓이가 같으면 그 수가 답에 쓰이지 않는다
  const flips: Args[] = [
    [0, -hP, kP, RP, hQ, kQ, RQ, 0],
    [0, hP, -kP, RP, hQ, kQ, RQ, 0],
    [0, hP, kP, RP, -hQ, kQ, RQ, 0],
    [0, hP, kP, RP, hQ, -kQ, RQ, 0],
  ];
  for (const f of flips) {
    if (!meetTwice(f[1], f[2], f[3], f[4], f[5], f[6])) continue;
    const t = core(asCircle(f[1], f[2], f[3]), asCircle(f[4], f[5], f[6]));
    if (close(t.answer, s.answer)) return "부호를 바꾼 식에서도 넓이가 같음";
  }
  if (!rational(s.answer / s.unit) || denOf(s.answer / s.unit) > 25)
    return "넓이의 분모가 큼";
  const [A1, B1, C1] = general(hP, kP, RP);
  const [A2, B2, C2] = general(hQ, kQ, RQ);
  if ([A1, B1, C1, A2, B2, C2].some((v) => Math.abs(v) > 30))
    return "계수가 큼";
  if ([A1, B1, C1, A2, B2, C2].map(Math.abs).includes(s.answer))
    return "답이 발문의 수와 같다";
  if (!s.wrongs) return "그 자리에 정답을 두는 서로 다른 오답 넷이 없다";
  if (s.wrongs.some((w) => denOf(w.v / s.unit) > 25)) return "보기의 분모가 큼";
  return false;
}

/** 검토(HC20113a)를 지난 조건. 77 은 답을 정하는 P 의 원의 r · d 가 75 와 같아(열쇠를 r · d 로 다시 세움) 검토의 새 수(정답 8√2)로 바꿨다. 이 목록의 차례가 고른 차례다. */
/** 재검토(HC20113b 바): 첫 줄(r = 4, d = 12/5)이 둘째 · 셋째 줄과 r : d = 5 : 3 으로 같아 검토가 권한 두 원(r = 3, d = 2)으로 바꿨다. 열쇠를 r : d 로 보니 둘째 줄(r = 5, d = 3)도 셋째 줄과 같아 r = 4, d = 3(답 7√7)으로 바꿨다 — 셋째 줄은 정답이 ③ 인 하나라 남겼다. */
const REVIEWED: Args[] = [
  [0, -1, 3, 9, -4, -1, 14, 3],
  [0, -4, -4, 16, -4, -3, 11, 3],
  [0, -1, -1, 9, -4, 3, 16, 2],
  [0, 2, -4, 9, 3, -4, 12, 3],
  [0, -2, -4, 25, -3, -4, 18, 4],
];
/** 검토 전에 쓰던 고르기(닫은 뒤에는 쓰지 않는다 — 조건을 다시 볼 때만) */
let pool: Args[] | undefined;
export const all = () =>
  (pool ??= (() => {
    const found: [number, number, number, number, number, number][] = [];
    for (const hP of span(-4, 4))
      for (const kP of span(-4, 4))
        for (const RP of [4, 9, 16, 25]) {
          if (usedBefore(hP, kP, RP)) continue;
          for (const hQ of span(-4, 4))
            for (const kQ of span(-4, 4))
              for (const RQ of span(2, 30)) {
                if ((hP === hQ && kP === kQ) || usedBefore(hQ, kQ, RQ))
                  continue;
                if (!meetTwice(hP, kP, RP, hQ, kQ, RQ)) continue;
                // 두 중심 사이의 거리가 정수(공통현의 법선의 길이가 유리수)인 것만
                const D2 = (hP - hQ) ** 2 + (kP - kQ) ** 2;
                if (Math.round(Math.sqrt(D2)) ** 2 !== D2) continue;
                found.push([hP, kP, RP, hQ, kQ, RQ]);
              }
        }
    const list: Args[] = [];
    // 한 짝은 꼴 하나로(C₁ · C₂ 를 짝마다 번갈아) — 두 꼴을 함께 두면 늘 앞의 꼴만 뽑힌다
    pick(found, `${KEY}:pair`, 1500).forEach((c, i) => {
      for (const pos of [4, 3, 2, 1]) {
        const a: Args = [i % 2, ...c, pos];
        if (!bad(...a)) list.push(a);
      }
    });
    // 갈래 · 정답 자리 · 꼴이 고르게 섞이도록
    const lane = (a: Args) => {
      const s = solve(...a);
      return `${s.d < s.dQ ? 0 : 1}|${a[7]}|${a[0]}`;
    };
    const lanes = new Map<string, Args[]>();
    for (const a of list)
      lanes.set(lane(a), [...(lanes.get(lane(a)) ?? []), a]);
    const ls = [...lanes.values()];
    const out: Args[] = [];
    for (let i = 0; ls.some((l) => i < l.length); i++)
      for (const l of ls) if (i < l.length) out.push(l[i]!);
    return out;
  })());

/** 값 v 를 (유리수)·√q 의 글로(q = 1 이면 그냥 유리수) */
const fmt = (v: number, q0: number) => {
  if (q0 === 1) return ft(v);
  const c = v / Math.sqrt(q0);
  const den = denOf(c);
  const top = Math.round(c * den);
  const head = `${top === 1 ? "" : top === -1 ? "-" : top}\\sqrt{${q0}}`;
  return den === 1 ? head : `\\dfrac{${head}}{${den}}`;
};

const circleText = (h: number, k: number, R: number) =>
  `x^{2}+y^{2}${tail(...general(h, k, R))}=0`;
const ASK = [1, 2].map(
  (i) =>
    `두 원 $C_{1}: @$, $C_{2}: @$의 두 교점을 각각 $${P("A")}$, $${P("B")}$라 할 때, 원 $C_{${i}}$ 위를 움직이는 점 $${P("P")}$에 대하여 삼각형 $${P("PAB")}$의 넓이의 최댓값은?`,
);

export const maxArea = spec<Args>({
  key: KEY,
  format: "객관식",
  difficulty: "심화중",
  title: "두 원의 교점과 원 위의 점이 만드는 삼각형의 넓이의 최댓값",
  ability: "reasoning",
  plan: "두 식을 빼서 직선 AB 의 방정식을 구한다. 점 P 가 움직이는 원의 중심에서 직선 AB 까지의 거리 d 와 선분 AB 의 길이를 구하고, 점 P 와 직선 AB 사이의 거리의 최댓값 d + r 을 높이로 넓이를 구한다.",
  why: "선분 AB 를 밑변으로 보면 넓이는 높이(점 P 와 직선 AB 사이의 거리)가 클수록 크다 — 그 거리는 (P 와 중심 사이의 거리) + (중심과 직선 사이의 거리) = r + d 를 넘지 않고, 중심 너머의 원 위의 점에서 그 값이 된다.",
  concepts: [2, 4],
  pre: [],
  bundle: "길이",
  prompt: ASK,
  args: [],
  more: {
    domain:
      "점 P 가 움직이는 원은 중심이 -4 ~ 4 의 정수 좌표이고 반지름의 길이가 2 ~ 5 의 정수 · 다른 원은 중심이 -4 ~ 4 의 정수 좌표이고 반지름의 제곱 2 ~ 30 · 두 중심 사이의 거리가 정수 · 두 점에서 만남(저작 쪽 확인) · 넓이 · 보기의 분모는 25 이하 · 계수 30 이하 · 앞 차시가 쓴 원은 뺀다",
    when: "오답 넷(설명대로 끝까지 셈한 값)이 양의 유리수로 서로 다르고 정답보다 작은 것이 pos 개다.",
    branch: BRANCH.join(" / "),
    load: "두 식 빼기 · 점과 직선 사이의 거리 · 현의 수직이등분 · 원 위의 점과 직선 사이의 거리의 최댓값",
    each: () => REVIEWED.filter((a) => !bad(...a)),
    test: (...a) => bad(...a),
    twin: (...a) => a.slice(1, 7).join("|"),
    same: (...a) => {
      const [, hP, kP, RP, hQ, kQ, RQ] = a;
      // 답을 정하는 것은 P 가 움직이는 원의 r 과 그 중심과 공통현 사이의 거리 d 다(검토 HC20113a — 다른 원이 달라도 같은 문항).
      // r : d 가 같으면 닮은 그림을 늘인 것이라 같은 문항으로 본다(재검토 HC20113b 바 — 넓이는 r² 의 같은 배수)
      const d = solve(...a).d;
      return [`h2f13:maxarea:${Math.round(((d * d) / RP) * 1e6) / 1e6}`];
    },
    count: 6,
    audit(...a) {
      const [form, hP, kP, RP, hQ, kQ, RQ] = a;
      const s = solve(...a);
      const [tP, tQ] = [circleText(hP, kP, RP), circleText(hQ, kQ, RQ)];
      const [c1, c2] = form ? [tQ, tP] : [tP, tQ];
      const got = form
        ? core(readEq(c2), readEq(c1))
        : core(readEq(c1), readEq(c2));
      if (!close(got.answer, s.answer)) return "다시 셈한 값과 다르다";
      for (const w of s.wrongs ?? []) {
        const hit = got.cands.find((x) => x.why === w.why);
        if (!hit || !close(hit.v, w.v))
          return `오답 설명대로 다시 구한 값이 보기와 다르다: ${w.why}`;
      }
      return false;
    },
    // 묶음의 바탕(현의 수직이등분과 높이의 최댓값)을 빼면 높이를 r 로 본 값
    drop: (...a) => {
      const s = solve(...a);
      const w =
        s.wrongs!.find((x) => x.why.includes("반지름의 길이 $r$")) ??
        s.wrongs![0]!;
      return `$${fmt(w.v, s.q0)}$`;
    },
  },
  make(...g) {
    if (bad(...g)) throw Error("성립하지 않는 조건");
    const [form, hP, kP, RP, hQ, kQ, RQ] = g;
    const s = solve(...g);
    const wrong: Wrong[] = s.wrongs!.map((w) => [`$${fmt(w.v, s.q0)}$`, w.why]);
    const [tP, tQ] = [circleText(hP, kP, RP), circleText(hQ, kQ, RQ)];
    const name = `C_{${form + 1}}`;
    const line = `${poly([
      [s.a, "x"],
      [s.b, "y"],
      [s.c, ""],
    ])}=0`;
    const dist =
      s.rs === 1
        ? `$d=|${s.nP}|=${ft(s.d)}$`
        : `$d=\\dfrac{|${s.nP}|}{\\sqrt{${s.s}}}=\\dfrac{|${s.nP}|}{${s.rs}}=${ft(s.d)}$`;
    const AB = `${P("AB")}`;
    return scrub({
      branch: BRANCH[s.d < s.dQ ? 0 : 1]!,
      form,
      slots: form ? [tQ, tP] : [tP, tQ],
      answer: `$${fmt(s.answer, s.q0)}$`,
      roots: s.q0 !== 1,
      wrong,
      steps: [
        `두 교점은 두 방정식을 모두 만족시키므로 두 식을 변끼리 빼어 정리하면 직선 $${AB}$의 방정식은 $${line}$이다.`,
        `원 $${name}$의 방정식을 완전제곱식으로 고치면 $${standard(hP, kP, RP)}$이므로 중심은 $${pt(hP, kP)}$, 반지름의 길이는 $r=${s.r}$이다. 중심과 직선 $${AB}$ 사이의 거리를 $d$라 하면 ${dist}이다.`,
        `중심에서 직선 $${AB}$에 내린 수선은 선분 $${AB}$를 이등분하므로 선분 $${AB}$의 길이의 절반을 $m$이라 하면 $m^{2}=r^{2}-d^{2}=${RP}-${ft(s.d * s.d)}=${ft(s.m2)}$이고 $m=${fmt(s.m, s.q0)}$이다.`,
        `점 $${P("P")}$와 직선 $${AB}$ 사이의 거리는 ($${P("P")}$와 중심 사이의 거리)$+$(중심과 직선 $${AB}$ 사이의 거리)$=r+d$를 넘지 않고, 중심에서 직선 $${AB}$에 내린 수선의 연장선이 중심 너머에서 원 $${name}$과 만나는 점에서 그 값이 된다. 곧 높이의 최댓값은 $d+r=${ft(s.d)}+${s.r}=${ft(s.d + s.r)}$이다.`,
        `따라서 넓이의 최댓값은 $\\dfrac{1}{2}\\times${fmt(2 * s.m, s.q0)}\\times${ft(s.d + s.r)}=${fmt(s.answer, s.q0)}$이다.`,
      ],
    });
  },
  check([c1, c2], form) {
    const [p, q] = form
      ? [readEq(String(c2)), readEq(String(c1))]
      : [readEq(String(c1)), readEq(String(c2))];
    const got = core(p, q);
    need(
      Number.isFinite(got.answer) && got.answer > 0,
      "넓이를 구할 수 없습니다.",
    );
    const dm = denOf(got.m2);
    const dh = denOf(got.d + got.r);
    // 사실: 현의 절반의 제곱 · 높이의 최댓값(넓이에 근호가 들면 넓이를 글로 견준다)
    return res(
      got.q0 === 1
        ? num(Math.round(got.answer * denOf(got.answer)), denOf(got.answer))
        : E(fmt(got.answer, got.q0)),
      [
        eq("r^{2}-d^{2}", num(Math.round(got.m2 * dm), dm)),
        eq("d+r", num(Math.round((got.d + got.r) * dh), dh)),
      ],
    );
  },
});
