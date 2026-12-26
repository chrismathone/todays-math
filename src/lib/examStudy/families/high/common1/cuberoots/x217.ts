/**
 * HC10217 삼차방정식의 근과 계수의 관계 — 늘린 판 x1 (2026-12-26, 총괄 msg_7fe050ace1b0).
 *
 * 공개한 서른 유형(`c17a` ~ `c17e`)은 고치지 않는다. 공개한 유형마다 공개한 다섯 조건의 수를 조금 옮긴 조건을 골라
 * `<키>~2` 로 늘린다(`../xwide.ts` — HC10228 확장 판과 같은 고르는 법). 늘릴 수와 까닭은 `COUNT` 에 적는다.
 */
import type { HighExpansion } from "../../spec";
import { capped, cellCounts, wideTable } from "../xwide";
import { c17 } from ".";

const LESSON = c17;

/** 유형마다 늘릴 수(없으면 다섯). */
/**
 * 유형마다 고를 수 있는 수(`expansion-dump.ts --probe`, 2026-12-26). 까닭은 모두 같다 — 공개한 다섯 조건을 ±1~5 옮긴
 * 3,000개 가운데 검산(근이 정수 · 서로 다른 자연수 · 허근 같은 성립 조건과 열쇠)을 지나고 같은 판단이 아닌 것이 이만큼뿐이다.
 */
const CAP: Record<string, number> = {
  // 공개 다섯 가운데 넷이 «분수인 값이 있음» — 늘린 문항이 모두 다른 갈래여도 한 갈래가 절반을 넘는다(highExpansion «갈래 하나가 절반»).
  "sum-of-three-symmetric-values-with-leading-coefficient-not-one": 0,
  "coefficient-sum-of-cubic-with-leading-two-from-three-roots": 0,
  "sum-of-reciprocals-of-three-roots": 3,
  "sum-of-constants-when-one-root-is-twice-another": 1,
  "root-product-from-cubic-whose-roots-are-pairwise-sums": 3,
  "largest-constant-term-when-three-distinct-natural-roots-and-coefficient-sum-are-given": 0,
  "sum-of-two-coefficients-when-two-roots-squared-equal-sums-of-the-others": 1,
  // 공개 다섯 가운데 넷이 «u의 값이 둘» — 고를 수 있는 «셋» 갈래 둘을 늘려도 4/7 이라 절반을 넘는다.
  "coefficient-when-real-root-is-a-multiple-of-the-real-part-of-imaginary-roots": 0,
  // 정답 자리가 값의 차례로 정해지는 객관식 — 셋을 늘리면 자리가 두 곳에만 놓인다(④③④ · ①⑤① · ②①②).
  // 둘로 줄이면 갈래를 고르게 하느라 하나만 고른다(«확장 조건이 모자랍니다 1/2»). 하나에서 멈춘다.
  "constant-term-of-cubic-whose-roots-are-sums-of-two-reciprocals": 1,
  // 독립 검토(HC10217x · 2026-12-26)에서 하나뿐인 문항을 뺐다.
  "cubic-coefficient-and-quadratic-constant-when-both-roots-are-shared": 0,
  "product-of-roots-after-substituting-a-linear-expression": 0,
  // 운영 길(얼린 앞 차시의 열쇠 뒤)에서 다시 잰 것
  "cubic-from-an-integer-root-and-two-conjugate-irrational-roots": 2,
  "two-coefficients-of-rational-cubic-with-a-given-irrational-root": 2,
  "constant-and-the-two-roots-whose-product-is-given": 2,
  "coefficient-sum-of-cubic-whose-roots-are-squares-of-roots": 2,
  "constant-and-roots-when-a-real-root-squared-equals-product-of-the-others": 3,
  "product-of-each-root-squared-plus-a-square": 3,
  "largest-of-three-numbers-from-sum-sum-of-squares-and-sum-of-cubes": 3,
  "coefficients-when-adjacent-roots-have-equal-gaps-and-squares-sum-is-given": 3,
  "value-of-cubic-p-whose-values-at-roots-are-sums-of-the-other-two": 3,
  "coefficients-from-root-conditions-of-three-related-equations": 1,
  // 독립 검토 뒤 못 박은 조건 수(x1FinalArgs.json)
  "sum-of-squares-and-sum-of-cubes-of-three-roots": 1,
};

/** 칸마다 일곱(4 · 3)을 늘리되, 고를 수 있는 수에서 멈춘다. */
const COUNT: Record<string, number> = capped(cellCounts(LESSON, 4, 3), CAP);

export const x217: HighExpansion = {
  lesson: "HC10217",
  same: {},
  extra: [],
  more: wideTable(LESSON, { salt: 2170, count: COUNT }),
};
