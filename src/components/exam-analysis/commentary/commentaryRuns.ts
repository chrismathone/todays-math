/**
 * 총평 만들기의 진행 — mathlab 의 `commentaryGen`(시험지 → 시작 시각) · `genState`(메타 → 총평 체인) 그대로.
 *
 * 화면 밖 한 곳(모듈)에 시험지별로 둔다: 다른 시험지를 봤다가 돌아와도 진행 막대 · 마지막 알림이 남는다.
 * 요청은 화면이 바뀌어도 계속 간다(서버가 끝까지 만든다). 차례 · 문구는 mathlab 그대로다
 * (`AnalysisDetail.tsx::handleGenerateCommentary` · `ExamAnalysisClient.tsx::prepareMetadataAndMaybeCommentary`).
 */
import { useSyncExternalStore } from "react";

import { checkAnalysisReadiness } from "@/lib/exam-analysis/readiness";
import { readCommentaryOutcome } from "@/lib/exam-analysis/shared/commentary-outcome";
import type { AnalyzedQuestion } from "@/lib/exam-analysis/types";

export type CommentaryPhase = "metadata" | "commentary";
export type CommentaryRun = {
  phase: CommentaryPhase;
  startMs: number;
  /** 메타 뒤에 총평까지 이어 만드는가 */
  willChain: boolean;
};
export type CommentaryNotice = {
  tone: "done" | "warning" | "error";
  message: string;
};

const runs = new Map<string, CommentaryRun>();
const notices = new Map<string, CommentaryNotice>();
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((fn) => fn());
const subscribe = (fn: () => void) => {
  listeners.add(fn);
  return () => void listeners.delete(fn);
};

export function setCommentaryRun(id: string, run: CommentaryRun | null) {
  if (run) runs.set(id, run);
  else runs.delete(id);
  emit();
}
export function setCommentaryNotice(
  id: string,
  notice: CommentaryNotice | null,
) {
  if (notice) notices.set(id, notice);
  else notices.delete(id);
  emit();
}
export const readCommentaryRun = (id: string) => runs.get(id) ?? null;
export const readCommentaryNotice = (id: string) => notices.get(id) ?? null;

export function useCommentaryRun(id: string) {
  return useSyncExternalStore(
    subscribe,
    () => readCommentaryRun(id),
    () => null,
  );
}
export function useCommentaryNotice(id: string) {
  return useSyncExternalStore(
    subscribe,
    () => readCommentaryNotice(id),
    () => null,
  );
}

/** 시험(만) — 진행과 알림을 비운다 */
export function resetCommentaryRuns() {
  runs.clear();
  notices.clear();
  emit();
}

export interface CommentaryClient {
  generateCommentary(
    id: string,
    body: {
      forceRegenerate: boolean;
      includeNearby: boolean;
      includeYearCompare: boolean;
    },
  ): Promise<unknown>;
  generateCommentaryMetadata(id: string): Promise<unknown>;
}

const errorText = (error: unknown, fallback: string) =>
  error instanceof Error && error.name === "ExamRequestError" && error.message
    ? error.message
    : fallback;

/** [총평지 생성] · [재분석](총평) — 하나의 요청. 이미 돌고 있으면 무시 */
export async function runCommentary(
  id: string,
  options: {
    forceRegenerate: boolean;
    includeNearby: boolean;
    includeYearCompare: boolean;
  },
  client: CommentaryClient,
  now: () => number = Date.now,
): Promise<CommentaryNotice | null> {
  if (runs.has(id)) return null;
  setCommentaryNotice(id, null);
  setCommentaryRun(id, {
    phase: "commentary",
    startMs: now(),
    willChain: false,
  });
  let notice: CommentaryNotice;
  try {
    const outcome = readCommentaryOutcome(
      await client.generateCommentary(id, options),
    );
    notice = outcome.completed
      ? { tone: "done", message: "총평이 생성되었습니다" }
      : { tone: "error", message: outcome.error };
  } catch (error) {
    notice = {
      tone: "error",
      message: errorText(error, "총평지 생성 중 오류가 발생했습니다"),
    };
  } finally {
    setCommentaryRun(id, null);
  }
  setCommentaryNotice(id, notice);
  return notice;
}

/**
 * 분석이 끝난 뒤 — 사전 게이트를 지나면 총평 바탕(메타)을 미리 만든다(①).
 * 총평이 있던 시험지의 재분석이면 이어서 총평을 다시 만든다(② — mathlab «재분석 = 완전 최신화»).
 * mathlab 의 «분석 시 총평 자동 생성» 체크 칸은 옮기지 않았다(시안에 없다 — 보고).
 */
export async function prepareCommentaryAfterAnalysis(
  id: string,
  input: {
    hadCommentary: boolean;
    questions: readonly AnalyzedQuestion[];
    totalPoints: number | null;
    summary: unknown;
  },
  client: CommentaryClient,
  now: () => number = Date.now,
): Promise<CommentaryNotice | null> {
  if (runs.has(id)) return null;
  const readiness = checkAnalysisReadiness({
    questions: [...input.questions],
    totalPoints: input.totalPoints,
    summary: input.summary,
  });
  if (!readiness.ready) {
    const notice: CommentaryNotice = {
      tone: "warning",
      message:
        readiness.completeness?.status === "incomplete"
          ? "분석 완료 — 문항 누락이 감지되었습니다. 분석본을 확인하세요"
          : "분석 완료. 배점·단원 확인 후 총평을 생성하세요",
    };
    setCommentaryNotice(id, notice);
    return notice;
  }
  const willChain = input.hadCommentary;
  setCommentaryNotice(id, null);
  setCommentaryRun(id, { phase: "metadata", startMs: now(), willChain });
  const notice = await (async (): Promise<CommentaryNotice> => {
    try {
      await client.generateCommentaryMetadata(id);
    } catch (error) {
      return {
        tone: "error",
        message:
          error instanceof Error && error.name === "ExamRequestError"
            ? "총평 준비(메타데이터) 생성 실패 — 잠시 후 [총평지 생성]을 시도하세요"
            : "총평 준비 중 오류가 발생했습니다",
      };
    }
    if (!willChain)
      return {
        tone: "done",
        message: "V3 총평 준비 완료 — [총평지 생성]을 누르면 빠르게 생성됩니다",
      };
    // 체인은 늘 갓 끝난 분석 뒤라 기존 총평을 반드시 갈아 끼운다 · 비교는 둘 다 켠다(mathlab 그대로)
    setCommentaryRun(id, { phase: "commentary", startMs: now(), willChain });
    try {
      const outcome = readCommentaryOutcome(
        await client.generateCommentary(id, {
          forceRegenerate: true,
          includeNearby: true,
          includeYearCompare: true,
        }),
      );
      return outcome.completed
        ? { tone: "done", message: "분석 + V3 총평 자동 생성 완료" }
        : { tone: "error", message: outcome.error };
    } catch (error) {
      return {
        tone: "error",
        message: errorText(error, "총평 자동 생성 중 오류가 발생했습니다"),
      };
    }
  })().finally(() => setCommentaryRun(id, null));
  setCommentaryNotice(id, notice);
  return notice;
}
