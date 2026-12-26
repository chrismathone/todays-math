/**
 * 고등 과목의 표. 과목 하나가 한 줄이다 — 새 과목(대수 · 미적분1 · 확률과 통계 · 미적분2 · 기하)은 이 표에 줄 하나와
 * 차시 표 파일 하나(`courses/<과목>.ts`)를 더해 받는다. 이 파일은 아무것도 부르지 않는다(가장 아래 층).
 *
 * 공통수학1 의 값은 이 표가 생기기 전과 글자까지 같다(유형 ID `h1-…` · 개념 ID · 묶음 열쇠 · 명부의 판 이름).
 */
export type CourseContentDomain = "number" | "change_relation" | "shape_measure" | "data_possibility";
export type HighCourseInfo = {
  /** 교육과정 시드의 `grade` */
  course: string;
  /** 차시 코드의 머리(시드의 `problemCode` 학년 자리). 뒤에 대단원 두 자리 · 차시 두 자리가 붙는다. */
  code: string;
  /** 유형 · 개념 ID 의 머리. `h1-short-0103-…` · `reasoning-h1-0103-…` · `h1-01-03-c1` */
  id: string;
  /** 교육부 고시 제2022-33호 별책 8 의 성취기준 코드 머리 */
  standard: string;
  /** 대단원(번호를 뗀 이름) → 문제은행의 네 내용 영역. 공식 대단원은 메타데이터의 `courseArea`에 그대로 남는다. */
  domains: Readonly<Record<string, CourseContentDomain>>;
  /**
   * 뒤 과목과 공식 범위 밖의 말(`gradeScope.ts`). 이 과목과 앞 과목에서 배우는 말은 연다. 열쇠말 검사는 멈추는
   * 조건일 뿐 범위의 증거가 아니다.
   */
  beyond: RegExp;
  /** 좌표평면에서 도형의 길이 · 넓이를 구하는 문제를 내는 과목인가(초 · 중의 D-100(3) 막음을 풀지). */
  coordinatePlane: boolean;
  /**
   * 한 판으로 만드는 과목(공통수학2 부터)의 유형 하나당 문항 수. 공통수학1 은 공개한 판(유형마다 조건을 손으로 적은
   * `args`)과 확장 판(`x1`)이 따로 있어 이 값을 쓰지 않는다.
   */
  perType?: number;
  /**
   * 한 판으로 만드는 과목의 저작 폴더(`src/lib/examStudy/families/high/<폴더>/<차시 코드>/`). 차시마다 폴더 하나이고
   * 모음 파일은 `scaffold-course.ts`가 만든다.
   */
  folder?: string;
  /**
   * 한 판으로 만드는 과목의 차시 하나당 바라는 문항 수(유형 서른 안팎 × 열 — 어림이다). 채워야 하는 수가 아니다:
   * 기준을 다 지키고 모자라면 나온 수에서 멈추고 까닭을 적는다. 시험은 막지 않고 모자란 수만 보고한다.
   */
  perLesson?: number;
  /** 결정적인 판단이 같은 유형 묶음(`HighSpec.bundle`) 하나의 문항 상한 */
  perBundle?: number;
};

/** 뒤 과목(대수 · 미적분 · 확률과 통계 · 기하)의 말. 공통수학1 · 2 가 함께 막는다. */
const LATER =
  "미분계수|도함수|부정적분|정적분|코사인법칙|사인법칙|삼각함수|등차수열|등비수열|수학적 귀납법|이항정리|중복순열|중복조합|원순열|지수함수|로그함수|조건부확률|이차곡선|포물선의 초점|타원|쌍곡선|벡터|정사영|역행렬|행렬식|고유값|케일리|가우스 기호";
const LATER_TEX = "pmod|bmod|mod|log|binom|sum|prod|int|lim|det|sin|cos|tan|vec";

export const HIGH_COURSE_TABLE: readonly HighCourseInfo[] = [
  {
    course: "공통수학1",
    code: "HC1",
    id: "h1",
    standard: "10공수1",
    domains: {
      다항식: "change_relation",
      "방정식과 부등식": "change_relation",
      "경우의 수": "data_possibility",
      행렬: "number",
    },
    // 공통수학1에서 배우는 말은 열고, 뒤 과목과 공식 범위 밖의 말만 막는다. 공통수학2 의 말(명제 · 함수)도 막는다.
    // 행렬은 행과 열이 각각 2 이하인 곱셈까지이며 역행렬과 행렬식은 없다.
    // 🔴 공개한 문항이 이 검사를 지나 나갔다 — 말을 더하면 공개한 유형이 멈출 수 있어 표가 생기기 전 그대로 둔다.
    beyond:
      /필요충분조건|필요조건|충분조건|대우|귀류법|합성함수|유리함수|무리함수|미분계수|도함수|부정적분|정적분|코사인법칙|사인법칙|삼각함수|등차수열|등비수열|수학적 귀납법|이항정리|중복순열|중복조합|원순열|역행렬|행렬식|고유값|케일리|가우스 기호|\\(?:pmod|bmod|mod|log|binom|sum|prod|int|lim|det|sin|cos|tan)\b/,
    coordinatePlane: false,
  },
  {
    course: "공통수학2",
    code: "HC2",
    id: "h2",
    standard: "10공수2",
    // 2022 개정 내용 체계의 네 영역에 잇는다: 도형의 방정식은 «도형과 측정», 함수와 그래프는 «변화와 관계»,
    // 집합과 명제는 «수와 연산»(집합 · 명제는 수 체계와 논리의 바탕). 🔴 집합과 명제의 영역은 리드 확인 전이다.
    domains: {
      "도형의 방정식": "shape_measure",
      "집합과 명제": "number",
      "함수와 그래프": "change_relation",
    },
    beyond: new RegExp(`${LATER}|\\\\(?:${LATER_TEX})\\b`),
    coordinatePlane: true,
    perType: 10,
    perLesson: 300,
    perBundle: 40,
    folder: "common2",
  },
];

const byName = new Map(HIGH_COURSE_TABLE.map((c) => [c.course, c]));
const byCode = new Map(HIGH_COURSE_TABLE.map((c) => [c.code, c]));
export function highCourse(course: string): HighCourseInfo {
  const c = byName.get(course);
  if (!c) throw Error(`등록되지 않은 고등 과목입니다. ${course}`);
  return c;
}
/** 차시 코드(`HC20103`)의 과목. 코드 머리는 모두 세 글자다. */
export function courseOfLesson(lesson: string): HighCourseInfo {
  const c = byCode.get(lesson.slice(0, 3));
  if (!c) throw Error(`등록되지 않은 고등 차시입니다. ${lesson}`);
  return c;
}
