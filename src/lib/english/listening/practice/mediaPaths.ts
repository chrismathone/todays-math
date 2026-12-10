/**
 * 듣기평가 연습 — 학생 음원 · 그림 주소(D-166). 화면이 import 해도 되게 아무것도 부르지 않는다.
 * 판정은 `media.ts`, 경로 나누기는 `mediaHttp.ts`, 관문은 `src/lib/studentRouteAccess.ts`.
 *
 *  - `setAudio`  회차 음원 전체(혼자 연습 · 숙제) — `<audio>` 의 범위 요청을 그대로 받는다. 문항 · 문장 구간은 화면이 시각으로 고른다.
 *    실전 중인 회차면 409 `EXAM_OPEN`.
 *  - `examAudio` 실전의 지금 문항 구간 — 재생 사건(`played`)을 적은 **뒤에** 연다. 그 문항만 든 MP3 라 처음부터 끝까지 튼다.
 *    재생 + 문항 길이 + 5초가 지나거나 «음성 끝»을 알리면 409 `ALREADY_PLAYED`.
 *  - `image`     세트의 그림 — 실전 중인 회차면 지금 문항의 것만(아니면 409 `EXAM_OPEN`).
 */
export const PRACTICE_MEDIA_BASE =
  "/api/english/learn/listening/practice/media";

export const practiceMediaPaths = {
  setAudio: (setId: string, assetId: string) =>
    `${PRACTICE_MEDIA_BASE}/sets/${setId}/audio/${assetId}`,
  examAudio: (examId: string, index: number) =>
    `${PRACTICE_MEDIA_BASE}/exams/${examId}/items/${index}/audio`,
  image: (setId: string, key: string) =>
    `${PRACTICE_MEDIA_BASE}/sets/${setId}/images/${key
      .split("/")
      .map(encodeURIComponent)
      .join("/")}`,
};
