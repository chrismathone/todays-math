"use client";

/** 결과가 있을 때 머리에 서는 단추 — 교사 수정 · 버리기 · 시험 고르기 · 초안 저장 */
import WorkProgress from "@/components/unified/WorkProgress";
import type { EnglishExam } from "@/contracts/english.contract";

import type { EnglishMakerState } from "./useEnglishMaker";
import s from "./maker.module.css";

export default function MakerSaveBar({
  maker,
  exams,
  editing,
  onEditing,
  onSelectExam,
  onNewExam,
}: {
  maker: EnglishMakerState;
  exams: readonly EnglishExam[];
  editing: boolean;
  onEditing: (editing: boolean) => void;
  onSelectExam?: (examId: string) => void;
  onNewExam?: () => void;
}) {
  const { exam, busy } = maker;
  return (
    <>
      {maker.showResult ? (
        <button
          type="button"
          className={s.outline}
          aria-pressed={editing}
          disabled={maker.locked}
          onClick={() => onEditing(!editing)}
        >
          {editing ? "수정 마치기" : "교사 수정"}
        </button>
      ) : null}
      <button
        type="button"
        className={s.outline}
        disabled={busy !== null}
        onClick={maker.discard}
      >
        결과 버리기
      </button>
      {exam ? (
        <select
          aria-label="저장할 시험"
          className={s.examSelect}
          value={exam.id}
          // 들어갔는지 모르는 저장이 남아 있으면 그 시험에 묶어 둔다
          disabled={maker.locked || !onSelectExam || exams.length < 2}
          onChange={(event) => onSelectExam?.(event.target.value)}
        >
          {(exams.length ? exams : [exam]).map((item) => (
            <option key={item.id} value={item.id}>
              {item.school} · {item.grade} · {item.title}
            </option>
          ))}
        </select>
      ) : onNewExam ? (
        <button
          type="button"
          className={s.outline}
          disabled={busy !== null}
          onClick={onNewExam}
        >
          새 시험 등록
        </button>
      ) : (
        <span className={s.meta}>저장할 시험이 없습니다</span>
      )}
      <button
        type="button"
        className={s.primary}
        disabled={busy !== null || !exam || !maker.verdict?.ok}
        onClick={() => void maker.save()}
      >
        {busy === "save" ? (
          <WorkProgress variant="inline" label="저장 중…" />
        ) : maker.saveFailure ? (
          "다시 저장"
        ) : (
          "초안 저장"
        )}
      </button>
    </>
  );
}
