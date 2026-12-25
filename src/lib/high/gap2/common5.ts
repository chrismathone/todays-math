/**
 * 고등 보강 4차 — 공통수학1 «포물선과 직선이 만드는 삼각형의 넓이» (2026-12-25, 원장님 «정확하고 꼼꼼하게»).
 * 은행에는 밑변이 x축 위에 있는 쉬운 꼴 네 문항뿐이었다. 기울어진 직선과 만나는 꼴 · 넓이에서 계수를 거꾸로 구하는 꼴을 낸다.
 *
 *   H1-113 (이차방정식과 이차함수의 관계) — 가: 현의 길이와 △OAB 의 넓이에서 두 상수를 구한다(학교 시험의 짜임)
 *                                           나: △OAB 의 넓이에서 직선의 기울기를 구한다
 *   H1-114 (이차함수의 최대·최소(2))      — 다: 두 교점 사이를 움직이는 P 에 대하여 △PAB 의 최댓값
 *                                           라: 그 최댓값에서 상수를 거꾸로 구한다
 *
 * 🔴 풀이는 공통수학1 까지의 도구로 쓴다 — «두 점 사이의 거리» · «점과 직선 사이의 거리» 공식(공통수학2)을 쓰지 않는다.
 *    넓이는 y축 위의 점 C 에서 두 삼각형으로 나누거나(가 · 나) 세로 선분 PQ 를 밑변으로 잡는다(다 · 라).
 *    현의 길이는 피타고라스 정리, 교점의 x좌표의 차는 근과 계수의 관계로 구한다.
 * 🔴 수는 교점 α, β · 기울기 m · y절편 k · 이차항의 계수 a 로 먼저 잡고 b, c 를 거꾸로 세운다 —
 *    교점이 늘 정수이고, 두 교점이 y축의 양쪽인 문항과 같은 쪽인 문항을 꼴마다 따로 채운다.
 * 🔴 «같은 문항»: 가 · 나는 O 를 고정한 채 x · y 를 늘이고 뒤집은 것을 같게 보고(교점의 자리를 β−α 로 나눈 것 · mL/k · aL²/k),
 *    다 · 라는 옮긴 것까지 같게 본다(|m| / (|a|L) — 최댓값의 짜임은 이 값만으로 정해진다).
 */
import { type Candidate, catalogPicker } from "../../engine/gapCatalog";
import { DIR, Plane } from "../gap/algebraCalculusB";
import { type GapBody, gapEntry } from "../gap/shared";
import {
  q,
  qAdd,
  qDiv,
  qMul,
  qNeg,
  qSub,
  qTex,
  qValue,
  type Q,
} from "../numbers";
import { $ } from "../pick";
import { factorTex, polyTex } from "../poly";
import { ga, ro } from "../josa";
import type { HighTypeEntry } from "../types";

type Valued = readonly [string, number];
const qv = (x: Q): Valued => [qTex(x), qValue(x)] as const;
const plus = (k: number) => (k < 0 ? `${k}` : `+${k}`);
const paren = (t: string) => (t.startsWith("-") ? `\\left(${t}\\right)` : t);
const abs = (x: Q) => (x.n < 0 ? qNeg(x) : x);

/** 값이 서로 다른 오답 넷 — 앞에 둔 것(풀이에서 나오는 실수)부터 쓴다. `lo` 아래 값은 쓰지 않는다. */
function firstFour(
  ans: number,
  cands: readonly Valued[],
  lo = -Infinity,
): string[] | null {
  const seen = [ans];
  const out: string[] = [];
  for (const [t, v] of cands) {
    if (!Number.isFinite(v) || v < lo - 1e-9) continue;
    if (seen.some((s) => Math.abs(s - v) < 1e-9)) continue;
    seen.push(v);
    out.push($(t));
    if (out.length === 4) return out;
  }
  return null;
}

/** `\sqrt{n}` — 제곱인수는 밖으로. */
function rootTex(n: number): string {
  let [out, inside] = [1, n];
  for (let f = 2; f * f <= inside; f += 1)
    while (inside % (f * f) === 0) {
      inside /= f * f;
      out *= f;
    }
  if (inside === 1) return `${out}`;
  return `${out === 1 ? "" : out}\\sqrt{${inside}}`;
}

/** 교점 α < β, 기울기 m, 직선의 y절편 k, 이차항의 계수 a — 포물선 y = ax² + bx + c 는 여기서 정해진다. */
export type Cfg = { a: number; al: number; be: number; m: number; k: number };
const bOf = (C: Cfg) => C.m - C.a * (C.al + C.be);
const cOf = (C: Cfg) => C.k + C.a * C.al * C.be;
const fOf = (C: Cfg) => (x: number) => C.a * x * x + bOf(C) * x + cOf(C);
const lineOf = (C: Cfg) => (x: number) => C.m * x + C.k;

/** 지면에 쓰는 계수와 교점의 y좌표가 너무 크지 않은가 — 고정 목록의 수도 이 범위 안이다. */
function tidyCfg(C: Cfg): boolean {
  if (C.k === 0 || C.al === 0 || C.be === 0 || C.be <= C.al) return false;
  if (Math.abs(bOf(C)) > 14 || Math.abs(cOf(C)) > 30) return false;
  return [C.al, C.be].every((x) => Math.abs(lineOf(C)(x)) <= 30);
}

/** 가 · 나 — O 를 고정하고 x · y 를 늘이고 뒤집은 것을 같게 본다. */
export function keyWithO(C: Cfg): string {
  const L = C.be - C.al;
  const t = (al: number, be: number, m: number) =>
    [q(al, L), q(be, L), q(m * L, C.k), q(C.a * L * L, C.k)]
      .map(qTex)
      .join(",");
  // y 뒤집기는 (m/k, a/k) 를 그대로 두고, x 뒤집기는 교점을 (−β, −α) 로, m 을 −m 으로
  const [u, w] = [t(C.al, C.be, C.m), t(-C.be, -C.al, -C.m)];
  return `O|${u < w ? u : w}`;
}
/**
 * 가 · 나 의 둘째 열쇠 — 물은 것(c+k · ck · m 의 곱 · m) · 이차항의 계수의 크기 · 두 교점의 x좌표의 차
 * (1차 재검토 fix-mid1c: 84 · 85 가 교점의 x좌표까지 같았다). 첫째 열쇠 `keyWithO` 와 함께 겹치지 않는다.
 */
export const keyOabShape = (C: Cfg, tag: string) =>
  `O|${tag.slice(0, -1)}|${Math.abs(C.a)}|${C.be - C.al}`;
/**
 * 다 · 라 — 푸는 셈은 이차항의 계수의 크기와 두 교점의 x좌표의 차로 정해진다. 물은 것이 달라도 이 둘이 같으면
 * 같은 문항이다(1차 재검토 fix-mid1c — 최댓값을 주고 상수를 묻는 문항의 «준 최댓값»이 다른 문항의 답이었다).
 */
export const keyFree = (C: Cfg) => `P|${Math.abs(C.a)}|${C.be - C.al}`;

// ───────────────────────────── 그림 ─────────────────────────────

/**
 * 좌표평면 · 포물선 · 직선 · 삼각형. 좌표 글자는 적지 않는다(답이 될 수 있다) — 점 이름과 O 만.
 * `apex` 가 있으면 삼각형의 셋째 꼭짓점을 포물선 위의 그 x좌표에 찍고 이름을 P 로 단다(최대가 되는 자리는 피한다).
 */
/** 그림이 서지 않는 까닭 — 글은 읽는 사람을 위한 것이고 값은 늘 `null`. */
const dbg = (why: string): null => (why ? null : null);
function figure(C: Cfg, apex: number | null): Record<string, unknown> | null {
  const f = fOf(C);
  const g = lineOf(C);
  const L = C.be - C.al;
  const pad = Math.max(0.9, 0.3 * L);
  let [x0, x1] = [C.al - pad, C.be + pad];
  if (apex === null) [x0, x1] = [Math.min(x0, -0.8), Math.max(x1, 0.8)];
  // 곡선은 직선 쪽 창을 너무 넘지 않게 자른다
  const ys = [0, f(C.al), f(C.be), f((C.al + C.be) / 2)];
  let yl = Math.min(...ys);
  let yh = Math.max(...ys);
  const span = yh - yl || 1;
  yl -= 0.18 * span;
  yh += 0.18 * span;
  const inside = (x: number) =>
    f(x) >= yl && f(x) <= yh && g(x) >= yl && g(x) <= yh;
  const clip = (from: number, to: number) => {
    let x = from;
    const step = (to - from) / 200;
    while (Math.abs(x - to) > 1e-9 && !inside(x)) x += step;
    return x;
  };
  const cx0 = clip(x0, C.al);
  const cx1 = clip(x1, C.be);
  // 축과 O 가 늘 창 안에 있게
  [x0, x1] = [Math.min(cx0, -0.6), Math.max(cx1, 0.6)];
  yl = Math.min(yl, -0.06 * span);
  yh = Math.max(yh, 0.06 * span);
  const ux = 220 / (x1 - x0);
  const uy = 190 / (yh - yl);
  if (uy / ux < 0.08 || uy / ux > 3) return dbg(`ratio ${uy / ux}`);
  const pl = new Plane();
  const P = pl.panel("", 20 - x0 * ux, 20 + yh * uy, ux, uy);
  const thin = { arrows: "end", stroke_width: 1 };
  const [ax0, ax1] = [x0 - 14 / ux, x1 + 18 / ux];
  const [ay0, ay1] = [yl - 14 / uy, yh + 20 / uy];
  P.segment("axisx", [ax0, 0], [ax1, 0], thin);
  P.segment("axisy", [0, ay0], [0, ay1], thin);
  P.curve("f", f, cx0, cx1, 48);
  P.segment("g", [cx0, g(cx0)], [cx1, g(cx1)], { stroke_width: 1.5 });
  const A: [number, number] = [C.al, f(C.al)];
  const B: [number, number] = [C.be, f(C.be)];
  const third: [number, number] = apex === null ? [0, 0] : [apex, f(apex)];
  // 지면 위에서 셋째 꼭짓점의 각이 너무 작으면(실처럼 얇은 삼각형) 이 수를 버린다
  {
    const v1 = [(A[0] - third[0]) * ux, (A[1] - third[1]) * uy];
    const v2 = [(B[0] - third[0]) * ux, (B[1] - third[1]) * uy];
    const cross = Math.abs(v1[0]! * v2[1]! - v1[1]! * v2[0]!);
    const sin =
      cross / (Math.hypot(v1[0]!, v1[1]!) * Math.hypot(v2[0]!, v2[1]!));
    // 셋째 꼭짓점에서 변 AB 까지의 높이(지면의 px)
    const height = cross / Math.hypot(v1[0]! - v2[0]!, v1[1]! - v2[1]!);
    if (!(sin >= 0.26) || !(height >= 18)) return dbg(`thin ${sin} ${height}`);
  }
  P.segment("ta", third, A, { stroke_width: 1.3 });
  P.segment("tb", third, B, { stroke_width: 1.3 });
  P.dot("A", A);
  P.dot("B", B);
  if (apex !== null) P.dot("P", third);
  const { N, S, E, W, NE, NW, SE, SW } = DIR;
  if (!P.place("namex", [ax1, 0], "$x$", [12, 12], [E], 3)) return null;
  if (!P.place("namey", [0, ay1], "$y$", [12, 14], [W, E], 4)) return null;
  const up = C.a < 0;
  // 뒤에 붙인 자리는 앞의 자리가 모두 막혔을 때만 쓴다(앞 판의 그림은 그대로다).
  const outA = up ? [NW, W, N, SW, S, SE] : [NW, W, SW, N, S, NE];
  const outB = up ? [NE, E, N, SE, S, SW] : [NE, E, SE, N, S, NW];
  // 붙은 자리가 막히면 조금 떨어뜨려 본다(앞 판의 그림은 첫 간격에서 섰다).
  // 그래도 막히면 열여섯 방향을 다 대 본다.
  const around = Array.from({ length: 16 }, (_, i) => {
    const t = (i * Math.PI) / 8;
    return [
      Math.round(Math.cos(t) * 100) / 100,
      Math.round(Math.sin(t) * 100) / 100,
    ] as [number, number];
  });
  const placeOut = (
    n: string,
    at: [number, number],
    dirs: readonly (readonly [number, number])[],
  ) =>
    [3, 7, 11].some((gap) => P.place(n, at, n.slice(1), [14, 14], dirs, gap)) ||
    [5, 9, 13].some((gap) => P.place(n, at, n.slice(1), [14, 14], around, gap));
  if (!placeOut("lA", A, outA)) return dbg("lA");
  if (!placeOut("lB", B, outB)) return dbg("lB");
  const below = C.a > 0 ? [S, SE, SW, E, W] : [N, NE, NW, E, W];
  if (apex !== null && !P.place("lP", third, "P", [14, 14], below, 3))
    return dbg("lP");
  if (!P.place("O", [0, 0], "O", [12, 12], [SW, SE, NW, NE, S, W], 2))
    return dbg("O");
  return pl.spec();
}

// ───────────────────────────── 글 조각 ─────────────────────────────

/** 이차식 `ax^{2}+bx` 뒤에 글자 상수를 붙인다 — `x^{2}-2x+c`. */
const withLetter = (coefs: number[], letter: string) => {
  const body = polyTex(coefs);
  return body === "0" ? letter : `${body}+${letter}`;
};
/** α+β 또는 αβ 의 식 — `(분자)/a`. a = 1 이면 분자 그대로, −1 이면 분자의 부호를 바꿔 쓴다. */
function overA(a: number, num: string, negNum: string): string {
  if (a === 1) return num;
  if (a === -1) return negNum;
  return a > 0 ? `\\dfrac{${num}}{${a}}` : `\\dfrac{${negNum}}{${-a}}`;
}
/** `t-h` 꼴(분수면 `\left( \right)`) */
const shiftTex = (h: Q) => {
  if (h.d === 1) return `(${factorTex(h.n, "t")})`;
  return `\\left(t${h.n < 0 ? "+" : "-"}${qTex(abs(h))}\\right)`;
};
const coefTex = (c: number) => (c === 1 ? "" : c === -1 ? "-" : String(c));

// ───────────────────────────── H1-113 가 · 나 ─────────────────────────────

const OAB_TAGS = [
  "gsumO",
  "gsumS",
  "gprodO",
  "gprodS",
  "nprodO",
  "nprodS",
  "nposO",
  "nposS",
] as const;

/**
 * △OAB 를 y축 위의 점 C 에서 나누는 줄 — 두 교점이 양쪽이면 합, 같은 쪽이면 차.
 * 어느 쪽인지는 αβ 의 부호로 가린다(1차 재검토 fix-mid1c — 그림을 빼고 까닭을 해설에).
 */
function splitLine(albe: number, oc: string): string {
  const opposite = albe < 0;
  return `직선이 $y$축과 만나는 점을 $C$라 하면 $\\alpha\\beta=${albe}${opposite ? "<" : ">"}0$이므로 두 점 $A$, $B$는 $y$축의 ${opposite ? "양쪽에 있고 $\\triangle OAB$는 두 삼각형 $OCA$, $OCB$의 넓이의 합" : "같은 쪽에 있고 $\\triangle OAB$는 두 삼각형 $OCA$, $OCB$의 넓이의 차"}이다. 따라서 $\\triangle OAB=\\dfrac{1}{2}\\times ${oc}\\times(\\beta-\\alpha)$`;
}

type OabTag = (typeof OAB_TAGS)[number];

/** 가 · 나 한 문항 — 교점 α, β · 기울기 m · y절편 k · 이차항의 계수 a 에서 세운다. 그림은 없다(fix-mid1c). */
function oabFrom(tag: OabTag, C: Cfg): Candidate<GapBody> | null {
  if (!tidyCfg(C)) return null;
  const { a, al, be, m, k } = C;
  const L = be - al;
  const b = bOf(C);
  const c = cOf(C);
  const opposite = al * be < 0;
  if (opposite !== tag.endsWith("O")) return null;
  const S = q(Math.abs(k) * L, 2);
  const ab = a * al * be; // c − k
  const f = fOf(C);
  const yA = f(al);
  const yB = f(be);
  const meet = `이때 두 교점은 $(${al}, ${yA})$, $(${be}, ${yB})$${ro(String(yB))} 서로 다르고 $y$축의 ${opposite ? "양쪽" : "같은 쪽"}에 있다.`;
  const sumTex = `${al + be}`;
  let content: string;
  let ans: Q;
  let cands: Valued[];
  let solution: string[];
  let difficulty: GapBody["difficulty"];
  if (tag.startsWith("g")) {
    // 가 — c, k 를 구한다. c − k = aαβ 는 k 와 무관하므로 k 의 실수는 그대로 답을 바꾼다.
    const sum = tag.startsWith("gsum");
    const value = (kk: Q, cc: Q) => (sum ? qAdd(cc, kk) : qMul(cc, kk));
    const K = q(k);
    ans = value(K, q(c));
    const mist = (kk: Q, d = ab) => value(kk, qAdd(kk, q(d)));
    const half = mist(qMul(K, q(1, 2))); // ½ 을 빠뜨린 값
    const flip = mist(qNeg(K)); // k 의 부호 조건을 안 본 값
    const signD = mist(K, -ab); // αβ 의 부호를 거꾸로 쓴 값
    for (const w of [half, flip, signD])
      if (qValue(w) === qValue(ans)) return null;
    cands = [
      qv(half),
      qv(flip),
      qv(signD),
      qv(mist(qMul(K, q(2)))),
      qv(qNeg(ans)),
      qv(qAdd(ans, q(1))),
    ];
    const m2 = m * m;
    const abTex = rootTex(L * L * (1 + m2)); // L√(1+m²)
    const oc = k > 0 ? "k" : "(-k)";
    const ask = sum ? "c+k" : "ck";
    content = [
      `이차함수 $y=${withLetter([0, b, a], "c")}$의 그래프와 직선 $y=${withLetter([0, m], "k")}$${ga("k")} 서로 다른 두 점 $A$, $B$에서 만난다. $\\overline{AB}=${abTex}$이고 삼각형 $OAB$의 넓이가 $${qTex(S)}$일 때, 두 상수 $c$, $k$에 대하여 $${ask}$의 값을 구하시오. (단, $k${k > 0 ? ">" : "<"}0$이고, $O$는 원점이다.)`,
    ].join("\n");
    const eq = `${polyTex([0, b - m, a])}+c-k`;
    const pyth = `\\sqrt{(\\beta-\\alpha)^{2}+${m2 === 1 ? "" : m2}(\\beta-\\alpha)^{2}}=\\sqrt{${1 + m2}}(\\beta-\\alpha)`;
    solution = [
      `두 점 $A$, $B$의 $x$좌표를 $\\alpha$, $\\beta$ $(\\alpha<\\beta)$라 하면 $\\alpha$, $\\beta$는 이차방정식 $${eq}=0$의 두 근이므로 $\\alpha+\\beta=${sumTex}$, $\\alpha\\beta=${overA(a, "c-k", "k-c")}$`,
      `두 점 $A$, $B$의 $x$좌표의 차는 $\\beta-\\alpha$, $y$좌표의 차는 $${Math.abs(m) === 1 ? "\\beta-\\alpha" : `${Math.abs(m)}(\\beta-\\alpha)`}$이므로 피타고라스 정리에서 $\\overline{AB}=${pyth}$, 즉 $\\beta-\\alpha=${L}$`,
      `직선이 $y$축과 만나는 점을 $C(0, k)$라 하면 $\\overline{OC}=${k > 0 ? "k" : "-k"}$이다. 두 점 $A$, $B$가 $y$축의 양쪽에 있으면 두 삼각형 $OCA$, $OCB$의 넓이의 합, 같은 쪽에 있으면 차가 $\\triangle OAB$이고, 어느 경우든 $\\triangle OAB=\\dfrac{1}{2}\\times\\overline{OC}\\times(\\beta-\\alpha)$`,
      `$\\dfrac{1}{2}\\times ${oc}\\times ${L}=${qTex(S)}$이므로 $k=${k}$`,
      `$(\\beta-\\alpha)^{2}=(\\alpha+\\beta)^{2}-4\\alpha\\beta$에서 $${L * L}=${(al + be) ** 2}-4\\alpha\\beta$, $\\alpha\\beta=${al * be}$이므로 $${overA(a, `c-${paren(String(k))}`, `${k}-c`)}=${al * be}$, $c=${c}$`,
      meet,
      `따라서 $${ask}=${sum ? `${c}+${paren(String(k))}` : `${c}\\times ${paren(String(k))}`}=${qTex(ans)}$`,
    ];
    difficulty = "심화상";
  } else {
    // 나 — 기울기 m 을 구한다. αβ = (c−k)/a 는 m 과 무관하다 → 두 교점의 자리(양쪽/같은 쪽)는 m 과 무관하다.
    if (al + be === 0) return null; // 기울기가 하나뿐이다
    const mA = Math.min(m, 2 * b - m);
    const mB = Math.max(m, 2 * b - m);
    const s = al + be;
    // ½ 을 빠뜨리면 β−α 가 절반 → (α+β)² = L²/4 + 4αβ
    const halfSq = qAdd(q(L * L, 4), q(4 * al * be));
    // 같은 쪽인데 두 넓이를 더하면 ½|k||α+β| = S → |α+β| = L
    const sumSq = q(L * L);
    const prodOf = (sq: Q) => qSub(q(b * b), qMul(q(a * a), sq)); // m = b ± a·s 의 곱
    const pos = tag.startsWith("npos");
    if (pos && !(mA <= 0 && mB > 0)) return null;
    if (pos && mA === 0) return null;
    ans = pos ? q(mB) : q(mA * mB);
    const wrongProd = [
      qValue(halfSq) > 0 ? prodOf(halfSq) : null,
      opposite ? null : prodOf(sumSq),
    ];
    const wrongPos = [
      opposite ? null : q(b + Math.abs(a) * L),
      opposite ? null : q(b - Math.abs(a) * L),
    ];
    if (!pos) {
      for (const w of [q(mA), q(mB), ...wrongProd])
        if (w && qValue(w) === qValue(ans)) return null;
      cands = [
        ...wrongProd.filter((w): w is Q => !!w).map(qv),
        qv(q(mA)),
        qv(q(mB)),
        qv(q(mA + mB)),
        qv(qNeg(ans)),
        qv(qAdd(ans, q(4))),
      ];
    } else {
      for (const w of wrongPos) if (w && qValue(w) === qValue(ans)) return null;
      cands = [
        ...wrongPos.filter((w): w is Q => !!w && qValue(w) > 0).map(qv),
        qv(q(-mA)),
        qv(q(mB + 1)),
        qv(q(mA * mB < 0 ? -mA * mB : mA * mB)),
        qv(q(mB + 2)),
        qv(q(Math.max(1, mB - 1))),
      ];
    }
    const sTex = overA(
      a,
      b === 0 ? "m" : `m${plus(-b)}`,
      b === 0 ? "-m" : b > 0 ? `${b}-m` : `-m${plus(b)}`,
    );
    const midTerm = b === 0 ? "-mx" : b > 0 ? `+(${b}-m)x` : `-(m+${-b})x`;
    const eq = `${coefTex(a)}x^{2}${midTerm}${plus(c - k)}`;
    const oc = String(Math.abs(k));
    content = `이차함수 $y=${polyTex([c, b, a])}$의 그래프와 직선 $y=mx${plus(k)}$${ga(String(k))} 서로 다른 두 점 $A$, $B$에서 만나고, 삼각형 $OAB$의 넓이가 $${qTex(S)}$이다. ${pos ? "상수 $m$의 값을 구하시오. (단, $m>0$이고, $O$는 원점이다.)" : "모든 실수 $m$의 값의 곱을 구하시오. (단, $O$는 원점이다.)"}`;
    solution = [
      `두 점 $A$, $B$의 $x$좌표를 $\\alpha$, $\\beta$ $(\\alpha<\\beta)$라 하면 $\\alpha$, $\\beta$는 이차방정식 $${eq}=0$의 두 근이므로 $\\alpha+\\beta=${sTex}$, $\\alpha\\beta=${al * be}$`,
      splitLine(al * be, oc),
      `$\\dfrac{1}{2}\\times ${oc}\\times(\\beta-\\alpha)=${qTex(S)}$에서 $\\beta-\\alpha=${L}$`,
      `$(\\beta-\\alpha)^{2}=(\\alpha+\\beta)^{2}-4\\alpha\\beta$에서 $${L * L}=(\\alpha+\\beta)^{2}${plus(-4 * al * be)}$, $(\\alpha+\\beta)^{2}=${s * s}$`,
      `$${sTex}=${Math.abs(s)}$ 또는 $${sTex}=${-Math.abs(s)}$이므로 $m=${mA}$ 또는 $m=${mB}$이고, 두 경우 모두 $\\beta-\\alpha=${L}>0$이라 서로 다른 두 점에서 만난다.`,
      pos
        ? `$m>0$이므로 $m=${mB}$`
        : `따라서 모든 $m$의 값의 곱은 $${mA}\\times ${paren(String(mB))}=${qTex(ans)}$`,
    ];
    difficulty = "심화중";
  }
  const distractors = firstFour(qValue(ans), cands);
  if (!distractors) return null;
  return {
    key: `${keyWithO(C)}#${keyOabShape(C, tag)}`,
    tag,
    body: {
      content,
      answer: $(qTex(ans)),
      distractors,
      solution: solution.join("\n"),
      difficulty,
      facts: { a, al, be, m, k, form: OAB_TAGS.indexOf(tag) },
    },
  };
}

/** 고정 목록을 세운다 — 한 줄이라도 서지 않거나 열쇠가 겹치면 던진다. */
function fixedCatalog<T extends string>(
  rows: readonly (readonly [T, Cfg])[],
  from: (tag: T, C: Cfg) => Candidate<GapBody> | null,
  keysOf: (tag: T, C: Cfg) => readonly string[],
) {
  return catalogPicker(() => {
    const seen = new Set<string>();
    const items = rows.map(([tag, C]) => {
      const got = from(tag, C);
      if (!got)
        throw new Error(`목록의 줄이 서지 않는다: ${tag} ${JSON.stringify(C)}`);
      for (const key of keysOf(tag, C)) {
        if (seen.has(key)) throw new Error(`같은 문항: ${key}`);
        seen.add(key);
      }
      return got;
    });
    return { items, short: {} };
  });
}

/**
 * H1-113 열두 문항 — 1차 재검토(fix-mid1c)를 지난 수를 고정한다. 85 · 89 는 검토가 준 새 식
 * (85: y=x²+4x+c 와 y=2x+k · AB=4√5 · 넓이 12 / 89: y=-2x²-4x+c 와 y=-2x+k · AB=5√5 · 넓이 20 —
 *  기울기가 −1 이면 x절편으로 나누는 실수도 답이 같았다).
 * 열쇠: O 를 둔 채 늘이고 뒤집은 모양 · (물은 것, |a|, 교점의 x좌표의 차) 둘 다 겹치지 않는다.
 */
const OAB_ROWS: readonly (readonly [OabTag, Cfg])[] = [
  ["nprodO", { a: -1, al: -3, be: 2, m: -5, k: 6 }], // 81
  ["nprodO", { a: -3, al: -1, be: 5, m: -1, k: -8 }], // 82
  ["gsumS", { a: 1, al: 2, be: 5, m: 4, k: -8 }], // 83
  ["gprodO", { a: 1, al: -1, be: 1, m: 5, k: -8 }], // 84
  ["gsumO", { a: 1, al: -3, be: 1, m: 2, k: -6 }], // 85 새 식
  ["nposS", { a: -1, al: 3, be: 5, m: -3, k: 8 }], // 86
  ["nposO", { a: -2, al: -2, be: 4, m: -1, k: 10 }], // 87
  ["gsumS", { a: 1, al: 2, be: 4, m: 2, k: -4 }], // 88
  ["gsumO", { a: -2, al: -3, be: 2, m: -2, k: 8 }], // 89 새 식
  ["nprodS", { a: -1, al: 1, be: 3, m: 2, k: 4 }], // 90
  ["gprodO", { a: -1, al: -2, be: 2, m: -5, k: 6 }], // 91
  ["gprodS", { a: 1, al: 3, be: 6, m: -4, k: 10 }], // 92
];

export const OAB_CATALOG = fixedCatalog(OAB_ROWS, oabFrom, (tag, C) => [
  keyWithO(C),
  keyOabShape(C, tag),
]);

// ───────────────────────────── H1-114 다 · 라 ─────────────────────────────

const PAB_TAGS = ["max", "point", "rk", "rn"] as const;

type PabTag = (typeof PAB_TAGS)[number];

/** 다 · 라 한 문항. 그림은 둔다 — P 는 최대가 되는 자리가 아닌 곳에 찍는다. */
function pabFrom(tag: PabTag, C: Cfg): Candidate<GapBody> | null {
  if (!tidyCfg(C)) return null;
  const { a, al, be, m, k } = C;
  const L = be - al;
  const b = bOf(C);
  const c = cOf(C);
  const A = Math.abs(a);
  const f = fOf(C);
  const h = q(al + be, 2); // 넓이가 최대인 P 의 x좌표
  const pqMax = q(A * L * L, 4);
  const maxArea = q(A * L * L * L, 8);
  // 포물선의 꼭짓점을 P 로 잡는 실수 — 꼭짓점이 두 교점 사이에 있을 때만 그 넓이를 오답으로 쓴다.
  const tv = q(-b, 2 * a);
  const tvIn = qValue(tv) > al && qValue(tv) < be;
  /** 분수로 — 포물선 · 직선의 값 */
  const fQ = (t: Q) => qAdd(qMul(q(a), qMul(t, t)), qAdd(qMul(q(b), t), q(c)));
  const gQ = (t: Q) => qAdd(qMul(q(m), t), q(k));
  const areaAt = (t: Q) =>
    qMul(q(L, 2), qMul(q(A), qMul(qSub(t, q(al)), qSub(q(be), t))));
  if (qValue(tv) === qValue(h)) return null; // m ≠ 0 이면 생기지 않는다
  // 꼭짓점은 두 교점 사이에 있고 가운데가 아니다 — «꼭짓점에서 넓이가 최대»라는 실수가 넓이 0 으로
  // 스스로 드러나지 않게 한다(1차 재검토 fix-mid1c). 두 교점은 x축 위에 있지 않다(x절편으로 상수가 바로 나온다).
  if (!tvIn) return null;
  if (fOf(C)(al) === 0 || fOf(C)(be) === 0) return null;
  let content: string;
  let ans: Q;
  let cands: Valued[];
  let solution: string[];
  let difficulty: GapBody["difficulty"] = "심화중";
  const P = polyTex([c, b, a]);
  const Lin = polyTex([k, m]);
  const head = `그림과 같이 이차함수 $y=${P}$의 그래프와 직선 $y=${Lin}$${ga(Lin)} 서로 다른 두 점 $A$, $B$에서 만난다. 점 $P$가 두 점 $A$, $B$ 사이에 있는 이차함수 $y=${P}$의 그래프 위를 움직일 때,`;
  const pqPoly = a > 0 ? [k - c, m - b, -a] : [c - k, b - m, a]; // 위쪽 − 아래쪽
  const pqLine = (t: string) =>
    `점 $P$의 $x$좌표를 $t$ $(${al}<t<${be})$, 점 $P$를 지나고 $y$축에 평행한 직선이 직선 $AB$와 만나는 점을 $Q$라 하면 $\\overline{PQ}=${t}$`;
  /** L/2 — 1 이면 숫자를 안 쓴다 */
  const half = L === 2 ? "" : qTex(q(L, 2));
  const areaLine = `$\\triangle PAB=\\triangle PAQ+\\triangle PBQ=\\dfrac{1}{2}\\times\\overline{PQ}\\times(${factorTex(al, "t")})+\\dfrac{1}{2}\\times\\overline{PQ}\\times(${be}-t)=${half}\\overline{PQ}$`;
  if (tag === "max" || tag === "point") {
    const yA = f(al);
    const yB = f(be);
    const top = qAdd(
      qMul(q(-A), qMul(h, h)),
      qAdd(qMul(q(pqPoly[1]!), h), q(pqPoly[0]!)),
    ); // PQ(h)
    if (qValue(top) !== qValue(pqMax)) throw new Error("PQ 의 최댓값 검산");
    const solve = `$${polyTex([c - k, b - m, a])}=0$에서 $x=${al}$ 또는 $x=${be}$이므로 $A(${al}, ${yA})$, $B(${be}, ${yB})$`;
    const vertex = `$\\overline{PQ}=${coefTex(-A)}${h.n === 0 ? "t" : shiftTex(h)}^{2}+${qTex(pqMax)}$이므로 $t=${qTex(h)}$일 때 $\\overline{PQ}$의 최댓값은 $${qTex(pqMax)}$`;
    if (tag === "max") {
      // β−α = 2 이면 선분 PQ 의 최댓값을 넓이로 써도 답이 맞는다 — 그 수는 쓰지 않는다
      if (qValue(pqMax) === qValue(maxArea)) return null;
      ans = maxArea;
      content = `${head} 삼각형 $PAB$의 넓이의 최댓값을 구하시오.`;
      cands = [
        qv(qMul(maxArea, q(2))), // ½ 을 빠뜨린 값
        ...(tvIn ? [qv(areaAt(tv))] : []), // 포물선의 꼭짓점을 P 로 잡은 값
        qv(pqMax), // 선분 PQ 의 최댓값을 넓이로 쓴 값
        qv(q(A * L * L * L, 6)),
        qv(qMul(maxArea, q(1, 2))),
        qv(q(A * L * L, 2)),
      ];
      solution = [
        solve,
        pqLine(polyTex(pqPoly, "t")),
        areaLine,
        vertex,
        `따라서 삼각형 $PAB$의 넓이의 최댓값은 $${half ? `${half}\\times ` : ""}${qTex(pqMax)}${half ? `=${qTex(ans)}` : ""}$`,
      ];
    } else {
      const qy = fQ(h);
      ans = qAdd(h, qy);
      const fv = fQ(tv);
      if (qValue(qAdd(tv, fv)) === qValue(ans)) return null; // 꼭짓점을 P 로 잡아도 맞는 수
      const onLine = gQ(h);
      cands = [
        qv(qAdd(tv, fv)), // 포물선의 꼭짓점
        qv(qAdd(h, onLine)), // 선분 AB 의 중점(직선 위의 점)
        qv(qAdd(h, pqMax)),
        qv(qSub(qy, h)),
        qv(qAdd(ans, q(1))),
        qv(qNeg(ans)),
      ];
      content = `${head} 삼각형 $PAB$의 넓이가 최대가 되는 점 $P$의 좌표를 $(p, q)$라 하자. $p+q$의 값을 구하시오.`;
      solution = [
        solve,
        pqLine(polyTex(pqPoly, "t")),
        areaLine,
        vertex,
        `넓이가 최대인 점은 $P\\left(${qTex(h)}, ${qTex(qy)}\\right)$이므로 $p+q=${qTex(h)}+${paren(qTex(qy))}=${qTex(ans)}$`,
      ];
    }
  } else {
    // 라 — 최댓값에서 상수를 거꾸로. (β−α)³ = 8S/|a| 에서 β−α 가 정수가 되게 골랐다.
    difficulty = "심화상";
    const S = maxArea;
    const unknownParabola = tag === "rk";
    const s = al + be;
    const albe = al * be;
    // 상수를 구하는 식: 포물선 쪽이면 k = n + aαβ, 직선 쪽이면 k = c − aαβ
    const solveK = (prod: Q) =>
      unknownParabola
        ? qAdd(q(k), qMul(q(a), prod))
        : qSub(q(c), qMul(q(a), prod));
    ans = solveK(q(albe));
    if (qValue(ans) === 0) return null;
    const prodFromL2 = (L2: Q) => qMul(qSub(q(s * s), L2), q(1, 4));
    const wrongSq = qDiv(qMul(S, q(8)), q(A)); // (β−α)³ 대신 (β−α)² 로 놓은 값
    cands = [
      qv(solveK(prodFromL2(wrongSq))),
      qv(
        unknownParabola
          ? qSub(q(k), qMul(q(a), q(albe)))
          : qAdd(q(c), qMul(q(a), q(albe))),
      ), // αβ 의 부호를 거꾸로
      qv(solveK(prodFromL2(q((L + 1) * (L + 1))))),
      qv(solveK(prodFromL2(q((L - 1) * (L - 1))))),
      qv(qNeg(ans)),
      qv(qAdd(ans, q(1))),
    ];
    const known = unknownParabola
      ? `이차함수 $y=${withLetter([0, b, a], "k")}$의 그래프와 직선 $y=${Lin}$`
      : `이차함수 $y=${P}$의 그래프와 직선 $y=${withLetter([0, m], "k")}$`;
    content = `그림과 같이 ${known}${ga(unknownParabola ? Lin : "k")} 서로 다른 두 점 $A$, $B$에서 만난다. 점 $P$가 두 점 $A$, $B$ 사이에 있는 이차함수의 그래프 위를 움직일 때 삼각형 $PAB$의 넓이의 최댓값이 $${qTex(S)}$이다. 상수 $k$의 값을 구하시오.`;
    // 포물선 쪽 상수가 k 이면 직선의 y절편(Cfg 의 k)은 수 n 이다: ax² + (b−m)x + k − n = 0, αβ = (k − n)/a
    const n = k;
    const eq = unknownParabola
      ? `${withLetter([0, b - m, a], "k")}${plus(-n)}`
      : `${polyTex([c, b - m, a])}-k`;
    const prodTex = unknownParabola
      ? overA(a, `k${plus(-n)}`, `${n}-k`)
      : overA(a, c === 0 ? "-k" : `${c}-k`, c === 0 ? "k" : `k${plus(-c)}`);
    const pqTex = `${A === 1 ? "" : A}(t-\\alpha)(\\beta-t)`;
    /** `|a|·(β−α)^e / d` 를 약분해 쓴다 — 2(β−α)²/4 가 아니라 (β−α)²/2(fix-mid1c) */
    const lwFrac = (e: number, d: number) => {
      const r = q(A, d);
      return `\\dfrac{${r.n === 1 ? "" : r.n}(\\beta-\\alpha)^{${e}}}{${r.d}}`;
    };
    solution = [
      `두 점 $A$, $B$의 $x$좌표를 $\\alpha$, $\\beta$ $(\\alpha<\\beta)$라 하면 $\\alpha$, $\\beta$는 이차방정식 $${eq}=0$의 두 근이므로 $\\alpha+\\beta=${s}$, $\\alpha\\beta=${prodTex}$`,
      `점 $P$의 $x$좌표를 $t$ $(\\alpha<t<\\beta)$, 점 $P$를 지나고 $y$축에 평행한 직선이 직선 $AB$와 만나는 점을 $Q$라 하면 $\\overline{PQ}=${pqTex}$`,
      `$\\triangle PAB=\\triangle PAQ+\\triangle PBQ=\\dfrac{1}{2}\\times\\overline{PQ}\\times(\\beta-\\alpha)$이다.`,
      `$\\overline{PQ}$는 $t$에 대한 이차함수이고 $t=\\alpha$, $t=\\beta$에서 $0$이므로 그래프의 축은 $t=\\dfrac{\\alpha+\\beta}{2}$이다. 따라서 이때 $\\overline{PQ}$가 최대이고 그 값은 $${lwFrac(2, 4)}$이다. 넓이의 최댓값은 $${lwFrac(3, 8)}$`,
      `$${lwFrac(3, 8)}=${qTex(S)}$에서 $(\\beta-\\alpha)^{3}=${L ** 3}$이고 $\\beta-\\alpha$는 양수이므로 $\\beta-\\alpha=${L}$`,
      `$(\\beta-\\alpha)^{2}=(\\alpha+\\beta)^{2}-4\\alpha\\beta$에서 $${L * L}=${s * s}-4\\alpha\\beta$, $\\alpha\\beta=${albe}$`,
      `$${prodTex}=${albe}$이므로 $k=${qTex(ans)}$이고, 이때 두 교점의 $x$좌표는 $${al}$, $${be}$${ro(String(be))} 서로 다르다.`,
    ];
  }
  const distractors = firstFour(
    qValue(ans),
    cands,
    tag === "max" ? 0 : -Infinity,
  );
  if (!distractors) return null;
  // P 를 그릴 자리 — 최대가 되는 자리(가운데)와 포물선의 꼭짓점은 피하고, 그림이 서는 첫 자리를 쓴다.
  let figureSpec: Record<string, unknown> | null = null;
  for (const t of [0.32, 0.28, 0.68, 0.72, 0.36, 0.64, 0.24, 0.76]) {
    const apex = al + L * t;
    if (Math.abs(apex - qValue(tv)) < 0.12 * L) continue;
    if (Math.abs(apex) < 0.12 * L) continue; // y축 위에 찍지 않는다
    const yScale = Math.max(Math.abs(f(al)), Math.abs(f(be)), 1);
    if (Math.abs(f(apex)) < 0.15 * yScale) continue; // x축 위(곁)에도

    figureSpec = figure(C, apex);
    if (figureSpec) break;
  }
  if (!figureSpec) return null;
  return {
    key: keyFree(C),
    tag,
    body: {
      content,
      answer: $(qTex(ans)),
      distractors,
      solution: solution.join("\n"),
      difficulty,
      figureSpec,
      facts: { a, al, be, m, k, form: PAB_TAGS.indexOf(tag) },
    },
  };
}

/**
 * H1-114 열두 문항 — 1차 재검토(fix-mid1c) 검토.md 8번 표의 식(93 · 94 · 96 · 97 · 98 · 100 · 101 · 102)과
 * 104 의 새 포물선(y=-3x²+4x+13), 그대로 둔 95 · 99 · 103. 꼭짓점은 모두 두 교점 사이 · 가운데가 아니다.
 * 열쇠: (|a|, 교점의 x좌표의 차) — 물은 것이 달라도 이 둘이 같으면 같은 문항이다.
 */
const PAB_ROWS: readonly (readonly [PabTag, Cfg])[] = [
  ["max", { a: -1, al: -4, be: -1, m: 1, k: 9 }], // 93
  ["rk", { a: 2, al: -1, be: 3, m: 5, k: -3 }], // 94
  ["max", { a: -2, al: -1, be: 5, m: -1, k: 7 }], // 95
  ["max", { a: 1, al: -4, be: 1, m: -2, k: 8 }], // 96
  ["point", { a: -3, al: -1, be: 2, m: -1, k: -9 }], // 97
  ["rn", { a: -3, al: -3, be: 1, m: 2, k: 2 }], // 98
  ["rn", { a: -2, al: -4, be: -1, m: 4, k: -7 }], // 99
  // 100 — 검토의 식(y=x²-x-6 · y=x-3)은 점 B(3, 0) 이 x축 위라 둘 다 1 만큼 올린 식: y=x²-x-5 · y=x-2, 답 -4.
  ["point", { a: 1, al: -1, be: 3, m: 1, k: -2 }], // 100
  ["point", { a: -3, al: -1, be: 1, m: 1, k: -7 }], // 101
  ["rk", { a: 1, al: -5, be: 1, m: -3, k: 2 }], // 102
  ["rn", { a: -2, al: -3, be: 2, m: 1, k: 10 }], // 103
  ["rn", { a: -3, al: -2, be: 3, m: 1, k: -5 }], // 104
];

export const PAB_CATALOG = fixedCatalog(PAB_ROWS, pabFrom, (_tag, C) => [
  keyFree(C),
]);

export const GAP2_COMMON_5: HighTypeEntry[] = [
  gapEntry(
    "공통수학1",
    "이차방정식과 이차함수의 관계",
    "H1-113",
    "포물선과 직선이 만드는 삼각형 OAB의 넓이로 계수 · 기울기 구하기",
    OAB_CATALOG.pick,
  ),
  gapEntry(
    "공통수학1",
    "이차함수의 최대·최소(2)",
    "H1-114",
    "두 교점 사이를 움직이는 점 P와 삼각형 PAB의 넓이의 최댓값",
    PAB_CATALOG.pick,
  ),
];
