import type {
  SCAN_REVIEW_CAUSE_CODES,
  ScanGrade,
  ScanRead,
} from "@/contracts/conceptBlankScan.contract";

export const SCAN_NO_MODEL_ROW_REASON = "채점 응답을 확인해야 합니다.";

type ReviewCauseCode = (typeof SCAN_REVIEW_CAUSE_CODES)[number];
type SlotCause =
  "read-uncertain" | "read-unreadable" | "marked-unsure" | "no-read";
type ReviewCause =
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
): ReviewCause[] {
  if (grade.label !== "review") return [];
  if (grade.origin === "teacher") return [{ code: "teacher", slotId: null }];

  const reasons: ReviewCause[] = [];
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
