import { notFound } from "next/navigation";
import { connection } from "next/server";
import { StepwiseDemo } from "@/components/stepwise/StepwiseDemo";

/** 단계별 풀이 고르기 — 시안 (2026-11-25). 학생에게는 아직 열지 않는다. */
export default async function StepwiseDevPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await connection();
  if (
    process.env.NODE_ENV === "production" &&
    process.env.ENABLE_RENDER_QA !== "1"
  )
    notFound();
  const params = await searchParams;
  const seed = Number(typeof params.seed === "string" ? params.seed : NaN);
  return (
    <StepwiseDemo initialSeed={Number.isInteger(seed) ? seed : 20261125} />
  );
}
