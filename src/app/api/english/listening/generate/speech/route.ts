/**
 * POST /api/english/listening/generate/speech — 저장된 묶음 하나를 읽어 음원으로 만든다 (원장님 2026-12-22).
 * 문장마다 돈이 든다 — 동시에 둘 · 한 번에 살 글자 수 상한 · 저장할 수 없는 자료는 사기 전에 거절(`speechService.ts`).
 * 목소리는 운영 변수 `ENGLISH_LISTENING_VOICE` 가 정한다. 값이 없으면 닫혀 있다(503).
 */
import {
  listeningSpeechRequestSchema,
  listeningSpeechResponseSchema,
} from "@/contracts/englishListeningGenerate.contract";
import { AI_BUSY_MESSAGE, admitAiWork } from "@/lib/aiAdmission";
import { AiConfigError } from "@/lib/ai/errors";
import { jsonError, jsonOk, validationError } from "@/lib/apiResponse";
import { englishSpeechOpen } from "@/lib/english/devAi";
import { requireListeningMaker } from "@/lib/english/listening/generate/gate";
import { createGroupSpeech } from "@/lib/english/listening/generate/speechService";
import { resolveListeningVoice } from "@/lib/english/listening/generate/voices";
import { ListeningVoiceError } from "@/lib/english/listening/generate/voices/types";
import { ListeningMediaError } from "@/lib/english/listening/media/errors";
import { ListeningRuntimeError } from "@/lib/english/listening/runtime/database";
import {
  listeningErrorResponse,
  listeningMedia,
  listeningRuntime,
} from "@/lib/english/listening/runtime/http";
import { withErrorLog } from "@/lib/errorLog/withErrorLog";

export const maxDuration = 300;
export const runtime = "nodejs";

async function handlePost(request: Request) {
  const gate = await requireListeningMaker(request);
  if (gate.response) return gate.response;
  const parsed = listeningSpeechRequestSchema.safeParse(
    await request.json().catch(() => undefined),
  );
  if (!parsed.success) return validationError(parsed.error);
  // 읽어 주는 목소리는 전부 유료 API 다 — 스위치를 켜지 않은 개발 서버는 부르지 않는다.
  if (!englishSpeechOpen())
    return jsonError(
      "AI_GENERATION_FAILED",
      "개발 서버에서는 음성을 만들지 않습니다.",
      503,
    );
  const release = admitAiWork("english-listening-speech", gate.session.id);
  if (!release) return jsonError("AI_GENERATION_FAILED", AI_BUSY_MESSAGE, 429);
  try {
    const data = await createGroupSpeech(
      {
        runtime: listeningRuntime,
        media: listeningMedia,
        vendor: resolveListeningVoice(),
      },
      { kind: "teacher", userId: gate.session.id },
      parsed.data,
      request.signal,
    );
    return jsonOk(listeningSpeechResponseSchema, { data });
  } catch (error) {
    if (error instanceof AiConfigError)
      return jsonError(
        "AI_GENERATION_FAILED",
        "읽어 줄 목소리가 아직 정해지지 않았습니다.",
        503,
      );
    if (error instanceof ListeningVoiceError)
      return jsonError(
        "AI_GENERATION_FAILED",
        "음성을 만들지 못했습니다. 잠시 후 다시 시도해 주세요.",
        502,
      );
    if (error instanceof DOMException && error.name === "TimeoutError")
      return jsonError(
        "AI_GENERATION_FAILED",
        "음성을 만드는 시간이 너무 깁니다. 대본을 줄이거나 다시 시도해 주세요.",
        504,
      );
    if (
      error instanceof ListeningRuntimeError ||
      error instanceof ListeningMediaError
    )
      return listeningErrorResponse(error);
    throw error;
  } finally {
    release();
  }
}

export const POST = withErrorLog(
  "/api/english/listening/generate/speech",
  handlePost,
);
