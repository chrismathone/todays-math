import {
  ARITHMETIC_GRADES,
  type ArithmeticGrade,
  type ArithmeticV2CatalogEntry,
} from "../types";

/** Textbook table-of-contents order (owner request, 2026-10-16: the catalog
 * listed types in registration order, so 삼각비 sat on three different pages).
 * Unit names are the catalog's own; a unit missing here sorts after the known
 * ones of its semester, in first-appearance order, so nothing disappears.
 */
const UNIT_ORDER: Readonly<
  Partial<
    Record<ArithmeticGrade, readonly [readonly string[], readonly string[]]>
  >
> = {
  초1: [
    ["9까지의 수", "여러 가지 모양", "덧셈과 뺄셈", "비교하기", "50까지의 수"],
    [
      "100까지의 수",
      "덧셈과 뺄셈(1)",
      "여러 가지 모양",
      "덧셈과 뺄셈(2)",
      "시계 보기와 규칙 찾기",
      "덧셈과 뺄셈(3)",
    ],
  ],
  초2: [
    [
      "세 자리 수",
      "여러 가지 도형",
      "덧셈과 뺄셈",
      "길이 재기",
      "분류하기",
      "곱셈",
    ],
    [
      "네 자리 수",
      "곱셈구구",
      "길이 재기",
      "시각과 시간",
      "표와 그래프",
      "규칙 찾기",
    ],
  ],
  초3: [
    ["덧셈과 뺄셈", "평면도형", "나눗셈", "곱셈", "길이와 시간", "분수와 소수"],
    ["곱셈", "나눗셈", "원", "분수", "들이와 무게", "자료의 정리"],
  ],
  초4: [
    [
      "큰 수",
      "각도",
      "곱셈과 나눗셈",
      "평면도형의 이동",
      "막대그래프",
      "규칙 찾기",
    ],
    [
      "분수의 덧셈과 뺄셈",
      "삼각형",
      "소수의 덧셈과 뺄셈",
      "사각형",
      "꺾은선그래프",
      "다각형",
    ],
  ],
  초5: [
    [
      "자연수의 혼합 계산",
      "약수와 배수",
      "규칙과 대응",
      "약분과 통분",
      "분수의 덧셈과 뺄셈",
      "다각형의 둘레와 넓이",
    ],
    [
      "수의 범위와 어림하기",
      "분수의 곱셈",
      "합동과 대칭",
      "소수의 곱셈",
      "직육면체",
      "평균과 가능성",
    ],
  ],
  초6: [
    [
      "분수의 나눗셈",
      "각기둥과 각뿔",
      "소수의 나눗셈",
      "비와 비율",
      "여러 가지 그래프",
      "직육면체의 겉넓이와 부피",
    ],
    [
      "분수의 나눗셈",
      "소수의 나눗셈",
      "공간과 입체",
      "비례식과 비례배분",
      "원의 둘레와 넓이",
      "원기둥, 원뿔, 구",
    ],
  ],
  중1: [
    [
      "소인수분해",
      "정수와 유리수",
      "문자와 식",
      "일차방정식",
      "그래프와 비례관계",
    ],
    [
      "기본 도형",
      "작도와 합동",
      "평면도형의 성질",
      "입체도형의 성질",
      "자료의 정리와 해석",
    ],
  ],
  중2: [
    [
      "유리수와 순환소수",
      "식의 계산",
      "일차부등식",
      "연립일차방정식",
      "일차함수의 그래프",
      "일차함수와 일차방정식의 관계",
    ],
    [
      "삼각형과 사각형의 성질",
      "도형의 닮음",
      "피타고라스 정리",
      "확률과 그 기본 성질",
    ],
  ],
  중3: [
    [
      "제곱근과 실수",
      "다항식의 곱셈과 인수분해",
      "이차방정식",
      "이차함수와 그래프",
    ],
    ["삼각비", "원의 성질", "통계"],
  ],
};

/** 고등은 학기가 없다 — 과목 안의 단원 차례만 있다. */
const HIGH_UNIT_ORDER: Readonly<
  Partial<Record<ArithmeticGrade, readonly string[]>>
> = {
  공통수학1: [
    "다항식의 연산",
    "항등식과 나머지정리",
    "인수분해",
    "복소수",
    "이차방정식",
    "이차방정식과 이차함수",
    "여러 가지 방정식",
    "여러 가지 부등식",
    "순열과 조합",
    "행렬",
  ],
  공통수학2: [
    "평면좌표",
    "직선의 방정식",
    "원의 방정식",
    "도형의 이동",
    "집합",
    "집합의 연산",
    "명제와 조건",
    "절대부등식",
    "함수",
    "합성함수와 역함수",
    "유리식과 유리함수",
    "무리식과 무리함수",
  ],
  "확률과 통계": [
    "중복순열",
    "같은 것이 있는 순열",
    "중복조합",
    "이항정리",
    "이항계수의 성질",
    "시행과 사건",
    "확률의 뜻",
    "확률의 덧셈정리와 여사건의 확률",
    "조건부확률",
    "확률의 곱셈정리",
    "사건의 독립과 종속",
    "독립시행의 확률",
    "확률변수와 확률분포",
    "이산확률변수",
    "연속확률변수",
    "이항분포",
    "정규분포",
    "모평균과 표본평균",
    "모평균의 추정",
    "모비율의 추정",
  ],
  기하: [
    "포물선",
    "타원",
    "쌍곡선",
    "이차곡선과 직선",
    "공간도형과 정사영",
    "공간좌표",
    "구의 방정식",
    "벡터의 연산",
    "벡터의 성분",
    "벡터의 내적",
    "직선과 평면의 방정식",
  ],
  대수: [
    "지수",
    "로그",
    "지수함수와 로그함수",
    "지수방정식과 지수부등식",
    "로그방정식과 로그부등식",
    "삼각함수",
    "삼각함수의 그래프",
    "사인법칙과 코사인법칙",
    "등차수열과 등비수열",
    "수열의 합",
    "수열의 귀납적 정의",
  ],
  미적분1: [
    "함수의 극한",
    "함수의 연속",
    "미분계수와 도함수",
    "접선의 방정식과 평균값 정리",
    "함수의 증가와 감소, 극대와 극소",
    "방정식과 부등식에의 활용",
    "속도와 가속도",
    "부정적분",
    "정적분",
    "정적분의 활용",
  ],
  미적분2: [
    "수열의 극한",
    "급수",
    "지수함수와 로그함수의 미분",
    "삼각함수의 덧셈정리",
    "삼각함수의 미분",
    "여러 가지 미분법",
    "접선의 방정식",
    "함수의 극대와 극소",
    "방정식과 부등식에의 활용",
    "속도와 가속도",
    "여러 가지 적분법",
    "정적분",
    "정적분의 활용",
  ],
};

type Placed = Pick<ArithmeticV2CatalogEntry, "grade" | "curriculum">;

/** Stable sort by grade, semester, textbook unit order, then original order. */
export function sortArithmeticCatalog<T extends Placed>(
  types: readonly T[],
): T[] {
  const firstSeen = new Map<string, number>();
  types.forEach((type, index) => {
    const key = `${type.grade}:${type.curriculum.semester}:${type.curriculum.unit}`;
    if (!firstSeen.has(key)) firstSeen.set(key, index);
  });
  const rank = (type: T): [number, number, number, number] => {
    const { semester, unit } = type.curriculum;
    const known =
      (semester === null
        ? HIGH_UNIT_ORDER[type.grade]
        : UNIT_ORDER[type.grade]?.[semester - 1]) ?? [];
    const position = known.indexOf(unit);
    return [
      ARITHMETIC_GRADES.indexOf(type.grade),
      semester ?? 0,
      position >= 0 ? position : known.length,
      position >= 0 ? 0 : firstSeen.get(`${type.grade}:${semester}:${unit}`)!,
    ];
  };
  return types
    .map((type, index) => ({ type, index, rank: rank(type) }))
    .sort((a, b) => {
      for (let i = 0; i < 4; i++)
        if (a.rank[i] !== b.rank[i]) return a.rank[i] - b.rank[i];
      return a.index - b.index;
    })
    .map((entry) => entry.type);
}
