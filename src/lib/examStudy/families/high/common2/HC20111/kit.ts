/**
 * HC20111 «좌표축에 접하는 원의 방정식»의 공용 도구. 원의 글 · 다시 읽기는 HC20110 `kit.ts` 를 가져다 쓴다(그 파일은 고치지 않는다).
 * 이 차시에서 «접한다»는 **좌표축에만** 쓴다 — 낱말 거름은 이 파일의 `scrub`(HC20110 의 거름은 «접한»을 막는다).
 */
import type { HighCase } from "../../spec";

export {
  ft,
  gcd,
  general,
  pick,
  poly,
  pt,
  readCircle,
  span,
  sqText,
  squared,
  standard,
  tail,
} from "../HC20110/kit";

/**
 * HC20110 이 쓴 원(첫 검토를 닫은 c6a478be8 의 128문항 해설에서 표준형을 읽어 모은 71개). 열쇠는 HC20110 의 같은 원 열쇠와 같은 꼴
 * «|h| · |k|(작은 것 먼저) · r²». HC20110 은 바꾸지 않으므로(총괄 2026-12-25) 얼린 목록으로 둔다.
 */
const USED_IN_HC20110 = new Set(
  (
    "0|1|9 0|1|16 0|2|9 0|2|10 0|2|16 0|2|20 0|2|25 0|2|34 0|3|25 0|4|9 0|4|36 0|5|2 1|1|16 1|1|26 1|2|4 " +
    "1|2|5 1|2|10 1|2|11 1|2|16 1|2|18 1|2|20 1|2|25 1|2|36 1|2|37 1|2|40 1|3|1 1|3|5 1|3|9 1|3|17 1|3|25 " +
    "1|3|29 1|4|4 1|4|9 1|4|10 1|4|25 1|4|29 1|4|36 1|4|37 1|5|26 1|5|36 2|2|4 2|3|4 2|3|9 2|3|16 2|3|25 " +
    "2|3|29 2|4|5 2|4|41 2|5|9 2|5|17 2|5|34 2|5|36 3|3|9 3|3|13 3|4|4 3|4|9 3|4|10 3|4|20 3|5|4 3|5|9 " +
    "3|5|25 3|5|34 3|5|50 3|6|36 4|4|8 4|4|10 4|4|16 4|5|9 5|5|16 5|5|20 5|6|9"
  ).split(" "),
);
const shape = (h: number, k: number, r2: number) => {
  const [u, v] = [Math.abs(h), Math.abs(k)].sort((a, b) => a - b);
  return `${u}|${v}|${r2}`;
};
/** HC20110 에서 이미 쓴 원인가 */
export const usedBefore = (h: number, k: number, r2: number) =>
  USED_IN_HC20110.has(shape(h, k, r2));
/** 같은 원 열쇠(이 차시 안 — 유형 사이에 함께 쓴다) */
export const circleKey = (h: number, k: number, r2: number) =>
  `h2f11:circle:${shape(h, k, r2)}`;

/**
 * 핵심 실수(설계 §2). ① 접하는 축과 좌표를 바꿈 ② 중심의 부호 ③ 사분면을 점과 다르게 ④ 원이 둘인데 하나만 ⑤ r 대신 r² 을 좌표로.
 * 유형은 «그 실수대로 끝까지 셈한 값»이 정답과 다른지 시험으로 지킨다.
 */
export const SLIP = {
  /** x축에 접하는 원의 반지름을 |a| 로(y축이면 |b| 로) */
  swapAxis: (h: number, k: number, axis: "x" | "y") =>
    axis === "x" ? Math.abs(h) : Math.abs(k),
};

/** 뒤 차시 · 교육과정 밖의 낱말. «접한다»는 좌표축에만 쓰므로 «접선» · «직선에 접»은 막는다. */
const LATER =
  /접선|직선에 접|직선과 접|자취|공통현|판별식|평행이동|대칭이동|아폴로니오스|외접원|외심|수심/;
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
