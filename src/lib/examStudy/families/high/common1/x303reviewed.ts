/**
 * HC10303 확장 판의 조건을 검토받은 것으로 묶는다(9872d8d8c 의 190문항 검토 뒤 — `x05reviewed.ts`와 같은 틀).
 *
 * 늘린 판은 유형마다 조건 후보를 차례로 세어 앞에서부터 고르고, 보기의 정답 자리는 차시 전체를 보고 맞춘다. 그래서
 * 한 유형의 문항을 바꾸면 뒤에 고르는 유형의 정답 자리와 조건까지 바뀐다(검토 뒤 처음 다시 골랐을 때 고치라 하지
 * 않은 객관식 셋의 정답 자리 일곱 곳과 조건 하나, 서술형 하나의 조건이 바뀌었다). 각 유형은 아래 목록 안에서만
 * 고른다. 목록은 9872d8d8c 가 고른 조건 그대로이고, 검토가 빼라 한 것은 지웠으며, 바꾸라 한 것만 새 조건을 더하고
 * 그 까닭을 줄에 적었다. 검토가 넷 모두 빼라 한 «second-smallest-fixed»는 새 구조에서 지웠다(문항이 0 인 유형은
 * 조건이 빈 채로 등록되어 등록 전체의 검사를 막는다 — 보고서 §12).
 */
import type { HighExpansion, HighSpec, More } from "../spec";

const REVIEWED: Readonly<Record<string, readonly string[]>> = {
  "boys-and-girls-representatives": ["[4,7,1,2,5]", "[6,8,2,2,1]", "[5,7,3,1,3]", "[9,3,1,2,4]", "[5,6,3,1,2]"],
  "committee-then-leaders": ["[8,4,2,2]", "[7,4,1,3]", "[9,4,2,1]", "[6,4,1,4]"],
  "league-two-divisions": ["[6,9,3,2]", "[6,9,2,3]", "[6,8,3,4]", "[6,7,2,3]"],
  "polygons-from-points-on-circle": ["[8,4,1]", "[13,4,3]", "[8,3,5]", "[9,4,4]", "[6,3,2]"],
  "choose-most-souvenirs": ["[14,12]", "[7,5]", "[15,12]", "[6,4]", "[10,7]"],
  "combination-equation-for-n": ["[7]", "[26]", "[35]"],
  "segments-then-triangles": ["[8]", "[9]", "[10]", "[11]"],
  "include-one-exclude-another": ["[10,5]", "[12,3]", "[8,4]", "[9,5]", "[11,3]"],
  "polygon-diagonals": ["[8]"],
  "quadrilaterals-on-parallel-lines": ["[4,6]", "[7,5]", "[3,5]", "[8,4]"],
  "club-at-least-one": ["[7,5,4,5]", "[8,3,3,1]", "[7,2,4,3]", "[4,4,3,4]", "[9,2,4,2]"],
  "height-order-position": ["[7,5,2,2,1]", "[11,5,7,3,2]", "[11,3,2,2,3]", "[10,5,5,4,1]"],
  "pair-not-chosen-together": ["[12,4,5]", "[12,3,1]", "[7,4,3]", "[6,3,4]", "[6,4,2]"],
  "officers-and-committee": ["[9,4]", "[5,2]", "[7,4]"],
  // 검토 62 · 64(둘째 경우를 놓쳐도 답이 나옴)를 빼고, 두 경우가 모두 남는 조건으로 바꾸었다(조건의 범위를 더하는 수 · 빼는 수 1~6으로 넓힘).
  "symmetry-two-cases": ["[13,4,3]", "[12,6,6]", "[15,4,1]", "[13,6,2]"],
  "choose-performers-then-order": ["[3,3,2,2]", "[6,3,3,1]", "[6,3,1,2]", "[3,5,2,1]", "[4,3,1,2]"],
  "include-one-at-least-one-girl": ["[4,4,4]", "[4,4,3]", "[5,6,5]", "[5,3,3]"],
  "parallelograms-from-two-line-families": ["[7,6]", "[3,8]", "[7,8]"],
  "more-teachers-than-students": ["[4,7,5,1]", "[4,5,5,3]", "[5,6,6,2]"],
  "smallest-and-largest-fixed": ["[12,3,10,1]", "[13,4,8,5]", "[14,3,10,3]", "[10,5,7,4]", "[9,3,5,2]"],
  "two-conditions-on-b": ["[8,5,5]", "[7,3,4]", "[10,4,1]", "[11,3,2]"],
  "intersections-with-parallel-lines": ["[10,2,3]", "[12,5,3]", "[11,2,4]", "[13,5,3]", "[12,5,4]"],
  // 검토 96 · 98(공개 79 · 80과 세는 식이 같음)을 빼고 셈이 다른 조건으로 바꾸었다.
  "three-numbers-sum-parity": ["[7,true]", "[11,false]", "[9,true]", "[14,false]", "[6,true]"],
  "triangles-on-crossing-lines": ["[5,4]", "[4,7]", "[6,4]", "[5,7]"],
  // 검토 104([4,3,3,3] — 세 변 위의 점 3 · 3 · 4개의 삼각형과 같은 수)를 뺐다. 검토는 106 · 108 · 109 · 110 가운데
  // 하나를 더 빼라 했으나, 그러면 «한 과목만으로 고를 수 없는 과목이 있음»이 공개 넷과 합쳐 열에 여섯이 되어 갈래
  // 절반 상한을 넘는다. 그래서 그 갈래의 107([5,3,2,4] — 넷을 고르고 한 과목이 모자란 것이 공개한 [5,4,2,4] ·
  // [6,4,3,4]와 같은 판단)을 뺐다. «어느 과목만으로도 고를 수 있음»은 늘린 넷과 공개 하나로 다섯이다.
  // 이 유형의 검토 번호는 조건 차례가 아니라 지면 차례다.
  "at-least-two-subjects": ["[4,4,3,3]", "[4,4,4,3]", "[6,3,3,3]", "[4,2,2,3]", "[3,3,3,3]"],
  // 검토 111(구석의 칸이라 다른 셋보다 쉬움)을 다른 셋과 같은 판단이 드는 자리로 바꾸었다.
  "rectangles-containing-two-cells": ["[6,5,2,1,5,2]", "[6,4,3,1,4,1]", "[5,5,2,3,3,5]", "[5,5,2,5,4,5]"],
  // 검토 152(공개 84와 같은 수)를 바꾸었다.
  "triangles-from-points-on-triangle-sides": ["[4,5,5]", "[3,4,6]", "[3,3,4]", "[3,5,6]"],
  "triangles-from-points-on-two-lines": ["[4,7]", "[6,3]", "[6,5]"],
  "monotone-digit-numbers": ["[false,5,1]"],
  "product-multiple-of-four": ["[11,3,4]", "[18,2,2]", "[13,3,3]", "[11,2,2]"],
  "twins-never-together": ["[6,5,5]"],
  // 검토 129 · 132(공개 88과 같은 셈)와 한 직선 위 6개 · 밖 5개(다른 갈래 117과 같은 셈)를 바꾸었다.
  "points-with-one-collinear-row": ["[true,12,7]", "[false,10,3]", "[true,12,3]", "[false,8,6]", "[true,10,5]", "[false,12,5]", "[true,9,7]", "[false,12,7]", "[true,6,4]"],
  "triangles-from-two-parallel-families": ["[3,2,3]", "[4,3,4]", "[3,2,5]", "[4,3,5]"],
  // 검토 141 ~ 143(같은 판단의 다섯을 넘는 묶음)과 나누는 경우가 하나뿐인 조건을 뺐다.
  "two-classes-at-least-t": ["[6,3,7,2]", "[7,3,6,2]", "[5,3,6,2]"],
  "mean-of-two-triples": ["[8,15]", "[9,19]", "[4,13]", "[1,13]"],
  "rectangles-not-squares-in-grid": ["[2,2]", "[5,4]", "[6,2]"],
  // 검토 157(잘못 읽어도 답이 나옴) — 첫 꼴을 «적어도 한 쌍»으로 바꾸어 조건을 다시 골랐다.
  "couples-by-gender": ["[false,6,3,2,4]", "[true,6,3,3,3]", "[false,8,4,3,2]", "[true,7,4,3,4]", "[false,7,2,2,3]", "[true,7,3,3,1]", "[false,5,2,2,2]", "[true,8,2,2,1]"],
  // 검토 163(몇 가지를 적어 보기만 해도 답이 남음)을, 몇 가지를 적어 보아도 보기 28 · 84 가 갈리지 않는 [14,6]으로
  // 바꾸었다([12,5]는 공개한 [10,3]과 자리 수 · 고를 수가 같다). 둘째 · 셋째는 그대로다.
  "no-two-consecutive-numbers": ["[14,6,3]", "[12,3,4]", "[9,4,1]"],
  "every-team-represented": ["[5,2,4,5]", "[5,3,5,5]", "[2,3,2,5]", "[6,3,3,4]", "[2,2,4,5]"],
  "pair-product-multiple-of-two-primes": ["[18,6]", "[17,15]", "[16,6]", "[20,15]"],
  "three-numbers-sum-multiple-of-three": ["[10,18]", "[1,18]", "[4,18]"],
  "choose-and-seat-children-apart": ["[3,6,2,3]", "[3,4,2,3]", "[3,5,2,3]", "[6,3,4,2]", "[4,6,2,3]"],
  "quadrilaterals-from-points-on-triangle-sides": ["[2,2,3]", "[3,4,5]", "[2,4,5]", "[3,4,4]"],
  "triangles-containing-center": ["[9]", "[15]", "[17]", "[7]"],
};

const NOT_REVIEWED = "검토하지 않은 조건";
const lock = (key: string, m: More<never>): More<never> => {
  const list = REVIEWED[key];
  if (!list) return m;
  const allowed = new Set(list);
  const test = (...args: never[]) =>
    (!allowed.has(JSON.stringify(args)) && NOT_REVIEWED) ||
    (m.test as ((...a: never[]) => string | false | null | undefined) | undefined)?.(...args);
  return { ...m, test } as More<never>;
};

/** 늘린 판의 모든 유형(공개 유형의 `more` · 새 구조)이 위 목록 안에서만 고르게 한다. */
export function reviewed303(x: HighExpansion): HighExpansion {
  return {
    ...x,
    more: Object.fromEntries(Object.entries(x.more).map(([k, m]) => [k, lock(k, m)])),
    extra: x.extra.map((s): HighSpec => (s.more ? ({ ...s, more: lock(s.key, s.more as More<never>) } as HighSpec) : s)),
  };
}
