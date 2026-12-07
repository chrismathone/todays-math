"use client";

import Icon from "@/components/unified/WorkspaceIcon";
import st from "./StudyStrategy.module.css";
import { useState, useMemo } from "react";
import type { AnalyzedQuestion } from "@/lib/exam-analysis/types";
import { sumPoints } from "@/lib/exam-analysis/points";
import {
  DIFFICULTY_LABELS,
  DIFFICULTY_COLORS,
  ESSAY_CHECKLIST,
  ESSAY_DEDUCTION_CASES,
  difficultyInk,
} from "./constants";
import { ESSAY_ADVANCED_GUIDES } from "@/lib/exam-analysis/data/curriculum-strategies";
import { renderInlineMath } from "@/lib/exam-analysis/rendering";
import { displayAiComment } from "../analysisView";

/**
 * 배점별 서술 분량 가이드.
 *
 * 예전엔 이 목록이 JSX 안에 인라인으로 박혀 있어 **문항과 따로 놀았다** —
 * 이 시험의 9점짜리 서술형을 보면서도 "7점 이상은 이렇게 쓰세요"를
 * 사용자가 직접 매칭해야 했다. 상수로 빼서 문항 카드에 조인한다.
 */
const ESSAY_LENGTH_TIERS = [
  {
    max: 4,
    points: "3~4점",
    guide: "핵심 풀이 2~3줄 + 답",
    detail: "간결하게 핵심만 서술. 공식 적용 1줄 + 계산 1~2줄 + 최종 답",
    barWidth: "40%",
    color: "bg-[var(--learn-done)]",
  },
  {
    max: 6,
    points: "5~6점",
    guide: "조건 정리 1줄 + 풀이 3~4줄 + 답",
    detail: "주어진 조건을 먼저 정리하고, 풀이 과정을 단계별로 전개",
    barWidth: "65%",
    color: "bg-[var(--learn-warning)]",
  },
  {
    max: Number.POSITIVE_INFINITY,
    points: "7점 이상",
    guide: "조건 정리 + 풀이 전략 + 상세 풀이 + 검증 + 답",
    detail:
      "완전한 논술형 답안. 조건 정리, 사용할 정리 명시, 상세 풀이, 답 검증까지",
    barWidth: "100%",
    color: "bg-[var(--learn-danger)]",
  },
] as const;

/** 배점을 모르면 null — 모르는 것을 추측해 가이드를 붙이지 않는다. */
function lengthTierFor(points: number | null | undefined) {
  if (typeof points !== "number" || !Number.isFinite(points) || points <= 0)
    return null;
  return ESSAY_LENGTH_TIERS.find((t) => points <= t.max) ?? null;
}

interface EssayPreparationSectionProps {
  essayQuestions: AnalyzedQuestion[];
  isSectionExpanded: boolean;
  onToggleSection: () => void;
}

export function EssayPreparationSection({
  essayQuestions,
  isSectionExpanded,
  onToggleSection,
}: EssayPreparationSectionProps) {
  const [showGuide, setShowGuide] = useState(false);
  const [activeGuideTab, setActiveGuideTab] = useState(
    ESSAY_ADVANCED_GUIDES[0]?.category || "reasoning",
  );

  // 서술형 문항 총 배점
  const totalEssayPoints = useMemo(
    () => sumPoints(essayQuestions.map((q) => q.points)),
    [essayQuestions],
  );

  const activeGuide =
    ESSAY_ADVANCED_GUIDES.find((g) => g.category === activeGuideTab) ||
    ESSAY_ADVANCED_GUIDES[0];

  if (essayQuestions.length === 0) return null;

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
            서술형 대비 전략
          </span>
          <span className="text-xs text-[var(--learn-muted)] ml-2">
            {essayQuestions.length}문항, 총 {totalEssayPoints}점
          </span>
        </div>
        <span className={st.chev} data-open={isSectionExpanded || undefined}>
          <Icon name="down" size={14} />
        </span>
      </button>

      {/* 확장 내용 */}
      {isSectionExpanded && (
        <div className={st.body}>
          {/* 서술형 문항 카드 그리드 (2x2) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {essayQuestions.map((q) => {
              const topic = q.topic
                ? q.topic.split(" > ").pop() || q.topic
                : "미분류";
              const tier = lengthTierFor(q.points);
              return (
                <div
                  key={String(q.question_number)}
                  className="rounded-sm p-3 bg-[var(--learn-bg)]"
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-sm font-bold text-[var(--learn-ink)]">
                      {q.question_number}번
                    </span>
                    <div className="flex items-center gap-1.5">
                      <span
                        className="px-1.5 py-0.5 rounded-sm text-[10px] font-bold"
                        style={{
                          backgroundColor:
                            DIFFICULTY_COLORS[q.difficulty ?? ""] ||
                            "var(--learn-muted)",
                          color: difficultyInk(q.difficulty ?? ""),
                        }}
                      >
                        {DIFFICULTY_LABELS[q.difficulty ?? ""] ||
                          q.difficulty ||
                          "미정"}
                      </span>
                      <span className="text-xs text-[var(--learn-muted)] font-medium">
                        {q.points || 0}점
                      </span>
                    </div>
                  </div>
                  <p className="text-xs text-[var(--learn-muted)] truncate">
                    {topic}
                  </p>
                  {/* 시험지를 보고 이미 뽑아 둔 근거. 예전엔 버리고 번호·난이도·배점만 보였다. */}
                  {/* AI 생성 텍스트는 renderInlineMath 를 거쳐야 한다 — 그냥 출력하면
                      수식이 raw `$...$` 로 노출되고 영문 enum 방어막도 통과하지 않는다. */}
                  {q.ai_comment && (
                    <p className="text-[11px] text-[var(--learn-muted)] leading-relaxed mt-1.5">
                      {renderInlineMath(
                        displayAiComment(q.ai_comment),
                        `essay-c-${q.question_number}`,
                      )}
                    </p>
                  )}
                  {q.difficulty_reason && (
                    <p className="text-[10px] text-[var(--learn-muted)] mt-1">
                      난이도 근거:{" "}
                      {renderInlineMath(
                        q.difficulty_reason,
                        `essay-r-${q.question_number}`,
                      )}
                    </p>
                  )}
                  {tier && (
                    <p className="text-[10px] text-[var(--learn-muted)] mt-1.5 pt-1.5 border-t border-[var(--learn-track)]">
                      <span className="font-semibold text-[var(--learn-muted)]">
                        {tier.points}
                      </span>{" "}
                      · {tier.guide}
                    </p>
                  )}
                </div>
              );
            })}
          </div>

          {/* 서술형 감점 방지 체크리스트 */}
          <div>
            <div className="flex items-center gap-2 mb-3">
              <h4 className="text-sm font-semibold text-[var(--learn-ink)]">
                서술형 감점 방지 체크리스트
              </h4>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {ESSAY_CHECKLIST.map((cat, idx) => (
                <div key={idx} className="rounded-sm p-3 bg-[var(--learn-bg)]">
                  <h5 className="text-xs font-semibold text-[var(--learn-ink)] mb-2">
                    {cat.category}
                  </h5>
                  {/* 체크 항목 */}
                  <ul className="space-y-1.5 mb-2.5">
                    {cat.checkPoints.map((cp, cpIdx) => (
                      <li
                        key={cpIdx}
                        className="flex items-start gap-2 text-xs text-[var(--learn-muted)]"
                      >
                        <span className="w-3.5 h-3.5 rounded border border-[var(--learn-track)] bg-[var(--learn-surface)] shrink-0 mt-0.5 flex items-center justify-center">
                          <span className="w-1.5 h-1.5 rounded-sm bg-[var(--learn-track)]" />
                        </span>
                        {cp}
                      </li>
                    ))}
                  </ul>
                  {/* 주요 실수 */}
                  <div className="flex flex-wrap gap-1">
                    {cat.commonErrors.map((err, errIdx) => (
                      <span
                        key={errIdx}
                        className="px-1.5 py-0.5 rounded-sm text-[10px] bg-[var(--learn-danger-bg)] text-[var(--learn-danger)] border border-[var(--learn-track)]"
                      >
                        {err}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* 주요 감점 사례 */}
          <div>
            <div className="flex items-center gap-2 mb-2.5">
              <h4 className="text-xs font-semibold text-[var(--learn-ink)]">
                주요 감점 사례
              </h4>
            </div>
            <div className="flex flex-wrap gap-2">
              {ESSAY_DEDUCTION_CASES.map((dc, idx) => (
                <div
                  key={idx}
                  className="inline-flex items-center gap-2 px-3 py-2 rounded-sm bg-[var(--learn-warning-bg)]"
                >
                  <span className="text-xs font-semibold text-[var(--learn-warning)]">
                    {dc.type}
                  </span>
                  <span className="text-[10px] text-[var(--learn-warning)]">
                    {dc.example}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* 서술형 답안 작성 공식 */}
          <div>
            <div className="flex items-center gap-2 mb-3">
              <h4 className="text-sm font-semibold text-[var(--learn-ink)]">
                서술형 답안 작성 공식
              </h4>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {[
                {
                  step: "1단계",
                  title: "주어진 조건 정리",
                  description: "문제에서 알려준 것 / 구해야 할 것",
                  color: "bg-[var(--learn-soft)]",
                  textColor: "text-[var(--learn-accent)]",
                  borderColor: "border-[var(--learn-track)]",
                },
                {
                  step: "2단계",
                  title: "풀이 전략 선택",
                  description: "어떤 공식이나 정리를 사용할지",
                  color: "bg-[var(--learn-soft)]",
                  textColor: "text-[var(--learn-accent)]",
                  borderColor: "border-[var(--learn-track)]",
                },
                {
                  step: "3단계",
                  title: "풀이 과정 전개",
                  description: "계산 중간 과정을 모두 기재",
                  color: "bg-[var(--learn-warning-bg)]",
                  textColor: "text-[var(--learn-warning)]",
                  borderColor: "border-[var(--learn-track)]",
                },
                {
                  step: "4단계",
                  title: "최종 답 표기",
                  description: "단위 포함, 박스 또는 밑줄",
                  color: "bg-[var(--learn-done-bg)]",
                  textColor: "text-[var(--learn-done)]",
                  borderColor: "border-[var(--learn-track)]",
                },
              ].map((item, idx) => (
                <div
                  key={idx}
                  className={`rounded-sm p-3 ${item.color} border-l-2 ${item.borderColor}`}
                >
                  <div className="flex items-center gap-2 mb-1">
                    <span
                      className={`text-[10px] font-bold ${item.textColor} px-1.5 py-0.5 rounded-sm bg-white/60`}
                    >
                      {item.step}
                    </span>
                    <span className="text-xs font-semibold text-[var(--learn-ink)]">
                      {item.title}
                    </span>
                  </div>
                  <p className="text-[11px] text-[var(--learn-muted)]">
                    {item.description}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* 배점별 서술 분량 가이드 */}
          <div>
            <div className="flex items-center gap-2 mb-3">
              <h4 className="text-sm font-semibold text-[var(--learn-ink)]">
                배점별 서술 분량 가이드
              </h4>
            </div>
            <div className="space-y-2">
              {ESSAY_LENGTH_TIERS.map((item, idx) => (
                <div key={idx} className="rounded-sm p-3 bg-[var(--learn-bg)]">
                  <div className="flex items-center gap-2 mb-1.5">
                    <span
                      className={`px-2 py-0.5 rounded-sm text-[10px] font-bold text-white ${item.color}`}
                    >
                      {item.points}
                    </span>
                    <span className="text-xs font-medium text-[var(--learn-ink)]">
                      {item.guide}
                    </span>
                  </div>
                  <p className="text-[11px] text-[var(--learn-muted)] mb-2">
                    {item.detail}
                  </p>
                  <div className="bg-[var(--learn-bg)] rounded-full h-1.5 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${item.color}`}
                      style={{ width: item.barWidth }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* 서술형 심화 가이드 (탭형 4카테고리) */}
          <div className="rounded-sm overflow-hidden">
            <button
              type="button"
              onClick={() => setShowGuide(!showGuide)}
              className="w-full px-3 py-2.5 flex items-center gap-2 bg-[var(--learn-bg)] hover:bg-[var(--learn-soft-hover)] transition-colors"
            >
              <span className="text-xs font-medium text-[var(--learn-ink)] flex-1 text-left">
                서술형 심화 가이드 보기
              </span>
              <span className={st.chev} data-open={showGuide || undefined}>
                <Icon name="down" size={14} />
              </span>
            </button>
            {showGuide && (
              <div className="border-t bg-[var(--learn-surface)]">
                {/* 탭 버튼 */}
                <div className="flex border-b overflow-x-auto">
                  {ESSAY_ADVANCED_GUIDES.map((guide) => (
                    <button
                      type="button"
                      key={guide.category}
                      onClick={() => setActiveGuideTab(guide.category)}
                      className={`px-3 py-2.5 text-xs font-medium whitespace-nowrap transition-colors shrink-0 ${
                        activeGuideTab === guide.category
                          ? "text-[var(--learn-accent)] border-b-2 border-[var(--learn-accent)] bg-[var(--learn-soft)]"
                          : "text-[var(--learn-muted)] hover:text-[var(--learn-ink)] hover:bg-[var(--learn-bg)]"
                      }`}
                    >
                      {guide.title}
                    </button>
                  ))}
                </div>

                {/* 탭 내용 */}
                {activeGuide && (
                  <div className="px-4 py-3 space-y-3">
                    {/* 아이템 리스트 */}
                    <div className="space-y-2.5">
                      {activeGuide.templates.map(
                        (
                          item: {
                            situation: string;
                            template: string;
                            example: string;
                          },
                          idx: number,
                        ) => (
                          <div
                            key={idx}
                            className="rounded-sm bg-[var(--learn-bg)] p-3"
                          >
                            <div className="flex items-start gap-2 mb-1.5">
                              <span className="px-1.5 py-0.5 rounded-sm text-[10px] font-medium bg-[var(--learn-track)] text-[var(--learn-ink)] shrink-0">
                                상황
                              </span>
                              <span className="text-xs font-medium text-[var(--learn-ink)]">
                                {item.situation}
                              </span>
                            </div>
                            <div className="pl-0.5 space-y-1.5">
                              <div className="flex items-start gap-2">
                                <span className="px-1.5 py-0.5 rounded-sm text-[10px] font-medium bg-[var(--learn-soft)] text-[var(--learn-accent)] shrink-0">
                                  템플릿
                                </span>
                                <span className="text-xs text-[var(--learn-ink)]">
                                  {item.template}
                                </span>
                              </div>
                              <div className="flex items-start gap-2">
                                <span className="px-1.5 py-0.5 rounded-sm text-[10px] font-medium bg-[var(--learn-done-bg)] text-[var(--learn-done)] shrink-0">
                                  예시
                                </span>
                                <span className="text-xs text-[var(--learn-muted)] whitespace-pre-line">
                                  {item.example}
                                </span>
                              </div>
                            </div>
                          </div>
                        ),
                      )}
                    </div>

                    {/* 채점 팁 */}
                    <div className="rounded-sm bg-[var(--learn-warning-bg)] p-3">
                      <h6 className="text-[11px] font-semibold text-[var(--learn-warning)] mb-1.5">
                        채점 포인트
                      </h6>
                      <ul className="space-y-1">
                        {activeGuide.scoringTips.map((tip, idx) => (
                          <li
                            key={idx}
                            className="flex items-start gap-2 text-[11px] text-[var(--learn-warning)]"
                          >
                            <span className="w-1 h-1 rounded-full bg-[var(--learn-warning)] shrink-0 mt-1.5" />
                            {tip}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
