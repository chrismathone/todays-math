/**
 * POST /api/english/extract/read — 오늘 영어 «문제 추출» ③ 읽기(계약 `englishExtract.contract.ts`).
 *
 * 조각을 이어 붙인 그림 하나(머리 또는 문항 본문) → 모델(수학 ocr 과 같은 길 · 생각 강도 medium) → 칸
 * (머리: 발문 · 지문 · 각주 / 문항: 발문 · 배점 · 주어진 글 · 지문 · 각주 · 보기 · 표 머리 · 그림 설명). 저장하지 않는다.
 * 문지기 · 꼴 · 실패 문구는 `src/lib/english/extract/handler.server.ts`.
 */
import {
  englishExtractReadRequestSchema,
  englishExtractReadResponseSchema,
} from "@/contracts/englishExtract.contract";
import { englishExtractHandler } from "@/lib/english/extract/handler.server";
import { readEnglishExtract } from "@/lib/english/extract/run.server";
import { withErrorLog } from "@/lib/errorLog/withErrorLog";

export const runtime = "nodejs";
export const maxDuration = 300;

const handlePost = englishExtractHandler({
  action: "english-extract-read",
  request: englishExtractReadRequestSchema,
  response: englishExtractReadResponseSchema,
  failed: "글을 읽지 못했습니다. 다시 시도해 주세요.",
  run: (input, signal) => readEnglishExtract(input, { signal }),
});

export const POST = withErrorLog("/api/english/extract/read", handlePost);
