/**
 * `/dev/english-reading-result-sheet` — 지문 과제 «반별 결과 A4» · «주간 오답 A4» 창과 지면 미리보기. 지어낸 과제(`fixture.ts`)와
 * 지어낸 학생의 한 주(`weeklyFixture.ts`)로 연다. 개발 서버에만 선다(`page.dev.tsx`). 교사 화면 전체는 `/dev/english-reading-teacher`.
 *
 * 주소 꼬리: `?scene=nogoal` — 처음 열 장면(mixed · nogoal · high · big · weekly · weekly-solved · weekly-long).
 */
import { notFound } from "next/navigation";
import { connection } from "next/server";

import { ResultSheetDevClient } from "./DevClient";
import { RESULT_SHEET_SCENES } from "./fixture";
import { WEEKLY_SHEET_SCENES } from "./weeklyFixture";

export default async function ReadingResultSheetDevPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await connection();
  if (process.env.NODE_ENV === "production") notFound();
  const { scene } = await searchParams;
  return (
    <ResultSheetDevClient
      initialScene={
        [...RESULT_SHEET_SCENES, ...WEEKLY_SHEET_SCENES].find(
          ([key]) => key === scene,
        )?.[0] ?? "mixed"
      }
      today="2026-12-23"
    />
  );
}
