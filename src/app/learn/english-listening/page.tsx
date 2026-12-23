import type { Metadata } from "next";
import { ListeningHomeLive } from "@/components/learn/english-listening/home/ListeningHomeLive";
import { listeningPracticeEnabled } from "@/lib/listeningPilot";
import { readingTaskEnabled } from "@/lib/readingTaskSwitch";

export const metadata: Metadata = { title: "영어듣기 · 오늘 영어" };

/** 학생 «영어듣기» 첫 화면 — 오늘 과제 · 밀린 과제 · 앞으로 · 과제 달력(원장님 2026-12-23) */
export default function ListeningAssignmentsPage() {
  return (
    <ListeningHomeLive
      practice={listeningPracticeEnabled()}
      reading={readingTaskEnabled()}
    />
  );
}
