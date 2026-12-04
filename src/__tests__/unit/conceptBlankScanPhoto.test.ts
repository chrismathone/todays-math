// @vitest-environment node
import { describe, expect, it } from "vitest";
import sharp from "sharp";
import QRCode from "qrcode";
import { inspectScanPhoto } from "@/lib/concept-blank/scan/photo.server";
import jsQR from "jsqr";
import { scanQrUrl } from "@/lib/concept-blank/scan/layout";

const id = "00000000-0000-4000-8000-000000000001";
const origin = "https://today.aywa.co.kr";
const expected = { printedSheetId: id, pageCount: 3, origin };
async function photo(
  part: "student" | "key" = "student",
  page = 2,
  issue = id,
  twice = false,
) {
  const qr = await QRCode.toBuffer(
    scanQrUrl(origin, { printedSheetId: issue, page, part }),
    { errorCorrectionLevel: "M", margin: 4, scale: 6 },
  );
  const buffer = await sharp({
    create: { width: 900, height: 1200, channels: 3, background: "white" },
  })
    .composite([
      { input: qr, left: 560, top: 50 },
      ...(twice ? [{ input: qr, left: 50, top: 600 }] : []),
    ])
    .png()
    .toBuffer();
  return `data:image/png;base64,${buffer.toString("base64")}`;
}
describe("actual uploaded photo inspection", () => {
  it("decodes the photo's own QR and preserves bytes for the later paid reading", async () => {
    const imageDataUrl = await photo();
    const result = await inspectScanPhoto(imageDataUrl, expected);
    expect(result.qr).toEqual({ printedSheetId: id, page: 2, part: "student" });
    expect(result.width).toBe(900);
    expect(result.height).toBe(1200);
    expect(result.mime).toBe("image/png");
    expect(result.bytes.toString("base64")).toBe(imageDataUrl.split(",")[1]);
    expect(result.hash).toMatch(/^[a-f0-9]{64}$/);
    expect(result.geometry.corners).toHaveLength(4);
  });
  it("reads the QR of a slightly blurred phone photo by trying again on a sharpened copy", async () => {
    // 2026-12-04 운영: 1쪽은 올라가고 2쪽은 세 번 «QR 을 읽지 못했습니다» — 지면은 같고 사진이 조금 흐렸다.
    const qr = await QRCode.toBuffer(
      scanQrUrl(origin, { printedSheetId: id, page: 2, part: "student" }),
      { errorCorrectionLevel: "M", margin: 4, scale: 4 },
    );
    const buffer = await sharp(
      await sharp({
        create: { width: 900, height: 1200, channels: 3, background: "white" },
      })
        .composite([{ input: qr, left: 560, top: 50 }])
        .png()
        .toBuffer(),
    )
      .blur(2.4)
      .png()
      .toBuffer();
    const { data, info } = await sharp(buffer)
      .ensureAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true });
    // 이 사진은 그대로는 안 읽힌다 — 아니면 이 시험은 아무것도 지키지 않는다.
    expect(
      jsQR(new Uint8ClampedArray(data), info.width, info.height, {
        inversionAttempts: "dontInvert",
      }),
    ).toBeNull();
    const result = await inspectScanPhoto(
      `data:image/png;base64,${buffer.toString("base64")}`,
      expected,
    );
    expect(result.qr).toEqual({ printedSheetId: id, page: 2, part: "student" });
    // 자리는 원래 사진의 좌표 그대로 — 모서리 맞춤이 이 좌표에서 시작한다.
    for (const corner of result.geometry.corners) {
      expect(corner.x).toBeGreaterThan(560);
      expect(corner.x).toBeLessThan(900);
      expect(corner.y).toBeGreaterThan(50);
      expect(corner.y).toBeLessThan(450);
    }
    // 저장 · AI 로 가는 바이트는 올린 그대로 — 선명하게 만든 사본은 QR 읽기에만 쓴다.
    expect(result.bytes.equals(buffer)).toBe(true);
  });
  it("rejects answer keys, another issue, out-of-range pages and multiple page QRs", async () => {
    for (const image of [
      await photo("key"),
      await photo("student", 2, "00000000-0000-4000-8000-000000000002"),
      await photo("student", 4),
    ])
      await expect(inspectScanPhoto(image, expected)).rejects.toThrow(
        /채점표|다른 발행|쪽 번호|QR이 여러/,
      );
    // Two codes can also defeat the initial decoder; either way the photo must be refused.
    await expect(
      inspectScanPhoto(await photo("student", 2, id, true), expected),
    ).rejects.toThrow(/QR/);
  });
  it("rejects missing QR, fake image content and MIME mismatch before any persistence or model call", async () => {
    const plain = await sharp({
      create: { width: 100, height: 100, channels: 3, background: "white" },
    })
      .png()
      .toBuffer();
    for (const image of [
      `data:image/png;base64,${plain.toString("base64")}`,
      "data:image/png;base64,SGVsbG8=",
      (await photo()).replace("image/png", "image/jpeg"),
    ])
      await expect(inspectScanPhoto(image, expected)).rejects.toThrow();
  });
});
