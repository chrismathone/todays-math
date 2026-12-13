"use client";

import Icon from "@/components/unified/WorkspaceIcon";
import st from "./StudyStrategy.module.css";
import { useState } from "react";
import type { TopicSummary } from "@/lib/exam-analysis/study-strategy";
import {
  DIFFICULTY_ADVICE,
  TYPE_STRATEGIES,
  DIFFICULTY_LABELS,
  DIFFICULTY_COLORS,
  difficultyInk,
} from "./constants";
import { findMatchingStrategies } from "@/lib/exam-analysis/data/curriculum-strategies";
import { QuestionEvidenceList } from "./QuestionEvidenceList";
import {
  formatPoints,
  integerPercents,
} from "@/lib/exam-analysis/shared/points";

/** 근거 문항 표시 상한 — 아코디언을 연 상태라도 한 단원이 10문항이면 조언이 밀려난다. */
const EVIDENCE_LIMIT = 5;

interface LearningStrategiesSectionProps {
  topicSummaries: TopicSummary[];
  is4Level: boolean;
  isSectionExpanded: boolean;
  onToggleSection: () => void;
}

// 4대 교육과정 영역(2022 개정) 한국어 라벨 매핑 (ExpandedStrategy에서도 사용)
/** avgDifficulty 기준 색상 반환 */
function getDifficultyColor(avgDifficulty: number): string {
  // 난이도는 코발트 밝기 계단(오늘수학) — mathlab 의 빨강 · 주황 · 파랑 · 초록 대신
  return (
    DIFFICULTY_COLORS[getDifficultyKey(avgDifficulty)] ?? DIFFICULTY_COLORS["3"]
  );
}

/** avgDifficulty → 난이도 키 (5단계) */
function getDifficultyKey(avgDifficulty: number): string {
  if (avgDifficulty >= 4.5) return "5";
  if (avgDifficulty >= 3.5) return "4";
  if (avgDifficulty >= 2.5) return "3";
  if (avgDifficulty >= 1.5) return "2";
  return "1";
}

export function LearningStrategiesSection({
  topicSummaries,
  is4Level,
  isSectionExpanded,
  onToggleSection,
}: LearningStrategiesSectionProps) {
  const [expandedTopics, setExpandedTopics] = useState<Set<string>>(new Set());

  // 난이도 높은 순 정렬
  const sorted = [...topicSummaries].sort(
    (a, b) => b.avgDifficulty - a.avgDifficulty,
  );
  // 배점 비율 — 합이 정확히 100 인 정수(«능력 영역별 배점»과 같은 셈)
  const shares = integerPercents(topicSummaries.map((t) => t.totalPoints));
  const percents = new Map(
    topicSummaries.map((t, i) => [t.topic, shares[i] ?? 0]),
  );

  const toggleTopic = (topic: string) => {
    setExpandedTopics((prev) => {
      const next = new Set(prev);
      if (next.has(topic)) next.delete(topic);
      else next.add(topic);
      return next;
    });
  };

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
            영역별 학습 전략
          </span>
          <span className="text-xs text-[var(--learn-muted)] ml-2">
            각 단원을 클릭하여 맞춤 전략을 확인하세요
          </span>
        </div>
        <span className={st.chev} data-open={isSectionExpanded || undefined}>
          <Icon name="down" size={14} />
        </span>
      </button>

      {/* 확장 내용 */}
      {isSectionExpanded && (
        <div className={st.body}>
          {sorted.length === 0 ? (
            <p className="text-xs text-[var(--learn-muted)] text-center py-6">
              학습 전략 데이터가 없습니다
            </p>
          ) : (
            <div className="space-y-2 pt-3">
              {sorted.map((topic) => {
                const isOpen = expandedTopics.has(topic.shortTopic);
                const color = getDifficultyColor(topic.avgDifficulty);
                const diffKey = getDifficultyKey(topic.avgDifficulty);

                return (
                  <div
                    key={topic.shortTopic}
                    className="rounded-sm border border-[var(--learn-track)] overflow-hidden"
                  >
                    {/* 단원 행 */}
                    <button
                      type="button"
                      onClick={() => toggleTopic(topic.shortTopic)}
                      className="w-full px-3 py-2.5 flex items-center gap-2.5 bg-[var(--learn-bg)] hover:bg-[var(--learn-soft-hover)] transition-colors"
                    >
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: color }}
                      />
                      <span className="text-sm font-medium text-[var(--learn-ink)] text-left min-w-0 max-w-[45%] truncate">
                        {topic.shortTopic}
                      </span>

                      {/* 막대 — «능력 영역별 배점»과 같은 꼴(원장님 2026-12-13 «괄호 없애 · 막대기도») */}
                      <span className="flex-1 min-w-6 h-1.5 rounded-sm bg-[var(--learn-bg)] overflow-hidden mx-1">
                        <span
                          className="block h-full rounded-sm"
                          style={{
                            width: `${percents.get(topic.topic) ?? 0}%`,
                            backgroundColor: color,
                          }}
                        />
                      </span>

                      <span className="text-xs text-[var(--learn-muted)] shrink-0 tabular-nums">
                        {topic.questionCount}문항 ·{" "}
                        {formatPoints(topic.totalPoints)}점
                      </span>
                      <span className="text-xs font-semibold text-[var(--learn-ink)] shrink-0 tabular-nums w-9 text-right">
                        {percents.get(topic.topic) ?? 0}%
                      </span>
                      <span className={st.chev} data-open={isOpen || undefined}>
                        <Icon name="down" size={14} />
                      </span>
                    </button>

                    {/* 확장: 학습 전략 */}
                    {isOpen && (
                      <ExpandedStrategy
                        topic={topic}
                        diffKey={diffKey}
                        color={color}
                        is4Level={is4Level}
                      />
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/** 확장 영역: 교육과정 기반 전략 우선, 없으면 유형별 폴백 */
function ExpandedStrategy({
  topic,
  diffKey,
  color,
  is4Level,
}: {
  topic: TopicSummary;
  diffKey: string;
  color: string;
  is4Level: boolean;
}) {
  // 1. 교육과정 기반 전략 (단원별 맞춤)
  // 전체 토픽 경로 → 소단원 → 중단원 순으로 시도
  const parts = topic.topic.split(" > ").map((s) => s.trim());
  let curriculumMatch = findMatchingStrategies(topic.topic);
  if (!curriculumMatch && parts.length >= 3)
    curriculumMatch = findMatchingStrategies(parts[2]); // 소단원
  if (!curriculumMatch && parts.length >= 2)
    curriculumMatch = findMatchingStrategies(parts[1]); // 중단원
  if (!curriculumMatch)
    curriculumMatch = findMatchingStrategies(topic.shortTopic); // shortTopic
  const hasCurriculumStrategy =
    curriculumMatch && curriculumMatch.strategies.length > 0;

  // 2. 유형별 폴백
  const uniqueTypes = Array.from(new Set(topic.types));

  // 3. 이 시험의 근거 — 아래 조언들은 전부 정적 카탈로그라 어느 시험에서나 같은 문장이 나온다.
  //    AI 가 이 시험지를 보고 쓴 문항 소견을 맨 위에 놓아 "그래서 이 시험은?" 에 답한다.
  //    근거가 없는 분석본(구버전·저신뢰)에서는 배열이 비어 블록 자체가 사라진다.
  const shownEvidence = topic.evidence.slice(0, EVIDENCE_LIMIT);
  const hiddenEvidence = topic.evidence.length - shownEvidence.length;

  return (
    <div className="border-t border-[var(--learn-track)] bg-[var(--learn-surface)] px-4 py-3 space-y-3">
      {topic.evidence.length > 0 && (
        <div className="rounded-sm border border-[var(--learn-track)] overflow-hidden">
          <div className="flex items-center gap-1.5 px-3 py-2 bg-[var(--learn-bg)]">
            <span className="px-1.5 py-0.5 rounded-sm text-[10px] font-bold text-white bg-[var(--learn-muted)]">
              이 시험
            </span>
            <span className="text-xs font-medium text-[var(--learn-ink)]">
              출제 근거 {topic.evidence.length}문항
            </span>
          </div>
          <div className="px-3 py-2">
            <QuestionEvidenceList items={shownEvidence} keyPrefix="ls" />
          </div>
          {hiddenEvidence > 0 && (
            <p className="px-3 py-1.5 text-[10px] text-[var(--learn-muted)] bg-[var(--learn-bg)]">
              배점이 큰 문항부터 {EVIDENCE_LIMIT}개를 보여 주고 있습니다 · 외{" "}
              {hiddenEvidence}문항
            </p>
          )}
        </div>
      )}

      {/* 교육과정 기반 맞춤 전략 */}
      {hasCurriculumStrategy ? (
        <div className="bg-[var(--learn-soft)] rounded-sm p-3">
          <div className="flex items-center gap-1.5 mb-2">
            <span className="px-1.5 py-0.5 rounded-sm text-[10px] font-bold text-white bg-[var(--learn-accent)]">
              교육과정 맞춤
            </span>
            <span className="text-xs font-medium text-[var(--learn-ink)]">
              {topic.shortTopic} 학습 전략
            </span>
          </div>
          <ul className="space-y-1.5">
            {curriculumMatch!.strategies
              .slice(0, 5)
              .map((s: string, i: number) => (
                <li
                  key={i}
                  className="text-xs text-[var(--learn-ink)] flex items-start gap-1.5"
                >
                  <span className="w-1.5 h-1.5 rounded-full mt-1.5 shrink-0 bg-[var(--learn-accent)]" />
                  {s}
                </li>
              ))}
          </ul>
        </div>
      ) : (
        <>
          {/* 난이도별 조언 (폴백) */}
          {DIFFICULTY_ADVICE[diffKey] && (
            <div className="bg-[var(--learn-bg)] rounded-sm p-3">
              <div className="flex items-center gap-1.5 mb-1.5">
                <span
                  className="px-1.5 py-0.5 rounded-sm text-[10px] font-bold"
                  style={{
                    backgroundColor: color,
                    color: difficultyInk(diffKey),
                  }}
                >
                  {is4Level
                    ? DIFFICULTY_LABELS[diffKey] || diffKey
                    : `난이도 ${topic.avgDifficulty.toFixed(1)}`}
                </span>
                <span className="text-xs font-medium text-[var(--learn-ink)]">
                  난이도 조언
                </span>
              </div>
              <p className="text-xs text-[var(--learn-muted)] leading-relaxed">
                {DIFFICULTY_ADVICE[diffKey]}
              </p>
            </div>
          )}

          {/* 유형별 학습 전략 (폴백) */}
          {uniqueTypes.length > 0 && (
            <div>
              <h5 className="text-xs font-semibold text-[var(--learn-ink)] mb-2">
                유형별 학습 전략
              </h5>
              <div className="space-y-2">
                {uniqueTypes.map((type) => {
                  const strategies = TYPE_STRATEGIES[type];
                  if (!strategies) return null;
                  const TYPE_LABELS_MAP: Record<string, string> = {
                    number: "수와 연산",
                    change_relation: "변화와 관계",
                    shape_measure: "도형과 측정",
                    data_possibility: "자료와 가능성",
                    algebra: "변화와 관계",
                    function: "변화와 관계",
                    geometry: "도형과 측정",
                    statistics: "자료와 가능성",
                  };
                  return (
                    <div
                      key={type}
                      className="bg-[var(--learn-soft)] rounded-sm p-2.5"
                    >
                      <span className="text-[10px] font-medium text-[var(--learn-accent)]">
                        {TYPE_LABELS_MAP[type] || type}
                      </span>
                      <ul className="mt-1.5 space-y-1">
                        {strategies.map((s, i) => (
                          <li
                            key={i}
                            className="text-xs text-[var(--learn-muted)] flex items-start gap-1.5"
                          >
                            <span
                              className="w-1 h-1 rounded-full mt-1.5 shrink-0"
                              style={{ backgroundColor: color }}
                            />
                            {s}
                          </li>
                        ))}
                      </ul>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </>
      )}

      {/* 서술형 조언 */}
      {topic.essayCount > 0 && (
        <p className="text-xs text-[var(--learn-warning)] bg-[var(--learn-warning-bg)] rounded-sm px-3 py-2">
          서술형 {topic.essayCount}문항 포함 — 풀이 과정을 논리적으로 작성하는
          연습이 필요합니다.
        </p>
      )}
    </div>
  );
}
