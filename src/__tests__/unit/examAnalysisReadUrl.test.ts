/**
 * 기출분석 시험지 원본의 «읽기 주소» — [문제 추출로 열기]가 원본을 브라우저로 가져올 때(검토서 §6 A안).
 * 원본은 비공개 버킷(`exam-analysis-private`)에 있다. 서버를 거쳐 바이트를 흘리지 않고(파일 하나 20MB) 짧게 사는
 * 서명된 읽기 주소를 낸다 — 올리기 주소와 같은 검사(비공개 버킷 · 이 프로젝트 · 이 키)를 지난다.
 * 실제 Supabase 를 부르지 않는다 — fetch 를 갈아 끼운다.
 */
import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import {
  createExamFileStorage,
  EXAM_ANALYSIS_BUCKET,
  EXAM_READ_URL_SECONDS,
  newExamUploadKey,
} from "@/lib/exam-analysis/storage";

const URL_ = "https://abcdefghijklmnopqrst.supabase.co";
const KEY = "sb_secret_test";
const BRANCH = "11111111-1111-4111-8111-111111111111";
const storage = (fetchImpl: typeof fetch) =>
  createExamFileStorage({ url: URL_, serviceKey: KEY }, fetchImpl);
const bucket = (isPublic = false) =>
  new Response(JSON.stringify({ id: EXAM_ANALYSIS_BUCKET, public: isPublic }));
const signed = (signedURL: string) =>
  new Response(JSON.stringify({ signedURL }));

describe("원본 읽기 주소", () => {
  it("비공개 버킷을 확인하고 짧게 사는 서명 주소를 낸다 — 이 프로젝트 · 이 키의 것", async () => {
    const key = newExamUploadKey(BRANCH, "application/pdf");
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(bucket())
      .mockResolvedValueOnce(
        signed(`/object/sign/${EXAM_ANALYSIS_BUCKET}/${key}?token=r3ad`),
      );
    const url = await storage(fetchMock).createReadUrl(key);
    expect(url).toBe(
      `${URL_}/storage/v1/object/sign/${EXAM_ANALYSIS_BUCKET}/${key}?token=r3ad`,
    );
    const [signUrl, init] = fetchMock.mock.calls[1]!;
    expect(signUrl).toBe(
      `${URL_}/storage/v1/object/sign/${EXAM_ANALYSIS_BUCKET}/${key}`,
    );
    expect(init!.method).toBe("POST");
    expect(JSON.parse(String(init!.body))).toEqual({
      expiresIn: EXAM_READ_URL_SECONDS,
    });
    expect(new Headers(init!.headers).get("apikey")).toBe(KEY);
    // 몇 분이면 된다 — 화면이 받자마자 읽는다. 오래 사는 주소는 새면 그대로 열린다.
    expect(EXAM_READ_URL_SECONDS).toBeGreaterThanOrEqual(60);
    expect(EXAM_READ_URL_SECONDS).toBeLessThanOrEqual(600);
  });

  it("mathlab 꼴 옛 키(복사본)도 읽기 주소를 낸다", async () => {
    const key = "exam-analysis/1712000000000-abc123.png";
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(bucket())
      .mockResolvedValueOnce(
        signed(`/object/sign/${EXAM_ANALYSIS_BUCKET}/${key}?token=t`),
      );
    expect(await storage(fetchMock).createReadUrl(key)).toBe(
      `${URL_}/storage/v1/object/sign/${EXAM_ANALYSIS_BUCKET}/${key}?token=t`,
    );
  });

  it("🔴 버킷이 공개면 주소를 내지 않는다", async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(bucket(true));
    await expect(
      storage(fetchMock).createReadUrl(
        newExamUploadKey(BRANCH, "application/pdf"),
      ),
    ).rejects.toThrow();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it.each([
    ["다른 곳", "https://evil.example/object/sign/x?token=t"],
    [
      "다른 키",
      `/object/sign/${EXAM_ANALYSIS_BUCKET}/exam-analysis/other.pdf?token=t`,
    ],
    ["다른 버킷", "/object/sign/uploads/KEY?token=t"],
    ["토큰 없음", `/object/sign/${EXAM_ANALYSIS_BUCKET}/KEY`],
    ["올리기 주소", `/object/upload/sign/${EXAM_ANALYSIS_BUCKET}/KEY?token=t`],
  ])("🔴 %s를 가리키는 서명 주소는 받지 않는다", async (_, value) => {
    const key = newExamUploadKey(BRANCH, "application/pdf");
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(bucket())
      .mockResolvedValueOnce(signed(value.replace("KEY", key)));
    await expect(storage(fetchMock).createReadUrl(key)).rejects.toThrow();
  });

  it("🔴 키가 아닌 값으로는 아무 요청도 하지 않는다", async () => {
    const fetchMock = vi.fn<typeof fetch>();
    for (const bad of [
      "../secret.pdf",
      "exam-analysis/../x.pdf",
      "other/x.pdf",
    ])
      await expect(storage(fetchMock).createReadUrl(bad)).rejects.toThrow();
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
