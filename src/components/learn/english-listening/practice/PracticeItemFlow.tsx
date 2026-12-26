"use client";

/**
 * 한 문항의 흐름(D-166 · Hi-fi H1) — 듣기 → 문제 → 맞으면 받아쓰기 · 틀리면 «틀렸습니다» → 문장 다시 듣기 → 문제.
 * 차례는 서버가 지킨다 — 화면은 받은 판(`PracticeRunView.phase`)대로 그리고, 사건을 보낸 뒤 돌아온 판으로 갈아 끼운다.
 * 선생님이 문제풀이 단계를 짠 과제(원장님 2026-12-22 · `run.steps`)는 지금 칸(`steps.block`)대로 그리고 `next` 로 마친다.
 *
 * 보내기가 실패하면(검토 F1 · F2 · F3 — 원장님 «heard 전송 실패는 다시 보낸다»를 전송 전부로) 망 · 5xx 는 같은 판 번호로
 * 1 · 2 · 4초 뒤 다시, 엇갈리면(CONFLICT) 다시 읽어 그 사건이 들어갔는지 본다. 그래도 안 되면 그 자리의 알림 + [다시 보내기].
 * 음원을 못 틀면(검토 B2) 까닭 한 줄 — 듣기는 [다시 듣기](같은 구간) · 막혔으면 «듣기 시작».
 */
import { useCallback, useEffect, useId, useRef, useState } from "react";
import {
  isConflict,
  playFailure,
  practiceErrorLine,
  PracticeSourceError,
  RESEND_DELAYS_MS,
  sendFailure,
  transientFailure,
  type PracticeSource,
} from "./source";
import type { SegmentPlayer } from "./segmentPlayer";
import { realClock, type PracticeClock } from "./clock";
import type {
  PracticeDictationForm,
  PracticeItemRecord,
  PracticeRunEvent,
  PracticeRunView,
} from "./types";
import {
  AlertLine,
  Choices,
  Dots,
  ListenRing,
  SpeedPicker,
  SolveHeader,
  Step,
  stemText,
} from "./parts";
import { nativeCount, showSpeakers, speakerName } from "./labels";
import { DictationEnd, PracticeDictation } from "./PracticeDictation";
import {
  ItemExplain,
  NEXT_LABEL,
  relistenNote,
  WholeRelisten,
  WrongNotice,
} from "./PracticeBlocks";
import { usePracticeSignals } from "./usePracticeSignals";
import {
  eventFailStatus,
  NO_SIGNAL_TRANSPORT,
  playWithSignals,
} from "./signalPlayback";
import type { PracticeSignalStep } from "@/contracts/listeningPracticeSignals.contract";
import s from "./practice.module.css";

/**
 * 판의 걸음(학생 신호 — 계약 `PRACTICE_SIGNAL_STEPS`) — 듣기 1 · 문제 n(= 틀린 수 + 1) · 다시 듣기 n(판의 라운드) ·
 * 받아쓰기 n(= 낸 횟수 + 1). 문제풀이 단계의 안내 · 해설 칸(다시 듣기가 없는 칸)은 앞 걸음 그대로.
 */
function signalStepOf(
  run: PracticeRunView | null,
): [PracticeSignalStep, number] | null {
  if (!run) return null;
  if (run.phase === "listen") return ["listen", 1];
  if (run.phase === "question") return ["question", run.wrongCount + 1];
  if (run.phase === "practice" && run.practice)
    return ["practice", Math.max(1, run.practice.round)];
  if (run.phase === "dictation" && run.dictation)
    return ["dictation", run.dictation.attempts + 1];
  return null;
}

export interface SessionItem {
  setId: string;
  itemId: string;
  number: number;
  /** 유형(회차 끝의 «유형별») — 모르면 «unknown» */
  type?: string;
}

export interface SessionSpec {
  mode: "self" | "homework" | "wrong";
  /** «2026 봄 · 중2 · 실제 기출» */
  title: string;
  items: SessionItem[];
  form?: PracticeDictationForm;
  homeworkId?: string;
  homeworkDate?: string;
  fromExamId?: string;
  /** 수정안(원장님 2026-12-14 · 학생은 2026-12-22 부터 늘) — 듣는 동안 문제 · 틀리면 곧장 받아쓰기(해석) · 기본형만 */
  revised?: boolean;
  /** 과제에 다시 듣기 칸이 없다(문제풀이 단계) — 끝 화면이 «다시 들은 횟수 0번»을 보이지 않는다 */
  noRelisten?: boolean;
  /** 시연 전용 — 머리에 «수정안» 표를 단다(시연이 옛 흐름과 나란히 보일 때). 학생 화면은 제 표(숙제 · 틀린 문항)만 */
  revisedLabel?: boolean;
}

const LISTENED_RETRIES = 5;
/** «저절로» 넘어갈 때 문장 사이 쉼(원장님 2026-12-11) */
export const RELISTEN_GAP_MS = 800;
const HEARD_FAILED = "들은 문장을 저장하지 못했습니다.";
const LISTENED_FAILED = "들은 것을 저장하지 못했습니다.";

export interface SendOptions {
  /** 알림 줄을 내지 않는다(부르는 쪽이 그 자리의 알림을 낸다) */
  quiet?: boolean;
  /** 엇갈림(CONFLICT) 뒤 다시 읽은 판에 이 사건이 이미 들어갔나 — 응답만 잃은 앞 전송 */
  landed?: (view: PracticeRunView) => boolean;
  /** 이르면(TOO_EARLY) 1초 뒤 다시 */
  retryEarly?: boolean;
  /** 들어가지 않은 채 엇갈렸으면 1초 뒤 새 번호로 다시 */
  retryConflict?: boolean;
  /** 최초 전송과 수동 재전송이 같은 자리에서만 일어나게 한다. */
  from: PracticeRunView;
}
export type SendRun = (
  event: PracticeRunEvent,
  options: SendOptions,
) => Promise<PracticeRunView | null>;

/** 끝내 못 보낸 사건의 알림 — 다시 보내 볼 만하면 [다시 보내기] */
type Failed = { line: string; again?: () => void };

/** 다른 사건으로 판 번호가 올라도, 같은 문항의 같은 자리에만 다시 쓸 수 있다. */
function samePosition(
  from: PracticeRunView,
  now: PracticeRunView,
  type: PracticeRunEvent["type"],
) {
  if (from.runId !== now.runId || from.steps?.turn !== now.steps?.turn)
    return false;
  // 함께 보기에서 답을 보내는 동안 듣기만 끝났으면 같은 풀이 차례다.
  const listeningEnded =
    type === "answer" && from.phase === "listen" && now.phase === "question";
  return (
    (from.phase === now.phase || listeningEnded) &&
    from.answers.length === now.answers.length &&
    from.practice?.round === now.practice?.round &&
    from.dictation?.attempts === now.dictation?.attempts
  );
}

function samePractice(from: PracticeRunView, now: PracticeRunView | null) {
  return (
    now?.phase === "practice" &&
    !!now.practice &&
    samePosition(from, now, "heard")
  );
}

/** «저절로» — 다 들으면 멈추고, 마지막 문장에서는 처음 놓친 문장으로 돌아간다. */
function nextSentence(view: PracticeRunView, at: number) {
  if (view.relistenAdvance !== "auto" || !view.practice) return;
  const count = view.sentenceTimes.length;
  const heard = view.practice.heard;
  const first = view.sentenceTimes.findIndex((_, i) => !heard.includes(i));
  if (first < 0) return;
  return at + 1 < count ? at + 1 : first;
}

/** 그 자리(회차 음원 안의 ms)가 든 문장의 처음 — 첫 문장 앞이면 문항 구간의 처음 */
function sentenceStart(view: PracticeRunView, at: number): number {
  return Math.max(
    view.audio.startMs,
    ...view.sentenceTimes.filter((t) => t.startMs <= at).map((t) => t.startMs),
  );
}

export function PracticeItemFlow({
  source,
  player,
  spec,
  index,
  onExit,
  onDone,
  clock = realClock,
}: {
  source: PracticeSource;
  player: SegmentPlayer;
  clock?: PracticeClock;
  spec: SessionSpec;
  index: number;
  onExit: () => void;
  /** 문항을 끝냈다(그 판의 기록 — 판을 열지 못해 넘기면 null) */
  onDone: (record: PracticeItemRecord | null) => void;
}) {
  const item = spec.items[index]!;
  const name = useId();
  const [run, setRun] = useState<PracticeRunView | null>(null);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState<number | null>(null);
  const [wrongIntro, setWrongIntro] = useState(false);
  const [cursor, setCursor] = useState(0);
  // 다시 듣기에서 지금 틀고 있는 문장(끝나거나 다른 문장으로 옮기면 null) — 안내 줄이 «끝났는가»를 본다
  const [playingAt, setPlayingAt] = useState<number | null>(null);
  const playToken = useRef(0);
  const [remaining, setRemaining] = useState<number | null>(null);
  const [blocked, setBlocked] = useState(false);
  // 듣기의 음원을 못 틀었다(검토 B2) — 까닭 한 줄과 [다시 듣기]를 둘지 · 밖에서 멈췄으면 이어 들을 자리(2차 F2-1)
  const [listenTrouble, setListenTrouble] = useState<{
    line: string;
    retry: boolean;
    resumeAt?: number;
  } | null>(null);
  // 듣기에서 어디까지 틀었나(회차 음원 안의 ms) — 밖에서 멈추면 그 문장 처음부터 잇는다
  const listenedTo = useRef(0);
  const [failed, setFailed] = useState<Failed | null>(null);
  const [busy, setBusy] = useState(false);
  const sectionRef = useRef<HTMLElement>(null);
  // 사건은 늘 «방금 받은 판»의 번호로 보낸다 — 판을 바꾸는 곳은 `apply` 하나
  const runRef = useRef<PracticeRunView | null>(null);
  const apply = useCallback((view: PracticeRunView) => {
    const current = runRef.current;
    if (current?.runId === view.runId && current.revision > view.revision)
      return current;
    runRef.current = view;
    setRun(view);
    return view;
  }, []);
  // 학생 신호(보고서 signals.md §5) — 운영 원천만(판 id 가 서버의 것). 판을 연 때 이미 사건이 든 판이면 «이어 하기»
  const [resumed, setResumed] = useState(false);
  const signals = usePracticeSignals(
    source.signals && run
      ? { kind: "run", id: run.runId, resume: resumed }
      : null,
    source.signals ?? NO_SIGNAL_TRANSPORT,
  );
  const signalStep = signalStepOf(run);
  const signalStepKey = signalStep ? signalStep.join(":") : null;
  useEffect(() => {
    if (!signalStepKey) return;
    const [step, round] = signalStepKey.split(":") as [
      PracticeSignalStep,
      string,
    ];
    signals.begin(step, Number(round));
  }, [signalStepKey, signals]);
  const alive = useRef(true);
  // 실전에서 틀린 문항의 판은 다시 듣기부터 열린다(연습 서버 4차 · 최종 17) — 그때는 «틀렸습니다» 없이 첫 문장을 튼다
  const openAtRelisten = useRef(false);
  // «저절로»(판의 relistenAdvance — 시험 · 숙제를 만들 때 고른 값)일 때 다음 문장으로 넘길 기다림 — 손으로 옮기면 걷는다
  const chain = useRef<(() => void) | null>(null);
  const dropChain = useCallback(() => {
    chain.current?.();
    chain.current = null;
  }, []);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      dropChain();
      player.stop();
    };
  }, [player, dropChain]);

  // 판을 연다 — 열린 판이 있으면 서버가 그 판을 돌려준다
  useEffect(() => {
    // 문항마다 새로 선다(부르는 쪽이 문항으로 key 를 준다) — 판을 비우는 일은 없다
    let cancelled = false;
    source
      .startRun({
        setId: item.setId,
        itemId: item.itemId,
        ...(spec.homeworkId
          ? { homeworkId: spec.homeworkId, homeworkDate: spec.homeworkDate }
          : { dictationForm: spec.form ?? "basic" }),
        ...(spec.fromExamId ? { fromExamId: spec.fromExamId } : {}),
        ...(spec.revised ? { revised: true } : {}),
      })
      .then(
        (view) => {
          if (cancelled) return;
          // 판 번호는 1 에서 시작해 사건마다 오른다 — 1 이 아니면 앞서 연 판을 이어 연 것
          setResumed(view.revision > 1);
          apply(view);
          const fresh =
            view.phase === "practice" &&
            (view.practice?.heard.length ?? 0) === 0;
          const direct =
            fresh && spec.mode === "wrong" && view.answers.length === 0;
          openAtRelisten.current = direct && !view.steps;
          // 문제풀이 단계의 틀림 안내는 제 칸이 따로 있다
          setWrongIntro(fresh && !direct && !view.steps);
        },
        (reason: unknown) => {
          if (!cancelled) setError(practiceErrorLine(reason));
        },
      );
    return () => {
      cancelled = true;
    };
  }, [
    apply,
    source,
    item.setId,
    item.itemId,
    spec.homeworkId,
    spec.homeworkDate,
    spec.form,
    spec.fromExamId,
    spec.mode,
    spec.revised,
  ]);

  const pause = useCallback(
    (ms: number) => new Promise<void>((resolve) => clock.after(ms, resolve)),
    [clock],
  );

  /**
   * 첫 사건의 자리를 지킨다. 망 · 5xx 는 1 · 2 · 4초 뒤, 엇갈림은 다시 읽은 판 번호로 보낸다.
   * 엇갈리면(CONFLICT) 다시 읽어 그 사건이 들어갔는지(`landed`) 본다 — 응답만 잃은 앞 전송이면 거기서 끝.
   * 그래도 안 되면 알림 줄(조용히가 아니면)을 내고 던진다.
   */
  const send: SendRun = useCallback(
    async (event, options) => {
      let net = 0;
      let early = 0;
      let crossed = 0;
      for (;;) {
        const current = runRef.current;
        if (
          !alive.current ||
          !current ||
          !samePosition(options.from, current, event.type)
        )
          return null;
        try {
          const view = await source.runEvent(
            current.runId,
            current.revision,
            event,
          );
          if (!alive.current) return null;
          const saved = apply(view);
          setError("");
          return saved;
        } catch (reason) {
          if (!alive.current) return null;
          if (transientFailure(reason))
            signals.record({
              type: "netFail",
              what: "event",
              status: eventFailStatus(reason),
            });
          let again = false;
          if (isConflict(reason)) {
            const fetched = await source
              .getRun(current.runId)
              .catch(() => null);
            if (!alive.current) return null;
            const fresh = fetched && apply(fetched);
            if (fresh && options.landed?.(fresh)) {
              setError("");
              return fresh;
            }
            if (fresh && !samePosition(options.from, fresh, event.type))
              return null;
            again = !!options.retryConflict && crossed++ < LISTENED_RETRIES;
            if (again) await pause(1000);
          } else if (
            transientFailure(reason) &&
            net < RESEND_DELAYS_MS.length
          ) {
            await pause(RESEND_DELAYS_MS[net++]!);
            again = true;
          } else if (
            options.retryEarly &&
            reason instanceof PracticeSourceError &&
            reason.code === "TOO_EARLY" &&
            early++ < LISTENED_RETRIES
          ) {
            await pause(1000);
            again = true;
          }
          const latest = runRef.current;
          if (
            !alive.current ||
            !latest ||
            !samePosition(options.from, latest, event.type)
          )
            return null;
          if (again) continue;
          if (!options.quiet) setError(practiceErrorLine(reason));
          throw reason;
        }
      }
    },
    [apply, pause, signals, source],
  );

  /** 음원을 못 틀었다 — 다시 듣기 · 받아쓰기의 문장은 [다시 재생]이 다시 하는 길이라 한 줄만 */
  const sentenceTrouble = useCallback(
    async (reason: unknown) => {
      const trouble = await playFailure(source, reason);
      if (!alive.current) return;
      setError(
        trouble.blocked
          ? "소리를 틀지 못했습니다. 다시 재생해 주세요."
          : trouble.retry
            ? `${trouble.line} 다시 재생해 주세요.`
            : trouble.line,
      );
    },
    [source],
  );

  // ── 듣기: 문항 구간을 한 번 튼다. 끝나면 «듣기 끝» ──
  // «듣기 끝»을 끝내 못 보내면 소리를 다시 틀지 않고 «듣기 끝»만 다시 보낸다(검토 F2)
  const sendListened = useCallback(
    async function deliver(from: PracticeRunView): Promise<void> {
      setFailed(null);
      try {
        await send(
          { type: "listened" },
          {
            from,
            quiet: true,
            retryEarly: true,
            retryConflict: true,
            landed: (view) => view.phase !== "listen",
          },
        );
      } catch (reason) {
        if (alive.current && runRef.current?.phase === "listen")
          setFailed(
            sendFailure(reason, LISTENED_FAILED, () => void deliver(from)),
          );
      }
    },
    [send],
  );

  const listen = useCallback(
    /** `auto` — 화면이 저절로 틀었다(듣기 걸음에 들어온 때) · 단추로 다시 틀면 false */
    (resumeAt?: number, auto = true) => {
      const view = runRef.current;
      if (!view) return;
      const total = view.audio.endMs - view.audio.startMs;
      const from = Math.max(view.audio.startMs, resumeAt ?? view.audio.startMs);
      listenedTo.current = from;
      setRemaining(view.audio.endMs - from);
      setBlocked(false);
      setListenTrouble(null);
      const playback = playWithSignals(
        signals,
        player,
        source.setAudioUrl(view.setId, view.audio.assetId),
        from,
        view.audio.endMs,
        {
          auto,
          onTick: (elapsed) => {
            listenedTo.current = from + elapsed;
            setRemaining(total - (from - view.audio.startMs) - elapsed);
          },
        },
      );
      playback.done.then(
        (ended) => {
          if (!ended || !alive.current) return;
          setRemaining(0);
          void sendListened(view);
        },
        async (reason: unknown) => {
          const trouble = await playFailure(source, reason);
          if (!alive.current) return;
          if (trouble.blocked) setBlocked(true);
          else
            setListenTrouble({
              line: trouble.line,
              retry: trouble.retry,
              // 밖에서 멈췄다 — 멈춘 문장의 처음부터 끝까지(2차 F2-1)
              resumeAt: trouble.paused
                ? sentenceStart(view, listenedTo.current)
                : undefined,
            });
        },
      );
    },
    [player, sendListened, signals, source],
  );

  const listenKey = run?.phase === "listen" ? run.runId : null;
  useEffect(() => {
    if (listenKey) listen();
  }, [listenKey, listen]);

  // ── 다시 듣기: 문장 하나를 튼다. 끝까지 들으면 «들음» ──
  // 들음을 못 보내면 점이 빈 채 남는다 — 망 · 5xx 는 1 · 2 · 4초 뒤, 이르면 · 엇갈리면 1초 뒤 다시, 끝내 안 되면 알림 + [다시 보내기]
  const markHeard = useCallback(
    async function deliver(
      at: number,
      from: PracticeRunView,
      onHeard: (saved: PracticeRunView) => void,
    ): Promise<void> {
      if (!alive.current || !samePractice(from, runRef.current)) return;
      setFailed(null);
      let saved: PracticeRunView | null;
      try {
        saved = await send(
          { type: "heard", sentence: at },
          {
            from,
            quiet: true,
            retryEarly: true,
            retryConflict: true,
            landed: (view) =>
              !samePractice(from, view) || !!view.practice?.heard.includes(at),
          },
        );
      } catch (reason) {
        if (alive.current && samePractice(from, runRef.current))
          setFailed(
            sendFailure(
              reason,
              HEARD_FAILED,
              () => void deliver(at, from, onHeard),
            ),
          );
        return;
      }
      // 원전송 · 엇갈림으로 재확인 · [다시 보내기] 모두 저장됐을 때만 한 길로 잇는다.
      if (saved?.practice?.heard.includes(at) && samePractice(from, saved))
        onHeard(saved);
    },
    [send],
  );

  const playSentence = useCallback(
    /** `auto` — 화면이 저절로 틀었다(다시 듣기에 들어온 때 · «저절로» 다음 문장) */
    function play(at: number, auto = false) {
      dropChain();
      const view = runRef.current;
      const time = view?.sentenceTimes[at];
      if (!view || !time) return;
      const token = ++playToken.current;
      setPlayingAt(at);
      const settle = () => {
        if (alive.current && playToken.current === token) setPlayingAt(null);
      };
      playWithSignals(
        signals,
        player,
        source.setAudioUrl(view.setId, view.audio.assetId),
        time.startMs,
        time.endMs,
        // 통째로 듣는 문항(문장 시각 없음)은 문장 번호 없이 — 음원 전체
        { s: view.whole ? undefined : at, auto },
      ).done.then(
        (ended) => {
          settle();
          if (!ended || !alive.current) return;
          // 거절된 문장을 미청취로 보고 끝없이 순환하지 않도록 저장을 확인하고 잇는다.
          const endedAt = clock.now();
          const current = () =>
            alive.current &&
            playToken.current === token &&
            samePractice(view, runRef.current);
          void markHeard(at, view, (now) => {
            const next = nextSentence(now, at);
            if (current() && next !== undefined)
              chain.current = clock.after(
                Math.max(0, endedAt + RELISTEN_GAP_MS - clock.now()),
                () => {
                  chain.current = null;
                  if (!current()) return;
                  setCursor(next);
                  play(next, true);
                },
              );
          });
        },
        (reason: unknown) => {
          settle();
          if (alive.current) void sentenceTrouble(reason);
        },
      );
    },
    [clock, dropChain, markHeard, player, sentenceTrouble, signals, source],
  );

  // 단계가 바뀌어 누른 단추가 사라지면 초점이 body 로 빠진다 — 새 단계의 머리로 옮긴다(검토 S7).
  // 받아쓰기처럼 제 칸에 초점을 둔 단계는 건드리지 않는다.
  const scene = run
    ? `${run.phase}-${wrongIntro}-${run.steps?.turn ?? ""}`
    : "opening";
  useEffect(() => {
    const root = sectionRef.current;
    if (!root) return;
    const active = document.activeElement;
    if (active && active !== document.body && root.contains(active)) return;
    root
      .querySelector<HTMLElement>("[data-focus-head]")
      ?.focus({ preventScroll: true });
  }, [scene]);

  const relistening =
    run?.phase === "practice" && !!run.practice && !wrongIntro;
  useEffect(() => {
    if (!relistening || !openAtRelisten.current) return;
    openAtRelisten.current = false;
    playSentence(0, true);
  }, [relistening, playSentence]);
  // 문제풀이 단계의 다시 듣기 칸에 들어오면 첫 문장부터 튼다 — 칸이 이어져도(turn) 칸마다 한 번
  const relistenTurn = relistening ? run?.steps?.turn : undefined;
  useEffect(() => {
    if (relistenTurn === undefined) return;
    setCursor(0);
    if (!runRef.current?.practice?.heard.length) playSentence(0, true);
  }, [relistenTurn, playSentence]);
  // 학생 신호 — 다시 듣기의 지금 문장(누름 · 이전 · 다음 · 저절로 — 문장마다 머문 시간의 경계). 통째로 듣는 문항은 문장이 없다
  const relistenRound =
    relistening && !run?.whole ? run?.practice?.round : undefined;
  useEffect(() => {
    if (relistenRound === undefined) return;
    signals.record({ type: "sentence", s: cursor });
  }, [relistenRound, cursor, signals]);
  useEffect(() => {
    if (!relistening) return;
    // Space 는 «다시 재생» — 초점이 단추에 있어도 그 단추를 누르지 않는다(단추는 keyup 에서 눌리니 그것도 막는다).
    // 글 칸 · 스위치(체크 상자)는 제 일을 한다.
    const own = (event: KeyboardEvent) =>
      event.key === " " &&
      !(
        event.target instanceof Element &&
        event.target.closest("input, textarea, select")
      );
    const onKey = (event: KeyboardEvent) => {
      if (!own(event)) return;
      event.preventDefault();
      if (!event.repeat) playSentence(cursor);
    };
    const onUp = (event: KeyboardEvent) => {
      if (own(event)) event.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("keyup", onUp);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("keyup", onUp);
    };
  }, [relistening, cursor, playSentence]);

  async function confirm(choice: number | null = selected) {
    if (!run || choice === null || busy) return;
    setBusy(true);
    signals.record({ type: "confirm", choice });
    try {
      const view = await send(
        { type: "answer", choice },
        {
          from: run,
          // 듣기 끝이 먼저 적혀 엇갈린 것이면 같은 차례다 — 고른 답을 버리지 않고 새 번호로 다시 보낸다
          retryConflict: true,
          landed: (v) => v.answers.length > run.answers.length,
        },
      );
      if (!view) {
        // 자리가 이미 바뀌었다 — 앞 차례에 고른 표시를 새 차례에 남기지 않는다
        if (alive.current) setSelected(null);
        return;
      }
      // 수정안은 듣는 도중에 답할 수 있다 — 판이 듣기를 떠났으면 틀던 대화를 멈춘다
      if (view.phase !== "listen") player.stop();
      setSelected(null);
      if (view.phase === "practice") {
        player.stop();
        setWrongIntro(!view.steps);
        setCursor(0);
      } else if (view.phase === "done") onDone(view.result?.record ?? null);
    } catch {
      // 까닭은 알림 줄에. 고르면 바로 내는 판은 [확인]이 없다 — 표시를 걷어야 같은 번호를 다시 누를 수 있다
      if (alive.current && (run.revised || run.steps)) setSelected(null);
    } finally {
      if (alive.current) setBusy(false);
    }
  }

  /** 보기를 고른다 — 수정안 · 문제풀이 단계는 고르면 바로 낸다(원장님 2026-12-14 «번호를 고르면 넘어가게») */
  function pick(choice: number) {
    // 듣는 동안 고르는 판(수정안 · 함께 보기)은 고르는 때부터 문제 걸음 — 반응은 문항 소리 끝에서 잰다(이르면 음수)
    const now = runRef.current;
    if (now?.phase === "listen") signals.begin("question", now.wrongCount + 1);
    signals.record({ type: "choose", choice });
    setSelected(choice);
    if (runRef.current?.revised || runRef.current?.steps) void confirm(choice);
  }

  /** 문제풀이 단계 — 틀림 안내 · 다시 듣기 · 해설 칸을 마친다 */
  async function nextBlock() {
    if (!run || busy) return;
    setBusy(true);
    dropChain();
    player.stop();
    const turn = run.steps?.turn;
    // 다시 듣기 칸을 마치고 다시 풀기로 — «문제로 돌아가기»(둘째 답의 반응 기준)
    const was = runRef.current?.steps;
    if (was?.block?.kind === "relisten" && was.next === "retry")
      signals.record({ type: "back" });
    try {
      const view = await send(
        { type: "next" },
        { from: run, landed: (v) => v.steps?.turn !== turn },
      );
      setSelected(null);
      if (view?.phase === "done" && !view.result?.dictation)
        onDone(view.result?.record ?? null);
    } catch {
      // 알림 줄
    } finally {
      if (alive.current) setBusy(false);
    }
  }

  function startRelisten() {
    setWrongIntro(false);
    setCursor(0);
    playSentence(0);
  }

  function move(to: number) {
    setCursor(to);
    playSentence(to);
  }

  async function backToQuestion() {
    if (!run || busy) return;
    setBusy(true);
    dropChain();
    player.stop();
    signals.record({ type: "back" });
    try {
      await send(
        { type: "retry" },
        { from: run, landed: (v) => v.phase === "question" },
      );
      setSelected(null);
    } catch {
      // 알림 줄
    } finally {
      if (alive.current) setBusy(false);
    }
  }

  function exit() {
    player.stop();
    signals.exit();
    onExit();
  }

  /** 듣는 동안 문제 · 보기를 같이 보이나 */
  const together = run?.revised || run?.steps?.listen === "together";
  /** 문제풀이 단계의 판 — 배속 · 고르면 바로 냄은 수정안과 같다 */
  const steps = run?.steps;
  const header = (
    <SolveHeader
      no={index + 1}
      of={spec.items.length}
      tag={
        spec.revisedLabel
          ? "수정안"
          : spec.mode === "wrong"
            ? "틀린 문항"
            : spec.mode === "homework"
              ? "과제"
              : undefined
      }
      audio={
        together && run?.phase === "listen"
          ? {
              remainingMs: remaining ?? run.audio.endMs - run.audio.startMs,
              totalMs: run.audio.endMs - run.audio.startMs,
            }
          : undefined
      }
      onExit={exit}
    />
  );
  const alert = failed ? (
    <AlertLine
      line={failed.line}
      action={
        failed.again
          ? { label: "다시 보내기", onClick: failed.again }
          : undefined
      }
    />
  ) : listenTrouble && run?.phase === "listen" ? (
    <AlertLine line={listenTrouble.line} />
  ) : error ? (
    <AlertLine line={error} />
  ) : null;
  const tone = spec.mode === "wrong" && relistening ? "navy" : undefined;

  /** 다시 듣기의 해석 켜고 끄기 — 켤 수 있을 때만 */
  const translation = run?.practice?.translationAllowed ? (
    <div className={s.swrow}>
      <label className={s.sw}>
        <input
          type="checkbox"
          checked={run.practice.translationOn}
          onChange={(event) => {
            const on = event.target.checked;
            signals.record({ type: "translation", on });
            void send(
              { type: "translation", on },
              { from: run, landed: (v) => v.practice?.translationOn === on },
            ).catch(() => {});
          }}
        />
        <span className={s.track} aria-hidden="true" />
        해석 보기
      </label>
    </div>
  ) : null;
  let body: React.ReactNode;
  if (!run)
    body = (
      <>
        {header}
        <div className={`${s.grow} ${s.middle}`}>
          {error ? null : (
            <p className={s.listenNote} role="status">
              문항을 여는 중입니다.
            </p>
          )}
        </div>
        {alert}
      </>
    );
  else if (run.phase === "listen" && together && run.question) {
    // 수정안 — 실전처럼 듣는 동안 문제와 보기를 보고 고른다. 듣는 도중에도 [확인]
    const q = run.question;
    body = (
      <>
        {header}
        <Step>듣기</Step>
        <div className={s.grow}>
          <SpeedPicker player={player} />
          <p className={s.legend} id={`${name}-stem`}>
            {q.number}. {stemText(q)}
          </p>
          {q.stemImage ? (
            // eslint-disable-next-line @next/next/no-img-element -- 회차 그림은 원천의 주소 그대로
            <img
              className={s.stemImage}
              src={source.imageUrl(run.setId, run.setVersion, q.stemImage.key)}
              alt={q.stemImage.alt ?? `${q.number}번 그림`}
              width={q.stemImage.width}
              height={q.stemImage.height}
            />
          ) : null}
          <Choices
            name={name}
            stemKo={q.stemKo}
            choices={q.choices}
            value={selected}
            onChange={pick}
            imageUrl={(key) => source.imageUrl(run.setId, run.setVersion, key)}
            labelledBy={`${name}-stem`}
          />
        </div>
        {alert}
        {blocked || listenTrouble?.retry ? (
          <button
            type="button"
            className={`${s.btn} ${s.pri} ${s.wide} ${s.big} ${s.bottom}`}
            onClick={() => {
              player.unlock();
              listen(blocked ? undefined : listenTrouble?.resumeAt, false);
            }}
          >
            {blocked
              ? "듣기 시작"
              : listenTrouble?.resumeAt !== undefined
                ? "이어 듣기"
                : "다시 듣기"}
          </button>
        ) : null}
      </>
    );
  } else if (run.phase === "listen") {
    const total = run.audio.endMs - run.audio.startMs;
    body = (
      <>
        {header}
        <Step>듣기</Step>
        <div className={s.grow}>
          {steps ? <SpeedPicker player={player} /> : null}
          <ListenRing remainingMs={remaining ?? total} totalMs={total} />
          <p className={s.listenNote}>대화를 한 번 들려줍니다.</p>
        </div>
        {alert}
        {blocked || listenTrouble?.retry ? (
          <button
            type="button"
            className={`${s.btn} ${s.pri} ${s.wide} ${s.big} ${s.bottom}`}
            onClick={() => {
              player.unlock();
              listen(blocked ? undefined : listenTrouble?.resumeAt, false);
            }}
          >
            {blocked
              ? "듣기 시작"
              : listenTrouble?.resumeAt !== undefined
                ? "이어 듣기"
                : "다시 듣기"}
          </button>
        ) : null}
      </>
    );
  } else if (run.phase === "question" && run.question) {
    const q = run.question;
    body = (
      <>
        {header}
        <Step>{steps?.block ? "다시 풀기" : "문제"}</Step>
        <div className={s.grow}>
          <p className={s.legend} id={`${name}-stem`}>
            {q.number}. {stemText(q)}
          </p>
          {q.stemImage ? (
            // eslint-disable-next-line @next/next/no-img-element -- 회차 그림은 원천의 주소 그대로
            <img
              className={s.stemImage}
              src={source.imageUrl(run.setId, run.setVersion, q.stemImage.key)}
              alt={q.stemImage.alt ?? `${q.number}번 그림`}
              width={q.stemImage.width}
              height={q.stemImage.height}
            />
          ) : null}
          <Choices
            name={name}
            stemKo={q.stemKo}
            choices={q.choices}
            value={selected}
            onChange={pick}
            imageUrl={(key) => source.imageUrl(run.setId, run.setVersion, key)}
            labelledBy={`${name}-stem`}
          />
        </div>
        {alert}
        {run.revised || steps ? null : (
          <button
            type="button"
            className={`${s.btn} ${s.pri} ${s.wide} ${s.big} ${s.bottom}`}
            disabled={selected === null || busy}
            onClick={() => void confirm()}
          >
            확인
          </button>
        )}
      </>
    );
  } else if (run.phase === "practice" && steps && !run.practice) {
    const next = steps.next ?? "end";
    const explain = steps.block?.kind === "explain";
    body = (
      <>
        {header}
        {explain ? (
          <ItemExplain
            run={run}
            imageUrl={(key) => source.imageUrl(run.setId, run.setVersion, key)}
          />
        ) : (
          <div className={`${s.grow} ${s.middle}`}>
            <WrongNotice next={next} whole={run.whole} />
          </div>
        )}
        {alert}
        <button
          type="button"
          className={`${s.btn} ${s.pri} ${s.wide} ${s.big} ${s.bottom}`}
          disabled={busy}
          onClick={() => {
            // 다음 칸이 다시 듣기 · 받아쓰기면 소리가 곧장 난다 — 이 누름으로 재생기를 연다(폰)
            player.unlock();
            void nextBlock();
          }}
        >
          {NEXT_LABEL[next]}
        </button>
      </>
    );
  } else if (run.phase === "practice" && run.practice && wrongIntro) {
    body = (
      <>
        {header}
        <div className={`${s.grow} ${s.middle}`}>
          <div className={s.wrong}>
            <h2 tabIndex={-1} data-focus-head="true">
              틀렸습니다
            </h2>
            <p>
              문장을 하나씩 다시 듣습니다.
              <br />
              모든 문장을 들으면 다시 풉니다.
            </p>
          </div>
        </div>
        {alert}
        <button
          type="button"
          className={`${s.btn} ${s.pri} ${s.wide} ${s.big} ${s.bottom}`}
          onClick={startRelisten}
        >
          다시 듣기 시작
        </button>
      </>
    );
  } else if (run.phase === "practice" && run.practice && run.whole) {
    const next = steps?.next ?? "end";
    body = (
      <>
        {header}
        <Step>다시 듣기</Step>
        <SpeedPicker player={player} />
        {translation}
        <div className={`${s.grow} ${s.middle}`}>
          <WholeRelisten run={run} next={next} onPlay={() => playSentence(0)} />
        </div>
        {alert}
        <button
          type="button"
          className={`${s.btn} ${s.pri} ${s.wide} ${s.big} ${s.bottom}`}
          disabled={!run.practice.heard.length || busy}
          onClick={() => {
            player.unlock();
            void nextBlock();
          }}
        >
          {NEXT_LABEL[next]}
        </button>
      </>
    );
  } else if (run.phase === "practice" && run.practice) {
    const p = run.practice;
    const count = p.sentences.length;
    const at = Math.min(cursor, count - 1);
    const sentence = p.sentences[at]!;
    const all = p.heard.length >= count;
    const unheard = p.sentences
      .map((_, i) => i)
      .filter((i) => !p.heard.includes(i));
    // 지금 문장이 끝났는데 앞에 끝까지 안 들은 문장이 있으면 그 번호를 말한다(원장님 2026-12-11)
    const missed = playingAt === null ? unheard.filter((i) => i < at) : [];
    const named = showSpeakers(p.sentences.map((x) => x.speaker));
    /** 대본 없이 듣는 칸 */
    const hidden =
      steps?.block?.kind === "relisten" && steps.block.text === "none";
    const note = all
      ? "다 들었습니다."
      : missed.length
        ? `${missed.map((i) => i + 1).join(" · ")}번 문장을 끝까지 듣지 않았습니다.`
        : steps
          ? relistenNote(count, steps.next ?? "end")
          : spec.mode === "wrong"
            ? "실전에서 틀린 문항입니다. 문장을 하나씩 듣고 다시 풉니다."
            : p.translationAllowed
              ? `${nativeCount(count)} 문장을 다 들으면 문제로 돌아갑니다.`
              : `해석은 두 번째로 틀리면 켤 수 있습니다.\n${nativeCount(count)} 문장을 다 들으면 문제로 돌아갑니다.`;
    body = (
      <>
        {header}
        <Step>
          {spec.mode === "wrong" ? `${item.number}번 · ` : ""}다시 듣기 ·{" "}
          {at + 1} / {count}
        </Step>
        {steps ? <SpeedPicker player={player} /> : null}
        {translation}
        <div className={`${s.grow} ${s.middle}`}>
          <div className={s.sent}>
            {named ? (
              <span className={s.spk}>{speakerName(sentence.speaker)}</span>
            ) : null}
            {hidden ? (
              <p className={s.en}>{at + 1}번 문장</p>
            ) : (
              <p className={s.en} lang="en">
                {sentence.en}
              </p>
            )}
            {p.translationOn && sentence.ko ? (
              <p className={s.ko}>{sentence.ko}</p>
            ) : null}
          </div>
          <div className={s.ctl}>
            <button
              type="button"
              className={s.btn}
              disabled={at === 0}
              onClick={() => move(at - 1)}
            >
              이전
            </button>
            <button
              type="button"
              className={s.play}
              onClick={() => playSentence(at)}
            >
              다시
              <br />
              재생
            </button>
            <button
              type="button"
              className={s.btn}
              disabled={at >= count - 1 && all}
              onClick={() =>
                // 마지막 문장에서는 처음 안 들은 문장으로 가서 튼다
                move(at < count - 1 ? at + 1 : (unheard[0] ?? at))
              }
            >
              다음
            </button>
          </div>
          <Dots count={count} current={at} heard={p.heard} />
          <p className={s.note}>{note}</p>
        </div>
        {alert}
        <button
          type="button"
          className={`${s.btn} ${s.pri} ${s.wide} ${s.big} ${s.bottom}`}
          disabled={!all || busy}
          onClick={() => {
            if (!steps) return void backToQuestion();
            player.unlock();
            void nextBlock();
          }}
        >
          {steps ? NEXT_LABEL[steps.next ?? "end"] : "문제로 돌아가기"}
        </button>
      </>
    );
  } else if (run.phase === "dictation" && run.dictation) {
    body = (
      <PracticeDictation
        key={`${steps?.turn ?? ""}-${run.dictation.attempts}`}
        header={header}
        run={run}
        source={source}
        player={player}
        send={send}
        alert={alert}
        onAudioFail={sentenceTrouble}
        onFailed={setFailed}
        clock={clock}
        signals={signals}
      />
    );
  } else if (run.phase === "done" && run.result?.dictation) {
    body = (
      <DictationEnd
        header={header}
        result={run.result.dictation}
        script={run.result.script}
        alert={alert}
        onNext={() => onDone(run.result?.record ?? null)}
      />
    );
  } else {
    body = (
      <>
        {header}
        <div className={`${s.grow} ${s.middle}`} />
        {alert}
        <button
          type="button"
          className={`${s.btn} ${s.pri} ${s.wide} ${s.big} ${s.bottom}`}
          onClick={() => onDone(run.result?.record ?? null)}
        >
          다음 문항
        </button>
      </>
    );
  }

  return (
    <section
      ref={sectionRef}
      className={`${s.app} ${s.solve}`}
      data-student-practice="true"
      data-listening-practice="solving"
      data-tone={tone}
      aria-label={`${item.number}번 문항`}
    >
      {body}
    </section>
  );
}
