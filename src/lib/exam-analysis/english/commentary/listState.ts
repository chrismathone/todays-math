/**
 * 목록 · 시험지 한 장의 «총평» 상태 — 영어 판정.
 * 영어 총평지는 수학 총평 칸에 표지(`v3.ts` 의 `_subject`)를 달고 저장된다 — 표지가 있어야 «있음»이다.
 *
 * - 실패 기록(`errorMessage`)이 있으면 «실패» — 이전 총평지가 남아 있어도
 * - 영어 총평지가 있으면 «있음» · 총평 첫머리도 싣는다(수학과 같다)
 * - 그 밖은 «없음»
 *
 * 영어 화면은 실패 때도 이전 총평지를 그려야 하므로, 행이 있으면 저장된 행 전체(`result`)를 늘 싣는다
 * (수학은 «있음»일 때만 싣는다). 화면은 `readEnglishV3Commentary` 로만 읽는다.
 * 클라이언트 안전(순수 함수).
 */
import type { ExamPaperDetail } from "@/contracts/examAnalysis.contract";
import { readEnglishV3Commentary } from "./v3";

export function englishCommentaryListState(
  ext: { result: unknown; errorMessage: string | null } | null | undefined,
): ExamPaperDetail["commentary"] {
  if (!ext) return { state: "none", overallComment: null, result: null };
  const result =
    ext.result && typeof ext.result === "object" && !Array.isArray(ext.result)
      ? (ext.result as Record<string, unknown>)
      : null;
  if (ext.errorMessage)
    return { state: "failed", overallComment: null, result };
  const sheet = readEnglishV3Commentary(ext.result);
  if (sheet)
    return {
      state: "ready",
      overallComment: sheet.overall_comment as string,
      result,
    };
  return { state: "none", overallComment: null, result };
}
