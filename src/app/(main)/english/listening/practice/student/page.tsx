import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PracticeStudentPreview } from "@/components/english/listening/practice-teacher/PracticeStudentPreview";
import { auth } from "@/lib/auth";
import { PracticeError } from "@/lib/english/listening/practice/store";
import {
  listeningPracticeEnabled,
  listeningServiceEnabled,
} from "@/lib/listeningPilot";

export const metadata: Metadata = { title: "듣기평가 연습 · 학생 화면" };

/**
 * 교사의 «학생 화면» — 듣기평가 연습(원장님 2026-12-22). 영어듣기 메뉴가 있는 선생님(원장 · 선생님)이 로그인 하나로 실제 세트를
 * 학생 화면 그대로 열어 본다 · 학생 기록은 적지 않는다(`PracticeStudentPreview` — 교사 미리 듣기 + 메모리 원천).
 *
 * 관문: 프록시(`accountRouteAccess.ts` — 영어듣기 메뉴 · GET · HEAD 만 · 검수 계정은 옛 역할 관문이 닫는다 · 로그인 안 한 화면
 * 요청은 로그인으로). 여기서 한 번 더 — 스위치 · 로그인 · 승인 · 검수 계정 · 연습 교사 판정(`prismaPracticeAccess.teacher` —
 * 정지 · 삭제 · 메뉴)을 보고 아니면 404. 세트 · 음원 · 그림 API(`preview/**`)도 같은 판정을 따로 한다.
 */
export default async function PracticeStudentPreviewPage() {
  if (!listeningPracticeEnabled() || !listeningServiceEnabled()) notFound();
  const user = (await auth())?.user;
  if (
    !user?.id ||
    user.approvalStatus !== "approved" ||
    user.role === "reviewer"
  )
    notFound();
  const { prismaPracticeAccess } =
    await import("@/lib/english/listening/practice/runtime.server");
  try {
    await prismaPracticeAccess.teacher(user.id);
  } catch (error) {
    if (error instanceof PracticeError) notFound();
    throw error;
  }
  return <PracticeStudentPreview />;
}
