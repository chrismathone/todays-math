"use client";

/**
 * «무엇을» 묶음(학년 · 범위 · 난이도 · 다 돌면) — 과제 출제 폼과 과제 틀이 같은 칸을 쓴다.
 * 틀은 범위를 비워 둘 수 있다(`none` — 단계와 하루 문항 수만 담은 틀).
 */
import { useId, type ReactNode } from "react";
import { LISTENING_QUESTION_TYPE_LABELS } from "@/contracts/englishListeningMetadata.contract";
import type {
  ListeningPracticeGrade,
  ListeningPracticeSetKind,
} from "@/contracts/listeningPractice.contract";
import type { PracticeTemplateSettings } from "@/contracts/listeningPracticeHttp.contract";
import {
  GRADES,
  KIND_LONG,
  KIND_SEG,
  KINDS,
  ROUNDS,
  gradeLabel,
  roundLabel,
  roundWhen,
  typeLabel,
  weekdayChar,
} from "./model";
import { Field, Seg } from "./parts";
import s from "./practiceTeacher.module.css";

export type AfterRounds = PracticeTemplateSettings["afterRounds"];
export interface RangeValue {
  scope: "none" | "round" | "type";
  grade: ListeningPracticeGrade;
  /** «2025-1» */
  start: string;
  type: string;
  kind: ListeningPracticeSetKind;
  after: AfterRounds;
}
export const EMPTY_RANGE: RangeValue = {
  scope: "round",
  grade: "middle1",
  start: "2025-1",
  type: "detail",
  kind: "original",
  after: "nextLevel",
};

type RangeSettings = Pick<
  PracticeTemplateSettings,
  "start" | "kind" | "afterRounds"
>;
/** 고른 값 → 저장 꼴 */
export function rangeSettings(value: RangeValue): RangeSettings {
  const [year, round] = value.start.split("-").map(Number) as [
    2025 | 2026,
    1 | 2,
  ];
  return {
    start:
      value.scope === "none"
        ? null
        : value.scope === "round"
          ? { mode: "round", grade: value.grade, year, round }
          : {
              mode: "type",
              type: value.type as never,
              grades: [value.grade],
            },
    kind: value.kind,
    afterRounds: value.after,
  };
}
/** 저장 꼴 → 고른 값(범위를 비운 틀이면 나머지 칸은 `base` 의 것) */
export function rangeOf(
  settings: RangeSettings,
  base: RangeValue = EMPTY_RANGE,
): RangeValue {
  const { start } = settings;
  if (!start) return { ...base, scope: "none" };
  const rest = { ...base, kind: settings.kind, after: settings.afterRounds };
  return start.mode === "round"
    ? {
        ...rest,
        scope: "round",
        grade: start.grade,
        start: `${start.year}-${start.round}`,
      }
    : {
        ...rest,
        scope: "type",
        grade: start.grades[0] ?? base.grade,
        type: start.type,
      };
}

const TYPES = Object.keys(LISTENING_QUESTION_TYPE_LABELS).filter(
  (t) => t !== "unknown",
);
export function afterText(
  after: AfterRounds,
  grade: ListeningPracticeGrade,
  kind: ListeningPracticeSetKind,
) {
  const next = KINDS[KINDS.indexOf(kind) + 1];
  if (after === "nextLevel")
    return next ? `변형 ${KIND_SEG[next]}으로` : "더 올릴 단계 없음";
  if (after === "nextGrade") {
    const g = GRADES[GRADES.indexOf(grade) + 1];
    return g ? `${gradeLabel(g)} ${KIND_LONG[kind]}으로` : "다음 학년 없음";
  }
  return "거기서 끝";
}
const AFTER_LABEL: Record<AfterRounds, string> = {
  nextLevel: "같은 학년 한 단계 올림",
  nextGrade: "다음 학년 같은 난이도",
  stop: "네 회차에서 끝",
};

export function RangeFields({
  value,
  onChange,
  allowNone = false,
  children,
}: {
  value: RangeValue;
  onChange: (value: RangeValue) => void;
  /** 틀만 — «정하지 않음»이 있고, 넓은 화면에서는 세 칸씩 선다 */
  allowNone?: boolean;
  /** 같은 격자에 이어 둘 칸 */
  children?: ReactNode;
}) {
  const id = useId();
  const set = (patch: Partial<RangeValue>) => onChange({ ...value, ...patch });
  const { scope, grade, kind } = value;
  const grades = (
    <Field label="학년" span={!allowNone}>
      <Seg
        label="학년"
        full
        value={grade}
        options={GRADES.map((g) => [g, gradeLabel(g)] as const)}
        onChange={(next) => set({ grade: next })}
      />
    </Field>
  );
  return (
    <div className={allowNone ? s.g3 : s.g2}>
      {allowNone ? null : grades}
      <Field label="범위">
        <Seg
          label="범위"
          full
          value={scope}
          options={[
            ...(allowNone ? [["none", "정하지 않음"] as const] : []),
            ["round", "회차 차례로"],
            ["type", "유형만"],
          ]}
          onChange={(next) => set({ scope: next })}
        />
      </Field>
      {scope === "none" ? null : (
        <>
          {scope === "round" ? (
            <Field label="시작 회차" htmlFor={`${id}-start`}>
              <select
                id={`${id}-start`}
                className={s.select}
                value={value.start}
                onChange={(e) => set({ start: e.target.value })}
              >
                {ROUNDS.map((r) => (
                  <option
                    key={`${r.year}-${r.round}`}
                    value={`${r.year}-${r.round}`}
                  >
                    {roundLabel(r.year, r.round)} · {roundWhen(r.year, r.round)}
                  </option>
                ))}
              </select>
            </Field>
          ) : (
            <Field label="유형" htmlFor={`${id}-type`}>
              <select
                id={`${id}-type`}
                className={s.select}
                value={value.type}
                onChange={(e) => set({ type: e.target.value })}
              >
                {TYPES.map((t) => (
                  <option key={t} value={t}>
                    {typeLabel(t)}
                  </option>
                ))}
              </select>
            </Field>
          )}
          {allowNone ? grades : null}
          <Field label="난이도">
            <Seg
              label="난이도"
              full
              value={kind}
              options={KINDS.map((k) => [k, KIND_SEG[k]] as const)}
              onChange={(next) => set({ kind: next })}
            />
          </Field>
          {scope === "round" ? (
            <Field label="네 회차를 다 돌면" htmlFor={`${id}-after`}>
              <select
                id={`${id}-after`}
                className={s.select}
                value={value.after}
                onChange={(e) => set({ after: e.target.value as AfterRounds })}
              >
                {(Object.keys(AFTER_LABEL) as AfterRounds[]).map((a) => (
                  <option key={a} value={a}>
                    {AFTER_LABEL[a]} · {afterText(a, grade, kind)}
                  </option>
                ))}
              </select>
            </Field>
          ) : null}
        </>
      )}
      {children}
    </div>
  );
}

/** 과제 요일 — 출제 폼과 틀이 같이 쓴다 */
export function DayPicks({
  value,
  onChange,
}: {
  value: readonly number[];
  onChange: (value: number[]) => void;
}) {
  return (
    <div role="group" aria-label="과제 요일" className={s.days}>
      {[1, 2, 3, 4, 5, 6, 7].map((d) => (
        <button
          key={d}
          type="button"
          className={s.day}
          aria-pressed={value.includes(d)}
          onClick={() =>
            onChange(
              value.includes(d) ? value.filter((x) => x !== d) : [...value, d],
            )
          }
        >
          {weekdayChar(d)}
        </button>
      ))}
    </div>
  );
}
