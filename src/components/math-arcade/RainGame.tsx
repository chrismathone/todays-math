"use client";

import { useEffect, useId, useRef, useState, type CSSProperties } from "react";
import type { JourneyTheme } from "@/lib/math-explorers/journeyThemes";
import {
  RAIN_WATER_MAX,
  rainAnswer,
  rainDropRemainingMs,
  rainRemainingMs,
  rainStart,
  rainSummary,
  rainTarget,
  rainTick,
} from "@/lib/math-arcade/rain";
import type { ArcadeSummary } from "@/lib/math-arcade/types";
import { useAnswerKeys } from "@/components/math-srs/useAnswerKeys";
import { useLearningMotion } from "@/components/math-srs/LearningMotion";
import { ArcadeChoice, ArcadeSubHeader, boardStyle } from "./ArcadeParts";
import s from "./arcade.module.css";
import r from "./rain.module.css";

/** 방금 일(맞음 · 틀림 · 놓침)을 들판 아래에 보여 두는 시간. */
const FLASH_MS = 1400;
/** 탭을 떠난 동안에는 판을 쉬게 한다. 돌아와도 지난 시간을 한꺼번에 흘리지 않는다. */
const MAX_STEP_MS = 250;
/** 들판 위 방울 길의 폭(가운데 길 — `rain.module.css .lane` 과 같은 값). */
const LANE = "min(100% - 16px, 620px)";

const clock = (ms: number) => {
  const sec = Math.ceil(ms / 1000);
  return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}`;
};

/**
 * D · 연산 산성비 — 60초 · 가장 아래 방울이 과녁 · 보기 넷(자리 고정, 키 1 ~ 4) · 틀림과 놓침은 물 높이 한 칸(§8.27).
 * 시간은 화면이 재서 계산(`rainTick`)에 넘긴다. 움직임 줄이기에서는 방울이 움직이지 않고 차례대로 서서 남은 초를 적는다.
 */
export function RainGame({
  grade,
  seed,
  theme,
  crumb,
  onExit,
  onDone,
}: {
  grade: string;
  seed: number;
  theme: JourneyTheme;
  crumb: string;
  onExit: () => void;
  onDone: (summary: ArcadeSummary) => void;
}) {
  const [state, setState] = useState(() => rainStart(grade, seed));
  const id = useId();
  const scope = useRef<HTMLDivElement>(null);
  useAnswerKeys(scope);
  const { reduceMotion } = useLearningMotion();
  const over = state.phase === "over";

  useEffect(() => {
    if (over) return;
    let frame = 0;
    let last = performance.now();
    const step = (now: number) => {
      const dt = Math.min(MAX_STEP_MS, Math.max(0, now - last));
      last = now;
      setState((current) => rainTick(current, dt));
      frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [over]);

  const sent = useRef(false);
  useEffect(() => {
    if (!over || sent.current) return;
    sent.current = true;
    onDone(rainSummary(state));
  }, [over, state, onDone]);

  const target = rainTarget(state);
  const remaining = rainRemainingMs(state);
  const targetTime = target
    ? Math.ceil(rainDropRemainingMs(target) / 1000)
    : null;
  const waterPct = 6 + state.water * 8;
  const flash =
    state.flash && state.timeMs - state.flash.atMs < FLASH_MS
      ? state.flash
      : null;
  const drops = [...state.drops].sort((a, b) => b.y - a.y);
  const art = theme.boardImage && !reduceMotion ? "theme" : "none";
  const pick = (index: number) => {
    if (!target) return;
    const dropId = target.id;
    setState((now) =>
      rainTarget(now)?.id === dropId ? rainAnswer(now, index) : now,
    );
  };

  return (
    <div ref={scope} className={s.screen} data-student-practice="true">
      <ArcadeSubHeader back="그만하기" onBack={onExit} crumb={crumb} />
      <div className={r.head}>
        <div className={r.title}>
          <span>연산 산성비</span>
          {state.streak >= 3 ? (
            <span className={s.pill}>{state.streak}방울 연속 정답</span>
          ) : null}
        </div>
        <div
          className={r.time}
          data-low={remaining <= 10000 ? "true" : "false"}
          id={`${id}-time`}
        >
          <span>남은 시간</span>
          <b aria-hidden="true">{clock(remaining)}</b>
          <span className={s.srOnly}>{Math.ceil(remaining / 1000)}초</span>
        </div>
        <div className={r.water} id={`${id}-water`}>
          <span>물 높이</span>
          <span className={r.levels} aria-hidden="true">
            {Array.from({ length: RAIN_WATER_MAX }, (_, i) => (
              <i key={i} data-on={i < state.water ? "true" : "false"} />
            ))}
          </span>
          <span aria-hidden="true">
            {state.water} / {RAIN_WATER_MAX}
          </span>
          <span className={s.srOnly}>
            {RAIN_WATER_MAX}칸 중 {state.water}칸
          </span>
        </div>
      </div>
      <div
        className={r.field}
        data-art={art}
        style={art === "theme" ? boardStyle(theme) : undefined}
        aria-hidden="true"
      >
        <div className={r.lane} />
        {reduceMotion ? (
          <div
            className={r.queue}
            style={{ "--water-h": `${waterPct}%` } as CSSProperties}
          >
            {drops.map((drop) => (
              <span
                key={drop.id}
                className={r.drop}
                data-target={drop === target ? "true" : "false"}
              >
                {drop.item.text}
                <span className={r.dropTime}>
                  {Math.ceil(rainDropRemainingMs(drop) / 1000)}초
                </span>
              </span>
            ))}
          </div>
        ) : (
          drops.map((drop) => (
            <span
              key={drop.id}
              className={r.drop}
              data-target={drop === target ? "true" : "false"}
              style={{
                left: `calc(50% - ${LANE} / 2 + ${LANE} * ${drop.x})`,
                top: `calc((100% - ${waterPct}% - var(--drop-clearance)) * ${Math.min(1, drop.y)})`,
                transform: `translateX(${-drop.x * 100}%)`,
              }}
            >
              {drop.item.text}
            </span>
          ))
        )}
        <div className={r.waterBody} style={{ height: `${waterPct}%` }} />
      </div>
      <p className={r.flash} data-kind={flash?.kind ?? "none"} role="status">
        {flash
          ? `${flash.text} = ${flash.answer}${
              flash.kind === "right"
                ? " · 맞았어요"
                : flash.kind === "missed"
                  ? " · 물에 닿았어요"
                  : " · 물이 한 칸 올라요"
            }`
          : " "}
      </p>
      <p className={r.ask}>가장 아래 방울의 답을 골라요</p>
      <p className={s.srOnly} id={`${id}-target`} role="status">
        {target ? `과녁 ${target.item.text}` : "과녁이 아직 없어요"}
      </p>
      {targetTime !== null && reduceMotion ? (
        <p className={s.srOnly} id={`${id}-target-time`}>
          과녁에 남은 시간 {targetTime}초
        </p>
      ) : null}
      <div
        className={r.choices}
        role="group"
        aria-label="답 고르기"
        aria-describedby={`${id}-target ${id}-time ${id}-water${targetTime !== null && reduceMotion ? ` ${id}-target-time` : ""}`}
      >
        {Array.from({ length: 4 }, (_, i) => {
          const value = target?.item.choices[i];
          return (
            <ArcadeChoice
              key={i}
              index={i}
              disabled={!target || over}
              onPick={() => pick(i)}
            >
              {value ?? "·"}
            </ArcadeChoice>
          );
        })}
      </div>
    </div>
  );
}
