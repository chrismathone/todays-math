import "server-only";
import type { AccountAccess } from "@/contracts/accountAccess.contract";
import { authorizeAccount } from "@/lib/accountAccess";
import {
  EXAM_ANALYSIS_NO_BRANCH_MESSAGE,
  examAnalysisAllowed,
  examAnalysisHiddenStatus,
  examAnalysisUploadBranch,
  examPaperScopeOf,
} from "./gate";

/**
 * 기출분석 라우트의 문 — 로그인 · 승인 · 같은 사이트(쓰기)는 `authorizeAccount`, 메뉴 관문은 `examAnalysisAllowed`.
 * 관문(proxy)이 이미 걸렀어도 라우트가 다시 본다 — 열기 전에는 최고관리자 밖에 404 다.
 */
export type ExamAnalysisActor = {
  account: AccountAccess;
  /** 시험지 where 조각 — 최고관리자 `{}` · 지점 사람 `{ branchId }` · 지점 없음 null(아무것도 안 보인다) */
  scope: { branchId?: string } | null;
};

const json = (status: number, code: string, message: string) =>
  Response.json(
    { error: { code, message } },
    { status, headers: { "Cache-Control": "no-store" } },
  );

export const examNotFound = (message = "시험지를 찾을 수 없습니다.") =>
  json(404, "NOT_FOUND", message);
export const examBadRequest = (message: string) =>
  json(400, "BAD_REQUEST", message);
export const examConflict = (message: string) => json(409, "CONFLICT", message);
export const examUnavailable = (message: string) =>
  json(503, "UNAVAILABLE", message);
export const examForbidden = (message: string) =>
  json(403, "FORBIDDEN", message);

export async function examAnalysisActor(
  request: Request,
): Promise<
  | { actor: ExamAnalysisActor; response: null }
  | { actor: null; response: Response }
> {
  const { account, response } = await authorizeAccount(request);
  if (response) return { actor: null, response };
  if (!examAnalysisAllowed(account)) {
    const status = examAnalysisHiddenStatus();
    return {
      actor: null,
      response:
        status === 404
          ? json(404, "NOT_FOUND", "찾을 수 없습니다.")
          : json(403, "FORBIDDEN", "사용 권한이 없는 메뉴입니다."),
    };
  }
  return {
    actor: { account, scope: examPaperScopeOf(account) },
    response: null,
  };
}

/** 올리는 사람의 지점 — 없으면 403 «지점에 속한 계정에서 올릴 수 있습니다» */
export function examUploadBranchOr403(
  account: AccountAccess,
):
  | { branchId: string; response: null }
  | { branchId: null; response: Response } {
  const branchId = examAnalysisUploadBranch(account);
  return branchId
    ? { branchId, response: null }
    : {
        branchId: null,
        response: examForbidden(EXAM_ANALYSIS_NO_BRANCH_MESSAGE),
      };
}

/** JSON 본문 — 상한을 넘거나 JSON 이 아니면 null */
export async function readExamJson(
  request: Request,
  maxBytes = 64_000,
): Promise<unknown> {
  const text = await request.text().catch(() => null);
  if (text === null || text.length > maxBytes) return null;
  if (!text.trim()) return {};
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return null;
  }
}
