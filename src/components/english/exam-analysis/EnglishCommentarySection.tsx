"use client";

import { useMemo } from "react";
import c from "@/components/exam-analysis/commentary/Commentary.module.css";
import {
  CommentarySection,
  type CommentarySubjectView,
} from "@/components/exam-analysis/commentary/CommentarySection";
import {
  ENGLISH_EXAM_API,
  generateCommentaryMetadata,
  generateEnglishCommentary,
} from "@/components/exam-analysis/examAnalysisClient";
import type { ExamPaperDetail } from "@/contracts/examAnalysis.contract";
import type { CommentaryResult } from "@/lib/exam-analysis/agents/commentary-agent";
import {
  buildEnglishCommentaryContext,
  checkEnglishCommentaryReadiness,
  type EnglishCommentaryInput,
} from "@/lib/exam-analysis/english/commentary/context";
import { readEnglishCommentaryState } from "@/lib/exam-analysis/english/commentary/schema";
import { englishCommentarySignature } from "@/lib/exam-analysis/english/commentary/signature";
import {
  ENGLISH_V3_BRAND,
  englishV3Signature,
  readEnglishV3Commentary,
} from "@/lib/exam-analysis/english/commentary/v3";
import {
  extractPromptVersion,
  isStalePromptVersion,
} from "@/lib/exam-analysis/shared/constants";
import { EnglishCommentaryView } from "./EnglishCommentaryView";

/** 영어 총평지 만들기 — 영어 주소 하나(메타 + V3). 비교 토글은 쓰지 않는다 */
const ENGLISH_CLIENT = {
  generateCommentary: (id: string, body: { forceRegenerate: boolean }) =>
    generateEnglishCommentary(id, body),
  // 분석 뒤 미리 만들기(수학 ①)는 영어에서 부르지 않는다 — 꼴만 맞춘다
  generateCommentaryMetadata,
};

/**
 * 영어 시험 총평 — 수학 총평 띠 · V3 총평지 · 템플릿 · 블로그용 총평지를 그대로 쓴다(원장님 2026-12-09 «영어 총평도 수학급으로»).
 * 영어 쪽이 넘기는 것: 영어 주소 · 영어 준비 판정 · 저장된 영어 총평지(`v3.ts` 표지가 있는 행만) · 지면 이름 «오늘 영어» ·
 * 영어 알림(이전 근거 · 옛 보고서 안내).
 *
 * 옛 영어 보고서(`english-commentary` 문서)가 있는 시험지는 새 총평지를 만들기 전까지 그 보고서를 띠 안에 그대로 보이고
 * «새 총평지로 다시 만들기» 안내를 띄운다(지우지 않는다 — 새 총평지가 성공했을 때만 그 칸이 바뀐다).
 */
export function EnglishCommentarySection({
  detail,
  analyzing,
  onRefresh,
}: {
  detail: ExamPaperDetail;
  /** 기본 분석(재분석)이 도는 중 */
  analyzing: boolean;
  onRefresh: () => void;
}) {
  const analysis = detail.analysis!;
  const stored = detail.commentary.result ?? null;
  const sheet = useMemo(() => readEnglishV3Commentary(stored), [stored]);
  const legacy = useMemo(
    () => (sheet ? null : readEnglishCommentaryState(stored).document),
    [sheet, stored],
  );
  const input = useMemo<EnglishCommentaryInput>(
    () => ({
      examPaper: {
        id: detail.id,
        title: detail.title,
        schoolName: detail.schoolName,
        grade: detail.grade,
        category: detail.category,
        examScope: detail.examScope,
        examStats: detail.examStats,
      },
      analysis: {
        id: analysis.id,
        questions: analysis.questions,
        summary: analysis.summary,
        totalPoints: analysis.totalPoints,
      },
    }),
    [detail, analysis],
  );
  const readiness = useMemo(
    () => checkEnglishCommentaryReadiness(input),
    [input],
  );
  const signature = useMemo(
    () => englishCommentarySignature(buildEnglishCommentaryContext(input)),
    [input],
  );
  const sheetSignature = englishV3Signature(stored);
  const sheetStale = !!sheet && sheetSignature !== signature;
  const legacyStale = !!legacy && legacy.inputSignature !== signature;
  const oldAnalysis = isStalePromptVersion(analysis.modelVersion, "ENGLISH");
  const failed = detail.commentary.state === "failed";

  const notices = (
    <>
      {legacy && (
        <p className={c.notice} data-tone="warning" role="status">
          이전 형식의 영어 총평입니다. [총평지 생성]으로 새 총평지로 다시 만들
          수 있습니다. 새 총평지가 만들어지기 전까지 아래 보고서를 그대로
          둡니다.
        </p>
      )}
      {(sheetStale || legacyStale) && (
        <p className={c.notice} data-tone="warning" role="status">
          이전 근거로 만든 총평입니다. 문항 또는 시험 정보가 변경되었습니다.
          최신 근거를 반영하려면 총평을 다시 만드세요.
        </p>
      )}
      {failed && (sheet || legacy) && (
        <p className={c.notice} data-tone="error" role="status">
          최근 생성 실패 — 이전 총평 표시 중
        </p>
      )}
    </>
  );

  const view: CommentarySubjectView = {
    subject: "ENGLISH",
    brand: ENGLISH_V3_BRAND,
    api: ENGLISH_EXAM_API,
    client: ENGLISH_CLIENT,
    commentary: sheet as unknown as CommentaryResult | null,
    readiness: {
      ready: readiness.ready,
      reasons: readiness.reasons,
      fixableReasons: readiness.reasons,
    },
    fixHint: "아래 문항 분석에서 근거·배점을 수정하거나 시험지를 재분석하세요.",
    notices,
    fallback: legacy ? (
      <EnglishCommentaryView document={legacy} stale={legacyStale} />
    ) : null,
  };

  return (
    <CommentarySection
      detail={detail}
      analyzing={analyzing}
      staleVersion={
        oldAnalysis
          ? (extractPromptVersion(analysis.modelVersion) ?? "구버전")
          : null
      }
      onRefresh={onRefresh}
      subject={view}
    />
  );
}
