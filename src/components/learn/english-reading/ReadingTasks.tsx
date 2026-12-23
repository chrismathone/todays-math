"use client";

/**
 * 지문 과제 — 학생이 받은 과제 목록. 할 과제(새 과제 · 푸는 중) · 제출한 과제 · 지난 과제로 가른다.
 * 줄은 누르는 것이 아니다 — 누르는 것은 줄 끝의 단추 하나다(D-30).
 */
import Link from "next/link";
import { useEffect, useState } from "react";

import type { EnglishReadingStudentTask } from "@/contracts/englishReadingStudent.contract";
import type { EnglishReadingWeeklyView } from "@/contracts/englishReadingWeekly.contract";

import { dueLabel, taskAction, taskStatus } from "./labels";
import s from "./reading.module.css";
import {
  readingErrorLine,
  type ReadingSource,
  type ReadingWeeklySource,
} from "./source";

function TaskRow({
  task,
  href,
}: {
  task: EnglishReadingStudentTask;
  href: string;
}) {
  const status = taskStatus(task);
  const todo = !task.closed && task.status !== "submitted";
  return (
    <li className={s.task}>
      <h3>{task.title}</h3>
      <p className={s.taskMeta}>
        <span className={s.chip} data-tone={status.tone}>
          {status.text}
        </span>
        <span>{dueLabel(task.dueDate)}</span>
        <span>{`문항 ${task.total}개`}</span>
        {task.attempts > 1 && task.best !== null ? (
          <span>{`최고 ${task.best}점`}</span>
        ) : null}
      </p>
      {task.closed && task.status === "new" ? null : (
        <Link className={todo ? `${s.btn} ${s.pri}` : s.btn} href={href}>
          {taskAction(task)}
        </Link>
      )}
    </li>
  );
}

/**
 * «주간 오답»으로 들어가는 한 줄. 이번 주에 오답이 있을 때만 남은 수를 적는다. 과제와 따로 읽는다 — 이쪽을 못 읽어도(503 포함)
 * 아래의 과제 목록은 그대로다.
 */
function WeeklyLine({
  source,
  href,
}: {
  source: ReadingWeeklySource;
  href: string;
}) {
  const [week, setWeek] = useState<
    EnglishReadingWeeklyView["weeks"][number] | null
  >(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let live = true;
    source.weekly().then(
      (view) => live && setWeek(view.weeks[0]!),
      () => live && setFailed(true),
    );
    return () => {
      live = false;
    };
  }, [source]);
  const left = week ? week.count - week.solvedLater : 0;
  return (
    <section className={`${s.bar} ${s.weekLine}`} aria-label="주간 오답">
      <b>주간 오답</b>
      {week?.count ? (
        <span className={s.chip} data-tone={left ? "todo" : "done"}>
          {`이번 주 남은 문항 ${left}개`}
        </span>
      ) : null}
      <span className={s.meta}>
        {failed
          ? "오답 수를 불러오지 못했습니다."
          : "틀린 문항을 주마다 모아 다시 풉니다."}
      </span>
      <Link className={s.btn} href={href}>
        열기
      </Link>
    </section>
  );
}

export function ReadingTasks({
  source,
  weekly,
  taskHref,
  backHref,
}: {
  source: ReadingSource;
  /** 주간 오답의 원천과 그 화면의 주소 — 없으면 그 줄을 그리지 않는다 */
  weekly?: { source: ReadingWeeklySource; href: string };
  taskHref: (taskId: string) => string;
  /** 영어 첫 화면 — 없으면 돌아가는 줄을 그리지 않는다 */
  backHref?: string | null;
}) {
  const [tasks, setTasks] = useState<EnglishReadingStudentTask[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    let live = true;
    source.tasks().then(
      (rows) => live && setTasks(rows),
      (reason: unknown) => live && setError(readingErrorLine(reason)),
    );
    return () => {
      live = false;
    };
  }, [source]);

  const groups = tasks
    ? [
        {
          title: "할 과제",
          rows: tasks.filter(
            (task) => !task.closed && task.status !== "submitted",
          ),
        },
        {
          title: "제출한 과제",
          rows: tasks.filter((task) => task.status === "submitted"),
        },
        {
          title: "지난 과제",
          rows: tasks.filter(
            (task) => task.closed && task.status !== "submitted",
          ),
        },
      ]
    : [];

  return (
    <div className={s.page}>
      <header className={s.head}>
        <div>
          <h1>지문 과제</h1>
          <span className={s.meta}>선생님이 낸 지문 · 문법 과제입니다.</span>
        </div>
        {backHref ? (
          <Link className={s.back} href={backHref}>
            영어듣기
          </Link>
        ) : null}
      </header>
      {weekly ? <WeeklyLine source={weekly.source} href={weekly.href} /> : null}
      {error ? (
        <p className={s.alert} role="alert">
          {error}
        </p>
      ) : tasks === null ? (
        <p className={s.loading}>불러오는 중</p>
      ) : tasks.length === 0 ? (
        <p className={s.panel}>받은 과제가 없습니다.</p>
      ) : (
        groups
          .filter((group) => group.rows.length > 0)
          .map((group) => (
            <section key={group.title} className={s.section}>
              <h2>{group.title}</h2>
              <ul className={s.tasks}>
                {group.rows.map((task) => (
                  <TaskRow
                    key={task.taskId}
                    task={task}
                    href={taskHref(task.taskId)}
                  />
                ))}
              </ul>
            </section>
          ))
      )}
    </div>
  );
}
