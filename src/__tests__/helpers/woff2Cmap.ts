import { brotliDecompressSync } from "node:zlib";

/**
 * woff2 글꼴의 cmap(글자 → 글리프)에 든 코드 포인트를 읽는다 — 시험용(fontTools 없이).
 * cmap 표는 woff2 에서 변환되지 않으므로 압축만 풀어 서식 4 · 12 를 읽는다.
 */
export function woff2Codepoints(buf: Buffer): Set<number> {
  if (buf.toString("latin1", 0, 4) !== "wOF2")
    throw new Error("woff2 가 아니다");
  const numTables = buf.readUInt16BE(12);
  const compressedLength = buf.readUInt32BE(20);
  let p = 48;
  const base128 = () => {
    let v = 0;
    for (let i = 0; i < 5; i++) {
      const b = buf[p++];
      v = v * 128 + (b & 0x7f);
      if (!(b & 0x80)) return v;
    }
    throw new Error("UIntBase128");
  };
  const tables: { tag: string; length: number }[] = [];
  for (let i = 0; i < numTables; i++) {
    const flags = buf[p++];
    const known = flags & 0x3f;
    let tag: string;
    if (known === 0x3f) {
      tag = buf.toString("latin1", p, p + 4);
      p += 4;
    } else tag = KNOWN_TAGS[known];
    const version = flags >> 6;
    const origLength = base128();
    const transformed =
      tag === "glyf" || tag === "loca" ? version === 0 : version !== 0;
    tables.push({ tag, length: transformed ? base128() : origLength });
  }
  const data = brotliDecompressSync(buf.subarray(p, p + compressedLength));
  let offset = 0;
  let cmap: Buffer | undefined;
  for (const t of tables) {
    if (t.tag === "cmap") cmap = data.subarray(offset, offset + t.length);
    offset += t.length;
  }
  if (!cmap) throw new Error("cmap 없음");
  return readCmap(cmap);
}

function readCmap(c: Buffer) {
  const n = c.readUInt16BE(2);
  let best: { offset: number; format: number } | undefined;
  for (let i = 0; i < n; i++) {
    const platform = c.readUInt16BE(4 + i * 8);
    const encoding = c.readUInt16BE(6 + i * 8);
    const offset = c.readUInt32BE(8 + i * 8);
    const format = c.readUInt16BE(offset);
    const unicode =
      platform === 0 || (platform === 3 && [1, 10].includes(encoding));
    if (!unicode || (format !== 4 && format !== 12)) continue;
    if (!best || (format === 12 && best.format === 4))
      best = { offset, format };
  }
  if (!best) throw new Error("유니코드 cmap 없음");
  const out = new Set<number>();
  const o = best.offset;
  if (best.format === 12) {
    const groups = c.readUInt32BE(o + 12);
    for (let g = 0; g < groups; g++) {
      const start = c.readUInt32BE(o + 16 + g * 12);
      const end = c.readUInt32BE(o + 20 + g * 12);
      const glyph = c.readUInt32BE(o + 24 + g * 12);
      for (let cp = start; cp <= end; cp++)
        if (glyph + (cp - start) !== 0) out.add(cp);
    }
    return out;
  }
  const segX2 = c.readUInt16BE(o + 6);
  const ends = o + 14;
  const starts = ends + segX2 + 2;
  const deltas = starts + segX2;
  const rangeOffsets = deltas + segX2;
  for (let s = 0; s < segX2 / 2; s++) {
    const end = c.readUInt16BE(ends + s * 2);
    const start = c.readUInt16BE(starts + s * 2);
    const delta = c.readInt16BE(deltas + s * 2);
    const ro = c.readUInt16BE(rangeOffsets + s * 2);
    for (let cp = start; cp <= end && cp !== 0xffff; cp++) {
      let glyph: number;
      if (ro === 0) glyph = (cp + delta) & 0xffff;
      else {
        const at = rangeOffsets + s * 2 + ro + (cp - start) * 2;
        glyph = c.readUInt16BE(at);
        if (glyph !== 0) glyph = (glyph + delta) & 0xffff;
      }
      if (glyph !== 0) out.add(cp);
    }
  }
  return out;
}

const KNOWN_TAGS =
  "cmap head hhea hmtx maxp name OS/2 post cvt  fpgm glyf loca prep CFF  VORG EBDT EBLC gasp hdmx kern LTSH PCLT VDMX vhea vmtx BASE GDEF GPOS GSUB EBSC JSTF MATH CBDT CBLC COLR CPAL SVG  sbix acnt avar bdat bloc bsln cvar fdsc feat fmtx fvar gvar hsty just lcar mort morx opbd prop trak Zapf Silf Glat Gloc Feat Sill"
    .match(/.{4}\s?/g)!
    .map((t) => t.slice(0, 4));
