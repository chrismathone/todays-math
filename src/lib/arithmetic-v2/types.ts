/** Frozen integration contract for the grade arithmetic expansion (2026-10-14).
 * V1 stays readable and unchanged. These definitions are deterministic, finite
 * domains of direct calculation practice. Unit coverage includes equation solving
 * and function calculations (owner direction, 2026-10-15).
 */
export const ARITHMETIC_SCHOOL_GRADES = [
  "초1",
  "초2",
  "초3",
  "초4",
  "초5",
  "초6",
  "중1",
  "중2",
  "중3",
] as const;
/** 고등은 학년이 아니라 과목으로 고른다. 이름은 단원 시드(`units.ts`)의 과목명과 같다. */
export const ARITHMETIC_HIGH_SUBJECTS = [
  "공통수학1",
  "공통수학2",
  "대수",
  "미적분1",
  "미적분2",
  "확률과 통계",
  "기하",
] as const;
/** 화면에서 고르는 차례이자 목록의 차례. */
export const ARITHMETIC_GRADES = [
  ...ARITHMETIC_SCHOOL_GRADES,
  ...ARITHMETIC_HIGH_SUBJECTS,
] as const;
export type ArithmeticGrade = (typeof ARITHMETIC_GRADES)[number];
/**
 * 유형이 있는 학년 · 과목. 카탈로그를 받지 않는 화면(기초 연산)이 고르는 목록이다.
 * 과목을 열 때 여기에 더한다 — 카탈로그와 다르면 `arithmeticHighDefinitions.test.ts` 가 운다.
 */
export const ARITHMETIC_OPEN_GRADES: readonly ArithmeticGrade[] = [
  ...ARITHMETIC_SCHOOL_GRADES,
  "공통수학1",
  "공통수학2",
  "대수",
  "미적분1",
  "미적분2",
  "기하",
  "확률과 통계",
];
export function isArithmeticHighSubject(grade: string): boolean {
  return (ARITHMETIC_HIGH_SUBJECTS as readonly string[]).includes(grade);
}
export type ArithmeticStrand =
  | "자연수"
  | "분수"
  | "소수"
  | "정수·유리수"
  | "문자식"
  | "근호"
  | "도형"
  | "측정"
  | "비와 비율"
  | "방정식·부등식"
  | "함수"
  | "자료·확률"
  | "복소수"
  | "행렬"
  | "지수·로그"
  | "삼각함수"
  | "수열"
  | "극한"
  | "미분"
  | "적분"
  | "도형의 방정식"
  | "집합·명제"
  | "이차곡선"
  | "공간도형"
  | "벡터";
export type ArithmeticCurriculum = {
  /** 고등 과목은 학교마다 여는 학기가 달라 `null` 이다. */
  semester: 1 | 2 | null;
  unit: string;
  prerequisite?: string;
};
export type ArithmeticV2Prompt =
  | {
      layout: "vertical";
      operator: "+" | "-" | "×";
      left: number;
      right: number;
      instruction?: string;
    }
  | {
      layout: "math";
      text: string;
      latex: string;
      instruction?: string;
      /** Frozen SVG in the sheet's figures pack; only catalog examples use bundled assets. */
      figureId?: string;
      /** Unit printed beside the answer blank; omitted legacy angle figures use degrees. */
      answerUnit?: string;
    };
/** Canonical exact values are integer strings, never floating-point estimates.
 * integer=[value]; rational=[numerator,positiveDenominator] reduced;
 * decimal=[coefficient,scale]; remainder=[quotient,remainder];
 * polynomial/surd use the defining family's documented ordered normal form.
 * complex=[reN,reD,imN,imD], both reduced (고등);
 * matrix=[rows,columns,...n,d]; interval and expression use the defining
 * family's documented normal form.
 * text/latex are answer-only display, with no solution or worked steps.
 */
export type ArithmeticV2Answer = {
  kind:
    | "integer"
    | "rational"
    | "decimal"
    | "remainder"
    | "polynomial"
    | "surd"
    | "complex"
    | "matrix"
    | "interval"
    | "expression";
  exact: string[];
  text: string;
  latex: string;
};
export type ArithmeticV2Candidate = {
  /** Small exact integer parameters; the domain index maps to these uniquely. */
  parameters: number[];
  prompt: ArithmeticV2Prompt;
  answer: ArithmeticV2Answer;
};
export type ArithmeticV2Definition = {
  id: string;
  grade: ArithmeticGrade;
  strand: ArithmeticStrand;
  title: string;
  description: string;
  labels: string[];
  /** School unit placement; optional on immutable legacy family definitions. */
  curriculum?: ArithmeticCurriculum;
  /** Authored mixed prose/math, rendered with wrapping; saved candidates stay unchanged. */
  promptPresentation?: "prose";
  /** Rank only within this explicit arithmetic family. */
  rankGroup: string;
  /** Exact count of unique tasks. No arbitrary capacity or random retries. */
  domainSize: number;
  /** Must reject noninteger/out-of-range indexes. No randomness or I/O. */
  problemAt(index: number): ArithmeticV2Candidate;
  /** Independent numeric/normal-form verification; must not call problemAt. */
  verify(candidate: ArithmeticV2Candidate): boolean;
};
export type ArithmeticV2CatalogEntry = Omit<
  ArithmeticV2Definition,
  "problemAt" | "verify"
> & {
  curriculum: ArithmeticCurriculum;
  example: ArithmeticV2Prompt;
  defaultCount: number;
};
