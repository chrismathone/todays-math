"use client";

import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type FormEvent,
  type CSSProperties,
} from "react";
import type { JourneyTheme } from "@/lib/math-explorers/journeyThemes";
import {
  RAIN_END_LINE_PCT,
  RAIN_WATER_MAX,
  rainAnswer,
  rainDropRemainingMs,
  rainInputAnswer,
  rainRemainingMs,
  rainStart,
  rainSummary,
  rainTarget,
  rainTick,
  rainWaterPct,
  type RainDrop,
  type RainPool,
  type RainState,
} from "@/lib/math-arcade/rain";
import type { ArcadeSummary } from "@/lib/math-arcade/types";
import {
  RAIN_DIFFICULTY_LABELS,
  rainInputKeyboard,
  type RainDifficulty,
  type RainMode,
} from "@/lib/math-arcade/rainInput";
import { EnterKey } from "@/components/math-srs/AnswerKeyCaps";
import { useAnswerKeys } from "@/components/math-srs/useAnswerKeys";
import { useLearningMotion } from "@/components/math-srs/LearningMotion";
import {
  ArcadeChoice,
  ArcadeSoundToggle,
  ArcadeSubHeader,
  StreakBadge,
} from "./ArcadeParts";
import { useArcadeRoundSounds, useArcadeState } from "./useArcadeRound";
import s from "./arcade.module.css";
import r from "./rain.module.css";

/** 방금 일(맞음 · 틀림 · 놓침)을 들판 아래에 보여 두는 시간. */
const FLASH_MS = 1400;
const EFFECT_MS = 690;
const FINISH_HOLD_MS = 800;
/** 물이 다 차서 끝나면 들판 꼭대기까지 차오르는 것(`rain.module.css .waterBody[data-flood]` 1초)을 보인 뒤 넘긴다. */
const FLOOD_HOLD_MS = 1300;
/** 탭을 떠난 동안에는 판을 쉬게 한다. 돌아와도 지난 시간을 한꺼번에 흘리지 않는다. */
const MAX_STEP_MS = 250;
/** 들판 위 방울 길의 폭(가운데 길 — `rain.module.css .lane` 과 같은 값). */
const LANE = "min(100% - 16px, 620px)";
const laneLeft = (x: number) => `calc(50% - ${LANE} / 2 + ${LANE} * ${x})`;
const dropTop = (y: number, waterPct: number) =>
  `calc((100% - ${waterPct}% - var(--drop-clearance)) * ${Math.min(1, y)})`;

type RainScene = {
  state: RainState;
  effect: { drop: RainDrop; choice?: number; waterPct: number } | null;
};

/**
 * 방울이 내려앉는 물 높이 — 물이 다 차도 네 칸째 높이에 머문다. 끝에 차오르는 물이 방울을 그 자리에서 덮는다
 * (다 찬 높이로 재면 방울이 들판 위로 밀려 올라간다).
 */
const waterHeight = (state: RainState) =>
  rainWaterPct(Math.min(state.water, RAIN_WATER_MAX - 1));

// Every flash can still use the position of the drop removed by the engine.
function updateScene(
  previous: RainScene,
  state: RainState,
  choice?: number,
): RainScene {
  if (state === previous.state) return previous;
  if (!state.flash || state.flash === previous.state.flash) {
    return { ...previous, state };
  }
  const drop = previous.state.drops.find(
    (item) => item.id === state.flash?.dropId,
  );
  return {
    state,
    effect: drop
      ? { drop, choice, waterPct: waterHeight(previous.state) }
      : null,
  };
}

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
  pool,
  mode = "choice",
  difficulty = "normal",
  seed,
  theme,
  crumb,
  onExit,
  onDone,
}: {
  grade: string;
  /** 단원 재료 — 없으면 학년 식. */
  pool?: RainPool;
  mode?: RainMode;
  difficulty?: RainDifficulty;
  seed: number;
  theme: JourneyTheme;
  crumb: string;
  onExit: () => void;
  onDone: (summary: ArcadeSummary) => void;
}) {
  const [{ state, effect }, commit] = useArcadeState<RainScene>(() => ({
    state: rainStart(grade, seed, mode, difficulty, pool),
    effect: null,
  }));
  const id = useId();
  const typing = mode === "input";
  const [typed, setTyped] = useState("");
  const entry = useRef<HTMLInputElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const scope = useRef<HTMLDivElement>(null);
  useAnswerKeys(scope);
  const { reduceMotion } = useLearningMotion();
  const over = state.phase === "over";

  const { gesture, answer: answerSound, cue } = useArcadeRoundSounds();
  const finishTimer = useRef<number | undefined>(undefined);
  const instruction = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    if (typing) entry.current?.focus({ preventScroll: true });
    else instruction.current?.focus();
    return () => window.clearTimeout(finishTimer.current);
  }, [typing]);
  useEffect(() => {
    const viewport = window.visualViewport;
    const root = scope.current;
    if (!typing || !viewport || !root) return;
    const resize = () => {
      root.style.setProperty("--rain-visible-height", viewport.height + "px");
      if (viewport.scale === 1 && window.innerHeight - viewport.height > 100) {
        frame.current?.scrollIntoView({ block: "nearest" });
      }
    };
    resize();
    viewport.addEventListener("resize", resize);
    return () => viewport.removeEventListener("resize", resize);
  }, [typing]);

  const advance = useCallback(
    (update: (scene: RainScene) => RainScene) => {
      const result = commit(update);
      if (!result) return;
      const before = result.previous.state;
      const after = result.next.state;
      if (after.flash && before.flash !== after.flash) {
        const event = "drop:" + after.flash.dropId;
        if (after.flash.kind === "missed") cue("arcade-splash", event);
        else answerSound(after.flash.kind, event, before.streak, after.streak);
      }
      if (
        after.input &&
        after.input.unmatched > (before.input?.unmatched ?? 0)
      ) {
        answerSound(
          "wrong",
          "unmatched:" + after.input.unmatched,
          before.streak,
          after.streak,
        );
      }
      if (after.phase === "over" && before.phase === "playing") {
        const finish = () => {
          cue("complete", "end");
          onDone(rainSummary(after));
        };
        if (reduceMotion) finish();
        else
          finishTimer.current = window.setTimeout(
            finish,
            after.water >= RAIN_WATER_MAX ? FLOOD_HOLD_MS : FINISH_HOLD_MS,
          );
      }
    },
    [answerSound, commit, cue, onDone, reduceMotion],
  );

  useEffect(() => {
    if (over) return;
    let frame = 0;
    let last = performance.now();
    const step = (now: number) => {
      const dt = Math.min(MAX_STEP_MS, Math.max(0, now - last));
      last = now;
      advance((current) => updateScene(current, rainTick(current.state, dt)));
      frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [advance, over]);

  const target = typing ? null : rainTarget(state);
  const remaining = rainRemainingMs(state);
  const targetTime = target
    ? Math.ceil(rainDropRemainingMs(target) / 1000)
    : null;
  const waterPct = waterHeight(state);
  const waterLast = state.water >= RAIN_WATER_MAX - 1 ? "true" : undefined;
  const flooded = state.water >= RAIN_WATER_MAX;
  const flash =
    state.flash && state.timeMs - state.flash.atMs < FLASH_MS
      ? state.flash
      : null;
  const unmatchedAt = state.input?.lastUnmatchedMs;
  const unmatched =
    !flash && unmatchedAt != null && state.timeMs - unmatchedAt < FLASH_MS;
  const drops = [...state.drops].sort((a, b) => b.y - a.y);
  const art = theme.id !== "classic" && !reduceMotion ? "theme" : "none";
  const movingEffect =
    !reduceMotion && effect && flash && state.timeMs - flash.atMs < EFFECT_MS
      ? { ...effect, kind: flash.kind }
      : null;
  const pick = (index: number) => {
    if (!target || over) return;
    gesture();
    const dropId = target.id;
    advance((now) =>
      rainTarget(now.state)?.id === dropId
        ? updateScene(now, rainAnswer(now.state, index), index)
        : now,
    );
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (over) return;
    if (typed.trim()) {
      gesture();
      advance((now) => updateScene(now, rainInputAnswer(now.state, typed)));
      setTyped("");
    }
    entry.current?.focus({ preventScroll: true });
  };

  return (
    <div ref={scope} className={s.screen}>
      <ArcadeSubHeader
        back="그만하기"
        onBack={onExit}
        backDisabled={over}
        crumb={crumb}
      />
      <div
        ref={frame}
        className={r.cabinet}
        data-rain-ending={over || undefined}
        data-rain-mode={mode}
        data-rain-difficulty={difficulty}
        data-arcade-rect="frame"
      >
        <div className={r.head}>
          <div className={r.title}>
            <span className={r.titleText}>
              연산 산성비{" "}
              <span className={r.difficulty}>
                {RAIN_DIFFICULTY_LABELS[difficulty]}
              </span>
            </span>
            <StreakBadge streak={state.streak} unit="방울" grew />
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
          <ArcadeSoundToggle />
          <div
            className={r.water}
            id={`${id}-water`}
            data-water-last={waterLast}
          >
            <span>물 높이</span>
            <span className={r.levels} aria-hidden="true">
              {Array.from({ length: RAIN_WATER_MAX }, (_, i) => (
                <i key={i} data-on={i < state.water ? "true" : "false"} />
              ))}
            </span>
            <span aria-hidden="true" className={r.waterCount}>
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
          data-arcade-rect="problem"
          aria-hidden="true"
        >
          <div className={r.lane} />
          <div
            className={r.endLine}
            style={{ bottom: `${RAIN_END_LINE_PCT}%` }}
            data-water-last={waterLast}
            aria-hidden="true"
          >
            <span className={r.endLineLabel}>여기까지 차면 끝나요</span>
          </div>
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
                  <span>{drop.item.text}</span>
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
                  left: laneLeft(drop.x),
                  top: dropTop(drop.y, waterPct),
                  transform: `translateX(${-drop.x * 100}%)`,
                }}
              >
                {drop.item.text}
              </span>
            ))
          )}
          <div
            className={r.waterBody}
            data-flood={flooded ? "true" : undefined}
            style={{ height: `${rainWaterPct(state.water)}%` }}
          >
            {movingEffect?.kind === "missed" ? (
              <div
                key={movingEffect.drop.id}
                className={r.effect}
                data-effect="missed"
                style={{ left: laneLeft(movingEffect.drop.x) }}
              />
            ) : null}
          </div>
          {movingEffect && movingEffect.kind !== "missed" ? (
            <div
              key={movingEffect.drop.id}
              className={r.effect}
              data-effect={movingEffect.kind}
              style={{
                left: laneLeft(movingEffect.drop.x),
                top: dropTop(movingEffect.drop.y, movingEffect.waterPct),
              }}
            />
          ) : null}
        </div>
        <div className={r.console}>
          <p
            className={r.flash}
            data-kind={flash?.kind ?? (unmatched ? "wrong" : "none")}
            role="status"
          >
            {flash
              ? `${flash.text} = ${flash.answer}${
                  flash.kind === "right"
                    ? " · 맞았어요"
                    : flooded
                      ? " · 물에 잠겼어요"
                      : flash.kind === "missed"
                        ? " · 물에 닿았어요"
                        : " · 물이 한 칸 올라요"
                }`
              : unmatched
                ? "맞는 방울이 없어요"
                : " "}
          </p>
          <p ref={instruction} id={`${id}-ask`} tabIndex={-1} className={r.ask}>
            {typing
              ? "방울의 답을 쓰고 Enter를 눌러요"
              : "가장 아래 방울의 답을 골라요"}
          </p>
          {typing ? (
            <ul className={s.srOnly} aria-label="떨어지는 방울">
              {drops.map((drop) => (
                <li key={drop.id}>
                  {drop.item.text}
                  {reduceMotion
                    ? " · " + Math.ceil(rainDropRemainingMs(drop) / 1000) + "초"
                    : ""}
                </li>
              ))}
            </ul>
          ) : (
            <>
              <p className={s.srOnly} id={`${id}-target`} role="status">
                {target ? "과녁 " + target.item.text : "과녁이 아직 없어요"}
              </p>
              {targetTime !== null && reduceMotion ? (
                <p className={s.srOnly} id={`${id}-target-time`}>
                  과녁에 남은 시간 {targetTime}초
                </p>
              ) : null}
            </>
          )}
          {typing ? (
            <form
              className={r.typeAnswer}
              onSubmit={submit}
              data-arcade-rect="answers"
            >
              <input
                ref={entry}
                aria-label="방울의 답"
                aria-describedby={`${id}-ask ${id}-time ${id}-water`}
                inputMode={rainInputKeyboard(grade)}
                value={typed}
                onChange={(event) => setTyped(event.target.value)}
                disabled={over}
                enterKeyHint="done"
                autoComplete="off"
                autoCorrect="off"
                spellCheck={false}
                maxLength={32}
              />
              <button
                type="submit"
                aria-keyshortcuts="Enter"
                className={s.button}
                disabled={over || !typed.trim()}
              >
                입력 <EnterKey />
              </button>
            </form>
          ) : (
            <div
              className={r.choices}
              data-arcade-rect="answers"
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
                    reaction={
                      movingEffect?.kind === "right" &&
                      movingEffect.choice === i
                        ? "splash"
                        : undefined
                    }
                    disabled={!target || over}
                    onPick={() => pick(i)}
                  >
                    {value ?? "·"}
                  </ArcadeChoice>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
