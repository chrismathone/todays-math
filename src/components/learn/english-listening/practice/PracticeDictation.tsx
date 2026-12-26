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
 *  - 다 채우거나 넘기면 다음 문장 · 마지막이면 한 번에 보낸다(채점은 서버). 보내는 중에는 다시 보내지 않고, 끝내 못 보내면
 *    친 것을 붙든 채 알림 + [다시 보내기](검토 F3).
 *  - 한 사건에 여러 글자(붙여넣기 · 자판 추천어 · 음성 입력 · 조합 확정)가 와도 한 글자씩 친 것과 같다(검토 F6).
 *  - 영문 밖 글자(한글 자판)는 칸에 남기지 않고 알림 한 줄(검토 F9 — 문구는 원장님께 묻는 중).
 *  - 입력 칸은 하나다 — 문장이 바뀌면 자리만 옮긴다(폰 자판이 내려갔다 올라오지 않게 · 검토 S8).
 *  - 수정안(`run.revised`)은 [다시 재생] · [넘기기] 단추와 Space · Enter 가 없다(원장님 2026-12-22) — 문장이 끝나면
 *    `REPEAT_GAP_MS` 쉬고 같은 문장을 다시 튼다. 맞히면 곧장 다음 문장 · 넘기기는 없다. 소리를 못 틀면 되풀이를 멈추고
 *    그때만 [다시 재생] 하나. 자리를 비워도(`REPEAT_IDLE_MS` 동안 입력 없음) 같은 꼴로 멈추고, 아무 키나 치면 이어진다.
 *  - 수정안은 한/영 키를 안 눌러도 된다 — 한글 자판으로 치면 조합이 끝나기를 기다리지 않고 한 타마다 같은 자리의 영문 키로
 *    판정한다(원장님 2026-12-22 «ㅁㄱㄱㅑㅍㄷㅇ 라고 쳐도 arrived» — 화면이 컴퓨터의 한/영 상태를 바꿀 수는 없다).
 * 빈칸 · 답은 서버가 준 지면(`run.dictation.sheet`) 그대로다 — 화면이 빈칸을 고르지 않는다.
 */
import { useCallback, useEffect, useId, useRef, useState } from "react";
import { realClock, type PracticeClock } from "./clock";
import { sendFailure, type PracticeSource } from "./source";
import type { SegmentPlayer } from "./segmentPlayer";
import type {
  PracticeDictationPart,
  PracticeDictationResult,
  PracticeRunView,
} from "./types";
import type { SendRun } from "./PracticeItemFlow";
import { hangulToKeys, sameLetter } from "./dictationInput";
import { showSpeakers, speakerName } from "./labels";
import { SpeedPicker, Step } from "./parts";
import type { PracticeSignals } from "./usePracticeSignals";
import { playWithSignals } from "./signalPlayback";
import s from "./practice.module.css";

/** 신호를 적지 않는 자리(흐름이 훅을 안 넘긴 때) */
const NO_SIGNALS: PracticeSignals = {
  begin() {},
  record() {},
  flush() {},
  exit() {},
};

type Sheet = NonNullable<PracticeRunView["dictation"]>["sheet"][number];
type Submission = { index: number; answers?: string[]; skipped?: boolean };

/** 영문 자판으로 칠 수 있는 글자 — 라틴 글자 · 숫자 · 부호. 그 밖(한글 등)은 칸에 넣지 않고 알린다(검토 F9) */
const TYPABLE = /^[\p{Script=Latin}\p{N}\p{P}\p{S}]$/u;
/** 칠 수 없는 글자(한글 자판 등) — 빈칸은 아니다 */
const isForeign = (ch: string) => !/\s/.test(ch) && !TYPABLE.test(ch);
/** 원장님 문구(검토 F9 · 2026-12-11) */
export const KEYBOARD_NOTICE = "영문 자판으로 바꿔 주세요.";
const DICTATION_FAILED = "받아쓰기를 보내지 못했습니다.";
/** 수정안 — 문장 끝에서 다시 틀 때까지 쉬는 틈(원장님 2026-12-22 «1~2초») */
export const REPEAT_GAP_MS = 1500;
/** 수정안 — 이만큼 아무것도 안 치면 되풀이를 멈춘다(2026-12-26 — 켜 둔 화면이 이틀 동안 같은 문장을 틀며 신호를 보냈다) */
export const REPEAT_IDLE_MS = 3 * 60_000;

/** 지금 문장의 자리 — 빈칸 · 빈칸마다 맞게 친 글자 수 · 그 칸의 빨간 글자 */
interface Cursor {
  slot: number;
  filled: number[];
  wrong: string | null;
}
const START: Cursor = { slot: 0, filled: [], wrong: null };

/** 글자 하나를 친다 — 맞는 글자만 앞으로, 틀린 글자는 그 칸에 남는다. 문장을 다 채웠으면 `complete` */
function typeLetter(
  answers: readonly string[],
  cursor: Cursor,
  ch: string,
): { cursor: Cursor; complete: boolean } {
  const answer = answers[cursor.slot] ?? "";
  const at = cursor.filled[cursor.slot] ?? 0;
  const expected = answer[at];
  if (expected === undefined || !sameLetter(expected, ch))
    return { cursor: { ...cursor, wrong: ch }, complete: false };
  const filled = [...cursor.filled];
  filled[cursor.slot] = at + 1;
  if (at + 1 < answer.length)
    return { cursor: { ...cursor, filled, wrong: null }, complete: false };
  if (cursor.slot + 1 < answers.length)
    return {
      cursor: { slot: cursor.slot + 1, filled, wrong: null },
      complete: false,
    };
  return { cursor: { ...cursor, filled, wrong: null }, complete: true };
}

/** 카드의 바탕색 두 가지 — «M» 이 한쪽, M 이 없는 대화는 두 번째로 나온 화자. 자리는 모두 가운데 한 줄이다. */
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
  onAudioFail,
  onFailed,
  clock = realClock,
  signals = NO_SIGNALS,
}: {
  header: React.ReactNode;
  run: PracticeRunView;
  /** 학생 신호(보고서 signals.md §5 — 문장 칸 · 키 · 지움 · Enter · 넘김 · 채움 · 문장 재생) */
  signals?: PracticeSignals;
  source: PracticeSource;
  player: SegmentPlayer;
  send: SendRun;
  alert: React.ReactNode;
  /** 문장을 못 틀었다 — 흐름이 까닭 한 줄을 낸다 */
  onAudioFail?: (reason: unknown) => void;
  /** 끝내 못 보냈다 — 흐름의 알림 줄(+ [다시 보내기]) · null 은 걷기 */
  onFailed?: (failed: { line: string; again?: () => void } | null) => void;
  /** 수정안의 되풀이 틈 — 시험은 손으로 미는 시계를 넣는다 */
  clock?: PracticeClock;
}) {
  const dictation = run.dictation!;
  const sheet = dictation.sheet;
  const advanced = dictation.form === "advanced";
  // 수정안은 한글 자판으로 쳐도 같은 자리의 영문 키로 받는다(원장님 2026-12-14) — 안내 줄 없이
  const convertHangul = run.revised === true || !!run.steps;
  /** 문제풀이 단계 — 이 받아쓰기 칸(«한 번 · 합격선까지 · 맞힐 때까지»를 칸이 정한다) */
  const block = run.steps?.block?.kind === "dictation" ? run.steps.block : null;
  // 수정안은 맞힐 때까지 지금 문장을 되풀이한다 — 단추 · Space · Enter 없이(원장님 2026-12-22)
  const repeat = run.revised === true || block?.until === "correct";
  const scored = sheet.filter((x) => x.answers.length > 0).map((x) => x.index);
  const side = sideOf(sheet.map((x) => x.speaker));
  const named = showSpeakers(sheet.map((x) => x.speaker));
  const [retry, setRetry] = useState(dictation.attempts > 0);
  const [cur, setCur] = useState<number | null>(scored[0] ?? null);
  // 지금 문장의 자리 — 한 사건 안의 여러 글자는 이어서 판정한다(그 렌더의 값을 쥔 채 견주지 않게 ref 를 같이 둔다)
  const [cursor, setCursorState] = useState<Cursor>(START);
  const cursorRef = useRef<Cursor>(START);
  const setCursor = (next: Cursor) => {
    cursorRef.current = next;
    setCursorState(next);
  };
  const { slot, filled, wrong } = cursor;
  const [foreign, setForeign] = useState(false);
  // 자판이 낱말을 조합하는 중(compositionstart ~ compositionend — 2차 F2-2)
  const composing = useRef(false);
  // 수정안 — 칸에 든 글을 영문 키로 푼 것 가운데 이미 판정한 몫(조합 중에도 한 타마다 판정하려고)
  const fed = useRef("");
  const [armed, setArmed] = useState(false);
  const [sent, setSent] = useState<Submission[]>([]);
  const sentRef = useRef<Submission[]>([]);
  const curRef = useRef<number | null>(cur);
  curRef.current = cur;
  // 보내는 중(마지막 문장을 보낸 뒤) — 겹친 사건이 두 번 보내지 않게(검토 F6)
  const submitting = useRef(false);
  const [busy, setBusy] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const inputId = useId();
  const chatRef = useRef<HTMLDivElement>(null);
  const currentRef = useRef<HTMLDivElement>(null);
  // 수정안 — 다시 틀기를 기다리는 틈(걷는 손) · 소리를 못 틀어 되풀이가 멈췄나
  const gap = useRef<(() => void) | null>(null);
  const [halted, setHalted] = useState(false);
  // 수정안 — 마지막으로 친 때(문장이 지금이 된 때부터) · 자리를 비워 멈췄나(소리를 못 틀어 멈춘 것과 가른다)
  const touchedAt = useRef(0);
  const idle = useRef(false);
  const stopGap = () => {
    gap.current?.();
    gap.current = null;
  };

  const play = useCallback(
    /** `auto` — 화면이 저절로 틀었다(문장이 지금이 된 때 · 수정안의 되풀이) · Space · 단추는 false */
    function again(index: number, auto = false) {
      gap.current?.();
      gap.current = null;
      const time = run.sentenceTimes.find((t) => t.index === index);
      if (!time) return;
      playWithSignals(
        signals,
        player,
        source.setAudioUrl(run.setId, run.audio.assetId),
        time.startMs,
        time.endMs,
        { s: index, auto },
      ).done.then(
        (finished) => {
          // 끝까지 들었고 아직 그 문장이면 쉬었다 다시 — 맞혀서 다음 문장으로 가면 이 재생은 멈춤(false)으로 온다
          if (!repeat || !finished) return;
          if (curRef.current !== index || submitting.current) return;
          if (clock.now() - touchedAt.current >= REPEAT_IDLE_MS) {
            idle.current = true;
            setHalted(true);
            return;
          }
          gap.current = clock.after(REPEAT_GAP_MS, () => {
            gap.current = null;
            if (curRef.current === index && !submitting.current)
              again(index, true);
          });
        },
        (reason: unknown) => {
          if (repeat) setHalted(true);
          onAudioFail?.(reason);
        },
      );
    },
    [
      clock,
      onAudioFail,
      player,
      repeat,
      run.audio.assetId,
      run.sentenceTimes,
      run.setId,
      signals,
      source,
    ],
  );

  // 화면을 떠나면 기다리던 다시 틀기도 걷는다
  useEffect(() => {
    const waiting = gap;
    return () => waiting.current?.();
  }, []);

  // 학생 신호 — 문장 칸이 지금이 됐다(문장 걸린 시간 · 첫 키 반응의 시작). 소리를 트는 효과보다 먼저
  useEffect(() => {
    if (retry || cur === null) return;
    // 이 효과는 흐름(부모)의 효과보다 먼저 돈다 — 판을 이어 열어 곧장 받아쓰기면 부모의 기록기가 아직 없다. 그래서 이 렌더의
    // 효과가 다 돈 뒤에 적고, 걸음도 여기서 한 번 더 연다(같은 걸음이면 기록기가 넘긴다)
    const at = cur;
    const round = dictation.attempts + 1;
    const form = dictation.form;
    queueMicrotask(() => {
      signals.begin("dictation", round);
      signals.record({ type: "dictStart", s: at, form });
    });
  }, [cur, retry, dictation.attempts, dictation.form, signals]);

  // 문장이 지금이 되면 그 문장을 튼다 · 하나뿐인 입력 칸을 그 말풍선 자리로 옮기고 초점(폰 자판이 그대로 남는다)
  useEffect(() => {
    if (retry) return;
    const box = inputRef.current;
    if (cur === null) {
      box?.blur();
      return;
    }
    touchedAt.current = clock.now();
    play(cur, true);
    const bubble = currentRef.current;
    if (box && bubble) box.style.top = `${bubble.offsetTop}px`;
    if (box && document.activeElement !== box)
      box.focus({ preventScroll: true });
    if (bubble && typeof bubble.scrollIntoView === "function")
      bubble.scrollIntoView({ block: "nearest" });
  }, [clock, cur, retry, play]);

  // 보낸 묶음은 붙든다 — 끝내 못 보내면 [다시 보내기]가 같은 묶음을 다시 보낸다(검토 F3)
  const submit = useCallback(
    async function deliver(all: Submission[]): Promise<void> {
      submitting.current = true;
      setBusy(true);
      onFailed?.(null);
      player.stop();
      try {
        await send(
          { type: "dictation", form: dictation.form, sentences: all },
          {
            from: run,
            quiet: true,
            retryConflict: true,
          },
        );
      } catch (reason) {
        onFailed?.(
          sendFailure(reason, DICTATION_FAILED, () => void deliver(all)),
        );
      } finally {
        submitting.current = false;
        setBusy(false);
      }
    },
    [dictation.form, onFailed, player, run, send],
  );

  const advance = useCallback(
    (entry: Submission) => {
      if (submitting.current || curRef.current !== entry.index) return;
      const all = [...sentRef.current, entry];
      sentRef.current = all;
      setSent(all);
      setCursor(START);
      setArmed(false);
      setForeign(false);
      setHalted(false);
      idle.current = false;
      stopGap();
      const next = scored.find((i) => i > entry.index);
      curRef.current = next ?? null;
      if (next === undefined) {
        setCur(null);
        void submit(all);
      } else setCur(next);
    },
    [scored, submit],
  );

  const current = cur === null ? null : sheet.find((x) => x.index === cur)!;

  /** 한 사건에 든 글자들 — 한 글자씩 친 것과 같게 이어서 판정한다 · 문장을 다 채우면 남은 글자는 버린다 */
  function letters(text: string) {
    if (!current || busy || submitting.current) return;
    let next = cursorRef.current;
    let foreignSeen = false;
    let typed = false;
    for (const ch of Array.from(convertHangul ? hangulToKeys(text) : text)) {
      if (/\s/.test(ch)) continue;
      if (isForeign(ch)) {
        foreignSeen = true;
        continue;
      }
      typed = true;
      const keySlot = next.slot;
      const keyPos = next.filled[keySlot] ?? 0;
      const step = typeLetter(current.answers, next, ch);
      next = step.cursor;
      // 학생 신호 — 키 하나(맞음 · 틀리면 그 자리의 바른 글자). 메모리에 넣기만 한다(키마다 네트워크 없음)
      const ok = step.cursor.wrong === null;
      const want = ok ? undefined : current.answers[keySlot]?.[keyPos];
      signals.record({
        type: "key",
        s: current.index,
        slot: keySlot,
        pos: keyPos,
        ch,
        ok,
        ...(want ? { want } : {}),
      });
      if (step.complete) {
        signals.record({ type: "done", s: current.index });
        advance({ index: current.index, answers: [...current.answers] });
        return;
      }
    }
    if (typed || foreignSeen) setArmed(false);
    setCursor(next);
    if (foreignSeen) setForeign(true);
    else if (typed) setForeign(false);
  }

  function skip(via: "enter" | "button") {
    if (!current || busy || submitting.current) return;
    // 학생 신호 — 넘긴 때의 커서(칸 · 그 칸에 들어간 글자 수)를 함께. `advance` 가 커서를 비우기 전에 읽는다(2F1)
    const at = cursorRef.current;
    signals.record({
      type: "skip",
      s: current.index,
      via,
      slot: at.slot,
      pos: at.filled[at.slot] ?? 0,
    });
    advance({ index: current.index, skipped: true });
  }

  /** 지움(Backspace · 조합 중 지움) — 빨간 글자를 걷는다. 학생 신호는 그 자리를 적는다 */
  function erase() {
    const at = cursorRef.current;
    if (cur !== null)
      signals.record({
        type: "erase",
        s: cur,
        slot: at.slot,
        pos: at.filled[at.slot] ?? 0,
      });
    setCursor({ ...at, wrong: null });
  }

  /** 학생이 무엇이든 쳤다 — 자리를 비워 멈춘 되풀이면 다시 잇는다 */
  function touch() {
    touchedAt.current = clock.now();
    if (!idle.current) return;
    idle.current = false;
    setHalted(false);
    if (cur !== null) play(cur, true);
  }

  function onKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    touch();
    // 조합 중의 키(Enter 로 낱말 확정 · Space · 지우기)는 자판의 것이다(2차 F2-2)
    if (composing.current || event.nativeEvent.isComposing) return;
    if (event.key === "Backspace") {
      event.preventDefault();
      erase();
    } else if (event.key === " " || event.key === "Spacebar") {
      event.preventDefault();
      // 수정안은 저절로 되풀이한다 — Space 로 다시 틀지 않는다
      if (!repeat && !event.repeat && cur !== null) play(cur);
    } else if (event.key === "Enter") {
      event.preventDefault();
      // 수정안은 넘기기가 없다 — 맞혀야 다음 문장
      if (repeat || event.repeat) return;
      if (armed) skip("enter");
      else {
        if (cur !== null) signals.record({ type: "enter", s: cur });
        setArmed(true);
      }
    }
  }

  /**
   * 수정안 — 칸에 든 글을 영문 키로 풀어 앞서 판정한 몫 뒤만 판정한다. 한글 조합은 키를 칠 때마다 키 줄이 뒤로 늘기만
   * 한다(딛 → 디디 · ㄱ → ㄳ 도 «e l e» → «e l e l» · «r» → «r t»). 조합 중 지움으로 줄면 빨간 글자를 걷는다.
   */
  function feed(value: string) {
    const keys = hangulToKeys(value);
    const before = fed.current;
    let same = 0;
    while (
      same < keys.length &&
      same < before.length &&
      keys[same] === before[same]
    )
      same++;
    fed.current = keys;
    if (keys.length > same) letters(keys.slice(same));
    else if (keys.length < before.length) erase();
  }

  /** 칸에 든 글자를 판정하고 칸을 비운다 */
  function take(box: HTMLInputElement) {
    const text = box.value;
    box.value = "";
    if (convertHangul) {
      feed(text);
      fed.current = "";
      return;
    }
    letters(text);
  }

  function onChange(event: React.ChangeEvent<HTMLInputElement>) {
    touch();
    // 조합 중(예측 자판 · 한글)에는 자판이 낱말을 통째로 다시 보낸다 — 확정 전에는 판정하지도 칸을 비우지도 않는다(2차 F2-2).
    // 영문 밖 글자(한글 조합)면 안내만 바로(F9)
    if (
      composing.current ||
      (event.nativeEvent as InputEvent).isComposing === true
    ) {
      // 수정안 — 한글 조합도 확정을 기다리지 않고 한 타마다(칸은 조합이 끝날 때 비운다)
      if (convertHangul) feed(event.target.value);
      else if (Array.from(event.target.value).some(isForeign)) setForeign(true);
      return;
    }
    // 폰 자판은 keydown 이 «Unidentified» 라 글자는 여기서 받는다 · 칸은 늘 비워 둔다
    take(event.target);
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
            line={
              block?.until === "correct"
                ? "다 맞을 때까지 받아씁니다."
                : `합격선 ${dictation.passMark}점에 못 미쳐 이 문항을 다시 받아씁니다.`
            }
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
      {convertHangul ? <SpeedPicker player={player} /> : null}
      <div ref={chatRef} className={`${s.grow} ${s.chat}`}>
        {/* 입력 칸은 하나 — 지금 말풍선의 자리로 옮겨 다닌다(말풍선의 글줄은 label 로 이 칸을 가리킨다) */}
        <input
          ref={inputRef}
          id={inputId}
          className={s.typeIn}
          aria-label="받아쓰기 입력"
          onChange={onChange}
          onKeyDown={onKeyDown}
          onCompositionStart={() => {
            composing.current = true;
          }}
          onCompositionEnd={(event) => {
            composing.current = false;
            take(event.currentTarget);
          }}
          readOnly={cur === null}
          autoComplete="off"
          autoCapitalize="off"
          autoCorrect="off"
          spellCheck={false}
          enterKeyHint="next"
        />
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
                <label className={s.typeLine} htmlFor={inputId}>
                  <Line sheet={x} advanced={advanced} mode={mode} />
                </label>
              ) : (
                <Line sheet={x} advanced={advanced} mode={mode} />
              )}
              {/* 수정안 — 해석을 처음부터(원장님 2026-12-14) */}
              {x.ko ? <p className={s.ko}>{x.ko}</p> : null}
              {isCurrent ? (
                <>
                  {foreign ? (
                    <p className={s.confirm} role="status">
                      {KEYBOARD_NOTICE}
                    </p>
                  ) : armed ? (
                    <p className={s.confirm} role="status">
                      한 번 더 누르면 넘깁니다
                    </p>
                  ) : null}
                  {repeat ? (
                    // 수정안 — 단추 없이 되풀이 · 소리를 못 틀었거나 자리를 비워 멈췄을 때만 다시 틀 단추
                    halted ? (
                      <div className={s.bact}>
                        <button
                          type="button"
                          className={`${s.btn} ${s.sm} ${s.line}`}
                          onMouseDown={(event) => event.preventDefault()}
                          onClick={() => {
                            player.unlock();
                            touchedAt.current = clock.now();
                            idle.current = false;
                            setHalted(false);
                            play(x.index);
                          }}
                        >
                          다시 재생
                        </button>
                      </div>
                    ) : null
                  ) : (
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
                        onClick={() => skip("button")}
                      >
                        넘기기{kbd("Enter")}
                      </button>
                    </div>
                  )}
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
        {repeat ? null : (
          <>
            <span>
              <kbd>Space</kbd>다시 재생
            </span>
            <span>
              <kbd>Enter</kbd>
              {armed ? "넘기기 · 두 번" : "넘기기"}
            </span>
          </>
        )}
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
  // 넓은 화면은 오른쪽 칸이 비므로 처음부터 펴 둔다(폰은 접힌 채 — 시안 그대로)
  const [open, setOpen] = useState(
    () => window.matchMedia?.("(min-width: 1200px)").matches ?? false,
  );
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
