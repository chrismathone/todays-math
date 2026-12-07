import { afterEach, expect, it, vi } from "vitest";
import { SCAN_REVIEW_BASIS_HEADER } from "@/contracts/conceptBlankScanApi.contract";
import { scanSource } from "@/components/concept-blank/scan/api";
import { scanRecordsSource } from "@/components/concept-blank/records/recordsSource";

/**
 * 새 화면은 «?» 이유 저장의 새 칸을 머리글로 묻는다 — 서버는 묻지 않는 화면(그 전 판 · 엄격한 계약)에 그 전 꼴을 낸다.
 * 머리글이 빠지면 새 화면이 표지 · 판정 응답 없음 · 교사 확인 문항을 조용히 잃는다(Codex 검토 2026-12-07).
 */
afterEach(() => vi.unstubAllGlobals());

it("asks for the review basis on the answer view and on the summary detail", async () => {
  const fetch = vi.fn(
    async () => new Response(JSON.stringify({ data: {} }), { status: 200 }),
  );
  vi.stubGlobal("fetch", fetch);
  const id = "00000000-0000-4000-8000-000000000001";
  // 응답 꼴은 이 시험의 관심이 아니다 — 계약에 안 맞아 «새로고침» 오류가 나도 요청 머리글은 이미 나갔다
  await scanSource.get(id).catch(() => undefined);
  await scanRecordsSource.summary(id, {}).catch(() => undefined);
  expect(fetch).toHaveBeenCalledTimes(2);
  for (const [path, init] of fetch.mock.calls as unknown as [
    string,
    RequestInit,
  ][]) {
    expect(path).toContain(id);
    expect(new Headers(init.headers).get(SCAN_REVIEW_BASIS_HEADER), path).toBe(
      "1",
    );
  }
  // 몸이 있는 요청은 여전히 JSON 이라고 알린다
  await scanSource
    .answer(id, { readId: id, revision: 1, text: "글" } as never)
    .catch(() => undefined);
  const [, init] = fetch.mock.calls.at(-1) as unknown as [string, RequestInit];
  const headers = new Headers(init.headers);
  expect(headers.get("Content-Type")).toBe("application/json");
  expect(headers.get(SCAN_REVIEW_BASIS_HEADER)).toBe("1");
  expect(typeof init.body).toBe("string");
});
