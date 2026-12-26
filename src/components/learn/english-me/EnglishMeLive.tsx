"use client";

/** 학생 «내 학습» — 학생 API 에 붙인 `EnglishMe`. 두 과목의 화면이 쓰는 원천 그대로다. */
import { useMemo } from "react";

import { READING_STUDENT_PAGE } from "@/lib/readingTaskRoutes";

import {
  createHttpPracticeSource,
  fetchStudentAnalysis,
} from "../english-listening/practice/httpPracticeSource";
import {
  practiceErrorLine,
  PracticeSourceError,
} from "../english-listening/practice/source";
import { createHttpReadingSource } from "../english-reading/httpReadingSource";
import { readingErrorLine, readingWrongLeft } from "../english-reading/source";
import { EnglishMe, type EnglishMeSources, type MeSide } from "./EnglishMe";

const HREFS: EnglishMeSources["hrefs"] = {
  task: (id) => `${READING_STUDENT_PAGE}/${id}`,
  weekly: `${READING_STUDENT_PAGE}/weekly`,
};

async function record<T>(
  read: () => Promise<T>,
  message: (cause: unknown) => string,
) {
  try {
    return await read();
  } catch (cause) {
    throw new Error(message(cause), { cause });
  }
}

function sourcesFor(
  month: string,
  practice: boolean,
  reading: boolean,
): EnglishMeSources {
  const heard = practice ? createHttpPracticeSource() : null;
  const read = reading ? createHttpReadingSource() : null;
  const message = (cause: unknown) =>
    cause instanceof PracticeSourceError
      ? practiceErrorLine(cause)
      : "기록을 불러오지 못했습니다.";
  return {
    listening: heard
      ? async () => ({
          analysis: await record(fetchStudentAnalysis, message),
          calendar: null,
        })
      : null,
    calendar: heard
      ? () => record(() => heard.calendar(month), message)
      : undefined,
    reading: read
      ? async () => ({
          analysis: await record(() => read.analysis(), readingErrorLine),
          tasks: [],
          wrongLeft: null,
        })
      : null,
    tasks: read
      ? () => record(() => read.tasks(), readingErrorLine)
      : undefined,
    wrong: read
      ? () =>
          record(() => read.weekly().then(readingWrongLeft), readingErrorLine)
      : undefined,
    hrefs: HREFS,
  };
}

export function EnglishMeLive({
  month,
  practice,
  reading,
  initial,
}: {
  /** 이번 달(YYYY-MM) */
  month: string;
  /** 서버 스위치 — 듣기평가 연습 · 지문 과제 */
  practice: boolean;
  reading: boolean;
  initial: MeSide;
}) {
  const sources = useMemo(
    () => sourcesFor(month, practice, reading),
    [month, practice, reading],
  );
  return (
    <EnglishMe
      {...sources}
      initial={initial}
      onSide={(side) =>
        window.history.replaceState(
          null,
          "",
          side === "reading" ? "?see=reading" : window.location.pathname,
        )
      }
    />
  );
}
