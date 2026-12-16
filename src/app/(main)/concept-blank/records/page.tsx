import { notFound, redirect } from "next/navigation";
import PrintRecordsApp from "@/components/concept-blank/records/PrintRecordsApp";
import ScanRecordsApp from "@/components/concept-blank/records/ScanRecordsApp";
import { getSessionUser } from "@/lib/session";
import { assignedPrintEnabled } from "@/lib/concept-blank/scan/printGate";
import { scanDatabase } from "@/lib/concept-blank/scan/database.server";
import { hasPrintedAssignments } from "@/lib/concept-blank/scan/printRecords";
import { z } from "zod";

export const metadata = {
  referrer: "no-referrer",
  title: "개념 백지 · 채점 기록",
};

/**
 * 채점 기록 — 교사 전용(«개념 백지» 메뉴). 목록 · 고르기 · 답안의 권한은 API 가 매번 다시 본다.
 * 에이와 카드의 고정 목적지이기도 하다(SSO entry `concept-blank-records`).
 */
export default async function ScanRecordsPage({
  searchParams,
}: { searchParams?: Promise<{ batch?: string | string[] }> } = {}) {
  const session = await getSessionUser();
  if (!session) redirect("/login");
  if (!session.menus?.includes("conceptBlank")) notFound();
  const query = await searchParams;
  if (query?.batch !== undefined) {
    const batch = z
      .union([z.literal("recent"), z.uuidv4()])
      .safeParse(query.batch);
    if (!batch.success) notFound();
    return <PrintRecordsApp batch={batch.data} key={batch.data} />;
  }
  const printHistory =
    assignedPrintEnabled(session.id) ||
    (await hasPrintedAssignments(scanDatabase, session.id));
  return <ScanRecordsApp printHistory={printHistory} />;
}
