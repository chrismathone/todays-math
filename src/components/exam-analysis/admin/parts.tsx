"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";

import w from "@/components/unified/Workroom.module.css";
import { confidenceTone } from "@/lib/exam-analysis/admin/display";

import { DIFF_COLORS, diffInk } from "../BasicAnalysis";
import { ExamRequestError } from "../examAnalysisClient";
import a from "./AnalysisAdmin.module.css";

/** 시안(`dev/exam-analysis-hifi/AnalysisAdmin.tsx`)의 작은 부품 — 탭 일곱이 같이 쓴다 */

/* ── 알림 — 원본의 toast ── */

export type NoticeTone = "ok" | "warn" | "err";
export type Notify = (text: string, tone?: NoticeTone) => void;

export function useNotice() {
  const [notice, setNotice] = useState<{
    text: string;
    tone: NoticeTone;
  } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const notify = useCallback<Notify>((text, tone = "ok") => {
    if (timer.current) clearTimeout(timer.current);
    setNotice({ text, tone });
    timer.current = setTimeout(() => setNotice(null), 2600);
  }, []);
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );
  return [notice, notify] as const;
}

/**
 * 실패 알림의 글 — 서버가 사무적인 문장을 보냈으면 그것(`ExamRequestError`), 아니면 원본 화면의 글.
 * 원본은 «…불러오지 못했습니다»처럼 화면마다 정한 글을 냈다 — 서버 글이 없을 때 그 글로 돌아간다.
 */
export function failText(error: unknown, fallback: string): string {
  return error instanceof ExamRequestError &&
    error.status !== 500 &&
    error.message
    ? error.message
    : fallback;
}

/* ── 배지 ── */

/** 신뢰도 — 원본 4단(85 · 70 · 50). 숫자가 늘 같이 보인다 */
export function ConfidenceBadge({ confidence }: { confidence: number }) {
  const pct = Math.round(confidence * 100);
  return (
    <span
      className={a.chip}
      data-tone={confidenceTone(confidence)}
      aria-label={`신뢰도 ${pct}%`}
    >
      {pct}%
    </span>
  );
}

/** 옛 난이도 이름도 받는 원본 표 — 색은 코발트 밝기 계단(1~5) */
const LEGACY_LEVEL: Record<string, number> = {
  concept: 1,
  pattern: 2,
  reasoning: 4,
  creative: 5,
};
export function DifficultyBadge({ difficulty }: { difficulty: string }) {
  const lv = Number(difficulty) || LEGACY_LEVEL[difficulty];
  const color = DIFF_COLORS[lv as keyof typeof DIFF_COLORS] as
    string | undefined;
  return (
    <span
      className={a.chip}
      data-diff
      style={color ? { background: color, color: diffInk(lv) } : undefined}
    >
      Lv{difficulty}
    </span>
  );
}

/* ── 머리 · 빈 칸 ── */

export function SectionHead({
  title,
  action,
}: {
  title: string;
  action?: ReactNode;
}) {
  return (
    <div className={a.sectionHead}>
      <h3>{title}</h3>
      {action}
    </div>
  );
}

export function RefreshButton({
  onClick,
  disabled,
}: {
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      className={w.outlineButton}
      onClick={onClick}
      disabled={disabled}
    >
      새로고침
    </button>
  );
}

export function Empty({
  children,
  bare,
  alert,
}: {
  children: string;
  bare?: boolean;
  /** 불러오기 실패 — 읽는 이에게 바로 알린다 */
  alert?: boolean;
}) {
  return (
    <p
      className={`${a.empty} ${bare ? a.bare : ""}`}
      role={alert ? "alert" : undefined}
    >
      {children}
    </p>
  );
}

/** 불러오는 동안 — 원본의 스켈레톤 자리. 글 한 줄로 둔다(작업실 목록과 같은 말투) */
export function Loading({ label }: { label: string }) {
  return (
    <p className={a.empty} role="status" aria-live="polite">
      {label}
    </p>
  );
}

/**
 * 탭이 열릴 때 한 번 · 새로고침마다 읽는다. 늦게 온 옛 답은 버린다.
 * 「읽는 중」은 따로 들지 않고 «마지막으로 받은 답이 몇 번째 요청의 것인가»로 센다
 * (기출분석 목록 `ExamAnalysisView` 와 같은 방식 — 효과 안에서 상태를 바로 바꾸지 않는다).
 */
export function useLoad<T>(
  load: () => Promise<T>,
  onError: (e: unknown) => void,
) {
  const [tick, setTick] = useState(0);
  const [result, setResult] = useState<{
    tick: number;
    data: T | null;
    failed: boolean;
  }>({ tick: -1, data: null, failed: false });
  const loadRef = useRef(load);
  const errorRef = useRef(onError);
  useEffect(() => {
    loadRef.current = load;
    errorRef.current = onError;
  });
  useEffect(() => {
    let alive = true;
    loadRef.current().then(
      (data) => {
        if (alive) setResult({ tick, data, failed: false });
      },
      (error: unknown) => {
        if (!alive) return;
        setResult((prev) => ({ tick, data: prev.data, failed: true }));
        errorRef.current(error);
      },
    );
    return () => {
      alive = false;
    };
  }, [tick]);
  const reload = useCallback(() => setTick((t) => t + 1), []);
  /** 화면에서 바로 고친 값(켜고 끄기 · 이름) — 다시 읽지 않고 받은 답을 고친다 */
  const setData = useCallback(
    (update: (prev: T | null) => T | null) =>
      setResult((prev) => ({ ...prev, data: update(prev.data) })),
    [],
  );
  return {
    data: result.data,
    setData,
    loading: result.tick !== tick,
    failed: result.failed,
    reload,
  };
}
