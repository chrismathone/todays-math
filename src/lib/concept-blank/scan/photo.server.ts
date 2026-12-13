import "server-only";
import { createHash } from "node:crypto";
import sharp from "sharp";
import jsQR from "jsqr";
import {
  STUDIO_AI_IMAGE_BUDGET,
  STUDIO_AI_TOO_LARGE,
} from "@/lib/studio-ai/limits";
import {
  ERROR_LOG_IMAGE_MAX_BYTES,
  SCAN_REFUSED_PHOTO_ACTION,
} from "@/contracts/errorLogValues";
import { noteErrorLog } from "@/lib/errorLog/scope";
import type {
  ScanIssuedLayout,
  ScanQr,
} from "@/contracts/conceptBlankScanIssued.contract";
import { matchesScanQr, parseScanQr, studentScanQr } from "./layout";
import { findScanPageByMarkers, scanQrTemplates } from "./qrMatch";
import type { ScanPixels, ScanQrGeometry } from "./registration";

export class ScanPhotoError extends Error {
  readonly status = 400;
  constructor(message: string) {
    super(message);
    this.name = "ScanPhotoError";
  }
}

/**
 * 거절한 사진을 이 요청의 오류 기록에 붙인다 — 요청이 실패할 때만 저장되고(`scope.ts`),
 * 사진은 7일 뒤 지운다(`purge.ts` · SCAN_REFUSED_PHOTO_RETENTION_DAYS). 상한(2MB)을 넘으면 줄여 싣는다.
 */
export async function noteRefusedScanPhoto(
  bytes: Buffer,
  mime: string,
  detail: string,
  context: Record<string, unknown> = {},
): Promise<void> {
  let data = bytes,
    type = mime;
  for (const scale of [1, 0.75, 0.5]) {
    if (data.length <= ERROR_LOG_IMAGE_MAX_BYTES) break;
    try {
      const { width = 0 } = await sharp(bytes).metadata();
      data = await sharp(bytes)
        .resize(Math.max(1, Math.round(width * scale)))
        .jpeg({ quality: 80 })
        .toBuffer();
      type = "image/jpeg";
    } catch {
      break;
    }
  }
  noteErrorLog({
    action: SCAN_REFUSED_PHOTO_ACTION,
    detail,
    context: { scanPhoto: { mime, bytes: bytes.length, ...context } },
    ...(data.length <= ERROR_LOG_IMAGE_MAX_BYTES
      ? { image: `data:${type};base64,${data.toString("base64")}` }
      : {}),
  });
}

/**
 * 폰 사진은 조금만 흐려도 QR 이 한 번에 안 읽힌다(2026-12-04 운영 — 같은 지면의 2쪽이 거절).
 * 그대로 읽고, 안 되면 긴 변 2,400px 로 줄인 사본 → 그 사본을 회색으로 선명하게 만든 것 순서로 다시 읽는다.
 * 사본은 QR 읽기에만 쓰고, 찾은 자리는 원래 사진의 좌표로 되돌린다.
 * 첫 판(12-04 오전)은 원래 크기 컬러 사진을 세 번 선명하게 만들어 운영에서 거절 한 번에 38초가 걸렸다 —
 * 그래서 다시 읽기는 시간 상한(QR_RETRY_BUDGET_MS)을 넘기면 새 사본을 만들지 않는다.
 * 발행 지면 2쪽을 폰 사진 크기로 그려 흐림 · 기울기 · JPEG 를 준 60장: 그대로 20 · 첫 판 31 · 이 사다리 35.
 */
const QR_RETRY_LONG_SIDE = 2400;
const QR_RETRY_SHARPEN = [
  { sigma: 2, m1: 2, m2: 4 },
  { sigma: 1.2, m1: 2, m2: 4 },
  { sigma: 3, m1: 2, m2: 8 },
] as const;
const QR_RETRY_BUDGET_MS = 4000;
type ScanQrRead = {
  data: string;
  version: number;
  corners: ScanQrGeometry["corners"];
};
const rgba = (
  data: Uint8ClampedArray | Buffer,
  width: number,
  height: number,
): ScanPixels => ({
  data:
    data instanceof Uint8ClampedArray
      ? data
      : new Uint8ClampedArray(data.buffer, data.byteOffset, data.length),
  width,
  height,
});
function decodeQr(image: ScanPixels, scale = 1): ScanQrRead | null {
  const found = jsQR(image.data, image.width, image.height, {
    inversionAttempts: "dontInvert",
  });
  if (!found) return null;
  const back = (p: { x: number; y: number }) => ({
    x: (p.x + 0.5) * scale - 0.5,
    y: (p.y + 0.5) * scale - 0.5,
  });
  const l = found.location;
  return {
    data: found.data,
    version: found.version,
    corners: [
      back(l.topLeftCorner),
      back(l.topRightCorner),
      back(l.bottomRightCorner),
      back(l.bottomLeftCorner),
    ],
  };
}
export async function readScanQr(
  image: ScanPixels,
  budgetMs = QR_RETRY_BUDGET_MS,
  /** 원본 그대로 풀기를 이미 해 봤으면 false — 큰 사진에서 한 번에 수백 ms 다. */
  tryPlain = true,
): Promise<ScanQrRead | null> {
  const started = Date.now();
  const plain = tryPlain ? decodeQr(image) : null;
  if (plain) return plain;
  const spent = () => Date.now() - started >= budgetMs;
  if (spent()) return null;
  const raw = () =>
    sharp(
      Buffer.from(image.data.buffer, image.data.byteOffset, image.data.length),
      {
        raw: { width: image.width, height: image.height, channels: 4 },
      },
    );
  const long = Math.max(image.width, image.height);
  const factor = Math.min(1, QR_RETRY_LONG_SIDE / long);
  let base = image;
  if (factor < 1) {
    const small = await raw()
      .resize(
        Math.round(image.width * factor),
        Math.round(image.height * factor),
      )
      .raw()
      .toBuffer({ resolveWithObject: true });
    base = rgba(small.data, small.info.width, small.info.height);
    const read = decodeQr(base, image.width / base.width);
    if (read || spent()) return read;
  }
  for (const options of QR_RETRY_SHARPEN) {
    // 한 채널로 선명하게 만든다 — 컬러 네 채널보다 싸고, jsQR 도 어차피 밝기만 본다.
    const sharpened = await sharp(
      Buffer.from(base.data.buffer, base.data.byteOffset, base.data.length),
      { raw: { width: base.width, height: base.height, channels: 4 } },
    )
      .greyscale()
      .sharpen(options)
      .extractChannel(0)
      .raw()
      .toBuffer({ resolveWithObject: true });
    const grey = sharpened.data,
      out = new Uint8ClampedArray(grey.length * 4);
    for (let i = 0, j = 0; i < grey.length; i++, j += 4) {
      out[j] = out[j + 1] = out[j + 2] = grey[i];
      out[j + 3] = 255;
    }
    const read = decodeQr(
      rgba(out, sharpened.info.width, sharpened.info.height),
      image.width / sharpened.info.width,
    );
    if (read || spent()) return read;
  }
  return null;
}

/** Server checks the decoded file and its QR; request page/part/dimensions are never authoritative. */
export async function inspectScanPhoto(
  imageDataUrl: string,
  expected: {
    printedSheetId: string;
    assignmentId?: string;
    pageCount: number;
    origin: string;
    /** 있으면 QR 을 못 풀어도 네 모서리 + 인쇄한 QR 무늬 맞대기로 쪽을 찾는다(qrMatch.ts). */
    layout?: ScanIssuedLayout;
  },
) {
  if (imageDataUrl.length > STUDIO_AI_IMAGE_BUDGET)
    throw new ScanPhotoError(STUDIO_AI_TOO_LARGE);
  const match = /^data:(image\/(?:jpeg|png|webp));base64,/.exec(imageDataUrl);
  if (!match) throw new ScanPhotoError("PNG·JPEG·WebP 사진을 올려 주세요.");
  const base64 = imageDataUrl.slice(match[0].length),
    bytes = Buffer.from(base64, "base64");
  if (!bytes.length || bytes.toString("base64") !== base64)
    throw new ScanPhotoError("사진 파일이 올바르지 않습니다.");
  let image: ScanPixels;
  try {
    const decoder = sharp(bytes, {
      limitInputPixels: 16_000_000,
      failOn: "warning",
    });
    const metadata = await decoder.metadata();
    const mime =
      metadata.format === "jpeg" ? "image/jpeg" : `image/${metadata.format}`;
    if (
      mime !== match[1] ||
      (metadata.pages ?? 1) !== 1 ||
      (metadata.orientation ?? 1) !== 1
    )
      throw new ScanPhotoError(
        "사진 형식·회전 정보를 확인하지 못했습니다. 다시 골라 올려 주세요.",
      );
    const { data, info } = await decoder
      .flatten({ background: "#ffffff" })
      .toColourspace("srgb")
      .ensureAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true });
    if (info.width > 10000 || info.height > 10000 || info.channels !== 4)
      throw new ScanPhotoError("사진 크기를 줄여 다시 올려 주세요.");
    image = {
      data: new Uint8ClampedArray(data),
      width: info.width,
      height: info.height,
    };
  } catch (error) {
    if (error instanceof ScanPhotoError) throw error;
    throw new ScanPhotoError(
      "사진을 열 수 없습니다. 다른 사진으로 다시 올려 주세요.",
    );
  }
  // 그대로 풀리면 그것으로 · 안 풀리면 네 모서리로 종이를 잡고 인쇄한 QR 과 맞대어 본다(빠르다) ·
  // 그것도 안 되면 줄이고 선명하게 만든 사본으로 다시 푼다(느리다 — 시간 상한).
  let decoded = decodeQr(image);
  const matched =
    !decoded && expected.layout
      ? findScanPageByMarkers(
          image,
          expected.layout.pages,
          scanQrTemplates(
            expected.origin,
            expected.printedSheetId,
            expected.pageCount,
            expected.assignmentId,
          ),
        )
      : null;
  if (!decoded && !matched)
    decoded = await readScanQr(image, QR_RETRY_BUDGET_MS, false);
  if (!decoded && !matched) {
    if (!expected.assignmentId)
      await noteRefusedScanPhoto(bytes, match[1], "QR 을 읽지 못한 사진", {
        width: image.width,
        height: image.height,
      });
    throw new ScanPhotoError(
      "사진 속 QR을 읽지 못했습니다. QR과 네 모서리가 모두 보이게 다시 찍어 주세요.",
    );
  }
  if (matched)
    noteErrorLog({
      context: {
        qrMatchedByMarkers: {
          page: matched.page,
          agreement: matched.agreement,
        },
      },
    });
  let qr: ScanQr;
  if (decoded)
    try {
      qr = parseScanQr(decoded.data, expected.origin);
    } catch {
      throw new ScanPhotoError(
        "이 서비스의 발행 QR이 아닙니다. 저장 전 옛 지면은 새로 발행해 주세요.",
      );
    }
  else
    qr = studentScanQr(
      expected.printedSheetId,
      matched!.page,
      expected.assignmentId,
    );
  if (qr.part === "key")
    throw new ScanPhotoError(
      "채점표 사진은 제출할 수 없습니다. 학생 답안을 찍어 주세요.",
    );
  if (!matchesScanQr(qr, expected.printedSheetId, expected.assignmentId))
    throw new ScanPhotoError(
      "다른 발행 지면의 사진입니다. 같은 지면을 찍어 주세요.",
    );
  if (qr.page > expected.pageCount)
    throw new ScanPhotoError("저장된 지면에 없는 쪽 번호입니다.");
  const geometry: ScanQrGeometry = decoded
    ? { version: decoded.version, corners: decoded.corners }
    : matched!.geometry;
  // A photo must contain one page. Mask the first code only in a scratch copy, never in stored/AI bytes.
  const scratch = new Uint8ClampedArray(image.data),
    corners = geometry.corners;
  const padding =
    Math.max(
      ...corners.map((p, i) =>
        Math.hypot(p.x - corners[(i + 1) % 4].x, p.y - corners[(i + 1) % 4].y),
      ),
    ) * 0.2;
  const x0 = Math.max(
    0,
    Math.floor(Math.min(...corners.map((p) => p.x)) - padding),
  );
  const x1 = Math.min(
    image.width,
    Math.ceil(Math.max(...corners.map((p) => p.x)) + padding),
  );
  const y0 = Math.max(
    0,
    Math.floor(Math.min(...corners.map((p) => p.y)) - padding),
  );
  const y1 = Math.min(
    image.height,
    Math.ceil(Math.max(...corners.map((p) => p.y)) + padding),
  );
  for (let y = y0; y < y1; y++)
    scratch.fill(255, (y * image.width + x0) * 4, (y * image.width + x1) * 4);
  if (
    jsQR(scratch, image.width, image.height, {
      inversionAttempts: "dontInvert",
    })
  ) {
    if (!expected.assignmentId)
      await noteRefusedScanPhoto(bytes, match[1], "QR 이 여럿으로 읽힌 사진", {
        width: image.width,
        height: image.height,
        page: qr.page,
      });
    throw new ScanPhotoError(
      "사진에 QR이 여러 개 있습니다. 한 쪽씩 찍어 주세요.",
    );
  }
  return {
    qr,
    geometry,
    pixels: image,
    width: image.width,
    height: image.height,
    bytes,
    mime: match[1] as "image/jpeg" | "image/png" | "image/webp",
    hash: createHash("sha256").update(bytes).digest("hex"),
  };
}
