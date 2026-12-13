import { SCAN_GRADE_MARKS } from "@/contracts/conceptBlankScan.contract";
import type { ScanRecordRow } from "@/contracts/conceptBlankScanRecords.contract";
/** 공개된 최신 판정의 개수 한 줄 — 총점 없음(23 · 26 §13). */
export function verdictLine(row: ScanRecordRow) {
  if (!row.published) return "";
  const { correct, partial, incorrect, review } = row.verdicts;
  return [
    [SCAN_GRADE_MARKS.correct, correct],
    [SCAN_GRADE_MARKS.partial, partial],
    [SCAN_GRADE_MARKS.incorrect, incorrect],
    ["확인 필요", review],
  ]
    .filter(([, n]) => Number(n) > 0)
    .map(([mark, n]) => `${mark} ${n}`)
    .join(" · ");
}
/**
 * 학생 아래 반 줄 — 공개한 답안은 «그때 반»(처음 공개할 때 적은 반), 지금 반이 다르면 둘째 줄에 «지금 반».
 * 원장님 2026-12-07 «채점 기록이 학생에게 남을 수 있게» · 문구는 Codex 협의 §3. 공개 전 답안은 지금 반 하나.
 */
export function classLines(row: ScanRecordRow): string[] {
  const now = row.student.className;
  const then = row.student.classAtTime;
  if (!then) return [now];
  const first =
    then.name !== null
      ? `그때 반 ${then.name}`
      : then.basis === "legacy-unknown"
        ? "그때 반 기록 없음"
        : "그때 반 미확인";
  if (then.name === now) return [first];
  // 지금 반이 없으면 className 은 «퇴원» 같은 상태 낱말이다 — «지금 반 퇴원»으로 읽히지 않게
  return [first, row.student.rosterStatus ? now : `지금 반 ${now}`];
}
export function photoLine(row: ScanRecordRow) {
  const { total, saved, viewable } = row.pages;
  if (!saved) return "사진 없음";
  if (!viewable) return "사진 보존 기간 지남";
  return viewable < saved
    ? `사진 ${viewable}/${total}쪽 · ${saved - viewable}쪽 지남`
    : `사진 ${saved}/${total}쪽`;
}
