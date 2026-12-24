/**
 * `/dev/listening-home` — 학생 «영어듣기» 홈 미리보기(원장님 2026-12-23 «홈화면을 만들것» · «dev서버에서»).
 * 오늘 과제 · 밀린 과제 · 앞으로의 과제 · 과제 달력을 지어낸 자료로 본다. 개발 서버에만 선다(`page.dev.tsx`).
 *
 * «내 학습»(영어 듣기와 지문 풀이의 기록)도 `?scene=me` 로 본다.
 *
 * 주소 꼬리: `?scene=busy|quiet|clear|me` — 장면 · `?date=2026-12-23` — 오늘로 볼 날.
 */
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { ListeningHomeDevClient } from "./DevClient";
import type { HomeScene } from "./fixture";

const SCENES: readonly HomeScene[] = ["busy", "quiet", "clear", "me"];

export default async function ListeningHomeDevPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await connection();
  if (process.env.NODE_ENV === "production") notFound();
  const params = await searchParams;
  const scene = SCENES.includes(params.scene as HomeScene)
    ? (params.scene as HomeScene)
    : "busy";
  const date =
    typeof params.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(params.date)
      ? params.date
      : "2026-12-23";
  return <ListeningHomeDevClient today={date} scene={scene} />;
}
