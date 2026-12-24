"use client";

/**
 * 학생 «영어듣기» 첫 화면 — 서버에 붙인 `ListeningHome`(원장님 2026-12-23 «시작화면 고도화»). 듣기평가 연습 스위치가 꺼져 있으면
 * 과제 · 달력 없이 옛 배정 듣기만 읽는다.
 */
import { useMemo } from "react";
import { z } from "zod";
import { listeningStudentListItemSchema } from "@/contracts/englishListeningStudentHttp.contract";
import { READING_STUDENT_PAGE } from "@/lib/readingTaskRoutes";
import { useStudentChrome } from "../../StudentChromeContext";
import { createHttpPracticeSource } from "../practice/httpPracticeSource";
import { practiceErrorLine, PracticeSourceError } from "../practice/source";
import { requestListeningData } from "../runtime";
import { ListeningHome, type ListeningHomeLoaders } from "./ListeningHome";

/** 화면에 보일 까닭 한 줄로 바꿔 던진다 */
const plain = async <T,>(run: () => Promise<T>): Promise<T> => {
  try {
    return await run();
  } catch (reason) {
    throw new Error(
      reason instanceof PracticeSourceError
        ? practiceErrorLine(reason)
        : reason instanceof Error
          ? reason.message
          : "목록을 불러오지 못했습니다.",
    );
  }
};

export function ListeningHomeLive({
  practice,
  reading = false,
}: {
  practice: boolean;
  /** 지문 과제 스위치(`ENGLISH_READING_TASK`) — 켜져 있으면 그 목록으로 가는 길을 둔다 */
  reading?: boolean;
}) {
  const { math } = useStudentChrome();
  const loaders = useMemo<ListeningHomeLoaders>(() => {
    const source = practice ? createHttpPracticeSource() : null;
    return {
      today: () => plain(async () => (source ? source.today() : null)),
      calendar: (month) =>
        plain(async () => (source ? source.calendar(month) : null)),
      assignments: () =>
        plain(() =>
          requestListeningData(
            "/api/english/learn/listening",
            z.array(listeningStudentListItemSchema),
          ),
        ),
    };
  }, [practice]);
  return (
    <ListeningHome
      loaders={loaders}
      portionHref={(homework, date) =>
        `/learn/english-listening/practice?${new URLSearchParams({ homework, date })}`
      }
      assignmentHref={(id) => `/learn/english-listening/${id}`}
      // 영어만 하는 학생에게는 이 화면이 학습 홈이다
      homeLink={math === false ? null : "/learn"}
      readingLink={reading ? READING_STUDENT_PAGE : null}
    />
  );
}
