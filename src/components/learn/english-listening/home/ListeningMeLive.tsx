"use client";

/** 학생 «내 학습» — 서버에 붙인 `ListeningMe`(원장님 2026-12-23) */
import { useMemo } from "react";
import {
  createHttpPracticeSource,
  fetchStudentAnalysis,
} from "../practice/httpPracticeSource";
import { practiceErrorLine, PracticeSourceError } from "../practice/source";
import { ListeningMe, type ListeningMeLoaders } from "./ListeningMe";

const plain = async <T,>(run: () => Promise<T>): Promise<T> => {
  try {
    return await run();
  } catch (reason) {
    throw new Error(
      reason instanceof PracticeSourceError
        ? practiceErrorLine(reason)
        : "기록을 불러오지 못했습니다.",
    );
  }
};

export function ListeningMeLive({ month }: { month: string }) {
  const loaders = useMemo<ListeningMeLoaders>(() => {
    const source = createHttpPracticeSource();
    return {
      analysis: () => plain(fetchStudentAnalysis),
      calendar: (m) => plain(() => source.calendar(m)),
    };
  }, []);
  return <ListeningMe loaders={loaders} month={month} />;
}
