/**
 * 꺼진 단추의 까닭(원장님 2026-12-08 «담고 내보내기가 꺼져 있었는데 마우스를 올려도 이유가 안 나왔다 — 해설 생성 중이라
 * 안 켜지는 것이었다 … 이런 걸 알 수 있도록»). 조건 → 문장. 조건이 여럿이면 가장 먼저 풀어야 할 것 하나.
 */
import { describe, expect, it } from "vitest";
import {
  STUDIO_EDITING_REASON,
  STUDIO_ENGLISH_UNREAD_REASON,
  STUDIO_LOADING_REASON,
  STUDIO_LOCKED_REASON,
  STUDIO_NO_AI_REASON,
  STUDIO_NO_CONTENT_REASON,
  STUDIO_RESTORE_FAILED_REASON,
  studioAddReason,
  studioCardReason,
  studioCardReviewReason,
  studioCartToggleReason,
  studioDigitizeReason,
  studioExportReason,
  studioRecognizeAllReason,
  studioRecognizePageReason,
  studioRunningName,
  studioSolveAllReason,
  type StudioComposeState,
} from "@/components/unified/studioButtonReasons";

const compose = (
  patch: Partial<StudioComposeState> = {},
): StudioComposeState => ({
  restoreFailed: false,
  loading: false,
  running: {},
  crops: 27,
  pending: 27,
  picked: 0,
  removed: false,
  ...patch,
});

describe("도는 작업의 이름 — 앞 단계 하나", () => {
  it("작업 이름은 studioWorkName 의 말 · 둘 이상이면 앞 단계", () => {
    expect(studioRunningName({})).toBeNull();
    expect(studioRunningName({ solution: true })).toBe("해설 생성 중");
    expect(studioRunningName({ solution: true, ocr: true })).toBe(
      "문제 인식 중",
    );
    expect(studioRunningName({ svg: true, pages: true })).toBe(
      "페이지 자동 인식 중",
    );
    expect(studioRunningName({ svg: true })).toBe("SVG 도형 생성 중");
  });
});

describe("아래 줄 — «담은 문항» · «N문항 담기» · «담고 내보내기»", () => {
  it("원장님이 본 자리 — 해설을 만드는 동안 «담기» · «내보내기»", () => {
    const state = compose({ running: { solution: true } });
    expect(studioAddReason(state)).toBe(
      "해설 생성 중입니다. 끝나면 담을 수 있습니다.",
    );
    expect(studioExportReason(state)).toBe(
      "해설 생성 중입니다. 끝나면 내보낼 수 있습니다.",
    );
  });

  it("켜져 있으면 까닭이 없다", () => {
    expect(studioAddReason(compose())).toBeNull();
    expect(studioExportReason(compose())).toBeNull();
    expect(studioCartToggleReason({ picked: 1, removed: 0 })).toBeNull();
    expect(studioCartToggleReason({ picked: 0, removed: 1 })).toBeNull();
  });

  it("복원 실패 → 불러오는 중 → 담을 것 없음 → 작업 중 차례", () => {
    const all = compose({
      restoreFailed: true,
      loading: true,
      pending: 0,
      running: { solution: true },
    });
    expect(studioAddReason(all)).toBe(STUDIO_RESTORE_FAILED_REASON);
    expect(studioExportReason(all)).toBe(STUDIO_RESTORE_FAILED_REASON);
    expect(studioAddReason({ ...all, restoreFailed: false })).toBe(
      STUDIO_LOADING_REASON,
    );
    const nothing = { ...all, restoreFailed: false, loading: false };
    // 담을 것이 없으면 작업이 끝나도 못 누른다 — 그것을 먼저 말한다
    expect(studioAddReason(nothing)).toBe("모든 문항을 담았습니다.");
    expect(studioAddReason({ ...nothing, removed: true })).toBe(
      "담을 문항이 없습니다. 뺀 문항은 담은 문항 목록에서 다시 담습니다.",
    );
    expect(studioAddReason({ ...nothing, crops: 0 })).toBe(
      "자른 문제가 없습니다.",
    );
    expect(studioExportReason(nothing)).toBe("담은 문항이 없습니다.");
    // 담은 것이 있으면 «내보내기»는 작업만 기다린다
    expect(studioExportReason({ ...nothing, picked: 3 })).toBe(
      "해설 생성 중입니다. 끝나면 내보낼 수 있습니다.",
    );
    expect(studioCartToggleReason({ picked: 0, removed: 0 })).toBe(
      "담은 문항이 없습니다.",
    );
  });
});

describe("카드 — «문자 인식» · «내용 수정» · «해설 생성» · «이 문제 검수 완료»", () => {
  const card = {
    noAi: null,
    locked: false,
    editing: false,
    busyWork: null,
    missing: null,
  };
  it("AI 연결 없음 → 검수 완료 → 고치는 중 → 작업 중 → 재료 없음", () => {
    const all = {
      noAi: STUDIO_NO_AI_REASON,
      locked: true,
      editing: true,
      busyWork: "해설 생성 중",
      missing: STUDIO_NO_CONTENT_REASON,
    };
    expect(studioCardReason(all)).toBe(STUDIO_NO_AI_REASON);
    expect(studioCardReason({ ...all, noAi: null })).toBe(STUDIO_LOCKED_REASON);
    expect(studioCardReason({ ...all, noAi: null, locked: false })).toBe(
      STUDIO_EDITING_REASON,
    );
    expect(
      studioCardReason({ ...all, noAi: null, locked: false, editing: false }),
    ).toBe("해설 생성 중입니다. 끝나면 누를 수 있습니다.");
    expect(
      studioCardReason({ ...card, missing: STUDIO_NO_CONTENT_REASON }),
    ).toBe(STUDIO_NO_CONTENT_REASON);
    expect(
      studioCardReason({ ...card, missing: STUDIO_ENGLISH_UNREAD_REASON }),
    ).toBe("문자 인식을 마치면 해설을 만들 수 있습니다.");
    expect(studioCardReason(card)).toBeNull();
  });

  it("«이 문제 검수 완료»는 고치는 중 → 작업 중만 본다(잠금을 푸는 단추다)", () => {
    expect(
      studioCardReviewReason({ editing: true, busyWork: "문제 인식 중" }),
    ).toBe(STUDIO_EDITING_REASON);
    expect(
      studioCardReviewReason({ editing: false, busyWork: "문제 인식 중" }),
    ).toBe("문제 인식 중입니다. 끝나면 누를 수 있습니다.");
    expect(
      studioCardReviewReason({ editing: false, busyWork: null }),
    ).toBeNull();
  });
});

describe("위 묶음 — 쪽 인식 · «전체 디지털화» · «전체 해설 생성»", () => {
  it("«전체 페이지 자동 인식» · «이 쪽 다시 인식»", () => {
    const all = {
      noAi: "개발용 AI 연결이 꺼져 있습니다. 연결 상태를 확인해 주세요.",
      loading: true,
      recognizing: true,
      pageReady: false,
    };
    expect(studioRecognizeAllReason(all)).toBe(all.noAi);
    expect(studioRecognizeAllReason({ ...all, noAi: null })).toBe(
      STUDIO_LOADING_REASON,
    );
    expect(
      studioRecognizeAllReason({ ...all, noAi: null, loading: false }),
    ).toBe("페이지 자동 인식 중입니다.");
    expect(
      studioRecognizeAllReason({
        ...all,
        noAi: null,
        loading: false,
        recognizing: false,
      }),
    ).toBe("쪽을 불러오는 중입니다.");
    expect(studioRecognizePageReason({ ...all, noAi: null })).toBe(
      "이 쪽을 인식하는 중입니다.",
    );
    expect(
      studioRecognizePageReason({
        noAi: null,
        recognizing: false,
        pageReady: true,
      }),
    ).toBeNull();
  });

  it("«전체 디지털화» — 대상이 다 이미 읽는 중이면 꺼지고 그 까닭(원장님 «눌러도 아무 일이 없다»)", () => {
    const empty = "읽을 문항이 없습니다.";
    expect(
      studioDigitizeReason({ noAi: null, targets: 1, idle: 1, empty }),
    ).toBeNull();
    expect(
      studioDigitizeReason({ noAi: null, targets: 1, idle: 0, empty }),
    ).toBe("문제 인식 중입니다.");
    expect(
      studioDigitizeReason({ noAi: null, targets: 0, idle: 0, empty }),
    ).toBe(empty);
    expect(
      studioDigitizeReason({
        noAi: STUDIO_NO_AI_REASON,
        targets: 0,
        idle: 0,
        empty,
      }),
    ).toBe(STUDIO_NO_AI_REASON);
  });

  it("«전체 해설 생성» — 대상이 없으면 까닭을 가른다 · 다 만드는 중이면 그 까닭", () => {
    const none = { noAi: null, targets: 0, idle: 0 };
    expect(studioSolveAllReason({ ...none, unsolved: 0, unready: 0 })).toBe(
      "해설이 없는 문항이 없습니다.",
    );
    expect(studioSolveAllReason({ ...none, unsolved: 2, unready: 1 })).toBe(
      "해설이 없는 문항은 문자 인식을 마친 뒤에 만들 수 있습니다.",
    );
    expect(studioSolveAllReason({ ...none, unsolved: 2, unready: 0 })).toBe(
      "해설이 없는 문항은 모두 검수 완료입니다.",
    );
    expect(
      studioSolveAllReason({
        noAi: null,
        targets: 13,
        idle: 0,
        unsolved: 13,
        unready: 0,
      }),
    ).toBe("해설 생성 중입니다.");
    expect(
      studioSolveAllReason({
        noAi: null,
        targets: 13,
        idle: 1,
        unsolved: 13,
        unready: 0,
      }),
    ).toBeNull();
  });
});
