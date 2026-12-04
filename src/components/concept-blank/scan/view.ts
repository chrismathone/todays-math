import type { ScanSubmissionView } from "@/contracts/conceptBlankScanApi.contract";

/** Display identity belongs to the frozen page/slot order, never the current uncertainty filter. */
export function scanNumbers(view: ScanSubmissionView) {
  return new Map(
    view.snapshot.pages
      .flatMap((page) => page.slots)
      .map((slot, i) => [slot.id, i + 1]),
  );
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

/** 제출 상태의 이름 — 촬영 화면과 채점 기록이 같이 쓴다. */
export const SCAN_STATE_NAMES = {
  capturing: "촬영 중",
  read: "답 읽는 중",
  checking: "읽은 답 확인",
  graded: "결과 공개",
  "teacher-corrected": "교사 수정",
} as const;
