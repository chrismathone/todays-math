"use client";

import { useEffect, useRef, useState } from "react";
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
  ArcadeNext,
  ArcadeStreak,
  ArcadeSubHeader,
  ArcadeWhy,
  Icon,
  countOf,
  type BandCell,
  type ChoiceState,
} from "./ArcadeParts";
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
  const [state, setState] = useState(() => truthStart(items, { retryOnly }));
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
      const timer = window.setTimeout(
        () => setState((now) => truthNext(now)),
        RIGHT_PAUSE_MS,
      );
      return () => window.clearTimeout(timer);
    }
    if (answer) nextButton.current?.focus();
    else if (state.phase === "asking") questionText.current?.focus();
  }, [answer, state.index, state.phase]);

  if (!item) return null;
  const pick = (value: TruthPick) =>
    setState((now) => truthAnswer(now, value, elapsed()));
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
    <div ref={scope} className={s.screen} data-student-practice="true">
      <ArcadeSubHeader back="그만하기" onBack={onExit} crumb={crumb} />
      <section className={s.sheet} aria-label="참·거짓 가리기">
        <ArcadeBand
          theme={theme}
          title={retryOnly ? "참·거짓 · 틀린 것만" : "참·거짓 가리기"}
          count={countOf(state.index + 1, state.items.length, "문장")}
          cells={cells}
          riderAt={(state.index + 0.5) / state.items.length}
          stripLabel="문장마다 첫 답"
        />
        <div className={s.sheetBody}>
          <ArcadeStreak
            windowMs={streakWindowMs(truthTargetMs(item))}
            running={state.phase === "asking"}
            resetKey={state.index}
            streak={state.streak}
            grew={state.grew}
          />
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
          {state.phase === "asking" ? (
            <div className={s.hintRow}>
              <span className={s.hint}>답을 누르면 바로 확인해요</span>
              <button
                type="button"
                className={s.quiet}
                onClick={() => pick(null)}
              >
                아직 모르겠어요
              </button>
            </div>
          ) : null}
          <div className={s.choices}>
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
            <>
              <ArcadeWhy>
                <FadingMath text={item.why} />
              </ArcadeWhy>
              <ArcadeNext
                buttonRef={nextButton}
                label={
                  state.index + 1 < state.items.length
                    ? "다음 문장"
                    : "결과 보기"
                }
                onClick={() => setState((now) => truthNext(now))}
              />
            </>
          ) : null}
        </div>
      </section>
    </div>
  );
}
