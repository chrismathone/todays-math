/**
 * 기출분석 메뉴 관문 — 화면 · 관문(proxy) · 라우트가 같은 판정을 쓴다(순수 함수 · 브라우저 · 서버 공용).
 *
 * 열기 전(`EXAM_ANALYSIS_OPEN = false`, `src/contracts/accountAccess.contract.ts`)에는 최고관리자(· 미리 쓰는 계정
 * `EXAM_ANALYSIS_PREVIEW_ACCOUNT_IDS`)만 연다 —
 * 개발 서버(NODE_ENV !== "production")에서도 같다. 연 뒤로는 계정의 실제 메뉴(개인 ∩ 지점)에 `examAnalysis` 가 있어야 한다.
 * 세션 메뉴는 이미 같은 규칙으로 걸러져 오지만(`workspaceMenuPolicy.server.ts`), 판정을 메뉴에만 맡기지 않는다.
 */
import {
  EXAM_ANALYSIS_OPEN,
  examAnalysisPreviewer,
  type AccountAccess,
} from "@/contracts/accountAccess.contract";

export const EXAM_ANALYSIS_API = "/api/exam-analysis";

export function examAnalysisAllowed(
  account: Pick<AccountAccess, "approvalStatus" | "menus" | "isSuperAdmin"> & {
    id?: string | null;
    branchId?: string | null;
  },
  open: boolean = EXAM_ANALYSIS_OPEN,
): boolean {
  return (
    account.approvalStatus === "approved" &&
    (open || examAnalysisPreviewer(account)) &&
    account.menus.includes("examAnalysis")
  );
}

/** `/api/exam-analysis` 와 그 아래 — `/api/exam-analysis-x` 는 아니다 */
export function isExamAnalysisApiPath(path: string): boolean {
  return path === EXAM_ANALYSIS_API || path.startsWith(`${EXAM_ANALYSIS_API}/`);
}

/** 열기 전 막힌 사람에게는 있는 줄도 모르게 404 — 연 뒤로는 다른 메뉴처럼 403 */
export function examAnalysisHiddenStatus(
  open: boolean = EXAM_ANALYSIS_OPEN,
): 403 | 404 {
  return open ? 403 : 404;
}

/**
 * 시험지가 보이는 범위 — 최고관리자는 전부(지점 칸이 빈 «지점 없음» 시험지까지), 지점 사람은 자기 지점 전부
 * (같은 지점끼리 서로 보고 고친다 · `{ branchId }` 는 지점 칸이 빈 시험지를 고르지 않는다), 지점이 없는 일반 계정은 없음.
 * 🔴 지점 없는 일반 계정에 `{ branchId: null }` 을 주면 «지점 없음» 시험지가 보인다 — null(아무것도 없음)로 둔다.
 */
export function examPaperScopeOf(
  account: Pick<AccountAccess, "isSuperAdmin" | "branchId">,
): { branchId?: string } | null {
  if (account.isSuperAdmin === true) return {};
  return account.branchId ? { branchId: account.branchId } : null;
}

/** 지점이 없는 일반 계정(최고관리자 아님)이 시험지를 올리거나 학교 경향을 볼 때 — 라우트의 403 문장 */
export const EXAM_ANALYSIS_NO_BRANCH_MESSAGE =
  "지점에 속한 계정에서 올릴 수 있습니다";

/** 지점이 없는 일반 계정의 [시험지 올리기] 자리 — 화면의 한 줄(D-07 합의 2026-12-07 · 13px 보조 글자) */
export const EXAM_ANALYSIS_UPLOAD_NOTE =
  "시험지를 올리려면 소속 지점이 필요합니다.";

/**
 * 시험지를 올리면 어느 지점의 것이 되나 — **판정은 여기 하나**(리드 2026-12-07 (b) · 원장님 2026-12-08).
 * - 지점 사람 · 지점이 있는 최고관리자: 자기 지점.
 * - 지점이 없는 최고관리자: «지점 없음»(`branchId: null` — 지점 칸이 빈 시험지 · 최고관리자만 본다).
 * - 지점이 없는 일반 계정: null(라우트는 403 · 화면은 단추 대신 `EXAM_ANALYSIS_UPLOAD_NOTE`).
 */
export function examAnalysisUploadTarget(
  account: Pick<AccountAccess, "branchId" | "isSuperAdmin">,
): { branchId: string | null } | null {
  if (account.branchId) return { branchId: account.branchId };
  return account.isSuperAdmin === true ? { branchId: null } : null;
}

/** [시험지 올리기] · [기출분석 하기]를 세우나 — `examAnalysisUploadTarget` 이 자리를 내면 */
export function examAnalysisCanUpload(
  account: Pick<AccountAccess, "branchId" | "isSuperAdmin">,
): boolean {
  return examAnalysisUploadTarget(account) !== null;
}
