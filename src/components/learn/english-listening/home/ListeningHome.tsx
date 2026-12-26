"use client";

/**
 * 학생 «영어듣기» 홈(원장님 2026-12-23 «시작화면 고도화» · «미래에 숙제가 있다는 사실, 과거에 내가 뭐했다는 사실을 알 수 있게»).
 *
 * 넓은 화면: 왼쪽에 오늘 과제(문항마다 칸인 진행 띠 · 큰 단추) → 밀린 과제 → 선생님이 배정한 듣기(앞으로의 과제는 달력의 «예정» 칸 — 되풀이하지 않는다),
 * 오른쪽에 달력(`CalendarCard`). 폰은 같은 차례로 한 줄. 영어 홈이 서면 달력은 거기에 있다(원장님 2026-12-24 «달력도 홈으로
 * 옮기고») — `withCalendar={false}` 면 오른쪽은 밀린 과제와 배정한 듣기다.
 * 자료는 부르는 쪽이 주는 읽기 함수 넷으로 받는다 — 운영은 서버, `/dev/listening-home` 은 지어낸 자료.
 */
import Link from "next/link";
import { useEffect, useEffectEvent, useMemo, useState } from "react";
import { readFailure } from "../../../readFailure";
import { useListRefresh } from "../../useReturnRefresh";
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
import { CalendarCard } from "./CalendarCard";
import { addDays, dayLabel, listeningDays } from "./calendarView";
import s from "./ListeningHome.module.css";

/** 과제 한 몫의 이름 — 달력과 같게 첫 자료 이름 · 자료가 여럿이면 «… 외 n» (영어 홈도 쓴다) */
export function portionTitle(portion: HomeworkPortion): string {
  const first = portion.items[0];
  const sets = new Set(portion.items.map((i) => i.setId)).size;
  return `${(first && homeworkTitle(first)) || "듣기평가 과제"}${sets > 1 ? ` 외 ${sets - 1}` : ""}`;
}

/** 늦은 몫을 받는 날 수 — 서버 `HOMEWORK_LATE_DAYS` 와 같다 */
export const LATE_DAYS = 7;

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
  assignmentHref,
  withCalendar = true,
}: {
  loaders: ListeningHomeLoaders;
  /** 과제 한 몫을 여는 주소 */
  portionHref: (homeworkId: string, date: string) => string;
  assignmentHref: (id: string) => string;
  /** 달력을 이 화면에 두나 — 영어 홈이 없을 때(지문 과제 스위치가 꺼짐)만 */
  withCalendar?: boolean;
}) {
  const [today, setToday] = useState<PracticeToday | null>(null);
  const [items, setItems] = useState<ListeningStudentListItem[] | null>(null);
  const [calendar, setCalendar] = useState<PracticeStudentCalendar | null>(
    null,
  );
  const [month, setMonth] = useState<string | null>(null);
  const [deniedMonth, setDeniedMonth] = useState<string | null>(null);
  const calendarBlocked = useEffectEvent(() => deniedMonth === month);
  const { error, setFailure, turn: reload, again } = useListRefresh();
  const failure = useEffectEvent((reason: unknown) => {
    if (items && readFailure(reason) === "temporary") return;
    setItems(null);
    setToday(null);
    setCalendar(null);
    setFailure({
      reason,
      message:
        reason instanceof Error
          ? reason.message
          : "목록을 불러오지 못했습니다.",
    });
  });

  useEffect(() => {
    let live = true;
    // 달력에는 오늘 날짜만 필요하다. 달력이 없는 화면도 오늘 몫이 비었으면 다음 과제 날을 보여 준다.
    const daily = loaders.today().then((next) => {
      if (live) {
        const needed =
          next &&
          (withCalendar || !next.homeworks.some((h) => h.items.length > 0));
        setMonth((m) => (needed ? m || next.date.slice(0, 7) : null));
      }
      return next;
    });
    void Promise.all([daily, loaders.assignments()])
      .then(([t, a]) => {
        if (!live) return;
        setToday(t);
        setItems(a);
        setFailure(null);
      })
      .catch((reason: unknown) => {
        if (live) failure(reason);
      });
    return () => {
      live = false;
    };
  }, [loaders, reload, withCalendar, setFailure]);

  useEffect(() => {
    if (!month || error || (!reload.manual && calendarBlocked())) return;
    let live = true;
    void loaders
      .calendar(month)
      .then((c) => {
        if (!live) return;
        setDeniedMonth(null);
        setCalendar(c);
      })
      .catch((reason: unknown) => {
        if (!live) return;
        const kind = readFailure(reason);
        setDeniedMonth(kind === "refused" ? month : null);
        setCalendar((current) =>
          kind === "temporary" && current?.month === month ? current : null,
        );
      });
    return () => {
      live = false;
    };
  }, [loaders, month, reload, error]);

  const portions = useMemo(() => homeworkPortions(today), [today]);
  const todays = portions.filter((p) => !p.late);
  const late = portions.filter((p) => p.late && portionLeft(p).length > 0);
  const date = today?.date ?? calendar?.today ?? "";
  const days = useMemo(
    () =>
      calendar ? listeningDays(calendar.days, portions, portionHref) : null,
    [calendar, portions, portionHref],
  );

  if (error)
    return (
      <main className={s.page} data-product="english">
        <div className={s.notice} role="alert">
          <p>{error}</p>
          <button
            type="button"
            className={s.button}
            onClick={() => {
              setFailure(null);
              again();
            }}
          >
            다시 불러오기
          </button>
        </div>
      </main>
    );

  const rest =
    late.length || items?.length ? (
      <>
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
        {items?.length ? (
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
                      {item.mode === "practice" ? "듣기 연습" : "짧은 평가"} ·{" "}
                      {ASSIGNMENT_STATUS[item.status]}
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
      </>
    ) : null;

  return (
    <main className={s.page} data-product="english">
      {/* 날짜도 다른 화면(홈 · 지문 풀이 · 오늘 수학)으로 가는 길도 윗줄에 있다(원장님 2026-12-23 · 12-24) — 제목은 읽는 기계에만 */}
      <h1 className={s.srOnly}>영어듣기 · 오늘 과제</h1>
      {items === null ? (
        <p role="status" className={s.notice}>
          과제를 불러오는 중입니다…
        </p>
      ) : (
        <div className={`${s.columns} ${withCalendar || rest ? "" : s.single}`}>
          <div className={s.main}>
            <TodaySection
              portions={todays}
              upcoming={month ? (calendar?.upcoming ?? []) : []}
              href={portionHref}
            />
            {withCalendar ? rest : null}
          </div>
          {withCalendar ? (
            <aside className={`${s.side} ${s.sticky}`}>
              {month ? (
                <CalendarCard
                  month={month}
                  days={calendar?.month === month ? days : null}
                  today={date}
                  onMonth={setMonth}
                />
              ) : null}
            </aside>
          ) : rest ? (
            <div className={`${s.main} ${s.side}`}>{rest}</div>
          ) : null}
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
