"use client";

/**
 * 실전처럼(D-166 · Hi-fi H1 final-8 · 9) — 고르기 창(회차 · 판) → 안내(밝은 판) → 도는 중(남색) → 끝(밝은 판).
 *  - 대화는 문항마다 한 번 — 문항이 뜨면 `played` 를 적고 튼다(운영 음원은 그 뒤에 열린다).
 *  - «다음 문항»은 답을 고르면 풀리고, 안 고르면 잠긴다. 음성 끝 10초 뒤 저절로 넘어간다(안 고른 문항은 틀림).
 *  - 시간이 지나 서버가 먼저 넘겼으면(409 MOVED_ON · FINISHED) 거절에 실린 새 상태로 간다.
 *  - PC 는 숫자 키 1 ~ 5 로도 답한다. 시작하면 나갈 수 없다(나가기 없음 · 아래 메뉴 숨김).
 *  - 보내기가 망 · 5xx 로 실패하면 같은 판 번호로 1 · 2 · 4초 뒤 다시(검토 F4 · F5). 끝내 안 되면 — 답은 고른 표시를
 *    걷고 한 줄, «재생함»은 한 줄 + [듣기 시작], 손 «다음»은 저절로 넘기기를 살려 둔다.
 *  - 음원을 못 틀면(검토 B2) 까닭 한 줄 — 받기 실패는 [다시 듣기], 서버가 막은 걸음(409)은 한 줄만.
 *  - «다음»을 보낸 뒤 응답까지 그 걸음의 고르기 · 숫자 키는 듣지 않는다(검토 F10).
 *  - 응답에 서버 시각(`serverNow`)이 오면 기기 시계와의 차를 재 마감 · 경과를 서버 시각으로 견준다(검토 S2).
 */
import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import type { ListeningPracticeSetKind } from "@/contracts/listeningPractice.contract";
import { PickerDialog } from "@/components/picker-dialog/PickerDialog";
import type { PracticeClock } from "./clock";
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
import type {
  PracticeExamEvent,
  PracticeExamQuestion,
  PracticeExamView,
  PracticeSetSummary,
} from "./types";
import { practiceExamPassLine } from "@/contracts/listeningPracticeSteps.contract";
import { clock as clockText, KIND_LONG, KINDS } from "./labels";
import { AlertLine, Choices, SolveHeader, stemText } from "./parts";
import { ResultTop, Tiles, TypeBars } from "./PracticeResult";
import { usePracticeSignals } from "./usePracticeSignals";
import {
  eventFailStatus,
  NO_SIGNAL_TRANSPORT,
  playWithSignals,
} from "./signalPlayback";
import s from "./practice.module.css";

export const EXAM_WINDOW_MS = 10_000;
/**
 * 서버 음원 창의 여유(`media.ts` `EXAM_MEDIA_WINDOW_MS`) — 걸음 음원은 «첫 재생 + 대화 길이 + 5초»까지만 받는다.
 * [이어 듣기]는 이 창이 아직 열려 있고 남은 소리를 창 안에 다 틀 수 있을 때만 둔다 — 멈춤이 몇 번이든 같은 기준이다
 * (4차 4F1 — 멈출 때마다 5초를 새로 재면 둘째 멈춤부터 창 밖으로 나갔다). 마감은 서버 그대로다(3차 3F1 · 리드 (나)).
 */
export const EXAM_MEDIA_WINDOW_MS = 5_000;
/**
 * 지금 걸음의 서버 음원 창 끝(서버 시각 ms) — 마감은 음성 끝 알림이 없으면 «첫 재생 + 길이 + 10초»이므로
 * 창 끝 = 마감 − 10초 + 5초(서버와 같은 셈). 마감이 «보인 때 + 10초 + 길이» 상한에 걸렸으면 실제 창보다 이르게 잡힌다(안전한 쪽).
 */
const mediaWindowEnd = (deadline: string) =>
  Date.parse(deadline) - EXAM_WINDOW_MS + EXAM_MEDIA_WINDOW_MS;
/** 저절로 넘기기가 «이르다» 말고 다른 까닭(망)으로 거절되면 이만큼 뒤에 다시 보낸다 */
const EXAM_GRACE_MS = 2_500;
const AUTO_NEXT_TRIES = 6;
// 세션·접근 관문, 요청 검증, 판 조회에서 같은 «다음»으로 달라질 수 없는 거절만 멈춘다.
// MOVED_ON · FINISHED는 send가 서버에서 받은 새 상태를 먼저 적용한다.
// CONFLICT는 다른 창의 저장일 수도, 이 창의 응답만 사라진 것일 수도 있다.
// UNAUTHORIZED(401)는 넣지 않는다 — 로그인 확인이 잠깐 실패한 것일 수 있어 정해진 횟수까지 다시 묻는다.
const TERMINAL_NEXT_CODES = new Set([
  "FORBIDDEN",
  "NOT_FOUND",
  "VALIDATION_ERROR",
  "INVALID",
  "LATE_CLOSED",
  "MOVED_ON",
  "FINISHED",
]);
const ANSWER_FAILED = "답을 보내지 못했습니다. 다시 골라 주세요.";
const PLAYED_FAILED = "대화를 시작하지 못했습니다.";
/** 저절로 넘기기를 끝내 못 보냈다(2차 S2-3 — 그 전에는 말 없이 멈췄다) */
const NEXT_FAILED = "다음 문항으로 넘어가지 못했습니다.";

interface ExamSendOptions {
  /** 넘어갔다(MOVED_ON · FINISHED)는 알림을 내지 않는다 */
  quiet?: boolean;
  /** 엇갈림(CONFLICT) 뒤 다시 읽은 상태에 이 사건이 이미 들어갔나 — 응답만 잃은 앞 전송 */
  landed?: (view: PracticeExamView) => boolean;
}

/** 서버 시각 − 기기 시각(응답을 받은 때). 서버가 `serverNow` 를 안 주면 0 */
function skewOf(view: PracticeExamView, deviceNow: number): number | null {
  if (!view.serverNow) return null;
  const at = Date.parse(view.serverNow);
  return Number.isFinite(at) ? at - deviceNow : null;
}

export interface ExamRound {
  key: string;
  title: string;
  kinds: Partial<Record<ListeningPracticeSetKind, PracticeSetSummary>>;
}

/** 회차 목록의 «실전처럼» → 고르기 창(회차 · 판) */
export function ExamPicker({
  rounds,
  gradeName,
  returnFocus,
  onClose,
  onPick,
}: {
  rounds: readonly ExamRound[];
  gradeName: string;
  returnFocus: React.RefObject<HTMLButtonElement | null>;
  onClose: () => void;
  onPick: (set: PracticeSetSummary, title: string) => void;
}) {
  const [roundKey, setRoundKey] = useState(rounds[0]?.key ?? "");
  const round = rounds.find((r) => r.key === roundKey) ?? rounds[0];
  const firstKind = (r: ExamRound | undefined) =>
    KINDS.find((k) => r?.kinds[k]) ?? null;
  const [kind, setKind] = useState<ListeningPracticeSetKind | null>(
    firstKind(round),
  );
  const chosen = round && kind ? round.kinds[kind] : undefined;
  const name = useId();
  return (
    <PickerDialog
      title="실전처럼"
      size="fit"
      phone="fit"
      cancelLabel="닫기"
      doneLabel="다음"
      doneDisabled={!chosen}
      onCancel={onClose}
      onClose={() =>
        chosen &&
        round &&
        onPick(
          chosen,
          `${round.title} · ${gradeName} · ${KIND_LONG[chosen.kind]}`,
        )
      }
      returnFocus={returnFocus}
    >
      <div className={s.pickBody}>
        <p className={s.sub}>회차</p>
        {rounds.map((r) => (
          <label key={r.key} className={s.opt}>
            <input
              type="radio"
              name={`${name}-round`}
              checked={round?.key === r.key}
              onChange={() => {
                setRoundKey(r.key);
                if (!kind || !r.kinds[kind]) setKind(firstKind(r));
              }}
            />
            <span>
              <b>{r.title}</b>
            </span>
          </label>
        ))}
        <p className={s.sub}>판</p>
        {KINDS.map((k) => (
          <label key={k} className={s.opt}>
            <input
              type="radio"
              name={`${name}-kind`}
              checked={kind === k}
              disabled={!round?.kinds[k]}
              onChange={() => setKind(k)}
            />
            <span>
              <b>{KIND_LONG[k]}</b>
              <small>{round?.kinds[k] ? "" : "준비 중"}</small>
            </span>
          </label>
        ))}
      </div>
    </PickerDialog>
  );
}

/** 안내(final-8 의 14) — 밝은 판 · 규칙 여섯 · 시작. 아래 메뉴는 보인다. */
export function ExamIntro({
  title,
  total,
  error,
  busy,
  onStart,
  onBack,
}: {
  title: string;
  total: number;
  error: string;
  busy: boolean;
  onStart: () => void;
  onBack: () => void;
}) {
  return (
    <main className={s.app} aria-labelledby="listening-exam-title">
      <div className={s.pagehead}>
        <h1 id="listening-exam-title">실전처럼</h1>
        {/* 시안에 없는 단추 — 고르기 창을 닫은 뒤 목록으로 돌아갈 길(보고서 «시안과 다른 것») */}
        <button type="button" className={`${s.btn} ${s.sm}`} onClick={onBack}>
          목록으로
        </button>
      </div>
      <p className={s.muted} style={{ marginTop: 2 }}>
        {title}
      </p>
      <div className={s.rules}>
        <ol aria-label="실전처럼 규칙">
          <li>{total}문항을 한 번에 풉니다.</li>
          <li>
            문항마다 대화는 <b>한 번만</b> 들려줍니다.
          </li>
          <li>
            음성이 끝나고 <b>10초</b>가 지나면 다음 문항으로 넘어갑니다. 답을
            고르면 바로 넘길 수 있습니다.
          </li>
          <li>고르지 않고 넘어간 문항은 틀림입니다.</li>
          <li>PC 에서는 숫자 키 1 ~ 5 로도 답합니다.</li>
          <li>시작하면 멈출 수 없습니다. 끝나면 틀린 문항을 연습합니다.</li>
        </ol>
      </div>
      {error ? (
        <p className={s.alert} role="alert">
          {error}
        </p>
      ) : null}
      <button
        type="button"
        className={`${s.btn} ${s.pri} ${s.wide} ${s.big}`}
        style={{ marginTop: 14 }}
        disabled={busy}
        onClick={onStart}
      >
        시작
      </button>
    </main>
  );
}

/** 도는 중(final-8 의 15 · final-9) — 남색 */
export function ExamRun({
  source,
  player,
  clock,
  initial,
  onFinished,
}: {
  source: PracticeSource;
  player: SegmentPlayer;
  clock: PracticeClock;
  initial: PracticeExamView;
  onFinished: (exam: PracticeExamView, finishedAt: number) => void;
}) {
  const [exam, setExam] = useState(initial);
  const examRef = useRef(initial);
  // 서버 시각 − 기기 시각 — 서버 마감 · 시작 시각은 이 차를 더한 «서버의 지금»과 견준다(검토 S2)
  const [skew, setSkew] = useState(() => skewOf(initial, clock.now()) ?? 0);
  const apply = useCallback(
    (view: PracticeExamView) => {
      examRef.current = view;
      setExam(view);
      const next = skewOf(view, clock.now());
      if (next !== null) setSkew(next);
    },
    [clock],
  );
  // 학생 신호(보고서 signals.md §5) — 운영 원천만(실전 id 가 서버의 것). 판 번호가 1 이 아니면 앞서 연 실전을 이어 연 것
  const signals = usePracticeSignals(
    source.signals
      ? {
          kind: "exam",
          id: initial.examId,
          resume: initial.revision > 1,
        }
      : null,
    source.signals ?? NO_SIGNAL_TRANSPORT,
  );
  // 걸음(서버 실전 상태의 `current` — 묶음은 한 걸음)이 보였다
  const shownStep = exam.finished ? null : exam.current;
  useEffect(() => {
    if (shownStep === null) return;
    signals.begin("exam", shownStep);
    signals.record({ type: "shown" });
  }, [shownStep, signals]);
  const [error, setError] = useState("");
  // 음원을 못 틀었다(검토 B2) — 그 걸음 · 까닭 한 줄 · [다시 듣기]를 둘지. 밖에서 멈췄으면(2차 F2-1 · 3차 3F1) 처음부터 다시
  // 틀지 않고 서버 마감까지 실제 남은 초를 단추에 보인다 — 멈춘 지 5초 안쪽이면 멈춘 자리부터 [이어 듣기]
  const [audioTrouble, setAudioTrouble] = useState<{
    index: number;
    line: string;
    retry: boolean;
    /** `at` 멈춘 기기 시각 · `resumeAt` 들은 자리 · `rest` 남은 소리(ms) */
    paused?: { at: number; resumeAt: number; rest: number };
  } | null>(null);
  // 지금 걸음의 음원에서 들은 자리(ms — 걸음 음원의 0 부터)
  const heard = useRef({ index: -1, ms: 0 });
  // «재생함»을 끝내 못 보낸 걸음(검토 F5) — [듣기 시작]이 «재생함»부터 다시
  const [playedFailed, setPlayedFailed] = useState<number | null>(null);
  // 저절로 넘기기를 끝내 못 보낸 걸음 — 한 줄 · 다시 보낼 만하면 [다시 보내기](망이 돌아오면 저절로도 · 2차 S2-3)
  const [stuck, setStuck] = useState<{
    index: number;
    line: string;
    again?: () => void;
  } | null>(null);
  // «다음»을 보내고 응답을 기다리는 걸음(검토 F10)
  const leaving = useRef(-1);
  const [now, setNow] = useState(() => clock.now());
  const [ended, setEnded] = useState<{ index: number; at: number } | null>(
    null,
  );
  const [blocked, setBlocked] = useState<number | null>(null);
  // 막 고른 답(서버 응답 전) — 걸음마다 · 물음마다
  const [pending, setPending] = useState<{
    index: number;
    choices: Record<string, number>;
  } | null>(null);
  const queue = useRef<Promise<unknown>>(Promise.resolve());
  const alive = useRef(true);
  const name = useId();
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      player.stop();
    };
  }, [player]);
  useEffect(() => clock.every(250, () => setNow(clock.now())), [clock]);
  // [이어 듣기]를 둘 수 있는 마지막 때(기기 시각) — 서버 음원 창 끝에서 남은 소리를 빼고 서버 시각 차를 되돌린다(4F1).
  // 그때 한 번 다시 그린다 — 250ms 틈 사이에 끼어도 늦게 걷히지 않게(3F1)
  const resumeUntil =
    audioTrouble?.paused && exam.deadline
      ? mediaWindowEnd(exam.deadline) - audioTrouble.paused.rest - skew
      : null;
  useEffect(() => {
    if (resumeUntil === null) return;
    const wait = resumeUntil - clock.now();
    if (wait < 0) return;
    return clock.after(wait, () => setNow(clock.now()));
  }, [clock, resumeUntil]);

  const pause = useCallback(
    (ms: number) => new Promise<void>((resolve) => clock.after(ms, resolve)),
    [clock],
  );

  /**
   * 사건은 차례대로 · 늘 방금 받은 판 번호로. 시간이 지나 넘어갔으면 거절에 실린 새 상태를 쓴다.
   * 망 · 5xx 는 같은 판 번호로 1 · 2 · 4초 뒤 다시(판 번호가 멱등 열쇠다) · 엇갈리면 다시 읽어 들어갔는지(`landed`) 본다.
   */
  const send = useCallback(
    (event: PracticeExamEvent, options: ExamSendOptions = {}) => {
      const run = queue.current.then(async () => {
        let net = 0;
        for (;;) {
          const current = examRef.current;
          try {
            const view = await source.examEvent(
              current.examId,
              current.revision,
              event,
            );
            if (alive.current) apply(view);
            return view;
          } catch (reason) {
            if (!alive.current) throw reason;
            if (transientFailure(reason))
              signals.record({
                type: "netFail",
                what: "event",
                status: eventFailStatus(reason),
              });
            if (reason instanceof PracticeSourceError) {
              if (reason.exam) apply(reason.exam);
              // 시간이 지나 넘어갔거나 끝났다 — 새 상태로 갈아 끼우고 이어 간다(«이르다»는 부른 쪽이 기다려 다시).
              // 손으로 넘긴 걸음에서 오는 «넘어갔다»는 알리지 않는다(검토 F10)
              if (
                reason.exam &&
                (reason.code === "MOVED_ON" || reason.code === "FINISHED")
              ) {
                const own = "index" in event && event.index <= leaving.current;
                if (!options.quiet && !own) setError(practiceErrorLine(reason));
                return reason.exam;
              }
            }
            if (isConflict(reason)) {
              const fresh = await source
                .getExam(current.examId)
                .catch(() => null);
              if (fresh && alive.current) {
                apply(fresh);
                if (options.landed?.(fresh)) return fresh;
              }
            } else if (
              transientFailure(reason) &&
              net < RESEND_DELAYS_MS.length
            ) {
              await pause(RESEND_DELAYS_MS[net++]!);
              if (alive.current && !examRef.current.finished) continue;
            }
            throw reason;
          }
        }
      });
      queue.current = run.catch(() => undefined);
      return run;
    },
    [apply, pause, signals, source],
  );

  const playClip = useCallback(
    /** `auto` — 걸음이 떠서 화면이 저절로 틀었다 · [듣기 시작] · [이어 듣기] · [다시 듣기]는 false */
    (index: number, from = 0, auto = false) => {
      const view = examRef.current;
      const clip = source.examClip(view);
      if (!clip || view.current !== index) return;
      heard.current = { index, ms: from };
      const start = Math.min(clip.endMs, clip.startMs + from);
      playWithSignals(signals, player, clip.url, start, clip.endMs, {
        auto,
        onTick: (ms) => {
          heard.current = { index, ms: from + ms };
        },
      }).done.then(
        async (finished) => {
          if (!finished || !alive.current) return;
          const at = clock.now();
          setEnded({ index, at });
          setNow(at);
          for (let attempt = 0; attempt < 5; attempt++) {
            try {
              await send(
                { type: "audioEnded", index },
                {
                  quiet: true,
                  landed: (v) => v.current !== index || !!v.step?.audioEnded,
                },
              );
              return;
            } catch (reason) {
              if (
                !(reason instanceof PracticeSourceError) ||
                reason.code !== "TOO_EARLY"
              )
                return;
              await new Promise<void>((r) => clock.after(1000, r));
            }
          }
        },
        async (reason: unknown) => {
          const trouble = await playFailure(source, reason);
          if (!alive.current) return;
          if (trouble.blocked) setBlocked(index);
          else
            setAudioTrouble({
              index,
              line: trouble.line,
              retry: trouble.retry && !trouble.paused,
              paused: trouble.paused
                ? (() => {
                    const resumeAt =
                      heard.current.index === index ? heard.current.ms : from;
                    return {
                      at: clock.now(),
                      resumeAt,
                      rest: Math.max(0, clip.endMs - clip.startMs - resumeAt),
                    };
                  })()
                : undefined,
            });
        },
      );
    },
    [clock, player, send, signals, source],
  );

  const begin = useCallback(
    async (index: number, auto = false) => {
      setPlayedFailed(null);
      try {
        await send(
          { type: "played", index },
          {
            quiet: true,
            landed: (v) => v.current !== index || !!v.step?.played,
          },
        );
      } catch {
        // 끝내 못 적었다 — 소리 없이 지나가지 않게 [듣기 시작](검토 F5)
        if (alive.current && examRef.current.current === index)
          setPlayedFailed(index);
        return;
      }
      if (examRef.current.current === index) playClip(index, 0, auto);
    },
    [playClip, send],
  );

  // 걸음이 뜨면 한 번 튼다(이미 튼 걸음은 다시 틀지 않는다 — 새로 고친 화면)
  const startedFor = useRef(-1);
  const shown = exam.current;
  const unplayed = !exam.finished && !!exam.step && !exam.step.played;
  useEffect(() => {
    if (!unplayed || startedFor.current === shown) return;
    startedFor.current = shown;
    void begin(shown, true);
  }, [unplayed, shown, begin]);

  const skewRef = useRef(skew);
  skewRef.current = skew;
  const finishRecorded = useRef(false);
  useEffect(() => {
    if (exam.finished) {
      player.stop();
      // 학생 신호 — 실전 끝(시간으로 닫혔나) · 한 번만. 화면이 닫히며 훅이 남은 것을 보낸다
      if (!finishRecorded.current) {
        finishRecorded.current = true;
        signals.record({ type: "finish", timeUp: exam.timeUp });
        signals.flush();
      }
      onFinished(exam, clock.now() + skewRef.current);
    }
  }, [exam, clock, onFinished, player, signals]);

  const index = exam.current;
  const step = exam.step;
  // 걸음의 물음 — 하나, 또는 한 담화를 같이 쓰는 둘(고2 · 고3 19 · 20번 — 한 화면에 위아래로 · 원장님 2026-12-11)
  const questions = useMemo(() => step?.items ?? [], [step]);
  const choiceOf = useCallback(
    (q: PracticeExamQuestion) =>
      (pending?.index === index ? pending.choices[q.itemId] : undefined) ??
      q.choice,
    [index, pending],
  );
  const allChosen =
    questions.length > 0 && questions.every((q) => choiceOf(q) !== null);
  const localEnd = ended?.index === index ? ended.at : null;
  const audioDone = localEnd !== null || step?.audioEnded === true;
  // 기기가 음성 끝을 봤으면 기기 시계로, 아니면 서버 마감을 «서버의 지금»(기기 시각 + 차)과 견준다
  const remaining =
    localEnd !== null
      ? Math.max(0, localEnd + EXAM_WINDOW_MS - now)
      : exam.deadline
        ? Math.max(0, Date.parse(exam.deadline) - (now + skew))
        : null;

  // 마감이 지나면 저절로 넘긴다 — 서버가 아직이면(시계 차 · 409 «이르다») 서버가 말한 남은 시간 뒤에 다시 보낸다.
  // 서버가 시각으로 이미 넘긴 걸음의 «다음»은 200 · 상태 그대로라 몇 번 보내도 한 번만 넘어간다(연습 서버 5차 §0-22).
  const autoFor = useRef(-1);
  const autoNext = useCallback(
    async function go(at: number, tries = 0): Promise<void> {
      // 학생 신호 — 저절로 넘어감(안 고름 · 마감). 다시 보내기는 같은 넘김이라 처음 한 번만
      if (tries === 0 && examRef.current.current === at)
        signals.record({ type: "next", by: "auto" });
      try {
        await send(
          { type: "next", index: at },
          { quiet: true, landed: (v) => v.current !== at || v.finished },
        );
      } catch (reason) {
        if (!alive.current) return;
        const early =
          reason instanceof PracticeSourceError && reason.code === "NOT_YET";
        const terminal =
          reason instanceof PracticeSourceError &&
          TERMINAL_NEXT_CODES.has(reason.code);
        if (tries >= AUTO_NEXT_TRIES || terminal) {
          // 같은 로그인 확인도 창에 돌아올 때는 회복될 수 있다. 복귀와 누름이 겹쳐도 한 번만 보낸다.
          let retried = false;
          const again = () => {
            const now = examRef.current;
            if (retried || !alive.current || now.finished || now.current !== at)
              return;
            retried = true;
            setStuck(null);
            void go(at);
          };
          const failure = sendFailure(reason, NEXT_FAILED, again);
          setStuck({
            index: at,
            ...failure,
            again:
              reason instanceof PracticeSourceError && reason.status === 401
                ? again
                : failure.again,
          });
          return;
        }
        const wait =
          early && typeof reason.remainingMs === "number"
            ? reason.remainingMs + 100
            : EXAM_GRACE_MS;
        clock.after(wait, () => {
          const now = examRef.current;
          if (!alive.current || now.finished || now.current !== at) return;
          void go(at, tries + 1);
        });
      }
    },
    [clock, send, signals],
  );
  // 망이 돌아오거나 학생이 화면에 복귀했을 때만 멈춘 걸음을 다시 보낸다.
  const stuckAgain = stuck?.index === index ? stuck.again : undefined;
  useEffect(() => {
    if (!stuckAgain) return;
    const returned = () => {
      if (document.visibilityState !== "hidden") stuckAgain();
    };
    window.addEventListener("online", stuckAgain);
    window.addEventListener("focus", returned);
    document.addEventListener("visibilitychange", returned);
    return () => {
      window.removeEventListener("online", stuckAgain);
      window.removeEventListener("focus", returned);
      document.removeEventListener("visibilitychange", returned);
    };
  }, [stuckAgain]);
  useEffect(() => {
    if (exam.finished || remaining === null || remaining > 0) return;
    if (autoFor.current === index) return;
    autoFor.current = index;
    void autoNext(index);
  }, [exam.finished, remaining, index, autoNext]);

  const choose = useCallback(
    (question: PracticeExamQuestion, n: number) => {
      if (exam.finished || n < 1 || n > question.choices.length) return;
      if (leaving.current === index) return;
      setError("");
      // 학생 신호 — 고름(묶음 걸음은 어느 물음인지 — 묶음 안 푼 차례)
      signals.record({
        type: "choose",
        choice: n,
        ...(questions.length > 1 ? { item: question.itemId } : {}),
      });
      setPending((before) => ({
        index,
        choices: {
          ...(before?.index === index ? before.choices : {}),
          [question.itemId]: n,
        },
      }));
      const mine = (v: PracticeExamView) =>
        v.current === index
          ? v.step?.items.find((q) => q.itemId === question.itemId)?.choice
          : undefined;
      send(
        { type: "answer", index, itemId: question.itemId, choice: n },
        { landed: (v) => v.current !== index || mine(v) === n },
      ).catch(() => {
        // 끝내 못 보냈다 — 고른 표시를 걷는다(이 걸음에서 그 뒤 다시 고르지 않았으면) · 한 줄
        if (!alive.current || examRef.current.current !== index) return;
        setPending((before) => {
          if (before?.index !== index || before.choices[question.itemId] !== n)
            return before;
          const rest = { ...before.choices };
          delete rest[question.itemId];
          return { index, choices: rest };
        });
        setError(ANSWER_FAILED);
      });
    },
    [exam.finished, index, questions.length, send, signals],
  );

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (!/^[1-5]$/.test(event.key) || event.repeat) return;
      if (
        event.target instanceof Element &&
        event.target.closest("input[type=text], textarea")
      )
        return;
      // 숫자 키는 아직 안 고른 첫 물음에 — 물음이 하나면 그 물음(고친 답도)
      const question =
        questions.find((q) => choiceOf(q) === null) ??
        (questions.length === 1 ? questions[0] : undefined);
      if (question) choose(question, Number(event.key));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [choose, choiceOf, index, questions]);

  function next() {
    if (!allChosen || leaving.current === index) return;
    setError("");
    autoFor.current = index;
    leaving.current = index;
    player.stop();
    signals.record({ type: "next", by: "student" });
    send(
      { type: "next", index },
      { landed: (v) => v.current !== index || v.finished },
    )
      .catch((reason: unknown) => {
        if (!alive.current || examRef.current.current !== index) return;
        // 넘기지 못했다 — 저절로 넘기기를 살려 두고(검토 F4) 까닭 한 줄. 서버에 답이 없으면(«이르다») 고른 표시를 걷는다
        autoFor.current = -1;
        if (
          reason instanceof PracticeSourceError &&
          reason.code === "NOT_YET"
        ) {
          // 학생 신호 — 잠긴 «다음»(서버에 답이 아직 없다) · 받기까지 남은 ms
          signals.record({
            type: "locked",
            left: Math.max(0, Math.round(reason.remainingMs ?? 0)),
          });
          setPending(null);
          setError(ANSWER_FAILED);
        } else setError(practiceErrorLine(reason));
      })
      .finally(() => {
        if (leaving.current === index) leaving.current = -1;
      });
  }

  const elapsed = Math.max(0, now + skew - Date.parse(exam.startedAt));
  const paused =
    audioTrouble?.index === index && !audioDone
      ? audioTrouble.paused
      : undefined;
  // 멈춘 동안은 10초 상한 없이 서버 마감까지 실제 남은 초 · 띠는 멈출 때마다 0 부터 마감까지를 채운다(3차 3F1 · 4차 4S1 —
  // 기준은 멈춘 때의 서버 시각으로 잰 남은 몫이라 10초보다 짧을 수도 있다)
  const span =
    paused && exam.deadline
      ? Math.max(1, Date.parse(exam.deadline) - (paused.at + skew))
      : EXAM_WINDOW_MS;
  const seconds =
    remaining === null
      ? null
      : paused
        ? Math.ceil(remaining / 1000)
        : audioDone
          ? Math.min(10, Math.ceil(remaining / 1000))
          : null;
  const fill =
    seconds !== null && remaining !== null
      ? Math.round(((span - Math.min(span, remaining)) / span) * 100)
      : 0;
  // 서버 음원 창 안에 남은 소리를 다 틀 수 있을 때만 — 마감(창 끝 + 5초)이 지났으면 당연히 없다(4F1)
  const resumable = !!paused && resumeUntil !== null && now < resumeUntil;

  return (
    <section
      className={`${s.app} ${s.solve}`}
      data-student-practice="true"
      data-listening-practice="solving"
      data-tone="navy"
      aria-label="실전처럼"
    >
      <SolveHeader
        no={questions.at(-1)?.number ?? Math.min(index + 1, exam.total)}
        of={exam.total}
        tag="실전처럼"
        right={<span className={s.elapsed}>경과 {clockText(elapsed)}</span>}
      />
      {questions.length ? (
        <div className={s.grow}>
          {questions.map((question, q) => (
            <div
              key={question.itemId}
              className={q > 0 ? s.nextQuestion : undefined}
            >
              <p className={s.legend} id={`${name}-${question.itemId}-stem`}>
                {question.number}. {stemText(question)}
              </p>
              {question.stemImage ? (
                // eslint-disable-next-line @next/next/no-img-element -- 회차 그림은 원천의 주소 그대로
                <img
                  className={s.stemImage}
                  src={source.imageUrl(
                    question.setId,
                    question.setVersion,
                    question.stemImage.key,
                  )}
                  alt={question.stemImage.alt ?? `${question.number}번 그림`}
                  width={question.stemImage.width}
                  height={question.stemImage.height}
                />
              ) : null}
              <Choices
                name={`${name}-${question.itemId}`}
                stemKo={question.stemKo}
                choices={question.choices}
                value={choiceOf(question)}
                onChange={(n) => choose(question, n)}
                imageUrl={(key) =>
                  source.imageUrl(question.setId, question.setVersion, key)
                }
                labelledBy={`${name}-${question.itemId}-stem`}
              />
            </div>
          ))}
        </div>
      ) : (
        <div className={s.grow} />
      )}
      {playedFailed === index ? (
        <AlertLine line={PLAYED_FAILED} />
      ) : stuck?.index === index ? (
        <AlertLine
          line={stuck.line}
          action={
            stuck.again
              ? { label: "다시 보내기", onClick: stuck.again }
              : undefined
          }
        />
      ) : audioTrouble?.index === index && !audioDone ? (
        <AlertLine line={audioTrouble.line} />
      ) : error ? (
        <AlertLine line={error} />
      ) : null}
      {(blocked === index || playedFailed === index) && !audioDone ? (
        <button
          type="button"
          className={`${s.btn} ${s.wide} ${s.bottom}`}
          onClick={() => {
            player.unlock();
            setBlocked(null);
            if (playedFailed === index) void begin(index);
            else playClip(index);
          }}
        >
          듣기 시작
        </button>
      ) : paused && resumable ? (
        <button
          type="button"
          className={`${s.btn} ${s.wide} ${s.bottom}`}
          onClick={() => {
            setAudioTrouble(null);
            playClip(index, paused.resumeAt);
          }}
        >
          이어 듣기
        </button>
      ) : audioTrouble?.index === index && audioTrouble.retry && !audioDone ? (
        <button
          type="button"
          className={`${s.btn} ${s.wide} ${s.bottom}`}
          onClick={() => {
            setAudioTrouble(null);
            playClip(index);
          }}
        >
          다시 듣기
        </button>
      ) : null}
      {!allChosen ? (
        <p className={s.lockline}>
          {questions.length > 1
            ? "두 물음의 답을 다 고르면 넘길 수 있습니다."
            : "답을 고르면 넘길 수 있습니다."}
        </p>
      ) : null}
      <button
        type="button"
        className={`${s.btn} ${s.pri} ${s.wide} ${s.big} ${s.fillbtn} ${s.bottom}`}
        disabled={!allChosen}
        onClick={next}
      >
        {seconds !== null && allChosen ? (
          <i
            className={s.fill}
            data-fill="true"
            style={{ width: `${fill}%` }}
            aria-hidden="true"
          />
        ) : null}
        <span className={s.fillLabel}>
          다음 문항{seconds !== null ? ` · ${seconds}초` : ""}
        </span>
      </button>
    </section>
  );
}

/**
 * 끝(final-8 의 16) — 밝은 판 · 맞힌 문항 · 걸린 시간 · 틀린 문항 · 유형별 · 틀린 문항 연습하기. «실전처럼» 낸 과제의 판은 걸린 시간
 * 자리에 점수와 합격선(다시 열어 본 결과에는 걸린 시간이 없다)이고, 이미 다시 해 본 문항은 연습에서 뺀다.
 */
export function ExamEnd({
  exam,
  title,
  elapsedMs,
  onPractice,
  listLabel = "회차 목록으로",
  onList,
}: {
  exam: PracticeExamView;
  title: string;
  elapsedMs: number | null;
  /** 틀린 문항 연습하기 — 없으면 단추를 그리지 않는다(숙제만인 학생 화면 · 원장님 2026-12-22) */
  onPractice?: () => void;
  /** 돌아가는 단추의 글 — 과제만 여는 학생 화면은 «과제 목록으로» */
  listLabel?: string;
  onList: () => void;
}) {
  const grade = exam.grade;
  const wrong = [...(exam.wrong ?? [])].sort((a, b) => a.number - b.number);
  const rows = useMemo(
    () =>
      Object.entries(grade?.byType ?? {}).map(([type, tally]) => ({
        type,
        correct: tally.correct,
        total: tally.total,
      })),
    [grade],
  );
  const total = grade?.total ?? exam.total;
  const { homework } = exam;
  const left = wrong.filter((w) => !w.practiced).length;
  const practice = left > 0 ? onPractice : undefined;
  return (
    <main className={s.app} aria-label="실전처럼 끝">
      <ResultTop
        eyebrow={`실전처럼 · ${title}`}
        label="맞힌 문항"
        value={grade?.correct ?? 0}
        total={total}
      />
      <Tiles
        tiles={[
          homework
            ? {
                label: "점수",
                value: grade ? String(grade.score) : "–",
                unit: "점",
                sub: grade
                  ? practiceExamPassLine(
                      grade.score >= homework.passMark,
                      homework.passMark,
                    )
                  : "",
                warn: !!grade && grade.score < homework.passMark,
              }
            : {
                label: "걸린 시간",
                value:
                  elapsedMs === null
                    ? "–"
                    : String(Math.max(1, Math.round(elapsedMs / 60_000))),
                unit: "분",
                sub: `${total}문항`,
              },
          {
            label: "틀린 문항",
            value: String(wrong.length),
            unit: "문항",
            sub: wrong.length
              ? `${wrong.map((w) => w.number).join(" · ")}번`
              : "없음",
          },
        ]}
      />
      <TypeBars head="맞힘 / 문항" rows={rows} />
      {wrong.length && !left ? (
        <p className={s.muted}>틀린 문항을 모두 연습했습니다.</p>
      ) : null}
      <div className={s.btns}>
        {practice ? (
          <button
            type="button"
            className={`${s.btn} ${s.pri} ${s.wide} ${s.big}`}
            onClick={practice}
          >
            틀린 {left}문항 연습하기
          </button>
        ) : null}
        <button
          type="button"
          className={`${s.btn} ${practice ? "" : s.pri} ${s.wide}`}
          onClick={onList}
        >
          {listLabel}
        </button>
      </div>
    </main>
  );
}
