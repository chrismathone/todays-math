"use client";

import { useState } from "react";
/** 듣기평가 연습 — 여러 장면이 같이 쓰는 부품(머리 · 듣기 원 · 보기 · 점). */
import type { ListeningPracticeChoice } from "@/contracts/listeningPractice.contract";
import { choiceTable } from "./choiceTable";
import { CIRCLED, clock, isNumberOnly } from "./labels";
import s from "./practice.module.css";

export function SolveHeader({
  no,
  of,
  tag,
  right,
  onExit,
  audio,
}: {
  no: number;
  of: number;
  tag?: string;
  /** 수정안의 듣기 — 문항 막대 아래 둘째 막대로 대화의 남은 시간(원장님 2026-12-14 «2단 막대») */
  audio?: { remainingMs: number; totalMs: number };
  /** 나가기 대신 놓을 것(실전처럼의 경과 시간) */
  right?: React.ReactNode;
  onExit?: () => void;
}) {
  return (
    <div className={s.hd}>
      {tag ? <span className={s.tag}>{tag}</span> : null}
      {audio ? (
        // 수정안 — 2단: 위 «1 / 20» + 문항 막대 · 아래 남은 시간 + 대화 막대(같은 글꼴 · 같은 색 — 원장님 2026-12-14)
        <span className={s.stack}>
          <span className={s.no}>
            <b>{no}</b>
            <small>/ {of}</small>
          </span>
          <span className={s.prog} aria-hidden="true">
            {Array.from({ length: of }, (_, i) => (
              <i key={i} data-on={i < no ? "true" : undefined} />
            ))}
          </span>
          <span className={s.no} role="timer" aria-label="남은 시간">
            <b>{clock(audio.remainingMs)}</b>
          </span>
          <span
            className={s.audioBar}
            style={{
              ["--p" as string]: `${
                audio.totalMs > 0
                  ? Math.round(
                      (Math.max(0, audio.remainingMs) / audio.totalMs) * 1000,
                    ) / 10
                  : 0
              }%`,
            }}
            aria-hidden="true"
          />
        </span>
      ) : (
        <>
          <span className={s.no}>
            <b>{no}</b>
            <small>/ {of}</small>
          </span>
          <span className={s.prog} aria-hidden="true">
            {Array.from({ length: of }, (_, i) => (
              <i key={i} data-on={i < no ? "true" : undefined} />
            ))}
          </span>
        </>
      )}
      {right ??
        (onExit ? (
          <button type="button" className={`${s.btn} ${s.sm}`} onClick={onExit}>
            나가기
          </button>
        ) : null)}
    </div>
  );
}

/** 단계 줄 — 단계가 바뀌어 누른 단추가 사라지면 초점이 여기로 온다(`data-focus-head` · 검토 S7) */
export function Step({ children }: { children: React.ReactNode }) {
  return (
    <p className={s.stp} tabIndex={-1} data-focus-head="true">
      {children}
    </p>
  );
}

/** 알림 한 줄 — 다시 해 볼 일이 있으면 그 단추를 줄 안에(«다시 보내기» — 검토 F1 ~ F5) */
export function AlertLine({
  line,
  action,
}: {
  line: string;
  action?: { label: string; onClick: () => void };
}) {
  return (
    <div className={`${s.alert} ${action ? s.alertRow : ""}`} role="alert">
      <span>{line}</span>
      {action ? (
        <button
          type="button"
          className={`${s.btn} ${s.sm}`}
          onClick={action.onClick}
        >
          {action.label}
        </button>
      ) : null}
    </div>
  );
}

export function ListenRing({
  remainingMs,
  totalMs,
}: {
  remainingMs: number;
  totalMs: number;
}) {
  const fraction = totalMs > 0 ? Math.max(0, remainingMs) / totalMs : 0;
  return (
    <div className={s.ringw}>
      <div
        className={s.ring}
        style={{ ["--p" as string]: `${Math.round(fraction * 1000) / 10}%` }}
        aria-hidden="true"
      />
      <div className={s.ringText} role="timer" aria-label="남은 시간">
        <b>{clock(remainingMs)}</b>
        <span>남은 시간</span>
      </div>
    </div>
  );
}

export const PLAYBACK_RATES = [0.5, 1, 1.5, 1.75] as const;

/** 수정안의 배속 — 0.5 · 1 · 1.5 · 1.75(원장님 2026-12-14 · 2배속은 뺌). 값은 재생기가 쥔다(문항 · 단계를 넘어도 그대로) */
export function SpeedPicker({
  player,
}: {
  player: { setRate?(rate: number): void; rate?(): number };
}) {
  const [rate, setRate] = useState(() => player.rate?.() ?? 1);
  if (!player.setRate) return null;
  return (
    <div className={`${s.seg} ${s.speed}`} role="group" aria-label="빠르기">
      {PLAYBACK_RATES.map((r) => (
        <button
          key={r}
          type="button"
          aria-pressed={rate === r}
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => {
            player.setRate?.(r);
            setRate(r);
          }}
        >
          {r}배속
        </button>
      ))}
    </div>
  );
}

/** 문항의 발문 — 표 문항은 칸 이름을 표의 머리줄이 보인다(`choiceTable.ts`) */
export function stemText({
  stemKo,
  choices,
}: {
  stemKo: string;
  choices: readonly ListeningPracticeChoice[];
}) {
  return choiceTable(stemKo, choices)?.stem ?? stemKo;
}

/** 시험지형 보기 — 글은 한 줄씩, 그림은 PC 3열 · 폰 2열, 표 문항은 표의 한 줄씩. */
export function Choices({
  name,
  stemKo,
  choices,
  value,
  onChange,
  imageUrl,
  disabled,
  labelledBy,
}: {
  name: string;
  stemKo: string;
  choices: readonly ListeningPracticeChoice[];
  value: number | null;
  onChange: (choice: number) => void;
  imageUrl: (key: string) => string;
  disabled?: boolean;
  /** 묶음의 이름이 될 발문의 id — 19 · 20 한 화면에서도 «보기» 둘이 갈린다(검토 S7) */
  labelledBy?: string;
}) {
  const pictures = choices.every((c) => c.kind === "image");
  const table = choiceTable(stemKo, choices);
  return (
    <fieldset
      className={
        pictures
          ? `${s.choices} ${s.pics}`
          : table
            ? `${s.choices} ${s.tabled}`
            : s.choices
      }
      style={
        table ? { ["--cols" as string]: String(table.head.length) } : undefined
      }
      aria-labelledby={labelledBy}
    >
      {labelledBy ? null : <legend className="sr-only">보기</legend>}
      {table ? (
        <div className={s.tableHead} aria-hidden="true">
          <span />
          {table.head.map((cell) => (
            <span key={cell}>{cell}</span>
          ))}
        </div>
      ) : null}
      {choices.map((choice, i) => {
        const n = i + 1;
        const picture = choice.kind === "image";
        const row = table?.rows[i];
        return (
          <label
            key={n}
            className={picture ? `${s.choice} ${s.pictureChoice}` : s.choice}
          >
            <input
              className="sr-only"
              type="radio"
              name={name}
              checked={value === n}
              disabled={disabled}
              onChange={() => onChange(n)}
              aria-label={
                picture
                  ? `${CIRCLED[i]} ${choice.image.alt ?? `${n}번 그림`}`
                  : row
                    ? `${CIRCLED[i]} ${row.map((cell, k) => `${table!.head[k]} ${cell}`).join(", ")}`
                    : undefined
              }
            />
            <span className={s.cn} data-number={n} aria-hidden="true" />
            {picture ? (
              // eslint-disable-next-line @next/next/no-img-element -- 회차 그림은 원천의 주소 그대로(최적화 길을 타지 않는다)
              <img
                className={s.pic}
                src={imageUrl(choice.image.key)}
                alt=""
                width={choice.image.width}
                height={choice.image.height}
              />
            ) : row ? (
              row.map((cell, k) => (
                <span key={k} className={s.choiceText}>
                  {cell}
                  {k === row.length - 1 ? (
                    <span className={s.textCheck} aria-hidden="true" />
                  ) : null}
                </span>
              ))
            ) : (
              <>
                <span className="sr-only">{CIRCLED[i]}</span>
                <span className={s.choiceText}>
                  {isNumberOnly(choice.text) ? null : choice.text}
                  <span className={s.textCheck} aria-hidden="true" />
                </span>
              </>
            )}
          </label>
        );
      })}
    </fieldset>
  );
}

export function Dots({
  count,
  current,
  heard,
}: {
  count: number;
  current: number;
  heard: readonly number[];
}) {
  return (
    <div className={s.dots} aria-hidden="true" data-testid="relisten-dots">
      {Array.from({ length: count }, (_, i) => (
        <i
          key={i}
          data-state={
            i === current ? "current" : heard.includes(i) ? "heard" : "todo"
          }
        />
      ))}
    </div>
  );
}
