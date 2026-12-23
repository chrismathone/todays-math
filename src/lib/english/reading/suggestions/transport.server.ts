/**
 * 지문 과제 — 판정 제안의 전송. 예약(`calls.ts`)이 셈한 글과 한도 그대로 **한 번** 보내고, 받은 글과 쓴 토큰을 돌려준다.
 *
 * 예약액이 상계이려면 여기가 지킬 것: 예약한 글 그대로(더하는 것은 둘 사이의 빈 줄뿐이고 말머리 몫 1,024 안이다) · 같은 출력 한도 ·
 * 다시 보내지 않음 · 캐시 없음(캐시에 쓰는 토큰은 입력 단가보다 비싸다).
 *
 * 🔴 던지지 않는다 — 부른 쪽이 언제나 정산까지 가야 한다. 🔴 공급자의 거절 원문을 오류 기록에 남기지 않는다(요청에 학생 답이 있다).
 */
import "server-only";

import type { runModelApi } from "@/lib/studio-ai/api";

import type { ReadingJudgeRequest } from "../judge/prompt";
import type { SuggestionSettings } from "./settings";

export interface SuggestionSendInput {
  request: ReadingJudgeRequest;
  settings: SuggestionSettings;
  timeoutMs: number;
}
export interface SuggestionReply {
  /** 받은 글 — 실패했으면 null */
  text: string | null;
  /** 쓴 토큰 — 모르면 null(예약액 전부를 쓴 것으로 센다) */
  tokens: { input: number; output: number } | null;
}
export type SuggestionSend = (
  input: SuggestionSendInput,
) => Promise<SuggestionReply>;

/** 공급자가 일을 시작하지 않았다 — 쓴 값이 없다 */
const UNSENT: SuggestionReply = { text: null, tokens: { input: 0, output: 0 } };

export async function sendReadingSuggestion(
  { request, settings, timeoutMs }: SuggestionSendInput,
  /** 시험이 넣는 배관 — 시험에서는 이것이 없으면 보내지 않는다 */
  api?: typeof runModelApi,
): Promise<SuggestionReply> {
  if (!process.env.ANTHROPIC_API_KEY?.trim()) return UNSENT;
  if (!api && (process.env.VITEST || process.env.NODE_ENV === "test"))
    return UNSENT;
  const { runModelApi: live, StudioApiError } =
    await import("@/lib/studio-ai/api");
  let tokens: SuggestionReply["tokens"] = null;
  try {
    const text = await (api ?? live)({
      vendor: "anthropic",
      model: settings.model,
      effort: settings.effort,
      prompt: `${request.system}\n\n${request.prompt}`,
      maxOutputTokens: settings.maxOutputTokens,
      signal: new AbortController().signal,
      timeoutMs,
      singleAttempt: true,
      suppressUpstreamDetails: true,
      // 잘리거나 거절된 응답에도 온다 — 그때도 값은 든다
      onAnthropicUsage: (usage) => {
        const { inputTokens: input, outputTokens: output } = usage;
        if (
          input !== null &&
          output !== null &&
          usage.cachedInputTokens === 0 &&
          usage.cacheCreationInputTokens === 0
        )
          tokens = { input, output };
      },
    });
    return { text, tokens };
  } catch (error) {
    // 4xx 는 공급자가 일을 시작하기 전에 거절한 것이다. 5xx · 끊김 · 시간 한도는 돈이 들었는지 모른다
    return error instanceof StudioApiError &&
      error.status >= 400 &&
      error.status < 500
      ? UNSENT
      : { text: null, tokens };
  }
}
