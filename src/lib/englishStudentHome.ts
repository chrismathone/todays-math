/**
 * 학생 «오늘 영어» 홈 — 받은 영어 과제(듣기 · 지문)를 한 화면에서 살핀다(원장님 2026-12-24 «홈을 만들어 전체 과제를 살필 수
 * 있게 하고 영어 듣기와 지문 풀이 메뉴로 이동해서 풀 수 있도록»).
 *
 * 지문 과제 스위치(`readingTaskEnabled`)가 켜져 있을 때만 선다 — 꺼져 있으면 영어 과제는 듣기 하나라 «영어 듣기»가 그대로
 * 첫 화면이다(스위치를 끄면 학생 화면이 전과 같아진다). 학생 메뉴 값은 영어 듣기와 같다(`english-listening`).
 * 영어 모듈 밖에 둔다 — 관문과 메뉴가 영어 화면 코드를 끌어오지 않게. 주소만 안다.
 */
export const ENGLISH_STUDENT_HOME = "/learn/english";
/** 홈에서 가는 두 메뉴 */
export const ENGLISH_STUDENT_LISTENING = "/learn/english-listening";
