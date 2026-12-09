"use client";

import Icon from "@/components/unified/WorkspaceIcon";
import st from "./StudyStrategy.module.css";
import { useState, useMemo } from "react";
import type { AnalyzedQuestion } from "@/lib/exam-analysis/types";
import { findKillerPatterns } from "@/lib/exam-analysis/data/curriculum-strategies";
import { isHighDifficulty } from "@/lib/exam-analysis/shared/difficulty";
import { collectQuestionEvidence } from "@/lib/exam-analysis/shared/question-evidence";
import { QuestionEvidenceList } from "./QuestionEvidenceList";

interface KillerPatternsSectionProps {
  questions: AnalyzedQuestion[];
  isSectionExpanded: boolean;
  onToggleSection: () => void;
}

export function KillerPatternsSection({
  questions,
  isSectionExpanded,
  onToggleSection,
}: KillerPatternsSectionProps) {
  const [expandedUnits, setExpandedUnits] = useState<Set<string>>(new Set());

  // 킬러 패턴 탐색
  const killerPatterns = useMemo(
    () => findKillerPatterns(questions),
    [questions],
  );

  // 최상위/심화 문항 — 배지 개수와 아래 목록이 **같은 술어**를 써야 어긋나지 않는다(§12-13).
  const highDiffQuestions = useMemo(
    () => questions.filter((q) => isHighDifficulty(q.difficulty)),
    [questions],
  );
  const highDiffCount = highDiffQuestions.length;

  // 이 시험의 킬러 문항 근거. 아래 패턴 카드는 전부 정적 카탈로그(KILLER_QUESTION_TYPES)라
  // 단원 이름만 맞으면 어느 시험에서나 같은 함정 설명이 나온다 — 정작 "이 시험의 어느 문항이
  // 왜 어려웠나" 는 빠져 있었다. AI 가 시험지를 보고 쓴 소견을 카탈로그 위에 놓는다.
  const highEvidence = useMemo(
    () => collectQuestionEvidence(highDiffQuestions),
    [highDiffQuestions],
  );
  const evidenceMissing = highDiffCount - highEvidence.length;

  const toggleUnit = (name: string) => {
    setExpandedUnits((prev) => {
      const next = new Set(prev);
      if (next.has(name)) next.delete(name);
      else next.add(name);
      return next;
    });
  };

  // 예전엔 카탈로그 매칭이 실패하면(단원 이름이 KILLER_QUESTION_TYPES 키워드와 안 맞으면)
  // **이 시험에 고난도 문항이 있어도** 섹션이 통째로 사라졌다. 우리 손에 있는 근거를
  // 카탈로그 커버리지 때문에 숨기지 않는다 — 둘 중 하나라도 있으면 렌더한다.
  if (killerPatterns.length === 0 && highEvidence.length === 0) return null;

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
            킬러 문항 유형 경고
          </span>
          <span className="text-xs text-[var(--learn-muted)] ml-2">
            고난도 함정 문제 유형과 대응 전략
          </span>
        </div>
        {highDiffCount > 0 && (
          <span className="px-2 py-0.5 rounded-sm text-[10px] font-bold bg-[var(--learn-danger-bg)] text-[var(--learn-danger)] shrink-0">
            고난도 {highDiffCount}문항
          </span>
        )}
        <span className={st.chev} data-open={isSectionExpanded || undefined}>
          <Icon name="down" size={14} />
        </span>
      </button>

      {/* 확장 내용 */}
      {isSectionExpanded && (
        <div className={st.body}>
          {highEvidence.length > 0 && (
            <div className="mt-3 rounded-sm border border-[var(--learn-track)] overflow-hidden">
              <div className="flex items-center gap-1.5 px-3 py-2 bg-[var(--learn-danger-bg)]">
                <span className="px-1.5 py-0.5 rounded-sm text-[10px] font-bold text-white bg-[var(--learn-danger)]">
                  이 시험
                </span>
                <span className="text-xs font-medium text-[var(--learn-ink)]">
                  고난도 문항 {highEvidence.length}개
                </span>
              </div>
              <div className="bg-[var(--learn-surface)] px-3 py-2">
                <QuestionEvidenceList items={highEvidence} keyPrefix="kp" />
              </div>
              {/* 배지(고난도 N문항)와 목록 개수가 다를 수 있다 — 그 차이를 화면이 밝힌다.
                  세는 쪽이 알려 주지 않으면 사용자는 목록이 잘린 줄 안다. */}
              {evidenceMissing > 0 && (
                <p className="px-3 py-1.5 text-[10px] text-[var(--learn-muted)] bg-[var(--learn-danger-bg)]">
                  고난도 {highDiffCount}문항 중 소견이 기록된{" "}
                  {highEvidence.length}개입니다
                </p>
              )}
            </div>
          )}

          <div className="space-y-2 pt-3">
            {killerPatterns.map((kp) => {
              const isOpen = expandedUnits.has(kp.unitName);
              const trapCount = kp.patterns.length;
              const creativeCount = kp.patterns.filter(
                (p) =>
                  p.difficultyLevel === "creative" || p.difficultyLevel === "5",
              ).length;

              return (
                <div
                  key={kp.unitName}
                  className="rounded-sm border border-[var(--learn-track)] overflow-hidden"
                >
                  {/* 단원 행 */}
                  <button
                    type="button"
                    onClick={() => toggleUnit(kp.unitName)}
                    className="w-full px-3 py-2.5 flex items-center gap-2.5 bg-[var(--learn-bg)] hover:bg-[var(--learn-soft-hover)] transition-colors"
                  >
                    <span className="w-2.5 h-2.5 rounded-full shrink-0 bg-[var(--learn-danger)]" />
                    <span className="text-sm font-medium text-[var(--learn-ink)] text-left flex-1 min-w-0 truncate">
                      {kp.unitName}
                    </span>

                    {/* 배지 */}
                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className="px-1.5 py-0.5 rounded-sm text-[10px] font-medium bg-[var(--learn-warning-bg)] text-[var(--learn-warning)]">
                        함정 {trapCount}개
                      </span>
                      {creativeCount > 0 && (
                        <span className="px-1.5 py-0.5 rounded-sm text-[10px] font-medium bg-[var(--learn-danger-bg)] text-[var(--learn-danger)]">
                          최상 {creativeCount}
                        </span>
                      )}
                    </div>

                    <span className={st.chev} data-open={isOpen || undefined}>
                      <Icon name="down" size={14} />
                    </span>
                  </button>

                  {/* 확장: 패턴 카드 */}
                  {isOpen && (
                    <div className="border-t border-[var(--learn-track)] bg-[var(--learn-surface)] px-4 py-3 space-y-3">
                      {kp.patterns.map((pattern, idx) => (
                        <div
                          key={idx}
                          className="rounded-sm border p-3"
                          style={{
                            borderColor:
                              pattern.difficultyLevel === "creative" ||
                              pattern.difficultyLevel === "5"
                                ? "var(--learn-track)"
                                : "var(--learn-warning)",
                            backgroundColor:
                              pattern.difficultyLevel === "creative" ||
                              pattern.difficultyLevel === "5"
                                ? "var(--learn-danger-bg)"
                                : "var(--learn-warning-bg)",
                          }}
                        >
                          {/* 패턴 이름 + 난이도 */}
                          <div className="flex items-center gap-2 mb-2">
                            <span className="text-sm font-semibold text-[var(--learn-ink)]">
                              {pattern.name}
                            </span>
                            <span
                              className="px-1.5 py-0.5 rounded-sm text-[10px] font-bold text-white"
                              style={{
                                backgroundColor:
                                  pattern.difficultyLevel === "creative" ||
                                  pattern.difficultyLevel === "5"
                                    ? "var(--learn-danger)"
                                    : "var(--learn-warning)",
                              }}
                            >
                              {pattern.difficultyLevel === "creative" ||
                              pattern.difficultyLevel === "5"
                                ? "5"
                                : "4"}
                            </span>
                          </div>

                          {/* 함정 설명 */}
                          <p className="text-xs text-[var(--learn-muted)] leading-relaxed mb-2.5">
                            {pattern.trapDescription}
                          </p>

                          {/* 솔루션 키 */}
                          <div>
                            <span className="text-[10px] font-semibold text-[var(--learn-muted)] uppercase tracking-wide">
                              대응 전략
                            </span>
                            <ul className="mt-1 space-y-1">
                              {pattern.solutionKeys.map((key, ki) => (
                                <li
                                  key={ki}
                                  className="text-xs text-[var(--learn-ink)] flex items-start gap-1.5"
                                >
                                  <span className="w-1 h-1 rounded-full bg-[var(--learn-danger)] mt-1.5 shrink-0" />
                                  {key}
                                </li>
                              ))}
                            </ul>
                          </div>
                        </div>
                      ))}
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
