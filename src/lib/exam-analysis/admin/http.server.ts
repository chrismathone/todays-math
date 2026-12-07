import "server-only";
import type { z } from "zod";
import { firstIssueMessage } from "@/contracts/examAnalysisAdmin.contract";
import { authorizeAccount } from "@/lib/accountAccess";
import { readExamJson } from "../access.server";

/**
 * 관리 콘솔 «기출분석 관리» 라우트(`/api/admin/exam-analysis/**`)의 문과 응답.
 * 문은 관리 콘솔의 것 — 최고관리자만(관문 proxy 의 `/api/admin/**` 규칙과 같다). 기출분석 메뉴 관문과 겹치지 않는다.
 */
const NO_STORE = { "Cache-Control": "no-store" } as const;

export const adminJson = (body: unknown, status = 200) =>
  Response.json(body, { status, headers: NO_STORE });
export const adminError = (status: number, code: string, message: string) =>
  adminJson({ error: { code, message } }, status);
export const adminBadRequest = (message: string) =>
  adminError(400, "BAD_REQUEST", message);
export const adminNotFound = (message: string) =>
  adminError(404, "NOT_FOUND", message);

/** 최고관리자 — 쓰기는 같은 사이트에서 온 요청만(`authorizeAccount`) */
export function examAdminAccess(request: Request) {
  return authorizeAccount(request, true, true);
}

/** 경로의 id — cuid/uuid 길이 밖이면 없는 것으로 */
export function adminIdOk(id: string): boolean {
  return id.length > 0 && id.length <= 50;
}

/** JSON 본문을 계약으로 읽는다 — 틀리면 원본 문구(없으면 `fallback`)로 400 */
export async function parseAdminBody<S extends z.ZodType>(
  request: Request,
  schema: S,
  fallback?: string,
): Promise<
  { data: z.infer<S>; response: null } | { data: null; response: Response }
> {
  const raw = await readExamJson(request);
  if (raw === null)
    return {
      data: null,
      response: adminBadRequest(fallback ?? "유효하지 않은 요청입니다"),
    };
  const parsed = schema.safeParse(raw);
  if (!parsed.success)
    return {
      data: null,
      response: adminBadRequest(firstIssueMessage(parsed.error, fallback)),
    };
  return { data: parsed.data, response: null };
}
