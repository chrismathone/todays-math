/**
 * HC20115 «원과 직선의 위치 관계»의 공용 도구. 원의 글 · 다시 읽기는 HC20110 · HC20113 `kit.ts`, 앞 차시가 쓴 원은 HC20113 `kit.ts` 를
 * 가져다 쓴다(그 파일들은 고치지 않는다). 낱말 거름은 이 파일의 `scrub` — «접한다» · «판별식» · «위치 관계»는 이 차시의 낱말이다.
 */
import { E, coef, int, isNil, minus, need, put } from "../../check";
import type { HighCase } from "../../spec";
import { usedBefore as usedTo112 } from "../HC20113/kit";
import { poly } from "../HC20110/kit";

export {
  ft,
  gcd,
  general,
  pick,
  poly,
  pt,
  readEq,
  rootText,
  span,
  standard,
  tail,
  P,
  seg,
} from "../HC20113/kit";

/**
 * HC20113 이 쓴 원(2026-12-26 `6357778ad` 의 85문항 글에서 표준형을 읽어 모은 74개). 열쇠는 «|h| · |k|(작은 것 먼저) · r²».
 * HC20113 은 검토 뒤 닫힌다 — 그때 이 목록을 다시 뽑는다.
 */
const USED_IN_HC20113 = new Set(
  (
    "0|0|29 0|1|8 0|1|21 0|1|26 0|3|7 0|3|29 0|4|6 0|4|15 0|4|28 0|9|74 1|1|9 1|1|15 1|1|18 1|1|24 1|2|6 1|2|12 " +
    "1|2|19 1|2|23 1|3|7 1|3|10 1|3|11 1|3|19 1|3|20 1|3|21 1|3|26 1|4|7 1|4|8 1|4|12 1|4|16 1|4|17 1|4|20 1|4|30 " +
    "1|4|34 1|5|17 1|5|37 1|6|32 1|6|34 1|7|45 1|8|45 1|12|161 2|2|16 2|2|17 2|2|30 2|2|37 2|3|12 2|3|13 2|3|23 " +
    "2|3|39 2|4|11 2|4|13 2|4|23 2|4|24 2|4|25 2|4|28 2|4|49 2|5|49 2|11|125 2|12|167 3|3|11 3|3|26 3|3|29 3|4|5 " +
    "3|4|18 3|4|24 3|8|80 4|4|7 4|4|9 4|4|19 4|4|25 4|4|31 4|8|72 4|8|89 4|8|99 5|8|109"
  ).split(" "),
);
const shape = (h: number, k: number, r2: number) => {
  const [u, v] = [Math.abs(h), Math.abs(k)].sort((a, b) => a - b);
  return `${u}|${v}|${r2}`;
};
/** HC20110 ~ HC20113 에서 이미 쓴 원인가 */
export const usedBefore = (h: number, k: number, r2: number) =>
  usedTo112(h, k, r2) || USED_IN_HC20113.has(shape(h, k, r2));

/**
 * HC20113 의 공통현 문항이 쓴 직각삼각형(반지름의 제곱 · 중심과 공통현 사이의 거리의 제곱, 같은 판의 해설에서 읽은 30짝). 현의 길이를
 * 다루는 15-5 · 15-6 · 15-11 은 이 삼각형을 다시 쓰지 않는다(총괄 HC20115 지시 4).
 */
const CHORD_IN_HC20113 = new Set(
  (
    "11|2 11|5 11|9 12|4 13|2 15|4 16|5.76 17|2 18|8 19|13 19|9 20|8 21|4 21|8 23|2 24|13 25|16 25|9 26|10 26|8 " +
    "28|0.25 28|20 29|20 29|5 30|4.5 6|4 7|0.25 8|1 9|3.24 9|8"
  ).split(" "),
);
const fix = (v: number) => +v.toFixed(6);
/** 반지름 · 거리 · 현의 절반이 이루는 직각삼각형의 열쇠(15-5 · 15-6 · 15-11 이 함께 쓴다) */
export const triangleKey = (R: number, d2: number) =>
  `h2f15:tri:${R}|${fix(d2)}`;
export const chordBefore = (R: number, d2: number) =>
  CHORD_IN_HC20113.has(`${R}|${fix(d2)}`);

/**
 * 상수의 범위를 묻는 문항(15-2 · 15-3 · 15-10)이 함께 쓰는 열쇠(총괄 HC20115 지시 1): 반지름의 제곱 R 과 거리의 식의 분모 a² + b².
 * 직선의 상수항이 미지수이면 답은 R(a² + b²) 로만 정해진다 — 원을 옮겨도 · 직선의 방향을 같은 분모의 다른 방향으로 바꿔도 같은 문항.
 */
export const rangeKey = (R: number, s: number) => `h2f15:range:${R}|${s}`;

/** 원의 중심 (h, k) 와 직선 ax + by + c = 0 사이의 거리의 제곱 */
export const dist2 = (h: number, k: number, a: number, b: number, c: number) =>
  (a * h + b * k + c) ** 2 / (a * a + b * b);

/** 직선 ax + by + c = 0 의 글 */
export const lineText = (a: number, b: number, c: number) =>
  `${poly([
    [a, "x"],
    [b, "y"],
    [c, ""],
  ])}=0`;

/** 인쇄된 직선(«ax+by+c=0» · «y=mx+n» · «x=c» 꼴)을 읽어 ax + by + c 의 a, b, c 를 돌려준다(검산 쪽). */
export function readLine(text: string): [number, number, number] {
  const [l, r = "0", ...rest] = text.split("=");
  need(!rest.length, "등호가 여럿입니다.");
  const S = minus(E(l!), E(r));
  need(
    isNil(coef(S, "x", 2)) && isNil(coef(S, "y", 2)),
    "직선의 방정식이 아닙니다.",
  );
  const a = int(coef(coef(S, "x", 1), "y", 0));
  const b = int(coef(coef(S, "y", 1), "x", 0));
  const c = int(put(put(S, "x", 0), "y", 0));
  need(a !== 0 || b !== 0, "직선이 아닙니다.");
  return [a, b, c];
}

/** 근호를 쓴 거리의 글: 분모가 제곱수이면 약분한 값 */
export const distText = (
  n: number,
  s: number,
  d2: number,
  ftf: (v: number) => string,
) => {
  const r = Math.round(Math.sqrt(s));
  if (r * r !== s)
    return `$d=\\dfrac{|${n}|}{\\sqrt{${s}}}$이므로 $d^{2}=${ftf(d2)}$`;
  const d = Math.abs(n) / r;
  return r === 1
    ? `$d=|${n}|=${ftf(d)}$`
    : `$d=\\dfrac{|${n}|}{${r}}=${ftf(d)}$`;
};

/** 뒤 차시 · 교육과정 밖의 낱말. «접한다» · «판별식» · «위치 관계»는 이 차시의 낱말이다. */
const LATER =
  /접선|접점|공통현|평행이동|대칭이동|아폴로니오스|포물선|외분|외접원|외심|수심/;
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
