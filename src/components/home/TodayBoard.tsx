"use client";

/**
 * «오늘 수업»의 본문 판 — 한 주의 띠에서 날을 고르고, 왼쪽에서 반을 고르면 오른쪽에 그 반의 학생과 시험지 · 과제가 선다.
 * 두 과목이 이 판 하나를 같이 쓴다. 과목마다 다른 말과 단추는 `subject` · `actions` 로 받는다.
 *
 * 처음 서는 반은 지금 수업 → 다음 수업 → 첫 반이다. 고르면 그날은 고른 반에 머문다.
 */
import Link from "next/link";
import { useLayoutEffect, useRef, useState, type ReactNode } from "react";

import { OwnerTag } from "@/components/ui/OwnerTag";
import Icon from "@/components/unified/WorkspaceIcon";
import WorkProgress from "@/components/unified/WorkProgress";
import type {
  HomeClass,
  HomeDay,
  HomeWeekDay,
  HomeWork,
  HomeWorkItem,
} from "@/contracts/home.contract";
import { addDays, dayTitle, dueLabel, weekdayOf, weekOf } from "@/lib/home/day";

import { HomeError } from "./HomeParts";
import type { HomeRead } from "./useHomeRead";
import h from "./Home.module.css";

const KIND_TEXT = {
  daily: "일일테스트",
  review: "확인테스트",
  reading: "지문 과제",
  listening: "듣기 과제",
} as const;
type State = HomeWorkItem["state"];
/** 챙길 것이 앞에 선다. 시험지의 글자는 테스트 화면(`TestReview`)과 같다. */
const STATES: { state: State; text: string; tone: Tone }[] = [
  { state: "draft", text: "초안", tone: "warning" },
  { state: "pending", text: "판정 대기", tone: "warning" },
  { state: "open", text: "아직", tone: "open" },
  { state: "partial", text: "푸는 중", tone: "partial" },
  { state: "confirmed", text: "확정됨", tone: "done" },
  { state: "printed", text: "인쇄함", tone: "done" },
  { state: "done", text: "끝냄", tone: "done" },
];
type Tone = "warning" | "open" | "partial" | "done";
const toneOf = (state: State) =>
  STATES.find((item) => item.state === state)!.tone;
const count = (items: HomeWorkItem[], tone: Tone) =>
  items.filter((item) => toneOf(item.state) === tone).length;
const isTask = (work: HomeWork) => work.taskId !== null;

/** 과목마다 다른 말 */
export type TodaySubject = {
  /** 한 주의 띠에 세는 것 — «수업» · «과제» */
  unit: string;
  /** 그날 챙길 것 — «초안» · «마감» */
  flag: string;
  /** 그날 수업이 없는데 줄에 선 반의 시간 칸 */
  offTime: string;
  loading: string;
  failed: string;
  /** 반이 하나도 없는 날 */
  empty: string;
};

type Phase = "ended" | "live" | "next";
function phaseOf(item: HomeClass, time: string): Phase {
  const last = item.times.at(-1);
  if (!last) return "next";
  if (time >= last.end) return "ended";
  return item.times.some((slot) => slot.start <= time && time < slot.end)
    ? "live"
    : "next";
}
const keyOf = (item: HomeClass) => item.classId ?? "none";
const waitingOf = (item: HomeClass) =>
  item.works.reduce((sum, work) => sum + count(work.items, "warning"), 0);

/** 보는 날과, 할 일에서 넘어왔을 때 그 반을 바로 세우는 표시 */
export function useTodayPick(now: { day: string } | null) {
  /** 고른 날 — null 이면 오늘. 자정을 넘겨도 오늘을 따라간다. */
  const [picked, setPicked] = useState<string | null>(null);
  /** 이 차례부터는 챙길 것이 있는 반이 먼저 선다 */
  const [reveal, setReveal] = useState<{ day: string; turn: number }>();
  const headingRef = useRef<HTMLHeadingElement>(null);
  const onDay = (next: string) => {
    setPicked(next === now?.day ? null : next);
    setReveal(undefined);
  };
  return {
    day: now && (picked ?? now.day),
    onDay,
    reveal,
    onReveal: (day: string) => {
      onDay(day);
      setReveal((current) => ({ day, turn: (current?.turn ?? 0) + 1 }));
      headingRef.current?.focus({ preventScroll: true });
      headingRef.current?.scrollIntoView?.({ block: "start" });
    },
    headingRef,
  };
}
export type TodayPick = ReturnType<typeof useTodayPick>;

export type TodayBoardProps = {
  read: HomeRead<HomeDay>;
  now: { day: string; time: string } | null;
  pick: TodayPick;
  subject: TodaySubject;
  /** 고른 반의 단추 — 반이 없는 날에는 null 로 부른다 */
  actions?: (item: HomeClass | null, day: string) => ReactNode;
  onOpenTask?: (work: HomeWork) => void;
  /** 시험지를 볼 수 있는 계정인가 — 아니면 «시험지 없음»이라 말하지 않는다 */
  sheets?: boolean;
  /** 판 맨 위의 알림 — 한쪽만 못 읽었을 때 */
  alert?: ReactNode;
  note?: string | null;
  /** 이날뿐 아니라 어느 날에도 세울 반이 없다 */
  nothing?: string | null;
};

export default function TodayBoard({
  read,
  now,
  pick,
  subject,
  actions,
  onOpenTask,
  sheets = false,
  alert,
  note,
  nothing,
}: TodayBoardProps) {
  const [chosen, setChosen] = useState<Record<string, string>>({});
  const { day, onDay, reveal, headingRef } = pick;
  if (!now || !day)
    return (
      <section className={h.panel} aria-label="오늘">
        <WorkProgress label={subject.loading} showElapsed={false} />
      </section>
    );
  const isToday = day === now.day;
  const data = read.fresh ? read.data : undefined;
  const classes = data?.classes ?? [];
  const turn = `${day}:${reveal?.day === day ? reveal.turn : 0}`;
  const selected =
    classes.find((item) => keyOf(item) === chosen[turn]) ??
    (reveal?.day === day
      ? classes.find((item) => waitingOf(item) > 0)
      : undefined) ??
    (isToday
      ? (classes.find((item) => phaseOf(item, now.time) === "live") ??
        classes.find(
          (item) => item.times.length && phaseOf(item, now.time) === "next",
        ))
      : undefined) ??
    classes[0];
  return (
    <section className={h.panel} aria-labelledby="today-board-title">
      <div className={h.boardHead}>
        <h2 id="today-board-title" ref={headingRef} tabIndex={-1}>
          {dayTitle(day)}
        </h2>
        {isToday && <span className={h.todayMark}>오늘</span>}
        <div className={h.panelAction}>
          {!isToday && (
            <button
              type="button"
              className={h.quiet}
              onClick={() => onDay(now.day)}
            >
              오늘로
            </button>
          )}
          <button
            type="button"
            className={h.step}
            aria-label="지난주"
            title="지난주"
            onClick={() => onDay(addDays(day, -7))}
          >
            <Icon name="chevron" size={16} />
          </button>
          <button
            type="button"
            className={h.step}
            data-next
            aria-label="다음 주"
            title="다음 주"
            onClick={() => onDay(addDays(day, 7))}
          >
            <Icon name="chevron" size={16} />
          </button>
        </div>
      </div>
      <WeekStrip
        week={read.data?.week}
        day={day}
        today={now.day}
        subject={subject}
        onDay={onDay}
      />
      {alert}
      {read.failed ? (
        <HomeError onRetry={read.retry}>{subject.failed}</HomeError>
      ) : !data ? (
        <div className={h.waiting}>
          <WorkProgress label={subject.loading} showElapsed={false} />
        </div>
      ) : !selected ? (
        <EmptyDay
          week={data.week}
          day={day}
          subject={subject}
          nothing={nothing}
          // 못 읽은 것이 있으면 «없다»고 말하지 않는다
          quiet={!!alert}
          onDay={onDay}
        >
          {actions?.(null, day)}
        </EmptyDay>
      ) : (
        <div className={h.split}>
          <ClassList
            classes={classes}
            label={`${dayTitle(day)} 반`}
            selected={selected}
            time={isToday ? now.time : null}
            offTime={subject.offTime}
            onSelect={(item) =>
              setChosen((all) => ({ ...all, [turn]: keyOf(item) }))
            }
          />
          <ClassDetail
            key={`${day}:${keyOf(selected)}`}
            item={selected}
            today={now.day}
            day={day}
            live={isToday && phaseOf(selected, now.time) === "live"}
            sheets={sheets}
            actions={actions?.(selected, day)}
            onOpenTask={onOpenTask}
          />
        </div>
      )}
      {data && note && <p className={h.note}>{note}</p>}
    </section>
  );
}

/** 월요일부터 일곱 날. 새 주를 읽는 동안에도 날짜는 바로 서고 수만 비운다. */
function WeekStrip({
  week,
  day,
  today,
  subject,
  onDay,
}: {
  week?: HomeWeekDay[];
  day: string;
  today: string;
  subject: TodaySubject;
  onDay: (day: string) => void;
}) {
  const known = new Map(week?.map((item) => [item.day, item]));
  return (
    <div className={h.week} role="group" aria-label="날짜 고르기">
      {weekOf(day).map((date) => {
        const item = known.get(date);
        const flags = item?.flags ? `${subject.flag} ${item.flags}` : null;
        return (
          <button
            key={date}
            type="button"
            aria-pressed={date === day}
            aria-current={date === today ? "date" : undefined}
            aria-label={[
              dayTitle(date),
              item && `${subject.unit} ${item.count}개`,
              flags && `${flags}개`,
            ]
              .filter(Boolean)
              .join(", ")}
            onClick={() => onDay(date)}
          >
            <span>{date === today ? "오늘" : weekdayOf(date)}</span>
            <strong>{Number(date.slice(8))}</strong>
            <small>
              {!item
                ? "\u00a0"
                : item.count
                  ? `${subject.unit} ${item.count}`
                  : "–"}
              {flags && <em> · {flags}</em>}
            </small>
            {flags && <i aria-hidden="true" />}
          </button>
        );
      })}
    </div>
  );
}

function EmptyDay({
  week,
  day,
  subject,
  nothing,
  quiet,
  onDay,
  children,
}: {
  week: HomeWeekDay[];
  day: string;
  subject: TodaySubject;
  nothing?: string | null;
  quiet: boolean;
  onDay: (day: string) => void;
  children?: ReactNode;
}) {
  const next = week.find((item) => item.day > day && item.count);
  return (
    <div className={h.empty}>
      {!quiet && <p className={h.none}>{nothing ?? subject.empty}</p>}
      <div className={h.actions}>
        {children}
        {!nothing && (
          <button
            type="button"
            className={h.quiet}
            onClick={() => onDay(next?.day ?? addDays(weekOf(day)[6]!, 1))}
          >
            {next
              ? `다음 ${subject.unit} ${dayTitle(next.day)} · ${next.count}개`
              : "다음 주 보기"}
            <Icon name="chevron" size={14} />
          </button>
        )}
      </div>
    </div>
  );
}

/** 그날의 반 — 넓은 화면은 세로 목록, 폰은 옆으로 넘기는 줄. 고른 반이 늘 보이게 목록만 움직인다. */
function ClassList({
  classes,
  label,
  selected,
  time,
  offTime,
  onSelect,
}: {
  classes: HomeClass[];
  label: string;
  selected: HomeClass;
  /** 오늘을 보는 중일 때만 — 지금 시각 */
  time: string | null;
  offTime: string;
  onSelect: (item: HomeClass) => void;
}) {
  const listRef = useRef<HTMLUListElement>(null);
  const current = keyOf(selected);
  useLayoutEffect(() => {
    const list = listRef.current;
    const row = list?.querySelector<HTMLElement>("[aria-current]");
    if (!list || !row) return;
    const { offsetTop: top, offsetLeft: left } = row;
    if (
      top < list.scrollTop ||
      top + row.offsetHeight > list.scrollTop + list.clientHeight
    )
      list.scrollTop = top - (list.clientHeight - row.offsetHeight) / 2;
    if (
      left < list.scrollLeft ||
      left + row.offsetWidth > list.scrollLeft + list.clientWidth
    )
      list.scrollLeft = left - (list.clientWidth - row.offsetWidth) / 2;
  }, [current]);
  return (
    <ul
      ref={listRef}
      className={h.classes}
      aria-label={label}
      data-untimed={!classes.some((item) => item.times.length) || undefined}
    >
      {classes.map((item) => (
        <li key={keyOf(item)}>
          <ClassButton
            item={item}
            phase={time ? phaseOf(item, time) : "next"}
            current={item === selected}
            offTime={offTime}
            onSelect={() => onSelect(item)}
          />
        </li>
      ))}
    </ul>
  );
}

function ClassButton({
  item,
  phase,
  current,
  offTime,
  onSelect,
}: {
  item: HomeClass;
  phase: Phase;
  current: boolean;
  offTime: string;
  onSelect: () => void;
}) {
  const slot = item.times[0];
  return (
    <button
      type="button"
      className={h.classRow}
      aria-current={current || undefined}
      data-ended={phase === "ended" || undefined}
      onClick={onSelect}
    >
      <span className={h.time}>{slot?.start ?? offTime}</span>
      <span className={h.rowText}>
        <strong>{item.name}</strong>
        <small>
          {[
            phase === "live" ? "수업 중" : null,
            item.grade,
            `학생 ${item.students.length}명`,
          ]
            .filter(Boolean)
            .join(" · ")}
        </small>
      </span>
      <ClassSummary works={item.works} />
    </button>
  );
}

/** 반 한 줄의 오른쪽 — 챙길 것이 남았으면 그것, 아니면 어디까지 됐나 */
function ClassSummary({ works }: { works: HomeWork[] }) {
  const items = works.flatMap((work) => work.items);
  if (!items.length) return null;
  const waiting = count(items, "warning");
  const done = count(items, "done");
  const tasks = works.some(isTask);
  if (waiting)
    return (
      <span className={h.pill} data-tone="warning">
        {tasks ? "판정" : "초안"} {waiting}
      </span>
    );
  if (done === items.length)
    return (
      <span className={h.pill} data-tone="done">
        {tasks ? "모두 끝냄" : "확인함"}
      </span>
    );
  return (
    <span className={h.ratio}>
      {done}/{items.length}
    </span>
  );
}

function ClassDetail({
  item,
  today,
  day,
  live,
  sheets,
  actions,
  onOpenTask,
}: {
  item: HomeClass;
  today: string;
  day: string;
  live: boolean;
  sheets: boolean;
  actions?: ReactNode;
  onOpenTask?: (work: HomeWork) => void;
}) {
  const names = new Map(item.students.map(({ id, name }) => [id, name]));
  // 시험지가 아직 없는 학생 — 반 전체에게 낸 시험지가 있으면 모두 받은 것이다
  const papers = item.works.filter((work) => !isTask(work));
  const given = new Set(
    papers.flatMap((work) => work.items.map((one) => one.studentId)),
  );
  const missing = given.has(null)
    ? []
    : item.students.filter(({ id }) => !given.has(id));
  return (
    <section className={h.detail} aria-labelledby="today-class-title">
      <div className={h.detailHead}>
        <div>
          <h3 id="today-class-title">
            {item.name}
            {live && (
              <span className={h.pill} data-tone="live">
                수업 중
              </span>
            )}
            {item.owner && <OwnerTag owner={item.owner} tone="workroom" />}
          </h3>
          <p>
            {[
              item.grade,
              item.times
                .map((slot) => `${slot.start}–${slot.end}`)
                .join(", ") || null,
              item.students.length
                ? `학생 ${item.students.length}명`
                : "학생 없음",
              item.unit && `진도 ${item.unit}`,
            ]
              .filter(Boolean)
              .join(" · ")}
          </p>
        </div>
        {actions && <div className={h.actions}>{actions}</div>}
      </div>
      {item.works.map((work) => (
        <WorkBlock
          key={work.taskId ?? work.kind}
          work={work}
          names={names}
          today={today}
          day={day}
          onOpen={
            isTask(work) && onOpenTask ? () => onOpenTask(work) : undefined
          }
        />
      ))}
      {sheets && !papers.length && (
        <p className={h.none}>이날의 시험지가 아직 없습니다.</p>
      )}
      {!item.works.some(isTask) && missing.length > 0 && (
        <p className={h.roster}>
          <strong>
            {papers.length
              ? `시험지 없는 학생 ${missing.length}명`
              : "오는 학생"}
          </strong>
          <span>{missing.map(({ name }) => name).join(", ")}</span>
        </p>
      )}
    </section>
  );
}

/** 묶음 하나 — 시험지 한 종류 또는 과제 하나. 학생 한 명이 칸 하나다. */
function WorkBlock({
  work,
  names,
  today,
  day,
  onOpen,
}: {
  work: HomeWork;
  names: ReadonlyMap<string, string>;
  today: string;
  day: string;
  onOpen?: () => void;
}) {
  const task = isTask(work);
  const { items } = work;
  const total = items.length;
  const parts = {
    done: count(items, "done"),
    warning: count(items, "warning"),
    partial: count(items, "partial"),
  };
  /** 듣기의 하루 몫은 그날이 지나면 «아직»이 아니라 «안 함»이다 */
  const missed = work.kind === "listening" && day < today;
  const label = (state: State) =>
    state === "open" && missed
      ? "안 함"
      : STATES.find((item) => item.state === state)!.text;
  const nameOf = (item: HomeWorkItem) =>
    item.studentId === null
      ? "반 전체"
      : (names.get(item.studentId) ?? "이름 없음");
  const ordered = [...items].sort(
    (a, b) =>
      STATES.findIndex((item) => item.state === a.state) -
        STATES.findIndex((item) => item.state === b.state) ||
      nameOf(a).localeCompare(nameOf(b), "ko", { numeric: true }),
  );
  const summary = task
    ? [
        `${work.kind === "reading" ? "제출" : "끝냄"} ${
          parts.done + (work.kind === "reading" ? parts.warning : 0)
        }/${total}명`,
        parts.warning ? `판정 대기 ${parts.warning}명` : null,
        work.endDate ? dueLabel(today, work.endDate) : "마감 없음",
      ]
    : STATES.flatMap(({ state, text }) => {
        const amount = items.filter((item) => item.state === state).length;
        return amount ? [`${text} ${amount}장`] : [];
      });
  return (
    <div className={h.work}>
      <div className={h.workHead}>
        <h4>
          {KIND_TEXT[work.kind]}
          {work.title && <span>{work.title}</span>}
        </h4>
        <p>{summary.filter(Boolean).join(" · ")}</p>
        {onOpen && (
          <button
            type="button"
            className={h.quiet}
            aria-label={`${KIND_TEXT[work.kind]} ${work.title ?? ""} 열기`}
            onClick={onOpen}
          >
            과제 열기
            <Icon name="chevron" size={14} />
          </button>
        )}
      </div>
      {task && (
        <div className={h.bar} aria-hidden="true">
          {(["done", "warning", "partial"] as const).map((tone) => (
            <span
              key={tone}
              data-tone={tone}
              style={{ width: `${total ? (parts[tone] / total) * 100 : 0}%` }}
            />
          ))}
        </div>
      )}
      <ul className={h.chips}>
        {ordered.map((item, index) => {
          const body = (
            <>
              <strong>{nameOf(item)}</strong>
              <small>{label(item.state)}</small>
            </>
          );
          const tone = toneOf(item.state);
          return (
            <li key={item.testId ?? item.studentId ?? index}>
              {item.testId ? (
                <Link
                  className={h.chip}
                  data-tone={tone}
                  href={`/tests/${item.testId}`}
                  prefetch={false}
                >
                  {body}
                </Link>
              ) : (
                <span className={h.chip} data-tone={tone}>
                  {body}
                </span>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** 판의 단추가 쓰는 두 모양 — 과목 어댑터가 같은 것을 쓴다 */
export function BoardLink({
  href,
  label,
  children,
}: {
  href: string;
  label?: string;
  children: ReactNode;
}) {
  return (
    <Link
      className={h.make}
      href={href}
      prefetch={false}
      aria-label={label}
      data-strong
    >
      {children}
    </Link>
  );
}
export function BoardButton({
  onClick,
  strong = false,
  children,
}: {
  onClick: () => void;
  strong?: boolean;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      className={h.make}
      data-strong={strong || undefined}
      onClick={onClick}
    >
      {children}
    </button>
  );
}
