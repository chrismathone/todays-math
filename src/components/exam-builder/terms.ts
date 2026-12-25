/**
 * 시험지 만들기의 낱말 — 과목마다 범위의 세 단계와 «한 시험지에 하나만»의 단위를 부르는 이름이 다르다. 출처가 말하지 않으면 수학의
 * 낱말이다. 화면의 짜임과 규칙은 과목이 같이 쓴다.
 */
export interface ExamTerms {
  /** 범위의 세 단계 */
  group: string;
  detail: string;
  lesson: string;
  /** «3차시 선택» 의 셈말 */
  lessonCounter: string;
  /** 검토 순서표의 범위 칸 */
  itemHeading: string;
  /** 검토 정렬 «○○ 순» */
  order: string;
  /** 한 시험지에 하나만 담는 단위 — `familyId` 가 같은 것 */
  family: string;
  /** 그 단위 안의 다른 문항을 부르는 말 */
  sibling: string;
}

export const MATH_EXAM_TERMS: ExamTerms = {
  group: "학년·과정",
  detail: "단원",
  lesson: "차시",
  lessonCounter: "차시",
  itemHeading: "유형명·차시",
  order: "단원",
  family: "문항류",
  sibling: "변형",
};

/** 한글 낱말의 조사 — «차시를» · «유형을» */
export const withParticle = (
  word: string,
  [closed, open]: readonly [string, string],
) => word + ((word.charCodeAt(word.length - 1) - 0xac00) % 28 ? closed : open);
