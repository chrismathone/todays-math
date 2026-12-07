import "server-only";

import type { Prisma } from "@prisma/client";

import { CLAUDE_DEFAULT_MODEL } from "@/lib/ai/claudeModels";
import { db } from "@/lib/db";

import { callClaude, ExamClaudeError } from "./claudeTransport";
import { addUsageToSummary, type ExamCallUsage } from "./commentary-usage";
import type {
  ExamAnalysisLlm,
  ExamAnalysisLlmReply,
  ExamAnalysisLlmRequest,
} from "./shared/commentary-llm";

/**
 * 좁은 문(`ExamAnalysisLlm`) → 바탕의 Claude 공용 전송(`callClaude`, ea-core).
 *
 * - 바탕 전송은 끝난 까닭이 `end_turn` 이 아니면 글을 돌려주지 않고 던진다. 총평 · 확장 분석 · 블로그 글은
 *   잘린 답의 부분 복구(mathlab)와 «거절 · 잘림이면 관대한 파싱»(리드 2026-12-07)을 갖고 있어서, 여기서
 *   글 조각(`onText`)을 모아 두었다가 `max_tokens` · `refusal` 이면 «잘림 · 거절» 표시와 함께 돌려준다.
 * - 든 토큰은 실패한 호출까지 `calls` 에 모은다 — 라우트가 끝에 분석 행 `summary.usage` 에 더한다.
 */
export function createExamAnalysisLlm(call: typeof callClaude = callClaude): {
  llm: ExamAnalysisLlm;
  calls: ExamCallUsage[];
} {
  const calls: ExamCallUsage[] = [];
  const run = async (
    req: ExamAnalysisLlmRequest,
    onText?: (delta: string) => void,
  ): Promise<ExamAnalysisLlmReply> => {
    let text = "";
    try {
      const out = await call({
        prompt: req.user,
        ...(req.system ? { system: req.system } : {}),
        model: req.model,
        maxTokens: req.maxTokens,
        effort: req.effort,
        timeoutMs: req.timeoutMs,
        ...(req.jsonSchema
          ? { jsonSchema: req.jsonSchema as Record<string, unknown> }
          : {}),
        onText: (chunk) => {
          text += chunk;
          onText?.(chunk);
        },
      });
      calls.push({ usage: out.usage, costNanoUsd: out.costNanoUsd });
      return { text: out.text, truncated: false, refused: false };
    } catch (error) {
      if (error instanceof ExamClaudeError) {
        if (error.usage)
          calls.push({
            usage: error.usage,
            costNanoUsd: error.costNanoUsd ?? null,
          });
        if (
          error.code === "claude-stop-reason" &&
          (error.stopReason === "max_tokens" || error.stopReason === "refusal")
        )
          return {
            text,
            truncated: error.stopReason === "max_tokens",
            refused: error.stopReason === "refusal",
          };
      }
      throw error;
    }
  };
  return {
    llm: {
      complete: (req) => run(req),
      stream: (req, onText) => run(req, onText),
    },
    calls,
  };
}

const SERIALIZATION_FAILURE = "P2034";

/**
 * 모은 사용량을 분석 행 `summary.usage` 에 더한다 — 읽고 더해 쓰기를 직렬 트랜잭션으로(총평 · 블로그 글 요청이
 * 겹칠 수 있다). 부딪히면 세 번까지 다시 한다. 🔴 실패해도 요청은 실패시키지 않는다(사용량은 기록일 뿐 · 로그만).
 * 그 사이 재분석으로 행이 지워졌으면 아무것도 하지 않는다.
 */
export async function recordCommentaryUsage(
  analysisId: string,
  calls: readonly ExamCallUsage[],
  model: string = CLAUDE_DEFAULT_MODEL,
): Promise<void> {
  if (!calls.length) return;
  for (let attempt = 1; attempt <= 3; attempt += 1) {
    try {
      await db.$transaction(
        async (tx) => {
          const row = await tx.mathlabExamAnalysis.findUnique({
            where: { id: analysisId },
            select: { summary: true },
          });
          if (!row) return;
          await tx.mathlabExamAnalysis.update({
            where: { id: analysisId },
            data: {
              summary: JSON.parse(
                JSON.stringify(addUsageToSummary(row.summary, model, calls)),
              ) as Prisma.InputJsonValue,
            },
          });
        },
        { isolationLevel: "Serializable" },
      );
      return;
    } catch (error) {
      const code = (error as { code?: unknown } | null)?.code;
      if (code === SERIALIZATION_FAILURE && attempt < 3) continue;
      console.error(
        "[commentary-usage] 사용량 기록 실패(요청은 그대로):",
        error instanceof Error ? error.message : error,
      );
      return;
    }
  }
}
