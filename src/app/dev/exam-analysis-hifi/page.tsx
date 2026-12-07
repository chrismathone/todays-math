import { notFound } from "next/navigation";
import { connection } from "next/server";

import { devPageVisible } from "@/lib/devPageAccess";

import { ExamAnalysisHifi } from "./ExamAnalysisHifi";

/** 기출분석 시안(Wire B · Hi-fi H1) — 원장 전용 개발 화면. DB 를 읽지 않는다(예시 자료는 fixtures.ts). */
export default async function ExamAnalysisHifiPage() {
  await connection();
  if (!(await devPageVisible({ directorOnly: true }))) notFound();
  return <ExamAnalysisHifi />;
}
