import {
  SCAN_READ_MARKS,
  type SCAN_REVIEW_CAUSE_CODES,
  type ScanGrade,
  type ScanPage,
  type ScanRead,
  type ScanTarget,
} from "@/contracts/conceptBlankScan.contract";

export const SCAN_NO_MODEL_ROW_REASON = "채점 응답을 확인해야 합니다.";

type ReviewCauseCode = (typeof SCAN_REVIEW_CAUSE_CODES)[number];
type SlotCause =
  "read-uncertain" | "read-unreadable" | "marked-unsure" | "no-read";
export type ScanReadMark = (typeof SCAN_READ_MARKS)[number];
export type ScanReviewCause =
  | { code: SlotCause; slotId: string; marks: ScanReadMark[] }
  | { code: Exclude<ReviewCauseCode, SlotCause>; slotId: null };

/**
 * 교사가 확인해야 하는 목표의 까닭 — 채점(`gradeScanPage`)이 이것으로 «확인 필요»를 정하고, 까닭을 보이는 곳이 같은 함수로
 * 그 목표를 알아본다. 발행 스냅숏에서만 정해지므로 판정 글을 견주지 않는다.
 */
export function scanManualReviewReason(
  page: Pick<ScanPage, "form" | "slots">,
  target: Pick<ScanTarget, "manualReviewReason" | "slotIds">,
): string | undefined {
  return (
    target.manualReviewReason ??
    (page.form === "recall"
      ? "자유 서술은 교사가 확인해야 합니다."
      : page.form === "map" &&
          target.slotIds.some((id) =>
            page.slots.some(
              (slot) =>
                slot.id === id &&
                (slot.kind === "meaning" || slot.kind === "example"),
            ),
          )
        ? "옛 뜻·예 지도는 교사가 확인해야 합니다."
        : undefined)
  );
}

/**
 * 자동 채점이 이 목표의 판정을 돌려주지 않았나 — 채점할 때 적은 값(2026-12-07 칸). 그 칸이 서기 전의 판정(NULL)만
 * 판정 글이 고정 문장과 같은지로 가른다. SQL 쪽은 `scanModelRowMissingSql` 로 같은 규칙.
 */
export function scanModelRowMissing(grade: {
  model_row_missing: boolean | null;
  origin: "rule" | "model" | "teacher";
  label: ScanGrade["label"];
  reason: string;
}) {
  return (
    grade.model_row_missing ??
    (grade.origin === "model" &&
      grade.label === "review" &&
      grade.reason === SCAN_NO_MODEL_ROW_REASON)
  );
}
/** `reasonParam` 은 형을 붙인 자리표 그대로(예: "$9::text") — 모든 자리표에 형을 쓰는 규칙을 부르는 쪽에서 지킨다. */
export const scanModelRowMissingSql = (alias: string, reasonParam: string) =>
  `COALESCE(${alias}.model_row_missing, ${alias}.origin='model' AND ${alias}.label='review' AND ${alias}.reason=${reasonParam})`;

/** 읽기 표지 가운데 까닭 곁에 다는 것만, 정해진 차례로. */
export function scanReadMarks(
  tags: readonly string[] | null | undefined,
): ScanReadMark[] {
  return SCAN_READ_MARKS.filter((mark) => tags?.includes(mark));
}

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
    /** 발행 스냅숏이 교사 확인으로 정한 목표(`scanManualReviewReason`) */
    manual: boolean;
  },
  answerForSlot: (slotId: string) =>
    | {
        status: ScanRead["status"];
        resolution?: "text" | "blank" | "review" | null;
        tags?: readonly string[] | null;
      }
    | undefined,
): ScanReviewCause[] {
  if (grade.label !== "review") return [];
  if (grade.origin === "teacher") return [{ code: "teacher", slotId: null }];

  const reasons: ScanReviewCause[] = [];
  for (const slotId of grade.slotIds) {
    const answer = answerForSlot(slotId);
    if (!answer) reasons.push({ code: "no-read", slotId, marks: [] });
    else if (answer.resolution === "review")
      reasons.push({ code: "marked-unsure", slotId, marks: [] });
    else if (answer.resolution) continue;
    else if (answer.status === "uncertain")
      reasons.push({
        code: "read-uncertain",
        slotId,
        marks: scanReadMarks(answer.tags),
      });
    else if (answer.status === "unreadable")
      reasons.push({
        code: "read-unreadable",
        slotId,
        marks: scanReadMarks(answer.tags),
      });
  }
  // 교사 확인 문항의 까닭은 흐린 칸에 가려지지 않는다 — 문항의 까닭 먼저, 칸의 까닭은 그 뒤.
  if (reasons.length)
    return grade.origin === "rule" && grade.manual
      ? [{ code: "manual", slotId: null }, ...reasons]
      : reasons;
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

/** 읽는 모델이 그 칸에서 본 것 — 까닭 문장 끝 괄호에 단다(원장님 2026-12-07 «? 이유 저장도 진행해»). */
export const SCAN_READ_MARK_WORDS = {
  faint: "흐림",
  erased: "지운 자국",
  outside: "답란 밖",
  "red-overlap": "빨간 글씨와 겹침",
} as const satisfies Record<ScanReadMark, string>;

/** «글씨를 확실히 읽지 못했습니다(흐림 · 지운 자국).» — 표지가 없으면 까닭 문장 그대로. */
export function scanSlotCauseWords(
  code: SlotCause,
  marks: readonly ScanReadMark[],
): string {
  const words = SCAN_SLOT_CAUSE_WORDS[code];
  return marks.length
    ? `${words.replace(/\.$/, "")}(${marks.map((mark) => SCAN_READ_MARK_WORDS[mark]).join(" · ")}).`
    : words;
}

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
