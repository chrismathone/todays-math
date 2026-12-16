import { CURRICULUM_UNITS } from "../../../../prisma/seed-data/units";

export const CURRICULUM_CONTENT_DOMAINS = [
  "number",
  "change_relation",
  "shape_measure",
  "data_possibility",
] as const;

export type CurriculumContentDomain =
  (typeof CURRICULUM_CONTENT_DOMAINS)[number];

type UnitIdentity = { grade: string; chapter: string; section: string };
type ChapterDomain =
  | CurriculumContentDomain
  | Readonly<Record<string, CurriculumContentDomain | undefined>>;

// 2022 개정 수학과 교육과정(교육부 고시 제2022-33호 별책 8)의 내용 영역으로
// 시드 차시를 분류한다. 단원명에 포함된 번호와 표기는 Unit 원문을 따른다.
const CHAPTER_DOMAINS: Readonly<
  Record<
    string,
    Readonly<Record<string, ChapterDomain | undefined>> | undefined
  >
> = {
  초3: {
    "1-1 덧셈과 뺄셈": "number",
    "1-2 평면도형": "shape_measure",
    "1-3 나눗셈": "number",
    "1-4 곱셈": "number",
    "1-5 길이와 시간": "shape_measure",
    "1-6 분수와 소수": "number",
    "2-1 곱셈": "number",
    "2-2 나눗셈": "number",
    "2-3 원": "shape_measure",
    "2-4 분수": "number",
    "2-5 들이와 무게": "shape_measure",
    "2-6 그림그래프": "data_possibility",
  },
  초4: {
    "1-1 큰 수": "number",
    "1-2 각도": "shape_measure",
    "1-3 곱셈과 나눗셈": "number",
    "1-4 평면도형의 이동": "shape_measure",
    "1-5 막대그래프": "data_possibility",
    "1-6 규칙 찾기": "change_relation",
    "2-1 분수의 덧셈과 뺄셈": "number",
    "2-2 삼각형": "shape_measure",
    "2-3 소수의 덧셈과 뺄셈": "number",
    "2-4 사각형": "shape_measure",
    "2-5 꺾은선그래프": "data_possibility",
    "2-6 다각형": "shape_measure",
  },
  초5: {
    "1-1 자연수의 혼합 계산": "number",
    "1-2 약수와 배수": "number",
    "1-3 대응 관계": "change_relation",
    "1-4 약분과 통분": "number",
    "1-5 분수의 덧셈과 뺄셈": "number",
    "1-6 다각형의 둘레와 넓이": "shape_measure",
    "2-1 수의 범위와 어림하기": "number",
    "2-2 분수의 곱셈": "number",
    "2-3 합동과 대칭": "shape_measure",
    "2-4 소수의 곱셈": "number",
    "2-5 직육면체": "shape_measure",
    "2-6 평균과 가능성": "data_possibility",
  },
  초6: {
    "1-1 분수의 나눗셈": "number",
    "1-2 각기둥과 각뿔": "shape_measure",
    "1-3 소수의 나눗셈": "number",
    "1-4 비와 비율": "change_relation",
    "1-5 여러 가지 그래프": "data_possibility",
    "1-6 직육면체의 겉넓이와 부피": "shape_measure",
    "2-1 분수의 나눗셈": "number",
    "2-2 소수의 나눗셈": "number",
    "2-3 공간과 입체": "shape_measure",
    "2-4 비례식과 비례배분": "change_relation",
    "2-5 원의 둘레와 넓이": "shape_measure",
    "2-6 원기둥, 원뿔, 구": "shape_measure",
  },
  중1: {
    "1. 소인수분해": "number",
    "2. 정수와 유리수": "number",
    "3. 방정식": "change_relation",
    "4. 그래프와 비례": "change_relation",
    "5. 기본 도형": "shape_measure",
    "6. 평면도형": "shape_measure",
    "7. 입체도형": "shape_measure",
    "8. 통계": "data_possibility",
  },
  중2: {
    "1. 수와 식": {
      "유리수와 소수": "number",
      순환소수: "number",
      "순환소수의 분수 표현": "number",
      "순환소수를 포함한 식의 계산": "number",
      지수법칙: "change_relation",
      "단항식의 곱셈과 나눗셈": "change_relation",
      "다항식의 덧셈과 뺄셈": "change_relation",
      "다항식의 곱셈과 나눗셈": "change_relation",
    },
    "2. 부등식": "change_relation",
    "3. 방정식": "change_relation",
    "4. 함수": "change_relation",
    "5. 도형의 성질": "shape_measure",
    "6. 도형의 닮음": "shape_measure",
    "7. 닮음의 활용": "shape_measure",
    "8. 피타고라스 정리": "shape_measure",
    "9. 확률": "data_possibility",
  },
  중3: {
    "1. 실수와 그 계산": "number",
    "2. 다항식의 곱셈과 인수분해": "change_relation",
    "3. 이차방정식": "change_relation",
    "4. 이차함수": "change_relation",
    "5. 삼각비": "shape_measure",
    "6. 원의 성질": "shape_measure",
    "7. 통계": "data_possibility",
  },
};

function unitKey({ grade, chapter, section }: UnitIdentity): string {
  return JSON.stringify([grade, chapter, section]);
}

// Index only canonical lessons, even when every lesson in a chapter shares a domain.
const domainsByUnit = new Map<string, CurriculumContentDomain>();
for (const unit of CURRICULUM_UNITS) {
  const chapter = CHAPTER_DOMAINS[unit.grade]?.[unit.chapter];
  const domain =
    typeof chapter === "string" ? chapter : chapter?.[unit.section];
  if (domain !== undefined) domainsByUnit.set(unitKey(unit), domain);
}

export function curriculumContentDomain(
  unit: UnitIdentity,
): CurriculumContentDomain | null {
  return domainsByUnit.get(unitKey(unit)) ?? null;
}
