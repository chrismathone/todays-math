/**
 * 15-3 판별식으로 정하는 기울기의 개수 (기본 · 단답형 · 그림 없음). 설계 §3 · 묶음 «판별식».
 *
 * 판단: 직선 y = mx + n 을 원의 방정식에 넣어 x 에 대한 이차방정식 → 판별식 D 의 부호로 위치 관계 → m 에 대한 이차부등식을 풀어
 * 정수 m 을 센다. 총괄 HC20115 지시 1 — 기울기가 미지수(판별식이 자연스러운 꼴) · 중심은 원점이 아님 · 거리로 풀어도 같은 답(단답형이라 둘 다 받는다).
 * 갈래: 서로 다른 두 점에서 만나는 m 이 유한 구간(점 (0, n) 을 지나는 세로선이 원과 만나지 않음 — h² > r²) /
 * 만나지 않는 m 이 유한 구간(h² < r²). 묻는 쪽은 늘 유한한 쪽이다.
 * 범위의 끝이 정수인 것과 분수인 것을 섞는다 — 분수는 절반까지(총괄 지시 2). 끝이 정수이면 등호를 넣은 실수의 개수가 다르다.
 * 핵심 실수(`test`): 등호를 넣음 · 상수항에 (1 + m²) 을 곱하지 않음 · 중심의 부호를 반대로 · (거리로 풀 때) r² 대신 r.
 * 변조: 개수는 거칠어 D/4 의 m 에 대한 식을 사실로 둔다 — 찍힌 수 하나를 바꾸면 그 식이 바뀐다.
 * 같은 문항 열쇠: (r², |h|, |n − k|) — 원과 직선을 함께 옮기거나 뒤집으면 같은 문항(15-10 의 기울기 꼴과 함께 쓴다).
 */
import { E, n as num, need, res } from "../../check";
import { spec } from "../../spec";
import {
  ft,
  general,
  pick,
  poly,
  readEq,
  scrub,
  span,
  tail,
  usedBefore,
} from "./kit";

const KEY = "circle-line-slope-count";
/** 갈래(0 만나는 쪽이 유한 · 1 만나지 않는 쪽이 유한) · 원의 중심 · 반지름의 제곱 · 직선의 y절편 */
type Args = [br: number, h: number, k: number, R: number, n: number];
const BRANCH = [
  "서로 다른 두 점에서 만나는 기울기가 유한 구간",
  "만나지 않는 기울기가 유한 구간",
] as const;
const EPS = 1e-9;
const isInt = (v: number) =>
  Number.isFinite(v) && Math.abs(v - Math.round(v)) < EPS;
const isSq = (v: number) => v >= 0 && Math.round(Math.sqrt(v)) ** 2 === v;

/** D/4 = p m² + q m + s 에서 sign·(D/4) > 0 인 정수 m 의 개수(유한하지 않으면 Infinity) · 두 근 */
function countOf(p: number, q: number, s: number, sign: number, eq = false) {
  const disc = q * q - 4 * p * s;
  if (p === 0 || !(disc > 0)) return { count: NaN, lo: NaN, hi: NaN };
  if (sign * p > 0) return { count: Infinity, lo: NaN, hi: NaN };
  const r1 = (-q - Math.sqrt(disc)) / (2 * p);
  const r2 = (-q + Math.sqrt(disc)) / (2 * p);
  const [lo, hi] = [Math.min(r1, r2), Math.max(r1, r2)];
  const count = eq
    ? Math.floor(hi + EPS) - Math.ceil(lo - EPS) + 1
    : Math.floor(hi - EPS) - Math.ceil(lo + EPS) + 1;
  return { count, lo, hi };
}

type Rule = "" | "eq" | "nofac" | "sign" | "root";
/** 중심 (h, k) · 반지름의 제곱 R · 직선 y = mx + n. 갈래 0 은 D > 0, 1 은 D < 0 을 센다. */
function core(
  br: number,
  h0: number,
  k0: number,
  R0: number,
  n: number,
  rule: Rule = "",
) {
  const [h, k] = rule === "sign" ? [-h0, -k0] : [h0, k0];
  const R = rule === "root" ? Math.sqrt(R0) : R0;
  const u = n - k;
  // x 의 계수 2(um − h) · 상수항 W = u² + h² − R — D/4 = (um − h)² − (1 + m²)W
  const W = u * u + h * h - R;
  const [p, q, s] =
    rule === "nofac"
      ? [u * u, -2 * u * h, h * h - W]
      : [R - h * h, -2 * u * h, R - u * u];
  const t = countOf(p, q, s, br ? -1 : 1, rule === "eq");
  return { u, W, p, q, s, ...t, whole: isInt(t.lo) && isInt(t.hi) };
}
const solve = (...g: Args) => core(...g);

function bad(...g: Args): string | false {
  const [br, h, k, R, n] = g;
  if (h === 0) return "중심이 y축 위(기울기의 일차항이 없음)";
  if (n === k) return "직선이 중심의 높이를 지남(기울기의 일차항이 없음)";
  if (usedBefore(h, k, R)) return "앞 차시의 원";
  if (h * h === R) return "세로선이 원에 접함";
  if ((br === 0) !== h * h > R) return "갈래와 원이 맞지 않음";
  const u = n - k;
  if (!(h * h + u * u > R)) return "점 (0, n) 이 원의 안이거나 위";
  if (!isSq(R * (h * h + u * u - R))) return "경계가 유리수가 아님";
  const s = solve(...g);
  if (!(s.count >= 2 && s.count <= 20)) return "개수가 2 ~ 20 이 아님";
  const [A, B, C] = general(h, k, R);
  if (
    [A, B, C, n].some((v) => Math.abs(v) > 30) ||
    [s.p, s.q, s.s, s.W].some((v) => Math.abs(v) > 60)
  )
    return "계수가 큼";
  for (const rule of ["eq", "nofac", "sign", "root"] as const) {
    if (rule === "eq" && !s.whole) continue;
    if (rule === "root" && !isSq(R)) continue;
    if (core(br, h, k, R, n, rule).count === s.count)
      return `실수(${rule})의 개수가 정답과 같다`;
  }
  if ([A, B, C, n].map(Math.abs).includes(s.count))
    return "답이 발문의 수와 같다";
  return false;
}

let pool: Args[] | undefined;
export const all = () =>
  (pool ??= (() => {
    const list: Args[] = [];
    for (const h of span(-5, 5))
      for (const k of span(-5, 5))
        for (const R of span(1, 40))
          for (const n of span(-8, 8)) {
            const g: Args = [h * h > R ? 0 : 1, h, k, R, n];
            if (!bad(...g)) list.push(g);
          }
    const lanes = [0, 1].flatMap((br) =>
      [true, false].map((w) =>
        pick(
          list.filter((g) => g[0] === br && solve(...g).whole === w),
          `${KEY}:${br}|${w}`,
          60,
        ),
      ),
    );
    const out: Args[] = [];
    for (let i = 0; lanes.some((l) => i < l.length); i++)
      for (const l of lanes) if (i < l.length) out.push(l[i]!);
    return out;
  })());

const circleText = (h: number, k: number, R: number) =>
  `x^{2}+y^{2}${tail(...general(h, k, R))}=0`;
const lineText = (n: number) => `y=mx${n === 0 ? "" : n > 0 ? `+${n}` : n}`;
const mPoly = (p: number, q: number, s: number) =>
  poly([
    [p, "m^{2}"],
    [q, "m"],
    [s, ""],
  ]);
/** 유리수 근 v 를 (d m − c) 꼴의 일차식으로 */
const factorOf = (v: number) => {
  for (let d = 1; d <= 60; d++)
    if (isInt(v * d)) {
      const c = Math.round(v * d);
      return {
        d,
        c,
        text: poly([
          [d, "m"],
          [-c, ""],
        ]),
      };
    }
  throw Error("유리수가 아닌 근");
};
const runText = (lo: number, hi: number) =>
  hi - lo <= 3
    ? span(lo, hi)
        .map((v) => `${v}`)
        .join(", ")
    : `${lo}, ${lo + 1}, \\cdots, ${hi}`;

export const rangeSlope = spec<Args>({
  key: KEY,
  format: "단답형",
  difficulty: "기본",
  title: "판별식으로 정하는 기울기의 개수",
  ability: "calculation",
  plan: "직선의 방정식을 원의 방정식에 넣어 x 에 대한 이차방정식을 만들고, 그 판별식 D 의 부호로 위치 관계를 나타내 m 에 대한 이차부등식을 풀어 정수 m 을 센다.",
  why: "원과 직선의 교점의 x 좌표는 두 식을 연립한 이차방정식의 실근이다 — 서로 다른 두 실근이면 두 점에서 만나고(D > 0), 실근이 없으면 만나지 않는다(D < 0). 중심과 직선 사이의 거리로 견주어도 같은 부등식이 나온다.",
  concepts: [1, 3],
  pre: [],
  bundle: "판별식",
  prompt: [
    "원 $@$와 직선 $@$가 서로 다른 두 점에서 만나도록 하는 정수 $m$의 개수를 구하시오.",
    "원 $@$와 직선 $@$가 만나지 않도록 하는 정수 $m$의 개수를 구하시오.",
  ],
  args: [],
  more: {
    domain:
      "중심 -5 ~ 5 의 정수 좌표(y축 위가 아님) · 반지름의 제곱 1 ~ 40 · y절편 -8 ~ 8(중심의 높이가 아님) · 점 (0, n) 은 원 밖 · 범위의 끝은 유리수 · 개수 2 ~ 20 · 원의 계수 30 이하 · D/4 의 계수 60 이하 · 앞 차시가 쓴 원은 뺀다",
    when: "등호를 넣은 실수(끝이 정수일 때) · 상수항에 (1 + m²) 을 곱하지 않은 실수 · 중심의 부호를 반대로 한 실수 · r² 대신 r 로 견준 실수(r 가 정수일 때)의 개수가 정답과 다르다.",
    branch: BRANCH.join(" / "),
    load: "직선을 원의 식에 넣어 이차방정식 · 판별식 · 이차부등식 · 정수 세기",
    each: all,
    test: (...a) => bad(...a),
    twin: (...a) => a.join("|"),
    same: (...a) => {
      const [, h, k, R, n] = a;
      return [`h2f15:range-slope:${R}|${Math.abs(h)}|${Math.abs(n - k)}`];
    },
    count: 8,
    audit(...a) {
      const [br, h, k, R, n] = a;
      const got = byText(br, circleText(h, k, R), lineText(n));
      return got.count !== solve(...a).count && "다시 센 개수와 다르다";
    },
    // 묶음의 바탕(판별식을 바르게 세움)을 빼면 상수항에 (1 + m²) 을 곱하지 않은 개수
    drop: (...a) => {
      const c = core(...a, "nofac").count;
      return Number.isFinite(c) ? `$${c}$` : "$0$";
    },
  },
  make(...g) {
    if (bad(...g)) throw Error("성립하지 않는 조건");
    const [br, h, k, R, n] = g;
    const s = solve(...g);
    const W = s.W;
    const xCoef = poly([
      [s.u, "m"],
      [-h, ""],
    ]);
    const D4 = mPoly(s.p, s.q, s.s);
    // 이차항의 계수가 양수인 꼴로 바꿔 인수분해
    const sg = s.p > 0 ? 1 : -1;
    const P = mPoly(sg * s.p, sg * s.q, sg * s.s);
    const [f1, f2] = [factorOf(s.lo), factorOf(s.hi)];
    const lead = (sg * s.p) / (f1.d * f2.d);
    const fac = `${lead === 1 ? "" : lead}(${f1.text})(${f2.text})`;
    const want = br ? "D<0" : "D>0";
    const ineq = br ? `${D4}<0` : `${D4}>0`;
    const flipped =
      sg === 1
        ? `$${ineq}$이다`
        : `$${ineq}$이고, 양변에 $-1$을 곱하면 $${P}<0$이다`;
    const lo = Math.ceil(s.lo + EPS);
    const hi = Math.floor(s.hi - EPS);
    const edge = s.whole
      ? ""
      : ` 이때 $${ft(s.lo)}$보다 큰 가장 작은 정수는 $${lo}$, $${ft(s.hi)}$보다 작은 가장 큰 정수는 $${hi}$이다.`;
    return scrub({
      branch: BRANCH[br]!,
      form: br,
      slots: [circleText(h, k, R), lineText(n)],
      answer: `$${s.count}$`,
      steps: [
        `원의 방정식 $${circleText(h, k, R)}$에 $y=mx${n === 0 ? "" : n > 0 ? `+${n}` : n}$를 넣어 정리하면 $x$에 대한 이차방정식 $(1+m^{2})x^{2}+2(${xCoef})x${W === 0 ? "" : W > 0 ? `+${W}` : W}=0$을 얻는다.`,
        `이 이차방정식의 판별식을 $D$라 하면 $\\dfrac{D}{4}=(${xCoef})^{2}-(1+m^{2})\\times${W < 0 ? `(${W})` : W}=${D4}$이다.`,
        br
          ? `원과 직선이 만나지 않으려면 이차방정식이 실근을 갖지 않아야 하므로 $${want}$이다. 곧 ${flipped}.`
          : `원과 직선이 서로 다른 두 점에서 만나려면 이차방정식이 서로 다른 두 실근을 가져야 하므로 $${want}$이다. 곧 ${flipped}.`,
        `좌변을 인수분해하면 $${fac}<0$이므로 $${ft(s.lo)}<m<${ft(s.hi)}$이다.${edge}`,
        `따라서 정수 $m$은 $${runText(lo, hi)}$의 $${s.count}$개이다.`,
      ],
    });
  },
  check([c1, c2], form) {
    const got = byText(form, String(c1), String(c2));
    need(Number.isFinite(got.count) && got.count > 0, "개수를 셀 수 없습니다.");
    // 사실: D/4 의 m 에 대한 식
    return res(num(got.count), [E(mPoly(got.p, got.q, got.s))]);
  },
});

/** 인쇄된 원과 직선으로(저작 쪽 셈을 부르지 않는다) */
function byText(form: number, circle: string, line: string) {
  const p = readEq(circle);
  const hit = /^y=mx([+-]\d+)?$/.exec(line.replace(/\s/g, ""));
  need(!!hit, "직선의 y절편을 읽을 수 없습니다.");
  const n = hit![1] ? Number(hit![1]) : 0;
  return core(form, p.h, p.k, p.r2, n);
}
