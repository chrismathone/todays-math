"use client";

import Icon from "@/components/unified/WorkspaceIcon";
import st from "./StudyStrategy.module.css";
import { useMemo } from "react";
import type {
  WrongAnswerSummary,
  ErrorTypeSummary,
} from "@/lib/exam-analysis/study-strategy";
import { ERROR_TYPE_LABELS } from "./constants";

interface PersonalizedStrategySectionProps {
  wrongAnswerSummaries: WrongAnswerSummary[];
  errorTypeSummaries: ErrorTypeSummary[];
  totalLostPoints: number;
  totalGradedQuestions: number;
  correctCount: number;
  wrongCount: number;
  isSectionExpanded: boolean;
  onToggleSection: () => void;
}

/** 오답 비율에 따른 바 색상 */
function getLostPointsColor(lostPoints: number, maxLost: number): string {
  const ratio = maxLost > 0 ? lostPoints / maxLost : 0;
  if (ratio >= 0.7) return "var(--learn-danger)";
  if (ratio >= 0.4) return "var(--learn-warning)";
  return "var(--learn-accent)";
}

export function PersonalizedStrategySection({
  wrongAnswerSummaries,
  errorTypeSummaries,
  totalLostPoints,
  totalGradedQuestions,
  correctCount,
  wrongCount,
  isSectionExpanded,
  onToggleSection,
}: PersonalizedStrategySectionProps) {
  // 최대 잃은 점수 (바 스케일링용)
  const maxLost = useMemo(
    () => Math.max(...wrongAnswerSummaries.map((w) => w.lostPoints), 1),
    [wrongAnswerSummaries],
  );

  // 정답률
  const correctRate =
    totalGradedQuestions > 0
      ? Math.round((correctCount / totalGradedQuestions) * 100)
      : 0;

  // 채점 데이터가 없으면 렌더하지 않음
  if (totalGradedQuestions === 0) return null;

  return (
    <div className={st.section}>
      {/* 섹션 헤더 */}
      <button
        type="button"
        onClick={onToggleSection}
        aria-expanded={isSectionExpanded}
        className={st.head}
      >
        <div className={st.headText}>
          <span className="text-sm font-semibold text-[var(--learn-ink)]">
            맞춤형 학습 대책
          </span>
          <span className="text-xs text-[var(--learn-muted)] ml-2">
            정오답 기반 개인 맞춤 분석
          </span>
        </div>
        {totalLostPoints > 0 && (
          <span className="px-2 py-0.5 rounded-sm text-[10px] font-bold bg-[var(--learn-danger-bg)] text-[var(--learn-danger)] shrink-0">
            -{totalLostPoints}점
          </span>
        )}
        <span className={st.chev} data-open={isSectionExpanded || undefined}>
          <Icon name="down" size={14} />
        </span>
      </button>

      {/* 확장 내용 */}
      {isSectionExpanded && (
        <div className={st.body}>
          {/* 요약 통계 카드 */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
            <StatCard
              label="총 채점 문항"
              value={`${totalGradedQuestions}`}
              sub="문항"
            />
            <StatCard
              label="정답"
              value={`${correctCount}`}
              sub={`${correctRate}%`}
            />
            <StatCard
              label="오답"
              value={`${wrongCount}`}
              sub={`${100 - correctRate}%`}
            />
            <StatCard
              label="잃은 점수"
              value={`${totalLostPoints}`}
              sub="점"
              valueColor="var(--learn-danger)"
            />
          </div>

          {/* 단원별 오답 분석 */}
          {wrongAnswerSummaries.length > 0 && (
            <div>
              <h4 className="text-xs font-semibold text-[var(--learn-ink)] mb-2.5 flex items-center gap-1.5">
                <span className="w-1 h-4 rounded-full bg-[var(--learn-danger)]" />
                단원별 오답 분포
              </h4>
              <div className="space-y-2">
                {wrongAnswerSummaries.map((ws, i) => {
                  const barWidth =
                    maxLost > 0
                      ? Math.max((ws.lostPoints / maxLost) * 100, 12)
                      : 12;
                  const barColor = getLostPointsColor(ws.lostPoints, maxLost);

                  return (
                    <div key={i} className="flex items-center gap-2.5">
                      <span className="w-28 text-xs text-[var(--learn-ink)] shrink-0 truncate font-medium">
                        {ws.shortTopic}
                      </span>
                      <div className="flex-1 bg-[var(--learn-bg)] rounded-sm h-5 overflow-hidden">
                        <div
                          className="h-full rounded-sm flex items-center justify-end pr-2 text-white text-[10px] font-bold transition-all"
                          style={{
                            width: `${barWidth}%`,
                            backgroundColor: barColor,
                          }}
                        >
                          -{ws.lostPoints}점
                        </div>
                      </div>
                      <span className="text-[10px] text-[var(--learn-muted)] shrink-0 w-20 text-right">
                        {ws.questionNumbers.map((n) => `${n}번`).join(", ")}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* 오답 유형 분석 */}
          {errorTypeSummaries.length > 0 && (
            <div>
              <h4 className="text-xs font-semibold text-[var(--learn-ink)] mb-2.5 flex items-center gap-1.5">
                <span className="w-1 h-4 rounded-full bg-[var(--learn-warning)]" />
                오답 유형 분석
              </h4>
              <div className="space-y-1.5">
                {errorTypeSummaries.map((es, i) => {
                  const label = ERROR_TYPE_LABELS[es.errorType] || es.errorType;

                  return (
                    <div
                      key={i}
                      className="flex items-center gap-2.5 px-3 py-2 bg-[var(--learn-bg)] rounded-sm"
                    >
                      <span className="text-xs text-[var(--learn-ink)] font-medium flex-1 min-w-0">
                        {label}
                      </span>
                      <span className="px-1.5 py-0.5 rounded-sm text-[10px] font-bold bg-[var(--learn-warning-bg)] text-[var(--learn-warning)] shrink-0">
                        {es.count}건
                      </span>
                      <span className="text-[10px] text-[var(--learn-danger)] font-medium shrink-0 w-14 text-right">
                        -{es.totalLostPoints}점
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ── 통계 카드 서브 컴포넌트 ──

function StatCard({
  label,
  value,
  sub,
  valueColor,
}: {
  label: string;
  value: string;
  sub: string;
  valueColor?: string;
}) {
  return (
    <div className="bg-[var(--learn-bg)] rounded-sm p-3 text-center">
      <p className="text-[10px] font-medium text-[var(--learn-muted)] mb-1">
        {label}
      </p>
      <div className="flex items-center justify-center gap-1">
        <span
          className="text-base font-bold text-[var(--learn-ink)]"
          style={valueColor ? { color: valueColor } : undefined}
        >
          {value}
        </span>
        <span className="text-[10px] text-[var(--learn-muted)]">{sub}</span>
      </div>
    </div>
  );
}
