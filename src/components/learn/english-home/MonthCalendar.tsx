"use client";

/**
 * 영어 홈의 넓은 달력(와이어 A «달력이 본문» — 원장님 2026-12-24). 칸 안에 그날 과제가 한 줄씩 서고, 지금 할 수 있는 줄을 누르면 바로
 * 그 과제로 간다(«일정을 클릭하면 바로 영어 듣기나 지문 풀이로 이동»). 끝낸 줄 · 아직 날이 안 된 듣기 · 날짜 · «외 n개»는 그날
 * 과제를 모두 펼친다. 어느 과제가 어느 날에 서는지는 자료(`homeRows.ts` · `calendarView.ts`)가 정한다.
 *
 * 🔴 칸 높이는 달마다 하나다 — 과제가 많은 주만 커지면 오늘 테두리의 크기가 날마다 달라진다(«테두리를 항상 같은 크기로»).
 */
import Link from "next/link";
import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
} from "react";

import {
  dayLabel,
  itemWord,
  monthCells,
  monthLabel,
  monthTally,
  shiftMonth,
  WEEKDAYS,
  type CalendarDayView,
  type CalendarItem,
} from "../english-listening/home/calendarView";
import { KindBadge } from "./KindBadge";
import s from "./MonthCalendar.module.css";

/** 한 칸에 몇 줄이 드나 — 창 높이에서 달력 밖(머리 · 할 과제 · 달 머리)을 빼고 주 수로 나눈다. 둘에서 여섯까지 */
function useLines(weeks: number): number {
  return useSyncExternalStore(
    (changed) => {
      window.addEventListener("resize", changed);
      return () => window.removeEventListener("resize", changed);
    },
    () =>
      Math.min(
        6,
        Math.max(2, Math.floor(((window.innerHeight - 430) / weeks - 25) / 25)),
      ),
    () => 4,
  );
}

export function MonthCalendar({
  month,
  days,
  today,
  onMonth,
  failed,
}: {
  month: string;
  /** null = 아직 읽는 중 */
  days: CalendarDayView[] | null;
  today: string;
  onMonth: (month: string) => void;
  /** 달력에 싣지 못한 것 — 빈 날을 «과제가 없는 날»로 읽지 않게 알린다 */
  failed: string | null;
}) {
  const [opened, setOpened] = useState<string | null>(null);
  const byDate = new Map((days ?? []).map((d) => [d.date, d.homeworks]));
  const weeks = monthCells(month);
  const lines = useLines(weeks.length);
  const thisMonth = today.slice(0, 7);
  const move = (to: string) => {
    setOpened(null);
    onMonth(to);
  };
  return (
    <section className={s.section} aria-labelledby="month-calendar">
      <header className={s.head}>
        <h2 id="month-calendar">{monthLabel(month)}</h2>
        <Summary days={days} today={today} failed={failed} />
        <span className={s.nav}>
          <button
            type="button"
            className={s.plain}
            aria-label="지난달"
            onClick={() => move(shiftMonth(month, -1))}
          >
            ‹
          </button>
          <button
            type="button"
            className={s.plain}
            disabled={month === thisMonth}
            onClick={() => move(thisMonth)}
          >
            이번 달
          </button>
          <button
            type="button"
            className={s.plain}
            aria-label="다음 달"
            onClick={() => move(shiftMonth(month, 1))}
          >
            ›
          </button>
        </span>
      </header>
      <table className={s.month} style={{ "--lines": lines } as CSSProperties}>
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
              {week.map((date, j) => (
                <td
                  key={date ?? `x${j}`}
                  data-today={date === today || undefined}
                  data-out={date === null || undefined}
                >
                  {date ? (
                    <Day
                      date={date}
                      items={byDate.get(date) ?? []}
                      today={today}
                      lines={lines}
                      opened={opened === date}
                      onOpen={setOpened}
                      // 오른쪽 두 칸은 왼쪽으로, 아래 두 주는 위로 편다
                      right={j > 4}
                      up={i >= weeks.length - 2}
                    />
                  ) : null}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}

function Summary({
  days,
  today,
  failed,
}: {
  days: CalendarDayView[] | null;
  today: string;
  failed: string | null;
}) {
  if (!days) return <p className={s.meta}>달력을 불러오는 중입니다…</p>;
  const { due, done, ahead } = monthTally(days, today);
  const tally = [
    due ? `지난 과제 날 ${due}일 중 ${done}일 다 함` : null,
    ahead ? `남은 과제 날 ${ahead}일` : null,
  ].filter(Boolean);
  return (
    <>
      {tally.length ? (
        <p className={s.meta}>{tally.join(" · ")}</p>
      ) : failed || days.length ? null : (
        <p className={s.meta}>이 달에는 과제가 없습니다.</p>
      )}
      {failed ? (
        <p className={s.failed} role="status">
          {failed}
        </p>
      ) : null}
    </>
  );
}

function Day({
  date,
  items,
  today,
  lines,
  opened,
  onOpen,
  right,
  up,
}: {
  date: string;
  items: readonly CalendarItem[];
  today: string;
  lines: number;
  opened: boolean;
  onOpen: (date: string | null) => void;
  right: boolean;
  up: boolean;
}) {
  const shown = items.length > lines ? lines - 1 : items.length;
  const no = Number(date.slice(8));
  const open = () => onOpen(date);
  return (
    <div className={s.cell}>
      {items.length ? (
        <button
          type="button"
          className={s.no}
          aria-label={`${dayLabel(date)} 과제 ${items.length}개 보기`}
          onClick={open}
        >
          {no}
        </button>
      ) : (
        <span className={s.no}>{no}</span>
      )}
      {items.slice(0, shown).map((item) => (
        <Entry
          key={item.key}
          item={item}
          date={date}
          today={today}
          onOpen={open}
        />
      ))}
      {items.length > shown ? (
        <button
          type="button"
          className={`${s.entry} ${s.more}`}
          aria-label={`${dayLabel(date)} 과제 외 ${items.length - shown}개`}
          onClick={open}
        >
          외 {items.length - shown}개
        </button>
      ) : null}
      {opened ? (
        <DayPop
          date={date}
          items={items}
          today={today}
          onClose={() => onOpen(null)}
          right={right}
          up={up}
        />
      ) : null}
    </div>
  );
}

/** 칸 안의 과제 한 줄 — 지금 할 수 있으면 바로 열고, 아니면 그날을 편다 */
function Entry({
  item,
  date,
  today,
  onOpen,
}: {
  item: CalendarItem;
  date: string;
  today: string;
  onOpen: () => void;
}) {
  const kind = item.kind === "listening" ? "듣기" : "지문";
  const state = itemWord(item, date, today);
  const shared = {
    className: s.entry,
    "data-state": item.state,
    "aria-label": `${dayLabel(date)} ${kind} ${item.label} ${state}`,
    // 칸이 좁아 이름이 잘릴 때
    title: item.title,
  };
  const body = (
    <>
      <b>{kind}</b>
      <span>{item.label}</span>
      <i>{state}</i>
    </>
  );
  return item.link && item.state !== "done" ? (
    <Link href={item.link.href} prefetch={false} {...shared}>
      {body}
    </Link>
  ) : (
    <button type="button" onClick={onOpen} {...shared}>
      {body}
    </button>
  );
}

/** 그날 과제 전부 — 칸 위에 겹쳐 편다 */
function DayPop({
  date,
  items,
  today,
  onClose,
  right,
  up,
}: {
  date: string;
  items: readonly CalendarItem[];
  today: string;
  onClose: () => void;
  right: boolean;
  up: boolean;
}) {
  const box = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);
  const from = useRef<Element | null>(null);
  useEffect(() => {
    close.current = onClose;
  });
  useEffect(() => {
    // 개발 모드는 이 효과를 두 번 돈다 — 둘째에는 초점이 이미 창 안이다
    if (!box.current?.contains(document.activeElement))
      from.current = document.activeElement;
    box.current?.focus({ preventScroll: true });
    const key = (e: KeyboardEvent) => e.key === "Escape" && close.current();
    const press = (e: PointerEvent) =>
      !box.current?.contains(e.target as Node) && close.current();
    document.addEventListener("keydown", key);
    document.addEventListener("pointerdown", press);
    return () => {
      document.removeEventListener("keydown", key);
      document.removeEventListener("pointerdown", press);
      // 창과 함께 초점이 사라졌으면 누른 자리로 — 다른 것을 눌러 접혔으면 그쪽이 곧 가져간다
      if (
        document.activeElement === document.body &&
        from.current instanceof HTMLElement
      )
        from.current.focus({ preventScroll: true });
    };
  }, []);
  return (
    <div
      ref={box}
      className={s.pop}
      role="dialog"
      aria-label={`${dayLabel(date)} 과제`}
      tabIndex={-1}
      data-right={right || undefined}
      data-up={up || undefined}
    >
      <p className={s.popHead}>
        <span>
          {dayLabel(date)} · 과제 {items.length}개
        </span>
        <button type="button" className={s.plain} onClick={onClose}>
          닫기
        </button>
      </p>
      <ul>
        {items.map((item) => (
          <li key={item.key}>
            <div>
              <p className={s.title}>
                <KindBadge kind={item.kind} />
                <span>{item.title}</span>
              </p>
              <p className={s.meta}>
                <span className={s.state} data-state={item.state}>
                  {itemWord(item, date, today)}
                </span>{" "}
                {item.line}
              </p>
            </div>
            {item.link ? (
              <Link href={item.link.href} prefetch={false} className={s.go}>
                {item.link.action}
              </Link>
            ) : null}
          </li>
        ))}
      </ul>
    </div>
  );
}
