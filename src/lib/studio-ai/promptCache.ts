import type { DevAiRequest } from "@/lib/dev-ai/contracts";
import { buildDevAiPrompt } from "@/lib/dev-ai/tasks";
import { FIGURE_DATA_START } from "@/lib/dev-ai/figure-prompt";

/**
 * 문제 추출의 고정 지시문을 Claude 의 캐시 자리(system)로 보낸다 — 원장님 2026-12-16 «효과가 있으면 전부».
 * 문항 인식 지시문은 50,924자로 문항마다 글자 하나 다르지 않은데, 문항마다 처음부터 값을 냈다(캐시 0곳).
 * 구독 CLI 로 같은 잘린 그림 20문항을 끔 · 켬 두 번 읽혀 견줬다 — 인식 결과는 같고(15문항 글자까지 같음 · 나머지는
 * 띄어쓰기 · `%` 표기의 흔들림) 문항 인식 값은 $1.57 → $0.32 였다(`.qa-artifacts/claude-cost-20261216/`).
 *
 * 문항마다 다른 글이 섞이는 지시(해설 · 도형 검수 · 긴 지문/표 보강)는 그대로 보낸다 — 앞자리가 매번 달라 캐시 쓰기 값만 붙는다.
 */
export const STUDIO_CACHE_TAIL = "첨부 이미지를 위 지시대로 처리한다.";

export function studioCacheSplit(
  request: DevAiRequest,
  phase: "main" | "generate" | "review",
  prompt: string,
): { cachedInstructions?: string; prompt: string } {
  if (
    phase === "main" &&
    (request.action === "ocr" || request.action === "page-ocr") &&
    prompt === buildDevAiPrompt(request)
  )
    return { cachedInstructions: prompt, prompt: STUDIO_CACHE_TAIL };
  if (request.action === "figure-redraw" && phase === "generate") {
    // 엔진 계약까지는 그림 · 바퀴와 상관없이 같다. 문항 글 · 이전 사양 · 엔진 오류는 그 뒤에 온다.
    const at = prompt.indexOf(`\n${FIGURE_DATA_START}`);
    if (at > 0)
      return {
        cachedInstructions: prompt.slice(0, at),
        prompt: prompt.slice(at + 1),
      };
  }
  return { prompt };
}
