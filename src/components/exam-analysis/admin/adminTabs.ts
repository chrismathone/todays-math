/**
 * «기출분석 관리» 하위 탭 — 서버 쪽(주소 읽기 `page.tsx`)과 화면이 같이 쓴다.
 * 원본 ADMIN_TABS 차례(레퍼런스 · 피드백/학습 · 난이도 보정 · 강사) + 최고관리자 화면 셋(조정자 2026-12-07 ①).
 */
export const ADMIN_TAB_KEYS = [
  "references",
  "feedback",
  "calibration",
  "teachers",
  "schools",
  "uploads",
  "quality",
] as const;
export type AdminTabKey = (typeof ADMIN_TAB_KEYS)[number];

export const ADMIN_TAB_LABELS: Readonly<Record<AdminTabKey, string>> = {
  references: "레퍼런스",
  feedback: "피드백/학습",
  calibration: "난이도 보정",
  teachers: "강사",
  schools: "학교",
  uploads: "업로드 정리",
  quality: "품질 지표",
};

/** 주소의 `?tab=` — 모르는 값 · 없음은 첫 탭 */
export function adminTabOf(raw: string | null | undefined): AdminTabKey {
  return (ADMIN_TAB_KEYS as readonly string[]).includes(raw ?? "")
    ? (raw as AdminTabKey)
    : "references";
}

/** 다시 열 주소 — 첫 탭은 `?tab=` 없이, 강사 탭만 고른 지점을 싣는다 */
export function adminTabSearch(
  tab: AdminTabKey,
  branchId: string | null,
): string {
  const params = new URLSearchParams();
  if (tab !== "references") params.set("tab", tab);
  if (tab === "teachers" && branchId) params.set("branchId", branchId);
  const query = params.toString();
  return query ? `?${query}` : "";
}
