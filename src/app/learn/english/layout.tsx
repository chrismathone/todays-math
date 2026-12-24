import type { ReactNode } from "react";
import { redirect } from "next/navigation";

import { getStudentSession } from "@/lib/learn/studentRequest";

/** 학생 «오늘 영어» 홈의 틀 — 로그인 · 첫 비밀번호 · 색을 영어 듣기(`../english-listening/layout.tsx`)와 같게 본다 */
export default async function EnglishHomeLayout({
  children,
}: {
  children: ReactNode;
}) {
  const student = await getStudentSession();
  if (!student) redirect("/learn/login");
  if (student.mustChangePassword) redirect("/learn/password");
  return (
    <div data-product="english" style={{ display: "contents" }}>
      {children}
    </div>
  );
}
