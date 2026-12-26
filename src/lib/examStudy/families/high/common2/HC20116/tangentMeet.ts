/**
 * 16-9 원 위의 두 점에서의 두 접선의 교점 (응용 · 단답형 · 그림 없음). 설계 §3 · 묶음 «원 위의 점».
 *
 * 판단: 두 점에서의 접선을 각각 세운다(원점 중심은 x₁x + y₁y = r², 중심이 원점이 아니면 반지름 ⟂ 접선) → 두 식을 연립 → 교점 (a, b) 의
 * a + b. 두 접점을 지나는 직선의 성질은 HC20117 몫이라 쓰지 않는다(총괄 HC20116 지시 7).
 * 두 접선은 나란하지 않다(두 점이 지름의 양 끝이 아님). 한 접선이 가로 · 세로인 문항은 절반 이하(지시 7).
 * 갈래: 원점 중심 / 중심이 원점이 아님(해설은 «평행이동»을 쓰지 않는다 — 지시 1).
 * 핵심 실수(`test` — 끝까지 셈한 값이 정답과 다름): 교점을 두 접점의 가운데로 · (중심 이동) 원점 중심의 공식을 그대로 · 중심의 부호를 바꿈 ·
 * (원점 중심, 반지름이 정수일 때) r² 자리에 r.
 * 같은 문항 열쇠: 옮기기 · 돌리기 · 뒤집기 · 배수로 지운 두 접점의 꼴 `h2f16:meet:…`(두 갈래가 함께 쓴다 — 옮긴 것은 같은 문항).
 */
import { eq, n as num, need, res } from "../../check";
import { spec } from "../../spec";
import {
  gcd2,
  pick,
  poly,
  pt,
  readEq,
  scrub,
  slopeText,
  span,
  standard,
  usedBefore,
} from "./kit";

const KEY = "circle-tangent-two-meet";
/** 갈래(0 원점 중심 · 1 중심 이동) · 중심 · 중심에서 두 접점까지 */
type Args = [
  br: number,
  h: number,
  k: number,
  u1: number,
  v1: number,
  u2: number,
  v2: number,
];
const BRANCH = ["원점 중심", "중심이 원점이 아님"] as const;
const EPS = 1e-9;
const close = (x: number, y: number) => Math.abs(x - y) < EPS;

/** 중심에서 본 교점: u₁X + v₁Y = R, u₂X + v₂Y = R */
function meet(u1: number, v1: number, u2: number, v2: number, R: number) {
  const det = u1 * v2 - u2 * v1;
  if (det === 0) return undefined;
  return [(R * (v2 - v1)) / det, (R * (u1 - u2)) / det] as const;
}

function solve(...g: Args) {
  const [, h, k, u1, v1, u2, v2] = g;
  const R = u1 * u1 + v1 * v1;
  const T = meet(u1, v1, u2, v2, R);
  const [a, b] = T ? [h + T[0], k + T[1]] : [NaN, NaN];
  const P1 = [h + u1, k + v1] as const;
  const P2 = [h + u2, k + v2] as const;
  // 원점 중심의 공식을 그대로: x₁x + y₁y = r²
  const O = meet(P1[0], P1[1], P2[0], P2[1], R);
  const r = Math.sqrt(R);
  const Tr = Number.isInteger(r) ? meet(u1, v1, u2, v2, r) : undefined;
  const slips: Record<string, number> = {
    mid: (P1[0] + P2[0] + P1[1] + P2[1]) / 2,
    origin: O ? O[0] + O[1] : NaN,
    sign: T ? -h - k + T[0] + T[1] : NaN,
    root: Tr ? h + k + Tr[0] + Tr[1] : NaN,
  };
  return { R, a, b, P1, P2, answer: a + b, slips };
}

function bad(...g: Args): string | false {
  const [br, h, k, u1, v1, u2, v2] = g;
  if (br === 0 && (h !== 0 || k !== 0)) return "원점 갈래의 중심";
  if (br === 1 && (h === 0 || k === 0)) return "중심이 축 위";
  if (u1 * u1 + v1 * v1 !== u2 * u2 + v2 * v2)
    return "두 점이 같은 원 위에 있지 않음";
  if (u1 === u2 && v1 === v2) return "같은 점";
  if (u1 === -u2 && v1 === -v2) return "두 접선이 나란함";
  // 한 접선만 가로 · 세로여도 된다 — 두 접선이 모두 축과 나란하면 교점을 바로 읽는다
  if ((u1 === 0 || v1 === 0) && (u2 === 0 || v2 === 0))
    return "두 접선이 모두 축과 나란함";
  const s = solve(...g);
  if (usedBefore(h, k, s.R)) return "앞 차시의 원";
  if (!Number.isInteger(s.a) || !Number.isInteger(s.b))
    return "교점이 정수 좌표가 아님";
  if (s.a === 0 || s.b === 0) return "교점이 축 위";
  if (Math.abs(s.a) > 20 || Math.abs(s.b) > 20) return "교점이 멂";
  if (s.answer === 0) return "답이 0";
  const named = br ? ["mid", "origin", "sign"] : ["mid", "root"];
  for (const key of named) {
    const w = s.slips[key]!;
    if (Number.isFinite(w) && close(w, s.answer))
      return `실수(${key})의 값이 정답과 같다`;
  }
  const printed = [h, k, s.R, ...s.P1, ...s.P2].map(Math.abs);
  if (printed.includes(Math.abs(s.answer))) return "답이 발문의 수와 같다";
  return false;
}

/** 옮기기 · 돌리기 · 뒤집기 · 배수 · 두 점의 차례를 지운 꼴 */
function canon(u1: number, v1: number, u2: number, v2: number) {
  const g =
    gcd2(gcd2(Math.abs(u1), Math.abs(v1)), gcd2(Math.abs(u2), Math.abs(v2))) ||
    1;
  const p = [u1 / g, v1 / g, u2 / g, v2 / g];
  const maps: ((x: number, y: number) => [number, number])[] = [
    (x, y) => [x, y],
    (x, y) => [-x, y],
    (x, y) => [x, -y],
    (x, y) => [-x, -y],
    (x, y) => [y, x],
    (x, y) => [-y, x],
    (x, y) => [y, -x],
    (x, y) => [-y, -x],
  ];
  const keys = maps.flatMap((f) => {
    const A = f(p[0]!, p[1]!);
    const B = f(p[2]!, p[3]!);
    return [`${A}|${B}`, `${B}|${A}`];
  });
  return keys.sort()[0]!;
}
const axial = (g: Args) => g.slice(3).some((v) => v === 0);

let pool: Args[] | undefined;
export const all = () =>
  (pool ??= (() => {
    const offsets: [number, number][] = [];
    for (const u of span(-7, 7))
      for (const v of span(-7, 7))
        if ((u || v) && u * u + v * v <= 50) offsets.push([u, v]);
    const byR = new Map<number, [number, number][]>();
    for (const o of offsets) {
      const R = o[0] * o[0] + o[1] * o[1];
      byR.set(R, [...(byR.get(R) ?? []), o]);
    }
    const origin: Args[] = [];
    const moved: Args[] = [];
    for (const list of byR.values())
      for (const [u1, v1] of list)
        for (const [u2, v2] of list) {
          const g: Args = [0, 0, 0, u1, v1, u2, v2];
          if (!bad(...g)) origin.push(g);
          for (const h of span(-3, 3))
            for (const k of span(-3, 3)) {
              const m: Args = [1, h, k, u1, v1, u2, v2];
              if (!bad(...m)) moved.push(m);
            }
        }
    // 갈래를 번갈아 · 축과 나란한 접선이 있는 문항은 둘째 자리마다만
    const lanes = [
      pick(
        origin.filter((g) => !axial(g)),
        `${KEY}:0`,
        30,
      ),
      pick(
        moved.filter((g) => !axial(g)),
        `${KEY}:1`,
        30,
      ),
      pick(origin.filter(axial), `${KEY}:0a`, 30),
      pick(
        moved.filter((g) => !axial(g)),
        `${KEY}:1b`,
        30,
      ),
      pick(
        origin.filter((g) => !axial(g)),
        `${KEY}:0b`,
        30,
      ),
      pick(moved.filter(axial), `${KEY}:1a`, 30),
    ];
    const out: Args[] = [];
    for (let i = 0; lanes.some((l) => i < l.length); i++)
      for (const l of lanes) if (i < l.length) out.push(l[i]!);
    return out;
  })());

/** 접선 ux + vy = C 를 약분하고 첫 계수를 양수로 */
function reduced(u: number, v: number, C: number) {
  const g =
    (gcd2(gcd2(Math.abs(u), Math.abs(v)), Math.abs(C)) || 1) *
    ((u || v) < 0 ? -1 : 1);
  return [u / g, v / g, C / g] as const;
}
const lineText = (u: number, v: number, C: number) => {
  const [a, b, c] = reduced(u, v, C);
  return `${poly([
    [a, "x"],
    [b, "y"],
  ])}=${c}`;
};
const circleText = (h: number, k: number, R: number) =>
  h === 0 && k === 0 ? `x^{2}+y^{2}=${R}` : standard(h, k, R);

export const tangentMeet = spec<Args>({
  key: KEY,
  format: "단답형",
  // 두 접선을 세워 연립할 뿐이고 조건 해석 · 경우 나누기가 없다(첫 검토 5 — 심화하 → 응용)
  difficulty: "응용",
  title: "원 위의 두 점에서의 두 접선의 교점",
  ability: "reasoning",
  plan: "두 접점에서의 접선의 방정식을 각각 구하고(원점 중심은 x₁x + y₁y = r², 중심이 원점이 아니면 반지름에 수직인 직선), 두 식을 연립해 교점의 좌표를 구한다.",
  why: "원 위의 점에서의 접선은 그 점을 지나는 반지름에 수직이다 — 두 접점에서의 접선이 하나씩 정해지므로 교점은 두 일차방정식의 해다.",
  concepts: [2],
  pre: [],
  bundle: "원 위의 점",
  prompt: [
    "원 $@$ 위의 두 점 $@$, $@$에서의 접선의 교점의 좌표를 $(a, b)$라 할 때, $a+b$의 값을 구하시오.",
  ],
  args: [],
  more: {
    domain:
      "원점 중심 · 중심이 원점이 아닌 원(중심 −3 ~ 3 의 정수 좌표, 축 위가 아님) · 두 접점은 중심에서 정수만큼 떨어짐(반지름의 제곱 50 이하 · 앞 차시가 쓴 원은 뺀다) · 두 접선이 나란하지 않음 · 두 접선이 모두 축과 나란한 것은 뺀다 · 교점이 정수 좌표(20 이하)",
    when: "교점을 두 접점의 가운데로 본 값 · (중심 이동) 원점 중심의 공식을 그대로 쓴 값 · 중심의 부호를 바꾼 값 · (원점 중심) r² 자리에 r 을 쓴 값이 정답과 다르다.",
    branch: BRANCH.join(" / "),
    load: "원 위의 점에서의 접선의 방정식 · 반지름과 접선의 수직 · 연립일차방정식",
    each: all,
    test: (...a) => bad(...a),
    twin: (...a) => a.join("|"),
    same: (...a) => {
      const [, , , u1, v1, u2, v2] = a;
      return [`h2f16:meet:${canon(u1, v1, u2, v2)}`];
    },
    count: 6,
    audit(...a) {
      const [, h, k] = a;
      const s = solve(...a);
      const got = byText(circleText(h, k, s.R), pt(...s.P1), pt(...s.P2));
      return !close(got.answer, s.answer) && "다시 셈한 값과 다르다";
    },
    // 묶음의 바탕(접선 ⟂ 반지름)을 빼면 두 접점의 가운데
    drop: (...a) => `$${solve(...a).slips.mid}$`,
  },
  make(...g) {
    if (bad(...g)) throw Error("성립하지 않는 조건");
    const [br, h, k, u1, v1, u2, v2] = g;
    const s = solve(...g);
    const C1 = u1 * s.P1[0] + v1 * s.P1[1];
    const C2 = u2 * s.P2[0] + v2 * s.P2[1];
    const L1 = lineText(u1, v1, C1);
    const L2 = lineText(u2, v2, C2);
    const tangentOf = (
      P: readonly [number, number],
      u: number,
      v: number,
      L: string,
    ) => {
      if (!br) {
        const raw = `${poly([
          [P[0], "x"],
          [P[1], "y"],
        ])}=${s.R}`;
        return `점 $${pt(...P)}$에서의 접선은 $${raw}$${raw === L ? "" : `, 곧 $${L}$`}이다.`;
      }
      if (u === 0)
        return `중심과 점 $${pt(...P)}$ 사이의 반지름은 $y$축에 평행하므로, 이 점에서의 접선은 $${L}$이다.`;
      if (v === 0)
        return `중심과 점 $${pt(...P)}$ 사이의 반지름은 $x$축에 평행하므로, 이 점에서의 접선은 $${L}$이다.`;
      return `중심과 점 $${pt(...P)}$ 사이의 반지름의 기울기는 $${slopeText(v, u)}$이므로, 이 점에서의 접선은 이 점을 지나고 기울기가 $${slopeText(-u, v)}$인 직선 $${L}$이다.`;
    };
    return scrub({
      branch: BRANCH[br]!,
      form: 0,
      slots: [circleText(h, k, s.R), pt(...s.P1), pt(...s.P2)],
      answer: `$${s.answer}$`,
      steps: [
        br
          ? `원의 중심은 $${pt(h, k)}$이다. 원 위의 점에서의 접선은 그 점을 지나는 반지름에 수직이다.`
          : `원 $x^{2}+y^{2}=${s.R}$ 위의 점 $(x_{1}, y_{1})$에서의 접선의 방정식은 $x_{1}x+y_{1}y=${s.R}$이다.`,
        tangentOf(s.P1, u1, v1, L1),
        tangentOf(s.P2, u2, v2, L2),
        `두 식을 연립하면 $x=${s.a}$, $y=${s.b}$이므로 교점은 $${pt(s.a, s.b)}$이다.`,
        `따라서 $a+b=${s.a}${s.b < 0 ? "" : "+"}${s.b}=${s.answer}$이다.`,
      ],
    });
  },
  check([C0, P0, Q0]) {
    const got = byText(String(C0), String(P0), String(Q0));
    // 사실: 교점의 좌표
    return res(num(got.answer), [eq("x", num(got.a)), eq("y", num(got.b))]);
  },
});

/** 인쇄된 원과 두 점으로(저작 쪽 셈을 부르지 않는다) */
function byText(C0: string, P0: string, Q0: string) {
  const c = readEq(C0.trim());
  const read = (t: string) => {
    const m = /^\((-?\d+), (-?\d+)\)$/.exec(t.trim());
    need(!!m, "점을 읽을 수 없습니다.");
    return [Number(m![1]) - c.h, Number(m![2]) - c.k] as const;
  };
  const [u1, v1] = read(P0);
  const [u2, v2] = read(Q0);
  need(
    close(u1 * u1 + v1 * v1, c.r2) && close(u2 * u2 + v2 * v2, c.r2),
    "점이 원 위에 있지 않습니다.",
  );
  const T = meet(u1, v1, u2, v2, c.r2);
  need(!!T, "두 접선이 나란합니다.");
  const [a, b] = [c.h + T![0], c.k + T![1]];
  return { a, b, answer: a + b };
}
