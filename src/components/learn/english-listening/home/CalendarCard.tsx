"use client";

/**
 * 과제 달력 — 달 이동 · 날마다 상태 · 날을 누르면 아래에 그날. 영어 홈이 듣기와 지문 과제를 한 달력에 싣고(원장님 2026-12-24
 * «달력도 홈으로 옮기고 홈에서 이번달 뭘 해야할지»), 영어 홈이 없을 때(지문 과제 스위치가 꺼짐)는 영어 듣기 첫 화면이 듣기만 싣는다.
 */
import Link from "next/link";
import { useMemo, useState } from "react";

import {
  dayLabel,
  dayState,
  monthCells,
  monthLabel,
  monthTally,
  shiftMonth,
  stateWord,
  WEEKDAYS,
  type CalendarDayView,
} from "./calendarView";
import s from "./CalendarCard.module.css";

/** 칸 안에 보이는 줄 수 */
const LINES = 3;

export function CalendarCard({
  month,
  days,
  today,
  onMonth,
  hint = "날짜를 누르면 그날 과제가 보입니다.",
  failed = null,
}: {
  month: string;
  /** null = 아직 읽는 중 */
  days: CalendarDayView[] | null;
  today: string;
  onMonth: (month: string) => void;
  hint?: string;
  /** 달력에 싣지 못한 것 — 빈 날을 «과제가 없는 날»로 읽지 않게 알린다 */
  failed?: string | null;
}) {
  // 학생이 누른 날만 아래에 펼친다 — 처음부터 오늘을 펼치면 옆의 «할 과제»와 같은 말이다(원장님 2026-12-23 «중복 멘트 제거»)
  const [picked, setPicked] = useState<string | null>(null);
  const byDate = useMemo(
    () => new Map((days ?? []).map((d) => [d.date, d])),
    [days],
  );
  const weeks = useMemo(() => monthCells(month), [month]);
  const tally = days ? monthTally(days, today) : null;
  const day = picked ? byDate.get(picked) : undefined;
  const thisMonth = today.slice(0, 7);
  const move = (to: string) => {
    setPicked(null);
    onMonth(to);
  };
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
              onClick={() => move(shiftMonth(month, -1))}
            >
              ‹
            </button>
            <button
              type="button"
              className={s.monthName}
              onClick={() => move(thisMonth)}
              disabled={month === thisMonth}
              title={month === thisMonth ? undefined : "이번 달로"}
            >
              {monthLabel(month)}
            </button>
            <button
              type="button"
              aria-label="다음 달"
              onClick={() => move(shiftMonth(month, 1))}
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
                    date === picked ? s.isPicked : "",
                  ].join(" ");
                  if (!entry)
                    return (
                      <td key={date} className={cls}>
                        <span className={s.dayNo}>{n}</span>
                      </td>
                    );
                  const state = dayState(entry);
                  const count = entry.homeworks.length;
                  const lines = count > LINES ? LINES - 1 : count;
                  return (
                    <td key={date} className={cls}>
                      <button
                        type="button"
                        className={`${s.dayButton} ${s[`st_${state}`]}`}
                        aria-pressed={date === picked}
                        aria-label={`${dayLabel(date)} ${stateWord(state, date, today)}${count > 1 ? ` · 과제 ${count}개` : ""}`}
                        onClick={() => setPicked(date)}
                      >
                        <span className={s.dayTop}>
                          <span className={s.dayNo}>{n}</span>
                          <span className={s.mark}>
                            {stateWord(state, date, today)}
                          </span>
                        </span>
                        {/* 그날 무엇을 · 얼마나 — 셋까지 한 줄씩, 넘으면 둘과 «외 n개». 여럿이면 줄마다 제 상태의 점 */}
                        {entry.homeworks.slice(0, lines).map((h) => (
                          <span
                            key={h.key}
                            className={s.chip}
                            data-state={count > 1 ? h.state : undefined}
                          >
                            {h.chip}
                          </span>
                        ))}
                        {count > lines ? (
                          <span className={s.chip}>외 {count - lines}개</span>
                        ) : null}
                        {/* 줄이 들어갈 자리가 없는 폰 · 낮은 창 — 과제 수만큼 점 */}
                        {count > 1 ? (
                          <span className={s.dots} aria-hidden="true">
                            {entry.homeworks.slice(0, 5).map((h) => (
                              <span key={h.key} data-state={h.state} />
                            ))}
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
          {picked && day ? (
            <>
              <p className={s.detailDate}>{dayLabel(picked)}</p>
              <ul>
                {day.homeworks.map((h) => (
                  <li key={h.key}>
                    <div>
                      <p className={s.rowTitle}>{h.title}</p>
                      <p className={s.meta}>
                        <span className={`${s.badge} ${s[`st_${h.state}`]}`}>
                          {stateWord(h.state, picked, today)}
                        </span>{" "}
                        {h.line}
                      </p>
                    </div>
                    {h.link ? (
                      <Link
                        href={h.link.href}
                        prefetch={false}
                        className={s.button}
                      >
                        {h.link.action}
                      </Link>
                    ) : null}
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <p className={s.meta}>
              {days
                ? days.length
                  ? hint
                  : failed
                    ? ""
                    : "이 달에는 과제가 없습니다."
                : "달력을 불러오는 중입니다…"}
            </p>
          )}
          {failed ? (
            <p className={s.failed} role="status">
              {failed}
            </p>
          ) : null}
        </div>
      </div>
    </section>
  );
}
