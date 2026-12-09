import { notFound } from "next/navigation";
import { connection } from "next/server";
import { devPageVisible } from "@/lib/devPageAccess";
import { UnitsPlanDev, type UnitsPlanParams } from "./UnitsPlanDev";

/** 성적표 v2 — 소단원이 많을 때 1쪽 시안(원장님이 고르시기 전 · 운영 지면 코드는 안 바꿈). */
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  await connection();
  if (!(await devPageVisible({ directorOnly: true }))) notFound();
  const q = await searchParams;
  const num = (v: string | undefined, d: number, lo: number, hi: number) =>
    Math.min(hi, Math.max(lo, Number.isFinite(Number(v)) && v ? Number(v) : d));
  const params: UnitsPlanParams = {
    plan: (["now", "ga", "na", "da"] as const).find((p) => p === q.plan) ?? "now",
    units: num(q.n, 12, 1, 40),
    nameLength: num(q.len, 41, 4, 60),
    items: num(q.items, 25, 5, 60),
    retest: q.retest !== "0",
  };
  return <UnitsPlanDev {...params} />;
}
