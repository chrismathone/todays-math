import type { ReactNode } from "react";
import { notFound, redirect } from "next/navigation";

import { getStudentSession } from "@/lib/learn/studentRequest";
import { readingTaskEnabled } from "@/lib/readingTaskSwitch";

/**
 * 학생 «지문 과제» — 스위치(`ENGLISH_READING_TASK`)가 꺼져 있으면 이 주소는 없다. 로그인 · 첫 비밀번호는 영어듣기와 같게 본다.
 * 메뉴(`english-listening`)는 학생 관문(`src/lib/studentRouteAccess.ts`)이 본다. 색은 오늘 영어 색이다.
 */
export default async function ReadingLayout({
  children,
}: {
  children: ReactNode;
}) {
  if (!readingTaskEnabled()) notFound();
  const student = await getStudentSession();
  if (!student) redirect("/learn/login");
  if (student.mustChangePassword) redirect("/learn/password");
  return (
    <div data-product="english" style={{ display: "contents" }}>
      {children}
    </div>
  );
}
