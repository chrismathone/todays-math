/**
 * `/dev/english-reading-teacher` — 교사 «지문 과제» 화면 미리보기. 지어낸 반 둘 · 과제 셋을 메모리 원천(`localSource.ts`)에
 * 붙여 낸 과제 목록 · 과제 내기 · 과제 한 벌 · 한 학생의 답과 판정을 눌러 본다. 개발 서버에만 선다(`page.dev.tsx`).
 * 학생 쪽은 `/dev/english-reading`.
 *
 * 주소 꼬리: `?date=2026-12-23` — 오늘로 볼 날.
 */
import { notFound } from "next/navigation";
import { connection } from "next/server";

import { ReadingTeacherDevClient } from "./DevClient";

export default async function ReadingTeacherDevPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await connection();
  if (process.env.NODE_ENV === "production") notFound();
  const { date } = await searchParams;
  return (
    <ReadingTeacherDevClient
      today={
        typeof date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(date)
          ? date
          : "2026-12-23"
      }
    />
  );
}
