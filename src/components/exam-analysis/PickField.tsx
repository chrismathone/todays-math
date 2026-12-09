"use client";

import type { ReactNode, RefObject } from "react";

import p from "./PickField.module.css";

/**
 * 기출분석의 긴 목록 고르기 — 화면에는 지금 고른 것 한 줄과 단추 하나(이 칸), 목록은 공용 고르기 창(`PickerDialog`)에서
 * 고른다(D-159 · CLAUDE.md 11). 꼴은 같은 화면 «학교 경향»의 지점 칸(`trends/BranchPicker`)과 같다.
 * 쓰는 곳: 목록의 [만든 사람] 거르기 · 올리기 양식의 출제범위 · 문항 단원 교정의 창 안 줄.
 */
export function PickField({
  label,
  value,
  opener,
  onOpen,
  disabled = false,
  block = false,
  showLabel = true,
}: {
  label: string;
  /** 지금 고른 것 — 한 줄(넘치면 «…», 전체는 title) */
  value: string;
  opener: RefObject<HTMLButtonElement | null>;
  onOpen: () => void;
  disabled?: boolean;
  /** 양식 안 — 칸 폭을 다 쓴다 */
  block?: boolean;
  /** 양식처럼 칸 위에 이름이 따로 있으면 칸 안 이름은 그리지 않는다(읽는 이름에는 남는다) */
  showLabel?: boolean;
}) {
  return (
    <button
      ref={opener}
      type="button"
      className={p.button}
      data-block={block || undefined}
      aria-haspopup="dialog"
      aria-label={`${label} 고르기: ${value}`}
      title={value}
      disabled={disabled}
      onClick={onOpen}
    >
      {showLabel && <span className={p.label}>{label}</span>}
      <span className={p.value}>{value}</span>
      <span className={p.action}>고르기</span>
    </button>
  );
}

/** 창 안의 줄 — 고른 것은 눌린 꼴(aria-pressed) */
export function PickOption({
  pressed,
  onPick,
  children,
}: {
  pressed: boolean;
  onPick: () => void;
  children: ReactNode;
}) {
  return (
    <li>
      <button
        type="button"
        className={p.option}
        aria-pressed={pressed}
        onClick={onPick}
      >
        {children}
      </button>
    </li>
  );
}

/** 창 안의 목록 틀 — 줄만 있으면 `children` 이 `PickOption` 들, 묶음이 있으면 `PickGroup` 들 */
export function PickList({
  label,
  children,
}: {
  label?: string;
  children: ReactNode;
}) {
  return (
    <ul className={p.list} aria-label={label}>
      {children}
    </ul>
  );
}

/** 묶음(대단원 등) — 이름 한 줄 + 그 아래 줄들 */
export function PickGroup({
  name,
  children,
}: {
  name: string;
  children: ReactNode;
}) {
  return (
    <li className={p.group}>
      <p className={p.groupName}>{name}</p>
      <ul className={p.groupList}>{children}</ul>
    </li>
  );
}
