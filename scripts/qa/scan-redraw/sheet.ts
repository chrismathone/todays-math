/**
 * 스캔 그림 재작도 시범 — 원본 그림 여러 장 또는 나란히 PNG 여러 장을 **한 장에 위아래로** 모은다(눈으로 읽는 용).
 *
 *   npx tsx scripts/qa/scan-redraw/sheet.ts <out.png> <그림 경로|제목>…
 *
 * 원본은 `figureSourceMm × 12 px` 로 맞추고 싶으면 경로 뒤에 `|제목|mm` 을 준다. 읽기만 한다.
 */
import sharp from "sharp";

async function main() {
  const [out, ...items] = process.argv.slice(2);
  if (!out || items.length === 0)
    throw new Error("usage: sheet.ts <out.png> <path|title|mm>…");
  const tiles: { buf: Buffer; w: number; h: number; title: string }[] = [];
  for (const item of items) {
    const [file, title = "", mm] = item.split("|");
    let img = sharp(file!).flatten({ background: "#ffffff" });
    if (mm) img = img.resize({ width: Math.round(Number(mm) * 12) });
    let buf = await img.png().toBuffer();
    let meta = await sharp(buf).metadata();
    if (meta.width! > 1500) {
      buf = await sharp(buf).resize({ width: 1500 }).png().toBuffer();
      meta = await sharp(buf).metadata();
    }
    tiles.push({ buf, w: meta.width!, h: meta.height!, title });
  }
  const head = 26;
  const width = Math.max(...tiles.map((t) => t.w)) + 24;
  const height = tiles.reduce((s, t) => s + t.h + head + 14, 0);
  const composites: Parameters<ReturnType<typeof sharp>["composite"]>[0] = [];
  let y = 0;
  let texts = "";
  for (const t of tiles) {
    texts += `<text x="10" y="${y + 19}" font-size="16" font-family="sans-serif" fill="#c0392b">${t.title}</text>`;
    texts += `<line x1="0" y1="${y + 1}" x2="${width}" y2="${y + 1}" stroke="#999"/>`;
    composites.push({ input: t.buf, left: 12, top: y + head });
    y += t.h + head + 14;
  }
  composites.push({
    input: Buffer.from(
      `<svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">${texts}</svg>`,
    ),
    left: 0,
    top: 0,
  });
  await sharp({ create: { width, height, channels: 3, background: "#ffffff" } })
    .composite(composites)
    .png()
    .toFile(out);
  console.log(out, width, height);
}
main().catch((error) => {
  console.error(error);
  process.exit(1);
});
