// @vitest-environment node
import { describe, expect, it } from "vitest";
import { readScanFrame, type ScanFrame } from "@/lib/concept-blank/scan/frame";
import { scanQrTemplates } from "@/lib/concept-blank/scan/qrMatch";
import type { ScanPixels } from "@/lib/concept-blank/scan/registration";
import {
  BENT_ORIGIN,
  bentPage,
  bentPhoto,
} from "../helpers/conceptBlankScanBentPhoto";

const sheet = "b36ed0f5-660e-4793-8392-4ea9b7bb8208";
const other = "00000000-0000-4000-8000-000000000002";
const pages = [bentPage(1), bentPage(2)].map((p) => ({ ...p, slots: [] }));
const context = {
  sheetId: sheet,
  origin: BENT_ORIGIN,
  pages,
  templates: scanQrTemplates(BENT_ORIGIN, sheet, 2),
};

/** 폰 화면처럼 — 판정은 줄인 프레임에서, QR 은 원본 해상도 조각에서. */
function frameOf(full: ScanPixels, scale = 2): ScanFrame {
  const width = Math.floor(full.width / scale),
    height = Math.floor(full.height / scale);
  const data = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++)
      for (let c = 0; c < 4; c++) {
        let sum = 0;
        for (let dy = 0; dy < scale; dy++)
          for (let dx = 0; dx < scale; dx++)
            sum +=
              full.data[
                ((y * scale + dy) * full.width + x * scale + dx) * 4 + c
              ];
        data[(y * width + x) * 4 + c] = sum / (scale * scale);
      }
  return {
    small: { data, width, height },
    scale,
    crop: (rect) => {
      const x0 = Math.max(0, Math.floor(rect.x)),
        y0 = Math.max(0, Math.floor(rect.y));
      const w = Math.min(full.width, Math.ceil(rect.x + rect.width)) - x0,
        h = Math.min(full.height, Math.ceil(rect.y + rect.height)) - y0;
      const out = new Uint8ClampedArray(w * h * 4);
      for (let y = 0; y < h; y++)
        out.set(
          full.data.subarray(
            ((y0 + y) * full.width + x0) * 4,
            ((y0 + y) * full.width + x0 + w) * 4,
          ),
          y * w * 4,
        );
      return { image: { data: out, width: w, height: h }, x: x0, y: y0 };
    },
  };
}
const paint = (image: ScanPixels, x: number, y: number, size: number) => {
  for (let py = y - size; py < y + size; py++)
    for (let px = x - size; px < x + size; px++) {
      const i = (py * image.width + px) * 4;
      image.data[i] = image.data[i + 1] = image.data[i + 2] = 140;
    }
};

describe("reading a live camera frame before the shutter", () => {
  it("turns the shutter on for a page whose four corners and QR are all in view", () => {
    // P2 «네 모서리 확인 · QR 도 읽혔습니다»
    const { image } = bentPhoto({ sheet, page: 2, curl: 0 });
    const reading = readScanFrame(frameOf(image), context);
    expect(reading).toMatchObject({ qr: "read", page: 2, ready: true });
    expect(reading.corners.every(Boolean)).toBe(true);
    // 종이 테두리(H5) — 줄인 프레임 위 종이 네 귀
    expect(reading.paper).toHaveLength(4);
  });
  it("names the corner that is missing, in screen terms, and keeps the shutter off", () => {
    // P1 «오른쪽 아래 모서리가 안 보입니다»
    const { image } = bentPhoto({ sheet, page: 2, curl: 0 });
    paint(image, 1860, 2700, 40); // 오른쪽 아래 표식을 가린다
    const reading = readScanFrame(frameOf(image), context);
    expect(reading.ready).toBe(false);
    expect(reading.corners.map(Boolean)).toEqual([true, true, false, true]);
    expect(reading.paper).toBeNull();
  });
  it("finds the page of a curled sheet whose QR does not decode, as the server does", () => {
    const { image } = bentPhoto({ sheet, page: 1, curl: 1 });
    const reading = readScanFrame(frameOf(image), context);
    expect(reading).toMatchObject({ page: 1, ready: true });
  });
  it("says so when another sheet is in view, and never turns the shutter on", () => {
    const { image } = bentPhoto({ sheet: other, page: 2, curl: 0 });
    const reading = readScanFrame(frameOf(image), context);
    expect(reading).toMatchObject({ qr: "other-sheet", ready: false });
  });
  it("reports an unreadable QR when the corners are there but the QR is covered", () => {
    const { image, qrCorners } = bentPhoto({ sheet, page: 2, curl: 0 });
    const cx = (qrCorners[0].x + qrCorners[2].x) / 2,
      cy = (qrCorners[0].y + qrCorners[2].y) / 2;
    paint(image, Math.round(cx), Math.round(cy), 60);
    const reading = readScanFrame(frameOf(image), context);
    expect(reading).toMatchObject({ qr: "unread", page: null, ready: false });
    expect(reading.corners.every(Boolean)).toBe(true);
  });
  it("reads an upside-down sheet", () => {
    const { image } = bentPhoto({
      sheet,
      page: 2,
      curl: 0,
      frame: [
        { x: 1860, y: 2700 },
        { x: 90, y: 2720 },
        { x: 120, y: 90 },
        { x: 1820, y: 70 },
      ],
    });
    expect(readScanFrame(frameOf(image), context)).toMatchObject({
      page: 2,
      ready: true,
    });
  });
});
