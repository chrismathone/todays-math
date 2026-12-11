"use client";

import type { CSSProperties, ReactNode, Ref } from "react";
import type { JourneyTheme } from "@/lib/math-explorers/journeyThemes";
import {
  CRUSH_DIFFICULTIES,
  CRUSH_LEVELS,
  type CrushDifficulty,
  type CrushEndReason,
} from "@/lib/math-arcade/crush";
import { NumberKey } from "@/components/math-srs/AnswerKeyCaps";
import {
  useHasLearningSounds,
  useLearningSounds,
} from "@/components/math-srs/LearningSounds";
import { answerKey } from "@/components/math-srs/useAnswerKeys";
import {
  ARCADE_GAMES,
  type ArcadeGameId,
  type ArcadeMark,
} from "@/lib/math-arcade/types";
import s from "./arcade.module.css";
import crush from "./crush.module.css";

/**
 * 수학 오락실의 공통 조각 — 05 §8.27(H3 낮은 띠 · H1 흰 문제지 · 연속 시간 줄 · 보기 단추 · 까닭).
 * 게임마다 따로 짓지 않는다 — 다섯 게임이 같은 위 줄 · 띠 · 보기를 쓴다.
 */

/* ── 작은 그림(기호) — 자연스러운 그림이 아니라 표지라 선으로 그린다 ── */
const stroke = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2.4,
  strokeLinecap: "round",
  strokeLinejoin: "round",
} as const;
export const Icon = {
  back: (
    <svg viewBox="0 0 24 24" aria-hidden="true" {...stroke} strokeWidth={2}>
      <path d="M19 12H5M11 18l-6-6 6-6" />
    </svg>
  ),
  next: (
    <svg viewBox="0 0 24 24" aria-hidden="true" {...stroke} strokeWidth={2}>
      <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
  ),
  check: (
    <svg viewBox="0 0 24 24" aria-hidden="true" {...stroke} strokeWidth={3}>
      <path d="m5 12.5 4.5 4.5L19 7.5" />
    </svg>
  ),
  cross: (
    <svg viewBox="0 0 24 24" aria-hidden="true" {...stroke} strokeWidth={3}>
      <path d="M6 6l12 12M18 6 6 18" />
    </svg>
  ),
  dash: (
    <svg viewBox="0 0 24 24" aria-hidden="true" {...stroke} strokeWidth={3}>
      <path d="M6 12h12" />
    </svg>
  ),
  circle: (
    <svg viewBox="0 0 24 24" aria-hidden="true" {...stroke} strokeWidth={3}>
      <circle cx="12" cy="12" r="8" />
    </svg>
  ),
};

/* ── 위 줄 ─────────────────────────────────────────────────── */
export function ArcadeSubHeader({
  back,
  onBack,
  backDisabled,
  crumb,
  trailing,
}: {
  back: string;
  onBack?: () => void;
  backDisabled?: boolean;
  crumb: string;
  trailing?: ReactNode;
}) {
  return (
    <div className={s.subHeader}>
      {onBack ? (
        <button
          type="button"
          className={s.back}
          onClick={onBack}
          disabled={backDisabled}
        >
          {Icon.back}
          <span>{back}</span>
        </button>
      ) : (
        <span />
      )}
      {trailing ? (
        <div className={s.subHeaderEnd}>
          <span className={s.crumb}>{crumb}</span>
          {trailing}
        </div>
      ) : (
        <span className={s.crumb}>{crumb}</span>
      )}
    </div>
  );
}

export function CrushMeters({
  id,
  difficulty,
  seconds,
  level,
  score,
  ended,
}: {
  id: string;
  difficulty: CrushDifficulty;
  seconds: number;
  level: number;
  score: number;
  ended: boolean;
}) {
  const clock = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
  return (
    <header className={crush.header} data-arcade-rect="meters">
      <div>
        <h2 id={id} className={crush.title}>
          {ARCADE_GAMES.crush.name}
        </h2>
        <span className={crush.difficulty}>
          {CRUSH_DIFFICULTIES[difficulty].label}
        </span>
      </div>
      <dl className={crush.meters}>
        <div className={crush.meter}>
          <dt>남은 시간</dt>
          <dd>
            <span
              role="timer"
              aria-label="남은 시간"
              aria-live="off"
              data-low={(!ended && seconds <= 15) || undefined}
            >
              <span aria-hidden="true">{clock}</span>
              <span className={s.srOnly}>{seconds}초</span>
            </span>
          </dd>
        </div>
        <div className={crush.meter}>
          <dt>레벨</dt>
          <dd>
            {level}
            <span className={crush.meterTotal}> / {CRUSH_LEVELS}</span>
          </dd>
        </div>
        <div className={crush.meter}>
          <dt>점수</dt>
          <dd>{score.toLocaleString("ko-KR")}</dd>
        </div>
      </dl>
    </header>
  );
}

export const crushBlockText = (count: number) => `${count}블록`;
export const crushScoreText = (score: number) =>
  `${score.toLocaleString("ko-KR")}점`;
export const crushRuleText = "같은 색 켜진 블록이 3개 이상 이어지면 터져요.";

export const crushEndText = (reason: CrushEndReason) =>
  reason === "time" ? "시간이 다 됐어요" : "블록이 위까지 찼어요";

export function ArcadeSoundToggle({ className }: { className?: string }) {
  const available = useHasLearningSounds();
  const { enabled, status, setEnabled } = useLearningSounds();
  if (!available) return null;
  return (
    <button
      type="button"
      aria-label="효과음"
      aria-pressed={enabled}
      className={className ? `${s.soundToggle} ${className}` : s.soundToggle}
      data-learning-sound-status={status}
      onClick={() => setEnabled(!enabled)}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true" {...stroke} strokeWidth={1.8}>
        <path d="M3.5 9.5h4l5-4v13l-5-4h-4z" />
        {enabled ? (
          <path d="M16 9a4.2 4.2 0 0 1 0 6m2.4-8.3a7.4 7.4 0 0 1 0 10.6" />
        ) : (
          <path d="m16 9.5 5 5m0-5-5 5" />
        )}
      </svg>
    </button>
  );
}

/** 테마 그림을 CSS 변수로 — 그림이 없는 기본 판은 민 면이다(§8.24). */
export const boardStyle = (theme: JourneyTheme): CSSProperties =>
  (theme.boardImage
    ? { "--arcade-board": `url(${theme.boardImage})` }
    : {}) as CSSProperties;

/* ── 낮은 띠 + 눈금 ────────────────────────────────────────── */
export type BandCell = ArcadeMark | "now" | "todo" | "fill";

const CELL_WORD: Record<BandCell, string> = {
  right: "맞음",
  wrong: "틀림",
  pass: "모름",
  now: "지금",
  todo: "아직",
  fill: "뒤집음",
};
const CELL_ICON: Partial<Record<BandCell, ReactNode>> = {
  right: Icon.check,
  fill: Icon.check,
  wrong: Icon.cross,
  pass: Icon.dash,
};

export function ArcadeStrip({
  cells,
  label,
  className,
}: {
  cells: readonly BandCell[];
  label: string;
  className?: string;
}) {
  return (
    <ol
      className={className ? `${s.strip} ${className}` : s.strip}
      aria-label={label}
    >
      {cells.map((cell, i) => (
        <li
          key={i}
          className={s.cell}
          data-cell={cell}
          aria-label={`${i + 1} ${CELL_WORD[cell]}`}
        >
          {CELL_ICON[cell] ?? null}
        </li>
      ))}
    </ol>
  );
}

/**
 * 놀이 머리 — 폰 56px · PC 72px 테마 띠(받침 위에 게임 이름 · 진행 수 둘만) + 그 아래 눈금 줄.
 * 탈것은 띠 아래 가장자리, 눈금 바로 위에 선다(기호를 가리지 않게 — codex 2차 가).
 * `riderAt` 은 탈것이 설 자리(0 ~ 1, 눈금 줄 폭에 대한 비). 기본 판(그림 없음)은 탈것 없이 민 띠.
 */
export function ArcadeBand({
  theme,
  title,
  count,
  cells,
  riderAt,
  stripLabel,
}: {
  theme: JourneyTheme;
  title: string;
  count: ReactNode;
  cells: readonly BandCell[];
  riderAt: number;
  stripLabel: string;
}) {
  const rider = theme.riderImages?.left ?? null;
  const at = Math.min(1, Math.max(0, riderAt));
  return (
    <div>
      <div className={s.band} data-art={theme.boardImage ? "theme" : "none"}>
        <span className={`${s.pad} ${s.padTitle}`}>{title}</span>
        <span className={`${s.pad} ${s.padCount}`}>{count}</span>
        <ArcadeSoundToggle className={s.bandSound} />
        {rider && theme.boardImage ? (
          // eslint-disable-next-line @next/next/no-img-element -- 공개 그림 한 장 · 크기 고정(진도판과 같은 그림)
          <img
            className={s.rider}
            src={rider}
            alt=""
            aria-hidden="true"
            style={{
              left: `calc(var(--strip-inset) + (100% - 2 * var(--strip-inset)) * ${at})`,
            }}
          />
        ) : null}
      </div>
      <ArcadeStrip cells={cells} label={stripLabel} />
    </div>
  );
}

/** 「4 / 10 문장」 */
export const countOf = (now: number, total: number, unit: string) => (
  <>
    <b>
      {now} / {total}
    </b>{" "}
    {unit}
  </>
);

/* ── 연속 시간 줄 ──────────────────────────────────────────── */
/**
 * 막대는 «연속이 느는 창»(목표 × 1.5)만큼 조용히 준다. 다 줄어도 문제는 남는다 — 그래서 그 말이 늘 같이 있다
 * (codex 1차 — H4 에서 이 말이 빠지자 막대가 제한 시간으로 읽혔다). `resetKey` 가 바뀌면 다시 찬다.
 */
export function ArcadeStreak({
  compact,
  windowMs,
  running,
  resetKey,
  streak,
  grew,
  unit = "문제",
}: {
  compact?: boolean;
  windowMs: number;
  running: boolean;
  resetKey: string | number;
  streak: number;
  grew: boolean;
  unit?: string;
}) {
  return (
    <div className={s.streakRow} data-compact={compact || undefined}>
      <span className={s.streakLabel}>연속 시간</span>
      <span className={s.streakTrack} aria-hidden="true">
        <span
          key={resetKey}
          className={s.streakFill}
          style={{
            animationDuration: `${windowMs}ms`,
            animationPlayState: running ? "running" : "paused",
          }}
        />
      </span>
      <StreakBadge streak={streak} unit={unit} grew={grew} />
      <span className={s.streakNote}>줄어도 문제는 남아요</span>
    </div>
  );
}

export function StreakBadge({
  streak,
  unit,
  grew,
}: {
  streak: number;
  unit: string;
  grew: boolean;
}) {
  if (streak < 3) return null;
  return (
    <span className={s.pill} role="status">
      <b key={streak} className={s.streakBadge} data-pop={grew || undefined}>
        {streak}
      </b>
      <span>{unit} 연속 정답</span>
    </span>
  );
}

type AnswerEffect = "right" | "wrong";

export function ArcadeEffect({ kind }: { kind: AnswerEffect }) {
  return <span className={s.effect} data-effect={kind} aria-hidden="true" />;
}

/* ── 보기 단추 ─────────────────────────────────────────────── */
export type ChoiceState = "base" | "ok" | "no" | "rest";

/**
 * 보기 하나 — 번호(폰 동그라미 · PC 키, §8.18) + 글. 키 1 ~ 9 는 `aria-keyshortcuts` 로 `useAnswerKeys` 가 누른다.
 * 채점 뒤에는 꺼지고(키도 안 먹는다) 색 · 딱지(내 답 · 정답)만 남는다.
 */
export function ArcadeChoice({
  index,
  state = "base",
  tag,
  disabled,
  onPick,
  children,
  className,
  reaction,
}: {
  index: number;
  state?: ChoiceState;
  tag?: string;
  disabled?: boolean;
  onPick: () => void;
  children: ReactNode;
  className?: string;
  reaction?: AnswerEffect | "splash";
}) {
  return (
    <button
      type="button"
      className={className ? `${s.choice} ${className}` : s.choice}
      data-state={state}
      data-reaction={reaction}
      data-answer-control=""
      aria-keyshortcuts={disabled ? undefined : answerKey(index)}
      disabled={disabled}
      onClick={onPick}
    >
      <NumberKey index={index} className={s.num} />
      <span className={s.choiceText}>{children}</span>
      {tag ? <span className={s.tag}>{tag}</span> : null}
      {reaction && reaction !== "splash" ? (
        <ArcadeEffect kind={reaction} />
      ) : null}
    </button>
  );
}

/* ── 까닭 · 넘김 ───────────────────────────────────────────── */
export function ArcadeWhy({
  label = "까닭",
  children,
  scrollable,
}: {
  label?: string;
  children: ReactNode;
  scrollable?: boolean;
}) {
  return (
    <div className={s.why} tabIndex={scrollable ? 0 : undefined}>
      <div className={s.whyLabel}>{label}</div>
      <div className={s.whyBody}>{children}</div>
    </div>
  );
}

/** 넘김 단추 — 폰은 전체 폭 + 화살표 · PC 는 오른쪽. ⏎ 모양은 없다(넘김은 답을 내는 단추가 아니다 — §8.18). */
export function ArcadeNext({
  label,
  onClick,
  buttonRef,
}: {
  label: string;
  onClick: () => void;
  buttonRef?: Ref<HTMLButtonElement>;
}) {
  return (
    <div className={s.action}>
      <button
        ref={buttonRef}
        type="button"
        className={s.button}
        onClick={onClick}
      >
        <span>{label}</span>
        {Icon.next}
      </button>
    </div>
  );
}

/** 점수 한 줄 — 산성비는 «N방울»(전체 수가 정해지지 않은 판) · 나머지는 «맞힌 수 / 전체». */
export function scoreText(
  game: ArcadeGameId,
  record: { score: number; total: number },
): string {
  return game === "rain"
    ? `${record.score}방울`
    : `${record.score} / ${record.total}`;
}

/** 연속 정답을 세는 낱말 — A 는 «문제»(§8.15 ②ㄴ 의 말), 나머지는 게임의 셈 낱말. */
export function streakUnit(game: ArcadeGameId): string {
  return game === "truth" ? "문제" : ARCADE_GAMES[game].unit;
}
