/**
 * `/dev/english-home` — 학생 «오늘 영어» 홈 미리보기(원장님 2026-12-24 «dev에서 봐볼 수 있도록»). 받은 듣기 · 지문 과제를 지어낸
 * 자료로 한 화면에서 본다. 개발 서버에만 선다(`page.dev.tsx`).
 *
 * 주소 꼬리: `?scene=normal|many|busy|clear` — 보통 날 · 하루 여러 개 · 밀린 날 · 다 마친 날 · `?both=1` — 수학도 하는 학생의 메뉴.
 */
import { notFound } from "next/navigation";
import { connection } from "next/server";

import { EnglishHomeDevClient } from "./DevClient";
import type { HomeDevScene } from "./fixture";

const SCENES: readonly HomeDevScene[] = ["normal", "many", "busy", "clear"];

export default async function EnglishHomeDevPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await connection();
  if (process.env.NODE_ENV === "production") notFound();
  const params = await searchParams;
  return (
    <EnglishHomeDevClient
      scene={SCENES.find((scene) => scene === params.scene) ?? "normal"}
      both={params.both === "1"}
    />
  );
}
