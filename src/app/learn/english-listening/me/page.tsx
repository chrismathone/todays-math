import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ListeningMeLive } from "@/components/learn/english-listening/home/ListeningMeLive";
import { listeningPracticeEnabled } from "@/lib/listeningPilot";

export const metadata: Metadata = { title: "내 학습 · 오늘 영어" };

/** 학원의 이번 달(서울 시각) — «YYYY-MM» */
function seoulMonth(at: Date): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Seoul",
    year: "numeric",
    month: "2-digit",
  }).format(at);
}

/**
 * 학생 «내 학습»(원장님 2026-12-23 «내가 어떤 학습을 진행하고 있는지 확인») — 회차별 기록 · 모아 보기.
 * 로그인 · 비밀번호는 위 `layout.tsx` 가 본다. 듣기평가 연습이 꺼져 있으면 기록이 없으니 영어듣기 첫 화면으로.
 */
export default function ListeningMePage() {
  if (!listeningPracticeEnabled()) redirect("/learn/english-listening");
  return <ListeningMeLive month={seoulMonth(new Date())} />;
}
