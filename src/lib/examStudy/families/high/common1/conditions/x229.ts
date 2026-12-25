/**
 * HC10229 제한된 범위에서 항상 성립하는 이차부등식 — 늘린 판 x1 (2026-12-26, 총괄 msg_7fe050ace1b0).
 *
 * 공개한 서른 유형(`c29a` ~ `c29e`)은 고치지 않는다. 공개한 유형마다 공개한 다섯 조건의 수를 조금 옮긴 조건을 골라
 * `<키>~2` 로 늘린다(`../xwide.ts` — HC10228 확장 판과 같은 고르는 법). 늘릴 수와 까닭은 `COUNT` 에 적는다.
 */
import type { HighExpansion } from "../../spec";
import { capped, cellCounts, wideTable } from "../xwide";
import { conditionLessons } from ".";

const LESSON = conditionLessons.find((l) => l.lesson === "HC10229")!;

/** 유형마다 늘릴 수(없으면 다섯). */
/**
 * 유형마다 고를 수 있는 수(`expansion-dump.ts --probe`, 2026-12-26). 까닭은 모두 같다 — 공개한 다섯 조건을 ±1~5 옮긴
 * 3,000개 가운데 검산(성립 조건 · 보기 · 열쇠)을 지나고 공개 문항 · 서로와 같은 판단이 아닌 것이 이만큼뿐이다
 * (범위의 끝 · 축의 자리가 한 칸만 움직여도 갈래가 바뀌거나 평행이동으로 같은 문항이 된다).
 */
const CAP: Record<string, number> = {
  "half-line-constant-minimum": 1,
  "has-solution-closed-range-integer-minimum": 0,
  "downward-closed-range-written": 0,
  "open-range-endpoint-extreme": 0,
  "half-line-no-solution-maximum": 1,
  "judge-always-some-both-on-range": 0,
  "letter-leading-fixed-axis-range-ends": 1,
  "range-end-from-extreme-constant": 3,
  "half-line-moving-axis-written": 0,
  "moving-axis-vertex-quadratic-range-ends": 0,
  "holds-on-one-range-not-other-integer-count": 1,
  "moving-window-least-constant-equation-product": 0,
  "linear-factor-sign-change-forces-root-sum": 1,
  // 운영 길(얼린 앞 차시의 열쇠 뒤)에서 다시 잰 것
  "linear-coefficient-endpoints-integer-count": 3,
  "parabola-below-line-slope-written": 3,
  "two-variables-max-below-min-extreme": 3,
  "moving-window-outside-roots-written": 3,
  "constant-quadratic-in-k-integer-count": 3,
};

/** 칸마다 일곱(4 · 3)을 늘리되, 고를 수 있는 수에서 멈춘다. */
const COUNT: Record<string, number> = capped(cellCounts(LESSON, 4, 3), CAP);

export const x229: HighExpansion = {
  lesson: "HC10229",
  same: {},
  extra: [],
  more: wideTable(LESSON, { salt: 2290, count: COUNT }),
};
