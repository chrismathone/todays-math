/**
 * 16-2 원 위의 점에서의 접선 — 원점 중심 (기본 · 단답형 · 그림 없음). 설계 §3 · 묶음 «원 위의 점».
 *
 * 판단: 원 x² + y² = r² 위의 점 (x₁, y₁) 에서의 접선은 x₁x + y₁y = r²(접점을 지나는 반지름에 수직) → 묻는 값.
 * 꼴: y절편 / 접선이 지나는 점 (t, k) 의 k. 접점이 좌표축 위(가로 · 세로 접선)인 문항은 뺀다(총괄 HC20116 지시 2).
 * 핵심 실수(`test` — 정답과 달라야 한다, 지시 9): 접점의 x · y 좌표를 바꿔 넣음 · r² 자리에 r · 반지름의 기울기(접점의 좌표 y₁/x₁)를
 * 접선의 기울기로. 한 문항이 둘 넘게 걸리지 않는다(모두 정답과 다름).
 * 같은 문항 열쇠: (r², |x₁|, |y₁| 작은 것 먼저) — 부호를 바꾼 점 · x 와 y 를 바꾼 점은 같은 문항(y절편 ↔ x절편).
 */
import { E, n as num, need, res } from "../../check";
import { spec } from "../../spec";
import {
  ft,
  LATER_SHAPES,
  pick,
  pointScaled,
  pointShape,
  poly,
  pt,
  rootText,
  scrub,
  span,
  usedBefore,
} from "./kit";

const KEY = "circle-tangent-point-origin";
/** 꼴(0 y절편 · 1 지나는 점) · 반지름의 제곱 · 접점 · 지나는 점의 x좌표 t(꼴 1) */
type Args = [form: number, R: number, x1: number, y1: number, t: number];
const FORM = ["접선의 y절편", "접선이 지나는 점"] as const;
const EPS = 1e-9;
const isInt = (v: number) => Math.abs(v - Math.round(v)) < EPS;

/** 직선 ax + by = c 위에서 x = t 일 때의 y(꼴 1) · x = 0 일 때의 y(꼴 0) */
const yAt = (a: number, b: number, c: number, x: number) => (c - a * x) / b;

function solve(...g: Args) {
  const [form, R, x1, y1, t] = g;
  const x = form ? t : 0;
  const answer = yAt(x1, y1, R, x);
  const slips = {
    swap: yAt(y1, x1, R, x),
    r: yAt(x1, y1, Math.sqrt(R), x),
    // 반지름의 기울기 y₁/x₁ 를 그대로 접선의 기울기로: y − y₁ = (y₁/x₁)(x − x₁)
    radius: y1 + (y1 / x1) * (x - x1),
  };
  return { answer, slips };
}

function bad(...g: Args): string | false {
  const [form, R, x1, y1, t] = g;
  if (x1 === 0 || y1 === 0) return "접점이 축 위";
  if (x1 * x1 + y1 * y1 !== R) return "점이 원 위에 있지 않음";
  if (usedBefore(0, 0, R)) return "앞 차시의 원";
  if (LATER_SHAPES.forPoint.has(pointShape(x1, y1, R)))
    return "뒤 유형(넓이 · 접점 · 조건을 만족하는 점)과 같은 원 · 같은 접점";
  if (form === 0 && t !== 0) return "꼴 0 은 t 없음";
  if (form === 1 && (t === 0 || t === x1)) return "t 가 0 이거나 접점";
  const s = solve(...g);
  if (form === 1 && !isInt(s.answer)) return "답이 정수가 아님";
  if (Math.abs(s.answer) < EPS) return "답이 0";
  if (Math.abs(s.answer) > 30) return "답이 큼";
  for (const [why, v] of Object.entries(s.slips))
    if (Math.abs(v - s.answer) < EPS) return `실수 ${why} 가 정답과 같다`;
  const printed = [R, x1, y1, t].map(Math.abs);
  if (isInt(s.answer) && printed.includes(Math.abs(Math.round(s.answer))))
    return "답이 발문의 수와 같다";
  return false;
}

let pool: Args[] | undefined;
export const all = () =>
  (pool ??= (() => {
    const points: [number, number, number][] = [];
    for (const R of span(2, 50)) {
      if (usedBefore(0, 0, R)) continue;
      for (const x1 of span(-7, 7))
        for (const y1 of span(-7, 7))
          if (x1 && y1 && x1 * x1 + y1 * y1 === R) points.push([R, x1, y1]);
    }
    const lane = (form: number, want: (v: number) => boolean, tag: string) => {
      const list: Args[] = [];
      for (const [R, x1, y1] of points)
        for (const t of form ? span(-6, 6) : [0]) {
          const g: Args = [form, R, x1, y1, t];
          if (!bad(...g) && want(solve(...g).answer)) list.push(g);
        }
      return pick(list, `${KEY}:${tag}`, 40);
    };
    // 꼴을 번갈아 · y절편은 정수와 분수를 번갈아
    const lanes = [
      lane(0, isInt, "y-int"),
      lane(1, () => true, "pass"),
      lane(0, (v) => !isInt(v), "y-frac"),
      lane(1, () => true, "pass-b"),
    ];
    const out: Args[] = [];
    for (let i = 0; lanes.some((l) => i < l.length); i++)
      for (const l of lanes) if (i < l.length) out.push(l[i]!);
    // 첫 검토가 같은 원 · 같은 접점으로 뺀 넷을 채울 넓은 모음(r² 51 ~ 75, 좌표 ±8) — 뒤에 붙여 앞의 차례를 바꾸지 않는다
    const wide: [number, number, number][] = [];
    for (const R of span(51, 75)) {
      if (usedBefore(0, 0, R)) continue;
      for (const x1 of span(-8, 8))
        for (const y1 of span(-8, 8))
          if (x1 && y1 && x1 * x1 + y1 * y1 === R) wide.push([R, x1, y1]);
    }
    const more = (form: number, tag: string) => {
      const list: Args[] = [];
      for (const [R, x1, y1] of wide)
        for (const t of form ? span(-6, 6) : [0]) {
          const g: Args = [form, R, x1, y1, t];
          if (!bad(...g)) list.push(g);
        }
      return pick(list, `${KEY}:${tag}`, 40);
    };
    const extra = [more(0, "wide-y"), more(1, "wide-pass")];
    for (let i = 0; extra.some((l) => i < l.length); i++)
      for (const l of extra) if (i < l.length) out.push(l[i]!);
    return out;
  })());

const lhs = (x1: number, y1: number) =>
  poly([
    [x1, "x"],
    [y1, "y"],
  ]);
const sq = (v: number) => (v < 0 ? `(${v})^{2}` : `${v}^{2}`);

export const pointTangent = spec<Args>({
  key: KEY,
  format: "단답형",
  difficulty: "기본",
  title: "원 위의 점에서의 접선",
  ability: "understanding",
  plan: "원 x² + y² = r² 위의 점 (x₁, y₁) 에서의 접선의 방정식 x₁x + y₁y = r² 을 세우고, 묻는 점의 좌표를 넣는다.",
  why: "원 위의 점에서의 접선은 그 점을 지나는 반지름에 수직이다 — 반지름의 기울기가 y₁/x₁ 이므로 접선은 x₁x + y₁y = r² 이다.",
  concepts: [2, 3],
  pre: [],
  bundle: "원 위의 점",
  prompt: [
    "원 $x^{2}+y^{2}=@$ 위의 점 $@$에서의 접선의 $y$절편을 구하시오.",
    "원 $x^{2}+y^{2}=@$ 위의 점 $@$에서의 접선이 점 $(@, k)$를 지날 때, 상수 $k$의 값을 구하시오.",
  ],
  args: [],
  more: {
    domain:
      "반지름의 제곱 2 ~ 50(앞 차시가 쓴 원점 중심의 원은 뺀다) · 접점은 두 좌표가 모두 0 이 아닌 정수 · 지나는 점의 x좌표 -6 ~ 6(0 과 접점의 x좌표가 아님) · 답은 0 이 아니고 절댓값 30 이하(꼴 1 은 정수)",
    when: "접점의 좌표를 바꿔 넣은 값 · r² 자리에 r 을 쓴 값 · 반지름의 기울기를 접선의 기울기로 쓴 값이 모두 정답과 다르다.",
    branch: FORM.join(" / "),
    load: "원 위의 점에서의 접선의 방정식 · 접선과 반지름의 수직",
    each: all,
    test: (...a) => bad(...a),
    twin: (...a) => a.join("|"),
    same: (...a) => {
      const [, R, x1, y1] = a;
      const [u, v] = [Math.abs(x1), Math.abs(y1)].sort((p, q) => p - q);
      // 배수는 같은 물음끼리만 같은 문항(첫 검토 1-4 · 2-3 — 19 와 20 은 묻는 것이 달라 남긴다)
      return [
        `h2f16:onpt:${R}|${u}|${v}`,
        pointScaled(`${KEY}:${a[0]}`, x1, y1, R),
      ];
    },
    count: 8,
    // 묶음의 바탕(접점의 좌표를 제자리에 넣음)을 빼면 바꿔 넣은 값
    drop: (...a) => `$${ft(solve(...a).slips.swap)}$`,
  },
  make(...g) {
    if (bad(...g)) throw Error("성립하지 않는 조건");
    const [form, R, x1, y1, t] = g;
    const s = solve(...g);
    const line = `${lhs(x1, y1)}=${R}`;
    const x = form ? t : 0;
    const head = [
      `점 $${pt(x1, y1)}$은 $${sq(x1)}+${sq(y1)}=${R}$이므로 원 $x^{2}+y^{2}=${R}$ 위의 점이다. 원의 반지름의 길이는 $r=${rootText(R)}$이다.`,
      `원 $x^{2}+y^{2}=r^{2}$ 위의 점 $(x_{1}, y_{1})$에서의 접선은 그 점을 지나는 반지름에 수직이고, 그 방정식은 $x_{1}x+y_{1}y=r^{2}$이다.`,
      `따라서 점 $${pt(x1, y1)}$에서의 접선의 방정식은 $${line}$이다.`,
    ];
    const ax = x1 * x;
    const rest = R - ax;
    // y₁ = 1 이면 «곧 k=13이므로 k=13» 처럼 겹치므로 바로 맺는다(첫 검토 2-7)
    const kLine = form
      ? `이 접선이 점 $(${t}, k)$를 지나므로 $x=${t}$, $y=k$를 넣으면 $${poly([
          [ax, ""],
          [y1, "k"],
        ])}=${R}$${
          y1 === 1
            ? `에서 $k=${ft(s.answer)}$이다.`
            : `, 곧 $${poly([[y1, "k"]])}=${rest}$이므로 $k=${ft(s.answer)}$이다.`
        }`
      : y1 === 1
        ? `$y$절편은 $x=0$일 때의 $y$의 값이므로 $y=${ft(s.answer)}$이다.`
        : `$y$절편은 $x=0$일 때의 $y$의 값이므로 $${poly([[y1, "y"]])}=${R}$, 곧 $y=${ft(s.answer)}$이다.`;
    return scrub({
      branch: FORM[form]!,
      form,
      slots: form
        ? [String(R), pt(x1, y1), String(t)]
        : [String(R), pt(x1, y1)],
      answer: `$${ft(s.answer)}$`,
      steps: [...head, kLine, `따라서 구하는 값은 $${ft(s.answer)}$이다.`],
    });
  },
  check([R0, P0, t0], form) {
    const R = Number(String(R0).trim());
    const m = /^\((-?\d+), (-?\d+)\)$/.exec(String(P0).trim());
    need(!!m, "점을 읽을 수 없습니다.");
    const [x1, y1] = [Number(m![1]), Number(m![2])];
    need(x1 * x1 + y1 * y1 === R, "점이 원 위에 있지 않습니다.");
    const t = form ? Number(String(t0).trim()) : 0;
    const v = (R - x1 * t) / y1;
    const value = isInt(v) ? num(Math.round(v)) : num(R - x1 * t, y1);
    // 사실: 접선의 좌변 x₁x + y₁y
    return res(value, [E(`(${x1})x+(${y1})y`)]);
  },
});
