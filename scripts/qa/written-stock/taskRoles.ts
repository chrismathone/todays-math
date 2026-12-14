// Each role uses independent cues for the given relationship, the unknown,
// and the required reasoning. A role match is a review signal across family
// IDs and formats. It never proves the two tasks are equivalent by itself.
const roles: readonly [string, RegExp, RegExp, RegExp][] = [
  [
    "exterior-instead-of-interior",
    /정다각형.*외각.*내각/u,
    /변의 수|몇\s*각형/u,
    /대신|잘못|바꾸어\s*기록/u,
  ],
  [
    "trig-two-ground-angles",
    /밑각|지면|수평선/u,
    /높이.*길이|길이.*높이/u,
    /삼각비|tan|sin/u,
  ],
  [
    "intro-half-chord-order",
    /현.*수선|수선.*현/u,
    /현의 길이/u,
    /반지름.*(?:대소|길이의 합)|(?:대소|길이의 합).*반지름/u,
  ],
  [
    "repeated-digit-sum-interval",
    /순환마디|되풀이|반복/u,
    /숫자의 합|자리.*까지.*합/u,
    /소수점.*부터|제.*자리부터/u,
  ],
  [
    "missing-quartile-value",
    /상자그림.*상자.{0,5}길이/u,
    /복원|빠진|지워|\bx\b/u,
    /여덟|8개/u,
  ],
  [
    "reversed-decimal-places",
    /순환소수|순환마디/u,
    /분수.*(?:차|비교|더 큰)|(?:차|비교|더 큰).*분수/u,
    /맞바꾸|거꾸로|서로 바꾸/u,
  ],
  [
    "center-preserving-spread",
    /(?:추가|더해|옮겼|이동).*(?:평균|분산)|(?:평균|분산).*(?:추가|더해|옮겼|이동)/u,
    /분산.*표준편차|표준편차.*분산/u,
    /전후|추가 전|흩어|그대로/u,
  ],
  [
    "coefficient-disappears-nested",
    /일차항|문자항/u,
    /사라지|없어지|계수.{0,8}0/u,
    /A\s*-\s*\(B\s*-\s*C|괄호.*빼|빼.*빼/u,
  ],
  ["cylinder-drilled", /원기둥.*(?:관통|구멍|뚫)/u, /부피/u, /겉넓이|표면적/u],
  [
    "discount-preserves-min-profit",
    /원가.*정가|정가.*원가/u,
    /할인.*(?:최대|가장 많)|(?:최대|가장 많).*할인/u,
    /이익.*이상/u,
  ],
  [
    "count-integral-triangle-sides",
    /삼각형.*둘레|둘레.*삼각형/u,
    /최솟값.*최댓값|최댓값.*최솟값|몇 가지|길이의 개수/u,
    /자연수|정수/u,
  ],
  [
    "same-solution-ratio",
    /연립방정식|연립일차방정식/u,
    /계수|\$a\$/u,
    /해.*(?:비|:)|(?:비|:).*해/u,
  ],
  [
    "one-linear-cross-domain",
    /두.*양초|두.*초/u,
    /같아지는|같은.*(?:때|분|시각)/u,
    /길이.*(?:양수|0보다 크)|(?:양수|0보다 크).*길이/u,
  ],
  [
    "stopped-probability",
    /동전.*점수|점수.*동전/u,
    /(?:통과|성공|탈락).*확률/u,
    /즉시.*끝|기록.*(?:방법|확률)/u,
  ],
  [
    "probability-compares-replacement",
    /첫 (?:공|카드)|첫째.*뽑/u,
    /확률/u,
    /다시 넣.*넣지 않|돌려놓.*놓지 않/u,
  ],
  [
    "exclusive-independent-success",
    /두 사람|각자/u,
    /한 사람만.*(?:성공|확률)|(?:성공|확률).*한 사람만/u,
    /영향을 주지 않|독립/u,
  ],
  [
    "inverse-vertex-axis",
    /이차함수|포물선/u,
    /대칭축.*계수|대칭축.*\$a\$|대칭축.*[차관]수/u,
    /두 점.*(?:같은|대칭)|(?:같은|대칭).*두 점/u,
  ],
];

export function taskRoles(content: string): readonly string[] {
  const statement = content.replace(/\s+/gu, " ");
  return roles.flatMap(([role, givens, unknown, inference]) =>
    givens.test(statement) &&
    unknown.test(statement) &&
    inference.test(statement)
      ? [role]
      : [],
  );
}
