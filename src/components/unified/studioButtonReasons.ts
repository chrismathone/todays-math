/**
 * 작업실 «문제 추출»의 꺼진 단추 — 왜 꺼졌는지 한 문장(원장님 2026-12-08 «담고 내보내기가 꺼져 있었는데 마우스를 올려도
 * 이유가 안 나왔다 … 이런 걸 알 수 있도록»). 수학 · 영어판이 같은 함수를 쓴다.
 *
 * 단추가 꺼지는 조건이 여럿이면 **가장 먼저 풀어야 할 것 하나**만 말한다. 차례는 함수마다 위에서 아래로 적었다 —
 * 이 화면에서 못 푸는 것(AI 연결 · 저장된 작업 복원) → 원장님이 풀 것(검수 완료 · 고치는 중) → 기다리면 풀리는 것(작업 중)
 * → 재료가 없는 것. 단추가 켜져 있으면 null — 그때의 `title` 은 단추가 하는 일(있으면)이다.
 *
 * 보이는 자리는 꺼진 단추의 `title` 이다(저장소의 꼴 — «전체 해설 생성»의 «해설이 없는 문항이 없습니다.», 카드의
 * `LOCKED_HINT`). 꺼진 `<button>` 은 마우스 사건을 받지 않아 스크립트로 띄우는 풍선은 안 뜨지만, `title` 풍선은 브라우저가
 * 띄운다(Firefox 도 8 부터 — Mozilla 274626). 그래서 감싸는 칸을 따로 두지 않는다.
 * 문구는 간결 · 사무적 · 느낌표 없음(D-08). 작업 이름은 `studioWorkName` 한 곳의 말을 쓴다.
 */
import { studioWorkName } from "./studioWorkNames";

/** 검수 완료 잠금 — 수학 · 영어 카드가 같은 말을 쓴다(`title` 과 카드 바닥 한 줄). */
export const STUDIO_LOCKED_REASON = "수정하려면 검수 완료를 취소하세요.";
export const STUDIO_EDITING_REASON = "내용 수정을 저장하거나 취소하세요.";
export const STUDIO_NO_AI_REASON = "AI 연결이 없습니다.";
export const STUDIO_LOADING_REASON = "자료를 불러오는 중입니다.";
export const STUDIO_RESTORE_FAILED_REASON =
  "저장된 작업을 불러오지 못했습니다. 다시 시도해 주세요.";
/**
 * 영어 ④ «원본 편집»(2026-12-08) — 그 문항이 지금 열린 영어 작업에 없다(저장한 시험지만 열었거나 다른 작업을 열었다).
 * 영어 문항은 쪽 영역에서 묶여 나와, 수학처럼 담은 크롭 한 장으로 새 원본을 만들지 않는다. 작업실이 받은 요청을 거를
 * 때도(`StudioView` 영어판 복원 요청) 같은 말을 쓴다.
 */
export const STUDIO_ENGLISH_NOT_IN_WORK_REASON =
  "이 문제를 추출한 작업이 열려 있지 않습니다.";
/** 수학 카드 «해설 생성» — 본문이 비었다 */
export const STUDIO_NO_CONTENT_REASON =
  "문제 내용이 없습니다. 문자 인식을 먼저 해 주세요.";
/** 영어 카드 «해설 생성» — 지금 조각을 다 읽지 않았다(안 읽음 · 다시 읽기 필요) */
export const STUDIO_ENGLISH_UNREAD_REASON =
  "문자 인식을 마치면 해설을 만들 수 있습니다.";
export const STUDIO_ENGLISH_STALE_REASON =
  "다시 인식을 마치면 해설을 만들 수 있습니다.";
/**
 * 영어 카드 «내용 수정»의 «저장» — 고친 칸이 받을 수 없는 꼴(2026-12-08 수학 카드에서 가져온 번호 칸 · 원래 있던 배점 칸).
 * 문제 번호는 묶기가 머리 범위를 배정하는 열쇠라(`studioEnglishRenameReason`) 꼴 → 같은 번호 → 다른 문항이 바뀜 차례로 본다.
 */
export const STUDIO_ENGLISH_LABEL_FORMAT_REASON =
  "번호는 «3» 이나 «서술형 1» 처럼 적어 주세요.";
export const STUDIO_ENGLISH_LABEL_TAKEN_REASON =
  "같은 번호의 문제가 이미 있습니다.";
export const STUDIO_ENGLISH_LABEL_SIDE_REASON =
  "이 번호로 바꾸면 다른 문제의 번호나 같이 쓰는 머리가 바뀝니다.";
export const STUDIO_ENGLISH_POINTS_REASON =
  "배점은 0부터 100 사이의 수로 적어 주세요.";

/** 지금 도는 작업 — 쪽 인식 · 문제 인식 · 도형 인식 · 도형(SVG) · 해설 */
export interface StudioRunningWork {
  pages?: boolean;
  ocr?: boolean;
  figures?: boolean;
  svg?: boolean;
  solution?: boolean;
}
/** 단계 차례 — 둘 이상이 돌면 앞 단계를 말한다(뒤 단계는 앞 단계가 만든 것을 쓴다). */
const RUNNING_ORDER = ["pages", "ocr", "figures", "svg", "solution"] as const;

/** 도는 작업 가운데 앞 단계 하나의 이름(«해설 생성 중») — 없으면 null */
export function studioRunningName(running: StudioRunningWork): string | null {
  const kind = RUNNING_ORDER.find((item) => running[item]);
  return kind ? studioWorkName(kind).running : null;
}

/** «담은 문항» — 펼칠 목록이 없다 */
export function studioCartToggleReason(state: {
  picked: number;
  removed: number;
}): string | null {
  return state.picked + state.removed ? null : "담은 문항이 없습니다.";
}

/** 아래 줄 «N문항 담기» · «담고 내보내기» 가 같이 보는 것 */
export interface StudioComposeState {
  /** 저장된 작업을 불러오지 못했다 — 담으면 되살리지 못한 작업 위에 담는다 */
  restoreFailed: boolean;
  /** 파일을 가져오는 중 · 저장된 작업을 되살리는 중 */
  loading: boolean;
  running: StudioRunningWork;
  /** 자른 문제 수 */
  crops: number;
  /** 담을 문항(안 담았고 빼지도 않은 것) */
  pending: number;
  /** 시험지에 담긴 문항 */
  picked: number;
  /** 이 시험지에서 뺀 문항이 있다 */
  removed: boolean;
}

/** 못 하는 까닭이 «작업 상태»(복원 실패 · 불러오는 중)인가 */
const composeBlocked = (state: StudioComposeState) =>
  state.restoreFailed
    ? STUDIO_RESTORE_FAILED_REASON
    : state.loading
      ? STUDIO_LOADING_REASON
      : null;

/**
 * «N문항 담기» — 복원 실패 → 불러오는 중 → 담을 것 없음(단추 글자 «모두 담았습니다» · «담을 문항 없음»과 같은 뜻) →
 * 작업 중(끝나면 담을 수 있다).
 */
export function studioAddReason(state: StudioComposeState): string | null {
  const blocked = composeBlocked(state);
  if (blocked) return blocked;
  if (!state.pending)
    return !state.crops
      ? "자른 문제가 없습니다."
      : state.removed
        ? "담을 문항이 없습니다. 뺀 문항은 담은 문항 목록에서 다시 담습니다."
        : "모든 문항을 담았습니다.";
  const work = studioRunningName(state.running);
  return work ? `${work}입니다. 끝나면 담을 수 있습니다.` : null;
}

/** «담고 내보내기» · «내보내기» — 복원 실패 → 불러오는 중 → 내보낼 것 없음 → 작업 중 */
export function studioExportReason(state: StudioComposeState): string | null {
  const blocked = composeBlocked(state);
  if (blocked) return blocked;
  if (!state.picked && !state.pending) return "담은 문항이 없습니다.";
  const work = studioRunningName(state.running);
  return work ? `${work}입니다. 끝나면 내보낼 수 있습니다.` : null;
}

/** 카드 단추(«문자 인식» · «내용 수정» · «해설 생성») 가 보는 것 */
export interface StudioCardState {
  /** AI 연결이 없으면 그 까닭(연결이 있으면 null) */
  noAi: string | null;
  locked: boolean;
  editing: boolean;
  /** 이 문항에 도는 작업의 이름(«문제 인식 중») — 없으면 null */
  busyWork: string | null;
  /** 재료가 없는 까닭(«해설 생성» — 본문이 없다 · 다 안 읽었다) — 없으면 null */
  missing?: string | null;
}

/**
 * 카드 단추 — AI 연결 없음 → 검수 완료(잠금) → 고치는 중 → 이 문항 작업 중 → 재료 없음.
 * 잠금이 작업보다 앞인 까닭: 잠긴 문항은 작업이 끝나도 못 누른다.
 */
export function studioCardReason(state: StudioCardState): string | null {
  if (state.noAi) return state.noAi;
  if (state.locked) return STUDIO_LOCKED_REASON;
  if (state.editing) return STUDIO_EDITING_REASON;
  if (state.busyWork)
    return `${state.busyWork}입니다. 끝나면 누를 수 있습니다.`;
  return state.missing ?? null;
}

/** 카드 «이 문제 검수 완료» · «검수 완료 취소» — 고치는 중 → 이 문항 작업 중 */
export function studioCardReviewReason(state: {
  editing: boolean;
  busyWork: string | null;
}): string | null {
  return studioCardReason({ ...state, noAi: null, locked: false });
}

/** 위 «전체 페이지 자동 인식» — AI 연결 없음 → 불러오는 중 → 인식 중 → 쪽을 아직 안 그렸다 */
export function studioRecognizeAllReason(state: {
  noAi: string | null;
  loading: boolean;
  recognizing: boolean;
  pageReady: boolean;
}): string | null {
  if (state.noAi) return state.noAi;
  if (state.loading) return STUDIO_LOADING_REASON;
  if (state.recognizing) return `${studioWorkName("pages").running}입니다.`;
  return state.pageReady ? null : "쪽을 불러오는 중입니다.";
}

/** 위 «이 쪽 다시 인식» — AI 연결 없음 → 이 쪽 인식 중 → 쪽을 아직 안 그렸다 */
export function studioRecognizePageReason(state: {
  noAi: string | null;
  recognizing: boolean;
  pageReady: boolean;
}): string | null {
  if (state.noAi) return state.noAi;
  if (state.recognizing) return "이 쪽을 인식하는 중입니다.";
  return state.pageReady ? null : "쪽을 불러오는 중입니다.";
}

/**
 * 위 «전체 디지털화» — AI 연결 없음 → 대상 없음(`empty` — 수학 «자른 문제가 없습니다.» · 영어 «읽을 문항이 없습니다.»)
 * → 대상이 다 이미 도는 중(눌러도 더 할 일이 없다 · 영어 — 원장님 2026-12-08 «눌러도 아무 일이 없다»).
 */
export function studioDigitizeReason(state: {
  noAi: string | null;
  targets: number;
  /** 대상 가운데 지금 도는 작업이 없는 것 — 누르면 실제로 보낼 것 */
  idle: number;
  empty: string;
}): string | null {
  if (state.noAi) return state.noAi;
  if (!state.targets) return state.empty;
  return state.idle ? null : `${studioWorkName("ocr").running}입니다.`;
}

/**
 * 위 «전체 해설 생성» — AI 연결 없음 → 대상 없음(까닭을 가른다: 해설 없는 문항이 없다 · 아직 인식 전 · 모두 검수 완료)
 * → 대상이 다 이미 해설을 만드는 중.
 */
export function studioSolveAllReason(state: {
  noAi: string | null;
  targets: number;
  idle: number;
  /** 해설이 없는 문항 */
  unsolved: number;
  /** 해설이 없고 검수 전인데 재료(본문 · 읽은 칸)가 아직 없는 문항 */
  unready: number;
}): string | null {
  if (state.noAi) return state.noAi;
  if (!state.targets)
    return !state.unsolved
      ? "해설이 없는 문항이 없습니다."
      : state.unready
        ? "해설이 없는 문항은 문자 인식을 마친 뒤에 만들 수 있습니다."
        : "해설이 없는 문항은 모두 검수 완료입니다.";
  return state.idle ? null : `${studioWorkName("solution").running}입니다.`;
}
