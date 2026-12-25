/**
 * HC20119 «대칭이동»의 공용 도구. 원의 글 · 다시 읽기 · 근호 · 글 조각은 HC20118 `kit.ts`(→ HC20117 · HC20116 …)를 가져다 쓴다
 * (그 파일들은 고치지 않는다). 앞 차시가 쓴 원은 HC20118 의 목록에 HC20118 이 쓴 원을 더한다.
 * 낱말 거름은 이 파일의 `scrub` — 점 (a, b) · 일반 직선에 대한 대칭(HC20120) · 직선 y = −x · 회전 · 벡터와 화살표 표기는 쓰지 않는다.
 */
import type { HighCase } from "../../spec";
import { usedBefore as usedTo117 } from "../HC20118/kit";

export {
  circleText,
  gcd2,
  general,
  is345,
  lineOf,
  minusText,
  par,
  pick,
  plusText,
  poly,
  pt,
  readEq,
  readLine,
  rootText,
  span,
  standard,
  surd,
  tail,
} from "../HC20118/kit";

/**
 * HC20118 이 쓴 원(2026-12-26 `11dd92047` 의 72문항 발문에서 표준형 · 일반형을 읽어 모은 34개).
 * 열쇠는 «|h| · |k|(작은 것 먼저) · r²».
 */
const USED_IN_HC20118 = new Set(
  (
    "0|2|17 0|3|26 1|1|23 1|1|29 1|2|15 1|2|22 1|3|15 1|3|23 1|4|6 1|4|22 1|5|20 1|6|2 2|3|6 2|4|6 2|4|14 2|4|22 2|4|26 " +
    "2|6|25 3|3|12 3|3|15 3|4|15 3|5|8 3|5|10 3|5|13 3|5|20 3|6|9 4|4|6 4|4|26 4|5|13 4|5|16 4|5|18 5|5|2 5|5|5 6|6|5"
  ).split(" "),
);
const shape = (h: number, k: number, r2: number) => {
  const [u, v] = [Math.abs(h), Math.abs(k)].sort((a, b) => a - b);
  return `${u}|${v}|${r2}`;
};
/** HC20110 ~ HC20118 에서 이미 쓴 원인가 */
export const usedBefore = (h: number, k: number, r2: number) =>
  usedTo117(h, k, r2) || USED_IN_HC20118.has(shape(h, k, r2));

/** 대칭의 종류 0 ~ 3 = x축 · y축 · 원점 · 직선 y = x */
export type Mirror = 0 | 1 | 2 | 3;
export const MIRROR_TEXT = ["$x$축", "$y$축", "원점", "직선 $y=x$"] as const;
/** 점의 대칭이동 */
export const flip = (k: number, x: number, y: number): [number, number] =>
  k === 0 ? [x, -y] : k === 1 ? [-x, y] : k === 2 ? [-x, -y] : [y, x];
/** «x축에 대하여» 처럼 조사까지 */
export const about = (k: number) => `${MIRROR_TEXT[k]}에 대하여`;

/**
 * 같은 문항 열쇠의 점 꼴: 축 대칭 문항은 그림 전체를 뒤집거나 x, y 를 맞바꾸면 같은 문항이다 —
 * (축 · 점들) 을 x 쪽 · y 쪽 부호 뒤집기와 맞바꿈으로 지운 꼴. 원점 · y = x 대칭은 그 대칭과 함께 가는 변환(부호 둘 다 · 맞바꿈)만 지운다.
 */
export function pointsKey(k: number, pts: [number, number][], diag = false) {
  const cands: string[] = [];
  const variants: [number, (p: [number, number]) => [number, number]][] = [];
  for (const sx of [1, -1])
    for (const sy of [1, -1])
      for (const sw of [false, true]) {
        // 축은 맞바꾸면 x축 ↔ y축 · 원점과 y = x 는 그대로인지 본다
        let k2 = k;
        if (k < 2 && sw) k2 = 1 - k;
        // y = x 는 같은 부호로 뒤집을 때만 그대로(`diag` — 직선 y = x 가 함께 걸린 축 대칭)
        if ((k === 3 || diag) && sx !== sy) continue;
        variants.push([
          k2,
          ([x, y]) => {
            const [a, b] = [sx * x, sy * y];
            return sw ? [b, a] : [a, b];
          },
        ]);
      }
  for (const [k2, f] of variants)
    cands.push(`${k2}:${pts.map((p) => f(p).join(",")).join(";")}`);
  return cands.sort()[0]!;
}

/** 뒤 차시 · 교육과정 밖의 낱말과 표기 */
const LATER =
  /벡터|회전|y=-x|\\to\b|\\rightarrow|\\overrightarrow|\\mapsto|공통접선|아폴로니오스|외분|외접원|외심|수심|산술평균|기하평균|삼각비|sin|cos|tan/;
export function scrub(item: HighCase, stem = ""): HighCase {
  const texts = [
    stem,
    item.answer,
    ...item.steps.flatMap((s) => (typeof s === "string" ? [s] : s.slice(0, 4))),
    ...(item.wrong ?? []).map((w) => w[1]),
  ].filter((t): t is string => typeof t === "string");
  for (const t of texts) {
    const hit = LATER.exec(t.replace(/\s/g, ""));
    if (hit) throw Error(`뒤 차시의 낱말 «${hit[0]}»: ${t.slice(0, 40)}`);
  }
  return item;
}
