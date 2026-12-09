import type { ScanSubmissionView } from "@/contracts/conceptBlankScanApi.contract";
import type { ScanRecordSummaryTarget } from "@/contracts/conceptBlankScanRecords.contract";
import {
  SCAN_SLOT_CAUSE_WORDS,
  scanModelRowMissing,
  scanReviewCauses,
  scanSlotCauseWords,
  scanSlotNumbers,
} from "@/lib/concept-blank/scan/reviewCause";

/** Display identity belongs to the frozen page/slot order, never the current uncertainty filter. */
export function scanNumbers(view: ScanSubmissionView) {
  return scanSlotNumbers(view.snapshot.pages);
}
export function latestScanGrades(view: ScanSubmissionView) {
  const latest = new Map<string, ScanSubmissionView["grades"][number]>();
  for (const grade of view.grades) {
    if ((latest.get(grade.targetId)?.sequence ?? -1) < grade.sequence)
      latest.set(grade.targetId, grade);
  }
  return [...latest.values()].sort(
    (a, b) =>
      a.page - b.page ||
      (view.snapshot.pages
        .find((p) => p.number === a.page)
        ?.slots.findIndex((s) => a.slotIds.includes(s.id)) ?? 0) -
        (view.snapshot.pages
          .find((p) => p.number === b.page)
          ?.slots.findIndex((s) => b.slotIds.includes(s.id)) ?? 0),
  );
}
export const scanIsPublished = (view: ScanSubmissionView) =>
  view.state === "graded" || view.state === "teacher-corrected";

/** 판정의 낱말 — 답안 화면과 채점 기록의 요약 상세가 같이 쓴다. ○ · △ · × 는 곁에 색연필 자국으로 그린다. */
export const SCAN_LABEL_WORDS = {
  correct: "충족",
  partial: "일부 충족",
  incorrect: "미충족",
  review: "확인 필요",
} as const;

/** 제출 상태의 이름 — 촬영 화면과 채점 기록이 같이 쓴다. */
export const SCAN_STATE_NAMES = {
  capturing: "촬영 중",
  read: "답 읽는 중",
  checking: "읽은 답 확인",
  graded: "결과 공개",
  "teacher-corrected": "교사 수정",
} as const;

const clip = (text: string) =>
  [...text].length > 40 ? `${[...text].slice(0, 40).join("")}…` : text;

/**
 * «확인 필요»의 까닭 — 칸마다 한 줄. 저장된 판정 글은 «읽은 답을 확인해야 합니다» 한 줄뿐이라 어느 칸이 왜 걸렸는지
 * 안 보였다(원장님 2026-12-07 «? 인 경우 왜 ? 인지 이유를 설명할 수 있게»). 판정에 쓰인 읽기 · 직접 입력 기록에서
 * 짚으므로 다시 채점하지 않고 이미 공개한 답안에도 선다. 교사가 고른 «확인 필요»는 교사가 쓴 까닭 그대로.
 */
export function scanReviewWhy(
  view: ScanSubmissionView,
  grade: ScanSubmissionView["grades"][number],
  /** 학생 첨삭 사진 아래(`numbered: false`)는 확인 번호 없이 칸 이름부터 — 사진에는 그 번호가 없다 */
  { numbered = true }: { numbered?: boolean } = {},
): string[] {
  if (grade.label !== "review") return [];
  const numbers = scanNumbers(view);
  const labels = new Map(
    view.snapshot.pages.flatMap((p) => p.slots).map((s) => [s.id, s.label]),
  );
  const reads = new Map(view.readings.map((read) => [read.slotId, read]));
  const corrections = new Map(
    view.corrections.map((entry) => [entry.readId, entry]),
  );
  return scanReviewCauses(
    {
      ...grade,
      // 새 칸이 없는 응답(되돌린 서버)이면 그 전처럼 — 판정 응답 없음은 판정 글로 가르고, 교사 확인 문항은 칸의 까닭이 없을 때만.
      modelRowMissing:
        grade.modelRowMissing ??
        scanModelRowMissing({ ...grade, model_row_missing: null }),
      manual: grade.manualReview ?? false,
    },
    (slotId) => {
      const read = reads.get(slotId);
      return (
        read && {
          status: read.status,
          resolution: corrections.get(read.id)?.resolution,
          tags: read.tags,
        }
      );
    },
  ).map((cause) => {
    if (cause.slotId === null)
      return cause.code === "no-model-row"
        ? "자동 채점이 이 문항의 판정을 돌려주지 않았습니다."
        : grade.reason;
    const { code, slotId, marks } = cause;
    const label = labels.get(slotId) ?? "답 칸";
    const at = numbered ? `확인 번호 ${numbers.get(slotId)} · ${label}` : label;
    switch (code) {
      case "marked-unsure":
        return `${at} — ${corrections.get(reads.get(slotId)!.id)?.by === "student" ? "학생이" : "교사가"} ${SCAN_SLOT_CAUSE_WORDS[code]}`;
      case "read-uncertain":
        return `${at} — ${scanSlotCauseWords(code, marks)} 읽은 글 «${clip(reads.get(slotId)!.text)}»`;
      default:
        return `${at} — ${scanSlotCauseWords(code, marks)}`;
    }
  });
}

/** 칸이 없는 «확인 필요»의 까닭 — 요약 상세는 판정 글을 싣지 않으므로 누가 · 무엇이 남겼는지만. */
const SUMMARY_WHOLE_CAUSE = {
  "no-model-row": "자동 채점이 이 문항의 판정을 돌려주지 않았습니다.",
  model: "자동 채점 결과는 «확인 필요»입니다.",
  manual: "교사가 확인해야 하는 문항입니다.",
  teacher: "교사가 «확인 필요»로 표시했습니다.",
} as const;

/**
 * 채점 기록의 요약 상세에서 «확인 필요»의 까닭 — 답안 화면(`scanReviewWhy`)과 같은 낱말이되 읽은 글 · 누가 남겼는지 · 판정 글은 없다.
 */
export function scanSummaryWhy(target: ScanRecordSummaryTarget): string[] {
  return target.reviewCauses.map(({ code, slot, marks }) =>
    code in SCAN_SLOT_CAUSE_WORDS
      ? `${slot ? `확인 번호 ${slot.number} · ${slot.label}` : "답 칸"} — ${scanSlotCauseWords(code as keyof typeof SCAN_SLOT_CAUSE_WORDS, marks ?? [])}`
      : SUMMARY_WHOLE_CAUSE[code as keyof typeof SUMMARY_WHOLE_CAUSE],
  );
}
