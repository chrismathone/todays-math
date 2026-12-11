"use client";

import { useCallback, useEffect, useRef } from "react";
import type { JourneyTheme } from "@/lib/math-explorers/journeyThemes";
import { streakWindowMs } from "@/lib/math-arcade/streak";
import {
  truthAnswer,
  truthNext,
  truthStart,
  truthSummary,
  truthTargetMs,
  type TruthPick,
} from "@/lib/math-arcade/truth";
import type { ArcadeSummary, ArcadeTruthItem } from "@/lib/math-arcade/types";
import { MathText } from "@/components/math/MathText";
import { FadingMath } from "@/components/fading/FadingMath";
import { useAnswerKeys } from "@/components/math-srs/useAnswerKeys";
import {
  ArcadeBand,
  ArcadeChoice,
  ArcadeEffect,
  ArcadeNext,
  ArcadeStreak,
  ArcadeSubHeader,
  ArcadeWhy,
  Icon,
  countOf,
  type BandCell,
  type ChoiceState,
} from "./ArcadeParts";
import { useArcadeRoundSounds, useArcadeState } from "./useArcadeRound";
import { useAnswerTimer } from "./useAnswerTimer";
import s from "./arcade.module.css";

/** 맞힌 뒤 다음 문장으로 가기까지 — 색 · 딱지를 한 번 읽을 만큼. 틀렸을 때는 넘기지 않는다(§8.27 «자동 넘김 없음»). */
export const RIGHT_PAUSE_MS = 900;

/**
 * A · 참·거짓 가리기 — 개념 백지 은행의 ○× 10문장(§8.27). 누르면 바로 채점, 틀리면 까닭 한 줄 뒤 «다음 문장».
 */
export function TruthGame({
  items,
  retryOnly = false,
  theme,
  crumb,
  onExit,
  onDone,
}: {
  items: ArcadeTruthItem[];
  retryOnly?: boolean;
  theme: JourneyTheme;
  crumb: string;
  onExit: () => void;
  onDone: (summary: ArcadeSummary) => void;
}) {
  const [state, commit] = useArcadeState(() =>
    truthStart(items, { retryOnly }),
  );
  const { gesture, answer: answerSound, cue } = useArcadeRoundSounds();
  const advance = useCallback(() => {
    if (commit(truthNext)?.next.phase === "done") cue("complete", "end");
  }, [commit, cue]);
  const scope = useRef<HTMLDivElement>(null);
  const questionText = useRef<HTMLDivElement>(null);
  const nextButton = useRef<HTMLButtonElement>(null);
  useAnswerKeys(scope);
  const elapsed = useAnswerTimer(state.index);
  const item = state.items[state.index];
  const answer = state.phase === "feedback" ? state.answers.at(-1) : undefined;

  const sent = useRef(false);
  useEffect(() => {
    if (state.phase !== "done" || sent.current) return;
    sent.current = true;
    onDone(truthSummary(state));
  }, [state, onDone]);
  useEffect(() => {
    if (answer?.mark === "right") {
      questionText.current?.focus();
      const timer = window.setTimeout(advance, RIGHT_PAUSE_MS);
      return () => window.clearTimeout(timer);
    }
    if (answer) nextButton.current?.focus();
    else if (state.phase === "asking") questionText.current?.focus();
  }, [advance, answer, state.index, state.phase]);

  if (!item) return null;
  const pick = (value: TruthPick) => {
    gesture();
    const result = commit((now) => truthAnswer(now, value, elapsed()));
    const mark = result?.next.answers.at(-1)?.mark;
    if (result && mark)
      answerSound(
        mark,
        "answer:" + result.previous.index,
        result.previous.streak,
        result.next.streak,
      );
  };
  const choiceState = (value: boolean): ChoiceState => {
    if (!answer) return "base";
    if (value === item.answer) return "ok";
    return answer.pick === value ? "no" : "rest";
  };
  const choiceTag = (value: boolean) =>
    !answer
      ? undefined
      : value === item.answer
        ? "정답"
        : answer.pick === value
          ? "내 답"
          : undefined;
  const cells: BandCell[] = state.items.map((_, i) =>
    i < state.answers.length
      ? state.answers[i]!.mark
      : i === state.index
        ? "now"
        : "todo",
  );

  return (
    <div ref={scope} className={s.screen}>
      <ArcadeSubHeader back="그만하기" onBack={onExit} crumb={crumb} />
      <section
        className={s.sheet}
        data-arcade-rect="frame"
        aria-label="참·거짓 가리기"
      >
        <ArcadeBand
          theme={theme}
          title={retryOnly ? "참·거짓 · 틀린 것만" : "참·거짓 가리기"}
          count={countOf(state.index + 1, state.items.length, "문장")}
          cells={cells}
          riderAt={(state.index + 0.5) / state.items.length}
          stripLabel="문장마다 첫 답"
        />
        <div className={s.playBody}>
          <ArcadeStreak
            windowMs={streakWindowMs(truthTargetMs(item))}
            running={state.phase === "asking"}
            resetKey={state.index}
            streak={state.streak}
            grew={state.grew}
          />
          <div
            className={s.playProblem}
            data-arcade-rect="problem"
            tabIndex={0}
          >
            <div className={s.chipRow}>
              <span className={s.chip}>개념</span>
              {item.label ? (
                <span className={s.chipLabel}>
                  <MathText text={item.label} />
                </span>
              ) : null}
            </div>
            <div
              key={state.index}
              ref={questionText}
              className={s.statement}
              tabIndex={-1}
            >
              <FadingMath text={item.statement} />
            </div>
          </div>
          <div
            className={s.playDeck}
            data-covered={answer && answer.mark !== "right" ? true : undefined}
          >
            <div
              className={s.playHint}
              data-hidden={state.phase !== "asking" || undefined}
            >
              <span className={s.hint}>답을 누르면 바로 확인해요</span>
              <button
                type="button"
                className={s.quiet}
                disabled={state.phase !== "asking"}
                onClick={() => pick(null)}
              >
                아직 모르겠어요
              </button>
            </div>
            <div className={s.choices} data-arcade-rect="answers">
              <ArcadeChoice
                index={0}
                className={s.door}
                state={choiceState(true)}
                tag={choiceTag(true)}
                reaction={
                  answer?.pick === true
                    ? answer.mark === "right"
                      ? "right"
                      : "wrong"
                    : undefined
                }
                disabled={state.phase !== "asking"}
                onPick={() => pick(true)}
              >
                <span className={s.mark}>{Icon.circle}</span> 맞다
              </ArcadeChoice>
              <ArcadeChoice
                index={1}
                className={s.door}
                state={choiceState(false)}
                tag={choiceTag(false)}
                reaction={
                  answer?.pick === false
                    ? answer.mark === "right"
                      ? "right"
                      : "wrong"
                    : undefined
                }
                disabled={state.phase !== "asking"}
                onPick={() => pick(false)}
              >
                <span className={s.mark}>{Icon.cross}</span> 틀리다
              </ArcadeChoice>
            </div>
            {answer && answer.mark !== "right" ? (
              <div className={s.playFeedback} data-arcade-rect="feedback">
                {answer.mark === "wrong" ? <ArcadeEffect kind="wrong" /> : null}
                <ArcadeWhy scrollable>
                  <div className={s.said}>
                    <span className={s.mine}>
                      내 답{" "}
                      {answer.pick === null
                        ? "모르겠어요"
                        : answer.pick
                          ? "맞다"
                          : "틀리다"}
                    </span>
                    <span className={s.right}>
                      정답 {item.answer ? "맞다" : "틀리다"}
                    </span>
                  </div>
                  <FadingMath text={item.why} />
                </ArcadeWhy>
                <ArcadeNext
                  buttonRef={nextButton}
                  label={
                    state.index + 1 < state.items.length
                      ? "다음 문장"
                      : "결과 보기"
                  }
                  onClick={advance}
                />
              </div>
            ) : null}
          </div>
        </div>
      </section>
    </div>
  );
}
