"use client";

import { useCallback, useEffect, useId, useLayoutEffect, useRef } from "react";
import type { JourneyTheme } from "@/lib/math-explorers/journeyThemes";
import { streakWindowMs } from "@/lib/math-arcade/streak";
import {
  NEXT_LINE_TARGET_MS,
  nextLineContinue,
  nextLinePick,
  nextLineStart,
  nextLineSummary,
  nextLineView,
} from "@/lib/math-arcade/nextLine";
import type { ArcadeSummary } from "@/lib/math-arcade/types";
import { MathText } from "@/components/math/MathText";
import { useAnswerKeys } from "@/components/math-srs/useAnswerKeys";
import {
  ArcadeChoice,
  ArcadeNext,
  ArcadeStreak,
  ArcadeSoundToggle,
  ArcadeSubHeader,
  ArcadeWhy,
  Icon,
  type ChoiceState,
} from "./ArcadeParts";
import { RIGHT_PAUSE_MS } from "./TruthGame";
import { useArcadeRoundSounds, useArcadeState } from "./useArcadeRound";
import { useAnswerTimer } from "./useAnswerTimer";
import s from "./arcade.module.css";
import n from "./nextLine.module.css";

const tex = (latex: string) => (latex.includes("$") ? latex : `$${latex}$`);

/**
 * E · 다음 줄 고르기 — 단계별 풀이 엔진(일차방정식) 3문제를 칠판에서(§8.27). 폰은 한 줄에 보기 하나.
 * 첫 오답 → 까닭 + 한 번 더 · 둘째 오답 → 맞는 줄을 풀이로 보이고 «다음». 초등 단원과 함께 보이면 «중1 시연»(목록 · 머리).
 * 테마는 이 게임의 옷을 바꾸지 않는다 — 칠판이 옷이다(그래서 `theme` 를 받기만 한다).
 */
export function NextLineGame({
  seed,
  crumb,
  onExit,
  onDone,
}: {
  seed: number;
  theme?: JourneyTheme;
  crumb: string;
  onExit: () => void;
  onDone: (summary: ArcadeSummary) => void;
}) {
  const [{ state, picked }, commit] = useArcadeState(() => ({
    state: nextLineStart(seed),
    picked: null as number | null,
  }));
  const { gesture, answer: answerSound, cue } = useArcadeRoundSounds();
  const scope = useRef<HTMLDivElement>(null);
  const boardLines = useRef<HTMLOListElement>(null);
  const prompt = useRef<HTMLParagraphElement>(null);
  const nextButton = useRef<HTMLButtonElement>(null);
  const reasonId = useId();
  useAnswerKeys(scope);
  // 한 번 더 물을 때(tries 1)는 시간을 다시 잰다 — 계산 쪽이 고를 때마다 받은 시간을 더한다
  const questionKey = `${state.problem}-${state.step}-${state.tries}`;
  const elapsed = useAnswerTimer(questionKey);
  const view = nextLineView(state);
  const advance = useCallback(() => {
    const result = commit((current) => {
      const next = nextLineContinue(current.state);
      return next === current.state ? current : { state: next, picked: null };
    });
    if (result?.next.state.phase === "done") cue("complete", "end");
  }, [commit, cue]);

  const sent = useRef(false);
  useEffect(() => {
    if (state.phase !== "done" || sent.current) return;
    sent.current = true;
    onDone(nextLineSummary(state));
  }, [state, onDone]);
  useEffect(() => {
    if (state.phase === "reveal") nextButton.current?.focus();
    else if (state.phase !== "done") prompt.current?.focus();
    if (state.phase === "right") {
      const timer = window.setTimeout(advance, RIGHT_PAUSE_MS);
      return () => window.clearTimeout(timer);
    }
  }, [advance, questionKey, state.phase]);

  useLayoutEffect(() => {
    const lines = boardLines.current;
    if (!lines) return;
    lines.scrollTop = lines.scrollHeight;
    const frame = requestAnimationFrame(() => {
      lines.scrollTop = lines.scrollHeight;
    });
    return () => cancelAnimationFrame(frame);
  }, [view.lines.length]);

  if (state.phase === "done") return null;
  const asking = state.phase === "asking" || state.phase === "reason";
  const pick = (index: number | null) => {
    gesture();
    const spent = elapsed();
    const result = commit((current) => {
      const next = nextLinePick(current.state, index, spent);
      return next === current.state ? current : { state: next, picked: index };
    });
    if (!result) return;
    const { state: before } = result.previous;
    const { state: after } = result.next;
    answerSound(
      after.phase === "right" ? "right" : index === null ? "pass" : "wrong",
      "answer:" + before.problem + ":" + before.step + ":" + before.tries,
      before.streak,
      after.streak,
    );
  };

  return (
    <div ref={scope} className={s.screen}>
      <ArcadeSubHeader back="그만하기" onBack={onExit} crumb={crumb} />
      <div className={n.head}>
        <span className={n.title}>다음 줄 고르기</span>
        <div className={n.readout}>
          <span className={n.count}>
            문제{" "}
            <b>
              {view.problemIndex + 1} / {view.problemCount}
            </b>{" "}
            · 줄{" "}
            <b>
              {view.doneSteps} / {view.totalSteps}
            </b>
          </span>
          <ArcadeSoundToggle />
        </div>
      </div>
      <div className={n.layout} data-arcade-rect="frame">
        <div className={n.board} data-arcade-rect="board">
          <span className={n.boardLabel}>방정식을 풀어요</span>
          <ol
            ref={boardLines}
            className={n.lines}
            aria-label="풀이"
            tabIndex={0}
          >
            {view.lines.map((line, i) => (
              <li key={`${state.problem}-${i}`} className={n.line}>
                <span
                  className={n.lineMark}
                  data-kind={line.revealed ? "reveal" : "mine"}
                  aria-hidden="true"
                >
                  {i === 0 ? "" : line.revealed ? "풀이" : Icon.check}
                </span>
                <span className={n.lineMath}>
                  <MathText text={tex(line.latex)} />
                  {line.note ? (
                    <span className={n.lineNote}>{line.note}</span>
                  ) : null}
                </span>
              </li>
            ))}
            {view.linesLeft > 0 && asking ? (
              <li className={n.line}>
                <span className={n.lineMark} aria-hidden="true" />
                <span className={n.blank} aria-label="고를 줄">
                  ?
                </span>
              </li>
            ) : null}
          </ol>
        </div>
        <section className={s.sheet} aria-label="지금 물음">
          <div className={s.playBody}>
            <ArcadeStreak
              compact
              windowMs={streakWindowMs(NEXT_LINE_TARGET_MS)}
              running={asking}
              resetKey={questionKey}
              streak={state.streak}
              grew={state.grew}
              unit="줄"
            />
            <div
              className={s.playProblem}
              data-arcade-rect="problem"
              tabIndex={0}
            >
              <p
                key={questionKey}
                ref={prompt}
                className={n.prompt}
                tabIndex={-1}
                aria-describedby={
                  state.phase === "reason" ? reasonId : undefined
                }
              >
                {view.reveal ? "맞는 줄" : view.prompt}
              </p>
              {view.reason && state.phase === "reason" ? (
                <div className={n.reason} id={reasonId}>
                  <ArcadeWhy>
                    <MathText text={view.reason} />
                  </ArcadeWhy>
                </div>
              ) : null}
              {view.reveal ? (
                <ArcadeWhy>
                  <MathText text={view.reveal.act + " 칠판에 쓴 줄이 돼요."} />
                </ArcadeWhy>
              ) : null}
            </div>
            <div className={s.playDeck}>
              <div className={s.playHint}>
                {asking ? (
                  <>
                    <span className={s.hint}>
                      {state.phase === "reason"
                        ? "한 번 더 골라요"
                        : "다음에 쓸 줄을 골라요"}
                    </span>
                    <button
                      type="button"
                      className={s.quiet}
                      onClick={() => pick(null)}
                    >
                      아직 모르겠어요
                    </button>
                  </>
                ) : view.reveal ? (
                  <ArcadeNext
                    buttonRef={nextButton}
                    label="다음"
                    onClick={advance}
                  />
                ) : null}
              </div>
              <div className={n.choiceList} data-arcade-rect="answers">
                {view.choices.map((choice, i) => {
                  const right = view.reveal
                    ? choice.latex === view.reveal.latex
                    : state.phase === "right" && i === picked;
                  const wrong =
                    choice.disabled || (view.reveal && i === picked);
                  const look: ChoiceState = right
                    ? "ok"
                    : wrong
                      ? "no"
                      : "base";
                  const tag = right
                    ? "정답"
                    : wrong
                      ? i === picked
                        ? "내 답"
                        : "첫 답"
                      : undefined;
                  return (
                    <ArcadeChoice
                      key={`${state.problem}-${state.step}-${i}`}
                      index={i}
                      state={look}
                      tag={tag}
                      reaction={
                        i === picked
                          ? right
                            ? "right"
                            : wrong
                              ? "wrong"
                              : undefined
                          : undefined
                      }
                      disabled={!asking || choice.disabled}
                      onPick={() => pick(i)}
                    >
                      <MathText text={tex(choice.latex)} />
                      {choice.label ? (
                        <span className={n.choiceLabel}>
                          <MathText text={choice.label} />
                        </span>
                      ) : null}
                    </ArcadeChoice>
                  );
                })}
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
