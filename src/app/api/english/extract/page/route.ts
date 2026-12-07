/**
 * POST /api/english/extract/page — 오늘 영어 «문제 추출» ② 쪽 잘라내기(계약 `englishExtract.contract.ts`).
 *
 * 쪽 그림 → 단 · 글줄을 찾아 여백에 번호표(L1… / R1…)를 찍은 그림 → 모델(수학 page-ocr 과 같은 길) → 영역
 * (`{ regions, columns, detectedGrade, warnings }`). 저장하지 않는다. 그림은 외부 모델로 나간다(수학 «문제 추출»과 같다).
 * 문지기 · 꼴 · 실패 문구는 `src/lib/english/extract/handler.server.ts`.
 */
import {
  englishExtractPageRequestSchema,
  englishExtractPageResponseSchema,
} from "@/contracts/englishExtract.contract";
import { englishExtractHandler } from "@/lib/english/extract/handler.server";
import { extractEnglishPage } from "@/lib/english/extract/run.server";
import { withErrorLog } from "@/lib/errorLog/withErrorLog";

export const runtime = "nodejs";
export const maxDuration = 300;

const handlePost = englishExtractHandler({
  action: "english-extract-page",
  request: englishExtractPageRequestSchema,
  response: englishExtractPageResponseSchema,
  failed: "쪽을 나누지 못했습니다. 다시 시도해 주세요.",
  run: (input, signal) => extractEnglishPage(input, { signal }),
});

export const POST = withErrorLog("/api/english/extract/page", handlePost);
