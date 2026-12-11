/**
 * 듣기평가 연습 — 학생 음원 · 그림 주소(운영). 🔴 세트 저장소 갈래(`listen-store` · 4d77db730)의
 * `src/lib/english/listening/practice/mediaPaths.ts` 와 **이름 · 주소가 같다** — 학생 화면은 영어 울타리의 금지 뿌리라
 * 그 파일을 부를 수 없어 여기 다시 적었다. 두 가지가 합쳐지면 `listeningPracticeMediaPaths.test.ts` 로 두 벌이 같은지 묶는다(보고서 §남은 일).
 *
 *  - `setAudio`  회차 음원 전체(혼자 연습 · 숙제) — 문항 · 문장 구간은 화면이 시각으로 고른다.
 *  - `examAudio` 실전의 지금 걸음 구간 — `played` 를 보낸 **뒤에** 연다 · 그 걸음만 든 음원이라 처음부터 끝까지 튼다.
 *    번호는 **걸음 번호**(실전 응답의 `current` · 사건의 `index`) — 주소의 `items` 는 옛 이름이다(고2 · 고3 19 · 20번 묶음은 한 걸음 ·
 *    세트 저장소 store.md §13). 묶음의 둘째 물음 자리로 다시 받으면 409.
 *  - `image`     세트의 그림 — 🔴 판을 싣는다(`?v=` — 판 · 실전 응답의 `setVersion` · 세트 저장소 2차 b9f542cb7 · store.md §14.1).
 *    옛 판으로 연 판 · 숙제는 그 판의 그림이다. `?v=` 없는 옛 주소는 404.
 */
export const PRACTICE_MEDIA_BASE =
  "/api/english/learn/listening/practice/media";

export const practiceMediaPaths = {
  setAudio: (setId: string, assetId: string) =>
    `${PRACTICE_MEDIA_BASE}/sets/${setId}/audio/${assetId}`,
  /** `step` = 걸음 번호 */
  examAudio: (examId: string, step: number) =>
    `${PRACTICE_MEDIA_BASE}/exams/${examId}/items/${step}/audio`,
  /** `version` = 판 · 실전 응답의 `setVersion`(그 화면의 문항 · 보기를 낸 판) */
  image: (setId: string, version: number, key: string) =>
    `${PRACTICE_MEDIA_BASE}/sets/${setId}/images/${key
      .split("/")
      .map(encodeURIComponent)
      .join("/")}?v=${version}`,
};
