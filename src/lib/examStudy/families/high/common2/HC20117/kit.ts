/**
 * HC20117 «원의 접선의 방정식(2)»의 공용 도구. 원의 글 · 다시 읽기 · 근호 · 기울기의 글은 HC20116 `kit.ts` 를 가져다 쓴다(그 파일은
 * 고치지 않는다). 앞 차시가 쓴 원은 HC20116 의 목록에 HC20116 이 쓴 원을 더한다. 낱말 거름은 이 파일의 `scrub` — «원 밖의 점에서» ·
 * «접선의 길이»는 이 차시의 낱말이고, 평행이동 · 대칭이동(HC20118 ~)과 공통접선(교육과정 밖)은 쓰지 않는다.
 */
import type { HighCase } from "../../spec";
import { standard, usedBefore as usedTo115 } from "../HC20116/kit";

export {
  gcd2,
  is345,
  lineOf,
  pick,
  poly,
  pt,
  readEq,
  readLine,
  rootText,
  slopeText,
  span,
  splitRoot,
  standard,
  surd,
} from "../HC20116/kit";

/**
 * HC20116 이 쓴 원(2026-12-26 `34dcebad1` 의 70문항 발문에서 표준형을 읽어 모은 48개). 열쇠는 «|h| · |k|(작은 것 먼저) · r²» —
 * 옮기기 · 뒤집기로 같은 원을 함께 뺀다.
 */
const USED_IN_HC20116 = new Set(
  (
    "4|4|50 3|4|17 0|4|25 1|4|40 3|4|13 3|3|17 3|3|25 1|3|45 2|4|18 2|4|19 2|2|24 2|2|26 1|4|18 1|3|50 0|4|5 " +
    "0|0|2 0|0|3 0|0|5 0|0|6 0|0|9 0|0|10 0|0|12 0|0|13 0|0|15 0|0|16 0|0|17 0|0|20 0|0|23 0|0|25 0|0|26 0|0|27 " +
    "0|0|32 0|0|37 0|0|40 0|0|45 0|0|50 1|3|4 0|1|29 1|1|25 1|1|41 2|3|37 0|2|41 1|2|13 2|3|22 1|3|40 2|3|5 2|4|34 2|4|50 " +
    // 첫 검토 반영(`df7c2dcea`)으로 HC20116 에 새로 든 원. 빠진 원(4|4|50 등)은 그대로 둔다 — 이 차시의 문항이 바뀌지 않게
    "0|0|11 0|0|52 0|0|61 0|0|73"
  ).split(" "),
);
const shape = (h: number, k: number, r2: number) => {
  const [u, v] = [Math.abs(h), Math.abs(k)].sort((a, b) => a - b);
  return `${u}|${v}|${r2}`;
};
/** HC20110 ~ HC20116 에서 이미 쓴 원인가 */
export const usedBefore = (h: number, k: number, r2: number) =>
  usedTo115(h, k, r2) || USED_IN_HC20116.has(shape(h, k, r2));

/** 원의 글: 원점 중심이면 x² + y² = r², 아니면 표준형 */
export const circleText = (h: number, k: number, R: number) =>
  h === 0 && k === 0 ? `x^{2}+y^{2}=${R}` : standard(h, k, R);

/** 뒤 차시 · 교육과정 밖의 낱말 */
const LATER =
  /평행이동|옮기|옮긴|대칭이동|공통접선|공통현|아폴로니오스|포물선|외분|외접원|외심|수심|산술평균|기하평균|삼각비|sin|cos|tan/;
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
