import type { Metadata } from "next";

import { ReadingTasksLive } from "@/components/learn/english-reading/ReadingLive";

export const metadata: Metadata = { title: "지문 풀이 · 오늘 영어" };

/** 학생 «지문 과제» — 받은 과제 목록 */
export default function ReadingTasksPage() {
  return <ReadingTasksLive />;
}
