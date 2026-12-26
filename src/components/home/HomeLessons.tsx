"use client";

/**
 * 수학 홈의 «오늘 수업» — 한 주의 띠에서 날을 고르고, 그날의 수업을 시작 시각 차례로 본다.
 * 줄마다 그날의 시험지가 어디까지 됐는지 보이고, 거기서 바로 연다.
 *
 * 끝난 수업은 한 줄로 접는다 — 저녁에 열어도 지금 할 수업이 맨 위다. 모두 끝났으면 접지 않는다.
 */
import Link from "next/link";
import { useId, useState, type Ref } from "react";

import { OwnerTag } from "@/components/ui/OwnerTag";
import Icon from "@/components/unified/WorkspaceIcon";
import WorkProgress from "@/components/unified/WorkProgress";
import type {
  HomeLesson,
  HomeLessons as HomeLessonsData,
  HomeSheet,
} from "@/contracts/home.contract";
import { addDays, dayTitle, monthDay, weekdayOf, weekOf } from "@/lib/home/day";

import { HomeError, HomePanel } from "./HomeParts";
import type { HomeRead } from "./useHomeRead";
import h from "./Home.module.css";

const TYPE_TEXT = { daily: "일일테스트", review: "확인테스트" } as const;
/** 테스트 화면(`TestReview`)의 상태 글자와 같다 */
const STATUS_TEXT = {
  draft: "초안",
  confirmed: "확정됨",
  printed: "인쇄함",
} as const;
const drafts = (sheets: HomeSheet[]) =>
  sheets.filter((sheet) => sheet.status === "draft").length;

type Phase = "ended" | "live" | "next";
function phaseOf(lesson: HomeLesson, time: string): Phase {
  const last = lesson.times.at(-1);
  if (!last) return "next";
  if (time >= last.end) return "ended";
  return lesson.times.some((item) => item.start <= time && time < item.end)
    ? "live"
    : "next";
}

export default function HomeLessons({
  read,
  day,
  today,
  time,
  onDay,
  revealed,
  headingRef,
  canOutput,
}: {
  read: HomeRead<HomeLessonsData>;
  /** 보는 날 */
  day: string;
  today: string;
  /** 지금 시각(HH:MM) */
  time: string;
  onDay: (day: string) => void;
  /** 이날의 초안이 있는 반을 모두 펼친다 — «확인할 것»에서 넘어왔을 때 */
  revealed: string | null;
  headingRef?: Ref<HTMLHeadingElement>;
  canOutput: boolean;
}) {
  // 날마다 따로 — 다른 날로 옮기면 펼친 것이 따라가지 않는다
  const [toggled, setToggled] = useState<Record<string, boolean>>({});
  const data = read.fresh ? read.data : undefined;
  const isOpen = (lesson: HomeLesson) =>
    toggled[`${day}:${lesson.classId}`] ??
    (revealed === day && drafts(lesson.sheets) > 0);
  const toggle = (lesson: HomeLesson) => {
    const next = !isOpen(lesson);
    setToggled((current) => ({
      ...current,
      [`${day}:${lesson.classId}`]: next,
    }));
  };

  const ended =
    data && day === today
      ? data.lessons.filter((item) => phaseOf(item, time) === "ended")
      : [];
  const folds = ended.length > 0 && ended.length < (data?.lessons.length ?? 0);
  const showEnded = toggled[`${day}:ended`] ?? revealed === day;
  const visible = (data?.lessons ?? []).filter(
    (item) => !folds || showEnded || !ended.includes(item),
  );
  const row = (lesson: HomeLesson) => (
    <LessonRow
      key={lesson.classId}
      lesson={lesson}
      live={day === today && phaseOf(lesson, time) === "live"}
      ended={ended.includes(lesson)}
      open={isOpen(lesson)}
      onToggle={() => toggle(lesson)}
      canMake={canOutput && day >= today}
      canOutput={canOutput}
    />
  );
  /** 시간표가 하나도 없는 학원 — 수업 수를 말할 수 없고, 반을 모두 세운다 */
  const noTimetable = !!data && data.unscheduled === data.classes;
  const lessonCount =
    data && !noTimetable
      ? data.lessons.filter((item) => item.times.length).length
      : undefined;

  return (
    <HomePanel
      title={day === today ? "오늘 수업" : `${monthDay(day)} 수업`}
      titleRef={headingRef}
      count={lessonCount}
      action={
        <>
          {day !== today && (
            <button
              type="button"
              className={h.quiet}
              onClick={() => onDay(today)}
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
        </>
      }
    >
      <WeekStrip read={read} day={day} today={today} onDay={onDay} />
      {read.failed ? (
        <HomeError onRetry={read.retry}>수업을 불러오지 못했습니다.</HomeError>
      ) : !data ? (
        <WorkProgress label="수업을 불러오는 중입니다…" showElapsed={false} />
      ) : !data.lessons.length ? (
        <NoLessons data={data} onDay={onDay} />
      ) : (
        <>
          {folds && (
            <button
              type="button"
              className={h.ended}
              aria-expanded={showEnded}
              onClick={() =>
                setToggled((current) => ({
                  ...current,
                  [`${day}:ended`]: !showEnded,
                }))
              }
            >
              <span>끝난 수업 {ended.length}개</span>
              <DraftCount
                count={ended.reduce(
                  (sum, item) => sum + drafts(item.sheets),
                  0,
                )}
              />
              <Icon name="chevron" size={16} />
            </button>
          )}
          <ol className={h.timeline} aria-label={`${dayTitle(day)} 수업`}>
            {groupByStart(visible).map(([start, lessons]) => (
              <li key={start ?? "none"} className={h.slot}>
                <span className={h.time}>
                  {start ?? (noTimetable ? "반" : "수업 외")}
                </span>
                <ul>{lessons.map(row)}</ul>
              </li>
            ))}
          </ol>
        </>
      )}
      {data && data.unscheduled > 0 && data.lessons.length > 0 && (
        <p className={h.note}>
          {noTimetable
            ? "받은 수업 시간표가 없어 반을 모두 보입니다."
            : `시간표가 없는 반 ${data.unscheduled}개는 시험지가 있는 날에만 보입니다.`}
        </p>
      )}
    </HomePanel>
  );
}

function groupByStart(lessons: HomeLesson[]): [string | null, HomeLesson[]][] {
  const groups = new Map<string | null, HomeLesson[]>();
  for (const lesson of lessons) {
    const start = lesson.times[0]?.start ?? null;
    groups.set(start, [...(groups.get(start) ?? []), lesson]);
  }
  return [...groups];
}

function DraftCount({ count }: { count: number }) {
  return count > 0 ? (
    <span className={h.pill} data-tone="warning">
      초안 {count}
    </span>
  ) : null;
}

/** 월요일부터 일곱 날. 새 주를 읽는 동안에도 날짜는 바로 서고 수만 비운다. */
function WeekStrip({
  read,
  day,
  today,
  onDay,
}: {
  read: HomeRead<HomeLessonsData>;
  day: string;
  today: string;
  onDay: (day: string) => void;
}) {
  const known = new Map(read.data?.week.map((item) => [item.day, item]));
  return (
    <div className={h.week} role="group" aria-label="날짜 고르기">
      {weekOf(day).map((date) => {
        const item = known.get(date);
        return (
          <button
            key={date}
            type="button"
            aria-pressed={date === day}
            aria-current={date === today ? "date" : undefined}
            aria-label={[
              dayTitle(date),
              item && `수업 ${item.lessons}개`,
              item?.drafts ? `시험지 초안 ${item.drafts}장` : null,
            ]
              .filter(Boolean)
              .join(", ")}
            onClick={() => onDay(date)}
          >
            <span>{date === today ? "오늘" : weekdayOf(date)}</span>
            <strong>{Number(date.slice(8))}</strong>
            <small>
              {!item ? "\u00a0" : item.lessons ? `수업 ${item.lessons}` : "–"}
            </small>
            {!!item?.drafts && <i aria-hidden="true" />}
          </button>
        );
      })}
    </div>
  );
}

function NoLessons({
  data,
  onDay,
}: {
  data: HomeLessonsData;
  onDay: (day: string) => void;
}) {
  const next = data.week.find((item) => item.day > data.day && item.lessons);
  if (!data.classes) return <p className={h.none}>등록된 반이 없습니다.</p>;
  return (
    <div className={h.rest}>
      <p className={h.none}>수업이 없는 날입니다.</p>
      <button
        type="button"
        className={h.quiet}
        onClick={() => onDay(next?.day ?? addDays(weekOf(data.day)[6]!, 1))}
      >
        {next
          ? `다음 수업 ${dayTitle(next.day)} · ${next.lessons}개`
          : "다음 주 보기"}
        <Icon name="chevron" size={14} />
      </button>
    </div>
  );
}

function LessonRow({
  lesson,
  live,
  ended,
  open,
  onToggle,
  canMake,
  canOutput,
}: {
  lesson: HomeLesson;
  live: boolean;
  ended: boolean;
  open: boolean;
  onToggle: () => void;
  canMake: boolean;
  canOutput: boolean;
}) {
  const id = useId();
  const { sheets, times } = lesson;
  const waiting = drafts(sheets);
  const until =
    times.length > 1
      ? times.map((item) => `${item.start}–${item.end}`).join(" · ")
      : times[0] && `${times[0].end}까지`;
  return (
    <li className={h.lesson} data-live={live || undefined}>
      <div className={h.lessonMain}>
        <div className={h.rowText}>
          <span className={h.lessonName}>
            <strong data-ended={ended || undefined}>{lesson.name}</strong>
            {live && (
              <span className={h.pill} data-tone="live">
                수업 중
              </span>
            )}
            {lesson.owner && <OwnerTag owner={lesson.owner} tone="workroom" />}
          </span>
          <small>
            {[
              lesson.grade,
              lesson.students ? `학생 ${lesson.students}명` : "학생 없음",
              until,
            ]
              .filter(Boolean)
              .join(" · ")}
          </small>
        </div>
        {/* 기록이 없는 반마다 «없음»을 되풀이하지 않는다 */}
        <span className={h.unit} title={lesson.unit ?? undefined}>
          {lesson.unit && `진도 ${lesson.unit}`}
        </span>
        {!canOutput ? null : sheets.length ? (
          <button
            type="button"
            className={h.sheets}
            aria-expanded={open}
            aria-controls={id}
            aria-label={`${lesson.name} 시험지 ${sheets.length}장${waiting ? `, 초안 ${waiting}장` : ""}`}
            onClick={onToggle}
          >
            <span>시험지 {sheets.length}</span>
            {waiting ? (
              <DraftCount count={waiting} />
            ) : (
              <span className={h.pill} data-tone="done">
                확인함
              </span>
            )}
            <Icon name="chevron" size={16} />
          </button>
        ) : (
          canMake && (
            <Link
              className={h.make}
              href={`/tests/new?classId=${lesson.classId}`}
              prefetch={false}
              aria-label={`${lesson.name} 시험지 만들기`}
            >
              시험지 만들기
            </Link>
          )
        )}
      </div>
      {open && sheets.length > 0 && (
        <ul id={id} className={h.sheetList}>
          {sheets.map((sheet) => (
            <li key={sheet.testId}>
              <Link href={`/tests/${sheet.testId}`} prefetch={false}>
                <strong>{sheet.studentName ?? "반 전체"}</strong>
                <small>{TYPE_TEXT[sheet.testType]}</small>
                <span
                  className={h.pill}
                  data-tone={sheet.status === "draft" ? "warning" : "done"}
                >
                  {STATUS_TEXT[sheet.status]}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </li>
  );
}
