import { LOGIN_LANDING } from "@/lib/loginLanding";

/**
 * 에이와 → 오늘수학 로그인의 목적지 값(entry) → 로그인 뒤 열 고정 경로. 값은 이 표에 있는 것만 받는다(바깥 주소 금지).
 * v1(`/api/sso/eywa`) · v2(start → callback → complete) · 계정 연결 확인이 모두 이 표 하나를 읽는다.
 */
export const EYWA_SSO_ENTRIES = {
  /** 문제 추출(2026-12-04, 6c273584b) */
  studio: "/studio#studio",
  /** 개념 백지 «채점 기록» — 에이와 업무지원 «AI 개념 백지 채점» 카드(2026-12-04) */
  "concept-blank-records": "/concept-blank/records",
  /**
   * 기출분석 탭 — 에이와 업무지원 «시험지 분석» 카드(원장님 2026-12-08 «aywa의 기출분석을 오늘 수학의 기출분석 탭으로»).
   * 화면은 작업실이 주소 끝(`#examAnalysis`)으로 고른다 — 열기 전(`EXAM_ANALYSIS_OPEN`)에 그 메뉴가 없는 계정은 작업실 첫 화면.
   * `/studio`가 아니라 `/` — `/studio`는 탭 제목이 «문제 추출»이다(같은 작업실 · 제목만 다르다).
   */
  "exam-analysis": "/#examAnalysis",
} as const;
export type EywaSsoEntry = keyof typeof EYWA_SSO_ENTRIES;
export const EYWA_SSO_ENTRY_NAMES = Object.keys(EYWA_SSO_ENTRIES) as [
  EywaSsoEntry,
  ...EywaSsoEntry[],
];
export const EYWA_STUDIO_ENTRY = "studio" satisfies EywaSsoEntry;
export const EYWA_STUDIO_PATH = EYWA_SSO_ENTRIES.studio;

export function readEywaSsoEntry(value: unknown): EywaSsoEntry | undefined {
  return typeof value === "string" && Object.hasOwn(EYWA_SSO_ENTRIES, value)
    ? (value as EywaSsoEntry)
    : undefined;
}

export function eywaSsoLanding(entry: EywaSsoEntry | undefined) {
  return entry ? EYWA_SSO_ENTRIES[entry] : LOGIN_LANDING;
}
