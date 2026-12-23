import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { z } from "zod";
import { ListeningPracticePage } from "@/components/learn/english-listening/practice/ListeningPracticePage";
import { getStudentSession } from "@/lib/learn/studentRequest";
import { listeningPracticeEnabled } from "@/lib/listeningPilot";

export const metadata: Metadata = { title: "듣기평가 연습 · 오늘 영어" };

/** 영어듣기 첫 화면의 숙제 줄이 붙이는 꼬리 — 그 몫을 바로 연다(숙제 번호 · 학원 날짜) */
const openHomeworkSchema = z.object({
  homework: z.uuid(),
  date: z.iso.date(),
});

/**
 * 듣기평가 연습 — 학생 화면(D-166 · Hi-fi H1). 로그인 · 비밀번호 확인은 위 `layout.tsx`, 메뉴(`english-listening`)는
 * 학생 관문(`src/lib/studentRouteAccess.ts`)이 본다. 서비스가 꺼져 있으면 API 가 404 — 화면은 한 줄로 알린다.
 * 학생 번호는 이 기기의 «열린 실전» 표지를 학생마다 두는 데만 쓴다(2차 검토 S2-4 — 학원 공용 PC).
 * 배정된 숙제만이다(원장님 2026-12-22) — `?homework=&date=` 면 그 몫을 바로 연다(영어듣기 첫 화면의 숙제 줄).
 */
export default async function Page({
  searchParams,
}: {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
} = {}) {
  // 연습 전용 스위치(`ENGLISH_LISTENING_PRACTICE` — 값이 없으면 꺼짐)가 꺼져 있으면 이 주소는 없다
  if (!listeningPracticeEnabled()) notFound();
  const [student, query] = await Promise.all([
    getStudentSession(),
    searchParams ?? {},
  ]);
  const open = openHomeworkSchema.safeParse(query).data;
  // 과제는 영어듣기 첫 화면에서 연다 — 몫을 짚지 않은 주소(옛 즐겨찾기 · 직접 친 주소)는 첫 화면으로
  if (!open) redirect("/learn/english-listening");
  return (
    <ListeningPracticePage
      owner={student?.studentId}
      openHomework={
        open ? { homeworkId: open.homework, date: open.date } : undefined
      }
    />
  );
}
