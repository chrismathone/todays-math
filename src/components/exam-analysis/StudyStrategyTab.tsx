"use client";

/**
 * «학습 대책» 탭 — mathlab `StudyStrategyTab` 그대로(수학만). 계산은 `@/lib/exam-analysis/study-strategy`,
 * 절 열한 개는 `./study-strategy/*`. 바뀐 것은 틀(오늘수학 면 · 머리 · 접기 · 강조색)뿐이다.
 */
import { useMemo, useState } from "react";

import { buildAbilityBreakdown } from "@/lib/exam-analysis/shared/ability-breakdown";
import {
  ALL_SECTIONS,
  buildGradingAnalysis,
  buildStudyStrategy,
  type SectionId,
} from "@/lib/exam-analysis/study-strategy";
import type { AnalyzedQuestion } from "@/lib/exam-analysis/types";

import { AbilitySection } from "./study-strategy/AbilitySection";
import { CommonMistakesSection } from "./study-strategy/CommonMistakesSection";
import { EssayPreparationSection } from "./study-strategy/EssayPreparationSection";
import { GradeConnectionsSection } from "./study-strategy/GradeConnectionsSection";
import { KillerPatternsSection } from "./study-strategy/KillerPatternsSection";
import { LearningStrategiesSection } from "./study-strategy/LearningStrategiesSection";
import { LevelStrategiesSection } from "./study-strategy/LevelStrategiesSection";
import { PersonalizedStrategySection } from "./study-strategy/PersonalizedStrategySection";
import st from "./study-strategy/StudyStrategy.module.css";
import { TimeAllocationSection } from "./study-strategy/TimeAllocationSection";
import { TimelineSection } from "./study-strategy/TimelineSection";
import { TopicAnalysisSection } from "./study-strategy/TopicAnalysisSection";

export function StudyStrategyTab({
  questions,
}: {
  questions: AnalyzedQuestion[];
}) {
  const [expanded, setExpanded] = useState<Set<SectionId>>(
    () => new Set(ALL_SECTIONS),
  );
  const toggle = (id: SectionId) =>
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  const toggleAll = () =>
    setExpanded(expanded.size === 0 ? new Set(ALL_SECTIONS) : new Set());

  const data = useMemo(() => buildStudyStrategy(questions), [questions]);
  // 능력 축은 단원 축과 직교한다 — 같은 문항을 «무엇을» 대신 «어떤 힘으로» 묶는다
  const ability = useMemo(
    () => buildAbilityBreakdown("MATH", questions),
    [questions],
  );
  const grading = useMemo(() => buildGradingAnalysis(questions), [questions]);

  if (!questions.length)
    return <p className={st.empty}>분석할 문항이 없습니다.</p>;

  const open = (id: SectionId) => ({
    isSectionExpanded: expanded.has(id),
    onToggleSection: () => toggle(id),
  });

  return (
    <section className={st.tab} aria-label="학습 대책">
      <div className={st.toolbar}>
        <button type="button" onClick={toggleAll}>
          {expanded.size === 0 ? "모든 섹션 펼치기" : "모든 섹션 접기"}
        </button>
      </div>
      {grading.hasData && (
        <PersonalizedStrategySection
          wrongAnswerSummaries={grading.wrong}
          errorTypeSummaries={grading.errors}
          totalLostPoints={grading.lostPts}
          totalGradedQuestions={grading.total}
          correctCount={grading.correct}
          wrongCount={grading.wrongCount}
          {...open("personalized")}
        />
      )}
      <TopicAnalysisSection
        chapterGroups={data.chapterGroups}
        totalPoints={data.totalPoints}
        is4Level={data.is4Level}
        {...open("topicAnalysis")}
      />
      <AbilitySection breakdown={ability} {...open("ability")} />
      <LearningStrategiesSection
        topicSummaries={data.topicSummaries}
        is4Level={data.is4Level}
        {...open("learningStrategies")}
      />
      <EssayPreparationSection
        essayQuestions={data.essayQuestions}
        {...open("essay")}
      />
      <TimeAllocationSection
        topicSummaries={data.topicSummaries}
        {...open("timeAllocation")}
      />
      <CommonMistakesSection
        topicSummaries={data.topicSummaries}
        {...open("mistakes")}
      />
      <GradeConnectionsSection questions={questions} {...open("connections")} />
      <KillerPatternsSection questions={questions} {...open("killer")} />
      <LevelStrategiesSection
        topicSummaries={data.topicSummaries}
        questions={questions}
        {...open("levelStrategies")}
      />
      <TimelineSection {...open("timeline")} />
    </section>
  );
}
