/**
 * 고등 차시 · 공식 성취기준 · 내부 개념을 잇는 조회처.
 *
 * 초3~중3의 개념은 개념 백지 은행이 원천이다. 고등은 그 은행에 없으므로 여기에서만 정한다.
 * 차시 이름과 코드는 교육과정 시드를 따르고 `highReasoningRegistry.test.ts`가 시드와 대조한다.
 * 이 파일에 차시가 있다는 것은 문항이 있다거나 교사에게 공개한다는 뜻이 아니다.
 */
export type HighCourse = "공통수학1";
/** 연결 후보와 범위 정밀검토. 유형을 등록하는 차시는 linked여야 한다. */
export type HighScope = "linked" | "review";
export type HighLesson = {
  code: string;
  course: HighCourse;
  chapter: string;
  section: string;
  /** 교육부 고시 제2022-33호 별책 8의 코드. 문장은 저장소에 옮기지 않는다. */
  standards: readonly string[];
  scope: HighScope;
};
export type HighConcept = { id: string; section: string; term: string };

type Row = readonly [section: string, standards: string, scope?: "review"];
const chapters: readonly (readonly [string, readonly Row[]])[] = [
  [
    "1. 다항식",
    [
      ["다항식의 덧셈과 뺄셈", "01-01"],
      ["다항식의 곱셈", "01-01"],
      ["곱셈공식", "01-01"],
      ["곱셈공식의 변형", "01-01"],
      ["다항식의 나눗셈(1)", "01-01"],
      ["다항식의 나눗셈(2)", "01-01"],
      ["항등식", "01-02"],
      ["다항식의 나눗셈과 항등식", "01-02"],
      ["나머지와 인수정리(1)", "01-02"],
      ["나머지와 인수정리(2)", "01-02"],
      ["인수분해", "01-03"],
      ["복잡한 식의 인수분해(1)", "01-03"],
      ["복잡한 식의 인수분해(2)", "01-03"],
    ],
  ],
  [
    "2. 방정식과 부등식",
    [
      ["복소수", "02-01"],
      ["복소수의 연산", "02-01"],
      ["켤레복소수의 성질", "02-01"],
      ["i의 거듭제곱", "02-01"],
      ["음수의 제곱근", "02-01"],
      ["이차방정식", "02-02"],
      ["절댓값(가우스) 기호를 포함한 방정식", "02-02", "review"],
      ["이차방정식의 판별식", "02-02"],
      ["이차방정식의 근과 계수의 관계", "02-03"],
      ["이차방정식의 식 구하기", "02-03"],
      ["이차방정식과 이차함수의 관계", "02-04 02-05"],
      ["이차함수의 최대·최소(1)", "02-06"],
      ["이차함수의 최대·최소(2)", "02-06"],
      ["삼차방정식과 사차방정식(1)", "02-07"],
      ["삼차방정식과 사차방정식(2)", "02-07"],
      ["삼차방정식의 근의 조건", "02-07", "review"],
      ["삼차방정식의 근과 계수의 관계", "02-07", "review"],
      ["허근의 성질 x³=1,x³=-1", "02-07 02-01"],
      ["미지수가 2개인 연립이차방정식(1)", "02-08"],
      ["미지수가 2개인 연립이차방정식(2)", "02-08"],
      ["인수분해가 되지 않는 연립이차방정식", "02-08"],
      ["부정방정식", "02-08", "review"],
      ["일차부등식, 연립일차부등식(1)", "02-09"],
      ["연립일차부등식(2)", "02-09"],
      ["절댓값 기호를 포함한 일차부등식", "02-10"],
      ["이차부등식", "02-11"],
      ["절댓값(가우스) 기호를 포함한 이차부등식", "02-11", "review"],
      ["이차부등식의 해의 조건", "02-11"],
      ["제한된 범위에서 항상 성립하는 이차부등식", "02-11"],
      ["연립이차부등식", "02-11"],
      ["이차방정식의 실근의 부호", "02-03 02-11"],
      ["이차방정식의 실근의 위치", "02-04 02-11"],
    ],
  ],
  [
    "3. 경우의 수",
    [
      ["경우의 수", "03-01"],
      ["순열", "03-02"],
      ["조합", "03-03"],
      ["조 나누기", "03-03"],
    ],
  ],
  [
    "4. 행렬",
    [
      ["행렬", "04-01"],
      ["행렬의 덧셈, 뺄셈과 실수배", "04-02"],
      ["행렬의 곱셈", "04-02"],
      ["행렬의 곱셈의 성질", "04-02"],
    ],
  ],
];

const pad = (n: number) => String(n).padStart(2, "0");
export const HIGH_LESSONS: readonly HighLesson[] = chapters.flatMap(
  ([chapter, rows], c) =>
    rows.map(([section, standards, scope], i) => ({
      code: `HC1${pad(c + 1)}${pad(i + 1)}`,
      course: "공통수학1" as const,
      chapter,
      section,
      standards: standards.split(" ").map((s) => `10공수1-${s}`),
      scope: scope ?? "linked",
    })),
);
const byCode = new Map(HIGH_LESSONS.map((l) => [l.code, l]));
export function highLesson(code: string): HighLesson {
  const lesson = byCode.get(code);
  if (!lesson) throw Error(`등록되지 않은 고등 차시입니다. ${code}`);
  return lesson;
}
export const highLessonKey = (l: HighLesson) =>
  [l.course, l.chapter, l.section].join("::");

/** 등록한 유형이 쓰는 핵심 개념만 둔다. 차시를 구현할 때 함께 늘린다. */
const terms: Readonly<Record<string, readonly string[]>> = {
  HC10101: [
    "다항식의 정리",
    "다항식의 덧셈과 뺄셈",
    "다항식의 덧셈에 대한 성질",
    "다항식의 차수와 계수",
  ],
  HC10102: [
    "다항식의 곱셈",
    "전개식에서 특정한 항의 계수",
    "다항식의 곱셈에 대한 성질",
    "곱의 차수",
  ],
  HC10103: [
    "세 항의 합의 제곱",
    "합과 차의 세제곱",
    "세제곱의 합과 차를 만드는 곱",
    "세 문자의 세제곱에 관한 곱셈공식",
    "공통부분을 치환한 전개",
    "세 일차식의 곱",
  ],
  HC10104: [
    "두 수의 합과 곱을 이용한 변형",
    "세제곱의 합과 차의 변형",
    "역수의 합의 변형",
    "세 수의 합과 곱을 이용한 변형",
  ],
  HC10107: ["항등식", "수치대입법", "서로 같은 두 다항식"],
  HC10110: ["나머지정리", "인수정리", "이차 이상의 식으로 나눈 나머지"],
  HC10215: ["치환을 이용한 사차방정식의 풀이", "사차방정식의 실근의 개수"],
  HC10208: ["판별식"],
  HC10209: ["이차방정식의 근과 계수의 관계"],
  HC10226: ["이차부등식의 해"],
  HC10230: ["연립이차부등식", "연립이차부등식의 정수인 해"],
  HC10301: ["합의 법칙", "곱의 법칙"],
  HC10303: ["조합", "조건이 있는 조합의 수"],
  HC10304: ["조를 나누는 경우의 수", "인원이 같은 조의 구별"],
  HC10402: ["행렬의 실수배", "서로 같은 행렬"],
  HC10403: ["행렬의 곱셈"],
  HC10404: ["행렬의 곱셈에서 교환법칙", "단위행렬"],
};
export const HIGH_CONCEPTS: readonly HighConcept[] = Object.entries(
  terms,
).flatMap(([code, names]) =>
  names.map((term, i) => ({
    id: `h1-${code.slice(3, 5)}-${code.slice(5)}-c${i + 1}`,
    section: highLessonKey(highLesson(code)),
    term,
  })),
);

export function highConceptsOfCourse(
  course: string,
): readonly HighConcept[] | undefined {
  return course === "공통수학1" ? HIGH_CONCEPTS : undefined;
}
