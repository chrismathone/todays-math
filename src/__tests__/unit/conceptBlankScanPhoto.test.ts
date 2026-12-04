// @vitest-environment node
import { describe, expect, it } from "vitest";
import { randomBytes } from "node:crypto";
import sharp from "sharp";
import QRCode from "qrcode";
import {
  inspectScanPhoto,
  readScanQr,
} from "@/lib/concept-blank/scan/photo.server";
import jsQR from "jsqr";
import { scanQrUrl } from "@/lib/concept-blank/scan/layout";
import {
  createErrorLogNotes,
  runWithErrorLogNotes,
} from "@/lib/errorLog/scope";
import {
  ERROR_LOG_IMAGE_MAX_BYTES,
  SCAN_REFUSED_PHOTO_ACTION,
} from "@/contracts/errorLogValues";
import { bentPage, bentPhoto } from "../helpers/conceptBlankScanBentPhoto";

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
  it("reads a large phone photo's QR on a smaller copy and maps the corners back onto the photo", async () => {
    // 폰 사진은 긴 변 3,000 ~ 4,000px — 흐린 QR 은 줄인 사본에서 읽히는 일이 많고, 줄이는 것은 싸다.
    const qr = await QRCode.toBuffer(
      scanQrUrl(origin, { printedSheetId: id, page: 2, part: "student" }),
      { errorCorrectionLevel: "M", margin: 4, scale: 6 },
    );
    const buffer = await sharp(
      await sharp({
        create: { width: 3000, height: 4000, channels: 3, background: "white" },
      })
        .composite([{ input: qr, left: 2200, top: 200 }])
        .png()
        .toBuffer(),
    )
      .blur(3)
      .jpeg({ quality: 90 })
      .toBuffer();
    const { data, info } = await sharp(buffer)
      .ensureAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true });
    expect(
      jsQR(new Uint8ClampedArray(data), info.width, info.height, {
        inversionAttempts: "dontInvert",
      }),
    ).toBeNull();
    const result = await inspectScanPhoto(
      `data:image/jpeg;base64,${buffer.toString("base64")}`,
      expected,
    );
    expect(result.qr.page).toBe(2);
    expect(result.width).toBe(3000);
    // QR 의 첫 칸은 (2200 + 여백 24, 200 + 24) — 줄인 사본의 좌표가 아니라 원래 사진의 좌표여야 한다.
    const [topLeft] = result.geometry.corners;
    expect(Math.abs(topLeft.x - 2224)).toBeLessThan(8);
    expect(Math.abs(topLeft.y - 224)).toBeLessThan(8);
  });
  it("stops trying copies once the retry time is spent", async () => {
    // 2026-12-04 운영: 다시 읽기가 큰 사진을 통째로 세 번 다뤄 거절 한 번에 38초가 걸렸다.
    const qr = await QRCode.toBuffer(
      scanQrUrl(origin, { printedSheetId: id, page: 2, part: "student" }),
      { errorCorrectionLevel: "M", margin: 4, scale: 4 },
    );
    const { data, info } = await sharp(
      await sharp({
        create: { width: 900, height: 1200, channels: 3, background: "white" },
      })
        .composite([{ input: qr, left: 560, top: 50 }])
        .png()
        .toBuffer(),
    )
      .blur(2.4)
      .ensureAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true });
    const image = {
      data: new Uint8ClampedArray(data),
      width: info.width,
      height: info.height,
    };
    expect(await readScanQr(image)).not.toBeNull();
    expect(await readScanQr(image, 0)).toBeNull();
  });
  it("accepts a curled sheet's photo whose QR no reader decodes, by its four marks and the printed QR's cells", async () => {
    // 2026-12-04 운영 2쪽: 네 표식이 다 보이는데 «QR을 읽지 못했습니다» — 말린 귀에서 QR 칸이 밀렸다.
    const { image } = bentPhoto({ sheet: id, page: 2, curl: 1 });
    const png = await sharp(Buffer.from(image.data), {
      raw: { width: image.width, height: image.height, channels: 4 },
    })
      .removeAlpha()
      .png()
      .toBuffer();
    const imageDataUrl = `data:image/png;base64,${png.toString("base64")}`;
    const layout = {
      version: 1 as const,
      pages: [bentPage(1), bentPage(2), bentPage(3)],
    };
    // 발행 지면의 자리를 모르면(옛 호출) 지금처럼 거절한다 — 그래야 아래 통과가 맞대기의 몫이다.
    await expect(inspectScanPhoto(imageDataUrl, expected)).rejects.toThrow(
      /QR을 읽지 못했습니다/,
    );
    const notes = createErrorLogNotes();
    const result = await runWithErrorLogNotes(notes, () =>
      inspectScanPhoto(imageDataUrl, { ...expected, layout }),
    );
    expect(result.qr).toEqual({ printedSheetId: id, page: 2, part: "student" });
    expect(result.geometry.version).toBe(6);
    expect(result.bytes.equals(png)).toBe(true);
    // 판독기로 읽은 것이 아니라는 기록 — 운영에서 얼마나 자주 이 길로 오는지 센다.
    expect(notes.context.qrMatchedByMarkers).toMatchObject({ page: 2 });
    // 다른 지면의 휜 사진은 이 길로도 들어오지 못한다.
    const stranger = bentPhoto({
      sheet: "00000000-0000-4000-8000-000000000002",
      page: 2,
      curl: 1,
    }).image;
    const strangerPng = await sharp(Buffer.from(stranger.data), {
      raw: { width: stranger.width, height: stranger.height, channels: 4 },
    })
      .removeAlpha()
      .png()
      .toBuffer();
    await expect(
      inspectScanPhoto(
        `data:image/png;base64,${strangerPng.toString("base64")}`,
        {
          ...expected,
          layout,
        },
      ),
    ).rejects.toThrow(/QR을 읽지 못했습니다|다른 발행/);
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
  it("attaches a refused photo to that request's error log, shrunk under the image cap", async () => {
    // 원장님 2026-12-04 «실패한 사진도 왜 실패했는지 로그 체크하기 위해 일부 수집».
    // 잡음 사진 — PNG 가 이미지 상한(2MB)은 넘고 사진 상한(3,000,000자)은 안 넘는다.
    const big = await sharp(randomBytes(840 * 840 * 3), {
      raw: { width: 840, height: 840, channels: 3 },
    })
      .png()
      .toBuffer();
    expect(big.length).toBeGreaterThan(ERROR_LOG_IMAGE_MAX_BYTES);
    const notes = createErrorLogNotes();
    await expect(
      runWithErrorLogNotes(notes, () =>
        inspectScanPhoto(`data:image/png;base64,${big.toString("base64")}`, {
          ...expected,
        }),
      ),
    ).rejects.toThrow(/QR을 읽지 못했습니다/);
    expect(notes.action).toBe(SCAN_REFUSED_PHOTO_ACTION);
    expect(notes.details.join()).toMatch(/QR/);
    expect(notes.context.scanPhoto).toMatchObject({
      mime: "image/png",
      bytes: big.length,
      width: 840,
      height: 840,
    });
    const image = notes.image!;
    expect(image).toMatch(/^data:image\/jpeg;base64,/);
    expect(
      Buffer.from(image.split(",")[1], "base64").length,
    ).toBeLessThanOrEqual(ERROR_LOG_IMAGE_MAX_BYTES);
  });
});
