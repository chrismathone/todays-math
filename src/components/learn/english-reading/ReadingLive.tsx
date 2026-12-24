"use client";

/** 지문 과제 — 학생 API 에 붙인 화면 셋(받은 과제 목록 · 풀이 · 주간 오답). 주소는 경로 표의 학생 화면 뿌리다. */
import { useMemo } from "react";

import { READING_STUDENT_PAGE } from "@/lib/readingTaskRoutes";

import { createHttpReadingSource } from "./httpReadingSource";
import { ReadingTaskApp } from "./ReadingTaskApp";
import { ReadingTasks } from "./ReadingTasks";
import { ReadingWeekly } from "./ReadingWeekly";

export function ReadingTasksLive() {
  const source = useMemo(() => createHttpReadingSource(), []);
  return (
    <ReadingTasks
      source={source}
      weekly={{ source, href: `${READING_STUDENT_PAGE}/weekly` }}
      taskHref={(id) => `${READING_STUDENT_PAGE}/${id}`}
      backHref="/learn/english-listening"
    />
  );
}

export function ReadingTaskLive({ taskId }: { taskId: string }) {
  const source = useMemo(() => createHttpReadingSource(), []);
  return (
    <ReadingTaskApp
      taskId={taskId}
      source={source}
      listHref={READING_STUDENT_PAGE}
    />
  );
}

export function ReadingWeeklyLive() {
  const source = useMemo(() => createHttpReadingSource(), []);
  return <ReadingWeekly source={source} listHref={READING_STUDENT_PAGE} />;
}
