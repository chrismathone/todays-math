/**
 * POST /api/english/extract/solution — 오늘 영어 «문제 추출» ③ 해설(계약 `englishExtract.contract.ts` · 2026-12-08).
 *
 * ③ 에서 읽은 칸(머리 또는 문항) → 모델(수학 해설과 같은 길 · Sonnet 5.5 · 생각 강도 medium) → 해설
 * (머리: 공통 지문의 해석 · 어휘 / 문항: 정답 · 해석 · 해설 · 근거 · 오답 풀이 · 어휘 · 경고). 저장하지 않는다.
 * 그림은 도표 문항만 받는다. 문지기 · 꼴 · 실패 문구는 `src/lib/english/extract/handler.server.ts`(읽기 라우트와 같다).
 */
import {
  englishExtractSolutionRequestSchema,
  englishExtractSolutionResponseSchema,
} from "@/contracts/englishExtract.contract";
import { englishExtractHandler } from "@/lib/english/extract/handler.server";
import { solveEnglishExtract } from "@/lib/english/extract/run.server";
import { withErrorLog } from "@/lib/errorLog/withErrorLog";

export const runtime = "nodejs";
export const maxDuration = 300;

const handlePost = englishExtractHandler({
  action: "english-extract-solution",
  request: englishExtractSolutionRequestSchema,
  response: englishExtractSolutionResponseSchema,
  failed: "해설을 만들지 못했습니다. 다시 시도해 주세요.",
  run: (input, signal) => solveEnglishExtract(input, { signal }),
});

export const POST = withErrorLog("/api/english/extract/solution", handlePost);
