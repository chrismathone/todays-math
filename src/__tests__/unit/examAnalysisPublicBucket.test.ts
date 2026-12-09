// @vitest-environment node
/**
 * 섹션 PNG 공개 버킷 — 가짜 fetch 로만(저장소에 닿지 않는다).
 * - 올리기 전에 버킷이 정말 공개인지 본다(돌려주는 것이 공개 주소다).
 * - 열쇠는 `naver-sections/{cuid}/{섹션}.png` 하나 — 꼴이 틀린 id · 섹션은 보내지도 않는다.
 * - 오류에 상류 본문을 싣지 않는다.
 */
import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import {
  PublicBucketError,
  createSectionImageBucket,
} from "@/lib/exam-analysis/public-bucket.server";

const CUID = "ckq0p1x2y3z4a5b6c7d8e9f0g";
const CONFIG = { url: "https://proj.supabase.co", serviceKey: "sb_secret_abc" };
const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 1, 2, 3]);

function fakeFetch(
  bucket: unknown,
  upload: Response = new Response("{}", { status: 200 }),
) {
  return vi.fn(async (url: string | URL | Request, _init?: RequestInit) => {
    void _init;
    const u = String(url);
    if (u.endsWith("/bucket/exam-analysis-public"))
      return new Response(JSON.stringify(bucket), { status: 200 });
    return upload;
  });
}

describe("createSectionImageBucket", () => {
  it("공개 버킷이면 PNG 를 덮어쓰기로 올리고 공개 주소를 돌려준다", async () => {
    const fetchImpl = fakeFetch({ id: "exam-analysis-public", public: true });
    const url = await createSectionImageBucket(
      CONFIG,
      fetchImpl as unknown as typeof fetch,
    ).upload(CUID, "intro", PNG);
    expect(url).toBe(
      `https://proj.supabase.co/storage/v1/object/public/exam-analysis-public/naver-sections/${CUID}/intro.png?t=7`,
    );
    const [target, init] = fetchImpl.mock.calls[1]!;
    expect(String(target)).toBe(
      `https://proj.supabase.co/storage/v1/object/exam-analysis-public/naver-sections/${CUID}/intro.png`,
    );
    const headers = new Headers(init!.headers);
    expect(init!.method).toBe("POST");
    expect(headers.get("content-type")).toBe("image/png");
    expect(headers.get("x-upsert")).toBe("true");
    expect(headers.get("apikey")).toBe("sb_secret_abc");
    expect(headers.get("authorization")).toBeNull();
    expect(init!.redirect).toBe("error");
  });

  it("service_role JWT 는 Authorization 도 싣는다", async () => {
    const fetchImpl = fakeFetch({ id: "exam-analysis-public", public: true });
    await createSectionImageBucket(
      { ...CONFIG, serviceKey: "eyJ.jwt.sig" },
      fetchImpl as unknown as typeof fetch,
    ).upload(CUID, "intro", PNG);
    expect(
      new Headers(fetchImpl.mock.calls[1]![1]!.headers).get("authorization"),
    ).toBe("Bearer eyJ.jwt.sig");
  });

  it.each([
    ["비공개 버킷", { id: "exam-analysis-public", public: false }],
    ["다른 버킷", { id: "uploads", public: true }],
    ["버킷 없음", null],
  ])("%s — 올리지 않는다", async (_n, bucket) => {
    const fetchImpl = fakeFetch(bucket);
    await expect(
      createSectionImageBucket(
        CONFIG,
        fetchImpl as unknown as typeof fetch,
      ).upload(CUID, "intro", PNG),
    ).rejects.toMatchObject({ code: "bucket-not-public" });
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });

  it.each([
    ["cuid 가 아닌 id", "p1", "intro"],
    ["경로를 넘는 섹션", CUID, "../intro"],
    ["빈 섹션", CUID, ""],
  ])("%s — 보내지도 않는다", async (_n, id, section) => {
    const fetchImpl = fakeFetch({ id: "exam-analysis-public", public: true });
    await expect(
      createSectionImageBucket(
        CONFIG,
        fetchImpl as unknown as typeof fetch,
      ).upload(id, section, PNG),
    ).rejects.toMatchObject({ code: "key" });
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it("상류 실패는 상태 번호만 — 본문은 싣지 않는다 · 네트워크 실패도 한 줄", async () => {
    const fetchImpl = fakeFetch(
      { id: "exam-analysis-public", public: true },
      new Response("secret upstream body", { status: 413 }),
    );
    const err = await createSectionImageBucket(
      CONFIG,
      fetchImpl as unknown as typeof fetch,
    )
      .upload(CUID, "intro", PNG)
      .catch((e: unknown) => e);
    expect(err).toBeInstanceOf(PublicBucketError);
    expect((err as Error).message).toBe("http-413");
    const down = vi.fn(async () => {
      throw new Error("ECONNRESET secret");
    });
    await expect(
      createSectionImageBucket(CONFIG, down as unknown as typeof fetch).upload(
        CUID,
        "intro",
        PNG,
      ),
    ).rejects.toMatchObject({ code: "network", message: "network" });
  });
});
