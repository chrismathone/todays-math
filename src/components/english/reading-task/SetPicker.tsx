"use client";

/**
 * 과제에 담을 세트 고르기 — 공용 고르기 창. «대상 고르기»(`TargetPicker`)와 같은 두 칸: 왼쪽 시험, 오른쪽 그 시험의 세트.
 * 고른 차례가 푸는 차례다. [적용]을 눌러야 걸리고 [취소] · Esc 는 버린다.
 */
import { useState, type RefObject } from "react";

import { PickerDialog } from "@/components/picker-dialog/PickerDialog";
import { ENGLISH_READING_SETS_MAX } from "@/contracts/englishReading.contract";

import { Icon } from "../listening/practice-teacher/parts";
import s from "../listening/practice-teacher/practiceTeacher.module.css";
import type { ReadingSetOption } from "./source";
import type { Reading } from "./useReading";

export function SetPicker({
  sets,
  initial,
  returnFocus,
  onApply,
  onCancel,
}: {
  sets: Reading<ReadingSetOption[]>;
  /** 이미 고른 세트의 번호 — 차례대로 */
  initial: readonly string[];
  returnFocus: RefObject<HTMLButtonElement | null>;
  onApply: (setIds: string[]) => void;
  onCancel: () => void;
}) {
  const [picked, setPicked] = useState<string[]>([...initial]);
  const [query, setQuery] = useState("");
  const all = sets.value ?? [];
  const [open, setOpen] = useState<string | null>(null);

  const find = query.trim().toLowerCase();
  const shown = all.filter((set) =>
    `${set.exam} ${set.title}`.toLowerCase().includes(find),
  );
  const exams = [...new Map(shown.map((set) => [set.examId, set.exam]))];
  // 고르지 않았으면 이미 고른 세트의 시험, 그것도 없으면 맨 위 시험을 편다
  const wanted = open ?? all.find((set) => set.id === picked[0])?.examId;
  const current = exams.find(([id]) => id === wanted) ?? exams[0] ?? null;
  const full = picked.length >= ENGLISH_READING_SETS_MAX;

  const toggle = (id: string) =>
    setPicked((now) =>
      now.includes(id) ? now.filter((x) => x !== id) : [...now, id],
    );

  return (
    <PickerDialog
      title="세트 고르기"
      cancelLabel="취소"
      doneLabel="적용"
      onClose={() => onApply(picked)}
      onCancel={onCancel}
      returnFocus={returnFocus}
      size="fit"
      footer={
        <span className={s.pickerFoot}>
          고른 세트 {picked.length}개 · {ENGLISH_READING_SETS_MAX}개까지 · 고른
          차례대로 풉니다
        </span>
      }
    >
      <div className={`${s.root} ${s.picker}`}>
        <div className={s.pickerList}>
          <label className={s.searchBox}>
            <span className="sr-only">시험 · 세트 찾기</span>
            <input
              className={s.input}
              type="search"
              placeholder="시험 · 세트 찾기"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            <Icon name="search" size={16} />
          </label>
          <p className={s.lbl}>시험 · {exams.length}</p>
          {exams.map(([id, label]) => (
            <button
              key={id}
              type="button"
              className={s.cls}
              aria-pressed={id === current?.[0]}
              onClick={() => setOpen(id)}
            >
              {label}
              <span>
                세트 {shown.filter((set) => set.examId === id).length}개
              </span>
            </button>
          ))}
        </div>
        <div className={s.pickerMain}>
          {sets.error ? (
            <p role="alert" className={s.error}>
              {sets.error}
            </p>
          ) : null}
          {current ? (
            <>
              <div className={s.pickerMainHead}>
                <b>{current[1]}</b>
              </div>
              <ul className={s.students} aria-label={`${current[1]} 세트`}>
                {shown
                  .filter((set) => set.examId === current[0])
                  .map((set) => (
                    <li key={set.id}>
                      <label>
                        <input
                          type="checkbox"
                          checked={picked.includes(set.id)}
                          disabled={full && !picked.includes(set.id)}
                          onChange={() => toggle(set.id)}
                        />
                        <b>{set.title}</b>
                        <span>
                          {set.questions}문항 · {set.status}
                        </span>
                      </label>
                    </li>
                  ))}
              </ul>
            </>
          ) : sets.value ? (
            <p className={s.mut}>
              {find
                ? "찾는 세트가 없습니다."
                : "문제 세트가 없습니다. «문제 제작»에서 먼저 만드세요."}
            </p>
          ) : sets.error ? (
            <button type="button" className={s.btn} onClick={sets.reload}>
              다시 읽기
            </button>
          ) : (
            <p className={s.mut}>세트를 읽는 중입니다.</p>
          )}
        </div>
      </div>
    </PickerDialog>
  );
}
