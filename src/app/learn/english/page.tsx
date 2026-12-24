import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { EnglishHomeLive } from "@/components/learn/english-home/EnglishHomeLive";
import { ENGLISH_STUDENT_LISTENING } from "@/lib/englishStudentHome";
import { listeningPracticeEnabled } from "@/lib/listeningPilot";
import { readingTaskEnabled } from "@/lib/readingTaskSwitch";

export const metadata: Metadata = { title: "홈 · 오늘 영어" };

/**
 * 학생 «오늘 영어» 홈 — 받은 듣기 · 지문 과제를 한눈에(원장님 2026-12-24). 지문 과제 스위치(`ENGLISH_READING_TASK`)가 꺼져 있으면
 * 영어 과제는 듣기 하나라 영어 듣기가 첫 화면이다. 메뉴(`english-listening`)는 학생 관문이 본다.
 */
export default function EnglishHomePage() {
  if (!readingTaskEnabled()) redirect(ENGLISH_STUDENT_LISTENING);
  return <EnglishHomeLive practice={listeningPracticeEnabled()} />;
}
