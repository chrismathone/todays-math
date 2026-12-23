"use client";

import { createContext, useContext } from "react";
import type { StudentOptionalMenu } from "@/contracts/studentLearningMenus.contract";

export type StudentProduct = "math" | "english";

/** 학생 주소 → 과목. 영어 듣기 아래만 영어다. */
export function studentProductFor(pathname: string): StudentProduct {
  // 영어듣기와 지문 과제(`/learn/english-reading` — 2026-12-23)가 오늘 영어 색이다
  return ["/learn/english-listening", "/learn/english-reading"].some(
    (root) => pathname === root || pathname.startsWith(`${root}/`),
  )
    ? "english"
    : "math";
}

export type StudentChrome = {
  /** This shell already renders the header and desktop navigation. */
  managed: boolean;
  /** An isolated preview must never sign out the user's real session. */
  preview: boolean;
  enabled: readonly StudentOptionalMenu[];
  /** 수학 메뉴(탐험 · 도감)를 보이나 — 영어만 하는 학생은 `false`. 없으면 보인다 */
  math?: boolean;
  /** 지금 화면의 과목 — 윗줄 이름(«오늘 수학» · «오늘 영어»)과 색. 없으면 수학 */
  product?: StudentProduct;
};

export const StudentChromeContext = createContext<StudentChrome>({
  managed: false,
  preview: false,
  enabled: [],
});

export function useStudentChrome() {
  return useContext(StudentChromeContext);
}
