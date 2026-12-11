"use client";

import { useEffect, useRef, useState } from "react";
import type { JourneyTheme } from "@/lib/math-explorers/journeyThemes";
import { streakWindowMs } from "@/lib/math-arcade/streak";
import {
  BOARD_COLS,
  boardAnswer,
  boardClose,
  boardFinish,
  boardOpen,
  boardStart,
  boardSummary,
  boardTargetMs,
  completedRows,
  type BoardPick,
} from "@/lib/math-arcade/board";
import type { ArcadeBoardCard, ArcadeSummary } from "@/lib/math-arcade/types";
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
  boardStyle,
  countOf,
  type BandCell,
  type ChoiceState,
} from "./ArcadeParts";
import { RIGHT_PAUSE_MS } from "./TruthGame";
import { useAnswerTimer } from "./useAnswerTimer";
import s from "./arcade.module.css";
import g from "./games.module.css";

/**
 * C · 복습판 뒤집기 — 오늘의 복습이 아니라 따로 도는 연습판(§8.27). 배운 개념 12칸(탐험 카드)에서 칸을 열면
 * 한 번 누르는 물음 하나(뜻 문장 빈칸 · 함정 문장 ○×). 틀린 칸은 «다시» — 다시 열면 같은 카드의 다른 물음.
 * 세는 것은 셋을 이름으로 — 맞혀 뒤집은 칸 · 줄 완성 · 다시 볼 칸. 완성한 줄은 색만이 아니라 «줄» 표지로.
 */
export function BoardGame({
  cards,
  seed,
  theme,
  crumb,
  onExit,
  onDone,
}: {
  cards: ArcadeBoardCard[];
  seed: number;
  theme: JourneyTheme;
  crumb: string;
  onExit: () => void;
  onDone: (summary: ArcadeSummary) => void;
}) {
  const [state, setState] = useState(() => boardStart(cards, seed));
  const [recentFlip, setRecentFlip] = useState<number | null>(null);
  const scope = useRef<HTMLDivElement>(null);
  const tileGrid = useRef<HTMLOListElement>(null);
  const lastOpen = useRef<number | null>(null);
  const questionText = useRef<HTMLDivElement>(null);
  const backButton = useRef<HTMLButtonElement>(null);
  useAnswerKeys(scope);
  const elapsed = useAnswerTimer(
    `${state.open ?? "-"}:${state.open == null ? 0 : state.cells[state.open]!.attempts}`,
  );

  const sent = useRef(false);
  useEffect(() => {
    if (state.phase !== "done" || sent.current) return;
    sent.current = true;
    onDone(boardSummary(state));
  }, [state, onDone]);
  const feedback = state.feedback;
  useEffect(() => {
    if (feedback?.mark === "right") {
      questionText.current?.focus();
      const timer = window.setTimeout(() => {
        setRecentFlip(state.open);
        setState((now) => boardClose(now));
      }, RIGHT_PAUSE_MS);
      return () => window.clearTimeout(timer);
    }
    if (feedback) backButton.current?.focus();
  }, [feedback, state.open]);
  useEffect(() => {
    if (state.phase === "asking") {
      lastOpen.current = state.open;
      questionText.current?.focus();
    } else if (state.phase === "board" && lastOpen.current !== null) {
      const tiles = Array.from(
        tileGrid.current?.querySelectorAll<HTMLButtonElement>(
          "button[data-board-index]",
        ) ?? [],
      );
      const index = lastOpen.current;
      const next = tiles.find(
        (tile) => Number(tile.dataset.boardIndex) >= index,
      );
      (next ?? tiles[0])?.focus();
      lastOpen.current = null;
    }
  }, [state.open, state.phase]);

  const rows = new Set(completedRows(state));
  const flipped = state.cells.filter((c) => c.state === "flipped").length;
  const retry = state.cells.filter((c) => c.state === "retry").length;
  const total = state.cells.length;
  const stripCells: BandCell[] = state.cells.map((_, i) =>
    i < flipped ? "fill" : "todo",
  );
  const answered = state.order.length > 0;
  const question = state.question;
  const openCell = state.open == null ? null : state.cells[state.open]!;
  const pick = (value: BoardPick) =>
    setState((now) => boardAnswer(now, value, elapsed()));

  const blankState = (i: number): ChoiceState => {
    if (!feedback || question?.kind !== "blank") return "base";
    if (i === question.answerIndex) return "ok";
    return feedback.pick === i ? "no" : "rest";
  };
  const trapState = (value: boolean): ChoiceState => {
    if (!feedback || question?.kind !== "trap") return "base";
    if (value === question.answer) return "ok";
    return feedback.pick === value ? "no" : "rest";
  };
  const tagOf = (state: ChoiceState) =>
    state === "ok" ? "정답" : state === "no" ? "내 답" : undefined;
  const reactionOf = (value: BoardPick) =>
    feedback && feedback.mark !== "pass" && feedback.pick === value
      ? feedback.mark
      : undefined;

  return (
    <div ref={scope} className={s.screen} data-student-practice="true">
      <ArcadeSubHeader back="그만하기" onBack={onExit} crumb={crumb} />
      <div className={`${s.sheet} ${g.bandSheet}`}>
        <ArcadeBand
          theme={theme}
          title="복습판 뒤집기"
          count={countOf(flipped, total, "칸")}
          cells={stripCells}
          riderAt={flipped === 0 ? 0 : (flipped - 0.5) / total}
          stripLabel="맞혀 뒤집은 칸"
        />
      </div>
      <div className={g.boardLayout} data-open={question ? "true" : "false"}>
        <div className={g.boardPanel}>
          <div className={g.tiles} style={boardStyle(theme)}>
            <ol
              ref={tileGrid}
              className={g.tileGrid}
              aria-label="복습판 — 칸을 누르면 문제가 열려요"
            >
              {state.cells.map((cell, i) => {
                const row = Math.floor(i / BOARD_COLS);
                const look =
                  feedback?.mark === "right" && state.open === i
                    ? cell.attempts > 1
                      ? "retry"
                      : "closed"
                    : cell.state === "flipped" && rows.has(row)
                      ? "row"
                      : cell.state;
                const head = (
                  <span className={g.tileHead}>
                    <span>{i + 1}</span>
                    {look === "row" ? (
                      <span className={g.rowDone}>줄 완성</span>
                    ) : look === "flipped" ? (
                      Icon.check
                    ) : look === "retry" ? (
                      <span>다시</span>
                    ) : null}
                  </span>
                );
                const name = (
                  <span className={g.tileName}>
                    <FadingMath text={cell.card.name} />
                  </span>
                );
                const canOpen =
                  state.phase === "board" && cell.state !== "flipped";
                return (
                  <li
                    key={cell.card.id}
                    data-flip={
                      recentFlip === i && state.phase === "board"
                        ? true
                        : undefined
                    }
                  >
                    {canOpen ? (
                      <button
                        type="button"
                        className={g.tile}
                        data-tile={look}
                        data-board-index={i}
                        onClick={() => {
                          setRecentFlip(null);
                          setState((now) => boardOpen(now, i));
                        }}
                        aria-label={`${i + 1}번 칸 ${cell.card.name}${cell.state === "retry" ? " — 다시 볼 칸" : ""}`}
                      >
                        {head}
                        {name}
                      </button>
                    ) : (
                      <div className={g.tile} data-tile={look}>
                        {head}
                        {name}
                      </div>
                    )}
                  </li>
                );
              })}
            </ol>
          </div>
          <div className={g.legend} aria-hidden="true">
            <span>
              <i data-tile="flipped" />
              맞혀 뒤집은 칸
            </span>
            <span>
              <i data-tile="row" />줄 완성
            </span>
            <span>
              <i data-tile="retry" />
              다시 볼 칸
            </span>
            <span>
              <i />
              아직
            </span>
          </div>
          <div className={g.boardFoot}>
            <span>
              줄 완성 {rows.size}줄{retry > 0 ? ` · 다시 볼 칸 ${retry}칸` : ""}
            </span>
            {answered && state.phase === "board" ? (
              <button
                type="button"
                className={s.quiet}
                onClick={() => setState((now) => boardFinish(now))}
              >
                여기까지 하고 결과 보기
              </button>
            ) : null}
          </div>
        </div>
        {question && openCell ? (
          <section
            className={`${s.sheet} ${g.question}`}
            aria-label="칸의 문제"
          >
            <div className={s.sheetBody}>
              <ArcadeStreak
                windowMs={streakWindowMs(boardTargetMs(question))}
                running={state.phase === "asking"}
                resetKey={`${state.open}-${openCell.attempts}`}
                streak={state.streak}
                grew={state.grew}
                unit="칸"
              />
              <div className={s.chipRow}>
                <span className={s.chip}>
                  {(state.open ?? 0) + 1}번 칸
                  {openCell.state === "retry" && !feedback ? " · 다시" : ""}
                </span>
                <span className={s.chipLabel}>
                  <FadingMath text={openCell.card.name} />
                </span>
              </div>
              {question.kind === "blank" ? (
                <>
                  <div ref={questionText} className={g.sentence} tabIndex={-1}>
                    <FadingMath text={question.before} />
                    <span
                      className={g.blankBox}
                      data-state={feedback ? "ok" : "base"}
                    >
                      {feedback ? (
                        <FadingMath
                          text={question.choices[question.answerIndex]!}
                        />
                      ) : (
                        <span className={s.srOnly}>빈칸</span>
                      )}
                    </span>
                    <FadingMath text={question.after} />
                  </div>
                  {state.phase === "asking" ? (
                    <div className={s.hintRow}>
                      <span className={s.hint}>빈칸에 맞는 낱말을 골라요</span>
                      <button
                        type="button"
                        className={s.quiet}
                        onClick={() => pick(null)}
                      >
                        아직 모르겠어요
                      </button>
                    </div>
                  ) : null}
                  <div className={g.choices4}>
                    {question.choices.map((word, i) => {
                      const look = blankState(i);
                      return (
                        <ArcadeChoice
                          key={`${word}-${i}`}
                          index={i}
                          state={look}
                          tag={tagOf(look)}
                          reaction={reactionOf(i)}
                          disabled={state.phase !== "asking"}
                          onPick={() => pick(i)}
                        >
                          <FadingMath text={word} />
                        </ArcadeChoice>
                      );
                    })}
                  </div>
                </>
              ) : (
                <>
                  <div ref={questionText} className={s.statement} tabIndex={-1}>
                    <FadingMath text={question.statement} />
                  </div>
                  {state.phase === "asking" ? (
                    <div className={s.hintRow}>
                      <span className={s.hint}>이 문장이 맞는지 골라요</span>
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
                    {[true, false].map((value, i) => {
                      const look = trapState(value);
                      return (
                        <ArcadeChoice
                          key={String(value)}
                          index={i}
                          state={look}
                          tag={tagOf(look)}
                          reaction={reactionOf(value)}
                          disabled={state.phase !== "asking"}
                          onPick={() => pick(value)}
                        >
                          <span className={s.mark}>
                            {value ? Icon.circle : Icon.cross}
                          </span>{" "}
                          {value ? "맞다" : "틀리다"}
                        </ArcadeChoice>
                      );
                    })}
                  </div>
                </>
              )}
              {feedback && feedback.mark !== "right" ? (
                <>
                  {question.kind === "trap" ? (
                    <ArcadeWhy>
                      <FadingMath text={question.why} />
                    </ArcadeWhy>
                  ) : null}
                  <ArcadeNext
                    buttonRef={backButton}
                    label="판으로 돌아가기"
                    onClick={() => setState((now) => boardClose(now))}
                  />
                </>
              ) : null}
            </div>
          </section>
        ) : (
          <p className={`${s.note} ${g.boardHint}`}>
            칸을 누르면 문제가 열려요. 한 줄을 다 뒤집으면 줄 완성이에요.
          </p>
        )}
      </div>
    </div>
  );
}
