/**
 * HC10230 연립이차부등식 — 늘린 판 x1 (2026-12-26, 총괄 msg_7fe050ace1b0).
 *
 * 공개한 서른 유형(`i30.ts`)은 고치지 않는다. 공개한 유형마다 공개한 다섯 조건의 수를 조금 옮긴 조건을 골라
 * `<키>~2` 로 늘린다(`../xwide.ts` — HC10228 확장 판과 같은 고르는 법). 늘릴 수와 까닭은 `COUNT` 에 적는다.
 */
import type { HighExpansion } from "../../spec";
import { capped, cellCounts, wideTable } from "../xwide";
import { inequalityLessons } from ".";

const LESSON = inequalityLessons.find((l) => l.lesson === "HC10230")!;

/**
 * 유형마다 고를 수 있는 수(`expansion-dump.ts HC10230 --probe`, 2026-12-26). 까닭은 모두 같다 — 공개한 다섯 조건을
 * ±1~5 옮긴 3,000개 가운데 검산(성립 조건 · 보기 · 열쇠)을 지나고 공개 문항 · 서로와 같은 판단이 아닌 것이 이만큼뿐이다.
 * 0 인 유형(절댓값 · 둔각삼각형 · 로켓 · 두 공 · 액자)은 조건이 거의 하나로 정해져 옮기면 성립하지 않거나 같은 문항이 된다.
 */
const CAP: Record<string, number> = {
  "chain-quadratic-integer-sum": 3,
  "absolute-quadratic-integer-count": 0,
  "product-and-squares-integer-count": 1,
  "obtuse-triangle-sides-reason": 0,
  "moving-interval-covers-system": 4,
  "rocket-height-band-time": 0,
  "wire-two-squares-reason": 4,
  "two-balls-above-and-higher": 0,
  "picture-frame-width-range": 0,
  // 운영 길(얼린 앞 차시의 열쇠 뒤)에서 다시 잰 것
  "price-revenue-sales-band": 3,
};

/** 칸마다 일곱(4 · 3)을 늘리되, 고를 수 있는 수에서 멈춘다. */
const COUNT: Record<string, number> = capped(cellCounts(LESSON, 4, 3), CAP);

/**
 * «두 이차방정식이 모두 실근»: 첫째 판별식의 범위 k ≤ 작은 근 또는 k ≥ 큰 근과 둘째의 닫힌 범위가 끝점에서만 닿으면 공통부분이
 * 한 점뿐이다 — «값의 범위를 구하시오»에 답이 한 값이 된다(표본 읽기에서 둘). 공개 판처럼 길이가 있는 범위가 남는 조건만 쓴다.
 */
export function onlyPoints(
  r1: number,
  r2: number,
  _m: number,
  p: number,
  q: number,
): string | false {
  const [lo, hi] = [Math.min(r1, r2), Math.max(r1, r2)];
  const [a, b] = [Math.min(p, q), Math.max(p, q)];
  const left = a < Math.min(b, lo);
  const right = Math.max(a, hi) < b;
  return left || right ? false : "공통부분이 점뿐";
}

export const x230: HighExpansion = {
  lesson: "HC10230",
  same: {},
  extra: [],
  more: wideTable(LESSON, {
    salt: 2300,
    count: COUNT,
    test: { "both-equations-real-roots-reason": onlyPoints as never },
  }),
};
