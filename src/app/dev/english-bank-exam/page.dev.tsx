/**
 * `/dev/english-bank-exam` — 오늘 영어 «시험지 만들기»(지문 문항 은행)의 미리보기. 지문 열한 편의 메모리 은행(`bankSheetApi.ts`)으로
 * 담기 → 검토 → 출력을 눌러 본다. 개발 서버에만 선다(`page.dev.tsx`).
 *
 * 주소 꼬리: `?bank=network` — 메모리 은행을 끼우지 않고 실제 API 로 간다(실제 문항으로 지면을 잴 때).
 */
import { notFound } from "next/navigation";
import { connection } from "next/server";

import { BankExamDevClient } from "./DevClient";

export default async function BankExamDevPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await connection();
  if (process.env.NODE_ENV === "production") notFound();
  const { bank } = await searchParams;
  return <BankExamDevClient network={bank === "network"} />;
}
