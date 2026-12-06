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

/** 자동 채점이 이 칸의 판정을 돌려주지 않았을 때 남는 자리표 글(`grade.ts`) */
const NO_MODEL_ROW = "채점 응답을 확인해야 합니다.";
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
): string[] {
  if (grade.label !== "review") return [];
  if (grade.origin === "teacher") return [grade.reason];
  const numbers = scanNumbers(view);
  const labels = new Map(
    view.snapshot.pages.flatMap((p) => p.slots).map((s) => [s.id, s.label]),
  );
  const lines: string[] = [];
  for (const slotId of grade.slotIds) {
    const at = `확인 번호 ${numbers.get(slotId)} · ${labels.get(slotId) ?? "답 칸"}`;
    const read = view.readings.find((r) => r.slotId === slotId);
    const correction = read
      ? view.corrections.filter((c) => c.readId === read.id).at(-1)
      : undefined;
    if (correction) {
      if (correction.resolution === "review")
        lines.push(
          `${at} — ${correction.by === "student" ? "학생이" : "교사가"} «확인하기 어려움»으로 남겼습니다.`,
        );
    } else if (!read) lines.push(`${at} — 읽은 기록이 없습니다.`);
    else if (read.status === "uncertain")
      lines.push(
        `${at} — 글씨를 확실히 읽지 못했습니다. 읽은 글 «${clip(read.text)}»`,
      );
    else if (read.status === "unreadable")
      lines.push(`${at} — 쓴 글을 읽지 못했습니다.`);
  }
  if (lines.length) return lines;
  if (grade.reason === NO_MODEL_ROW)
    return ["자동 채점이 이 문항의 판정을 돌려주지 않았습니다."];
  return [grade.reason];
}
