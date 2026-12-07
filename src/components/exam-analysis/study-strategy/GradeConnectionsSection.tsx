"use client";

import Icon from "@/components/unified/WorkspaceIcon";
import st from "./StudyStrategy.module.css";
import { useState, useMemo } from "react";
import type { AnalyzedQuestion } from "@/lib/exam-analysis/types";
import { findGradeConnections } from "@/lib/exam-analysis/data/curriculum-strategies";

interface GradeConnectionsSectionProps {
  questions: AnalyzedQuestion[];
  isSectionExpanded: boolean;
  onToggleSection: () => void;
}

const IMPORTANCE_STYLES: Record<
  string,
  { label: string; bg: string; text: string; border: string; dot: string }
> = {
  critical: {
    label: "필수",
    bg: "var(--learn-danger-bg)",
    text: "var(--learn-danger)",
    border: "var(--learn-track)",
    dot: "var(--learn-danger)",
  },
  high: {
    label: "중요",
    bg: "var(--learn-warning-bg)",
    text: "var(--learn-warning)",
    border: "var(--learn-track)",
    dot: "var(--learn-warning)",
  },
  recommended: {
    label: "권장",
    bg: "var(--learn-warning-bg)",
    text: "var(--learn-warning)",
    border: "var(--learn-warning)",
    dot: "var(--learn-warning)",
  },
};

export function GradeConnectionsSection({
  questions,
  isSectionExpanded,
  onToggleSection,
}: GradeConnectionsSectionProps) {
  const [expandedUnits, setExpandedUnits] = useState<Set<string>>(new Set());

  // 학년 연계 탐색
  const connections = useMemo(
    () => findGradeConnections(questions),
    [questions],
  );

  // critical 수 기준 정렬
  const sorted = useMemo(() => {
    return [...connections].sort((a, b) => {
      const aCritical = a.connections.filter(
        (c) => c.importance === "critical",
      ).length;
      const bCritical = b.connections.filter(
        (c) => c.importance === "critical",
      ).length;
      return bCritical - aCritical;
    });
  }, [connections]);

  const toggleUnit = (name: string) => {
    setExpandedUnits((prev) => {
      const next = new Set(prev);
      if (next.has(name)) next.delete(name);
      else next.add(name);
      return next;
    });
  };

  // 연계 데이터가 없으면 렌더하지 않음
  if (connections.length === 0) return null;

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
            학년별 연계 경고
          </span>
          <span className="text-xs text-[var(--learn-muted)] ml-2">
            선수학습이 중요한 단원
          </span>
        </div>
        <span className="px-2 py-0.5 rounded-sm text-[10px] font-bold bg-[var(--learn-warning-bg)] text-[var(--learn-warning)] shrink-0">
          {connections.length}개 단원
        </span>
        <span className={st.chev} data-open={isSectionExpanded || undefined}>
          <Icon name="down" size={14} />
        </span>
      </button>

      {/* 확장 내용 */}
      {isSectionExpanded && (
        <div className={st.body}>
          <div className="space-y-2 pt-3">
            {sorted.map((gc) => {
              const isOpen = expandedUnits.has(gc.majorUnit);
              const criticalCount = gc.connections.filter(
                (c) => c.importance === "critical",
              ).length;

              return (
                <div
                  key={gc.majorUnit}
                  className="rounded-sm border border-[var(--learn-track)] overflow-hidden"
                >
                  {/* 단원 행 */}
                  <button
                    type="button"
                    onClick={() => toggleUnit(gc.majorUnit)}
                    className="w-full px-3 py-2.5 flex items-center gap-2.5 bg-[var(--learn-bg)] hover:bg-[var(--learn-soft-hover)] transition-colors"
                  >
                    <span className="w-2.5 h-2.5 rounded-full shrink-0 bg-[var(--learn-warning)]" />
                    <span className="text-sm font-medium text-[var(--learn-ink)] text-left flex-1 min-w-0 truncate">
                      {gc.majorUnit}
                    </span>

                    {/* 필수 배지 */}
                    {criticalCount > 0 && (
                      <span className="px-1.5 py-0.5 rounded-sm text-[10px] font-medium bg-[var(--learn-danger-bg)] text-[var(--learn-danger)] shrink-0">
                        필수 {criticalCount}
                      </span>
                    )}

                    <span className="text-xs text-[var(--learn-muted)] shrink-0">
                      {gc.connections.length}개 연계
                    </span>

                    <span className={st.chev} data-open={isOpen || undefined}>
                      <Icon name="down" size={14} />
                    </span>
                  </button>

                  {/* 확장: 연계 카드 */}
                  {isOpen && (
                    <div className="border-t border-[var(--learn-track)] bg-[var(--learn-surface)] px-4 py-3 space-y-2.5">
                      {gc.connections.map((conn, idx) => {
                        const style =
                          IMPORTANCE_STYLES[conn.importance] ||
                          IMPORTANCE_STYLES.recommended;

                        return (
                          <div
                            key={idx}
                            className="rounded-sm border p-3"
                            style={{
                              borderColor: style.border,
                              backgroundColor: style.bg,
                            }}
                          >
                            {/* 중요도 배지 + 학년 흐름 */}
                            <div className="flex items-center gap-2 mb-2">
                              <span
                                className="px-1.5 py-0.5 rounded-sm text-[10px] font-bold text-white shrink-0"
                                style={{ backgroundColor: style.dot }}
                              >
                                {style.label}
                              </span>
                              <div className="flex items-center gap-1.5 text-xs font-medium text-[var(--learn-ink)]">
                                <span>{conn.fromGrade}</span>

                                <span>{conn.toGrade}</span>
                              </div>
                            </div>

                            {/* 경고 메시지 */}
                            <p className="text-xs text-[var(--learn-muted)] leading-relaxed">
                              {conn.warning}
                            </p>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
