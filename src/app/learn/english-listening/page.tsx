import type { Metadata } from "next";
import { ListeningHomeLive } from "@/components/learn/english-listening/home/ListeningHomeLive";
import { listeningPracticeEnabled } from "@/lib/listeningPilot";
import { readingTaskEnabled } from "@/lib/readingTaskSwitch";

export const metadata: Metadata = { title: "영어 듣기 · 오늘 영어" };

/**
 * 학생 «영어 듣기» 첫 화면 — 오늘 과제 · 밀린 과제 · 배정한 듣기. 과제 달력은 영어 홈에 있다(원장님 2026-12-24) — 지문 과제
 * 스위치가 꺼져 영어 홈이 없으면 여기에 둔다.
 */
export default function ListeningAssignmentsPage() {
  return (
    <ListeningHomeLive
      practice={listeningPracticeEnabled()}
      withCalendar={!readingTaskEnabled()}
    />
  );
}
