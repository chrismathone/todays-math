"use client";

import { useId, type ReactNode } from "react";

import s from "./maker.module.css";

/** 이름표가 왼쪽에 서는 조건 줄 */
export function FieldRow({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <fieldset className={s.fieldRow}>
      <legend>{label}</legend>
      <div>{children}</div>
    </fieldset>
  );
}

/** 붙은 단추꼴 하나 고르기 — 속은 라디오라 화살표 키가 듣는다. */
export function Segmented<T extends string | number>({
  options,
  value,
  disabled,
  onChange,
}: {
  options: readonly { value: T; label: string; name?: string }[];
  value: T;
  disabled?: boolean;
  onChange: (value: T) => void;
}) {
  const name = useId();
  return (
    <div className={s.seg}>
      {options.map((option) => (
        <label key={option.value}>
          <input
            type="radio"
            name={name}
            aria-label={option.name}
            checked={option.value === value}
            disabled={disabled}
            onChange={() => onChange(option.value)}
          />
          <span>{option.label}</span>
        </label>
      ))}
    </div>
  );
}
