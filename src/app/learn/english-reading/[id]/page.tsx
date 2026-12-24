import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { z } from "zod";

import { ReadingTaskLive } from "@/components/learn/english-reading/ReadingLive";

export const metadata: Metadata = { title: "지문 과제 · 오늘 영어" };

/** 학생 «지문 과제» — 한 과제의 풀이 · 결과 · 해설 */
export default async function ReadingTaskPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const id = z.uuid().safeParse((await params).id);
  if (!id.success) notFound();
  return <ReadingTaskLive taskId={id.data} />;
}
