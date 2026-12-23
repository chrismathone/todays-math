/**
 * 지문 과제(오늘 영어의 지문 · 문법 문제 학생 응시)를 여닫는 서버 환경 변수.
 * 계획: docs/planning/english-classcard-parity-plan-20261223.md
 *
 * **이 함수 하나만** 읽는다. 값이 없으면 꺼짐, 글자 그대로 `on` 이면 켜짐, 그 밖(오타 · 대문자 · 공백 · `true`)은 꺼짐 —
 * 켜려다 낸 오타가 표 없는 기능을 열지 않는다(`listeningPracticeEnabled` 와 같은 규칙). 표를 운영 DB 에 적용하기 전에
 * 코드가 먼저 나가도 아무것도 보이지 않게 하려는 것이다. 영어 모듈 밖에 둔다 — 관문과 메뉴가 교사 자료를 끌어오지 않게.
 */
export const READING_TASK_ENV = "ENGLISH_READING_TASK";

export function readingTaskEnabled(
  env: Readonly<Record<string, string | undefined>> = process.env,
): boolean {
  return env[READING_TASK_ENV] === "on";
}
