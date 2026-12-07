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
