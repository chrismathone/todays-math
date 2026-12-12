import type { ReactNode } from "react";
import type { ConceptUnit } from "@/contracts/conceptAdmin.contract";
import {
  recordingPlanned,
  unitStateLabel,
  type LectureStateKey,
} from "./conceptFormat";
import s from "./ConceptView.module.css";

export function Flag({
  tone = "none",
  children,
}: {
  tone?: LectureStateKey | "done";
  children: ReactNode;
}) {
  return <span className={`${s.flag} ${s[tone]}`}>{children}</span>;
}
export function UnitFlag({ unit }: { unit: ConceptUnit }) {
  const state = unitStateLabel(unit.lectures);
  return (
    <Flag tone={state.key}>
      {recordingPlanned(unit) ? "녹음 예정" : state.label}
    </Flag>
  );
}

export function ConceptTabs<T extends string>({
  label,
  items,
  selected,
  onChange,
  disabled,
  children,
}: {
  label: string;
  items: readonly { id: T; name: string; count?: string }[];
  selected: T;
  onChange: (value: T) => void;
  disabled?: boolean;
  children?: ReactNode;
}) {
  return (
    <div className={s.tabs}>
      <div role="tablist" aria-label={label}>
        {items.map(({ id, name, count }, i) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-label={count ? name + " " + count : name}
            aria-selected={id === selected}
            tabIndex={selected === id ? 0 : -1}
            disabled={disabled}
            onClick={() => onChange(id)}
            onKeyDown={(event) => {
              const n = items.length;
              const next = {
                ArrowRight: (i + 1) % n,
                ArrowLeft: (i + n - 1) % n,
                Home: 0,
                End: n - 1,
              }[event.key];
              if (next === undefined) return;
              event.preventDefault();
              event.currentTarget.parentElement
                ?.querySelectorAll("button")
                [next]?.focus();
              onChange(items[next]!.id);
            }}
          >
            {name}
            {count && <small>{count}</small>}
          </button>
        ))}
      </div>
      {children}
    </div>
  );
}
