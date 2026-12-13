"use client";

import Icon from "@/components/unified/WorkspaceIcon";
import st from "./StudyStrategy.module.css";
import { useState, useMemo } from "react";
import type { ChapterGroup } from "@/lib/exam-analysis/study-strategy";
import { formatPoints } from "@/lib/exam-analysis/shared/points";
import {
  DIFFICULTY_LABELS,
  DIFFICULTY_COLORS,
  difficultyInk,
} from "./constants";

interface TopicAnalysisSectionProps {
  chapterGroups: ChapterGroup[];
  totalPoints: number;
  is4Level: boolean;
  isSectionExpanded: boolean;
  onToggleSection: () => void;
}

/** 대단원 점 — 오늘수학은 분류(단원)에 색을 쓰지 않는다(차례만 보인다) */
const CHAPTER_COLORS = ["var(--learn-muted)"];

export function TopicAnalysisSection({
  chapterGroups,
  totalPoints,
  is4Level,
  isSectionExpanded,
  onToggleSection,
}: TopicAnalysisSectionProps) {
  const [expandedChapters, setExpandedChapters] = useState<Set<string>>(
    new Set(),
  );
  // allExpanded 제거됨 — 상위 StudyStrategyTab의 "모든 섹션 접기/펼치기"로 통합

  // 전체 통계
  const totalTopics = useMemo(
    () => chapterGroups.reduce((s, g) => s + g.topics.length, 0),
    [chapterGroups],
  );

  const toggleChapter = (name: string) => {
    setExpandedChapters((prev) => {
      const next = new Set(prev);
      if (next.has(name)) next.delete(name);
      else next.add(name);
      return next;
    });
  };

  if (chapterGroups.length === 0) {
    return (
      <div className="text-xs text-[var(--learn-muted)] text-center py-6">
        단원 분석 데이터가 없습니다
      </div>
    );
  }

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
            출제 영역별 상세 분석
          </span>
          <span className="text-xs text-[var(--learn-muted)] ml-2">
            {chapterGroups.length}개 대단원, {totalTopics}개 소단원, 총{" "}
            {formatPoints(totalPoints)}점
          </span>
        </div>
        <span className={st.chev} data-open={isSectionExpanded || undefined}>
          <Icon name="down" size={14} />
        </span>
      </button>

      {/* 확장 내용 */}
      {isSectionExpanded && (
        <div className={st.body}>
          {/* 대단원 목록 */}
          <div className="space-y-2">
            {chapterGroups.map((group, idx) => {
              const isOpen = expandedChapters.has(group.chapterName);
              const color = CHAPTER_COLORS[idx % CHAPTER_COLORS.length];
              const pctBadge =
                totalPoints > 0
                  ? Math.round((group.totalPoints / totalPoints) * 100)
                  : 0;

              // 특성 배지 판별
              const hasEssay = group.essayCount > 0;
              const isKeyChapter = group.percentage >= 25;
              const isHighDifficulty = group.avgDifficulty >= 3;

              return (
                <div
                  key={group.chapterName}
                  className="rounded-sm border border-[var(--learn-track)] overflow-hidden"
                >
                  {/* 대단원 행 */}
                  <button
                    type="button"
                    onClick={() => toggleChapter(group.chapterName)}
                    className="w-full px-3 py-2.5 flex items-center gap-2.5 bg-[var(--learn-bg)] hover:bg-[var(--learn-soft-hover)] transition-colors"
                  >
                    {/* 색상 점 + 대단원 이름 */}
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: color }}
                    />
                    <span className="text-sm font-medium text-[var(--learn-ink)] text-left flex-1 min-w-0 truncate">
                      {group.chapterName}
                      <span className="text-xs text-[var(--learn-muted)] font-normal ml-1.5">
                        ({group.topics.length}개 소단원)
                      </span>
                    </span>

                    {/* 특성 배지들 */}
                    <div className="flex items-center gap-1.5 shrink-0">
                      {hasEssay && (
                        <span className="px-1.5 py-0.5 rounded-sm text-[10px] font-medium bg-[var(--learn-warning-bg)] text-[var(--learn-warning)]">
                          서술형 {group.essayNumbers.length}번
                        </span>
                      )}
                      {isKeyChapter && (
                        <span className="px-1.5 py-0.5 rounded-sm text-[10px] font-medium bg-[var(--learn-soft)] text-[var(--learn-accent)] flex items-center gap-0.5">
                          핵심 대단원
                        </span>
                      )}
                      {isHighDifficulty && (
                        <span className="px-1.5 py-0.5 rounded-sm text-[10px] font-medium bg-[var(--learn-danger-bg)] text-[var(--learn-danger)]">
                          고난도 집중
                        </span>
                      )}
                    </div>

                    {/* 문항 수 + 배점 + 비율 */}
                    <span className="text-xs text-[var(--learn-muted)] shrink-0 tabular-nums">
                      {group.questionCount}문항
                    </span>
                    <span className="text-xs text-[var(--learn-muted)] shrink-0 tabular-nums w-10 text-right">
                      {formatPoints(group.totalPoints)}점
                    </span>
                    <span
                      className="inline-flex px-2 py-0.5 rounded-sm text-[10px] font-bold text-white shrink-0 min-w-[36px] justify-center"
                      style={{ backgroundColor: color }}
                    >
                      {pctBadge}%
                    </span>
                    <span className={st.chev} data-open={isOpen || undefined}>
                      <Icon name="down" size={14} />
                    </span>
                  </button>

                  {/* 소단원 목록 */}
                  {isOpen && (
                    <div className="border-t border-[var(--learn-track)] bg-[var(--learn-surface)]">
                      {group.topics.map((topic, tIdx) => {
                        const topicPct =
                          totalPoints > 0
                            ? Math.round(
                                (topic.totalPoints / totalPoints) * 100,
                              )
                            : 0;

                        return (
                          <div
                            key={tIdx}
                            className="px-4 py-2 flex items-center gap-2 border-b border-[var(--learn-track)] last:border-b-0"
                          >
                            <span className="w-1.5 h-1.5 rounded-full bg-[var(--learn-track)] shrink-0 ml-2" />
                            <span className="text-xs text-[var(--learn-ink)] flex-1 min-w-0 truncate">
                              {topic.shortTopic || topic.topic}
                            </span>

                            {/* 난이도 배지 */}
                            <div className="flex gap-1 shrink-0">
                              {topic.difficulties.map((diff, dIdx) => (
                                <span
                                  key={dIdx}
                                  className="px-1 py-0.5 rounded-sm text-[9px] font-medium"
                                  style={{
                                    backgroundColor:
                                      DIFFICULTY_COLORS[diff] ||
                                      "var(--learn-muted)",
                                    color: difficultyInk(diff),
                                  }}
                                >
                                  {(is4Level
                                    ? DIFFICULTY_LABELS[diff]
                                    : diff) || diff}
                                </span>
                              ))}
                            </div>

                            <span className="text-[10px] text-[var(--learn-muted)] shrink-0 tabular-nums">
                              {topic.questionCount}문항
                            </span>
                            <span className="text-[10px] text-[var(--learn-muted)] shrink-0 tabular-nums w-8 text-right">
                              {formatPoints(topic.totalPoints)}점
                            </span>
                            <span className="text-[10px] text-[var(--learn-muted)] shrink-0 w-8 text-right">
                              {topicPct}%
                            </span>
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
