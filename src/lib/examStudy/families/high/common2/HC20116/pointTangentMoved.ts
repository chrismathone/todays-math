/**
 * 16-5 중심이 원점이 아닌 원 위의 점에서의 접선 (응용 · 단답형 · 그림 없음). 설계 §3 · 묶음 «원 위의 점».
 *
 * 판단: 원 (x − a)² + (y − b)² = r² 위의 점 P(x₁, y₁) 에서의 접선은 반지름 CP 에 수직이다 → 기울기 −(x₁ − a)/(y₁ − b) →
 * 점 P 를 지나는 직선 (x₁ − a)x + (y₁ − b)y = … → 발문이 고른 절편(x절편 / y절편).
 * 해설 · 오답 설명은 «평행이동» · «옮긴다»를 쓰지 않는다(총괄 HC20116 지시 1). 반지름이 축과 나란한 점은 뺀다(지시 2).
 * 핵심 실수(`test` — 끝까지 셈한 값이 정답과 다름): 원점이 중심인 원의 공식 x₁x + y₁y = r² 를 그대로 · 반지름의 기울기를 접선의
 * 기울기로 · 접점의 좌표만으로 기울기를 −x₁/y₁ 로 · 묻지 않은 절편.
 * 같은 문항 열쇠: `h2f16:onpt:r²|u|v`(u, v 는 중심에서 접점까지의 가로 · 세로 크기, 작은 것 먼저) — 16-2 와 함께. 중심만 다른 원은
 * 원점 중심 문항과 같은 문항이다.
 */
import { E, n as num, need, res } from "../../check";
import { spec } from "../../spec";
import {
  ft,
  gcd2,
  is345,
  pick,
  pointShape,
  RESERVED_SHAPES,
  poly,
  pt,
  readEq,
  scrub,
  span,
  standard,
  surd,
  usedBefore,
} from "./kit";

const KEY = "circle-tangent-point-moved";
/** 묻는 절편(0 y절편 · 1 x절편) · 중심 · 중심에서 접점까지 (u, v) */
type Args = [ask: number, a: number, b: number, u: number, v: number];
const ASK = ["y", "x"] as const;
const EPS = 1e-9;
const close = (x: number, y: number) => Math.abs(x - y) < EPS;
const isInt = (v: number) => close(v, Math.round(v));

function solve(...g: Args) {
  const [ask, a, b, u, v] = g;
  const R = u * u + v * v;
  const [x1, y1] = [a + u, b + v];
  const C = R + u * a + v * b;
  const value = ask ? C / u : C / v;
  const slips: Record<string, number> = {
    // 원점이 중심인 원의 공식 x₁x + y₁y = r²
    origin: ask ? (x1 ? R / x1 : NaN) : y1 ? R / y1 : NaN,
    // 반지름의 기울기 v/u 를 접선의 기울기로
    radius: ask ? x1 - (u / v) * y1 : y1 - (v / u) * x1,
    // 접점의 좌표만으로 기울기 −x₁/y₁
    point: ask
      ? x1
        ? x1 + (y1 * y1) / x1
        : NaN
      : y1
        ? y1 + (x1 * x1) / y1
        : NaN,
    // 묻지 않은 절편
    swap: ask ? C / v : C / u,
  };
  return { R, x1, y1, C, value, slips };
}

function bad(...g: Args): string | false {
  const [ask, a, b, u, v] = g;
  if (ask !== 0 && ask !== 1) return "묻는 절편";
  if (a === 0 && b === 0) return "중심이 원점";
  if (u === 0 || v === 0) return "반지름이 축과 나란함";
  const s = solve(...g);
  if (usedBefore(a, b, s.R)) return "앞 차시의 원";
  if (RESERVED_SHAPES.point.has(pointShape(u, v, s.R)))
    return "첫 검토로 빠진 16-2 문항의 꼴";
  if (s.C === 0) return "접선이 원점을 지남";
  if (Math.abs(s.value) > 40) return "답이 큼";
  for (const [k, w] of Object.entries(s.slips))
    if (Number.isFinite(w) && close(w, s.value))
      return `실수(${k})의 값이 정답과 같다`;
  if (isInt(s.value)) {
    const printed = [a, b, s.R, s.x1, s.y1].map(Math.abs);
    if (printed.includes(Math.abs(Math.round(s.value))))
      return "답이 발문의 수와 같다";
  }
  return false;
}

const OFFSETS: [number, number][] = [];
for (const u of span(-7, 7))
  for (const v of span(-7, 7))
    if (u && v && u * u + v * v <= 50) OFFSETS.push([u, v]);

let pool: Args[] | undefined;
export const all = () =>
  (pool ??= (() => {
    const lane = (ask: number, tag: string, want: (g: Args) => boolean) => {
      const list: Args[] = [];
      for (const a of span(-4, 4))
        for (const b of span(-4, 4))
          for (const [u, v] of OFFSETS) {
            const g: Args = [ask, a, b, u, v];
            if (!bad(...g) && want(g)) list.push(g);
          }
      return pick(list, `${KEY}:${tag}`, 40);
    };
    const int = (g: Args) => isInt(solve(...g).value);
    const t345 = (g: Args) => is345(g[3], g[4]);
    // 묻는 절편을 번갈아 · 정수 답과 분수 답을 섞고 · 3 : 4 : 5 는 넷째 자리마다만
    const lanes = [
      lane(0, "y", (g) => int(g) && !t345(g)),
      lane(1, "x", (g) => int(g) && !t345(g)),
      lane(0, "yf", (g) => !int(g) && !t345(g)),
      lane(1, "x5", (g) => t345(g)),
      lane(1, "xb", (g) => int(g) && !t345(g)),
      lane(0, "yb", (g) => int(g) && !t345(g)),
      lane(1, "xf", (g) => !int(g) && !t345(g)),
      lane(0, "y5", (g) => t345(g)),
    ];
    const out: Args[] = [];
    for (let i = 0; lanes.some((l) => i < l.length); i++)
      for (const l of lanes) if (i < l.length) out.push(l[i]!);
    return out;
  })());

/** 접선 ux + vy = C 를 약분하고 x 의 계수를 양수로 — [u', v', C'] */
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

export const pointTangentMoved = spec<Args>({
  key: KEY,
  format: "단답형",
  difficulty: "응용",
  title: "중심이 원점이 아닌 원 위의 점에서의 접선",
  ability: "understanding",
  plan: "중심 C 와 접점 P 를 잇는 반지름의 기울기를 구하고, 접선은 이 반지름에 수직이므로 기울기의 곱이 −1 인 직선을 점 P 를 지나도록 세운 뒤 발문이 고른 절편을 구한다.",
  why: "원의 접선은 접점을 지나는 반지름에 수직이다 — 중심이 원점이 아니면 반지름의 기울기는 접점과 중심의 좌표의 차로 정해진다.",
  concepts: [2],
  pre: [],
  bundle: "원 위의 점",
  prompt: ASK.map(
    (w) => `원 $@$ 위의 점 $@$에서의 접선의 $${w}$절편을 구하시오.`,
  ),
  args: [],
  more: {
    domain:
      "중심 −4 ~ 4 의 정수 좌표(원점이 아님) · 중심에서 접점까지의 가로 · 세로가 0 이 아닌 정수(반지름의 제곱 50 이하 · 앞 차시가 쓴 원은 뺀다) · 접선이 원점을 지나지 않음 · 답 40 이하",
    when: "원점 중심의 공식을 그대로 쓴 값 · 반지름의 기울기를 접선의 기울기로 쓴 값 · 기울기를 −x₁/y₁ 로 쓴 값 · 묻지 않은 절편이 정답과 다르다.",
    branch: "y절편 / x절편",
    load: "원의 중심 · 반지름과 접선의 수직 · 수직인 두 직선의 기울기 · 점과 기울기로 직선 세우기 · 절편",
    each: all,
    test: (...a) => bad(...a),
    twin: (...a) => a.join("|"),
    same: (...a) => {
      const [, , , u, v] = a;
      const [p, q] = [Math.abs(u), Math.abs(v)].sort((x, y) => x - y);
      return [`h2f16:onpt:${u * u + v * v}|${p}|${q}`];
    },
    count: 8,
    audit(...a) {
      const [ask, aa, b] = a;
      const s = solve(...a);
      const got = byText(ask, standard(aa, b, s.R), pt(s.x1, s.y1));
      return !close(got.value, s.value) && "다시 셈한 값과 다르다";
    },
    // 묶음의 바탕(반지름 ⟂ 접선)을 빼면 반지름의 기울기를 쓴 값
    drop: (...a) => `$${ft(solve(...a).slips.radius!)}$`,
  },
  make(...g) {
    if (bad(...g)) throw Error("성립하지 않는 조건");
    const [ask, a, b, u, v] = g;
    const s = solve(...g);
    const ans = surd(s.C, ask ? u : v, 1).text;
    const radius = surd(v, u, 1).text;
    const slope = surd(-u, v, 1).text;
    const [ru, rv, rC] = reduced(u, v, s.C);
    const lhs = lineLhs(ru, rv);
    const P = pt(s.x1, s.y1);
    // 빼는 수가 음수일 때만 괄호
    const minus = (x: string, w: number) =>
      w === 0 ? x : w > 0 ? `${x}-${w}` : `${x}-(${w})`;
    // y − y₁ = m(x − x₁): x − x₁ 이 그대로 x 이면 괄호를 두지 않는다
    // 점-기울기 꼴은 음수를 빼면 더하기로
    const signed = (x: string, w: number) =>
      w === 0 ? x : w > 0 ? `${x}-${w}` : `${x}+${-w}`;
    const xPart = s.x1 === 0 ? "x" : `(${signed("x", s.x1)})`;
    return scrub({
      branch: ask ? "x절편" : "y절편",
      form: ask,
      slots: [standard(a, b, s.R), P],
      answer: `$${ans}$`,
      steps: [
        `원의 중심을 $\\mathrm{C}${pt(a, b)}$, 접점을 $\\mathrm{P}${P}$라 하면 반지름 $\\mathrm{CP}$의 기울기는 $\\dfrac{${minus(String(s.y1), b)}}{${minus(String(s.x1), a)}}=${radius}$이다.`,
        `접선은 반지름 $\\mathrm{CP}$에 수직이므로 접선의 기울기를 $m$이라 하면 $${radius}\\times m=-1$에서 $m=${slope}$이다.`,
        `접선은 점 $\\mathrm{P}${P}$를 지나므로 $${signed("y", s.y1)}=${slope === "1" ? signed("x", s.x1) : slope === "-1" ? `-${xPart}` : `${slope}${xPart}`}$, 곧 $${lhs}=${rC}$이다.`,
        ask
          ? `$y=0$을 넣으면 $${lineLhs(ru, 0)}=${rC}$이므로 $x$절편은 $${ans}$이다.`
          : `$x=0$을 넣으면 $${lineLhs(0, rv)}=${rC}$이므로 $y$절편은 $${ans}$이다.`,
      ],
    });
  },
  check([C0, P0], form) {
    const got = byText(form, String(C0), String(P0));
    // 사실: 접선의 식의 좌변(반지름의 방향)
    const [ru, rv] = reduced(got.u, got.v, got.C);
    return res(num(got.C, form ? got.u : got.v), [E(lineLhs(ru, rv))]);
  },
});

/** 인쇄된 원과 점으로(저작 쪽 셈을 부르지 않는다) */
function byText(ask: number, C0: string, P0: string) {
  const c = readEq(C0.trim());
  const m = /^\((-?\d+), (-?\d+)\)$/.exec(P0.trim());
  need(!!m, "점을 읽을 수 없습니다.");
  const [x1, y1] = [Number(m![1]), Number(m![2])];
  const [u, v] = [x1 - c.h, y1 - c.k];
  need(close(u * u + v * v, c.r2), "점이 원 위에 있지 않습니다.");
  need(u !== 0 && v !== 0, "반지름이 축과 나란합니다.");
  const C = u * x1 + v * y1;
  return { u, v, C, value: ask ? C / u : C / v };
}
