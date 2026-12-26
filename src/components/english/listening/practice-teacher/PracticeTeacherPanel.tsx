"use client";

import { useMemo } from "react";
import type { TaskOpenRequest } from "../../views";
import { PracticeTeacher } from "./PracticeTeacher";
import { createHttpTeacherSource } from "./source";

/**
 * 듣기평가 연습 교사 화면 + 운영 원천 — `ListeningStudio` 가 연습 스위치(`ENGLISH_LISTENING_PRACTICE`)가 켜졌을 때만
 * `next/dynamic` 으로 싣는다(꺼져 있으면 이 묶음 · CSS 가 교사 묶음에 들지 않는다 · 통합 검토 S3).
 */
export default function PracticeTeacherPanel({
  active,
  openRequest,
  onEditInMaker,
}: {
  active: boolean;
  openRequest?: TaskOpenRequest;
  onEditInMaker?: (setId: string) => void;
}) {
  // 교사 API 원천은 한 번만 만든다
  const source = useMemo(() => createHttpTeacherSource(), []);
  return (
    <PracticeTeacher
      source={source}
      active={active}
      openRequest={openRequest}
      onEditInMaker={onEditInMaker}
    />
  );
}
