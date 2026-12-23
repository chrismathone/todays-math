"use client";

/**
 * 듣기평가 연습 교사 화면의 작은 부품 — 두 칸 이상 고르기 · 켜고 끄기 · 수 고르기 · 기호 칸.
 * 지금 폼의 부품 그대로(Hi-fi H1 `.seg` · `.sw` · `.stepper` · `.s`)이고, 영어 지문 과제의 교사 화면
 * (`src/components/english/reading-task/`)이 같은 디자인으로 같이 쓴다.
 */
import { useEffect, useRef, useState, type ReactNode } from "react";
import WorkspaceIcon from "@/components/unified/WorkspaceIcon";
import type { PracticeHomeworkExamDay } from "@/contracts/listeningPracticeHttp.contract";
import { practiceErrorText, type DayMark } from "./source";
import s from "./practiceTeacher.module.css";

export function Seg<T extends string | number>({
  label,
  value,
  options,
  onChange,
  full = false,
  disabled = false,
}: {
  label: string;
  value: T | null;
  options: readonly (readonly [T, string])[];
  onChange: (value: T) => void;
  full?: boolean;
  disabled?: boolean;
}) {
  return (
    <div
      role="group"
      aria-label={label}
      className={`${s.seg} ${full ? s.segFull : ""}`}
    >
      {options.map(([key, text]) => (
        <button
          key={String(key)}
          type="button"
          className={s.segItem}
          aria-pressed={value === key}
          disabled={disabled}
          onClick={() => onChange(key)}
        >
          {text}
        </button>
      ))}
    </div>
  );
}

export function Switch({
  checked,
  onChange,
  title,
  detail,
  disabled = false,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  title: string;
  detail?: string;
  disabled?: boolean;
}) {
  return (
    <span className={s.switchRow}>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={detail ? `${title} · ${detail}` : title}
        className={s.switch}
        disabled={disabled}
        onClick={() => onChange(!checked)}
      />
      <b aria-hidden="true">{title}</b>
      {detail ? <span aria-hidden="true">{detail}</span> : null}
    </span>
  );
}

export function Stepper({
  label,
  value,
  unit,
  min,
  max,
  step = 1,
  onChange,
}: {
  label: string;
  value: number;
  unit: string;
  min: number;
  max: number;
  step?: number;
  onChange: (value: number) => void;
}) {
  return (
    <span className={s.stepper} role="group" aria-label={label}>
      <button
        type="button"
        className={s.step}
        aria-label={`${label} 줄이기`}
        disabled={value <= min}
        onClick={() => onChange(Math.max(min, value - step))}
      >
        −
      </button>
      <output aria-live="polite">
        {value}
        {unit}
      </output>
      <button
        type="button"
        className={s.step}
        aria-label={`${label} 늘리기`}
        disabled={value >= max}
        onClick={() => onChange(Math.min(max, value + step))}
      >
        +
      </button>
    </span>
  );
}

export function Field({
  label,
  span = false,
  children,
  htmlFor,
}: {
  label?: string;
  span?: boolean;
  children: ReactNode;
  htmlFor?: string;
}) {
  return (
    <div className={`${s.field} ${span ? s.span : ""}`}>
      {label ? (
        htmlFor ? (
          <label className={s.lbl} htmlFor={htmlFor}>
            {label}
          </label>
        ) : (
          <span className={s.lbl} aria-hidden="true">
            {label}
          </span>
        )
      ) : null}
      {children}
    </div>
  );
}

/** 검사표 · 작은 창 · A4 가 같이 쓰는 기호 — 늦게 다 한 날은 «늦» · «실전처럼»을 풀고 있는 날은 «중» */
export type GlyphMark = DayMark | "late" | "doing";
export const GLYPH: Record<GlyphMark, string> = {
  done: "○",
  partial: "△",
  missed: "X",
  late: "늦",
  doing: "중",
  open: "·",
};
export const MARK_TEXT: Record<GlyphMark, string> = {
  done: "다 함",
  partial: "일부",
  missed: "안 함",
  late: "늦게 함",
  doing: "푸는 중",
  open: "오늘 아직",
};
export const glyphOf = (
  mark: DayMark,
  late: boolean,
  /** «실전처럼» 낸 과제의 그날 판 — 열었고 아직 안 끝났으면 푸는 중 */
  exam?: Pick<PracticeHomeworkExamDay, "finished"> | null,
): GlyphMark =>
  mark === "done" ? (late ? "late" : mark) : exam ? "doing" : mark;

export function Icon({
  name,
  size = 16,
  flip = false,
}: {
  name: "print" | "close" | "chevron" | "search";
  size?: number;
  flip?: boolean;
}) {
  return (
    <span
      className={s.icon}
      style={{
        display: "inline-flex",
        transform: flip ? "rotate(180deg)" : undefined,
      }}
    >
      <WorkspaceIcon name={name} size={size} />
    </span>
  );
}

/** 결정적이지 않은 새 열쇠(만들기 창마다 하나) — `crypto.randomUUID` 가 없는 http 개발 주소에서도 */
export function newRequestId(): string {
  const c = globalThis.crypto;
  if (c?.randomUUID) return c.randomUUID();
  const bytes = new Uint8Array(16);
  if (c?.getRandomValues) c.getRandomValues(bytes);
  else for (let i = 0; i < 16; i++) bytes[i] = Math.floor(Math.random() * 256);
  bytes[6] = (bytes[6]! & 0x0f) | 0x40;
  bytes[8] = (bytes[8]! & 0x3f) | 0x80;
  const hex = [...bytes].map((b) => b.toString(16).padStart(2, "0")).join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(
    16,
    20,
  )}-${hex.slice(20)}`;
}

/** 멱등 열쇠 — 같은 내용을 다시 보내면 같은 열쇠(응답만 잃은 앞 요청을 서버가 알아본다), 내용이 바뀌면 새 열쇠 */
export function useRequestIdFor() {
  const sent = useRef<{ body: string; requestId: string } | null>(null);
  return (payload: unknown) => {
    const body = JSON.stringify(payload);
    if (sent.current?.body !== body)
      sent.current = { body, requestId: newRequestId() };
    return sent.current.requestId;
  };
}

export const CIRCLED = ["①", "②", "③", "④", "⑤"];
export const circled = (n: number | null | undefined) =>
  n ? (CIRCLED[n - 1] ?? String(n)) : "—";

/**
 * 열쇠로 읽는 값 — 열쇠가 바뀌면 옛 값은 바로 «읽는 중»이 되고(효과 안에서 비우지 않는다), 다 읽으면 그 열쇠의 값만 보인다.
 * 열쇠는 읽을 것을 다 담는다(`null` 이면 읽지 않는다). 늦게 온 옛 응답은 버린다.
 */
export function useLoaded<T>(
  key: string | null,
  load: (signal: AbortSignal) => Promise<T>,
  /** 같은 열쇠를 다시 읽는다(창에 돌아옴 · 탭 다시 열기) — 새 값이 올 때까지 지금 값을 둔다 */
  refresh = 0,
): { value: T | null; error: string; loading: boolean } {
  const [state, setState] = useState<{
    key: string;
    value: T | null;
    error: string;
  } | null>(null);
  useEffect(() => {
    if (key === null) return;
    const abort = new AbortController();
    load(abort.signal).then(
      (value) => {
        if (!abort.signal.aborted) setState({ key, value, error: "" });
      },
      (e: unknown) => {
        if (!abort.signal.aborted)
          setState({ key, value: null, error: practiceErrorText(e) });
      },
    );
    return () => abort.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- 열쇠가 읽을 것을 다 담는다
  }, [key, refresh]);
  const mine = key !== null && state?.key === key;
  return {
    value: mine ? state.value : null,
    error: mine ? state.error : "",
    loading: key !== null && !mine,
  };
}
