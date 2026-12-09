import QRCode from "qrcode";
import type { ScanLayoutPage } from "@/contracts/conceptBlankScanIssued.contract";
import { scanQrUrl } from "@/lib/concept-blank/scan/layout";
import {
  fitScanHomography,
  projectScanPoint,
  scanQrDataCorners,
  type ScanPixels,
  type ScanPoint,
} from "@/lib/concept-blank/scan/registration";

/**
 * 휜 종이를 찍은 사진의 대역 — 2026-12-04 운영 지면 b36ed0f5 2쪽처럼 오른쪽 위 귀가 말려,
 * QR 의 오른쪽 칸 · 아랫줄이 격자에서 한 칸 가까이 밀린다. 네 귀의 표식은 그대로 보인다.
 */
export const BENT_ORIGIN = "https://today.aywa.co.kr";
export const bentPage = (number: number): ScanLayoutPage => ({
  part: "student",
  number,
  width: 210,
  height: 297,
  markers: [
    { id: "tl", x: 6.5, y: 6.5 },
    { id: "tr", x: 203.5, y: 6.5 },
    { id: "br", x: 203.5, y: 290.5 },
    { id: "bl", x: 6.5, y: 290.5 },
  ],
  qr: { x: 176.77, y: 6.35, width: 20, height: 20 },
  slots: [
    {
      slotId: `p${number}.q1.answer`,
      box: { x: 20, y: 240, width: 165, height: 20 },
    },
  ],
});

export function bentPhoto({
  sheet,
  page,
  curl,
  squash = 0,
  cells,
  origin = BENT_ORIGIN,
  layout = bentPage(page),
  frame = [
    { x: 120, y: 90 },
    { x: 1820, y: 70 },
    { x: 1860, y: 2700 },
    { x: 90, y: 2720 },
  ],
}: {
  sheet: string;
  page: number;
  /** 오른쪽 위 귀가 말린 정도(mm) — QR 오른쪽 끝이 이만큼 아래로 · 아랫줄이 이만큼 왼쪽으로 밀린다. */
  curl: number;
  /**
   * 말린 귀가 카메라에서 멀어져 QR 이 세로로 이만큼 짧게 찍힌다(운영 2쪽: 둘레 종이보다 10% 짧았다).
   * 이 작은 QR 로 280mm 아래 표식을 짐작하면 수 cm 빗나간다.
   */
  squash?: number;
  /** QR 칸 무늬를 바꿔 찍는다(칸 차례 = qrcode 의 modules.data). */
  cells?: Uint8Array;
  origin?: string;
  /** 발행 지면의 쪽 자리 — 시험 세계(conceptBlankScanFixture)의 것을 그대로 쓸 때. */
  layout?: ScanLayoutPage;
  /** 표식 tl · tr · br · bl 이 사진에 찍힌 자리(px). */
  frame?: ScanPoint[];
}): { image: ScanPixels; qrCorners: ScanPoint[]; layout: ScanLayoutPage } {
  const code = QRCode.create(
    scanQrUrl(origin, { printedSheetId: sheet, page, part: "student" }),
    { errorCorrectionLevel: "M" },
  );
  const n = code.modules.size;
  const box = layout.qr!;
  const [qrTl, qrTr, , qrBl] = scanQrDataCorners(box, code.version);
  const pitch = (qrTr.x - qrTl.x) / n;
  const pageToPhoto = fitScanHomography(layout.markers!, frame)!;
  const photoToPage = fitScanHomography(frame, layout.markers!)!;
  const width = Math.ceil(Math.max(...frame.map((p) => p.x)) + 90),
    height = Math.ceil(Math.max(...frame.map((p) => p.y)) + 90);
  // 종이 위 한 점이 휨으로 옮겨진 자리 — QR 둘레에서만, 귀로 갈수록 세게.
  const bend = (x: number, y: number) => {
    const right = Math.max(0, (x - (box.x + box.width / 2)) / 11),
      low = Math.max(0, (y - (qrBl.y - 8 * pitch)) / (8 * pitch));
    const near = y < box.y + box.height + 4 && x > box.x - 4;
    // 세로로 짧게 — QR 한가운데를 두고(여백 칸 안에서 끝나 둘레 잉크는 그대로).
    const inBox =
      x > box.x - 1 &&
      x < box.x + box.width + 1 &&
      y > box.y - 1 &&
      y < box.y + box.height + 1;
    const squashed = inBox
      ? -(squash / (1 - squash)) * (y - (box.y + box.height / 2))
      : 0;
    return near
      ? {
          dx: -curl * Math.min(1, low) ** 2,
          dy: curl * Math.min(1, right) ** 2 + squashed,
        }
      : { dx: 0, dy: 0 };
  };
  const ink = (x: number, y: number) => {
    // 표식: 3mm 속 빈 네모, 획 .6mm
    for (const m of layout.markers!) {
      const ax = Math.abs(x - m.x),
        ay = Math.abs(y - m.y);
      if (ax <= 1.5 && ay <= 1.5 && (ax >= 0.9 || ay >= 0.9)) return true;
    }
    // 글줄 — 표식 둘레만 빼고
    if (y > 30 && y < 280 && x > 15 && x < 195 && Math.floor(y) % 9 === 0)
      return Math.floor(x * 1.7) % 3 !== 0;
    const u = Math.floor((x - qrTl.x) / pitch),
      v = Math.floor((y - qrTl.y) / pitch);
    if (u >= 0 && v >= 0 && u < n && v < n)
      return (cells ?? code.modules.data)[v * n + u] === 1;
    return false;
  };
  const data = new Uint8ClampedArray(width * height * 4).fill(255);
  for (let py = 0; py < height; py++)
    for (let px = 0; px < width; px++) {
      const q = projectScanPoint(photoToPage, { x: px + 0.5, y: py + 0.5 });
      if (q.x < 0 || q.y < 0 || q.x > 210 || q.y > 297) {
        const i = (py * width + px) * 4;
        data[i] = data[i + 1] = data[i + 2] = 60;
        continue;
      }
      const d = bend(q.x, q.y);
      if (ink(q.x - d.dx, q.y - d.dy)) {
        const i = (py * width + px) * 4;
        data[i] = data[i + 1] = data[i + 2] = 25;
      }
    }
  const qrCorners = scanQrDataCorners(box, code.version).map((p) =>
    projectScanPoint(pageToPhoto, p),
  );
  return { image: { data, width, height }, qrCorners, layout };
}
