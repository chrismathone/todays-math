/**
 * 목록 · 시험지 한 장의 «총평» 상태 — 영어 판정(mathlab `api/exam-analysis` GET 의 영어 갈래 그대로).
 * 수학은 `overall_comment` 가 있어야 «있음»이지만 영어 총평은 꼴이 다르다(`kind: 'english-commentary'`).
 *
 * - 실패 기록(`errorMessage`)이 있으면 «실패» — 이전 문서가 남아 있어도(mathlab 도 그때는 «준비됨»이 아니다)
 * - 영어 총평지(V3 — `v3.ts` 표지)가 있으면 «있음»(2026-12-09 · 총평 첫머리도 싣는다 — 수학과 같다)
 * - 유효한 (옛) 영어 보고서가 있고 진행 중(만료 전)이 아니면 «있음»
 * - 그 밖은 «없음»
 *
 * 영어 화면은 진행 · 실패 · 이전 문서를 그려야 하므로, 행이 있으면 저장된 행 전체(`result`)를 늘 싣는다
 * (수학은 «있음»일 때만 싣는다). 화면은 `readEnglishCommentaryState` 로만 읽는다.
 * 클라이언트 안전(순수 함수).
 */
import type { ExamPaperDetail } from "@/contracts/examAnalysis.contract";
import { readEnglishCommentaryState } from "./schema";
import { readEnglishV3Commentary } from "./v3";

export function englishCommentaryListState(
  ext: { result: unknown; errorMessage: string | null } | null | undefined,
  now: Date = new Date(),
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
  const state = readEnglishCommentaryState(ext.result, now);
  const ready = !!state.document && (!state.running || state.running.expired);
  return { state: ready ? "ready" : "none", overallComment: null, result };
}
