"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import b from "@/components/exam-analysis/BasicAnalysis.module.css";
import c from "@/components/exam-analysis/commentary/Commentary.module.css";
import { ENGLISH_EXAM_API } from "@/components/exam-analysis/examAnalysisClient";
import Icon from "@/components/unified/WorkspaceIcon";
import WorkProgress from "@/components/unified/WorkProgress";
import type { ExamPaperDetail } from "@/contracts/examAnalysis.contract";
import {
  buildEnglishCommentaryContext,
  checkEnglishCommentaryReadiness,
  type EnglishCommentaryInput,
} from "@/lib/exam-analysis/english/commentary/context";
import { readEnglishCommentaryState } from "@/lib/exam-analysis/english/commentary/schema";
import { englishCommentarySignature } from "@/lib/exam-analysis/english/commentary/signature";
import { readCommentaryOutcome } from "@/lib/exam-analysis/shared/commentary-outcome";
import { isStalePromptVersion } from "@/lib/exam-analysis/shared/constants";
import { toUserFacingError } from "@/lib/exam-analysis/shared/error-message";
import { EnglishCommentaryView } from "./EnglishCommentaryView";

/**
 * 영어 시험 총평 띠 — mathlab 영어 `EnglishCommentarySection` 의 차례 · 문구(H1), 틀은 수학 총평 띠(`b.commentary`)와 같다.
 * 들이지 않은 것: 요금제 · 데모 잠금 문구 · «분석 후 총평 자동 생성» · 지면 테마 · 네이버 이미지 복사(계획 §2 — 따로).
 * 저장된 행은 시험지 한 장(`detail.commentary.result`)에 실려 온다 — 영어 판정은 행 전체를 싣는다(`listState.ts`).
 * 최신 여부는 화면도 서버와 같은 함수(바탕 → 서명)로 판단한다.
 */
export function EnglishCommentarySection({
  detail,
  analyzing,
  onRefresh,
  onReanalyze,
}: {
  detail: ExamPaperDetail;
  /** 기본 분석(재분석)이 도는 중 */
  analyzing: boolean;
  onRefresh: () => void;
  onReanalyze: () => void;
}) {
  const analysis = detail.analysis!;
  const stored = detail.commentary.result ?? null;
  const [clock, setClock] = useState(() => Date.now());
  const state = useMemo(
    () => readEnglishCommentaryState(stored, new Date(clock)),
    [stored, clock],
  );
  const document = state.document;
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
  const stale = !!document && document.inputSignature !== signature;
  const oldAnalysis = isStalePromptVersion(analysis.modelVersion, "ENGLISH");
  const [expanded, setExpanded] = useState(true);
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const generatingRef = useRef(false);
  const [attemptError, setAttemptError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const refreshing = useRef(onRefresh);
  useEffect(() => {
    refreshing.current = onRefresh;
  }, [onRefresh]);
  const savedRunning = state.running && !state.running.expired;
  const busy = startedAt != null || !!savedRunning;
  const blocked = !readiness.ready || oldAnalysis || busy || analyzing;
  const start =
    startedAt ?? (savedRunning ? Date.parse(state.running!.startedAt) : null);
  const failure = attemptError || state.lastFailure?.message || null;

  useEffect(() => {
    if (!busy) return;
    const timer = setInterval(() => setClock(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [busy]);
  // 다른 탭에서 시작한 생성이나 새로고침 후에도 완료 결과를 다시 읽는다
  useEffect(() => {
    if (!savedRunning || startedAt != null) return;
    const timer = setInterval(() => refreshing.current(), 5000);
    return () => clearInterval(timer);
  }, [savedRunning, startedAt]);

  const generate = async () => {
    if (generatingRef.current || blocked) return;
    generatingRef.current = true;
    setStartedAt(Date.now());
    setClock(Date.now());
    setAttemptError(null);
    setDone(false);
    try {
      const res = await fetch(
        `${ENGLISH_EXAM_API}/${encodeURIComponent(detail.id)}/commentary`,
        {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ forceRegenerate: !!stored }),
        },
      );
      const outcome = readCommentaryOutcome(await res.json().catch(() => null));
      if (!res.ok || !outcome.completed) setAttemptError(outcome.error);
      else {
        setDone(true);
        setExpanded(true);
      }
      onRefresh();
    } catch (error) {
      setAttemptError(
        toUserFacingError(
          error,
          "총평을 생성하지 못했습니다. 다시 시도해 주세요.",
        ),
      );
    } finally {
      setStartedAt(null);
      generatingRef.current = false;
    }
  };

  return (
    <section
      className={b.commentary}
      data-open={(document && expanded) || undefined}
      aria-label="영어 총평"
    >
      <div className={b.commentaryHead}>
        <div className={b.commentaryTitle}>
          <span>
            <strong>영어 시험 총평</strong>
          </span>
        </div>
        <div className={b.commentaryControls}>
          <button
            type="button"
            className={`${b.mini} ${b.blogBtn}`}
            onClick={() => void generate()}
            disabled={blocked}
            title={readiness.reasons.join("\n") || undefined}
          >
            {busy ? "총평 작성 중" : document ? "총평 재생성" : "총평 생성"}
          </button>
          {document && (
            <button
              type="button"
              className={`${b.mini} ${b.iconBtn}`}
              aria-expanded={expanded}
              aria-label={expanded ? "접기" : "총평 보기"}
              onClick={() => setExpanded((v) => !v)}
            >
              <span className={b.chev} data-open={expanded || undefined}>
                <Icon name="down" size={16} />
              </span>
            </button>
          )}
        </div>
      </div>

      {!document && !busy && (
        <p className={c.notice}>
          시험 구성과 문항 근거를 연결해 핵심 특징, 대표 문항, 학습 방법을
          정리합니다. 작성한 총평은 저장됩니다.
        </p>
      )}
      {oldAnalysis && (
        <div className={c.reasons} role="status">
          <strong>
            이전 기준으로 분석한 시험지입니다. 재분석 후 영어 총평을 생성하세요.
          </strong>
          <span>
            <button
              type="button"
              className={`${b.mini} ${b.ghostBtn}`}
              disabled={analyzing}
              onClick={onReanalyze}
            >
              시험지 재분석
            </button>
          </span>
        </div>
      )}
      {!readiness.ready && !oldAnalysis && (
        <div className={c.reasons} role="status">
          <strong>총평 생성 전 문항 정보를 확인해 주세요.</strong>
          <ul>
            {readiness.reasons.map((reason) => (
              <li key={reason}>{reason}</li>
            ))}
          </ul>
          <span>
            아래 문항 분석에서 근거·배점을 수정하거나 시험지를 재분석하세요.
          </span>
        </div>
      )}
      {(state.status === "legacy" || state.status === "invalid") && (
        <p className={c.notice} data-tone="warning" role="status">
          이전에 저장된 총평은 새 영어 보고서 형식으로 다시 생성해야 합니다.
        </p>
      )}
      {stale && (
        <p className={c.notice} data-tone="warning" role="status">
          이전 근거로 만든 총평입니다. 문항 또는 시험 정보가 변경되었습니다.
          아래 보고서는 작성 당시 내용을 유지하며, 최신 근거를 반영하려면 총평을
          재생성하세요.
        </p>
      )}
      {failure && !busy && (
        <p className={c.notice} data-tone="error" role="alert">
          {document ? "최근 재생성 실패 — 이전 총평 표시 중. " : ""}
          {toUserFacingError(failure)}
        </p>
      )}
      {done && !busy && !failure && (
        <p className={c.notice} data-tone="done" role="status">
          영어 총평이 생성되었습니다
        </p>
      )}
      {busy && (
        <div className={c.progress} aria-live="polite">
          <WorkProgress
            label="문항 근거를 바탕으로 총평을 작성하고 있습니다. 완료되면 저장됩니다."
            startedAt={start ?? undefined}
          />
        </div>
      )}
      {document && expanded && (
        <EnglishCommentaryView document={document} stale={stale} />
      )}
    </section>
  );
}
