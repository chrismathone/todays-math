import type { Metadata } from "next";

import { ReadingWeeklyLive } from "@/components/learn/english-reading/ReadingLive";

export const metadata: Metadata = { title: "주간 오답 · 오늘 영어" };

/**
 * 학생 «지문 과제» — 주간 오답 다시 풀기. 같은 폴더의 `[id]` 보다 먼저 맞는다(고정 조각이 앞선다). 학생 관문은
 * `/learn/english-reading/{id}` 한 칸으로 연다.
 */
export default function ReadingWeeklyPage() {
  return <ReadingWeeklyLive />;
}
