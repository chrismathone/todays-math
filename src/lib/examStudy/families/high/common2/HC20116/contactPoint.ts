/**
 * 16-7 기울기가 주어진 접선의 접점 (응용 · 단답형 · 그림 없음). 설계 §3 · 묶음 «접점».
 *
 * 판단: 접점 P 에서 반지름 CP 는 접선에 수직이다 → 직선 CP 의 기울기는 −1/m → 원과 연립해 접점 둘 → 각 접점에서의 접선의
 * y절편으로 발문이 고른 접선(y절편이 큰 것 / 작은 것)을 정한다 → 그 접점 (a, b) 의 a + 2b(첫 검토 2-1 — a + b 는 역수를 빠뜨린 점과 같았다).
 * 갈래: 원점 중심 / 중심이 원점이 아님(해설은 «평행이동»을 쓰지 않는다 — 총괄 HC20116 지시 1).
 * 두 접점 가운데 고른 쪽과 묻는 쪽(큰 · 작은)을 고르게(지시 4 — 한쪽만 구해도 늘 맞는 물음을 막는다).
 * 핵심 실수(`test` — 끝까지 셈한 값이 정답과 다름): 다른 접점 · 접점을 y절편의 점 (0, n) 으로 · 반지름의 기울기를 m 으로(접선과
 * 나란한 방향의 두 점) · 역수를 빠뜨리고 부호만 바꿈(가로 · 세로가 바뀐 점) · 중심의 부호를 반대로.
 * 같은 문항 열쇠: `h2f16:tp:r²|u|v`(u, v 는 중심에서 접점까지, 작은 것 먼저) — 두 갈래 함께(옮긴 것은 같은 문항) · 16-10 평행 갈래도.
 */
import { E, n as num, need, res } from "../../check";
import { spec } from "../../spec";
import {
  is345,
  LATER_SHAPES,
  pick,
  pointShape,
  pt,
  readEq,
  scrub,
  slopeText,
  span,
  standard,
  surd,
  usedBefore,
} from "./kit";

const KEY = "circle-tangent-contact-point";
/** 갈래(0 원점 중심 · 1 중심 이동) · 묻는 쪽(0 y절편이 큰 접선 · 1 작은 접선) · 중심 · 중심에서 한 접점까지 (u, v) */
type Args = [
  br: number,
  ask: number,
  h: number,
  k: number,
  u: number,
  v: number,
];
const BRANCH = ["원점 중심", "중심이 원점이 아님"] as const;
const ASK = ["큰", "작은"] as const;
const EPS = 1e-9;
const close = (x: number, y: number) => Math.abs(x - y) < EPS;

function solve(...g: Args) {
  const [, ask, h, k, u, v] = g;
  const R = u * u + v * v;
  // 접선의 기울기 m = −u/v · 접점 (h ± u, k ± v) · 그 접선의 y절편 y₀ − m x₀
  const m = -u / v;
  const pts = [1, -1].map((t) => {
    const [x0, y0] = [h + t * u, k + t * v];
    return { t, x0, y0, n: y0 - m * x0 };
  });
  const [P, Q] = pts as [(typeof pts)[0], (typeof pts)[0]];
  const big = P.n > Q.n ? P : Q;
  const small = big === P ? Q : P;
  const chosen = ask ? small : big;
  const other = ask ? big : small;
  // 묻는 값은 a + 2b — a + b 는 역수를 빠뜨려 가로 · 세로가 바뀐 점에서도 같았다(첫 검토 2-1)
  const f = (x: number, y: number) => x + 2 * y;
  const answer = f(chosen.x0, chosen.y0);
  const t = chosen.t;
  const slips: Record<string, number> = {
    other: f(other.x0, other.y0),
    intercept: 2 * chosen.n,
    // 반지름의 기울기를 m 으로: 중심에서 (v, −u) 방향의 두 점
    para1: f(h + v, k - u),
    para2: f(h - v, k + u),
    // 역수를 빠뜨리고 부호만 바꿈(−1/m 대신 −m): 중심에서 가로 · 세로가 바뀐 점
    recip1: f(h + t * v, k + t * u),
    recip2: f(h - t * v, k - t * u),
    // 중심의 부호를 반대로(원점 중심이면 없는 실수)
    centre: h || k ? f(-h + t * u, -k + t * v) : NaN,
  };
  return { R, m, chosen, other, answer, slips, same: close(P.n, Q.n) };
}

function bad(...g: Args): string | false {
  const [br, ask, h, k, u, v] = g;
  if (ask !== 0 && ask !== 1) return "묻는 쪽";
  if (br === 0 && (h !== 0 || k !== 0)) return "원점 갈래의 중심";
  if (br === 1 && h === 0 && k === 0) return "중심이 원점";
  if (u === 0 || v === 0) return "접선이 축과 나란함";
  const s = solve(...g);
  if (usedBefore(h, k, s.R)) return "앞 차시의 원";
  if (LATER_SHAPES.forContact.has(pointShape(u, v, s.R)))
    return "16-10 과 같은 원 · 같은 접점(첫 검토 2-3 — 46 · 66)";
  if (s.same) return "두 접선의 y절편이 같음";
  if (s.answer === 0) return "답이 0";
  for (const [key, w] of Object.entries(s.slips))
    if (close(w, s.answer)) return `실수(${key})의 값이 정답과 같다`;
  const printed = [h, k, s.R].map(Math.abs);
  if (printed.includes(Math.abs(s.answer))) return "답이 발문의 수와 같다";
  return false;
}

let pool: Args[] | undefined;
export const all = () =>
  (pool ??= (() => {
    const offsets: [number, number][] = [];
    for (const u of span(-7, 7))
      for (const v of span(-7, 7))
        if (u && v && u * u + v * v <= 50) offsets.push([u, v]);
    const lane = (
      br: number,
      ask: number,
      t: number,
      tag: string,
      allow345: boolean,
    ) => {
      const list: Args[] = [];
      const centers = br
        ? span(-4, 4).flatMap((h) => span(-4, 4).map((k) => [h, k] as const))
        : [[0, 0] as const];
      for (const [h, k] of centers)
        for (const [u, v] of offsets) {
          if (!allow345 && is345(u, v)) continue;
          const g: Args = [br, ask, h, k, u, v];
          if (!bad(...g) && solve(...g).chosen.t === t) list.push(g);
        }
      return pick(list, `${KEY}:${tag}`, 30);
    };
    // 갈래 · 묻는 쪽 · 고른 접점(t = ±1)을 고르게 · 3 : 4 : 5 는 두 줄에서만
    const lanes = [
      lane(0, 0, 1, "o0p", false),
      lane(1, 1, -1, "m1n", false),
      lane(0, 1, -1, "o1n", true),
      lane(1, 0, 1, "m0p", true),
      lane(0, 0, -1, "o0n", false),
      lane(1, 1, 1, "m1p", false),
    ];
    const out: Args[] = [];
    for (let i = 0; lanes.some((l) => i < l.length); i++)
      for (const l of lanes) if (i < l.length) out.push(l[i]!);
    return out;
  })());

const circleText = (h: number, k: number, R: number) =>
  h === 0 && k === 0 ? `x^{2}+y^{2}=${R}` : standard(h, k, R);
/** x − h 의 글(음수를 빼면 더하기로) */
const shift = (x: string, w: number) =>
  w === 0 ? x : w > 0 ? `${x}-${w}` : `${x}+${-w}`;

export const contactPoint = spec<Args>({
  key: KEY,
  format: "단답형",
  difficulty: "응용",
  title: "기울기가 주어진 접선의 접점",
  ability: "understanding",
  plan: "접점과 중심을 잇는 반지름이 접선에 수직이므로 중심을 지나고 기울기가 −1/m 인 직선을 원과 연립해 두 접점을 구한 뒤, 각 접점에서의 접선의 y절편을 견주어 발문이 고른 접점을 정한다.",
  why: "원의 접선은 접점을 지나는 반지름에 수직이다 — 기울기가 m 인 두 접선의 접점은 중심을 지나고 기울기가 −1/m 인 직선 위에 있다.",
  concepts: [1, 2],
  pre: [],
  bundle: "접점",
  prompt: ASK.map(
    (w) =>
      `원 $@$에 접하고 기울기가 $@$인 두 직선 가운데 $y$절편이 ${w} 직선의 접점의 좌표를 $(a, b)$라 할 때, $a+2b$의 값을 구하시오.`,
  ),
  args: [],
  more: {
    domain:
      "원점 중심 · 중심이 원점이 아닌 원(중심 −4 ~ 4 의 정수 좌표) · 접점은 중심에서 가로 · 세로가 0 이 아닌 정수만큼 떨어짐(반지름의 제곱 50 이하 · 앞 차시가 쓴 원은 뺀다) · 답이 0 이 아님",
    when: "다른 접점의 값 · 접점을 y절편의 점으로 본 값 · 반지름의 기울기를 m 으로 둔 두 점의 값 · 역수를 빠뜨려 가로 · 세로가 바뀐 두 점의 값 · 중심의 부호를 반대로 본 값이 정답과 다르다.",
    branch: BRANCH.join(" / "),
    load: "반지름과 접선의 수직 · 수직인 두 직선의 기울기 · 직선과 원의 연립 · 접선의 y절편",
    each: all,
    test: (...a) => bad(...a),
    twin: (...a) => a.join("|"),
    same: (...a) => {
      // 옮긴 것 · 부호 · 맞바꿈은 같은 문항 — 두 갈래가 함께 쓴다(16-10 의 평행 갈래도)
      const [, , , , u, v] = a;
      const R = u * u + v * v;
      const [p, q] = [Math.abs(u), Math.abs(v)].sort((x, y) => x - y);
      return [`h2f16:tp:${R}|${p}|${q}`];
    },
    count: 6,
    audit(...a) {
      const [, ask, h, k, u, v] = a;
      const s = solve(...a);
      const got = byText(ask, circleText(h, k, s.R), slopeText(-u, v));
      return !close(got, s.answer) && "다시 셈한 값과 다르다";
    },
    // 묶음의 바탕(반지름 ⟂ 접선)을 빼면 반지름의 기울기를 m 으로 둔 점
    drop: (...a) => `$${solve(...a).slips.para1}$`,
  },
  make(...g) {
    if (bad(...g)) throw Error("성립하지 않는 조건");
    const [br, ask, h, k, u, v] = g;
    const s = solve(...g);
    const m = slopeText(-u, v);
    const perp = surd(v, u, 1).text;
    const C = pt(h, k);
    const lineCP =
      br === 0
        ? `y=${perp === "1" ? "" : perp === "-1" ? "-" : perp}x`
        : `${shift("y", k)}=${perp === "1" ? shift("x", h) : perp === "-1" ? `-(${shift("x", h)})` : `${perp}(${shift("x", h)})`}`;
    const X = shift("x", h);
    const X2 = h === 0 ? "x^{2}" : `(${X})^{2}`;
    const [A, B] = [s.chosen, s.other].sort((p, q) => q.t - p.t);
    // y − mx 의 글(−m = u/v)
    const negM = surd(u, v, 1).text;
    const coef = negM === "1" ? "" : negM === "-1" ? "-" : negM;
    const yMinusMx = `y${coef.startsWith("-") ? coef : `+${coef}`}x`;
    const nText = (n: number) => surd(Math.round(n * v), v, 1).text;
    return scrub({
      branch: BRANCH[br]!,
      form: ask,
      slots: [circleText(h, k, s.R), m],
      answer: `$${s.answer}$`,
      steps: [
        `원의 중심을 $\\mathrm{C}${C}$, 접점을 $\\mathrm{P}$라 하면 반지름 $\\mathrm{CP}$는 접선에 수직이므로 직선 $\\mathrm{CP}$의 기울기는 $${m}$과 곱하여 $-1$이 되는 $${perp}$이고, 직선 $\\mathrm{CP}$는 $${lineCP}$이다.`,
        `이 직선을 원의 방정식에 넣으면 $\\left(1+${surd(v * v, u * u, 1).text}\\right)${X2}=${s.R}$, 곧 $${X2}=${u * u}$이므로 두 접점은 $${pt(A!.x0, A!.y0)}$, $${pt(B!.x0, B!.y0)}$이다.`,
        `기울기가 $${m}$인 접선의 $y$절편은 $${yMinusMx}$의 값이므로, 점 $${pt(A!.x0, A!.y0)}$에서 $${nText(A!.n)}$, 점 $${pt(B!.x0, B!.y0)}$에서 $${nText(B!.n)}$이다.`,
        `따라서 $y$절편이 ${ASK[ask]} 접선의 접점은 $${pt(s.chosen.x0, s.chosen.y0)}$이고, $a+2b=${s.chosen.x0}+2\\times ${s.chosen.y0 < 0 ? `(${s.chosen.y0})` : s.chosen.y0}=${s.answer}$이다.`,
      ],
    });
  },
  check([C0, m0], form) {
    const got = byText(form, String(C0), String(m0));
    // 사실: 직선 CP 를 넣어 얻은 (x − h)² 의 값
    return res(num(got), [E(String(got))]);
  },
});

/** 인쇄된 원과 기울기로(저작 쪽 셈을 부르지 않는다) */
function byText(ask: number, C0: string, m0: string): number {
  const c = readEq(C0.trim());
  const t = m0.trim();
  const f = /^(-?)\\dfrac\{(\d+)\}\{(\d+)\}$/.exec(t);
  const i = /^-?\d+$/.exec(t);
  need(!!f || !!i, "기울기를 읽을 수 없습니다.");
  const [p, q] = f
    ? [(f[1] ? -1 : 1) * Number(f[2]), Number(f[3])]
    : [Number(t), 1];
  need(p !== 0, "기울기가 0 입니다.");
  // 접점: 중심에서 반지름 방향 (−p, q) 로 r 만큼 — (x − h)² = r² q² / (p² + q²)
  const S = p * p + q * q;
  const dx = Math.sqrt((c.r2 * p * p) / S);
  const dy = Math.sqrt((c.r2 * q * q) / S);
  const sx = -Math.sign(p);
  const cands = [1, -1].map((s) => {
    const [x0, y0] = [c.h + s * sx * dx, c.k + s * dy];
    return { x0, y0, n: y0 - (p / q) * x0 };
  });
  const [P, Q] = cands as [(typeof cands)[0], (typeof cands)[0]];
  const big = P.n > Q.n ? P : Q;
  const small = big === P ? Q : P;
  const ch = ask ? small : big;
  return Math.round((ch.x0 + 2 * ch.y0) * 1e9) / 1e9;
}
