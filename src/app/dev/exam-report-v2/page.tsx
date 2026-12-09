import { notFound } from "next/navigation";
import { connection } from "next/server";
import { devPageVisible } from "@/lib/devPageAccess";
import { ExamReportV2Dev } from "./ExamReportV2Dev";

export default async function ExamReportV2Page() {
  await connection();
  if (!(await devPageVisible({ directorOnly: true }))) notFound();
  return <ExamReportV2Dev />;
}
