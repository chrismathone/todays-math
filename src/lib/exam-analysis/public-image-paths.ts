/**
 * 🔴 기출분석에서 **로그인 없이 열리는 주소는 이 둘뿐이다**(리드 2026-12-07):
 *   GET · HEAD `/api/exam-analysis/{시험지 cuid}/chart/{차트}`
 *   GET · HEAD `/api/exam-analysis/{시험지 cuid}/section-image/{섹션}`
 * 네이버 블로그 글에 붙는 PNG 라 블로그를 읽는 누구나(로그인 없이) 가져가야 한다. 주는 것은 시험지에서 그린 PNG 뿐이다.
 *
 * `src/proxy.ts` 가 이 함수 하나로 관문을 연다 — 그래서 무거운 import(그림 렌더러 · DB)가 없다.
 * 차트 · 섹션 이름 목록은 렌더러의 목록과 같아야 한다(`examAnalysisPublicImages.test.ts` 가 견준다).
 * 시험지 id 는 Prisma `cuid()` 꼴만 — 겹치지 않는 id 이지 비밀은 아니다(리드: 서명 없이 이대로).
 */
export const PUBLIC_CHART_TYPES = [
  "difficulty",
  "type-radar",
  "ability-radar",
  "combined-radar",
  "topic-bar",
  "discrimination",
] as const;

export const PUBLIC_SECTION_KEYS = ["intro"] as const;

const PAPER_ID = "c[a-z0-9]{24}";
const PUBLIC_IMAGE_PATH = new RegExp(
  `^/api/exam-analysis/${PAPER_ID}/(?:chart/(?:${PUBLIC_CHART_TYPES.join("|")})|section-image/(?:${PUBLIC_SECTION_KEYS.join("|")}))$`,
);

export function isExamAnalysisPublicImageRead(
  method: string,
  pathname: string,
): boolean {
  return (
    (method === "GET" || method === "HEAD") && PUBLIC_IMAGE_PATH.test(pathname)
  );
}
