"use client";

import Icon from "@/components/unified/WorkspaceIcon";
import st from "./StudyStrategy.module.css";
import { FOUR_WEEK_TIMELINE } from "./constants";

interface TimelineSectionProps {
  isSectionExpanded: boolean;
  onToggleSection: () => void;
}

const WEEK_STYLES = [
  {
    color: "var(--learn-accent)",
    bgColor: "bg-[var(--learn-soft)]",
    borderColor: "border-[var(--learn-track)]",
    lineColor: "bg-[var(--learn-soft)]",
  }, // 4주 전
  {
    color: "var(--learn-accent)",
    bgColor: "bg-[var(--learn-soft)]",
    borderColor: "border-[var(--learn-track)]",
    lineColor: "bg-[var(--learn-soft)]",
  }, // 3주 전
  {
    color: "var(--learn-warning)",
    bgColor: "bg-[var(--learn-warning-bg)]",
    borderColor: "border-[var(--learn-track)]",
    lineColor: "bg-[var(--learn-warning-bg)]",
  }, // 2주 전
  {
    color: "var(--learn-danger)",
    bgColor: "bg-[var(--learn-danger-bg)]",
    borderColor: "border-[var(--learn-track)]",
    lineColor: "bg-[var(--learn-danger-bg)]",
  }, // 1주 전
];

export function TimelineSection({
  isSectionExpanded,
  onToggleSection,
}: TimelineSectionProps) {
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
            4주 전 학습 타임라인
          </span>
        </div>
        <span className={st.chev} data-open={isSectionExpanded || undefined}>
          <Icon name="down" size={14} />
        </span>
      </button>

      {/* 확장 내용 */}
      {isSectionExpanded && (
        <div className="px-4 pb-5 border-t pt-4">
          <p className="text-xs text-[var(--learn-muted)] mb-4">
            시험 4주 전부터 체계적으로 준비하는 로드맵입니다.
          </p>

          {/* 수직 타임라인 */}
          <div className="relative">
            {FOUR_WEEK_TIMELINE.map((week, idx) => {
              const style = WEEK_STYLES[idx % WEEK_STYLES.length];
              const isLast = idx === FOUR_WEEK_TIMELINE.length - 1;
              const weekNumber = FOUR_WEEK_TIMELINE.length - idx;

              return (
                <div key={idx} className="relative flex gap-4 pb-6 last:pb-0">
                  {/* 수직 라인 (마지막 노드 제외) */}
                  {!isLast && (
                    <div
                      className={`absolute left-[15px] top-[34px] w-0.5 ${style.lineColor}`}
                      style={{ height: "calc(100% - 24px)" }}
                    />
                  )}

                  {/* 원형 노드 */}
                  <div className="shrink-0 z-10">
                    <div
                      className="w-[30px] h-[30px] rounded-full flex items-center justify-center text-white text-xs font-bold"
                      style={{ backgroundColor: style.color }}
                    >
                      {weekNumber}
                    </div>
                  </div>

                  {/* 내용 */}
                  <div className="flex-1 min-w-0">
                    {/* 주차 라벨 + 제목 */}
                    <div className="flex items-center gap-2 mb-1.5">
                      <span
                        className="px-2 py-0.5 rounded-sm text-[10px] font-bold text-white"
                        style={{ backgroundColor: style.color }}
                      >
                        {week.week}
                      </span>
                      <span className="text-sm font-semibold text-[var(--learn-ink)]">
                        {week.title}
                      </span>
                    </div>

                    {/* 할 일 목록 */}
                    <div
                      className={`rounded-sm p-3 ${style.bgColor} border ${style.borderColor}`}
                    >
                      <ul className="space-y-1.5">
                        {week.tasks.map((task, tIdx) => (
                          <li
                            key={tIdx}
                            className="flex items-start gap-2 text-xs text-[var(--learn-ink)]"
                          >
                            <span
                              className="w-1.5 h-1.5 rounded-full shrink-0 mt-1.5"
                              style={{ backgroundColor: style.color }}
                            />
                            {task}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
