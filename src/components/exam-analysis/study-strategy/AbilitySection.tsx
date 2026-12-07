"use client";

import Icon from "@/components/unified/WorkspaceIcon";
import st from "./StudyStrategy.module.css";
import type { AbilityBreakdown } from "@/lib/exam-analysis/shared/ability-breakdown";
import { AbilityBreakdownView } from "./AbilityBreakdownView";

/**
 * 능력 영역별 배점 섹션 — 단원(무엇을 물었나) 옆에 놓이는 다른 축(어떤 힘을 물었나).
 *
 * 내용은 AbilityBreakdownView 가 그린다(영어 탭과 공유). 여기는 아코디언 껍데기만 맡는다.
 */
export function AbilitySection({
  breakdown,
  isSectionExpanded,
  onToggleSection,
}: {
  breakdown: AbilityBreakdown;
  isSectionExpanded: boolean;
  onToggleSection: () => void;
}) {
  // 능력을 하나도 못 읽으면 섹션 자체를 만들지 않는다 — 빈 헤딩은 "분석이 빠졌다"로 읽힌다
  if (breakdown.groups.length === 0) return null;

  return (
    <div className={st.section}>
      <button
        type="button"
        onClick={onToggleSection}
        aria-expanded={isSectionExpanded}
        className={st.head}
      >
        <div className={st.headText}>
          <span className="text-sm font-semibold text-[var(--learn-ink)]">
            능력 영역별 배점
          </span>
          <span className="text-xs text-[var(--learn-muted)] ml-2">
            {breakdown.groups.length}개 영역 · 어떤 힘을 물었는지
          </span>
        </div>
        <span className={st.chev} data-open={isSectionExpanded || undefined}>
          <Icon name="down" size={14} />
        </span>
      </button>

      {isSectionExpanded && (
        <div className={st.body}>
          <AbilityBreakdownView breakdown={breakdown} />
        </div>
      )}
    </div>
  );
}
