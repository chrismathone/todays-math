"use client";

/**
 * 지문 과제 — 학생 풀이 화면. 시작 전(규칙) → 푸는 중(묶음 차례) → 결과 → 해설.
 *
 * 화면이 지키는 것:
 *  - 묶음은 종이의 차례다. 넘어간 묶음은 다시 그리지 않는다(뒤 묶음의 원 지문이 앞 묶음의 답을 보여 준다) — 서버도 막는다.
 *  - 정답 · 해설은 서버가 실어 준 때에만 있다(`review`). 화면은 정답을 모른다.
 *  - 답은 고칠 때마다 잠깐 뒤 저장하고, 넘기기 · 제출은 그 답을 실어 보낸다. 저장이 실패하면 화면의 답은 그대로 둔다.
 *  - 넘기기 · 제출은 누른 때의 차수 · 묶음에만 보낸다. 기다리는 사이 다른 기기에서 바뀌었으면 보내지 않고 알린다.
 *  - 제한 시간은 서버 시계로 센다(`serverNow` 와 기기 시계의 차를 뺀다). 0 이 되면 제출한다.
 *  - 시간이 끝났거나 받는 기간이 지났으면 아래 단추는 어느 묶음에서든 «제출»이다 — 다음 묶음으로 갈 수 없기 때문이다.
 *  - 받는 기간이 지났으면(뷰의 `closed` · 저장이 `CLOSED` 로 거절) 답 칸을 잠근다 — 서버가 저장된 답으로만 채점한다.
 *
 * 원천은 주입이다 — 운영은 학생 API, `/dev/english-reading` 과 시험은 서버 없는 원천(같은 순수 함수).
 */
import Link from "next/link";
import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";

import type { EnglishReadingStudentView } from "@/contracts/englishReadingStudent.contract";

import {
  answerRows,
  BLOCK_LINE,
  CIRCLED,
  clockLabel,
  closedSolvingLine,
  dueLabel,
  RESULT_TEXT,
  ruleLines,
  STALE_LINE,
  unsavedLine,
} from "./labels";
import s from "./reading.module.css";
import {
  readingClosed,
  readingErrorLine,
  readingMoved,
  readingStale,
  type ReadingAnswers,
  type ReadingSource,
} from "./source";

type View = EnglishReadingStudentView;
type Bundle = View["sets"][number]["bundles"][number];
type Question = Bundle["questions"][number];
type SaveState = "idle" | "dirty" | "saving" | "saved" | "failed";

/** 답을 고친 뒤 저장까지 기다리는 시간 */
const SAVE_DELAY_MS = 1500;
const SAVE_LINE: Record<SaveState, string> = {
  idle: "",
  dirty: "저장 전",
  saving: "저장 중",
  saved: "저장됨",
  failed: "저장하지 못했습니다",
};
const RESULT_TONE = {
  correct: "done",
  wrong: "wrong",
  pending: "wait",
} as const;

const openBundleOf = (view: View): Bundle | null =>
  view.sets
    .flatMap((set) => set.bundles)
    .find((bundle) => bundle.state === "open") ?? null;

const stepKey = (ordinal: number, step: number) => `${ordinal}:${step}`;
/** 푸는 중인 걸음의 열쇠 — 바뀌면 화면의 답을 서버의 답으로 다시 읽는다 */
const stepKeyOf = (view: View) =>
  view.attempt?.status === "open"
    ? stepKey(view.attempt.ordinal, view.attempt.step)
    : null;

const blank = (value: string | null | undefined) => !value || !value.trim();

const CIRCLED_MARK = /([①-⑳])/;

/** 앱 글꼴의 원문자(①~⑳)는 글자보다 작게 그려진다 — 편집 화면과 같은 값으로 키운다 */
function marked(text: string) {
  if (!CIRCLED_MARK.test(text)) return text;
  return text.split(CIRCLED_MARK).map((piece, order) =>
    CIRCLED_MARK.test(piece) ? (
      <span className={s.circled} key={order}>
        {piece}
      </span>
    ) : (
      piece
    ),
  );
}

/** 발문 — 서버가 가른 조각 그대로(밑줄 · 부정어의 굵은 밑줄) */
function Prompt({ parts }: { parts: NonNullable<Question["prompt"]> }) {
  return (
    <p className={s.prompt}>
      {parts.map((part, order) =>
        part.underline ? (
          <u key={order}>
            {part.strong ? (
              <strong>{marked(part.text)}</strong>
            ) : (
              marked(part.text)
            )}
          </u>
        ) : (
          <span key={order}>{marked(part.text)}</span>
        ),
      )}
    </p>
  );
}

/** 보기 — 시험지 꼴(번호 원 + 글). 글이 없는 문항은 번호만 한 줄로 */
function ChoiceList({
  question,
  value,
  onChange,
  answerKey,
}: {
  question: Question;
  value: string | null;
  /** 없으면 읽기 전용(결과 · 해설) */
  onChange?: (value: string) => void;
  /** 해설에서 — 정답 번호 */
  answerKey?: string;
}) {
  const texts = Array.from(
    { length: question.choices },
    (_, i) => question.options?.[i] ?? "",
  );
  const pills = texts.every((text) => !text);
  return (
    <div className={pills ? `${s.choices} ${s.pills}` : s.choices}>
      {texts.map((text, i) => {
        const n = String(i + 1);
        const body = (
          <>
            <span className={s.cn} data-number={i + 1} aria-hidden="true" />
            {pills ? null : <span className={s.choiceText}>{text}</span>}
          </>
        );
        return onChange ? (
          <label key={n} className={s.choice}>
            <input
              className="sr-only"
              type="radio"
              name={`reading-${question.id}`}
              checked={value === n}
              onChange={() => onChange(n)}
              aria-label={text ? `${CIRCLED[i]} ${text}` : CIRCLED[i]}
            />
            {body}
          </label>
        ) : (
          <div
            key={n}
            className={s.choice}
            data-mine={value === n ? "true" : undefined}
            data-key={answerKey === n ? "true" : undefined}
          >
            {body}
          </div>
        );
      })}
    </div>
  );
}

const choiceMark = (value: string | null) =>
  value && /^[1-5]$/.test(value) ? CIRCLED[Number(value) - 1]! : null;

function QuestionCard({
  question,
  value,
  locked,
  onChange,
}: {
  question: Question;
  value: string;
  /** 답을 더 받지 않는다 — 보이기만 한다 */
  locked: boolean;
  onChange: (value: string) => void;
}) {
  return (
    <fieldset
      className={s.q}
      disabled={locked}
      aria-label={`${question.number}번 ${question.label}`}
    >
      <div className={s.qHead}>
        <span className={s.qNo}>{question.number}</span>
        <span className={s.chip}>{question.label}</span>
      </div>
      {question.prompt ? <Prompt parts={question.prompt} /> : null}
      {question.kind === "choice" ? (
        <ChoiceList
          question={question}
          value={value || null}
          onChange={onChange}
        />
      ) : (
        <textarea
          className={s.answer}
          rows={answerRows(question.label)}
          value={value}
          maxLength={3000}
          onChange={(event) => onChange(event.target.value)}
          aria-label={`${question.number}번 답`}
          placeholder="답"
          autoCapitalize="off"
          autoCorrect="off"
          spellCheck={false}
        />
      )}
    </fieldset>
  );
}

/** 결과 · 해설의 문항 — 고칠 수 없다. 정답과 해설은 서버가 실어 준 때에만 */
function ReviewCard({ question }: { question: Question }) {
  const review = question.review;
  const mine =
    question.kind === "choice"
      ? (choiceMark(question.answer) ?? "없음")
      : blank(question.answer)
        ? "없음"
        : question.answer!;
  return (
    <fieldset
      className={s.q}
      aria-label={`${question.number}번 ${question.label}`}
    >
      <div className={s.qHead}>
        <span className={s.qNo}>{question.number}</span>
        <span className={s.chip}>{question.label}</span>
        {question.result ? (
          <span className={s.chip} data-tone={RESULT_TONE[question.result]}>
            {RESULT_TEXT[question.result]}
          </span>
        ) : null}
      </div>
      {question.prompt ? <Prompt parts={question.prompt} /> : null}
      {question.kind === "choice" ? (
        <ChoiceList
          question={question}
          value={question.answer}
          answerKey={review?.answer}
        />
      ) : null}
      <p className={s.answers}>
        <span>내 답 {marked(mine)}</span>
        {review ? (
          <span data-tone="key">
            정답{" "}
            {marked(
              question.kind === "choice"
                ? (choiceMark(review.answer) ?? review.answer)
                : review.answer,
            )}
          </span>
        ) : null}
      </p>
      {review?.explanation ? (
        <dl className={s.reviewRow}>
          <dt>해설</dt>
          <dd>{review.explanation}</dd>
        </dl>
      ) : null}
    </fieldset>
  );
}

/** 폰 — 문항을 풀다가 지문을 다시 본다(아래에서 올라오는 창) */
function PassageSheet({
  passage,
  onClose,
}: {
  passage: string;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal?.();
  }, []);
  return (
    <dialog ref={ref} className={s.sheet} onClose={onClose} aria-label="지문">
      <div className={s.sheetHead}>
        <h2>지문</h2>
        <button type="button" className={s.btn} onClick={onClose}>
          닫기
        </button>
      </div>
      <p className={s.passageText}>{passage}</p>
    </dialog>
  );
}

export function ReadingTaskApp({
  taskId,
  source,
  listHref,
}: {
  taskId: string;
  source: ReadingSource;
  /** 받은 과제 목록의 주소 */
  listHref: string;
}) {
  const [view, setView] = useState<View | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [alert, setAlert] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [draft, setDraft] = useState<ReadingAnswers>({});
  const [confirm, setConfirm] = useState(false);
  const [reviewing, setReviewing] = useState(false);
  const [sheet, setSheet] = useState(false);
  const [saveState, setSaveState] = useState<SaveState>("idle");
  /**
   * 받는 기간이 지났다 — 열 때 이미 지난 것은 뷰의 `attempt.closed` 가, 화면이 열려 있는 동안 지난 것은 서버의 거절(`CLOSED`)이 알린다.
   * 한 번 지난 기간은 되돌아오지 않으므로 켜기만 한다. 푸는 중이 아닌 화면에서는 `next.reason` 의 «closed» 가 같은 말을 한다
   */
  const [closed, setClosed] = useState(false);
  const closedRef = useRef(false);
  /** 서버 시계 − 기기 시계 */
  const [skew, setSkew] = useState(0);
  const [nowMs, setNowMs] = useState(0);

  const draftRef = useRef<ReadingAnswers>({});
  const attemptRef = useRef(0);
  const revisionRef = useRef(0);
  const stepKeyRef = useRef<string | null>(null);
  const dirtyRef = useRef(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  /** 저장은 한 줄로 세운다 — 판 번호가 엇갈리지 않게 */
  const chainRef = useRef<Promise<void>>(Promise.resolve());
  const expiredRef = useRef<string | null>(null);
  const headId = useId();

  const close = useCallback(() => {
    closedRef.current = true;
    setClosed(true);
  }, []);

  /** 서버의 답을 화면에 얹는다. 같은 걸음이면 화면에서 고치던 답은 그대로 둔다 */
  const apply = useCallback(
    (next: View) => {
      const key = stepKeyOf(next);
      attemptRef.current = next.attempt?.ordinal ?? 0;
      revisionRef.current = next.attempt?.revision ?? 0;
      if (key === null || key !== stepKeyRef.current) {
        const answers: ReadingAnswers = {};
        for (const question of openBundleOf(next)?.questions ?? [])
          if (question.answer !== null) answers[question.id] = question.answer;
        draftRef.current = answers;
        dirtyRef.current = false;
        setDraft(answers);
        setSaveState("idle");
        setConfirm(false);
        setSheet(false);
      }
      stepKeyRef.current = key;
      const device = Date.now();
      setSkew(Date.parse(next.serverNow) - device);
      setNowMs(device);
      if (next.attempt?.closed) close();
      setView(next);
    },
    [close],
  );

  useEffect(() => {
    let live = true;
    source.view(taskId).then(
      (next) => live && apply(next),
      (reason: unknown) => live && setLoadError(readingErrorLine(reason)),
    );
    return () => {
      live = false;
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [apply, source, taskId]);

  /** 다른 창 · 다른 기기에서 먼저 바뀌었으면 다시 읽어 맞춘다 — 다시 읽었으면 참 */
  const resync = useCallback(async () => {
    try {
      apply(await source.view(taskId));
      return true;
    } catch {
      // 다시 읽기도 실패하면 알림만 남는다 — 다음 요청이 다시 맞춘다
      return false;
    }
  }, [apply, source, taskId]);

  const cancelTimer = () => {
    if (!timerRef.current) return;
    clearTimeout(timerRef.current);
    timerRef.current = null;
  };

  /** 고친 답을 저장한다(묶음은 넘기지 않는다) */
  const flush = useCallback(() => {
    cancelTimer();
    chainRef.current = chainRef.current.then(async () => {
      if (!dirtyRef.current || stepKeyRef.current === null) return;
      dirtyRef.current = false;
      setSaveState("saving");
      try {
        apply(
          await source.save(taskId, {
            attempt: attemptRef.current,
            revision: revisionRef.current,
            answers: draftRef.current,
            advance: false,
          }),
        );
        setSaveState(dirtyRef.current ? "dirty" : "saved");
      } catch (reason) {
        dirtyRef.current = true;
        setSaveState("failed");
        if (readingClosed(reason)) close();
        const before = stepKeyRef.current;
        // 다른 묶음 · 다른 차수로 바뀌면 고치던 답이 화면에서 사라진다 — 말없이 바꾸지 않는다
        if (
          readingStale(reason) &&
          (await resync()) &&
          stepKeyRef.current !== before
        )
          setAlert(STALE_LINE.unsaved);
      }
    });
    return chainRef.current;
  }, [apply, close, resync, source, taskId]);

  const setAnswer = (id: string, value: string) => {
    const next = { ...draftRef.current, [id]: value };
    draftRef.current = next;
    dirtyRef.current = true;
    setDraft(next);
    setSaveState("dirty");
    setConfirm(false);
    cancelTimer();
    timerRef.current = setTimeout(() => void flush(), SAVE_DELAY_MS);
  };

  /** 화면을 바꾸는 요청 하나 — 실패하면 까닭을 알린다. 화면이 낡아 거절됐으면 다시 읽어 맞춘다 */
  const act = useCallback(
    async (work: () => Promise<View>) => {
      setBusy(true);
      setAlert(null);
      try {
        apply(await work());
        return true;
      } catch (reason) {
        // 받는 기간이 지난 것은 화면마다 제 자리에 적는다(풀이 화면의 알림 · 단추가 서던 자리)
        if (readingClosed(reason)) close();
        else {
          const reloaded = readingStale(reason) && (await resync());
          setAlert(
            reloaded && readingMoved(reason)
              ? STALE_LINE.refused
              : readingErrorLine(reason),
          );
        }
        return false;
      } finally {
        setBusy(false);
      }
    },
    [apply, close, resync],
  );

  /**
   * 넘기기 · 제출 — 기다리던 저장을 걷고(답은 이 요청이 실어 간다) 가던 저장이 끝난 뒤, 저장과 같은 줄에 세워 보낸다.
   * `pressed` 는 누른 화면의 것이다. 보내기 직전에 지금 것과 견줘 다르면 보내지 않는다:
   *  - 차수 · 묶음이 바뀌었다 — 앞에서 누른 «제출»이 새 차수를 제출하지 않게.
   *  - 받는 기간이 지난 것을 그사이 알았다 — 서버는 저장되지 않은 답을 말없이 버린다. 그것을 알리고 다시 누르게 한다. 그래서 고친 답을
   *    둔 채 제출하면 먼저 저장해 본다.
   * 시간이 끝나 스스로 내는 제출은 그 차수의 것이라 `at` 이 없다(어느 묶음에서든 낸다).
   */
  const send = useCallback(
    (
      kind: "advance" | "submit",
      pressed: { ordinal: number; at?: { step: number; closed: boolean } },
    ) => {
      const { ordinal, at } = pressed;
      cancelTimer();
      setConfirm(false);
      setBusy(true);
      if (kind === "submit" && at && !at.closed) void flush();
      chainRef.current = chainRef.current.then(async () => {
        const here = stepKeyRef.current;
        const same = at
          ? here === stepKey(ordinal, at.step)
          : here !== null && attemptRef.current === ordinal;
        if (!same || (at && at.closed !== closedRef.current)) {
          setBusy(false);
          // 나머지는 이미 알렸다 — 스스로 내려던 것은 저장이 거절될 때, 받는 기간은 풀이 화면의 줄이
          if (!same && at) setAlert(STALE_LINE.unsent);
          return;
        }
        const input = {
          attempt: attemptRef.current,
          revision: revisionRef.current,
          answers: draftRef.current,
        };
        const done = await act(() =>
          kind === "advance"
            ? source.save(taskId, { ...input, advance: true })
            : source.submit(taskId, input),
        );
        if (done && kind === "submit") setReviewing(false);
        if (!done && stepKeyRef.current === here) dirtyRef.current = true;
      });
    },
    [act, flush, source, taskId],
  );

  const attempt = view?.attempt ?? null;
  const solving = attempt?.status === "open";
  const ordinal = attempt?.ordinal ?? 0;
  const endsAt = solving ? attempt.endsAt : null;
  const remaining =
    endsAt === null ? null : Date.parse(endsAt) - (nowMs + skew);
  const timeUp = remaining !== null && remaining <= 0;

  useEffect(() => {
    if (endsAt === null) return;
    const id = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(id);
  }, [endsAt]);

  // 시간이 끝나면 한 번 제출한다 — 실패하면 아래 줄의 «제출» 단추가 남는다
  useEffect(() => {
    if (!timeUp || endsAt === null || expiredRef.current === endsAt) return;
    expiredRef.current = endsAt;
    send("submit", { ordinal });
  }, [endsAt, ordinal, send, timeUp]);

  const bundle = useMemo(() => (view ? openBundleOf(view) : null), [view]);

  if (loadError)
    return (
      <div className={s.page}>
        <p className={s.alert} role="alert">
          {loadError}
        </p>
        <Link className={s.btn} href={listHref}>
          과제 목록
        </Link>
      </div>
    );
  if (!view) return <p className={s.loading}>불러오는 중</p>;

  const head = (
    <header className={s.head}>
      <div>
        <h1 id={headId}>{view.title}</h1>
        <span className={s.meta}>{dueLabel(view.dueDate)}</span>
      </div>
      {solving ? null : (
        <Link className={s.back} href={listHref}>
          과제 목록
        </Link>
      )}
    </header>
  );
  const alertLine = alert ? (
    <p className={s.alert} role="alert">
      {alert}
    </p>
  ) : null;

  // ── 푸는 중 ──────────────────────────────────────────────
  if (solving && bundle) {
    const last = attempt.step >= attempt.steps - 1 || timeUp || closed;
    // 받는 기간이 지나면 서버는 지금 화면의 답을 버리고 저장된 답으로 채점한다 — 안 푼 문항이 아니라 저장되지 않은 답을 세어 알린다
    const unsaved = closed
      ? bundle.questions.filter(
          (question) =>
            (draft[question.id] ?? "").trim() !==
            (question.answer ?? "").trim(),
        ).length
      : 0;
    const unanswered = closed
      ? 0
      : bundle.questions.filter((question) => blank(draft[question.id])).length;
    const missing = closed
      ? `${unsaved ? `${unsavedLine(unsaved)} ` : ""}저장된 답으로 제출합니다. `
      : unanswered
        ? `안 푼 문항 ${unanswered}개. `
        : "";
    return (
      <div className={s.page} data-student-practice="true">
        {head}
        {closed ? (
          <p className={s.alert} role="alert">
            {closedSolvingLine(unsaved)}
          </p>
        ) : null}
        {alertLine}
        <div className={s.bar}>
          <b>{`묶음 ${attempt.step + 1} / ${attempt.steps}`}</b>
          <span className={s.steps} aria-hidden="true">
            {Array.from({ length: attempt.steps }, (_, i) => (
              <i key={i} data-on={i <= attempt.step ? "true" : undefined} />
            ))}
          </span>
          {attempt.ordinal > 1 ? (
            <span className={s.chip}>{`${attempt.ordinal}차`}</span>
          ) : null}
          {/* 문항 번호는 종이와 같이 세트마다 1번부터다 — 어느 세트인지를 같이 적는다 */}
          <span className={s.meta}>
            {[
              view.sets.find((set) => set.bundles.includes(bundle))?.title,
              `문항 ${bundle.questions.length}개`,
            ]
              .filter(Boolean)
              .join(" · ")}
          </span>
          {remaining !== null ? (
            <span
              className={s.timer}
              role="timer"
              aria-label="남은 시간"
              data-low={remaining < 60_000 ? "true" : undefined}
            >
              {clockLabel(remaining)}
            </span>
          ) : null}
        </div>
        <div className={bundle.passage ? s.split : undefined}>
          {bundle.passage ? (
            <section className={s.passage} aria-label="지문">
              <h2>지문</h2>
              <p className={s.passageText}>{bundle.passage}</p>
            </section>
          ) : null}
          <div
            className={
              bundle.passage
                ? s.questions
                : bundle.questions.every((question) => !question.prompt)
                  ? `${s.questions} ${s.sheetGrid}`
                  : `${s.questions} ${s.wide}`
            }
          >
            {bundle.questions.map((question) => (
              <QuestionCard
                key={question.id}
                question={question}
                value={draft[question.id] ?? ""}
                locked={closed}
                onChange={(value) => setAnswer(question.id, value)}
              />
            ))}
          </div>
        </div>
        <div className={s.actions}>
          {confirm ? (
            <>
              <span className={s.ask}>
                {last
                  ? `${missing}제출하면 고칠 수 없습니다.`
                  : `${missing}넘어가면 이 묶음은 고칠 수 없습니다.`}
              </span>
              <button
                type="button"
                className={s.btn}
                onClick={() => setConfirm(false)}
              >
                취소
              </button>
              <button
                type="button"
                className={`${s.btn} ${s.pri}`}
                disabled={busy}
                onClick={() =>
                  send(last ? "submit" : "advance", {
                    ordinal,
                    at: { step: attempt.step, closed },
                  })
                }
              >
                {last ? (unanswered ? "그대로 제출" : "제출하기") : "넘어가기"}
              </button>
            </>
          ) : (
            <>
              <span
                className={s.state}
                data-tone={saveState}
                aria-live="polite"
              >
                {SAVE_LINE[saveState]}
              </span>
              {bundle.passage ? (
                <button
                  type="button"
                  className={`${s.btn} ${s.peek}`}
                  onClick={() => setSheet(true)}
                >
                  지문 보기
                </button>
              ) : null}
              <button
                type="button"
                className={`${s.btn} ${s.pri}`}
                disabled={busy}
                onClick={() => setConfirm(true)}
              >
                {last ? "제출" : "다음 묶음"}
              </button>
            </>
          )}
        </div>
        {sheet && bundle.passage ? (
          <PassageSheet
            passage={bundle.passage}
            onClose={() => setSheet(false)}
          />
        ) : null}
      </div>
    );
  }

  // ── 시작 전 ──────────────────────────────────────────────
  if (!attempt)
    return (
      <div className={s.page}>
        {head}
        {alertLine}
        <section className={`${s.panel} ${s.intro}`} aria-labelledby={headId}>
          <ul className={s.rules}>
            {ruleLines(view).map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
          {closed ? (
            <p className={s.note}>{BLOCK_LINE.closed}</p>
          ) : view.next.allowed ? (
            <button
              type="button"
              className={`${s.btn} ${s.pri} ${s.big}`}
              disabled={busy}
              onClick={() =>
                void act(() => source.start(taskId, { attempt: 1 }))
              }
            >
              시작
            </button>
          ) : (
            <p className={s.note}>
              {view.next.reason ? BLOCK_LINE[view.next.reason] : ""}
            </p>
          )}
        </section>
      </div>
    );

  // ── 결과 · 해설 ───────────────────────────────────────────
  const { released } = attempt;

  if (reviewing)
    return (
      <div className={s.page}>
        {head}
        {alertLine}
        <div className={s.resultActions}>
          <button
            type="button"
            className={s.btn}
            onClick={() => setReviewing(false)}
          >
            결과로
          </button>
        </div>
        {view.sets.map((set) => {
          const passage =
            set.bundles.find((item) => item.passage)?.passage ?? null;
          const cards = (
            <div className={passage ? s.questions : `${s.questions} ${s.wide}`}>
              {set.bundles
                .flatMap((item) => item.questions)
                .sort((a, b) => a.number - b.number)
                .map((question) => (
                  <ReviewCard key={question.id} question={question} />
                ))}
            </div>
          );
          return (
            <section key={set.id}>
              <h2 className={s.setTitle}>{set.title}</h2>
              {passage ? (
                <div className={s.split}>
                  <section className={s.passage} aria-label="지문">
                    <h2>지문</h2>
                    <p className={s.passageText}>{passage}</p>
                  </section>
                  {cards}
                </div>
              ) : (
                cards
              )}
            </section>
          );
        })}
      </div>
    );

  const passMark = view.rules.passMark;
  const passed = passMark !== null && (attempt.score ?? 0) >= passMark;
  return (
    <div className={s.page}>
      {head}
      {alertLine}
      <section className={`${s.panel} ${s.result}`} aria-labelledby={headId}>
        <div className={s.score}>
          <b>{attempt.score ?? 0}</b>
          <span>점</span>
        </div>
        <div className={s.summary}>
          <strong>{`맞은 문항 ${attempt.correct ?? 0} / ${attempt.total}`}</strong>
          {passMark === null ? null : (
            <span>
              <span className={s.chip} data-tone={passed ? "done" : "wait"}>
                {passed ? `목표 ${passMark}점 채움` : `목표 ${passMark}점`}
              </span>
            </span>
          )}
          {attempt.provisional ? (
            <span className={s.note}>
              선생님 확인 뒤 점수가 바뀔 수 있습니다.
            </span>
          ) : null}
          {view.history.length > 1 ? (
            <span className={s.history}>
              {view.history.map((entry) => (
                <span key={entry.ordinal} className={s.chip}>
                  {`${entry.ordinal}차 ${entry.score}점`}
                </span>
              ))}
            </span>
          ) : null}
        </div>
        {/* 번호는 세트마다 1번부터다(종이와 같다) — 세트가 둘 이상이면 세트 이름으로 갈라 적는다 */}
        <div className={s.markSets}>
          {/* 정답을 열기 전에는 서버가 문항별 정오를 주지 않는다. 언제 열리는지는 뷰에 없어 적지 않는다 */}
          {released ? null : (
            <p className={s.note}>문항별 정오와 정답은 아직 볼 수 없습니다.</p>
          )}
          {view.sets.map((set) => {
            const marks = set.bundles
              .flatMap((item) => item.questions)
              .filter((question) => question.result !== null)
              .sort((a, b) => a.number - b.number);
            if (marks.length === 0) return null;
            return (
              <div key={set.id} className={s.markSet}>
                {view.sets.length > 1 ? <h3>{set.title}</h3> : null}
                <ul
                  className={s.marks}
                  aria-label={
                    view.sets.length > 1
                      ? `${set.title} 문항별 결과`
                      : "문항별 결과"
                  }
                >
                  {marks.map((question) => (
                    <li key={question.id} className={s.mark}>
                      {question.number}
                      <span
                        className={s.chip}
                        data-tone={RESULT_TONE[question.result!]}
                      >
                        {RESULT_TEXT[question.result!]}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
        <div className={s.resultActions}>
          {released ? (
            <button
              type="button"
              className={s.btn}
              disabled={busy}
              onClick={() =>
                void act(() =>
                  source.review(taskId, { attempt: attempt.ordinal }),
                ).then((done) => done && setReviewing(true))
              }
            >
              해설 보기
            </button>
          ) : null}
          {/* 목표를 채운 학생에게는 기간이 지난 것이 까닭이 아니다 */}
          {closed && view.next.reason !== "passed" ? (
            <span className={s.note}>{BLOCK_LINE.closed}</span>
          ) : view.next.allowed ? (
            <button
              type="button"
              className={`${s.btn} ${s.pri}`}
              disabled={busy}
              onClick={() =>
                void act(() =>
                  source.start(taskId, { attempt: attempt.ordinal + 1 }),
                )
              }
            >
              다시 풀기
            </button>
          ) : view.next.reason ? (
            <span className={s.note}>{BLOCK_LINE[view.next.reason]}</span>
          ) : null}
        </div>
      </section>
    </div>
  );
}
