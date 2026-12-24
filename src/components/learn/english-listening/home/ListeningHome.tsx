"use client";

/**
 * 학생 «영어듣기» 홈(원장님 2026-12-23 «시작화면 고도화» · «미래에 숙제가 있다는 사실, 과거에 내가 뭐했다는 사실을 알 수 있게»).
 *
 * 넓은 화면: 왼쪽에 오늘 과제(문항마다 칸인 진행 띠 · 큰 단추) → 밀린 과제 → 선생님이 배정한 듣기(앞으로의 과제는 달력의 «예정» 칸 — 되풀이하지 않는다),
 * 오른쪽에 달력(달 이동 · 날마다 상태 · 날을 누르면 아래에 그날). 폰은 같은 차례로 한 줄.
 * 자료는 부르는 쪽이 주는 읽기 함수 넷으로 받는다 — 운영은 서버, `/dev/listening-home` 은 지어낸 자료.
 */
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import type { ListeningStudentListItem } from "@/contracts/englishListeningStudentHttp.contract";
import type {
  PracticeCalendarDay,
  PracticeStudentCalendar,
} from "@/contracts/listeningPracticeHttp.contract";
import {
  homeworkPortions,
  homeworkTitle,
  isExamPortion,
  portionLeft,
  portionLine,
  type HomeworkPortion,
} from "../practice/homework";
import type { PracticeToday } from "../practice/types";
import {
  addDays,
  dayLabel,
  dayState,
  entryChip,
  entryLine,
  entryTitle,
  monthCells,
  monthLabel,
  monthTally,
  shiftMonth,
  stateWord,
  WEEKDAYS,
} from "./calendarView";
import s from "./ListeningHome.module.css";

/** 과제 한 몫의 이름 — 달력과 같게 첫 자료 이름 · 자료가 여럿이면 «… 외 n» */
function portionTitle(portion: HomeworkPortion): string {
  const first = portion.items[0];
  const sets = new Set(portion.items.map((i) => i.setId)).size;
  return `${(first && homeworkTitle(first)) || "듣기평가 과제"}${sets > 1 ? ` 외 ${sets - 1}` : ""}`;
}

/** 늦은 몫을 받는 날 수 — 서버 `HOMEWORK_LATE_DAYS` 와 같다 */
const LATE_DAYS = 7;

export interface ListeningHomeLoaders {
  today: () => Promise<PracticeToday | null>;
  calendar: (month: string) => Promise<PracticeStudentCalendar | null>;
  assignments: () => Promise<ListeningStudentListItem[]>;
}

const ASSIGNMENT_STATUS = {
  ready: "시작 전",
  in_progress: "학습 중",
  submitted: "제출 완료",
  interrupted: "중단 · 선생님 확인 필요",
  expired: "기간 종료",
  cancelled: "취소",
};
const when = (value: string) =>
  new Intl.DateTimeFormat("ko-KR", {
    month: "numeric",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(value));

export function ListeningHome({
  loaders,
  portionHref,
  dayHref,
  assignmentHref,
  homeLink,
  readingLink,
}: {
  loaders: ListeningHomeLoaders;
  /** 과제 한 몫을 여는 주소 */
  portionHref: (homeworkId: string, date: string) => string;
  /** 달력에서 고른 날의 과제를 여는 주소(풀 수 있는 날만) */
  dayHref?: (homeworkId: string, date: string) => string;
  assignmentHref: (id: string) => string;
  /** 수학도 하는 학생의 «학습 홈» — 영어만 하면 없다 */
  homeLink?: string | null;
  /** 지문 과제(받은 지문 · 문법 과제 목록) — 그 기능이 켜져 있을 때만 준다(2026-12-23) */
  readingLink?: string | null;
}) {
  const [today, setToday] = useState<PracticeToday | null>(null);
  const [items, setItems] = useState<ListeningStudentListItem[] | null>(null);
  const [calendar, setCalendar] = useState<PracticeStudentCalendar | null>(
    null,
  );
  const [month, setMonth] = useState<string | null>(null);
  const [picked, setPicked] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [reload, setReload] = useState(0);

  useEffect(() => {
    let live = true;
    void Promise.all([loaders.today(), loaders.assignments()])
      .then(([t, a]) => {
        if (!live) return;
        setToday(t);
        setItems(a);
        setMonth((m) => m ?? (t?.date ?? "").slice(0, 7));
      })
      .catch((reason: unknown) => {
        if (live)
          setError(
            reason instanceof Error
              ? reason.message
              : "목록을 불러오지 못했습니다.",
          );
      });
    return () => {
      live = false;
    };
  }, [loaders, reload]);

  useEffect(() => {
    if (!month) return;
    let live = true;
    void loaders
      .calendar(month)
      .then((c) => {
        if (live) setCalendar(c);
      })
      .catch(() => {
        if (live) setCalendar(null);
      });
    return () => {
      live = false;
    };
  }, [loaders, month, reload]);

  // 창에 돌아오면 다시 읽는다(선생님이 그사이 과제를 걸거나 거둘 수 있다)
  useEffect(() => {
    const again = () => {
      if (document.visibilityState !== "hidden") setReload((n) => n + 1);
    };
    window.addEventListener("focus", again);
    document.addEventListener("visibilitychange", again);
    return () => {
      window.removeEventListener("focus", again);
      document.removeEventListener("visibilitychange", again);
    };
  }, []);

  const portions = useMemo(() => homeworkPortions(today), [today]);
  const todays = portions.filter((p) => !p.late);
  const late = portions.filter((p) => p.late && portionLeft(p).length > 0);
  const date = today?.date ?? calendar?.today ?? "";
  // 달력 칸은 끝낸 문항만 센다 — 오늘 몫을 하던 중이면(풀던 문항이 있으면) «하는 중»으로 오늘 카드와 맞춘다
  const shownCalendar = useMemo(() => {
    if (!calendar) return null;
    const going = new Set(
      portions
        .filter((p) => p.items.some((i) => i.status !== "todo"))
        .map((p) => `${p.homework.homeworkId}|${p.date}`),
    );
    return {
      ...calendar,
      days: calendar.days.map((d) => ({
        ...d,
        homeworks: d.homeworks.map((h) =>
          h.state === "open" && going.has(`${h.homeworkId}|${d.date}`)
            ? { ...h, state: "partial" as const }
            : h,
        ),
      })),
    };
  }, [calendar, portions]);

  if (error)
    return (
      <main className={s.page} data-product="english">
        <div className={s.notice} role="alert">
          <p>{error}</p>
          <button
            type="button"
            className={s.button}
            onClick={() => {
              setError("");
              setReload((n) => n + 1);
            }}
          >
            다시 불러오기
          </button>
        </div>
      </main>
    );

  return (
    <main className={s.page} data-product="english">
      <header className={s.head}>
        <div>
          {/* 날짜는 윗줄에 있다(원장님 2026-12-23) — 제목은 읽는 기계에만 */}
          <h1 className={s.srOnly}>영어듣기 · 오늘 과제</h1>
        </div>
        {homeLink || readingLink ? (
          <span style={{ display: "inline-flex", gap: 8 }}>
            {readingLink ? (
              <Link href={readingLink} prefetch={false} className={s.button}>
                지문 과제
              </Link>
            ) : null}
            {homeLink ? (
              <Link href={homeLink} prefetch={false} className={s.button}>
                학습 홈
              </Link>
            ) : null}
          </span>
        ) : null}
      </header>
      {items === null ? (
        <p role="status" className={s.notice}>
          과제를 불러오는 중입니다…
        </p>
      ) : (
        <div className={s.columns}>
          <div className={s.main}>
            <TodaySection
              portions={todays}
              upcoming={calendar?.upcoming ?? []}
              href={portionHref}
            />
            {late.length ? (
              <section className={s.section} aria-labelledby="late-head">
                <h2 id="late-head">밀린 과제</h2>
                <ul className={s.rows}>
                  {late.map((p) => (
                    <PortionRow
                      key={p.key}
                      portion={p}
                      href={portionHref(p.homework.homeworkId, p.date)}
                    />
                  ))}
                </ul>
              </section>
            ) : null}
            {items.length ? (
              <section
                className={`${s.section} ${s.after}`}
                aria-labelledby="assigned-head"
              >
                <h2 id="assigned-head">선생님이 배정한 듣기</h2>
                <ul className={s.rows}>
                  {items.map((item) => (
                    <li key={item.id} className={s.row}>
                      <div>
                        <p className={s.meta}>
                          {item.mode === "practice" ? "듣기 연습" : "짧은 평가"}{" "}
                          · {ASSIGNMENT_STATUS[item.status]}
                        </p>
                        <p className={s.rowTitle}>{item.title}</p>
                        <p className={s.meta}>
                          {when(item.opensAt)} ~ {when(item.closesAt)}
                        </p>
                      </div>
                      <Link
                        href={assignmentHref(item.id)}
                        prefetch={false}
                        className={s.button}
                      >
                        {item.status === "submitted"
                          ? "제출·복습 확인"
                          : item.status === "in_progress"
                            ? "이어 하기"
                            : "열기"}
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}
          </div>
          <aside className={s.side}>
            {month ? (
              <CalendarCard
                month={month}
                calendar={calendar?.month === month ? shownCalendar : null}
                today={date}
                picked={picked}
                onPick={setPicked}
                onMonth={(m) => {
                  setMonth(m);
                  setPicked(null);
                }}
                dayHref={dayHref ?? portionHref}
              />
            ) : null}
          </aside>
        </div>
      )}
    </main>
  );
}

/** 오늘 과제 — 문항마다 칸인 진행 띠와 큰 단추. 없으면 다음 과제 날 */
function TodaySection({
  portions,
  upcoming,
  href,
}: {
  portions: HomeworkPortion[];
  upcoming: PracticeCalendarDay[];
  href: (homeworkId: string, date: string) => string;
}) {
  const next = upcoming[0];
  return (
    <section className={s.section} aria-labelledby="today-head">
      <h2 id="today-head">오늘 과제</h2>
      {portions.length === 0 ? (
        <div className={s.empty}>
          <p>오늘은 과제가 없습니다.</p>
          {next ? (
            <p className={s.meta}>
              다음 과제 {dayLabel(next.date)} ·{" "}
              {next.homeworks.map((h) => `${h.planned}문항`).join(" · ")}
            </p>
          ) : null}
        </div>
      ) : (
        portions.map((p) => {
          const left = portionLeft(p).length;
          const going = p.items.some((i) => i.status !== "todo");
          const done = p.items.filter((i) => i.status === "done").length;
          const finished = isExamPortion(p) ? !!p.exam?.finished : left === 0;
          return (
            <article key={p.key} className={s.today}>
              <div className={s.todayText}>
                <p className={s.todayTitle}>{portionTitle(p)}</p>
                <p className={s.meta}>{portionLine(p)}</p>
                <ol
                  className={s.strip}
                  aria-label={`${p.items.length}문항 중 ${done}문항 끝냄`}
                >
                  {p.items.map((item) => (
                    <li
                      key={item.itemId}
                      className={s[`cell_${item.status}`]}
                      title={item.number ? `${item.number}번` : undefined}
                    />
                  ))}
                </ol>
                <p className={s.count}>
                  <strong>{done}</strong> / {p.items.length}문항
                </p>
              </div>
              {finished && !isExamPortion(p) ? (
                <p className={s.finished}>오늘 과제를 마쳤습니다.</p>
              ) : (
                <Link
                  href={href(p.homework.homeworkId, p.date)}
                  prefetch={false}
                  className={s.start}
                >
                  {p.exam?.finished
                    ? "결과 보기"
                    : going
                      ? "이어 하기"
                      : "시작"}
                </Link>
              )}
            </article>
          );
        })
      )}
    </section>
  );
}

function PortionRow({
  portion,
  href,
}: {
  portion: HomeworkPortion;
  href: string;
}) {
  const going = portion.items.some((i) => i.status !== "todo");
  return (
    <li className={`${s.row} ${s.lateRow}`}>
      <div>
        <p className={s.meta}>
          {dayLabel(portion.date)} 몫 ·{" "}
          {dayLabel(addDays(portion.date, LATE_DAYS))}
          까지
        </p>
        <p className={s.rowTitle}>{portionTitle(portion)}</p>
        <p className={s.meta}>
          {isExamPortion(portion)
            ? portionLine(portion)
            : `${portionLeft(portion).length}문항 남음`}
        </p>
      </div>
      <Link href={href} prefetch={false} className={s.button}>
        {going ? "이어 하기" : "시작"}
      </Link>
    </li>
  );
}

function CalendarCard({
  month,
  calendar,
  today,
  picked,
  onPick,
  onMonth,
  dayHref,
}: {
  month: string;
  calendar: PracticeStudentCalendar | null;
  today: string;
  picked: string | null;
  onPick: (date: string) => void;
  onMonth: (month: string) => void;
  dayHref: (homeworkId: string, date: string) => string;
}) {
  const byDate = useMemo(
    () => new Map((calendar?.days ?? []).map((d) => [d.date, d])),
    [calendar],
  );
  const weeks = useMemo(() => monthCells(month), [month]);
  const tally = calendar ? monthTally(calendar.days, today) : null;
  // 학생이 누른 날만 아래에 펼친다 — 처음부터 오늘을 펼치면 왼쪽 «오늘 과제»와 같은 말이다(원장님 2026-12-23 «중복 멘트 제거»)
  const shown = picked;
  const day = shown ? byDate.get(shown) : undefined;
  const thisMonth = today.slice(0, 7);
  return (
    <section className={s.section} aria-labelledby="calendar-head">
      <h2 id="calendar-head">과제 달력</h2>
      <div className={s.calendar}>
        <div className={s.calHead}>
          {tally ? (
            <p className={s.tally}>
              지난 과제 날 {tally.due}일 중 <strong>{tally.done}일</strong> 다
              함{tally.ahead ? ` · 남은 과제 날 ${tally.ahead}일` : ""}
            </p>
          ) : (
            <p className={s.tally}>&nbsp;</p>
          )}
          <div className={s.monthNav}>
            <button
              type="button"
              aria-label="지난달"
              onClick={() => onMonth(shiftMonth(month, -1))}
            >
              ‹
            </button>
            <button
              type="button"
              className={s.monthName}
              onClick={() => onMonth(thisMonth)}
              disabled={month === thisMonth}
              title={month === thisMonth ? undefined : "이번 달로"}
            >
              {monthLabel(month)}
            </button>
            <button
              type="button"
              aria-label="다음 달"
              onClick={() => onMonth(shiftMonth(month, 1))}
            >
              ›
            </button>
          </div>
        </div>
        <table className={s.grid}>
          <thead>
            <tr>
              {WEEKDAYS.map((w) => (
                <th key={w} scope="col">
                  {w}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {weeks.map((week, i) => (
              <tr key={i}>
                {week.map((date, j) => {
                  if (!date) return <td key={j} />;
                  const entry = byDate.get(date);
                  const n = Number(date.slice(8));
                  const cls = [
                    s.day,
                    date === today ? s.isToday : "",
                    date === shown ? s.isPicked : "",
                  ].join(" ");
                  if (!entry)
                    return (
                      <td key={date} className={cls}>
                        <span className={s.dayNo}>{n}</span>
                      </td>
                    );
                  const state = dayState(entry);
                  return (
                    <td key={date} className={cls}>
                      <button
                        type="button"
                        className={`${s.dayButton} ${s[`st_${state}`]}`}
                        aria-pressed={date === shown}
                        aria-label={`${dayLabel(date)} ${stateWord(state, date, today)}`}
                        onClick={() => onPick(date)}
                      >
                        <span className={s.dayTop}>
                          <span className={s.dayNo}>{n}</span>
                          <span className={s.mark}>
                            {stateWord(state, date, today)}
                          </span>
                        </span>
                        {/* 그날 무엇을 · 얼마나 — 둘까지 보이고 나머지는 «외 n» */}
                        {entry.homeworks.slice(0, 2).map((h) => (
                          <span key={h.homeworkId} className={s.chip}>
                            {entryChip(h)}
                          </span>
                        ))}
                        {entry.homeworks.length > 2 ? (
                          <span className={s.chip}>
                            외 {entry.homeworks.length - 2}
                          </span>
                        ) : null}
                      </button>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
        <div className={s.dayDetail} aria-live="polite">
          {shown && day ? (
            <>
              <p className={s.detailDate}>{dayLabel(shown)}</p>
              <ul>
                {day.homeworks.map((h) => (
                  <li key={h.homeworkId}>
                    <div>
                      <p className={s.rowTitle}>{entryTitle(h)}</p>
                      <p className={s.meta}>
                        <span className={`${s.badge} ${s[`st_${h.state}`]}`}>
                          {stateWord(h.state, shown, today)}
                        </span>{" "}
                        {entryLine(h)}
                      </p>
                    </div>
                    {h.canDo ? (
                      <Link
                        href={dayHref(h.homeworkId, shown)}
                        prefetch={false}
                        className={s.button}
                      >
                        {h.done || h.state === "partial" ? "이어 하기" : "시작"}
                      </Link>
                    ) : null}
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <p className={s.meta}>
              {calendar
                ? calendar.days.length
                  ? "날짜를 누르면 그날 과제가 보입니다."
                  : "이 달에는 과제가 없습니다."
                : "달력을 불러오는 중입니다…"}
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
