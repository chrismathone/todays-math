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
  items: readonly { id: T; name: string; count?: string; disabled?: boolean }[];
  selected: T | null;
  onChange: (value: T) => void;
  disabled?: boolean;
  children?: ReactNode;
}) {
  const enabled = items.flatMap((item, index) =>
    disabled || item.disabled ? [] : [index],
  );
  return (
    <div className={s.tabs}>
      <div role="tablist" aria-label={label}>
        {items.map(({ id, name, count, disabled: unavailable }, i) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-label={count ? name + " " + count : name}
            aria-selected={id === selected}
            tabIndex={selected === id ? 0 : -1}
            disabled={disabled || unavailable}
            onClick={() => onChange(id)}
            onKeyDown={(event) => {
              const n = enabled.length;
              const current = enabled.indexOf(i);
              if (current < 0) return;
              const next = {
                ArrowRight: enabled[(current + 1) % n],
                ArrowLeft: enabled[(current + n - 1) % n],
                Home: enabled[0],
                End: enabled[n - 1],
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
