/**
 * 듣기평가 연습 — 학생 음원 · 그림 주소(D-166). 화면이 import 해도 되게 아무것도 부르지 않는다.
 * 판정은 `media.ts`, 경로 나누기는 `mediaHttp.ts`, 관문은 `src/lib/studentRouteAccess.ts`.
 *
 *  - `setAudio`  회차 음원 전체(혼자 연습 · 숙제) — `<audio>` 의 범위 요청을 그대로 받는다. 문항 · 문장 구간은 화면이 시각으로 고른다.
 *    실전 중인 회차면 409 `EXAM_OPEN`.
 *  - `examAudio` 실전의 지금 걸음 구간 — 재생 사건(`played`)을 적은 **뒤에** 연다. 그 걸음만 든 MP3 라 처음부터 끝까지 튼다.
 *    번호는 실전 사건의 `index` 와 같은 **걸음 번호**다(주소의 `items` 는 옛 이름 — 고2 · 고3 19 · 20번 묶음은 한 걸음 · 한 구간).
 *    재생 + 걸음 길이 + 5초가 지나거나 «음성 끝»을 알리면 409 `ALREADY_PLAYED`.
 *  - `image`     세트의 그림 — 🔴 판을 싣는다(`?v=` — 판 · 실전 응답의 `setVersion`). 옛 판으로 연 판 · 숙제는 그 판의 그림이다(그 판의
 *    정답으로 채점하니까 — 세트 저장소 2차 검토 2B1). 받는 판은 지금 판과 이 학생이 연 판뿐(다른 판 404). 실전 중인 회차면 그 실전의
 *    판 · 지금 걸음의 물음들 것만(아니면 409 `EXAM_OPEN`).
 */
export const PRACTICE_MEDIA_BASE =
  "/api/english/learn/listening/practice/media";

/**
 * 교사 미리 듣기(영어듣기 메뉴 — 교사 Hi-fi 최종의 «회차» 탭). 실전 제한은 없고 원본은 학생과 같이 스위치 뒤에 있다.
 *  - `sets`     보이는 세트 요약(판 · 원본/변형 · 회차 음원 길이 · 문항 번호 · 유형)
 *  - `set`      세트 하나 — 계약 세트 그대로(문항 · 보기 · 정답 · 문장 · 해석 · 문항 구간)와 회차 음원 자산 · 길이
 *  - `audio`    회차 음원 전체(범위 요청) — 재생 줄의 문항 · 문장 구간은 화면이 시각으로 고른다
 *  - `image`    세트의 그림
 *  - `own*`     직접 만든 듣기의 발행본 — 같은 넷. 만든 선생님과 그 지점 관리자에게만 있다(시연 주소에는 없다)
 *  - `made*`    만든 자료의 지금 모습(발행 전이어도) — 자료의 번호로. 목록은 없다(찾기는 문항 표 `english_item` 이 한다)
 */
export const PRACTICE_PREVIEW_BASE = "/api/english/listening/practice/preview";
export const LISTENING_PRACTICE_DEV_PATH = "/dev/listening-practice";
export const PRACTICE_DIRECTOR_PREVIEW_BASE = `${LISTENING_PRACTICE_DEV_PATH}/preview`;

const setPaths = (base: string) => ({
  sets: () => base,
  set: (setId: string) => `${base}/${setId}`,
  audio: (setId: string, assetId: string) =>
    `${base}/${setId}/audio/${assetId}`,
  image: (setId: string, key: string) =>
    `${base}/${setId}/images/${key
      .split("/")
      .map(encodeURIComponent)
      .join("/")}`,
});

const sets = setPaths(`${PRACTICE_PREVIEW_BASE}/sets`);
const own = setPaths(`${PRACTICE_PREVIEW_BASE}/own`);
const made = setPaths(`${PRACTICE_PREVIEW_BASE}/made`);
export const practicePreviewPaths = {
  ...sets,
  ownSets: own.sets,
  ownSet: own.set,
  ownAudio: own.audio,
  ownImage: own.image,
  made: made.set,
  madeAudio: made.audio,
  madeImage: made.image,
};
/** 본문을 읽는 자리마다의 주소 — 연습 세트 · 만든 자료의 발행본 · 만든 자료의 지금 모습 */
export const practiceBodyPaths = { practice: sets, own, made };
export type PracticeBodyStore = keyof typeof practiceBodyPaths;
export const practiceDirectorPreviewPaths = setPaths(
  `${PRACTICE_DIRECTOR_PREVIEW_BASE}/sets`,
);

export const practiceMediaPaths = {
  setAudio: (setId: string, assetId: string) =>
    `${PRACTICE_MEDIA_BASE}/sets/${setId}/audio/${assetId}`,
  /** `step` = 걸음 번호(실전 응답의 `current` · 사건의 `index`) */
  examAudio: (examId: string, step: number) =>
    `${PRACTICE_MEDIA_BASE}/exams/${examId}/items/${step}/audio`,
  /** `version` = 판 · 실전 응답의 `setVersion`(그 화면의 문항 · 보기를 낸 판) */
  image: (setId: string, version: number, key: string) =>
    `${PRACTICE_MEDIA_BASE}/sets/${setId}/images/${key
      .split("/")
      .map(encodeURIComponent)
      .join("/")}?v=${version}`,
};
