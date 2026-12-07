import { notFound, redirect } from "next/navigation";
import ScanRecordsApp from "@/components/concept-blank/records/ScanRecordsApp";
import { getSessionUser } from "@/lib/session";

export const metadata = { title: "개념 백지 · 채점 기록" };

/**
 * 채점 기록 — 교사 전용(«개념 백지» 메뉴). 목록 · 고르기 · 답안의 권한은 API 가 매번 다시 본다.
 * 에이와 카드의 고정 목적지이기도 하다(SSO entry `concept-blank-records`).
 */
export default async function ScanRecordsPage() {
  const session = await getSessionUser();
  if (!session) redirect("/login");
  if (!session.menus?.includes("conceptBlank")) notFound();
  return <ScanRecordsApp />;
}
