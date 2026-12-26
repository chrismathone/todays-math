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

function readListening(month: string): EnglishMeSources["listening"] {
  const source = createHttpPracticeSource();
  return async () => {
    try {
      const [analysis, calendar] = await Promise.all([
        fetchStudentAnalysis(),
        source.calendar(month).catch(() => null),
      ]);
      return { analysis, calendar };
    } catch (reason) {
      throw new Error(
        reason instanceof PracticeSourceError
          ? practiceErrorLine(reason)
          : "기록을 불러오지 못했습니다.",
        { cause: reason },
      );
    }
  };
}

function readReading(): EnglishMeSources["reading"] {
  const source = createHttpReadingSource();
  return async () => {
    try {
      const [analysis, tasks, wrongLeft] = await Promise.all([
        source.analysis(),
        source.tasks(),
        source.weekly().then(readingWrongLeft, () => null),
      ]);
      return { analysis, tasks, wrongLeft };
    } catch (reason) {
      throw new Error(readingErrorLine(reason), { cause: reason });
    }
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
    () => ({
      listening: practice ? readListening(month) : null,
      reading: reading ? readReading() : null,
    }),
    [month, practice, reading],
  );
  return (
    <EnglishMe
      {...sources}
      hrefs={HREFS}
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
