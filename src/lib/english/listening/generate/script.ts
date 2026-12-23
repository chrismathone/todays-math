/**
 * 듣기 대본 · 문항 만들기 — 지문 생성(`english/generate.ts`)과 같은 길을 탄다: 프롬프트 → 전송 → JSON 읽기(못 읽으면 한 번 더)
 * → 검증기 → 거절되면 사유를 되먹여 한 번 고쳐 쓰기(첫 호출이 예산 안에 끝났을 때만). 저장하지 않는다.
 */
import type {
  ListeningGenerateRequest,
  ListeningScriptDraft,
} from "@/contracts/englishListeningGenerate.contract";
import { parseAiJsonObject } from "@/lib/ai/jsonRepair";
import { withOneRetryOnParseFailure } from "@/lib/ai/retry";
import {
  ENGLISH_REFINE_BUDGET_MS,
  EnglishDraftRejectedError,
  englishGenerationTransport,
  type GenerateEnglishOptions,
} from "../../generate";
import {
  buildListeningRefinePrompt,
  buildListeningSystemPrompt,
  buildListeningUserPrompt,
  planListeningItems,
} from "./prompt";
import { validateListeningScript } from "./validate";

export async function generateListeningScript(
  request: ListeningGenerateRequest,
  {
    now = Date.now,
    transport,
    random,
  }: GenerateEnglishOptions & { random?: () => number } = {},
): Promise<ListeningScriptDraft> {
  const call = englishGenerationTransport(transport);
  const started = now();
  const system = buildListeningSystemPrompt();
  const plan = planListeningItems(request, random);
  const first = await withOneRetryOnParseFailure(async () =>
    parseAiJsonObject(
      await call({ system, prompt: buildListeningUserPrompt(request, plan) }),
    ),
  );
  const verdict = validateListeningScript(first, request, plan);
  if (verdict.ok) return verdict.draft;
  if (now() - started > ENGLISH_REFINE_BUDGET_MS)
    throw new EnglishDraftRejectedError(verdict.issues);
  let revised: unknown;
  try {
    revised = parseAiJsonObject(
      await call({
        system,
        prompt: buildListeningRefinePrompt(
          request,
          plan,
          JSON.stringify(first),
          verdict.issues.map(
            ({ question, message }) =>
              `${question === null ? "자료" : `${question + 1}번 문항`}: ${message}`,
          ),
        ),
      }),
    );
  } catch {
    // 고쳐 쓰기는 덤이다 — 실패하면 첫 초안의 사유로 거절한다.
    throw new EnglishDraftRejectedError(verdict.issues);
  }
  const second = validateListeningScript(revised, request, plan);
  if (!second.ok) throw new EnglishDraftRejectedError(second.issues);
  return second.draft;
}
