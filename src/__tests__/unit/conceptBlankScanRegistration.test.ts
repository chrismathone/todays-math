// @vitest-environment node
import { describe, expect, it } from "vitest";
import type { ScanLayoutPage } from "@/contracts/conceptBlankScanIssued.contract";
import { scanRegistrationSchema } from "@/contracts/conceptBlankScanPhoto.contract";
import {
  registerScanPhoto,
  SCAN_QR_TOLERANCE_MM,
  type ScanRegistrationDiagnosis,
  fitScanHomography,
  projectScanPoint,
  scanQrDataCorners,
} from "@/lib/concept-blank/scan/registration";
import { bentPhoto } from "../helpers/conceptBlankScanBentPhoto";

const layout = {
  part: "student",
  number: 1,
  width: 210,
  height: 297,
  markers: [
    { id: "tl", x: 6.5, y: 6.5 },
    { id: "tr", x: 203.5, y: 6.5 },
    { id: "br", x: 203.5, y: 290.5 },
    { id: "bl", x: 6.5, y: 290.5 },
  ],
  qr: { x: 176, y: 10, width: 20, height: 20 },
  slots: [
    { slotId: "p1.q1.answer", box: { x: 20, y: 240, width: 165, height: 20 } },
  ],
} satisfies ScanLayoutPage;
const transform = [4, 0, 30, 0, 4, 30, 0, 0, 1];
function picture(omit = -1, extra = false, glyph = false) {
  const width = 900,
    height = 1250;
  const data = new Uint8ClampedArray(width * height * 4).fill(255);
  const ring = (x: number, y: number) => {
    for (let py = y - 6; py < y + 6; py++)
      for (let px = x - 6; px < x + 6; px++) {
        if (Math.abs(px - x) < 3 && Math.abs(py - y) < 3) continue;
        const index = (py * width + px) * 4;
        data[index] = data[index + 1] = data[index + 2] = 0;
      }
  };
  layout.markers.forEach((m, i) => {
    if (i !== omit) {
      const p = projectScanPoint(transform, m);
      ring(p.x, p.y);
    }
  });
  if (extra) ring(80, 56);
  if (glyph) {
    // 인쇄 글자 «ㅁ» 처럼 속이 빈 네모가 글줄 안에 있다 — 둘레에 이웃 글자의 잉크가 있다.
    ring(80, 56);
    for (const [x0, y0, x1, y1] of [
      [90, 50, 93, 62],
      [96, 52, 104, 55],
      [74, 66, 87, 68],
    ])
      for (let py = y0; py < y1; py++)
        for (let px = x0; px < x1; px++) {
          const index = (py * width + px) * 4;
          data[index] = data[index + 1] = data[index + 2] = 0;
        }
  }
  const corners = scanQrDataCorners(layout.qr, 6).map((p) =>
    projectScanPoint(transform, p),
  );
  return { image: { data, width, height }, qr: { version: 6, corners } };
}

describe("trusted paper to photo registration", () => {
  it("recovers perspective from four spread points and rejects singular correspondences", () => {
    const actual = [3.5, 0.2, 40, -0.1, 3.6, 80, 0.0002, -0.0001, 1];
    const source = layout.markers;
    const h = fitScanHomography(
      source,
      source.map((p) => projectScanPoint(actual, p)),
    );
    expect(h).not.toBeNull();
    const probe = { x: 110, y: 270 };
    const expected = projectScanPoint(actual, probe);
    expect(projectScanPoint(h!, probe).x).toBeCloseTo(expected.x, 7);
    expect(projectScanPoint(h!, probe).y).toBeCloseTo(expected.y, 7);
    expect(
      fitScanHomography(
        source.map(() => source[0]),
        source,
      ),
    ).toBeNull();
  });
  it("accounts for the QR quiet zone rather than stretching its data corners to the full box", () => {
    const [tl, tr] = scanQrDataCorners(layout.qr, 6);
    expect(tl.x).toBeCloseTo(176 + (20 * 4) / 49);
    expect(tr.x - tl.x).toBeCloseTo((20 * 41) / 49);
  });
  it("registers all slots in stable order only after independent QR agreement", () => {
    const { image, qr } = picture();
    const result = registerScanPhoto(image, layout, qr);
    expect(result.status).toBe("matched");
    if (result.status !== "matched") throw new Error(result.reason);
    expect(result.slots.map((s) => s.slotId)).toEqual(["p1.q1.answer"]);
    expect(result.slots[0].points[0].x * image.width).toBeCloseTo(109.5, 1);
    expect(result.slots[0].points[0].y * image.height).toBeCloseTo(989.5, 1);
    expect(result.qrErrorMm).toBeLessThan(0.3);
    expect(scanRegistrationSchema.safeParse(result).success).toBe(true);
  });
  it("returns no coordinates for missing or ambiguous markers", () => {
    for (const sample of [picture(2), picture(-1, true)]) {
      const result = registerScanPhoto(sample.image, layout, sample.qr);
      expect(result.status).toBe("uncertain");
      expect(result).not.toHaveProperty("slots");
      expect(result).not.toHaveProperty("transform");
    }
  });
  it("ignores a hollow printed glyph inside a text line next to a corner mark", () => {
    const { image, qr } = picture(-1, false, true);
    const result = registerScanPhoto(image, layout, qr);
    expect(result.status).toBe("matched");
    if (result.status !== "matched") throw new Error(result.reason);
    expect(result.slots[0].points[0].x * image.width).toBeCloseTo(109.5, 1);
  });
  it("does not extrapolate small QR corner noise into distant answer positions", () => {
    const { image, qr } = picture();
    qr.corners[2] = { x: qr.corners[2].x + 1.2, y: qr.corners[2].y + 1.2 };
    const result = registerScanPhoto(image, layout, qr);
    expect(result.status).toBe("matched");
    if (result.status !== "matched") throw new Error(result.reason);
    expect(result.slots[0].points[0].y * image.height).toBeCloseTo(989.5, 1);
  });
  it("accepts a sheet whose printed QR sits 1.8 mm below its layout spot — measured on a real sheet", () => {
    // 2026-12-04 운영 지면 b36ed0f5: 반듯이 편 사진에서도 QR 이 0.5~0.8mm 아래 · 종이가 휘면 1.25 를 넘었다.
    const { image, qr } = picture();
    const shifted = {
      ...qr,
      corners: qr.corners.map((p) => ({ x: p.x, y: p.y + 1.8 * 4 })),
    };
    let diagnosis: ScanRegistrationDiagnosis | undefined;
    const result = registerScanPhoto(
      image,
      layout,
      shifted,
      (d) => (diagnosis = d),
    );
    expect(result.status).toBe("matched");
    expect(diagnosis).toMatchObject({
      candidates: [1, 1, 1, 1],
      offPage: 0,
      matches: 1,
    });
    expect(diagnosis!.bestQrErrorMm).toBeGreaterThan(1.5);
    expect(diagnosis!.bestQrErrorMm).toBeLessThan(SCAN_QR_TOLERANCE_MM);
    expect(SCAN_QR_TOLERANCE_MM).toBeLessThan(3);
  });
  it("tells the log why it failed: which corner had no mark, or how far the QR was off", () => {
    let missing: ScanRegistrationDiagnosis | undefined;
    const lost = picture(2);
    registerScanPhoto(lost.image, layout, lost.qr, (d) => (missing = d));
    expect(missing).toMatchObject({
      candidates: [1, 1, 0, 1],
      bestQrErrorMm: null,
      matches: 0,
    });
    let far: ScanRegistrationDiagnosis | undefined;
    const { image, qr } = picture();
    const moved = {
      ...qr,
      corners: qr.corners.map((p) => ({ x: p.x + 12, y: p.y })),
    };
    registerScanPhoto(image, layout, moved, (d) => (far = d));
    expect(far!.matches).toBe(0);
    expect(far!.bestQrErrorMm).toBeGreaterThan(SCAN_QR_TOLERANCE_MM);
  });
  it("finds the far corners from the photo's own corners when a curled QR points the search away", () => {
    // 2026-12-04 운영 2쪽: 말린 귀의 QR 이 둘레 종이보다 세로로 15% 짧게 찍혔다. 20mm QR 로 280mm 아래를
    // 짐작하니 아래 두 표식 자리가 4cm 넘게 빗나가 «네 모서리가 안 보인다»로 거절됐다 — 네 표식은 다 보였다.
    const frame = [
      { x: 178, y: 113 },
      { x: 1738, y: 110 },
      { x: 1838, y: 2440 },
      { x: 106, y: 2490 },
    ]; // 그 사진의 표식 자리 × 0.8
    const bent = bentPhoto({
      sheet: "b36ed0f5-660e-4793-8392-4ea9b7bb8208",
      page: 2,
      curl: 0,
      squash: 0.15,
      frame,
    });
    // QR 판독기가 내는 귀 — 한가운데를 두고 세로로 15% 짧다.
    const middle = (bent.qrCorners[0].y + bent.qrCorners[3].y) / 2;
    const squashed = {
      version: 6,
      corners: bent.qrCorners.map((p) => ({
        x: p.x,
        y: middle + (p.y - middle) * 0.85,
      })),
    };
    let diagnosis: ScanRegistrationDiagnosis | undefined;
    const result = registerScanPhoto(
      bent.image,
      bent.layout,
      squashed,
      (d) => (diagnosis = d),
    );
    expect(result.status).toBe("matched");
    if (result.status !== "matched") throw new Error(result.reason);
    expect(diagnosis).toMatchObject({ candidates: [1, 1, 1, 1], matches: 1 });
    // 답 칸은 휘지 않은 종이 그대로의 자리 — 표식 넷이 정한다.
    const truth = projectScanPoint(
      fitScanHomography(bent.layout.markers!, frame)!,
      bent.layout.slots[0].box,
    );
    expect(
      Math.abs(result.slots[0].points[0].x * bent.image.width - truth.x),
    ).toBeLessThan(3);
    expect(
      Math.abs(result.slots[0].points[0].y * bent.image.height - truth.y),
    ).toBeLessThan(3);
  });
  it("does not use the markers' own fitting residual as proof of correctness", () => {
    const { image, qr } = picture();
    const changed = {
      ...qr,
      corners: qr.corners.map((p) => ({ x: p.x + 12, y: p.y })),
    };
    const result = registerScanPhoto(image, layout, changed);
    expect(result.status).toBe("uncertain");
    expect(result).not.toHaveProperty("slots");
  });
  it("strictly forbids stale overlays in fallback responses and unbounded coordinates", () => {
    expect(
      scanRegistrationSchema.safeParse({
        version: 1,
        status: "uncertain",
        reason: "다시 찍어 주세요.",
        slots: [],
      }).success,
    ).toBe(false);
    const { image, qr } = picture();
    const result = registerScanPhoto(image, layout, qr);
    if (result.status !== "matched") throw new Error(result.reason);
    result.slots[0].points[0].x = -1;
    expect(scanRegistrationSchema.safeParse(result).success).toBe(false);
  });
});
