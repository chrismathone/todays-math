/**
 * 오늘 영어 «문제 추출» API 셋(`/api/english/extract/page` · `/read` · `/solution`)의 HTTP 틀 — 수학 «문제 추출»
 * (`/api/studio/ai` · `src/lib/studio-ai/handler.ts`)과 같은 꼴이다.
 *
 * 순서: 로그인 401 · 역할 · 같은 출처 403(`authorizeStudio` — 수학과 같은 함수) → 메뉴 403(«문제 추출» `studio` —
 *       관문 `accountRouteAllowed` 와 같은 규칙 `englishRouteAllowed`) → JSON 아님 415 → 본문 상한 413 → 동시 상한 429 →
 *       계약 위반 400 → 모델 → 응답도 계약 스키마로 확인해 낸다. 감사는 수학과 같은 `ai.execute`.
 * 동시 상한은 한 사람 둘 · 서버 한 대 여덟 — 영어 라우트 셋이 같이 센다(수학의 셈과는 따로).
 * 실패는 까닭을 갈라 D-08 문구로(아래 `failure`). 처리기는 다시 묻지 않는다 — 다시 시도는 화면의 몫이다(해설만 못 읽은 답을
 * 서버 함수가 한 번 더 묻는다 — `run.server.ts`).
 * 응답의 실패 꼴은 수학과 같은 `{ error: "문구" }` — 화면이 수학의 읽기(`readAiJson`)를 그대로 쓴다.
 */
import "server-only";

import type { ZodType } from "zod";

import {
  englishExtractOpenFor,
  englishExtractUsable,
} from "@/contracts/accountAccess.contract";
import { englishRouteAllowed } from "@/lib/accountRouteAccess";
import { recordAudit } from "@/lib/audit";
import {
  badRequestDetail,
  bodyShape,
  describeFailure,
} from "@/lib/errorLog/describe";
import { noteErrorLog } from "@/lib/errorLog/scope";
import { StudioApiError } from "@/lib/studio-ai/errors";
import {
  authorizeStudio,
  STUDIO_HEADERS as headers,
} from "@/lib/studio-ai/guard";
import {
  STUDIO_AI_PLATFORM_BODY_LIMIT,
  STUDIO_AI_TOO_LARGE,
} from "@/lib/studio-ai/limits";

import { EnglishExtractImageError } from "./labels.server";
import { EnglishExtractUnreadableError } from "./modelJson";
import {
  EnglishExtractConfigError,
  EnglishExtractNeedsImageError,
} from "./run.server";

/** 처리기의 시간 한도 — 수학과 같다(경로 상한 300초 안) */
const DEADLINE_MS = 240_000;
const PER_USER = 2;
const PER_SERVER = 8;

export const ENGLISH_EXTRACT_MESSAGES = {
  forbidden: "이 작업을 사용할 권한이 없습니다.",
  notJson: "JSON 요청이 필요합니다.",
  badRequest: "그림과 요청 내용을 확인해 주세요.",
  badImage: "그림을 읽지 못했습니다.",
  needsImage:
    "그림이 필요한 문항입니다. 지금 해설 모델은 그림을 받지 않아 해설을 만들지 않았습니다.",
  tooMany: "진행 중인 AI 작업이 끝나면 다시 시도해 주세요.",
  notConfigured: "AI 연결이 설정되지 않았습니다.",
  upstreamBusy: "AI 서버가 응답하지 않습니다. 잠시 후 다시 시도해 주세요.",
  rateLimited: "AI 사용량 한도에 도달했습니다. 잠시 후 다시 시도해 주세요.",
  timedOut: "AI 작업 시간이 초과되었습니다. 다시 시도해 주세요.",
  unavailable: "AI 연결을 확인하지 못했습니다.",
} as const;

const activeUsers = new Map<string, number>();
let active = 0;

const json = (
  body: unknown,
  status = 200,
  extra: Record<string, string> = {},
) => Response.json(body, { status, headers: { ...headers, ...extra } });
const fail = (
  message: string,
  status: number,
  extra: Record<string, string> = {},
) => json({ error: message }, status, extra);

class EnglishExtractTooLargeError extends Error {}

/** 본문을 상한까지만 읽는다 — 길이 머리가 없거나 거짓이어도 상한을 넘으면 413 */
async function readBody(request: Request, signal: AbortSignal) {
  const reader = request.body?.getReader();
  if (!reader) throw new SyntaxError("본문이 없다");
  const cancel = () => void reader.cancel().catch(() => undefined);
  signal.addEventListener("abort", cancel, { once: true });
  const decoder = new TextDecoder();
  let size = 0,
    raw = "";
  try {
    while (true) {
      signal.throwIfAborted();
      const { done, value } = await reader.read();
      signal.throwIfAborted();
      if (done) break;
      size += value.byteLength;
      if (size > STUDIO_AI_PLATFORM_BODY_LIMIT) {
        await reader.cancel().catch(() => undefined);
        throw new EnglishExtractTooLargeError();
      }
      raw += decoder.decode(value, { stream: true });
    }
    return JSON.parse(raw + decoder.decode()) as unknown;
  } finally {
    signal.removeEventListener("abort", cancel);
    reader.releaseLock();
  }
}

/** AI 쪽 실패를 까닭별 문구로. 개발자용 원문은 오류 기록에만(`noteErrorLog`) */
function failure(
  error: unknown,
  failed: string,
  timeout: AbortSignal,
): Response {
  noteErrorLog({ kind: "ai-rejected", detail: describeFailure(error) });
  // 🔴 `error` 를 instanceof 로 줄줄이 좁혀 쓰지 않는다 — 갈래마다 따로 묻는다(20번 교훈 2026-10-06 · 형이 만들어지는 차례)
  const upstream = error instanceof StudioApiError ? error : null;
  const timedOut =
    timeout.aborted ||
    (error instanceof Error && error.name === "TimeoutError");
  if (timedOut) return fail(ENGLISH_EXTRACT_MESSAGES.timedOut, 504);
  if (error instanceof EnglishExtractImageError)
    return fail(ENGLISH_EXTRACT_MESSAGES.badImage, 400);
  if (error instanceof EnglishExtractConfigError)
    return fail(ENGLISH_EXTRACT_MESSAGES.notConfigured, 503);
  if (error instanceof EnglishExtractNeedsImageError)
    return fail(ENGLISH_EXTRACT_MESSAGES.needsImage, 422);
  if (error instanceof EnglishExtractUnreadableError) return fail(failed, 502);
  if (upstream) {
    if (upstream.status === 429)
      return fail(
        ENGLISH_EXTRACT_MESSAGES.rateLimited,
        429,
        upstream.retryAfterMs
          ? { "Retry-After": String(Math.ceil(upstream.retryAfterMs / 1000)) }
          : {},
      );
    // 키 · 모델 이름을 상류가 거절했다 — 우리 설정 탓이다
    if ([401, 403, 404].includes(upstream.status) || upstream.status === 503)
      return fail(
        upstream.retryable
          ? ENGLISH_EXTRACT_MESSAGES.upstreamBusy
          : ENGLISH_EXTRACT_MESSAGES.notConfigured,
        503,
      );
    // 배관이 스스로 낸 실패(끝까지 쓰지 않음 · 빈 응답)는 502 — 상류의 5xx 만 «바쁘다»
    if (upstream.status >= 500 && upstream.status !== 502)
      return fail(ENGLISH_EXTRACT_MESSAGES.upstreamBusy, 503);
  }
  // 못 읽은 답 · 끝까지 쓰지 않은 답 · 그 밖 — 읽기 실패
  return fail(failed, 502);
}

export interface EnglishExtractRouteSpec<Input, Output> {
  /** 오류 기록의 action — `english-extract-page` · `english-extract-read` · `english-extract-solution` */
  action: string;
  request: ZodType<Input>;
  response: ZodType<Output>;
  /** 못 읽음(502) 문구 */
  failed: string;
  run: (input: Input, signal: AbortSignal) => Promise<Output>;
}

async function post<Input, Output>(
  request: Request,
  owner: string,
  spec: EnglishExtractRouteSpec<Input, Output>,
): Promise<Response> {
  if (
    request.headers.get("content-type")?.split(";")[0].trim() !==
    "application/json"
  )
    return fail(ENGLISH_EXTRACT_MESSAGES.notJson, 415);
  if (
    Number(request.headers.get("content-length")) >
    STUDIO_AI_PLATFORM_BODY_LIMIT
  )
    return fail(STUDIO_AI_TOO_LARGE, 413);
  if (active >= PER_SERVER || (activeUsers.get(owner) ?? 0) >= PER_USER)
    return fail(ENGLISH_EXTRACT_MESSAGES.tooMany, 429);
  active++;
  activeUsers.set(owner, (activeUsers.get(owner) ?? 0) + 1);
  const timeout = AbortSignal.timeout(DEADLINE_MS);
  const signal = AbortSignal.any([request.signal, timeout]);
  noteErrorLog({ userId: owner, action: spec.action });
  try {
    let input: Input;
    let raw: unknown;
    try {
      raw = await readBody(request, signal);
      input = spec.request.parse(raw);
    } catch (error) {
      signal.throwIfAborted();
      if (error instanceof EnglishExtractTooLargeError)
        return fail(STUDIO_AI_TOO_LARGE, 413);
      noteErrorLog({
        detail: badRequestDetail(error),
        context: { requestShape: bodyShape(raw, ["kind"]) },
      });
      return fail(ENGLISH_EXTRACT_MESSAGES.badRequest, 400);
    }
    const output = spec.response.parse(await spec.run(input, signal));
    signal.throwIfAborted();
    return json(output);
  } catch (error) {
    // 화면이 끊은 요청 — 받을 쪽이 없다
    if (request.signal.aborted)
      return new Response(null, { status: 499, headers });
    return failure(error, spec.failed, timeout);
  } finally {
    active--;
    const count = (activeUsers.get(owner) ?? 1) - 1;
    if (count) activeUsers.set(owner, count);
    else activeUsers.delete(owner);
  }
}

/** 라우트 처리기 — 문지기 · 감사까지. `withErrorLog` 는 라우트 파일이 감싼다(전수 가드가 파일의 경로를 본다). */
export function englishExtractHandler<Input, Output>(
  spec: EnglishExtractRouteSpec<Input, Output>,
) {
  return async (request: Request): Promise<Response> => {
    let owner: string | undefined;
    try {
      const access = await authorizeStudio(request);
      if (access.response) return access.response;
      const user = access.user!;
      // 메뉴(지점 상한 · 원장 · 개인 설정을 거친 세션의 메뉴) — 관문과 같은 규칙을 라우트도 본다
      if (
        // 열기 전(`ENGLISH_EXTRACT_OPEN`)에는 최고관리자만 — 관문 `accountRouteAllowed` 와 같은 판정
        !englishExtractOpenFor(user) ||
        (!englishExtractUsable({ ...user, menus: user.menus ?? [] }) &&
          !englishRouteAllowed(
            user.menus ?? [],
            request.method,
            new URL(request.url).pathname,
          ))
      )
        return fail(ENGLISH_EXTRACT_MESSAGES.forbidden, 403);
      owner = user.id;
      const response = await post(request, owner, spec);
      await recordAudit({
        userId: owner,
        actorId: owner,
        action: "ai.execute",
        outcome: response.ok ? "success" : "failed",
        details: { httpStatus: response.status, task: spec.action },
      });
      return response;
    } catch {
      if (owner)
        await recordAudit({
          userId: owner,
          actorId: owner,
          action: "ai.execute",
          outcome: "failed",
          details: { httpStatus: 503, task: spec.action },
        });
      return fail(ENGLISH_EXTRACT_MESSAGES.unavailable, 503);
    }
  };
}
