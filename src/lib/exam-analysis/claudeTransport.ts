import "server-only";

import { CLAUDE_DEFAULT_MODEL } from "@/lib/ai/claudeModels";

import { currentExamClaudeInterceptor } from "./claudeIntercept";
import { examTokenCostNanoUsd, type ExamClaudeUsage } from "./usage";

/**
 * 기출분석의 Claude 공용 전송 — 기본 분석 · 확장 분석 · 총평 · 블로그 글 · 학교 경향 요약이 모두 이 길로 간다
 * (머지 검토 `docs/planning/mathlab-merge-review-20261204.md` §4).
 *
 * 스튜디오 `studio-ai/api.ts` 를 쓰지 않는 까닭: 그 길은 그림 한 장 · 110초다. 시험지는 PDF 한 벌이거나
 * 그림 여러 장이고, 호출마다 시간 제한이 다르다. 원형은 측정에 쓴 전송(`scripts/qa/mathlab-claude-bench/
 * mathlab-copy.patch`)이다.
 *
 * - 언제나 흐름(`stream: true`)으로 받는다 — 긴 출력에서 연결이 놀다 끊기지 않게. 조각마다 `onText` 를 부른다
 *   (블로그 글처럼 화면에 흘려보내는 쪽이 쓴다). 끝은 돌려받는 약속이, 오류는 `ExamClaudeError` 가 알린다.
 * - 키는 서버 환경변수 `ANTHROPIC_API_KEY` 만. 시험은 `deps.fetch` 를 갈아 끼운다(실호출 금지).
 * - `temperature` 와 `thinking: disabled` 는 보내지 않는다 — Sonnet 5.5 는 둘 다 400 으로 거절한다.
 *   깊이는 `output_config.effort` 로만 정한다(기본 low — 측정 판정).
 * - 끝난 까닭이 `end_turn` 이 아니면 잘린 답을 돌려주지 않는다. 그래도 든 토큰은 오류에 실린다.
 * - 오류에는 HTTP 상태만 싣는다 — 상류 본문에는 키 · 원문이 섞일 수 있다.
 */

export const ANTHROPIC_MESSAGES_URL = "https://api.anthropic.com/v1/messages";

export type ExamClaudeFileMime =
  "application/pdf" | "image/png" | "image/jpeg" | "image/webp" | "image/gif";

export interface ExamClaudeFile {
  mime: ExamClaudeFileMime;
  /** base64(데이터 URI 머리 없이) */
  data: string;
}

export interface ExamClaudeRequest {
  prompt: string;
  /** 지시문 앞에 놓인다 — PDF 는 document 블록, 그림은 image 블록 */
  files?: readonly ExamClaudeFile[];
  system?: string;
  /** 기본 `CLAUDE_DEFAULT_MODEL`(Sonnet 5.5) */
  model?: string;
  maxTokens: number;
  /** 기본 low */
  effort?: "low" | "medium" | "high";
  /** 이 호출 하나의 시간 제한(받기 끝까지) */
  timeoutMs: number;
  /** 부르는 쪽이 끊을 때 */
  signal?: AbortSignal;
  /** 답 글 조각이 올 때마다(생각 블록은 빼고) */
  onText?: (chunk: string) => void;
  /**
   * 구조화 출력 — 있으면 `output_config.format = { type: "json_schema", schema }` 로 받은 그대로 싣는다.
   * 스키마가 API 제약(모든 object 에 additionalProperties: false 등)을 지키는지는 부르는 쪽이 본다.
   */
  jsonSchema?: Record<string, unknown>;
}

export interface ExamClaudeResult {
  text: string;
  /** 상류가 알려 준 모델 — 없으면 요청한 모델 */
  model: string;
  stopReason: string;
  usage: ExamClaudeUsage;
  /** 요청한 모델의 값표로 센 비용 — 값표에 없으면 null */
  costNanoUsd: number | null;
  elapsedMs: number;
}

export type ExamClaudeErrorCode =
  | "anthropic-key-missing"
  | "claude-file-format"
  | "claude-network-failed"
  | "claude-http-failed"
  | "claude-timeout"
  | "claude-aborted"
  | "claude-stream-error"
  | "claude-unexpected-content"
  | "claude-stop-reason";

/** 키 · 상류 본문을 싣지 않는 실패 */
export class ExamClaudeError extends Error {
  readonly code: ExamClaudeErrorCode;
  readonly status?: number;
  readonly stopReason?: string;
  /** 실패했어도 상류가 센 토큰(있으면) */
  readonly usage?: ExamClaudeUsage;
  readonly costNanoUsd?: number | null;

  constructor(
    code: ExamClaudeErrorCode,
    extra: {
      status?: number;
      stopReason?: string;
      usage?: ExamClaudeUsage;
      costNanoUsd?: number | null;
    } = {},
  ) {
    super(code);
    this.name = "ExamClaudeError";
    this.code = code;
    this.status = extra.status;
    this.stopReason = extra.stopReason;
    this.usage = extra.usage;
    this.costNanoUsd = extra.costNanoUsd;
  }
}

const FILE_MIMES: ReadonlySet<string> = new Set<ExamClaudeFileMime>([
  "application/pdf",
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/gif",
]);

function fileBlock(file: ExamClaudeFile) {
  if (
    !FILE_MIMES.has(file.mime) ||
    typeof file.data !== "string" ||
    !file.data ||
    file.data.startsWith("data:")
  )
    throw new ExamClaudeError("claude-file-format");
  const source = {
    type: "base64" as const,
    media_type: file.mime,
    data: file.data,
  };
  return file.mime === "application/pdf"
    ? { type: "document" as const, source }
    : { type: "image" as const, source };
}

const count = (value: unknown) =>
  typeof value === "number" && Number.isSafeInteger(value) && value >= 0
    ? value
    : null;

type Deps = { fetch?: typeof fetch; now?: () => number };

/**
 * 공용 전송의 문 — 이 요청의 흐름에 가로채기(`claudeIntercept.ts` — 시연 녹화본)가 걸려 있으면 그쪽이 답하거나
 * 실제로 보낸다. 없으면(평소 · 다른 계정 · 다른 파일) 바로 보낸다.
 */
export function callClaude(
  request: ExamClaudeRequest,
  deps: Deps = {},
): Promise<ExamClaudeResult> {
  const intercept = currentExamClaudeInterceptor();
  return intercept
    ? intercept(request, () => sendClaude(request, deps))
    : sendClaude(request, deps);
}

async function sendClaude(
  request: ExamClaudeRequest,
  deps: Deps,
): Promise<ExamClaudeResult> {
  const doFetch = deps.fetch ?? fetch;
  const now = deps.now ?? Date.now;
  const apiKey = process.env.ANTHROPIC_API_KEY?.trim();
  if (!apiKey) throw new ExamClaudeError("anthropic-key-missing");
  const model = request.model ?? CLAUDE_DEFAULT_MODEL;
  const content = [
    ...(request.files ?? []).map(fileBlock),
    { type: "text" as const, text: request.prompt },
  ];
  const body: Record<string, unknown> = {
    model,
    max_tokens: request.maxTokens,
    output_config: {
      effort: request.effort ?? "low",
      ...(request.jsonSchema
        ? { format: { type: "json_schema", schema: request.jsonSchema } }
        : {}),
    },
    stream: true,
    messages: [{ role: "user", content }],
  };
  if (request.system) body.system = request.system;

  const controller = new AbortController();
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, request.timeoutMs);
  const onCallerAbort = () => controller.abort();
  if (request.signal?.aborted) controller.abort();
  request.signal?.addEventListener("abort", onCallerAbort);
  const started = now();

  // 상류가 센 토큰 — 흐름이 도중에 끊겨도 아는 데까지 오류에 싣는다
  const usage: ExamClaudeUsage = {
    inputTokens: 0,
    outputTokens: 0,
    cacheReadInputTokens: 0,
    cacheCreationInputTokens: 0,
  };
  let usageSeen = false;
  const usageNow = () => (usageSeen ? { ...usage } : undefined);
  const costNow = () =>
    usageSeen ? examTokenCostNanoUsd(model, usage) : undefined;
  const fail = (
    code: ExamClaudeErrorCode,
    extra: { status?: number; stopReason?: string } = {},
  ) =>
    new ExamClaudeError(code, {
      ...extra,
      usage: usageNow(),
      costNanoUsd: costNow(),
    });
  const abortCode = (): ExamClaudeErrorCode =>
    timedOut ? "claude-timeout" : "claude-aborted";

  try {
    let response: Response;
    try {
      response = await doFetch(ANTHROPIC_MESSAGES_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": apiKey,
          "anthropic-version": "2023-06-01",
        },
        body: JSON.stringify(body),
        signal: controller.signal,
        cache: "no-store",
      });
    } catch {
      throw fail(
        controller.signal.aborted ? abortCode() : "claude-network-failed",
      );
    }
    if (!response.ok || !response.body) {
      await response.body?.cancel().catch(() => undefined);
      throw fail("claude-http-failed", { status: response.status });
    }

    let text = "";
    let upstreamModel: string | null = null;
    let stopReason: string | null = null;
    let stopped = false;
    let unexpected = false;
    let streamError = false;
    const textBlocks = new Set<number>();

    const takeUsage = (raw: unknown) => {
      if (!raw || typeof raw !== "object") return;
      const u = raw as Record<string, unknown>;
      const set = (key: keyof ExamClaudeUsage, value: unknown) => {
        const n = count(value);
        if (n !== null) {
          usage[key] = n;
          usageSeen = true;
        }
      };
      set("inputTokens", u.input_tokens);
      set("outputTokens", u.output_tokens);
      set("cacheReadInputTokens", u.cache_read_input_tokens);
      set("cacheCreationInputTokens", u.cache_creation_input_tokens);
    };

    const onEvent = (data: string) => {
      let event: Record<string, unknown>;
      try {
        event = JSON.parse(data) as Record<string, unknown>;
      } catch {
        streamError = true;
        return;
      }
      switch (event.type) {
        case "message_start": {
          const message = event.message as Record<string, unknown> | undefined;
          if (typeof message?.model === "string" && message.model)
            upstreamModel = message.model;
          takeUsage(message?.usage);
          break;
        }
        case "content_block_start": {
          const block = event.content_block as { type?: unknown } | undefined;
          const index = Number(event.index);
          if (block?.type === "text") textBlocks.add(index);
          else if (
            block?.type !== "thinking" &&
            block?.type !== "redacted_thinking"
          )
            unexpected = true;
          break;
        }
        case "content_block_delta": {
          const delta = event.delta as
            { type?: unknown; text?: unknown } | undefined;
          if (
            delta?.type === "text_delta" &&
            typeof delta.text === "string" &&
            textBlocks.has(Number(event.index))
          ) {
            text += delta.text;
            request.onText?.(delta.text);
          }
          break;
        }
        case "message_delta": {
          const delta = event.delta as { stop_reason?: unknown } | undefined;
          if (typeof delta?.stop_reason === "string")
            stopReason = delta.stop_reason;
          takeUsage(event.usage);
          break;
        }
        case "message_stop":
          stopped = true;
          break;
        case "error":
          streamError = true;
          break;
        default:
          break;
      }
    };

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";
    let dataLines: string[] = [];
    const flushLine = (line: string) => {
      if (line === "") {
        if (dataLines.length) onEvent(dataLines.join("\n"));
        dataLines = [];
        return;
      }
      if (line.startsWith("data:"))
        dataLines.push(line.slice(5).replace(/^ /, ""));
    };
    try {
      for (;;) {
        let chunk: ReadableStreamReadResult<Uint8Array>;
        try {
          chunk = await reader.read();
        } catch {
          throw fail(
            controller.signal.aborted ? abortCode() : "claude-stream-error",
          );
        }
        if (chunk.done) break;
        buffer += decoder.decode(chunk.value, { stream: true });
        let newline: number;
        while ((newline = buffer.indexOf("\n")) !== -1) {
          flushLine(buffer.slice(0, newline).replace(/\r$/, ""));
          buffer = buffer.slice(newline + 1);
        }
        if (streamError || unexpected) break;
      }
      buffer += decoder.decode();
      if (buffer) flushLine(buffer.replace(/\r$/, ""));
      flushLine("");
    } finally {
      await reader.cancel().catch(() => undefined);
    }

    if (unexpected) throw fail("claude-unexpected-content");
    if (streamError || !stopped) throw fail("claude-stream-error");
    if (stopReason !== "end_turn")
      throw fail("claude-stop-reason", { stopReason: stopReason ?? "unknown" });
    return {
      text,
      model: upstreamModel ?? model,
      stopReason,
      usage: { ...usage },
      costNanoUsd: examTokenCostNanoUsd(model, usage),
      elapsedMs: now() - started,
    };
  } finally {
    clearTimeout(timer);
    request.signal?.removeEventListener("abort", onCallerAbort);
  }
}
