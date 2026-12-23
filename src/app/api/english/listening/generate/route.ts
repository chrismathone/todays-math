/**
 * POST /api/english/listening/generate — 듣기 대본 · 문항 AI 만들기 (원장님 2026-12-22).
 * **저장하지 않는다** — 초안만 돌려준다. 저장과 음성은 `englishListeningGenerate.contract.ts` 머리의 ⑵ · ⑶.
 * 순서와 오류 갈래는 지문 생성(`api/english/generate`)과 같다: 세션 401 → 같은 출처 403 → 메뉴 403 → 계약 400 → 동시 수 429 → AI.
 */
import {
  listeningGenerateRequestSchema,
  listeningGenerateResponseSchema,
} from "@/contracts/englishListeningGenerate.contract";
import { AI_BUSY_MESSAGE, admitAiWork } from "@/lib/aiAdmission";
import {
  AiCapacityError,
  AiConfigError,
  AiGenerationError,
} from "@/lib/ai/errors";
import { jsonError, jsonOk, validationError } from "@/lib/apiResponse";
import {
  ENGLISH_DRAFT_REJECTED,
  EnglishDraftRejectedError,
  englishGenerationModel,
} from "@/lib/english/generate";
import { englishSubscriptionOnly } from "@/lib/english/devAi";
import { requireListeningMaker } from "@/lib/english/listening/generate/gate";
import { LISTENING_SCRIPT_PROMPT_VERSION } from "@/lib/english/listening/generate/prompt";
import { generateListeningScript } from "@/lib/english/listening/generate/script";
import { createEnglishSubscriptionTransport } from "@/lib/english/subscriptionTransport";
import { withErrorLog } from "@/lib/errorLog/withErrorLog";

export const maxDuration = 300;
export const runtime = "nodejs";

async function handlePost(request: Request) {
  const gate = await requireListeningMaker(request);
  if (gate.response) return gate.response;
  const parsed = listeningGenerateRequestSchema.safeParse(
    await request.json().catch(() => undefined),
  );
  if (!parsed.success) return validationError(parsed.error);
  const release = admitAiWork("english-listening-generate", gate.session.id);
  if (!release) return jsonError("AI_GENERATION_FAILED", AI_BUSY_MESSAGE, 429);
  try {
    const subscription = englishSubscriptionOnly()
      ? await createEnglishSubscriptionTransport(request.signal)
      : undefined;
    const draft = await generateListeningScript(parsed.data, {
      transport: subscription?.call,
    });
    return jsonOk(listeningGenerateResponseSchema, {
      data: draft,
      model: {
        name: (subscription?.model ?? englishGenerationModel()).name,
        promptVersion: LISTENING_SCRIPT_PROMPT_VERSION,
      },
    });
  } catch (error) {
    if (error instanceof AiCapacityError)
      return jsonError(
        "AI_GENERATION_FAILED",
        "AI 가 답을 내기 전에 길이 한도에 걸렸습니다. 문항 수를 줄여 다시 시도해 주세요.",
        502,
      );
    if (error instanceof AiConfigError)
      return jsonError(
        "AI_GENERATION_FAILED",
        "AI 연결이 설정되지 않았습니다.",
        503,
      );
    if (error instanceof EnglishDraftRejectedError)
      return jsonError(ENGLISH_DRAFT_REJECTED, error.message, 502, {
        issues: error.issues,
      });
    if (error instanceof AiGenerationError)
      return jsonError(
        "AI_GENERATION_FAILED",
        "듣기 대본을 만들지 못했습니다. 다시 시도해 주세요.",
        502,
      );
    throw error;
  } finally {
    release();
  }
}

export const POST = withErrorLog("/api/english/listening/generate", handlePost);
