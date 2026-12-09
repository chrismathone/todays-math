/**
 * 교재 목록의 상태 열(2026-12-09 교재 제작 탭 H1) — 초안 · 조판 중 · 발행.
 * 목록 응답의 선택 칸 `publishing` 과 기존 두 판본 칸에서 상태를 가르고, 발행만 있는 교재는 발행본으로 연다.
 */
import { describe, expect, it } from "vitest";

import { textbookBookListSchema } from "@/contracts/textbook.contract";
import { createTextbookApi } from "@/lib/textbook/client";

const OWNER = "11111111-1111-4111-8111-111111111111";
const row = (overrides: Record<string, unknown>) => ({
  id: "22222222-2222-4222-8222-222222222222",
  ownerId: OWNER,
  ownerName: "김하늘",
  isOwner: true,
  title: "중2 1학기 일차함수",
  visibility: "private",
  sharedBranchId: null,
  archivedAt: null,
  createdAt: "2026-12-09T03:00:00.000Z",
  updatedAt: "2026-12-09T03:00:00.000Z",
  draftEditionId: null,
  latestPublishedEditionId: null,
  overview: null,
  ...overrides,
});
const DRAFT = "33333333-3333-4333-8333-333333333333";
const PUBLISHED = "44444444-4444-4444-8444-444444444444";

function apiWith(rows: unknown[]) {
  return createTextbookApi(
    (async () =>
      new Response(JSON.stringify({ data: rows }), {
        status: 200,
        headers: { "content-type": "application/json" },
      })) as typeof fetch,
  );
}

describe("목록 응답 계약", () => {
  it("선택 칸 publishing 을 받는다 — 없는 옛 응답도 그대로 읽는다", () => {
    expect(
      textbookBookListSchema.safeParse({
        data: [row({ draftEditionId: DRAFT, publishing: true })],
      }).success,
    ).toBe(true);
    expect(
      textbookBookListSchema.safeParse({
        data: [row({ draftEditionId: DRAFT })],
      }).success,
    ).toBe(true);
  });
});

describe("목록 상태", () => {
  it("초안 · 조판 중 · 발행을 가른다", async () => {
    const books = await apiWith([
      row({
        id: "55555555-5555-4555-8555-555555555551",
        draftEditionId: DRAFT,
      }),
      row({
        id: "55555555-5555-4555-8555-555555555552",
        draftEditionId: DRAFT,
        publishing: true,
      }),
      row({
        id: "55555555-5555-4555-8555-555555555553",
        latestPublishedEditionId: PUBLISHED,
        publishing: false,
      }),
      row({
        id: "55555555-5555-4555-8555-555555555554",
        draftEditionId: DRAFT,
        latestPublishedEditionId: PUBLISHED,
      }),
    ]).listBooks();
    expect(books.map((book) => book.status)).toEqual([
      "draft",
      "publishing",
      "published",
      "draft",
    ]);
  });

  it("발행만 있는 교재는 발행본으로 연다 — 초안이 있으면 초안이 먼저다", async () => {
    const [publishedOnly, both] = await apiWith([
      row({ latestPublishedEditionId: PUBLISHED }),
      row({
        id: "55555555-5555-4555-8555-555555555559",
        draftEditionId: DRAFT,
        latestPublishedEditionId: PUBLISHED,
      }),
    ]).listBooks();
    expect(publishedOnly!.activeEditionId).toBe(PUBLISHED);
    expect(both!.activeEditionId).toBe(DRAFT);
  });
});
