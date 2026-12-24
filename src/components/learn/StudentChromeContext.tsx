"use client";

import { createContext, useContext } from "react";
import type { StudentOptionalMenu } from "@/contracts/studentLearningMenus.contract";
import {
  ENGLISH_STUDENT_HOME,
  ENGLISH_STUDENT_LISTENING,
} from "@/lib/englishStudentHome";
import { READING_STUDENT_PAGE } from "@/lib/readingTaskRoutes";

export type StudentProduct = "math" | "english";

export type StudentChrome = {
  /** This shell already renders the header and desktop navigation. */
  managed: boolean;
  /** An isolated preview must never sign out the user's real session. */
  preview: boolean;
  enabled: readonly StudentOptionalMenu[];
  /** 수학 메뉴(수학 학습실)를 보이나 — 영어만 하는 학생은 `false`. 없으면 보인다 */
  math?: boolean;
  /**
   * 메뉴에 «홈»(영어 홈)과 «지문 풀이»를 두나 — 서버 스위치 `ENGLISH_READING_TASK`. 영어 듣기가 열린 학생에게만 선다.
   * 없으면 안 둔다(영어 과제가 듣기 하나뿐이면 «영어 듣기»가 첫 화면이다)
   */
  reading?: boolean;
  /** 지금 화면의 과목 — 윗줄 이름(«오늘 수학» · «오늘 영어»)과 색. 없으면 수학 */
  product?: StudentProduct;
};

type StudentSubjects = Pick<StudentChrome, "enabled" | "math" | "reading">;

const under = (pathname: string, root: string) =>
  pathname === root || pathname.startsWith(`${root}/`);

/** 강의 — 수학 쪽 화면이다. 영어만 하는 학생에게도 강의가 열려 있으면 수학 색 그대로다 */
export const isStudentLecturePath = (pathname: string) =>
  ["/learn/lectures", "/learn/watch", "/learn/l"].some((root) =>
    under(pathname, root),
  );

/**
 * 학생 주소 → 과목. 영어 홈 · 영어 듣기 · 지문 풀이 아래가 영어다.
 *
 * 🔴 영어만 하는 학생(`math: false`)은 수학 주소에 잠깐 서도 영어다 — 주소만 보면 첫 화면으로 넘어가는 사이에 파란 «오늘 수학»이
 * 보인다(원장님 2026-12-24 «오늘영어/오늘수학 철저히 구분»). 그 학생에게 열린 수학 쪽 화면은 강의 · 교재뿐이다.
 */
export function studentProductFor(
  pathname: string,
  student?: Pick<StudentSubjects, "enabled" | "math">,
): StudentProduct {
  if (
    [
      ENGLISH_STUDENT_HOME,
      ENGLISH_STUDENT_LISTENING,
      READING_STUDENT_PAGE,
    ].some((root) => under(pathname, root))
  )
    return "english";
  return student?.math === false &&
    student.enabled.includes("english-listening") &&
    !isStudentLecturePath(pathname) &&
    !under(pathname, "/learn/textbook")
    ? "english"
    : "math";
}

/** 그 과목의 첫 화면 — 이 학생에게 그 과목이 없으면 `null` */
export function studentSubjectHome(
  product: StudentProduct,
  student: StudentSubjects,
): string | null {
  if (product === "english")
    return student.enabled.includes("english-listening")
      ? student.reading
        ? ENGLISH_STUDENT_HOME
        : ENGLISH_STUDENT_LISTENING
      : null;
  if (student.math !== false) return "/learn";
  return student.enabled.includes("lectures") ? "/learn/lectures" : null;
}

export const StudentChromeContext = createContext<StudentChrome>({
  managed: false,
  preview: false,
  enabled: [],
});

export function useStudentChrome() {
  return useContext(StudentChromeContext);
}
