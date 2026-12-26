"use client";

/**
 * 학생 «오늘 영어» 홈의 자료 — 듣기 · 지문 · 달력을 따로 읽는다. 하나를 못 읽어도 나머지는 선다. 새 API 는 없다: 두 메뉴가 쓰는
 * 원천 그대로다. 창에 돌아오면 다시 읽는다(풀고 돌아오거나 그사이 선생님이 과제를 걸 수 있다).
 */
import { useCallback, useMemo, useState } from "react";

import {
  strongestFailure,
  useRead,
  useReturnRefresh,
} from "../useReturnRefresh";

import {
  dayLabel,
  listeningDays,
  type CalendarDayView,
} from "../english-listening/home/calendarView";
import type { ListeningHomeLoaders } from "../english-listening/home/ListeningHome";
import { homeworkPortions } from "../english-listening/practice/homework";
import {
  readingErrorLine,
  type ReadingSource,
  type ReadingWeeklySource,
} from "../english-reading/source";
import {
  byUrgency,
  listeningRows,
  mergeDays,
  readingDays,
  readingRows,
  schoolDay,
  type EnglishHomeHrefs,
  type HomeRow,
} from "./homeRows";

export interface EnglishHomeSources {
  listening: ListeningHomeLoaders;
  reading: ReadingSource;
  weekly: ReadingWeeklySource;
  hrefs: EnglishHomeHrefs;
  /** 시연 · 시험이 날을 못 박을 때만 */
  now?: () => Date;
}

/** «할 과제» — 듣기와 지문을 섞어 급한 차례로. rows 가 null 이면 읽는 중 */
export interface HomeTodo {
  rows: HomeRow[] | null;
  /** 못 읽은 쪽 — «영어 듣기 — …» */
  errors: string[];
  /** 할 것이 없을 때의 줄 */
  empty: string[];
}

const systemNow = () => new Date();

export function useEnglishHome({
  listening,
  reading,
  weekly,
  hrefs,
  now = systemNow,
}: EnglishHomeSources) {
  const group = useReturnRefresh();
  const { again, login } = group;
  const today = schoolDay(now());
  const [picked, setMonth] = useState<string | null>(null);
  const month = picked ?? today.slice(0, 7);

  const heard = useRead(
    useCallback(() => listening.today(), [listening]),
    group,
  );
  const assigned = useRead(
    useCallback(() => listening.assignments(), [listening]),
    group,
  );
  const calendar = useRead(
    useCallback(() => listening.calendar(month), [listening, month]),
    group,
  );
  const tasks = useRead(
    useCallback(() => reading.tasks(), [reading]),
    group,
  );
  const week = useRead(
    useCallback(() => weekly.weekly(), [weekly]),
    group,
  );

  const todo = useMemo<HomeTodo>(() => {
    if (login)
      return { rows: [], errors: ["로그인 확인이 필요합니다."], empty: [] };
    // 처음에는 급한 차례를 정하고 한꺼번에 세운다. 복귀 조회 중에는 지난 결과가 있어 줄마다 갱신된다.
    if (
      heard.state === "loading" ||
      assigned.state === "loading" ||
      tasks.state === "loading"
    )
      return { rows: null, errors: [], empty: [] };
    const latest = week.data?.weeks[0];
    const left = latest ? latest.count - latest.solvedLater : 0;
    const listeningError = strongestFailure(heard, assigned);
    const listeningTasks = listeningRows(
      heard.data,
      assigned.data ?? [],
      hrefs,
    );
    const hasOldData = [heard, assigned, tasks, calendar, week].some(
      (part) => part.state === "failed" && part.data !== null,
    );
    const errors = [
      listeningError
        ? "영어 듣기 — " +
          (listeningError.error instanceof Error
            ? listeningError.error.message
            : "목록을 불러오지 못했습니다.")
        : null,
      week.state === "failed" ? "주간 오답을 불러오지 못했습니다." : null,
      calendar.state === "failed" ? "듣기 달력을 불러오지 못했습니다." : null,
      tasks.state === "failed"
        ? `지문 풀이 — ${readingErrorLine(tasks.error)}`
        : null,
    ]
      .filter((line) => line !== null)
      .filter((line, i, all) => all.indexOf(line) === i);
    if (hasOldData && errors.length) errors[0] += " 이전 자료입니다.";
    return {
      rows: byUrgency([
        ...listeningTasks,
        ...readingRows(tasks.data ?? [], hrefs),
        ...(left > 0
          ? [
              {
                key: "weekly",
                kind: "reading" as const,
                title: "이번 주에 틀린 문항",
                meta: `${left}문항 남음`,
                due: null,
                undated: "주간 오답",
                href: hrefs.weekly,
                action: "다시 풀기",
              },
            ]
          : []),
      ]),
      errors,
      empty: [
        ...(heard.state === "done" &&
        assigned.state === "done" &&
        !listeningTasks.length
          ? [
              errors.length
                ? "할 듣기 과제가 없습니다."
                : homeworkPortions(heard.data).some((p) => !p.late)
                  ? "오늘 과제를 마쳤습니다."
                  : "할 과제가 없습니다.",
            ]
          : tasks.data && tasks.data.length === 0
            ? ["할 지문 과제가 없습니다."]
            : []),
        ...(
          calendar.data?.upcoming
            .filter((next) => next.date > today)
            .slice(0, 1) ?? []
        ).map(
          (next) =>
            `다음 듣기 과제 ${dayLabel(next.date)} · ${next.homeworks.map((h) => `${h.planned}문항`).join(" · ")}`,
        ),
      ],
    };
  }, [heard, assigned, tasks, week, calendar, hrefs, login, today]);

  const days = useMemo<CalendarDayView[] | null>(() => {
    if (login) return [];
    if (calendar.state === "loading" && tasks.state === "loading") return null;
    // 달을 넘긴 직후 — 앞 달의 자료가 아직 남아 있다
    if (calendar.data && calendar.data.month !== month) return null;
    return mergeDays(
      listeningDays(
        calendar.data && calendar.data.today === today
          ? calendar.data.days
          : [],
        homeworkPortions(heard.data),
        hrefs.portion,
      ),
      readingDays(tasks.data ?? [], month, today, hrefs),
    );
  }, [calendar, tasks, heard, month, today, hrefs, login]);

  const missing = [
    calendar.state === "failed" ? "듣기" : null,
    tasks.state === "failed" ? "지문" : null,
  ].filter(Boolean);
  return {
    login,
    today,
    month,
    setMonth,
    again,
    todo,
    days,
    failed:
      !login && missing.length
        ? `${missing.join(" · ")} 과제를 달력에 불러오지 못했습니다.`
        : null,
  };
}
