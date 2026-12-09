/**
 * 에이전트 추상 기반 클래스
 * 모든 확장 분석 에이전트의 공통 인터페이스
 *
 * 오늘의수학 이식(검토서 §4): Gemini(gemini-3.5-flash · JSON 모드 · temperature · 출력 4096) →
 * Claude Sonnet 5.5 · effort low · **json_schema 구조화 출력**(`outputSchema`) · 본문 4096 + 생각 여유.
 * 전송은 생성자로 받는다(바탕의 Claude 공용 전송 — `shared/commentary-llm.ts` 의 `ExamAnalysisLlm`).
 * 프롬프트 · 파싱 · 규칙 기반 폴백은 mathlab 그대로다.
 */

import type { AgentType } from "../constants";
import { AGENT_PROMPT_VERSIONS } from "../constants";
import type { BasicAnalysisResult } from "../types";
import { normalizeMathText } from "../shared/math-text";
import { generateText, type ExamAnalysisLlm } from "../shared/commentary-llm";
import { AGENT_BODY_MAX_TOKENS, AGENT_TIMEOUT_MS } from "./output-schemas";

/**
 * AI 응답 객체의 모든 문자열 필드에 수식 정규화를 재귀 적용.
 * \dfrac→\frac, \text{한글} 제거, 인접 수식 글루 분리, literal \n 복원 등.
 *
 * CommentaryAgent 처럼 base-agent.aiAnalysis 를 오버라이드하는 에이전트에서
 * 동일한 정규화 일관성을 유지하기 위해 export.
 */
export function deepNormalizeMath<T>(value: T): T {
  if (typeof value === "string")
    return normalizeMathText(value) as unknown as T;
  if (Array.isArray(value)) return value.map(deepNormalizeMath) as unknown as T;
  if (value && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      out[k] = deepNormalizeMath(v);
    }
    return out as unknown as T;
  }
  return value;
}

export interface AgentInput {
  basicAnalysis: BasicAnalysisResult;
  [key: string]: unknown;
}

export abstract class BaseAgent<TResult> {
  abstract readonly agentType: AgentType;

  /**
   * 구조화 출력 스키마(`agents/output-schemas.ts`). 총평(CommentaryAgent)은 `aiAnalysis` 를 덮어써
   * 자기 경로(두 번 부르기 · 부분 복구)로 가므로 null 이다.
   */
  abstract readonly outputSchema: Readonly<Record<string, unknown>> | null;

  /** @param llm 바탕의 Claude 공용 전송을 감싼 좁은 문 — 라우트가 꽂아 준다 */
  constructor(protected readonly llm: ExamAnalysisLlm) {}

  /**
   * 마지막 AI 호출이 실패해서 ruleBased 폴백으로 갔다면 여기에 에러 메시지가 들어감.
   * orchestrator 가 이 값을 읽어서 DB의 errorMessage 필드에 기록 → 다음 호출 시 캐시 무시 + 진단 정보 노출.
   */
  lastAiFailure: string | null = null;

  /** 에이전트별 프롬프트 버전 (constants.AGENT_PROMPT_VERSIONS 참조) */
  get promptVersion(): string {
    return AGENT_PROMPT_VERSIONS[this.agentType] ?? "v0.0.0";
  }

  /**
   * AI 프롬프트 생성
   */
  abstract buildPrompt(input: AgentInput): string;

  /**
   * AI 응답 파싱
   */
  abstract parseResponse(raw: Record<string, unknown>): TResult;

  /**
   * 규칙 기반 폴백 (AI 실패 시)
   */
  abstract ruleBased(input: AgentInput): TResult;

  /**
   * 에이전트 실행 (AI 우선, 실패 시 규칙 기반)
   */
  async run(input: AgentInput): Promise<TResult> {
    this.lastAiFailure = null;
    try {
      return await this.aiAnalysis(input);
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      this.lastAiFailure = msg;
      console.error(`[${this.agentType}] AI 분석 실패, 규칙 기반 폴백:`, e);
      return this.ruleBased(input);
    }
  }

  /**
   * AI 기반 분석
   */
  protected async aiAnalysis(input: AgentInput): Promise<TResult> {
    const prompt = this.buildPrompt(input);

    const { text, truncated, refused } = await generateText(
      {
        label: this.agentType,
        user: prompt,
        maxTokens: AGENT_BODY_MAX_TOKENS,
        timeoutMs: AGENT_TIMEOUT_MS,
        ...(this.outputSchema ? { jsonSchema: this.outputSchema } : {}),
      },
      this.llm,
    );
    if (!text) throw new Error("AI 응답이 비어있습니다");
    if (truncated || refused) {
      // 구조화 출력이 끝까지 안 갔다 — 스키마를 안 따를 수 있어 관대한 파싱으로 떨어진다
      console.warn(
        `[${this.agentType}] 응답이 끝나지 않음(${truncated ? "max_tokens" : "refusal"}) — 관대한 파싱`,
      );
    }
    const parsed = parseAgentJson(text);
    // 수식 정규화 하네스: 모든 문자열 필드에 normalizeMathText 적용
    // (\dfrac→\frac, \text{한글} 제거, $A$$B$→$A$ $B$, literal \n 복원 등)
    const normalized = deepNormalizeMath(parsed);
    return this.parseResponse(normalized);
  }

  // ── 공통 유틸 ──

  protected safePercent(count: number, total: number): number {
    if (total === 0) return 0;
    return Math.round((count / total) * 1000) / 10;
  }

  protected calcSeverity(
    count: number,
    total: number,
    thresholdHigh = 0.3,
  ): "critical" | "high" | "medium" | "low" {
    if (total === 0) return "low";
    const ratio = count / total;
    if (ratio >= thresholdHigh * 2) return "critical";
    if (ratio >= thresholdHigh) return "high";
    if (ratio >= thresholdHigh / 2) return "medium";
    return "low";
  }
}

/**
 * 에이전트 답 → JSON 객체. mathlab 그대로 코드 펜스를 떼고 읽고, 못 읽으면 앞뒤 말을 걷어 첫 `{` ~ 끝 `}` 를
 * 한 번 더 읽는다(거절 · 잘림으로 구조화 출력이 깨졌을 때). 그래도 못 읽으면 한국어 한 줄로 던진다 —
 * 이 문구가 확장 레코드의 실패 사유(«AI 실패(폴백): …»)로 저장되므로 파서의 영문 오류를 남기지 않는다.
 */
export function parseAgentJson(text: string): Record<string, unknown> {
  const cleaned = text
    .replace(/```(?:json)?\s*/g, "")
    .replace(/```\s*$/g, "")
    .trim();
  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");
  for (const candidate of [
    cleaned,
    start >= 0 && end > start ? cleaned.slice(start, end + 1) : null,
  ]) {
    if (candidate === null) continue;
    try {
      const value: unknown = JSON.parse(candidate);
      // 에이전트 답은 늘 객체다(스키마의 뿌리) — 배열 · 수 · 글은 «못 읽음»
      if (value && typeof value === "object" && !Array.isArray(value))
        return value as Record<string, unknown>;
    } catch {
      /* 다음 후보 */
    }
  }
  throw new Error("AI 응답을 읽지 못했습니다");
}
