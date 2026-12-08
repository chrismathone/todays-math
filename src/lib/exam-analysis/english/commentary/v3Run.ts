/**
 * 영어 총평지(V3) 만들기 — 수학 총평 길(`runExtendedAnalysis` 의 commentary)을 영어 판으로 부른다(2026-12-09).
 *
 * 수학과 같은 것: 에이전트(`CommentaryAgent`) · 호출 수(메타 한 번 + V3 한 번) · 모델 · 시간 제한 · 저장 칸(확장 행 `commentary`).
 * 수학과 다른 것
 * - 영어 판(`v3.ts`)을 넘긴다 — 영어 근거 · 규칙이 두 호출 모두에 들어가고, 만든 글은 영어 주장 규칙으로 걸러진다.
 * - 캐시는 영어 총평지(표지 있는 행)만 — `forceRegenerate` 가 아니고 실패 기록 없는 총평지가 있으면 AI 를 부르지 않고 그것을
 *   돌려준다(수학과 같다). 옛 영어 보고서는 «이미 있음»이 아니다 — 늘 새로 만든다.
 * - 주변 · 연도 비교를 싣지 않는다(영어 총평은 비교하지 않는다).
 * - 🔴 실패하면 이전 총평(옛 영어 보고서 · 지난 총평지)을 지우지 않는다 — 실패 기록만 남긴다. 규칙 기반 대체 글
 *   (수학 꼴)은 저장하지 않고 실패로 돌려준다(영어 총평 규칙 «실패는 실패로»).
 * 클라이언트 안전(순수 — 저장소 · 전송은 주입).
 */
import type {
  ExtendedAnalysisStore,
  OrchestratorResult,
} from "../../agents/orchestrator";
import { runExtendedAnalysis } from "../../agents/orchestrator";
import type { ExamAnalysisLlm } from "../../shared/commentary-llm";
import { isStalePromptVersion } from "../../shared/constants";
import {
  buildEnglishCommentaryContext,
  checkEnglishCommentaryReadiness,
  type EnglishCommentaryInput,
} from "./context";
import { englishCommentarySignature } from "./signature";
import { buildEnglishV3Profile, readEnglishV3Commentary } from "./v3";

export type EnglishV3RunResult =
  | { code: "not_ready"; error: string }
  | { code: "done"; data: OrchestratorResult[] };

export const ENGLISH_V3_MESSAGES = {
  staleAnalysis:
    "이전 기준으로 분석한 시험지입니다. 재분석 후 총평지를 생성하세요",
  failed: "총평지를 생성하지 못했습니다. 다시 시도해 주세요.",
} as const;

/** 실패 저장이 이전 총평을 지우지 않게 — 실패 기록(errorMessage)만 남기고 글은 그대로 둔다 */
export function keepPreviousOnFailure(
  store: ExtendedAnalysisStore,
): ExtendedAnalysisStore {
  return {
    ...store,
    async saveExtension(analysisId, agentType, row) {
      if (agentType !== "commentary" || !row.errorMessage)
        return store.saveExtension(analysisId, agentType, row);
      const previous = await store.findExtension(analysisId, agentType);
      return store.saveExtension(analysisId, agentType, {
        ...row,
        result: previous?.result ?? {},
      });
    },
  };
}

export async function runEnglishV3Commentary(
  params: {
    input: EnglishCommentaryInput;
    /** 분석 판 — 옛 판이면 AI 를 부르지 않는다(화면과 같은 판정) */
    modelVersion: string | null;
    userId: string;
    forceRegenerate?: boolean;
  },
  deps: { llm: ExamAnalysisLlm; store: ExtendedAnalysisStore },
): Promise<EnglishV3RunResult> {
  const { input } = params;
  if (isStalePromptVersion(params.modelVersion, "ENGLISH"))
    return { code: "not_ready", error: ENGLISH_V3_MESSAGES.staleAnalysis };
  const readiness = checkEnglishCommentaryReadiness(input);
  if (!readiness.ready)
    return {
      code: "not_ready",
      error: `총평을 만들기 전에 확인할 항목이 있습니다 — ${readiness.reasons.join(" · ")}`,
    };
  if (!params.forceRegenerate) {
    const existing = await deps.store.findExtension(
      input.analysis.id,
      "commentary",
    );
    const sheet = existing?.errorMessage
      ? null
      : readEnglishV3Commentary(existing?.result);
    if (sheet)
      return {
        code: "done",
        data: [{ agentType: "commentary", result: sheet, status: "completed" }],
      };
  }
  const ctx = buildEnglishCommentaryContext(input);
  const store = keepPreviousOnFailure(deps.store);
  const results = await runExtendedAnalysis(
    {
      analysisId: input.analysis.id,
      agentTypes: ["commentary"],
      forceRegenerate: true,
      includeNearby: false,
      includeYearCompare: false,
      userId: params.userId,
    },
    {
      llm: deps.llm,
      store,
      subjectProfile: buildEnglishV3Profile(
        ctx,
        englishCommentarySignature(ctx),
      ),
    },
  );
  // 규칙 기반 대체(AI 실패)는 «완료»로 내지 않는다 — 저장에는 실패 기록만 남았다
  const saved = await deps.store.findExtension(input.analysis.id, "commentary");
  const data = results.map((r) =>
    r.agentType === "commentary" &&
    r.status === "completed" &&
    saved?.errorMessage
      ? {
          agentType: r.agentType,
          result: null,
          status: "failed" as const,
          error:
            saved.errorMessage.replace(/^AI 실패\(폴백\):\s*/, "") ||
            ENGLISH_V3_MESSAGES.failed,
        }
      : r,
  );
  return { code: "done", data };
}
