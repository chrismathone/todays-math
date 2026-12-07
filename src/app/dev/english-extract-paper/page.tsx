import { notFound } from "next/navigation";
import { connection } from "next/server";

import { devPageVisible } from "@/lib/devPageAccess";

import { EnglishExtractPaperPreview } from "./EnglishExtractPaperPreview";

/**
 * 영어 «문제 추출» ④ 지면 견본(print-check `english-extract-paper`) — 실물 출력 검수 자리(절대 규칙 6).
 * 화면은 ④ 그대로다(`EnglishExtractOutput` — 수학 ④ 의 `WorksheetEditor` · 인쇄 · PDF · HWPX). 문항은 지어낸 짧은 영어 글
 * (`sample.ts`)이다 — 영진고 원문(학생 손글씨가 든 스캔)을 싣지 않는다. DB 를 읽지 않는다. 운영에서는 로그인한 원장에게만 연다.
 */
export default async function EnglishExtractPaperPage() {
  await connection();
  if (!(await devPageVisible({ directorOnly: true }))) notFound();
  return <EnglishExtractPaperPreview />;
}
