import type { Metadata } from "next";
import { ListeningPracticePage } from "@/components/learn/english-listening/practice/ListeningPracticePage";

export const metadata: Metadata = { title: "듣기평가 연습 · 오늘 영어" };

/**
 * 듣기평가 연습 — 학생 화면(D-166 · Hi-fi H1). 로그인 · 비밀번호 확인은 위 `layout.tsx`, 메뉴(`english-listening`)는
 * 학생 관문(`src/lib/studentRouteAccess.ts`)이 본다. 서비스가 꺼져 있으면 API 가 404 — 화면은 한 줄로 알린다.
 */
export default function Page() {
  return <ListeningPracticePage />;
}
