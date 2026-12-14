"use client";

import { useEffect, useId, useRef, useState } from "react";
import { ArcadeSubHeader } from "./ArcadeParts";
import s from "./arcade.module.css";

export type RoundSetupGroup = {
  key: string;
  label: string;
  defaultValue: string;
  options: readonly { value: string; label: string; description: string }[];
};

export type RoundSetupSelection = Record<string, string>;

export function restoreRoundSetupSelection(
  storageKey: string,
  groups: readonly RoundSetupGroup[],
  repeat?: RoundSetupSelection,
): RoundSetupSelection {
  let saved = repeat;
  if (!saved) {
    try {
      saved = JSON.parse(window.localStorage.getItem(storageKey) ?? "{}");
    } catch {
      // An unavailable store leaves this visit's defaults usable.
    }
  }
  return Object.fromEntries(
    groups.map(({ key, options, defaultValue }) => [
      key,
      options.find(({ value }) => value === saved?.[key])?.value ??
        defaultValue,
    ]),
  );
}

export function RoundSetup({
  title,
  description,
  crumb,
  groups,
  storageKey,
  repeat,
  status,
  onBack,
  onStart,
}: {
  title: string;
  description?: string;
  crumb: string;
  groups: readonly RoundSetupGroup[];
  storageKey: string;
  repeat?: RoundSetupSelection;
  status?: (selection: RoundSetupSelection) => string;
  onBack: () => void;
  onStart: (selection: RoundSetupSelection) => void;
}) {
  const [selection, setSelection] = useState(() =>
    restoreRoundSetupSelection(storageKey, groups, repeat),
  );
  const titleRef = useRef<HTMLHeadingElement>(null);
  const id = useId();
  useEffect(() => {
    titleRef.current?.focus({ preventScroll: true });
  }, []);

  return (
    <div className={s.screen}>
      <ArcadeSubHeader back="오락실" onBack={onBack} crumb={crumb} />
      <form
        className={s.setup}
        aria-labelledby={id}
        onKeyDown={(event) => {
          if (
            event.key === "Enter" &&
            event.target instanceof HTMLInputElement
          ) {
            event.preventDefault();
            event.currentTarget.requestSubmit();
          }
        }}
        onSubmit={(event) => {
          event.preventDefault();
          try {
            window.localStorage.setItem(storageKey, JSON.stringify(selection));
          } catch {
            // The caller still receives the settings for this round.
          }
          onStart(selection);
        }}
      >
        <div className={s.setupHeader}>
          <h1 id={id} ref={titleRef} tabIndex={-1}>
            {title}
          </h1>
        </div>
        <div className={s.setupBody}>
          {description && <p className={s.setupDescription}>{description}</p>}
          {groups.map(({ key, label, options }) => (
            <fieldset key={key} className={s.setupGroup}>
              <legend>{label}</legend>
              <div
                className={s.setupOptions}
                data-many={options.length > 3 || undefined}
                style={
                  {
                    "--setup-option-count": options.length,
                  } as React.CSSProperties
                }
              >
                {options.map(({ value, label: name, description }) => (
                  <label key={value} className={s.setupOption}>
                    <span className={s.setupOptionName}>
                      <input
                        type="radio"
                        name={`${id}-${key}`}
                        value={value}
                        checked={selection[key] === value}
                        onChange={() =>
                          setSelection({ ...selection, [key]: value })
                        }
                        aria-labelledby={`${id}-${key}-${value}-name`}
                        aria-describedby={`${id}-${key}-${value}-description`}
                      />
                      <span id={`${id}-${key}-${value}-name`}>{name}</span>
                    </span>
                    <span
                      className={s.setupDescription}
                      id={`${id}-${key}-${value}-description`}
                    >
                      {description}
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>
          ))}
          {status ? (
            <p className={s.setupStatus} aria-live="polite">
              {status(selection)}
            </p>
          ) : null}
        </div>
        <div className={s.setupActions}>
          <button className={s.start} type="submit">
            시작
          </button>
        </div>
      </form>
    </div>
  );
}
