"use client";

import Icon from "@/components/unified/WorkspaceIcon";
import st from "./StudyStrategy.module.css";
import { useState, useMemo } from "react";
import type { TopicSummary } from "@/lib/exam-analysis/study-strategy";
import { findCommonMistakes } from "@/lib/exam-analysis/data/curriculum-strategies";
import { ERROR_TYPE_LABELS } from "./constants";

interface CommonMistakesSectionProps {
  topicSummaries: TopicSummary[];
  isSectionExpanded: boolean;
  onToggleSection: () => void;
}

// 단원별 흔한 실수 유형 생성 (제네릭 폴백)
interface MistakeItem {
  type: string;
  description: string;
  prevention: string;
}

function generateGenericMistakes(topic: TopicSummary): MistakeItem[] {
  const mistakes: MistakeItem[] = [];

  if (
    topic.types.some((t) => ["calculation", "algebra", "equation"].includes(t))
  ) {
    mistakes.push({
      type: "calculation_error",
      description: "부호 처리 오류, 약분/통분 실수",
      prevention: "계산 중간 과정을 모두 적고 검산하기",
    });
  }

  if (
    topic.types.some((t) => ["geometry", "trigonometry", "vector"].includes(t))
  ) {
    mistakes.push({
      type: "concept_error",
      description: "도형 성질 혼동, 조건 누락",
      prevention: "조건을 그림에 표시하고, 성질을 하나씩 체크하기",
    });
  }

  if (topic.types.some((t) => ["application", "problem_solving"].includes(t))) {
    mistakes.push({
      type: "misread",
      description: "문제 조건 오독, 구하는 것 착각",
      prevention: "문제를 2번 읽고 핵심 조건에 밑줄 치기",
    });
  }

  if (
    topic.difficulties.some((d) =>
      ["reasoning", "creative", "4", "5"].includes(d),
    )
  ) {
    mistakes.push({
      type: "process_error",
      description: "풀이 방향 오선택, 논리적 비약",
      prevention: "풀이 전 전략을 먼저 메모하고 시작하기",
    });
  }

  if (mistakes.length === 0) {
    mistakes.push({
      type: "careless_mistake",
      description: "단순 계산 실수, 답 옮겨 적기 오류",
      prevention: "검토 시간에 답안지를 꼼꼼히 확인하기",
    });
  }

  return mistakes;
}

interface TopicMistakeData {
  topic: string;
  shortTopic: string;
  // 교육과정 기반 매칭 데이터
  specificMistakes: string[] | null;
  specificPrevention: string[] | null;
  // 제네릭 폴백
  genericMistakes: MistakeItem[];
  /** 이 시험에서 이 단원에 해당하는 문항 번호 — 일반론을 실제 시험지에 붙여 준다 */
  questionNumbers: number[];
  essayNumbers: number[];
}

export function CommonMistakesSection({
  topicSummaries,
  isSectionExpanded,
  onToggleSection,
}: CommonMistakesSectionProps) {
  const [expandedTopics, setExpandedTopics] = useState<Set<string>>(new Set());

  // 단원별 실수 목록 (교육과정 기반 + 폴백)
  const topicMistakes = useMemo<TopicMistakeData[]>(
    () =>
      topicSummaries.map((t) => {
        const specific = findCommonMistakes(t.topic);
        return {
          topic: t.topic,
          shortTopic: t.shortTopic || t.topic,
          specificMistakes: specific?.mistakes ?? null,
          specificPrevention: specific?.prevention ?? null,
          genericMistakes: generateGenericMistakes(t),
          questionNumbers: [...t.questionNumbers].sort((a, b) => a - b),
          essayNumbers: [...t.essayNumbers].sort((a, b) => a - b),
        };
      }),
    [topicSummaries],
  );

  const totalMistakes = useMemo(
    () =>
      topicMistakes.reduce(
        (s, t) =>
          s +
          (t.specificMistakes
            ? t.specificMistakes.length
            : t.genericMistakes.length),
        0,
      ),
    [topicMistakes],
  );

  const toggleTopic = (name: string) => {
    setExpandedTopics((prev) => {
      const next = new Set(prev);
      if (next.has(name)) next.delete(name);
      else next.add(name);
      return next;
    });
  };

  if (topicSummaries.length === 0) {
    return (
      <div className="text-xs text-[var(--learn-muted)] text-center py-6">
        실수 유형 데이터가 없습니다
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
        {/* ⚠️ 예전 제목 "자주 하는 실수 유형" 은 틀린 라벨이었다 — 이 제품은 학생 답안지를
            받지 않아 무엇을 자주 틀리는지 알 수 없다. 여기 있는 것은 교육과정에서 알려진
            단원별 주의점이다. 영어 탭은 같은 이유로 이미 제목을 고쳤는데(EnglishStudyStrategyTab
            의 trapTitle) 수학 탭만 남아 있었다. */}
        <div className={st.headText}>
          <span className="text-sm font-semibold text-[var(--learn-ink)]">
            실수하기 쉬운 지점
          </span>
          <span className="text-xs text-[var(--learn-muted)] ml-2">
            단원별로 알려진 주의점
          </span>
        </div>
        <span className={st.chev} data-open={isSectionExpanded || undefined}>
          <Icon name="down" size={14} />
        </span>
      </button>

      {/* 확장 내용 */}
      {isSectionExpanded && (
        <div className={st.body}>
          {/* 요약 */}
          {/* "N개 유형의 실수가 예상됩니다" 는 예측한 적 없는 수치였다 —
              카탈로그에서 단원 이름으로 꺼낸 항목 수일 뿐이다(§12-5). 근거를 그대로 말한다. */}
          <p className="text-xs text-[var(--learn-muted)] mb-3">
            {topicSummaries.length}개 단원에 대해 알려진 주의점 {totalMistakes}
            개입니다. 학생 답안을 받지 않으므로{" "}
            <strong className="font-medium text-[var(--learn-muted)]">
              실제 오답 기록이 아닙니다
            </strong>
            .
          </p>

          {/* 단원별 리스트 */}
          <div className="space-y-2">
            {topicMistakes.map((topic, idx) => {
              const isOpen = expandedTopics.has(topic.topic);
              const hasSpecific = topic.specificMistakes !== null;
              const mistakeCount = hasSpecific
                ? topic.specificMistakes!.length
                : topic.genericMistakes.length;

              return (
                <div
                  key={idx}
                  className="rounded-sm border border-[var(--learn-track)] overflow-hidden"
                >
                  {/* 단원 행 */}
                  <button
                    type="button"
                    onClick={() => toggleTopic(topic.topic)}
                    className="w-full px-3 py-2.5 flex items-center gap-2.5 bg-[var(--learn-bg)] hover:bg-[var(--learn-soft-hover)] transition-colors"
                  >
                    <span className="w-2 h-2 rounded-full bg-[var(--learn-danger)] shrink-0" />
                    <span className="text-xs font-medium text-[var(--learn-ink)] flex-1 text-left truncate">
                      {topic.shortTopic}
                    </span>
                    {hasSpecific && (
                      <span className="px-1.5 py-0.5 rounded-sm text-[10px] font-medium bg-[var(--learn-soft)] text-[var(--learn-accent)] border border-[var(--learn-track)] shrink-0">
                        교육과정 기반
                      </span>
                    )}
                    <span className="px-1.5 py-0.5 rounded-sm text-[10px] font-medium bg-[var(--learn-danger-bg)] text-[var(--learn-danger)] border border-[var(--learn-track)] shrink-0">
                      주의점 {mistakeCount}개
                    </span>
                    <span className={st.chev} data-open={isOpen || undefined}>
                      <Icon name="down" size={14} />
                    </span>
                  </button>

                  {/* 실수 상세 (확장) */}
                  {isOpen && (
                    <div className="border-t border-[var(--learn-track)] bg-[var(--learn-surface)] px-3 py-2.5">
                      {/* 일반론을 이 시험지에 묶어 준다 — 아래 주의점이 어느 문항 얘기인지
                          알 수 있어야 실제로 쓸 수 있다. 문항 번호는 사실이라 추정이 아니다. */}
                      {(topic.questionNumbers.length > 0 ||
                        topic.essayNumbers.length > 0) && (
                        <p className="text-[11px] text-[var(--learn-muted)] mb-2.5 pb-2 border-b border-[var(--learn-track)]">
                          <span className="font-medium text-[var(--learn-muted)]">
                            이 시험 해당 문항
                          </span>
                          {topic.questionNumbers.length > 0 && (
                            <span className="ml-1.5">
                              {topic.questionNumbers.join("·")}번
                            </span>
                          )}
                          {topic.essayNumbers.length > 0 && (
                            <span className="ml-1.5 text-[var(--learn-warning)]">
                              서술형 {topic.essayNumbers.join("·")}번
                            </span>
                          )}
                        </p>
                      )}
                      {hasSpecific ? (
                        /* 교육과정 기반 2컬럼 레이아웃 */
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          {/* 왼쪽: 흔한 실수 */}
                          <div className="rounded-sm overflow-hidden border-l-2 border-[var(--learn-danger)] bg-[var(--learn-danger-bg)]">
                            <div className="px-3 py-2 bg-[var(--learn-danger-bg)]">
                              <span className="text-xs font-semibold text-[var(--learn-danger)]">
                                흔한 실수
                              </span>
                            </div>
                            <div className="px-3 py-2 space-y-2">
                              {topic.specificMistakes!.map((mistake, mIdx) => (
                                <div
                                  key={mIdx}
                                  className="flex items-start gap-2"
                                >
                                  <p className="text-xs text-[var(--learn-ink)] leading-relaxed">
                                    {mistake}
                                  </p>
                                </div>
                              ))}
                            </div>
                          </div>

                          {/* 오른쪽: 예방법 */}
                          <div className="rounded-sm overflow-hidden border-l-2 border-[var(--learn-done)] bg-[var(--learn-done-bg)]">
                            <div className="px-3 py-2 bg-[var(--learn-done-bg)]">
                              <span className="text-xs font-semibold text-[var(--learn-done)]">
                                예방법
                              </span>
                            </div>
                            <div className="px-3 py-2 space-y-2">
                              {topic.specificPrevention!.map((prev, pIdx) => (
                                <div
                                  key={pIdx}
                                  className="flex items-start gap-2"
                                >
                                  <p className="text-xs text-[var(--learn-ink)] leading-relaxed">
                                    {prev}
                                  </p>
                                </div>
                              ))}
                            </div>
                          </div>
                        </div>
                      ) : (
                        /* 제네릭 폴백 (기존 스타일) */
                        <div className="space-y-2.5">
                          {topic.genericMistakes.map((mistake, mIdx) => (
                            <div
                              key={mIdx}
                              className="rounded-sm bg-[var(--learn-bg)] p-3"
                            >
                              <div className="flex items-start gap-2 mb-2">
                                <div className="flex-1 min-w-0">
                                  <span className="text-[10px] font-medium text-[var(--learn-danger)] bg-[var(--learn-danger-bg)] px-1.5 py-0.5 rounded-sm">
                                    {ERROR_TYPE_LABELS[mistake.type] ||
                                      mistake.type}
                                  </span>
                                  <p className="text-xs text-[var(--learn-ink)] mt-1">
                                    {mistake.description}
                                  </p>
                                </div>
                              </div>
                              <div className="flex items-start gap-2 pl-5.5">
                                <p className="text-[11px] text-[var(--learn-muted)]">
                                  {mistake.prevention}
                                </p>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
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
