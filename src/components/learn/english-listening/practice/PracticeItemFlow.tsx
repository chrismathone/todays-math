"use client";

/**
 * 한 문항의 흐름(D-166 · Hi-fi H1) — 듣기 → 문제 → 맞으면 받아쓰기 · 틀리면 «틀렸습니다» → 문장 다시 듣기 → 문제.
 * 차례는 서버가 지킨다 — 화면은 받은 판(`PracticeRunView.phase`)대로 그리고, 사건을 보낸 뒤 돌아온 판으로 갈아 끼운다.
 */
import { useCallback, useEffect, useId, useRef, useState } from "react";
import {
  practiceErrorLine,
  PracticeSourceError,
  type PracticeSource,
} from "./source";
import type { SegmentPlayer } from "./segmentPlayer";
import type {
  PracticeDictationForm,
  PracticeItemRecord,
  PracticeRunEvent,
  PracticeRunView,
} from "./types";
import { Choices, Dots, ListenRing, SolveHeader, Step } from "./parts";
import { nativeCount } from "./labels";
import { DictationEnd, PracticeDictation } from "./PracticeDictation";
import s from "./practice.module.css";

export interface SessionItem {
  setId: string;
  itemId: string;
  number: number;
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
}

const LISTENED_RETRIES = 5;
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

export function PracticeItemFlow({
  source,
  player,
  spec,
  index,
  onExit,
  onDone,
}: {
  source: PracticeSource;
  player: SegmentPlayer;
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
  const [remaining, setRemaining] = useState<number | null>(null);
  const [blocked, setBlocked] = useState(false);
  const [busy, setBusy] = useState(false);
  // 사건은 늘 «방금 받은 판»의 번호로 보낸다 — 판을 바꾸는 곳은 `apply` 하나
  const runRef = useRef<PracticeRunView | null>(null);
  const apply = useCallback((view: PracticeRunView) => {
    runRef.current = view;
    setRun(view);
  }, []);
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      player.stop();
    };
  }, [player]);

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
      })
      .then(
        (view) => {
          if (cancelled) return;
          apply(view);
          setWrongIntro(
            view.phase === "practice" &&
              (view.practice?.heard.length ?? 0) === 0,
          );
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
  ]);

  const send = useCallback(
    async (
      event: PracticeRunEvent,
      quiet: readonly string[] = [],
    ): Promise<PracticeRunView | null> => {
      const current = runRef.current;
      if (!current) return null;
      try {
        const view = await source.runEvent(
          current.runId,
          current.revision,
          event,
        );
        if (alive.current) {
          apply(view);
          setError("");
        }
        return view;
      } catch (reason) {
        if (!alive.current) return null;
        if (
          reason instanceof PracticeSourceError &&
          reason.code === "CONFLICT"
        ) {
          const fresh = await source.getRun(current.runId).catch(() => null);
          if (fresh && alive.current) apply(fresh);
        }
        if (!(
          reason instanceof PracticeSourceError && quiet.includes(reason.code)
        ))
          setError(practiceErrorLine(reason));
        throw reason;
      }
    },
    [apply, source],
  );

  // ── 듣기: 문항 구간을 한 번 튼다. 끝나면 «듣기 끝» ──
  const listen = useCallback(() => {
    const view = runRef.current;
    if (!view) return;
    const total = view.audio.endMs - view.audio.startMs;
    setRemaining(total);
    setBlocked(false);
    const playback = player.play(
      source.setAudioUrl(view.setId, view.audio.assetId),
      view.audio.startMs,
      view.audio.endMs,
      (elapsed) => setRemaining(total - elapsed),
    );
    playback.done.then(
      async (ended) => {
        if (!ended || !alive.current) return;
        setRemaining(0);
        for (let attempt = 0; attempt < LISTENED_RETRIES; attempt++) {
          try {
            await send({ type: "listened" }, ["TOO_EARLY"]);
            return;
          } catch (reason) {
            if (!(
              reason instanceof PracticeSourceError &&
              reason.code === "TOO_EARLY"
            ))
              return;
            await wait(1000);
          }
        }
      },
      () => {
        if (alive.current) setBlocked(true);
      },
    );
  }, [player, send, source]);

  const listenKey = run?.phase === "listen" ? run.runId : null;
  useEffect(() => {
    if (listenKey) listen();
  }, [listenKey, listen]);

  // ── 다시 듣기: 문장 하나를 튼다. 끝까지 들으면 «들음» ──
  const playSentence = useCallback(
    (at: number) => {
      const view = runRef.current;
      const time = view?.sentenceTimes[at];
      if (!view || !time) return;
      player
        .play(
          source.setAudioUrl(view.setId, view.audio.assetId),
          time.startMs,
          time.endMs,
        )
        .done.then(
          (ended) => {
            if (ended && alive.current)
              void send({ type: "heard", sentence: at }, ["TOO_EARLY"]).catch(
                () => {},
              );
          },
          () => {
            if (alive.current) setBlocked(true);
          },
        );
    },
    [player, send, source],
  );

  const relistening = run?.phase === "practice" && !wrongIntro;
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

  async function confirm() {
    if (selected === null || busy) return;
    setBusy(true);
    try {
      const view = await send({ type: "answer", choice: selected });
      if (!view) return;
      setSelected(null);
      if (view.phase === "practice") {
        player.stop();
        setWrongIntro(true);
        setCursor(0);
      } else if (view.phase === "done") onDone(view.result?.record ?? null);
    } catch {
      // 까닭은 알림 줄에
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
    if (busy) return;
    setBusy(true);
    player.stop();
    try {
      await send({ type: "retry" });
      setSelected(null);
    } catch {
      // 알림 줄
    } finally {
      if (alive.current) setBusy(false);
    }
  }

  function exit() {
    player.stop();
    onExit();
  }

  const header = (
    <SolveHeader
      no={index + 1}
      of={spec.items.length}
      tag={spec.mode === "wrong" ? "틀린 문항" : undefined}
      onExit={exit}
    />
  );
  const alert = error ? (
    <p className={s.alert} role="alert">
      {error}
    </p>
  ) : null;
  const tone = spec.mode === "wrong" && relistening ? "navy" : undefined;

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
  else if (run.phase === "listen") {
    const total = run.audio.endMs - run.audio.startMs;
    body = (
      <>
        {header}
        <Step>듣기</Step>
        <div className={s.grow}>
          <ListenRing remainingMs={remaining ?? total} totalMs={total} />
          <p className={s.listenNote}>대화를 한 번 들려줍니다.</p>
        </div>
        {alert}
        {blocked ? (
          <button
            type="button"
            className={`${s.btn} ${s.pri} ${s.wide} ${s.big} ${s.bottom}`}
            onClick={() => {
              player.unlock();
              listen();
            }}
          >
            듣기 시작
          </button>
        ) : null}
      </>
    );
  } else if (run.phase === "question" && run.question) {
    const q = run.question;
    body = (
      <>
        {header}
        <Step>문제</Step>
        <div className={s.grow}>
          <p className={s.legend}>
            {q.number}. {q.stemKo}
          </p>
          {q.stemImage ? (
            // eslint-disable-next-line @next/next/no-img-element -- 회차 그림은 원천의 주소 그대로
            <img
              className={s.stemImage}
              src={source.imageUrl(run.setId, q.stemImage.key)}
              alt={q.stemImage.alt ?? `${q.number}번 그림`}
              width={q.stemImage.width}
              height={q.stemImage.height}
            />
          ) : null}
          <Choices
            name={name}
            choices={q.choices}
            value={selected}
            onChange={setSelected}
            imageUrl={(key) => source.imageUrl(run.setId, key)}
          />
        </div>
        {alert}
        <button
          type="button"
          className={`${s.btn} ${s.pri} ${s.wide} ${s.big} ${s.bottom}`}
          disabled={selected === null || busy}
          onClick={() => void confirm()}
        >
          확인
        </button>
      </>
    );
  } else if (run.phase === "practice" && run.practice && wrongIntro) {
    body = (
      <>
        {header}
        <div className={`${s.grow} ${s.middle}`}>
          <div className={s.wrong}>
            <h2>틀렸습니다</h2>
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
  } else if (run.phase === "practice" && run.practice) {
    const p = run.practice;
    const count = p.sentences.length;
    const at = Math.min(cursor, count - 1);
    const sentence = p.sentences[at]!;
    const all = p.heard.length >= count;
    const note = all
      ? "다 들었습니다."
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
        {p.translationAllowed ? (
          <div className={s.swrow}>
            <label className={s.sw}>
              <input
                type="checkbox"
                checked={p.translationOn}
                onChange={(event) =>
                  void send({
                    type: "translation",
                    on: event.target.checked,
                  }).catch(() => {})
                }
              />
              <span className={s.track} aria-hidden="true" />
              해석 보기
            </label>
          </div>
        ) : null}
        <div className={`${s.grow} ${s.middle}`}>
          <div className={s.sent}>
            <span className={s.spk}>{sentence.speaker}</span>
            <p className={s.en} lang="en">
              {sentence.en}
            </p>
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
              disabled={at >= count - 1}
              onClick={() => move(at + 1)}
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
          onClick={() => void backToQuestion()}
        >
          문제로 돌아가기
        </button>
      </>
    );
  } else if (run.phase === "dictation" && run.dictation) {
    body = (
      <PracticeDictation
        key={run.dictation.attempts}
        header={header}
        run={run}
        source={source}
        player={player}
        send={send}
        alert={alert}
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
