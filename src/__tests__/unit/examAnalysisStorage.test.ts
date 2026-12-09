/**
 * 기출분석 시험지 원본 저장소(`src/lib/exam-analysis/storage.ts`) — 비공개 버킷 `exam-analysis-private`.
 * 키는 mathlab 꼴 `exam-analysis/...`(복사 갈래가 같은 키로 옮긴다). 새로 올리는 파일은 `exam-analysis/{지점}/{uuid}.{확장자}`.
 * 실제 Supabase 를 부르지 않는다 — fetch 를 갈아 끼운다.
 */
import { createHash } from "node:crypto";
import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import {
  createExamFileStorage,
  EXAM_ANALYSIS_BUCKET,
  EXAM_FILE_MAX_BYTES,
  examFileKeyFromStored,
  examUploadKeyOf,
  isExamFileKey,
  newExamUploadKey,
  parseStoredFileKeys,
  sniffExamFileMime,
} from "@/lib/exam-analysis/storage";

const URL_ = "https://abcdefghijklmnopqrst.supabase.co";
const KEY = "sb_secret_test";
const BRANCH = "11111111-1111-4111-8111-111111111111";
const PDF = new TextEncoder().encode("%PDF-1.7\n1 0 obj\n");
const PNG = new Uint8Array([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3,
]);
const sha = (b: Uint8Array) => createHash("sha256").update(b).digest("hex");

function bucketOk() {
  return new Response(
    JSON.stringify({ id: EXAM_ANALYSIS_BUCKET, public: false }),
  );
}

describe("키", () => {
  it("버킷 상수는 하나 — exam-analysis-private", () => {
    expect(EXAM_ANALYSIS_BUCKET).toBe("exam-analysis-private");
  });

  it("새 키는 exam-analysis/{지점}/{uuid}.{확장자} — 형식은 바이트가 아니라 신고한 MIME 으로 정한다", () => {
    const key = newExamUploadKey(BRANCH, "application/pdf");
    expect(key).toMatch(
      /^exam-analysis\/11111111-1111-4111-8111-111111111111\/[0-9a-f-]{36}\.pdf$/,
    );
    expect(isExamFileKey(key)).toBe(true);
    expect(examUploadKeyOf(key)).toEqual({ branchId: BRANCH });
    expect(newExamUploadKey(BRANCH, "image/jpeg").endsWith(".jpg")).toBe(true);
  });

  it("지점 없는 최고관리자의 새 키는 exam-analysis/none/{uuid}.{확장자} — 지점 폴더(uuid)와 겹치지 않는다", () => {
    const key = newExamUploadKey(null, "application/pdf");
    expect(key).toMatch(/^exam-analysis\/none\/[0-9a-f-]{36}\.pdf$/);
    expect(isExamFileKey(key)).toBe(true);
    expect(examUploadKeyOf(key)).toEqual({ branchId: null });
    expect(parseStoredFileKeys(key)).toEqual([key]);
    // 다른 낱말 폴더는 새 업로드가 아니다
    expect(
      examUploadKeyOf(
        "exam-analysis/nobody/11111111-1111-4111-8111-111111111111.pdf",
      ),
    ).toBeNull();
  });

  it("mathlab 꼴 옛 키도 키다 — 경로 넘기 · 빈 칸은 아니다", () => {
    expect(isExamFileKey("exam-analysis/1733900000000-ab12cd.pdf")).toBe(true);
    expect(
      isExamFileKey(
        "exam-analysis/eywa/t1/0b6f2a3e-1111-4111-8111-111111111111.png",
      ),
    ).toBe(true);
    expect(isExamFileKey("exam-analysis/../secrets.pdf")).toBe(false);
    expect(isExamFileKey("other/x.pdf")).toBe(false);
    expect(isExamFileKey("exam-analysis/")).toBe(false);
    expect(isExamFileKey("exam-analysis/a b.pdf")).toBe(false);
  });

  it("옛 키는 어느 지점의 새 업로드도 아니다", () => {
    expect(
      examUploadKeyOf("exam-analysis/1733900000000-ab12cd.pdf"),
    ).toBeNull();
  });

  it("저장된 값이 mathlab 공개 주소여도 키만 꺼낸다(그 주소를 부르지 않는다)", () => {
    expect(
      examFileKeyFromStored(
        "https://zzzzzzzzzzzzzzzzzzzz.supabase.co/storage/v1/object/public/uploads/exam-analysis/1733900000000-ab12cd.pdf",
      ),
    ).toBe("exam-analysis/1733900000000-ab12cd.pdf");
    expect(examFileKeyFromStored("exam-analysis/x.pdf")).toBe(
      "exam-analysis/x.pdf",
    );
    expect(
      examFileKeyFromStored("https://evil.example/exam-analysis/x.pdf"),
    ).toBeNull();
    expect(examFileKeyFromStored("/etc/passwd")).toBeNull();
  });

  it("file_urls 칸은 쉼표로 잇는다 — 못 읽는 값이 있으면 null(조용히 빼지 않는다)", () => {
    expect(
      parseStoredFileKeys("exam-analysis/a.pdf, exam-analysis/b.png"),
    ).toEqual(["exam-analysis/a.pdf", "exam-analysis/b.png"]);
    expect(
      parseStoredFileKeys("exam-analysis/a.pdf,https://evil.example/x"),
    ).toBeNull();
    expect(parseStoredFileKeys("")).toEqual([]);
  });
});

describe("형식 판별", () => {
  it("바이트 앞머리로 PDF · PNG · JPEG · WEBP 만", () => {
    expect(sniffExamFileMime(PDF)).toBe("application/pdf");
    expect(sniffExamFileMime(PNG)).toBe("image/png");
    expect(sniffExamFileMime(new Uint8Array([0xff, 0xd8, 0xff, 0xe0]))).toBe(
      "image/jpeg",
    );
    expect(
      sniffExamFileMime(new TextEncoder().encode("RIFF\0\0\0\0WEBPVP8 ")),
    ).toBe("image/webp");
    expect(sniffExamFileMime(new TextEncoder().encode("<html>"))).toBeNull();
  });
});

describe("저장소", () => {
  const storage = (fetchImpl: typeof fetch) =>
    createExamFileStorage({ url: URL_, serviceKey: KEY }, fetchImpl);

  it("올리기 주소: 비공개 버킷을 확인하고, 돌아온 주소가 이 프로젝트 · 이 키의 것인지 본다", async () => {
    const key = newExamUploadKey(BRANCH, "application/pdf");
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(bucketOk())
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            url: `/object/upload/sign/${EXAM_ANALYSIS_BUCKET}/${key}?token=t0k`,
          }),
        ),
      );
    const url = await storage(fetchMock).createUploadUrl(key);
    expect(url).toBe(
      `${URL_}/storage/v1/object/upload/sign/${EXAM_ANALYSIS_BUCKET}/${key}?token=t0k`,
    );
    const [signUrl, init] = fetchMock.mock.calls[1]!;
    expect(signUrl).toBe(
      `${URL_}/storage/v1/object/upload/sign/${EXAM_ANALYSIS_BUCKET}/${key}`,
    );
    expect(init!.method).toBe("POST");
    expect(new Headers(init!.headers).get("apikey")).toBe(KEY);
  });

  it("🔴 버킷이 공개면 아무것도 하지 않는다", async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValue(
        new Response(
          JSON.stringify({ id: EXAM_ANALYSIS_BUCKET, public: true }),
        ),
      );
    await expect(
      storage(fetchMock).createUploadUrl(
        newExamUploadKey(BRANCH, "application/pdf"),
      ),
    ).rejects.toThrow();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("🔴 다른 곳을 가리키는 서명 주소는 받지 않는다", async () => {
    const key = newExamUploadKey(BRANCH, "application/pdf");
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(bucketOk())
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({ url: "https://evil.example/upload?token=x" }),
        ),
      );
    await expect(storage(fetchMock).createUploadUrl(key)).rejects.toThrow();
  });

  it("읽기: 바이트 · 형식(앞머리) · sha256 을 돌려준다", async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(bucketOk())
      .mockResolvedValueOnce(
        new Response(PDF, {
          headers: { "content-type": "application/octet-stream" },
        }),
      );
    const file = await storage(fetchMock).read(
      "exam-analysis/1733900000000-ab12cd.pdf",
    );
    expect(file.mime).toBe("application/pdf");
    expect(file.sha256).toBe(sha(PDF));
    expect(Buffer.from(file.bytes).equals(Buffer.from(PDF))).toBe(true);
    expect(fetchMock.mock.calls[1]![0]).toBe(
      `${URL_}/storage/v1/object/authenticated/${EXAM_ANALYSIS_BUCKET}/exam-analysis/1733900000000-ab12cd.pdf`,
    );
  });

  it("🔴 상한을 넘거나 형식을 모르는 파일은 읽지 않는다", async () => {
    const big = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(bucketOk())
      .mockResolvedValueOnce(
        new Response(PDF, {
          headers: { "content-length": String(EXAM_FILE_MAX_BYTES + 1) },
        }),
      );
    await expect(storage(big).read("exam-analysis/a.pdf")).rejects.toThrow();
    const html = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(bucketOk())
      .mockResolvedValueOnce(new Response("<html></html>"));
    await expect(storage(html).read("exam-analysis/a.pdf")).rejects.toThrow();
  });

  it("지우기: 키들을 한 번에", async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValue(new Response("[]"));
    await storage(fetchMock).remove([
      "exam-analysis/a.pdf",
      "exam-analysis/b.png",
    ]);
    const [url, init] = fetchMock.mock.calls[0]!;
    expect(url).toBe(`${URL_}/storage/v1/object/${EXAM_ANALYSIS_BUCKET}`);
    expect(init!.method).toBe("DELETE");
    expect(JSON.parse(String(init!.body))).toEqual({
      prefixes: ["exam-analysis/a.pdf", "exam-analysis/b.png"],
    });
  });

  it("🔴 키가 아닌 값으로는 아무 요청도 하지 않는다", async () => {
    const fetchMock = vi.fn<typeof fetch>();
    await expect(storage(fetchMock).read("../x")).rejects.toThrow();
    await expect(storage(fetchMock).remove(["other/x.pdf"])).rejects.toThrow();
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
