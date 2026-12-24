import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { getStudentSession } from "@/lib/learn/studentRequest";

export default async function ListeningLayout({
  children,
}: {
  children: ReactNode;
}) {
  const student = await getStudentSession();
  if (!student) redirect("/learn/login");
  if (student.mustChangePassword) redirect("/learn/password");
  // 영어듣기의 화면은 모두 오늘 영어 색(`globals.css` `[data-product="english"]`) — 첫 화면 · 과제 판 · 배정 듣기가 한 색
  // (원장님 2026-12-23 — 판 화면만 수학 파랑이었다). 틀은 자리를 차지하지 않는다.
  return (
    <div data-product="english" style={{ display: "contents" }}>
      {children}
    </div>
  );
}
