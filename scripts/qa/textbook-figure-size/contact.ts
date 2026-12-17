/**
 * **접촉 시트** — 래스터 그림 위에 글자 후보(파랑)와 고른 대문자 묶음(빨강)을 그려 한 장에 모은다.
 *
 *   npx tsx scripts/qa/textbook-figure-size/contact.ts <out.png> <그림 경로>…
 *
 * 사람이 «고른 묶음이 정말 대문자 · 숫자인가»를 눈으로 맞추는 데 쓴다. 읽기만 한다.
 */
import sharp from "sharp";
import { measureRasterLabel } from "./rasterLabel";

const CELL = 360;

async function tile(file: string, label: string): Promise<Buffer> {
  // 이름표에 «34.5mm» 가 있으면 전수와 같이 종이 위 mm 거름을 건다
  const mm = /([\d.]+)mm/.exec(label);
  const r = await measureRasterLabel(file, mm ? Number(mm[1]) : undefined);
  const scale = Math.min(CELL / r.widthPx, (CELL - 40) / r.heightPx, 3);
  const w = Math.round(r.widthPx * scale);
  const h = Math.round(r.heightPx * scale);
  const box = (
    c: { x0: number; y0: number; x1: number; y1: number },
    color: string,
    width: number,
  ) =>
    `<rect x="${c.x0 * scale - 1}" y="${c.y0 * scale - 1}" width="${(c.x1 - c.x0 + 1) * scale + 2}" height="${(c.y1 - c.y0 + 1) * scale + 2}" fill="none" stroke="${color}" stroke-width="${width}"/>`;
  const chosen = new Set(r.chosen);
  const overlay = `<svg width="${CELL}" height="${CELL}" xmlns="http://www.w3.org/2000/svg">${r.candidates
    .filter((c) => !chosen.has(c))
    .map((c) => box(c, "#2a6df4", 1))
    .join(
      "",
    )}${r.chosen.map((c) => box(c, "#e0301e", 2)).join("")}<rect x="0" y="${CELL - 38}" width="${CELL}" height="38" fill="#fff"/><text x="4" y="${CELL - 22}" font-size="13" font-family="sans-serif">${label}</text><text x="4" y="${CELL - 6}" font-size="13" font-family="sans-serif">cap ${r.capPx ?? "-"}px ×${r.capCount} / ${r.glyphs} · ${r.widthPx}×${r.heightPx}${r.reason ? " · " + r.reason : ""}</text></svg>`;
  const img = await sharp(file)
    .flatten({ background: "#fff" })
    .resize(w, h)
    .png()
    .toBuffer();
  return sharp({
    create: { width: CELL, height: CELL, channels: 3, background: "#fff" },
  })
    .composite([
      { input: img, left: 0, top: 0 },
      { input: Buffer.from(overlay), left: 0, top: 0 },
    ])
    .png()
    .toBuffer();
}

async function main() {
  const [out, ...files] = process.argv.slice(2);
  if (!out || files.length === 0)
    throw new Error("usage: contact.ts <out.png> <files…>");
  const cols = Math.min(4, files.length);
  const rows = Math.ceil(files.length / cols);
  const tiles = await Promise.all(
    files.map((f, i) => tile(f.split("|")[0]!, f.split("|")[1] ?? `${i + 1}`)),
  );
  await sharp({
    create: {
      width: cols * CELL,
      height: rows * CELL,
      channels: 3,
      background: "#ddd",
    },
  })
    .composite(
      tiles.map((t, i) => ({
        input: t,
        left: (i % cols) * CELL,
        top: Math.floor(i / cols) * CELL,
      })),
    )
    .png()
    .toFile(out);
  console.log(out);
}
main().catch((error) => {
  console.error(error);
  process.exit(1);
});
