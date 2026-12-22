"use client";

/**
 * 교사의 «학생 화면» — 듣기평가 연습(원장님 2026-12-22). 선생님 계정 하나로 실제 세트를 학생 화면 그대로 열어 본다 —
 * 시연(`/dev/listening-practice`)과 같은 학생 앱 판 · 같은 «선생님 · 학생» 단추. 학생 기록은 적지 않는다(메모리 원천 ·
 * `studentPreviewSource.ts`). 숙제만이 아니라 회차 · 실전처럼까지 연다(교사가 학생이 볼 것을 미리 본다) · 판은 수정안.
 */
import { useState } from "react";
import learn from "@/components/learn/learn.module.css";
import { StudentAppShell } from "@/components/learn/StudentAppShell";
import { ListeningPracticeApp } from "@/components/learn/english-listening/practice/ListeningPracticeApp";
import type { PracticeClock } from "@/components/learn/english-listening/practice/clock";
import type { SegmentPlayer } from "@/components/learn/english-listening/practice/segmentPlayer";
import { ListeningRoleSwitch } from "./RoleSwitch";
import { createHttpTeacherSource, type TeacherPracticeSource } from "./source";
import { createStudentPreviewSource } from "./studentPreviewSource";

/** 이 화면의 주소 · «선생님»이 돌아갈 자리(영어듣기의 «듣기평가 연습» 탭 — `ListeningStudio` 가 꼬리를 읽고 걷는다) */
export const PRACTICE_STUDENT_PREVIEW_PATH =
  "/english/listening/practice/student";
export const PRACTICE_TEACHER_TAB_HREF =
  "/?listeningArea=practice#english-listening";

export function PracticeStudentPreview({
  source: injected,
  player,
  clock,
}: {
  /** 시험만 — 교사 미리 듣기 원천(운영은 `createHttpTeacherSource`) */
  source?: Pick<
    TeacherPracticeSource,
    "previewSets" | "previewSet" | "audioUrl" | "imageUrl"
  >;
  /** 시험만 — 재생기 · 시계(운영은 학생 앱의 기본) */
  player?: SegmentPlayer;
  clock?: PracticeClock;
}) {
  // 원천은 한 번만 짓는다 — 다시 그려도 푸는 중인 판(메모리)을 잃지 않는다
  const [source] = useState(() =>
    createStudentPreviewSource(injected ?? createHttpTeacherSource()),
  );
  return (
    <div className={learn.page} data-practice-student-preview="">
      <StudentAppShell
        student={{ name: "시연 학생" }}
        enabled={["english-listening"]}
        preview
        hideNav
        previewPath="/learn/english-listening/practice"
      >
        <ListeningPracticeApp
          source={source}
          revised
          player={player}
          clock={clock}
        />
      </StudentAppShell>
      <ListeningRoleSwitch
        at="student"
        teacherHref={PRACTICE_TEACHER_TAB_HREF}
        studentHref={PRACTICE_STUDENT_PREVIEW_PATH}
      />
    </div>
  );
}
