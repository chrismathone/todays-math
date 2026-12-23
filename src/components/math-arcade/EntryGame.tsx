"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from "react";
import type { JourneyTheme } from "@/lib/math-explorers/journeyThemes";
import {
  entryAnswer,
  entryNext,
  entryStart,
  entrySummary,
  type EntryItem,
} from "@/lib/math-arcade/entry";
import { ARCADE_GAMES, type ArcadeSummary } from "@/lib/math-arcade/types";
import { svgDataUrl } from "@/lib/svgDataUrl";
import { FadingMath } from "@/components/fading/FadingMath";
import { EnterKey } from "@/components/math-srs/AnswerKeyCaps";
import { useAnswerKeys } from "@/components/math-srs/useAnswerKeys";
import {
  ArcadeBand,
  ArcadeChoice,
  ArcadeNext,
  ArcadeSubHeader,
  ArcadeWhy,
  StreakBadge,
  countOf,
  type BandCell,
} from "./ArcadeParts";
import { RIGHT_PAUSE_MS } from "./TruthGame";
import { useArcadeRoundSounds, useArcadeState } from "./useArcadeRound";
import { useAnswerTimer } from "./useAnswerTimer";
import s from "./arcade.module.css";
import e from "./entry.module.css";

const ASK = {
  choice: "종이에 풀고 답을 골라요. 시간 제한은 없어요.",
  drill: "종이에 풀고 답을 써요. 시간 제한은 없어요.",
  example: "조건에 맞는 답은 여러 가지일 수 있어요.",
};

/** 폰의 반 폭 단추에 안 들어가는 보기가 있는가 — 보이는 글자 수로 어림한다. */
const wideChoices = (choices: readonly string[]) =>
  choices.some(
    (choice) =>
      choice
        .replace(/\\(?:frac|sqrt|quad|mathrm|,)/g, "")
        .replace(/[{}$^\s]/g, "").length > 6,
  );

/**
 * G · 유형 계산, H · 예·반례 쓰기 — 답을 직접 쓰는 두 게임이 같은 화면을 쓴다.
 * 시간 막대가 없다(종이에 푸는 문항이다). 틀리면 정답과 푸는 길을 보고 스스로 넘긴다.
 */
export function EntryGame({
  game,
  items,
  spare,
  retryOnly = false,
  theme,
  crumb,
  onExit,
  onDone,
}: {
  game: "drill" | "example";
  items: EntryItem[];
  /** 틀린 유형을 다시 물을 때 쓰는 재료 전부. */
  spare?: readonly EntryItem[];
  retryOnly?: boolean;
  theme: JourneyTheme;
  crumb: string;
  onExit: () => void;
  onDone: (summary: ArcadeSummary) => void;
}) {
  const [state, commit] = useArcadeState(() =>
    entryStart(items, { retryOnly }),
  );
  const { gesture, answer: answerSound, cue } = useArcadeRoundSounds();
  const [values, setValues] = useState<string[]>([]);
  const scope = useRef<HTMLDivElement>(null);
  const firstInput = useRef<HTMLInputElement>(null);
  const problem = useRef<HTMLDivElement>(null);
  const body = useRef<HTMLFormElement>(null);
  const kind = useRef<HTMLSpanElement>(null);
  const nextButton = useRef<HTMLButtonElement>(null);
  useAnswerKeys(scope);
  const elapsed = useAnswerTimer(state.index);
  const item = state.items[state.index];
  const answer = state.phase === "feedback" ? state.answers.at(-1) : undefined;
  const missed = answer && answer.mark !== "right";
  const { name, unit } = ARCADE_GAMES[game];

  const next = useCallback(() => {
    setValues([]);
    if (commit((now) => entryNext(now, spare))?.next.phase === "done")
      cue("complete", "end");
  }, [commit, cue, spare]);

  const sent = useRef(false);
  useEffect(() => {
    if (state.phase !== "done" || sent.current) return;
    sent.current = true;
    onDone(entrySummary(game, state));
  }, [game, state, onDone]);
  useEffect(() => {
    if (answer?.mark === "right") {
      const timer = window.setTimeout(next, RIGHT_PAUSE_MS);
      return () => window.clearTimeout(timer);
    }
    if (!answer) return;
    // 풀이가 길면 판이 넘친다 — 문제 첫머리보다 풀이가 먼저 보이게 끝으로
    body.current?.scrollTo?.({ top: body.current.scrollHeight });
    nextButton.current?.focus({ preventScroll: true });
  }, [answer, next]);
  useEffect(() => {
    if (state.phase !== "asking") return;
    problem.current?.scrollTo?.({ top: 0 });
    (firstInput.current ?? kind.current)?.focus({ preventScroll: true });
  }, [state.index, state.phase]);

  if (!item) return null;
  const given = item.fields.map((_, i) => values[i] ?? "");
  const pick = (picked: string[] | null) => {
    gesture();
    const result = commit((now) => entryAnswer(now, picked, elapsed()));
    if (!result || result.next.phase !== "feedback") return;
    answerSound(
      result.next.answers.at(-1)!.mark,
      "answer:" + result.previous.index,
      result.previous.streak,
      result.next.streak,
    );
  };
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!item.choices) pick(given);
  };
  const write = (at: number, value: string) => {
    setValues(given.map((each, i) => (i === at ? value : each)));
    commit((now) => (now.notice ? { ...now, notice: null } : now));
  };
  const cells: BandCell[] = state.items.map((_, i) =>
    i < state.answers.length
      ? state.answers[i]!.mark
      : i === state.index
        ? "now"
        : "todo",
  );
  const choiceState = (index: number) => {
    if (!answer) return "base";
    if (item.choices![index] === item.correct) return "ok";
    return answer.given?.[0] === String(index) ? "no" : "rest";
  };

  return (
    <div className={s.screen} ref={scope}>
      <ArcadeSubHeader back="그만하기" onBack={onExit} crumb={crumb} />
      <section className={s.sheet} data-arcade-rect="frame" aria-label={name}>
        <ArcadeBand
          theme={theme}
          title={retryOnly ? `${name} · 틀린 것만` : name}
          count={countOf(state.index + 1, state.items.length, unit)}
          cells={cells}
          riderAt={(state.index + 0.5) / state.items.length}
          stripLabel="문제마다 첫 답"
        />
        <form
          ref={body}
          className={e.body}
          data-missed={missed || undefined}
          onSubmit={submit}
        >
          <div className={e.top}>
            <span ref={kind} className={s.chip} tabIndex={-1}>
              <FadingMath text={item.label} />
            </span>
            <StreakBadge streak={state.streak} unit={unit} grew={state.grew} />
          </div>
          <div
            ref={problem}
            className={e.problem}
            data-arcade-rect="problem"
            tabIndex={0}
          >
            {item.lines.map((line, i) => (
              <div key={i} className={line.formula ? e.formula : e.line}>
                <FadingMath text={line.text} />
              </div>
            ))}
            {item.svg ? (
              // eslint-disable-next-line @next/next/no-img-element -- 문항의 그림(글 안에 든 SVG)
              <img
                className={e.figure}
                src={svgDataUrl(item.svg)}
                alt="문제의 그림"
              />
            ) : null}
          </div>
          <div className={e.deck}>
            {missed ? null : (
              <div className={e.hintRow}>
                <span
                  className={s.hint}
                  role="status"
                  data-notice={state.notice ? true : undefined}
                >
                  {answer
                    ? "맞았어요"
                    : (state.notice ?? ASK[item.choices ? "choice" : game])}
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
            )}
            {item.choices ? (
              <div
                className={e.choices}
                data-wide={wideChoices(item.choices) || undefined}
                data-arcade-rect="answers"
              >
                {item.choices.map((choice, i) => (
                  <ArcadeChoice
                    key={`${item.id}:${i}`}
                    index={i}
                    state={choiceState(i)}
                    disabled={state.phase !== "asking"}
                    onPick={() => pick([String(i)])}
                    className={e.choice}
                  >
                    <FadingMath text={choice} />
                  </ArcadeChoice>
                ))}
              </div>
            ) : missed && !answer.given ? null : (
              <div className={e.entry} data-arcade-rect="answers">
                {item.fields.map((field, i) => (
                  <label key={`${item.id}:${i}`} className={e.field}>
                    <span>{field.label}</span>
                    <input
                      ref={i === 0 ? firstInput : undefined}
                      className={e.input}
                      data-mark={answer?.mark}
                      value={given[i]}
                      onChange={(event) => write(i, event.target.value)}
                      readOnly={state.phase !== "asking"}
                      inputMode="text"
                      autoComplete="off"
                      autoCorrect="off"
                      autoCapitalize="off"
                      spellCheck={false}
                      enterKeyHint="done"
                      maxLength={16}
                    />
                    {field.unit ? <span>{field.unit}</span> : null}
                  </label>
                ))}
                {missed ? null : (
                  <button
                    type="submit"
                    className={`${s.button} ${e.submit}`}
                    aria-keyshortcuts="Enter"
                    disabled={
                      state.phase !== "asking" ||
                      given.some((each) => !each.trim())
                    }
                  >
                    <span>확인</span>
                    <EnterKey />
                  </button>
                )}
              </div>
            )}
            {missed ? (
              <div className={e.feedback} data-arcade-rect="feedback">
                <ArcadeWhy
                  label={game === "drill" ? "정답과 푸는 길" : "맞는 예와 까닭"}
                >
                  <b className={e.correct}>
                    <FadingMath text={item.correct} />
                  </b>
                  <FadingMath text={item.why} />
                  {item.concept ? (
                    <span className={e.concept}>
                      <b>
                        개념 · <FadingMath text={item.concept.term} />
                      </b>{" "}
                      <FadingMath text={item.concept.text} />
                    </span>
                  ) : null}
                </ArcadeWhy>
                <ArcadeNext
                  buttonRef={nextButton}
                  label={
                    state.index + 1 < state.items.length
                      ? "다음 문제"
                      : "결과 보기"
                  }
                  onClick={next}
                />
              </div>
            ) : null}
          </div>
        </form>
      </section>
    </div>
  );
}
