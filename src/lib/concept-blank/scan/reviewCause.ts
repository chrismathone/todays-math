import type {
  SCAN_REVIEW_CAUSE_CODES,
  ScanGrade,
  ScanPage,
  ScanRead,
  ScanTarget,
} from "@/contracts/conceptBlankScan.contract";

export const SCAN_NO_MODEL_ROW_REASON = "채점 응답을 확인해야 합니다.";

type ReviewCauseCode = (typeof SCAN_REVIEW_CAUSE_CODES)[number];
type SlotCause =
  "read-uncertain" | "read-unreadable" | "marked-unsure" | "no-read";
export type ScanReviewCause =
  | { code: SlotCause; slotId: string }
  | { code: Exclude<ReviewCauseCode, SlotCause>; slotId: null };

/** The displayed numbers are global across the issued pages. */
export function scanSlotNumbers(
  pages: readonly { slots: readonly { id: string }[] }[],
) {
  return new Map(
    pages.flatMap((page) => page.slots).map((slot, i) => [slot.id, i + 1]),
  );
}

/** The screen formats these decisions locally. The feed sends only codes and slot numbers. */
export function scanReviewCauses(
  grade: {
    label: ScanGrade["label"];
    origin: "rule" | "model" | "teacher";
    slotIds: readonly string[];
    modelRowMissing: boolean;
  },
  answerForSlot: (slotId: string) =>
    | {
        status: ScanRead["status"];
        resolution?: "text" | "blank" | "review" | null;
      }
    | undefined,
): ScanReviewCause[] {
  if (grade.label !== "review") return [];
  if (grade.origin === "teacher") return [{ code: "teacher", slotId: null }];

  const reasons: ScanReviewCause[] = [];
  for (const slotId of grade.slotIds) {
    const answer = answerForSlot(slotId);
    if (!answer) reasons.push({ code: "no-read", slotId });
    else if (answer.resolution === "review")
      reasons.push({ code: "marked-unsure", slotId });
    else if (answer.resolution) continue;
    else if (answer.status === "uncertain")
      reasons.push({ code: "read-uncertain", slotId });
    else if (answer.status === "unreadable")
      reasons.push({ code: "read-unreadable", slotId });
  }
  if (reasons.length) return reasons;
  if (grade.modelRowMissing) return [{ code: "no-model-row", slotId: null }];
  return [
    { code: grade.origin === "model" ? "model" : "manual", slotId: null },
  ];
}

/**
 * 칸에 걸린 «확인 필요»의 까닭 — 답안 화면과 채점 기록의 요약 상세가 같은 낱말을 쓴다.
 * 요약 상세는 읽은 글 · 누가 남겼는지를 싣지 않으므로 이 낱말만 쓴다(원장님 2026-12-07).
 */
export const SCAN_SLOT_CAUSE_WORDS = {
  "no-read": "읽은 기록이 없습니다.",
  "read-unreadable": "쓴 글을 읽지 못했습니다.",
  "read-uncertain": "글씨를 확실히 읽지 못했습니다.",
  "marked-unsure": "«확인하기 어려움»으로 남겼습니다.",
} as const satisfies Record<SlotCause, string>;

/** 판정을 세는 단위 — 답안 화면의 개수 줄과 요약 상세가 같은 규칙. */
export function scanGradeUnit(
  page: Pick<ScanPage, "form" | "slots">,
  target: Pick<ScanTarget, "kind" | "slotIds">,
) {
  const slots = page.slots.filter((s) => target.slotIds.includes(s.id));
  return page.form === "recall"
    ? "개념"
    : target.kind === "cloze"
      ? "빈칸"
      : slots.every((s) => s.kind === "figure-tag")
        ? "이름표"
        : slots.every((s) => s.kind === "figure-line")
          ? "설명 칸"
          : "문항";
}
