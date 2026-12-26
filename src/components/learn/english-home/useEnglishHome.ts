"use client";

/**
 * 학생 «오늘 영어» 홈의 자료 — 듣기 · 지문 · 달력을 따로 읽는다. 하나를 못 읽어도 나머지는 선다. 새 API 는 없다: 두 메뉴가 쓰는
 * 원천 그대로다. 창에 돌아오면 다시 읽는다(풀고 돌아오거나 그사이 선생님이 과제를 걸 수 있다).
 */
import {
  useCallback,
  useEffect,
  useEffectEvent,
  useMemo,
  useState,
} from "react";
import { readFailure } from "../../readFailure";
import { useReturnRefresh } from "../useReturnRefresh";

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

type Read<T> =
  | { state: "loading"; data: null; error: null }
  | { state: "done"; data: T; error: null }
  | { state: "failed"; data: T | null; error: unknown };

function useRead<T>(
  read: () => Promise<T>,
  turn: { manual: boolean },
): Read<T> {
  const [result, setResult] = useState<Read<T> & { source: typeof read }>();
  // 거절된 주소만 멈춘다. 다른 과목의 과제는 계속 제때 갱신한다.
  const blocked = useEffectEvent(
    () => result?.source === read && readFailure(result.error) === "refused",
  );
  useEffect(() => {
    if (!turn.manual && blocked()) return;
    let live = true;
    read().then(
      (data) =>
        live && setResult({ source: read, state: "done", data, error: null }),
      (error: unknown) => {
        if (!live) return;
        setResult((previous) => ({
          source: read,
          state: "failed",
          data:
            previous?.source === read && readFailure(error) === "temporary"
              ? previous.data
              : null,
          error,
        }));
      },
    );
    return () => {
      live = false;
    };
  }, [read, turn]);
  return result?.source === read
    ? result
    : { state: "loading", data: null, error: null };
}

const systemNow = () => new Date();

export function useEnglishHome({
  listening,
  reading,
  weekly,
  hrefs,
  now = systemNow,
}: EnglishHomeSources) {
  const { turn, again } = useReturnRefresh();
  const today = schoolDay(now());
  const [month, setMonth] = useState(today.slice(0, 7));

  const heard = useRead(
    useCallback(
      () => Promise.all([listening.today(), listening.assignments()]),
      [listening],
    ),
    turn,
  );
  const calendar = useRead(
    useCallback(() => listening.calendar(month), [listening, month]),
    turn,
  );
  const tasks = useRead(
    useCallback(() => reading.tasks(), [reading]),
    turn,
  );
  // 주간 오답은 과제와 따로다 — 못 읽으면 그 줄만 없다(지문 풀이 화면이 까닭을 말한다)
  const week = useRead(
    useCallback(() => weekly.weekly(), [weekly]),
    turn,
  );

  const todo = useMemo<HomeTodo>(() => {
    // 둘 다 끝난 뒤에 세운다 — 하나씩 서면 급한 차례가 뒤바뀌며 누르려던 줄이 움직인다
    if (heard.state === "loading" || tasks.state === "loading")
      return { rows: null, errors: [], empty: [] };
    const latest = week.data?.weeks[0];
    const left = latest ? latest.count - latest.solvedLater : 0;
    const errors = [
      heard.state === "failed"
        ? `영어 듣기 — ${heard.error instanceof Error ? heard.error.message : "목록을 불러오지 못했습니다."}`
        : null,
      tasks.state === "failed"
        ? `지문 풀이 — ${readingErrorLine(tasks.error)}`
        : null,
    ].filter((line) => line !== null);
    return {
      rows: byUrgency([
        ...(heard.data ? listeningRows(...heard.data, hrefs) : []),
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
        ...(heard.data
          ? [
              errors.length
                ? "할 듣기 과제가 없습니다."
                : homeworkPortions(heard.data[0]).some((p) => !p.late)
                  ? "오늘 과제를 마쳤습니다."
                  : "할 과제가 없습니다.",
            ]
          : tasks.data
            ? ["할 지문 과제가 없습니다."]
            : []),
        ...(calendar.data?.upcoming.slice(0, 1) ?? []).map(
          (next) =>
            `다음 듣기 과제 ${dayLabel(next.date)} · ${next.homeworks.map((h) => `${h.planned}문항`).join(" · ")}`,
        ),
      ],
    };
  }, [heard, tasks, week, calendar, hrefs]);

  const days = useMemo<CalendarDayView[] | null>(() => {
    if (calendar.state === "loading" || tasks.state === "loading") return null;
    // 달을 넘긴 직후 — 앞 달의 자료가 아직 남아 있다
    if (calendar.data && calendar.data.month !== month) return null;
    return mergeDays(
      listeningDays(
        calendar.data?.days ?? [],
        homeworkPortions(heard.data?.[0] ?? null),
        hrefs.portion,
      ),
      readingDays(tasks.data ?? [], month, today, hrefs),
    );
  }, [calendar, tasks, heard, month, today, hrefs]);

  const missing = [
    calendar.state === "failed" ? "듣기" : null,
    tasks.state === "failed" ? "지문" : null,
  ].filter(Boolean);
  return {
    today,
    month,
    setMonth,
    again,
    todo,
    days,
    failed: missing.length
      ? `${missing.join(" · ")} 과제를 달력에 불러오지 못했습니다.`
      : null,
  };
}
