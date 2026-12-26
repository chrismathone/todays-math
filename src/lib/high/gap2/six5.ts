/**
 * 공통수학1 모자란 여섯 단원 보강 ⑤ 이차방정식과 이차함수의 관계 HC10211 (2026-12-26).
 * 보고서 `docs/planning/tracks/reports/high-common1-six-20261226.md` 5절.
 *
 *   H1-121 — 그래프 밖의 점 P 에서 이차함수의 그래프에 그은 두 접선의 접점 A, B.
 *            접선의 기울기 m 을 «판별식 = 0» 의 이차방정식으로 구하고, 접점의 x좌표가 중근 (m − b)/(2a) 임을 쓴다.
 *            AB 의 중점 M 의 x좌표가 P 의 x좌표와 같아 PM 이 세로 선분이 되는 것을 알아보는 것이 핵심 판단이다.
 *            tag pm: 선분 PM 의 길이 · area: 삼각형 PAB 의 넓이(세로 선분 PM 으로 두 삼각형으로 나눈다 — 좌표의 차만 쓴다)
 *
 * 🔴 «같은 문항»: 평행이동 · 뒤집기는 같다 — 값은 |a| 와 두 접점의 x좌표의 차 d 만으로 정해진다(PM = |a|d²/2).
 *    열쇠는 tag · |a| · d 다.
 */
import type { Candidate } from "../../engine/gapCatalog";
import type { Rng } from "../../elementary/types";
import { type GapBody, gapEntry } from "../gap/shared";
import { ga, gwa } from "../josa";
import { $, pickOne, randInt } from "../pick";
import { polyTex } from "../poly";
import type { HighTypeEntry } from "../types";
import {
  attach,
  iv,
  pickFour,
  pickReal,
  rankOf,
  seededCatalog,
  type Valued,
} from "./sixKit";

/** 큰 값 − 작은 값 — 한쪽이 0 이면 식 없이 값만(0 을 더하거나 빼는 식을 쓰지 않는다) */
function dTex(hi: number, lo: number): string {
  if (lo === 0 || hi === 0) return String(hi - lo);
  return `${hi}-${lo < 0 ? `(${lo})` : lo}=${hi - lo}`;
}

type M121 = {
  a: number;
  b: number;
  c: number;
  t1: number;
  d: number;
  ask: "pm" | "area";
};

export function tangentPairFrom(Mx: M121): Candidate<GapBody> | null {
  const { a, b, c, t1, d, ask } = Mx;
  if (a === 0 || d <= 0 || d % 2 !== 0) return null;
  const t2 = t1 + d;
  const p = (t1 + t2) / 2;
  const f = (x: number) => a * x * x + b * x + c;
  const q = a * t1 * t2 + c + b * p;
  const m1 = 2 * a * t1 + b;
  const m2 = 2 * a * t2 + b;
  if (m1 === m2) return null;
  const pm = (Math.abs(a) * d * d) / 2;
  const area = (Math.abs(a) * d * d * d) / 4;
  const My = (f(t1) + f(t2)) / 2;
  if (Math.abs(My - q) !== pm) return null;
  if ([q, f(t1), f(t2), m1, m2].some((v) => Math.abs(v) > 60)) return null;
  const ans = ask === "pm" ? pm : area;
  // 실수 — pm: M 대신 그래프 위 x=p 인 점을 씀(|f(p) − q| = |a|d²/4) · 접점 하나의 y 와의 차
  //        area: 가로 폭을 기울기의 차 |m1 − m2| 로(두 근을 헷갈림) · ½ 빼먹음 · 높이를 접점 A 와 P 의 세로 차로
  const mistakes: Valued[] =
    ask === "pm"
      ? [
          iv(Math.abs(f(p) - q)),
          iv(Math.abs(f(t1) - q)),
          iv(Math.abs(f(t2) - q)),
          iv(pm * 2),
        ]
      : [
          iv((pm * Math.abs(m1 - m2)) / 2),
          iv(pm * d),
          iv((d * Math.abs(f(t1) - q)) / 2),
          iv((d * Math.abs(f(t2) - q)) / 2),
        ];
  if (mistakes.some((x) => x[1] === ans || !Number.isInteger(x[1])))
    return null;
  const key = `${ask}|${Math.abs(a)}|${d}`;
  const fTex = polyTex([c, b, a]);
  const content = `점 $\\mathrm{P}(${p}, ${q})$에서 이차함수 $y=${fTex}$의 그래프에 그은 두 접선의 접점을 각각 $\\mathrm{A}$, $\\mathrm{B}$라 하자. ${
    ask === "pm"
      ? "선분 $\\mathrm{AB}$의 중점을 $\\mathrm{M}$이라 할 때, 선분 $\\mathrm{PM}$의 길이를 구하시오."
      : "삼각형 $\\mathrm{PAB}$의 넓이를 구하시오."
  }`;
  // 기울기 m 의 이차방정식: (b − m)² − 4a(c + mp − q) = 0 → m² − (2b + 4ap)m + (b² − 4ac + 4aq) = 0
  const mB = -(2 * b + 4 * a * p);
  const mC = b * b - 4 * a * c + 4 * a * q;
  const lineConst = (m: number) => q - m * p; // y = mx + (q − mp)
  const xEq = (m: number) => polyTex([c - lineConst(m), b - m, a]);
  const factor = (r: number) =>
    r === 0 ? "m" : r > 0 ? `(m-${r})` : `(m+${-r})`;
  const lo = Math.min(m1, m2);
  const hi = Math.max(m1, m2);
  const tLo = Math.min(t1, t2);
  const tHi = Math.max(t1, t2);
  const lineTex = `m${p === 0 ? "x" : `(x${p > 0 ? `-${p}` : `+${-p}`})`}${q === 0 ? "" : q > 0 ? `+${q}` : `${q}`}`;
  const aTex = a === 1 ? "" : a === -1 ? "-" : String(a);
  const xCoefTex = polyTex([b, -1], "m");
  const constTex = polyTex([c - q, p], "m");
  // 상수항이 수 하나면 괄호 없이(`+2` · `-7`), m 이 들면 괄호
  const constPart =
    constTex === "0"
      ? ""
      : p === 0
        ? constTex.startsWith("-")
          ? constTex
          : `+${constTex}`
        : `+(${constTex})`;
  const constFactor =
    p === 0 && !constTex.startsWith("-") ? constTex : `(${constTex})`;
  const reduced = `${aTex}x^{2}+(${xCoefTex})x${constPart}=0`;
  const solution = [
    `점 $\\mathrm{P}$를 지나고 기울기가 $m$인 직선 $y=${lineTex}$${ga(lineTex)} 그래프에 접하려면 $x$에 대한 이차방정식 $${fTex}=${lineTex}$, 즉 $${reduced}$이 중근을 가져야 한다.`,
    `이 방정식의 판별식이 $0$이므로 $(${xCoefTex})^{2}-4\\times ${a < 0 ? `(${a})` : a}\\times ${constFactor}=0$, 정리하면 $${polyTex([mC, mB, 1], "m")}=0$, $${factor(lo)}${factor(hi)}=0$에서 두 접선의 기울기는 $${lo}$, $${hi}$`,
    `$m=${lo}$일 때 $${xEq(lo)}=0$의 중근은 $x=${lo === m1 ? t1 : t2}$, $m=${hi}$일 때 $${xEq(hi)}=0$의 중근은 $x=${hi === m1 ? t1 : t2}$이므로 두 접점은 $(${tLo}, ${f(tLo)})$, $(${tHi}, ${f(tHi)})$`,
    // 검토 2.3: 중점의 좌표 공식은 공통수학2 다 — 평행선과 선분의 길이의 비로 까닭을 적는다.
    `두 접점과 $\\mathrm{M}$에서 $x$축, $y$축에 수선을 그으면, 평행선 사이의 선분의 길이의 비에서 $\\mathrm{M}$의 $x$좌표와 $y$좌표는 각각 두 접점의 $x$좌표, $y$좌표의 평균이다. 즉 선분 $\\mathrm{AB}$의 중점 $\\mathrm{M}$의 좌표는 $(${p}, ${My})$이고, $x$좌표가 점 $\\mathrm{P}$의 $x$좌표 $${p}$${gwa(String(p))} 같으므로 선분 $\\mathrm{PM}$은 $y$축에 평행하다. 따라서 $\\overline{\\mathrm{PM}}=${dTex(Math.max(My, q), Math.min(My, q))}$`,
    ...(ask === "pm"
      ? []
      : [
          `삼각형 $\\mathrm{PAB}$를 선분 $\\mathrm{PM}$으로 나누면 두 삼각형의 높이는 각각 $${dTex(p, tLo)}$, $${dTex(tHi, p)}$이므로 넓이는 $\\dfrac{1}{2}\\times ${pm}\\times (${p - tLo}+${tHi - p})=${area}$`,
        ]),
  ];
  const fill = [ans + 1, ans - 1, ans + 2, ans - 2, ans + 3, ans * 2 + 1].map(
    iv,
  );
  const distractors = pickFour(ans, mistakes, fill, rankOf(key), 1);
  if (!distractors) return null;
  // 검토 2.1 · 2.2: 핵심 실수(그래프 위의 x=p 인 점을 M 으로)를 넓이에도, «M 의 y좌표를 그대로»를 길이에도 둔다.
  const extra = ask === "pm" ? Math.abs(My) : (d * Math.abs(f(p) - q)) / 2;
  const shown: Valued[] =
    ask === "pm"
      ? [
          mistakes[0]!,
          ...(Number.isInteger(extra) ? [iv(extra)] : []),
          ...mistakes.slice(1),
        ]
      : // 핵심 실수 · ½ 빼먹음을 앞에(검토 2.2 — 78 은 24 · 96)
        [iv(extra), mistakes[1]!, mistakes[0]!, ...mistakes.slice(2)];
  const redo = (bb: number) => pickReal(ans, shown, fill, bb, 1);
  return attach(
    {
      key,
      tag: ask,
      body: {
        content,
        answer: $(String(ans)),
        distractors,
        solution: solution.join("\n"),
        difficulty: ask === "pm" ? "심화하" : "심화중",
        facts: { a, b, c, t1, d, form: ask === "pm" ? 0 : 1 },
      },
    },
    redo,
  );
}

function h121(rng: Rng): Candidate<GapBody> | null {
  return tangentPairFrom({
    a: pickOne(rng, [1, 1, 2, 3, -1, -2]),
    b: randInt(rng, -4, 4),
    c: randInt(rng, -5, 5),
    t1: randInt(rng, -4, 1),
    d: pickOne(rng, [2, 4, 6]),
    ask: rng() < 0.5 ? "pm" : "area",
  });
}

/** 독립 검토 2.1 이 바꾼 문항 — 열쇠는 목록의 차례, 주석은 검토의 번호 */
const H121_FIX = {
  // 검토 73: P 가 원점이라 M 의 y좌표가 곧 답이었다
  5: () => tangentPairFrom({ a: 2, b: -1, c: 3, t1: -1, d: 2, ask: "pm" }),
  // 검토 78 · 80: 두 접점의 x좌표의 차가 2 라 PM 의 길이와 넓이가 같았다
  10: () => tangentPairFrom({ a: 3, b: -3, c: -2, t1: -3, d: 4, ask: "area" }),
  7: () => tangentPairFrom({ a: -2, b: 4, c: 1, t1: -1, d: 6, ask: "area" }),
};
export const H121_CATALOG = seededCatalog(
  h121,
  1211226,
  { pm: 6, area: 6 },
  20000,
  H121_FIX,
);

export const GAP2_SIX_5: HighTypeEntry[] = [
  gapEntry(
    "공통수학1",
    "이차방정식과 이차함수의 관계",
    "H1-121",
    "그래프 밖의 점에서 그은 두 접선의 접점과 중점으로 구하는 길이와 넓이",
    H121_CATALOG.pick,
  ),
];
