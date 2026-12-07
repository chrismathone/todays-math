/**
 * 오늘 영어 «문제 추출» ② — 쪽 그림을 읽어 단 · 글줄을 찾고(`lines.ts`), 쪽 좌우에 흰 여백 90px 를 덧붙여 그 여백에
 * 빨간 글줄 번호표(왼쪽 단 L1… · 오른쪽 단 R1…)를 찍는다. 모델은 이 그림을 보고 영역마다 [첫, 끝] 번호표를 답한다.
 *
 * 시험대 `step2-seg/label.mts`(2026-12-07)를 옮겼다 — 여백 90 · 글자 크기(쪽 높이 1% · 18 이상) · 자리(여백 바깥 6칸 ·
 * 글줄 가운데 + 0.35 글자) · 색(#e00000)은 그대로. 다른 것 셋:
 *  ⑴ 글자를 글꼴 없이 경로로 그린다(`labelGlyphs.ts` — 운영 서버의 시스템 글꼴에 기대지 않는다).
 *  ⑵ 투명한 그림은 흰 바탕으로 편다(회색 배열이 한 채널이 되게 — 시험대 그림은 불투명 PNG 였다).
 *  ⑶ 번호표 그림이 모델의 그림 한도에 걸릴 만큼 크면 PNG 대신 WebP 로 보낸다(시험대 8쪽은 0.7~1.3MB PNG 라 해당 없음).
 */
import "server-only";

import sharp from "sharp";

import { labelGlyphSvg } from "./labelGlyphs";
import { pageLayout, type EnglishExtractLayout } from "./lines";

/** 쪽 좌우에 덧붙이는 흰 여백(px) — 번호표가 본문 · 테두리 · 손글씨를 덮지 않게 그 여백에 쓴다 */
export const ENGLISH_EXTRACT_LABEL_PAD = 90;

/**
 * 번호표 그림이 이보다 크면 WebP(품질 92 — 수학 «문제 추출»이 쪽 그림을 보내는 형식)로 다시 싼다. 모델 API 의 그림 한 장
 * 한도(Claude 5MB — base64 로 늘어난 크기)보다 낮게 둔다.
 */
const MODEL_IMAGE_MAX_BYTES = 3_500_000;

/** 그림을 읽지 못했다(깨진 data URL · 그림이 아닌 바이트) — 400 */
export class EnglishExtractImageError extends Error {
  constructor() {
    super("그림을 읽지 못했습니다.");
    this.name = "EnglishExtractImageError";
  }
}

/** `data:image/…;base64,…` → 바이트. 계약이 접두를 이미 보았다. */
export function englishExtractImageBytes(dataUrl: string): Buffer {
  const comma = dataUrl.indexOf(",");
  const bytes = Buffer.from(
    comma < 0 ? "" : dataUrl.slice(comma + 1),
    "base64",
  );
  if (!bytes.length) throw new EnglishExtractImageError();
  return bytes;
}

/** 그림의 머리만 읽어 크기를 본다 — 모델에 보내기 전에 깨진 그림을 거른다. */
export async function englishExtractImageSize(
  bytes: Buffer,
): Promise<{ width: number; height: number }> {
  try {
    const { width, height } = await sharp(bytes).metadata();
    if (!width || !height) throw new EnglishExtractImageError();
    return { width, height };
  } catch {
    throw new EnglishExtractImageError();
  }
}

export interface LabeledEnglishPage extends EnglishExtractLayout {
  /** 좌우에 덧붙인 여백(px) — `segment.ts` 가 모델 좌표에서 걷어 낸다. */
  pad: number;
  /** 번호표를 찍은 그림(폭 W + 2·pad, 높이 H) */
  labeled: Buffer;
  labeledDataUrl: string;
}

export async function labelEnglishPage(
  bytes: Buffer,
  pad = ENGLISH_EXTRACT_LABEL_PAD,
): Promise<LabeledEnglishPage> {
  let grey: Uint8Array, W: number, H: number;
  try {
    const { data, info } = await sharp(bytes)
      .flatten({ background: "#ffffff" })
      .greyscale()
      .raw()
      .toBuffer({ resolveWithObject: true });
    if (info.channels !== 1 || !info.width || !info.height)
      throw new EnglishExtractImageError();
    grey = new Uint8Array(data.buffer, data.byteOffset, data.byteLength);
    W = info.width;
    H = info.height;
  } catch {
    throw new EnglishExtractImageError();
  }
  const layout = pageLayout(grey, W, H);
  const fs = Math.max(18, Math.round(H / 100));
  const PW = W + pad * 2;
  const two = layout.columns.length > 1;
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='${PW}' height='${H}'>${layout.lines
    .map((l) => {
      const baseline = (l.y0 + l.y1) / 2 + fs * 0.35;
      const right = two && l.col === 1;
      // 쪽 바깥 여백에 — 왼쪽 단은 왼쪽 여백 끝에서 오른쪽으로, 오른쪽 단은 오른쪽 여백 끝에서 왼쪽으로
      return labelGlyphSvg(
        l.id,
        right ? PW - 6 : 6,
        baseline,
        fs,
        right ? "end" : "start",
        "#e00000",
      );
    })
    .join("")}</svg>`;
  const base = await sharp(bytes)
    .flatten({ background: "#ffffff" })
    .extend({
      left: pad,
      right: pad,
      top: 0,
      bottom: 0,
      background: "#ffffff",
    })
    .png()
    .toBuffer();
  const composed = sharp(base).composite([{ input: Buffer.from(svg) }]);
  let labeled = await composed.clone().png().toBuffer();
  let mime = "image/png";
  if (labeled.byteLength > MODEL_IMAGE_MAX_BYTES) {
    labeled = await composed.clone().webp({ quality: 92 }).toBuffer();
    mime = "image/webp";
  }
  return {
    ...layout,
    pad,
    labeled,
    labeledDataUrl: `data:${mime};base64,${labeled.toString("base64")}`,
  };
}
