import { notFound } from "next/navigation";

import { DailySetsWire, type Variant } from "./DailySetsWire";

/**
 * **일일테스트 메뉴 — Wire 5안** (D-07 · 절대 규칙 1, 원장님 2026-12-26).
 *
 * 진도(차시)마다 미리 만든 일일테스트 시험지(회차 넷 × 5문항, 1~5번 = 난이도 1~5단계)를 찾아 보고 인쇄로 가는 새 옆 메뉴.
 * 다섯 안은 구조가 다르다 — 차시 나무 · 학년 표 · 반 중심 · 고르기 창 + 지면 띠 · 진도 사다리.
 * DB 를 읽지 않는다 — 지어낸 자료(`fixture.ts`)다. ⚠️ 아무것도 저장 · 호출 · 인쇄하지 않는다.
 */
export default async function DailySetsWirePage({
  searchParams,
}: {
  searchParams: Promise<{ wire?: string | string[] }>;
}) {
  if (process.env.NODE_ENV === "production") notFound();
  const { wire } = await searchParams;
  // 클라이언트 모듈의 값(VARIANTS)은 서버에서 펼칠 수 없다 — 열쇠는 여기 적는다.
  const keys: readonly Variant[] = ["a", "b", "c", "d", "e"];
  return <DailySetsWire variant={keys.find((k) => k === wire) ?? "a"} />;
}
