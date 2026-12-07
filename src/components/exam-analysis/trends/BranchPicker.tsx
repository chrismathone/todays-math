"use client";

import { useRef, useState } from "react";

import type { TrendBranchOption } from "@/contracts/examAnalysisTrends.contract";
import { PickerDialog } from "@/components/picker-dialog/PickerDialog";

import t from "./SchoolTrends.module.css";

/**
 * 최고관리자의 «지점 고르기» — 최고관리자는 지점이 없어 어느 지점의 학교 경향을 볼지 고른다(리드 2026-12-07).
 * 거르기 줄에는 지금 고른 지점 한 줄과 단추 하나만 두고, 목록은 공용 고르기 창에서 고른다(D-159 —
 * 문제은행 «출처» 칸과 같은 꼴). 고르면 바로 걸고 닫는다. 원장 · 강사 화면에는 없다.
 */
export interface BranchPickerProps {
  current: { id: string; name: string } | null;
  /** 분석이 끝난 시험지가 있는 지점 — 가장 최근에 분석이 끝난 지점부터 */
  options: readonly TrendBranchOption[];
  onPick(branchId: string): void;
}

export function BranchPickerField({
  current,
  options,
  onPick,
}: BranchPickerProps) {
  const opener = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const text = current ? current.name || "이름 없는 지점" : "고른 지점 없음";
  return (
    <>
      <button
        ref={opener}
        type="button"
        className={t.branchButton}
        aria-haspopup="dialog"
        aria-label={`지점 고르기: ${text}`}
        title={text}
        onClick={() => setOpen(true)}
      >
        <span className={t.branchLabel}>지점</span>
        <span className={t.branchValue}>{text}</span>
        <span className={t.branchAction}>고르기</span>
      </button>
      {open && (
        <PickerDialog
          title="지점 고르기"
          onClose={() => setOpen(false)}
          returnFocus={opener}
          size="fit"
        >
          {options.length > 0 ? (
            <ul className={t.branchList}>
              {options.map((o) => (
                <li key={o.id}>
                  <button
                    type="button"
                    className={t.branchOption}
                    aria-pressed={o.id === current?.id}
                    onClick={() => {
                      if (o.id !== current?.id) onPick(o.id);
                      setOpen(false);
                    }}
                  >
                    <span>{o.name || "이름 없는 지점"}</span>
                    <span className={t.muted}>시험지 {o.paperCount}장</span>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className={t.hint}>분석된 시험지가 있는 지점이 없습니다.</p>
          )}
        </PickerDialog>
      )}
    </>
  );
}
