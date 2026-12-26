/**
 * HC20110 «원의 방정식»의 공용 도구. 글 · 수의 작은 도구는 HC20108 `kit.ts` 를 가져다 쓴다(그 파일은 고치지 않는다).
 * 저작 쪽(원의 글 · 핵심 실수)과 검산 쪽(인쇄된 원의 글을 정확한 유리수로 다시 읽기)을 함께 둔다 — 검산 쪽은 저작 쪽의 계산을
 * 부르지 않는다.
 */
import {
  E,
  Q,
  coefOf,
  minus,
  n,
  need,
  plus,
  put,
  q,
  same,
  times,
  val,
  type Sum,
} from "../../check";
import type { HighCase } from "../../spec";
import { ft, poly } from "../HC20108/kit";

export { close, ft, gcd, isInt, pick, poly, span } from "../HC20108/kit";

/* ── 저작 쪽 ─────────────────────────────────────────────────────────── */

/** 원 (x−h)²+(y−k)²=r² 의 일반형 계수 [A, B, C] */
export const general = (h: number, k: number, r2: number) =>
  [-2 * h, -2 * k, h * h + k * k - r2] as const;
/** «x²+y²» 뒤에 이어 붙이는 일반형의 나머지 `-4x+6y-3`(첫 항이 양수면 «+») */
export function tail(A: number, B: number, C: number): string {
  const t = poly([
    [A, "x"],
    [B, "y"],
    [C, ""],
  ]);
  if (t === "0") return "";
  return t.startsWith("-") ? t : `+${t}`;
}
/** `(x-2)^{2}` · `x^{2}`(가운데가 0) */
export const sqText = (v: string, h: number) =>
  h ? `(${v}${h > 0 ? "-" : "+"}${ft(Math.abs(h))})^{2}` : `${v}^{2}`;
/** 표준형의 글 `(x-2)^{2}+(y+3)^{2}=16` */
export const standard = (h: number, k: number, r2: number) =>
  `${sqText("x", h)}+${sqText("y", k)}=${ft(r2)}`;
/** 점 · 중심의 좌표 글 */
export const pt = (x: number, y: number) => `(${ft(x)}, ${ft(y)})`;

/**
 * 핵심 실수(설계 §2 의 거름). 저마다 «그 실수대로 끝까지 셈한 값»을 돌려준다 — 유형은 이 값이 정답과 다른지 시험으로 지킨다.
 * ① 중심의 부호를 바꾸어 읽음 ② 반지름 대신 우변(반지름의 제곱) ③ 중심을 계수의 부호만 바꾼 값(절반을 빠뜨림)
 * ④ 지름을 반지름으로
 */
export const SLIP = {
  centerSign: (h: number, k: number) => [-h, -k] as const,
  squareAsRadius: (r: number) => r * r,
  noHalf: (h: number, k: number) => [2 * h, 2 * k] as const,
  diameter: (r: number) => 2 * r,
};

/** 같은 원 열쇠(차시 전체 — 총괄 ⑽): 중심의 두 좌표의 절댓값(작은 것 먼저)과 반지름의 제곱 */
export const circleKey = (h: number, k: number, r2: number) => {
  const [u, v] = [Math.abs(h), Math.abs(k)].sort((a, b) => a - b);
  return `h2f10:circle:${u}|${v}|${r2}`;
};

/** 뒤 차시의 낱말(HC20111 접함 · HC20112 자취 · HC20113 공통현 · HC20115~ 판별식 · 접선 · 이동) */
const LATER =
  /접한|접하는|접선|자취|공통현|판별식|평행이동|대칭이동|아폴로니오스|외접원|외심/;
export function scrub(item: HighCase, stem = ""): HighCase {
  const texts = [
    stem,
    item.answer,
    ...item.steps.flatMap((s) => (typeof s === "string" ? [s] : s.slice(0, 4))),
    ...(item.wrong ?? []).map((w) => w[1]),
  ].filter((t): t is string => typeof t === "string");
  for (const t of texts) {
    const hit = LATER.exec(t);
    if (hit) throw Error(`뒤 차시의 낱말 «${hit[0]}»: ${t.slice(0, 40)}`);
  }
  return item;
}

/* ── 검산 쪽 ─────────────────────────────────────────────────────────── */

const fq = (v: Q) => (v.d === BigInt(1) ? `${v.n}` : `\\dfrac{${v.n}}{${v.d}}`);
const qt = (v: Q) => (v.n < BigInt(0) ? `(${fq(v)})` : fq(v));

/** 인쇄된 `x^{2}+y^{2}+…` 를 읽어 중심과 반지름의 제곱(정확한 유리수). 원이 아니면 던진다. */
export function readCircle(text: string): { a: Q; b: Q; r2: Q } {
  const s = E(text);
  const A = coefOf(s, "x");
  const B = coefOf(s, "y");
  const C = val(put(put(s, "x", 0), "y", 0));
  need(
    same(s, E(`x^{2}+y^{2}+${qt(A)}x+${qt(B)}y+${qt(C)}`)),
    "x²+y²+Ax+By+C 꼴이 아닙니다.",
  );
  const half = q(1, 2);
  const a = A.mul(half).neg();
  const b = B.mul(half).neg();
  const r2 = a.mul(a).add(b.mul(b)).sub(C);
  need(r2.cmp(q(0)) > 0, "원이 아닙니다.");
  return { a, b, r2 };
}
/** 제곱수인 유리수의 제곱근(아니면 던진다) */
export function qroot(v: Q): Q {
  const r = (x: bigint) => {
    const s = BigInt(Math.round(Math.sqrt(Number(x))));
    need(s * s === x, "제곱수가 아닙니다.");
    return s;
  };
  need(v.cmp(q(0)) >= 0, "음수의 제곱근");
  return new Q(r(v.n), r(v.d));
}

/** 인쇄된 식을 (x+A/2)²+(y+B/2)² = (A²+B²)/4 − C 로 다시 세운다(A, B, C 는 k 의 식) */
export function squared(tail: string): { lhs: Sum; rhs: Sum } {
  const s = E(`x^{2}+y^{2}${tail}`);
  const onX = (x: number) => put(put(s, "y", 0), "x", x);
  const onY = (y: number) => put(put(s, "x", 0), "y", y);
  const half = n(1, 2);
  const A = times(minus(onX(1), onX(-1)), half);
  const B = times(minus(onY(1), onY(-1)), half);
  const C = onX(0);
  const sq = (v: Sum) => times(v, v);
  const lhs = plus(
    sq(plus(E("x"), times(A, half))),
    sq(plus(E("y"), times(B, half))),
  );
  const rhs = minus(times(plus(sq(A), sq(B)), n(1, 4)), C);
  return { lhs, rhs };
}

/** 자연수의 양의 제곱근을 간단히 `2\sqrt{5}` · `3` (10-11 · 10-16) */
export function rootText(v: number): string {
  let [out, rest] = [1, v];
  for (let f = 2; f * f <= rest; f++)
    while (rest % (f * f) === 0) {
      out *= f;
      rest /= f * f;
    }
  if (rest === 1) return `${out}`;
  return `${out === 1 ? "" : out}\\sqrt{${rest}}`;
}
