"use client";

/**
 * 지문 과제 — 학생의 «주간 오답» 다시 풀기. 네 주의 목록 → 한 주 → 한 화면에 한 걸음(풀기 → 채점 → 다음).
 *
 * 화면이 지키는 것:
 *  - 응답에는 걸음이 모두 들어 있다. 앞 걸음을 채점하기 전에는 뒤 걸음(원 지문)을 그리지 않는다 — 늘 «아직 채점하지 않은 첫 걸음»만
 *    그리므로 묶음이 바뀌어 다시 불러와도 같다.
 *  - 한 번에 30개까지만 보낼 수 있어, 더 큰 걸음은 30개씩 끊어 앞에서부터 푼다.
 *  - 채점은 누른 것 하나에 열쇠 하나다. 응답을 잃고 같은 답을 다시 보낼 때만 같은 열쇠를 쓴다 — 답을 고쳤으면 새 채점이다.
 *  - 쓴 답은 채점될 때까지 이 화면이 들고 있다(목록에 다녀와도 · 409 로 다시 불러와도). 서버에는 채점할 때만 간다.
 */
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

import {
  ENGLISH_READING_WEEKLY_ANSWERS_MAX,
  ENGLISH_READING_WEEKLY_WEEKS,
  type EnglishReadingWeeklyAnswers,
  type EnglishReadingWeeklyResult,
  type EnglishReadingWeeklyView,
} from "@/contracts/englishReadingWeekly.contract";

import { weeklyStaleLine, weekLabel } from "./labels";
import s from "./reading.module.css";
import { blank, PassageSheet, QuestionCard, ReviewCard } from "./ReadingParts";
import {
  readingErrorLine,
  readingStale,
  type ReadingAnswers,
  type ReadingWeeklySource,
} from "./source";

type Week = EnglishReadingWeeklyView["weeks"][number];
/** 한 화면 — 걸음 하나, 또는 30개가 넘는 걸음을 끊은 조각 */
type Page = Week["steps"][number];
type Result = EnglishReadingWeeklyResult["results"][number];

/** 한 주를 푸는 중 */
interface Run {
  /** 그 주의 월요일 */
  week: string;
  period: string;
  /** 이미 다시 맞힌 문항까지 */
  all: boolean;
  /** 이번에 채점한 문항 — 틀렸어도 이번 차례에 다시 내지 않는다 */
  graded: ReadonlySet<string>;
  /** 채점한 화면의 수 */
  done: number;
  /** 방금 채점한 화면 — «다음»을 누를 때까지 결과를 보인다 */
  shown: { page: Page; results: readonly Result[] } | null;
}

/** 이번 차례에 남은 화면 — 앞에서부터 푼다 */
function pagesLeft(view: EnglishReadingWeeklyView, run: Run): Page[] {
  const week = view.weeks.find((entry) => entry.from === run.week);
  return (week?.steps ?? []).flatMap((step) => {
    const questions = step.questions.filter(
      ({ id, solvedLater }) => !run.graded.has(id) && (run.all || !solvedLater),
    );
    const size = ENGLISH_READING_WEEKLY_ANSWERS_MAX;
    return Array.from(
      { length: Math.ceil(questions.length / size) },
      (_, cut) => ({
        ...step,
        questions: questions.slice(cut * size, (cut + 1) * size),
      }),
    );
  });
}

export function ReadingWeekly({
  source,
  listHref,
}: {
  source: ReadingWeeklySource;
  /** 받은 과제 목록의 주소 */
  listHref: string;
}) {
  const [view, setView] = useState<EnglishReadingWeeklyView | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [alert, setAlert] = useState<string | null>(null);
  const [run, setRun] = useState<Run | null>(null);
  const [drafts, setDrafts] = useState<ReadingAnswers>({});
  const [busy, setBusy] = useState(false);
  const busyRef = useRef(false);
  /** 응답을 아직 못 받은 채점 — 같은 답을 다시 보낼 때 이 열쇠를 쓴다 */
  const sentRef = useRef<EnglishReadingWeeklyAnswers | null>(null);

  useEffect(() => {
    let live = true;
    source.weekly().then(
      (next) => live && setView(next),
      (reason: unknown) => live && setLoadError(readingErrorLine(reason)),
    );
    return () => {
      live = false;
    };
  }, [source]);

  /** 묶음이 바뀌어 거절됐다 — 다시 읽어 맞추고 까닭을 알린다 */
  async function reload(current: Run, page: Page) {
    const next = await source.weekly();
    const left = pagesLeft(next, current);
    const ids = new Set(
      left.flatMap(({ questions }) => questions.map(({ id }) => id)),
    );
    const dropped = page.questions.filter(
      ({ id }) => !ids.has(id) && !blank(drafts[id]),
    ).length;
    setView(next);
    setAlert(weeklyStaleLine(left.length > 0, dropped));
    if (!left.length) setRun(null);
  }

  async function grade(current: Run, page: Page) {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setAlert(null);
    const answers = Object.fromEntries(
      page.questions.map(({ id }) => [id, drafts[id] ?? ""]),
    );
    const lost = sentRef.current;
    const input =
      lost?.week === current.week &&
      JSON.stringify(lost.answers) === JSON.stringify(answers)
        ? lost
        : { requestId: crypto.randomUUID(), week: current.week, answers };
    sentRef.current = input;
    try {
      const { results, view: next } = await source.answerWeekly(input);
      sentRef.current = null;
      setView(next);
      setDrafts((before) =>
        Object.fromEntries(
          Object.entries(before).filter(([id]) => !(id in answers)),
        ),
      );
      setRun({
        ...current,
        graded: new Set([...current.graded, ...Object.keys(answers)]),
        done: current.done + 1,
        shown: { page, results },
      });
    } catch (reason) {
      if (readingStale(reason)) {
        sentRef.current = null;
        // 다시 읽지 못하면 보던 화면과 답을 그대로 둔다 — 다시 누르면 또 맞춘다
        await reload(current, page).catch((again: unknown) =>
          setAlert(readingErrorLine(again)),
        );
      } else setAlert(readingErrorLine(reason));
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }

  const openRun = (next: Run | null) => {
    setAlert(null);
    setRun(next);
  };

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

  const left = run ? pagesLeft(view, run) : [];
  const page = run?.shown?.page ?? left[0];
  if (run && page)
    return (
      <WeekPage
        key={`${run.done}:${run.shown ? "result" : "solve"}`}
        run={run}
        page={page}
        left={left.length}
        drafts={drafts}
        busy={busy}
        alert={alert}
        onAnswer={(id, value) =>
          setDrafts((before) => ({ ...before, [id]: value }))
        }
        onGrade={() => void grade(run, page)}
        onNext={() => openRun(left.length ? { ...run, shown: null } : null)}
        onList={() => openRun(null)}
      />
    );

  return (
    <div className={s.page}>
      <header className={s.head}>
        <div>
          <h1>주간 오답</h1>
          <span className={s.meta}>
            {`최근 ${ENGLISH_READING_WEEKLY_WEEKS}주 동안 틀린 문항을 다시 풉니다. 정답을 연 과제의 문항만 나옵니다.`}
          </span>
        </div>
        <Link className={s.back} href={listHref}>
          과제 목록
        </Link>
      </header>
      {alert ? (
        <p className={s.alert} role="alert">
          {alert}
        </p>
      ) : null}
      <ul className={s.tasks}>
        {view.weeks.map((week, order) => (
          <WeekRow
            key={week.from}
            week={week}
            thisWeek={order === 0}
            onOpen={(all) =>
              openRun({
                week: week.from,
                period: weekLabel(week),
                all,
                graded: new Set(),
                done: 0,
                shown: null,
              })
            }
          />
        ))}
      </ul>
    </div>
  );
}

/** 목록의 한 주 — 줄은 누르는 것이 아니다. 누르는 것은 줄 끝의 단추다(D-30) */
function WeekRow({
  week,
  thisWeek,
  onOpen,
}: {
  week: Week;
  thisWeek: boolean;
  onOpen: (all: boolean) => void;
}) {
  const left = week.count - week.solvedLater;
  const period = weekLabel(week);
  return (
    <li className={`${s.task} ${s.week}`}>
      <h3>{period}</h3>
      <p className={s.taskMeta}>
        {thisWeek ? <span className={s.chip}>이번 주</span> : null}
        {week.count ? (
          <>
            <span className={s.chip} data-tone={left ? "todo" : "done"}>
              {left ? `남은 문항 ${left}개` : "모두 다시 맞힘"}
            </span>
            <span>{`오답 ${week.count}개`}</span>
            <span>{`다시 맞힌 문항 ${week.solvedLater}개`}</span>
          </>
        ) : (
          <span>오답 없음</span>
        )}
      </p>
      {week.count ? (
        <div className={s.taskActions}>
          {left ? (
            <button
              type="button"
              className={`${s.btn} ${s.pri}`}
              aria-label={`${period} 남은 문항 풀기`}
              onClick={() => onOpen(false)}
            >
              남은 문항 풀기
            </button>
          ) : null}
          {/* 다시 맞힌 문항이 없으면 «전부»는 «남은»과 같다 */}
          {week.solvedLater ? (
            <button
              type="button"
              className={s.btn}
              aria-label={`${period} 전부 풀기`}
              onClick={() => onOpen(true)}
            >
              전부 풀기
            </button>
          ) : null}
        </div>
      ) : null}
    </li>
  );
}

/** 한 화면 — 푸는 중이거나, 방금 채점한 결과 */
function WeekPage({
  run,
  page,
  left,
  drafts,
  busy,
  alert,
  onAnswer,
  onGrade,
  onNext,
  onList,
}: {
  run: Run;
  page: Page;
  /** 아직 채점하지 않은 화면의 수 — 푸는 중이면 지금 화면도 든다 */
  left: number;
  drafts: ReadingAnswers;
  busy: boolean;
  alert: string | null;
  onAnswer: (id: string, value: string) => void;
  onGrade: () => void;
  onNext: () => void;
  onList: () => void;
}) {
  const { shown } = run;
  const [confirm, setConfirm] = useState(false);
  const [sheet, setSheet] = useState(false);
  const topRef = useRef<HTMLDivElement>(null);
  // 채점 · 다음으로 화면이 바뀌면 머리부터 보인다 — 앞 화면의 아래 단추 자리에 머물지 않게
  useEffect(() => {
    topRef.current?.scrollIntoView?.({ block: "start" });
  }, []);

  const total = run.done + left;
  const at = shown ? run.done : run.done + 1;
  /** 번호는 이번에 푸는 차례로 매긴다 — 과제마다 1번부터라 그대로 쓰면 겹친다. 원래 자리는 따로 적는다 */
  const before = run.graded.size - (shown ? page.questions.length : 0);
  const unanswered = page.questions.filter(({ id }) =>
    blank(drafts[id]),
  ).length;
  const count = (result: Result["result"]) =>
    shown?.results.filter((entry) => entry.result === result).length ?? 0;

  return (
    <div
      className={`${s.page} ${s.weekPage}`}
      data-student-practice="true"
      ref={topRef}
    >
      <header className={s.head}>
        <div>
          <h1>주간 오답</h1>
          <span className={s.meta}>{run.period}</span>
        </div>
        <button
          type="button"
          className={s.btn}
          disabled={busy}
          onClick={onList}
        >
          주간 오답 목록
        </button>
      </header>
      <div className={s.bar}>
        <b>{`묶음 ${at} / ${total}`}</b>
        <span className={s.steps} aria-hidden="true">
          {Array.from({ length: total }, (_, i) => (
            <i key={i} data-on={i < at ? "true" : undefined} />
          ))}
        </span>
        {shown ? (
          <span role="status">
            {`맞은 문항 ${count("correct")} / ${page.questions.length}`}
            {count("pending") ? ` · 견주어 볼 문항 ${count("pending")}개` : ""}
          </span>
        ) : (
          <span className={s.meta}>{`문항 ${page.questions.length}개`}</span>
        )}
      </div>
      <div className={page.passage ? s.split : undefined}>
        {page.passage ? (
          <section className={s.passage} aria-label="지문">
            <h2>지문</h2>
            <p className={s.passageText}>{page.passage}</p>
          </section>
        ) : null}
        <div
          className={page.passage ? s.questions : `${s.questions} ${s.wide}`}
        >
          {page.questions.map((original, index) => {
            const { id, taskTitle, setTitle } = original;
            const question = { ...original, number: before + index + 1 };
            const origin = `${taskTitle} · ${setTitle} · ${original.number}번`;
            if (!shown)
              return (
                <QuestionCard
                  key={id}
                  question={question}
                  value={drafts[id] ?? ""}
                  locked={busy}
                  origin={origin}
                  onChange={(value) => {
                    setConfirm(false);
                    onAnswer(id, value);
                  }}
                />
              );
            const result = shown.results.find((entry) => entry.id === id);
            return (
              <ReviewCard
                key={id}
                question={{
                  ...question,
                  answer: result?.answer ?? null,
                  result: result?.result ?? null,
                  review: result?.review ?? null,
                }}
                again={{ origin, previous: result?.previous ?? null }}
              />
            );
          })}
        </div>
      </div>
      <div className={s.actions}>
        {/* 누른 단추 곁에 적는다 — 폰에서는 이 줄이 화면 아래에 붙어 있어 머리의 알림은 안 보인다 */}
        {alert ? (
          <p className={s.alert} role="alert">
            {alert}
          </p>
        ) : null}
        {confirm ? (
          <>
            <span className={s.ask}>
              {`안 푼 문항 ${unanswered}개는 오답으로 채점합니다.`}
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
              onClick={() => {
                setConfirm(false);
                onGrade();
              }}
            >
              그대로 채점
            </button>
          </>
        ) : (
          <>
            {page.passage ? (
              <button
                type="button"
                className={`${s.btn} ${s.peek}`}
                onClick={() => setSheet(true)}
              >
                지문 보기
              </button>
            ) : null}
            {shown ? (
              <button
                type="button"
                className={`${s.btn} ${s.pri}`}
                onClick={onNext}
              >
                {left ? "다음 묶음" : "마치기"}
              </button>
            ) : (
              <button
                type="button"
                className={`${s.btn} ${s.pri}`}
                disabled={busy}
                onClick={() => (unanswered ? setConfirm(true) : onGrade())}
              >
                채점
              </button>
            )}
          </>
        )}
      </div>
      {sheet && page.passage ? (
        <PassageSheet passage={page.passage} onClose={() => setSheet(false)} />
      ) : null}
    </div>
  );
}
