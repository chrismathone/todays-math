"use client";

/**
 * 두 제품의 홈 «오늘 수업» — 같은 구역이 같은 차례로 선다(원장님 2026-12-26 «영수 통일된 화면으로»).
 * 확인할 것(있을 때만) → 한 주 · 반 · 학생 → 시험지 만들기 · 자료 가져오기 → 이어하기.
 *
 * 과목 어댑터는 둘이다: 수학 `WorkroomHome` · 영어 `EnglishToday`. 어댑터는 자료와 행동만 넘기고 짜임은 여기 한 곳이 정한다.
 */
import { useState, type ReactNode } from "react";

import Icon from "@/components/unified/WorkspaceIcon";
import WorkProgress from "@/components/unified/WorkProgress";
import WorkspacePageHeader from "@/components/unified/WorkspacePageHeader";
import w from "@/components/unified/Workroom.module.css";

import { HomeChecks, HomePanel, type HomeCheck } from "./HomeParts";
import TodayBoard, { type TodayBoardProps } from "./TodayBoard";
import h from "./Home.module.css";

export default function TodayScreen({
  description,
  onNew,
  checks,
  checksError,
  board,
  make,
  source,
  resume,
}: {
  description: string;
  /** «새 시험지 만들기» — 만들 수 없는 계정이면 없다 */
  onNew?: () => void;
  checks: HomeCheck[];
  checksError?: ReactNode;
  /** 반을 볼 수 없는 계정이면 없다 */
  board?: TodayBoardProps;
  make?: ReactNode;
  source?: ReactNode;
  resume?: ReactNode;
}) {
  const start = !!(make || source);
  return (
    <main className={h.home}>
      <WorkspacePageHeader title="오늘 수업" description={description}>
        {onNew && (
          <button type="button" className={w.primaryButton} onClick={onNew}>
            <Icon name="plus" size={18} />새 시험지 만들기
          </button>
        )}
      </WorkspacePageHeader>
      {!board && !start && !resume && (
        <p className={h.none}>
          이용 가능한 작업 메뉴가 없습니다. 관리자에게 메뉴 이용 권한을 요청해
          주세요.
        </p>
      )}
      <div className={h.column}>
        <HomeChecks items={checks} error={checksError} />
        {board && <TodayBoard {...board} />}
        {(start || resume) && (
          <div
            className={h.columns}
            data-single={!start || !resume || undefined}
          >
            {start && (
              <div className={h.column}>
                {make}
                {source}
              </div>
            )}
            {resume}
          </div>
        )}
      </div>
    </main>
  );
}

const GRADE_GROUPS = [
  { prefix: "초", label: "초등" },
  { prefix: "중", label: "중등" },
];

/** «시험지 만들기» — 학년을 고르면 그 학년으로 시험지 만들기가 열린다. */
export function GradeStart({
  grades,
  loading = false,
  error,
  total,
  onPick,
}: {
  grades: readonly string[];
  loading?: boolean;
  error?: string;
  /** 은행의 문항 수 — 셀 수 있을 때만 */
  total?: number;
  onPick: (grade: string) => void;
}) {
  const known = GRADE_GROUPS.map((group) => ({
    ...group,
    grades: grades
      .filter((grade) => grade.startsWith(group.prefix))
      .sort((a, b) => a.localeCompare(b, "ko")),
  }));
  const high = grades.filter(
    (grade) => !GRADE_GROUPS.some((group) => grade.startsWith(group.prefix)),
  );
  return (
    <HomePanel
      title="시험지 만들기"
      titleId="quick-bank-title"
      action={
        !!total && (
          <span className={h.total}>
            <b>{total.toLocaleString()}</b>문항
          </span>
        )
      }
    >
      {loading ? (
        <WorkProgress label="학년을 불러오는 중입니다…" showElapsed={false} />
      ) : !grades.length ? (
        !error && <p className={h.none}>고를 수 있는 학년이 없습니다.</p>
      ) : (
        <div className={h.grades}>
          {[...known, { prefix: "고", label: "고등", grades: high }]
            .filter((group) => group.grades.length)
            .map((group) => (
              <div className={h.gradeRow} key={group.prefix}>
                <strong>{group.label}</strong>
                <div>
                  {group.grades.map((grade) => (
                    <button
                      key={grade}
                      type="button"
                      aria-label={`${grade} 문제 찾기`}
                      onClick={() => onPick(grade)}
                    >
                      {/^[초중고]\d$/.test(grade) ? `${grade[1]}학년` : grade}
                    </button>
                  ))}
                </div>
              </div>
            ))}
        </div>
      )}
      {error && (
        <p className={h.notice} role="status">
          {error}
        </p>
      )}
    </HomePanel>
  );
}

/** 내 PDF · 이미지에서 문제를 잘라 온다 — 끌어 놓아도 되고 골라도 된다. */
export function SourceDrop({
  onImport,
  onFiles,
}: {
  onImport: () => void;
  onFiles: (files: File[]) => void;
}) {
  const [over, setOver] = useState(false);
  return (
    <section
      className={h.drop}
      data-over={over || undefined}
      aria-labelledby="source-import-title"
      onDragOver={(event) => {
        event.preventDefault();
        setOver(true);
      }}
      onDragLeave={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node))
          setOver(false);
      }}
      onDrop={(event) => {
        event.preventDefault();
        setOver(false);
        const files = Array.from(event.dataTransfer.files);
        if (files.length) onFiles(files);
      }}
    >
      <div>
        <h2 id="source-import-title">내 자료에서 문제 추출</h2>
        <p>PDF나 이미지를 이 칸에 끌어 놓아도 됩니다.</p>
      </div>
      <button type="button" className={w.outlineButton} onClick={onImport}>
        <Icon name="upload" size={18} />
        자료 가져오기
      </button>
    </section>
  );
}
