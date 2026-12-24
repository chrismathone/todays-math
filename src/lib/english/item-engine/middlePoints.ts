/**
 * 문항 엔진의 어법 규칙이 중학교의 어느 학년 · 단원에서 배우는 것인가. 표에 없는 규칙(분사구문 · 가정법 · 도치 …)은 고등학교에서
 * 배우므로 중학교 글에서는 정답으로도 밑줄로도 쓰지 않는다. 단원 이름은 기출분석의 단원표(`ENGLISH_TOPICS`)의 것이다.
 */
import { MIDDLE_GRADES, type MiddleGrade } from "../passage-engine/types";
import { hitsBy } from "./grammar";
import { EVERY_RULE } from "./grammarMiddle";
import { sentenceSpans } from "./passage";

const TO_INFINITIVE = "to부정사 (명사적·형용사적·부사적 용법)";
const RELATIVE = "관계대명사 (who, which, that)";
export const MIDDLE_POINTS: Record<string, readonly [MiddleGrade, string]> = {
  "주어와 동사의 수 일치": ["중1", "일반동사 (현재시제)"],
  "대명사 주어와 be동사": ["중1", "be동사 (am, is, are)"],
  "대명사 주어와 일반동사의 수 일치": ["중1", "일반동사 (현재시제)"],
  "do · does 뒤의 동사원형": ["중1", "일반동사 (현재시제)"],
  "did 뒤의 동사원형": ["중1", "일반동사 (과거시제)"],
  "조동사 뒤의 동사원형": ["중1", "조동사 (can, will)"],
  "명령문의 동사원형": ["중1", "명령문"],
  "to부정사의 동사원형": ["중1", "to부정사 (명사적 용법)"],
  "현재진행형의 꼴": ["중1", "현재진행형"],
  "a와 an의 구별": ["중1", "관사 (a, an, the)"],
  "셀 수 있는 명사의 복수형": ["중1", "관사 (a, an, the)"],
  "전치사 뒤의 목적격": ["중1", "전치사"],
  "때를 나타내는 전치사": ["중1", "전치사"],
  "수여동사의 어순": ["중1", "수여동사"],
  "감탄문의 What과 How": ["중1", "감탄문"],
  "비교급의 꼴": ["중1", "비교급"],
  "there 구문의 수 일치": ["중1", "There is/are"],
  "과거를 나타내는 말과 시제": ["중1", "일반동사 (과거시제)"],
  "동명사 주어의 수 일치": ["중1", "동명사"],
  "동명사를 목적어로 받는 동사": ["중1", "동명사"],
  "전치사 뒤의 동명사": ["중1", "동명사"],
  "to부정사를 목적어로 받는 동사": ["중1", "to부정사 (명사적 용법)"],
  "보어로 쓰는 형용사": ["중1", "감각동사"],
  "동사를 꾸미는 부사": ["중1", "형용사, 부사"],
  "수량을 나타내는 말": ["중1", "형용사, 부사"],
  "비교 구문": ["중1", "비교급"],
  "과거진행형의 꼴": ["중2", "현재진행형, 과거진행형"],
  "최상급의 꼴": ["중2", "비교급, 최상급"],
  "too ~ to 구문": ["중2", "too ~ to / enough to"],
  "enough의 자리": ["중2", "too ~ to / enough to"],
  "조건 · 때의 절에서 현재 시제": ["중2", "접속사"],
  "each · every의 수 일치": ["중2", "문장 형식"],
  "one of의 수 일치": ["중2", "비교급, 최상급"],
  "one of the + 최상급 + 복수 명사": ["중2", "비교급, 최상급"],
  "비교급의 강조": ["중2", "비교급, 최상급"],
  "가주어 it과 진주어 to부정사": ["중2", TO_INFINITIVE],
  "목적격 보어로 쓰는 to부정사": ["중2", TO_INFINITIVE],
  "사역동사의 목적격 보어": ["중2", "문장 형식"],
  "지각동사의 목적격 보어": ["중2", "문장 형식"],
  "목적격 보어로 쓰는 형용사": ["중2", "문장 형식"],
  "감정을 나타내는 분사": ["중2", "문장 형식"],
  "형용사 · 분사를 꾸미는 부사": ["중2", "문장 형식"],
  "접속사와 전치사의 구별": ["중2", "접속사"],
  "so와 such의 구별": ["중2", "접속사"],
  "짝을 이루는 접속사": ["중2", "접속사"],
  "병렬 구조": ["중2", "접속사"],
  "other와 another의 구별": ["중2", "문장 형식"],
  "관계대명사 who와 which의 구별": ["중3", RELATIVE],
  "간접의문문의 어순": ["중3", "간접의문문"],
  "완료형의 since와 for": ["중3", "현재완료"],
  "관계절 동사의 수 일치": ["중3", RELATIVE],
  "소유격 관계대명사 whose": ["중3", RELATIVE],
  "관계대명사의 계속적 용법": ["중3", RELATIVE],
  "관계대명사와 what의 구별": ["중3", RELATIVE],
  "관계부사와 관계대명사의 구별": ["중3", "관계부사"],
  "완료형의 과거분사": ["중3", "현재완료"],
  수동태: ["중3", "수동태"],
  "명사를 꾸미는 분사": ["중3", "분사 (현재분사, 과거분사)"],
  "whether와 if의 구별": ["중3", "간접의문문"],
};
/** 그 학년이 배운 문법이면 [배우는 학년, 단원], 아직이면 null */
export function middlePoint(grade: MiddleGrade, point: string) {
  const found = MIDDLE_POINTS[point];
  return found &&
    MIDDLE_GRADES.indexOf(found[0]) <= MIDDLE_GRADES.indexOf(grade)
    ? found
    : null;
}

/** 그 학년이 아직 안 배운 중학교 문법의 이름 */
export const laterPoints = (grade: MiddleGrade): string[] =>
  Object.keys(MIDDLE_POINTS).filter((point) => !middlePoint(grade, point));
/**
 * 글의 이 자리를 어법으로 물으면 아직 안 배운 문법을 묻는 것인가. 배운 규칙이 하나라도 맞거나 규칙이 모르는 자리면 null — 확실한
 * 것만 돌려보낸다.
 */
export function askedTooEarly(
  grade: MiddleGrade,
  text: string,
  start: number,
  end: number,
): { point: string; at: string } | null {
  const span = sentenceSpans(text).find(
    ([from, to]) => from <= start && start < to,
  );
  if (!span) return null;
  const points = hitsBy(EVERY_RULE, text.slice(...span))
    .filter((hit) => span[0] + hit.start < end && span[0] + hit.end > start)
    .map(({ point }) => point);
  if (!points.length || points.some((point) => middlePoint(grade, point)))
    return null;
  return { point: points[0], at: MIDDLE_POINTS[points[0]]?.[0] ?? "고등학교" };
}
