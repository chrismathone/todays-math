import "server-only";
import { createHash } from "node:crypto";
import sharp from "sharp";
import type { ScanLayoutPage } from "@/contracts/conceptBlankScanIssued.contract";
import type { ScanRegistration } from "@/contracts/conceptBlankScanPhoto.contract";
import { noteRefusedScanPhoto, type inspectScanPhoto } from "./photo.server";
import {
  registerScanPhoto,
  type ScanRegistrationDiagnosis,
} from "./registration";
import {
  flattenedScanRegistration,
  flattenedScanSize,
  warpScanPage,
} from "./flatten";

/** 저장·화면 대조에 쓸 편 A4. 배정·여분 지면은 판독 직전에 별도 사본을 가린다. */
export async function prepareScanPhoto(
  inspected: Awaited<ReturnType<typeof inspectScanPhoto>>,
  page: ScanLayoutPage,
): Promise<{
  bytes: Buffer;
  mime: "image/jpeg" | "image/png" | "image/webp";
  width: number;
  height: number;
  hash: string;
  registration: ScanRegistration;
}> {
  let diagnosis: ScanRegistrationDiagnosis | undefined;
  const registration = registerScanPhoto(
    inspected.pixels,
    page,
    inspected.geometry,
    (d) => (diagnosis = d),
  );
  if (registration.status !== "matched") {
    // 화면 문구는 하나(SCAN_CORNERS_MISSING)라 까닭은 기록에만 — 원장님 2026-12-04.
    if (!("assignmentId" in inspected.qr))
      await noteRefusedScanPhoto(
        inspected.bytes,
        inspected.mime,
        `네 모서리 맞춤 실패: ${registration.reason}`,
        {
          width: inspected.width,
          height: inspected.height,
          page: inspected.qr.page,
          registration: diagnosis ?? null,
        },
      );
    return {
      bytes: inspected.bytes,
      mime: inspected.mime,
      width: inspected.width,
      height: inspected.height,
      hash: inspected.hash,
      registration,
    };
  }
  const size = flattenedScanSize(registration.transform, page);
  const pixels = warpScanPage(
    inspected.pixels,
    registration.transform,
    size.width,
    size.height,
    page,
  );
  const bytes = await sharp(Buffer.from(pixels.buffer), {
    raw: { width: size.width, height: size.height, channels: 4 },
  })
    .removeAlpha()
    .jpeg({ quality: 90, mozjpeg: true })
    .toBuffer();
  return {
    bytes,
    mime: "image/jpeg",
    width: size.width,
    height: size.height,
    hash: createHash("sha256").update(bytes).digest("hex"),
    registration: flattenedScanRegistration(
      page,
      size.width,
      size.height,
      registration.qrErrorMm,
    ),
  };
}
