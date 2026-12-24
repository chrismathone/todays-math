import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { EnglishMeLive } from "@/components/learn/english-me/EnglishMeLive";
import { ENGLISH_STUDENT_LISTENING } from "@/lib/englishStudentHome";
import { listeningPracticeEnabled } from "@/lib/listeningPilot";
import { readingTaskEnabled } from "@/lib/readingTaskSwitch";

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
 * 학생 «내 학습»(원장님 2026-12-23 «내가 어떤 학습을 진행하고 있는지 확인» · 2026-12-24 «영어 듣기와 지문 풀이 학습을 볼 수 있나») —
 * 두 과목의 기록. `?see=reading` 이면 지문 풀이부터 보인다. 주소는 듣기 아래 그대로다 — 메뉴와 관문이 이 주소로 서 있다.
 * 로그인 · 비밀번호는 위 `layout.tsx` 가 본다. 듣기평가 연습과 지문 과제가 모두 꺼져 있으면 기록이 없으니 영어 듣기 첫 화면으로.
 */
export default async function EnglishMePage({
  searchParams,
}: {
  searchParams: Promise<{ see?: string | string[] }>;
}) {
  const [practice, reading] = [
    listeningPracticeEnabled(),
    readingTaskEnabled(),
  ];
  if (!practice && !reading) redirect(ENGLISH_STUDENT_LISTENING);
  return (
    <EnglishMeLive
      month={seoulMonth(new Date())}
      practice={practice}
      reading={reading}
      initial={(await searchParams).see === "reading" ? "reading" : "listening"}
    />
  );
}
