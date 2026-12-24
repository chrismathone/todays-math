/**
 * HC10301 확장 판의 고정표(2026-12-24 결정 — 검토를 지난 문항을 다시 뽑지 않는다). 5897a2cb3 이 고른 조건을 인자 그대로
 * 적었다. 여기 있는 유형은 고르지 않고 이 조건을 이 차례로 쓴다(`More.pinned` — 고른 것이 표와 다르면 멈춘다).
 * 객관식 정답 번호는 차시 전체에서 함께 세어 고르므로(`places`), 다른 유형을 고치면 표가 없는 유형의 번호가 움직였다.
 * 검토에서 고칠 것이 나와 다시 고른 다섯 유형은 82ed494de 의 조건으로 맨 아래에 더했다(재검토 msg_292c18460805 통과).
 */
export const XK01_PINS: Readonly<Record<string, readonly (readonly unknown[])[]>> = {
  "multiples-of-two-numbers-up-to-n": [[0,160,9,11,1],[1,110,7,11,2],[2,80,4,14,3],[0,190,9,12,4],[1,70,3,4,5]],
  "common-divisors-of-two-numbers": [[0,100,2,7],[2,42,4,7],[1,112,3,4],[0,20,5,6],[2,104,3,4]],
  "product-of-two-naturals-ordered-pair": [[0,370],[0,400],[1,784],[0,486],[0,196]],
  "squares-in-board": [[0,6,3,3],[1,4,3,1],[2,8,6,2],[0,7,3,4],[1,4,4,5]],
  "three-dice-sum": [[0,6],[0,9],[1,6],[0,7],[0,10]],
  "sum-of-divisors-by-expansion": [[0,513],[1,252],[2,126],[0,560],[1,150]],
  "numbers-from-digits-up-to-bound": [[4,5,3,2],[3,3,3,3],[2,5,4,4],[4,4,3,1],[3,4,4,5]],
  "two-draws-sum-multiple-by-remainder": [[28,3],[23,4],[24,3],[17,5],[19,6]],
  "numbers-containing-a-digit": [[3,4,2],[5,3,4],[5,3,0],[4,4,1],[6,3,2]],
  "numbers-with-k-divisors-up-to-x": [[8,170,1],[4,30,2],[6,140,3],[8,140,4],[4,40,5]],
  "ball-passing-back-to-start": [[2,3,6],[1,4,5],[0,4,6],[2,4,7],[1,5,4]],
  "smallest-number-with-k-divisors": [[0,16],[1,12],[0,10],[0,28],[1,16]],
  "pairs-with-given-lcm": [[0,112,3],[1,18,1],[2,240,4],[0,225,5],[1,189,2]],
  "unit-fraction-sum-pairs": [[0,22],[2,51],[1,55],[0,54],[2,48]],
  "squares-on-lattice-points": [[0,5,5],[0,6,3],[1,5,4],[0,3,3],[0,6,4]],
  "solutions-of-difference-of-squares": [[2,128],[0,180],[1,88],[0,120],[1,36],[0,192],[1,80],[1,64]],
  "dice-sum-multiple-or-difference~2": [[7,1,2],[7,3,1],[3,2,3],[8,2,4],[3,4,5]],
  "rice-or-noodle-with-drink~2": [[2,3,2,1],[2,3,3,2],[3,2,4,3]],
  "coin-payment-methods~2": [[1,5,1],[2,5,2],[1,5,2]],
  "natural-pairs-below-line~2": [[1,2,8],[1,2,9],[2,3,9],[1,2,10],[2,3,10]],
  "divisors-not-multiple-of-k~2": [[8100,18],[450,15],[4200,20],[36,6],[1800,20]],
  "round-trip-through-other-town~2": [[2,5,2,4],[3,3,2,3],[3,4,2,4],[2,3,2,3],[3,4,2,5]],
  "three-digit-numbers-repeated-digits~2": [[4,2,4],[5,5,5],[6,2,2],[8,5,1],[7,2,3]],
  "two-reps-from-different-grades~2": [[2,3,3,4],[2,3,6,2],[2,6,5,5],[2,3,7,1],[2,7,4,3]],
  "distinct-payment-amounts~2": [[1,2,1],[1,2,2],[1,1,6],[1,2,3],[1,1,7]],
  "three-digit-digit-product~2": [[27]],
  "natural-triples-in-order-with-sum~2": [[15]],
  "dice-product-multiple-of-two-primes~2": [[2,10,1],[4,10,2],[2,15,1],[4,15,3]],
  "weighted-sum-natural-solutions~2": [[2,3,13,4],[2,3,15,5],[2,4,13,2],[2,4,15,3],[2,3,12,1]],
  "square-or-cube-divisors~2": [[250],[1458],[1250],[36450],[11250]],
  "grid-shortest-with-missing-street~2": [[2,3,[[0,2],[1,2]]],[2,4,[[0,3],[1,3]]],[3,4,[[1,0],[1,1]]],[4,4,[[0,1],[1,1]]],[5,3,[[1,0],[1,1]]]],
  "digit-sum-multiple-of-three~2": [[2,2]],
  "exact-amount-with-limited-coins~2": [[2,4,4,800]],
  "grid-avoid-point-with-missing-street~2": [[4,4,[[0,2],[1,2]],[1,3]],[3,4,[[1,1],[2,1]],[1,3]]],
  "dice-middle-compared~2": [["\\leq","<"]],
  "neighbouring-digits-close~2": [[4,3,2,4],[3,3,1,3],[5,4,2,5],[4,4,1,1],[6,3,2,2]],
  "stairs-step-or-skip~2": [[6,2,2,false,1],[7,2,2,false,1],[6,3,2,false,3],[7,2,3,false,1],[7,3,2,false,2]],
  "triangles-from-whole-numbers~2": [[10,true],[12,false],[11,true]],
  "dice-largest-minus-smallest~2": [[3,5]],
  // 82ed494de(둘째 묶음 검토 고침 뒤 재검토 통과)
  "painting-neighbouring-regions": [[2,4],[1,6],[2,5],[1,7]],
  "quadratic-coefficients-from-range": [[2,8],[1,6],[2,7],[1,8],[2,9],[1,9]],
  // 홀수 틀(3)의 [3,9] · [3,3] 은 상한을 하나 늘려도 답이 같아(n이 홀수) 짝수 n [3,6] · [3,8] 로 바꿨다 — 나머지 여덟은 그대로.
  "integer-pairs-absolute-inequality": [[2,8],[0,7],[3,6],[1,8],[2,4],[0,9],[3,8],[1,9],[2,6],[0,6]],
  "distinct-terms-of-expansion": [[0,2,3,3,2,1],[1,2,2,3,0,5],[0,2,3,4,2,2],[1,3,2,1,0,3],[0,3,3,4,2,4],[1,2,2,1,0,3]],
  "coefficient-pairs-by-root-signs": [[2,6,4,3],[1,7,8,4],[2,2,7,6],[1,5,6,2],[2,6,5,4],[1,6,7,4],[2,4,3,2],[1,6,5,5]],
};
