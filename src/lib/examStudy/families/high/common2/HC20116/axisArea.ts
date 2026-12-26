/**
 * 16-6 원 위의 점에서의 접선과 두 좌표축이 만드는 삼각형의 넓이 (응용 · 단답형 · 그림 없음). 설계 §3 · 묶음 «원 위의 점».
 *
 * 판단: 원 위의 점에서의 접선(원점 중심은 x₁x + y₁y = r², 중심이 원점이 아니면 반지름 ⟂ 접선) → x절편 · y절편 → 넓이 ½|xy절편의 곱|.
 * 갈래: 원점 중심 / 중심이 원점이 아님(해설은 «평행이동»을 쓰지 않는다 — 총괄 HC20116 지시 1).
 * 접점은 좌표축 위에 있지 않고, 반지름이 축과 나란하지 않다(지시 2 — 접선이 축과 나란하면 삼각형이 없다).
 * 핵심 실수(`test` — 끝까지 셈한 값이 정답과 다름): ½ 을 빠뜨림 · 원점 중심의 공식을 그대로(중심 이동 갈래) · r² 자리에 r
 * (원점 갈래 — 반지름이 정수일 때) · 중심의 부호를 바꿔 읽음(중심 이동 갈래).
 * 같은 문항 열쇠: 원점 갈래는 `h2f16:axarea:r²|x₁y₁`(지시 6 — 부호 · 맞바꿈도 같은 문항), 중심 이동 갈래는 원과 접점.
 */
import { E, n as num, need, res } from "../../check";
import { spec } from "../../spec";
import {
  gcd2,
  pick,
  pointShape,
  poly,
  pt,
  readEq,
  scrub,
  span,
  standard,
  surd,
  usedBefore,
} from "./kit";

const KEY = "circle-tangent-axis-area";
/** 갈래(0 원점 중심 · 1 중심 이동) · 중심 · 중심에서 접점까지 (u, v) */
type Args = [br: number, a: number, b: number, u: number, v: number];
const BRANCH = ["원점 중심", "중심이 원점이 아님"] as const;
const EPS = 1e-9;
const close = (x: number, y: number) => Math.abs(x - y) < EPS;
const isInt = (v: number) => close(v, Math.round(v));

/** 접선 ux + vy = C 와 넓이 C² / (2|uv|) */
const areaOf = (u: number, v: number, C: number) =>
  (C * C) / (2 * Math.abs(u * v));

function solve(...g: Args) {
  const [, a, b, u, v] = g;
  const R = u * u + v * v;
  const [x1, y1] = [a + u, b + v];
  const C = R + u * a + v * b;
  const area = areaOf(u, v, C);
  const r = Math.sqrt(R);
  const slips: Record<string, number> = {
    half: 2 * area,
    origin: x1 && y1 ? areaOf(x1, y1, R) : NaN,
    sign: areaOf(u, v, R - u * a - v * b),
    // 원점 갈래에서 r² 자리에 r(반지름이 정수일 때만 그럴듯하다)
    root: isInt(r) ? areaOf(u, v, r + u * a + v * b) : NaN,
  };
  return { R, x1, y1, C, area, slips };
}

function bad(...g: Args): string | false {
  const [br, a, b, u, v] = g;
  if (br === 0 && (a !== 0 || b !== 0)) return "원점 갈래의 중심";
  if (br === 1 && a === 0 && b === 0) return "중심이 원점";
  if (u === 0 || v === 0) return "반지름이 축과 나란함";
  const s = solve(...g);
  if (s.x1 === 0 || s.y1 === 0) return "접점이 좌표축 위";
  if (usedBefore(a, b, s.R)) return "앞 차시의 원";
  if (s.C === 0) return "접선이 원점을 지남(삼각형이 없다)";
  if (s.area > 60) return "넓이가 큼";
  const den = (2 * Math.abs(u * v)) / gcd2(s.C * s.C, 2 * Math.abs(u * v));
  // 원점 갈래는 접점의 방향이 몇 안 된다 — 분모 12 까지
  if (den > (br ? 4 : 12)) return "넓이의 분모가 큼";
  const named = br ? ["half", "origin", "sign"] : ["half", "root"];
  for (const k of named) {
    const w = s.slips[k]!;
    if (Number.isFinite(w) && close(w, s.area))
      return `실수(${k})의 값이 정답과 같다`;
  }
  if (isInt(s.area)) {
    const printed = [a, b, s.R, s.x1, s.y1].map(Math.abs);
    if (printed.includes(Math.round(s.area))) return "답이 발문의 수와 같다";
  }
  return false;
}

let pool: Args[] | undefined;
export const all = () =>
  (pool ??= (() => {
    const offsets: [number, number][] = [];
    for (const u of span(-7, 7))
      for (const v of span(-7, 7))
        if (u && v && u * u + v * v <= 50) offsets.push([u, v]);
    const origin: Args[] = [];
    const moved: Args[] = [];
    for (const [u, v] of offsets) {
      const g: Args = [0, 0, 0, u, v];
      if (!bad(...g)) origin.push(g);
      for (const a of span(-4, 4))
        for (const b of span(-4, 4)) {
          const m: Args = [1, a, b, u, v];
          if (!bad(...m)) moved.push(m);
        }
    }
    const int = (g: Args) => isInt(solve(...g).area);
    // 갈래를 번갈아 · 정수 넓이와 분수 넓이를 섞는다
    const lanes = [
      pick(origin.filter(int), `${KEY}:0i`, 30),
      pick(moved.filter(int), `${KEY}:1i`, 30),
      pick(
        origin.filter((g) => !int(g)),
        `${KEY}:0f`,
        30,
      ),
      pick(
        moved.filter((g) => !int(g)),
        `${KEY}:1f`,
        30,
      ),
    ];
    const out: Args[] = [];
    for (let i = 0; lanes.some((l) => i < l.length); i++)
      for (const l of lanes) if (i < l.length) out.push(l[i]!);
    return out;
  })());

/** 접선 ux + vy = C 를 약분하고 x 의 계수를 양수로 */
function reduced(u: number, v: number, C: number) {
  const g =
    (gcd2(gcd2(Math.abs(u), Math.abs(v)), Math.abs(C)) || 1) * (u < 0 ? -1 : 1);
  return [u / g, v / g, C / g] as const;
}
const lineLhs = (u: number, v: number) =>
  poly([
    [u, "x"],
    [v, "y"],
  ]);
/** 점-기울기 꼴의 x − x₁: 음수를 빼면 더하기로 */
const signed = (x: string, w: number) =>
  w === 0 ? x : w > 0 ? `${x}-${w}` : `${x}+${-w}`;
/** m(x − x₁) 의 글 — 기울기가 ±1 이면 1 을 적지 않는다 */
const pointSlope = (m: string, x1: number) => {
  const xPart = x1 === 0 ? "x" : `(${signed("x", x1)})`;
  return m === "1"
    ? signed("x", x1)
    : m === "-1"
      ? `-${xPart}`
      : `${m}${xPart}`;
};
const circleText = (a: number, b: number, R: number) =>
  a === 0 && b === 0 ? `x^{2}+y^{2}=${R}` : standard(a, b, R);

export const axisArea = spec<Args>({
  key: KEY,
  format: "단답형",
  difficulty: "응용",
  title: "원 위의 점에서의 접선과 두 좌표축이 만드는 삼각형의 넓이",
  ability: "understanding",
  plan: "원 위의 점에서의 접선의 방정식을 구하고, x절편과 y절편을 구해 두 좌표축과 접선이 만드는 직각삼각형의 넓이를 ½ × |x절편| × |y절편| 으로 구한다.",
  why: "접선은 접점을 지나는 반지름에 수직인 직선이다 — 접선의 식이 정해지면 두 절편이 두 좌표축 위의 직각을 낀 두 변이 된다.",
  concepts: [2],
  pre: [],
  bundle: "원 위의 점",
  prompt: [
    "원 $@$ 위의 점 $@$에서의 접선과 $x$축, $y$축으로 둘러싸인 삼각형의 넓이를 구하시오.",
  ],
  args: [],
  more: {
    domain:
      "원점 중심 · 중심이 원점이 아닌 원(중심 −4 ~ 4 의 정수 좌표) · 중심에서 접점까지의 가로 · 세로가 0 이 아닌 정수(반지름의 제곱 50 이하 · 앞 차시가 쓴 원은 뺀다) · 접점이 축 위에 있지 않음 · 접선이 원점을 지나지 않음 · 넓이 60 이하",
    when: "½ 을 빠뜨린 값 · (원점 갈래) r² 자리에 r 을 쓴 값 · (중심 이동 갈래) 원점 중심의 공식을 그대로 쓴 값 · 중심의 부호를 바꾼 값이 정답과 다르다.",
    branch: BRANCH.join(" / "),
    load: "원 위의 점에서의 접선의 방정식 · 반지름과 접선의 수직 · 절편 · 삼각형의 넓이",
    each: all,
    test: (...a) => bad(...a),
    twin: (...a) => a.join("|"),
    same: (...a) => {
      const [br, aa, b, u, v] = a;
      const s = solve(...a);
      // 이 유형 안에서는 반지름과 중심에서 접점까지의 꼴이 같으면 같은 문항(첫 검토 2-3 — 42 · 44 의 원 50 과 (5, 5) · (−5, 5)).
      // 16-2 와 같은 원 · 같은 접점은 16-2 가 피한다(kit `LATER_SHAPES`)
      const own = `h2f16:areashape:${pointShape(u, v, s.R)}`;
      return br
        ? [`h2f16:axarea1:${aa}|${b}|${s.R}|${s.x1}|${s.y1}`, own]
        : (() => {
            // 부호 · 맞바꿈 · 배수(닮음)는 같은 문항(지시 6) — 접점의 방향만 본다
            const g0 = gcd2(Math.abs(u), Math.abs(v)) || 1;
            const [p, q] = [Math.abs(u) / g0, Math.abs(v) / g0].sort(
              (x, y) => x - y,
            );
            return [
              `h2f16:axarea:${s.R}|${Math.abs(u * v)}`,
              `h2f16:axdir:${p}|${q}`,
              own,
            ];
          })();
    },
    count: 6,
    audit(...a) {
      const [, aa, b] = a;
      const s = solve(...a);
      const got = byText(circleText(aa, b, s.R), pt(s.x1, s.y1));
      return !close(got.area, s.area) && "다시 셈한 값과 다르다";
    },
    // 묶음의 바탕(접선의 방정식)을 빼면 ½ 을 빠뜨린 값처럼 넓이의 식만 남는다
    drop: (...a) => `$${surd(2 * solve(...a).area * 1000, 1000, 1).text}$`,
  },
  make(...g) {
    if (bad(...g)) throw Error("성립하지 않는 조건");
    const [br, a, b, u, v] = g;
    const s = solve(...g);
    const [ru, rv, rC] = reduced(u, v, s.C);
    const P = pt(s.x1, s.y1);
    const xi = surd(rC, ru, 1).text;
    const yi = surd(rC, rv, 1).text;
    const ans = surd(s.C * s.C, 2 * Math.abs(u * v), 1).text;
    const absText = (t: string) => t.replace(/^-/, "");
    const minus = (x: string, w: number) =>
      w === 0 ? x : w > 0 ? `${x}-${w}` : `${x}-(${w})`;
    const tangent = br
      ? [
          `원의 중심을 $\\mathrm{C}${pt(a, b)}$, 접점을 $\\mathrm{P}${P}$라 하면 반지름 $\\mathrm{CP}$의 기울기는 $\\dfrac{${minus(String(s.y1), b)}}{${minus(String(s.x1), a)}}=${surd(v, u, 1).text}$이므로, 이에 수직인 접선의 기울기는 $${surd(-u, v, 1).text}$이다.`,
          `접선은 점 $\\mathrm{P}${P}$를 지나므로 $${signed("y", s.y1)}=${pointSlope(surd(-u, v, 1).text, s.x1)}$, 곧 $${lineLhs(ru, rv)}=${rC}$이다.`,
        ]
      : [
          `원 $x^{2}+y^{2}=${s.R}$ 위의 점 $${P}$에서의 접선의 방정식은 $${lineLhs(s.x1, s.y1)}=${s.R}$${ru === s.x1 && rv === s.y1 ? "" : `, 곧 $${lineLhs(ru, rv)}=${rC}$`}이다.`,
        ];
    return scrub({
      branch: BRANCH[br]!,
      form: 0,
      slots: [circleText(a, b, s.R), P],
      answer: `$${ans}$`,
      steps: [
        ...tangent,
        `$y=0$을 넣으면 $x$절편은 $${xi}$, $x=0$을 넣으면 $y$절편은 $${yi}$이다.`,
        `접선과 두 좌표축으로 둘러싸인 삼각형은 직각삼각형이므로 넓이는 $\\dfrac{1}{2}\\times ${absText(xi)}\\times ${absText(yi)}=${ans}$이다.`,
      ],
    });
  },
  check([C0, P0]) {
    const got = byText(String(C0), String(P0));
    // 사실: 접선의 식의 좌변
    return res(num(got.C * got.C, 2 * Math.abs(got.u * got.v)), [
      E(lineLhs(got.ru, got.rv)),
    ]);
  },
});

/** 인쇄된 원과 점으로(저작 쪽 셈을 부르지 않는다) */
function byText(C0: string, P0: string) {
  const c = readEq(C0.trim());
  const m = /^\((-?\d+), (-?\d+)\)$/.exec(P0.trim());
  need(!!m, "점을 읽을 수 없습니다.");
  const [x1, y1] = [Number(m![1]), Number(m![2])];
  const [u, v] = [x1 - c.h, y1 - c.k];
  need(close(u * u + v * v, c.r2), "점이 원 위에 있지 않습니다.");
  need(u !== 0 && v !== 0, "반지름이 축과 나란합니다.");
  const C = u * x1 + v * y1;
  need(C !== 0, "접선이 원점을 지납니다.");
  const [ru, rv] = reduced(u, v, C);
  return { u, v, C, ru, rv, area: areaOf(u, v, C) };
}
