/**
 * 총평 · 확장 분석 · 블로그 글 생성용 텍스트 LLM 게이트웨이.
 *
 * 오늘의수학 이식(검토서 `docs/planning/mathlab-merge-review-20261204.md` §4):
 * - mathlab 은 `PROVIDER_CHAIN = ['gemini', 'anthropic']`(gemini-3.7-flash → 실패 시 claude-sonnet-5) ·
 *   DeepSeek 구현까지 들고 있었다. 여기서는 **Claude Sonnet 5.5 · effort low 하나**다.
 * - 보내는 일은 바탕(ea-core)의 **Claude 공용 전송**이 한다. 이 층은 «무엇을 보낼지»만 정하고
 *   좁은 문 `ExamAnalysisLlm` 으로 넘긴다 — 라우트가 그 전송을 이 문에 꽂아 내려준다(B 걸음).
 *   시험은 이 문에 가짜를 꽂는다(유료 API 호출 금지).
 *
 * ⚠️ Sonnet 5.5 는 `temperature` 와 `thinking: {type: 'disabled'}` 를 둘 다 400 으로 거절한다 —
 *    둘 다 보내지 않는다. 생각(adaptive)이 켜진 채라 `max_tokens` 는 «생각 + 본문» 합계 상한이다.
 *    그래서 부르는 쪽은 본문 기준 상한을 주고, 이 층이 생각 여유(`THINKING_HEADROOM_TOKENS`)를 더한다
 *    (mathlab DeepSeek 경로의 `REASONING_HEADROOM` 과 같은 자리).
 * ⚠️ 사용자 화면에는 모델명 · 벤더명을 내지 않는다(mathlab CLAUDE.md #0-1) — 던지는 문구는 늘 «AI»,
 *    진단은 서버 로그로만.
 */

import { CLAUDE_DEFAULT_MODEL } from "@/lib/ai/claudeModels";

/** 생각 깊이 — 기본 분석 측정(검토서 §4)이 고른 값과 같다. medium 은 나아지지 않았다. */
export const EXAM_ANALYSIS_EFFORT = "low" as const;

/**
 * 생각 토큰 여유. effort low 에서도 adaptive 생각이 돈다 — 본문 상한만 주면 긴 JSON 이 잘린다.
 * 🔴 값은 실제 호출로 아직 안 쟀다(원장님 승인 뒤 리드가 잰다 — 보고서 «실제 호출로 잴 자리»).
 */
export const THINKING_HEADROOM_TOKENS = 8192;

/** 바탕의 Claude 공용 전송에 넘기는 요청 — 이 모양 밖의 칸(temperature · thinking)은 없다. */
export interface ExamAnalysisLlmRequest {
  /** 서버 로그 식별용 */
  label: string;
  model: string;
  effort: typeof EXAM_ANALYSIS_EFFORT;
  system?: string;
  user: string;
  /** 생각 + 본문 합계 상한(이 층이 여유를 더한 값) */
  maxTokens: number;
  /** 이 호출 하나의 시간 제한 */
  timeoutMs: number;
  /** 구조화 출력(`output_config.format` json_schema) — 확장 분석 에이전트 */
  jsonSchema?: Readonly<Record<string, unknown>>;
}

export interface ExamAnalysisLlmReply {
  text: string;
  /** `stop_reason === 'max_tokens'` — 호출부가 부분 복구를 시도한다 */
  truncated: boolean;
  /**
   * `stop_reason === 'refusal'` — 구조화 출력이어도 글이 스키마를 안 따를 수 있다.
   * 호출부는 관대한 파싱으로 떨어지고, 그것도 실패하면 늘 가던 실패 길로 간다(리드 2026-12-07).
   */
  refused?: boolean;
}

/**
 * 좁은 문 — 바탕(ea-core)의 Claude 공용 전송을 이 모양으로 감싸 넘긴다.
 * `stream` 은 글 조각이 올 때마다 `onText` 를 부르고, 끝나면 전체 글을 돌려준다.
 */
export interface ExamAnalysisLlm {
  complete(req: ExamAnalysisLlmRequest): Promise<ExamAnalysisLlmReply>;
  stream(
    req: ExamAnalysisLlmRequest,
    onText: (delta: string) => void,
  ): Promise<ExamAnalysisLlmReply>;
}

export interface LlmTextRequest {
  /** 시스템 프롬프트 (선택) */
  system?: string;
  /** 사용자 프롬프트 */
  user: string;
  /** **본문** 기준 상한 — 생각 여유는 이 층이 더한다 */
  maxTokens: number;
  /** 이 호출의 시간 제한 — 라우트 `maxDuration`(300초) 안이어야 한다 */
  timeoutMs: number;
  /** 구조화 출력 스키마 (선택) */
  jsonSchema?: Readonly<Record<string, unknown>>;
  /** 서버 로그 식별용 라벨 */
  label: string;
}

export type LlmTextResult = ExamAnalysisLlmReply;

const FAILED = "AI 응답을 받지 못했습니다";

/**
 * 화면 · 확장 레코드에 그대로 내도 되는 실패 문구 — **우리가 던지는 것만**.
 * mathlab 은 `error.message` 를 그대로 저장 · 응답했다. 파싱 실패 문구(«AI 총평 JSON 파싱 실패: …»,
 * «V4 JSON 객체 미발견: …»)에는 AI 응답 앞 200자가 붙고, 한국어라 `toUserFacingError` 도 지나간다.
 * 원문은 서버 로그(console.error)에만 남는다.
 */
export const KNOWN_AI_FAILURE_MESSAGES: ReadonlySet<string> = new Set([
  FAILED,
  "AI 응답이 비어있습니다",
  "AI 응답을 읽지 못했습니다",
  "총평 생성에 필요한 설정이 없습니다",
]);

export function knownAiFailureMessage(
  error: unknown,
  fallback: string,
): string {
  const message = error instanceof Error ? error.message : "";
  return KNOWN_AI_FAILURE_MESSAGES.has(message) ? message : fallback;
}

function toRequest(req: LlmTextRequest): ExamAnalysisLlmRequest {
  return {
    label: req.label,
    model: CLAUDE_DEFAULT_MODEL,
    effort: EXAM_ANALYSIS_EFFORT,
    ...(req.system ? { system: req.system } : {}),
    user: req.user,
    maxTokens: req.maxTokens + THINKING_HEADROOM_TOKENS,
    timeoutMs: req.timeoutMs,
    ...(req.jsonSchema ? { jsonSchema: req.jsonSchema } : {}),
  };
}

function requireLlm(llm: ExamAnalysisLlm | undefined, label: string) {
  if (!llm) {
    // 설정 문제 — 벤더 · 환경변수 이름은 사용자에게 내지 않는다.
    console.error(`[commentary-llm] ${label} 전송이 연결되지 않았습니다`);
    throw new Error("총평 생성에 필요한 설정이 없습니다");
  }
  return llm;
}

async function call(
  req: LlmTextRequest,
  run: (r: ExamAnalysisLlmRequest) => Promise<ExamAnalysisLlmReply>,
): Promise<LlmTextResult> {
  const started = Date.now();
  let reply: ExamAnalysisLlmReply;
  try {
    reply = await run(toRequest(req));
  } catch (e) {
    // 조용한 실패 금지 — 원인은 서버 로그에, 화면 문구는 늘 같은 한 줄(§12-10 · §12-12).
    console.error(
      `[commentary-llm] ${req.label} 실패:`,
      e instanceof Error ? e.message : e,
    );
    throw new Error(FAILED);
  }
  const refused = reply.refused === true;
  if (!reply.text.trim()) {
    console.error(
      `[commentary-llm] ${req.label} 빈 응답 (truncated=${reply.truncated} refused=${refused})`,
    );
    throw new Error(FAILED);
  }
  console.log(
    `[commentary-llm] ${req.label} ${Date.now() - started}ms (truncated=${reply.truncated} refused=${refused})`,
  );
  return { text: reply.text, truncated: reply.truncated, refused };
}

/**
 * 텍스트 생성 — 한 번 부른다. 잘림(`truncated`)은 실패가 아니다: 호출부가 부분 복구를 갖고 있다(§12-1).
 */
export async function generateText(
  req: LlmTextRequest,
  llm: ExamAnalysisLlm,
): Promise<LlmTextResult> {
  const gate = requireLlm(llm, req.label);
  return call(req, (r) => gate.complete(r));
}

/** 글 조각을 흘려 받는 생성 — 블로그 글(NDJSON `stream` 이벤트)이 쓴다. */
export async function streamText(
  req: LlmTextRequest,
  llm: ExamAnalysisLlm,
  onText: (delta: string) => void,
): Promise<LlmTextResult> {
  const gate = requireLlm(llm, req.label);
  return call(req, (r) => gate.stream(r, onText));
}
