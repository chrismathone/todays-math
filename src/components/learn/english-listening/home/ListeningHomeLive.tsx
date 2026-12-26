"use client";

/**
 * 학생 «영어듣기» 첫 화면 — 서버에 붙인 `ListeningHome`(원장님 2026-12-23 «시작화면 고도화»). 듣기평가 연습 스위치가 꺼져 있으면
 * 과제 · 달력 없이 옛 배정 듣기만 읽는다.
 */
import { useMemo } from "react";
import { z } from "zod";
import { listeningStudentListItemSchema } from "@/contracts/englishListeningStudentHttp.contract";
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
      { cause: reason },
    );
  }
};

/** 학생 API 에 붙인 읽기 함수 셋 — 영어 홈(`english-home`)도 같은 것을 쓴다 */
export function httpListeningHomeLoaders(
  practice: boolean,
): ListeningHomeLoaders {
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
}

/** 과제 한 몫 · 배정한 듣기를 여는 주소 */
export const listeningPortionHref = (homework: string, date: string) =>
  `/learn/english-listening/practice?${new URLSearchParams({ homework, date })}`;
export const listeningAssignmentHref = (id: string) =>
  `/learn/english-listening/${id}`;

export function ListeningHomeLive({
  practice,
  withCalendar,
}: {
  practice: boolean;
  withCalendar: boolean;
}) {
  const loaders = useMemo(() => httpListeningHomeLoaders(practice), [practice]);
  return (
    <ListeningHome
      loaders={loaders}
      portionHref={listeningPortionHref}
      assignmentHref={listeningAssignmentHref}
      withCalendar={withCalendar}
    />
  );
}
