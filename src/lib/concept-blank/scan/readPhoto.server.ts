import "server-only";
import sharp from "sharp";
import type { ScanLayoutPage } from "@/contracts/conceptBlankScanIssued.contract";
import { scanRegistrationSchema } from "@/contracts/conceptBlankScanPhoto.contract";
import { ScanAccessError } from "./database";
import { SCAN_QR_TOLERANCE_MM } from "./registration";

/** 보관하는 사진을 바꾸지 않는다. 새 지면은 정합을 마치고 A4로 편 사진의 판독용 사본만 가린다. */
export async function scanReadPhoto(
  bytes: Buffer,
  mime: string,
  page: ScanLayoutPage | undefined,
  registration: unknown,
  kind: "assigned" | "spare" | undefined,
) {
  if (!kind) return `data:${mime};base64,${bytes.toString("base64")}`;
  const fail = () =>
    new ScanAccessError(
      "학생 정보와 답 칸을 구분하지 못했습니다. 다시 찍어 주세요.",
      409,
    );
  const registered = scanRegistrationSchema.safeParse(registration);
  if (!page?.qr || !registered.success || registered.data.status !== "matched")
    throw fail();
  const { width, height } = await sharp(bytes, {
    limitInputPixels: 16_000_000,
  }).metadata();
  if (!width || !height) throw fail();
  const sx = width / page.width,
    sy = height / page.height;
  const actual = registered.data.transform;
  if (
    [sx, 0, 0, 0, sy, 0, 0, 0, 1].some(
      (n, i) => Math.abs(actual[i] - n) > 0.0001,
    )
  )
    throw fail();
  const keepName = kind === "spare" && page.number === 1;
  if (keepName && !page.classBox) throw fail();
  // 발행 시 이름·반이 QR 아래로 내려가지 않았는지 확인한다. 여분 1쪽은 이름 칸을 남긴다.
  const pad = SCAN_QR_TOLERANCE_MM;
  const right = keepName ? Math.min(page.qr.x, page.classBox!.x) : 0;
  const bottom = page.qr.y + page.qr.height + pad;
  if (
    page.slots.some(
      ({ box }) => box.y < bottom && box.x + box.width > right - pad,
    )
  )
    throw fail();
  const left = Math.max(0, Math.floor((right - pad) * sx)),
    h = Math.ceil(bottom * sy);
  const copy = await sharp(bytes)
    .composite([
      {
        input: {
          create: {
            width: width - left,
            height: h,
            channels: 3,
            background: "white",
          },
        },
        left,
        top: 0,
      },
    ])
    .jpeg({ quality: 95 })
    .toBuffer();
  return "data:image/jpeg;base64," + copy.toString("base64");
}
