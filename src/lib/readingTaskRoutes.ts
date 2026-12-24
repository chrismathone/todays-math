/**
 * 지문 과제 API 의 경로 표 — **한 곳**. 라우터(`src/lib/english/reading/http.ts`)와 두 관문(교사 `accountRouteAccess.ts` ·
 * 학생 `studentRouteAccess.ts`)이 모두 이 표를 읽는다.
 *
 * 표를 둘로 적어 시험으로 짝짓는 대신 하나로 둔 까닭: 라우터에만 줄을 더하고 관문을 잊으면 운영에서 403 이 난다
 * (교훈 2026-10-20 «학생의 알겠어요가 운영에서 403»). 여기 줄을 더하면 라우터는 손잡이가 없어 타입 검사가 울고,
 * 관문은 저절로 열린다. 영어 모듈 밖에 둔다 — 관문(proxy)이 영어 서버 코드를 끌어오지 않게. 경로와 방법만 안다.
 *
 * 문법은 `compileRoutePattern` 과 같다 — `{id}` 는 한 조각(값은 라우터가 uuid 로 거른다).
 */
export const READING_TEACHER_BASE = "/api/english/reading";
export const READING_STUDENT_BASE = "/api/english/learn/reading";
/** 학생 화면의 뿌리 */
export const READING_STUDENT_PAGE = "/learn/english-reading";

export const READING_TEACHER_ROUTES = [
  { method: "GET", path: "classes", why: "과제를 걸 수 있는 반과 학생" },
  { method: "GET", path: "sets", why: "과제에 담을 수 있는 세트(본문 없음)" },
  {
    method: "GET",
    path: "bank/{id}",
    why: "은행 지문 한 벌 — 문항 고르기의 미리보기(정답 · 해설까지)",
  },
  { method: "GET", path: "tasks", why: "낸 지문 과제 목록" },
  { method: "POST", path: "tasks", why: "지문 과제 내기" },
  {
    method: "GET",
    path: "tasks/{id}",
    why: "과제 한 벌 — 문항 · 받는 학생 · 점수",
  },
  { method: "POST", path: "tasks/{id}/cancel", why: "과제 취소" },
  { method: "POST", path: "tasks/{id}/release", why: "정답 · 해설 열기" },
  {
    method: "GET",
    path: "tasks/{id}/students/{id}",
    why: "한 학생의 답과 판정",
  },
  {
    method: "POST",
    path: "tasks/{id}/students/{id}/verdicts",
    why: "판정 확정 · 고치기",
  },
  {
    method: "POST",
    path: "tasks/{id}/students/{id}/suggestions",
    why: "판정 대기 답에 AI 제안 받기",
  },
  {
    method: "POST",
    path: "tasks/{id}/students/{id}/attempts",
    why: "응시 횟수 더 열기",
  },
  {
    method: "POST",
    path: "tasks/{id}/students/{id}/revoke",
    why: "대상에서 빼기",
  },
  {
    method: "GET",
    path: "students/{id}/weekly",
    why: "한 학생의 주간 오답 — 틀린 답 · 정답 · 해설",
  },
  {
    method: "GET",
    path: "suggestion-switch",
    why: "AI 판정 제안이 켜져 있나",
  },
  {
    method: "POST",
    path: "suggestion-switch",
    why: "AI 판정 제안 켜고 끄기(최고관리자)",
  },
] as const;

export const READING_STUDENT_ROUTES = [
  { method: "GET", path: "tasks", why: "받은 지문 과제 목록(문항 없음)" },
  {
    method: "GET",
    path: "tasks/{id}",
    why: "본인 과제 — 지금 묶음까지(정답 · 근거 없음)",
  },
  { method: "POST", path: "tasks/{id}/start", why: "새 차수 시작" },
  { method: "POST", path: "tasks/{id}/answers", why: "지금 묶음의 답 저장" },
  {
    method: "POST",
    path: "tasks/{id}/presence",
    why: "푸는 도중에 나가고 돌아온 기록",
  },
  { method: "POST", path: "tasks/{id}/submit", why: "제출 · 채점" },
  { method: "POST", path: "tasks/{id}/review", why: "해설 확인" },
  {
    method: "GET",
    path: "analysis",
    why: "내 학습 — 유형마다 센 수(문항별 정오 없음)",
  },
  { method: "GET", path: "weekly", why: "본인의 주간 오답(정답 없음)" },
  {
    method: "POST",
    path: "weekly/answers",
    why: "주간 오답 다시 풀기 — 채점",
  },
] as const;

/** 표의 줄마다 «방법 경로» 열쇠 하나 — 라우터의 손잡이 표가 이 열쇠를 빠짐없이 가져야 한다 */
type KeyOf<Route> = Route extends {
  method: infer Method extends string;
  path: infer Path extends string;
}
  ? `${Method} ${Path}`
  : never;
export type ReadingTeacherRouteKey = KeyOf<
  (typeof READING_TEACHER_ROUTES)[number]
>;
export type ReadingStudentRouteKey = KeyOf<
  (typeof READING_STUDENT_ROUTES)[number]
>;
