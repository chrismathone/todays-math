/**
 * 교재 목록의 상태 열(2026-12-09 교재 제작 탭 H1) — 초안 · 조판 중 · 발행.
 * 조판 중은 교재 행과 따로 읽는다(GET /books/publishing — 옛 탭의 strictObject 가 낯선 칸을 거절한다, codex 재검토 2).
 * 기존 두 판본 칸과 그 목록으로 상태를 가르고, 발행만 있는 교재는 발행본으로 연다.
 */
import { describe, expect, it } from "vitest";

import { textbookBookListSchema } from "@/contracts/textbook.contract";
import { TextbookRequestError, createTextbookApi } from "@/lib/textbook/client";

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

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}
function apiWith(
  rows: unknown[],
  publishing: string[] | "fail" = [],
  seen: string[] = [],
) {
  return createTextbookApi((async (input: RequestInfo | URL) => {
    const url = String(input);
    seen.push(url);
    if (url.endsWith("/books/publishing"))
      return publishing === "fail"
        ? json({ error: { message: "잠시 뒤에" } }, 500)
        : json({ data: { bookIds: publishing } });
    return json({ data: rows });
  }) as typeof fetch);
}

describe("목록 응답 계약", () => {
  it("교재 행에는 조판 중 칸이 없다 — 있으면 거절한다(옛 계약 그대로)", () => {
    expect(
      textbookBookListSchema.safeParse({
        data: [row({ draftEditionId: DRAFT })],
      }).success,
    ).toBe(true);
    expect(
      textbookBookListSchema.safeParse({
        data: [row({ draftEditionId: DRAFT, publishing: true })],
      }).success,
    ).toBe(false);
  });
});

describe("목록 상태", () => {
  it("초안 · 조판 중 · 발행을 가른다", async () => {
    const books = await apiWith(
      [
        row({
          id: "55555555-5555-4555-8555-555555555551",
          draftEditionId: DRAFT,
        }),
        row({
          id: "55555555-5555-4555-8555-555555555552",
          draftEditionId: DRAFT,
        }),
        row({
          id: "55555555-5555-4555-8555-555555555553",
          latestPublishedEditionId: PUBLISHED,
        }),
        row({
          id: "55555555-5555-4555-8555-555555555554",
          draftEditionId: DRAFT,
          latestPublishedEditionId: PUBLISHED,
        }),
      ],
      // 초안 없는 교재의 id 가 와도 «조판 중»이 아니다
      [
        "55555555-5555-4555-8555-555555555552",
        "55555555-5555-4555-8555-555555555553",
      ],
    ).listBooks();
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

describe("조판 중 읽기", () => {
  it("목록과 따로 읽는다 — 실패해도 목록은 보이고 조판 중 표시만 없다", async () => {
    const seen: string[] = [];
    const books = await apiWith(
      [row({ draftEditionId: DRAFT })],
      "fail",
      seen,
    ).listBooks();
    expect(books.map((book) => book.status)).toEqual(["draft"]);
    expect(seen.some((url) => url.endsWith("/books/publishing"))).toBe(true);
  });
});

describe("예약 — 본 열린 요청 (codex 셋째 재검토 1)", () => {
  it("본 열린 요청을 싣고, 409 의 다른 요청 번호를 오류에 담는다", async () => {
    const OPEN = "66666666-6666-4666-8666-666666666666";
    const bodies: unknown[] = [];
    const api = createTextbookApi((async (
      _input: RequestInfo | URL,
      init?: RequestInit,
    ) => {
      bodies.push(JSON.parse(String(init?.body)));
      return json(
        {
          error: {
            code: "CONFLICT",
            message: "다른 화면에서 이 교재의 PDF를 만들고 있습니다.",
            details: { openRequestId: OPEN },
          },
        },
        409,
      );
    }) as typeof fetch);
    const error = await api
      .reserve(DRAFT, "77777777-7777-4777-8777-777777777777", 4, null)
      .catch((reason: unknown) => reason);
    expect(bodies[0]).toMatchObject({
      seenOpenRequestId: null,
      expectedRevision: 4,
    });
    expect(error).toBeInstanceOf(TextbookRequestError);
    expect((error as TextbookRequestError).openRequestId).toBe(OPEN);
  });
});
