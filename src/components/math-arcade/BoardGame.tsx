"use client";

import {
  Fragment,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import type { JourneyTheme } from "@/lib/math-explorers/journeyThemes";
import { plainMathToTex } from "@/lib/math-explorers/plainMath";
import { streakWindowMs } from "@/lib/math-arcade/streak";
import {
  boardAnswer,
  boardFinish,
  boardOpen,
  boardStart,
  boardSummary,
  boardTargetMs,
  pickBoardCards,
  resolveBoardFeedback,
  type BoardDifficulty,
  type BoardPick,
  type BoardWave,
} from "@/lib/math-arcade/board";
import type { ArcadeBoardCard, ArcadeSummary } from "@/lib/math-arcade/types";
import { FadingMath } from "@/components/fading/FadingMath";
import { useLearningMotion } from "@/components/math-srs/LearningMotion";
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
import { useArcadeRoundSounds, useArcadeState } from "./useArcadeRound";
import { useAnswerTimer } from "./useAnswerTimer";
import s from "./arcade.module.css";
import g from "./games.module.css";

const ERASE_MS = 200;
const FALL_MS = 400;
type BoardMotion = {
  waves: BoardWave[];
  index: number;
  phase: "erase" | "fall";
};

function BoardTileName({ name }: { name: string }) {
  const words = name.trim().split(/\s+/);
  // Pretendard's Hangul syllables advance about 0.87em at this weight.
  const longestWordWidth = Math.max(
    1,
    ...words.map((word) => word.length * 0.87),
  );

  return (
    <span className={g.tileFace}>
      <span
        className={g.tileName}
        style={{ "--tile-word-width": longestWordWidth } as CSSProperties}
      >
        {words.map((word, index) => (
          <Fragment key={index}>
            {index > 0 ? " " : null}
            <span className={g.tileWord}>
              {plainMathToTex(word).includes("$") ? (
                <FadingMath text={word} />
              ) : (
                word
              )}
            </span>
          </Fragment>
        ))}
      </span>
    </span>
  );
}

export function BoardGame({
  cards,
  lead = 0,
  difficulty,
  seed,
  theme,
  crumb,
  onExit,
  onDone,
}: {
  cards: ArcadeBoardCard[];
  /** 앞에서부터 이 단원의 카드 수 — 첫 판에 먼저 나온다. */
  lead?: number;
  difficulty: BoardDifficulty;
  seed: number;
  theme: JourneyTheme;
  crumb: string;
  onExit: () => void;
  onDone: (summary: ArcadeSummary) => void;
}) {
  const [state, commit] = useArcadeState(() =>
    boardStart(pickBoardCards(cards, seed, lead), seed, difficulty),
  );
  const { gesture, answer: answerSound, cue } = useArcadeRoundSounds();
  const { reduceMotion } = useLearningMotion();
  const [motion, setMotion] = useState<BoardMotion | null>(null);
  const activeMotion = reduceMotion ? null : motion;
  const wave = activeMotion?.waves[activeMotion.index];
  const cells = wave
    ? activeMotion?.phase === "erase"
      ? wave.before
      : wave.after
    : state.cells;
  const canPlay = state.phase === "board" && !activeMotion;
  const [recentFlip, setRecentFlip] = useState<string | null>(null);
  const scope = useRef<HTMLDivElement>(null);
  const tileGrid = useRef<HTMLOListElement>(null);
  const lastOpen = useRef<number | null>(null);
  const questionText = useRef<HTMLDivElement>(null);
  const backButton = useRef<HTMLButtonElement>(null);
  const openCell = state.open == null ? null : state.cells[state.open];
  const questionKey = `${openCell?.card.id ?? "-"}:${openCell?.attempts ?? 0}`;
  useAnswerKeys(scope);
  useEffect(() => tileGrid.current?.focus({ preventScroll: true }), []);
  const elapsed = useAnswerTimer(questionKey);

  const close = () => {
    const { next, waves } = resolveBoardFeedback(state);
    if (!commit((now) => (now === state ? next : now))) return;
    gesture();
    if (waves.length > 0 && !reduceMotion)
      setMotion({ waves, index: 0, phase: "erase" });
    const cell = state.open === null ? null : state.cells[state.open];
    if (cell && state.feedback?.mark === "right") {
      if (!waves.length && !reduceMotion) setRecentFlip(cell.card.id);
      cue("arcade-flip", `flip:${cell.card.id}`);
    }
  };
  useEffect(() => {
    if (!motion) return;
    const timer = window.setTimeout(
      () => {
        if (reduceMotion) setMotion(null);
        else if (motion.phase === "erase")
          setMotion({ ...motion, phase: "fall" });
        else if (motion.index + 1 < motion.waves.length)
          setMotion({ ...motion, index: motion.index + 1, phase: "erase" });
        else setMotion(null);
      },
      reduceMotion ? 0 : motion.phase === "erase" ? ERASE_MS : FALL_MS,
    );
    return () => window.clearTimeout(timer);
  }, [motion, reduceMotion]);
  const finish = () => {
    gesture();
    commit(boardFinish);
  };

  const sent = useRef(false);
  useEffect(() => {
    if (state.phase !== "done" || activeMotion || sent.current) return;
    sent.current = true;
    if (state.deck.length > 0) cue("complete", "end");
    onDone(boardSummary(state));
  }, [state, activeMotion, onDone, cue]);
  const feedback = state.feedback;
  useEffect(() => {
    if (feedback) backButton.current?.focus();
  }, [feedback]);
  useEffect(() => {
    if (state.phase === "asking") {
      lastOpen.current = state.open;
      questionText.current?.focus();
    } else if (canPlay && lastOpen.current !== null) {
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
  }, [state.open, state.phase, canPlay]);

  const retry = cells.filter((cell) => cell?.state === "retry").length;
  const total = state.deck.length;
  const stripCells: BandCell[] = state.deck.map((_, i) =>
    i < state.removed ? "fill" : "todo",
  );
  const answered = state.marks.length > 0;
  const question = state.question;
  const pick = (value: BoardPick) => {
    gesture();
    const result = commit((now) => boardAnswer(now, value, elapsed()));
    if (!result || !result.next.feedback || result.previous.open === null)
      return;
    const cell = result.previous.cells[result.previous.open]!;
    answerSound(
      result.next.feedback.mark,
      `answer:${cell.card.id}:${cell.attempts}`,
      result.previous.streak,
      result.next.streak,
    );
  };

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
    <div ref={scope} className={s.screen}>
      <ArcadeSubHeader back="그만하기" onBack={onExit} crumb={crumb} />
      <div className={`${s.sheet} ${g.bandSheet}`}>
        <ArcadeBand
          theme={theme}
          title="복습판 뒤집기"
          count={<>지운 카드 {countOf(state.removed, total, "장")}</>}
          cells={stripCells}
          riderAt={state.removed === 0 ? 0 : (state.removed - 0.5) / total}
          stripLabel="지운 카드"
        />
      </div>
      <div
        className={g.boardLayout}
        data-arcade-rect="frame"
        data-board-size={state.size}
        data-open={question ? "true" : "false"}
      >
        <div
          className={g.boardPanel}
          data-arcade-rect="board"
          data-board-size={state.size}
        >
          <div className={g.tiles}>
            <ol
              ref={tileGrid}
              tabIndex={-1}
              className={g.tileGrid}
              data-arcade-rect="tiles"
              data-board-size={state.size}
              data-board-motion={activeMotion?.phase}
              style={{ "--board-size": state.size || 3 } as CSSProperties}
              aria-label="복습판 — 칸을 누르면 문제가 열려요"
            >
              {cells.map((cell, i) => {
                if (!cell)
                  return (
                    <li
                      key={`empty-${i}`}
                      data-empty="true"
                      aria-hidden="true"
                    />
                  );
                const row = Math.floor(i / state.size);
                const previousSlot = wave?.before.indexOf(cell) ?? -1;
                const falling = activeMotion?.phase === "fall";
                const distance =
                  previousSlot < 0
                    ? row + 1
                    : row - Math.floor(previousSlot / state.size);
                const erased =
                  activeMotion?.phase === "erase" && wave?.removed.includes(i);
                const tileMotion = erased
                  ? "erase"
                  : falling && distance > 0
                    ? previousSlot < 0
                      ? "enter"
                      : "drop"
                    : undefined;
                const look = erased ? "row" : cell.state;
                const head = (
                  <span className={g.tileHead}>
                    <span className={g.tileNumber}>{i + 1}</span>
                    {look === "row" || look === "flipped" ? (
                      Icon.check
                    ) : look === "retry" ? (
                      <span className={g.retryTag}>다시</span>
                    ) : null}
                  </span>
                );
                const name = <BoardTileName name={cell.card.name} />;
                const canOpen = canPlay && cell.state !== "flipped";
                return (
                  <li
                    key={cell.card.id}
                    data-tile-motion={tileMotion}
                    style={
                      falling && distance > 0
                        ? ({ "--tile-rise": -distance } as CSSProperties)
                        : undefined
                    }
                    data-flip={
                      recentFlip === cell.card.id && canPlay && !reduceMotion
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
                          gesture();
                          commit((now) => boardOpen(now, i));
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
              <i data-tile="retry" />
              다시 볼 칸
            </span>
            <span>
              <i />
              아직
            </span>
          </div>
          <p className={g.boardInstruction}>
            가로 · 세로 · 대각선 한 줄을 다 맞히면 그 줄이 사라져요.
          </p>
          <div className={g.boardFoot}>
            <span role="status">
              줄 완성 {state.lines}줄
              {state.chains > 0 ? ` · 연쇄 ${state.chains}회` : ""}
              {retry > 0 ? ` · 다시 볼 칸 ${retry}칸` : ""}
            </span>
            <button
              type="button"
              className={s.quiet}
              data-hidden={!(answered && canPlay) || undefined}
              disabled={!(answered && canPlay)}
              onClick={finish}
            >
              여기까지 하고 결과 보기
            </button>
          </div>
        </div>
        <section
          className={`${s.sheet} ${g.question}`}
          data-arcade-rect="questionFrame"
          aria-label="칸의 문제"
        >
          <div className={s.playBody}>
            {question && openCell ? (
              <ArcadeStreak
                windowMs={streakWindowMs(boardTargetMs(question))}
                running={state.phase === "asking"}
                resetKey={questionKey}
                streak={state.streak}
                grew={state.grew}
                unit="칸"
              />
            ) : (
              <span aria-hidden="true" />
            )}
            <div
              className={s.playProblem}
              data-arcade-rect="problem"
              tabIndex={0}
            >
              {question && openCell ? (
                <>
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
                    <div
                      ref={questionText}
                      className={g.sentence}
                      tabIndex={-1}
                    >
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
                  ) : (
                    <div
                      ref={questionText}
                      className={s.statement}
                      tabIndex={-1}
                    >
                      <FadingMath text={question.statement} />
                    </div>
                  )}
                </>
              ) : (
                <p className={g.boardHint}>칸을 누르면 문제가 열려요.</p>
              )}
            </div>
            <div
              className={s.playDeck}
              data-covered={Boolean(feedback) || undefined}
            >
              <div
                className={s.playHint}
                data-hidden={state.phase !== "asking" || undefined}
              >
                <span className={s.hint}>
                  {question?.kind === "blank"
                    ? "빈칸에 맞는 낱말을 골라요"
                    : "이 문장이 맞는지 골라요"}
                </span>
                <button
                  type="button"
                  className={s.quiet}
                  disabled={state.phase !== "asking"}
                  onClick={() => pick(null)}
                >
                  아직 모르겠어요
                </button>
              </div>
              <div className={g.choices4} data-arcade-rect="answers">
                {question?.kind === "blank"
                  ? question.choices.map((word, i) => {
                      const look = blankState(i);
                      return (
                        <ArcadeChoice
                          key={`${word}-${i}`}
                          index={i}
                          state={look}
                          tag={tagOf(look)}
                          reaction={reactionOf(i)}
                          className={word.length > 5 ? g.wideChoice : undefined}
                          disabled={state.phase !== "asking"}
                          onPick={() => pick(i)}
                        >
                          <FadingMath text={word} />
                        </ArcadeChoice>
                      );
                    })
                  : question?.kind === "trap"
                    ? [true, false].map((value, i) => {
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
                      })
                    : null}
              </div>
              {question && feedback ? (
                <div className={s.playFeedback} data-arcade-rect="feedback">
                  <ArcadeWhy label="까닭">
                    <div className={s.said}>
                      {feedback.mark === "wrong" && feedback.pick !== null ? (
                        <span className={s.mine}>
                          내 답{" "}
                          <FadingMath
                            text={
                              question.kind === "blank" &&
                              typeof feedback.pick === "number"
                                ? question.choices[feedback.pick]!
                                : feedback.pick
                                  ? "맞다"
                                  : "틀리다"
                            }
                          />
                        </span>
                      ) : null}
                      <span className={s.right}>
                        정답{" "}
                        <FadingMath
                          text={
                            question.kind === "blank"
                              ? question.choices[question.answerIndex]!
                              : question.answer
                                ? "맞다"
                                : "틀리다"
                          }
                        />
                      </span>
                    </div>
                    <FadingMath text={question.why} />
                  </ArcadeWhy>
                  <ArcadeNext
                    buttonRef={backButton}
                    label="판으로 돌아가기"
                    onClick={close}
                  />
                </div>
              ) : null}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
