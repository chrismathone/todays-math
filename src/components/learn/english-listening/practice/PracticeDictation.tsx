"use client";

/**
 * 받아쓰기(D-166 · Hi-fi H1 final-4 · 5 · 6) — 대화 꼴. 지금 문장을 틀고, 맞는 글자만 앞으로 간다.
 *  - 틀린 글자는 그 칸에 빨간 글자로 남고 커서는 그 칸에 머문다 — 맞는 글자를 치면 파랑으로 바뀌어 다음 칸으로,
 *    Backspace 는 빨간 글자를 지운다(원장님 2026-12-11 — 0.4초 깜빡임은 못 알아채셨다).
 *  - 칠 자리는 같은 폭의 글자 칸이다(원장님 2026-12-11 · 기준 그림) — 지금 칸만 옅은 판 · 진한 밑줄 · 깜빡이는 커서.
 *    기본형의 미리 찍힌 낱말 · 문장 부호는 보통 글(본문 글꼴 · 보통 자간), 심화형은 문장 전체가 칠 자리라 부호까지 칸.
 *    쓰기 전 · 쓰는 중 · 다 쓴 뒤 · 지난 카드가 같은 꼴이라 카드 폭 · 높이 · 줄바꿈이 바뀌지 않는다.
 *    쓰기 전 칸에는 글자를 싣지 않는다.
 *  - Space 는 다시 재생(심화형도 낱말 사이는 저절로 건너간다).
 *  - Enter 는 두 번에 넘긴다 — 첫 Enter 는 문장 칸 안에 «한 번 더 누르면 넘깁니다», 글자를 치면 그 줄이 사라진다.
 *    [넘기기] 단추는 한 번에 넘긴다(폰).
 *  - 다 채우거나 넘기면 다음 문장 · 마지막이면 한 번에 보낸다(채점은 서버).
 * 빈칸 · 답은 서버가 준 지면(`run.dictation.sheet`) 그대로다 — 화면이 빈칸을 고르지 않는다.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import type { PracticeSource } from "./source";
import type { SegmentPlayer } from "./segmentPlayer";
import type {
  PracticeDictationPart,
  PracticeDictationResult,
  PracticeRunEvent,
  PracticeRunView,
} from "./types";
import { sameLetter } from "./dictationInput";
import { showSpeakers, speakerName } from "./labels";
import { Step } from "./parts";
import s from "./practice.module.css";

type Sheet = NonNullable<PracticeRunView["dictation"]>["sheet"][number];
type Submission = { index: number; answers?: string[]; skipped?: boolean };

/** 말풍선의 자리 — «M» 은 오른쪽(시안). M 이 없는 대화는 두 번째로 나온 화자를 오른쪽에. */
export function sideOf(speakers: readonly string[]) {
  const right = speakers.includes("M")
    ? "M"
    : ([...new Set(speakers)][1] ?? null);
  return (speaker: string) => (speaker === right ? "m" : "a");
}

/** 지면 조각을 낱말 묶음으로 — 빈칸과 붙은 부호(I'll · bike.)가 한 줄에서 갈라지지 않게 */
function wordsOf(parts: readonly PracticeDictationPart[]) {
  const words: PracticeDictationPart[][] = [];
  let word: PracticeDictationPart[] = [];
  const close = () => {
    if (word.length) words.push(word);
    word = [];
  };
  for (const part of parts) {
    if (part.kind === "blank") {
      word.push(part);
      continue;
    }
    for (const piece of part.text.split(/(\s+)/)) {
      if (!piece) continue;
      if (/^\s+$/.test(piece)) close();
      else word.push({ kind: "text", text: piece });
    }
  }
  close();
  return words;
}

type Mode =
  | { kind: "done"; skipped: boolean }
  | { kind: "current"; filled: number[]; slot: number; wrong: string | null }
  | { kind: "todo" };

type Cell = "fixed" | "empty" | "caret" | "bad" | "filled" | "typed" | "missed";
const CELL: Record<Cell, string> = {
  fixed: s.cellFixed!,
  empty: s.cellBlank!,
  caret: `${s.cellBlank} ${s.cellCaret}`,
  bad: `${s.cellBlank} ${s.cellBad}`,
  filled: `${s.cellBlank} ${s.cellOn}`,
  typed: `${s.cellBlank} ${s.cellOn}`,
  missed: `${s.cellBlank} ${s.cellMissed}`,
};

function Line({
  sheet,
  advanced,
  mode,
}: {
  sheet: Sheet;
  advanced: boolean;
  mode: Mode;
}) {
  const words = wordsOf(sheet.parts);
  const typed = mode.kind === "done" && !mode.skipped;
  // 칸 격자는 글자마다 따로라 화면 낭독기에는 한 줄로 따로 준다
  const spoken = sheet.parts
    .map((part) =>
      part.kind === "text"
        ? part.text
        : mode.kind === "done"
          ? (sheet.answers[part.slot] ?? "")
          : "빈칸",
    )
    .join("");
  return (
    <div
      className={`${s.dl} ${advanced ? s.deep : ""} ${typed && advanced ? s.dlTyped : ""}`}
      lang="en"
    >
      <span className={s.sr}>{spoken}</span>
      {words.map((word, w) => (
        <span key={w} className={s.word} aria-hidden="true">
          {word.map((part, p) => {
            // 기본형의 미리 찍힌 글은 보통 글 — 심화형은 부호까지 칸(원장님 2026-12-11)
            if (part.kind === "text" && !advanced)
              return (
                <span key={p} className={s.plain}>
                  {part.text}
                </span>
              );
            if (part.kind === "text")
              return Array.from(part.text, (ch, j) => (
                <span
                  key={`${p}-${j}`}
                  className={`${s.cell} ${CELL.fixed}`}
                  data-cell="fixed"
                >
                  {ch}
                </span>
              ));
            const answer = sheet.answers[part.slot] ?? "";
            const filled =
              mode.kind === "current" ? (mode.filled[part.slot] ?? 0) : 0;
            return (
              <span
                key={p}
                className={s.blank}
                data-typed={typed ? "true" : undefined}
              >
                {Array.from(answer, (letter, j) => {
                  const cell: Cell =
                    mode.kind === "done"
                      ? mode.skipped
                        ? "missed"
                        : "typed"
                      : mode.kind === "current" && j < filled
                        ? "filled"
                        : mode.kind === "current" &&
                            part.slot === mode.slot &&
                            j === filled
                          ? mode.wrong
                            ? "bad"
                            : "caret"
                          : "empty";
                  return (
                    <span
                      key={j}
                      className={`${s.cell} ${CELL[cell]}`}
                      data-cell={cell}
                    >
                      {cell === "bad" && mode.kind === "current" ? (
                        <span data-wrong-letter="true">{mode.wrong}</span>
                      ) : cell === "empty" || cell === "caret" ? null : (
                        letter
                      )}
                    </span>
                  );
                })}
              </span>
            );
          })}
        </span>
      ))}
    </div>
  );
}

export function PracticeDictation({
  header,
  run,
  player,
  source,
  send,
  alert,
}: {
  header: React.ReactNode;
  run: PracticeRunView;
  source: PracticeSource;
  player: SegmentPlayer;
  send: (event: PracticeRunEvent) => Promise<PracticeRunView | null>;
  alert: React.ReactNode;
}) {
  const dictation = run.dictation!;
  const sheet = dictation.sheet;
  const advanced = dictation.form === "advanced";
  const scored = sheet.filter((x) => x.answers.length > 0).map((x) => x.index);
  const side = sideOf(sheet.map((x) => x.speaker));
  const named = showSpeakers(sheet.map((x) => x.speaker));
  const [retry, setRetry] = useState(dictation.attempts > 0);
  const [cur, setCur] = useState<number | null>(scored[0] ?? null);
  const [filled, setFilled] = useState<number[]>([]);
  const [slot, setSlot] = useState(0);
  const [wrong, setWrong] = useState<string | null>(null);
  const [armed, setArmed] = useState(false);
  const [sent, setSent] = useState<Submission[]>([]);
  const [busy, setBusy] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const currentRef = useRef<HTMLDivElement>(null);

  const play = useCallback(
    (index: number) => {
      const time = run.sentenceTimes.find((t) => t.index === index);
      if (!time) return;
      player
        .play(
          source.setAudioUrl(run.setId, run.audio.assetId),
          time.startMs,
          time.endMs,
        )
        .done.catch(() => {});
    },
    [player, run.audio.assetId, run.sentenceTimes, run.setId, source],
  );

  // 문장이 지금이 되면 그 문장을 튼다 · 입력 칸에 초점
  useEffect(() => {
    if (retry || cur === null) return;
    play(cur);
    inputRef.current?.focus({ preventScroll: true });
    const bubble = currentRef.current;
    if (bubble && typeof bubble.scrollIntoView === "function")
      bubble.scrollIntoView({ block: "nearest" });
  }, [cur, retry, play]);

  const submit = useCallback(
    async (all: Submission[]) => {
      setBusy(true);
      player.stop();
      try {
        await send({
          type: "dictation",
          form: dictation.form,
          sentences: all,
        });
      } catch {
        // 까닭은 알림 줄
      } finally {
        setBusy(false);
      }
    },
    [dictation.form, player, send],
  );

  const advance = useCallback(
    (entry: Submission) => {
      const all = [...sent, entry];
      setSent(all);
      setFilled([]);
      setSlot(0);
      setArmed(false);
      setWrong(null);
      const next = scored.find((i) => i > entry.index);
      if (next === undefined) {
        setCur(null);
        void submit(all);
      } else setCur(next);
    },
    [scored, sent, submit],
  );

  const current = cur === null ? null : sheet.find((x) => x.index === cur)!;

  function letter(ch: string) {
    if (!current || busy) return;
    setArmed(false);
    const answer = current.answers[slot] ?? "";
    const at = filled[slot] ?? 0;
    const expected = answer[at];
    if (expected === undefined || !sameLetter(expected, ch)) {
      // 틀린 글자는 그 칸에 남는다 — 커서는 그대로
      setWrong(ch);
      return;
    }
    setWrong(null);
    const nextFilled = [...filled];
    nextFilled[slot] = at + 1;
    if (at + 1 < answer.length) {
      setFilled(nextFilled);
      return;
    }
    if (slot + 1 < current.answers.length) {
      setFilled(nextFilled);
      setSlot(slot + 1);
      return;
    }
    advance({ index: current.index, answers: [...current.answers] });
  }

  function skip() {
    if (!current || busy) return;
    advance({ index: current.index, skipped: true });
  }

  function onKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Backspace") {
      event.preventDefault();
      setWrong(null);
    } else if (event.key === " " || event.key === "Spacebar") {
      event.preventDefault();
      if (!event.repeat && cur !== null) play(cur);
    } else if (event.key === "Enter") {
      event.preventDefault();
      if (event.repeat) return;
      if (armed) skip();
      else setArmed(true);
    }
  }

  function onChange(event: React.ChangeEvent<HTMLInputElement>) {
    // 폰 자판은 keydown 이 «Unidentified» 라 글자는 여기서 받는다 · 칸은 늘 비워 둔다
    for (const ch of Array.from(event.target.value))
      if (!/\s/.test(ch)) letter(ch);
  }

  if (retry)
    return (
      <>
        {header}
        <Step>받아쓰기 · 다시</Step>
        <div className={s.grow} style={{ marginTop: 18 }}>
          <ScoreCard
            score={dictation.lastScore ?? 0}
            passMark={dictation.passMark}
            line={`합격선 ${dictation.passMark}점에 못 미쳐 이 문항을 다시 받아씁니다.`}
          />
        </div>
        {alert}
        <button
          type="button"
          className={`${s.btn} ${s.pri} ${s.wide} ${s.big} ${s.bottom}`}
          onClick={() => setRetry(false)}
        >
          다시 받아쓰기
        </button>
      </>
    );

  const done = new Map(sent.map((x) => [x.index, x]));
  const kbd = (key: string) => (
    <kbd className={s.kbd} aria-hidden="true">
      {key}
    </kbd>
  );
  return (
    <>
      {header}
      <Step>받아쓰기 · {advanced ? "심화형" : "기본형"}</Step>
      <div className={`${s.grow} ${s.chat}`}>
        {sheet.map((x) => {
          const isCurrent = x.index === cur;
          const finished = done.get(x.index);
          const mode: Mode = isCurrent
            ? { kind: "current", filled, slot, wrong }
            : finished ||
                x.answers.length === 0 ||
                cur === null ||
                x.index < cur
              ? { kind: "done", skipped: finished?.skipped === true }
              : { kind: "todo" };
          const where = side(x.speaker);
          return (
            <div
              key={x.index}
              ref={isCurrent ? currentRef : undefined}
              className={`${s.bub} ${where === "m" ? s.bubM : ""} ${
                isCurrent ? s.bubCur : mode.kind === "todo" ? s.bubTodo : ""
              }`}
              data-side={where}
              data-testid={
                isCurrent ? "dictation-current" : `dictation-${x.index}`
              }
            >
              {named || isCurrent ? (
                <span className={s.who}>
                  {[
                    named ? speakerName(x.speaker) : null,
                    isCurrent ? `${x.index + 1} / ${sheet.length}` : null,
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </span>
              ) : null}
              {isCurrent ? (
                <label className={s.typeLine}>
                  <input
                    ref={inputRef}
                    className={s.typeIn}
                    aria-label="받아쓰기 입력"
                    value=""
                    onChange={onChange}
                    onKeyDown={onKeyDown}
                    autoComplete="off"
                    autoCapitalize="off"
                    autoCorrect="off"
                    spellCheck={false}
                    enterKeyHint="next"
                  />
                  <Line sheet={x} advanced={advanced} mode={mode} />
                </label>
              ) : (
                <Line sheet={x} advanced={advanced} mode={mode} />
              )}
              {isCurrent ? (
                <>
                  {armed ? (
                    <p className={s.confirm} role="status">
                      한 번 더 누르면 넘깁니다
                    </p>
                  ) : null}
                  <div className={s.bact}>
                    <button
                      type="button"
                      className={`${s.btn} ${s.sm} ${s.line}`}
                      onMouseDown={(event) => event.preventDefault()}
                      onClick={() => play(x.index)}
                    >
                      다시 재생{kbd("Space")}
                    </button>
                    <button
                      type="button"
                      className={`${s.btn} ${s.sm} ${armed ? s.armed : ""}`}
                      onMouseDown={(event) => event.preventDefault()}
                      onClick={skip}
                    >
                      넘기기{kbd("Enter")}
                    </button>
                  </div>
                </>
              ) : null}
            </div>
          );
        })}
      </div>
      {alert}
      {cur === null && busy ? (
        <p className={s.listenNote} role="status">
          채점하는 중입니다.
        </p>
      ) : null}
      <p className={s.keys} aria-hidden="true">
        <span>
          <kbd>Space</kbd>다시 재생
        </span>
        <span>
          <kbd>Enter</kbd>
          {armed ? "넘기기 · 두 번" : "넘기기"}
        </span>
        <span>맞는 글자만 들어갑니다</span>
      </p>
    </>
  );
}

export function ScoreCard({
  score,
  passMark,
  line,
}: {
  score: number;
  passMark: number;
  line: string;
}) {
  const passed = score >= passMark;
  return (
    <div className={s.score}>
      <div className={s.scoreBig}>
        <b>{score}</b>
        <span>점</span>
        <span className={passed ? s.pass : s.fail}>
          {passed ? "합격" : "미달"}
        </span>
      </div>
      <div className={s.sbar} aria-hidden="true">
        <i style={{ width: `${score}%` }} />
        <em style={{ left: `${passMark}%` }} />
      </div>
      <div className={s.sleg} aria-hidden="true">
        <span style={{ left: 0 }}>0</span>
        <span style={{ left: `calc(${passMark}% - 26px)` }}>
          합격선 {passMark}
        </span>
        <span style={{ right: 0 }}>100</span>
      </div>
      <p className={s.scoreLine}>{line}</p>
    </div>
  );
}

/** 받아쓰기 끝(final-4 의 11) — 점수 · 합격선 · 문장별 보기 · 다음 문항 */
export function DictationEnd({
  header,
  result,
  script,
  alert,
  onNext,
}: {
  header: React.ReactNode;
  result: PracticeDictationResult;
  script: readonly { index: number; speaker: string; en: string }[];
  alert: React.ReactNode;
  onNext: () => void;
}) {
  const [open, setOpen] = useState(false);
  const named = showSpeakers(script.map((x) => x.speaker));
  const scored = result.sentences.filter((x) => x.scored);
  const skipped = scored.filter((x) => x.skipped).map((x) => x.index + 1);
  const line =
    `${result.scoredCount}문장 가운데 ${result.correctCount}문장` +
    (skipped.length
      ? ` · 넘긴 문장 ${skipped.length} (${skipped.join(" · ")}번)`
      : "");
  return (
    <>
      {header}
      <Step>받아쓰기 끝</Step>
      <div className={s.grow} style={{ marginTop: 18 }}>
        <ScoreCard
          score={result.score}
          passMark={result.passMark}
          line={line}
        />
        <button
          type="button"
          className={`${s.btn} ${s.wide}`}
          style={{ marginTop: 10 }}
          aria-expanded={open}
          onClick={() => setOpen(!open)}
        >
          문장별 보기
        </button>
        {open ? (
          <ol className={s.byline} aria-label="문장별 결과">
            {scored.map((x) => {
              const sentence = script.find((y) => y.index === x.index);
              return (
                <li key={x.index}>
                  {named && sentence ? (
                    <span className={s.spk}>
                      {speakerName(sentence.speaker)}
                    </span>
                  ) : null}
                  <span lang="en">{sentence?.en}</span>
                  <b
                    className={
                      x.correct ? s.markOk : x.skipped ? s.markSkip : s.markNo
                    }
                  >
                    {x.correct ? "맞음" : x.skipped ? "넘김" : "틀림"}
                  </b>
                </li>
              );
            })}
          </ol>
        ) : null}
      </div>
      {alert}
      <button
        type="button"
        className={`${s.btn} ${s.pri} ${s.wide} ${s.big} ${s.bottom}`}
        onClick={onNext}
      >
        다음 문항
      </button>
    </>
  );
}
