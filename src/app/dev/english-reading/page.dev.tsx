/**
 * `/dev/english-reading` — 학생 «지문 과제» 화면 미리보기. 지어낸 과제 일곱(둘은 은행 지문)을 서버 없는 원천(`createLocalReadingSource` —
 * 운영 서비스와 같은 순수 함수)에 붙여 받은 과제 목록 · 풀이 · 결과 · 해설을 직접 해 본다. 개발 서버에만 선다(`page.dev.tsx`).
 * «주간 오답»은 따로 지어낸 네 주의 기록이다(`weeklyFixture.ts`) — 위의 과제를 푼 것이 거기 들어가지는 않는다.
 * 새로 고치면 처음으로 돌아간다(메모리).
 *
 * 주소 꼬리: `?task={과제 번호}` — 그 과제를 바로 연다 · `?task=weekly` — 주간 오답 · `?date=2026-12-23` — 오늘로 볼 날.
 */
import { notFound } from "next/navigation";
import { connection } from "next/server";

import { ReadingDevClient } from "./DevClient";

export default async function ReadingDevPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await connection();
  if (process.env.NODE_ENV === "production") notFound();
  const params = await searchParams;
  const date =
    typeof params.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(params.date)
      ? params.date
      : "2026-12-23";
  return (
    <ReadingDevClient
      today={date}
      taskId={typeof params.task === "string" ? params.task : null}
    />
  );
}
