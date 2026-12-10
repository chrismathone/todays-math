"use client";

/**
 * 실전처럼(D-166 · Hi-fi H1 final-8 · 9) — 고르기 창(회차 · 판) → 안내(밝은 판) → 도는 중(남색) → 끝(밝은 판).
 *  - 대화는 문항마다 한 번 — 문항이 뜨면 `played` 를 적고 튼다(운영 음원은 그 뒤에 열린다).
 *  - «다음 문항»은 답을 고르면 풀리고, 안 고르면 잠긴다. 음성 끝 10초 뒤 저절로 넘어간다(안 고른 문항은 틀림).
 *  - 시간이 지나 서버가 먼저 넘겼으면(409 MOVED_ON · FINISHED) 거절에 실린 새 상태로 간다.
 *  - PC 는 숫자 키 1 ~ 5 로도 답한다. 시작하면 나갈 수 없다(나가기 없음 · 아래 메뉴 숨김).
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
  practiceErrorLine,
  PracticeSourceError,
  type PracticeSource,
} from "./source";
import type { SegmentPlayer } from "./segmentPlayer";
import type {
  PracticeExamEvent,
  PracticeExamQuestion,
  PracticeExamView,
  PracticeSetSummary,
} from "./types";
import { clock as clockText, KIND_LONG, KINDS } from "./labels";
import { Choices, SolveHeader } from "./parts";
import { ResultTop, Tiles, TypeBars } from "./PracticeResult";
import s from "./practice.module.css";

export const EXAM_WINDOW_MS = 10_000;
/** 저절로 넘기기가 «이르다» 말고 다른 까닭(망)으로 거절되면 이만큼 뒤에 다시 보낸다 */
const EXAM_GRACE_MS = 2_500;
const AUTO_NEXT_TRIES = 6;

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
  const apply = useCallback((view: PracticeExamView) => {
    examRef.current = view;
    setExam(view);
  }, []);
  const [error, setError] = useState("");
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

  /** 사건은 차례대로 · 늘 방금 받은 판 번호로. 시간이 지나 넘어갔으면 거절에 실린 새 상태를 쓴다. */
  const send = useCallback(
    (event: PracticeExamEvent, quiet = false) => {
      const run = queue.current.then(async () => {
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
          if (alive.current && reason instanceof PracticeSourceError) {
            if (reason.exam) apply(reason.exam);
            // 시간이 지나 넘어갔거나 끝났다 — 새 상태로 갈아 끼우고 이어 간다(«이르다»는 부른 쪽이 기다려 다시)
            if (
              reason.exam &&
              (reason.code === "MOVED_ON" || reason.code === "FINISHED")
            ) {
              if (!quiet) setError(practiceErrorLine(reason));
              return reason.exam;
            }
            if (reason.code === "CONFLICT") {
              const fresh = await source
                .getExam(current.examId)
                .catch(() => null);
              if (fresh && alive.current) apply(fresh);
            }
          }
          throw reason;
        }
      });
      queue.current = run.catch(() => undefined);
      return run;
    },
    [apply, source],
  );

  const playClip = useCallback(
    (index: number) => {
      const view = examRef.current;
      const clip = source.examClip(view);
      if (!clip || view.current !== index) return;
      player.play(clip.url, clip.startMs, clip.endMs).done.then(
        async (finished) => {
          if (!finished || !alive.current) return;
          const at = clock.now();
          setEnded({ index, at });
          setNow(at);
          for (let attempt = 0; attempt < 5; attempt++) {
            try {
              await send({ type: "audioEnded", index }, true);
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
        () => {
          if (alive.current) setBlocked(index);
        },
      );
    },
    [clock, player, send, source],
  );

  const begin = useCallback(
    async (index: number) => {
      try {
        await send({ type: "played", index }, true);
      } catch {
        return;
      }
      playClip(index);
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
    void begin(shown);
  }, [unplayed, shown, begin]);

  useEffect(() => {
    if (exam.finished) {
      player.stop();
      onFinished(exam, clock.now());
    }
  }, [exam, clock, onFinished, player]);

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
  const target =
    localEnd !== null
      ? localEnd + EXAM_WINDOW_MS
      : exam.deadline
        ? Date.parse(exam.deadline)
        : null;
  const remaining = target === null ? null : Math.max(0, target - now);

  // 마감이 지나면 저절로 넘긴다 — 서버가 아직이면(시계 차 · 409 «이르다») 서버가 말한 남은 시간 뒤에 다시 보낸다.
  // 서버가 시각으로 이미 넘긴 걸음의 «다음»은 200 · 상태 그대로라 몇 번 보내도 한 번만 넘어간다(연습 서버 5차 §0-22).
  const autoFor = useRef(-1);
  const autoNext = useCallback(
    async function go(at: number, tries = 0): Promise<void> {
      try {
        await send({ type: "next", index: at }, true);
      } catch (reason) {
        if (!alive.current || tries >= AUTO_NEXT_TRIES) return;
        const wait =
          reason instanceof PracticeSourceError &&
          reason.code === "NOT_YET" &&
          typeof reason.remainingMs === "number"
            ? reason.remainingMs + 100
            : EXAM_GRACE_MS;
        clock.after(wait, () => {
          const now = examRef.current;
          if (!alive.current || now.finished || now.current !== at) return;
          void go(at, tries + 1);
        });
      }
    },
    [clock, send],
  );
  useEffect(() => {
    if (exam.finished || remaining === null || remaining > 0) return;
    if (autoFor.current === index) return;
    autoFor.current = index;
    void autoNext(index);
  }, [exam.finished, remaining, index, autoNext]);

  const choose = useCallback(
    (question: PracticeExamQuestion, n: number) => {
      if (exam.finished || n < 1 || n > question.choices.length) return;
      setError("");
      setPending((before) => ({
        index,
        choices: {
          ...(before?.index === index ? before.choices : {}),
          [question.itemId]: n,
        },
      }));
      void send({
        type: "answer",
        index,
        itemId: question.itemId,
        choice: n,
      }).catch(() => {});
    },
    [exam.finished, index, send],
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
  }, [choose, choiceOf, questions]);

  function next() {
    if (!allChosen) return;
    setError("");
    autoFor.current = index;
    player.stop();
    void send({ type: "next", index }).catch(() => {});
  }

  const elapsed = Math.max(0, now - Date.parse(exam.startedAt));
  const seconds =
    audioDone && remaining !== null
      ? Math.min(10, Math.ceil(remaining / 1000))
      : null;
  const fill =
    seconds !== null && remaining !== null
      ? Math.round(
          ((EXAM_WINDOW_MS - Math.min(EXAM_WINDOW_MS, remaining)) /
            EXAM_WINDOW_MS) *
            100,
        )
      : 0;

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
              <p className={s.legend}>
                {question.number}. {question.stemKo}
              </p>
              {question.stemImage ? (
                // eslint-disable-next-line @next/next/no-img-element -- 회차 그림은 원천의 주소 그대로
                <img
                  className={s.stemImage}
                  src={source.imageUrl(exam.setId, question.stemImage.key)}
                  alt={question.stemImage.alt ?? `${question.number}번 그림`}
                  width={question.stemImage.width}
                  height={question.stemImage.height}
                />
              ) : null}
              <Choices
                name={`${name}-${question.itemId}`}
                choices={question.choices}
                value={choiceOf(question)}
                onChange={(n) => choose(question, n)}
                imageUrl={(key) => source.imageUrl(exam.setId, key)}
              />
            </div>
          ))}
        </div>
      ) : (
        <div className={s.grow} />
      )}
      {error ? (
        <p className={s.alert} role="alert">
          {error}
        </p>
      ) : null}
      {blocked === index && !audioDone ? (
        <button
          type="button"
          className={`${s.btn} ${s.wide} ${s.bottom}`}
          onClick={() => {
            player.unlock();
            setBlocked(null);
            playClip(index);
          }}
        >
          듣기 시작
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

/** 끝(final-8 의 16) — 밝은 판 · 맞힌 문항 · 걸린 시간 · 틀린 문항 · 유형별 · 틀린 문항 연습하기 */
export function ExamEnd({
  exam,
  title,
  elapsedMs,
  onPractice,
  onList,
}: {
  exam: PracticeExamView;
  title: string;
  elapsedMs: number | null;
  onPractice: () => void;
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
          {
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
      <div className={s.btns}>
        {wrong.length ? (
          <button
            type="button"
            className={`${s.btn} ${s.pri} ${s.wide} ${s.big}`}
            onClick={onPractice}
          >
            틀린 {wrong.length}문항 연습하기
          </button>
        ) : null}
        <button
          type="button"
          className={`${s.btn} ${wrong.length ? "" : s.pri} ${s.wide}`}
          onClick={onList}
        >
          회차 목록으로
        </button>
      </div>
    </main>
  );
}
