"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import type { JourneyTheme } from "@/lib/math-explorers/journeyThemes";
import { streakWindowMs } from "@/lib/math-arcade/streak";
import {
  chosungAnswer,
  chosungNext,
  chosungOf,
  chosungStart,
  chosungSummary,
  chosungTargetMs,
} from "@/lib/math-arcade/chosung";
import { chosungCrumb } from "@/lib/math-arcade/chosungCrumb";
import type { ArcadeClozeItem, ArcadeSummary } from "@/lib/math-arcade/types";
import { MathText } from "@/components/math/MathText";
import { FadingMath } from "@/components/fading/FadingMath";
import { EnterKey } from "@/components/math-srs/AnswerKeyCaps";
import {
  ArcadeBand,
  ArcadeEffect,
  ArcadeNext,
  ArcadeStreak,
  ArcadeSubHeader,
  ArcadeWhy,
  countOf,
  type BandCell,
} from "./ArcadeParts";
import { RIGHT_PAUSE_MS } from "./TruthGame";
import { useAnswerTimer } from "./useAnswerTimer";
import s from "./arcade.module.css";
import g from "./games.module.css";

/**
 * B · 초성 빈칸 — 은행 빈칸 문장의 한글 낱말 하나를 초성 칸에 친다(§8.27). 입력은 기기 자판(«오늘의 기억» 빈칸 쓰기와 같다).
 * «확인»만 답을 내는 단추라 ⏎ 모양은 거기에만(§8.18). 칸 위에 보이지 않는 입력을 겹쳐 한글 조합을 기기에 맡긴다.
 */
export function ChosungGame({
  items,
  retryOnly = false,
  theme,
  grade,
  chapterTitle,
  onExit,
  onDone,
}: {
  items: ArcadeClozeItem[];
  retryOnly?: boolean;
  theme: JourneyTheme;
  grade: string;
  chapterTitle: string;
  onExit: () => void;
  onDone: (summary: ArcadeSummary) => void;
}) {
  const [state, setState] = useState(() => chosungStart(items, { retryOnly }));
  const [value, setValue] = useState("");
  const [focused, setFocused] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const nextButton = useRef<HTMLButtonElement>(null);
  const elapsed = useAnswerTimer(state.index);
  const item = state.items[state.index];
  const answer = state.phase === "feedback" ? state.answers.at(-1) : undefined;

  const sent = useRef(false);
  useEffect(() => {
    if (state.phase !== "done" || sent.current) return;
    sent.current = true;
    onDone(chosungSummary(state));
  }, [state, onDone]);
  useEffect(() => {
    if (answer?.mark === "right") {
      const timer = window.setTimeout(() => {
        setValue("");
        setState((now) => chosungNext(now));
      }, RIGHT_PAUSE_MS);
      return () => window.clearTimeout(timer);
    }
    if (answer) nextButton.current?.focus();
  }, [answer]);
  useEffect(() => {
    if (state.phase === "asking") input.current?.focus();
  }, [state.index, state.phase]);

  if (!item) return null;
  const crumb = chosungCrumb(grade, chapterTitle, item.accepted);
  const hints = chosungOf(item.answer);
  // 인정 답 가운데 가장 긴 것(띄어 쓴 그대로)도 칠 수 있게 — «세 변이 같은 삼각형» 같은 답이 있다
  const inputLimit =
    Math.max(hints.length, ...item.accepted.map((each) => [...each].length)) +
    4;
  const typed = [...value];
  // 맞으면 정답 낱말을 초록 칸에, 틀리면 내가 쓴 글을 빨간 칸에(정답은 아래 «맞는 낱말»에) — 정답을 빨갛게 칠하지 않는다.
  const shown = !answer
    ? typed
    : answer.mark === "right"
      ? [...item.answer]
      : [...(answer.input ?? "")];
  const boxes = Math.max(hints.length, shown.length);
  const cellState = (i: number) => {
    if (answer) {
      if (answer.mark === "right") return "ok";
      return i < shown.length ? "no" : "hint";
    }
    if (i < typed.length) return "typed";
    return focused && i === typed.length ? "next" : "hint";
  };
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!value.trim() || state.phase !== "asking") return;
    setState((now) => chosungAnswer(now, value, elapsed()));
  };
  const giveUp = () => setState((now) => chosungAnswer(now, null, elapsed()));
  const next = () => {
    setValue("");
    setState((now) => chosungNext(now));
  };
  const cells: BandCell[] = state.items.map((_, i) =>
    i < state.answers.length
      ? state.answers[i]!.mark
      : i === state.index
        ? "now"
        : "todo",
  );

  return (
    <div className={s.screen} data-student-practice="true">
      <ArcadeSubHeader back="그만하기" onBack={onExit} crumb={crumb} />
      <section className={s.sheet} aria-label="초성 빈칸">
        <ArcadeBand
          theme={theme}
          title={retryOnly ? "초성 · 틀린 것만" : "초성 빈칸"}
          count={countOf(state.index + 1, state.items.length, "낱말")}
          cells={cells}
          riderAt={(state.index + 0.5) / state.items.length}
          stripLabel="낱말마다 첫 답"
        />
        <div className={s.sheetBody}>
          <ArcadeStreak
            windowMs={streakWindowMs(chosungTargetMs(item))}
            running={state.phase === "asking"}
            resetKey={state.index}
            streak={state.streak}
            grew={state.grew}
            unit="낱말"
          />
          {item.label ? (
            <div className={s.chipRow}>
              <span className={s.chip}>개념</span>
              <span className={s.chipLabel}>
                <MathText text={item.label} />
              </span>
            </div>
          ) : null}
          <form onSubmit={submit}>
            <div className={g.sentence}>
              <FadingMath text={item.before} />
              <span className={g.cells}>
                {Array.from({ length: boxes }, (_, i) => (
                  <span
                    key={i}
                    className={g.cellBox}
                    data-cell={cellState(i)}
                    aria-hidden="true"
                  >
                    {shown[i] ?? hints[i] ?? ""}
                  </span>
                ))}
                {answer && answer.mark !== "pass" ? (
                  <ArcadeEffect kind={answer.mark} />
                ) : null}
                {state.phase === "asking" ? (
                  <input
                    ref={input}
                    className={g.input}
                    value={value}
                    onChange={(event) => setValue(event.target.value)}
                    onFocus={() => setFocused(true)}
                    onBlur={() => setFocused(false)}
                    aria-label={`빈칸 — 초성 ${hints.join(" ")}`}
                    autoComplete="off"
                    autoCorrect="off"
                    autoCapitalize="off"
                    spellCheck={false}
                    enterKeyHint="done"
                    lang="ko"
                    maxLength={inputLimit}
                  />
                ) : null}
              </span>
              <FadingMath text={item.after} />
            </div>
            {state.phase === "asking" ? (
              <>
                <div className={g.inputRow}>
                  <span className={s.hint}>초성에 맞는 낱말을 써요</span>
                  <button type="button" className={s.quiet} onClick={giveUp}>
                    아직 모르겠어요
                  </button>
                </div>
                <div className={g.submit}>
                  <button
                    type="submit"
                    className={s.button}
                    aria-keyshortcuts="Enter"
                    disabled={!value.trim()}
                  >
                    <span>확인</span>
                    <EnterKey />
                  </button>
                </div>
              </>
            ) : null}
          </form>
          {answer && answer.mark !== "right" ? (
            <>
              <ArcadeWhy label={answer.input ? "맞는 낱말" : "이 칸의 낱말"}>
                <b>{item.answer}</b>
              </ArcadeWhy>
              <ArcadeNext
                buttonRef={nextButton}
                label={
                  state.index + 1 < state.items.length
                    ? "다음 낱말"
                    : "결과 보기"
                }
                onClick={next}
              />
            </>
          ) : null}
        </div>
      </section>
    </div>
  );
}
